import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { BulkImagesForm } from "@/components/BulkImagesForm";

export const dynamic = "force-dynamic";

export default async function ImagensEmMassa() {
  await requireSeller();
  return (
    <div className="space-y-4">
      <div className="card space-y-3">
        <h1 className="text-xl font-bold">Upload de produtos em massa</h1>
        <nav className="flex gap-1 border-b border-gray-200 text-sm">
          <Link href="/dashboard/produtos/upload-em-massa" className="px-3 py-2 text-gray-600 hover:text-brand">Adicionar Produtos</Link>
          <Link href="/dashboard/produtos/upload-em-massa" className="px-3 py-2 text-gray-600 hover:text-brand">Editar Produtos</Link>
          <span className="border-b-2 border-brand px-3 py-2 font-semibold text-brand">Imagens em massa</span>
        </nav>
      </div>
      <BulkImagesForm />
    </div>
  );
}
