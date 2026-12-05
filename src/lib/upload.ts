import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";

const IMAGES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const DOCS = new Set([...IMAGES, "application/pdf"]);
const MAX = 10 * 1024 * 1024;

/**
 * Salva um arquivo no mesmo padrão de caminho do sistema original (uploads/<pasta>/<AAAAMM>/<arquivo>),
 * em public/ (armazenamento "local"). Para S3/R2, troque aqui, como no painel "Armazenamento".
 */
export async function saveUpload(f: File, folder: string, opts: { imagesOnly?: boolean; prefix?: string; maxBytes?: number } = {}) {
  const allowed = opts.imagesOnly ? IMAGES : DOCS;
  if (!f || !f.size || f.size > (opts.maxBytes ?? MAX) || !allowed.has(f.type)) throw new Error("Arquivo inválido (tipo ou tamanho).");
  const ym = new Date().toISOString().slice(0, 7).replace("-", "");
  const ext = f.type === "application/pdf" ? "pdf" : f.type.split("/")[1].replace("jpeg", "jpg");
  const name = `${opts.prefix ?? "file"}_${randomBytes(8).toString("hex")}.${ext}`;
  const rel = path.posix.join("uploads", folder, ym, name);
  const dir = path.join(/* turbopackIgnore: true */ process.cwd(), "public", "uploads", folder, ym);
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
  return rel;
}

export async function saveImages(files: File[], folder: string, prefix = "img") {
  const out: string[] = [];
  for (const f of files) if (f && typeof f !== "string" && f.size) out.push(await saveUpload(f, folder, { imagesOnly: true, prefix }));
  return out;
}
