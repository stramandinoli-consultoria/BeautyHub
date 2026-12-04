import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { dateBR } from "@/lib/format";
import { deleteCoupon, saveCoupon } from "@/app/actions/seller";

export default async function Cupons() {
  const { shop } = await requireSeller();
  const coupons = await db.coupon.findMany({ where: { shopId: shop.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Cupons</h1>
      <form action={saveCoupon} className="card mb-6 grid gap-3 md:grid-cols-5">
        <div><label className="label">Código</label><input name="code" required className="input" /></div>
        <div><label className="label">Desconto (%)</label><input name="discountRate" type="number" min={1} max={99} required className="input" /></div>
        <div><label className="label">Quantidade</label><input name="quantity" type="number" min={1} required className="input" /></div>
        <div><label className="label">Validade</label><input name="expiresAt" type="date" required className="input" /></div>
        <div className="flex items-end"><button className="btn w-full">Adicionar cupom</button></div>
      </form>
      <table className="table"><thead><tr><th>Código</th><th>Desconto</th><th>Usados</th><th>Validade</th><th>Status</th><th /></tr></thead>
        <tbody>{coupons.map((c) => (
          <tr key={c.id}><td className="font-mono">{c.code}</td><td>{c.discountRate}%</td><td>{c.used}/{c.quantity}</td><td>{dateBR(c.expiresAt)}</td><td>{c.expiresAt > new Date() && c.active ? "Ativo" : "Expirado"}</td>
            <td><form action={deleteCoupon}><input type="hidden" name="id" value={c.id} /><button className="text-red-600">Excluir</button></form></td></tr>
        ))}</tbody></table>
      <p className="mt-3 text-xs text-gray-500">A aplicação do cupom no checkout fica para a próxima etapa.</p>
    </>
  );
}
