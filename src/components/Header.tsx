import Link from "next/link";
import { displayName, getCurrentUser, isAdmin, isVendor } from "@/lib/auth";
import { categoryTree, pageHref } from "@/lib/catalog";
import { readCart } from "@/lib/cart";
import { getConfig, SITE_NAME } from "@/lib/settings";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { logout } from "@/app/actions/auth";

export async function Header() {
  const [user, tree, cart, cfg, pages] = await Promise.all([
    getCurrentUser(), categoryTree(), readCart(), getConfig(),
    db.pages.findMany({ where: { lang_id: LANG_ID, visibility: true, location: "top_menu" }, orderBy: { page_order: "asc" } }),
  ]);
  const count = cart.reduce((a, l) => a + l.q, 0);
  const menu = tree.roots.filter((c) => c.show_on_main_menu).slice(0, cfg.general.menu_limit || 12);
  return (
    <header className="border-b border-gray-200">
      <div className="bg-ink text-xs text-gray-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <nav className="flex gap-4">
            {pages.map((p) => <Link key={p.id} href={pageHref(p)} className="hover:text-white">{p.title}</Link>)}
            {!pages.some((p) => pageHref(p) === "/blog") && <Link href="/blog" className="hover:text-white">Blog</Link>}
            {!pages.some((p) => pageHref(p) === "/contato") && <Link href="/contato" className="hover:text-white">Contato</Link>}
            <Link href="/central-de-ajuda" className="hover:text-white">Central de Ajuda</Link>
          </nav>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                {isAdmin(user) && <Link href="/admin" className="font-semibold text-white">Painel Admin</Link>}
                {isVendor(user) && <Link href="/dashboard" className="hover:text-white">Painel do Vendedor</Link>}
                <Link href="/pedidos" className="hover:text-white">Olá, {displayName(user)}</Link>
                <Link href="/mensagens" className="hover:text-white">Mensagens</Link>
                <form action={logout}><button className="hover:text-white">Sair</button></form>
              </>
            ) : (
              <>
                <Link href="/conecte-se" className="hover:text-white">Conecte-se</Link>
                <Link href="/registro" className="hover:text-white">Registro</Link>
              </>
            )}
          </div>
        </div>
      </div>
      <div className="mx-auto flex max-w-7xl items-center gap-6 px-4 py-4">
        <Link href="/" className="shrink-0 text-2xl font-extrabold tracking-tight text-brand">{SITE_NAME}</Link>
        <form action="/produtos" className="flex flex-1">
          <input name="search" placeholder="O que você está procurando?" className="input rounded-r-none" />
          <button className="btn rounded-l-none">Buscar</button>
        </form>
        <nav className="flex shrink-0 items-center gap-4 text-sm">
          <Link href="/lista-desejos" className="hover:text-brand">♡ Lista de desejos</Link>
          <Link href="/carrinho" className="hover:text-brand" data-testid="cart-link">🛒 Carrinho ({count})</Link>
          {!isVendor(user) && <Link href="/comece-a-vender" className="btn-outline">Venda agora</Link>}
        </nav>
      </div>
      <nav className="bg-brand text-sm text-white">
        <ul className="mx-auto flex max-w-7xl flex-wrap px-4">
          {menu.map((c) => (
            <li key={c.id} className="group relative">
              <Link href={`/${c.slug}`} className="block px-3 py-2.5 hover:bg-brand-dark">{c.name}</Link>
              {c.children.length > 0 && (
                <ul className="invisible absolute left-0 z-20 min-w-56 rounded-b-md bg-white py-1 text-ink shadow-lg group-hover:visible">
                  {c.children.map((ch) => (
                    <li key={ch.id}><Link href={`/${c.slug}/${ch.slug}`} className="block px-4 py-1.5 hover:bg-brand-light">{ch.name}</Link></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          {!menu.some((c) => c.slug.toLowerCase() === "marcas") && <li><Link href="/marcas" className="block px-3 py-2.5 hover:bg-brand-dark">Marcas</Link></li>}
          <li><Link href="/lojas" className="block px-3 py-2.5 hover:bg-brand-dark">Lojas</Link></li>
        </ul>
      </nav>
    </header>
  );
}
