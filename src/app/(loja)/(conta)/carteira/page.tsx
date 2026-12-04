import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, dateBR } from "@/lib/format";
import { requestPayout } from "@/app/actions/account";

export const metadata = { title: "Carteira" };

export default async function Carteira({ searchParams }: PageProps<"/carteira">) {
  const user = await requireUser("/carteira");
  const sp = await searchParams;
  const [payouts, earnings] = await Promise.all([
    db.payout.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" } }),
    user.shop ? db.orderItem.findMany({ where: { shopId: user.shop.id, status: "COMPLETED" }, include: { order: true }, orderBy: { updatedAt: "desc" }, take: 50 }) : [],
  ]);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Carteira</h1>
      <div className="card mb-6 flex items-center justify-between"><span>Saldo disponível</span><span className="text-2xl font-bold text-brand">{brl(user.balance)}</span></div>
      {sp.saque && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-800">Pedido de saque enviado.</p>}
      {sp.erro && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">Valor inválido ou maior que o saldo.</p>}
      {Number(user.balance) > 0 && (
        <form action={requestPayout} className="card mb-6 grid gap-3 sm:grid-cols-4">
          <div><label className="label">Método</label><select name="method" className="input"><option>PIX</option><option>IBAN</option></select></div>
          <div className="sm:col-span-2"><label className="label">Chave PIX / conta</label><input name="details" required className="input" /></div>
          <div><label className="label">Valor</label><input name="amount" required className="input" /></div>
          <button className="btn sm:col-span-4">Solicitar saque</button>
        </form>
      )}
      {earnings.length > 0 && (
        <>
          <h2 className="mb-2 font-bold">Ganhos</h2>
          <table className="table mb-6"><thead><tr><th>Pedido</th><th>Total</th><th>Comissão</th><th>Frete</th><th>Valor ganho</th><th>Data</th></tr></thead>
            <tbody>{earnings.map((e) => <tr key={e.id}><td>#{e.order.number}</td><td>{brl(e.total)}</td><td>{Number(e.commissionRate)}%</td><td>{brl(e.shippingCost)}</td><td>{brl(e.sellerEarning)}</td><td>{dateBR(e.updatedAt)}</td></tr>)}</tbody></table>
        </>
      )}
      <h2 className="mb-2 font-bold">Saques</h2>
      {!payouts.length ? <p className="text-sm text-gray-500">Nenhum saque.</p> : (
        <table className="table"><thead><tr><th>Método</th><th>Valor</th><th>Status</th><th>Data</th></tr></thead>
          <tbody>{payouts.map((p) => <tr key={p.id}><td>{p.method}</td><td>{brl(p.amount)}</td><td>{p.status}</td><td>{dateBR(p.createdAt)}</td></tr>)}</tbody></table>
      )}
    </>
  );
}
