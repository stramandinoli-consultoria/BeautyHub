import "server-only";
import { db } from "@/lib/db";
import { LANG_ID, serialize, unserialize } from "@/lib/php";
import { brl, dateTimeBR, toCents } from "@/lib/format";
import { primaryKey, SECRET_RE, tableColumns, type Column } from "@/lib/crud-meta";
import { ADMIN_SCREENS, SELLER_SCREENS, type Screen } from "@/lib/screens";
import { saveUpload } from "@/lib/upload";
import { mediaUrl } from "@/lib/settings";

/* eslint-disable @typescript-eslint/no-explicit-any */
const delegate = (table: string) => (db as any)[table] as {
  findMany: (a: any) => Promise<any[]>; findFirst: (a: any) => Promise<any>; count: (a: any) => Promise<number>;
  create: (a: any) => Promise<any>; update: (a: any) => Promise<any>; delete: (a: any) => Promise<any>; updateMany: (a: any) => Promise<any>;
};

export function getScreen(area: "admin" | "seller", key: string): Screen | null {
  return (area === "admin" ? ADMIN_SCREENS : SELLER_SCREENS)[key] ?? null;
}

export async function meta(s: Screen) {
  const cols = await tableColumns(s.table);
  const pk = await primaryKey(s.table);
  return { cols, pk: pk.length === 1 ? pk[0] : null, byName: new Map(cols.map((c) => [c.name, c])) };
}

export function isLangValue(v: unknown) {
  if (typeof v !== "string" || !v.startsWith("a:")) return false;
  const arr = unserialize(v);
  return Array.isArray(arr) && arr.length > 0 && typeof arr[0] === "object" && arr[0] !== null && "lang_id" in (arr[0] as object);
}

/** Mapa serializado idioma → texto (ex.: brands.name_data = a:1:{i:2;s:...}). */
function langMap(v: unknown): Record<string, unknown> | null {
  const x = unserialize(typeof v === "string" ? v : "");
  return x && typeof x === "object" && !Array.isArray(x) && Object.keys(x).every((k) => /^\d+$/.test(k)) && Object.values(x).every((y) => typeof y !== "object") ? (x as Record<string, unknown>) : null;
}

export function langEntry(v: unknown, key = "name"): Record<string, unknown> {
  const map = langMap(v);
  if (map) return { [key]: map[String(LANG_ID)] ?? Object.values(map)[0] ?? "" };
  const arr = unserialize(typeof v === "string" ? v : "") as Record<string, unknown>[] | null;
  if (!Array.isArray(arr)) return {};
  return arr.find((x) => Number(x.lang_id) === LANG_ID) ?? arr[0] ?? {};
}

export function castId(c: Column | undefined, v: string): any {
  if (!c) return Number(v);
  if (c.udt === "int8") return BigInt(v);
  if (["int2", "int4"].includes(c.udt)) return Number(v);
  return v;
}

/** Escopo do vendedor: só enxerga as próprias linhas. */
async function scopeWhere(s: Screen, sellerId?: number) {
  if (s.area !== "seller" || !s.scope || !sellerId) return {};
  if (s.scope === "__product_owner") {
    const ids = (await db.products.findMany({ where: { user_id: sellerId }, select: { id: true } })).map((p) => p.id);
    return { product_id: { in: ids } };
  }
  return { [s.scope]: sellerId };
}

export async function listRows(s: Screen, opts: { q?: string; tab?: number; page: number; perPage?: number; sellerId?: number }) {
  const { cols, pk } = await meta(s);
  const perPage = opts.perPage ?? 25;
  const and: any[] = [s.where ?? {}, await scopeWhere(s, opts.sellerId)];
  if (s.tabs && opts.tab !== undefined && s.tabs[opts.tab]) and.push(s.tabs[opts.tab].where);
  if (opts.q && s.search?.length) and.push({ OR: s.search.map((f) => ({ [f]: { contains: opts.q, mode: "insensitive" } })) });
  const where = { AND: and };
  const orderBy = s.orderBy ?? (pk ? { [pk]: "desc" } : undefined);
  const d = delegate(s.table);
  const [rows, total] = await Promise.all([d.findMany({ where, orderBy, take: perPage, skip: (opts.page - 1) * perPage }), d.count({ where })]);
  const listCols = (s.list ?? cols.slice(0, 8).map((c) => c.name)).filter((c) => cols.some((x) => x.name === c));
  return { rows, total, pages: Math.ceil(total / perPage), listCols, pk, cols };
}

/** Nomes amigáveis para ids de usuários e produtos nas listas. */
export async function lookups(rows: any[], listCols: string[]) {
  const userCols = listCols.filter((c) => /^(user_id|seller_id|buyer_id|sender_id|receiver_id|report_user_id|referrer_id)$/.test(c));
  const userIds = [...new Set(rows.flatMap((r) => userCols.map((c) => Number(r[c]))).filter(Boolean))];
  const prodIds = listCols.includes("product_id") ? [...new Set(rows.map((r) => r.product_id).filter(Boolean))] : [];
  const [users, details] = await Promise.all([
    userIds.length ? db.users.findMany({ where: { id: { in: userIds } }, select: { id: true, username: true } }) : [],
    prodIds.length ? db.product_details.findMany({ where: { product_id: { in: prodIds.map((x: any) => BigInt(x)) }, lang_id: LANG_ID }, select: { product_id: true, title: true } }) : [],
  ]);
  return {
    user: new Map(users.map((u) => [u.id, u.username ?? `#${u.id}`])),
    product: new Map(details.map((d) => [String(d.product_id), d.title ?? ""])),
    userCols: new Set(userCols),
  };
}

const ROLES: Record<number, string> = { 1: "Administrador", 2: "Vendedor", 3: "Cliente" };

export function display(s: Screen, col: string, v: any, c: Column | undefined, lk?: Awaited<ReturnType<typeof lookups>>): string {
  if (v === null || v === undefined || v === "") return "—";
  if (SECRET_RE.test(col)) return "••••••";
  if (lk?.userCols.has(col)) return lk.user.get(Number(v)) ?? `#${v}`;
  if (col === "product_id" && lk?.product.has(String(v))) return lk.product.get(String(v))!;
  if (col === "role_id") return ROLES[Number(v)] ?? String(v);
  if (s.money?.includes(col)) return brl(v);
  if (typeof v === "boolean") return v ? "Sim" : "Não";
  if (v instanceof Date) return dateTimeBR(v);
  if (c?.udt === "int8" && /_at$|^due_at$/.test(col) && Number(v) > 1e9) return dateTimeBR(new Date(Number(v) * 1000));
  if (isLangValue(v)) {
    const e = langEntry(v);
    return Object.entries(e).filter(([k]) => k !== "lang_id").map(([, x]) => (Array.isArray(x) ? x.join(", ") : String(x))).join(" · ");
  }
  if (typeof v === "string" && v.startsWith("a:")) {
    const arr = unserialize(v);
    if (Array.isArray(arr)) return arr.join(", ");
  }
  const str = typeof v === "object" ? JSON.stringify(v) : String(v);
  return str.length > 80 ? str.slice(0, 80).replace(/<[^>]+>/g, "") + "…" : str.replace(/<[^>]+>/g, "");
}

export function editableColumns(s: Screen, cols: Column[], pk: string | null) {
  const list = cols.filter((c) => {
    if (c.name === pk && c.udt !== "varchar") return false;
    if (s.fields) return s.fields.includes(c.name);
    if (s.hide?.includes(c.name)) return false;
    if (s.area === "seller" && s.scope === c.name) return false;
    return !["created_at", "updated_at"].includes(c.name);
  });
  // Mantém a ordem dos campos do formulário original quando definida.
  return s.fields ? s.fields.map((f) => list.find((c) => c.name === f)).filter((c): c is Column => !!c) : list;
}

const isFile = (v: FormDataEntryValue | null): v is File => typeof v === "object" && v !== null && "arrayBuffer" in v;

/** Grava a imagem enviada pelo botão "Selecione a imagem" (e a miniatura, quando a tela pede). */
async function saveImageField(s: Screen, col: string, fd: FormData, data: Record<string, any>) {
  const spec = s.images![col];
  const f = fd.get(col);
  if (isFile(f) && f.size > 0) {
    const rel = await saveUpload(f, spec.folder, { imagesOnly: true, prefix: spec.prefix ?? spec.folder });
    data[col] = rel;
    if (spec.thumb) data[spec.thumb.col] = await makeThumb(rel, spec.thumb.width);
  } else if (fd.get(`${col}__remover`) === "1") {
    data[col] = "";
    if (spec.thumb) data[spec.thumb.col] = "";
  }
}

async function makeThumb(rel: string, width: number) {
  try {
    const [{ default: sharp }, path] = await Promise.all([import("sharp"), import("node:path")]);
    const src = path.join(/* turbopackIgnore: true */ process.cwd(), "public", rel);
    const out = rel.replace(/(\.[a-z]+)$/i, "_thumb.webp");
    await sharp(src).resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toFile(path.join(/* turbopackIgnore: true */ process.cwd(), "public", out));
    return out;
  } catch (e) {
    console.error("miniatura", e);
    return rel;
  }
}

/** Espaço publicitário: o banner enviado vira o código do anúncio, como no original. */
async function saveAdBanners(fd: FormData, data: Record<string, any>) {
  for (const dev of ["desktop", "mobile"] as const) {
    const f = fd.get(`file_ad_code_${dev}`);
    if (!isFile(f) || !f.size) continue;
    const rel = await saveUpload(f, "blocks", { imagesOnly: true, prefix: "block" });
    const url = String(fd.get(`url_ad_code_${dev}`) ?? "").trim();
    const w = Number(fd.get(`${dev}_width`)) || "", h = Number(fd.get(`${dev}_height`)) || "";
    const img = `<img src="${mediaUrl(rel)}" alt=""${w ? ` width="${w}"` : ""}${h ? ` height="${h}"` : ""}>`;
    data[`ad_code_${dev}`] = /^https?:\/\//.test(url) ? `<a href="${url.replace(/"/g, "&quot;")}" target="_blank" rel="noopener">${img}</a>` : img;
  }
}

/** Converte o valor do formulário para o tipo da coluna. */
function parseValue(s: Screen, c: Column, fd: FormData, current: any): { skip?: boolean; value?: any } {
  const name = c.name;
  // Campo multilíngue (array serializado do PHP): edita a entrada em português.
  const keys = s.langKeys?.[name] ?? (isLangValue(current) ? Object.keys(langEntry(current)).filter((k) => k !== "lang_id") : null);
  if (keys && keys.length) {
    const map = langMap(current) ?? (s.langMaps?.includes(name) && !current ? {} : null);
    if (map) {
      map[String(LANG_ID)] = String(fd.get(`${name}__${keys[0]}`) ?? "");
      return { value: serialize(map) };
    }
    const arr = (unserialize(typeof current === "string" ? current : "") as Record<string, unknown>[] | null) ?? [];
    let entry = arr.find((x) => Number(x.lang_id) === LANG_ID);
    if (!entry) { entry = { lang_id: LANG_ID }; arr.push(entry); }
    for (const k of keys) {
      const raw = String(fd.get(`${name}__${k}`) ?? "");
      entry[k] = Array.isArray(entry[k]) ? raw.split("\n").map((x) => x.trim()).filter(Boolean) : raw;
    }
    return { value: serialize(arr) };
  }
  if (c.type === "boolean") return { value: fd.get(name) === "on" || fd.get(name) === "1" };
  const raw = fd.get(name);
  if (raw === null) return { skip: true };
  const v = String(raw);
  if (SECRET_RE.test(name) && v === "") return { skip: true };
  if (v === "" && c.nullable) return { value: null };
  if (s.money?.includes(name)) {
    const cents = toCents(v) ?? BigInt(0);
    return { value: c.udt === "int8" ? cents : c.type === "character varying" || c.type === "text" ? String(cents) : Number(cents) };
  }
  if (["int2", "int4"].includes(c.udt)) return { value: v === "" ? 0 : Math.trunc(Number(v)) };
  if (c.udt === "int8") return { value: BigInt(Math.trunc(Number(v) || 0)) };
  if (["float4", "float8"].includes(c.udt)) return { value: Number(v.replace(",", ".")) || 0 };
  if (c.udt === "numeric") return { value: v.replace(",", ".") || "0" };
  if (c.type.startsWith("timestamp") || c.type === "date") return { value: v ? new Date(v) : null };
  if (c.udt === "json" || c.udt === "jsonb") { try { return { value: JSON.parse(v) }; } catch { return { value: v }; } }
  return { value: c.maxLen ? v.slice(0, c.maxLen) : v };
}

export async function getRow(s: Screen, id: string | null, sellerId?: number) {
  const { pk, byName } = await meta(s);
  const d = delegate(s.table);
  const scope = await scopeWhere(s, sellerId);
  if (s.single) return d.findFirst({ where: s.single, orderBy: pk ? { [pk]: "asc" } : undefined });
  if (!id || !pk) return null;
  return d.findFirst({ where: { AND: [{ [pk]: castId(byName.get(pk), id) }, s.where ?? {}, scope] } });
}

export async function saveRow(s: Screen, id: string | null, fd: FormData, sellerId?: number) {
  const { cols, pk, byName } = await meta(s);
  const current = id || s.single ? await getRow(s, id, sellerId) : null;
  if ((id || s.single) && !current) throw new Error("Registro não encontrado.");
  const data: Record<string, any> = {};
  for (const c of editableColumns(s, cols, pk)) {
    if (s.images?.[c.name]) { await saveImageField(s, c.name, fd, data); continue; }
    const r = parseValue(s, c, fd, current?.[c.name]);
    if (!r.skip) data[c.name] = r.value;
  }
  if (s.adBanners) await saveAdBanners(fd, data);
  const d = delegate(s.table);
  if (current && pk) {
    if (byName.has("updated_at")) data.updated_at = new Date();
    return d.update({ where: { [pk]: current[pk] }, data });
  }
  if (s.noCreate || s.readonly) throw new Error("Esta tela não permite criar registros.");
  for (const [k, v] of Object.entries(s.defaults ?? {})) if (data[k] === undefined || data[k] === null || data[k] === "") data[k] = byName.get(k)?.udt === "varchar" ? String(v) : v;
  if (s.area === "seller" && s.scope && !s.scope.startsWith("__") && sellerId) data[s.scope] = sellerId;
  if (byName.has("updated_at") && data.updated_at === undefined) data.updated_at = new Date();
  return d.create({ data });
}

export async function deleteRow(s: Screen, id: string, sellerId?: number) {
  const { pk } = await meta(s);
  const row = await getRow(s, id, sellerId);
  if (!row || !pk || s.noDelete || s.readonly) throw new Error("Não é possível excluir.");
  await delegate(s.table).delete({ where: { [pk]: row[pk] } });
}

export function actionApplies(a: { when?: Record<string, unknown> }, row: any) {
  return !a.when || Object.entries(a.when).every(([k, v]) => row[k] === v || (typeof row[k] === "bigint" && Number(row[k]) === v));
}

export async function runRowAction(s: Screen, id: string, index: number) {
  const { pk, byName } = await meta(s);
  const a = s.actions?.[index];
  const row = await getRow(s, id);
  if (!a || !row || !pk || !actionApplies(a, row)) throw new Error("Ação indisponível.");
  const data: Record<string, any> = {};
  for (const [k, v] of Object.entries(a.set)) data[k] = byName.get(k)?.udt === "int8" && typeof v === "number" ? BigInt(v) : v;
  await delegate(s.table).update({ where: { [pk]: row[pk] }, data });
  if (a.run) await runHook(a.run, row);
}

/** Efeitos extras de algumas ações, iguais ao original. */
async function runHook(name: string, row: any) {
  const { markOrderPaid } = await import("@/lib/orders");
  if (name === "shop_approved" || name === "shop_rejected") {
    const { emailShopDecision } = await import("@/lib/notify");
    await emailShopDecision(row.id, name === "shop_approved");
  }
  if (name === "payout_refund") await db.users.update({ where: { id: row.user_id }, data: { balance: { increment: row.amount } } });
  if (name === "bank_transfer_paid" && row.report_type === "order") await markOrderPaid(row.report_item_id, { method: "Bank Transfer" });
  if (name === "anonymize") {
    await db.users.update({ where: { id: row.id }, data: { email: `excluido${row.id}@exemplo.test`, username: `excluido-${row.id}`, slug: `excluido-${row.id}`, first_name: null, last_name: null, phone_number: null, address: null, tax_registration_number: null, avatar: null, about_me: null } });
    await db.shipping_addresses.deleteMany({ where: { user_id: row.id } });
  }
  if (name === "refund") {
    const item = await db.order_products.findUnique({ where: { id: Number(row.order_product_id) } });
    if (item) {
      await db.order_products.update({ where: { id: item.id }, data: { order_status: "refund_approved" } });
      const earning = await db.earnings.findFirst({ where: { order_product_id: item.id, is_refunded: false } });
      const viaAsaas = await db.asaas_payments.findFirst({ where: { order_id: Number(item.order_id) } });
      if (earning) {
        await db.earnings.update({ where: { id: earning.id }, data: { is_refunded: true } });
        if (!viaAsaas && item.seller_id) await db.users.update({ where: { id: item.seller_id }, data: { balance: { decrement: earning.earned_amount ?? BigInt(0) } } });
      }
      if (viaAsaas?.payment_id) {
        const { asaas } = await import("@/lib/asaas");
        await asaas("POST", `/payments/${viaAsaas.payment_id}/refund`, { value: Number(item.product_total_price) / 100, description: `Reembolso item ${item.id}` }).catch((e) => console.error("Asaas refund", e));
      }
    }
  }
}
