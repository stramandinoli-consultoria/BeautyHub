import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTimeBR } from "@/lib/format";
import { refundMessage } from "@/app/actions/account";

const STATUS = ["Pendente", "Aprovado", "Recusado"];

export default async function Reembolso({ params }: PageProps<"/reembolsos/[id]">) {
  const user = await requireUser("/reembolsos");
  const r = await db.refund_requests.findFirst({ where: { id: Number((await params).id), buyer_id: user.id }, include: { messages: { orderBy: { id: "asc" } } } });
  if (!r) notFound();
  const item = await db.order_products.findUnique({ where: { id: Number(r.order_product_id) } });
  return (
    <div className="card">
      <h1 className="text-xl font-bold">Reembolso — pedido #{String(r.order_number)}</h1>
      <p className="mb-4 text-sm text-gray-500">{item?.product_title} · {STATUS[r.status ?? 0]}</p>
      {r.messages.map((m) => <div key={m.id} className={`mb-2 rounded p-3 text-sm ${m.is_buyer ? "bg-brand-light" : "bg-gray-100"}`}><b>{m.is_buyer ? "Você" : "Vendedor"}</b> · {dateTimeBR(m.created_at)}<p>{m.message}</p></div>)}
      {!r.is_completed && <form action={refundMessage} className="mt-3 flex gap-2"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="back" value={`/reembolsos/${r.id}`} /><textarea name="message" className="input" rows={2} required /><button className="btn">Enviar</button></form>}
    </div>
  );
}
