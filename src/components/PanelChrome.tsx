"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import {
  BoxIcon, ChevronDown, CloseIcon, CogIcon, ExternalIcon, GridIcon, HeadsetIcon, LogoutIcon, MegaphoneIcon, MenuIcon,
  PaletteIcon, PlugIcon, ReceiptIcon, SearchIcon, StoreIcon, TruckIcon, UsersIcon, WalletIcon,
} from "@/components/Icons";
import type { MenuGroup } from "@/components/PanelShell";

const GROUP_ICON: Record<string, (p: { className?: string }) => React.ReactNode> = {
  "Início": GridIcon, "Personalize": PaletteIcon, "Lojas e Usuários": UsersIcon, "Pedidos": ReceiptIcon, "Vendas": ReceiptIcon,
  "Produtos": BoxIcon, "Financeiro": WalletIcon, "Marketing": MegaphoneIcon, "Contato e SAC": HeadsetIcon, "Configurações": CogIcon,
  "Envio": TruckIcon, "Loja": StoreIcon, "Integrações": PlugIcon,
};

/** O link está ativo quando o caminho bate e, se o link tiver ?query, todos os parâmetros dela também batem. */
function isActive(href: string, path: string, sp: URLSearchParams) {
  const [p, q] = href.split("?");
  if (p !== path) return false;
  const want = new URLSearchParams(q ?? "");
  if (![...want.keys()].length) return ![...sp.keys()].some((k) => ["lista", "status", "tab"].includes(k));
  return [...want].every(([k, v]) => sp.get(k) === v);
}

export function PanelChrome({
  title, menu, user, home, siteName, logout, credit, children,
}: {
  title: string; menu: MenuGroup[]; user: string; home: string; siteName: string;
  logout: () => Promise<void>; credit: { name: string; url: string }; children: React.ReactNode;
}) {
  const path = usePathname();
  const sp = useSearchParams();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const activeGroup = menu.find((g) => g.items.some((i) => isActive(i.href, path, sp)))?.title
    ?? menu.find((g) => g.items.some((i) => i.href !== home && path.startsWith(i.href.split("?")[0])))?.title;
  const [open, setOpen] = useState<Set<string>>(() => new Set(activeGroup ? [activeGroup] : []));

  // Ao trocar de página: fecha o menu no celular e abre o grupo da página atual.
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) {
    setSeenPath(path);
    setMobileOpen(false);
    if (activeGroup && !open.has(activeGroup)) setOpen(new Set(open).add(activeGroup));
  }

  const f = filter.trim().toLowerCase();
  const groups = useMemo(
    () => menu.map((g) => ({ ...g, items: f ? g.items.filter((i) => `${g.title} ${i.label}`.toLowerCase().includes(f)) : g.items })).filter((g) => g.items.length),
    [menu, f],
  );
  const current = menu.flatMap((g) => g.items.map((i) => ({ ...i, group: g.title }))).find((i) => isActive(i.href, path, sp));
  const initials = user.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

  const toggle = (t: string) => setOpen((s) => { const n = new Set(s); if (n.has(t)) n.delete(t); else n.add(t); return n; });

  return (
    <div className="panel flex min-h-screen bg-[#f4f5fa]">
      {mobileOpen && <button aria-label="Fechar menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-30 bg-ink/50 backdrop-blur-[2px] lg:hidden" />}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[272px] shrink-0 flex-col bg-[#0b1220] text-slate-300 transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="relative overflow-hidden px-5 pb-5 pt-6">
          <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-brand/40 blur-3xl" />
          <div className="pointer-events-none absolute -left-10 top-6 h-32 w-32 rounded-full bg-accent/25 blur-3xl" />
          <div className="relative flex items-center justify-between">
            <Link href={home} className="flex items-center gap-3">
              <span className="grid h-9 w-9 place-items-center rounded-xl text-sm font-bold text-white shadow-lg shadow-brand/30" style={{ backgroundImage: "linear-gradient(135deg,#7b2cbf,#f0386b)" }}>
                {siteName.slice(0, 1)}
              </span>
              <span className="leading-tight">
                <span className="block font-display text-[15px] font-semibold tracking-wide text-white">{siteName}</span>
                <span className="block text-[11px] text-slate-400">{title}</span>
              </span>
            </Link>
            <button onClick={() => setMobileOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden" aria-label="Fechar menu"><CloseIcon /></button>
          </div>
          <label className="relative mt-5 block">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Buscar no menu..."
              className="w-full rounded-xl border border-white/10 bg-white/5 py-2 pl-9 pr-3 text-sm text-white placeholder:text-slate-500 focus:border-brand/60 focus:bg-white/10 focus:outline-none"
            />
          </label>
        </div>

        <nav className="panel-scroll flex-1 overflow-y-auto px-3 pb-6">
          {groups.map((g) => {
            const Icon = GROUP_ICON[g.title] ?? GridIcon;
            const single = g.items.length === 1 && g.title === "Início" && !f;
            const isOpen = !!f || open.has(g.title);
            const hasActive = g.items.some((i) => isActive(i.href, path, sp));
            if (single || (g.title === "Início" && !f)) {
              return (
                <div key={g.title} className="mb-2 space-y-0.5">
                  {g.items.map((i) => {
                    const a = isActive(i.href, path, sp);
                    return (
                      <Link key={i.href} href={i.href} className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${a ? "bg-white text-ink shadow-sm" : "text-slate-300 hover:bg-white/5 hover:text-white"}`}>
                        {i.href === home ? <Icon className={`h-[18px] w-[18px] ${a ? "text-brand" : "text-slate-400 group-hover:text-white"}`} /> : <ExternalIcon className="h-[18px] w-[18px] text-slate-400 group-hover:text-white" />}
                        {i.label}
                      </Link>
                    );
                  })}
                </div>
              );
            }
            return (
              <div key={g.title} className="mb-0.5">
                <button
                  onClick={() => toggle(g.title)}
                  className={`group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-white/5 hover:text-white ${hasActive ? "text-white" : "text-slate-300"}`}
                  aria-expanded={isOpen}
                >
                  <Icon className={`h-[18px] w-[18px] ${hasActive ? "text-accent" : "text-slate-400 group-hover:text-white"}`} />
                  <span className="flex-1">{g.title}</span>
                  <span className="rounded-md bg-white/5 px-1.5 text-[10px] font-semibold text-slate-400">{g.items.length}</span>
                  <ChevronDown className={`h-4 w-4 text-slate-500 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                <div className={`grid transition-[grid-template-rows] duration-200 ${isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}>
                  <div className="overflow-hidden">
                    <div className="my-1 ml-[21px] space-y-0.5 border-l border-white/10 pl-3">
                      {g.items.map((i) => {
                        const a = isActive(i.href, path, sp);
                        return (
                          <Link
                            key={i.href} href={i.href}
                            className={`relative block rounded-lg px-3 py-1.5 text-[13px] transition ${a ? "bg-gradient-to-r from-brand/30 to-transparent font-medium text-white before:absolute before:-left-[13px] before:top-1/2 before:h-5 before:w-[2px] before:-translate-y-1/2 before:rounded-full before:bg-accent" : "text-slate-400 hover:bg-white/5 hover:text-white"}`}
                          >
                            {i.label}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
          {!groups.length && <p className="px-3 py-6 text-center text-sm text-slate-500">Nada encontrado para “{filter}”.</p>}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-bold text-white">{initials}</span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium text-white">{user}</span>
              <span className="block text-[11px] text-slate-400">{title}</span>
            </span>
            <form action={logout}>
              <button title="Sair" className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white"><LogoutIcon className="h-[18px] w-[18px]" /></button>
            </form>
          </div>
          <a href={credit.url} target="_blank" rel="noopener" className="mt-2 block text-center text-[11px] text-slate-500 transition hover:text-slate-300">
            Desenvolvido por <span className="font-semibold text-slate-400">{credit.name}</span>
          </a>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200/70 bg-white/80 px-4 backdrop-blur-md md:px-8">
          <button onClick={() => setMobileOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Abrir menu"><MenuIcon /></button>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs text-slate-400">
              <span>{title}</span>
              {current && current.group !== "Início" && <><span>/</span><span>{current.group}</span></>}
            </div>
            <div className="truncate font-display text-[15px] font-semibold text-ink">{current?.label ?? "Painel"}</div>
          </div>
          <Link href="/" target="_blank" className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:border-brand/40 hover:text-brand sm:inline-flex">
            <StoreIcon className="h-4 w-4" /> Ver loja
          </Link>
          <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-brand to-accent text-xs font-bold text-white ring-4 ring-brand/10" title={user}>{initials}</span>
        </header>
        <main className="panel-main min-w-0 flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
      </div>
    </div>
  );
}
