import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { pageHref } from "@/lib/catalog";
import { getConfig, rebrand, SITE_NAME } from "@/lib/settings";
import { subscribeNewsletter } from "@/app/actions/shop";

export async function Footer() {
  const [cfg, pages] = await Promise.all([
    getConfig(),
    db.pages.findMany({ where: { lang_id: LANG_ID, visibility: true, location: { in: ["information", "quick_links"] } }, orderBy: { page_order: "asc" } }),
  ]);
  const s = cfg.site;
  return (
    <footer className="mt-12 bg-ink text-sm text-gray-300">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 md:grid-cols-4">
        <div>
          <div className="mb-2 text-xl font-bold text-white">{SITE_NAME}</div>
          <div className="text-gray-400" dangerouslySetInnerHTML={{ __html: rebrand(s?.about_footer) }} />
          {s?.contact_email && <p className="mt-2">{s.contact_email}</p>}
          {s?.contact_phone && <p>{s.contact_phone}</p>}
        </div>
        <div>
          <div className="mb-2 font-semibold text-white">Links rápidos</div>
          <ul className="space-y-1">
            <li><Link href="/">Início</Link></li>
            <li><Link href="/blog">Blog</Link></li>
            <li><Link href="/contato">Contato</Link></li>
            <li><Link href="/comece-a-vender">Comece a vender</Link></li>
            {pages.filter((p) => p.location === "quick_links").map((p) => <li key={p.id}><Link href={pageHref(p)}>{p.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <div className="mb-2 font-semibold text-white">Informações</div>
          <ul className="space-y-1">
            <li><Link href="/central-de-ajuda">Central de Ajuda</Link></li>
            {pages.filter((p) => p.location === "information").map((p) => <li key={p.id}><Link href={pageHref(p)}>{p.title}</Link></li>)}
          </ul>
        </div>
        <div>
          <div className="mb-2 font-semibold text-white">Newsletter</div>
          <p className="mb-2 text-gray-400">Receba ofertas e novidades.</p>
          <form action={subscribeNewsletter} className="flex">
            <input name="email" type="email" required placeholder="Seu e-mail" className="input rounded-r-none bg-white text-ink" />
            <button className="btn rounded-l-none">Assinar</button>
          </form>
        </div>
      </div>
      <div className="border-t border-white/10 py-4 text-center text-xs text-gray-500">{rebrand(s?.copyright) || `© ${new Date().getFullYear()} ${SITE_NAME}`}</div>
    </footer>
  );
}
