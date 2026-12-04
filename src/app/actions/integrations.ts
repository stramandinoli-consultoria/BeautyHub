"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { SHIPPING_PROVIDERS, type ShippingProvider } from "@/lib/shipping-apis";
import { importProducts, syncStock, type ErpName } from "@/lib/erp";
import type { FormState } from "@/components/ActionForm";

/** CEP de origem + credenciais das transportadoras do vendedor. Campo de token em branco mantém o atual. */
export async function saveShippingIntegrations(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  const zip = g("zip_code").replace(/\D/g, "");
  if (zip && zip.length !== 8) return { error: "CEP de origem inválido." };
  await db.users.update({ where: { id: user.id }, data: { zip_code: zip ? `${zip.slice(0, 5)}-${zip.slice(5)}` : null } });
  for (const prov of Object.keys(SHIPPING_PROVIDERS) as ShippingProvider[]) {
    const row = await db.shipping_integrations.findFirst({ where: { user_id: user.id, integration_name: prov } });
    if (fd.get(`${prov}_off`) === "on") { if (row) await db.shipping_integrations.delete({ where: { id: row.id } }); continue; }
    let token: string | null = null;
    if (prov === "correios") {
      const old = row?.access_token ? JSON.parse(row.access_token) : {};
      const c = { usuario: g("correios_usuario"), codigo_acesso: g("correios_codigo_acesso") || old.codigo_acesso || "", cartao: g("correios_cartao"), contrato: g("correios_contrato"), dr: g("correios_dr"), servicos: g("correios_servicos") || "03220,03298" };
      if (c.usuario && c.cartao) token = JSON.stringify(c);
      else if (c.usuario || c.cartao) return { error: "Correios: informe usuário, código de acesso e cartão de postagem." };
    } else token = g(`${prov}_token`) || null;
    if (!token) continue;
    if (row) await db.shipping_integrations.update({ where: { id: row.id }, data: { access_token: token, refresh_token: null, token_expires_at: null } });
    else await db.shipping_integrations.create({ data: { user_id: user.id, integration_name: prov, access_token: token, token_type: "Bearer" } });
  }
  revalidatePath("/dashboard/frete");
  return { ok: "Integrações de frete salvas." };
}

export async function saveErp(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  const erp = String(fd.get("erp")) as ErpName;
  if (erp !== "tiny" && erp !== "bling") return { error: "Escolha Tiny ou Bling." };
  const client_id = String(fd.get("client_id") ?? "").trim(), client_secret = String(fd.get("client_secret") ?? "").trim();
  const row = await db.erp_settings.findFirst({ where: { user_id: user.id } });
  if (!client_id || (!client_secret && !row?.client_secret)) return { error: "Informe Client ID e Client Secret do aplicativo criado no ERP." };
  const data = { erp, client_id, ...(client_secret ? { client_secret } : {}) };
  if (row) await db.erp_settings.update({ where: { id: row.id }, data: { ...data, ...(row.erp !== erp || row.client_id !== client_id ? { access_token: null, refresh_token: null, expires_at: null } : {}) } });
  else await db.erp_settings.create({ data: { ...data, user_id: user.id, expires_in: 0 } });
  revalidatePath("/dashboard/erp");
  return { ok: "Dados salvos. Agora clique em Conectar para autorizar." };
}

export async function erpAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireSeller();
  try {
    switch (String(fd.get("op"))) {
      case "sync": { const r = await syncStock(user.id, { prices: fd.get("prices") === "on" }); return { ok: `Estoque sincronizado: ${r.updated} itens atualizados, ${r.missing} SKUs não encontrados no ERP.` }; }
      case "import": {
        const cat = Number(fd.get("category_id"));
        if (!cat) return { error: "Escolha a categoria para os produtos importados." };
        const r = await importProducts(user.id, cat);
        return { ok: `${r.created} produtos importados como rascunho (de ${r.total} no ERP).` };
      }
      case "disconnect": await db.erp_settings.deleteMany({ where: { user_id: user.id } }); revalidatePath("/dashboard/erp"); return { ok: "ERP desconectado." };
    }
  } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
  return { error: "Ação inválida." };
}
