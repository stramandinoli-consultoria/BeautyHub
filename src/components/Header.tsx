import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { mainCategories } from "@/lib/queries";
import { getSettings } from "@/lib/settings";
import { logout } from "@/app/actions/auth";

export async function Header() {
  const [user, cats, s] = await Promise.all([getCurrentUser(), mainCategories(), getSettings()]);
  const cartCount = user ? (await db.cartItem.aggregate({ where: { userId: user.id }, _sum: { quantity: true } }))._sum.quantity ?? 0 : 0;
  return (
    <header className="border-b border-gray-200">
      <div className="bg-ink text-xs text-gray-200">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-1.5">
          <nav className="flex gap-4">
            <Link href="/quem-somos" className="hover:text-white">Quem Somos</Link>
            <Link href="/blog" className="hover:text-white">Blog</Link>
            <Link href="/contato" className="hover:text-white">Contato</Link>
          </nav>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                {user.role === "ADMIN" && <Link href="/admin" className="font-semibold text-white">Painel Admin</Link>}
                {user.shop && <Link href="/dashboard" className="hover:text-white">Painel do Lojista</Link>}
                <Link href="/pedidos" className="hover:text-white">Olá, {user.firstName}</Link>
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
        <Link href="/" className="shrink-0 text-2xl font-extrabold tracking-tight text-brand">{s.siteName}</Link>
        <form action="/produtos" className="flex flex-1">
          <input name="q" placeholder="O que você procura?" className="input rounded-r-none" />
          <button className="btn rounded-l-none">Buscar</button>
        </form>
        <nav className="flex shrink-0 items-center gap-4 text-sm">
          <Link href="/lista-desejos" className="hover:text-brand">♡ Desejos</Link>
          <Link href="/carrinho" className="hover:text-brand">🛒 Carrinho ({cartCount})</Link>
          <Link href="/comece-a-vender" className="btn-outline">Venda conosco</Link>
        </nav>
      </div>
      <nav className="bg-brand text-sm text-white">
        <ul className="mx-auto flex max-w-7xl flex-wrap px-4">
          {cats.filter((c) => c.showOnMainMenu).map((c) => (
            <li key={c.id} className="group relative">
              <Link href={`/${c.slug}`} className="block px-3 py-2.5 hover:bg-brand-dark">{c.name}</Link>
              {c.children.length > 0 && (
                <ul className="invisible absolute left-0 z-20 min-w-48 rounded-b-md bg-white py-1 text-ink shadow-lg group-hover:visible">
                  {c.children.map((ch) => (
                    <li key={ch.id}><Link href={`/${ch.slug}`} className="block px-4 py-1.5 hover:bg-brand-light">{ch.name}</Link></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
          <li><Link href="/marcas" className="block px-3 py-2.5 hover:bg-brand-dark">Marcas</Link></li>
          <li><Link href="/lojas" className="block px-3 py-2.5 hover:bg-brand-dark">Lojas</Link></li>
        </ul>
      </nav>
    </header>
  );
}
