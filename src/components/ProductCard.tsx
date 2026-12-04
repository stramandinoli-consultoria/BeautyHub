import Link from "next/link";
import { ProductImage } from "./ProductImage";
import { brl, discountPercent, productUrl } from "@/lib/format";

export type CardProduct = {
  id: number;
  slug: string;
  title: string;
  price: unknown;
  priceDiscounted: unknown;
  images?: { url: string }[];
  shop?: { name: string } | null;
};

export function ProductCard({ p }: { p: CardProduct }) {
  const off = discountPercent(p.price, p.priceDiscounted);
  return (
    <Link href={productUrl(p)} className="group block overflow-hidden rounded-lg border border-gray-200 bg-white transition hover:shadow-md">
      <div className="relative aspect-square overflow-hidden">
        <ProductImage url={p.images?.[0]?.url} title={p.title} className="transition group-hover:scale-105" />
        {off > 0 && <span className="absolute left-2 top-2 rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>}
      </div>
      <div className="p-3">
        <h3 className="line-clamp-2 min-h-10 text-sm font-medium">{p.title}</h3>
        {p.shop && <p className="mt-1 truncate text-xs text-gray-500">{p.shop.name}</p>}
        <div className="mt-2 flex items-baseline gap-2">
          {off > 0 ? (
            <>
              <span className="font-bold text-brand">{brl(p.priceDiscounted)}</span>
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

export function ProductGrid({ products }: { products: CardProduct[] }) {
  if (!products.length) return <p className="py-10 text-center text-gray-500">Nenhum produto encontrado.</p>;
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
      {products.map((p) => (
        <ProductCard key={p.id} p={p} />
      ))}
    </div>
  );
}
