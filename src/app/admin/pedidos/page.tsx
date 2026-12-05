import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateTimeBR, PAYMENT_STATUS } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";
import { StatusBadge } from "@/components/StatusBadge";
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
        <div><h1>Pedidos</h1><p className="text-sm text-slate-500">{total.toLocaleString("pt-BR")} pedidos encontrados</p></div>
        <form className="panel-filters flex flex-wrap gap-2">
          <input name="q" defaultValue={q} placeholder="Nº do pedido" className="input" />
          <select name="pagamento" defaultValue={ps} className="select"><option value="">Todos os pagamentos</option>{Object.entries(PAYMENT_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <button className="btn-gray">Filtrar</button>
          <a href={`/admin/pedidos/exportar?${new URLSearchParams({ q, pagamento: ps })}`} className="btn-gray">Exportar CSV</a>
        </form>
      </div>
      <div className="-mx-2 overflow-x-auto"><table className="table">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Forma de pagamento</th><th>Pagamento</th><th>Status</th><th>Data</th></tr></thead>
        <tbody>
          {orders.map((o) => {
            const b = buyers.find((u) => u.id === o.buyer_id);
            return (
              <tr key={o.id}>
                <td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">#{String(o.order_number)}</Link></td>
                <td>{o.buyer_type === "guest" ? "Convidado" : b?.username}</td><td className="font-semibold text-ink">{brl(o.price_total)}</td><td>{o.payment_method}</td>
                <td><StatusBadge status={o.payment_status} /></td>
                <td>{o.status ? <StatusBadge status="completed" label="Concluído" /> : <StatusBadge status="order_processing" label="Em andamento" />}</td><td>{dateTimeBR(o.created_at)}</td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
      <Pagination page={page} pages={Math.ceil(total / 30)} params={sp} base="/admin/pedidos" />
    </div>
  );
}
