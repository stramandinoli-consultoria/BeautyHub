import Link from "next/link";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR, PRODUCT_STATUS, productUrl } from "@/lib/format";
import { productQuickAction } from "@/app/actions/seller";
import { Flash } from "@/components/PanelShell";
import type { Prisma } from "@/generated/prisma/client";

const TABS: [string, string, Prisma.ProductWhereInput][] = [
  ["", "Todos", { status: { not: "DELETED" } }],
  ["pendentes", "Pendentes", { status: "PENDING" }],
  ["ocultos", "Ocultos", { visible: false, status: { not: "DELETED" } }],
  ["vendidos", "Vendidos", { isSold: true }],
  ["rascunhos", "Rascunhos", { status: "DRAFT" }],
];

export default async function Produtos({ searchParams }: PageProps<"/dashboard/produtos">) {
  const { shop } = await requireSeller();
  const sp = await searchParams;
  const tab = TABS.find((t) => t[0] === (sp.st ?? "")) ?? TABS[0];
  const q = String(sp.q ?? "");
  const products = await db.product.findMany({
    where: { shopId: shop.id, ...tab[2], ...(q ? { title: { contains: q, mode: "insensitive" } } : {}) },
    include: { category: true }, orderBy: { createdAt: "desc" }, take: 200,
  });
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Produtos</h1><Link href="/dashboard/adicionar-produto" className="btn">Adicionar produto</Link></div>
      <Flash show={sp.salvo}>Produto salvo.</Flash>
      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map(([k, l]) => <Link key={k} href={`/dashboard/produtos${k ? `?st=${k}` : ""}`} className={k === tab[0] ? "btn btn-sm" : "btn-gray"}>{l}</Link>)}
        <form className="ml-auto flex gap-2"><input type="hidden" name="st" value={tab[0]} /><input name="q" defaultValue={q} placeholder="Buscar" className="input" /><button className="btn-gray">Filtro</button></form>
      </div>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>ID</th><th>Produto</th><th>SKU</th><th>Categoria</th><th>Preço</th><th>Estoque</th><th>Status</th><th>Visualizações</th><th>Data</th><th>Opções</th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>{p.id}</td><td><Link href={productUrl(p)} className="hover:text-brand">{p.title}</Link>{!p.visible && <span className="badge ml-1">Oculto</span>}</td>
                <td>{p.sku}</td><td>{p.category?.name}</td><td>{brl(p.priceDiscounted ?? p.price)}</td><td>{p.stock}</td>
                <td>{PRODUCT_STATUS[p.status]}{p.rejectReason && p.status === "REJECTED" && <p className="text-xs text-red-600">{p.rejectReason}</p>}</td>
                <td>{p.pageViews}</td><td>{dateBR(p.createdAt)}</td>
                <td className="whitespace-nowrap">
                  <Link href={`/dashboard/editar-produto/${p.id}`} className="text-brand">Editar</Link>
                  {[[p.visible ? "hide" : "show", p.visible ? "Ocultar" : "Mostrar"], ["sold", p.isSold ? "Disponível" : "Vendido"], ["delete", "Excluir"]].map(([a, l]) => (
                    <form key={a} action={productQuickAction} className="ml-2 inline"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="action" value={a} /><button className="text-gray-600 hover:underline">{l}</button></form>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
