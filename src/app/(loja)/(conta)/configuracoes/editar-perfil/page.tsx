import { requireUser } from "@/lib/auth";
import { requestAccountDeletion, updateProfile } from "@/app/actions/account";

export const metadata = { title: "Configurações do Perfil" };

export default async function EditarPerfil({ searchParams }: PageProps<"/configuracoes/editar-perfil">) {
  const user = await requireUser("/configuracoes/editar-perfil");
  const sp = await searchParams;
  const f = (name: string, label: string, value: string | null) => (
    <div><label className="label">{label}</label><input name={name} defaultValue={value ?? ""} className="input" /></div>
  );
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Configurações do Perfil</h1>
      {sp.salvo && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-800">Alterações salvas.</p>}
      {(sp.exclusao || user.deletionRequested) && <p className="mb-3 rounded bg-yellow-50 p-2 text-sm">Pedido de exclusão de conta enviado ao marketplace.</p>}
      <form action={updateProfile} className="card grid max-w-2xl gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><label className="label">E-mail</label><input value={user.email} disabled className="input bg-gray-50" /></div>
        {f("firstName", "Primeiro nome", user.firstName)}
        {f("lastName", "Sobrenome", user.lastName)}
        {f("slug", "Slug do perfil", user.slug)}
        {f("phone", "Telefone", user.phone)}
        {f("taxId", "CPF/CNPJ", user.taxId)}
        {f("legalName", "Razão social", user.legalName)}
        {f("tradeName", "Nome fantasia", user.tradeName)}
        <div className="sm:col-span-2"><button className="btn">Salvar alterações</button></div>
      </form>
      {!user.deletionRequested && (
        <form action={requestAccountDeletion} className="mt-6"><button className="text-sm text-red-600 hover:underline">Solicitar exclusão da conta</button></form>
      )}
    </>
  );
}
