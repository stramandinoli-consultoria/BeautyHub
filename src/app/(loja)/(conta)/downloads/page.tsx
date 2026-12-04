import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateBR } from "@/lib/format";

export default async function Downloads() {
  const user = await requireUser("/downloads");
  const list = await db.digital_sales.findMany({ where: { buyer_id: user.id }, orderBy: { purchase_date: "desc" } });
  return (
    <div className="card"><h1 className="mb-4 text-xl font-bold">Downloads</h1>
      <table className="table"><thead><tr><th>Produto</th><th>Código de compra</th><th>Licença</th><th>Data</th></tr></thead>
        <tbody>{list.map((d) => <tr key={d.id}><td>{d.product_title}</td><td>{d.purchase_code}</td><td>{d.license_key}</td><td>{dateBR(d.purchase_date)}</td></tr>)}</tbody></table>
      {!list.length && <p className="py-4 text-gray-500">Nenhum produto digital comprado.</p>}
    </div>
  );
}
