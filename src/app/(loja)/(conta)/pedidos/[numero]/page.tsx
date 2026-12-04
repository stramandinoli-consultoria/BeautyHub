import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, dateBR, formatOptions, ITEM_STATUS, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { confirmDelivery, requestRefund } from "@/app/actions/account";

export default async function Pedido({ params, searchParams }: PageProps<"/pedidos/[numero]">) {
  const user = await requireUser("/pedidos");
  const { numero } = await params;
  const order = await db.order.findUnique({ where: { number: Number(numero) }, include: { items: { include: { shop: true, refund: true } } } });
  if (!order || order.buyerId !== user.id) notFound();
  const addr = order.shippingAddress as Record<string, string> | null;
  const sp = await searchParams;
  return (
    <>
      {sp.novo && <p className="mb-4 rounded bg-green-50 p-3 text-green-800">Pedido criado! Assim que o pagamento for confirmado, as lojas vão preparar o envio.</p>}
      <h1 className="text-2xl font-bold">Pedido #{order.number}</h1>
      <p className="mb-4 text-sm text-gray-600">{dateBR(order.createdAt)} · {ORDER_STATUS[order.status]} · Pagamento: {PAYMENT_STATUS[order.paymentStatus]} ({order.paymentMethod})</p>
      <table className="table">
        <thead><tr><th>Produto</th><th>Loja</th><th>Qtd</th><th>Total</th><th>Status</th><th /></tr></thead>
        <tbody>
          {order.items.map((it) => (
            <tr key={it.id}>
              <td>{it.title}{it.options && <p className="text-xs text-gray-500">{formatOptions(it.options)}</p>}{it.trackingCode && <p className="text-xs">Rastreio: {it.trackingCode}</p>}</td><td>{it.shop.name}</td><td>{it.quantity}</td><td>{brl(it.total)}</td><td>{ITEM_STATUS[it.status]}</td>
              <td className="space-y-1">
                {it.status === "SHIPPED" && <form action={confirmDelivery}><input type="hidden" name="orderItemId" value={it.id} /><button className="btn btn-sm">Confirmar recebimento</button></form>}
                {["SHIPPED", "COMPLETED", "DELIVERED"].includes(it.status) && !it.refund && (
                  <details><summary className="cursor-pointer text-xs text-gray-500">Solicitar reembolso</summary>
                    <form action={requestRefund} className="mt-1 space-y-1"><input type="hidden" name="orderItemId" value={it.id} /><textarea name="reason" className="input" placeholder="Motivo" /><button className="btn-gray">Enviar</button></form>
                  </details>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {addr && <div className="card text-sm"><b>Entrega</b><p>{addr.recipient}</p><p>{addr.street}, {addr.number} {addr.complement}</p><p>{addr.neighborhood} · {addr.city}/{addr.uf} · {addr.zipCode}</p></div>}
        <div className="card space-y-1 text-sm">
          <p className="flex justify-between"><span>Subtotal</span><span>{brl(order.subtotal)}</span></p>
          <p className="flex justify-between"><span>Frete</span><span>{brl(order.shippingTotal)}</span></p>
          <p className="flex justify-between font-bold"><span>Total</span><span>{brl(order.total)}</span></p>
        </div>
      </div>
    </>
  );
}
