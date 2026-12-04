import { getSettings } from "@/lib/settings";
import { sendContact } from "@/app/actions/shop";

export const metadata = { title: "Contato" };

export default async function Contato({ searchParams }: PageProps<"/contato">) {
  const s = await getSettings();
  const sp = await searchParams;
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="mb-4 text-2xl font-bold">Contato</h1>
        <p className="text-gray-700">{s.contactAddress}</p>
        <p className="text-gray-700">{s.contactEmail}</p>
        {s.contactPhone && <p className="text-gray-700">{s.contactPhone}</p>}
      </div>
      <form action={sendContact} className="card space-y-3">
        {sp.enviado && <p className="rounded bg-green-50 p-2 text-sm text-green-800">Mensagem enviada. Responderemos em breve.</p>}
        <div><label className="label">Nome</label><input name="name" required className="input" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
        <div><label className="label">Mensagem</label><textarea name="message" required rows={5} className="input" /></div>
        <button className="btn">Enviar</button>
      </form>
    </div>
  );
}
