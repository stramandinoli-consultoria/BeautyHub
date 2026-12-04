import Link from "next/link";
import { db } from "@/lib/db";
import { savePage } from "@/app/actions/admin";
import { DeleteButton } from "@/components/DeleteButton";
import { Flash } from "@/components/PanelShell";

export default async function Paginas({ searchParams }: PageProps<"/admin/paginas">) {
  const sp = await searchParams;
  const pages = await db.page.findMany({ orderBy: { title: "asc" } });
  const edit = sp.editar ? pages.find((p) => p.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Páginas</h1>
      <Flash show={sp.salvo}>Página salva.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_480px]">
        <table className="table card h-fit p-0"><thead><tr><th>Título</th><th>URL</th><th>Local</th><th>Visível</th><th>Tipo</th><th /></tr></thead>
          <tbody>{pages.map((p) => (
            <tr key={p.id}><td>{p.title}</td><td><a href={`/${p.slug}`} target="_blank" className="text-brand">/{p.slug}</a></td><td>{p.location}</td><td>{p.visible ? "Sim" : "Não"}</td><td>{p.isDefault ? "Padrão" : "Personalizada"}</td>
              <td className="whitespace-nowrap"><Link href={`/admin/paginas?editar=${p.id}`} className="mr-2 text-brand">Editar</Link>{!p.isDefault && <DeleteButton model="page" id={p.id} back="/admin/paginas" />}</td></tr>
          ))}</tbody></table>
        <form action={savePage} className="card space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar página" : "Adicionar página"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Título</label><input name="title" required defaultValue={edit?.title} className="input" /></div>
          <div><label className="label">Slug</label><input name="slug" defaultValue={edit?.slug} className="input" /></div>
          <div><label className="label">Local</label><select name="location" defaultValue={edit?.location ?? "footer"} className="input"><option value="footer">Rodapé</option><option value="top">Menu superior</option><option value="none">Nenhum (só link)</option></select></div>
          <div><label className="label">Conteúdo (HTML)</label><textarea name="content" rows={10} defaultValue={edit?.content} className="input font-mono" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="visible" defaultChecked={edit?.visible ?? true} /> Visível</label>
          <button className="btn">Salvar</button>
        </form>
      </div>
    </>
  );
}
