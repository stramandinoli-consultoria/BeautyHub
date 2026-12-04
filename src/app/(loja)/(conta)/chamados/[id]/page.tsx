import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTimeBR } from "@/lib/format";
import { replyTicket } from "@/app/actions/account";

export default async function Chamado({ params }: PageProps<"/chamados/[id]">) {
  const user = await requireUser("/chamados");
  const t = await db.support_tickets.findFirst({ where: { id: Number((await params).id), user_id: user.id }, include: { subtickets: { orderBy: { id: "asc" } } } });
  if (!t) notFound();
  return (
    <div className="card">
      <h1 className="mb-4 text-xl font-bold">#{t.id} — {t.subject}</h1>
      {t.subtickets.map((m) => <div key={m.id} className={`mb-2 rounded p-3 text-sm ${m.is_support_reply ? "bg-gray-100" : "bg-brand-light"}`}><b>{m.is_support_reply ? "Suporte" : "Você"}</b> · {dateTimeBR(m.created_at)}<p className="whitespace-pre-wrap">{m.message}</p></div>)}
      {t.status !== 3 && <form action={replyTicket} className="mt-3 flex gap-2"><input type="hidden" name="id" value={t.id} /><textarea name="message" className="input" rows={2} required /><button className="btn">Responder</button></form>}
    </div>
  );
}
