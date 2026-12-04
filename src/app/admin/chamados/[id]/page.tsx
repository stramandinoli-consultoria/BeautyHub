import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { dateTimeBR } from "@/lib/format";
import { supportReply } from "@/app/actions/orders";

export default async function AdminChamado({ params }: PageProps<"/admin/chamados/[id]">) {
  const t = await db.support_tickets.findUnique({ where: { id: Number((await params).id) }, include: { subtickets: { orderBy: { id: "asc" } } } });
  if (!t) notFound();
  return (
    <div className="card">
      <h1 className="mb-1 text-xl font-bold">#{t.id} — {t.subject}</h1>
      <p className="mb-4 text-sm text-gray-500">{t.name} · {t.email}</p>
      {t.subtickets.map((m) => <div key={m.id} className={`mb-2 rounded p-3 text-sm ${m.is_support_reply ? "bg-brand-light" : "bg-gray-100"}`}><b>{m.is_support_reply ? "Suporte" : t.name}</b> · {dateTimeBR(m.created_at)}<p className="whitespace-pre-wrap">{m.message}</p></div>)}
      <form action={supportReply} className="mt-3 space-y-2">
        <input type="hidden" name="id" value={t.id} />
        <textarea name="message" rows={4} className="input" />
        <div className="flex gap-2"><select name="status" defaultValue="2" className="select w-48"><option value="2">Respondido</option><option value="1">Aberto</option><option value="3">Fechado</option></select><button className="btn">Responder</button></div>
      </form>
    </div>
  );
}
