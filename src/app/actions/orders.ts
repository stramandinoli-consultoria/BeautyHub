"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser, isAdmin, requireAdmin, requireSeller } from "@/lib/auth";
import { completeOrderItem, markOrderPaid, releaseStock } from "@/lib/orders";
import { emailItemShipped, emailQuote, emailTicket } from "@/lib/notify";

/** "Pagamento recebido" (botão do admin no pedido), igual ao original. */
export async function adminMarkPaid(fd: FormData) {
  await requireAdmin();
  const order = await db.orders.findUnique({ where: { id: Number(fd.get("order_id")) } });
  if (order) await markOrderPaid(order.id, { method: order.payment_method ?? "Manual" });
  revalidatePath(`/admin/pedidos/${fd.get("order_id")}`);
}

/**
 * Atualiza o status de um item (admin ou o próprio vendedor do item):
 * order_processing → shipped (com rastreio) → completed (gera o ganho do vendedor). cancelled devolve o estoque.
 */
export async function updateItemStatus(fd: FormData) {
  const user = await getCurrentUser();
  if (!user) return;
  const item = await db.order_products.findUnique({ where: { id: Number(fd.get("item_id")) } });
  if (!item || (!isAdmin(user) && item.seller_id !== user.id)) return;
  const status = String(fd.get("order_status"));
  const allowedSeller = ["order_processing", "shipped", "cancelled"];
  if (!isAdmin(user) && !allowedSeller.includes(status)) return;
  if (status === "completed") await completeOrderItem(item.id);
  else {
    await db.order_products.update({
      where: { id: item.id },
      data: {
        order_status: status, updated_at: new Date(),
        shipping_tracking_number: String(fd.get("shipping_tracking_number") ?? item.shipping_tracking_number ?? "") || null,
        shipping_tracking_url: String(fd.get("shipping_tracking_url") ?? item.shipping_tracking_url ?? "") || null,
      },
    });
    if (status === "shipped" && item.order_status !== "shipped") await emailItemShipped(item.id);
    if (status === "cancelled") {
      const all = await db.order_products.findMany({ where: { order_id: item.order_id } });
      if (all.every((i) => i.order_status === "cancelled")) {
        const o = await db.orders.findUnique({ where: { id: Number(item.order_id) } });
        if (o?.stock_reservation_state === "reserved") await releaseStock(o.id);
        await db.orders.update({ where: { id: Number(item.order_id) }, data: { status: true } });
      }
    }
  }
  revalidatePath("/admin/pedidos");
  revalidatePath("/dashboard/vendas");
}

export async function deleteOrder(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("order_id"));
  const o = await db.orders.findUnique({ where: { id } });
  if (o?.stock_reservation_state === "reserved") await releaseStock(id);
  await db.order_products.deleteMany({ where: { order_id: BigInt(id) } });
  await db.orders.delete({ where: { id } });
  revalidatePath("/admin/pedidos");
}

/** Vendedor responde um pedido de orçamento com o preço. */
export async function answerQuote(fd: FormData) {
  const user = await requireSeller();
  const q = await db.quote_requests.findFirst({ where: { id: Number(fd.get("id")), seller_id: user.id } });
  if (!q) return;
  const reject = fd.get("reject") === "1";
  const cents = Math.round(Number(String(fd.get("price") ?? "0").replace(/\./g, "").replace(",", ".")) * 100);
  await emailQuote(q.id, q.buyer_id ?? 0, reject ? `O vendedor recusou o orçamento de ${q.product_title}.` : `Você recebeu uma proposta para ${q.product_title}.`);
  await db.quote_requests.update({ where: { id: q.id }, data: reject ? { status: "closed", updated_at: new Date() } : { status: "pending_quote", price_offered: BigInt(cents), price_currency: "BRL", updated_at: new Date() } });
  revalidatePath("/dashboard/orcamentos");
}

export async function sellerRefundDecision(fd: FormData) {
  const user = await requireSeller();
  const r = await db.refund_requests.findFirst({ where: { id: Number(fd.get("id")), seller_id: user.id, status: 0 } });
  if (!r) return;
  if (fd.get("approve") === "1") {
    const { getScreen, runRowAction } = await import("@/lib/crud");
    await runRowAction(getScreen("admin", "reembolsos")!, String(r.id), 0);
  } else await db.refund_requests.update({ where: { id: r.id }, data: { status: 2, is_completed: true, updated_at: new Date() } });
  revalidatePath("/dashboard/reembolsos");
}

export async function supportReply(fd: FormData) {
  const admin = await requireAdmin();
  const id = Number(fd.get("id"));
  const message = String(fd.get("message") ?? "").trim();
  if (message) await db.support_subtickets.create({ data: { ticket_id: id, user_id: admin.id, message, is_support_reply: true } });
  const t = await db.support_tickets.update({ where: { id }, data: { status: Number(fd.get("status") ?? 2), updated_at: new Date() } });
  if (message && t.user_id) await emailTicket(id, t.subject ?? "", t.user_id);
  revalidatePath(`/admin/chamados/${id}`);
}
