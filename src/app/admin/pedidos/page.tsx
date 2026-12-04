import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateTimeBR, PAYMENT_STATUS } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";
import type { Prisma } from "@/generated/prisma/client";

export default async function AdminPedidos({ searchParams }: PageProps<"/admin/pedidos">) {
  const sp = await searchParams;
  const page = pageOf(sp);
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const ps = typeof sp.pagamento === "string" ? sp.pagamento : "";
  const where: Prisma.ordersWhereInput = { ...(q && /^\d+$/.test(q) ? { order_number: BigInt(q) } : {}), ...(ps ? { payment_status: ps } : {}) };
  const [orders, total] = await Promise.all([db.orders.findMany({ where, orderBy: { id: "desc" }, take: 30, skip: (page - 1) * 30 }), db.orders.count({ where })]);
  const buyers = await db.users.findMany({ where: { id: { in: orders.map((o) => o.buyer_id) } }, select: { id: true, username: true, email: true } });
  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Pedidos ({total})</h1>
        <form className="flex gap-2">
          <input name="q" defaultValue={q} placeholder="Nº do pedido" className="input" />
          <select name="pagamento" defaultValue={ps} className="select"><option value="">Todos os pagamentos</option>{Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button className="btn-gray">Filtrar</button>
          <a href={`/admin/pedidos/exportar?${new URLSearchParams({ q, pagamento: ps })}`} className="btn-gray">Exportar CSV</a>
        </form>
      </div>
      <table className="table">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Forma de pagamento</th><th>Pagamento</th><th>Status</th><th>Data</th></tr></thead>
        <tbody>
          {orders.map((o) => {
            const b = buyers.find((u) => u.id === o.buyer_id);
            return (
              <tr key={o.id}>
                <td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">#{String(o.order_number)}</Link></td>
                <td>{o.buyer_type === "guest" ? "Convidado" : b?.username}</td><td>{brl(o.price_total)}</td><td>{o.payment_method}</td>
                <td><span className="badge">{PAYMENT_STATUS[o.payment_status ?? ""] ?? o.payment_status}</span></td>
                <td>{o.status ? "Concluído" : "Em andamento"}</td><td>{dateTimeBR(o.created_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Pagination page={page} pages={Math.ceil(total / 30)} params={sp} base="/admin/pedidos" />
    </div>
  );
}
