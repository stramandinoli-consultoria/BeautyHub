export function brl(value: unknown) {
  const n = typeof value === "number" ? value : Number(value ?? 0);
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dateBR(d: Date | string) {
  return new Date(d).toLocaleDateString("pt-BR");
}

export function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export function productUrl(p: { slug: string; id: number }) {
  return `/${p.slug}-${p.id}`;
}

export function discountPercent(price: unknown, discounted: unknown) {
  const p = Number(price), d = Number(discounted);
  if (!d || d >= p) return 0;
  return Math.round((1 - d / p) * 100);
}

export function effectivePrice(p: { price: unknown; priceDiscounted: unknown }) {
  const d = Number(p.priceDiscounted);
  return d && d < Number(p.price) ? d : Number(p.price);
}

export const ORDER_STATUS: Record<string, string> = {
  PENDING_PAYMENT: "Aguardando pagamento",
  PROCESSING: "Em processamento",
  SHIPPED: "Enviado",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  REFUNDED: "Reembolsado",
};
export const ITEM_STATUS: Record<string, string> = {
  AWAITING_PAYMENT: "Aguardando pagamento",
  PROCESSING: "Em processamento",
  SHIPPED: "Enviado",
  DELIVERED: "Entregue",
  COMPLETED: "Concluído",
  CANCELLED: "Cancelado",
  REFUND_REQUESTED: "Reembolso solicitado",
  REFUNDED: "Reembolsado",
};
export const PAYMENT_STATUS: Record<string, string> = {
  PENDING: "Pendente",
  PAID: "Pago",
  FAILED: "Falhou",
  REFUNDED: "Reembolsado",
};
export const PRODUCT_STATUS: Record<string, string> = {
  DRAFT: "Rascunho",
  PENDING: "Pendente",
  ACTIVE: "Ativo",
  REJECTED: "Rejeitado",
  DELETED: "Excluído",
};

/** Converte as opções salvas ({"Cor":"Rosa"}) em texto legível. */
export function formatOptions(options: string | null | undefined) {
  if (!options) return "";
  try {
    return Object.entries(JSON.parse(options) as Record<string, string>).map(([k, v]) => `${k}: ${v}`).join(", ");
  } catch {
    return options;
  }
}
