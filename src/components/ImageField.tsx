"use client";
import { useState } from "react";

/** Campo de imagem igual ao do painel original: miniatura atual + botão "Selecione a imagem" + pré-visualização. */
export function ImageField({ name, src, size, accept = "image/png,image/jpeg,image/webp,image/gif", removable = true }: { name: string; src?: string | null; size?: string; accept?: string; removable?: boolean }) {
  const [preview, setPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [removed, setRemoved] = useState(false);
  const shown = preview ?? (removed ? null : src);
  return (
    <div className="space-y-2" data-testid={`image-field-${name}`}>
      {shown && (
        <div className="inline-block rounded-lg border border-gray-200 bg-[repeating-conic-gradient(#f3f4f6_0_25%,#fff_0_50%)] bg-[length:16px_16px] p-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={shown} alt="" className="max-h-40 max-w-full rounded object-contain" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-600">
          Selecione a imagem
          <input type="file" name={name} accept={accept} className="sr-only" onChange={(e) => {
            const f = e.target.files?.[0];
            setFileName(f?.name ?? "");
            setPreview(f ? URL.createObjectURL(f) : null);
          }} />
        </label>
        {size && <span className="text-xs text-gray-500">Tamanho recomendado: {size}</span>}
        {fileName && <span className="text-xs text-gray-600">{fileName}</span>}
        {removable && src && !preview && (
          <label className="inline-flex items-center gap-1 text-xs text-gray-500">
            <input type="checkbox" name={`${name}__remover`} value="1" onChange={(e) => setRemoved(e.target.checked)} className="h-3.5 w-3.5" /> Remover imagem
          </label>
        )}
      </div>
    </div>
  );
}
