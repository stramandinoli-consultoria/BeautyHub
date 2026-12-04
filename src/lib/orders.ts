import "server-only";
import { db } from "@/lib/db";
import { serialize } from "@/lib/php";
import { asaas, asaasConfig, BILLING_TYPES, dueDate, ensureCustomer, type AsaasPayment, type BillingKey } from "@/lib/asaas";
import type { PricedLine, ShippingChoice } from "@/lib/cart";
import type { CurrentUser } from "@/lib/auth";

export type ShippingAddress = {
  first_name: string; last_name: string; email: string; phone_number: string; zip_code: string; address: string; number: string;
  neighborhood: string; address_info: string; city: string; uf: string; state_id: number | null; country_id: number;
};

const STOCK_HOLD_MINUTES = 60 * 24;

/**
 * Cria o pedido nas tabelas orders e order_products (um item por produto, com vendedor, comissão e frete),
 * e reserva o estoque em stock_reservations, como o sistema original.
 */
export async function createOrder(opts: {
  buyer: CurrentUser; lines: PricedLine[]; shipping: Map<number, ShippingChoice>; address: ShippingAddress; paymentMethod: string;
  coupon?: { code: string; rate: number; sellerId: number; productIds: string[]; discount: number } | null;
}) {
  const ps = await db.payment_settings.findFirst();
  const commission = Number(ps?.commission_rate ?? 0);
  const subtotal = opts.lines.reduce((a, l) => a + l.total, 0);
  const shippingTotal = [...opts.shipping.values()].reduce((a, s) => a + s.cost, 0);
  const vat = ps?.vat_status ? opts.lines.reduce((a, l) => a + Math.round((l.total * l.vatRate) / 100), 0) : 0;
  const discount = opts.coupon?.discount ?? 0;
  const total = subtotal + shippingTotal + vat - discount;

  return db.$transaction(async (tx) => {
    const last = await tx.orders.findFirst({ orderBy: { order_number: "desc" }, select: { order_number: true } });
    const orderNumber = (last?.order_number ?? BigInt(10000)) + BigInt(1);
    const order = await tx.orders.create({
      data: {
        order_number: orderNumber, buyer_id: opts.buyer.id, buyer_type: "registered",
        price_subtotal: String(subtotal), price_vat: BigInt(vat), price_shipping: String(shippingTotal), price_total: String(total), price_currency: "BRL",
        coupon_code: opts.coupon?.code ?? null, coupon_products: opts.coupon ? opts.coupon.productIds.join(",") : null,
        coupon_discount: opts.coupon ? BigInt(discount) : null, coupon_discount_rate: opts.coupon?.rate ?? 0, coupon_seller_id: opts.coupon?.sellerId ?? null,
        status: false, payment_method: opts.paymentMethod, payment_status: "awaiting_payment",
        shipping: serialize(opts.address), shipping_data: JSON.stringify(opts.address),
        stock_reservation_state: "reserved", stock_reserved_until: BigInt(Math.floor(Date.now() / 1000) + STOCK_HOLD_MINUTES * 60),
        updated_at: new Date(),
      },
    });
    const firstOfSeller = new Set<number>();
    for (const l of opts.lines) {
      const ship = !firstOfSeller.has(l.sellerId) ? opts.shipping.get(l.sellerId) : undefined;
      firstOfSeller.add(l.sellerId);
      const itemVat = ps?.vat_status ? Math.round((l.total * l.vatRate) / 100) : 0;
      await tx.order_products.create({
        data: {
          order_id: BigInt(order.id), seller_id: l.sellerId, buyer_id: opts.buyer.id, buyer_type: "registered", product_id: l.productId,
          product_type: l.productType, listing_type: l.listingType, product_title: l.title, product_slug: l.slug,
          product_unit_price: BigInt(l.unit), product_quantity: l.quantity, product_currency: "BRL", product_vat_rate: l.vatRate,
          product_vat: BigInt(itemVat), product_total_price: BigInt(l.total + itemVat), variation_option_ids: l.optionIds.join(",") || null,
          commission_rate: Math.round(commission), order_status: "awaiting_payment", is_approved: false,
          shipping_method: ship?.name ?? null, seller_shipping_cost: ship ? BigInt(ship.cost) : BigInt(0), updated_at: new Date(),
        },
      });
      // Reserva de estoque (produto ou opção de variação).
      if (l.optionIds.length) {
        for (const oid of l.optionIds) {
          const opt = await tx.variation_options.findUnique({ where: { id: oid } });
          if (opt && opt.stock !== null) {
            await tx.variation_options.update({ where: { id: oid }, data: { stock: { decrement: l.quantity } } });
            await tx.stock_reservations.create({ data: { order_id: order.id, resource_type: "variation_options", resource_id: oid, quantity: l.quantity } });
          }
        }
      } else {
        await tx.products.update({ where: { id: l.productId }, data: { stock: { decrement: l.quantity } } });
        await tx.stock_reservations.create({ data: { order_id: order.id, resource_type: "products", resource_id: Number(l.productId), quantity: l.quantity } });
      }
    }
    if (opts.coupon) await tx.coupons_used.create({ data: { order_id: order.id, user_id: opts.buyer.id, coupon_code: opts.coupon.code } });
    return order;
  });
}

/** Devolve o estoque reservado (pedido cancelado ou pagamento expirado). */
export async function releaseStock(orderId: number, state: "released" | "expired" = "released") {
  const res = await db.stock_reservations.findMany({ where: { order_id: orderId } });
  await db.$transaction([
    ...res.map((r) =>
      r.resource_type === "variation_options"
        ? db.variation_options.update({ where: { id: r.resource_id }, data: { stock: { increment: r.quantity } } })
        : db.products.update({ where: { id: BigInt(r.resource_id) }, data: { stock: { increment: r.quantity } } }),
    ),
    db.stock_reservations.deleteMany({ where: { order_id: orderId } }),
    db.orders.update({ where: { id: orderId }, data: { stock_reservation_state: state } }),
  ]);
}

/**
 * Pagamento confirmado: igual ao "Pagamento recebido" do painel original.
 * Atualiza pedido e itens, grava a transação e a fatura, confirma a reserva de estoque
 * e, no modo de repasse pela conta principal do Asaas, agenda os repasses (asaas_payouts).
 */
export async function markOrderPaid(orderId: number, info: { method: string; paymentId?: string | null; amount?: number; ip?: string | null }) {
  const order = await db.orders.findUnique({ where: { id: orderId } });
  if (!order || order.payment_status === "payment_received") return false;
  const buyer = await db.users.findUnique({ where: { id: order.buyer_id } });
  const items = await db.order_products.findMany({ where: { order_id: BigInt(orderId) } });
  const ship = parseShipping(order.shipping_data);
  await db.$transaction([
    db.orders.update({ where: { id: orderId }, data: { payment_status: "payment_received", stock_reservation_state: "committed", updated_at: new Date() } }),
    db.order_products.updateMany({ where: { order_id: BigInt(orderId), order_status: "awaiting_payment" }, data: { order_status: "payment_received", updated_at: new Date() } }),
    db.stock_reservations.deleteMany({ where: { order_id: orderId } }),
    db.transactions.create({
      data: {
        payment_method: info.method, payment_id: info.paymentId ?? null, order_id: orderId, user_id: order.buyer_id, user_type: "registered",
        currency: "BRL", payment_amount: String(info.amount ?? order.price_total), payment_status: "payment_received", ip_address: info.ip ?? null,
      },
    }),
    db.invoices.create({
      data: {
        order_id: BigInt(orderId), order_number: order.order_number, client_username: buyer?.username, client_first_name: ship.first_name ?? buyer?.first_name,
        client_last_name: ship.last_name ?? buyer?.last_name, client_email: ship.email ?? buyer?.email, client_phone_number: ship.phone_number ?? buyer?.phone_number,
        client_tax_number: buyer?.tax_registration_number, client_address: [ship.address, ship.number, ship.neighborhood].filter(Boolean).join(", "),
        client_country: "Brasil", client_state: ship.uf ?? null, client_city: ship.city ?? null,
        invoice_items: serialize(items.map((i) => ({ id: i.id, seller: i.seller_id, total: Number(i.product_total_price) }))),
      },
    }),
  ]);
  const ap = await db.asaas_payments.findFirst({ where: { order_id: orderId } });
  if (ap) {
    await db.asaas_payments.updateMany({ where: { order_id: orderId }, data: { received_at: BigInt(Math.floor(Date.now() / 1000)) } });
    if (ap.principal_payout) await scheduleAsaasPayouts(orderId, ap.payout_days ?? 15, ap.environment);
  }
  const { emailOrderPaid } = await import("@/lib/notify");
  await emailOrderPaid(orderId);
  const { pushOrderToErp } = await import("@/lib/erp");
  await pushOrderToErp(orderId).catch((e) => console.error("ERP", e));
  return true;
}

/** Desconto de cupom que cabe ao item (cupom é do vendedor e vale para os produtos listados em coupon_products). */
export function itemCoupon(order: { coupon_seller_id: number | null; coupon_products: string | null; coupon_discount_rate: number | null } | null, i: { seller_id: number | null; product_id: bigint | null; product_total_price: bigint | null; product_vat: bigint | null }) {
  if (!order?.coupon_seller_id || order.coupon_seller_id !== i.seller_id) return 0;
  const ids = (order.coupon_products ?? "").split(",");
  if (!ids.includes(String(i.product_id))) return 0;
  return Math.round(((Number(i.product_total_price ?? 0) - Number(i.product_vat ?? 0)) * (order.coupon_discount_rate ?? 0)) / 100);
}

/** Valor que o lojista recebe por item: venda - cupom - comissão + frete + imposto (igual à tabela earnings). */
export function sellerShare(i: { product_total_price: bigint | null; product_vat: bigint | null; commission_rate: number | null; seller_shipping_cost: bigint | null }, coupon = 0) {
  const sale = Number(i.product_total_price ?? 0) - Number(i.product_vat ?? 0) - coupon;
  const commission = Math.round((sale * Number(i.commission_rate ?? 0)) / 100);
  return { sale, coupon, commission, shipping: Number(i.seller_shipping_cost ?? 0), earned: sale - commission + Number(i.seller_shipping_cost ?? 0) + Number(i.product_vat ?? 0) };
}

/**
 * Item concluído (cliente confirmou recebimento ou admin aprovou): grava earnings e soma o saldo do lojista,
 * exceto quando o dinheiro já foi para a carteira Asaas do lojista (split ou repasse).
 */
export async function completeOrderItem(itemId: number) {
  const item = await db.order_products.findUnique({ where: { id: itemId } });
  if (!item || item.order_status === "completed" || !item.seller_id) return;
  const order = await db.orders.findUnique({ where: { id: Number(item.order_id) } });
  if (!order) return;
  const s = sellerShare(item, itemCoupon(order, item));
  const viaAsaas = !!(await db.asaas_payments.findFirst({ where: { order_id: order.id } }));
  await db.$transaction([
    db.order_products.update({ where: { id: itemId }, data: { order_status: "completed", is_approved: true, updated_at: new Date() } }),
    db.earnings.create({
      data: {
        order_number: order.order_number, order_product_id: itemId, user_id: item.seller_id, sale_amount: BigInt(s.sale), vat_rate: item.product_vat_rate,
        vat_amount: item.product_vat, commission_rate: item.commission_rate, commission: BigInt(s.commission), coupon_discount: BigInt(s.coupon),
        shipping_cost: BigInt(s.shipping), earned_amount: BigInt(s.earned), currency: "BRL", exchange_rate: 1, is_refunded: false,
      },
    }),
    ...(viaAsaas ? [] : [db.users.update({ where: { id: item.seller_id }, data: { balance: { increment: BigInt(s.earned) }, number_of_sales: { increment: 1 } } })]),
    ...(viaAsaas ? [db.users.update({ where: { id: item.seller_id }, data: { number_of_sales: { increment: 1 } } })] : []),
  ]);
  const pending = await db.order_products.count({ where: { order_id: item.order_id, order_status: { notIn: ["completed", "cancelled", "refund_approved"] } } });
  if (!pending) await db.orders.update({ where: { id: order.id }, data: { status: true, updated_at: new Date() } });
}

// ---------------------------------------------------------------- Asaas

/**
 * Cria a cobrança no Asaas para o pedido.
 * - Modo split (padrão): cada lojista com carteira Asaas recebe sua parte direto na cobrança (asaas_order_splits).
 * - Modo repasse pela conta principal (asaas_escrow_days > 0 ou lojista sem carteira): o marketplace recebe tudo
 *   e agenda repasses (asaas_payouts) após asaas_payout_days.
 */
export async function createAsaasCharge(orderId: number, billing: BillingKey, buyer: { name: string; email: string; cpfCnpj: string; phone?: string | null }) {
  const cfg = await asaasConfig();
  const order = await db.orders.findUniqueOrThrow({ where: { id: orderId } });
  const items = await db.order_products.findMany({ where: { order_id: BigInt(orderId) } });
  const sellerIds = [...new Set(items.map((i) => i.seller_id!).filter(Boolean))];
  const accounts = await db.asaas_accounts.findMany({ where: { user_id: { in: sellerIds }, environment: cfg.environment, wallet_id: { not: null } } });
  const allHaveWallet = sellerIds.every((id) => accounts.some((a) => a.user_id === id));
  const principalPayout = cfg.escrowDays > 0 || !allHaveWallet;

  let total = Number(order.price_total) / 100;
  if (billing === "pix" && cfg.pixDiscount > 0) total = Math.round(total * (100 - cfg.pixDiscount)) / 100;

  const split: { walletId: string; fixedValue: number }[] = [];
  const splitRows: { order_product_id: number; seller_id: number; wallet_id: string; gross: number; fee: number; amount: number }[] = [];
  if (!principalPayout) {
    for (const i of items) {
      const acc = accounts.find((a) => a.user_id === i.seller_id)!;
      const s = sellerShare(i, itemCoupon(order, i));
      const amount = s.earned;
      splitRows.push({ order_product_id: i.id, seller_id: i.seller_id!, wallet_id: acc.wallet_id!, gross: s.sale + s.shipping, fee: s.commission, amount });
    }
    // Desconto do PIX (dado pelo marketplace) reduz a cobrança; o split nunca pode passar do valor cobrado.
    const sum = splitRows.reduce((a, r) => a + r.amount, 0);
    const cap = Math.round(total * 100);
    if (sum > cap) for (const r of splitRows) r.amount = Math.floor((r.amount * cap) / sum);
    for (const w of [...new Set(splitRows.map((r) => r.wallet_id))]) {
      const value = splitRows.filter((r) => r.wallet_id === w).reduce((a, r) => a + r.amount, 0) / 100;
      if (value > 0) split.push({ walletId: w, fixedValue: Math.round(value * 100) / 100 });
    }
  }

  const externalReference = `pedido-${order.order_number}`;
  await db.asaas_payments.upsert({
    where: { order_id: orderId },
    create: {
      order_id: orderId, external_reference: externalReference, environment: cfg.environment, creation_started: true, split_required: split.length > 0 ? 1 : 0,
      split_payload: split.length ? JSON.stringify(split) : null, principal_payout: principalPayout ? 1 : 0, payout_days: cfg.payoutDays, card_payment_started: billing === "cartao",
    },
    update: { creation_started: true, card_payment_started: billing === "cartao" },
  });

  const customer = await ensureCustomer({ name: buyer.name, email: buyer.email, cpfCnpj: buyer.cpfCnpj, mobilePhone: buyer.phone, externalReference: `usuario-${order.buyer_id}` });
  const payment = await asaas<AsaasPayment>("POST", "/payments", {
    customer, billingType: BILLING_TYPES[billing].asaas, value: total, dueDate: dueDate(billing === "boleto" ? 3 : 1),
    description: `Pedido ${order.order_number}`, externalReference, ...(split.length ? { split } : {}),
  });

  await db.$transaction([
    db.asaas_payments.update({ where: { order_id: orderId }, data: { payment_id: payment.id } }),
    db.asaas_order_splits.deleteMany({ where: { order_id: orderId } }),
    ...splitRows.map((r) =>
      db.asaas_order_splits.create({
        data: { order_product_id: r.order_product_id, order_id: orderId, seller_id: r.seller_id, wallet_id: r.wallet_id, gross_amount: BigInt(r.gross), fee_amount: BigInt(r.fee), split_amount: BigInt(r.amount) },
      }),
    ),
    db.orders.update({ where: { id: orderId }, data: { payment_method: `Asaas ${BILLING_TYPES[billing].label}` } }),
    db.transactions.create({
      data: { payment_method: `Asaas ${BILLING_TYPES[billing].label}`, payment_id: payment.id, order_id: orderId, user_id: order.buyer_id, user_type: "registered", currency: "BRL", payment_amount: String(Math.round(total * 100)), payment_status: "awaiting_payment" },
    }),
  ]);

  let pix: { encodedImage: string; payload: string; expirationDate: string } | null = null;
  if (billing === "pix") pix = await asaas("GET", `/payments/${payment.id}/pixQrCode`);
  return { payment, pix };
}

/** Agenda repasses aos lojistas (asaas_payouts) quando o dinheiro fica na conta principal. */
export async function scheduleAsaasPayouts(orderId: number, payoutDays: number, environment: string) {
  const items = await db.order_products.findMany({ where: { order_id: BigInt(orderId) } });
  const due = BigInt(Math.floor(Date.now() / 1000) + payoutDays * 86400);
  const bySeller = new Map<number, number>();
  const order = await db.orders.findUnique({ where: { id: orderId } });
  for (const i of items) if (i.seller_id) bySeller.set(i.seller_id, (bySeller.get(i.seller_id) ?? 0) + sellerShare(i, itemCoupon(order, i)).earned);
  for (const [sellerId, amount] of bySeller) {
    const acc = await db.asaas_accounts.findFirst({ where: { user_id: sellerId, environment } });
    const ref = `repasse-${orderId}-${sellerId}`;
    if (await db.asaas_payouts.findFirst({ where: { external_reference: ref } })) continue;
    await db.asaas_payouts.create({
      data: { order_id: orderId, seller_id: sellerId, environment, wallet_id: acc?.wallet_id ?? null, amount: BigInt(amount), external_reference: ref, status: "waiting", due_at: due, started_at: BigInt(0), checked_at: BigInt(0) },
    });
  }
}

/** Executa os repasses vencidos via transferência entre contas Asaas (POST /transfers com walletId). */
export async function runDueAsaasPayouts() {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const due = await db.asaas_payouts.findMany({ where: { status: "waiting", due_at: { lte: now } }, take: 50 });
  const results: { id: number; status: string }[] = [];
  for (const p of due) {
    if (!p.wallet_id) {
      await db.asaas_payouts.update({ where: { id: p.id }, data: { status: "no_wallet", last_error: "Lojista sem carteira Asaas" } });
      results.push({ id: p.id, status: "no_wallet" });
      continue;
    }
    // Item cancelado ou reembolsado não é repassado.
    const open = await db.order_products.count({ where: { order_id: BigInt(p.order_id), seller_id: p.seller_id, order_status: { notIn: ["cancelled", "refund_approved"] } } });
    if (!open) {
      await db.asaas_payouts.update({ where: { id: p.id }, data: { status: "cancelled" } });
      continue;
    }
    await db.asaas_payouts.update({ where: { id: p.id }, data: { status: "processing", started_at: now, checked_at: now } });
    try {
      const t = await asaas<{ id: string; status: string }>("POST", "/transfers", { value: Number(p.amount) / 100, walletId: p.wallet_id, externalReference: p.external_reference, description: `Repasse ${p.external_reference}` });
      await db.asaas_payouts.update({ where: { id: p.id }, data: { status: "done", transfer_id: t.id, transfer_status: t.status, checked_at: BigInt(Math.floor(Date.now() / 1000)) } });
      results.push({ id: p.id, status: "done" });
    } catch (e) {
      await db.asaas_payouts.update({ where: { id: p.id }, data: { status: "waiting", last_error: String((e as Error).message).slice(0, 60) } });
      results.push({ id: p.id, status: "error" });
    }
  }
  return results;
}

export function parseShipping(raw: string | null | undefined): Partial<ShippingAddress> {
  if (!raw) return {};
  try { return JSON.parse(raw); } catch { return {}; }
}
