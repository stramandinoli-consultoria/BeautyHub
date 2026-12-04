"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin, isVendor } from "@/lib/auth";
import { getConfig } from "@/lib/settings";
import { langArray, LANG_ID } from "@/lib/php";
import { slugify, toCents } from "@/lib/format";
import { saveImages } from "@/lib/upload";
import type { FormState } from "@/components/ActionForm";
import { emailNewProduct } from "@/lib/notify";

async function ownerGuard(productId?: bigint) {
  const user = await getCurrentUser();
  if (!user || !isVendor(user)) throw new Error("Sem permissão");
  if (productId) {
    const p = await db.products.findUnique({ where: { id: productId } });
    if (!p || (!isAdmin(user) && p.user_id !== user.id)) throw new Error("Sem permissão");
    return { user, product: p };
  }
  return { user, product: null };
}

/**
 * Salva o produto (passo 1 + 2 do original): dados, preço, estoque, categoria, imagens, campos personalizados e tags.
 * Produto de vendedor vai para aprovação se "Aprovar antes de publicar" estiver ligado (ou ao editar, se "aprovar após edição").
 */
export async function saveProduct(_: FormState, fd: FormData): Promise<FormState> {
  const idRaw = String(fd.get("id") ?? "");
  let guard;
  try { guard = await ownerGuard(idRaw ? BigInt(idRaw) : undefined); } catch { return { error: "Sem permissão." }; }
  const { user, product } = guard;
  const admin = isAdmin(user);
  const cfg = await getConfig();
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const title = g("title");
  if (!title) return { error: "Informe o título." };
  const price = toCents(g("price")) ?? BigInt(0);
  const discounted = toCents(g("price_discounted")) ?? price;
  if (!Number(g("category_id"))) return { error: "Escolha a categoria." };
  const asDraft = fd.get("draft") === "1";
  const needsApproval = !admin && ((!product && cfg.general.approve_before_publishing) || (product && cfg.general.approve_after_editing));
  let slug = slugify(g("slug") || title);
  const clash = await db.products.findFirst({ where: { slug, ...(product ? { id: { not: product.id } } : {}) } });
  if (clash) slug = `${slug}-${Date.now() % 100000}`;
  const data = {
    slug, product_type: g("product_type") || "physical", listing_type: g("listing_type") || "sell_on_site", sku: g("sku") || null,
    category_id: Number(g("category_id")), brand_id: Number(g("brand_id")) || null, price, price_discounted: discounted < price ? discounted : price,
    discount_rate: discounted < price && price > BigInt(0) ? Math.round(Number(((price - discounted) * BigInt(100)) / price)) : 0,
    vat_rate: Number(g("vat_rate").replace(",", ".")) || 0, stock: Number(g("stock")) || 0, currency: "BRL",
    weight: g("weight") || null, height: g("height") || null, width: g("width") || null, depth: g("depth") || null,
    shipping_class_id: Number(g("shipping_class_id")) || null, shipping_delivery_time_id: Number(g("shipping_delivery_time_id")) || null,
    demo_url: g("demo_url") || null, external_link: g("external_link") || null, multiple_sale: true,
    is_draft: asDraft, is_edited: !!product, updated_at: new Date(),
    ...(admin
      ? { status: fd.get("status") === "on", visibility: fd.get("visibility") === "on", is_special_offer: fd.get("is_special_offer") === "on", is_promoted: fd.get("is_promoted") === "on", is_rejected: false }
      : { status: needsApproval ? false : true, visibility: fd.get("visibility") === "on", is_rejected: false }),
  };
  const saved = product
    ? await db.products.update({ where: { id: product.id }, data })
    : await db.products.create({ data: { ...data, user_id: user.id, pageviews: 0, rating: "0", is_sold: false, is_deleted: false, is_active: true, is_free_product: false, is_affiliate: false, created_at: new Date() } });

  const det = await db.product_details.findFirst({ where: { product_id: saved.id, lang_id: LANG_ID } });
  const detData = { title, short_description: g("short_description"), description: String(fd.get("description") ?? "") };
  if (det) await db.product_details.update({ where: { id: det.id }, data: detData });
  else await db.product_details.create({ data: { ...detData, product_id: saved.id, lang_id: LANG_ID } });

  try {
    const files = fd.getAll("images").filter((f): f is File => f instanceof File && f.size > 0);
    const paths = await saveImages(files, "images", "img");
    const hasMain = await db.images.count({ where: { product_id: saved.id, is_main: true } });
    for (const [i, p] of paths.entries()) {
      const rel = p.replace(/^uploads\/images\//, "");
      await db.images.create({ data: { product_id: saved.id, image_default: rel, image_big: rel, image_small: rel, is_main: !hasMain && i === 0, storage: "local" } });
    }
  } catch (e) { return { error: (e as Error).message }; }
  if (cfg.product.is_product_image_required && !asDraft && !(await db.images.count({ where: { product_id: saved.id } })))
    return { error: "Envie pelo menos uma imagem (obrigatório nas configurações de produto)." };

  // Tags
  await db.product_tags.deleteMany({ where: { product_id: saved.id } });
  for (const t of g("tags").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 20)) await db.product_tags.create({ data: { product_id: saved.id, tag: t, lang_id: LANG_ID } });

  // Campos personalizados
  for (const [k, v] of fd.entries()) {
    const m = k.match(/^field_(\d+)$/);
    if (!m) continue;
    const field_id = Number(m[1]);
    const field = await db.custom_fields.findUnique({ where: { id: field_id } });
    await db.custom_fields_product.deleteMany({ where: { product_id: saved.id, field_id } });
    const val = String(v);
    if (!val) continue;
    const isOpt = ["single_select", "radio_button", "checkbox", "dropdown"].includes(field?.field_type ?? "");
    await db.custom_fields_product.create({ data: { field_id, product_id: saved.id, product_filter_key: field?.product_filter_key, field_value: isOpt ? "" : val, selected_option_id: isOpt ? Number(val) : 0 } });
  }
  if (needsApproval && !asDraft) await emailNewProduct(saved.id, title);
  revalidatePath(`/${saved.slug}`);
  const base = admin && fd.get("from") === "admin" ? "/admin/produtos" : "/dashboard/produtos";
  if (!product) redirect(`${base}/${saved.id}?novo=1`);
  return { ok: needsApproval ? "Produto salvo e enviado para aprovação." : "Produto salvo." };
}

export async function deleteImage(fd: FormData) {
  const img = await db.images.findUnique({ where: { id: Number(fd.get("image_id")) } });
  if (!img?.product_id) return;
  await ownerGuard(img.product_id);
  await db.images.delete({ where: { id: img.id } });
  if (img.is_main) {
    const next = await db.images.findFirst({ where: { product_id: img.product_id } });
    if (next) await db.images.update({ where: { id: next.id }, data: { is_main: true } });
  }
  revalidatePath("/dashboard/produtos");
}

export async function setMainImage(fd: FormData) {
  const img = await db.images.findUnique({ where: { id: Number(fd.get("image_id")) } });
  if (!img?.product_id) return;
  await ownerGuard(img.product_id);
  await db.images.updateMany({ where: { product_id: img.product_id }, data: { is_main: false } });
  await db.images.update({ where: { id: img.id }, data: { is_main: true } });
  revalidatePath("/dashboard/produtos");
}

/** Exclusão lógica (vai para "Produtos excluídos"), como no original. */
export async function deleteProduct(fd: FormData) {
  const { product } = await ownerGuard(BigInt(String(fd.get("id"))));
  await db.products.update({ where: { id: product!.id }, data: { is_deleted: true } });
  revalidatePath("/dashboard/produtos");
  revalidatePath("/admin/produtos");
}

export async function restoreProduct(fd: FormData) {
  const { product } = await ownerGuard(BigInt(String(fd.get("id"))));
  await db.products.update({ where: { id: product!.id }, data: { is_deleted: false } });
  revalidatePath("/admin/produtos");
}

/** Ações do admin na lista de produtos: aprovar, rejeitar (com motivo), ocultar, destacar, oferta. */
export async function adminProductAction(fd: FormData) {
  const user = await getCurrentUser();
  if (!isAdmin(user)) return;
  const id = BigInt(String(fd.get("id")));
  const act = String(fd.get("act"));
  const map: Record<string, object> = {
    approve: { status: true, is_rejected: false, reject_reason: null }, reject: { status: false, is_rejected: true, reject_reason: String(fd.get("reason") ?? "") || "Produto recusado." },
    hide: { visibility: false }, show: { visibility: true }, special_on: { is_special_offer: true, special_offer_date: new Date() }, special_off: { is_special_offer: false },
    promote_on: { is_promoted: true, promote_start_date: new Date(), promote_end_date: new Date(Date.now() + Number(fd.get("days") ?? 30) * 864e5), promote_day: Number(fd.get("days") ?? 30), promote_plan: "admin" },
    promote_off: { is_promoted: false }, purge: {},
  };
  if (act === "purge") {
    await db.$transaction([db.images.deleteMany({ where: { product_id: id } }), db.product_details.deleteMany({ where: { product_id: id } }), db.variation_options.deleteMany({ where: { product_id: id } }), db.variations.deleteMany({ where: { product_id: id } }), db.products.delete({ where: { id } })]);
  } else if (map[act]) await db.products.update({ where: { id }, data: map[act] });
  revalidatePath("/admin/produtos");
}

// ------------------------------------------------------------ Variações
export async function addVariation(_: FormState, fd: FormData): Promise<FormState> {
  const productId = BigInt(String(fd.get("product_id")));
  const { user } = await ownerGuard(productId);
  const label = String(fd.get("label") ?? "").trim();
  if (!label) return { error: "Informe o nome da variação (ex.: Cor, Tamanho)." };
  await db.variations.create({
    data: {
      product_id: productId, user_id: user.id, parent_id: 0, label_names: langArray("label", label), variation_type: String(fd.get("variation_type") ?? "radio_button"),
      insert_type: "one_by_one", option_display_type: String(fd.get("option_display_type") ?? "text"), show_images_on_slider: false,
      use_different_price: fd.get("use_different_price") === "on", is_visible: true,
    },
  });
  revalidatePath("/dashboard/produtos");
  return { ok: "Variação criada. Agora adicione as opções." };
}

export async function addVariationOption(_: FormState, fd: FormData): Promise<FormState> {
  const v = await db.variations.findUnique({ where: { id: Number(fd.get("variation_id")) } });
  if (!v?.product_id) return { error: "Variação não encontrada." };
  await ownerGuard(v.product_id);
  const name = String(fd.get("option_name") ?? "").trim();
  if (!name) return { error: "Informe o nome da opção." };
  const price = toCents(String(fd.get("price") ?? "")) ?? BigInt(0);
  const disc = toCents(String(fd.get("price_discounted") ?? "")) ?? price;
  await db.variation_options.create({
    data: {
      variation_id: v.id, product_id: v.product_id, parent_id: 0, option_names: langArray("option_name", name), sku: String(fd.get("sku") ?? "") || null,
      stock: Number(fd.get("stock") ?? 0), color: String(fd.get("color") ?? "") || null, price, price_discounted: disc, discount_rate: 0,
      is_default: fd.get("is_default") === "on", use_default_price: !(Number(price) > 0),
    },
  });
  revalidatePath("/dashboard/produtos");
  return { ok: "Opção adicionada." };
}

export async function deleteVariation(fd: FormData) {
  const v = await db.variations.findUnique({ where: { id: Number(fd.get("id")) } });
  if (!v?.product_id) return;
  await ownerGuard(v.product_id);
  await db.variation_options.deleteMany({ where: { variation_id: v.id } });
  await db.variations.delete({ where: { id: v.id } });
  revalidatePath("/dashboard/produtos");
}

export async function deleteVariationOption(fd: FormData) {
  const o = await db.variation_options.findUnique({ where: { id: Number(fd.get("id")) } });
  if (!o?.product_id) return;
  await ownerGuard(o.product_id);
  await db.variation_options.delete({ where: { id: o.id } });
  revalidatePath("/dashboard/produtos");
}

export async function updateOptionStock(fd: FormData) {
  const o = await db.variation_options.findUnique({ where: { id: Number(fd.get("id")) } });
  if (!o?.product_id) return;
  await ownerGuard(o.product_id);
  await db.variation_options.update({ where: { id: o.id }, data: { stock: Number(fd.get("stock") ?? 0) } });
  revalidatePath("/dashboard/produtos");
}
