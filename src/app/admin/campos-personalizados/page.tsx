import Link from "next/link";
import { db } from "@/lib/db";
import { deleteCustomField, saveCustomField } from "@/app/actions/admin";
import { Flash } from "@/components/PanelShell";

const TYPES = { TEXT: "Texto", NUMBER: "Número", TEXTAREA: "Área de texto", DATE: "Data", CHECKBOX: "Caixa de seleção", RADIO: "Opções (radio)", DROPDOWN: "Lista suspensa" };

export default async function Campos({ searchParams }: PageProps<"/admin/campos-personalizados">) {
  const sp = await searchParams;
  const fields = await db.customField.findMany({ orderBy: { sortOrder: "asc" } });
  const edit = sp.editar ? fields.find((f) => f.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Campos personalizados</h1>
      <p className="mb-4 text-sm text-gray-600">Campos extras que aparecem no cadastro de produto do lojista e na ficha técnica do produto.</p>
      <Flash show={sp.salvo}>Campo salvo.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <table className="table card p-0"><thead><tr><th>ID</th><th>Nome</th><th>Tipo</th><th>Obrigatório</th><th>Ordem</th><th>Status</th><th /></tr></thead>
          <tbody>{fields.map((f) => (
            <tr key={f.id}><td>{f.id}</td><td>{f.name}</td><td>{TYPES[f.type]}</td><td>{f.required ? "Sim" : "Não"}</td><td>{f.sortOrder}</td><td>{f.active ? "Ativo" : "Inativo"}</td>
              <td className="whitespace-nowrap"><Link href={`/admin/campos-personalizados?editar=${f.id}`} className="text-brand">Editar</Link><form action={deleteCustomField} className="ml-2 inline"><input type="hidden" name="id" value={f.id} /><button className="text-red-600">Excluir</button></form></td></tr>
          ))}</tbody></table>
        <form action={saveCustomField} className="card h-fit space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar campo" : "Adicionar campo"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Nome do campo</label><input name="name" required defaultValue={edit?.name} className="input" /></div>
          <div><label className="label">Tipo</label><select name="type" defaultValue={edit?.type ?? "TEXT"} className="input">{Object.entries(TYPES).map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></div>
          <div><label className="label">Opções (para lista, separadas por vírgula)</label><input name="options" defaultValue={edit?.options.join(", ")} className="input" /></div>
          <div><label className="label">Ordem</label><input name="sortOrder" type="number" defaultValue={edit?.sortOrder ?? 0} className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="required" defaultChecked={edit?.required} /> Obrigatório</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="fullWidth" defaultChecked={edit?.fullWidth} /> Largura completa</label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edit?.active ?? true} /> Ativo</label>
          <button className="btn">Salvar</button>
        </form>
      </div>
    </>
  );
}
