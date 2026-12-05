/**
 * Baixa para este projeto todas as imagens e arquivos que o banco referencia.
 *
 * No site atual as imagens ficam no disco do próprio servidor (storage_settings.storage = 'local'),
 * dentro da pasta uploads/ do sistema, e são servidas em https://hairbrasilshop.com.br/uploads/...:
 *   uploads/images/AAAAMM/   fotos dos produtos e das variações (img_, img_lg_, img_sm_)
 *   uploads/slider/          slides da página inicial (desktop e celular)
 *   uploads/blocks/          banners da página inicial, marcas, bandeiras
 *   uploads/category/        imagens das categorias
 *   uploads/blog/            imagens do blog
 *   uploads/logo/            logo, logo do e-mail e favicon
 *   uploads/profile/         avatar e capa das lojas
 *
 * O script lê o banco (já importado), monta a lista de arquivos e baixa cada um para public/uploads/...,
 * mantendo o mesmo caminho. Depois é só deixar MEDIA_BASE_URL vazio no .env para o site usar as cópias locais.
 *
 * Uso:
 *   npx tsx scripts/baixar-imagens.ts                       baixa de https://hairbrasilshop.com.br
 *   npx tsx scripts/baixar-imagens.ts --pasta-local=/caminho/uploads   copia de uma cópia da pasta uploads do servidor (FTP/zip)
 *   opções: --origem=URL  --destino=public  --concorrencia=6  --listar (só gera a lista, sem baixar)
 *           --reescrever-html   troca links absolutos do site antigo (…/uploads/…) por /uploads/… nos textos do banco
 * Arquivos já baixados são pulados, então pode rodar de novo se a conexão cair.
 * Ao final grava public/uploads/_relatorio-imagens.csv com o resultado de cada arquivo.
 */
import "dotenv/config";
import { copyFile, mkdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Client } from "pg";

const arg = (k: string, d = "") => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=").slice(1).join("=") ?? d;
const flag = (k: string) => process.argv.includes(`--${k}`);
const ORIGEM = arg("origem", "https://hairbrasilshop.com.br").replace(/\/$/, "");
const DESTINO = path.resolve(arg("destino", "public"));
const LOCAL = arg("pasta-local");
const CONC = Math.max(1, Number(arg("concorrencia", "6")));
const EXT = /\.(jpe?g|png|webp|gif|svg|ico|avif|pdf|mp4|zip)$/i;
const HOST_RE = /(?:https?:)?\/\/(?:www\.)?hairbrasilshop\.com\.br\/(uploads\/[^"'\s)<>?#]+)/gi;

/** Converte o valor gravado no banco no caminho relativo "uploads/…". */
function normalize(v: string, table: string): string | null {
  v = v.trim().replace(/^\/+/, "");
  if (!v || /^https?:/i.test(v) || !EXT.test(v.split("?")[0])) return null;
  if (v.startsWith("uploads/")) return v.split("?")[0];
  // fotos de produto e variação são gravadas só como "AAAAMM/arquivo" (pasta uploads/images)
  if (/^(images|images_variation|images_file_manager)$/.test(table) || /^\d{6}\//.test(v)) return `uploads/images/${v}`;
  return null;
}

async function collect(db: Client) {
  const cols = await db.query<{ t: string; c: string }>(
    `select table_name t, column_name c from information_schema.columns where table_schema='public' and data_type in ('character varying','text')`,
  );
  const files = new Map<string, string>(); // caminho -> origem no banco
  for (const { t, c } of cols.rows) {
    const q = `select distinct "${c}" v from "${t}" where "${c}" ~* '(\\.(jpe?g|png|webp|gif|svg|ico|avif|pdf|mp4|zip)($|\\?))|/uploads/'`;
    const r = await db.query<{ v: string }>(q).catch(() => ({ rows: [] as { v: string }[] }));
    for (const { v } of r.rows) {
      if (!v) continue;
      const n = v.length < 400 ? normalize(v, t) : null;
      if (n) files.set(n, `${t}.${c}`);
      for (const m of v.matchAll(HOST_RE)) files.set(decodeURI(m[1]), `${t}.${c} (html)`);
      for (const m of v.matchAll(/["'(]\/?(uploads\/[^"'\s)<>?#]+\.(?:jpe?g|png|webp|gif|svg|avif))/gi)) files.set(m[1], `${t}.${c} (html)`);
    }
  }
  return files;
}

async function exists(p: string) {
  try { return (await stat(p)).size > 0; } catch { return false; }
}

async function fetchOne(rel: string): Promise<string> {
  const out = path.join(DESTINO, rel);
  if (await exists(out)) return "ja-existia";
  await mkdir(path.dirname(out), { recursive: true });
  if (LOCAL) {
    const src = path.join(LOCAL, rel.replace(/^uploads\//, ""));
    if (!(await exists(src))) return "nao-encontrado-na-pasta";
    await copyFile(src, out);
    return "copiado";
  }
  for (let i = 1; i <= 3; i++) {
    try {
      const r = await fetch(`${ORIGEM}/${rel.split("/").map(encodeURIComponent).join("/")}`, { signal: AbortSignal.timeout(30000), headers: { "User-Agent": "BeautyHub-migracao/1.0" } });
      if (r.status === 404) return "404";
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      await writeFile(out, Buffer.from(await r.arrayBuffer()));
      return "baixado";
    } catch (e) {
      if (i === 3) return `erro: ${(e as Error).message}`;
      await new Promise((res) => setTimeout(res, 1000 * i));
    }
  }
  return "erro";
}

async function rewriteHtml(db: Client) {
  const cols = await db.query<{ t: string; c: string }>(
    `select table_name t, column_name c from information_schema.columns where table_schema='public' and data_type='text'`,
  );
  let total = 0;
  for (const { t, c } of cols.rows) {
    const r = await db.query(
      `update "${t}" set "${c}" = regexp_replace("${c}", '(https?:)?//(www\\.)?hairbrasilshop\\.com\\.br/uploads/', '/uploads/', 'gi') where "${c}" ~* 'hairbrasilshop\\.com\\.br/uploads/'`,
    ).catch(() => ({ rowCount: 0 }));
    total += r.rowCount ?? 0;
  }
  console.log(`Links reescritos em ${total} registros.`);
}

async function main() {
  const db = new Client({ connectionString: process.env.DATABASE_URL?.split("?")[0] });
  await db.connect();
  const files = await collect(db);
  const byFolder = new Map<string, number>();
  for (const f of files.keys()) { const k = f.split("/").slice(0, 2).join("/"); byFolder.set(k, (byFolder.get(k) ?? 0) + 1); }
  console.log(`${files.size} arquivos referenciados no banco:`);
  for (const [k, n] of [...byFolder].sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(24)} ${n}`);
  await mkdir(path.join(DESTINO, "uploads"), { recursive: true });
  const rows: string[] = ["arquivo;tabela_coluna;resultado"];
  if (!flag("listar")) {
    console.log(LOCAL ? `Copiando de ${LOCAL}…` : `Baixando de ${ORIGEM} para ${DESTINO}/uploads (${CONC} por vez)…`);
    const list = [...files.keys()];
    const count: Record<string, number> = {};
    let done = 0;
    await Promise.all(Array.from({ length: CONC }, async () => {
      while (list.length) {
        const rel = list.shift()!;
        const res = await fetchOne(rel);
        const key = res.startsWith("erro") ? "erro" : res;
        count[key] = (count[key] ?? 0) + 1;
        rows.push(`${rel};${files.get(rel)};${res}`);
        if (++done % 100 === 0) console.log(`  ${done}/${files.size}`);
      }
    }));
    console.log("Resultado:", count);
  } else for (const [f, src] of files) rows.push(`${f};${src};listado`);
  await writeFile(path.join(DESTINO, "uploads", "_relatorio-imagens.csv"), "﻿" + rows.join("\r\n"));
  console.log(`Relatório: ${path.join(DESTINO, "uploads", "_relatorio-imagens.csv")}`);
  if (flag("reescrever-html")) await rewriteHtml(db);
  await db.end();
  console.log('Pronto. Deixe MEDIA_BASE_URL="" no .env para o site usar as imagens locais.');
}

main().catch((e) => { console.error(e); process.exit(1); });
