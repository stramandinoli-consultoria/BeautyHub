import "server-only";
import { db } from "@/lib/db";

/**
 * Cliente da API v3 do Asaas.
 * Configuração: linha "asaas" da tabela payment_gateways (como no painel original),
 * com variáveis de ambiente tendo prioridade:
 *   ASAAS_API_KEY, ASAAS_ENV (sandbox|production), ASAAS_BASE_URL (opcional, para testes), ASAAS_WEBHOOK_TOKEN
 */
export async function asaasConfig() {
  const gw = await db.payment_gateways.findFirst({ where: { name_key: "asaas" } });
  const environment = (process.env.ASAAS_ENV ?? gw?.environment ?? "sandbox") === "production" ? "production" : "sandbox";
  const baseUrl = process.env.ASAAS_BASE_URL ?? (environment === "production" ? "https://api.asaas.com/v3" : "https://api-sandbox.asaas.com/v3");
  return {
    enabled: !!gw?.status,
    environment,
    baseUrl,
    apiKey: process.env.ASAAS_API_KEY ?? gw?.secret_key ?? "",
    webhookToken: process.env.ASAAS_WEBHOOK_TOKEN ?? gw?.other_key ?? "",
    /** Dias até repassar ao lojista quando o dinheiro fica na conta principal (asaas_payout_days). */
    payoutDays: gw?.asaas_payout_days ?? 15,
    /** Dias de custódia; > 0 faz o marketplace receber tudo e repassar depois (repasse "principal"). */
    escrowDays: gw?.asaas_escrow_days ?? 0,
    escrowFeePayer: gw?.asaas_escrow_fee_payer ?? 1,
    pixDiscount: Number(gw?.pix_discount ?? 0),
    transactionFee: Number(gw?.transaction_fee ?? 0),
    logos: gw?.logos ?? "visa,mastercard",
  };
}

export class AsaasError extends Error {
  constructor(public status: number, public body: unknown) {
    super(`Asaas ${status}: ${JSON.stringify(body)}`);
  }
}

export async function asaas<T = Record<string, unknown>>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  const cfg = await asaasConfig();
  if (!cfg.apiKey) throw new AsaasError(0, { errors: [{ description: "Chave de API do Asaas não configurada." }] });
  const res = await fetch(`${cfg.baseUrl}${path}`, {
    method,
    headers: { "Content-Type": "application/json", access_token: cfg.apiKey, "User-Agent": "BeautyHub/1.0" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new AsaasError(res.status, json);
  return json as T;
}

export function asaasErrorMessage(e: unknown) {
  if (e instanceof AsaasError) {
    const errs = (e.body as { errors?: { description: string }[] })?.errors;
    return errs?.map((x) => x.description).join(" ") || `Erro ${e.status} no Asaas.`;
  }
  return "Não foi possível falar com o Asaas agora.";
}

export type AsaasPayment = {
  id: string;
  status: string;
  value: number;
  netValue?: number;
  billingType: string;
  invoiceUrl?: string;
  bankSlipUrl?: string;
  externalReference?: string;
};

/** Cria (ou reaproveita pelo cpfCnpj) o cliente do comprador no Asaas. */
export async function ensureCustomer(c: { name: string; email: string; cpfCnpj: string; mobilePhone?: string | null; externalReference: string }) {
  const doc = c.cpfCnpj.replace(/\D/g, "");
  const found = await asaas<{ data: { id: string }[] }>("GET", `/customers?cpfCnpj=${doc}`);
  if (found.data?.[0]) return found.data[0].id;
  const created = await asaas<{ id: string }>("POST", "/customers", {
    name: c.name, email: c.email, cpfCnpj: doc, mobilePhone: c.mobilePhone?.replace(/\D/g, "") || undefined,
    externalReference: c.externalReference, notificationDisabled: false,
  });
  return created.id;
}

export function dueDate(days = 2) {
  const d = new Date(Date.now() + days * 864e5);
  return d.toISOString().slice(0, 10);
}

export const BILLING_TYPES = {
  pix: { asaas: "PIX", label: "PIX" },
  boleto: { asaas: "BOLETO", label: "Boleto" },
  cartao: { asaas: "CREDIT_CARD", label: "Cartão de crédito" },
} as const;
export type BillingKey = keyof typeof BILLING_TYPES;
