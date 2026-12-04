import Link from "next/link";
import { db } from "@/lib/db";
import { brl } from "@/lib/format";
import { savePlan } from "@/app/actions/admin";
import { Flash } from "@/components/PanelShell";

export default async function Planos({ searchParams }: PageProps<"/admin/planos">) {
  const sp = await searchParams;
  const plans = await db.membershipPlan.findMany({ include: { _count: { select: { shops: true } } }, orderBy: { sortOrder: "asc" } });
  const edit = sp.editar ? plans.find((p) => p.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Planos de assinatura</h1>
      <Flash show={sp.salvo}>Plano salvo.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="grid gap-4 md:grid-cols-2">
          {plans.map((p) => (
            <div key={p.id} className={`card ${p.isPopular ? "border-brand" : ""}`}>
              <div className="flex justify-between"><h3 className="font-bold">{p.title}</h3>{!p.active && <span className="badge">Inativo</span>}</div>
              <p className="text-2xl font-bold text-brand">{p.isFree ? "Grátis" : brl(p.price)}</p>
              <p className="text-sm text-gray-600">{p.numberOfAds ?? "Ilimitados"} anúncios · {p.durationDays ? `${p.durationDays} dias` : "sem prazo"} · {p._count.shops} lojas</p>
              <ul className="mt-2 list-disc pl-5 text-sm">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
              <Link href={`/admin/planos?editar=${p.id}`} className="mt-3 inline-block text-sm text-brand">Editar</Link>
            </div>
          ))}
        </div>
        <form action={savePlan} className="card h-fit space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar plano" : "Criar novo plano"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Título</label><input name="title" required defaultValue={edit?.title} className="input" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Nº de anúncios (vazio = ilimitado)</label><input name="numberOfAds" defaultValue={edit?.numberOfAds ?? ""} className="input" /></div>
            <div><label className="label">Duração em dias (vazio = ilimitado)</label><input name="durationDays" defaultValue={edit?.durationDays ?? ""} className="input" /></div>
            <div><label className="label">Preço (R$)</label><input name="price" defaultValue={edit ? Number(edit.price) : ""} className="input" /></div>
            <div><label className="label">Ordem</label><input name="sortOrder" defaultValue={edit?.sortOrder ?? 0} className="input" /></div>
          </div>
          <div><label className="label">Características (uma por linha)</label><textarea name="features" rows={4} defaultValue={edit?.features.join("\n")} className="input" /></div>
          {[["isFree", "Grátis", edit?.isFree], ["isPopular", "Popular", edit?.isPopular], ["active", "Ativo", edit?.active ?? true]].map(([n, l, v]) => <label key={n as string} className="flex items-center gap-2 text-sm"><input type="checkbox" name={n as string} defaultChecked={!!v} /> {l as string}</label>)}
          <button className="btn">Salvar</button>
        </form>
      </div>
    </>
  );
}
