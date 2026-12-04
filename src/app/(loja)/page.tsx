import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { brandName, cards, categoryTree, descendantIds } from "@/lib/catalog";
import { mediaUrl } from "@/lib/settings";
import { ProductGrid } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

async function Banners({ location }: { location: string }) {
  const banners = await db.homepage_banners.findMany({ where: { banner_location: location, lang_id: LANG_ID }, orderBy: { banner_order: "asc" } });
  if (!banners.length) return null;
  return (
    <div className="my-6 flex flex-wrap gap-4">
      {banners.map((b) => (
        <a key={b.id} href={b.banner_url ?? "#"} style={{ width: `calc(${b.banner_width ?? 100}% - 1rem)` }} className="block grow overflow-hidden rounded-lg">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(b.banner_image_path) ?? ""} alt="" className="w-full" />
        </a>
      ))}
    </div>
  );
}

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-end justify-between border-b border-gray-200 pb-2">
        <h2 className="text-xl font-bold">{title}</h2>
        {href && <Link href={href} className="text-sm text-brand hover:underline">Ver todos ›</Link>}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const [slides, tree, special, promoted, latest, brands, posts] = await Promise.all([
    db.slider.findMany({ where: { lang_id: LANG_ID }, orderBy: { item_order: "asc" } }),
    categoryTree(),
    cards({ where: { is_special_offer: true }, orderBy: { special_offer_date: "desc" }, take: 10 }),
    cards({ where: { is_promoted: true }, orderBy: { promote_start_date: "desc" }, take: 10 }),
    cards({ take: 15 }),
    db.brands.findMany({ where: { show_on_slider: true }, take: 20 }),
    db.blog_posts.findMany({ where: { lang_id: LANG_ID }, orderBy: { created_at: "desc" }, take: 3 }),
  ]);
  const featured = [...tree.byId.values()].filter((c) => c.raw.is_featured).sort((a, b) => (a.raw.featured_order ?? 0) - (b.raw.featured_order ?? 0));
  const indexCats = [...tree.byId.values()].filter((c) => c.raw.show_products_on_index).sort((a, b) => (a.raw.homepage_order ?? 0) - (b.raw.homepage_order ?? 0));
  const catProducts = await Promise.all(
    indexCats.map((c) => cards({ where: { category_id: { in: c.raw.show_subcategory_products ? descendantIds(c) : [c.id] } }, take: 10 })),
  );
  return (
    <div className="mx-auto max-w-7xl px-4">
      {slides.length > 0 && (
        <div className="mt-4 flex snap-x snap-mandatory gap-2 overflow-x-auto rounded-lg" data-testid="slider">
          {slides.map((s) => (
            <a key={s.id} href={s.link ?? "#"} className="relative w-full shrink-0 snap-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={mediaUrl(s.image) ?? ""} alt={s.title ?? ""} className="w-full rounded-lg" />
              {s.title && <div className="absolute bottom-6 left-6 rounded bg-black/40 p-3 text-white" style={{ color: s.text_color ?? undefined }}><div className="text-2xl font-bold">{s.title}</div><div>{s.description}</div></div>}
            </a>
          ))}
        </div>
      )}
      <Banners location="featured_categories" />
      {featured.length > 0 && (
        <Section title="Categorias em destaque">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
            {featured.map((c) => (
              <Link key={c.id} href={`/${c.slug}`} className="rounded-lg border border-gray-200 p-3 text-center hover:shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {c.image && <img src={c.image} alt={c.name} className="mx-auto mb-2 aspect-square w-full rounded object-cover" />}
                <span className="text-sm font-medium">{c.name}</span>
              </Link>
            ))}
          </div>
        </Section>
      )}
      <Banners location="special_offers" />
      {special.length > 0 && <Section title="Ofertas especiais" href="/produtos?ofertas=1"><ProductGrid products={special} /></Section>}
      <Banners location="featured_products" />
      {promoted.length > 0 && <Section title="Produtos em destaque" href="/produtos?destaque=1"><ProductGrid products={promoted} /></Section>}
      <Section title="Novidades" href="/produtos"><ProductGrid products={latest} /></Section>
      {indexCats.map((c, i) => (
        <div key={c.id}>
          <Banners location={`categories_${c.id}`} />
          <Section title={c.name} href={`/${c.slug}`}><ProductGrid products={catProducts[i]} /></Section>
        </div>
      ))}
      <Banners location="professional" />
      {brands.length > 0 && (
        <Section title="Marcas" href="/marcas">
          <div className="flex flex-wrap items-center gap-6">
            {brands.map((b) => (
              <Link key={b.id} href={`/produtos?marca=${b.id}`} title={brandName(b)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.image_path ? <img src={mediaUrl(b.image_path) ?? ""} alt={brandName(b)} className="h-14" /> : brandName(b)}
              </Link>
            ))}
          </div>
        </Section>
      )}
      <Banners location="testimonials" />
      {posts.length > 0 && (
        <Section title="Blog" href="/blog">
          <div className="grid gap-4 md:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="card hover:shadow">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {p.image_small && <img src={mediaUrl(p.image_small) ?? ""} alt="" className="mb-3 aspect-video w-full rounded object-cover" />}
                <h3 className="font-semibold">{p.title}</h3>
                <p className="mt-1 line-clamp-3 text-sm text-gray-600">{p.summary}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}
    </div>
  );
}
