import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { dateBR, dateTimeBR } from "@/lib/format";
import { refundMessage } from "@/app/actions/account";
import { sellerRefundDecision } from "@/app/actions/orders";

const STATUS = ["Pendente", "Aprovado", "Recusado"];

export default async function SellerRefunds() {
  const user = await requireSeller();
  const list = await db.refund_requests.findMany({ where: { seller_id: user.id }, include: { messages: { orderBy: { id: "asc" } } }, orderBy: { id: "desc" } });
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">Reembolsos</h1>
      {!list.length && <p className="card text-gray-500">Nenhum pedido de reembolso.</p>}
      {list.map((r) => (
        <div key={r.id} className="card text-sm">
          <div className="flex justify-between"><b>Pedido #{String(r.order_number)} · item {String(r.order_product_id)}</b><span>{STATUS[r.status ?? 0]} · {dateBR(r.created_at)}</span></div>
          {r.messages.map((m) => <p key={m.id} className={`mt-2 rounded p-2 ${m.is_buyer ? "bg-gray-100" : "bg-brand-light"}`}><b>{m.is_buyer ? "Cliente" : "Você"}</b> · {dateTimeBR(m.created_at)}<br />{m.message}</p>)}
          {r.status === 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              <form action={refundMessage} className="flex flex-1 gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value="/dashboard/reembolsos" /><input name="message" className="input" placeholder="Responder" /><button className="btn-gray">Enviar</button></form>
              <form action={sellerRefundDecision}><input type="hidden" name="id" value={r.id} /><input type="hidden" name="approve" value="1" /><button className="btn btn-sm">Aprovar reembolso</button></form>
              <form action={sellerRefundDecision}><input type="hidden" name="id" value={r.id} /><button className="btn-danger">Recusar</button></form>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
