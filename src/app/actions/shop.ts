"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { effectivePrice } from "@/lib/format";
import { getSettings } from "@/lib/settings";

export async function addToCart(form: FormData) {
  const user = await requireUser(String(form.get("back") ?? "/carrinho"));
  const productId = Number(form.get("productId"));
  const quantity = Math.max(1, Number(form.get("quantity") ?? 1));
  const opts: Record<string, string> = {};
  for (const [k, v] of form.entries()) if (k.startsWith("opt_")) opts[k.slice(4)] = String(v);
  const options = Object.keys(opts).length ? JSON.stringify(opts) : null;
  const existing = await db.cartItem.findFirst({ where: { userId: user.id, productId, options } });
  if (existing) await db.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } });
  else await db.cartItem.create({ data: { userId: user.id, productId, quantity, options } });
  redirect("/carrinho");
}

export async function updateCartItem(form: FormData) {
  const user = await requireUser("/carrinho");
  const id = Number(form.get("id"));
  const quantity = Number(form.get("quantity"));
  if (quantity <= 0) await db.cartItem.deleteMany({ where: { id, userId: user.id } });
  else await db.cartItem.updateMany({ where: { id, userId: user.id }, data: { quantity } });
  revalidatePath("/carrinho");
}

export async function toggleWishlist(form: FormData) {
  const user = await requireUser(String(form.get("back") ?? "/"));
  const productId = Number(form.get("productId"));
  const key = { userId_productId: { userId: user.id, productId } };
  if (await db.wishlistItem.findUnique({ where: key })) await db.wishlistItem.delete({ where: key });
  else await db.wishlistItem.create({ data: { userId: user.id, productId } });
  revalidatePath(String(form.get("back") ?? "/"));
}

export async function toggleFollow(form: FormData) {
  const back = String(form.get("back") ?? "/");
  const user = await requireUser(back);
  const followedId = Number(form.get("userId"));
  if (followedId === user.id) return;
  const key = { followerId_followedId: { followerId: user.id, followedId } };
  if (await db.follow.findUnique({ where: key })) await db.follow.delete({ where: key });
  else await db.follow.create({ data: { followerId: user.id, followedId } });
  revalidatePath(back);
}

export async function postComment(form: FormData) {
  const user = await getCurrentUser();
  const text = String(form.get("text") ?? "").trim();
  const back = String(form.get("back") ?? "/");
  if (!text) return;
  const h = await headers();
  await db.comment.create({
    data: {
      text, userId: user?.id, name: user ? `${user.firstName} ${user.lastName}`.trim() : String(form.get("name") || "Visitante"),
      email: user?.email ?? (String(form.get("email") || "") || null),
      productId: form.get("productId") ? Number(form.get("productId")) : null,
      blogPostId: form.get("blogPostId") ? Number(form.get("blogPostId")) : null,
      ip: h.get("x-forwarded-for")?.split(",")[0] ?? null,
    },
  });
  redirect(`${back}?comentario=enviado`);
}

export async function postReview(form: FormData) {
  const back = String(form.get("back") ?? "/");
  const user = await requireUser(back);
  const productId = Number(form.get("productId"));
  const rating = Math.min(5, Math.max(1, Number(form.get("rating"))));
  const bought = await db.orderItem.findFirst({ where: { productId, order: { buyerId: user.id, paymentStatus: "PAID" } } });
  if (!bought) redirect(`${back}?avaliacao=compra`);
  await db.review.upsert({
    where: { userId_productId: { userId: user.id, productId } },
    create: { userId: user.id, productId, rating, text: String(form.get("text") ?? "") },
    update: { rating, text: String(form.get("text") ?? "") },
  });
  revalidatePath(back);
}

export async function reportAbuse(form: FormData) {
  const back = String(form.get("back") ?? "/");
  const user = await requireUser(back);
  await db.abuseReport.create({
    data: {
      reporterId: user.id, targetType: String(form.get("targetType")), targetId: Number(form.get("targetId")),
      description: String(form.get("description") || "Sem descrição"),
    },
  });
  redirect(`${back}?denuncia=enviada`);
}

export async function askSeller(form: FormData) {
  const back = String(form.get("back") ?? "/");
  const user = await requireUser(back);
  const sellerId = Number(form.get("sellerId"));
  const text = String(form.get("text") ?? "").trim();
  if (!text || sellerId === user.id) return;
  const conv = await db.conversation.create({
    data: {
      subject: String(form.get("subject") || "Pergunta"), buyerId: user.id, sellerId,
      productId: form.get("productId") ? Number(form.get("productId")) : null,
      messages: { create: { senderId: user.id, text } },
    },
  });
  redirect(`/mensagens/${conv.id}`);
}

export async function subscribeNewsletter(form: FormData) {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (/^\S+@\S+\.\S+$/.test(email)) await db.newsletterSubscriber.upsert({ where: { email }, create: { email }, update: {} });
  redirect("/?newsletter=ok");
}

export async function sendContact(form: FormData) {
  const name = String(form.get("name") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const message = String(form.get("message") ?? "").trim();
  if (name && email && message) await db.contactMessage.create({ data: { name, email, message } });
  redirect("/contato?enviado=1");
}

/** Calcula o carrinho agrupado por loja, com frete simples por loja. */
export async function getCart(userId: number) {
  const s = await getSettings();
  const items = await db.cartItem.findMany({
    where: { userId },
    include: { product: { include: { images: { take: 1 }, shop: true } } },
    orderBy: { createdAt: "asc" },
  });
  const groups = new Map<number, { shop: (typeof items)[number]["product"]["shop"]; items: typeof items; subtotal: number; shipping: number }>();
  for (const it of items) {
    const g = groups.get(it.product.shopId) ?? { shop: it.product.shop, items: [], subtotal: 0, shipping: 0 };
    g.items.push(it);
    g.subtotal += effectivePrice(it.product) * it.quantity;
    groups.set(it.product.shopId, g);
  }
  for (const g of groups.values()) g.shipping = g.subtotal >= Number(s.freeShippingAbove) ? 0 : Number(s.flatShipping);
  const list = [...groups.values()];
  const subtotal = list.reduce((a, g) => a + g.subtotal, 0);
  const shipping = list.reduce((a, g) => a + g.shipping, 0);
  return { groups: list, count: items.reduce((a, i) => a + i.quantity, 0), subtotal, shipping, total: subtotal + shipping };
}

export async function checkout(form: FormData) {
  const user = await requireUser("/checkout");
  const cart = await getCart(user.id);
  if (!cart.count) redirect("/carrinho");
  const s = await getSettings();
  const commission = Number(s.commissionRate);
  const address = {
    recipient: String(form.get("recipient") ?? ""), zipCode: String(form.get("zipCode") ?? ""), street: String(form.get("street") ?? ""),
    number: String(form.get("number") ?? ""), complement: String(form.get("complement") ?? ""),
    neighborhood: String(form.get("neighborhood") ?? ""), city: String(form.get("city") ?? ""), uf: String(form.get("uf") ?? ""),
    phone: String(form.get("phone") ?? ""),
  };
  if (!address.recipient || !address.zipCode || !address.street || !address.city || !address.uf) redirect("/checkout?erro=endereco");
  const last = await db.order.findFirst({ orderBy: { number: "desc" } });
  const order = await db.$transaction(async (tx) => {
    const o = await tx.order.create({
      data: {
        number: (last?.number ?? 10000) + 1, buyerId: user.id, paymentMethod: String(form.get("paymentMethod") ?? "pix"),
        subtotal: cart.subtotal, shippingTotal: cart.shipping, total: cart.total, shippingAddress: address, billingAddress: address,
      },
    });
    for (const g of cart.groups) {
      for (const [i, it] of g.items.entries()) {
        const total = effectivePrice(it.product) * it.quantity;
        const ship = i === 0 ? g.shipping : 0;
        await tx.orderItem.create({
          data: {
            orderId: o.id, productId: it.productId, shopId: g.shop.id, title: it.product.title, unitPrice: effectivePrice(it.product),
            quantity: it.quantity, options: it.options, shippingCost: ship, total: total + ship, commissionRate: commission,
            sellerEarning: total * (1 - commission / 100) + ship,
          },
        });
        await tx.product.update({ where: { id: it.productId }, data: { stock: { decrement: it.quantity } } });
      }
    }
    await tx.cartItem.deleteMany({ where: { userId: user.id } });
    return o;
  });
  redirect(`/pedidos/${order.number}?novo=1`);
}
