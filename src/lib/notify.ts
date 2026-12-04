import "server-only";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { button, esc, layout, notifyAdmin, queueEmail } from "@/lib/mail";
import { SITE_NAME } from "@/lib/settings";

const url = (p: string) => `${process.env.SITE_URL ?? ""}${p}`;

async function orderInfo(orderId: number) {
  const order = await db.orders.findUnique({ where: { id: orderId } });
  if (!order) return null;
  const [items, buyer] = await Promise.all([db.order_products.findMany({ where: { order_id: BigInt(orderId) } }), db.users.findUnique({ where: { id: order.buyer_id } })]);
  const rows = (list: typeof items) =>
    `<table width="100%" cellpadding="6" style="border-collapse:collapse;font-size:14px">${list.map((i) => `<tr style="border-bottom:1px solid #eee"><td>${esc(i.product_title)}</td><td>${i.product_quantity}×</td><td align="right">${brl(i.product_total_price)}</td></tr>`).join("")}</table>`;
  return { order, items, buyer, rows, n: String(order.order_number) };
}

/** Pedido feito: cliente, cada vendedor e o admin (opção "new_order"). */
export async function emailOrderPlaced(orderId: number) {
  const o = await orderInfo(orderId);
  if (!o) return;
  await queueEmail("new_order", o.buyer?.email, `Pedido ${o.n} recebido`, layout(`Recebemos seu pedido ${o.n}`,
    `<p>Olá ${esc(o.buyer?.first_name || o.buyer?.username)}, seu pedido foi registrado.</p>${o.rows(o.items)}<p><b>Total: ${brl(o.order.price_total)}</b></p>${button(url(`/pedido/${o.n}/pagamento`), "Ver pagamento")}`), 1);
  for (const sellerId of new Set(o.items.map((i) => i.seller_id ?? 0))) {
    const s = await db.users.findUnique({ where: { id: sellerId } });
    const mine = o.items.filter((i) => i.seller_id === sellerId);
    await queueEmail("new_order_seller", s?.email, `Nova venda: pedido ${o.n}`, layout(`Você tem uma nova venda`, `${o.rows(mine)}<p>Aguarde a confirmação do pagamento antes de enviar.</p>${button(url(`/dashboard/vendas/${orderId}`), "Abrir venda")}`));
  }
  await notifyAdmin("new_order", `Novo pedido ${o.n}`, `${o.rows(o.items)}<p>Total ${brl(o.order.price_total)}</p>${button(url(`/admin/pedidos/${orderId}`), "Abrir no painel")}`);
}

export async function emailOrderPaid(orderId: number) {
  const o = await orderInfo(orderId);
  if (!o) return;
  await queueEmail("payment_received", o.buyer?.email, `Pagamento confirmado: pedido ${o.n}`, layout("Pagamento confirmado", `<p>O pagamento do pedido ${o.n} foi confirmado. Os vendedores já foram avisados para enviar.</p>${button(url(`/pedidos/${o.n}`), "Acompanhar pedido")}`), 1);
  for (const sellerId of new Set(o.items.map((i) => i.seller_id ?? 0))) {
    const s = await db.users.findUnique({ where: { id: sellerId } });
    await queueEmail("payment_received", s?.email, `Pode enviar: pedido ${o.n} pago`, layout("Pagamento confirmado", `${o.rows(o.items.filter((i) => i.seller_id === sellerId))}${button(url(`/dashboard/vendas/${orderId}`), "Enviar pedido")}`), 1);
  }
}

export async function emailItemShipped(itemId: number) {
  const i = await db.order_products.findUnique({ where: { id: itemId } });
  if (!i) return;
  const [order, buyer] = await Promise.all([db.orders.findUnique({ where: { id: Number(i.order_id) } }), db.users.findUnique({ where: { id: i.buyer_id ?? 0 } })]);
  const track = i.shipping_tracking_number ? `<p>Código de rastreio: <b>${esc(i.shipping_tracking_number)}</b>${i.shipping_tracking_url ? ` (<a href="${esc(i.shipping_tracking_url)}">rastrear</a>)` : ""}</p>` : "";
  const html = layout("Seu pedido foi enviado", `<p>${esc(i.product_title)} do pedido ${String(order?.order_number)} foi enviado.</p>${track}${button(url(`/pedidos/${order?.order_number}`), "Ver pedido")}`);
  await queueEmail("order_shipped", buyer?.email, `Pedido ${String(order?.order_number)} enviado`, html);
  await notifyAdmin("order_shipped", `Item enviado: pedido ${String(order?.order_number)}`, `<p>${esc(i.product_title)}</p>${track}`);
}

export async function emailResetPassword(email: string, token: string) {
  await queueEmail("reset_password", email, "Redefinição de senha", layout("Redefinir senha", `<p>Recebemos um pedido para redefinir sua senha.</p>${button(url(`/redefinir-senha?token=${token}`), "Criar nova senha")}<p>Se não foi você, ignore este e-mail.</p>`), 1);
}

export async function emailWelcome(email: string, name: string) {
  await queueEmail("welcome", email, `Bem-vindo ao ${SITE_NAME}`, layout(`Bem-vindo, ${name}!`, `<p>Sua conta foi criada.</p>${button(url("/"), "Ir para a loja")}`));
}

export async function emailShopDecision(userId: number, approved: boolean, reason?: string | null) {
  const u = await db.users.findUnique({ where: { id: userId } });
  if (approved) await queueEmail("shop_approved", u?.email, "Sua loja foi aprovada", layout("Loja aprovada!", `<p>Sua loja já pode vender.</p>${button(url("/dashboard"), "Abrir painel do vendedor")}`), 1);
  else await queueEmail("shop_rejected", u?.email, "Solicitação de loja recusada", layout("Solicitação recusada", `<p>${esc(reason || "Sua solicitação não foi aprovada.")}</p>`));
}

export async function emailShopRequest(userId: number) {
  const u = await db.users.findUnique({ where: { id: userId } });
  await notifyAdmin("shop_opening_request", "Nova solicitação de abertura de loja", `<p>${esc(u?.username)} (${esc(u?.email)}) pediu para abrir uma loja.</p>${button(url("/admin/t/solicitacoes-loja"), "Analisar")}`);
}

export async function emailNewMessage(receiverId: number, senderName: string, chatId: number) {
  const u = await db.users.findUnique({ where: { id: receiverId } });
  if (u?.send_email_new_message === false) return;
  await queueEmail("new_message", u?.email, `Nova mensagem de ${senderName}`, layout("Você recebeu uma mensagem", `<p>${esc(senderName)} enviou uma mensagem.</p>${button(url(`/mensagens/${chatId}`), "Responder")}`));
}

export async function emailContact(name: string, email: string, message: string) {
  await notifyAdmin("contact_messages", `Contato de ${name}`, `<p><b>${esc(name)}</b> (${esc(email)})</p><p>${esc(message).replace(/\n/g, "<br>")}</p>`);
}

export async function emailTicket(ticketId: number, subject: string, toUserId?: number) {
  if (toUserId) {
    const u = await db.users.findUnique({ where: { id: toUserId } });
    await queueEmail("support_system", u?.email, `Resposta ao chamado #${ticketId}`, layout("Seu chamado foi respondido", `<p>${esc(subject)}</p>${button(url(`/chamados/${ticketId}`), "Ver resposta")}`));
  } else await notifyAdmin("support_system", `Chamado #${ticketId}: ${subject}`, button(url(`/admin/chamados/${ticketId}`), "Abrir chamado"));
}

export async function emailQuote(quoteId: number, toUserId: number, text: string) {
  const u = await db.users.findUnique({ where: { id: toUserId } });
  await queueEmail("bidding_system", u?.email, "Pedido de orçamento", layout("Orçamento", `<p>${esc(text)}</p>${button(url(u?.role_id === 3 ? "/orcamentos" : "/dashboard/orcamentos"), "Ver orçamento")}`));
  await notifyAdmin("bidding_system", "Movimentação em orçamento", `<p>Orçamento #${quoteId}: ${esc(text)}</p>`);
}

export async function emailNewProduct(productId: bigint, title: string) {
  await notifyAdmin("new_product", `Novo produto aguardando: ${title}`, button(url(`/admin/produtos/${productId}`), "Revisar produto"));
}
