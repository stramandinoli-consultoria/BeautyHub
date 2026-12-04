import "server-only";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { slugify } from "@/lib/format";
import { parseShipping } from "@/lib/orders";

/**
 * Integração de ERP por vendedor (tabela erp_settings), como no painel do vendedor original:
 * Tiny (Olist ERP, API v3) e Bling (API v3), ambos via OAuth2.
 * - Sincroniza estoque e preço dos produtos pelo SKU.
 * - Importa produtos do ERP como rascunho.
 * - Envia o pedido pago para o ERP do vendedor.
 */
export type ErpName = "tiny" | "bling";

const CFG = {
  tiny: {
    authorize: process.env.TINY_AUTH_URL ?? "https://accounts.tiny.com.br/realms/tiny/protocol/openid-connect/auth",
    token: process.env.TINY_TOKEN_URL ?? "https://accounts.tiny.com.br/realms/tiny/protocol/openid-connect/token",
    api: process.env.TINY_BASE_URL ?? "https://api.tiny.com.br/public-api/v3",
  },
  bling: {
    authorize: process.env.BLING_AUTH_URL ?? "https://www.bling.com.br/Api/v3/oauth/authorize",
    token: process.env.BLING_TOKEN_URL ?? "https://api.bling.com.br/Api/v3/oauth/token",
    api: process.env.BLING_BASE_URL ?? "https://api.bling.com.br/Api/v3",
  },
};

type Setting = NonNullable<Awaited<ReturnType<typeof db.erp_settings.findFirst>>>;

export function redirectUri(erp: ErpName) {
  return `${process.env.SITE_URL ?? "http://localhost:3000"}/api/erp/callback/${erp}`;
}

export function authorizeUrl(s: Setting, state: string) {
  const erp = s.erp as ErpName;
  const q = new URLSearchParams({ response_type: "code", client_id: s.client_id ?? "", state, redirect_uri: redirectUri(erp), ...(erp === "tiny" ? { scope: "openid" } : {}) });
  return `${CFG[erp].authorize}?${q}`;
}

async function tokenRequest(s: Setting, params: Record<string, string>) {
  const erp = s.erp as ErpName;
  const body = new URLSearchParams(params);
  const headers: Record<string, string> = { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" };
  if (erp === "bling") headers.Authorization = `Basic ${Buffer.from(`${s.client_id}:${s.client_secret}`).toString("base64")}`;
  else { body.set("client_id", s.client_id ?? ""); body.set("client_secret", s.client_secret ?? ""); }
  const r = await fetch(CFG[erp].token, { method: "POST", headers, body });
  const j = (await r.json().catch(() => ({}))) as { access_token?: string; refresh_token?: string; expires_in?: number; token_type?: string; error_description?: string };
  if (!r.ok || !j.access_token) throw new Error(j.error_description ?? `Falha ao autenticar no ${erp} (${r.status})`);
  return db.erp_settings.update({
    where: { id: s.id },
    data: { access_token: j.access_token, refresh_token: j.refresh_token ?? s.refresh_token, token_type: j.token_type ?? "Bearer", expires_in: j.expires_in ?? 3600, expires_at: new Date(Date.now() + ((j.expires_in ?? 3600) - 60) * 1000) },
  });
}

export function exchangeCode(s: Setting, code: string) {
  return tokenRequest(s, { grant_type: "authorization_code", code, redirect_uri: redirectUri(s.erp as ErpName) });
}

async function validToken(s: Setting) {
  if (s.access_token && s.expires_at && s.expires_at > new Date()) return s;
  if (!s.refresh_token) throw new Error("ERP não conectado. Clique em Conectar no painel.");
  return tokenRequest(s, { grant_type: "refresh_token", refresh_token: s.refresh_token });
}

export async function erpFetch<T = Record<string, unknown>>(s0: Setting, method: string, path: string, body?: unknown): Promise<T> {
  const s = await validToken(s0);
  const r = await fetch(`${CFG[s.erp as ErpName].api}${path}`, {
    method, headers: { Authorization: `Bearer ${s.access_token}`, "Content-Type": "application/json", Accept: "application/json" }, body: body ? JSON.stringify(body) : undefined,
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`${s.erp} ${r.status}: ${JSON.stringify(j).slice(0, 300)}`);
  return j as T;
}

type ErpProduct = { id: number; sku: string; name: string; price: number; promo?: number };

async function findBySku(s: Setting, sku: string): Promise<ErpProduct | null> {
  if (s.erp === "tiny") {
    const j = await erpFetch<{ itens: { id: number; sku: string; descricao: string; precos?: { preco: number; precoPromocional?: number } }[] }>(s, "GET", `/produtos?codigo=${encodeURIComponent(sku)}`);
    const p = j.itens?.find((x) => x.sku === sku) ?? j.itens?.[0];
    return p ? { id: p.id, sku: p.sku, name: p.descricao, price: p.precos?.preco ?? 0, promo: p.precos?.precoPromocional } : null;
  }
  const j = await erpFetch<{ data: { id: number; codigo: string; nome: string; preco: number }[] }>(s, "GET", `/produtos?codigo=${encodeURIComponent(sku)}`);
  const p = j.data?.find((x) => x.codigo === sku) ?? j.data?.[0];
  return p ? { id: p.id, sku: p.codigo, name: p.nome, price: p.preco } : null;
}

async function stockOf(s: Setting, erpId: number) {
  if (s.erp === "tiny") return (await erpFetch<{ disponivel?: number; saldo?: number }>(s, "GET", `/estoque/${erpId}`)).disponivel ?? 0;
  const j = await erpFetch<{ data: { saldoVirtualTotal?: number; saldoFisicoTotal?: number }[] }>(s, "GET", `/estoques/saldos?idsProdutos[]=${erpId}`);
  return j.data?.[0]?.saldoVirtualTotal ?? j.data?.[0]?.saldoFisicoTotal ?? 0;
}

/** Atualiza estoque (e preço, se pedido) dos produtos e opções de variação do vendedor pelo SKU. */
export async function syncStock(userId: number, opts: { prices?: boolean } = {}) {
  const s = await db.erp_settings.findFirst({ where: { user_id: userId } });
  if (!s) throw new Error("ERP não configurado.");
  const products = await db.products.findMany({ where: { user_id: userId, is_deleted: false, sku: { not: null } }, select: { id: true, sku: true } });
  const options = await db.variation_options.findMany({ where: { product_id: { in: products.map((p) => p.id) }, sku: { not: null } }, select: { id: true, sku: true } });
  let updated = 0, missing = 0;
  for (const p of products) {
    if (!p.sku) continue;
    const e = await findBySku(s, p.sku);
    if (!e) { missing++; continue; }
    const stock = Math.max(0, Math.floor(await stockOf(s, e.id)));
    const price = BigInt(Math.round(e.price * 100)), promo = e.promo ? BigInt(Math.round(e.promo * 100)) : price;
    await db.products.update({ where: { id: p.id }, data: { stock, ...(opts.prices && e.price > 0 ? { price, price_discounted: promo < price && promo > BigInt(0) ? promo : price } : {}) } });
    updated++;
  }
  for (const o of options) {
    const e = o.sku ? await findBySku(s, o.sku) : null;
    if (e) { await db.variation_options.update({ where: { id: o.id }, data: { stock: Math.max(0, Math.floor(await stockOf(s, e.id))) } }); updated++; }
  }
  return { updated, missing };
}

/** Importa produtos do ERP como rascunho (o vendedor completa imagens e categoria e publica). */
export async function importProducts(userId: number, categoryId: number, limit = 100) {
  const s = await db.erp_settings.findFirst({ where: { user_id: userId } });
  if (!s) throw new Error("ERP não configurado.");
  const list: ErpProduct[] = s.erp === "tiny"
    ? ((await erpFetch<{ itens: { id: number; sku: string; descricao: string; precos?: { preco: number; precoPromocional?: number } }[] }>(s, "GET", `/produtos?situacao=A&limit=${limit}`)).itens ?? []).map((p) => ({ id: p.id, sku: p.sku, name: p.descricao, price: p.precos?.preco ?? 0, promo: p.precos?.precoPromocional }))
    : ((await erpFetch<{ data: { id: number; codigo: string; nome: string; preco: number }[] }>(s, "GET", `/produtos?limite=${limit}&criterio=2`)).data ?? []).map((p) => ({ id: p.id, sku: p.codigo, name: p.nome, price: p.preco }));
  let created = 0;
  for (const e of list) {
    if (!e.sku || (await db.products.findFirst({ where: { user_id: userId, sku: e.sku, is_deleted: false } }))) continue;
    const price = BigInt(Math.round(e.price * 100));
    const stock = Math.max(0, Math.floor(await stockOf(s, e.id).catch(() => 0)));
    const p = await db.products.create({
      data: { slug: `${slugify(e.name)}-${Date.now() % 1e6}${created}`, product_type: "physical", listing_type: "sell_on_site", sku: e.sku, category_id: categoryId, price, price_discounted: e.promo ? BigInt(Math.round(e.promo * 100)) : price,
        currency: "BRL", stock, user_id: userId, status: false, visibility: true, is_draft: true, is_deleted: false, is_sold: false, is_rejected: false, pageviews: 0, rating: "0", created_at: new Date(), updated_at: new Date() },
    });
    await db.product_details.create({ data: { product_id: p.id, lang_id: LANG_ID, title: e.name, description: "", short_description: "" } });
    created++;
  }
  return { created, total: list.length };
}

/** Envia o pedido pago ao ERP de cada vendedor que tem integração. */
export async function pushOrderToErp(orderId: number) {
  const order = await db.orders.findUnique({ where: { id: orderId } });
  if (!order) return;
  const items = await db.order_products.findMany({ where: { order_id: BigInt(orderId) } });
  const buyer = await db.users.findUnique({ where: { id: order.buyer_id } });
  const ship = parseShipping(order.shipping_data);
  const name = `${ship.first_name ?? ""} ${ship.last_name ?? ""}`.trim() || buyer?.username || "Cliente";
  const doc = (buyer?.tax_registration_number ?? "").replace(/\D/g, "");
  for (const sellerId of new Set(items.map((i) => i.seller_id ?? 0))) {
    const s = await db.erp_settings.findFirst({ where: { user_id: sellerId } });
    if (!s?.refresh_token && !s?.access_token) continue;
    const mine = items.filter((i) => i.seller_id === sellerId);
    const freight = mine.reduce((a, i) => a + Number(i.seller_shipping_cost ?? 0), 0) / 100;
    const skus = await db.products.findMany({ where: { id: { in: mine.map((i) => i.product_id!).filter(Boolean) } }, select: { id: true, sku: true } });
    const sku = (pid: bigint | null) => skus.find((p) => p.id === pid)?.sku ?? String(pid);
    if (s.erp === "tiny") {
      const c = await erpFetch<{ id: number }>(s, "POST", "/contatos", { nome: name, cpfCnpj: doc, tipoPessoa: doc.length === 14 ? "J" : "F", email: ship.email ?? buyer?.email, telefone: ship.phone_number,
        endereco: { endereco: ship.address, numero: ship.number, complemento: ship.address_info, bairro: ship.neighborhood, municipio: ship.city, cep: ship.zip_code, uf: ship.uf } });
      const itens = [];
      for (const i of mine) {
        const e = await findBySku(s, sku(i.product_id));
        if (e) itens.push({ produto: { id: e.id }, quantidade: i.product_quantity, valorUnitario: Number(i.product_unit_price) / 100 });
      }
      await erpFetch(s, "POST", "/pedidos", {
        idContato: c.id, itens, valorFrete: freight, ecommerce: { numeroPedidoEcommerce: String(order.order_number) },
        enderecoEntrega: { endereco: ship.address, enderecoNro: ship.number, complemento: ship.address_info, bairro: ship.neighborhood, municipio: ship.city, cep: ship.zip_code, uf: ship.uf, nomeDestinatario: name, cpfCnpj: doc },
      });
    } else {
      const c = await erpFetch<{ data: { id: number } }>(s, "POST", "/contatos", { nome: name, numeroDocumento: doc, tipo: doc.length === 14 ? "J" : "F", situacao: "A", email: ship.email ?? buyer?.email, celular: ship.phone_number,
        endereco: { geral: { endereco: ship.address, numero: ship.number, complemento: ship.address_info, bairro: ship.neighborhood, cep: ship.zip_code, municipio: ship.city, uf: ship.uf } } });
      await erpFetch(s, "POST", "/pedidos/vendas", {
        contato: { id: c.data.id }, data: new Date().toISOString().slice(0, 10), numeroLoja: String(order.order_number),
        itens: mine.map((i) => ({ codigo: sku(i.product_id), descricao: i.product_title, quantidade: i.product_quantity, valor: Number(i.product_unit_price) / 100, unidade: "UN" })),
        transporte: { frete: freight },
      });
    }
  }
}
