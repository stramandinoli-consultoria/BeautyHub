import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { saveArticle } from "@/app/actions/admin";
import { DeleteButton } from "@/components/DeleteButton";

export default async function KB() {
  const items = await db.knowledgeArticle.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Base de conhecimento</h1>
      <form action={saveArticle} className="card mb-6 grid gap-3 md:grid-cols-3">
        <div><label className="label">Categoria</label><input name="category" className="input" /></div>
        <div className="md:col-span-2"><label className="label">Título</label><input name="title" required className="input" /></div>
        <div className="md:col-span-3"><label className="label">Conteúdo (HTML)</label><textarea name="content" required rows={4} className="input" /></div>
        <div><button className="btn">Adicionar conteúdo</button></div>
      </form>
      <table className="table card p-0"><thead><tr><th>Título</th><th>Categoria</th><th>Data</th><th /></tr></thead>
        <tbody>{items.map((a) => <tr key={a.id}><td>{a.title}</td><td>{a.category}</td><td>{dateBR(a.createdAt)}</td><td><DeleteButton model="article" id={a.id} back="/admin/base-de-conhecimento" /></td></tr>)}</tbody></table>
    </>
  );
}
