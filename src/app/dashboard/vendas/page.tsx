import Link from "next/link";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR, ITEM_STATUS } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";

export default async function Vendas({ searchParams }: PageProps<"/dashboard/vendas">) {
  const user = await requireSeller();
  const sp = await searchParams;
  const st = typeof sp.status === "string" ? sp.status : "";
  const page = pageOf(sp);
  const where = { seller_id: user.id, ...(st ? { order_status: st } : { order_status: { notIn: ["completed", "cancelled"] } }) };
  const items = await db.order_products.findMany({ where, orderBy: { id: "desc" }, take: 30, skip: (page - 1) * 30 });
  const total = await db.order_products.count({ where });
  const orders = await db.orders.findMany({ where: { id: { in: items.map((i) => Number(i.order_id)) } }, select: { id: true, order_number: true, payment_status: true } });
  return (
    <div className="card">
      <h1 className="mb-3 text-xl font-bold">{st === "completed" ? "Vendas concluídas" : st === "cancelled" ? "Vendas canceladas" : "Vendas ativas"} ({total})</h1>
      <table className="table"><thead><tr><th>Pedido</th><th>Produto</th><th>Qtd.</th><th>Total</th><th>Status</th><th>Data</th></tr></thead>
        <tbody>{items.map((i) => { const o = orders.find((x) => x.id === Number(i.order_id)); return (
          <tr key={i.id}><td><Link href={`/dashboard/vendas/${i.order_id}`} className="text-brand">#{String(o?.order_number ?? i.order_id)}</Link></td><td>{i.product_title}</td><td>{i.product_quantity}</td><td>{brl(i.product_total_price)}</td><td>{ITEM_STATUS[i.order_status ?? ""] ?? i.order_status}</td><td>{dateBR(i.created_at)}</td></tr>); })}</tbody></table>
      <Pagination page={page} pages={Math.ceil(total / 30)} params={sp} base="/dashboard/vendas" />
    </div>
  );
}
