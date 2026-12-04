import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { mediaUrl } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { changePassword, deleteAddress, requestAccountDeletion, updateProfile } from "@/app/actions/account";

export const metadata = { title: "Configurações" };

export default async function Config() {
  const user = await requireUser("/configuracoes");
  const [states, addresses] = await Promise.all([db.location_states.findMany({ where: { country_id: 30 }, orderBy: { name: "asc" } }), db.shipping_addresses.findMany({ where: { user_id: user.id } })]);
  return (
    <div className="space-y-6">
      <ActionForm action={updateProfile} className="card grid grid-cols-2 gap-3" testId="profile-form">
        <h1 className="col-span-2 text-xl font-bold">Atualizar perfil</h1>
        <div className="col-span-2 flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mediaUrl(user.avatar) ?? "/avatar.svg"} alt="" className="h-16 w-16 rounded-full object-cover" />
          <label className="text-sm">Foto<input type="file" name="avatar" accept="image/*" className="block text-xs" /></label>
          <label className="text-sm">Capa da loja<input type="file" name="cover_image" accept="image/*" className="block text-xs" /></label>
        </div>
        <div><label className="label">E-mail</label><input name="email" defaultValue={user.email ?? ""} className="input" /></div>
        <div><label className="label">Telefone</label><input name="phone_number" defaultValue={user.phone_number ?? ""} className="input" /></div>
        <div><label className="label">Nome</label><input name="first_name" defaultValue={user.first_name ?? ""} className="input" /></div>
        <div><label className="label">Sobrenome</label><input name="last_name" defaultValue={user.last_name ?? ""} className="input" /></div>
        <div><label className="label">CPF/CNPJ</label><input name="tax_registration_number" defaultValue={user.tax_registration_number ?? ""} className="input" /></div>
        <div><label className="label">CEP</label><input name="zip_code" defaultValue={user.zip_code ?? ""} className="input" /></div>
        <div><label className="label">Estado</label><select name="state_id" defaultValue={user.state_id ?? ""} className="select"><option value="">—</option>{states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
        <div><label className="label">Endereço</label><input name="address" defaultValue={user.address ?? ""} className="input" /></div>
        <div className="col-span-2"><label className="label">Sobre mim</label><textarea name="about_me" rows={3} defaultValue={user.about_me ?? ""} className="input" /></div>
        <div className="col-span-2 flex flex-wrap gap-4 text-sm">
          <label><input type="checkbox" name="show_email" defaultChecked={!!user.show_email} /> Mostrar e-mail</label>
          <label><input type="checkbox" name="show_phone" defaultChecked={!!user.show_phone} /> Mostrar telefone</label>
          <label><input type="checkbox" name="show_location" defaultChecked={!!user.show_location} /> Mostrar localização</label>
          <label><input type="checkbox" name="send_email_new_message" defaultChecked={!!user.send_email_new_message} /> E-mail ao receber mensagem</label>
        </div>
      </ActionForm>
      <div className="card">
        <h2 className="mb-3 font-semibold">Endereços de entrega</h2>
        {addresses.map((a) => (
          <div key={a.id} className="flex items-center justify-between border-b py-2 text-sm">
            <span><b>{a.title}</b> — {a.address}, {a.number}, {a.city}/{a.uf}</span>
            <form action={deleteAddress}><input type="hidden" name="id" value={a.id} /><button className="text-red-600">Excluir</button></form>
          </div>
        ))}
        <p className="mt-2 text-xs text-gray-500">Novos endereços são cadastrados no checkout.</p>
      </div>
      <ActionForm action={changePassword} submit="Alterar senha" className="card grid grid-cols-3 gap-3">
        <h2 className="col-span-3 font-semibold">Alterar senha</h2>
        <input name="old_password" type="password" placeholder="Senha atual" className="input" />
        <input name="password" type="password" placeholder="Nova senha" className="input" />
        <input name="confirm_password" type="password" placeholder="Confirmar" className="input" />
      </ActionForm>
      <ActionForm action={requestAccountDeletion} submit="Solicitar exclusão da conta" buttonClass="btn-danger" className="card space-y-2">
        <h2 className="font-semibold">Excluir conta</h2>
        <p className="text-sm text-gray-600">{user.account_delete_req ? "Sua solicitação já foi enviada e está em análise." : "A exclusão é analisada pela equipe."}</p>
      </ActionForm>
    </div>
  );
}
