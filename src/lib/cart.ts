import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { LANG_ID, pickLang } from "@/lib/php";
import { imageUrl, publicProductWhere } from "@/lib/catalog";

/**
 * O sistema original guarda o carrinho na sessão (ci_sessions), sem tabela própria.
 * Aqui ele fica num cookie, com a mesma informação: produto, opções escolhidas e quantidade.
 */
const COOKIE = "bh_cart";
export type CartLine = { p: string; o: number[]; q: number };

export async function readCart(): Promise<CartLine[]> {
  try {
    const raw = (await cookies()).get(COOKIE)?.value;
    const v = raw ? JSON.parse(raw) : [];
    return Array.isArray(v) ? v.filter((l) => l && l.p && l.q > 0) : [];
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  (await cookies()).set(COOKIE, JSON.stringify(lines.slice(0, 50)), { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
}

export type PricedLine = {
  key: string;
  productId: bigint;
  sellerId: number;
  sellerName: string;
  slug: string;
  title: string;
  image: string | null;
  optionIds: number[];
  optionLabel: string;
  unit: number; // centavos
  quantity: number;
  stock: number;
  total: number;
  vatRate: number;
  productType: string;
  listingType: string;
};

export type ShippingChoice = { key: string; methodId: number | null; name: string; cost: number };

/** Monta o carrinho com preços atuais (variação com preço próprio substitui o preço do produto). */
export async function pricedCart(lines?: CartLine[]) {
  lines ??= await readCart();
  const ids = [...new Set(lines.map((l) => BigInt(l.p)))];
  const products = ids.length
    ? await db.products.findMany({
        where: { AND: [publicProductWhere, { id: { in: ids } }] },
        include: { details: { where: { lang_id: LANG_ID }, take: 1 }, images: { orderBy: [{ is_main: "desc" }], take: 1 }, seller: true },
      })
    : [];
  const optIds = [...new Set(lines.flatMap((l) => l.o))];
  const options = optIds.length ? await db.variation_options.findMany({ where: { id: { in: optIds } }, include: { variation: true } }) : [];
  const out: PricedLine[] = [];
  for (const l of lines) {
    const p = products.find((x) => String(x.id) === l.p);
    if (!p || !p.seller) continue;
    const chosen = options.filter((o) => l.o.includes(o.id));
    const priced = chosen.find((o) => o.variation?.use_different_price && !o.use_default_price && Number(o.price ?? 0) > 0);
    const base = priced ?? p;
    const d = Number(base.price_discounted ?? 0), pr = Number(base.price ?? 0);
    const unit = d && d < pr ? d : pr;
    // Estoque: a opção da variação com preço próprio manda; senão, o menor estoque entre as opções escolhidas.
    const stockOpt = chosen.filter((o) => o.variation?.use_different_price && o.stock !== null);
    const stockFrom = stockOpt.length ? stockOpt : chosen.filter((o) => o.stock !== null);
    const stock = stockFrom.length ? Math.min(...stockFrom.map((o) => o.stock ?? Infinity)) : p.stock ?? 0;
    out.push({
      key: `${l.p}:${l.o.join("-")}`, productId: p.id, sellerId: p.seller.id, sellerName: p.seller.username ?? "", slug: p.slug ?? String(p.id),
      title: p.details[0]?.title ?? "", image: imageUrl(p.images[0], "small"), optionIds: l.o,
      optionLabel: chosen.map((o) => `${pickLang(o.variation?.label_names, "label")}: ${pickLang(o.option_names, "option_name")}`).join(", "),
      unit, quantity: l.q, stock, total: unit * l.q, vatRate: Number(p.vat_rate ?? 0), productType: p.product_type ?? "physical", listingType: p.listing_type ?? "sell_on_site",
    });
  }
  return out;
}

/**
 * Frete por loja usando as zonas de envio do lojista (shipping_zones, shipping_zone_locations, shipping_zone_methods),
 * como no sistema original: a zona que cobre o estado do comprador define os métodos (taxa fixa, frete grátis acima de X, retirada).
 */
export async function shippingOptions(sellerId: number, stateId: number | null, subtotal: number) {
  const zones = await db.shipping_zones.findMany({ where: { user_id: sellerId }, include: { locations: true, methods: { where: { status: true } } } });
  const zone =
    zones.find((z) => z.locations.some((l) => stateId && l.state_id === stateId)) ??
    zones.find((z) => z.locations.some((l) => !l.state_id && l.country_id)) ??
    zones.find((z) => z.locations.some((l) => !l.state_id && !l.country_id));
  if (!zone) return [] as ShippingChoice[];
  const opts: ShippingChoice[] = [];
  for (const m of zone.methods) {
    const name = pickLang(m.name_array, "name") || m.method_type || "Envio";
    if (m.method_type === "free_shipping") {
      if (subtotal >= Number(m.free_shipping_min_amount ?? 0)) opts.push({ key: `z${m.id}`, methodId: m.id, name, cost: 0 });
    } else if (m.method_type === "local_pickup") opts.push({ key: `z${m.id}`, methodId: m.id, name, cost: Number(m.local_pickup_cost ?? 0) });
    else opts.push({ key: `z${m.id}`, methodId: m.id, name, cost: Number(m.flat_rate_cost ?? 0) });
  }
  return opts.sort((a, b) => a.cost - b.cost);
}

export function groupBySeller(lines: PricedLine[]) {
  const map = new Map<number, { sellerId: number; sellerName: string; lines: PricedLine[]; subtotal: number }>();
  for (const l of lines) {
    const g = map.get(l.sellerId) ?? { sellerId: l.sellerId, sellerName: l.sellerName, lines: [], subtotal: 0 };
    g.lines.push(l);
    g.subtotal += l.total;
    map.set(l.sellerId, g);
  }
  return [...map.values()];
}
