import Link from "next/link";
import { requireUser } from "@/lib/auth";

export default async function ContaLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/pedidos");
  const links = [
    ["/pedidos", "Pedidos"], ["/mensagens", "Mensagens"], ["/carteira", "Carteira"], ["/lista-desejos", "Lista de Desejos"],
    ["/configuracoes/editar-perfil", "Configurações do Perfil"],
    ...(user.shop?.status === "APPROVED" ? [["/dashboard", "Painel do Lojista"]] : []),
    ...(user.role === "ADMIN" ? [["/admin", "Painel Admin"]] : []),
  ];
  return (
    <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 md:grid-cols-[220px_1fr]">
      <aside className="space-y-1">
        <p className="mb-3 font-bold">{user.firstName} {user.lastName}</p>
        {links.map(([h, l]) => <Link key={h} href={h} className="block rounded px-3 py-2 text-sm hover:bg-brand-light">{l}</Link>)}
      </aside>
      <div>{children}</div>
    </div>
  );
}
