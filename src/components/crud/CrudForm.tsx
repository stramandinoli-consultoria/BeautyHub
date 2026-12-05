import Link from "next/link";
import { notFound } from "next/navigation";
import { editableColumns, getRow, getScreen, isLangValue, langEntry, meta } from "@/lib/crud";
import { label, SECRET_RE, type Column } from "@/lib/crud-meta";
import { centsToInput } from "@/lib/format";
import { unserialize } from "@/lib/php";
import { ActionForm } from "@/components/ActionForm";
import { ImageField } from "@/components/ImageField";
import { RichText } from "@/components/RichText";
import { mediaUrl } from "@/lib/settings";
import type { Screen } from "@/lib/screens";
import { saveCrud } from "@/app/actions/crud";

/* eslint-disable @typescript-eslint/no-explicit-any */
function toInputDate(v: any) {
  if (!(v instanceof Date)) return "";
  const d = new Date(v.getTime() - v.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 16);
}

function Field({ c, value, money, langKeys, s }: { c: Column; value: any; money: boolean; langKeys?: string[]; s: Screen }) {
  const name = c.name;
  const img = s.images?.[name];
  if (img) return <ImageField name={name} src={mediaUrl(typeof value === "string" ? value : null, img.folder)} size={img.size} />;
  if (s.colors?.includes(name)) return <input name={name} type="color" defaultValue={typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value) ? value : "#ffffff"} className="h-10 w-full cursor-pointer rounded border border-gray-300 p-1" />;
  if (s.selects?.[name]) return <select name={name} defaultValue={value ?? ""} className="select">{s.selects[name].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
  if (s.rich?.includes(name)) return <RichText name={name} defaultValue={typeof value === "string" ? value : ""} minHeight={320} />;
  const keys = langKeys ?? (isLangValue(value) ? Object.keys(langEntry(value)).filter((k) => k !== "lang_id") : null);
  if (keys?.length) {
    const e = langEntry(value);
    return (
      <div className="space-y-2">
        {keys.map((k) => {
          const v = e[k];
          return Array.isArray(v) ? (
            <textarea key={k} name={`${name}__${k}`} defaultValue={v.join("\n")} rows={4} className="input" placeholder={`${k} (um por linha)`} />
          ) : (
            <input key={k} name={`${name}__${k}`} defaultValue={String(v ?? "")} className="input" placeholder={k} />
          );
        })}
      </div>
    );
  }
  if (c.type === "boolean") return <input type="checkbox" name={name} defaultChecked={!!value} className="h-4 w-4" />;
  if (c.enumValues) return <select name={name} defaultValue={value ?? ""} className="select">{c.nullable && <option value="">—</option>}{c.enumValues.map((e) => <option key={e}>{e}</option>)}</select>;
  if (SECRET_RE.test(name)) return <input name={name} type="password" autoComplete="new-password" placeholder={value ? "•••••• (deixe em branco para manter)" : ""} className="input" />;
  if (money) return <input name={name} defaultValue={value === null || value === undefined ? "" : centsToInput(value)} className="input" placeholder="0,00" inputMode="decimal" />;
  if (["int2", "int4", "int8", "float4", "float8", "numeric"].includes(c.udt)) return <input name={name} type="number" step="any" defaultValue={value === null || value === undefined ? "" : String(value)} className="input" />;
  if (c.type.startsWith("timestamp")) return <input name={name} type="datetime-local" defaultValue={toInputDate(value)} className="input" />;
  if (c.type === "date") return <input name={name} type="date" defaultValue={value instanceof Date ? value.toISOString().slice(0, 10) : ""} className="input" />;
  const str = value === null || value === undefined ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
  if (typeof value === "string" && value.startsWith("a:") && Array.isArray(unserialize(value))) return <textarea name={name} defaultValue={str} rows={2} className="input font-mono text-xs" />;
  if (c.type === "text" || (c.maxLen ?? 0) > 300 || str.length > 120) return <textarea name={name} defaultValue={str} rows={str.length > 400 ? 10 : 4} className="input" />;
  return <input name={name} defaultValue={str} maxLength={c.maxLen ?? undefined} className="input" />;
}

export async function CrudForm({ area, screenKey, id, sellerId }: { area: "admin" | "seller"; screenKey: string; id: string | null; sellerId?: number }) {
  const s = getScreen(area, screenKey);
  if (!s) notFound();
  const { cols, pk } = await meta(s);
  const row = id || s.single ? await getRow(s, id, sellerId) : null;
  if ((id || s.single) && !row) notFound();
  const base = area === "admin" ? `/admin/t/${screenKey}` : `/dashboard/t/${screenKey}`;
  const fields = editableColumns(s, cols, pk);
  const readOnly = s.readonly;
  return (
    <div className="card">
      {!s.single && <Link href={base} className="text-sm text-brand">‹ {s.title}</Link>}
      <h1 className="mb-4 text-xl font-bold">{s.single ? s.title : row ? `Editar #${String(row[pk ?? "id"] ?? "")}` : `Adicionar: ${s.title}`}</h1>
      {s.help && <p className="mb-3 rounded bg-blue-50 p-2 text-xs text-blue-800">{s.help}</p>}
      {readOnly ? (
        <table className="table"><tbody>{cols.map((c) => <tr key={c.name}><th className="w-1/3">{label(c.name)}</th><td className="break-all">{SECRET_RE.test(c.name) ? "••••••" : row?.[c.name] instanceof Date ? row[c.name].toLocaleString("pt-BR") : String(row?.[c.name] ?? "—")}</td></tr>)}</tbody></table>
      ) : (
        <ActionForm action={saveCrud.bind(null, area, screenKey, s.single ? null : id)} className="grid gap-4 md:grid-cols-2" testId="crud-form">
          {fields.map((c) => (
            <div key={c.name} className={c.type === "text" || c.type === "boolean" || s.images?.[c.name] || s.rich?.includes(c.name) ? "md:col-span-2" : ""}>
              <label className="label">{s.labels?.[c.name] ?? label(c.name)} <span className="font-mono text-xs text-gray-400">{c.name}</span></label>
              <Field c={c} value={row?.[c.name] ?? s.defaults?.[c.name]} money={!!s.money?.includes(c.name)} langKeys={s.langKeys?.[c.name]} s={s} />
            </div>
          ))}
          {s.adBanners && (["desktop", "mobile"] as const).map((dev) => (
            <div key={dev} className="space-y-2 rounded-lg border border-dashed border-gray-300 p-3 md:col-span-2">
              <p className="text-sm font-semibold">Envie seu banner ({dev === "desktop" ? "computador" : "celular"}) — se não tiver um código de anúncio</p>
              <input name={`url_ad_code_${dev}`} placeholder="URL de destino (https://...)" className="input" />
              <ImageField name={`file_ad_code_${dev}`} removable={false} />
              <p className="text-xs text-gray-500">Ao enviar uma imagem, o código do anúncio é gerado automaticamente.</p>
            </div>
          ))}
        </ActionForm>
      )}
    </div>
  );
}
