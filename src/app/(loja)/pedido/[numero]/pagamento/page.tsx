import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { asaas, type AsaasPayment } from "@/lib/asaas";
import { brl } from "@/lib/format";
import { ActionForm, type FormState } from "@/components/ActionForm";
import { retryCharge } from "@/app/actions/checkout";
import { saveUpload } from "@/lib/upload";

export const metadata = { title: "Pagamento" };
export const dynamic = "force-dynamic";

async function sendReceipt(_: FormState, fd: FormData): Promise<FormState> {
  "use server";
  const user = await requireUser("/pedidos");
  const order = await db.orders.findFirst({ where: { order_number: BigInt(String(fd.get("order_number"))), buyer_id: user.id } });
  if (!order) return { error: "Pedido não encontrado." };
  const f = fd.get("receipt");
  let receipt_path: string | null = null;
  try { if (f instanceof File && f.size) receipt_path = await saveUpload(f, "receipts"); } catch (e) { return { error: (e as Error).message }; }
  await db.bank_transfers.create({ data: { report_type: "order", report_item_id: order.id, order_number: order.order_number, payment_note: String(fd.get("payment_note") ?? ""), receipt_path, user_id: user.id, status: "pending" } });
  return { ok: "Comprovante enviado. O pagamento será confirmado pela equipe." };
}

export default async function Pagamento({ params, searchParams }: PageProps<"/pedido/[numero]/pagamento">) {
  const user = await requireUser("/pedidos");
  const { numero } = await params;
  const sp = await searchParams;
  const order = await db.orders.findFirst({ where: { order_number: BigInt(numero), buyer_id: user.id } });
  if (!order) notFound();
  const ap = await db.asaas_payments.findUnique({ where: { order_id: order.id } });
  let payment: AsaasPayment | null = null;
  let pix: { encodedImage: string; payload: string } | null = null;
  let fetchError = "";
  if (ap?.payment_id && order.payment_status === "awaiting_payment") {
    try {
      payment = await asaas<AsaasPayment>("GET", `/payments/${ap.payment_id}`);
      if (payment.billingType === "PIX") pix = await asaas("GET", `/payments/${ap.payment_id}/pixQrCode`);
    } catch {
      fetchError = "Não foi possível consultar a cobrança agora. Atualize a página em instantes.";
    }
  }
  const ps = await db.payment_settings.findFirst();
  const paid = order.payment_status === "payment_received";
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">Pedido nº {String(order.order_number)}</h1>
      <p className="mb-6 text-sm text-gray-600">Total: <b>{brl(order.price_total)}</b> · Forma de pagamento: {order.payment_method}</p>
      {paid ? (
        <p className="card bg-green-50 text-green-800" data-testid="payment-ok">Pagamento confirmado! Acompanhe em <Link href={`/pedidos/${numero}`} className="underline">Meus pedidos</Link>.</p>
      ) : (
        <div className="card space-y-4" data-testid="payment-box">
          {typeof sp.erro === "string" && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
          {fetchError && <p className="rounded bg-yellow-50 p-2 text-sm">{fetchError}</p>}
          {pix && (
            <div className="text-center">
              <p className="mb-2 font-semibold">Pague com PIX</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`data:image/png;base64,${pix.encodedImage}`} alt="QR Code PIX" className="mx-auto h-56 w-56" />
              <p className="mt-2 text-xs text-gray-500">PIX copia e cola:</p>
              <textarea readOnly value={pix.payload} className="input text-xs" rows={3} data-testid="pix-payload" />
              <p className="mt-1 text-sm">Valor: {brl(Math.round((payment?.value ?? 0) * 100))}</p>
            </div>
          )}
          {payment?.billingType === "BOLETO" && <a href={payment.bankSlipUrl ?? payment.invoiceUrl} target="_blank" className="btn w-full">Abrir boleto</a>}
          {payment?.billingType === "CREDIT_CARD" && <a href={payment.invoiceUrl} target="_blank" className="btn w-full">Pagar com cartão (ambiente seguro Asaas)</a>}
          {order.payment_method === "Bank Transfer" && (
            <>
              <div className="prose-content text-sm" dangerouslySetInnerHTML={{ __html: ps?.bank_transfer_accounts ?? "" }} />
              <ActionForm action={sendReceipt} submit="Enviar comprovante">
                <input type="hidden" name="order_number" value={numero} />
                <textarea name="payment_note" className="input" rows={2} placeholder="Observação" />
                <input type="file" name="receipt" className="text-sm" />
              </ActionForm>
            </>
          )}
          {order.payment_method === "Cash On Delivery" && <p className="text-sm">Você paga na entrega. O vendedor já foi avisado do pedido.</p>}
          {(order.payment_method ?? "").startsWith("Asaas") && (
            <details className="text-sm">
              <summary className="cursor-pointer text-brand">Gerar nova cobrança / trocar forma de pagamento</summary>
              <ActionForm action={retryCharge} submit="Gerar cobrança" className="mt-2 flex gap-2" buttonClass="btn-gray">
                <input type="hidden" name="order_number" value={numero} />
                <select name="billing" className="select"><option value="pix">PIX</option><option value="boleto">Boleto</option><option value="cartao">Cartão de crédito</option></select>
              </ActionForm>
            </details>
          )}
          <p className="text-xs text-gray-500">A confirmação do pagamento chega automaticamente pelo Asaas. Esta página mostra o status atual.</p>
        </div>
      )}
    </div>
  );
}
