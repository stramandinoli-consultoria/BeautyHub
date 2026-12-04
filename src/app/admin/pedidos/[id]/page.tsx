import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { brl, dateBR, formatOptions, ITEM_STATUS, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { adminUpdateItem, markOrderPaid, updateOrderStatus } from "@/app/actions/admin";

export default async function AdminPedido({ params }: PageProps<"/admin/pedidos/[id]">) {
  const order = await db.order.findUnique({ where: { id: Number((await params).id) }, include: { buyer: true, items: { include: { shop: true } }, transactions: true } });
  if (!order) notFound();
  const addr = order.shippingAddress as Record<string, string> | null;
  return (
    <>
      <h1 className="text-2xl font-bold">Pedido #{order.number}</h1>
      <p className="mb-4 text-sm text-gray-600">{dateBR(order.createdAt)} · {ORDER_STATUS[order.status]} · Pagamento {PAYMENT_STATUS[order.paymentStatus]} ({order.paymentMethod})</p>
      <div className="mb-4 flex flex-wrap gap-3">
        {order.paymentStatus !== "PAID" && <form action={markOrderPaid}><input type="hidden" name="id" value={order.id} /><button className="btn">Pagamento recebido</button></form>}
        <form key={order.status} action={updateOrderStatus} className="flex gap-2"><input type="hidden" name="id" value={order.id} />
          <select name="status" defaultValue={order.status} className="input w-56">{Object.entries(ORDER_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
          <button className="btn-gray">Atualizar status do pedido</button></form>
      </div>
      <div className="mb-4 grid gap-4 md:grid-cols-3">
        <div className="card text-sm"><b>Cliente</b><p>{order.buyer ? `${order.buyer.firstName} ${order.buyer.lastName}` : "Convidado"}</p><p>{order.buyer?.email ?? order.guestEmail}</p><p>{order.buyer?.phone}</p></div>
        {addr && <div className="card text-sm"><b>Endereço de envio</b><p>{addr.recipient}</p><p>{addr.street}, {addr.number} {addr.complement}</p><p>{addr.neighborhood} · {addr.city}/{addr.uf} · {addr.zipCode}</p></div>}
        <div className="card space-y-1 text-sm"><p className="flex justify-between"><span>Subtotal</span>{brl(order.subtotal)}</p><p className="flex justify-between"><span>Frete</span>{brl(order.shippingTotal)}</p><p className="flex justify-between font-bold"><span>Total</span>{brl(order.total)}</p></div>
      </div>
      <div className="card overflow-x-auto p-0"><table className="table">
        <thead><tr><th>Produto</th><th>Loja</th><th>Preço unit.</th><th>Qtd</th><th>Frete</th><th>Total</th><th>Comissão</th><th>Lojista recebe</th><th>Status</th></tr></thead>
        <tbody>{order.items.map((i) => (
          <tr key={i.id}><td>{i.title}{i.options && <p className="text-xs text-gray-500">{formatOptions(i.options)}</p>}</td><td>{i.shop.name}</td><td>{brl(i.unitPrice)}</td><td>{i.quantity}</td><td>{brl(i.shippingCost)}</td><td>{brl(i.total)}</td><td>{Number(i.commissionRate)}%</td><td>{brl(i.sellerEarning)}</td>
            <td><form key={i.status} action={adminUpdateItem} className="flex gap-1"><input type="hidden" name="itemId" value={i.id} />
              <select name="status" defaultValue={i.status} className="input">{Object.entries(ITEM_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><button className="btn-gray">OK</button></form>
              {i.trackingCode && <p className="text-xs">Rastreio: {i.trackingCode}</p>}</td></tr>
        ))}</tbody></table></div>
      {order.transactions.length > 0 && (
        <div className="card mt-4"><h2 className="mb-2 font-bold">Transações</h2>
          {order.transactions.map((t) => <p key={t.id} className="text-sm">{dateBR(t.createdAt)} · {t.method} · {brl(t.amount)} · {PAYMENT_STATUS[t.status]}</p>)}</div>
      )}
    </>
  );
}
