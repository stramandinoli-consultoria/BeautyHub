import Link from "next/link";
import { brl, discountPercent } from "@/lib/format";
import type { Card } from "@/lib/catalog";

export function ProductCard({ p }: { p: Card }) {
  const off = discountPercent(p.price, p.price_discounted);
  return (
    <Link href={`/${p.slug}`} className="group block overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-md" data-testid="product-card">
      <div className="relative aspect-square overflow-hidden bg-gray-50">
        {p.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.image} alt={p.title} className="h-full w-full object-cover transition group-hover:scale-105" />
        ) : (
          <div className="flex h-full items-center justify-center text-xs text-gray-400">Sem imagem</div>
        )}
        {off > 0 && <span className="absolute left-2 top-2 rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium">{p.title}</h3>
        {p.seller && <p className="mt-1 truncate text-xs text-gray-500">{p.seller}</p>}
        <div className="mt-2 flex items-baseline gap-2">
          {off > 0 ? (
            <>
              <span className="font-bold text-brand">{brl(p.price_discounted)}</span>
              <span className="text-xs text-gray-400 line-through">{brl(p.price)}</span>
            </>
          ) : (
            <span className="font-bold text-brand">{brl(p.price)}</span>
          )}
        </div>
      </div>
    </Link>
  );
}

export function ProductGrid({ products, cols = 5 }: { products: Card[]; cols?: number }) {
  if (!products.length) return <p className="py-10 text-center text-gray-500">Nenhum produto encontrado.</p>;
  return (
    <div className={`grid grid-cols-2 gap-4 sm:grid-cols-3 ${cols === 4 ? "lg:grid-cols-4" : "lg:grid-cols-5"}`}>
      {products.map((p) => <ProductCard key={p.id} p={p} />)}
    </div>
  );
}
