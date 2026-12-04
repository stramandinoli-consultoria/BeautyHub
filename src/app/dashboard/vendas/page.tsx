import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR, formatOptions, ITEM_STATUS, PAYMENT_STATUS } from "@/lib/format";
import { updateItemStatus } from "@/app/actions/seller";

export default async function Vendas({ searchParams }: PageProps<"/dashboard/vendas">) {
  const { shop } = await requireSeller();
  const sp = await searchParams;
  const status = String(sp.status ?? "");
  const items = await db.orderItem.findMany({
    where: { shopId: shop.id, ...(status ? { status: status as never } : {}) },
    include: { order: { include: { buyer: true } } }, orderBy: { id: "desc" }, take: 200,
  });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Vendas</h1>
      <form className="mb-4 flex gap-2">
        <select name="status" defaultValue={status} className="input w-60"><option value="">Todos os status</option>{Object.entries(ITEM_STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <button className="btn-gray">Filtro</button>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="table">
          <thead><tr><th>Pedido</th><th>Cliente</th><th>Produto</th><th>Total</th><th>Você recebe</th><th>Pagamento</th><th>Status</th><th>Data</th><th>Atualizar</th></tr></thead>
          <tbody>
            {items.map((i) => {
              const addr = i.order.shippingAddress as Record<string, string> | null;
              return (
                <tr key={i.id}>
                  <td>#{i.order.number}</td>
                  <td>{i.order.buyer ? `${i.order.buyer.firstName} ${i.order.buyer.lastName}` : "Convidado"}{addr && <p className="text-xs text-gray-500">{addr.city}/{addr.uf} · {addr.zipCode}</p>}</td>
                  <td>{i.quantity}× {i.title}{i.options && <p className="text-xs text-gray-500">{formatOptions(i.options)}</p>}</td>
                  <td>{brl(i.total)}</td><td>{brl(i.sellerEarning)}</td><td>{PAYMENT_STATUS[i.order.paymentStatus]}</td><td>{ITEM_STATUS[i.status]}</td><td>{dateBR(i.order.createdAt)}</td>
                  <td>
                    {i.order.paymentStatus === "PAID" && ["PROCESSING", "AWAITING_PAYMENT"].includes(i.status) ? (
                      <form key={i.status} action={updateItemStatus} className="flex flex-col gap-1">
                        <input type="hidden" name="id" value={i.id} />
                        <select name="status" className="input"><option value="PROCESSING">Em processamento</option><option value="SHIPPED">Enviado</option><option value="CANCELLED">Cancelado</option></select>
                        <input name="trackingCode" placeholder="Código de rastreio" className="input" />
                        <button className="btn btn-sm">Salvar</button>
                      </form>
                    ) : <span className="text-xs text-gray-400">{i.trackingCode}</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
