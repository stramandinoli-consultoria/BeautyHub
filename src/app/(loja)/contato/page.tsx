import { getConfig, rebrand } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { sendContact } from "@/app/actions/shop";

export const metadata = { title: "Contato" };

export default async function Contato() {
  const { site } = await getConfig();
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 md:grid-cols-2">
      <div>
        <h1 className="mb-4 text-2xl font-bold">Contato</h1>
        <div className="prose-content text-sm" dangerouslySetInnerHTML={{ __html: rebrand(site?.contact_text) }} />
        <ul className="mt-4 space-y-1 text-sm">
          {site?.contact_address && <li>📍 {site.contact_address}</li>}
          {site?.contact_email && <li>✉️ {site.contact_email}</li>}
          {site?.contact_phone && <li>📞 {site.contact_phone}</li>}
        </ul>
      </div>
      <ActionForm action={sendContact} submit="Enviar" className="card space-y-3">
        <div><label className="label">Nome</label><input name="name" required className="input" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
        <div><label className="label">Mensagem</label><textarea name="message" rows={5} required className="input" /></div>
      </ActionForm>
    </div>
  );
}
