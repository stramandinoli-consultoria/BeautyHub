import Link from "next/link";
import { Fragment } from "react";
import { categoryTree, type CategoryNode } from "@/lib/catalog";
import { db } from "@/lib/db";
import { deleteCategory } from "@/app/actions/categories";

function Rows({ nodes, depth, counts }: { nodes: CategoryNode[]; depth: number; counts: Map<number, number> }) {
  return nodes.map((c) => (
    <Fragment key={c.id}>
      <tr>
        <td>{c.id}</td>
        <td style={{ paddingLeft: 12 + depth * 20 }}>{depth > 0 && "↳ "}<Link href={`/admin/categorias/${c.id}`} className="text-brand">{c.name}</Link></td>
        <td>{c.slug}</td><td>{c.order}</td><td>{counts.get(c.id) ?? 0}</td>
        <td className="text-xs">{c.raw.visibility ? "Visível" : "Oculta"}{c.show_on_main_menu ? " · Menu" : ""}{c.raw.is_featured ? " · Destaque" : ""}{c.raw.show_products_on_index ? " · Na home" : ""}</td>
        <td>{!c.children.length && <form action={deleteCategory}><input type="hidden" name="id" value={c.id} /><button className="text-red-600">Excluir</button></form>}</td>
      </tr>
      <Rows nodes={c.children} depth={depth + 1} counts={counts} />
    </Fragment>
  ));
}

export default async function Categorias() {
  const [tree, counts] = await Promise.all([categoryTree(false), db.products.groupBy({ by: ["category_id"], where: { is_deleted: false }, _count: true })]);
  const map = new Map(counts.map((c) => [c.category_id ?? 0, c._count]));
  return (
    <div className="card">
      <div className="mb-4 flex justify-between"><h1 className="text-xl font-bold">Categorias</h1><Link href="/admin/categorias/novo" className="btn">+ Adicionar categoria</Link></div>
      <table className="table"><thead><tr><th>ID</th><th>Nome</th><th>Slug</th><th>Ordem</th><th>Produtos</th><th>Opções</th><th /></tr></thead>
        <tbody><Rows nodes={tree.roots} depth={0} counts={map} /></tbody></table>
    </div>
  );
}
