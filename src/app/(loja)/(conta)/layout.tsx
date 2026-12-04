import Link from "next/link";
import { requireUser } from "@/lib/auth";

const MENU = [
  ["/pedidos", "Meus pedidos"], ["/downloads", "Downloads"], ["/orcamentos", "Orçamentos"], ["/reembolsos", "Reembolsos"], ["/lista-desejos", "Lista de desejos"],
  ["/mensagens", "Mensagens"], ["/chamados", "Suporte"], ["/configuracoes", "Configurações"],
];

export default async function ContaLayout({ children }: LayoutProps<"/">) {
  await requireUser("/pedidos");
  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-8 md:flex-row">
      <aside className="w-full shrink-0 md:w-56">
        <nav className="card space-y-1 p-3 text-sm">{MENU.map(([href, label]) => <Link key={href} href={href} className="block rounded px-2 py-1.5 hover:bg-brand-light">{label}</Link>)}</nav>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
