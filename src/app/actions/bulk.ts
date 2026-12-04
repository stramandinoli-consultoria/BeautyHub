"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSeller, isAdmin } from "@/lib/auth";
import { getConfig } from "@/lib/settings";
import { LANG_ID } from "@/lib/php";
import { slugify, toCents } from "@/lib/format";
import { parseCsv } from "@/lib/csv";
import type { FormState } from "@/components/ActionForm";

const MAX_ROWS = 1000;

/**
 * Upload em massa por planilha CSV (equivalente ao "Upload em massa" do original).
 * Se já existir produto do vendedor com o mesmo SKU, atualiza título, preços e estoque; senão cria.
 * image_url aceita um ou mais links (separados por |), guardados como imagens externas.
 */
export async function bulkUpload(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const f = fd.get("file");
  if (!(f instanceof File) || !f.size) return { error: "Escolha o arquivo CSV." };
  if (f.size > 5 * 1024 * 1024) return { error: "Arquivo maior que 5 MB." };
  const rows = parseCsv(await f.text());
  if (!rows.length) return { error: "Planilha vazia ou sem cabeçalho." };
  if (rows.length > MAX_ROWS) return { error: `Máximo de ${MAX_ROWS} linhas por envio.` };
  if (!("title" in rows[0]) || !("price" in rows[0])) return { error: "Cabeçalho inválido. Baixe o modelo e mantenha os nomes das colunas." };
  const cfg = await getConfig();
  const needsApproval = !isAdmin(user) && !!cfg.general.approve_before_publishing;
  const cats = new Set((await db.categories.findMany({ select: { id: true } })).map((c) => c.id));
  const errors: string[] = [];
  let created = 0, updated = 0;
  for (const [i, r] of rows.entries()) {
    const line = i + 2;
    const title = r.title, catId = Number(r.category_id), price = toCents(r.price);
    const existing = r.sku ? await db.products.findFirst({ where: { user_id: user.id, sku: r.sku, is_deleted: false } }) : null;
    if (!existing && (!title || !cats.has(catId) || price == null)) { errors.push(`Linha ${line}: título, category_id válido e preço são obrigatórios.`); continue; }
    try {
      const p0 = price ?? existing?.price ?? BigInt(0);
      const disc = toCents(r.price_discounted) ?? (price != null ? price : existing?.price_discounted ?? p0);
      const common = {
        ...(price != null || r.price_discounted ? { price: p0, price_discounted: disc < p0 ? disc : p0, discount_rate: disc < p0 && p0 > BigInt(0) ? Math.round(Number(((p0 - disc) * BigInt(100)) / p0)) : 0 } : {}),
        ...(r.stock !== undefined && r.stock !== "" ? { stock: Math.max(0, Math.floor(Number(r.stock)) || 0) } : {}),
        ...(cats.has(catId) ? { category_id: catId } : {}),
        ...(Number(r.brand_id) ? { brand_id: Number(r.brand_id) } : {}),
        ...(r.weight ? { weight: r.weight.replace(",", ".") } : {}), ...(r.width ? { width: r.width.replace(",", ".") } : {}),
        ...(r.height ? { height: r.height.replace(",", ".") } : {}), ...(r.depth ? { depth: r.depth.replace(",", ".") } : {}),
        ...(r.vat_rate ? { vat_rate: Number(r.vat_rate.replace(",", ".")) || 0 } : {}),
        updated_at: new Date(),
      };
      let id: bigint;
      if (existing) {
        await db.products.update({ where: { id: existing.id }, data: common });
        id = existing.id; updated++;
      } else {
        let slug = slugify(r.slug || title) || `produto-${Date.now()}`;
        if (await db.products.findFirst({ where: { slug } })) slug = `${slug}-${Date.now() % 100000}${i}`;
        const p = await db.products.create({
          data: { ...common, slug, sku: r.sku || null, product_type: "physical", listing_type: "sell_on_site", currency: "BRL", user_id: user.id, status: !needsApproval, visibility: true, is_draft: false,
            is_deleted: false, is_sold: false, is_rejected: false, is_active: true, is_free_product: false, is_affiliate: false, multiple_sale: true, pageviews: 0, rating: "0", created_at: new Date() },
        });
        id = p.id; created++;
      }
      if (title || r.description || r.short_description) {
        const det = await db.product_details.findFirst({ where: { product_id: id, lang_id: LANG_ID } });
        const data = { ...(title ? { title } : {}), ...(r.short_description ? { short_description: r.short_description } : {}), ...(r.description ? { description: r.description } : {}) };
        if (det) await db.product_details.update({ where: { id: det.id }, data });
        else await db.product_details.create({ data: { product_id: id, lang_id: LANG_ID, title: title || "", short_description: r.short_description ?? "", description: r.description ?? "" } });
      }
      if (r.tags) {
        await db.product_tags.deleteMany({ where: { product_id: id } });
        for (const t of r.tags.split(/[|,]/).map((x) => x.trim()).filter(Boolean).slice(0, 20)) await db.product_tags.create({ data: { product_id: id, tag: t, lang_id: LANG_ID } });
      }
      const urls = (r.image_url ?? "").split("|").map((u) => u.trim()).filter((u) => /^https?:\/\/\S+$/i.test(u)).slice(0, 10);
      if (urls.length) {
        const have = new Set((await db.images.findMany({ where: { product_id: id }, select: { image_default: true } })).map((x) => x.image_default));
        let hasMain = (await db.images.count({ where: { product_id: id, is_main: true } })) > 0;
        for (const u of urls) {
          if (have.has(u)) continue;
          await db.images.create({ data: { product_id: id, image_default: u, image_big: u, image_small: u, is_main: !hasMain, storage: "external" } });
          hasMain = true;
        }
      }
    } catch (e) { errors.push(`Linha ${line}: ${e instanceof Error ? e.message.split("\n").pop() : e}`); }
  }
  revalidatePath("/dashboard/produtos");
  const msg = `${created} produtos criados, ${updated} atualizados${needsApproval && created ? " (novos aguardam aprovação)" : ""}.`;
  return errors.length ? { error: `${msg} ${errors.length} linhas com erro: ${errors.slice(0, 10).join(" ")}` } : { ok: msg };
}
