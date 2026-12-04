import Link from "next/link";
import { SITE_NAME } from "@/lib/settings";

export type MenuGroup = { title: string; items: { href: string; label: string }[] };

export function PanelShell({ title, menu, user, children }: { title: string; menu: MenuGroup[]; user: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-64 shrink-0 overflow-y-auto bg-ink p-3 text-sm">
        <Link href="/" className="mb-1 block px-3 py-2 text-lg font-bold text-white">{SITE_NAME}</Link>
        <div className="mb-3 px-3 text-xs text-gray-400">{title} · {user}</div>
        {menu.map((g) => (
          <div key={g.title} className="mb-3">
            <div className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.title}</div>
            {g.items.map((i) => <Link key={i.href} href={i.href} className="side-link">{i.label}</Link>)}
          </div>
        ))}
      </aside>
      <main className="min-w-0 flex-1 p-6">{children}</main>
    </div>
  );
}
