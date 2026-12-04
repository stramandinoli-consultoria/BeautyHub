/** Valores monetários são guardados em centavos (BigInt), como no banco original. */
export function brl(cents: unknown) {
  const n = Number(cents ?? 0) / 100;
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

/** "59,90" | "59.90" -> 5990 centavos */
export function toCents(v: FormDataEntryValue | string | null | undefined): bigint | null {
  const s = String(v ?? "").trim().replace(/\./g, (m, i, str) => (str.includes(",") ? "" : m)).replace(",", ".");
  if (!s) return null;
  const n = Number(s);
  return Number.isFinite(n) ? BigInt(Math.round(n * 100)) : null;
}

export function centsToInput(c: unknown) {
  if (c === null || c === undefined) return "";
  return (Number(c) / 100).toFixed(2).replace(".", ",");
}

export function dateBR(d: Date | string | null | undefined) {
  return d ? new Date(d).toLocaleDateString("pt-BR") : "-";
}
export function dateTimeBR(d: Date | string | null | undefined) {
  return d ? new Date(d).toLocaleString("pt-BR") : "-";
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function discountPercent(price: unknown, discounted: unknown) {
  const p = Number(price ?? 0), d = Number(discounted ?? 0);
  if (!d || !p || d >= p) return 0;
  return Math.round((1 - d / p) * 100);
}

export function effectivePrice(p: { price: unknown; price_discounted: unknown }) {
  const d = Number(p.price_discounted ?? 0);
  const price = Number(p.price ?? 0);
  return d && d < price ? d : price;
}

/** Status de item de pedido (order_products.order_status), iguais aos do sistema original. */
export const ITEM_STATUS: Record<string, string> = {
  awaiting_payment: "Aguardando pagamento",
  payment_received: "Pagamento recebido",
  order_processing: "Em processamento",
  shipped: "Enviado",
  completed: "Concluído",
  cancelled: "Cancelado",
  refund_approved: "Reembolso aprovado",
};

export const PAYMENT_STATUS: Record<string, string> = {
  awaiting_payment: "Aguardando pagamento",
  payment_received: "Pagamento recebido",
  pending: "Pendente",
  failed: "Falhou",
  refunded: "Reembolsado",
  cancelled: "Cancelado",
};

/** orders.status: false = em andamento, true = concluído (cancelamento via itens). */
export function orderStatusLabel(o: { status: boolean; payment_status: string | null }, itemStatuses: string[] = []) {
  if (itemStatuses.length && itemStatuses.every((s) => s === "cancelled")) return "Cancelado";
  if (o.status) return "Concluído";
  return PAYMENT_STATUS[o.payment_status ?? ""] ?? "Em andamento";
}

/** Formata "variation_option_ids" já resolvidos em texto. */
export function joinOptions(opts: string[]) {
  return opts.filter(Boolean).join(", ");
}

export const UF: Record<string, string> = {
  Acre: "AC", Alagoas: "AL", "Amapá": "AP", Amazonas: "AM", Bahia: "BA", "Ceará": "CE", "Distrito Federal": "DF", "Espírito Santo": "ES", "Goiás": "GO",
  "Maranhão": "MA", "Mato Grosso": "MT", "Mato Grosso do Sul": "MS", "Minas Gerais": "MG", "Paraná": "PR", "Paraíba": "PB", "Pará": "PA", Pernambuco: "PE",
  "Piauí": "PI", "Rio Grande do Norte": "RN", "Rio Grande do Sul": "RS", "Rio de Janeiro": "RJ", "Rondônia": "RO", Roraima: "RR", "Santa Catarina": "SC",
  Sergipe: "SE", "São Paulo": "SP", Tocantins: "TO",
};
