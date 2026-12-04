import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";

const ST = { OPEN: "Aberto", ANSWERED: "Respondido", CLOSED: "Fechado" } as const;

export default async function Chamados({ searchParams }: PageProps<"/admin/chamados">) {
  const sp = await searchParams;
  const status = (Object.keys(ST).includes(String(sp.status)) ? String(sp.status) : "OPEN") as keyof typeof ST;
  const [tickets, counts] = await Promise.all([
    db.supportTicket.findMany({ where: { status }, orderBy: { updatedAt: "desc" } }),
    db.supportTicket.groupBy({ by: ["status"], _count: true }),
  ]);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Chamados</h1>
      <div className="mb-4 flex gap-2">{Object.entries(ST).map(([k, l]) => <Link key={k} href={`/admin/chamados?status=${k}`} className={k === status ? "btn btn-sm" : "btn-gray"}>{l} ({counts.find((c) => c.status === k)?._count ?? 0})</Link>)}</div>
      <table className="table card p-0"><thead><tr><th>ID</th><th>Assunto</th><th>E-mail</th><th>Data</th><th>Atualizado</th><th /></tr></thead>
        <tbody>{tickets.map((t) => <tr key={t.id}><td>{t.id}</td><td>{t.subject}</td><td>{t.email}</td><td>{dateBR(t.createdAt)}</td><td>{dateBR(t.updatedAt)}</td><td><Link href={`/admin/chamados/${t.id}`} className="text-brand">Abrir</Link></td></tr>)}</tbody></table>
    </>
  );
}
