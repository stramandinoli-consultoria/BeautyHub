"use client";
import Link from "next/link";
import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "@/components/Icons";

/** Faixa horizontal com rolagem por setas (vitrines, marcas, banners em slider, blog). */
export function Carousel({ title, href, children, itemClass = "w-[46%] sm:w-[31%] lg:w-[calc(20%-13px)]", testId }: { title?: string; href?: string; children: React.ReactNode[]; itemClass?: string; testId?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const move = (dir: number) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.9, behavior: "smooth" });
  return (
    <section className="mt-12" data-testid={testId}>
      <div className="mb-4 flex items-center justify-between gap-4">
        {title ? <h2 className="font-display text-xl font-semibold text-ink md:text-[22px]">{title}</h2> : <span />}
        <div className="flex items-center gap-2">
          {href && <Link href={href} className="mr-2 text-sm font-semibold text-brand hover:text-accent">Ver tudo</Link>}
          <button aria-label="Anterior" onClick={() => move(-1)} className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink transition hover:border-ink hover:bg-ink hover:text-white"><ChevronLeft className="h-4 w-4" /></button>
          <button aria-label="Próximo" onClick={() => move(1)} className="grid h-8 w-8 place-items-center rounded-full border border-line text-ink transition hover:border-ink hover:bg-ink hover:text-white"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto px-1 pb-3 pt-1">
        {children.map((c, n) => <div key={n} className={`shrink-0 snap-start ${itemClass}`}>{c}</div>)}
      </div>
    </section>
  );
}
