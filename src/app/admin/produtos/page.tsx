import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateBR, PRODUCT_STATUS, productUrl } from "@/lib/format";
import { adminProductAction } from "@/app/actions/admin";
import { CsvLink } from "@/components/CsvLink";
import type { Prisma } from "@/generated/prisma/client";

const LISTS: Record<string, [string, Prisma.ProductWhereInput]> = {
  all: ["Produtos", { status: { notIn: ["DELETED", "DRAFT"] } }],
  pending: ["Produtos pendentes", { status: "PENDING" }],
  hidden: ["Produtos ocultos", { visible: false, status: { not: "DELETED" } }],
  sold: ["Produtos vendidos", { isSold: true }],
  drafts: ["Rascunhos", { status: "DRAFT" }],
  deleted: ["Produtos excluídos", { status: "DELETED" }],
  special: ["Produtos em promoção", { isSpecialOffer: true, status: "ACTIVE" }],
  featured: ["Produtos em destaque", { featuredUntil: { gt: new Date() } }],
};

export default async function AdminProdutos({ searchParams }: PageProps<"/admin/produtos">) {
  const sp = await searchParams;
  const list = LISTS[String(sp.list ?? "all")] ? String(sp.list ?? "all") : "all";
  const q = String(sp.q ?? ""), cat = String(sp.categoria ?? ""), shop = String(sp.loja ?? ""), stock = String(sp.estoque ?? "");
  const [cats, shops] = await Promise.all([db.category.findMany({ where: { parentId: null }, orderBy: { sortOrder: "asc" } }), db.shop.findMany({ orderBy: { name: "asc" } })]);
  const products = await db.product.findMany({
    where: {
      AND: [LISTS[list][1],
        q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { sku: q }] } : {},
        cat ? { OR: [{ categoryId: Number(cat) }, { category: { parentId: Number(cat) } }] } : {},
        shop ? { shopId: Number(shop) } : {},
        stock === "in" ? { stock: { gt: 0 } } : stock === "out" ? { stock: { lte: 0 } } : {}],
    },
    include: { category: true, shop: true }, orderBy: { createdAt: "desc" }, take: 300,
  });
  const backUrl = `/admin/produtos?list=${list}`;
  const rows = products.map((p) => [p.id, p.title, p.sku ?? "", p.category?.name ?? "", p.shop.name, Number(p.price), p.stock, PRODUCT_STATUS[p.status]]);
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">{LISTS[list][0]}</h1><CsvLink filename="produtos.csv" header={["ID", "Produto", "SKU", "Categoria", "Loja", "Preço", "Estoque", "Status"]} rows={rows} /></div>
      <div className="mb-3 flex flex-wrap gap-2">{Object.entries(LISTS).map(([k, [l]]) => <Link key={k} href={`/admin/produtos?list=${k}`} className={k === list ? "btn btn-sm" : "btn-gray"}>{l}</Link>)}</div>
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="list" value={list} />
        <select name="categoria" defaultValue={cat} className="input w-44"><option value="">Categoria</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="loja" defaultValue={shop} className="input w-44"><option value="">Loja</option>{shops.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select name="estoque" defaultValue={stock} className="input w-36"><option value="">Estoque</option><option value="in">Em estoque</option><option value="out">Esgotado</option></select>
        <input name="q" defaultValue={q} placeholder="Título ou SKU" className="input w-56" /><button className="btn-gray">Filtro</button>
      </form>
      <form action={adminProductAction}>
        <input type="hidden" name="back" value={backUrl} />
        <div className="mb-2 flex flex-wrap items-center gap-2 text-sm">
          <span>Com selecionados:</span>
          {list === "pending" && <button name="action" value="approve" className="btn btn-sm">Aprovar</button>}
          <button name="action" value="feature" className="btn-gray">Destacar 30 dias</button>
          <button name="action" value="special" className="btn-gray">Marcar promoção</button>
          <button name="action" value="hide" className="btn-gray">Ocultar</button>
          {list === "deleted" ? <><button name="action" value="restore" className="btn-gray">Restaurar</button><button name="action" value="purge" className="btn-gray text-red-600">Excluir definitivamente</button></> : <button name="action" value="delete" className="btn-gray text-red-600">Excluir</button>}
        </div>
        <div className="card overflow-x-auto p-0"><table className="table">
          <thead><tr><th /><th>ID</th><th>Produto</th><th>SKU</th><th>Categoria</th><th>Loja</th><th>Preço</th><th>Estoque</th><th>Status</th><th>Views</th><th>Data</th><th>Opções</th></tr></thead>
          <tbody>{products.map((p) => (
            <tr key={p.id}><td><input type="checkbox" name="ids" value={p.id} /></td><td>{p.id}</td>
              <td><Link href={productUrl(p)} target="_blank" className="hover:text-brand">{p.title}</Link>
                {p.featuredUntil && p.featuredUntil > new Date() && <span className="badge ml-1">Destaque até {dateBR(p.featuredUntil)}</span>}
                {p.isSpecialOffer && <span className="badge ml-1">Promoção</span>}{!p.visible && <span className="badge ml-1">Oculto</span>}</td>
              <td>{p.sku}</td><td>{p.category?.name}</td><td>{p.shop.name}</td><td>{brl(p.priceDiscounted ?? p.price)}</td><td>{p.stock}</td><td>{PRODUCT_STATUS[p.status]}</td><td>{p.pageViews}</td><td>{dateBR(p.createdAt)}</td>
              <td className="whitespace-nowrap text-xs">
                {p.isSpecialOffer && <button name="action" value="unspecial" className="mr-2 text-gray-600" form={`f${p.id}`}>Tirar promoção</button>}
                {p.featuredUntil && <button name="action" value="unfeature" className="mr-2 text-gray-600" form={`f${p.id}`}>Tirar destaque</button>}
                {!p.visible && <button name="action" value="show" className="mr-2 text-gray-600" form={`f${p.id}`}>Mostrar</button>}
                {p.status === "PENDING" && <button name="action" value="approve" className="text-brand" form={`f${p.id}`}>Aprovar</button>}
              </td></tr>
          ))}</tbody></table></div>
      </form>
      {products.map((p) => <form key={p.id} id={`f${p.id}`} action={adminProductAction}><input type="hidden" name="id" value={p.id} /><input type="hidden" name="back" value={backUrl} /></form>)}
      {list === "pending" && products.length > 0 && (
        <form action={adminProductAction} className="card mt-4 flex flex-wrap items-end gap-2">
          <input type="hidden" name="action" value="reject" /><input type="hidden" name="back" value={backUrl} />
          <div><label className="label">Rejeitar produto (ID)</label><input name="id" required className="input w-28" /></div>
          <div className="flex-1"><label className="label">Motivo</label><input name="reason" className="input" /></div>
          <button className="btn-gray">Rejeitar</button>
        </form>
      )}
    </>
  );
}
