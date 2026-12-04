import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";

export const metadata = { title: "Central de Ajuda" };
export const dynamic = "force-dynamic";

export default async function Ajuda({ searchParams }: PageProps<"/central-de-ajuda">) {
  const q = String((await searchParams).q ?? "");
  const [cats, items] = await Promise.all([
    db.knowledge_base_categories.findMany({ where: { lang_id: LANG_ID }, orderBy: { category_order: "asc" } }),
    db.knowledge_base.findMany({ where: { lang_id: LANG_ID, ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { content: { contains: q, mode: "insensitive" } }] } : {}) }, orderBy: { content_order: "asc" } }),
  ]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold">Central de Ajuda</h1>
      <form className="mb-6 flex"><input name="q" defaultValue={q} placeholder="Como podemos ajudar?" className="input rounded-r-none" /><button className="btn rounded-l-none">Buscar</button></form>
      <div className="grid gap-6 md:grid-cols-2">
        {cats.map((c) => {
          const list = items.filter((i) => String(i.category_id) === String(c.id));
          if (!list.length) return null;
          return (
            <div key={c.id} className="card">
              <h2 className="mb-2 font-semibold">{c.name}</h2>
              <ul className="space-y-1 text-sm">{list.map((i) => <li key={i.id}><Link href={`/central-de-ajuda/${i.slug}`} className="text-brand hover:underline">{i.title}</Link></li>)}</ul>
            </div>
          );
        })}
      </div>
      <p className="mt-8 text-sm">Não encontrou? <Link href="/chamados/novo" className="text-brand">Abra um chamado</Link>.</p>
    </div>
  );
}
