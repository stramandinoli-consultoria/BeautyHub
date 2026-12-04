import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { deleteReview } from "@/app/actions/admin";

export default async function Avaliacoes() {
  const reviews = await db.review.findMany({ include: { user: true, product: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Avaliações</h1>
      <table className="table card p-0"><thead><tr><th>Usuário</th><th>Nota</th><th>Texto</th><th>Produto</th><th>Data</th><th /></tr></thead>
        <tbody>{reviews.map((r) => (
          <tr key={r.id}><td>{r.user.email}</td><td>{"★".repeat(r.rating)}</td><td>{r.text}</td><td>{r.product.title}</td><td>{dateBR(r.createdAt)}</td>
            <td><form action={deleteReview}><input type="hidden" name="id" value={r.id} /><button className="text-red-600">Excluir</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
