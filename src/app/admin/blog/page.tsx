import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { saveBlogCategory, savePost } from "@/app/actions/admin";
import { DeleteButton } from "@/components/DeleteButton";
import { Flash } from "@/components/PanelShell";

export default async function Blog({ searchParams }: PageProps<"/admin/blog">) {
  const sp = await searchParams;
  const [posts, cats] = await Promise.all([db.blogPost.findMany({ include: { category: true }, orderBy: { createdAt: "desc" } }), db.blogCategory.findMany({ orderBy: { sortOrder: "asc" } })]);
  const edit = sp.editar ? posts.find((p) => p.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Blog</h1>
      <Flash show={sp.salvo}>Postagem salva.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_480px]">
        <div className="space-y-6">
          <table className="table card p-0"><thead><tr><th>Título</th><th>Categoria</th><th>Data</th><th /></tr></thead>
            <tbody>{posts.map((p) => <tr key={p.id}><td>{p.title}</td><td>{p.category.name}</td><td>{dateBR(p.createdAt)}</td><td className="whitespace-nowrap"><Link href={`/admin/blog?editar=${p.id}`} className="mr-2 text-brand">Editar</Link><DeleteButton model="post" id={p.id} back="/admin/blog" /></td></tr>)}</tbody></table>
          <form action={saveBlogCategory} className="card flex items-end gap-2">
            <div className="flex-1"><label className="label">Nova categoria do blog</label><input name="name" required className="input" /></div>
            <button className="btn-gray">Adicionar</button>
          </form>
          <p className="text-sm text-gray-500">Categorias: {cats.map((c) => c.name).join(", ")}</p>
        </div>
        <form action={savePost} className="card h-fit space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar postagem" : "Adicionar postagem"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Título</label><input name="title" required defaultValue={edit?.title} className="input" /></div>
          <div><label className="label">Categoria</label><select name="categoryId" defaultValue={edit?.categoryId} className="input">{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
          <div><label className="label">Resumo</label><input name="summary" defaultValue={edit?.summary ?? ""} className="input" /></div>
          <div><label className="label">Imagem</label><input name="image" type="file" accept="image/*" className="input" /></div>
          <div><label className="label">Conteúdo (HTML)</label><textarea name="content" rows={10} defaultValue={edit?.content} className="input font-mono" /></div>
          <div><label className="label">Tags</label><input name="tags" defaultValue={edit?.tags.join(", ")} className="input" /></div>
          <button className="btn">Salvar</button>
        </form>
      </div>
    </>
  );
}
