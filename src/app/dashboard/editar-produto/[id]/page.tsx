import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { ProductForm } from "@/components/forms/ProductForm";

export default async function EditarProduto({ params }: PageProps<"/dashboard/editar-produto/[id]">) {
  const { shop } = await requireSeller();
  const product = await db.product.findFirst({
    where: { id: Number((await params).id), shopId: shop.id },
    include: { images: { orderBy: { sortOrder: "asc" } }, variations: { include: { options: true } }, customValues: true },
  });
  if (!product) notFound();
  return (<><h1 className="mb-4 text-2xl font-bold">Editar produto #{product.id}</h1><ProductForm product={product} /></>);
}
