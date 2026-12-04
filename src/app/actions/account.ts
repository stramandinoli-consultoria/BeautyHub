"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword, requireUser, verifyPassword } from "@/lib/auth";
import { completeOrderItem } from "@/lib/orders";
import { saveUpload } from "@/lib/upload";
import type { FormState } from "@/components/ActionForm";
import { emailNewMessage, emailTicket } from "@/lib/notify";

/** Cliente confirma o recebimento do item: conclui o item e gera o ganho do vendedor. */
export async function confirmReceived(fd: FormData) {
  const user = await requireUser("/pedidos");
  const item = await db.order_products.findFirst({ where: { id: Number(fd.get("item_id")), buyer_id: user.id, order_status: "shipped" } });
  if (item) await completeOrderItem(item.id);
  revalidatePath("/pedidos");
}

export async function requestRefund(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/pedidos");
  const item = await db.order_products.findFirst({ where: { id: Number(fd.get("item_id")), buyer_id: user.id } });
  if (!item) return { error: "Item não encontrado." };
  if (await db.refund_requests.findFirst({ where: { order_product_id: item.id } })) return { error: "Já existe um pedido de reembolso para este item." };
  const order = await db.orders.findUnique({ where: { id: Number(item.order_id) } });
  const r = await db.refund_requests.create({
    data: { buyer_id: user.id, seller_id: item.seller_id, order_id: Number(item.order_id), order_number: order?.order_number, order_product_id: item.id, status: 0, is_completed: false, updated_at: new Date() },
  });
  await db.refund_requests_messages.create({ data: { request_id: r.id, user_id: user.id, is_buyer: true, message: String(fd.get("message") ?? "") } });
  redirect(`/reembolsos/${r.id}`);
}

export async function refundMessage(fd: FormData) {
  const user = await requireUser("/reembolsos");
  const r = await db.refund_requests.findFirst({ where: { id: Number(fd.get("id")), OR: [{ buyer_id: user.id }, { seller_id: user.id }] } });
  const message = String(fd.get("message") ?? "").trim();
  if (r && message) {
    await db.refund_requests_messages.create({ data: { request_id: r.id, user_id: user.id, is_buyer: r.buyer_id === user.id, message } });
    await db.refund_requests.update({ where: { id: r.id }, data: { updated_at: new Date() } });
  }
  revalidatePath(String(fd.get("back") ?? "/reembolsos"));
}

export async function replyChat(fd: FormData) {
  const user = await requireUser("/mensagens");
  const chat = await db.chat.findFirst({ where: { id: Number(fd.get("chat_id")), OR: [{ sender_id: user.id }, { receiver_id: user.id }] } });
  const message = String(fd.get("message") ?? "").trim();
  if (chat && message) {
    const receiver_id = chat.sender_id === user.id ? chat.receiver_id : chat.sender_id;
    await db.chat_messages.create({ data: { chat_id: chat.id, sender_id: user.id, receiver_id, message, is_read: false, deleted_user_id: 0 } });
    await db.chat.update({ where: { id: chat.id }, data: { updated_at: new Date() } });
    await emailNewMessage(receiver_id ?? 0, user.username ?? "", chat.id);
  }
  revalidatePath(`/mensagens/${chat?.id}`);
}

export async function updateProfile(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/configuracoes");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const email = g("email").toLowerCase();
  if (email !== user.email && (await db.users.findFirst({ where: { email, id: { not: user.id } } }))) return { error: "E-mail já usado por outra conta." };
  let avatar = user.avatar, cover = user.cover_image;
  try {
    const a = fd.get("avatar"), c = fd.get("cover_image");
    if (a instanceof File && a.size) avatar = await saveUpload(a, "profile", { imagesOnly: true, prefix: "avatar" });
    if (c instanceof File && c.size) cover = await saveUpload(c, "profile", { imagesOnly: true, prefix: "cover" });
  } catch (e) { return { error: (e as Error).message }; }
  await db.users.update({
    where: { id: user.id },
    data: {
      email, first_name: g("first_name"), last_name: g("last_name"), phone_number: g("phone_number"), about_me: g("about_me"), avatar, cover_image: cover,
      show_email: !!fd.get("show_email"), show_phone: !!fd.get("show_phone"), show_location: !!fd.get("show_location"), send_email_new_message: !!fd.get("send_email_new_message"),
      tax_registration_number: g("tax_registration_number"), zip_code: g("zip_code"), address: g("address"), state_id: Number(g("state_id")) || null,
    },
  });
  revalidatePath("/configuracoes");
  return { ok: "Perfil atualizado." };
}

export async function changePassword(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/configuracoes");
  if (!(await verifyPassword(String(fd.get("old_password") ?? ""), user.password))) return { error: "Senha atual incorreta." };
  const pw = String(fd.get("password") ?? "");
  if (pw.length < 4 || pw !== String(fd.get("confirm_password") ?? "")) return { error: "Nova senha inválida ou não confere." };
  await db.users.update({ where: { id: user.id }, data: { password: await hashPassword(pw) } });
  return { ok: "Senha alterada." };
}

export async function deleteAddress(fd: FormData) {
  const user = await requireUser("/configuracoes");
  await db.shipping_addresses.deleteMany({ where: { id: Number(fd.get("id")), user_id: user.id } });
  revalidatePath("/configuracoes");
}

/** Pedido de exclusão de conta (o admin aprova em "Solicitações de exclusão"). */
export async function requestAccountDeletion(): Promise<FormState> {
  const user = await requireUser("/configuracoes");
  await db.users.update({ where: { id: user.id }, data: { account_delete_req: true, account_delete_req_date: new Date() } });
  return { ok: "Solicitação de exclusão enviada." };
}

export async function openTicket(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/chamados");
  const subject = String(fd.get("subject") ?? "").trim(), message = String(fd.get("message") ?? "").trim();
  if (!subject || !message) return { error: "Preencha assunto e mensagem." };
  const t = await db.support_tickets.create({ data: { user_id: user.id, name: user.username, email: user.email, subject, is_guest: false, status: 1, updated_at: new Date() } });
  await db.support_subtickets.create({ data: { ticket_id: t.id, user_id: user.id, message, is_support_reply: false } });
  await emailTicket(t.id, subject);
  redirect(`/chamados/${t.id}`);
}

export async function replyTicket(fd: FormData) {
  const user = await requireUser("/chamados");
  const t = await db.support_tickets.findFirst({ where: { id: Number(fd.get("id")), user_id: user.id } });
  const message = String(fd.get("message") ?? "").trim();
  if (t && message) {
    await db.support_subtickets.create({ data: { ticket_id: t.id, user_id: user.id, message, is_support_reply: false } });
    await db.support_tickets.update({ where: { id: t.id }, data: { status: 1, updated_at: new Date() } });
  }
  revalidatePath(`/chamados/${t?.id}`);
}

export async function cancelOrder(fd: FormData) {
  const user = await requireUser("/pedidos");
  const order = await db.orders.findFirst({ where: { id: Number(fd.get("order_id")), buyer_id: user.id, payment_status: "awaiting_payment" } });
  if (order) {
    const { releaseStock } = await import("@/lib/orders");
    if (order.stock_reservation_state === "reserved") await releaseStock(order.id);
    await db.order_products.updateMany({ where: { order_id: BigInt(order.id) }, data: { order_status: "cancelled" } });
    await db.orders.update({ where: { id: order.id }, data: { payment_status: "cancelled", status: true } });
  }
  revalidatePath("/pedidos");
}
