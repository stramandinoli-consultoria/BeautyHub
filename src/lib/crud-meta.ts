import "server-only";
import { cache } from "react";
import { db } from "@/lib/db";

export type Column = { name: string; type: string; udt: string; nullable: boolean; maxLen: number | null; enumValues?: string[] };

/** Estrutura real das tabelas (information_schema), usada pelas telas genéricas do painel. */
export const tableColumns = cache(async (table: string): Promise<Column[]> => {
  const rows = await db.$queryRaw<{ column_name: string; data_type: string; udt_name: string; is_nullable: string; character_maximum_length: number | null }[]>`
    SELECT column_name, data_type, udt_name, is_nullable, character_maximum_length FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = ${table} ORDER BY ordinal_position`;
  const enums = await db.$queryRaw<{ typname: string; enumlabel: string }[]>`
    SELECT t.typname, e.enumlabel FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid ORDER BY e.enumsortorder`;
  return rows.map((r) => ({
    name: r.column_name, type: r.data_type, udt: r.udt_name, nullable: r.is_nullable === "YES", maxLen: r.character_maximum_length,
    enumValues: r.data_type === "USER-DEFINED" ? enums.filter((e) => e.typname === r.udt_name).map((e) => e.enumlabel) : undefined,
  }));
});

export const primaryKey = cache(async (table: string) => {
  const rows = await db.$queryRaw<{ column_name: string }[]>`
    SELECT k.column_name FROM information_schema.table_constraints c
    JOIN information_schema.key_column_usage k ON k.constraint_name = c.constraint_name AND k.table_name = c.table_name
    WHERE c.table_schema = 'public' AND c.table_name = ${table} AND c.constraint_type = 'PRIMARY KEY'`;
  return rows.map((r) => r.column_name);
});

/** Rótulos em português para os nomes de coluna mais comuns. */
const LABELS: Record<string, string> = {
  id: "ID", user_id: "Usuário", seller_id: "Vendedor", buyer_id: "Comprador", product_id: "Produto", order_id: "Pedido", order_number: "Nº do pedido",
  name: "Nome", title: "Título", slug: "Slug", description: "Descrição", keywords: "Palavras-chave", status: "Status", created_at: "Data", updated_at: "Atualizado", last_seen: "Último acesso",
  email: "E-mail", username: "Usuário", first_name: "Nome", last_name: "Sobrenome", phone_number: "Telefone", amount: "Valor", currency: "Moeda",
  payment_method: "Forma de pagamento", payment_status: "Status do pagamento", payment_amount: "Valor pago", payment_id: "ID do pagamento", ip_address: "IP",
  coupon_code: "Código", discount_rate: "Desconto (%)", coupon_count: "Quantidade de cupons", minimum_order_amount: "Valor mínimo do pedido", expiry_date: "Validade",
  usage_type: "Tipo de uso", is_public: "Público", category_id: "Categoria", lang_id: "Idioma", message: "Mensagem", comment: "Comentário", rating: "Nota",
  review: "Avaliação", subject: "Assunto", content: "Conteúdo", summary: "Resumo", image: "Imagem", link: "Link", visibility: "Visível", price: "Preço",
  role_id: "Função", balance: "Saldo", banned: "Banido", number_of_sales: "Nº de vendas", is_active_shop_request: "Pediu abertura de loja",
  commission_rate: "Comissão (%)", vat_rate: "Imposto (%)", earned_amount: "Valor ganho", sale_amount: "Valor da venda", commission: "Comissão",
  shipping_cost: "Frete", order_status: "Status do item", product_title: "Produto", product_quantity: "Qtd.", product_total_price: "Total",
  page_content: "Conteúdo da página", page_order: "Ordem", location: "Local", item_order: "Ordem", category_order: "Ordem", environment: "Ambiente",
  wallet_id: "Carteira (walletId)", account_id: "Conta Asaas", due_at: "Vencimento", transfer_id: "Transferência", last_error: "Último erro",
  deposit_amount: "Valor do depósito", plan_title: "Plano", number_of_days: "Dias", number_of_ads: "Nº de anúncios", is_free: "Gratuito", country_id: "País", state_id: "Estado",
};
export function label(col: string) {
  return LABELS[col] ?? col.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
}

export const SECRET_RE = /(password|secret|token|api_key|private_key|access_key|other_key|wallet_uuid|merchant_id|client_secret|recaptcha_secret)/i;
