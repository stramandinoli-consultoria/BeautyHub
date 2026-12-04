import Link from "next/link";
import { logout } from "@/app/actions/auth";

export type NavGroup = { title?: string; links: [string, string][] };

export function PanelShell({ title, nav, userName, children }: { title: string; nav: NavGroup[]; userName: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <aside className="w-60 shrink-0 bg-ink text-sm text-gray-300">
        <div className="border-b border-white/10 p-4">
          <Link href="/" className="font-bold text-white">← Ver site</Link>
          <p className="mt-1 text-xs">{title}</p>
        </div>
        <nav className="p-2">
          {nav.map((g, i) => (
            <div key={i} className="mb-3">
              {g.title && <p className="px-3 py-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{g.title}</p>}
              {g.links.map(([href, label]) => (
                <Link key={href} href={href} className="block rounded px-3 py-1.5 hover:bg-white/10 hover:text-white">{label}</Link>
              ))}
            </div>
          ))}
        </nav>
      </aside>
      <div className="flex-1">
        <header className="flex items-center justify-end gap-4 border-b bg-white px-6 py-3 text-sm">
          <span>{userName}</span>
          <form action={logout}><button className="text-gray-500 hover:text-ink">Sair</button></form>
        </header>
        <main className="p-6">{children}</main>
      </div>
    </div>
  );
}

export function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return <div className="card"><p className="text-xs uppercase text-gray-500">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div>;
}

export function Flash({ show, children }: { show: unknown; children: React.ReactNode }) {
  return show ? <p className="mb-4 rounded bg-green-50 p-3 text-sm text-green-800">{children}</p> : null;
}
