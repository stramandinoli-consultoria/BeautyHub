import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR } from "@/lib/format";
import { decideRefund } from "@/app/actions/seller";

export default async function Reembolsos() {
  const { shop } = await requireSeller();
  const reqs = await db.refundRequest.findMany({ where: { orderItem: { shopId: shop.id } }, include: { orderItem: { include: { order: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Solicitações de reembolso</h1>
      <table className="table"><thead><tr><th>Pedido</th><th>Produto</th><th>Total</th><th>Motivo</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>{reqs.map((r) => (
          <tr key={r.id}><td>#{r.orderItem.order.number}</td><td>{r.orderItem.title}</td><td>{brl(r.orderItem.total)}</td><td>{r.reason}</td><td>{r.status}</td><td>{dateBR(r.createdAt)}</td>
            <td>{r.status === "PENDING" && ["approve", "reject"].map((d) => (
              <form key={d} action={decideRefund} className="inline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value={d} /><button className={d === "approve" ? "btn btn-sm mr-1" : "btn-gray"}>{d === "approve" ? "Aprovar" : "Recusar"}</button></form>
            ))}</td></tr>
        ))}</tbody></table>
    </>
  );
}
