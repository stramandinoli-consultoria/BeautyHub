import Link from "next/link";
import { requireSeller } from "@/lib/auth";
import { categoryTree } from "@/lib/catalog";
import { ActionForm } from "@/components/ActionForm";
import { bulkUpload } from "@/app/actions/bulk";
import { PRODUCT_CSV_COLUMNS } from "@/lib/csv";

export const dynamic = "force-dynamic";

export default async function UploadEmMassa() {
  await requireSeller();
  const tree = await categoryTree();
  const cats = [...tree.byId.values()].sort((a, b) => a.id - b.id);
  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <h1 className="text-xl font-bold">Upload de produtos em massa</h1>
        <nav className="flex gap-1 border-b border-gray-200 text-sm">
          <span className="border-b-2 border-brand px-3 py-2 font-semibold text-brand">Adicionar e editar produtos (CSV)</span>
          <Link href="/dashboard/produtos/imagens-em-massa" className="px-3 py-2 text-gray-600 hover:text-brand">Imagens em massa</Link>
        </nav>
        <p className="text-sm text-gray-600">Cadastre ou atualize vários produtos de uma vez com uma planilha CSV (pode salvar do Excel como &quot;CSV separado por ponto e vírgula&quot;). Produtos com SKU já existente na sua loja são atualizados (preço, estoque, título).</p>
        <div className="flex gap-2">
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- download de arquivo */}
          <a download href="/api/produtos/csv?modelo=1" className="btn-gray">Baixar planilha modelo</a>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- download de arquivo */}
          <a download href="/api/produtos/csv" className="btn-gray">Exportar meus produtos</a>
        </div>
      </div>
      <ActionForm action={bulkUpload} submit="Enviar planilha" className="card space-y-3" testId="bulk-form">
        <input type="file" name="file" accept=".csv,text/csv" className="input" required />
      </ActionForm>
      <div className="card text-sm">
        <h2 className="mb-2 font-semibold">Colunas</h2>
        <p className="mb-2 text-gray-600"><code>{PRODUCT_CSV_COLUMNS.join(";")}</code></p>
        <ul className="list-disc space-y-1 pl-5 text-gray-600">
          <li>Obrigatórias para produto novo: <b>title</b>, <b>category_id</b> e <b>price</b>. Preços em reais (49,90).</li>
          <li><b>tags</b> e <b>image_url</b>: vários valores separados por <code>|</code>. Peso em kg, medidas em cm.</li>
        </ul>
        <details className="mt-3"><summary className="cursor-pointer text-brand">Códigos das categorias</summary>
          <table className="table mt-2"><tbody>{cats.map((c) => <tr key={c.id}><td>{c.id}</td><td>{c.name}</td></tr>)}</tbody></table>
        </details>
      </div>
    </div>
  );
}
