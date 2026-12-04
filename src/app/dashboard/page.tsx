import Link from "next/link";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR, ITEM_STATUS } from "@/lib/format";
import { Stat } from "@/components/PanelShell";

export default async function DashboardHome() {
  const { user, shop } = await requireSeller();
  const [sales, products, pending, latest] = await Promise.all([
    db.orderItem.aggregate({ where: { shopId: shop.id, order: { paymentStatus: "PAID" } }, _sum: { sellerEarning: true }, _count: true }),
    db.product.count({ where: { shopId: shop.id, status: { not: "DELETED" } } }),
    db.product.count({ where: { shopId: shop.id, status: "PENDING" } }),
    db.orderItem.findMany({ where: { shopId: shop.id }, include: { order: true }, orderBy: { id: "desc" }, take: 8 }),
  ]);
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Olá, {user.firstName}</h1>
      <div className="grid gap-4 md:grid-cols-4">
        <Stat label="Vendas pagas" value={sales._count} />
        <Stat label="Ganhos" value={brl(sales._sum.sellerEarning ?? 0)} />
        <Stat label="Saldo" value={brl(user.balance)} />
        <Stat label="Produtos (pendentes)" value={`${products} (${pending})`} />
      </div>
      <div className="card mt-6">
        <div className="mb-3 flex justify-between"><h2 className="font-bold">Últimas vendas</h2><Link href="/dashboard/vendas" className="text-sm text-brand">Ver tudo</Link></div>
        <table className="table"><thead><tr><th>Pedido</th><th>Produto</th><th>Total</th><th>Status</th><th>Data</th></tr></thead>
          <tbody>{latest.map((i) => <tr key={i.id}><td>#{i.order.number}</td><td>{i.title}</td><td>{brl(i.total)}</td><td>{ITEM_STATUS[i.status]}</td><td>{dateBR(i.order.createdAt)}</td></tr>)}</tbody></table>
      </div>
    </>
  );
}
