import "server-only";
import { db } from "@/lib/db";
import { serialize, unserialize } from "@/lib/php";
import { tableColumns } from "@/lib/crud-meta";
import { saveUpload } from "@/lib/upload";
import { centsToInput, toCents } from "@/lib/format";
import type { ConfigPage, Field } from "@/lib/admin-config";

type Row = Record<string, unknown> & { id: number };
const TABLES = ["general_settings", "settings", "product_settings", "payment_settings", "storage_settings"] as const;
type Table = (typeof TABLES)[number];
const model = (t: Table) => (db as unknown as Record<Table, { findFirst: (a: unknown) => Promise<Row | null>; update: (a: unknown) => Promise<Row>; create: (a: unknown) => Promise<Row> }>)[t];
const tableOf = (f: Field): Table => (f.src === "social" || f.src === "settings_ser" ? "settings" : f.src === "email_options" || f.src === "logo_size" ? "general_settings" : f.src);

async function rows(langId: number) {
  const out = {} as Record<Table, Row | null>;
  for (const t of TABLES) out[t] = await model(t).findFirst(t === "settings" ? { where: { lang_id: langId } } : { orderBy: { id: "asc" } });
  return out;
}

const getPath = (obj: unknown, path: string[]): unknown => path.reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
function setPath(obj: Record<string, unknown>, path: string[], v: unknown) {
  let o = obj;
  for (const k of path.slice(0, -1)) { if (!o[k] || typeof o[k] !== "object") o[k] = {}; o = o[k] as Record<string, unknown>; }
  o[path[path.length - 1]] = v;
}

export type FaqItem = { o: string; q: string; a: string };

/** Valores atuais de todos os campos da tela, como texto para o formulário. */
export async function loadConfig(page: ConfigPage, langId: number) {
  const r = await rows(langId);
  const values: Record<string, string> = {};
  const faq: Record<string, FaqItem[]> = {};
  for (const tab of page.tabs) for (const f of tab.fields) {
    const row = r[tableOf(f)];
    let v: unknown;
    if (f.src === "social") v = (unserialize(row?.social_media_data as string) as Record<string, string> | null)?.[f.name];
    else if (f.src === "email_options") v = (unserialize(row?.email_options as string) as Record<string, number> | null)?.[f.name];
    else if (f.src === "logo_size") { const [w, h] = String(row?.logo_size ?? "").split("x"); v = f.name === "logo_width" ? w : h; }
    else if (f.src === "settings_ser") {
      const [col, ...path] = f.name.split(".");
      const data = unserialize(row?.[col] as string);
      if (f.kind === "faq") { faq[f.name] = Object.values((data as Record<string, FaqItem>) ?? {}).map((x) => ({ o: String(x.o ?? ""), q: String(x.q ?? ""), a: String(x.a ?? "") })); continue; }
      v = getPath(data, path);
    } else v = row?.[f.name];
    if (f.kind === "password") values[f.name] = v ? "__set__" : "";
    else if (f.kind === "money") values[f.name] = v == null ? "" : centsToInput(BigInt(v as number));
    else if (typeof v === "boolean") values[f.name] = v ? "1" : "0";
    else values[f.name] = v == null ? "" : String(v);
  }
  return { values, faq, exists: { settings: !!r.settings } };
}

/** Grava os campos de uma aba (só os que pertencem a ela), convertendo para o tipo da coluna. */
export async function saveConfig(page: ConfigPage, tabKey: string, fd: FormData, langId: number) {
  const tab = page.tabs.find((t) => t.key === tabKey);
  if (!tab) throw new Error("Aba inválida");
  const r = await rows(langId);
  const data: Partial<Record<Table, Record<string, unknown>>> = {};
  const put = (t: Table, col: string, v: unknown) => { (data[t] ??= {})[col] = v; };
  const g = (n: string) => String(fd.get(n) ?? "").trim();
  const ser: Record<string, Record<string, unknown>> = {};
  const serOf = (t: Table, col: string) => (ser[`${t}.${col}`] ??= ((unserialize(r[t]?.[col] as string) as Record<string, unknown>) ?? {}));
  let logo: [string, string] | null = null;
  for (const f of tab.fields) {
    const t = tableOf(f);
    if (f.src === "social") { serOf(t, "social_media_data")[f.name] = g(f.name); continue; }
    if (f.src === "email_options") { serOf(t, "email_options")[f.name] = g(f.name) === "1" ? 1 : 0; continue; }
    if (f.src === "logo_size") { logo ??= (String(r.general_settings?.logo_size ?? "160x60").split("x") as [string, string]); logo[f.name === "logo_width" ? 0 : 1] = String(Number(g(f.name)) || 0); continue; }
    if (f.src === "settings_ser") {
      const [col, ...path] = f.name.split(".");
      if (f.kind === "faq") {
        const qs = fd.getAll(`${f.name}_q`).map(String), as = fd.getAll(`${f.name}_a`).map(String), os = fd.getAll(`${f.name}_o`).map(String);
        const list = qs.map((q, i) => ({ o: os[i] || String(i + 1), q: q.trim(), a: (as[i] ?? "").trim() })).filter((x) => x.q).sort((a, b) => Number(a.o) - Number(b.o));
        ser[`${t}.${col}`] = Object.fromEntries(list.map((x, i) => [String(i), x]));
      } else setPath(serOf(t, col), path, g(f.name));
      continue;
    }
    if (f.kind === "password" && !g(f.name)) continue;
    if (f.kind === "file") {
      const file = fd.get(f.name);
      if (file instanceof File && file.size) put(t, f.name, await saveUpload(file, f.folder ?? "logo", { imagesOnly: true, prefix: f.name }));
      continue;
    }
    const cols = await tableColumns(t);
    const c = cols.find((x) => x.name === f.name);
    if (!c) continue;
    const raw = f.kind === "check" ? (fd.get(f.name) ? "1" : "0") : f.kind === "rich" || f.kind === "code" || f.kind === "textarea" ? String(fd.get(f.name) ?? "") : g(f.name);
    let v: unknown = raw;
    if (c.type === "boolean") v = raw === "1";
    else if (["integer", "smallint"].includes(c.type)) v = raw === "" ? null : Math.trunc(Number(raw.replace(",", "."))) || 0;
    else if (c.type === "bigint") v = f.kind === "money" ? (toCents(raw) ?? BigInt(0)) : raw === "" ? null : BigInt(Math.trunc(Number(raw)) || 0);
    else if (["numeric", "double precision", "real"].includes(c.type)) v = raw === "" ? null : Number(raw.replace(",", ".")) || 0;
    else v = raw === "" && c.nullable ? null : raw;
    put(t, f.name, v);
  }
  for (const [k, obj] of Object.entries(ser)) { const [t, col] = k.split(".") as [Table, string]; put(t, col, serialize(obj)); }
  if (logo) put("general_settings", "logo_size", logo.join("x"));
  for (const [t, d] of Object.entries(data) as [Table, Record<string, unknown>][]) {
    const row = r[t];
    if (row) await model(t).update({ where: { id: row.id }, data: d });
    else await model(t).create({ data: { ...d, ...(t === "settings" ? { lang_id: langId } : {}) } });
  }
}
