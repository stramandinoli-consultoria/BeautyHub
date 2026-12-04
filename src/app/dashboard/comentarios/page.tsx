import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { dateBR } from "@/lib/format";

export default async function Comentarios() {
  const { shop } = await requireSeller();
  const [comments, reviews] = await Promise.all([
    db.comment.findMany({ where: { product: { shopId: shop.id } }, include: { product: true }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.review.findMany({ where: { product: { shopId: shop.id } }, include: { product: true, user: true }, orderBy: { createdAt: "desc" }, take: 100 }),
  ]);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Comentários e avaliações</h1>
      <h2 className="mb-2 font-bold">Avaliações</h2>
      <table className="table mb-6"><thead><tr><th>Produto</th><th>Cliente</th><th>Nota</th><th>Texto</th><th>Data</th></tr></thead>
        <tbody>{reviews.map((r) => <tr key={r.id}><td>{r.product.title}</td><td>{r.user.firstName}</td><td>{"★".repeat(r.rating)}</td><td>{r.text}</td><td>{dateBR(r.createdAt)}</td></tr>)}</tbody></table>
      <h2 className="mb-2 font-bold">Comentários</h2>
      <table className="table"><thead><tr><th>Produto</th><th>Nome</th><th>Comentário</th><th>Aprovado</th><th>Data</th></tr></thead>
        <tbody>{comments.map((c) => <tr key={c.id}><td>{c.product?.title}</td><td>{c.name}</td><td>{c.text}</td><td>{c.approved ? "Sim" : "Aguardando"}</td><td>{dateBR(c.createdAt)}</td></tr>)}</tbody></table>
    </>
  );
}
