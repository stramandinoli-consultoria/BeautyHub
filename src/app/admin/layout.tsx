import { requireAdmin, displayName } from "@/lib/auth";
import { ADMIN_GROUPS, ADMIN_SCREENS } from "@/lib/screens";
import { PanelShell, type MenuGroup } from "@/components/PanelShell";

export const dynamic = "force-dynamic";

const CUSTOM: Record<string, { href: string; label: string }[]> = {
  "Pedidos": [{ href: "/admin/pedidos", label: "Pedidos" }],
  "Contato e SAC": [{ href: "/admin/chamados", label: "Chamados de suporte" }],
  "Produtos": [
    { href: "/admin/produtos", label: "Produtos" }, { href: "/admin/produtos?lista=pendentes", label: "Produtos pendentes" },
    { href: "/admin/produtos?lista=destaque", label: "Produtos em destaque" }, { href: "/admin/produtos?lista=ofertas", label: "Ofertas especiais" },
    { href: "/admin/categorias", label: "Categorias" },
  ],
};

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  const menu: MenuGroup[] = [{ title: "Início", items: [{ href: "/admin", label: "Painel" }] }];
  for (const g of ADMIN_GROUPS) {
    menu.push({
      title: g,
      items: [...(CUSTOM[g] ?? []), ...Object.entries(ADMIN_SCREENS).filter(([, s]) => s.group === g).map(([k, s]) => ({ href: `/admin/t/${k}`, label: s.title }))],
    });
  }
  return <PanelShell title="Painel administrativo" menu={menu} user={displayName(user)}>{children}</PanelShell>;
}
