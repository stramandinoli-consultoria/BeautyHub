import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { categoryTree, imageUrl } from "@/lib/catalog";
import { brl, dateBR } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";
import { StatusBadge } from "@/components/StatusBadge";
import { MenuPop } from "@/components/MenuPop";
import { adminProductAction, deleteProduct, restoreProduct } from "@/app/actions/products";
import type { Prisma } from "@/generated/prisma/client";

export const LISTS: Record<string, { label: string; where: Prisma.productsWhereInput }> = {
  todos: { label: "Todos", where: { is_deleted: false, is_draft: false } },
  pendentes: { label: "Pendentes", where: { status: false, is_deleted: false, is_draft: false, is_rejected: false } },
  ativos: { label: "Ativos", where: { status: true, visibility: true, is_deleted: false, is_draft: false } },
  ocultos: { label: "Ocultos", where: { visibility: false, is_deleted: false, is_draft: false } },
  recusados: { label: "Recusados", where: { is_rejected: true, is_deleted: false } },
  vendidos: { label: "Vendidos", where: { is_sold: true, is_deleted: false } },
  rascunhos: { label: "Rascunhos", where: { is_draft: true, is_deleted: false } },
  excluidos: { label: "Excluídos", where: { is_deleted: true } },
  destaque: { label: "Em destaque", where: { is_promoted: true, is_deleted: false } },
  ofertas: { label: "Ofertas especiais", where: { is_special_offer: true, is_deleted: false } },
  "sem-estoque": { label: "Sem estoque", where: { stock: { lte: 0 }, is_deleted: false, product_type: "physical" } },
};

type SP = Record<string, string | string[] | undefined>;

export async function ProductTable({ sp, base, sellerId, admin }: { sp: SP; base: string; sellerId?: number; admin?: boolean }) {
  const lista = typeof sp.lista === "string" && LISTS[sp.lista] ? sp.lista : "todos";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const cat = Number(sp.categoria) || 0;
  const loja = Number(sp.loja) || 0;
  const page = pageOf(sp);
  const and: Prisma.productsWhereInput[] = [LISTS[lista].where];
  if (sellerId) and.push({ user_id: sellerId });
  if (loja) and.push({ user_id: loja });
  if (cat) and.push({ category_id: cat });
  if (typeof sp.tipo === "string" && sp.tipo) and.push({ product_type: sp.tipo });
  if (q) and.push({ OR: [{ details: { some: { title: { contains: q, mode: "insensitive" } } } }, { sku: { contains: q, mode: "insensitive" } }, ...(/^\d+$/.test(q) ? [{ id: BigInt(q) }] : [])] });
  const where = { AND: and };
  const [rows, total, tree, sellers] = await Promise.all([
    db.products.findMany({ where, include: { details: { where: { lang_id: LANG_ID } }, images: { where: { is_main: true }, take: 1 }, seller: { select: { username: true } } }, orderBy: { id: "desc" }, take: 30, skip: (page - 1) * 30 }),
    db.products.count({ where }), categoryTree(false),
    admin ? db.users.findMany({ where: { role_id: { in: [1, 2] } }, select: { id: true, username: true }, orderBy: { username: "asc" } }) : [],
  ]);
  const editBase = admin ? "/admin/produtos" : "/dashboard/produtos";
  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div><h1 className="text-xl font-bold">Produtos</h1><p className="text-sm text-slate-500">{LISTS[lista].label} · {total.toLocaleString("pt-BR")} encontrados</p></div>
        <Link href={`${editBase}/novo`} className="btn">+ Adicionar produto</Link>
      </div>
      <div className="mb-3 flex flex-wrap gap-1 text-sm">{Object.entries(LISTS).map(([k, l]) => <Link key={k} href={`${base}?lista=${k}`} className={k === lista ? "btn btn-sm" : "btn-gray"}>{l.label}</Link>)}</div>
      <form className="panel-filters mb-4 flex flex-wrap gap-2">
        <input type="hidden" name="lista" value={lista} />
        <input name="q" defaultValue={q} placeholder="Título, SKU ou ID" className="input w-56" />
        <select name="categoria" defaultValue={cat || ""} className="select w-48"><option value="">Todas as categorias</option>{[...tree.byId.values()].map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <select name="tipo" defaultValue={typeof sp.tipo === "string" ? sp.tipo : ""} className="select w-36"><option value="">Todos os tipos</option><option value="physical">Físico</option><option value="digital">Digital</option></select>
        {admin && <select name="loja" defaultValue={loja || ""} className="select w-48"><option value="">Todas as lojas</option>{sellers.map((s) => <option key={s.id} value={s.id}>{s.username}</option>)}</select>}
        <button className="btn-gray">Filtrar</button>
      </form>
      <div className="overflow-x-auto">
        <table className="table" data-testid="product-table">
          <thead><tr><th>ID</th><th /><th>Produto</th>{admin && <th>Loja</th>}<th>Preço</th><th>Estoque</th><th>Status</th><th>Data</th><th /></tr></thead>
          <tbody>
            {rows.map((p) => (
              <tr key={String(p.id)}>
                <td>{String(p.id)}</td>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <td>{p.images[0] ? <img src={imageUrl(p.images[0], "small") ?? ""} alt="" className="h-11 w-11 rounded-lg object-cover ring-1 ring-slate-200" /> : <span className="grid h-11 w-11 place-items-center rounded-lg bg-slate-100 text-lg text-slate-300">▢</span>}</td>
                <td><Link href={`${editBase}/${p.id}`} className="font-medium text-brand">{p.details[0]?.title ?? "(sem título)"}</Link><div className="text-xs text-gray-500">{p.sku}</div></td>
                {admin && <td>{p.seller?.username}</td>}
                <td>{brl(p.price_discounted ?? p.price)}</td><td>{p.stock}</td>
                <td className="text-xs">
                  <div className="flex flex-col items-start gap-1">
                    {p.is_deleted ? <StatusBadge status="cancelled" label="Excluído" /> : p.is_draft ? <StatusBadge status="refunded" label="Rascunho" />
                      : p.is_rejected ? <span title={p.reject_reason ?? ""}><StatusBadge status="failed" label="Recusado" /></span>
                      : p.status ? (p.visibility ? <StatusBadge status="completed" label="Ativo" /> : <StatusBadge status="refunded" label="Oculto" />) : <StatusBadge status="pending" label="Pendente" />}
                    {(p.is_promoted || p.is_special_offer) && <span className="text-[11px] text-slate-500">{[p.is_promoted && "★ Destaque", p.is_special_offer && "% Oferta"].filter(Boolean).join(" · ")}</span>}
                  </div>
                </td>
                <td>{dateBR(p.created_at)}</td>
                <td className="cell-actions whitespace-nowrap">
                  <div className="flex items-center justify-end gap-1.5">
                    {admin && !p.status && !p.is_deleted && <form action={adminProductAction}><input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value="approve" /><button className="btn btn-sm">Aprovar</button></form>}
                    {admin && !p.status && !p.is_rejected && !p.is_deleted && (
                      <MenuPop label="Recusar" summaryClass="btn-gray text-red-600" width={256}>
                        <form action={adminProductAction} className="space-y-2 p-3">
                          <input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value="reject" />
                          <label className="label">Motivo da recusa</label>
                          <input name="reason" placeholder="Ex.: fotos fora do padrão" className="input" />
                          <button className="btn-danger w-full">Recusar produto</button>
                        </form>
                      </MenuPop>
                    )}
                    <MenuPop label="⋯" title="Mais ações" width={200}>
                      <div className="py-1.5">
                        <Link href={`/${p.slug}`} target="_blank" className="menu-item">Ver na loja ↗</Link>
                        <Link href={`${editBase}/${p.id}`} className="menu-item">Editar</Link>
                        {admin && p.status && <form action={adminProductAction}><input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value={p.visibility ? "hide" : "show"} /><button className="menu-item">{p.visibility ? "Ocultar da loja" : "Mostrar na loja"}</button></form>}
                        {admin && <form action={adminProductAction}><input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value={p.is_promoted ? "promote_off" : "promote_on"} /><button className="menu-item">{p.is_promoted ? "Tirar destaque" : "Destacar"}</button></form>}
                        {admin && <form action={adminProductAction}><input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value={p.is_special_offer ? "special_off" : "special_on"} /><button className="menu-item">{p.is_special_offer ? "Tirar de ofertas" : "Marcar como oferta"}</button></form>}
                        <div className="my-1 border-t border-slate-100" />
                        {p.is_deleted ? (
                          admin && <><form action={restoreProduct}><input type="hidden" name="id" value={String(p.id)} /><button className="menu-item">Restaurar</button></form>
                            <form action={adminProductAction}><input type="hidden" name="id" value={String(p.id)} /><input type="hidden" name="act" value="purge" /><button className="menu-item text-red-600">Excluir de vez</button></form></>
                        ) : <form action={deleteProduct}><input type="hidden" name="id" value={String(p.id)} /><button className="menu-item text-red-600">Excluir</button></form>}
                      </div>
                    </MenuPop>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pages={Math.ceil(total / 30)} params={sp} base={base} />
    </div>
  );
}
