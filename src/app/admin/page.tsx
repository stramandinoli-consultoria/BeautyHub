import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateBR, ORDER_STATUS } from "@/lib/format";
import { Stat } from "@/components/PanelShell";

export default async function AdminHome() {
  const [orders, products, pending, users, shopsPending, revenue, latestOrders, latestPending, latestUsers] = await Promise.all([
    db.order.count(), db.product.count({ where: { status: { not: "DELETED" } } }), db.product.count({ where: { status: "PENDING" } }), db.user.count(),
    db.shop.count({ where: { status: "PENDING" } }), db.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { total: true } }),
    db.order.findMany({ include: { buyer: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.product.findMany({ where: { status: "PENDING" }, include: { shop: true }, orderBy: { createdAt: "desc" }, take: 6 }),
    db.user.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Painel do Marketplace</h1>
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Stat label="Pedidos" value={orders} /><Stat label="Faturamento pago" value={brl(revenue._sum.total ?? 0)} />
        <Stat label="Produtos" value={products} /><Stat label="Produtos pendentes" value={pending} />
        <Stat label="Membros" value={users} /><Stat label="Lojas aguardando" value={shopsPending} />
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="mb-2 flex justify-between"><h2 className="font-bold">Últimos pedidos</h2><Link href="/admin/pedidos" className="text-sm text-brand">Ver tudo</Link></div>
          <table className="table"><thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Status</th><th>Data</th></tr></thead>
            <tbody>{latestOrders.map((o) => <tr key={o.id}><td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">#{o.number}</Link></td><td>{o.buyer?.firstName ?? "Convidado"}</td><td>{brl(o.total)}</td><td>{ORDER_STATUS[o.status]}</td><td>{dateBR(o.createdAt)}</td></tr>)}</tbody></table>
        </div>
        <div className="card">
          <h2 className="mb-2 font-bold">Últimos membros</h2>
          {latestUsers.map((u) => <p key={u.id} className="border-b py-1 text-sm">{u.firstName} {u.lastName} <span className="badge">{u.role}</span></p>)}
        </div>
        <div className="card lg:col-span-3">
          <div className="mb-2 flex justify-between"><h2 className="font-bold">Últimos produtos pendentes</h2><Link href="/admin/produtos?list=pending" className="text-sm text-brand">Ver tudo</Link></div>
          <table className="table"><tbody>{latestPending.map((p) => <tr key={p.id}><td>{p.title}</td><td>{p.shop.name}</td><td>{dateBR(p.createdAt)}</td></tr>)}</tbody></table>
        </div>
      </div>
    </>
  );
}
