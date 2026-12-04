import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl } from "@/lib/format";
import { deleteShippingZone, saveShippingZone } from "@/app/actions/seller";

export default async function Envio() {
  const { shop } = await requireSeller();
  const [zones, states] = await Promise.all([db.shippingZone.findMany({ where: { shopId: shop.id } }), db.state.findMany({ orderBy: { uf: "asc" } })]);
  return (
    <>
      <h1 className="mb-2 text-2xl font-bold">Envio e frete</h1>
      <p className="mb-4 text-sm text-gray-600">CEP de origem: <b>{shop.zipCode ?? "não informado"}</b> (altere em Configurações da loja). Integrações com Correios, Melhor Envio e SuperFrete entram numa próxima etapa; por enquanto o frete usa as zonas abaixo ou o valor padrão do marketplace.</p>
      <form action={saveShippingZone} className="card mb-6 space-y-3">
        <h2 className="font-bold">Adicionar zona de envio</h2>
        <div className="grid gap-3 md:grid-cols-5">
          <div><label className="label">Nome da zona</label><input name="name" required className="input" /></div>
          <div><label className="label">Método</label><input name="methodName" defaultValue="Entrega padrão" className="input" /></div>
          <div><label className="label">Custo (R$)</label><input name="cost" required className="input" /></div>
          <div><label className="label">Grátis acima de</label><input name="freeAbove" className="input" /></div>
          <div><label className="label">Prazo (dias)</label><input name="days" className="input" /></div>
        </div>
        <div className="flex flex-wrap gap-2 text-sm">{states.map((s) => <label key={s.uf} className="flex items-center gap-1"><input type="checkbox" name="ufs" value={s.uf} />{s.uf}</label>)}</div>
        <button className="btn">Adicionar zona</button>
      </form>
      <table className="table"><thead><tr><th>Zona</th><th>Estados</th><th>Métodos</th><th /></tr></thead>
        <tbody>{zones.map((z) => (
          <tr key={z.id}><td>{z.name}</td><td>{z.ufs.join(", ")}</td>
            <td>{(z.methods as { name: string; cost: number; days: number | null }[]).map((m) => `${m.name}: ${brl(m.cost)}${m.days ? ` (${m.days} dias)` : ""}`).join("; ")}</td>
            <td><form action={deleteShippingZone}><input type="hidden" name="id" value={z.id} /><button className="text-red-600">Excluir</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
