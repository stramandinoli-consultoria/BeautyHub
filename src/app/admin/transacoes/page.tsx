import { db } from "@/lib/db";
import { brl, dateBR, PAYMENT_STATUS } from "@/lib/format";

export default async function Transacoes() {
  const tx = await db.transaction.findMany({ include: { order: { include: { buyer: true } } }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Transações</h1>
      <table className="table"><thead><tr><th>ID</th><th>Pedido</th><th>Forma</th><th>ID pagamento</th><th>Usuário</th><th>Valor</th><th>Status</th><th>Data</th></tr></thead>
        <tbody>{tx.map((t) => <tr key={t.id}><td>{t.id}</td><td>#{t.order.number}</td><td>{t.method}</td><td>{t.gatewayId}</td><td>{t.order.buyer?.email}</td><td>{brl(t.amount)}</td><td>{PAYMENT_STATUS[t.status]}</td><td>{dateBR(t.createdAt)}</td></tr>)}</tbody></table>
    </>
  );
}
