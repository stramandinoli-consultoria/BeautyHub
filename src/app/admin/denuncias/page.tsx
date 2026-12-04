import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";

export default async function Denuncias() {
  const reps = await db.abuseReport.findMany({ include: { reporter: true }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Relatórios de abuso</h1>
      <table className="table card p-0"><thead><tr><th>Conteúdo</th><th>Enviado por</th><th>Descrição</th><th>Data</th><th /></tr></thead>
        <tbody>{reps.map((r) => <tr key={r.id}><td>{r.targetType === "product" ? "Produto" : r.targetType === "shop" ? "Loja" : r.targetType} #{r.targetId}</td><td>{r.reporter?.email}</td><td>{r.description}</td><td>{dateBR(r.createdAt)}</td><td><DeleteButton model="abuse" id={r.id} back="/admin/denuncias" /></td></tr>)}</tbody></table>
    </>
  );
}
