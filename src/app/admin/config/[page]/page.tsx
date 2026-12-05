import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { CONFIG_PAGES, type Field } from "@/lib/admin-config";
import { loadConfig, type FaqItem } from "@/lib/admin-config-store";
import { mediaUrl } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { RichText } from "@/components/RichText";
import { saveConfigAction } from "@/app/actions/config";

export const dynamic = "force-dynamic";

function Input({ f, value, options, faq }: { f: Field; value: string; options?: [string, string][]; faq?: FaqItem[] }) {
  const id = `f_${f.name}`;
  const opts = f.options ?? options ?? [];
  switch (f.kind) {
    case "rich": return <RichText name={f.name} defaultValue={value} />;
    case "code": return <textarea id={id} name={f.name} defaultValue={value} rows={8} spellCheck={false} className="input font-mono text-xs" />;
    case "textarea": return <textarea id={id} name={f.name} defaultValue={value} rows={4} className="input" />;
    case "number": return <input id={id} name={f.name} type="number" defaultValue={value} className="input max-w-xs" />;
    case "money": return <div className="flex max-w-xs items-center gap-2"><span className="text-sm text-gray-500">R$</span><input id={id} name={f.name} defaultValue={value} className="input" placeholder="0,00" /></div>;
    case "color": return <div className="flex items-center gap-3"><input id={id} name={f.name} type="color" defaultValue={value || "#0d1b2a"} className="h-10 w-16 cursor-pointer rounded border border-gray-300" /><span className="font-mono text-sm text-gray-500">{value}</span></div>;
    case "password": return <input id={id} name={f.name} type="password" autoComplete="new-password" placeholder={value === "__set__" ? "•••••••• (deixe em branco para manter)" : ""} className="input" />;
    case "file": return (
      <div className="flex flex-wrap items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {value && <img src={mediaUrl(value) ?? ""} alt="" className="max-h-16 rounded border border-gray-200 bg-gray-50 p-1" />}
        <input id={id} name={f.name} type="file" accept="image/*" className="text-sm" />
      </div>
    );
    case "check": return <label className="inline-flex items-center gap-2 text-sm"><input type="checkbox" name={f.name} value="1" defaultChecked={value === "1"} className="h-4 w-4 accent-brand" /> Habilitar</label>;
    case "onoff": case "radio": return (
      <div className="flex flex-wrap gap-x-6 gap-y-2">
        {opts.map(([v, l]) => <label key={v} className="inline-flex items-center gap-2 text-sm"><input type="radio" name={f.name} value={v} defaultChecked={value === v || (!value && v === opts[opts.length - 1][0] && f.kind === "onoff")} className="h-4 w-4 accent-brand" /> {l}</label>)}
      </div>
    );
    case "select": return <select id={id} name={f.name} defaultValue={value} className="select max-w-md">{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>;
    case "faq": return (
      <div className="space-y-3">
        {[...(faq ?? []), { o: "", q: "", a: "" }, { o: "", q: "", a: "" }].map((x, i) => (
          <div key={i} className="grid gap-2 rounded-lg border border-gray-200 p-3 md:grid-cols-[80px_1fr]">
            <input name={`${f.name}_o`} defaultValue={x.o || String(i + 1)} className="input" title="Ordem" />
            <input name={`${f.name}_q`} defaultValue={x.q} placeholder="Pergunta (deixe em branco para remover)" className="input" />
            <textarea name={`${f.name}_a`} defaultValue={x.a} rows={2} placeholder="Resposta" className="input md:col-span-2" />
          </div>
        ))}
      </div>
    );
    default: return <input id={id} name={f.name} defaultValue={value} placeholder={f.placeholder} className="input" />;
  }
}

export default async function ConfigPageView({ params, searchParams }: PageProps<"/admin/config/[page]">) {
  const { page: key } = await params;
  const page = CONFIG_PAGES[key];
  if (!page) notFound();
  const sp = await searchParams;
  const langs = await db.languages.findMany({ orderBy: { language_order: "asc" } });
  const langId = Number(sp.idioma) || langs.find((l) => l.status)?.id || 2;
  const tab = page.tabs.find((t) => t.key === sp.aba) ?? page.tabs[0];
  const { values, faq } = await loadConfig(page, langId);
  const [fonts, currencies, countries] = await Promise.all([
    tab.fields.some((f) => f.name.endsWith("_font")) ? db.fonts.findMany({ orderBy: { font_name: "asc" } }) : [],
    tab.fields.some((f) => f.name === "default_currency") ? db.currencies.findMany({ orderBy: { name: "asc" } }) : [],
    tab.fields.some((f) => f.name === "single_country_id") ? db.location_countries.findMany({ orderBy: { name: "asc" } }) : [],
  ]);
  const dyn = (f: Field): [string, string][] | undefined =>
    f.name.endsWith("_font") ? fonts.map((x) => [String(x.id), x.font_name ?? ""]) :
    f.name === "default_currency" ? currencies.map((x) => [x.code ?? "", `${x.name} (${x.symbol})`]) :
    f.name === "single_country_id" ? countries.map((x) => [String(x.id), x.name ?? ""]) : undefined;
  const href = (aba: string) => `/admin/config/${key}?aba=${aba}${page.lang ? `&idioma=${langId}` : ""}`;
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold">{page.title}</h1>
      {page.lang && (
        <form className="max-w-md">
          <label className="label">Idioma</label>
          <input type="hidden" name="aba" value={tab.key} />
          <select name="idioma" defaultValue={String(langId)} className="select">{langs.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}</select>
          <button className="btn-gray mt-2">Trocar idioma</button>
        </form>
      )}
      <div className="rounded-xl border border-gray-200 bg-white">
        {page.tabs.length > 1 && (
          <nav className="flex flex-wrap border-b border-gray-200 px-2" data-testid="config-tabs">
            {page.tabs.map((t) => (
              <Link key={t.key} href={href(t.key)} className={`-mb-px border-b-2 px-4 py-3 text-sm ${t.key === tab.key ? "border-brand font-semibold text-ink" : "border-transparent text-gray-600 hover:text-ink"}`}>{t.label}</Link>
            ))}
          </nav>
        )}
        <ActionForm key={`${tab.key}-${langId}`} action={saveConfigAction} submit="Salvar alterações" className="space-y-5 p-5" buttonClass="btn float-right" testId="config-form">
          <input type="hidden" name="__page" value={key} />
          <input type="hidden" name="__tab" value={tab.key} />
          <input type="hidden" name="__lang" value={langId} />
          {tab.note && <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">{tab.note}</p>}
          {tab.fields.map((f) => (
            <div key={f.name}>
              <label htmlFor={`f_${f.name}`} className="label">{f.label}</label>
              <Input f={f} value={values[f.name] ?? ""} options={dyn(f)} faq={faq[f.name]} />
              {f.help && <p className="mt-1 text-xs text-gray-500">{f.help}</p>}
            </div>
          ))}
        </ActionForm>
        <div className="clear-both" />
      </div>
    </div>
  );
}
