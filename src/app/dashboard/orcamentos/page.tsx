import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR } from "@/lib/format";
import { answerQuote } from "@/app/actions/orders";

export default async function SellerQuotes() {
  const user = await requireSeller();
  const list = await db.quote_requests.findMany({ where: { seller_id: user.id, is_seller_deleted: false }, orderBy: { id: "desc" } });
  return (
    <div className="card"><h1 className="mb-3 text-xl font-bold">Pedidos de orçamento</h1>
      <table className="table"><thead><tr><th>Produto</th><th>Qtd.</th><th>Status</th><th>Proposta</th><th>Data</th><th /></tr></thead>
        <tbody>{list.map((q) => (
          <tr key={q.id}><td>{q.product_title}</td><td>{q.product_quantity}</td><td>{q.status}</td><td>{q.price_offered ? brl(q.price_offered) : "—"}</td><td>{dateBR(q.created_at)}</td>
            <td>{q.status === "pending" && <div className="flex gap-1">
              <form action={answerQuote} className="flex gap-1"><input type="hidden" name="id" value={q.id} /><input name="price" placeholder="Preço total" className="input w-28" /><button className="btn btn-sm">Enviar proposta</button></form>
              <form action={answerQuote}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="reject" value="1" /><button className="btn-gray">Recusar</button></form></div>}</td></tr>
        ))}</tbody></table>
    </div>
  );
}
