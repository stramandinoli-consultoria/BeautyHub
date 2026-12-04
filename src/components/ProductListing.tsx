import Link from "next/link";
import { db } from "@/lib/db";
import { ProductGrid } from "./ProductCard";
import { cardInclude, publicProductWhere } from "@/lib/queries";
import type { Prisma } from "@/generated/prisma/client";

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
const PER_PAGE = 20;

export async function ProductListing({ basePath, searchParams, baseWhere = {}, title, showShopFilter = true }: {
  basePath: string; searchParams: SP; baseWhere?: Prisma.ProductWhereInput; title: string; showShopFilter?: boolean;
}) {
  const q = one(searchParams.q), sort = one(searchParams.ordem), min = one(searchParams.min), max = one(searchParams.max);
  const marca = one(searchParams.marca), uf = one(searchParams.uf), page = Math.max(1, Number(one(searchParams.pagina) || 1));
  const where: Prisma.ProductWhereInput = {
    AND: [
      publicProductWhere, baseWhere,
      q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { tags: { has: q.toLowerCase() } }] } : {},
      marca ? { brand: { slug: marca } } : {},
      min ? { price: { gte: Number(min) } } : {},
      max ? { price: { lte: Number(max) } } : {},
      uf ? { shop: { user: { state: { uf } } } } : {},
      one(searchParams.promocao) ? { isSpecialOffer: true } : {},
      one(searchParams.destaque) ? { featuredUntil: { gt: new Date() } } : {},
    ],
  };
  const orderBy: Prisma.ProductOrderByWithRelationInput[] =
    sort === "menor-preco" ? [{ price: "asc" }] : sort === "maior-preco" ? [{ price: "desc" }] : sort === "mais-vistos" ? [{ pageViews: "desc" }] : [{ featuredUntil: { sort: "desc", nulls: "last" } }, { createdAt: "desc" }];
  const [products, total, brands, states] = await Promise.all([
    db.product.findMany({ where, include: cardInclude, orderBy, take: PER_PAGE, skip: (page - 1) * PER_PAGE }),
    db.product.count({ where }),
    db.brand.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    showShopFilter ? db.state.findMany({ orderBy: { name: "asc" } }) : Promise.resolve([]),
  ]);
  const pages = Math.ceil(total / PER_PAGE);
  const qs = (p: number) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries(searchParams)) if (one(v) && k !== "pagina") u.set(k, one(v));
    u.set("pagina", String(p));
    return `${basePath}?${u}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">{title} <span className="text-base font-normal text-gray-500">({total})</span></h1>
      <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
        <form className="space-y-4 text-sm">
          <div><label className="label">Palavra-chave</label><input name="q" defaultValue={q} className="input" /></div>
          <div>
            <label className="label">Ordenar</label>
            <select name="ordem" defaultValue={sort} className="input">
              <option value="">Mais recente</option>
              <option value="menor-preco">Menor preço</option>
              <option value="maior-preco">Preço mais alto</option>
              <option value="mais-vistos">Mais vistos</option>
            </select>
          </div>
          <div>
            <label className="label">Preço (R$)</label>
            <div className="flex gap-2"><input name="min" defaultValue={min} placeholder="Mín" className="input" /><input name="max" defaultValue={max} placeholder="Máx" className="input" /></div>
          </div>
          <div>
            <label className="label">Marca</label>
            <select name="marca" defaultValue={marca} className="input">
              <option value="">Todas</option>
              {brands.map((b) => <option key={b.id} value={b.slug}>{b.name}</option>)}
            </select>
          </div>
          {showShopFilter && (
            <div>
              <label className="label">Localização (estado)</label>
              <select name="uf" defaultValue={uf} className="input">
                <option value="">Todo o Brasil</option>
                {states.map((s) => <option key={s.id} value={s.uf}>{s.name}</option>)}
              </select>
            </div>
          )}
          <button className="btn w-full">Filtrar</button>
          <Link href={basePath} className="block text-center text-xs text-gray-500 hover:underline">Limpar filtros</Link>
        </form>
        <div>
          <ProductGrid products={products} />
          {pages > 1 && (
            <nav className="mt-8 flex justify-center gap-2">
              {Array.from({ length: pages }, (_, i) => i + 1).map((p) => (
                <Link key={p} href={qs(p)} className={p === page ? "btn btn-sm" : "btn-gray"}>{p}</Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
