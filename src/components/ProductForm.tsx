import { db } from "@/lib/db";
import { LANG_ID, pickLang } from "@/lib/php";
import { brandName, categoryTree, imageUrl, type CategoryNode } from "@/lib/catalog";
import { brl, centsToInput } from "@/lib/format";
import { getConfig } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { addVariation, addVariationOption, deleteImage, deleteVariation, deleteVariationOption, saveProduct, setMainImage, updateOptionStock } from "@/app/actions/products";

function catOptions(nodes: CategoryNode[], depth = 0): { id: number; label: string }[] {
  return nodes.flatMap((n) => [{ id: n.id, label: `${"— ".repeat(depth)}${n.name}` }, ...catOptions(n.children, depth + 1)]);
}

/** Formulário de produto igual ao "Adicionar produto" do original (detalhes, preço, estoque, envio, campos, imagens e variações). */
export async function ProductForm({ productId, sellerId, admin }: { productId?: bigint; sellerId: number; admin?: boolean }) {
  const p = productId
    ? await db.products.findUnique({ where: { id: productId }, include: { details: { where: { lang_id: LANG_ID } }, images: { orderBy: [{ is_main: "desc" }, { id: "asc" }] }, tags: true, custom_values: true, variations: { include: { options: true } } } })
    : null;
  const owner = p?.user_id ?? sellerId;
  const [cfg, tree, brands, classes, times, fields] = await Promise.all([
    getConfig(), categoryTree(false), db.brands.findMany(), db.shipping_classes.findMany({ where: { user_id: owner } }), db.shipping_delivery_times.findMany({ where: { user_id: owner } }),
    db.custom_fields.findMany({ where: { status: true }, include: { options: true }, orderBy: { field_order: "asc" } }),
  ]);
  const d = p?.details[0];
  const val = (fid: number) => p?.custom_values.find((v) => v.field_id === fid);
  return (
    <div className="space-y-6">
      <ActionForm action={saveProduct} submit={p ? "Salvar alterações" : "Salvar e continuar"} className="card grid gap-4 md:grid-cols-2" testId="product-form">
        {p && <input type="hidden" name="id" value={String(p.id)} />}
        <input type="hidden" name="from" value={admin ? "admin" : "seller"} />
        <h2 className="text-lg font-semibold md:col-span-2">Detalhes</h2>
        <div className="md:col-span-2"><label className="label">Título</label><input name="title" defaultValue={d?.title ?? ""} required className="input" /></div>
        <div><label className="label">Tipo de produto</label><select name="product_type" defaultValue={p?.product_type ?? "physical"} className="select"><option value="physical">Físico</option>{cfg.general.digital_products_system && <option value="digital">Digital</option>}</select></div>
        <div><label className="label">Tipo de anúncio</label><select name="listing_type" defaultValue={p?.listing_type ?? "sell_on_site"} className="select">
          <option value="sell_on_site">Vender no site</option>{cfg.general.classified_ads_system && <option value="ordinary_listing">Anúncio classificado</option>}{cfg.general.bidding_system && <option value="bidding">Pedido de orçamento</option>}</select></div>
        <div><label className="label">Categoria</label><select name="category_id" defaultValue={p?.category_id ?? ""} className="select" required><option value="">Selecione</option>{catOptions(tree.roots).map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
        {cfg.product.brand_status && <div><label className="label">Marca</label><select name="brand_id" defaultValue={p?.brand_id ?? ""} className="select"><option value="">—</option>{brands.map((b) => <option key={b.id} value={b.id}>{brandName(b)}</option>)}</select></div>}
        {cfg.product.marketplace_sku && <div><label className="label">SKU</label><input name="sku" defaultValue={p?.sku ?? ""} className="input" /></div>}
        <div><label className="label">Slug (URL)</label><input name="slug" defaultValue={p?.slug ?? ""} className="input" placeholder="gerado a partir do título" /></div>
        <div className="md:col-span-2"><label className="label">Descrição curta</label><input name="short_description" defaultValue={d?.short_description ?? ""} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Descrição</label><textarea name="description" defaultValue={d?.description ?? ""} rows={8} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Tags (separadas por vírgula)</label><input name="tags" defaultValue={p?.tags.map((t) => t.tag).join(", ")} className="input" /></div>

        <h2 className="text-lg font-semibold md:col-span-2">Preço e estoque</h2>
        <div><label className="label">Preço (R$)</label><input name="price" defaultValue={p ? centsToInput(p.price) : ""} className="input" required /></div>
        <div><label className="label">Preço com desconto (R$)</label><input name="price_discounted" defaultValue={p && Number(p.price_discounted) < Number(p.price) ? centsToInput(p.price_discounted) : ""} className="input" /></div>
        <div><label className="label">Imposto (%)</label><input name="vat_rate" defaultValue={p?.vat_rate ?? 0} className="input" /></div>
        <div><label className="label">Estoque</label><input name="stock" type="number" defaultValue={p?.stock ?? 1} className="input" /></div>

        <h2 className="text-lg font-semibold md:col-span-2">Envio</h2>
        <div><label className="label">Peso (kg)</label><input name="weight" defaultValue={p?.weight?.toString() ?? ""} className="input" /></div>
        <div className="grid grid-cols-3 gap-2"><div><label className="label">Altura</label><input name="height" defaultValue={p?.height?.toString() ?? ""} className="input" /></div><div><label className="label">Largura</label><input name="width" defaultValue={p?.width?.toString() ?? ""} className="input" /></div><div><label className="label">Compr.</label><input name="depth" defaultValue={p?.depth?.toString() ?? ""} className="input" /></div></div>
        <div><label className="label">Classe de remessa</label><select name="shipping_class_id" defaultValue={p?.shipping_class_id ?? ""} className="select"><option value="">—</option>{classes.map((c) => <option key={c.id} value={c.id}>{pickLang(c.name_array, "name")}</option>)}</select></div>
        <div><label className="label">Prazo de entrega</label><select name="shipping_delivery_time_id" defaultValue={p?.shipping_delivery_time_id ?? ""} className="select"><option value="">—</option>{times.map((t) => <option key={t.id} value={t.id}>{pickLang(t.option_array, "option")}</option>)}</select></div>
        <div><label className="label">URL de demonstração</label><input name="demo_url" defaultValue={p?.demo_url ?? ""} className="input" /></div>
        <div><label className="label">Link externo</label><input name="external_link" defaultValue={p?.external_link ?? ""} className="input" /></div>

        {fields.length > 0 && <h2 className="text-lg font-semibold md:col-span-2">Campos personalizados</h2>}
        {fields.map((f) => (
          <div key={f.id} className={f.row_width === "full" ? "md:col-span-2" : ""}>
            <label className="label">{pickLang(f.name_array, "name")}{f.is_required ? " *" : ""}</label>
            {f.options.length ? (
              <select name={`field_${f.id}`} defaultValue={val(f.id)?.selected_option_id ?? ""} className="select"><option value="">—</option>{f.options.map((o) => <option key={o.id} value={o.id}>{pickLang(o.name_data, "name") || o.option_key}</option>)}</select>
            ) : f.field_type === "textarea" ? <textarea name={`field_${f.id}`} defaultValue={val(f.id)?.field_value ?? ""} className="input" /> : <input name={`field_${f.id}`} defaultValue={val(f.id)?.field_value ?? ""} className="input" />}
          </div>
        ))}

        <h2 className="text-lg font-semibold md:col-span-2">Imagens</h2>
        <div className="md:col-span-2"><input type="file" name="images" accept="image/*" multiple className="text-sm" /><p className="text-xs text-gray-500">Até {cfg.product.product_image_limit ?? 20} imagens.</p></div>

        <div className="flex flex-wrap gap-4 text-sm md:col-span-2">
          <label><input type="checkbox" name="visibility" defaultChecked={p ? !!p.visibility : true} /> Visível</label>
          {admin && <><label><input type="checkbox" name="status" defaultChecked={p ? p.status : true} /> Aprovado (ativo)</label>
            <label><input type="checkbox" name="is_special_offer" defaultChecked={!!p?.is_special_offer} /> Oferta especial</label>
            <label><input type="checkbox" name="is_promoted" defaultChecked={!!p?.is_promoted} /> Em destaque</label></>}
          <label><input type="checkbox" name="draft" value="1" defaultChecked={!!p?.is_draft} /> Salvar como rascunho</label>
        </div>
      </ActionForm>

      {p && p.images.length > 0 && (
        <div className="card">
          <h2 className="mb-3 font-semibold">Imagens do produto</h2>
          <div className="flex flex-wrap gap-3">
            {p.images.map((img) => (
              <div key={img.id} className="w-28 text-center text-xs">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={imageUrl(img, "small") ?? ""} alt="" className={`h-28 w-28 rounded border object-cover ${img.is_main ? "ring-2 ring-brand" : ""}`} />
                <div className="mt-1 flex justify-center gap-2">
                  {!img.is_main && <form action={setMainImage}><input type="hidden" name="image_id" value={img.id} /><button className="text-brand">Principal</button></form>}
                  <form action={deleteImage}><input type="hidden" name="image_id" value={img.id} /><button className="text-red-600">Excluir</button></form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {p && cfg.product.marketplace_variations && (
        <div className="card space-y-4" data-testid="variations">
          <h2 className="font-semibold">Variações</h2>
          {p.variations.map((v) => (
            <div key={v.id} className="rounded border p-3">
              <div className="mb-2 flex items-center justify-between">
                <b>{pickLang(v.label_names, "label")}</b> <span className="text-xs text-gray-500">{v.variation_type} · {v.use_different_price ? "preço por opção" : "preço do produto"}</span>
                <form action={deleteVariation}><input type="hidden" name="id" value={v.id} /><button className="text-sm text-red-600">Excluir variação</button></form>
              </div>
              <table className="table"><thead><tr><th>Opção</th><th>SKU</th><th>Preço</th><th>Estoque</th><th /></tr></thead><tbody>
                {v.options.map((o) => (
                  <tr key={o.id}><td>{pickLang(o.option_names, "option_name")}{o.is_default ? " (padrão)" : ""}</td><td>{o.sku}</td><td>{Number(o.price) > 0 ? brl(o.price) : "—"}</td>
                    <td><form action={updateOptionStock} className="flex gap-1"><input type="hidden" name="id" value={o.id} /><input name="stock" type="number" defaultValue={o.stock ?? 0} className="input w-20" /><button className="btn-gray">OK</button></form></td>
                    <td><form action={deleteVariationOption}><input type="hidden" name="id" value={o.id} /><button className="text-red-600">✕</button></form></td></tr>
                ))}
              </tbody></table>
              <ActionForm action={addVariationOption} submit="Adicionar opção" className="mt-2 grid grid-cols-2 gap-2 md:grid-cols-6" buttonClass="btn-gray">
                <input type="hidden" name="variation_id" value={v.id} />
                <input name="option_name" placeholder="Opção (ex.: Azul)" className="input" />
                <input name="sku" placeholder="SKU" className="input" />
                <input name="stock" type="number" placeholder="Estoque" className="input" />
                {v.use_different_price && <><input name="price" placeholder="Preço" className="input" /><input name="price_discounted" placeholder="Com desconto" className="input" /></>}
                {v.option_display_type === "color" && <input name="color" type="color" className="h-10 w-full" />}
                <label className="text-xs"><input type="checkbox" name="is_default" /> Padrão</label>
              </ActionForm>
            </div>
          ))}
          <ActionForm action={addVariation} submit="Adicionar variação" className="grid grid-cols-2 gap-2 md:grid-cols-5" buttonClass="btn-outline">
            <input type="hidden" name="product_id" value={String(p.id)} />
            <input name="label" placeholder="Nome (ex.: Cor, Tamanho)" className="input" />
            <select name="variation_type" className="select"><option value="radio_button">Botões</option><option value="dropdown">Lista suspensa</option><option value="checkbox">Caixas</option></select>
            <select name="option_display_type" className="select"><option value="text">Texto</option><option value="image">Imagem</option><option value="color">Cor</option></select>
            <label className="text-xs"><input type="checkbox" name="use_different_price" /> Preço diferente por opção</label>
          </ActionForm>
        </div>
      )}
    </div>
  );
}
