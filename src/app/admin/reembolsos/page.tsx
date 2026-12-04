import { db } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { decideRefundAdmin } from "@/app/actions/admin";

export default async function Reembolsos() {
  const reqs = await db.refundRequest.findMany({ include: { orderItem: { include: { order: { include: { buyer: true } }, shop: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Solicitações de reembolso</h1>
      <table className="table"><thead><tr><th>Produto</th><th>Total</th><th>Comissão</th><th>Valor ganho</th><th>Cliente</th><th>Loja</th><th>Motivo</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>{reqs.map((r) => (
          <tr key={r.id}><td>{r.orderItem.title}</td><td>{brl(r.orderItem.total)}</td><td>{Number(r.orderItem.commissionRate)}%</td><td>{brl(r.orderItem.sellerEarning)}</td>
            <td>{r.orderItem.order.buyer?.email}</td><td>{r.orderItem.shop.name}</td><td>{r.reason}</td><td>{r.status}</td><td>{dateBR(r.createdAt)}</td>
            <td>{r.status === "PENDING" && ["approve", "reject"].map((d) => <form key={d} action={decideRefundAdmin} className="inline"><input type="hidden" name="id" value={r.id} /><input type="hidden" name="decision" value={d} /><button className={d === "approve" ? "btn btn-sm mr-1" : "btn-gray"}>{d === "approve" ? "Aprovar" : "Recusar"}</button></form>)}</td></tr>
        ))}</tbody></table>
    </>
  );
}
