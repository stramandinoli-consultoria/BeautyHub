import { db } from "@/lib/db";

export default async function Atividades() {
  const acts = await db.loginActivity.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Atividades de login</h1>
      <table className="table card p-0"><thead><tr><th>Usuário</th><th>IP</th><th>Navegador</th><th>Data</th></tr></thead>
        <tbody>{acts.map((a) => <tr key={a.id}><td>{a.user.email}</td><td>{a.ip}</td><td className="max-w-md truncate text-xs">{a.userAgent}</td><td>{a.createdAt.toLocaleString("pt-BR")}</td></tr>)}</tbody></table>
    </>
  );
}
