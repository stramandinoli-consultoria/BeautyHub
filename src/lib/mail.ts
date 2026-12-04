import "server-only";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";
import { unserialize } from "@/lib/php";
import { SITE_NAME } from "@/lib/settings";

/**
 * E-mails no mesmo esquema do original: tudo entra na fila email_queue e a tarefa agendada envia,
 * pelo serviço escolhido em Admin > Configurações de e-mail (SMTP ou Mailjet).
 * MAIL_TRANSPORT=log (variável de ambiente) só registra no console, para testes.
 */
export type MailType =
  | "new_order" | "new_order_seller" | "payment_received" | "order_shipped" | "reset_password" | "shop_approved" | "shop_rejected"
  | "new_message" | "contact_messages" | "shop_opening_request" | "new_product" | "support_system" | "bidding_system" | "welcome";

const esc = (s: unknown) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function layout(title: string, body: string) {
  const site = process.env.SITE_URL ?? "";
  return `<!doctype html><html><body style="margin:0;background:#f5f5f5;font-family:Arial,sans-serif;color:#1f1a1c">
<table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table width="600" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:8px;overflow:hidden">
<tr><td style="background:#b0175b;color:#fff;padding:18px 24px;font-size:22px;font-weight:bold">${esc(SITE_NAME)}</td></tr>
<tr><td style="padding:24px"><h2 style="margin-top:0">${esc(title)}</h2>${body}</td></tr>
<tr><td style="padding:16px 24px;font-size:12px;color:#888;border-top:1px solid #eee"><a href="${site}" style="color:#b0175b">${esc(SITE_NAME)}</a></td></tr>
</table></td></tr></table></body></html>`;
}

export function button(href: string, label: string) {
  return `<p><a href="${href}" style="display:inline-block;background:#b0175b;color:#fff;padding:10px 18px;border-radius:6px;text-decoration:none">${esc(label)}</a></p>`;
}

export { esc };

/** Coloca o e-mail na fila (prioridade 1 = envia primeiro). */
export async function queueEmail(type: MailType, to: string | null | undefined, subject: string, html: string, priority = 2) {
  if (!to || !/^\S+@\S+\.\S+$/.test(to)) return;
  await db.email_queue.create({
    data: { email_type: type, email_address: to, email_subject: subject.slice(0, 250), email_data: html, email_priority: priority, template_path: type, attempts: 0, available_at: BigInt(0) },
  });
}

/** Avisos para o administrador, conforme as opções marcadas em "Configurações de e-mail". */
export async function notifyAdmin(type: "new_product" | "new_order" | "order_shipped" | "contact_messages" | "shop_opening_request" | "bidding_system" | "support_system", subject: string, html: string) {
  const g = await db.general_settings.findFirst();
  const opts = (unserialize(g?.email_options) ?? {}) as Record<string, number>;
  if (!opts[type]) return;
  await queueEmail(type, g?.mail_options_account || g?.mail_reply_to || g?.mail_username, subject, layout(subject, html));
}

async function transport() {
  const g = await db.general_settings.findFirst();
  if (!g) throw new Error("Configurações gerais ausentes");
  const from = `"${(g.mail_title || SITE_NAME).replace(/"/g, "")}" <${g.mail_service === "mailjet" ? g.mailjet_email_address : g.mail_username}>`;
  const replyTo = g.mail_reply_to || undefined;
  if (process.env.MAIL_TRANSPORT === "log") {
    return { from, send: async (to: string, subject: string, html: string) => console.log(`[e-mail] para ${to}: ${subject} (${html.length} bytes)`) };
  }
  if (g.mail_service === "mailjet") {
    const auth = Buffer.from(`${g.mailjet_api_key}:${g.mailjet_secret_key}`).toString("base64");
    return {
      from,
      send: async (to: string, subject: string, html: string) => {
        const r = await fetch(process.env.MAILJET_BASE_URL ?? "https://api.mailjet.com/v3.1/send", {
          method: "POST", headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
          body: JSON.stringify({ Messages: [{ From: { Email: g.mailjet_email_address, Name: g.mail_title || SITE_NAME }, To: [{ Email: to }], Subject: subject, HTMLPart: html, ...(replyTo ? { ReplyTo: { Email: replyTo } } : {}) }] }),
        });
        if (!r.ok) throw new Error(`Mailjet ${r.status}`);
      },
    };
  }
  const port = Number(g.mail_port) || 587;
  const t = nodemailer.createTransport({
    host: g.mail_host ?? "", port, secure: g.mail_encryption === "ssl" || port === 465,
    auth: g.mail_username ? { user: g.mail_username, pass: g.mail_password ?? "" } : undefined,
    tls: g.mail_encryption === "none" ? { rejectUnauthorized: false } : undefined,
    ignoreTLS: g.mail_encryption === "none",
  });
  return { from, send: async (to: string, subject: string, html: string) => { await t.sendMail({ from, to, subject, html, replyTo }); } };
}

/** Envia até `limit` e-mails da fila. Falhas são tentadas de novo (até 5 vezes, com espera crescente). */
export async function processEmailQueue(limit = 50) {
  const now = BigInt(Math.floor(Date.now() / 1000));
  const items = await db.email_queue.findMany({ where: { available_at: { lte: now }, attempts: { lt: 5 } }, orderBy: [{ email_priority: "asc" }, { id: "asc" }], take: limit });
  if (!items.length) return { sent: 0, failed: 0 };
  const t = await transport();
  let sent = 0, failed = 0;
  for (const m of items) {
    try {
      await t.send(m.email_address!, m.email_subject ?? "", m.email_data ?? "");
      await db.email_queue.delete({ where: { id: m.id } });
      sent++;
    } catch (e) {
      const attempts = (m.attempts ?? 0) + 1;
      await db.email_queue.update({ where: { id: m.id }, data: { attempts, available_at: now + BigInt(60 * 2 ** attempts), last_error: String((e as Error).message).slice(0, 30) } });
      failed++;
    }
  }
  return { sent, failed };
}
