import "server-only";
import { db } from "@/lib/db";
import type { PricedLine, ShippingChoice } from "@/lib/cart";

/**
 * Cotação de frete por API, por vendedor (tabela shipping_integrations, como no painel original):
 * - correios:    access_token = JSON { usuario, codigo_acesso, cartao, contrato, dr, servicos: "03220,03298" }
 * - superfrete:  access_token = token da SuperFrete
 * - melhorenvio: access_token = token da Melhor Envio
 * CEP de origem = users.zip_code do vendedor. O pacote é montado com peso (kg) e medidas (cm) dos produtos.
 * As URLs base podem ser trocadas por variáveis de ambiente (sandbox ou mock de testes).
 */
export const SHIPPING_PROVIDERS = {
  correios: "Correios (contrato)",
  superfrete: "SuperFrete",
  melhorenvio: "Melhor Envio",
} as const;
export type ShippingProvider = keyof typeof SHIPPING_PROVIDERS;

const sandbox = process.env.SHIPPING_ENV === "sandbox";
const BASE = {
  correios: process.env.CORREIOS_BASE_URL ?? (sandbox ? "https://apihom.correios.com.br" : "https://api.correios.com.br"),
  superfrete: process.env.SUPERFRETE_BASE_URL ?? (sandbox ? "https://sandbox.superfrete.com" : "https://api.superfrete.com"),
  melhorenvio: process.env.MELHORENVIO_BASE_URL ?? (sandbox ? "https://sandbox.melhorenvio.com.br" : "https://melhorenvio.com.br"),
};
const UA = `${process.env.SITE_NAME ?? "BeautyHub"} (${process.env.SHIPPING_CONTACT_EMAIL ?? "contato@beautyhub.local"})`;
const CORREIOS_NAMES: Record<string, string> = { "03220": "SEDEX", "03298": "PAC", "04162": "SEDEX", "04669": "PAC", "04227": "Mini Envios", "03140": "SEDEX 12", "03158": "SEDEX 10" };

export type Pkg = { weight: number; width: number; height: number; length: number; insurance: number; items: { id: string; weight: number; width: number; height: number; length: number; value: number; quantity: number }[] };
const cep = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

/** Pacote único somando os pesos e empilhando as alturas (mínimos dos Correios: 16x11x2 cm, 0,3 kg). */
export async function buildPackage(lines: PricedLine[]): Promise<Pkg> {
  const ps = await db.products.findMany({ where: { id: { in: lines.map((l) => l.productId) } }, select: { id: true, weight: true, width: true, height: true, depth: true } });
  const items = lines.filter((l) => l.productType !== "digital").map((l) => {
    const p = ps.find((x) => x.id === l.productId);
    return { id: String(l.productId), weight: Number(p?.weight ?? 0) || 0.3, width: Number(p?.width ?? 0) || 11, height: Number(p?.height ?? 0) || 2, length: Number(p?.depth ?? 0) || 16, value: l.unit / 100, quantity: l.quantity };
  });
  return {
    items,
    weight: Math.max(0.3, items.reduce((a, i) => a + i.weight * i.quantity, 0)),
    width: Math.max(11, ...items.map((i) => i.width)),
    length: Math.max(16, ...items.map((i) => i.length)),
    height: Math.min(100, Math.max(2, items.reduce((a, i) => a + i.height * i.quantity, 0))),
    insurance: items.reduce((a, i) => a + i.value * i.quantity, 0),
  };
}

async function call<T>(url: string, init: RequestInit): Promise<T> {
  const r = await fetch(url, { ...init, signal: AbortSignal.timeout(10000) });
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return j as T;
}

type Quote = { service: string; name: string; cost: number; days: number | null };

async function melhorEnvio(token: string, from: string, to: string, pkg: Pkg): Promise<Quote[]> {
  const j = await call<{ id: number; name: string; company?: { name: string }; custom_price?: string; price?: string; custom_delivery_time?: number; delivery_time?: number; error?: string }[]>(`${BASE.melhorenvio}/api/v2/me/shipment/calculate`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json", "User-Agent": UA },
    body: JSON.stringify({ from: { postal_code: from }, to: { postal_code: to }, products: pkg.items.map((i) => ({ id: i.id, width: i.width, height: i.height, length: i.length, weight: i.weight, insurance_value: i.value, quantity: i.quantity })), options: { receipt: false, own_hand: false } }),
  });
  return (j ?? []).filter((s) => !s.error && (s.custom_price ?? s.price)).map((s) => ({ service: String(s.id), name: `${s.company?.name ? s.company.name + " " : ""}${s.name}`, cost: Math.round(Number(s.custom_price ?? s.price) * 100), days: s.custom_delivery_time ?? s.delivery_time ?? null }));
}

async function superFrete(token: string, from: string, to: string, pkg: Pkg): Promise<Quote[]> {
  const j = await call<{ id: number; name: string; price?: number | string; delivery_time?: number; has_error?: boolean; error?: string }[]>(`${BASE.superfrete}/api/v0/calculator`, {
    method: "POST", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", Accept: "application/json", "User-Agent": UA },
    body: JSON.stringify({ from: { postal_code: from }, to: { postal_code: to }, services: "1,2,17", options: { own_hand: false, receipt: false, insurance_value: pkg.insurance, use_insurance_value: false },
      package: { height: pkg.height, width: pkg.width, length: pkg.length, weight: pkg.weight } }),
  });
  return (j ?? []).filter((s) => !s.has_error && !s.error && s.price).map((s) => ({ service: String(s.id), name: s.name, cost: Math.round(Number(s.price) * 100), days: s.delivery_time ?? null }));
}

type CorreiosCred = { usuario: string; codigo_acesso: string; cartao: string; contrato?: string; dr?: number | string; servicos?: string; token?: string; expira?: string };

async function correiosToken(row: { id: number; access_token: string | null; refresh_token: string | null; token_expires_at: Date | null }, c: CorreiosCred) {
  if (row.refresh_token && row.token_expires_at && row.token_expires_at > new Date()) return row.refresh_token;
  const j = await call<{ token: string; expiraEm?: string }>(`${BASE.correios}/token/v1/autentica/cartaopostagem`, {
    method: "POST", headers: { Authorization: `Basic ${Buffer.from(`${c.usuario}:${c.codigo_acesso}`).toString("base64")}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ numero: c.cartao, ...(c.contrato ? { contrato: c.contrato } : {}), ...(c.dr ? { dr: Number(c.dr) } : {}) }),
  });
  const exp = j.expiraEm ? new Date(j.expiraEm) : new Date(Date.now() + 23 * 3600e3);
  await db.shipping_integrations.update({ where: { id: row.id }, data: { refresh_token: j.token, token_type: "Bearer", token_expires_at: new Date(exp.getTime() - 5 * 60e3) } });
  return j.token;
}

async function correios(row: Parameters<typeof correiosToken>[0], from: string, to: string, pkg: Pkg): Promise<Quote[]> {
  const c = JSON.parse(row.access_token ?? "{}") as CorreiosCred;
  if (!c.usuario || !c.codigo_acesso || !c.cartao) throw new Error("Credenciais dos Correios incompletas");
  const token = await correiosToken(row, c);
  const h = { Authorization: `Bearer ${token}`, Accept: "application/json" };
  const out: Quote[] = [];
  for (const code of (c.servicos || "03220,03298").split(",").map((s) => s.trim()).filter(Boolean)) {
    const q = new URLSearchParams({ cepOrigem: from, cepDestino: to, psObjeto: String(Math.round(pkg.weight * 1000)), tpObjeto: "2", comprimento: String(Math.ceil(pkg.length)), largura: String(Math.ceil(pkg.width)), altura: String(Math.ceil(pkg.height)), ...(c.contrato ? { nuContrato: c.contrato } : {}), ...(c.dr ? { nuDR: String(c.dr) } : {}) });
    try {
      const [p, d] = await Promise.all([
        call<{ pcFinal?: string }>(`${BASE.correios}/preco/v1/nacional/${code}?${q}`, { headers: h }),
        call<{ prazoEntrega?: number }>(`${BASE.correios}/prazo/v1/nacional/${code}?cepOrigem=${from}&cepDestino=${to}`, { headers: h }).catch(() => ({ prazoEntrega: undefined })),
      ]);
      const v = Number(String(p.pcFinal ?? "").replace(/\./g, "").replace(",", "."));
      if (v > 0) out.push({ service: code, name: `Correios ${CORREIOS_NAMES[code] ?? code}`, cost: Math.round(v * 100), days: d.prazoEntrega ?? null });
    } catch (e) { console.error("Correios", code, e); }
  }
  return out;
}

/** Cotações de todas as integrações ativas do vendedor. Erros de uma transportadora não derrubam o checkout. */
export async function apiQuotes(sellerId: number, toZip: string | null | undefined, lines: PricedLine[]): Promise<ShippingChoice[]> {
  const to = cep(toZip);
  if (to.length !== 8) return [];
  const rows = await db.shipping_integrations.findMany({ where: { user_id: sellerId, integration_name: { in: Object.keys(SHIPPING_PROVIDERS) } } });
  const usable = rows.filter((r) => r.access_token);
  if (!usable.length) return [];
  const seller = await db.users.findUnique({ where: { id: sellerId }, select: { zip_code: true } });
  const from = cep(seller?.zip_code);
  if (from.length !== 8) return [];
  const pkg = await buildPackage(lines);
  if (!pkg.items.length) return [];
  const out: ShippingChoice[] = [];
  await Promise.all(usable.map(async (r) => {
    const prov = r.integration_name as ShippingProvider;
    try {
      const qs = prov === "melhorenvio" ? await melhorEnvio(r.access_token!, from, to, pkg) : prov === "superfrete" ? await superFrete(r.access_token!, from, to, pkg) : await correios(r, from, to, pkg);
      for (const q of qs) out.push({ key: `${prov}:${q.service}`, methodId: null, name: q.days ? `${q.name} (até ${q.days} dias úteis)` : q.name, cost: q.cost });
    } catch (e) { console.error("Frete", prov, sellerId, e); }
  }));
  return out.sort((a, b) => a.cost - b.cost);
}
