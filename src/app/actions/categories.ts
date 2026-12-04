"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { LANG_ID } from "@/lib/php";
import { slugify } from "@/lib/format";
import { saveUpload } from "@/lib/upload";
import type { FormState } from "@/components/ActionForm";

/** Categoria com nome em categories_lang, árvore (parent_id, level, parent_tree) e opções do original. */
export async function saveCategory(_: FormState, fd: FormData): Promise<FormState> {
  await requireAdmin();
  const id = Number(fd.get("id")) || null;
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const name = g("name");
  if (!name) return { error: "Informe o nome." };
  const parent_id = Number(g("parent_id")) || 0;
  const parent = parent_id ? await db.categories.findUnique({ where: { id: parent_id } }) : null;
  const b = (k: string) => fd.get(k) === "on";
  let image: string | undefined;
  try { const f = fd.get("image"); if (f instanceof File && f.size) image = await saveUpload(f, "category", { imagesOnly: true, prefix: "category" }); } catch (e) { return { error: (e as Error).message }; }
  const data = {
    slug: slugify(g("slug") || name), parent_id, level: parent ? (parent.level ?? 1) + 1 : 1,
    parent_tree: parent ? [parent.parent_tree, parent.id].filter(Boolean).join(",") : null, tree_id: parent ? parent.tree_id ?? parent.id : undefined,
    title_meta_tag: g("title_meta_tag"), description: g("description"), keywords: g("keywords"),
    category_order: Number(g("category_order")) || 0, homepage_order: Number(g("homepage_order")) || 0, featured_order: Number(g("featured_order")) || 0,
    visibility: b("visibility"), is_featured: b("is_featured"), show_on_main_menu: b("show_on_main_menu"), show_image_on_main_menu: b("show_image_on_main_menu"),
    show_products_on_index: b("show_products_on_index"), show_subcategory_products: b("show_subcategory_products"), show_description: b("show_description"),
    ...(image ? { image, storage: "local" } : {}),
  };
  const cat = id ? await db.categories.update({ where: { id }, data }) : await db.categories.create({ data: { ...data, created_at: new Date() } });
  if (!id && !parent) await db.categories.update({ where: { id: cat.id }, data: { tree_id: cat.id } });
  const lang = await db.categories_lang.findFirst({ where: { category_id: cat.id, lang_id: LANG_ID } });
  if (lang) await db.categories_lang.update({ where: { id: lang.id }, data: { name } });
  else await db.categories_lang.create({ data: { category_id: cat.id, lang_id: LANG_ID, name } });
  revalidatePath("/admin/categorias");
  if (!id) redirect("/admin/categorias");
  return { ok: "Categoria salva." };
}

export async function deleteCategory(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  if (await db.categories.count({ where: { parent_id: id } })) return;
  await db.categories_lang.deleteMany({ where: { category_id: id } });
  await db.categories.delete({ where: { id } });
  revalidatePath("/admin/categorias");
}
