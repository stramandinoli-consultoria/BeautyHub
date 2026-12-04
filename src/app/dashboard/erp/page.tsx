import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { dateTimeBR } from "@/lib/format";
import { categoryTree } from "@/lib/catalog";
import { redirectUri } from "@/lib/erp";
import { ActionForm } from "@/components/ActionForm";
import { erpAction, saveErp } from "@/app/actions/integrations";

export const dynamic = "force-dynamic";

export default async function Erp({ searchParams }: PageProps<"/dashboard/erp">) {
  const user = await requireSeller();
  const sp = await searchParams;
  const s = await db.erp_settings.findFirst({ where: { user_id: user.id } });
  const connected = !!s?.refresh_token;
  const tree = await categoryTree();
  const cats = [...tree.byId.values()].map((c) => ({ id: c.id, name: c.name })).sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="space-y-4">
      <div className="card space-y-2">
        <h1 className="text-xl font-bold">ERP (Tiny / Bling)</h1>
        <p className="text-sm text-gray-500">Crie um aplicativo no ERP e cadastre como URL de retorno (redirect) o endereço abaixo. Os produtos são ligados pelo SKU (código no ERP). Pedidos pagos são enviados ao ERP automaticamente e o estoque é sincronizado a cada hora.</p>
        {sp.ok === "1" && <p className="rounded bg-green-50 p-2 text-sm text-green-700">ERP conectado com sucesso.</p>}
        {typeof sp.erro === "string" && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
      </div>
      <ActionForm action={saveErp} className="card grid gap-2 md:grid-cols-2" testId="erp-form">
        <select name="erp" defaultValue={s?.erp ?? "tiny"} className="select"><option value="tiny">Tiny (Olist ERP)</option><option value="bling">Bling</option></select>
        <input name="client_id" defaultValue={s?.client_id ?? ""} placeholder="Client ID" className="input" />
        <input name="client_secret" type="password" placeholder={s?.client_secret ? "•••••• (deixe em branco para manter)" : "Client Secret"} className="input md:col-span-2" autoComplete="off" />
        <p className="text-xs text-gray-500 md:col-span-2">URL de retorno: Tiny <code>{redirectUri("tiny")}</code> · Bling <code>{redirectUri("bling")}</code></p>
      </ActionForm>
      {s && (
        <div className="card space-y-3">
          <p className="text-sm">Status: {connected ? <b className="text-green-700">Conectado ao {s.erp === "bling" ? "Bling" : "Tiny"}</b> : <b className="text-orange-600">Aguardando autorização</b>}{s.expires_at && connected ? ` · token renovado em ${dateTimeBR(s.expires_at)}` : ""}</p>
          <a href={`/api/erp/connect/${s.erp}`} className="btn">{connected ? "Reconectar" : "Conectar"}</a>
          {connected && (
            <div className="grid gap-3 md:grid-cols-2">
              <ActionForm action={erpAction} submit="Sincronizar estoque agora" className="space-y-2 rounded border p-3">
                <input type="hidden" name="op" value="sync" />
                <label className="text-sm"><input type="checkbox" name="prices" /> Atualizar também os preços</label>
              </ActionForm>
              <ActionForm action={erpAction} submit="Importar produtos do ERP" className="space-y-2 rounded border p-3">
                <input type="hidden" name="op" value="import" />
                <select name="category_id" className="select" defaultValue=""><option value="">Categoria dos produtos importados</option>{cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
              </ActionForm>
            </div>
          )}
          <ActionForm action={erpAction} submit="Desconectar" buttonClass="btn-danger"><input type="hidden" name="op" value="disconnect" /></ActionForm>
        </div>
      )}
    </div>
  );
}
