import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runDueAsaasPayouts, releaseStock } from "@/lib/orders";

/**
 * Tarefa agendada (cron), equivalente aos background_jobs do original:
 * 1) executa os repasses vencidos aos lojistas (asaas_payouts);
 * 2) libera o estoque de pedidos não pagos cuja reserva expirou.
 * Chame com o cabeçalho Authorization: Bearer <CRON_SECRET>.
 */
export async function POST(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`)
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const payouts = await runDueAsaasPayouts();
  const now = BigInt(Math.floor(Date.now() / 1000));
  const expired = await db.orders.findMany({ where: { stock_reservation_state: "reserved", payment_status: "awaiting_payment", stock_reserved_until: { lt: now } }, take: 100 });
  for (const o of expired) await releaseStock(o.id, "expired");
  await db.background_jobs.upsert({ where: { name: "asaas_payouts" }, create: { name: "asaas_payouts", next_run: now + BigInt(3600) }, update: { next_run: now + BigInt(3600) } });
  return NextResponse.json({ payouts, expiredReservations: expired.length });
}
