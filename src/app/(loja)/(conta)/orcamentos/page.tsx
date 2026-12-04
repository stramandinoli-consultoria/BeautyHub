import Link from "next/link";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { brl, dateBR } from "@/lib/format";
import { readCart, writeCart } from "@/lib/cart";

const QUOTE_STATUS: Record<string, string> = { pending: "Aguardando vendedor", pending_quote: "Proposta recebida", rejected_quote: "Proposta recusada", pending_payment: "Aguardando pagamento", completed: "Concluído", closed: "Fechado" };

export default async function Orcamentos() {
  const user = await requireUser("/orcamentos");
  const list = await db.quote_requests.findMany({ where: { buyer_id: user.id, is_buyer_deleted: false }, orderBy: { created_at: "desc" } });
  async function answer(fd: FormData) {
    "use server";
    const u = await requireUser("/orcamentos");
    const q = await db.quote_requests.findFirst({ where: { id: Number(fd.get("id")), buyer_id: u.id, status: "pending_quote" } });
    if (!q) return;
    const accept = fd.get("accept") === "1";
    await db.quote_requests.update({ where: { id: q.id }, data: { status: accept ? "pending_payment" : "rejected_quote", updated_at: new Date() } });
    if (accept) await writeCart([...(await readCart()), { p: String(q.product_id), o: [], q: q.product_quantity ?? 1 }]);
    revalidatePath("/orcamentos");
  }
  return (
    <div className="card"><h1 className="mb-4 text-xl font-bold">Orçamentos</h1>
      <table className="table"><thead><tr><th>Produto</th><th>Qtd.</th><th>Proposta</th><th>Status</th><th>Data</th><th /></tr></thead>
        <tbody>{list.map((q) => (
          <tr key={q.id}><td>{q.product_title}</td><td>{q.product_quantity}</td><td>{q.price_offered ? brl(q.price_offered) : "—"}</td><td>{QUOTE_STATUS[q.status ?? ""] ?? q.status}</td><td>{dateBR(q.created_at)}</td>
            <td>{q.status === "pending_quote" && <div className="flex gap-1">
              <form action={answer}><input type="hidden" name="id" value={q.id} /><input type="hidden" name="accept" value="1" /><button className="btn btn-sm">Aceitar</button></form>
              <form action={answer}><input type="hidden" name="id" value={q.id} /><button className="btn-gray">Recusar</button></form></div>}
              {q.status === "pending_payment" && <Link href="/carrinho" className="text-brand">Ir ao carrinho</Link>}</td></tr>
        ))}</tbody></table>
    </div>
  );
}
