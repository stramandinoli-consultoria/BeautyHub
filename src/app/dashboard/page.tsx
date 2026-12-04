import Link from "next/link";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR, ITEM_STATUS } from "@/lib/format";

export default async function SellerHome() {
  const user = await requireSeller();
  const pids = (await db.products.findMany({ where: { user_id: user.id }, select: { id: true } })).map((p) => p.id);
  const [sales, products, pending, earned, latest, comments, reviews, wallet] = await Promise.all([
    db.order_products.count({ where: { seller_id: user.id, order_status: { not: "awaiting_payment" } } }),
    db.products.count({ where: { user_id: user.id, is_deleted: false } }), db.products.count({ where: { user_id: user.id, status: false, is_deleted: false, is_draft: false } }),
    db.earnings.aggregate({ where: { user_id: user.id, is_refunded: false }, _sum: { earned_amount: true } }),
    db.order_products.findMany({ where: { seller_id: user.id }, orderBy: { id: "desc" }, take: 8 }),
    db.comments.count({ where: { product_id: { in: pids } } }), db.reviews.count({ where: { product_id: { in: pids } } }),
    db.asaas_accounts.findFirst({ where: { user_id: user.id, wallet_id: { not: null } } }),
  ]);
  const card = (l: string, v: string | number, href: string) => <Link href={href} className="card hover:shadow"><div className="text-2xl font-bold text-brand">{v}</div><div className="text-sm text-gray-500">{l}</div></Link>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Painel do vendedor</h1>
      {!wallet && <p className="rounded bg-yellow-50 p-3 text-sm">Para receber pagamentos pelo Asaas direto na sua conta, <Link href="/dashboard/asaas" className="text-brand underline">configure sua carteira Asaas</Link>.</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {card("Vendas", sales, "/dashboard/vendas")}{card("Saldo", brl(user.balance), "/dashboard/saques")}{card("Total ganho", brl(earned._sum.earned_amount ?? 0), "/dashboard/t/ganhos")}
        {card("Produtos", products, "/dashboard/produtos")}{card("Pendentes", pending, "/dashboard/produtos?lista=pendentes")}{card("Comentários / avaliações", `${comments} / ${reviews}`, "/dashboard/t/comentarios")}
      </div>
      <div className="card"><h2 className="mb-2 font-semibold">Últimas vendas</h2>
        <table className="table"><tbody>{latest.map((i) => <tr key={i.id}><td><Link href={`/dashboard/vendas/${i.order_id}`} className="text-brand">{i.product_title}</Link></td><td>{i.product_quantity}×</td><td>{brl(i.product_total_price)}</td><td>{ITEM_STATUS[i.order_status ?? ""]}</td><td>{dateBR(i.created_at)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
