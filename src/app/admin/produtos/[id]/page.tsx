import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ProductForm } from "@/components/ProductForm";

export default async function AdminProduto({ params, searchParams }: PageProps<"/admin/produtos/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  if (id === "novo") return <div className="space-y-3"><Link href="/admin/produtos" className="text-sm text-brand">‹ Produtos</Link><h1 className="text-xl font-bold">Adicionar produto</h1><ProductForm sellerId={admin.id} admin /></div>;
  if (!/^\d+$/.test(id)) notFound();
  const p = await db.products.findUnique({ where: { id: BigInt(id) }, include: { seller: true } });
  if (!p) notFound();
  return (
    <div className="space-y-3">
      <Link href="/admin/produtos" className="text-sm text-brand">‹ Produtos</Link>
      <h1 className="text-xl font-bold">Produto #{id} <span className="text-sm font-normal text-gray-500">loja {p.seller?.username} · {p.pageviews ?? 0} visualizações</span></h1>
      {(await searchParams).novo && <p className="rounded bg-green-50 p-2 text-sm text-green-700">Produto criado. Agora você pode adicionar variações.</p>}
      <ProductForm productId={p.id} sellerId={p.user_id ?? admin.id} admin />
    </div>
  );
}
