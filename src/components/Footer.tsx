import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { categoryTree, pageHref } from "@/lib/catalog";
import { DEV_CREDIT, getConfig, rebrand, SITE_NAME } from "@/lib/settings";
import { subscribeNewsletter } from "@/app/actions/shop";
import { Logo } from "@/components/Logo";
import { CardIcon, ChatIcon, FacebookIcon, InstagramIcon, PercentIcon, ShieldIcon, TiktokIcon, TruckIcon, WhatsappIcon, YoutubeIcon } from "@/components/Icons";

const SOCIAL: [string, (p: { className?: string }) => React.JSX.Element, string][] = [
  ["instagram_url", InstagramIcon, "Instagram"], ["facebook_url", FacebookIcon, "Facebook"], ["tiktok_url", TiktokIcon, "TikTok"],
  ["youtube_url", YoutubeIcon, "YouTube"], ["whatsapp_url", WhatsappIcon, "WhatsApp"],
];
const PERKS = [
  [TruckIcon, "Envio rápido e seguro", "para todo o Brasil"],
  [CardIcon, "Parcele em até 3x", "sem juros no cartão"],
  [PercentIcon, "Desconto no PIX", "pagamento aprovado na hora"],
  [ChatIcon, "Atendimento humanizado", "via WhatsApp"],
] as const;

export async function Footer() {
  const [cfg, pages, tree] = await Promise.all([
    getConfig(),
    db.pages.findMany({ where: { lang_id: LANG_ID, visibility: true, location: { in: ["information", "quick_links"] } }, orderBy: { page_order: "asc" } }),
    categoryTree(),
  ]);
  const s = cfg.site;
  const cats = tree.roots.filter((c) => c.show_on_main_menu).slice(0, 12);
  const social = SOCIAL.filter(([k]) => cfg.social[k]);
  return (
    <footer className="mt-16">
      <div className="border-y border-line bg-soft">
        <div className="container-hub grid grid-cols-2 gap-6 py-7 lg:grid-cols-4">
          {PERKS.map(([Icon, a, b]) => (
            <div key={a} className="flex items-center gap-3">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-hub text-white"><Icon className="h-5 w-5" /></span>
              <span className="text-sm leading-tight"><b className="block font-display font-semibold text-ink">{a}</b><span className="text-gray-500">{b}</span></span>
            </div>
          ))}
        </div>
      </div>
      <div className="bg-ink text-sm text-white/70">
        <div className="container-hub grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
          <div>
            <Logo />
            <div className="mt-5 max-w-sm leading-relaxed [&_strong]:text-white" dangerouslySetInnerHTML={{ __html: rebrand(s?.about_footer) }} />
            {social.length > 0 && (
              <div className="mt-5 flex gap-2">
                {social.map(([k, Icon, label]) => (
                  <a key={k} href={cfg.social[k]} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full border border-white/20 transition hover:border-transparent hover:bg-accent hover:text-white"><Icon className="h-4 w-4" /></a>
                ))}
              </div>
            )}
          </div>
          <div>
            <div className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.15em] text-white">Categorias</div>
            <ul className="space-y-2">{cats.map((c) => <li key={c.id}><Link href={`/${c.slug}`} className="hover:text-white">{c.name}</Link></li>)}</ul>
          </div>
          <div className="space-y-8">
            <div>
              <div className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.15em] text-white">Marketplace</div>
              <ul className="space-y-2">
                <li><Link href="/" className="hover:text-white">Home</Link></li>
                <li><Link href="/lojas" className="hover:text-white">Lojas</Link></li>
                <li><Link href="/comece-a-vender" className="hover:text-white">Venda conosco</Link></li>
                <li><Link href="/contato" className="hover:text-white">Contato</Link></li>
                <li><Link href="/central-de-ajuda" className="hover:text-white">Atendimento ao Cliente (SAC)</Link></li>
                {pages.filter((p) => p.location === "quick_links" && !["/", "/lojas", "/contato", "/comece-a-vender", "/central-de-ajuda"].includes(pageHref(p))).map((p) => <li key={p.id}><Link href={pageHref(p)} className="hover:text-white">{p.title}</Link></li>)}
              </ul>
            </div>
            <div>
              <div className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.15em] text-white">Informação</div>
              <ul className="space-y-2">{pages.filter((p) => p.location === "information").map((p) => <li key={p.id}><Link href={pageHref(p)} className="hover:text-white">{p.title}</Link></li>)}</ul>
            </div>
          </div>
          <div>
            <div className="mb-4 font-display text-xs font-semibold uppercase tracking-[0.15em] text-white">Nossa newsletter</div>
            <p className="mb-3">Obtenha todas as informações mais recentes sobre produtos e ofertas.</p>
            <form action={subscribeNewsletter} className="space-y-2">
              <input name="email" type="email" required placeholder="Digite seu e-mail" className="h-11 w-full rounded-lg border border-white/15 bg-white/5 px-3 text-white placeholder:text-white/40 focus:border-accent focus:outline-none" />
              <button className="btn-hub h-11 w-full">Se inscrever</button>
            </form>
            <div className="mt-6 flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              {["PIX", "VISA", "Mastercard", "Elo", "Amex", "Boleto"].map((m) => <span key={m} className="rounded-md bg-white px-2 py-1 text-ink">{m}</span>)}
            </div>
            <p className="mt-4 flex items-center gap-2 text-xs"><ShieldIcon className="h-4 w-4 text-accent" /> Site seguro · pagamentos processados pelo Asaas</p>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-hub flex flex-col items-center justify-between gap-2 py-5 text-xs text-white/50 md:flex-row">
            <span>{rebrand(s?.copyright) || `© ${new Date().getFullYear()} ${SITE_NAME}. Todos os direitos reservados.`}</span>
            {(s?.contact_address || s?.contact_email) && <span>{[...new Set([s?.contact_address, s?.contact_email].filter(Boolean))].join(" · ")}</span>}
            <span>
              Desenvolvido por{" "}
              <a href={DEV_CREDIT.url} target="_blank" rel="noopener" className="font-semibold text-white/80 underline-offset-2 transition hover:text-white hover:underline">{DEV_CREDIT.name}</a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
