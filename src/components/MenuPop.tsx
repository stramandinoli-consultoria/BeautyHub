"use client";
import { useEffect, useRef, useState } from "react";

/**
 * Menu suspenso (details/summary) que flutua sobre a página em posição fixa,
 * para não ser cortado por tabelas com rolagem. Fecha ao clicar fora, rolar ou apertar Esc.
 */
export function MenuPop({ label, title, summaryClass = "btn-gray px-2.5", width = 208, children }: {
  label: React.ReactNode; title?: string; summaryClass?: string; width?: number; children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const [pos, setPos] = useState<React.CSSProperties>({});

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const close = (e: Event) => {
      if (!el.open) return;
      if (e.type === "keydown" && (e as KeyboardEvent).key !== "Escape") return;
      if (e.type === "mousedown" && el.contains(e.target as Node)) return;
      el.open = false;
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, []);

  const onToggle = () => {
    const el = ref.current;
    if (!el?.open) return;
    const r = el.querySelector("summary")!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const left = Math.max(8, Math.min(r.right - width, window.innerWidth - width - 8));
    setPos(below > 260 ? { top: r.bottom + 6, left, width } : { bottom: window.innerHeight - r.top + 6, left, width });
  };

  return (
    <details ref={ref} className="menu-pop" onToggle={onToggle}>
      <summary className={summaryClass} title={title}>{label}</summary>
      <div className="menu-pop-body" style={{ position: "fixed", ...pos }}>{children}</div>
    </details>
  );
}
