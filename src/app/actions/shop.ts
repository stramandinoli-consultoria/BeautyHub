"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { pricedCart, readCart, writeCart } from "@/lib/cart";
import type { FormState } from "@/components/ActionForm";
import { emailContact, emailNewMessage, emailQuote } from "@/lib/notify";

const ip = async () => ((await headers()).get("x-forwarded-for") ?? "").split(",")[0] || "127.0.0.1";

export async function subscribeNewsletter(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (/^\S+@\S+\.\S+$/.test(email) && !(await db.subscribers.findFirst({ where: { email } })))
    await db.subscribers.create({ data: { email, token: randomBytes(16).toString("hex") } });
}

export async function addToCart(_: FormState, fd: FormData): Promise<FormState> {
  const productId = String(fd.get("product_id") ?? "");
  const qty = Math.max(1, Number(fd.get("product_quantity") ?? 1) || 1);
  const variations = await db.variations.findMany({ where: { product_id: BigInt(productId), is_visible: true } });
  const opts: number[] = [];
  for (const v of variations) {
    const val = Number(fd.get(`variation${v.id}`) ?? 0);
    if (!val) return { error: "Selecione uma opção para cada variação." };
    opts.push(val);
  }
  const cart = await readCart();
  const key = (l: { p: string; o: number[] }) => `${l.p}:${[...l.o].sort().join("-")}`;
  const line = { p: productId, o: opts.sort(), q: qty };
  const existing = cart.find((l) => key(l) === key(line));
  if (existing) existing.q += qty;
  else cart.push(line);
  const priced = await pricedCart(cart);
  const pl = priced.find((l) => l.key === `${productId}:${opts.join("-")}`);
  if (!pl) return { error: "Produto indisponível." };
  if (pl.productType !== "digital" && pl.quantity > pl.stock) return { error: `Estoque insuficiente. Disponível: ${pl.stock}.` };
  await writeCart(cart);
  redirect("/carrinho");
}

export async function updateCartQuantity(fd: FormData) {
  const key = String(fd.get("key"));
  const q = Number(fd.get("quantity") ?? 1);
  const cart = await readCart();
  const next = cart.map((l) => (`${l.p}:${l.o.join("-")}` === key ? { ...l, q } : l)).filter((l) => l.q > 0);
  await writeCart(next);
  revalidatePath("/carrinho");
}

export async function removeFromCart(fd: FormData) {
  const key = String(fd.get("key"));
  await writeCart((await readCart()).filter((l) => `${l.p}:${l.o.join("-")}` !== key));
  revalidatePath("/carrinho");
}

export async function toggleWishlist(fd: FormData) {
  const user = await requireUser(String(fd.get("back") ?? "/"));
  const product_id = BigInt(String(fd.get("product_id")));
  const found = await db.wishlist.findFirst({ where: { user_id: user.id, product_id } });
  if (found) await db.wishlist.delete({ where: { id: found.id } });
  else await db.wishlist.create({ data: { user_id: user.id, product_id } });
  revalidatePath(String(fd.get("back") ?? "/"));
}

export async function addComment(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const comment = String(fd.get("comment") ?? "").trim();
  if (comment.length < 2) return { error: "Escreva seu comentário." };
  const name = user?.username ?? String(fd.get("name") ?? "").trim();
  const email = user?.email ?? String(fd.get("email") ?? "").trim();
  if (!name || !email) return { error: "Informe nome e e-mail." };
  await db.comments.create({
    data: { parent_id: Number(fd.get("parent_id") ?? 0), product_id: BigInt(String(fd.get("product_id"))), user_id: user?.id ?? 0, name, email, comment, ip_address: await ip(), status: false },
  });
  return { ok: "Comentário enviado. Ele aparecerá após aprovação." };
}

/** Avaliação: só quem comprou o produto (como no original). */
export async function addReview(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Entre na sua conta para avaliar." };
  const product_id = BigInt(String(fd.get("product_id")));
  const rating = Math.min(5, Math.max(1, Number(fd.get("rating") ?? 5)));
  const bought = await db.order_products.findFirst({ where: { buyer_id: user.id, product_id, order_status: "completed" } });
  if (!bought) return { error: "Apenas quem comprou e recebeu o produto pode avaliar." };
  if (await db.reviews.findFirst({ where: { user_id: user.id, product_id } })) return { error: "Você já avaliou este produto." };
  await db.reviews.create({ data: { product_id, user_id: user.id, rating, review: String(fd.get("review") ?? ""), ip_address: await ip() } });
  const agg = await db.reviews.aggregate({ where: { product_id }, _avg: { rating: true } });
  await db.products.update({ where: { id: product_id }, data: { rating: String(Math.round((agg._avg.rating ?? 0) * 10) / 10) } });
  revalidatePath("/");
  return { ok: "Obrigado pela avaliação!" };
}

export async function sendContact(_: FormState, fd: FormData): Promise<FormState> {
  const name = String(fd.get("name") ?? "").trim(), email = String(fd.get("email") ?? "").trim(), message = String(fd.get("message") ?? "").trim();
  if (!name || !email || !message) return { error: "Preencha todos os campos." };
  await db.contacts.create({ data: { name, email, message } });
  await emailContact(name, email, message);
  return { ok: "Sua mensagem foi enviada. Obrigado!" };
}

export async function toggleFollow(fd: FormData) {
  const user = await requireUser("/");
  const following_id = Number(fd.get("user_id"));
  const f = await db.followers.findFirst({ where: { follower_id: user.id, following_id } });
  if (f) await db.followers.delete({ where: { id: f.id } });
  else if (following_id !== user.id) await db.followers.create({ data: { follower_id: user.id, following_id } });
  revalidatePath(String(fd.get("back") ?? "/"));
}

/** "Enviar mensagem" ao vendedor: cria conversa (chat) e primeira mensagem. */
export async function startChat(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Entre na sua conta para enviar mensagens." };
  const receiver_id = Number(fd.get("receiver_id"));
  const message = String(fd.get("message") ?? "").trim();
  if (!message) return { error: "Escreva a mensagem." };
  const product_id = fd.get("product_id") ? BigInt(String(fd.get("product_id"))) : null;
  const chat = await db.chat.create({ data: { sender_id: user.id, receiver_id, subject: String(fd.get("subject") ?? "Mensagem"), product_id, updated_at: new Date() } });
  await db.chat_messages.create({ data: { chat_id: chat.id, sender_id: user.id, receiver_id, message, is_read: false, deleted_user_id: 0 } });
  await emailNewMessage(receiver_id, user.username ?? "", chat.id);
  redirect(`/mensagens/${chat.id}`);
}

export async function reportAbuse(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Entre na sua conta para denunciar." };
  await db.abuse_reports.create({ data: { item_type: String(fd.get("item_type") ?? "product"), item_id: Number(fd.get("item_id")), report_user_id: user.id, description: String(fd.get("description") ?? "") } });
  return { ok: "Denúncia enviada. Vamos analisar." };
}

/** Solicitação de orçamento (quote_requests) para produtos com listing_type bidding. */
export async function requestQuote(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  if (!user) return { error: "Entre na sua conta para pedir orçamento." };
  const p = await db.products.findUnique({ where: { id: BigInt(String(fd.get("product_id"))) }, include: { details: { take: 1 } } });
  if (!p) return { error: "Produto não encontrado." };
  const q = await db.quote_requests.create({
    data: { product_id: p.id, product_title: p.details[0]?.title ?? "", product_quantity: Number(fd.get("quantity") ?? 1), seller_id: p.user_id ?? 0, buyer_id: user.id, status: "pending", is_buyer_deleted: false, is_seller_deleted: false, updated_at: new Date() },
  });
  await emailQuote(q.id, p.user_id ?? 0, `Novo pedido de orçamento: ${p.details[0]?.title ?? ""} (${q.product_quantity} un.)`);
  return { ok: "Pedido de orçamento enviado ao vendedor." };
}
