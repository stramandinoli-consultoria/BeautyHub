import "server-only";
import { db } from "@/lib/db";
import type { PricedLine } from "@/lib/cart";

/**
 * Regras de cupom do original: código do vendedor, % de desconto, valor mínimo, limite de usos,
 * uso único por cliente, validade, e restrição a produtos (coupon_products) ou categorias (category_ids).
 */
export async function applyCoupon(code: string, lines: PricedLine[], userId: number | null) {
  const c = await db.coupons.findFirst({ where: { coupon_code: code.trim() } });
  if (!c) return { error: "Cupom inválido." } as const;
  if (c.expiry_date && c.expiry_date < new Date()) return { error: "Este cupom expirou." } as const;
  const used = await db.coupons_used.count({ where: { coupon_code: c.coupon_code } });
  if (c.coupon_count !== null && used >= c.coupon_count) return { error: "Este cupom esgotou." } as const;
  if (c.usage_type === "single" && userId && (await db.coupons_used.findFirst({ where: { coupon_code: c.coupon_code, user_id: userId } })))
    return { error: "Você já usou este cupom." } as const;
  const productIds = (await db.coupon_products.findMany({ where: { coupon_id: c.id } })).map((x) => String(x.product_id));
  const catIds = (c.category_ids ?? "").split(",").map(Number).filter(Boolean);
  let eligible = lines.filter((l) => l.sellerId === c.seller_id);
  if (productIds.length) eligible = eligible.filter((l) => productIds.includes(String(l.productId)));
  if (catIds.length) {
    const prods = await db.products.findMany({ where: { id: { in: eligible.map((l) => l.productId) } }, select: { id: true, category_id: true } });
    eligible = eligible.filter((l) => catIds.includes(prods.find((p) => p.id === l.productId)?.category_id ?? -1));
  }
  const base = eligible.reduce((a, l) => a + l.total, 0);
  if (!base) return { error: "O cupom não vale para os produtos do carrinho." } as const;
  if (base < Number(c.minimum_order_amount ?? 0)) return { error: "Valor mínimo do pedido não atingido para este cupom." } as const;
  const discount = Math.round((base * (c.discount_rate ?? 0)) / 100);
  return { coupon: { code: c.coupon_code!, rate: c.discount_rate ?? 0, sellerId: c.seller_id ?? 0, productIds: eligible.map((l) => String(l.productId)), discount } } as const;
}
