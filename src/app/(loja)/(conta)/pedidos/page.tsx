import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, dateBR, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/format";

export const metadata = { title: "Meus pedidos" };

export default async function Pedidos() {
  const user = await requireUser("/pedidos");
  const orders = await db.order.findMany({ where: { buyerId: user.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Pedidos</h1>
      {!orders.length ? <p className="text-gray-500">Você ainda não fez pedidos.</p> : (
        <table className="table">
          <thead><tr><th>Pedido</th><th>Total</th><th>Pagamento</th><th>Status</th><th>Data</th><th /></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}><td>#{o.number}</td><td>{brl(o.total)}</td><td>{PAYMENT_STATUS[o.paymentStatus]}</td><td>{ORDER_STATUS[o.status]}</td><td>{dateBR(o.createdAt)}</td>
                <td><Link href={`/pedidos/${o.number}`} className="text-brand">Detalhes</Link></td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
