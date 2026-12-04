import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isVendor } from "@/lib/auth";
import { getConfig, rebrand } from "@/lib/settings";
import { ActionForm, type FormState } from "@/components/ActionForm";
import { saveUpload } from "@/lib/upload";
import { serialize } from "@/lib/php";
import { emailShopRequest } from "@/lib/notify";

export const metadata = { title: "Comece a vender" };

async function shopRequest(_: FormState, fd: FormData): Promise<FormState> {
  "use server";
  const user = await getCurrentUser();
  if (!user) return { error: "Entre na sua conta primeiro." };
  const username = String(fd.get("shop_name") ?? "").trim();
  if (username.length < 3) return { error: "Informe o nome da loja." };
  const taken = await db.users.findFirst({ where: { username, id: { not: user.id } } });
  if (taken) return { error: "Já existe uma loja com esse nome." };
  if (!fd.get("terms")) return { error: "Aceite os termos para vendedores." };
  const docs: string[] = [];
  for (const f of fd.getAll("documents")) if (f instanceof File && f.size) docs.push(await saveUpload(f, "vendor_documents"));
  await db.users.update({
    where: { id: user.id },
    data: {
      username, first_name: String(fd.get("first_name") ?? ""), last_name: String(fd.get("last_name") ?? ""), phone_number: String(fd.get("phone_number") ?? ""),
      tax_registration_number: String(fd.get("tax_registration_number") ?? ""), about_me: String(fd.get("about_me") ?? ""), state_id: Number(fd.get("state_id")) || null,
      address: String(fd.get("address") ?? ""), zip_code: String(fd.get("zip_code") ?? ""), country_id: 30,
      is_active_shop_request: true, shop_request_date: new Date(), shop_request_reject_reason: null, vendor_documents: docs.length ? serialize(docs) : user.vendor_documents,
    },
  });
  await emailShopRequest(user.id);
  return { ok: "Solicitação enviada! Você será avisado quando sua loja for aprovada." };
}

export default async function ComeceAVender() {
  const user = await getCurrentUser();
  if (isVendor(user)) redirect("/dashboard");
  const [{ site }, states] = await Promise.all([getConfig(), db.location_states.findMany({ where: { country_id: 30 }, orderBy: { name: "asc" } })]);
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-2 text-2xl font-bold">Comece a vender</h1>
      <p className="mb-6 text-sm text-gray-600">Abra sua loja e venda para todo o Brasil.</p>
      {!user ? (
        <p className="card">Para abrir uma loja, <Link href="/conecte-se?next=/comece-a-vender" className="text-brand">entre</Link> ou <Link href="/registro" className="text-brand">crie sua conta</Link>.</p>
      ) : user.is_active_shop_request ? (
        <p className="card bg-yellow-50">Sua solicitação está em análise. Enviada em {user.shop_request_date?.toLocaleDateString("pt-BR")}.</p>
      ) : (
        <>
          {user.shop_request_reject_reason && <p className="mb-4 rounded bg-red-50 p-3 text-sm text-red-700">Solicitação anterior recusada: {user.shop_request_reject_reason}</p>}
          <ActionForm action={shopRequest} submit="Enviar solicitação" className="card space-y-3" testId="shop-request">
            <div><label className="label">Nome da loja</label><input name="shop_name" required defaultValue={user.username ?? ""} className="input" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Nome</label><input name="first_name" required defaultValue={user.first_name ?? ""} className="input" /></div>
              <div><label className="label">Sobrenome</label><input name="last_name" required defaultValue={user.last_name ?? ""} className="input" /></div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Telefone</label><input name="phone_number" required defaultValue={user.phone_number ?? ""} className="input" /></div>
              <div><label className="label">CPF/CNPJ</label><input name="tax_registration_number" required defaultValue={user.tax_registration_number ?? ""} className="input" /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div><label className="label">Estado</label><select name="state_id" className="select" defaultValue={user.state_id ?? ""}><option value="">Selecione</option>{states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
              <div><label className="label">CEP</label><input name="zip_code" defaultValue={user.zip_code ?? ""} className="input" /></div>
              <div><label className="label">Endereço</label><input name="address" defaultValue={user.address ?? ""} className="input" /></div>
            </div>
            <div><label className="label">Descrição da loja</label><textarea name="about_me" rows={3} defaultValue={user.about_me ?? ""} className="input" /></div>
            <div><label className="label">Documentos (contrato social, RG etc.)</label><input name="documents" type="file" multiple className="text-sm" /></div>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="terms" /> Li e aceito os <Link href="/termos-e-condicoes-lojas-parceiras" target="_blank" className="text-brand">termos para lojas parceiras</Link></label>
          </ActionForm>
        </>
      )}
      {site?.affiliate_description && <div className="prose-content mt-8 text-sm" dangerouslySetInnerHTML={{ __html: rebrand(site.affiliate_description) }} />}
    </div>
  );
}
