import "server-only";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX = 5 * 1024 * 1024;

/**
 * Salva imagens enviadas em public/uploads (armazenamento local).
 * Para produção em nuvem, troque por S3 ou similar, como no painel "Armazenamento" do site atual.
 */
export async function saveImages(files: File[], folder: string) {
  const urls: string[] = [];
  const dir = path.join(process.cwd(), "public", "uploads", folder);
  await mkdir(dir, { recursive: true });
  for (const f of files) {
    if (!f || typeof f === "string" || !f.size || !ALLOWED.has(f.type) || f.size > MAX) continue;
    const ext = f.type.split("/")[1].replace("jpeg", "jpg");
    const name = `${randomUUID()}.${ext}`;
    await writeFile(path.join(dir, name), Buffer.from(await f.arrayBuffer()));
    urls.push(`/uploads/${folder}/${name}`);
  }
  return urls;
}
