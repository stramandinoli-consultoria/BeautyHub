import "server-only";
import { db } from "@/lib/db";
import { groupBySeller, pricedCart, shippingOptions, type ShippingChoice } from "@/lib/cart";
import { applyCoupon } from "@/lib/coupons";
import { asaasConfig } from "@/lib/asaas";
import { apiQuotes } from "@/lib/shipping-apis";

export type PaymentOption = { key: string; label: string; note?: string };

/** Cálculo do checkout (mesma conta é refeita no servidor ao confirmar o pedido). */
export async function buildCheckout(opts: { userId: number; stateId: number | null; zipCode?: string | null; picks: Record<string, string>; couponCode?: string }) {
  const lines = await pricedCart();
  const groups = groupBySeller(lines);
  const shipping = new Map<number, ShippingChoice>();
  const sellers = [];
  for (const g of groups) {
    const physical = g.lines.some((l) => l.productType !== "digital");
    // Zonas de envio do lojista + cotações das integrações (Correios, SuperFrete, Melhor Envio) pelo CEP.
    let options: ShippingChoice[] = physical
      ? [...(await shippingOptions(g.sellerId, opts.stateId, g.subtotal)), ...(await apiQuotes(g.sellerId, opts.zipCode, g.lines))]
      : [{ key: "digital", methodId: null, name: "Produto digital", cost: 0 }];
    if (physical && !options.length) options = [{ key: "combinar", methodId: null, name: "Frete a combinar com o vendedor", cost: 0 }];
    const picked = options.find((o) => o.key === opts.picks[`ship_${g.sellerId}`]) ?? options[0];
    shipping.set(g.sellerId, picked);
    sellers.push({ ...g, options, picked });
  }
  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  const shippingTotal = [...shipping.values()].reduce((a, s) => a + s.cost, 0);
  const couponRes = opts.couponCode ? await applyCoupon(opts.couponCode, lines, opts.userId) : null;
  const coupon = couponRes && "coupon" in couponRes ? couponRes.coupon : null;
  const discount = coupon?.discount ?? 0;

  const [ps, asaas, sellerUsers] = await Promise.all([
    db.payment_settings.findFirst(),
    asaasConfig(),
    db.users.findMany({ where: { id: { in: groups.map((g) => g.sellerId) } }, select: { id: true, cash_on_delivery: true } }),
  ]);
  const payments: PaymentOption[] = [];
  if (asaas.enabled) {
    payments.push({ key: "asaas_pix", label: "PIX", note: asaas.pixDiscount > 0 ? `${asaas.pixDiscount}% de desconto` : "Aprovação na hora" });
    payments.push({ key: "asaas_cartao", label: "Cartão de crédito", note: "Pagamento seguro pelo Asaas" });
    payments.push({ key: "asaas_boleto", label: "Boleto bancário", note: "Compensação em até 3 dias úteis" });
  }
  if (ps?.bank_transfer_enabled) payments.push({ key: "bank_transfer", label: "Transferência bancária" });
  if (ps?.cash_on_delivery_enabled && sellerUsers.every((u) => u.cash_on_delivery)) payments.push({ key: "cash_on_delivery", label: "Pagamento na entrega" });

  return {
    lines, sellers, shipping, subtotal, shippingTotal, discount, coupon,
    couponError: couponRes && "error" in couponRes ? couponRes.error : null,
    total: subtotal + shippingTotal - discount, payments, pixDiscount: asaas.pixDiscount,
  };
}
