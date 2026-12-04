import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { ProductListing } from "@/components/ProductListing";
import { ProductPage } from "@/components/ProductPage";

/** Resolve a URL raiz: página institucional, categoria ou produto (/<slug>-<id>), como no site atual. */
async function resolve(slug: string) {
  const decoded = decodeURIComponent(slug).toLowerCase();
  const page = await db.page.findUnique({ where: { slug: decoded } });
  if (page?.visible) return { kind: "page" as const, page };
  const category = await db.category.findUnique({ where: { slug: decoded }, include: { children: true, parent: true } });
  if (category?.visible) return { kind: "category" as const, category };
  const m = decoded.match(/-(\d+)$/);
  if (m) return { kind: "product" as const, id: Number(m[1]) };
  return null;
}

export async function generateMetadata({ params }: PageProps<"/[slug]">): Promise<Metadata> {
  const r = await resolve((await params).slug);
  if (r?.kind === "page") return { title: r.page.title };
  if (r?.kind === "category") return { title: r.category.metaTitle || r.category.name, description: r.category.metaDescription ?? undefined };
  if (r?.kind === "product") {
    const p = await db.product.findUnique({ where: { id: r.id }, select: { title: true, shortDescription: true } });
    if (p) return { title: p.title, description: p.shortDescription ?? undefined };
  }
  return {};
}

export default async function SlugPage({ params, searchParams }: PageProps<"/[slug]">) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();
  if (r.kind === "page")
    return (
      <article className="mx-auto max-w-3xl px-4 py-10">
        <h1 className="mb-6 text-3xl font-bold">{r.page.title}</h1>
        <div className="prose-content" dangerouslySetInnerHTML={{ __html: r.page.content }} />
      </article>
    );
  if (r.kind === "category") {
    const ids = [r.category.id, ...r.category.children.map((c) => c.id)];
    return (
      <>
        {r.category.children.length > 0 && (
          <div className="mx-auto mt-6 flex max-w-7xl flex-wrap gap-2 px-4">
            {r.category.children.map((c) => <a key={c.id} href={`/${c.slug}`} className="badge hover:bg-brand-light">{c.name}</a>)}
          </div>
        )}
        <ProductListing basePath={`/${r.category.slug}`} searchParams={await searchParams} baseWhere={{ categoryId: { in: ids } }} title={r.category.name} />
      </>
    );
  }
  return <ProductPage id={r.id} searchParams={await searchParams} />;
}
