import { db } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { decidePayout } from "@/app/actions/admin";

export default async function Saques() {
  const payouts = await db.payout.findMany({ include: { user: { include: { shop: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Retiradas (saques)</h1>
      <p className="mb-4 text-sm text-gray-600">Faça a transferência (PIX ou banco) e depois marque como aprovado. Recusar devolve o valor ao saldo do lojista.</p>
      <table className="table card p-0"><thead><tr><th>ID</th><th>Usuário</th><th>Método</th><th>Dados</th><th>Valor</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>{payouts.map((p) => (
          <tr key={p.id}><td>{p.id}</td><td>{p.user.shop?.name ?? p.user.email}</td><td>{p.method}</td><td className="font-mono text-xs">{p.details}</td><td>{brl(p.amount)}</td><td>{p.status}</td><td>{dateBR(p.createdAt)}</td>
            <td>{p.status === "PENDING" && ["approve", "reject"].map((d) => <form key={d} action={decidePayout} className="inline"><input type="hidden" name="id" value={p.id} /><input type="hidden" name="decision" value={d} /><button className={d === "approve" ? "btn btn-sm mr-1" : "btn-gray"}>{d === "approve" ? "Pago" : "Recusar"}</button></form>)}</td></tr>
        ))}</tbody></table>
    </>
  );
}
