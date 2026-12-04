import { requireSeller } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { saveShopSettings } from "@/app/actions/seller";

export default async function ShopSettings() {
  const u = await requireSeller();
  return (
    <ActionForm action={saveShopSettings} className="card grid gap-4 md:grid-cols-2">
      <h1 className="text-xl font-bold md:col-span-2">Configurações da loja</h1>
      <div><label className="label">Nome da loja</label><input name="shop_name" defaultValue={u.username ?? ""} className="input" /></div>
      <div><label className="label">Imposto fixo (%)</label><input name="fixed_vat_rate" defaultValue={u.fixed_vat_rate ?? 0} className="input" /></div>
      <div className="md:col-span-2"><label className="label">Descrição da loja</label><textarea name="about_me" defaultValue={u.about_me ?? ""} rows={4} className="input" /></div>
      <div className="md:col-span-2"><label className="label">Mensagem do modo férias</label><input name="vacation_message" defaultValue={u.vacation_message ?? ""} className="input" /></div>
      <div className="flex flex-wrap gap-4 text-sm md:col-span-2">
        <label><input type="checkbox" name="vacation_mode" defaultChecked={!!u.vacation_mode} /> Modo férias (produtos ficam indisponíveis)</label>
        <label><input type="checkbox" name="cash_on_delivery" defaultChecked={!!u.cash_on_delivery} /> Aceitar pagamento na entrega</label>
        <label><input type="checkbox" name="is_fixed_vat" defaultChecked={!!u.is_fixed_vat} /> Usar imposto fixo</label>
        <label><input type="checkbox" name="show_rss_feeds" defaultChecked={!!u.show_rss_feeds} /> Feed RSS</label>
      </div>
    </ActionForm>
  );
}
