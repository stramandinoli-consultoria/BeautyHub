"use server";
import { revalidatePath } from "next/cache";
import { createHash } from "node:crypto";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { asaas, asaasConfig, asaasErrorMessage } from "@/lib/asaas";
import { toCents } from "@/lib/format";
import type { FormState } from "@/components/ActionForm";

export async function saveShopSettings(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const cfg = await db.general_settings.findFirst();
  const username = g("shop_name");
  if (username && username !== user.username) {
    if (!cfg?.vendors_change_shop_name) return { error: "A troca do nome da loja está desativada pelo administrador." };
    if (await db.users.findFirst({ where: { username, id: { not: user.id } } })) return { error: "Nome de loja já usado." };
  }
  await db.users.update({
    where: { id: user.id },
    data: {
      username: username || user.username, about_me: g("about_me"), vacation_mode: fd.get("vacation_mode") === "on", vacation_message: g("vacation_message"),
      cash_on_delivery: fd.get("cash_on_delivery") === "on", is_fixed_vat: fd.get("is_fixed_vat") === "on", fixed_vat_rate: Number(g("fixed_vat_rate").replace(",", ".")) || 0,
      show_rss_feeds: fd.get("show_rss_feeds") === "on",
    },
  });
  revalidatePath("/dashboard/loja");
  return { ok: "Configurações da loja salvas." };
}

/**
 * Conta Asaas do vendedor (tabela asaas_accounts):
 * - "Criar subconta": POST /accounts na conta do marketplace; o Asaas devolve id e walletId.
 * - "Já tenho conta Asaas": informa o walletId da própria conta.
 */
export async function createAsaasAccount(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const cfg = await asaasConfig();
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const cpfCnpj = g("cpfCnpj").replace(/\D/g, "");
  if (cpfCnpj.length !== 11 && cpfCnpj.length !== 14) return { error: "CPF ou CNPJ inválido." };
  const document_hash = createHash("sha256").update(cpfCnpj).digest("hex");
  const existing = await db.asaas_accounts.findUnique({ where: { user_id_environment: { user_id: user.id, environment: cfg.environment } } });
  if (existing?.wallet_id) return { error: "Sua loja já tem carteira Asaas." };
  await db.asaas_accounts.upsert({
    where: { user_id_environment: { user_id: user.id, environment: cfg.environment } },
    create: { user_id: user.id, environment: cfg.environment, document_hash, creation_started: 1 },
    update: { document_hash, creation_started: 1 },
  });
  try {
    const acc = await asaas<{ id: string; walletId: string }>("POST", "/accounts", {
      name: g("name"), email: g("email"), cpfCnpj, birthDate: g("birthDate") || undefined, companyType: cpfCnpj.length === 14 ? g("companyType") || "LIMITED" : undefined,
      mobilePhone: g("mobilePhone").replace(/\D/g, ""), incomeValue: Number(g("incomeValue").replace(/\./g, "").replace(",", ".")) || 5000,
      address: g("address"), addressNumber: g("addressNumber"), province: g("province"), postalCode: g("postalCode").replace(/\D/g, ""),
    });
    await db.asaas_accounts.update({ where: { user_id_environment: { user_id: user.id, environment: cfg.environment } }, data: { account_id: acc.id, wallet_id: acc.walletId, creation_started: 0 } });
  } catch (e) {
    await db.asaas_accounts.update({ where: { user_id_environment: { user_id: user.id, environment: cfg.environment } }, data: { creation_started: 0 } });
    return { error: asaasErrorMessage(e) };
  }
  revalidatePath("/dashboard/asaas");
  return { ok: "Subconta criada! Você receberá o e-mail do Asaas para definir a senha e enviar documentos." };
}

export async function linkAsaasWallet(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const cfg = await asaasConfig();
  const wallet = String(fd.get("wallet_id") ?? "").trim();
  if (!/^[0-9a-f-]{36}$/i.test(wallet)) return { error: "walletId inválido (formato UUID)." };
  const doc = String(fd.get("cpfCnpj") ?? "").replace(/\D/g, "");
  await db.asaas_accounts.upsert({
    where: { user_id_environment: { user_id: user.id, environment: cfg.environment } },
    create: { user_id: user.id, environment: cfg.environment, document_hash: createHash("sha256").update(doc || String(user.id)).digest("hex"), wallet_id: wallet, creation_started: 0 },
    update: { wallet_id: wallet },
  });
  revalidatePath("/dashboard/asaas");
  return { ok: "Carteira vinculada." };
}

/** Pedido de saque do saldo (para vendas fora do Asaas), com as contas de saque do vendedor. */
export async function requestPayout(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const ps = await db.payment_settings.findFirst();
  const method = String(fd.get("payout_method") ?? "");
  const amount = toCents(String(fd.get("amount") ?? "")) ?? BigInt(0);
  const min: Record<string, bigint | null | undefined> = { paypal: ps?.min_payout_paypal, iban: ps?.min_payout_iban, swift: ps?.min_payout_swift, bitcoin: ps?.min_payout_bitcoin, pix: ps?.min_payout_iban };
  if (amount <= BigInt(0) || amount > (user.balance ?? BigInt(0))) return { error: "Valor maior que o saldo disponível." };
  if (min[method] && amount < (min[method] ?? BigInt(0))) return { error: "Valor abaixo do mínimo para saque." };
  await db.$transaction([
    db.payouts.create({ data: { user_id: user.id, payout_method: method, amount, currency: "BRL", status: false } }),
    db.users.update({ where: { id: user.id }, data: { balance: { decrement: amount } } }),
  ]);
  revalidatePath("/dashboard/saques");
  return { ok: "Pedido de saque enviado." };
}

export async function savePayoutAccount(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const g = (k: string) => String(fd.get(k) ?? "").trim() || null;
  const data = { payout_paypal_email: g("payout_paypal_email"), iban_full_name: g("iban_full_name"), iban_bank_name: g("iban_bank_name"), iban_number: g("iban_number"), iban_country_id: "30" };
  const acc = await db.users_payout_accounts.findFirst({ where: { user_id: user.id } });
  if (acc) await db.users_payout_accounts.update({ where: { id: acc.id }, data });
  else await db.users_payout_accounts.create({ data: { ...data, user_id: user.id } });
  return { ok: "Dados de recebimento salvos." };
}
