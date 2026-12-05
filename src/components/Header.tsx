import Link from "next/link";
import { displayName, getCurrentUser, isAdmin, isVendor } from "@/lib/auth";
import { categoryTree, pageHref } from "@/lib/catalog";
import { readCart } from "@/lib/cart";
import { getConfig } from "@/lib/settings";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { logout } from "@/app/actions/auth";
import { Logo } from "@/components/Logo";
import { CartIcon, ChevronDown, HeartIcon, SearchIcon, StoreIcon, UserIcon } from "@/components/Icons";

export async function Header() {
  const [user, tree, cart, cfg, pages] = await Promise.all([
    getCurrentUser(), categoryTree(), readCart(), getConfig(),
    db.pages.findMany({ where: { lang_id: LANG_ID, visibility: true, location: "top_menu" }, orderBy: { page_order: "asc" } }),
  ]);
  const count = cart.reduce((a, l) => a + l.q, 0);
  const menu = tree.roots.filter((c) => c.show_on_main_menu).slice(0, cfg.general.menu_limit || 12);
  return (
    <header className="relative z-40 bg-ink text-white shadow-[0_6px_24px_-12px_rgba(13,27,42,0.6)]">
      <div className="border-b border-white/10 text-[13px]">
        <div className="container-hub flex h-9 items-center justify-between">
          <nav className="flex gap-5 text-white/80">
            {pages.map((p) => <Link key={p.id} href={pageHref(p)} className="hover:text-white">{p.title}</Link>)}
            {!pages.some((p) => pageHref(p) === "/blog") && <Link href="/blog" className="hover:text-white">Blog</Link>}
            <Link href="/central-de-ajuda" className="hidden hover:text-white sm:inline">Central de Ajuda</Link>
          </nav>
          <div className="flex items-center gap-4 text-white/80">
            {user ? (
              <div className="group relative">
                <button className="flex items-center gap-1.5 py-2 hover:text-white">
                  <span className="grid h-6 w-6 place-items-center rounded-full bg-white/15"><UserIcon className="h-3.5 w-3.5" /></span>
                  {displayName(user)} <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <div className="invisible absolute right-0 top-full z-50 w-52 overflow-hidden rounded-xl bg-white py-2 text-sm text-ink opacity-0 shadow-card transition group-hover:visible group-hover:opacity-100">
                  {isAdmin(user) && <Link href="/admin" className="block px-4 py-2 font-semibold hover:bg-soft">Painel Admin</Link>}
                  {isVendor(user) && <Link href="/dashboard" className="block px-4 py-2 hover:bg-soft">Painel do Vendedor</Link>}
                  <Link href="/pedidos" className="block px-4 py-2 hover:bg-soft">Meus pedidos</Link>
                  <Link href="/mensagens" className="block px-4 py-2 hover:bg-soft">Mensagens</Link>
                  <Link href="/lista-desejos" className="block px-4 py-2 hover:bg-soft">Lista de desejos</Link>
                  <Link href="/configuracoes" className="block px-4 py-2 hover:bg-soft">Configurações</Link>
                  <form action={logout} className="border-t border-line"><button className="w-full px-4 py-2 text-left hover:bg-soft">Sair</button></form>
                </div>
              </div>
            ) : (
              <>
                <Link href="/conecte-se" className="flex items-center gap-1.5 hover:text-white"><UserIcon className="h-4 w-4" /> Conecte-se</Link>
                <Link href="/registro" className="hover:text-white">Registro</Link>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="container-hub flex flex-wrap items-center gap-x-8 gap-y-3 py-4 md:flex-nowrap">
        <Logo />
        <form action="/produtos" className="order-last flex w-full md:order-none md:max-w-md md:flex-1 lg:max-w-lg">
          <label className="relative flex w-full items-center">
            <input name="search" placeholder="Pesquisar produtos, categorias ou marcas" className="h-11 w-full rounded-lg border-0 bg-[#f6f6f6] pl-4 pr-11 text-sm text-ink placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-accent/60" />
            <button aria-label="Buscar" className="absolute right-1 grid h-9 w-9 place-items-center rounded-md text-gray-500 hover:text-ink"><SearchIcon /></button>
          </label>
        </form>
        <nav className="ml-auto flex shrink-0 items-center gap-5 text-sm">
          <Link href="/carrinho" className="relative flex items-center gap-2 hover:text-accent" data-testid="cart-link">
            <span className="relative"><CartIcon className="h-6 w-6" />{count > 0 && <span className="absolute -right-2 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[10px] font-bold">{count}</span>}</span>
            <span className="hidden lg:inline">Carrinho ({count})</span>
          </Link>
          <Link href="/lista-desejos" className="flex items-center gap-2 hover:text-accent"><HeartIcon className="h-6 w-6" /><span className="hidden lg:inline">Lista de Desejos</span></Link>
          {isVendor(user) ? (
            <Link href="/dashboard" className="flex items-center gap-2 hover:text-accent"><StoreIcon className="h-6 w-6" /><span className="hidden lg:inline">Minha loja</span></Link>
          ) : (
            <Link href="/comece-a-vender" className="hidden rounded-lg border border-white/30 px-3 py-2 font-semibold sm:inline-block hover:border-accent hover:text-accent">Venda conosco</Link>
          )}
        </nav>
      </div>
      <nav className="border-t border-white/5 text-[14px]">
        <ul className="no-scrollbar container-hub flex items-center gap-1 overflow-x-auto md:overflow-visible">
          {menu.map((c) => (
            <li key={c.id} className="group relative shrink-0">
              <Link href={`/${c.slug}`} className="relative block px-2.5 py-3 text-white/90 after:absolute after:inset-x-2.5 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:rounded after:bg-gradient-to-r after:from-brand after:to-accent after:transition group-hover:text-white group-hover:after:scale-x-100">{c.name}</Link>
              {c.children.length > 0 && (
                <div className="invisible absolute left-0 top-full z-50 hidden min-w-64 rounded-b-xl bg-white p-4 text-ink opacity-0 shadow-card transition group-hover:visible group-hover:opacity-100 md:block">
                  <Link href={`/${c.slug}`} className="mb-2 block font-display text-sm font-semibold text-brand">Ver tudo em {c.name}</Link>
                  <ul className={`grid gap-x-6 gap-y-1 ${c.children.length > 8 ? "w-[480px] grid-cols-2" : ""}`}>
                    {c.children.map((ch) => (
                      <li key={ch.id}><Link href={`/${c.slug}/${ch.slug}`} className="block rounded px-2 py-1.5 text-sm hover:bg-soft hover:text-brand">{ch.name}</Link></li>
                    ))}
                  </ul>
                </div>
              )}
            </li>
          ))}
          {!menu.some((c) => c.slug.toLowerCase() === "marcas") && <li className="shrink-0"><Link href="/marcas" className="block px-2.5 py-3 text-white/90 hover:text-white">Marcas</Link></li>}
          <li className="shrink-0"><Link href="/lojas" className="block px-2.5 py-3 text-white/90 hover:text-white">Lojas</Link></li>
        </ul>
      </nav>
    </header>
  );
}
