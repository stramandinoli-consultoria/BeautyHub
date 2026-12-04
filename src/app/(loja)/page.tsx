import Link from "next/link";
import { db } from "@/lib/db";
import { ProductGrid } from "@/components/ProductCard";
import { cardInclude, publicProductWhere } from "@/lib/queries";
import { dateBR } from "@/lib/format";

export const dynamic = "force-dynamic";

function Section({ title, href, children }: { title: string; href?: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto mt-12 max-w-7xl px-4">
      <div className="mb-4 flex items-end justify-between">
        <h2 className="text-xl font-bold">{title}</h2>
        {href && <Link href={href} className="text-sm font-semibold text-brand hover:underline">Ver tudo</Link>}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const [slides, promo, featured, latest, featCats, brands, posts, pros, testimonials] = await Promise.all([
    db.slide.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    db.product.findMany({ where: { ...publicProductWhere, isSpecialOffer: true }, include: cardInclude, take: 10, orderBy: { updatedAt: "desc" } }),
    db.product.findMany({ where: { ...publicProductWhere, featuredUntil: { gt: new Date() } }, include: cardInclude, take: 10 }),
    db.product.findMany({ where: publicProductWhere, include: cardInclude, take: 10, orderBy: { createdAt: "desc" } }),
    db.category.findMany({ where: { featured: true, visible: true }, orderBy: { sortOrder: "asc" } }),
    db.brand.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.blogPost.findMany({ include: { category: true }, take: 3, orderBy: { createdAt: "desc" } }),
    db.professional.findMany({ orderBy: { sortOrder: "asc" } }),
    db.testimonial.findMany({ take: 6, orderBy: { createdAt: "desc" } }),
  ]);
  const catBlocks = await Promise.all(
    featCats.map(async (c) => ({
      cat: c,
      products: await db.product.findMany({
        where: { ...publicProductWhere, OR: [{ categoryId: c.id }, { category: { parentId: c.id } }] },
        include: cardInclude, take: 5, orderBy: { createdAt: "desc" },
      }),
    })),
  );

  return (
    <>
      {slides.length > 0 && (
        <section className="flex snap-x snap-mandatory overflow-x-auto">
          {slides.map((s, i) => (
            <div
              key={s.id}
              className="flex min-h-72 w-full shrink-0 snap-start items-center bg-cover bg-center"
              style={{ backgroundImage: s.imageUrl ? `url(${s.imageUrl})` : `linear-gradient(120deg, #b0175b, ${i % 2 ? "#5b2a86" : "#f06292"})` }}
            >
              <div className="mx-auto w-full max-w-7xl px-4 py-12" style={{ color: s.textColor }}>
                {s.title && <h1 className="max-w-xl text-4xl font-extrabold">{s.title}</h1>}
                {s.description && <p className="mt-3 max-w-xl text-lg">{s.description}</p>}
                {s.link && s.buttonText && (
                  <Link href={s.link} className="mt-6 inline-block rounded-md px-5 py-2.5 font-semibold" style={{ background: s.buttonColor === "#c2185b" ? "#fff" : s.buttonColor, color: "#b0175b" }}>
                    {s.buttonText}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </section>
      )}

      {promo.length > 0 && <Section title="Produtos em Promoção" href="/produtos?promocao=1"><ProductGrid products={promo} /></Section>}
      {featured.length > 0 && <Section title="Produtos em Destaque" href="/produtos?destaque=1"><ProductGrid products={featured} /></Section>}
      <Section title="Novidades e Lançamentos" href="/produtos"><ProductGrid products={latest} /></Section>
      {catBlocks.filter((b) => b.products.length).map((b) => (
        <Section key={b.cat.id} title={b.cat.name} href={`/${b.cat.slug}`}><ProductGrid products={b.products} /></Section>
      ))}

      {brands.length > 0 && (
        <Section title="Marcas Parceiras" href="/marcas">
          <div className="flex flex-wrap gap-3">
            {brands.map((b) => (
              <Link key={b.id} href={`/produtos?marca=${b.slug}`} className="rounded-full border border-gray-200 px-4 py-2 text-sm hover:border-brand hover:text-brand">{b.name}</Link>
            ))}
          </div>
        </Section>
      )}

      {posts.length > 0 && (
        <Section title="Blog" href="/blog">
          <div className="grid gap-4 md:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.id} href={`/blog/${p.category.slug}/${p.slug}`} className="card hover:shadow-md">
                <span className="badge">{p.category.name}</span>
                <h3 className="mt-2 font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm text-gray-600">{p.summary}</p>
                <p className="mt-2 text-xs text-gray-400">{dateBR(p.createdAt)}</p>
              </Link>
            ))}
          </div>
        </Section>
      )}

      {pros.length > 0 && (
        <Section title="Profissionais em Destaque">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {pros.map((p) => (
              <a key={p.id} href={p.url ?? "#"} target="_blank" rel="noopener" className="card text-center font-medium hover:text-brand">{p.name}</a>
            ))}
          </div>
        </Section>
      )}

      {testimonials.length > 0 && (
        <Section title="Confira o que dizem sobre nós!">
          <div className="grid gap-4 md:grid-cols-3">
            {testimonials.map((t) => (
              <blockquote key={t.id} className="card">
                <p className="italic text-gray-700">“{t.text}”</p>
                <footer className="mt-3 text-sm font-semibold">{t.name} <span className="font-normal text-gray-500">{t.title}</span></footer>
              </blockquote>
            ))}
          </div>
        </Section>
      )}
    </>
  );
}
