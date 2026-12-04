import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, dateBR, PAYMENT_STATUS } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";

export const metadata = { title: "Meus pedidos" };

export default async function Pedidos({ searchParams }: PageProps<"/pedidos">) {
  const user = await requireUser("/pedidos");
  const sp = await searchParams;
  const page = pageOf(sp);
  const where = { buyer_id: user.id };
  const [orders, total] = await Promise.all([db.orders.findMany({ where, orderBy: { created_at: "desc" }, take: 20, skip: (page - 1) * 20 }), db.orders.count({ where })]);
  return (
    <div className="card">
      <h1 className="mb-4 text-xl font-bold">Meus pedidos</h1>
      <table className="table">
        <thead><tr><th>Pedido</th><th>Total</th><th>Pagamento</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>#{String(o.order_number)}</td><td>{brl(o.price_total)}</td><td>{o.payment_method}</td>
              <td><span className="badge">{o.status ? "Concluído" : PAYMENT_STATUS[o.payment_status ?? ""] ?? o.payment_status}</span></td>
              <td>{dateBR(o.created_at)}</td><td><Link href={`/pedidos/${o.order_number}`} className="text-brand">Detalhes</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
      {!orders.length && <p className="py-6 text-center text-gray-500">Você ainda não fez pedidos.</p>}
      <Pagination page={page} pages={Math.ceil(total / 20)} params={sp} base="/pedidos" />
    </div>
  );
}
