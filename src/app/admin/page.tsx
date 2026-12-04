import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateBR, PAYMENT_STATUS } from "@/lib/format";
import { LANG_ID } from "@/lib/php";

export default async function AdminHome() {
  const [orders, products, pending, members, latestOrders, latestTx, pendingProducts, latestReviews, latestComments, latestUsers, tickets, shopReq] = await Promise.all([
    db.orders.count(), db.products.count({ where: { is_deleted: false, is_draft: false } }),
    db.products.count({ where: { status: false, is_deleted: false, is_draft: false, is_rejected: false } }), db.users.count(),
    db.orders.findMany({ orderBy: { id: "desc" }, take: 8 }), db.transactions.findMany({ orderBy: { id: "desc" }, take: 8 }),
    db.products.findMany({ where: { status: false, is_deleted: false, is_draft: false, is_rejected: false }, include: { details: { where: { lang_id: LANG_ID } } }, orderBy: { id: "desc" }, take: 8 }),
    db.reviews.findMany({ orderBy: { id: "desc" }, take: 5 }), db.comments.findMany({ orderBy: { id: "desc" }, take: 5 }),
    db.users.findMany({ orderBy: { id: "desc" }, take: 8 }), db.support_tickets.count({ where: { status: 1 } }), db.users.count({ where: { is_active_shop_request: true } }),
  ]);
  const card = (label: string, n: number, href: string) => <Link href={href} className="card hover:shadow"><div className="text-3xl font-bold text-brand">{n}</div><div className="text-sm text-gray-500">{label}</div></Link>;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Painel</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-6">
        {card("Pedidos", orders, "/admin/pedidos")}{card("Produtos", products, "/admin/produtos")}{card("Produtos pendentes", pending, "/admin/produtos?lista=pendentes")}
        {card("Membros", members, "/admin/t/usuarios")}{card("Chamados abertos", tickets, "/admin/chamados")}{card("Pedidos de loja", shopReq, "/admin/t/solicitacoes-loja")}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card"><h2 className="mb-2 font-semibold">Últimos pedidos</h2><table className="table"><tbody>
          {latestOrders.map((o) => <tr key={o.id}><td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">#{String(o.order_number)}</Link></td><td>{brl(o.price_total)}</td><td>{PAYMENT_STATUS[o.payment_status ?? ""] ?? o.payment_status}</td><td>{dateBR(o.created_at)}</td></tr>)}
        </tbody></table></div>
        <div className="card"><h2 className="mb-2 font-semibold">Últimas transações</h2><table className="table"><tbody>
          {latestTx.map((t) => <tr key={t.id}><td>{t.payment_method}</td><td>{brl(t.payment_amount)}</td><td>{t.payment_status}</td><td>{dateBR(t.created_at)}</td></tr>)}
        </tbody></table></div>
        <div className="card"><h2 className="mb-2 font-semibold">Produtos pendentes</h2><table className="table"><tbody>
          {pendingProducts.map((p) => <tr key={String(p.id)}><td><Link href={`/admin/produtos/${p.id}`} className="text-brand">{p.details[0]?.title}</Link></td><td>{brl(p.price)}</td><td>{dateBR(p.created_at)}</td></tr>)}
        </tbody></table></div>
        <div className="card"><h2 className="mb-2 font-semibold">Últimos membros</h2><table className="table"><tbody>
          {latestUsers.map((u) => <tr key={u.id}><td>{u.username}</td><td>{u.role_id === 2 ? "Vendedor" : u.role_id === 1 ? "Admin" : "Cliente"}</td><td>{dateBR(u.created_at)}</td></tr>)}
        </tbody></table></div>
        <div className="card"><h2 className="mb-2 font-semibold">Últimas avaliações</h2>{latestReviews.map((r) => <p key={r.id} className="border-b py-1 text-sm">{"★".repeat(r.rating ?? 0)} {r.review}</p>)}</div>
        <div className="card"><h2 className="mb-2 font-semibold">Últimos comentários</h2>{latestComments.map((c) => <p key={c.id} className="border-b py-1 text-sm"><b>{c.name}</b>: {c.comment}</p>)}</div>
      </div>
    </div>
  );
}
