import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { ProductGrid } from "@/components/ProductCard";
import { cardInclude } from "@/lib/queries";

export const metadata = { title: "Lista de Desejos" };

export default async function Desejos() {
  const user = await requireUser("/lista-desejos");
  const items = await db.wishlistItem.findMany({ where: { userId: user.id }, include: { product: { include: cardInclude } }, orderBy: { createdAt: "desc" } });
  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Lista de Desejos</h1>
      <ProductGrid products={items.map((i) => i.product)} />
    </div>
  );
}
