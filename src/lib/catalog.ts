import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";
import { LANG_ID, pickLang } from "@/lib/php";
import { mediaUrl } from "@/lib/settings";
import type { Prisma } from "@/generated/prisma/client";

/** Regras de produto visível na loja, iguais às do sistema original. */
export const publicProductWhere: Prisma.productsWhereInput = {
  status: true,
  visibility: true,
  is_deleted: false,
  is_draft: false,
  is_rejected: false,
  seller: { banned: false, vacation_mode: false },
};

export const cardInclude = {
  details: { where: { lang_id: LANG_ID }, take: 1 },
  images: { orderBy: [{ is_main: "desc" as const }, { id: "asc" as const }], take: 1 },
  seller: { select: { id: true, username: true, slug: true } },
} satisfies Prisma.productsInclude;

type WithCard = Prisma.productsGetPayload<{ include: typeof cardInclude }>;

export type Card = {
  id: string;
  slug: string;
  title: string;
  price: number;
  price_discounted: number;
  image: string | null;
  seller: string;
};

export function toCard(p: WithCard): Card {
  return {
    id: String(p.id),
    slug: p.slug ?? String(p.id),
    title: p.details[0]?.title ?? "(sem título)",
    price: Number(p.price ?? 0),
    price_discounted: Number(p.price_discounted ?? 0),
    image: imageUrl(p.images[0], "small"),
    seller: p.seller?.username ?? "",
  };
}

export function imageUrl(img: { image_default: string | null; image_big: string | null; image_small: string | null } | undefined | null, size: "small" | "default" | "big" = "default") {
  if (!img) return null;
  const path = size === "small" ? img.image_small ?? img.image_default : size === "big" ? img.image_big ?? img.image_default : img.image_default;
  return mediaUrl(path, "images");
}

export async function cards(args: { where?: Prisma.productsWhereInput; orderBy?: Prisma.productsOrderByWithRelationInput | Prisma.productsOrderByWithRelationInput[]; take?: number; skip?: number }) {
  const rows = await db.products.findMany({ where: { AND: [publicProductWhere, args.where ?? {}] }, include: cardInclude, orderBy: args.orderBy ?? { created_at: "desc" }, take: args.take, skip: args.skip });
  return rows.map(toCard);
}

export type CategoryNode = { id: number; slug: string; name: string; parent_id: number; order: number; show_on_main_menu: boolean; image: string | null; children: CategoryNode[]; raw: Prisma.categoriesGetPayload<object> };

/** Árvore de categorias com nome em português (categories + categories_lang). */
export const categoryTree = cache(async (onlyVisible = true) => {
  const cats = await db.categories.findMany({
    where: onlyVisible ? { visibility: true } : {},
    include: { langs: true },
    orderBy: [{ category_order: "asc" }, { id: "asc" }],
  });
  const nodes = new Map<number, CategoryNode>();
  for (const c of cats) {
    const name = c.langs.find((l) => l.lang_id === LANG_ID)?.name ?? c.langs[0]?.name ?? c.slug ?? "";
    nodes.set(c.id, {
      id: c.id, slug: c.slug ?? String(c.id), name, parent_id: c.parent_id ?? 0, order: c.category_order ?? 0,
      show_on_main_menu: !!c.show_on_main_menu, image: mediaUrl(c.image, "category"), children: [], raw: c,
    });
  }
  const roots: CategoryNode[] = [];
  for (const n of nodes.values()) {
    const parent = n.parent_id ? nodes.get(n.parent_id) : undefined;
    if (parent) parent.children.push(n);
    else roots.push(n);
  }
  return { roots, byId: nodes, bySlug: new Map([...nodes.values()].map((n) => [n.slug.toLowerCase(), n])) };
});

export function descendantIds(node: CategoryNode): number[] {
  return [node.id, ...node.children.flatMap(descendantIds)];
}

export function brandName(b: { name: string | null; name_data: string | null } | null | undefined) {
  if (!b) return "";
  return pickLang(b.name_data, "name") || b.name || "";
}

/** Nomes das opções de variação escolhidas (variation_option_ids = "12,15"). */
export async function optionNames(ids: string | null | undefined) {
  const list = (ids ?? "").split(",").map((x) => Number(x)).filter(Boolean);
  if (!list.length) return [];
  const opts = await db.variation_options.findMany({ where: { id: { in: list } }, include: { variation: true } });
  return opts.map((o) => `${pickLang(o.variation?.label_names, "label")}: ${pickLang(o.option_names, "option_name")}`);
}

export function productUrl(p: { slug: string | null; id: bigint | number | string }) {
  return `/${p.slug ?? p.id}`;
}

/** Páginas padrão do sistema original apontam para rotas próprias. */
const DEFAULT_PAGES: Record<string, string> = { contact: "/contato", blog: "/blog", shops: "/lojas" };
export function pageHref(p: { slug: string | null; page_default_name: string | null }) {
  return (p.page_default_name && DEFAULT_PAGES[p.page_default_name]) || DEFAULT_PAGES[p.slug ?? ""] || `/${p.slug}`;
}
