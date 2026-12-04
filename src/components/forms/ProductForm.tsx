/* eslint-disable @next/next/no-img-element */
import { db } from "@/lib/db";
import { saveProduct, deleteProductImage } from "@/app/actions/seller";
import type { Prisma } from "@/generated/prisma/client";

type Full = Prisma.ProductGetPayload<{ include: { images: true; variations: { include: { options: true } }; customValues: true } }>;

export async function ProductForm({ product }: { product?: Full }) {
  const [cats, brands, fields] = await Promise.all([
    db.category.findMany({ where: { visible: true }, include: { parent: true }, orderBy: [{ parentId: "asc" }, { sortOrder: "asc" }] }),
    db.brand.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    db.customField.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
  ]);
  const p = product;
  const v = (x: unknown) => (x === null || x === undefined ? "" : String(x));
  const varText = p?.variations.map((va) => `${va.label}: ${va.options.map((o) => (o.colorHex ? `${o.name}=${o.colorHex}` : o.name)).join(", ")}`).join("\n") ?? "";
  return (
    <>
      {p && p.images.length > 0 && (
        <div className="card mb-4">
          <h2 className="mb-2 font-bold">Imagens atuais</h2>
          <div className="flex flex-wrap gap-3">
            {p.images.map((i) => (
              <form key={i.id} action={deleteProductImage} className="text-center">
                <img src={i.url} alt="" className="h-24 w-24 rounded border object-cover" />
                <input type="hidden" name="imageId" value={i.id} />
                <button className="text-xs text-red-600">Excluir</button>
              </form>
            ))}
          </div>
        </div>
      )}
      <form action={saveProduct} className="space-y-4">
        {p && <input type="hidden" name="id" value={p.id} />}
        <div className="card grid gap-4 md:grid-cols-2">
          <h2 className="font-bold md:col-span-2">Detalhes</h2>
          <div className="md:col-span-2"><label className="label">Imagens (JPG, PNG ou WEBP, até 5 MB cada)</label><input type="file" name="images" multiple accept="image/*" className="input" /></div>
          <div><label className="label">Tipo de produto</label><select name="productType" defaultValue={p?.productType ?? "PHYSICAL"} className="input"><option value="PHYSICAL">Físico</option><option value="DIGITAL">Digital</option></select></div>
          <div><label className="label">Módulo</label><select name="listingType" defaultValue={p?.listingType ?? "SALE"} className="input"><option value="SALE">Adicionar um produto para venda</option><option value="CLASSIFIED">Anúncio / classificado</option><option value="QUOTE">Receber solicitações de cotação</option></select></div>
          <div><label className="label">Categoria</label><select name="categoryId" defaultValue={v(p?.categoryId)} required className="input"><option value="">Selecione</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.parent ? `${c.parent.name} › ` : ""}{c.name}</option>)}</select></div>
          <div><label className="label">Marca</label><select name="brandId" defaultValue={v(p?.brandId)} className="input"><option value="">Sem marca</option>{brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div className="md:col-span-2"><label className="label">Título</label><input name="title" required defaultValue={p?.title} className="input" /></div>
          {p && <div><label className="label">Slug</label><input name="slug" defaultValue={p.slug} className="input" /></div>}
          {p && <div><label className="label">Visibilidade</label><select name="visible" defaultValue={p.visible ? "1" : "0"} className="input"><option value="1">Visível</option><option value="0">Oculto</option></select></div>}
          <div className="md:col-span-2"><label className="label">Pequena descrição</label><input name="shortDescription" defaultValue={v(p?.shortDescription)} className="input" /></div>
          <div className="md:col-span-2"><label className="label">Tags (separadas por vírgula)</label><input name="tags" defaultValue={p?.tags.join(", ")} className="input" /></div>
          <div className="md:col-span-2"><label className="label">Descrição (aceita HTML)</label><textarea name="description" rows={8} defaultValue={v(p?.description)} className="input font-mono" /></div>
        </div>

        <div className="card grid gap-4 md:grid-cols-4">
          <h2 className="font-bold md:col-span-4">Preço e estoque</h2>
          <div><label className="label">Preço (R$)</label><input name="price" required defaultValue={v(p?.price)} className="input" /></div>
          <div><label className="label">Preço com desconto</label><input name="priceDiscounted" defaultValue={v(p?.priceDiscounted)} className="input" /></div>
          <div><label className="label">Estoque</label><input name="stock" type="number" defaultValue={p?.stock ?? 1} className="input" /></div>
          <div><label className="label">SKU</label><input name="sku" defaultValue={v(p?.sku)} className="input" /></div>
          <div><label className="label">Imposto (%)</label><input name="vatRate" defaultValue={v(p?.vatRate)} className="input" /></div>
          <div className="md:col-span-3"><label className="label">Vídeo (URL)</label><input name="videoUrl" defaultValue={v(p?.videoUrl)} className="input" /></div>
        </div>

        <div className="card grid gap-4 md:grid-cols-4">
          <h2 className="font-bold md:col-span-4">Dimensões da embalagem (para o frete)</h2>
          <div><label className="label">Altura (cm)</label><input name="heightCm" defaultValue={v(p?.heightCm)} className="input" /></div>
          <div><label className="label">Largura (cm)</label><input name="widthCm" defaultValue={v(p?.widthCm)} className="input" /></div>
          <div><label className="label">Profundidade (cm)</label><input name="depthCm" defaultValue={v(p?.depthCm)} className="input" /></div>
          <div><label className="label">Peso (g)</label><input name="weightG" defaultValue={v(p?.weightG)} className="input" /></div>
        </div>

        <div className="card">
          <h2 className="font-bold">Variações</h2>
          <p className="mb-2 text-xs text-gray-500">Uma variação por linha. Ex.: <code>Tamanho: 300ml, 1L</code> ou <code>Cor: Vermelho=#d32f2f, Preto=#000000</code></p>
          <textarea name="variations" rows={3} defaultValue={varText} className="input font-mono" />
        </div>

        {fields.length > 0 && (
          <div className="card grid gap-4 md:grid-cols-2">
            <h2 className="font-bold md:col-span-2">Informações adicionais</h2>
            {fields.map((f) => (
              <div key={f.id} className={f.fullWidth ? "md:col-span-2" : ""}>
                <label className="label">{f.name}{f.required && " *"}</label>
                {f.type === "DROPDOWN" || f.type === "RADIO" ? (
                  <select name={`cf_${f.id}`} required={f.required} defaultValue={p?.customValues.find((c) => c.fieldId === f.id)?.value} className="input"><option value="" />{f.options.map((o) => <option key={o}>{o}</option>)}</select>
                ) : (
                  <input name={`cf_${f.id}`} required={f.required} defaultValue={p?.customValues.find((c) => c.fieldId === f.id)?.value} className="input" />
                )}
              </div>
            ))}
          </div>
        )}

        <label className="flex items-center gap-2 text-sm"><input type="checkbox" required defaultChecked={!!p} /> Li e concordo com os Termos e Condições Gerais</label>
        <div className="flex gap-3">
          <button name="intent" value="publish" className="btn">{p ? "Salvar alterações" : "Enviar produto"}</button>
          <button name="intent" value="draft" className="btn-gray">Salvar como rascunho</button>
        </div>
      </form>
    </>
  );
}
