"use client";
import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
export function CookieNotice({ text }: { text: string }) {
  const accepted = useSyncExternalStore(subscribe, () => localStorage.getItem("cookies-ok") === "1", () => true);
  const [hidden, setHidden] = useState(false);
  if (accepted || hidden) return null;
  return (
    <div className="fixed bottom-4 left-4 right-4 z-50 max-w-sm rounded-2xl border border-line bg-white p-5 text-sm leading-relaxed text-gray-600 shadow-card sm:right-auto">
      <button aria-label="Fechar" onClick={() => setHidden(true)} className="absolute right-3 top-2 text-lg text-gray-400 hover:text-ink">×</button>
      <div className="mb-1 font-display font-semibold text-ink">Aviso de Privacidade</div>
      <div className="[&_a]:text-brand [&_a]:underline" dangerouslySetInnerHTML={{ __html: text }} />
      <button className="btn mt-4 w-full" onClick={() => { localStorage.setItem("cookies-ok", "1"); setHidden(true); }}>Aceitar cookies</button>
    </div>
  );
}
