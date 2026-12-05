import { ITEM_STATUS, PAYMENT_STATUS } from "@/lib/format";

const TONE: Record<string, string> = {
  awaiting_payment: "bg-amber-50 text-amber-700 ring-amber-200",
  pending: "bg-amber-50 text-amber-700 ring-amber-200",
  payment_received: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  completed: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  order_processing: "bg-sky-50 text-sky-700 ring-sky-200",
  shipped: "bg-indigo-50 text-indigo-700 ring-indigo-200",
  failed: "bg-rose-50 text-rose-700 ring-rose-200",
  cancelled: "bg-rose-50 text-rose-700 ring-rose-200",
  refunded: "bg-slate-100 text-slate-600 ring-slate-200",
  refund_approved: "bg-slate-100 text-slate-600 ring-slate-200",
};

const DOT: Record<string, string> = {
  amber: "bg-amber-500", emerald: "bg-emerald-500", sky: "bg-sky-500", indigo: "bg-indigo-500", rose: "bg-rose-500", slate: "bg-slate-400",
};

/** Selo colorido para status de pagamento/pedido, já traduzido. */
export function StatusBadge({ status, label }: { status: string | null | undefined; label?: string }) {
  const s = status ?? "";
  const tone = TONE[s] ?? "bg-slate-100 text-slate-600 ring-slate-200";
  const dot = DOT[tone.match(/bg-(\w+)-/)?.[1] ?? "slate"] ?? DOT.slate;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11.5px] font-semibold ring-1 ring-inset ${tone}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label ?? PAYMENT_STATUS[s] ?? ITEM_STATUS[s] ?? (s || "—")}
    </span>
  );
}
