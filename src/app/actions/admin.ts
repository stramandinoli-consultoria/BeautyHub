"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { DEFAULT_SETTINGS, saveSettings } from "@/lib/settings";
import { saveImages } from "@/lib/upload";
import type { ItemStatus, OrderStatus, Role } from "@/generated/prisma/enums";

const admin = () => requireRole(["ADMIN"], "/admin");
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const optStr = (f: FormData, k: string) => str(f, k) || null;
const optNum = (f: FormData, k: string) => (str(f, k) === "" ? null : Number(str(f, k).replace(",", ".")));
const bool = (f: FormData, k: string) => ["1", "on", "true"].includes(str(f, k));
const back = (f: FormData, fallback: string) => {
  const b = str(f, "back");
  return b.startsWith("/admin") ? b : fallback;
};

// ---------- Pedidos ----------
export async function markOrderPaid(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  const order = await db.order.findUnique({ where: { id } });
  if (!order || order.paymentStatus === "PAID") return;
  await db.$transaction([
    db.order.update({ where: { id }, data: { paymentStatus: "PAID", status: "PROCESSING" } }),
    db.orderItem.updateMany({ where: { orderId: id, status: "AWAITING_PAYMENT" }, data: { status: "PROCESSING" } }),
    db.transaction.create({ data: { orderId: id, method: order.paymentMethod ?? "manual", amount: order.total, status: "PAID" } }),
  ]);
  revalidatePath(`/admin/pedidos/${id}`);
}

export async function updateOrderStatus(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  const status = str(f, "status") as OrderStatus;
  await db.order.update({ where: { id }, data: { status } });
  if (status === "CANCELLED") await db.orderItem.updateMany({ where: { orderId: id }, data: { status: "CANCELLED" } });
  revalidatePath(`/admin/pedidos/${id}`);
}

export async function adminUpdateItem(f: FormData) {
  await admin();
  const id = Number(f.get("itemId"));
  const status = str(f, "status") as ItemStatus;
  const item = await db.orderItem.findUnique({ where: { id }, include: { shop: true } });
  if (!item) return;
  const ops = [db.orderItem.update({ where: { id }, data: { status } })];
  if (status === "COMPLETED" && item.status !== "COMPLETED")
    ops.push(db.user.update({ where: { id: item.shop.userId }, data: { balance: { increment: item.sellerEarning } } }) as never);
  await db.$transaction(ops);
  revalidatePath(`/admin/pedidos/${item.orderId}`);
}

export async function decideRefundAdmin(f: FormData) {
  await admin();
  const r = await db.refundRequest.findUnique({ where: { id: Number(f.get("id")) } });
  if (!r || r.status !== "PENDING") return;
  const approve = str(f, "decision") === "approve";
  await db.refundRequest.update({ where: { id: r.id }, data: { status: approve ? "APPROVED" : "REJECTED" } });
  if (approve) await db.orderItem.update({ where: { id: r.orderItemId }, data: { status: "REFUNDED" } });
  revalidatePath("/admin/reembolsos");
}

// ---------- Produtos ----------
export async function adminProductAction(f: FormData) {
  await admin();
  const ids = f.getAll("ids").map(Number).filter(Boolean);
  if (f.get("id")) ids.push(Number(f.get("id")));
  const action = str(f, "action");
  const where = { id: { in: ids } };
  const days = Number(f.get("days") || 30);
  switch (action) {
    case "approve": await db.product.updateMany({ where, data: { status: "ACTIVE", rejectReason: null } }); break;
    case "reject": await db.product.updateMany({ where, data: { status: "REJECTED", rejectReason: str(f, "reason") || "Não informado" } }); break;
    case "hide": await db.product.updateMany({ where, data: { visible: false } }); break;
    case "show": await db.product.updateMany({ where, data: { visible: true } }); break;
    case "delete": await db.product.updateMany({ where, data: { status: "DELETED" } }); break;
    case "restore": await db.product.updateMany({ where, data: { status: "ACTIVE" } }); break;
    case "purge": await db.product.deleteMany({ where: { ...where, status: "DELETED" } }); break;
    case "feature": await db.product.updateMany({ where, data: { featuredUntil: new Date(Date.now() + days * 864e5) } }); break;
    case "unfeature": await db.product.updateMany({ where, data: { featuredUntil: null } }); break;
    case "special": await db.product.updateMany({ where, data: { isSpecialOffer: true } }); break;
    case "unspecial": await db.product.updateMany({ where, data: { isSpecialOffer: false } }); break;
  }
  revalidatePath("/admin/produtos");
  redirect(back(f, "/admin/produtos"));
}

// ---------- Categorias, marcas, campos ----------
export async function saveCategory(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const name = str(f, "name");
  const data = {
    name, slug: slugify(str(f, "slug") || name), parentId: optNum(f, "parentId"), description: optStr(f, "description"),
    metaTitle: optStr(f, "metaTitle"), metaDescription: optStr(f, "metaDescription"), keywords: optStr(f, "keywords"),
    sortOrder: optNum(f, "sortOrder") ?? 0, visible: bool(f, "visible"), showOnMainMenu: bool(f, "showOnMainMenu"), featured: bool(f, "featured"),
  };
  const cat = id ? await db.category.update({ where: { id }, data }) : await db.category.create({ data });
  const [img] = await saveImages(f.getAll("image") as File[], "categorias");
  if (img) await db.category.update({ where: { id: cat.id }, data: { imageUrl: img } });
  redirect("/admin/categorias?salvo=1");
}

export async function deleteCategory(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  await db.$transaction([
    db.category.updateMany({ where: { parentId: id }, data: { parentId: null } }),
    db.product.updateMany({ where: { categoryId: id }, data: { categoryId: null } }),
    db.category.delete({ where: { id } }),
  ]);
  revalidatePath("/admin/categorias");
}

export async function saveBrand(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const name = str(f, "name");
  const data = { name, slug: slugify(name), active: bool(f, "active"), categories: { set: f.getAll("categoryIds").map((c) => ({ id: Number(c) })) } };
  const b = id ? await db.brand.update({ where: { id }, data }) : await db.brand.create({ data: { ...data, categories: { connect: data.categories.set } } });
  const [img] = await saveImages(f.getAll("logo") as File[], "marcas");
  if (img) await db.brand.update({ where: { id: b.id }, data: { logoUrl: img } });
  redirect("/admin/marcas?salvo=1");
}

export async function deleteBrand(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  await db.product.updateMany({ where: { brandId: id }, data: { brandId: null } });
  await db.brand.delete({ where: { id } });
  revalidatePath("/admin/marcas");
}

export async function saveCustomField(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const data = {
    name: str(f, "name"), type: str(f, "type") as never, required: bool(f, "required"), fullWidth: bool(f, "fullWidth"),
    sortOrder: optNum(f, "sortOrder") ?? 0, active: bool(f, "active"), options: str(f, "options").split(",").map((o) => o.trim()).filter(Boolean),
  };
  if (id) await db.customField.update({ where: { id }, data });
  else await db.customField.create({ data });
  redirect("/admin/campos-personalizados?salvo=1");
}

export async function deleteCustomField(f: FormData) {
  await admin();
  await db.customField.delete({ where: { id: Number(f.get("id")) } });
  revalidatePath("/admin/campos-personalizados");
}

// ---------- Lojas e usuários ----------
export async function decideShop(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  const approve = str(f, "decision") === "approve";
  const shop = await db.shop.update({ where: { id }, data: { status: approve ? "APPROVED" : "REJECTED", rejectReason: approve ? null : str(f, "reason") || null } });
  if (approve) await db.user.update({ where: { id: shop.userId, role: "MEMBER" }, data: { role: "VENDOR" } }).catch(() => null);
  revalidatePath("/admin/lojas");
}

export async function updateUser(f: FormData) {
  const me = await admin();
  const id = Number(f.get("id"));
  if (id === me.id && str(f, "role") && str(f, "role") !== "ADMIN") return;
  const data: Record<string, unknown> = {};
  if (str(f, "role")) data.role = str(f, "role") as Role;
  if (str(f, "status")) data.status = str(f, "status");
  if (str(f, "emailVerified")) data.emailVerified = bool(f, "emailVerified");
  await db.user.update({ where: { id }, data });
  if (str(f, "planId")) {
    const plan = await db.membershipPlan.findUnique({ where: { id: Number(f.get("planId")) } });
    if (plan) await db.shop.updateMany({ where: { userId: id }, data: { membershipPlanId: plan.id, planExpiresAt: plan.durationDays ? new Date(Date.now() + plan.durationDays * 864e5) : null } });
  }
  revalidatePath("/admin/usuarios");
}

export async function setBalance(f: FormData) {
  await admin();
  await db.user.update({ where: { id: Number(f.get("id")) }, data: { balance: optNum(f, "balance") ?? 0 } });
  revalidatePath("/admin/saldos");
}

export async function decidePayout(f: FormData) {
  await admin();
  const p = await db.payout.findUnique({ where: { id: Number(f.get("id")) } });
  if (!p || p.status !== "PENDING") return;
  const approve = str(f, "decision") === "approve";
  await db.payout.update({ where: { id: p.id }, data: { status: approve ? "APPROVED" : "REJECTED" } });
  if (!approve) await db.user.update({ where: { id: p.userId }, data: { balance: { increment: p.amount } } });
  revalidatePath("/admin/saques");
}

export async function savePlan(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const data = {
    title: str(f, "title"), numberOfAds: optNum(f, "numberOfAds"), durationDays: optNum(f, "durationDays"), price: optNum(f, "price") ?? 0,
    isFree: bool(f, "isFree"), isPopular: bool(f, "isPopular"), active: bool(f, "active"), sortOrder: optNum(f, "sortOrder") ?? 0,
    features: str(f, "features").split("\n").map((x) => x.trim()).filter(Boolean),
  };
  if (id) await db.membershipPlan.update({ where: { id }, data });
  else await db.membershipPlan.create({ data });
  redirect("/admin/planos?salvo=1");
}

// ---------- Moderação e SAC ----------
export async function moderateComment(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  if (str(f, "action") === "approve") await db.comment.update({ where: { id }, data: { approved: true } });
  else await db.comment.delete({ where: { id } });
  revalidatePath("/admin/comentarios");
}

export async function deleteReview(f: FormData) {
  await admin();
  await db.review.delete({ where: { id: Number(f.get("id")) } });
  revalidatePath("/admin/avaliacoes");
}

export async function deleteSimple(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  const model = str(f, "model");
  if (model === "contact") await db.contactMessage.delete({ where: { id } });
  if (model === "abuse") await db.abuseReport.delete({ where: { id } });
  if (model === "subscriber") await db.newsletterSubscriber.delete({ where: { id } });
  if (model === "page") await db.page.delete({ where: { id, isDefault: false } }).catch(() => null);
  if (model === "post") await db.blogPost.delete({ where: { id } });
  if (model === "slide") await db.slide.delete({ where: { id } });
  if (model === "article") await db.knowledgeArticle.delete({ where: { id } });
  if (model === "testimonial") await db.testimonial.delete({ where: { id } });
  revalidatePath(back(f, "/admin"));
}

export async function replyTicket(f: FormData) {
  await admin();
  const id = Number(f.get("id"));
  const text = str(f, "text");
  if (text) await db.ticketReply.create({ data: { ticketId: id, text, fromStaff: true } });
  await db.supportTicket.update({ where: { id }, data: { status: str(f, "close") ? "CLOSED" : "ANSWERED" } });
  revalidatePath(`/admin/chamados/${id}`);
}

// ---------- Conteúdo ----------
export async function savePage(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const title = str(f, "title");
  const data = { title, slug: slugify(str(f, "slug") || title), content: str(f, "content"), location: str(f, "location") || "footer", visible: bool(f, "visible") };
  if (id) await db.page.update({ where: { id }, data });
  else await db.page.create({ data });
  redirect("/admin/paginas?salvo=1");
}

export async function savePost(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const title = str(f, "title");
  const data = {
    title, slug: slugify(str(f, "slug") || title), categoryId: Number(f.get("categoryId")), summary: optStr(f, "summary"), content: str(f, "content"),
    tags: str(f, "tags").split(",").map((t) => t.trim()).filter(Boolean),
  };
  const post = id ? await db.blogPost.update({ where: { id }, data }) : await db.blogPost.create({ data });
  const [img] = await saveImages(f.getAll("image") as File[], "blog");
  if (img) await db.blogPost.update({ where: { id: post.id }, data: { imageUrl: img } });
  redirect("/admin/blog?salvo=1");
}

export async function saveBlogCategory(f: FormData) {
  await admin();
  const name = str(f, "name");
  if (name) await db.blogCategory.create({ data: { name, slug: slugify(name), sortOrder: optNum(f, "sortOrder") ?? 0 } });
  revalidatePath("/admin/blog");
}

export async function saveSlide(f: FormData) {
  await admin();
  const id = optNum(f, "id");
  const [img] = await saveImages(f.getAll("image") as File[], "banners");
  const [mobile] = await saveImages(f.getAll("mobile") as File[], "banners");
  const data = {
    title: optStr(f, "title"), description: optStr(f, "description"), link: optStr(f, "link"), buttonText: optStr(f, "buttonText"),
    textColor: str(f, "textColor") || "#ffffff", buttonColor: str(f, "buttonColor") || "#ffffff", sortOrder: optNum(f, "sortOrder") ?? 0, active: bool(f, "active"),
    ...(img ? { imageUrl: img } : {}), ...(mobile ? { mobileUrl: mobile } : {}),
  };
  if (id) await db.slide.update({ where: { id }, data });
  else await db.slide.create({ data: { imageUrl: "", ...data } });
  redirect("/admin/banners?salvo=1");
}

export async function saveArticle(f: FormData) {
  await admin();
  const title = str(f, "title");
  await db.knowledgeArticle.create({ data: { title, slug: `${slugify(title)}-${Date.now().toString(36)}`, category: str(f, "category") || "Geral", content: str(f, "content") } });
  revalidatePath("/admin/base-de-conhecimento");
}

export async function saveTestimonial(f: FormData) {
  await admin();
  await db.testimonial.create({ data: { name: str(f, "name"), title: optStr(f, "title"), text: str(f, "text") } });
  revalidatePath("/admin/banners");
}

export async function saveSettingsAction(f: FormData) {
  await admin();
  const values: Record<string, string> = {};
  for (const key of Object.keys(DEFAULT_SETTINGS)) if (f.has(key)) values[key] = str(f, key);
  await saveSettings(values);
  redirect(`${back(f, "/admin/configuracoes")}?salvo=1`);
}
