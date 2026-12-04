import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { cards } from "@/lib/catalog";
import { ProductGrid } from "@/components/ProductCard";

export const metadata = { title: "Lista de desejos" };

export default async function Wishlist() {
  const user = await requireUser("/lista-desejos");
  const ids = (await db.wishlist.findMany({ where: { user_id: user.id } })).map((w) => w.product_id!).filter(Boolean);
  return <div className="card"><h1 className="mb-4 text-xl font-bold">Lista de desejos</h1><ProductGrid products={await cards({ where: { id: { in: ids } } })} cols={4} /></div>;
}
