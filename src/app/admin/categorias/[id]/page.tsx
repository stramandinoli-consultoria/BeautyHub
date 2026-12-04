import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryTree } from "@/lib/catalog";
import { mediaUrl } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { saveCategory } from "@/app/actions/categories";

export default async function Categoria({ params }: PageProps<"/admin/categorias/[id]">) {
  const { id } = await params;
  const tree = await categoryTree(false);
  const c = id === "novo" ? null : tree.byId.get(Number(id));
  if (id !== "novo" && !c) notFound();
  const r = c?.raw;
  const chk = (name: string, labelText: string, v: boolean | null | undefined) => <label className="text-sm"><input type="checkbox" name={name} defaultChecked={!!v} /> {labelText}</label>;
  return (
    <div className="card">
      <Link href="/admin/categorias" className="text-sm text-brand">‹ Categorias</Link>
      <h1 className="mb-4 text-xl font-bold">{c ? `Editar: ${c.name}` : "Adicionar categoria"}</h1>
      <ActionForm action={saveCategory} className="grid gap-4 md:grid-cols-2">
        {c && <input type="hidden" name="id" value={c.id} />}
        <div><label className="label">Nome</label><input name="name" defaultValue={c?.name ?? ""} required className="input" /></div>
        <div><label className="label">Slug</label><input name="slug" defaultValue={c?.slug ?? ""} className="input" /></div>
        <div><label className="label">Categoria pai</label><select name="parent_id" defaultValue={c?.parent_id ?? 0} className="select"><option value={0}>Nenhuma (categoria principal)</option>{[...tree.byId.values()].filter((x) => x.id !== c?.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></div>
        <div><label className="label">Título (meta tag)</label><input name="title_meta_tag" defaultValue={r?.title_meta_tag ?? ""} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Descrição</label><textarea name="description" defaultValue={r?.description ?? ""} className="input" rows={3} /></div>
        <div className="md:col-span-2"><label className="label">Palavras-chave</label><input name="keywords" defaultValue={r?.keywords ?? ""} className="input" /></div>
        <div className="grid grid-cols-3 gap-2 md:col-span-2">
          <div><label className="label">Ordem</label><input name="category_order" type="number" defaultValue={r?.category_order ?? 0} className="input" /></div>
          <div><label className="label">Ordem na home</label><input name="homepage_order" type="number" defaultValue={r?.homepage_order ?? 0} className="input" /></div>
          <div><label className="label">Ordem em destaque</label><input name="featured_order" type="number" defaultValue={r?.featured_order ?? 0} className="input" /></div>
        </div>
        <div className="flex flex-wrap gap-4 md:col-span-2">
          {chk("visibility", "Visível", r ? r.visibility : true)}{chk("show_on_main_menu", "Mostrar no menu principal", r?.show_on_main_menu)}{chk("show_image_on_main_menu", "Imagem no menu", r?.show_image_on_main_menu)}
          {chk("is_featured", "Categoria em destaque", r?.is_featured)}{chk("show_products_on_index", "Produtos na página inicial", r?.show_products_on_index)}
          {chk("show_subcategory_products", "Incluir produtos das subcategorias", r?.show_subcategory_products)}{chk("show_description", "Mostrar descrição", r?.show_description)}
        </div>
        <div className="md:col-span-2">
          <label className="label">Imagem</label>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {r?.image && <img src={mediaUrl(r.image) ?? ""} alt="" className="mb-2 h-20" />}
          <input type="file" name="image" accept="image/*" className="text-sm" />
        </div>
      </ActionForm>
    </div>
  );
}
