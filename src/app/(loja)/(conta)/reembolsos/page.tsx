import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateBR } from "@/lib/format";

const REFUND_STATUS = ["Pendente", "Aprovado", "Recusado"];

export default async function Reembolsos() {
  const user = await requireUser("/reembolsos");
  const list = await db.refund_requests.findMany({ where: { buyer_id: user.id }, orderBy: { created_at: "desc" } });
  return (
    <div className="card"><h1 className="mb-4 text-xl font-bold">Reembolsos</h1>
      <table className="table"><thead><tr><th>Pedido</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>{list.map((r) => <tr key={r.id}><td>#{String(r.order_number)}</td><td>{REFUND_STATUS[r.status ?? 0]}{r.is_completed ? " · concluído" : ""}</td><td>{dateBR(r.created_at)}</td><td><Link href={`/reembolsos/${r.id}`} className="text-brand">Ver</Link></td></tr>)}</tbody></table>
      {!list.length && <p className="py-4 text-gray-500">Nenhum pedido de reembolso.</p>}
    </div>
  );
}
