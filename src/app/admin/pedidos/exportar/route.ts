import { db } from "@/lib/db";
import { getCurrentUser, isAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  if (!isAdmin(await getCurrentUser())) return new Response("Forbidden", { status: 403 });
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? "", ps = url.searchParams.get("pagamento") ?? "";
  const orders = await db.orders.findMany({ where: { ...(q && /^\d+$/.test(q) ? { order_number: BigInt(q) } : {}), ...(ps ? { payment_status: ps } : {}) }, orderBy: { id: "desc" } });
  const head = ["id", "order_number", "buyer_id", "price_subtotal", "price_shipping", "price_total", "payment_method", "payment_status", "status", "created_at"];
  const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const csv = [head.join(";"), ...orders.map((o) => head.map((h) => esc((o as Record<string, unknown>)[h] instanceof Date ? ((o as Record<string, unknown>)[h] as Date).toISOString() : (o as Record<string, unknown>)[h])).join(";"))].join("\n");
  return new Response("﻿" + csv, { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": "attachment; filename=pedidos.csv" } });
}
