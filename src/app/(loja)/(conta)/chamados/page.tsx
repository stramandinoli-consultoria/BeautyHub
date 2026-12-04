import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateBR } from "@/lib/format";

const STATUS: Record<number, string> = { 1: "Aberto", 2: "Respondido", 3: "Fechado" };

export default async function Chamados() {
  const user = await requireUser("/chamados");
  const list = await db.support_tickets.findMany({ where: { user_id: user.id }, orderBy: { updated_at: "desc" } });
  return (
    <div className="card"><div className="mb-4 flex justify-between"><h1 className="text-xl font-bold">Suporte</h1><Link href="/chamados/novo" className="btn">Novo chamado</Link></div>
      <table className="table"><thead><tr><th>#</th><th>Assunto</th><th>Status</th><th>Atualizado</th></tr></thead>
        <tbody>{list.map((t) => <tr key={t.id}><td>{t.id}</td><td><Link href={`/chamados/${t.id}`} className="text-brand">{t.subject}</Link></td><td>{STATUS[t.status ?? 1]}</td><td>{dateBR(t.updated_at)}</td></tr>)}</tbody></table>
    </div>
  );
}
