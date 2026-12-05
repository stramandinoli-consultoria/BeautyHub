import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { LANG_ID, unserialize } from "@/lib/php";

/** Configurações do site, lidas das mesmas tabelas do sistema original (linha id=1). */
export const getConfig = cache(async () => {
  const [general, payment, product, site, storage] = await Promise.all([
    db.general_settings.findFirst({ orderBy: { id: "asc" } }),
    db.payment_settings.findFirst({ orderBy: { id: "asc" } }),
    db.product_settings.findFirst({ orderBy: { id: "asc" } }),
    db.settings.findFirst({ where: { lang_id: LANG_ID } }),
    db.storage_settings.findFirst({ orderBy: { id: "asc" } }),
  ]);
  if (!general || !payment || !product) throw new Error("Tabelas de configuração vazias. Rode o seed ou importe o backup.");
  const social = (unserialize(site?.social_media_data) ?? {}) as Record<string, string>;
  const emailOptions = (unserialize(general.email_options) ?? {}) as Record<string, number>;
  return { general, payment, product, site, storage, social, emailOptions };
});

export type Config = Awaited<ReturnType<typeof getConfig>>;

/** URL pública de uma imagem gravada pelo sistema (pastas uploads/...). */
export function mediaUrl(path: string | null | undefined, folder = "images") {
  if (!path) return null;
  if (/^https?:\/\//.test(path) || path.startsWith("/")) return path;
  const base = process.env.MEDIA_BASE_URL ?? "";
  if (path.startsWith("uploads/")) return `${base}/${path}`;
  return `${base}/uploads/${folder}/${path}`;
}

/** Nome da marca exibido no site (o único ponto que muda em relação ao original). */
export const SITE_NAME = process.env.SITE_NAME ?? "BeautyHub";

/** Empresa que desenvolve e mantém o site (crédito no rodapé da loja e no painel). */
export const DEV_CREDIT = { name: "strcore.consultoria", url: "https://strcore.com.br/" } as const;

/** Troca o nome antigo por SITE_NAME em textos vindos do banco importado. */
export function rebrand(text: string | null | undefined) {
  return (text ?? "").replace(/hair\s*brasil\s*shop|brasil\s*hair\s*shop/gi, SITE_NAME);
}
