import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { decideShop } from "@/app/actions/admin";

export default async function Lojas({ searchParams }: PageProps<"/admin/lojas">) {
  const sp = await searchParams;
  const status = (["PENDING", "APPROVED", "REJECTED"].includes(String(sp.status)) ? String(sp.status) : "PENDING") as "PENDING" | "APPROVED" | "REJECTED";
  const shops = await db.shop.findMany({ where: { status }, include: { user: { include: { state: true } } }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Solicitações de abertura de loja</h1>
      <div className="mb-4 flex gap-2">{[["PENDING", "Pendentes"], ["APPROVED", "Aprovadas"], ["REJECTED", "Rejeitadas"]].map(([k, l]) => <Link key={k} href={`/admin/lojas?status=${k}`} className={k === status ? "btn btn-sm" : "btn-gray"}>{l}</Link>)}</div>
      <table className="table card p-0"><thead><tr><th>ID</th><th>Loja</th><th>Responsável</th><th>CPF/CNPJ</th><th>Telefone</th><th>Local</th><th>Data</th><th>Opções</th></tr></thead>
        <tbody>{shops.map((s) => (
          <tr key={s.id}><td>{s.id}</td><td><b>{s.name}</b><p className="text-xs text-gray-500">{s.description}</p></td><td>{s.user.firstName} {s.user.lastName}<p className="text-xs">{s.user.email}</p></td>
            <td>{s.user.taxId}</td><td>{s.phone}</td><td>{s.user.state?.uf} · {s.zipCode}</td><td>{dateBR(s.createdAt)}</td>
            <td>
              {s.status !== "APPROVED" && <form action={decideShop} className="mb-1"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value="approve" /><button className="btn btn-sm">Aprovar</button></form>}
              {s.status !== "REJECTED" && <form action={decideShop} className="flex gap-1"><input type="hidden" name="id" value={s.id} /><input type="hidden" name="decision" value="reject" /><input name="reason" placeholder="Motivo" className="input" /><button className="btn-gray">Rejeitar</button></form>}
              {s.rejectReason && <p className="text-xs text-red-600">{s.rejectReason}</p>}
            </td></tr>
        ))}</tbody></table>
    </>
  );
}
