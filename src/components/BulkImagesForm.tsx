"use client";
import { useState } from "react";

type R = { sku: string; file: string; result: "ok" | "erro"; detail: string };

/** Envio de imagens em massa com barra de progresso e tabela de resultado (SKU, Arquivo, Resultado, Detalhe). */
export function BulkImagesForm() {
  const [source, setSource] = useState<"zip" | "images" | "folder">("zip");
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [rows, setRows] = useState<R[]>([]);
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setBusy(true); setError(""); setRows([]); setProgress(0);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/produtos/imagens-em-massa");
    xhr.upload.onprogress = (ev) => ev.lengthComputable && setProgress(Math.round((ev.loaded / ev.total) * 100));
    xhr.onload = () => {
      setBusy(false); setProgress(100);
      try { const r = JSON.parse(xhr.responseText); if (r.error) setError(r.error); else setRows(r.results); } catch { setError("Resposta inválida do servidor."); }
    };
    xhr.onerror = () => { setBusy(false); setError("Falha no envio."); };
    xhr.send(fd);
  };
  const ok = rows.filter((r) => r.result === "ok").length;
  return (
    <form onSubmit={submit} className="card space-y-4" data-testid="bulk-images-form">
      <div className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
        Nomeie cada arquivo com o SKU do produto ou com o SKU pai seguido da cor. A primeira imagem usa <b>ABC123.jpg</b>. As seguintes usam <b>ABC123 (1).jpg</b>, <b>ABC123 (2).webp</b> e assim por diante.
        Pode enviar um ZIP, selecionar imagens ou escolher uma pasta; subpastas são aceitas e o SKU é identificado pelo nome do arquivo.
        Para fotos por cor, use <b>A323-AMARELO.jpg</b> e <b>A323-AMARELO (1).jpg</b>: SKU pai + hífen + nome da cor cadastrada, sem o tamanho. Todos os tamanhos dessa cor usam as mesmas fotos. A cor deve estar cadastrada como variação principal.
      </div>
      <div>
        <p className="label">Quando o SKU já tiver imagens</p>
        <div className="flex gap-5 text-sm">
          <label className="inline-flex items-center gap-2"><input type="radio" name="mode" value="add" defaultChecked className="accent-brand" /> Adicionar imagens</label>
          <label className="inline-flex items-center gap-2"><input type="radio" name="mode" value="replace" className="accent-brand" /> Substituir imagens</label>
        </div>
      </div>
      <div>
        <p className="label">Origem das imagens</p>
        <div className="flex flex-wrap gap-5 text-sm">
          {([["zip", "Arquivo ZIP (até 500 MB)"], ["images", "Imagens (até 20 arquivos)"], ["folder", "Pasta de imagens (até 20 arquivos)"]] as const).map(([v, l]) => (
            <label key={v} className="inline-flex items-center gap-2"><input type="radio" checked={source === v} onChange={() => setSource(v)} className="accent-brand" /> {l}</label>
          ))}
        </div>
      </div>
      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-emerald-500 px-3 py-2 text-sm font-semibold text-white hover:bg-emerald-600">
        {source === "zip" ? "Selecione o arquivo ZIP" : source === "folder" ? "Selecione a pasta" : "Selecione as imagens"}
        {source === "zip" && <input key="zip" type="file" name="files" accept=".zip,application/zip" className="sr-only" required />}
        {source === "images" && <input key="img" type="file" name="files" multiple accept=".jpg,.jpeg,.png,.webp,.gif,image/jpeg,image/png,image/webp,image/gif" className="sr-only" required />}
        {/* @ts-expect-error webkitdirectory não está nos tipos do React */}
        {source === "folder" && <input key="dir" type="file" name="files" multiple webkitdirectory="" directory="" className="sr-only" required />}
      </label>
      <p className="text-xs text-gray-500">JPEG, PNG, WEBP ou GIF. No envio direto, limite de 20 arquivos e 100 MB por imagem; use ZIP para lotes maiores.</p>
      <button disabled={busy} className="btn-hub">{busy ? "Enviando..." : "Enviar e iniciar processamento"}</button>
      <div className="h-2 overflow-hidden rounded bg-gray-100"><div className="h-full bg-brand transition-all" style={{ width: `${progress}%` }} /></div>
      <p className="text-xs text-gray-500">{progress}%</p>
      {error && <p className="rounded bg-red-50 p-2 text-sm text-red-700">{error}</p>}
      {rows.length > 0 && (
        <>
          <p className="text-sm">{ok} de {rows.length} imagens processadas com sucesso.</p>
          <table className="table" data-testid="bulk-images-result">
            <thead><tr><th>SKU</th><th>Arquivo</th><th>Resultado</th><th>Detalhe</th></tr></thead>
            <tbody>{rows.map((r, i) => <tr key={i}><td>{r.sku}</td><td>{r.file}</td><td className={r.result === "ok" ? "text-green-700" : "text-red-600"}>{r.result === "ok" ? "OK" : "Erro"}</td><td>{r.detail}</td></tr>)}</tbody>
          </table>
        </>
      )}
    </form>
  );
}
