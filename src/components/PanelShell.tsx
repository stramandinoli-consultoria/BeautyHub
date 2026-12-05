import { Suspense } from "react";
import { DEV_CREDIT, SITE_NAME } from "@/lib/settings";
import { logout } from "@/app/actions/auth";
import { PanelChrome } from "@/components/PanelChrome";

export type MenuGroup = { title: string; items: { href: string; label: string }[] };

/** Moldura dos painéis (admin e vendedor): menu lateral recolhível, barra superior e área de conteúdo. */
export function PanelShell({ title, menu, user, children }: { title: string; menu: MenuGroup[]; user: string; children: React.ReactNode }) {
  const home = menu[0]?.items[0]?.href ?? "/";
  return (
    <Suspense>
      <PanelChrome title={title} menu={menu} user={user} home={home} siteName={SITE_NAME} logout={logout} credit={DEV_CREDIT}>
        {children}
      </PanelChrome>
    </Suspense>
  );
}
