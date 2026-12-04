"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { saveImages } from "@/lib/upload";
import type { ItemStatus, ListingType, ProductType } from "@/generated/prisma/enums";

const num = (v: FormDataEntryValue | null) => {
  const s = String(v ?? "").replace(",", ".").trim();
  return s === "" ? null : Number(s);
};

/** "Cor: Vermelho=#ff0000, Azul" por linha. */
function parseVariations(text: string) {
  return text.split("\n").map((l) => l.trim()).filter((l) => l.includes(":")).map((line) => {
    const [label, rest] = [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1)];
    const options = rest.split(",").map((o) => o.trim()).filter(Boolean).map((o) => {
      const [name, color] = o.split("=").map((x) => x.trim());
      return { name, colorHex: color && /^#[0-9a-f]{3,6}$/i.test(color) ? color : null };
    });
    return { label, displayType: options.some((o) => o.colorHex) ? ("COLOR" as const) : ("TEXT" as const), options };
  }).filter((v) => v.label && v.options.length);
}

export async function saveProduct(form: FormData) {
  const { shop } = await requireSeller();
  const s = await getSettings();
  const id = form.get("id") ? Number(form.get("id")) : null;
  const existing = id ? await db.product.findFirst({ where: { id, shopId: shop.id } }) : null;
  if (id && !existing) redirect("/dashboard/produtos");
  const title = String(form.get("title") ?? "").trim();
  if (!title) redirect(id ? `/dashboard/editar-produto/${id}?erro=titulo` : "/dashboard/adicionar-produto?erro=titulo");
  const asDraft = form.get("intent") === "draft";
  const needsApproval = s.requireProductApproval === "1";
  const status = asDraft ? "DRAFT" : existing?.status === "ACTIVE" && !needsApproval ? "ACTIVE" : needsApproval ? "PENDING" : "ACTIVE";
  const data = {
    title, slug: slugify(String(form.get("slug") || title)),
    shortDescription: String(form.get("shortDescription") ?? ""), description: String(form.get("description") ?? ""),
    tags: String(form.get("tags") ?? "").split(",").map((t) => t.trim().toLowerCase()).filter(Boolean),
    categoryId: num(form.get("categoryId")), brandId: num(form.get("brandId")),
    productType: String(form.get("productType") ?? "PHYSICAL") as ProductType, listingType: String(form.get("listingType") ?? "SALE") as ListingType,
    sku: String(form.get("sku") ?? "") || null, price: num(form.get("price")) ?? 0, priceDiscounted: num(form.get("priceDiscounted")),
    vatRate: num(form.get("vatRate")), stock: num(form.get("stock")) ?? 0,
    heightCm: num(form.get("heightCm")), widthCm: num(form.get("widthCm")), depthCm: num(form.get("depthCm")), weightG: num(form.get("weightG")),
    videoUrl: String(form.get("videoUrl") ?? "") || null, visible: form.get("visible") !== "0", status: status as "DRAFT" | "PENDING" | "ACTIVE",
  };
  const product = existing ? await db.product.update({ where: { id: existing.id }, data }) : await db.product.create({ data: { ...data, shopId: shop.id } });

  const urls = await saveImages(form.getAll("images") as File[], `produtos/${product.id}`);
  const count = await db.productImage.count({ where: { productId: product.id } });
  if (urls.length) await db.productImage.createMany({ data: urls.map((url, i) => ({ productId: product.id, url, sortOrder: count + i, isMain: count + i === 0 })) });

  const varText = String(form.get("variations") ?? "");
  await db.variation.deleteMany({ where: { productId: product.id } });
  for (const v of parseVariations(varText))
    await db.variation.create({ data: { productId: product.id, label: v.label, displayType: v.displayType, options: { create: v.options } } });

  const fields = await db.customField.findMany({ where: { active: true } });
  await db.customFieldValue.deleteMany({ where: { productId: product.id } });
  for (const f of fields) {
    const v = String(form.get(`cf_${f.id}`) ?? "").trim();
    if (v) await db.customFieldValue.create({ data: { fieldId: f.id, productId: product.id, value: v } });
  }
  redirect(`/dashboard/produtos?salvo=${product.id}`);
}

export async function deleteProductImage(form: FormData) {
  const { shop } = await requireSeller();
  const img = await db.productImage.findUnique({ where: { id: Number(form.get("imageId")) }, include: { product: true } });
  if (img && img.product.shopId === shop.id) await db.productImage.delete({ where: { id: img.id } });
  revalidatePath(`/dashboard/editar-produto/${img?.productId}`);
}

export async function productQuickAction(form: FormData) {
  const { shop } = await requireSeller();
  const id = Number(form.get("id"));
  const action = String(form.get("action"));
  const p = await db.product.findFirst({ where: { id, shopId: shop.id } });
  if (!p) return;
  if (action === "hide") await db.product.update({ where: { id }, data: { visible: false } });
  if (action === "show") await db.product.update({ where: { id }, data: { visible: true } });
  if (action === "sold") await db.product.update({ where: { id }, data: { isSold: !p.isSold } });
  if (action === "delete") await db.product.update({ where: { id }, data: { status: "DELETED" } });
  revalidatePath("/dashboard/produtos");
}

export async function updateItemStatus(form: FormData) {
  const { shop } = await requireSeller();
  const id = Number(form.get("id"));
  const item = await db.orderItem.findFirst({ where: { id, shopId: shop.id }, include: { order: true } });
  if (!item || item.order.paymentStatus !== "PAID") return;
  const status = String(form.get("status")) as ItemStatus;
  if (!["PROCESSING", "SHIPPED", "CANCELLED"].includes(status)) return;
  await db.orderItem.update({ where: { id }, data: { status, trackingCode: String(form.get("trackingCode") ?? "") || item.trackingCode } });
  revalidatePath("/dashboard/vendas");
}

export async function saveShopSettings(form: FormData) {
  const { shop } = await requireSeller();
  const g = (k: string) => String(form.get(k) ?? "").trim() || null;
  await db.shop.update({
    where: { id: shop.id },
    data: {
      name: g("name") ?? shop.name, description: g("description"), phone: g("phone"), zipCode: g("zipCode"),
      vacationMode: form.get("vacationMode") === "1", vacationMessage: g("vacationMessage"), policies: g("policies"),
      facebookUrl: g("facebookUrl"), instagramUrl: g("instagramUrl"), whatsappUrl: g("whatsappUrl"), youtubeUrl: g("youtubeUrl"),
    },
  });
  redirect("/dashboard/loja-configuracoes?salvo=1");
}

export async function saveCoupon(form: FormData) {
  const { shop } = await requireSeller();
  const code = String(form.get("code") ?? "").trim().toUpperCase();
  if (!code) return;
  await db.coupon.upsert({
    where: { shopId_code: { shopId: shop.id, code } },
    create: {
      shopId: shop.id, code, discountRate: Number(form.get("discountRate")), quantity: Number(form.get("quantity")),
      minAmount: num(form.get("minAmount")), expiresAt: new Date(String(form.get("expiresAt"))),
    },
    update: { discountRate: Number(form.get("discountRate")), quantity: Number(form.get("quantity")), expiresAt: new Date(String(form.get("expiresAt"))) },
  });
  revalidatePath("/dashboard/cupons");
}

export async function deleteCoupon(form: FormData) {
  const { shop } = await requireSeller();
  await db.coupon.deleteMany({ where: { id: Number(form.get("id")), shopId: shop.id } });
  revalidatePath("/dashboard/cupons");
}

export async function saveShippingZone(form: FormData) {
  const { shop } = await requireSeller();
  const ufs = form.getAll("ufs").map(String);
  const methods = [{ name: String(form.get("methodName") || "Entrega padrão"), cost: num(form.get("cost")) ?? 0, freeAbove: num(form.get("freeAbove")), days: num(form.get("days")) }];
  await db.shippingZone.create({ data: { shopId: shop.id, name: String(form.get("name") || "Zona"), ufs, methods } });
  revalidatePath("/dashboard/configuracoes-envio");
}

export async function deleteShippingZone(form: FormData) {
  const { shop } = await requireSeller();
  await db.shippingZone.deleteMany({ where: { id: Number(form.get("id")), shopId: shop.id } });
  revalidatePath("/dashboard/configuracoes-envio");
}

export async function decideRefund(form: FormData) {
  const { shop } = await requireSeller();
  const r = await db.refundRequest.findUnique({ where: { id: Number(form.get("id")) }, include: { orderItem: true } });
  if (!r || r.orderItem.shopId !== shop.id || r.status !== "PENDING") return;
  const approve = form.get("decision") === "approve";
  await db.refundRequest.update({ where: { id: r.id }, data: { status: approve ? "APPROVED" : "REJECTED" } });
  if (approve) await db.orderItem.update({ where: { id: r.orderItemId }, data: { status: "REFUNDED" } });
  revalidatePath("/dashboard/reembolsos");
}
