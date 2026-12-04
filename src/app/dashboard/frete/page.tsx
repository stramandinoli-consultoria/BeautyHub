import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { saveShippingIntegrations } from "@/app/actions/integrations";

export const dynamic = "force-dynamic";

export default async function Frete() {
  const user = await requireSeller();
  const rows = await db.shipping_integrations.findMany({ where: { user_id: user.id } });
  const has = (p: string) => rows.find((r) => r.integration_name === p && r.access_token);
  const ce = (() => { try { return JSON.parse(has("correios")?.access_token ?? "{}"); } catch { return {}; } })();
  const status = (p: string) => (has(p) ? <span className="badge bg-green-100 text-green-700">Ativo</span> : <span className="badge">Não configurado</span>);
  return (
    <ActionForm action={saveShippingIntegrations} className="space-y-4" testId="frete-form">
      <div className="card space-y-2">
        <h1 className="text-xl font-bold">Integrações de frete</h1>
        <p className="text-sm text-gray-500">O frete do checkout soma suas zonas de envio com as cotações das transportadoras abaixo, calculadas pelo CEP de origem e pelo peso e medidas de cada produto.</p>
        <label className="block text-sm font-medium">CEP de origem (de onde você despacha)</label>
        <input name="zip_code" defaultValue={user.zip_code ?? ""} placeholder="00000-000" className="input max-w-xs" />
      </div>
      <div className="card space-y-2">
        <h2 className="font-semibold">Melhor Envio {status("melhorenvio")}</h2>
        <p className="text-xs text-gray-500">Gere um token em Melhor Envio → Integrações → Permissões de acesso (escopo shipping-calculate).</p>
        <input name="melhorenvio_token" type="password" placeholder={has("melhorenvio") ? "•••••• (deixe em branco para manter)" : "Token"} className="input" autoComplete="off" />
        {has("melhorenvio") && <label className="text-sm"><input type="checkbox" name="melhorenvio_off" /> Desativar</label>}
      </div>
      <div className="card space-y-2">
        <h2 className="font-semibold">SuperFrete {status("superfrete")}</h2>
        <p className="text-xs text-gray-500">Token em SuperFrete → Integrações → Desenvolvedores.</p>
        <input name="superfrete_token" type="password" placeholder={has("superfrete") ? "•••••• (deixe em branco para manter)" : "Token"} className="input" autoComplete="off" />
        {has("superfrete") && <label className="text-sm"><input type="checkbox" name="superfrete_off" /> Desativar</label>}
      </div>
      <div className="card grid grid-cols-2 gap-2">
        <h2 className="col-span-2 font-semibold">Correios (contrato) {status("correios")}</h2>
        <p className="col-span-2 text-xs text-gray-500">Dados do Meu Correios / CWS: usuário, código de acesso às APIs e cartão de postagem.</p>
        <input name="correios_usuario" defaultValue={ce.usuario ?? ""} placeholder="Usuário (CNPJ ou login)" className="input" />
        <input name="correios_codigo_acesso" type="password" placeholder={ce.codigo_acesso ? "•••••• (manter)" : "Código de acesso"} className="input" autoComplete="off" />
        <input name="correios_cartao" defaultValue={ce.cartao ?? ""} placeholder="Cartão de postagem" className="input" />
        <input name="correios_contrato" defaultValue={ce.contrato ?? ""} placeholder="Contrato" className="input" />
        <input name="correios_dr" defaultValue={ce.dr ?? ""} placeholder="DR" className="input" />
        <input name="correios_servicos" defaultValue={ce.servicos ?? "03220,03298"} placeholder="Serviços (03220 SEDEX, 03298 PAC)" className="input" />
        {has("correios") && <label className="col-span-2 text-sm"><input type="checkbox" name="correios_off" /> Desativar</label>}
      </div>
    </ActionForm>
  );
}
