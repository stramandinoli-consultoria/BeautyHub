import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { optionNames } from "@/lib/catalog";
import { brl, dateTimeBR, ITEM_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { itemCoupon, parseShipping, sellerShare } from "@/lib/orders";
import { adminMarkPaid, deleteOrder, updateItemStatus } from "@/app/actions/orders";

export default async function AdminPedido({ params }: PageProps<"/admin/pedidos/[id]">) {
  const order = await db.orders.findUnique({ where: { id: Number((await params).id) } });
  if (!order) notFound();
  const [items, buyer, tx, ap, splits, payouts] = await Promise.all([
    db.order_products.findMany({ where: { order_id: BigInt(order.id) } }), db.users.findUnique({ where: { id: order.buyer_id } }),
    db.transactions.findMany({ where: { order_id: order.id } }), db.asaas_payments.findUnique({ where: { order_id: order.id } }),
    db.asaas_order_splits.findMany({ where: { order_id: order.id } }), db.asaas_payouts.findMany({ where: { order_id: order.id } }),
  ]);
  const sellers = await db.users.findMany({ where: { id: { in: items.map((i) => i.seller_id ?? 0) } }, select: { id: true, username: true } });
  const opts = await Promise.all(items.map((i) => optionNames(i.variation_option_ids)));
  const ship = parseShipping(order.shipping_data);
  return (
    <div className="space-y-4">
      <Link href="/admin/pedidos" className="text-sm text-brand">‹ Pedidos</Link>
      <div className="card flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-xl font-bold">Pedido #{String(order.order_number)}</h1><p className="text-sm text-gray-500">{dateTimeBR(order.created_at)} · {order.payment_method} · <b>{PAYMENT_STATUS[order.payment_status ?? ""] ?? order.payment_status}</b></p></div>
        <div className="flex gap-2">
          {order.payment_status === "awaiting_payment" && <form action={adminMarkPaid}><input type="hidden" name="order_id" value={order.id} /><button className="btn">Pagamento recebido</button></form>}
          <form action={deleteOrder}><input type="hidden" name="order_id" value={order.id} /><button className="btn-danger">Excluir pedido</button></form>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Cliente</h2><p>{buyer?.username}<br />{buyer?.email}<br />{buyer?.phone_number}<br />CPF/CNPJ: {buyer?.tax_registration_number}</p></div>
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Entrega</h2><p>{ship.first_name} {ship.last_name}<br />{ship.address}, {ship.number} {ship.address_info}<br />{ship.neighborhood} — {ship.city}/{ship.uf} · CEP {ship.zip_code}<br />{ship.email} · {ship.phone_number}</p></div>
        <div className="card space-y-1 text-sm"><h2 className="mb-2 font-semibold">Valores</h2>
          <div className="flex justify-between"><span>Subtotal</span><span>{brl(order.price_subtotal)}</span></div>
          <div className="flex justify-between"><span>Imposto</span><span>{brl(order.price_vat)}</span></div>
          <div className="flex justify-between"><span>Frete</span><span>{brl(order.price_shipping)}</span></div>
          {order.coupon_code && <div className="flex justify-between"><span>Cupom {order.coupon_code}</span><span>-{brl(order.coupon_discount)}</span></div>}
          <div className="flex justify-between font-bold"><span>Total</span><span>{brl(order.price_total)}</span></div></div>
      </div>
      <div className="card overflow-x-auto">
        <h2 className="mb-2 font-semibold">Itens</h2>
        <table className="table">
          <thead><tr><th>Produto</th><th>Vendedor</th><th>Preço</th><th>Qtd.</th><th>Imposto</th><th>Frete</th><th>Total</th><th>Comissão</th><th>Vendedor recebe</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((i, idx) => {
              const s = sellerShare(i, itemCoupon(order, i));
              return (
                <tr key={i.id}>
                  <td>{i.product_title}{opts[idx].length > 0 && <div className="text-xs text-gray-500">{opts[idx].join(", ")}</div>}<div className="text-xs text-gray-500">{i.shipping_method}</div></td>
                  <td>{sellers.find((u) => u.id === i.seller_id)?.username}</td><td>{brl(i.product_unit_price)}</td><td>{i.product_quantity}</td><td>{brl(i.product_vat)}</td>
                  <td>{brl(i.seller_shipping_cost)}</td><td>{brl(i.product_total_price)}</td><td>{brl(s.commission)} ({i.commission_rate}%)</td><td>{brl(s.earned)}</td>
                  <td>
                    <form action={updateItemStatus} className="space-y-1">
                      <input type="hidden" name="item_id" value={i.id} />
                      <select name="order_status" defaultValue={i.order_status ?? ""} key={i.order_status} className="select">{Object.entries(ITEM_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
                      <input name="shipping_tracking_number" defaultValue={i.shipping_tracking_number ?? ""} placeholder="Código de rastreio" className="input" />
                      <button className="btn-gray w-full">Atualizar</button>
                    </form>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Transações</h2>{tx.map((t) => <p key={t.id}>{t.payment_method} · {t.payment_id} · {brl(t.payment_amount)} · {t.payment_status} · {dateTimeBR(t.created_at)}</p>)}</div>
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Asaas</h2>
          {ap ? <>
            <p>Cobrança: {ap.payment_id ?? "—"} ({ap.environment}) · {ap.principal_payout ? `conta principal, repasse em ${ap.payout_days} dias` : "split direto na cobrança"}</p>
            {splits.map((s) => <p key={s.order_product_id}>Split item {s.order_product_id}: {brl(s.split_amount)} → {s.wallet_id}</p>)}
            {payouts.map((p) => <p key={p.id}>Repasse vendedor {p.seller_id}: {brl(p.amount)} · {p.status} {p.transfer_id ?? ""} {p.last_error ?? ""}</p>)}
          </> : <p className="text-gray-500">Sem cobrança Asaas.</p>}
        </div>
      </div>
    </div>
  );
}
