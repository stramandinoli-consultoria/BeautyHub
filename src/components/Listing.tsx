import Link from "next/link";
import { db } from "@/lib/db";
import { brandName, cards, categoryTree, publicProductWhere, type CategoryNode } from "@/lib/catalog";
import { getConfig } from "@/lib/settings";
import { LANG_ID, pickLang } from "@/lib/php";
import { ProductGrid } from "@/components/ProductCard";
import { Pagination, pageOf } from "@/components/Pagination";
import type { Prisma } from "@/generated/prisma/client";

type SP = Record<string, string | string[] | undefined>;
const str = (v: unknown) => (typeof v === "string" ? v : "");

export const SORTS: Record<string, { label: string; orderBy: Prisma.productsOrderByWithRelationInput[] }> = {
  most_recent: { label: "Mais recentes", orderBy: [{ created_at: "desc" }] },
  lowest_price: { label: "Menor preço", orderBy: [{ price_discounted: "asc" }] },
  highest_price: { label: "Maior preço", orderBy: [{ price_discounted: "desc" }] },
  rating: { label: "Mais bem avaliados", orderBy: [{ rating: "desc" }] },
  most_viewed: { label: "Mais vistos", orderBy: [{ pageviews: "desc" }] },
};

/** Listagem de produtos com os filtros do original: busca, categoria, marca, faixa de preço, campos personalizados e ordenação. */
export async function Listing({ title, base, sp, where = {}, category, description }: { title: string; base: string; sp: SP; where?: Prisma.productsWhereInput; category?: CategoryNode; description?: string | null }) {
  const cfg = await getConfig();
  const perPage = cfg.product.pagination_per_page || 60;
  const page = pageOf(sp);
  const and: Prisma.productsWhereInput[] = [where];
  const search = str(sp.search).trim();
  if (search) {
    and.push({ OR: [{ details: { some: { title: { contains: search, mode: "insensitive" } } } }, { sku: { contains: search, mode: "insensitive" } }, { tags: { some: { tag: { contains: search, mode: "insensitive" } } } }] });
  }
  const brandIds = str(sp.marca).split(",").map(Number).filter(Boolean);
  if (brandIds.length) and.push({ brand_id: { in: brandIds } });
  const pMin = Number(str(sp.p_min).replace(",", ".")), pMax = Number(str(sp.p_max).replace(",", "."));
  if (pMin > 0) and.push({ price_discounted: { gte: BigInt(Math.round(pMin * 100)) } });
  if (pMax > 0) and.push({ price_discounted: { lte: BigInt(Math.round(pMax * 100)) } });
  if (sp.ofertas) and.push({ is_special_offer: true });
  if (sp.destaque) and.push({ is_promoted: true });
  const filterFields = await db.custom_fields.findMany({ where: { is_product_filter: true, status: true }, include: { options: true }, orderBy: { field_order: "asc" } });
  for (const f of filterFields) {
    const v = str(sp[f.product_filter_key ?? `f${f.id}`]);
    if (v) and.push({ custom_values: { some: { field_id: f.id, OR: [{ selected_option_id: Number(v) || -1 }, { field_value: v }] } } });
  }
  const sortKey = SORTS[str(sp.sort)] ? str(sp.sort) : "most_recent";
  const full: Prisma.productsWhereInput = { AND: and };
  const [items, total, brands, tree] = await Promise.all([
    cards({ where: full, orderBy: [{ is_promoted: "desc" }, ...SORTS[sortKey].orderBy], take: perPage, skip: (page - 1) * perPage }),
    db.products.count({ where: { AND: [publicProductWhere, full] } }),
    db.brands.findMany({ where: { products: { some: { AND: [publicProductWhere, where] } } }, orderBy: { name: "asc" } }),
    categoryTree(),
  ]);
  const subcats = category ? category.children : tree.roots;
  const keep = (extra: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(sp)) if (typeof v === "string" && v && k !== "page") q.set(k, v);
    for (const [k, v] of Object.entries(extra)) { if (v) q.set(k, v); else q.delete(k); }
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-2 text-xs text-gray-500"><Link href="/">Início</Link>{category && <> / {category.name}</>}</nav>
      <h1 className="text-2xl font-bold">{title}</h1>
      {description && <div className="prose-content mt-2 text-sm text-gray-600" dangerouslySetInnerHTML={{ __html: description }} />}
      <div className="mt-6 flex flex-col gap-6 md:flex-row">
        <aside className="w-full shrink-0 space-y-6 text-sm md:w-60">
          {subcats.length > 0 && (
            <div>
              <h3 className="mb-2 font-semibold">Categorias</h3>
              <ul className="space-y-1">{subcats.map((c) => <li key={c.id}><Link href={`${category ? base : ""}/${c.slug}`} className="hover:text-brand">{c.name}</Link></li>)}</ul>
            </div>
          )}
          <form action={base} className="space-y-4">
            {search && <input type="hidden" name="search" value={search} />}
            <input type="hidden" name="sort" value={sortKey} />
            <div>
              <h3 className="mb-2 font-semibold">Preço (R$)</h3>
              <div className="flex gap-2"><input name="p_min" defaultValue={str(sp.p_min)} placeholder="Mín" className="input" /><input name="p_max" defaultValue={str(sp.p_max)} placeholder="Máx" className="input" /></div>
            </div>
            {brands.length > 0 && cfg.product.brand_status && (
              <div>
                <h3 className="mb-2 font-semibold">Marca</h3>
                <select name="marca" defaultValue={str(sp.marca)} className="select"><option value="">Todas</option>{brands.map((b) => <option key={b.id} value={b.id}>{brandName(b)}</option>)}</select>
              </div>
            )}
            {filterFields.map((f) => (
              <div key={f.id}>
                <h3 className="mb-2 font-semibold">{pickLang(f.name_array, "name")}</h3>
                <select name={f.product_filter_key ?? `f${f.id}`} defaultValue={str(sp[f.product_filter_key ?? `f${f.id}`])} className="select">
                  <option value="">Todos</option>
                  {f.options.map((o) => <option key={o.id} value={o.id}>{pickLang(o.name_data, "name") || o.option_key}</option>)}
                </select>
              </div>
            ))}
            <button className="btn w-full">Filtrar</button>
          </form>
        </aside>
        <div className="flex-1">
          <div className="mb-4 flex items-center justify-between text-sm">
            <span className="text-gray-500">{total} produto(s)</span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(SORTS).map(([k, s]) => <Link key={k} href={keep({ sort: k })} className={k === sortKey ? "font-semibold text-brand" : "text-gray-600"}>{s.label}</Link>)}
            </div>
          </div>
          <ProductGrid products={items} cols={4} />
          <Pagination page={page} pages={Math.ceil(total / perPage)} params={sp} base={base} />
        </div>
      </div>
    </div>
  );
}

export { LANG_ID };
