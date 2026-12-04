"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { slugify } from "@/lib/format";

export async function openTicket(form: FormData) {
  const user = await getCurrentUser();
  const email = user?.email ?? String(form.get("email") ?? "");
  const subject = String(form.get("subject") ?? "").trim();
  const text = String(form.get("text") ?? "").trim();
  if (!email || !subject || !text) redirect("/central-de-ajuda");
  await db.supportTicket.create({ data: { userId: user?.id, email, subject, replies: { create: { text } } } });
  redirect("/central-de-ajuda?chamado=1");
}

export async function updateProfile(form: FormData) {
  const user = await requireUser("/configuracoes/editar-perfil");
  const get = (k: string) => String(form.get(k) ?? "").trim() || null;
  let slug = slugify(String(form.get("slug") ?? "")) || user.slug;
  if (slug !== user.slug && (await db.user.findUnique({ where: { slug } }))) slug = user.slug;
  await db.user.update({
    where: { id: user.id },
    data: {
      firstName: get("firstName") ?? user.firstName, lastName: get("lastName") ?? "", phone: get("phone"), taxId: get("taxId"),
      legalName: get("legalName"), tradeName: get("tradeName"), slug,
    },
  });
  redirect("/configuracoes/editar-perfil?salvo=1");
}

export async function sendMessage(form: FormData) {
  const user = await requireUser("/mensagens");
  const id = Number(form.get("conversationId"));
  const text = String(form.get("text") ?? "").trim();
  const conv = await db.conversation.findUnique({ where: { id } });
  if (!conv || ![conv.buyerId, conv.sellerId].includes(user.id) || !text) return;
  await db.chatMessage.create({ data: { conversationId: id, senderId: user.id, text } });
  await db.conversation.update({ where: { id }, data: { updatedAt: new Date() } });
  revalidatePath(`/mensagens/${id}`);
}

export async function requestRefund(form: FormData) {
  const user = await requireUser("/pedidos");
  const itemId = Number(form.get("orderItemId"));
  const item = await db.orderItem.findUnique({ where: { id: itemId }, include: { order: true } });
  if (!item || item.order.buyerId !== user.id) return;
  await db.refundRequest.upsert({ where: { orderItemId: itemId }, create: { orderItemId: itemId, reason: String(form.get("reason") || "Sem motivo") }, update: {} });
  await db.orderItem.update({ where: { id: itemId }, data: { status: "REFUND_REQUESTED" } });
  revalidatePath(`/pedidos/${item.order.number}`);
}

export async function confirmDelivery(form: FormData) {
  const user = await requireUser("/pedidos");
  const itemId = Number(form.get("orderItemId"));
  const item = await db.orderItem.findUnique({ where: { id: itemId }, include: { order: true, shop: true } });
  if (!item || item.order.buyerId !== user.id || item.status !== "SHIPPED") return;
  await db.$transaction([
    db.orderItem.update({ where: { id: itemId }, data: { status: "COMPLETED" } }),
    db.user.update({ where: { id: item.shop.userId }, data: { balance: { increment: item.sellerEarning } } }),
  ]);
  revalidatePath(`/pedidos/${item.order.number}`);
}

export async function requestPayout(form: FormData) {
  const user = await requireUser("/carteira");
  const amount = Number(String(form.get("amount") ?? "0").replace(",", "."));
  const details = String(form.get("details") ?? "").trim();
  if (amount <= 0 || amount > Number(user.balance) || !details) redirect("/carteira?erro=valor");
  await db.$transaction([
    db.payout.create({ data: { userId: user.id, method: String(form.get("method") ?? "PIX"), details, amount } }),
    db.user.update({ where: { id: user.id }, data: { balance: { decrement: amount } } }),
  ]);
  redirect("/carteira?saque=1");
}

export async function requestAccountDeletion() {
  const user = await requireUser("/configuracoes/editar-perfil");
  await db.user.update({ where: { id: user.id }, data: { deletionRequested: true } });
  redirect("/configuracoes/editar-perfil?exclusao=1");
}
