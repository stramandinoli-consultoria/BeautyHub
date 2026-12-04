import { db } from "@/lib/db";
import { brl, dateBR } from "@/lib/format";
import { updateUser } from "@/app/actions/admin";
import { CsvLink } from "@/components/CsvLink";

const ROLES = { ADMIN: "Super Admin", VENDOR: "Lojista", MEMBER: "Cliente", AFFILIATE: "Afiliado" };

export default async function Usuarios({ searchParams }: PageProps<"/admin/usuarios">) {
  const sp = await searchParams;
  const role = String(sp.funcao ?? ""), q = String(sp.q ?? ""), del = sp.exclusao === "1";
  const [users, plans] = await Promise.all([
    db.user.findMany({
      where: { ...(role ? { role: role as never } : {}), ...(del ? { deletionRequested: true } : {}), ...(q ? { OR: [{ email: { contains: q, mode: "insensitive" } }, { firstName: { contains: q, mode: "insensitive" } }] } : {}) },
      include: { shop: { include: { membershipPlan: true } } }, orderBy: { createdAt: "desc" }, take: 300,
    }),
    db.membershipPlan.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Lojas e usuários</h1>
        <CsvLink filename="usuarios.csv" header={["ID", "Nome", "E-mail", "Função", "Loja", "Data"]} rows={users.map((u) => [u.id, `${u.firstName} ${u.lastName}`, u.email, ROLES[u.role], u.shop?.name ?? "", dateBR(u.createdAt)])} /></div>
      <form className="mb-4 flex flex-wrap gap-2">
        <select name="funcao" defaultValue={role} className="input w-44"><option value="">Função</option>{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        <label className="flex items-center gap-1 text-sm"><input type="checkbox" name="exclusao" value="1" defaultChecked={del} /> Pediram exclusão</label>
        <input name="q" defaultValue={q} placeholder="Nome ou e-mail" className="input w-56" /><button className="btn-gray">Filtro</button>
      </form>
      <div className="card overflow-x-auto p-0"><table className="table">
        <thead><tr><th>ID</th><th>Usuário</th><th>E-mail</th><th>Loja / plano</th><th>Saldo</th><th>Visto por último</th><th>Data</th><th>Função e status</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}><td>{u.id}</td><td>{u.firstName} {u.lastName}{u.deletionRequested && <span className="badge ml-1 bg-red-100 text-red-700">Pediu exclusão</span>}</td><td>{u.email}</td>
            <td>{u.shop ? <>{u.shop.name} <span className="badge">{u.shop.status}</span><p className="text-xs">{u.shop.membershipPlan?.title ?? "Sem plano"}</p></> : "-"}</td>
            <td>{brl(u.balance)}</td><td>{u.lastSeenAt ? dateBR(u.lastSeenAt) : "-"}</td><td>{dateBR(u.createdAt)}</td>
            <td><form action={updateUser} className="flex flex-wrap gap-1">
              <input type="hidden" name="id" value={u.id} />
              <select name="role" defaultValue={u.role} className="input w-32">{Object.entries(ROLES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
              <select name="status" defaultValue={u.status} className="input w-28"><option value="ACTIVE">Ativo</option><option value="BANNED">Bloqueado</option></select>
              {u.shop && <select name="planId" defaultValue="" className="input w-36"><option value="">Atribuir plano</option>{plans.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}</select>}
              <button className="btn-gray">Salvar</button></form></td></tr>
        ))}</tbody></table></div>
    </>
  );
}
