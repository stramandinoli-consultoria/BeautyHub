import Link from "next/link";
import { db } from "@/lib/db";
import { brl, dateBR, ORDER_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { CsvLink } from "@/components/CsvLink";

export default async function AdminPedidos({ searchParams }: PageProps<"/admin/pedidos">) {
  const sp = await searchParams;
  const status = String(sp.status ?? ""), pay = String(sp.pagamento ?? ""), q = String(sp.q ?? "");
  const orders = await db.order.findMany({
    where: {
      ...(status ? { status: status as never } : {}), ...(pay ? { paymentStatus: pay as never } : {}),
      ...(q ? { OR: [{ number: Number(q) || -1 }, { buyer: { email: { contains: q, mode: "insensitive" } } }] } : {}),
    },
    include: { buyer: true }, orderBy: { createdAt: "desc" }, take: 300,
  });
  const rows = orders.map((o) => [o.number, o.buyer?.email ?? o.guestEmail ?? "", Number(o.total), ORDER_STATUS[o.status], PAYMENT_STATUS[o.paymentStatus], dateBR(o.createdAt)]);
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Pedidos</h1>
        <CsvLink filename="pedidos.csv" header={["Pedido", "Cliente", "Total", "Status", "Pagamento", "Data"]} rows={rows} /></div>
      <form className="mb-4 flex flex-wrap gap-2">
        <select name="status" defaultValue={status} className="input w-48"><option value="">Status</option>{Object.entries(ORDER_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <select name="pagamento" defaultValue={pay} className="input w-48"><option value="">Pagamento</option>{Object.entries(PAYMENT_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <input name="q" defaultValue={q} placeholder="Nº do pedido ou e-mail" className="input w-60" /><button className="btn-gray">Filtro</button>
      </form>
      <div className="card overflow-x-auto p-0"><table className="table">
        <thead><tr><th>Pedido</th><th>Cliente</th><th>Total</th><th>Status</th><th>Pagamento</th><th>Atualizado</th><th>Data</th><th /></tr></thead>
        <tbody>{orders.map((o) => (
          <tr key={o.id}><td>#{o.number}</td><td>{o.buyer ? `${o.buyer.firstName} ${o.buyer.lastName}` : "Convidado"}</td><td>{brl(o.total)}</td>
            <td>{ORDER_STATUS[o.status]}</td><td>{PAYMENT_STATUS[o.paymentStatus]}</td><td>{dateBR(o.updatedAt)}</td><td>{dateBR(o.createdAt)}</td>
            <td><Link href={`/admin/pedidos/${o.id}`} className="text-brand">Detalhes</Link></td></tr>
        ))}</tbody></table></div>
    </>
  );
}
