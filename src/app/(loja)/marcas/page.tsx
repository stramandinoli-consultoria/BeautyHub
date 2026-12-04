/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { db } from "@/lib/db";

export const metadata = { title: "Marcas" };

export default async function Marcas() {
  const brands = await db.brand.findMany({ where: { active: true }, orderBy: { name: "asc" }, include: { _count: { select: { products: true } } } });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Marcas</h1>
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {brands.map((b) => (
          <Link key={b.id} href={`/produtos?marca=${b.slug}`} className="card text-center hover:shadow-md">
            {b.logoUrl ? <img src={b.logoUrl} alt={b.name} className="mx-auto h-16 object-contain" /> : <span className="block text-lg font-bold text-brand">{b.name}</span>}
            <span className="mt-1 block text-xs text-gray-500">{b._count.products} produtos</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
