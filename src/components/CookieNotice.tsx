"use client";
import { useState, useSyncExternalStore } from "react";

const subscribe = () => () => {};
export function CookieNotice({ text }: { text: string }) {
  const accepted = useSyncExternalStore(subscribe, () => localStorage.getItem("cookies-ok") === "1", () => true);
  const [hidden, setHidden] = useState(false);
  if (accepted || hidden) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-4 bg-white p-3 text-sm text-ink shadow-[0_-2px_10px_rgba(0,0,0,0.1)]">
      <span dangerouslySetInnerHTML={{ __html: text }} />
      <button className="btn btn-sm" onClick={() => { localStorage.setItem("cookies-ok", "1"); setHidden(true); }}>Aceitar cookies</button>
    </div>
  );
}
