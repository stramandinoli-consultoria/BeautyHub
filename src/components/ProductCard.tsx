import Link from "next/link";
import { brl, discountPercent } from "@/lib/format";
import type { Card } from "@/lib/catalog";
import { toggleWishlist } from "@/app/actions/shop";
import { HeartIcon } from "@/components/Icons";

export function ProductCard({ p, back = "/" }: { p: Card; back?: string }) {
  const off = discountPercent(p.price, p.price_discounted);
  return (
    <div className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-line bg-white transition duration-300 hover:-translate-y-0.5 hover:border-transparent hover:shadow-card" data-testid="product-card">
      <Link href={`/${p.slug}`} className="relative block aspect-[242/256] overflow-hidden bg-white">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt={p.title} loading="lazy" className="h-full w-full object-contain p-3 transition duration-500 group-hover:scale-[1.04]" />
        ) : (
          <div className="flex h-full items-center justify-center bg-soft text-xs text-gray-400">Sem imagem</div>
        )}
        {off > 0 && <span className="absolute left-2.5 top-2.5 rounded-md bg-sale px-1.5 py-0.5 text-[11px] font-bold text-white">-{off}%</span>}
      </Link>
      <form action={toggleWishlist} className="absolute right-2.5 top-2.5">
        <input type="hidden" name="product_id" value={p.id} />
        <input type="hidden" name="back" value={back} />
        <button aria-label="Lista de desejos" title="Lista de desejos" className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white/90 text-ink shadow-sm transition hover:border-accent hover:text-accent"><HeartIcon className="h-4 w-4" /></button>
      </form>
      <Link href={`/${p.slug}`} className="flex flex-1 flex-col px-3 pb-3 pt-1">
        <h3 className="line-clamp-2 min-h-10 font-sans text-sm leading-5 text-[#222]">{p.title}</h3>
        {p.seller && <p className="mt-1 truncate text-xs text-gray-500">{p.seller}</p>}
        <div className="mt-auto flex flex-wrap items-baseline gap-x-2 pt-2">
          <span className="text-base font-bold text-ink">{brl(off > 0 ? p.price_discounted : p.price)}</span>
          {off > 0 && <span className="text-xs text-gray-400 line-through">{brl(p.price)}</span>}
        </div>
      </Link>
    </div>
  );
}

export function ProductGrid({ products, cols = 5, back }: { products: Card[]; cols?: number; back?: string }) {
  if (!products.length) return <p className="py-10 text-center text-gray-500">Nenhum produto encontrado.</p>;
  return (
    <div className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
      {products.map((p) => <ProductCard key={p.id} p={p} back={back} />)}
    </div>
  );
}
