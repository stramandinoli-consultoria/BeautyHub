import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { openTicket } from "@/app/actions/account";

export const metadata = { title: "Central de Ajuda" };

export default async function Ajuda({ searchParams }: PageProps<"/central-de-ajuda">) {
  const [articles, user, sp] = await Promise.all([db.knowledgeArticle.findMany({ orderBy: { category: "asc" } }), getCurrentUser(), searchParams]);
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-[1fr_360px]">
      <div>
        <h1 className="mb-4 text-2xl font-bold">Central de Ajuda (SAC)</h1>
        {articles.length === 0 && <p className="text-gray-500">Ainda não há artigos publicados.</p>}
        {articles.map((a) => (
          <details key={a.id} className="border-b py-3"><summary className="cursor-pointer font-semibold">{a.title} <span className="badge">{a.category}</span></summary><div className="prose-content mt-2 text-sm" dangerouslySetInnerHTML={{ __html: a.content }} /></details>
        ))}
      </div>
      <form action={openTicket} className="card h-fit space-y-3">
        <h2 className="font-bold">Abrir chamado</h2>
        {sp.chamado && <p className="rounded bg-green-50 p-2 text-sm text-green-800">Chamado aberto. Você receberá a resposta por e-mail.</p>}
        {!user && <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>}
        <div><label className="label">Assunto</label><input name="subject" required className="input" /></div>
        <div><label className="label">Mensagem</label><textarea name="text" required rows={4} className="input" /></div>
        <button className="btn">Enviar</button>
      </form>
    </div>
  );
}
