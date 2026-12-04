import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { ProductForm } from "@/components/ProductForm";

export default async function SellerProduct({ params, searchParams }: PageProps<"/dashboard/produtos/[id]">) {
  const user = await requireSeller();
  const { id } = await params;
  if (id === "novo") return <div className="space-y-3"><h1 className="text-xl font-bold">Adicionar produto</h1><ProductForm sellerId={user.id} /></div>;
  if (!/^\d+$/.test(id)) notFound();
  const p = await db.products.findFirst({ where: { id: BigInt(id), user_id: user.id } });
  if (!p) notFound();
  return (
    <div className="space-y-3">
      <Link href="/dashboard/produtos" className="text-sm text-brand">‹ Produtos</Link>
      <h1 className="text-xl font-bold">Editar produto #{id}</h1>
      {p.is_rejected && <p className="rounded bg-red-50 p-2 text-sm text-red-700">Recusado: {p.reject_reason}</p>}
      {!p.status && !p.is_rejected && !p.is_draft && <p className="rounded bg-yellow-50 p-2 text-sm">Aguardando aprovação do administrador.</p>}
      {(await searchParams).novo && <p className="rounded bg-green-50 p-2 text-sm text-green-700">Produto criado. Agora adicione as variações, se houver.</p>}
      <ProductForm productId={p.id} sellerId={user.id} />
    </div>
  );
}
