import Link from "next/link";
import { mainCategories } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { subscribeNewsletter } from "@/app/actions/shop";
import { CookieNotice } from "./CookieNotice";

export async function Footer() {
  const [cats, s] = await Promise.all([mainCategories(), getSettings()]);
  const social = [
    ["Instagram", s.instagramUrl], ["Facebook", s.facebookUrl], ["TikTok", s.tiktokUrl], ["YouTube", s.youtubeUrl], ["WhatsApp", s.whatsappUrl],
  ].filter(([, u]) => u);
  return (
    <footer className="mt-16 bg-ink text-sm text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:grid-cols-4">
        <div>
          <h4 className="mb-3 font-semibold text-white">Categorias</h4>
          <ul className="space-y-1">{cats.map((c) => <li key={c.id}><Link href={`/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}</ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Marketplace</h4>
          <ul className="space-y-1">
            {[["/", "Home"], ["/lojas", "Lojas"], ["/como-funciona", "Como Funciona"], ["/contato", "Contato"], ["/programa-afiliado", "Programa de Afiliados"], ["/central-de-ajuda", "Atendimento ao Cliente (SAC)"]].map(([h, l]) => (
              <li key={h}><Link href={h} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Informação</h4>
          <ul className="space-y-1">
            {[["/frete-e-entregas", "Frete e Entregas"], ["/troca-e-devolucao", "Troca e Devolução"], ["/termos-e-condicoes", "Termos e Condições Gerais"], ["/termos-e-condicoes-lojas-parceiras", "Termos Loja Parceira"], ["/politica-de-privacidade", "Política de Privacidade"]].map(([h, l]) => (
              <li key={h}><Link href={h} className="hover:text-white">{l}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h4 className="mb-3 font-semibold text-white">Nossa Newsletter</h4>
          <p className="mb-2">Receba novidades e promoções.</p>
          <form action={subscribeNewsletter} className="flex">
            <input name="email" type="email" required placeholder="Seu e-mail" className="input rounded-r-none bg-white text-ink" />
            <button className="btn rounded-l-none">Assinar</button>
          </form>
          {social.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-3">{social.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noopener" className="hover:text-white">{n}</a>)}</div>
          )}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 text-xs md:flex-row md:justify-between">
          <span>© {new Date().getFullYear()} {s.siteName}. {s.companyInfo}</span>
          <span>{s.contactAddress} · {s.contactEmail}</span>
        </div>
      </div>
      {s.cookiesWarning === "1" && <CookieNotice />}
    </footer>
  );
}
