import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { runDueAsaasPayouts, releaseStock } from "@/lib/orders";
import { processEmailQueue } from "@/lib/mail";
import { syncStock } from "@/lib/erp";

/**
 * Tarefa agendada (cron), equivalente aos background_jobs do original:
 * 1) executa os repasses vencidos aos lojistas (asaas_payouts);
 * 2) libera o estoque de pedidos não pagos cuja reserva expirou;
 * 3) envia os e-mails da fila (email_queue);
 * 4) sincroniza o estoque dos vendedores com ERP conectado (no máximo 1x por hora).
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
  const emails = await processEmailQueue(50);
  const erp: Record<number, unknown> = {};
  const job = await db.background_jobs.findUnique({ where: { name: "erp_stock_sync" } });
  if (!job || job.next_run <= now) {
    for (const s of await db.erp_settings.findMany({ where: { refresh_token: { not: null } } }))
      if (s.user_id) erp[s.user_id] = await syncStock(s.user_id).catch((e) => ({ error: String(e?.message ?? e) }));
    await db.background_jobs.upsert({ where: { name: "erp_stock_sync" }, create: { name: "erp_stock_sync", next_run: now + BigInt(3600) }, update: { next_run: now + BigInt(3600) } });
  }
  return NextResponse.json({ payouts, expiredReservations: expired.length, emails, erp });
}
