import Link from "next/link";
import { actionApplies, display, getScreen, listRows, lookups } from "@/lib/crud";
import { label } from "@/lib/crud-meta";
import { Pagination, pageOf } from "@/components/Pagination";
import { MenuPop } from "@/components/MenuPop";
import { actionCrud, deleteCrud } from "@/app/actions/crud";

type SP = Record<string, string | string[] | undefined>;

export async function CrudList({ area, screenKey, sp, sellerId }: { area: "admin" | "seller"; screenKey: string; sp: SP; sellerId?: number }) {
  const s = getScreen(area, screenKey)!;
  const base = area === "admin" ? `/admin/t/${screenKey}` : `/dashboard/t/${screenKey}`;
  const q = typeof sp.q === "string" ? sp.q : "";
  const tab = sp.tab !== undefined ? Number(sp.tab) : s.tabs ? 0 : undefined;
  const { rows, total, pages, listCols, pk, cols } = await listRows(s, { q, tab, page: pageOf(sp), sellerId });
  const lk = await lookups(rows, listCols);
  const byName = new Map(cols.map((c) => [c.name, c]));
  const editable = !s.readonly && !!pk;
  return (
    <div className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold">{s.title} <span className="text-sm font-normal text-gray-500">({total})</span></h1>
        <div className="flex gap-2">
          {s.search && <form className="panel-filters"><input name="q" defaultValue={q} placeholder="Buscar..." className="input" />{tab !== undefined && <input type="hidden" name="tab" value={tab} />}</form>}
          {!s.readonly && !s.noCreate && <Link href={`${base}/novo`} className="btn">+ Adicionar</Link>}
        </div>
      </div>
      {s.help && <p className="mb-3 rounded bg-blue-50 p-2 text-xs text-blue-800">{s.help}</p>}
      {sp.ok && <p className="mb-3 rounded bg-green-50 p-2 text-sm text-green-700">Registro criado.</p>}
      {s.tabs && (
        <div className="mb-3 flex flex-wrap gap-2 text-sm">
          {s.tabs.map((t, i) => <Link key={t.label} href={`${base}?tab=${i}`} className={tab === i ? "btn btn-sm" : "btn-gray"}>{t.label}</Link>)}
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="table" data-testid="crud-table">
          <thead><tr>{listCols.map((c) => <th key={c}>{label(c)}</th>)}<th /></tr></thead>
          <tbody>
            {rows.map((r, i) => {
              const id = pk ? String(r[pk]) : String(i);
              return (
                <tr key={id}>
                  {listCols.map((c) => {
                    const v = display(s, c, r[c], byName.get(c), lk);
                    const isImg = typeof r[c] === "string" && /\.(webp|png|jpe?g|gif)$/i.test(r[c]) && r[c].startsWith("uploads/");
                    // eslint-disable-next-line @next/next/no-img-element
                    return <td key={c}>{isImg ? <img src={`${process.env.MEDIA_BASE_URL ?? ""}/${r[c]}`} alt="" className="h-10 max-w-24 object-contain" /> : v}</td>;
                  })}
                  <td className="cell-actions whitespace-nowrap text-right">
                    {(() => {
                      // Ações de fluxo (com condição "when", não perigosas) ficam à vista; o resto vai para o menu "⋯".
                      const acts = area === "admin" ? (s.actions ?? []).map((a, ai) => ({ a, ai })).filter(({ a }) => actionApplies(a, r)) : [];
                      const primary = acts.filter(({ a }) => a.when && !a.danger && /^(Aprovar|Marcar|Repassar)/.test(a.label));
                      const rest = acts.filter((x) => !primary.includes(x));
                      const viewHref = s.view?.replace(/\{(\w+)\}/g, (_, k) => String(r[k] ?? ""));
                      const canDelete = editable && !s.noDelete;
                      const actionForm = ({ a, ai }: (typeof acts)[number], cls: string) => (
                        <form key={a.label} action={actionCrud.bind(null, screenKey)}>
                          <input type="hidden" name="id" value={id} /><input type="hidden" name="action" value={ai} />
                          <button className={cls}>{a.label}</button>
                        </form>
                      );
                      return (
                        <div className="flex items-center justify-end gap-1.5">
                          {primary.map((x) => actionForm(x, "btn btn-sm"))}
                          {pk && <Link href={`${base}/${encodeURIComponent(id)}`} className="btn-gray">{editable ? "Editar" : "Detalhes"}</Link>}
                          {(viewHref || rest.length > 0 || canDelete) && (
                            <MenuPop label="⋯" title="Mais ações" width={208}>
                              <div className="py-1.5">
                                {viewHref && <Link href={viewHref} target="_blank" className="menu-item">Ver no site ↗</Link>}
                                {rest.map((x) => actionForm(x, `menu-item ${x.a.danger ? "text-red-600" : ""}`))}
                                {canDelete && (
                                  <>
                                    {(viewHref || rest.length > 0) && <div className="my-1 border-t border-slate-100" />}
                                    <form action={deleteCrud.bind(null, area, screenKey)}><input type="hidden" name="id" value={id} /><button className="menu-item text-red-600">Excluir</button></form>
                                  </>
                                )}
                              </div>
                            </MenuPop>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {!rows.length && <p className="py-6 text-center text-gray-500">Nenhum registro.</p>}
      <Pagination page={pageOf(sp)} pages={pages} params={sp} base={base} />
    </div>
  );
}
