import Link from "next/link";
import { db } from "@/lib/db";
import { dateTimeBR } from "@/lib/format";

const STATUS: Record<number, string> = { 1: "Aberto", 2: "Respondido", 3: "Fechado" };

export default async function AdminChamados({ searchParams }: PageProps<"/admin/chamados">) {
  const st = Number((await searchParams).status ?? 1);
  const list = await db.support_tickets.findMany({ where: { status: st }, orderBy: { updated_at: "desc" }, take: 200 });
  return (
    <div className="card">
      <h1 className="mb-3 text-xl font-bold">Chamados de suporte</h1>
      <div className="mb-3 flex gap-2 text-sm">{[1, 2, 3].map((s) => <Link key={s} href={`/admin/chamados?status=${s}`} className={s === st ? "btn btn-sm" : "btn-gray"}>{STATUS[s]}</Link>)}</div>
      <table className="table"><thead><tr><th>#</th><th>Assunto</th><th>Nome</th><th>E-mail</th><th>Atualizado</th></tr></thead>
        <tbody>{list.map((t) => <tr key={t.id}><td>{t.id}</td><td><Link href={`/admin/chamados/${t.id}`} className="text-brand">{t.subject}</Link></td><td>{t.name}</td><td>{t.email}</td><td>{dateTimeBR(t.updated_at)}</td></tr>)}</tbody></table>
    </div>
  );
}
