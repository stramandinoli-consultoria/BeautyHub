import { db } from "@/lib/db";
import { setBalance } from "@/app/actions/admin";

export default async function Saldos() {
  const users = await db.user.findMany({
    where: { shop: { isNot: null } },
    include: { shop: { include: { _count: { select: { orderItems: { where: { status: "COMPLETED" } } } } } } }, orderBy: { id: "asc" },
  });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Saldo dos membros</h1>
      <table className="table card p-0"><thead><tr><th>ID</th><th>Loja</th><th>Vendas concluídas</th><th>Saldo (R$)</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}><td>{u.id}</td><td>{u.shop?.name}</td><td>{u.shop?._count.orderItems}</td>
            <td><form action={setBalance} className="flex gap-1"><input type="hidden" name="id" value={u.id} /><input name="balance" defaultValue={Number(u.balance).toFixed(2)} className="input w-32" /><button className="btn-gray">Atualizar saldo</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
