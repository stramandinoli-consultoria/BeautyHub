"use client";
import { useState } from "react";

/** Galeria da página de produto: miniaturas à esquerda (desktop) e imagem grande com zoom ao passar o mouse. */
export function ProductGallery({ images, alt }: { images: { big: string; small: string }[]; alt: string }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState<{ x: number; y: number } | null>(null);
  if (!images.length) return <div className="grid aspect-square place-items-center rounded-2xl border border-line bg-soft text-gray-400">Sem imagem</div>;
  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto md:max-h-[520px] md:w-20 md:flex-col md:overflow-y-auto">
          {images.map((img, n) => (
            <button key={n} onClick={() => setI(n)} aria-label={`Imagem ${n + 1}`} className={`aspect-square w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white md:w-full ${n === i ? "border-brand" : "border-line hover:border-gray-300"}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.small} alt="" className="h-full w-full object-contain p-1" />
            </button>
          ))}
        </div>
      )}
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-2xl border border-line bg-white"
        onMouseMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 }); }}
        onMouseLeave={() => setZoom(null)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={images[i].big} alt={alt} className="h-full w-full object-contain p-4 transition-transform duration-200" style={zoom ? { transform: "scale(1.8)", transformOrigin: `${zoom.x}% ${zoom.y}%` } : undefined} />
      </div>
    </div>
  );
}
