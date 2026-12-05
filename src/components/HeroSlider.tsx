"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "@/components/Icons";

export type Slide = { id: number; image: string; mobile: string | null; link: string | null; title: string | null; description: string | null; button: string | null; color: string | null };

/** Slider da página inicial (tabela slider): imagem de desktop e de celular, troca automática, setas e pontos. */
export function HeroSlider({ slides, interval = 6000 }: { slides: Slide[]; interval?: number }) {
  const [i, setI] = useState(0);
  const paused = useRef(false);
  const go = useCallback((n: number) => setI((n + slides.length) % slides.length), [slides.length]);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => { if (!paused.current) setI((x) => (x + 1) % slides.length); }, interval);
    return () => clearInterval(t);
  }, [slides.length, interval]);
  if (!slides.length) return null;
  return (
    <section className="group relative overflow-hidden bg-ink" data-testid="slider" onMouseEnter={() => (paused.current = true)} onMouseLeave={() => (paused.current = false)}>
      <div className="flex transition-transform duration-700 ease-out" style={{ transform: `translateX(-${i * 100}%)` }}>
        {slides.map((s, n) => (
          <a key={s.id} href={s.link || undefined} className="relative block w-full shrink-0" aria-hidden={n !== i} tabIndex={n === i ? 0 : -1}>
            <picture>
              {s.mobile && <source media="(max-width: 767px)" srcSet={s.mobile} />}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={s.image} alt={s.title ?? ""} className="block aspect-[16/9] w-full object-cover md:aspect-[1920/600]" loading={n === 0 ? "eager" : "lazy"} fetchPriority={n === 0 ? "high" : "auto"} />
            </picture>
            {(s.title || s.description) && (
              <div className="absolute inset-0 flex items-center">
                <div className="container-hub">
                  <div className="max-w-lg" style={{ color: s.color ?? "#fff" }}>
                    {s.title && <h2 className="font-display text-3xl font-semibold leading-tight drop-shadow md:text-5xl">{s.title}</h2>}
                    {s.description && <p className="mt-3 text-base opacity-90 md:text-lg">{s.description}</p>}
                    {s.button && <span className="btn-hub mt-6">{s.button}</span>}
                  </div>
                </div>
              </div>
            )}
          </a>
        ))}
      </div>
      {slides.length > 1 && (
        <>
          <button aria-label="Anterior" onClick={() => go(i - 1)} className="absolute left-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink opacity-0 shadow transition group-hover:opacity-100 md:grid"><ChevronLeft /></button>
          <button aria-label="Próximo" onClick={() => go(i + 1)} className="absolute right-4 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/80 text-ink opacity-0 shadow transition group-hover:opacity-100 md:grid"><ChevronRight /></button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {slides.map((s, n) => (
              <button key={s.id} aria-label={`Slide ${n + 1}`} onClick={() => go(n)} className={`h-2 rounded-full transition-all ${n === i ? "w-7 bg-white" : "w-2 bg-white/50 hover:bg-white/80"}`} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
