"use client";
import { useEffect, useRef, useState } from "react";

const BTN: [string, string, string?][] = [
  ["bold", "B"], ["italic", "I"], ["underline", "U"], ["strikeThrough", "S"], ["|", ""],
  ["justifyLeft", "⯇"], ["justifyCenter", "≡"], ["justifyRight", "⯈"], ["justifyFull", "☰"], ["|", ""],
  ["insertOrderedList", "1."], ["insertUnorderedList", "•"], ["|", ""],
  ["formatBlock", "P", "p"], ["formatBlock", "H2", "h2"], ["formatBlock", "H3", "h3"], ["|", ""],
  ["createLink", "🔗"], ["insertImage", "🖼"], ["uploadImage", "⬆🖼"], ["removeFormat", "Tx"], ["undo", "↶"], ["redo", "↷"],
];
const TITLES: Record<string, string> = {
  bold: "Negrito", italic: "Itálico", underline: "Sublinhado", strikeThrough: "Tachado", justifyLeft: "Alinhar à esquerda", justifyCenter: "Centralizar",
  justifyRight: "Alinhar à direita", justifyFull: "Justificar", insertOrderedList: "Lista numerada", insertUnorderedList: "Lista com marcadores",
  formatBlock: "Formato", createLink: "Inserir link", insertImage: "Inserir imagem (URL)", uploadImage: "Adicionar imagem (enviar do computador)", removeFormat: "Limpar formatação", undo: "Desfazer", redo: "Refazer",
};

/** Editor de texto formatado (como o TinyMCE do painel original): barra de ferramentas, cor do texto, código-fonte HTML e tela cheia. */
export function RichText({ name, defaultValue = "", minHeight = 220 }: { name: string; defaultValue?: string; minHeight?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [html, setHtml] = useState(defaultValue);
  const [source, setSource] = useState(false);
  const [full, setFull] = useState(false);
  useEffect(() => { if (ref.current && !source) ref.current.innerHTML = html; }, [source]); // eslint-disable-line react-hooks/exhaustive-deps
  const upload = () => {
    const input = document.createElement("input");
    input.type = "file"; input.accept = "image/*";
    input.onchange = async () => {
      const f = input.files?.[0]; if (!f) return;
      const fd = new FormData(); fd.append("file", f);
      const r = await fetch("/api/upload-imagem", { method: "POST", body: fd }).then((x) => x.json()).catch(() => ({ error: "Falha no envio" }));
      if (r.error) { alert(r.error); return; }
      ref.current?.focus();
      document.execCommand("insertImage", false, r.url);
      setHtml(ref.current?.innerHTML ?? "");
    };
    input.click();
  };
  const exec = (cmd: string, arg?: string) => {
    if (cmd === "uploadImage") return upload();
    ref.current?.focus();
    if (cmd === "createLink" || cmd === "insertImage") { const u = prompt(cmd === "createLink" ? "Endereço do link (https://...)" : "Endereço da imagem (https://...)"); if (!u) return; arg = u; }
    document.execCommand(cmd, false, arg);
    setHtml(ref.current?.innerHTML ?? "");
  };
  return (
    <div className={`overflow-hidden rounded-lg border border-gray-300 bg-white ${full ? "fixed inset-4 z-[60] flex flex-col shadow-2xl" : ""}`}>
      <div className="flex flex-wrap items-center gap-0.5 border-b border-gray-200 bg-gray-50 px-2 py-1.5">
        <button type="button" title="Tela cheia" onClick={() => setFull(!full)} className="rounded px-2 py-1 text-sm hover:bg-gray-200">⛶</button>
        <button type="button" title="Código-fonte" onClick={() => setSource(!source)} className={`rounded px-2 py-1 font-mono text-xs hover:bg-gray-200 ${source ? "bg-gray-200" : ""}`}>&lt;/&gt;</button>
        <span className="mx-1 h-5 w-px bg-gray-300" />
        {BTN.map(([cmd, label, arg], i) => cmd === "|" ? <span key={i} className="mx-1 h-5 w-px bg-gray-300" /> : (
          <button key={i} type="button" disabled={source} title={TITLES[cmd]} onMouseDown={(e) => { e.preventDefault(); exec(cmd, arg); }}
            className={`min-w-7 rounded px-1.5 py-1 text-sm hover:bg-gray-200 disabled:opacity-40 ${cmd === "bold" ? "font-bold" : cmd === "italic" ? "italic" : cmd === "underline" ? "underline" : cmd === "strikeThrough" ? "line-through" : ""}`}>{label}</button>
        ))}
        <label title="Cor do texto" className="ml-1 flex items-center gap-1 rounded px-1.5 py-1 text-sm hover:bg-gray-200">A<input type="color" disabled={source} className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0" onChange={(e) => exec("foreColor", e.target.value)} /></label>
      </div>
      {source ? (
        <textarea value={html} onChange={(e) => setHtml(e.target.value)} className="block w-full flex-1 resize-y p-3 font-mono text-xs focus:outline-none" style={{ minHeight }} />
      ) : (
        <div ref={ref} contentEditable suppressContentEditableWarning onInput={(e) => setHtml(e.currentTarget.innerHTML)}
          className="prose-content flex-1 overflow-auto p-3 text-sm focus:outline-none [&_a]:text-brand [&_a]:underline [&_h2]:text-xl [&_h3]:text-lg [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:list-disc [&_ul]:pl-6" style={{ minHeight }} />
      )}
      <input type="hidden" name={name} value={html} />
    </div>
  );
}
