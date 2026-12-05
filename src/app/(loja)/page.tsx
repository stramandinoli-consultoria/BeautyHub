import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { brandName, cards, categoryTree, descendantIds } from "@/lib/catalog";
import { dateBR } from "@/lib/format";
import { mediaUrl } from "@/lib/settings";
import { ProductCard, ProductGrid } from "@/components/ProductCard";
import { HeroSlider } from "@/components/HeroSlider";
import { Carousel } from "@/components/Carousel";

export const dynamic = "force-dynamic";

type Banner = Awaited<ReturnType<typeof db.homepage_banners.findMany>>[number];

/** Banners do admin (Personalize > Banners da página inicial), na posição escolhida; "slider" vira faixa com setas. */
function Banners({ list, title }: { list: Banner[]; title?: string }) {
  if (!list.length) return null;
  const img = (b: Banner) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={mediaUrl(b.banner_image_path) ?? ""} alt="" loading="lazy" className="block h-auto w-full" />
  );
  const link = (b: Banner, child: React.ReactNode) => {
    const href = b.banner_url && !/^https?:\/\/#?$/.test(b.banner_url) ? b.banner_url : undefined;
    return <a href={href} className="block overflow-hidden rounded-2xl transition duration-300 hover:-translate-y-0.5 hover:shadow-card">{child}</a>;
  };
  if (list.some((b) => b.banner_is_slider) && list.length > 1) {
    return (
      <Carousel title={title} itemClass="w-[85%] sm:w-[48%] lg:w-[calc(33.333%-11px)]">
        {list.map((b) => <div key={b.id}>{link(b, img(b))}</div>)}
      </Carousel>
    );
  }
  return (
    <section className="mt-10">
      {title && <h2 className="mb-4 font-display text-xl font-semibold text-ink md:text-[22px]">{title}</h2>}
      <div className="flex flex-wrap gap-4">
        {list.map((b) => {
          const w = Math.min(100, Math.max(25, b.banner_width ?? 100));
          return <div key={b.id} className="w-full" style={{ flex: `1 1 calc(${w}% - 1rem)`, maxWidth: w < 100 ? `calc(${w}% - 0.5rem)` : "100%", minWidth: w < 100 ? "260px" : undefined }}>{link(b, img(b))}</div>;
        })}
      </div>
    </section>
  );
}

function SectionTitle({ title, href }: { title: string; href?: string }) {
  return (
    <div className="mb-4 flex items-center justify-between">
      <h2 className="font-display text-xl font-semibold text-ink md:text-[22px]">{title}</h2>
      {href && <Link href={href} className="text-sm font-semibold text-brand hover:text-accent">Ver tudo</Link>}
    </div>
  );
}

export default async function Home() {
  const [slides, banners, tree, special, promoted, latest, brands, posts] = await Promise.all([
    db.slider.findMany({ where: { lang_id: LANG_ID }, orderBy: { item_order: "asc" } }),
    db.homepage_banners.findMany({ where: { lang_id: LANG_ID }, orderBy: { banner_order: "asc" } }),
    categoryTree(),
    cards({ where: { is_special_offer: true }, orderBy: { special_offer_date: "desc" }, take: 15 }),
    cards({ where: { is_promoted: true }, orderBy: { promote_start_date: "desc" }, take: 10 }),
    cards({ take: 15 }),
    db.brands.findMany({ where: { show_on_slider: true }, take: 30 }),
    db.blog_posts.findMany({ where: { lang_id: LANG_ID }, orderBy: { created_at: "desc" }, take: 6 }),
  ]);
  const at = (loc: string) => banners.filter((b) => b.banner_location === loc);
  const featured = [...tree.byId.values()].filter((c) => c.raw.is_featured).sort((a, b) => (a.raw.featured_order ?? 0) - (b.raw.featured_order ?? 0));
  const indexCats = [...tree.byId.values()].filter((c) => c.raw.show_products_on_index).sort((a, b) => (a.raw.homepage_order ?? 0) - (b.raw.homepage_order ?? 0));
  const catProducts = await Promise.all(indexCats.map((c) => cards({ where: { category_id: { in: c.raw.show_subcategory_products ? descendantIds(c) : [c.id] } }, take: 10 })));
  const blogCats = await db.blog_categories.findMany({ where: { id: { in: posts.map((p) => p.category_id ?? 0) } } });

  return (
    <>
      <HeroSlider slides={slides.filter((s) => s.image).map((s) => ({ id: s.id, image: mediaUrl(s.image)!, mobile: mediaUrl(s.image_mobile), link: s.link && s.link !== "#" ? s.link : null, title: s.title, description: s.description, button: s.button_text, color: s.text_color }))} />
      <div className="container-hub pb-6">
        <Banners list={at("featured_categories")} />
        {featured.length > 0 && (
          <Carousel title="Categorias em destaque" itemClass="w-[30%] sm:w-[22%] lg:w-[calc(12.5%-14px)]">
            {featured.map((c) => (
              <Link key={c.id} href={`/${c.slug}`} className="group block text-center">
                <span className="mx-auto block aspect-square w-full overflow-hidden rounded-full bg-hub p-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {c.image ? <img src={c.image} alt={c.name} className="h-full w-full rounded-full bg-white object-cover transition group-hover:scale-105" /> : <span className="grid h-full w-full place-items-center rounded-full bg-white font-display text-xl text-brand">{c.name.slice(0, 2)}</span>}
                </span>
                <span className="mt-2 block text-sm font-medium text-ink group-hover:text-brand">{c.name}</span>
              </Link>
            ))}
          </Carousel>
        )}

        {special.length > 0 && (
          <Carousel title="Produtos em Promoção" href="/produtos?ofertas=1" testId="promo">
            {special.map((p) => <ProductCard key={p.id} p={p} />)}
          </Carousel>
        )}
        <Banners list={at("special_offers")} />

        {promoted.length > 0 && (
          <section className="mt-12"><SectionTitle title="Produtos em Destaque" href="/produtos?destaque=1" /><ProductGrid products={promoted} /></section>
        )}
        <Banners list={at("featured_products")} />

        <section className="mt-12"><SectionTitle title="Novidades e Lançamentos" href="/produtos" /><ProductGrid products={latest} /></section>
        <Banners list={at("new_arrivals")} />

        {indexCats.map((c, i) => (
          <div key={c.id}>
            {catProducts[i].length > 0 && <section className="mt-12"><SectionTitle title={c.name} href={`/${c.slug}`} /><ProductGrid products={catProducts[i]} /></section>}
            <Banners list={at(`categories_${c.id}`)} />
          </div>
        ))}

        {brands.length > 0 && (
          <Carousel title="Marcas Parceiras" href="/marcas" itemClass="w-[40%] sm:w-[22%] lg:w-[calc(14.285%-14px)]">
            {brands.map((b) => (
              <Link key={b.id} href={`/produtos?marca=${b.id}`} title={brandName(b)} className="grid aspect-[3/2] place-items-center rounded-xl border border-line bg-white p-4 grayscale transition hover:border-brand/40 hover:grayscale-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {b.image_path ? <img src={mediaUrl(b.image_path) ?? ""} alt={brandName(b)} className="max-h-full max-w-full object-contain" /> : <span className="font-display font-semibold">{brandName(b)}</span>}
              </Link>
            ))}
          </Carousel>
        )}

        {posts.length > 0 && (
          <Carousel title="Fique por dentro de tudo que rola em nosso blog" href="/blog" itemClass="w-[85%] sm:w-[48%] lg:w-[calc(33.333%-11px)]">
            {posts.map((p) => {
              const cat = blogCats.find((c) => c.id === p.category_id);
              return (
                <Link key={p.id} href={`/blog/${p.slug}`} className="group block h-full overflow-hidden rounded-2xl border border-line bg-white transition hover:shadow-card">
                  <span className="block aspect-[16/9] overflow-hidden bg-soft">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {p.image_small && <img src={mediaUrl(p.image_small) ?? ""} alt="" loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />}
                  </span>
                  <span className="block p-4">
                    {cat && <span className="mb-2 inline-block rounded-full bg-brand-light px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-brand">{cat.name}</span>}
                    <span className="line-clamp-2 block font-display font-semibold text-ink group-hover:text-brand">{p.title}</span>
                    <span className="mt-1 line-clamp-2 block text-sm text-gray-600">{p.summary}</span>
                    <span className="mt-3 block text-xs text-gray-400">{dateBR(p.created_at)}</span>
                  </span>
                </Link>
              );
            })}
          </Carousel>
        )}

        <Banners list={at("professional")} title="Profissionais em Destaque" />
        <Banners list={at("testimonials")} title="Confira o que dizem sobre nós!" />
      </div>
    </>
  );
}
