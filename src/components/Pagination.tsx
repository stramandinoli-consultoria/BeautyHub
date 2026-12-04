import Link from "next/link";

/** Paginação que preserva os demais parâmetros da URL. */
export function Pagination({ page, pages, params, base }: { page: number; pages: number; params: Record<string, string | string[] | undefined>; base: string }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (typeof v === "string" && v && k !== "page") q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${base}?${s}` : base;
  };
  const from = Math.max(1, page - 3), to = Math.min(pages, page + 3);
  return (
    <nav className="mt-6 flex flex-wrap justify-center gap-1 text-sm">
      {page > 1 && <Link className="btn-gray" href={href(page - 1)}>‹</Link>}
      {Array.from({ length: to - from + 1 }, (_, i) => from + i).map((p) => (
        <Link key={p} href={href(p)} className={p === page ? "btn btn-sm" : "btn-gray"}>{p}</Link>
      ))}
      {page < pages && <Link className="btn-gray" href={href(page + 1)}>›</Link>}
    </nav>
  );
}

export function pageOf(sp: Record<string, string | string[] | undefined>) {
  const n = Number(sp.page);
  return Number.isInteger(n) && n > 0 ? n : 1;
}
