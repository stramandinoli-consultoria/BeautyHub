import "server-only";
import { unzipSync } from "fflate";
import { db } from "@/lib/db";
import { pickLang } from "@/lib/php";
import { saveUpload } from "@/lib/upload";

/**
 * "Imagens em massa" do painel do vendedor, como no original:
 * ABC123.jpg é a 1ª imagem do SKU ABC123; ABC123 (1).jpg, ABC123 (2).webp são as seguintes.
 * Fotos por cor: A323-AMARELO.jpg = SKU pai + hífen + nome da cor (vale para todos os tamanhos dessa cor).
 */
export type BulkImageResult = { sku: string; file: string; result: "ok" | "erro"; detail: string };
type Entry = { name: string; data: Uint8Array };

const EXT: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif" };
export const MAX_IMAGE_BYTES = 100 * 1024 * 1024;
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export function parseImageName(fileName: string) {
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  const m = base.match(/^(.*?)(?:\s*\((\d+)\))?\.([a-z0-9]+)$/i);
  if (!m) return null;
  const ext = m[3].toLowerCase();
  if (!EXT[ext]) return null;
  return { base, key: m[1].trim(), index: m[2] ? Number(m[2]) : 0, ext, type: EXT[ext] };
}

/** Lê os arquivos enviados (imagens soltas, pasta ou ZIP com subpastas). */
export async function collectEntries(files: File[]): Promise<Entry[]> {
  const out: Entry[] = [];
  for (const f of files) {
    if (!f.size) continue;
    if (/\.zip$/i.test(f.name) || f.type === "application/zip" || f.type === "application/x-zip-compressed") {
      const z = unzipSync(new Uint8Array(await f.arrayBuffer()));
      for (const [name, data] of Object.entries(z)) {
        if (name.endsWith("/") || /(^|\/)(__MACOSX|\.)/.test(name)) continue;
        out.push({ name, data });
      }
    } else out.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
  }
  return out;
}

async function findTarget(sellerId: number, key: string) {
  const product = await db.products.findFirst({ where: { user_id: sellerId, sku: key, is_deleted: false }, select: { id: true } });
  if (product) return { productId: product.id, optionId: null as number | null, label: "produto" };
  // SKU pai + cor
  const cut = key.lastIndexOf("-");
  if (cut <= 0) return null;
  const parentSku = key.slice(0, cut), color = norm(key.slice(cut + 1));
  const parent = await db.products.findFirst({ where: { user_id: sellerId, sku: parentSku, is_deleted: false }, select: { id: true } });
  if (!parent) return null;
  const options = await db.variation_options.findMany({ where: { product_id: parent.id }, select: { id: true, option_names: true, parent_id: true } });
  const opt = options.find((o) => !Number(o.parent_id) && norm(pickLang(o.option_names, "option_name")) === color);
  if (!opt) return { productId: parent.id, optionId: null, label: "cor não encontrada" };
  return { productId: parent.id, optionId: Number(opt.id), label: "cor" };
}

export async function importBulkImages(sellerId: number, entries: Entry[], mode: "add" | "replace") {
  const results: BulkImageResult[] = [];
  const parsed = entries.map((e) => ({ e, p: parseImageName(e.name) }));
  for (const { e, p } of parsed) if (!p) results.push({ sku: "—", file: e.name, result: "erro", detail: "Formato não aceito (use JPEG, PNG, WEBP ou GIF)." });
  const groups = new Map<string, { e: Entry; p: NonNullable<ReturnType<typeof parseImageName>> }[]>();
  for (const x of parsed) if (x.p) groups.set(x.p.key, [...(groups.get(x.p.key) ?? []), { e: x.e, p: x.p }]);
  for (const [key, list] of groups) {
    list.sort((a, b) => a.p.index - b.p.index);
    const target = await findTarget(sellerId, key);
    if (!target || target.label === "cor não encontrada") {
      for (const { p } of list) results.push({ sku: key, file: p.base, result: "erro", detail: target ? "Cor não cadastrada como variação principal deste produto." : "SKU não encontrado na sua loja." });
      continue;
    }
    const isColor = target.optionId !== null;
    const where = isColor ? { product_id: target.productId, variation_option_id: target.optionId! } : { product_id: target.productId };
    if (mode === "replace") {
      if (isColor) await db.images_variation.deleteMany({ where });
      else await db.images.deleteMany({ where });
    }
    let hasMain = isColor ? !!(await db.images_variation.findFirst({ where: { ...where, is_main: true } })) : !!(await db.images.findFirst({ where: { ...where, is_main: true } }));
    for (const { e, p } of list) {
      try {
        if (e.data.byteLength > MAX_IMAGE_BYTES) throw new Error("Imagem acima de 100 MB.");
        const rel = await saveUpload(new File([e.data as BlobPart], p.base, { type: p.type }), "images", { imagesOnly: true, prefix: "img", maxBytes: MAX_IMAGE_BYTES });
        const data = { image_default: rel, image_big: rel, image_small: rel, is_main: !hasMain, storage: "local" };
        if (isColor) await db.images_variation.create({ data: { ...data, product_id: target.productId, variation_option_id: target.optionId! } });
        else await db.images.create({ data: { ...data, product_id: target.productId } });
        hasMain = true;
        results.push({ sku: key, file: p.base, result: "ok", detail: isColor ? "Imagem da cor adicionada." : data.is_main ? "Imagem principal." : "Imagem adicionada." });
      } catch (err) {
        results.push({ sku: key, file: p.base, result: "erro", detail: (err as Error).message });
      }
    }
  }
  return results;
}
