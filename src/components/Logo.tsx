import Link from "next/link";
import { SITE_NAME } from "@/lib/settings";

/** Marca em texto, no mesmo estilo da marca atual (caixa alta fina + linha de apoio). */
export function Logo({ light = true, tagline = "Market & Educational Hub" }: { light?: boolean; tagline?: string }) {
  return (
    <Link href="/" className={`group inline-flex shrink-0 flex-col leading-none ${light ? "text-white" : "text-ink"}`} aria-label={SITE_NAME}>
      <span className="font-display text-[24px] font-light md:text-[30px] uppercase tracking-[0.08em]">{SITE_NAME}</span>
      <span className="mt-1 flex items-center gap-2 font-display text-[10.5px] font-medium uppercase tracking-[0.22em] opacity-80">
        <span className="h-px w-4 bg-gradient-to-r from-brand to-accent" />{tagline}
      </span>
    </Link>
  );
}
