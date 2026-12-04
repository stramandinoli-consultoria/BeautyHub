import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { replyTicket } from "@/app/actions/admin";

export default async function Chamado({ params }: PageProps<"/admin/chamados/[id]">) {
  const t = await db.supportTicket.findUnique({ where: { id: Number((await params).id) }, include: { replies: { orderBy: { createdAt: "asc" } } } });
  if (!t) notFound();
  return (
    <>
      <h1 className="text-2xl font-bold">#{t.id} {t.subject}</h1>
      <p className="mb-4 text-sm text-gray-600">{t.email} · {t.status}</p>
      <div className="max-w-3xl space-y-2">
        {t.replies.map((r) => <div key={r.id} className={`rounded-lg p-3 text-sm ${r.fromStaff ? "ml-10 bg-brand-light" : "mr-10 bg-white border"}`}><p className="text-xs text-gray-500">{r.fromStaff ? "Equipe" : "Cliente"} · {r.createdAt.toLocaleString("pt-BR")}</p>{r.text}</div>)}
      </div>
      <form action={replyTicket} className="card mt-4 max-w-3xl space-y-2">
        <input type="hidden" name="id" value={t.id} />
        <textarea name="text" rows={4} className="input" placeholder="Resposta (envio por e-mail entra com a configuração de SMTP)" />
        <div className="flex gap-2"><button className="btn">Responder</button><button name="close" value="1" className="btn-gray">Responder e fechar</button></div>
      </form>
    </>
  );
}
