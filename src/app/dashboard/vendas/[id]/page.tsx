import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { optionNames } from "@/lib/catalog";
import { brl, dateTimeBR, ITEM_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { itemCoupon, parseShipping, sellerShare } from "@/lib/orders";
import { updateItemStatus } from "@/app/actions/orders";

const SELLER_STATUSES = ["order_processing", "shipped", "cancelled"];

export default async function Venda({ params }: PageProps<"/dashboard/vendas/[id]">) {
  const user = await requireSeller();
  const order = await db.orders.findUnique({ where: { id: Number((await params).id) } });
  if (!order) notFound();
  const items = await db.order_products.findMany({ where: { order_id: BigInt(order.id), seller_id: user.id } });
  if (!items.length) notFound();
  const opts = await Promise.all(items.map((i) => optionNames(i.variation_option_ids)));
  const ship = parseShipping(order.shipping_data);
  const cfg = await db.general_settings.findFirst();
  const paid = order.payment_status === "payment_received" || order.payment_method === "Cash On Delivery";
  return (
    <div className="space-y-4">
      <div className="card"><h1 className="text-xl font-bold">Pedido #{String(order.order_number)}</h1><p className="text-sm text-gray-500">{dateTimeBR(order.created_at)} · {order.payment_method} · {PAYMENT_STATUS[order.payment_status ?? ""]}</p>
        {!paid && <p className="mt-2 rounded bg-yellow-50 p-2 text-sm">Aguardando pagamento do cliente. Não envie ainda.</p>}</div>
      <div className="card text-sm"><h2 className="mb-2 font-semibold">Entregar para</h2><p>{ship.first_name} {ship.last_name}<br />{ship.address}, {ship.number} {ship.address_info}<br />{ship.neighborhood} — {ship.city}/{ship.uf} · CEP {ship.zip_code}{cfg?.show_customer_phone_seller && <><br />{ship.phone_number}</>}{cfg?.show_customer_email_seller && <><br />{ship.email}</>}</p></div>
      <div className="card"><table className="table"><thead><tr><th>Produto</th><th>Qtd.</th><th>Total</th><th>Comissão</th><th>Você recebe</th><th>Status</th></tr></thead><tbody>
        {items.map((i, idx) => { const s = sellerShare(i, itemCoupon(order, i)); return (
          <tr key={i.id}><td>{i.product_title}<div className="text-xs text-gray-500">{opts[idx].join(", ")} {i.shipping_method}</div></td><td>{i.product_quantity}</td><td>{brl(i.product_total_price)}</td><td>{brl(s.commission)}</td><td>{brl(s.earned)}</td>
            <td>{paid && SELLER_STATUSES.concat("payment_received").includes(i.order_status ?? "") ? (
              <form action={updateItemStatus} className="space-y-1"><input type="hidden" name="item_id" value={i.id} />
                <select name="order_status" defaultValue={i.order_status ?? ""} key={i.order_status} className="select">{SELLER_STATUSES.map((k) => <option key={k} value={k}>{ITEM_STATUS[k]}</option>)}</select>
                <input name="shipping_tracking_number" defaultValue={i.shipping_tracking_number ?? ""} placeholder="Código de rastreio" className="input" />
                <input name="shipping_tracking_url" defaultValue={i.shipping_tracking_url ?? ""} placeholder="Link de rastreio" className="input" />
                <button className="btn-gray w-full">Atualizar</button></form>) : ITEM_STATUS[i.order_status ?? ""]}</td></tr>); })}
      </tbody></table></div>
    </div>
  );
}
