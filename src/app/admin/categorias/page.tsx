import Link from "next/link";
import { db } from "@/lib/db";
import { deleteCategory, saveCategory } from "@/app/actions/admin";
import { Flash } from "@/components/PanelShell";

export default async function Categorias({ searchParams }: PageProps<"/admin/categorias">) {
  const sp = await searchParams;
  const cats = await db.category.findMany({ include: { parent: true, _count: { select: { products: true } } }, orderBy: [{ parentId: { sort: "asc", nulls: "first" } }, { sortOrder: "asc" }] });
  const edit = sp.editar ? cats.find((c) => c.id === Number(sp.editar)) : undefined;
  const parents = cats.filter((c) => !c.parentId);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Categorias</h1>
      <Flash show={sp.salvo}>Categoria salva.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="card overflow-x-auto p-0"><table className="table">
          <thead><tr><th>ID</th><th>Nome</th><th>Pai</th><th>Ordem</th><th>Produtos</th><th>Menu</th><th>Destaque</th><th>Visível</th><th /></tr></thead>
          <tbody>{cats.map((c) => (
            <tr key={c.id}><td>{c.id}</td><td className={c.parentId ? "pl-6" : "font-semibold"}>{c.name}</td><td>{c.parent?.name}</td><td>{c.sortOrder}</td><td>{c._count.products}</td>
              <td>{c.showOnMainMenu ? "Sim" : "Não"}</td><td>{c.featured ? "Sim" : "Não"}</td><td>{c.visible ? "Sim" : "Não"}</td>
              <td className="whitespace-nowrap"><Link href={`/admin/categorias?editar=${c.id}`} className="text-brand">Editar</Link>
                <form action={deleteCategory} className="ml-2 inline"><input type="hidden" name="id" value={c.id} /><button className="text-red-600">Excluir</button></form></td></tr>
          ))}</tbody></table></div>
        <form action={saveCategory} className="card h-fit space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? `Editar: ${edit.name}` : "Adicionar categoria"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Nome</label><input name="name" required defaultValue={edit?.name} className="input" /></div>
          <div><label className="label">Slug (vazio = automático)</label><input name="slug" defaultValue={edit?.slug} className="input" /></div>
          <div><label className="label">Categoria pai</label><select name="parentId" defaultValue={edit?.parentId ?? ""} className="input"><option value="">Nenhuma (principal)</option>{parents.filter((p) => p.id !== edit?.id).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
          <div><label className="label">Título (meta)</label><input name="metaTitle" defaultValue={edit?.metaTitle ?? ""} className="input" /></div>
          <div><label className="label">Descrição (meta)</label><input name="metaDescription" defaultValue={edit?.metaDescription ?? ""} className="input" /></div>
          <div><label className="label">Palavras-chave (meta)</label><input name="keywords" defaultValue={edit?.keywords ?? ""} className="input" /></div>
          <div><label className="label">Ordem</label><input name="sortOrder" type="number" defaultValue={edit?.sortOrder ?? 0} className="input" /></div>
          <div><label className="label">Imagem</label><input name="image" type="file" accept="image/*" className="input" /></div>
          {[["visible", "Visível", edit?.visible ?? true], ["showOnMainMenu", "Mostrar no menu principal", edit?.showOnMainMenu ?? true], ["featured", "Bloco na página inicial", edit?.featured ?? false]].map(([n, l, v]) => (
            <label key={n as string} className="flex items-center gap-2 text-sm"><input type="checkbox" name={n as string} defaultChecked={v as boolean} /> {l as string}</label>
          ))}
          <div className="flex gap-2"><button className="btn">Salvar</button>{edit && <Link href="/admin/categorias" className="btn-gray">Cancelar</Link>}</div>
        </form>
      </div>
    </>
  );
}
