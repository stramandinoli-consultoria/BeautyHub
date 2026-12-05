import { requireAdmin, displayName } from "@/lib/auth";
import { ADMIN_MENU, unlistedScreens } from "@/lib/admin-menu";
import { PanelShell, type MenuGroup } from "@/components/PanelShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireAdmin();
  const extra = unlistedScreens();
  const menu: MenuGroup[] = extra.length ? [...ADMIN_MENU, { title: "Outras tabelas", items: extra.map(([k, s]) => ({ href: `/admin/t/${k}`, label: s.title })) }] : ADMIN_MENU;
  return <PanelShell title="Painel administrativo" menu={menu} user={displayName(user)}>{children}</PanelShell>;
}
