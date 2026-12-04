import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { categoryTree, descendantIds } from "@/lib/catalog";
import { rebrand } from "@/lib/settings";
import { Listing } from "@/components/Listing";
import { ProductPage } from "@/components/ProductPage";

export const dynamic = "force-dynamic";

/** Mesma resolução de URL do original: página institucional, categoria (/pai/filha) ou produto (/slug-do-produto). */
async function resolve(slug: string[]) {
  const last = decodeURIComponent(slug[slug.length - 1]);
  if (slug.length === 1) {
    const page = await db.pages.findFirst({ where: { slug: last, lang_id: LANG_ID, visibility: true } });
    if (page) return { kind: "page" as const, page };
  }
  const tree = await categoryTree();
  const cat = tree.bySlug.get(last.toLowerCase());
  if (cat) return { kind: "category" as const, cat };
  if (slug.length === 1) {
    const product = await db.products.findFirst({ where: { slug: last, is_deleted: false } });
    if (product) return { kind: "product" as const, product };
  }
  return null;
}

export async function generateMetadata({ params }: PageProps<"/[...slug]">): Promise<Metadata> {
  const r = await resolve((await params).slug);
  if (!r) return {};
  if (r.kind === "page") return { title: r.page.title, description: r.page.description, keywords: r.page.keywords };
  if (r.kind === "category") return { title: r.cat.raw.title_meta_tag || r.cat.name, description: r.cat.raw.description, keywords: r.cat.raw.keywords };
  const d = await db.product_details.findFirst({ where: { product_id: r.product.id, lang_id: LANG_ID } });
  return { title: d?.title ?? undefined, description: d?.short_description ?? undefined };
}

export default async function CatchAll({ params, searchParams }: PageProps<"/[...slug]">) {
  const { slug } = await params;
  const r = await resolve(slug);
  if (!r) notFound();
  if (r.kind === "page") {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        {r.page.title_active !== false && <h1 className="mb-4 text-2xl font-bold">{r.page.title}</h1>}
        <div className="prose-content" dangerouslySetInnerHTML={{ __html: rebrand(r.page.page_content) }} />
      </div>
    );
  }
  if (r.kind === "category") {
    const ids = descendantIds(r.cat);
    return (
      <Listing title={r.cat.name} base={`/${slug.join("/")}`} sp={await searchParams} category={r.cat}
        description={r.cat.raw.show_description ? r.cat.raw.description : null} where={{ category_id: { in: ids } }} />
    );
  }
  return <ProductPage productId={r.product.id} />;
}
