import { getSettings, type Settings } from "@/lib/settings";
import { saveSettingsAction } from "@/app/actions/admin";
import { Flash } from "@/components/PanelShell";

const GROUPS: [string, [keyof Settings, string, ("text" | "yesno" | "textarea")?][]][] = [
  ["Geral", [["siteName", "Nome da aplicação"], ["siteTitle", "Título do site"], ["siteDescription", "Descrição do site", "textarea"], ["companyInfo", "Rodapé: razão social e CNPJ"]]],
  ["Contato", [["contactEmail", "E-mail"], ["contactPhone", "Telefone"], ["contactAddress", "Endereço"]]],
  ["Redes sociais", [["instagramUrl", "Instagram"], ["facebookUrl", "Facebook"], ["tiktokUrl", "TikTok"], ["youtubeUrl", "YouTube"], ["whatsappUrl", "WhatsApp"]]],
  ["Vendas", [["commissionRate", "Comissão do marketplace (%)"], ["flatShipping", "Frete padrão por loja (R$)"], ["freeShippingAbove", "Frete grátis acima de (R$)"], ["requireProductApproval", "Aprovar produtos antes de publicar", "yesno"], ["guestCheckout", "Checkout de convidado", "yesno"]]],
  ["Site", [["cookiesWarning", "Mostrar aviso de cookies", "yesno"]]],
];

export default async function Configuracoes({ searchParams }: PageProps<"/admin/configuracoes">) {
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Configurações gerais</h1>
      <Flash show={sp.salvo}>Configurações salvas.</Flash>
      <form action={saveSettingsAction} className="max-w-3xl space-y-6">
        {GROUPS.map(([title, fields]) => (
          <div key={title} className="card grid gap-3 md:grid-cols-2">
            <h2 className="font-bold md:col-span-2">{title}</h2>
            {fields.map(([k, label, type]) => (
              <div key={k} className={type === "textarea" ? "md:col-span-2" : ""}>
                <label className="label">{label}</label>
                {type === "yesno" ? <select name={k} defaultValue={s[k]} className="input"><option value="1">Sim</option><option value="0">Não</option></select>
                  : type === "textarea" ? <textarea name={k} defaultValue={s[k]} rows={2} className="input" />
                  : <input name={k} defaultValue={s[k]} className="input" />}
              </div>
            ))}
          </div>
        ))}
        <div className="card text-sm text-gray-600">
          <h2 className="mb-1 font-bold text-ink">Integrações (próxima etapa)</h2>
          Gateways de pagamento (Pagar.me, Asaas, Mercado Pago), frete (Correios, Melhor Envio, SuperFrete), ERP (Tiny, Bling), e-mail SMTP e armazenamento S3 são configurados por variáveis de ambiente quando forem conectados.
        </div>
        <button className="btn">Salvar alterações</button>
      </form>
    </>
  );
}
