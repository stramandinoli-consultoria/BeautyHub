import { db } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";

export const publicProductWhere: Prisma.ProductWhereInput = {
  status: "ACTIVE",
  visible: true,
  shop: { status: "APPROVED", vacationMode: false },
};

export const cardInclude = {
  images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
  shop: { select: { name: true, slug: true } },
};

export function mainCategories() {
  return db.category.findMany({
    where: { parentId: null, visible: true },
    orderBy: { sortOrder: "asc" },
    include: { children: { where: { visible: true }, orderBy: { sortOrder: "asc" } } },
  });
}
