import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { deleteBrand, saveBrand } from "@/app/actions/admin";
import { Flash } from "@/components/PanelShell";

export default async function Marcas({ searchParams }: PageProps<"/admin/marcas">) {
  const sp = await searchParams;
  const [brands, cats] = await Promise.all([
    db.brand.findMany({ include: { categories: true, _count: { select: { products: true } } }, orderBy: { name: "asc" } }),
    db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: "asc" } }),
  ]);
  const edit = sp.editar ? brands.find((b) => b.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Marcas</h1>
      <Flash show={sp.salvo}>Marca salva.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <table className="table card p-0"><thead><tr><th>ID</th><th>Nome</th><th>Categorias</th><th>Produtos</th><th>Status</th><th>Data</th><th /></tr></thead>
          <tbody>{brands.map((b) => (
            <tr key={b.id}><td>{b.id}</td><td>{b.name}</td><td>{b.categories.map((c) => c.name).join(", ")}</td><td>{b._count.products}</td><td>{b.active ? "Ativa" : "Inativa"}</td><td>{dateBR(b.createdAt)}</td>
              <td className="whitespace-nowrap"><Link href={`/admin/marcas?editar=${b.id}`} className="text-brand">Editar</Link><form action={deleteBrand} className="ml-2 inline"><input type="hidden" name="id" value={b.id} /><button className="text-red-600">Excluir</button></form></td></tr>
          ))}</tbody></table>
        <form action={saveBrand} className="card h-fit space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar marca" : "Adicionar marca"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Nome</label><input name="name" required defaultValue={edit?.name} className="input" /></div>
          <div><label className="label">Logotipo</label><input name="logo" type="file" accept="image/*" className="input" /></div>
          <div><label className="label">Categorias</label><div className="grid grid-cols-2 gap-1 text-sm">{cats.map((c) => <label key={c.id} className="flex items-center gap-1"><input type="checkbox" name="categoryIds" value={c.id} defaultChecked={edit?.categories.some((x) => x.id === c.id)} />{c.name}</label>)}</div></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edit?.active ?? true} /> Ativa</label>
          <button className="btn">Salvar</button>
        </form>
      </div>
    </>
  );
}
