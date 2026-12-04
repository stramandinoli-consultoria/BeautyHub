import { requireSeller } from "@/lib/auth";
import { saveShopSettings } from "@/app/actions/seller";
import { Flash } from "@/components/PanelShell";

export default async function LojaConfig({ searchParams }: PageProps<"/dashboard/loja-configuracoes">) {
  const { shop } = await requireSeller();
  const sp = await searchParams;
  const f = (name: string, label: string, value: string | null) => <div><label className="label">{label}</label><input name={name} defaultValue={value ?? ""} className="input" /></div>;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Configurações da loja</h1>
      <Flash show={sp.salvo}>Alterações salvas.</Flash>
      <form action={saveShopSettings} className="card grid max-w-3xl gap-4 md:grid-cols-2">
        {f("name", "Nome da loja", shop.name)}
        {f("phone", "Telefone", shop.phone)}
        {f("zipCode", "CEP de origem", shop.zipCode)}
        <div className="md:col-span-2"><label className="label">Descrição da loja</label><textarea name="description" defaultValue={shop.description ?? ""} rows={3} className="input" /></div>
        {f("instagramUrl", "Instagram", shop.instagramUrl)}
        {f("facebookUrl", "Facebook", shop.facebookUrl)}
        {f("whatsappUrl", "WhatsApp (link)", shop.whatsappUrl)}
        {f("youtubeUrl", "YouTube", shop.youtubeUrl)}
        <div><label className="label">Modo férias</label><select name="vacationMode" defaultValue={shop.vacationMode ? "1" : "0"} className="input"><option value="0">Desativado</option><option value="1">Ativado (produtos ficam ocultos)</option></select></div>
        {f("vacationMessage", "Mensagem de férias", shop.vacationMessage)}
        <div className="md:col-span-2"><label className="label">Políticas da loja</label><textarea name="policies" defaultValue={shop.policies ?? ""} rows={4} className="input" /></div>
        <div><button className="btn">Salvar alterações</button></div>
      </form>
    </>
  );
}
