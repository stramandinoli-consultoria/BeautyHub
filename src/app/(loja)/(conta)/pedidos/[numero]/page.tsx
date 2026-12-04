import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { optionNames } from "@/lib/catalog";
import { brl, dateTimeBR, ITEM_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { parseShipping } from "@/lib/orders";
import { ActionForm } from "@/components/ActionForm";
import { cancelOrder, confirmReceived, requestRefund } from "@/app/actions/account";

export default async function Pedido({ params }: PageProps<"/pedidos/[numero]">) {
  const user = await requireUser("/pedidos");
  const { numero } = await params;
  const order = await db.orders.findFirst({ where: { order_number: BigInt(numero), buyer_id: user.id } });
  if (!order) notFound();
  const items = await db.order_products.findMany({ where: { order_id: BigInt(order.id) } });
  const [opts, refunds] = await Promise.all([Promise.all(items.map((i) => optionNames(i.variation_option_ids))), db.refund_requests.findMany({ where: { order_id: order.id } })]);
  const ship = parseShipping(order.shipping_data);
  return (
    <div className="space-y-4">
      <div className="card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Pedido #{numero}</h1>
          <span className="badge">{PAYMENT_STATUS[order.payment_status ?? ""] ?? order.payment_status}</span>
        </div>
        <p className="text-sm text-gray-500">{dateTimeBR(order.created_at)} · {order.payment_method}</p>
        {order.payment_status === "awaiting_payment" && (
          <div className="mt-3 flex gap-2">
            <Link href={`/pedido/${numero}/pagamento`} className="btn">Pagar agora</Link>
            <form action={cancelOrder}><input type="hidden" name="order_id" value={order.id} /><button className="btn-gray">Cancelar pedido</button></form>
          </div>
        )}
      </div>
      <div className="card">
        <table className="table">
          <thead><tr><th>Produto</th><th>Qtd.</th><th>Total</th><th>Status</th><th /></tr></thead>
          <tbody>
            {items.map((i, idx) => {
              const refund = refunds.find((r) => r.order_product_id === BigInt(i.id));
              return (
                <tr key={i.id}>
                  <td><Link href={`/${i.product_slug}`} className="font-medium">{i.product_title}</Link>{opts[idx].length > 0 && <div className="text-xs text-gray-500">{opts[idx].join(", ")}</div>}
                    {i.shipping_tracking_number && <div className="text-xs">Rastreio: {i.shipping_tracking_url ? <a href={i.shipping_tracking_url} target="_blank" className="text-brand">{i.shipping_tracking_number}</a> : i.shipping_tracking_number}</div>}
                    {i.shipping_method && <div className="text-xs text-gray-500">Envio: {i.shipping_method}</div>}</td>
                  <td>{i.product_quantity}</td><td>{brl(i.product_total_price)}</td>
                  <td><span className="badge">{ITEM_STATUS[i.order_status ?? ""] ?? i.order_status}</span></td>
                  <td className="space-y-1">
                    {i.order_status === "shipped" && <form action={confirmReceived}><input type="hidden" name="item_id" value={i.id} /><button className="btn btn-sm">Confirmar recebimento</button></form>}
                    {refund ? <Link href={`/reembolsos/${refund.id}`} className="text-xs text-brand">Ver reembolso</Link> : ["payment_received", "order_processing", "shipped", "completed"].includes(i.order_status ?? "") && (
                      <details className="text-xs"><summary className="cursor-pointer text-brand">Pedir reembolso</summary>
                        <ActionForm action={requestRefund} submit="Enviar" className="mt-1 space-y-1" buttonClass="btn-gray"><input type="hidden" name="item_id" value={i.id} /><textarea name="message" rows={2} className="input" placeholder="Motivo" required /></ActionForm>
                      </details>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Endereço de entrega</h2>
          <p>{ship.first_name} {ship.last_name}<br />{ship.address}, {ship.number} {ship.address_info}<br />{ship.neighborhood} — {ship.city}/{ship.uf}<br />CEP {ship.zip_code}<br />{ship.phone_number}</p></div>
        <div className="card space-y-1 text-sm"><h2 className="mb-2 font-semibold">Resumo</h2>
          <div className="flex justify-between"><span>Subtotal</span><span>{brl(order.price_subtotal)}</span></div>
          <div className="flex justify-between"><span>Frete</span><span>{brl(order.price_shipping)}</span></div>
          {Number(order.coupon_discount ?? 0) > 0 && <div className="flex justify-between"><span>Cupom {order.coupon_code}</span><span>-{brl(order.coupon_discount)}</span></div>}
          <div className="flex justify-between font-bold"><span>Total</span><span>{brl(order.price_total)}</span></div></div>
      </div>
    </div>
  );
}
