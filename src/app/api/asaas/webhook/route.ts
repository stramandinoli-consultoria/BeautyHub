import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { db } from "@/lib/db";
import { asaasConfig } from "@/lib/asaas";
import { markOrderPaid, releaseStock } from "@/lib/orders";

/**
 * Webhook de cobranças do Asaas (configure no painel do Asaas apontando para /api/asaas/webhook,
 * com o mesmo token de autenticação salvo em ASAAS_WEBHOOK_TOKEN).
 * Eventos tratados: PAYMENT_RECEIVED / PAYMENT_CONFIRMED (pago), PAYMENT_OVERDUE / PAYMENT_DELETED (libera estoque),
 * PAYMENT_REFUNDED (reembolso). Idempotente: repetir o mesmo evento não duplica nada.
 */
export async function POST(req: Request) {
  const cfg = await asaasConfig();
  const token = req.headers.get("asaas-access-token") ?? "";
  const ok = cfg.webhookToken && token.length === cfg.webhookToken.length && timingSafeEqual(Buffer.from(token), Buffer.from(cfg.webhookToken));
  if (!ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { event?: string; payment?: { id: string; externalReference?: string; value?: number; billingType?: string } } | null;
  const p = body?.payment;
  if (!body?.event || !p?.id) return NextResponse.json({ received: true });
  const ap = await db.asaas_payments.findFirst({ where: { OR: [{ payment_id: p.id }, ...(p.externalReference ? [{ external_reference: p.externalReference }] : [])] } });
  if (!ap) return NextResponse.json({ received: true, ignored: "pedido não encontrado" });
  const order = await db.orders.findUnique({ where: { id: ap.order_id } });
  if (!order) return NextResponse.json({ received: true });

  switch (body.event) {
    case "PAYMENT_RECEIVED":
    case "PAYMENT_CONFIRMED":
      await markOrderPaid(order.id, { method: order.payment_method ?? "Asaas", paymentId: p.id, amount: p.value ? Math.round(p.value * 100) : undefined });
      break;
    case "PAYMENT_OVERDUE":
    case "PAYMENT_DELETED":
      if (order.payment_status === "awaiting_payment" && order.stock_reservation_state === "reserved") {
        await releaseStock(order.id, "expired");
        await db.order_products.updateMany({ where: { order_id: BigInt(order.id), order_status: "awaiting_payment" }, data: { order_status: "cancelled" } });
        await db.orders.update({ where: { id: order.id }, data: { payment_status: "cancelled", status: true } });
      }
      break;
    case "PAYMENT_REFUNDED":
      await db.orders.update({ where: { id: order.id }, data: { payment_status: "refunded" } });
      await db.order_products.updateMany({ where: { order_id: BigInt(order.id) }, data: { order_status: "refund_approved" } });
      await db.asaas_payouts.updateMany({ where: { order_id: order.id, status: "waiting" }, data: { status: "cancelled" } });
      break;
  }
  return NextResponse.json({ received: true });
}
