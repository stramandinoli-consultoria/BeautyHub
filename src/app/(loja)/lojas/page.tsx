import Link from "next/link";
import { db } from "@/lib/db";

export const metadata = { title: "Lojas" };

export default async function Lojas() {
  const shops = await db.shop.findMany({
    where: { status: "APPROVED" },
    include: { _count: { select: { products: { where: { status: "ACTIVE", visible: true } } } } },
    orderBy: { name: "asc" },
  });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Lojas</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {shops.map((s) => (
          <Link key={s.id} href={`/perfil/${s.slug}`} className="card flex items-center gap-3 hover:shadow-md">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold text-white">{s.name[0]}</span>
            <span><span className="block font-semibold">{s.name}</span><span className="text-xs text-gray-500">{s._count.products} produtos</span></span>
          </Link>
        ))}
      </div>
    </div>
  );
}
