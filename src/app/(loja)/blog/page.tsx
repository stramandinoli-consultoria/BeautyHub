import Link from "next/link";
import { db } from "@/lib/db";
import { LANG_ID } from "@/lib/php";
import { mediaUrl } from "@/lib/settings";
import { dateBR } from "@/lib/format";
import { Pagination, pageOf } from "@/components/Pagination";

export const metadata = { title: "Blog" };
export const dynamic = "force-dynamic";

export default async function Blog({ searchParams }: PageProps<"/blog">) {
  const sp = await searchParams;
  const page = pageOf(sp);
  const cat = typeof sp.categoria === "string" ? sp.categoria : "";
  const cats = await db.blog_categories.findMany({ where: { lang_id: LANG_ID }, orderBy: { category_order: "asc" } });
  const where = { lang_id: LANG_ID, ...(cat ? { category: { slug: cat } } : {}) };
  const [posts, total] = await Promise.all([db.blog_posts.findMany({ where, orderBy: { created_at: "desc" }, take: 12, skip: (page - 1) * 12 }), db.blog_posts.count({ where })]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Blog</h1>
      <div className="mb-6 flex flex-wrap gap-2 text-sm">
        <Link href="/blog" className={!cat ? "btn btn-sm" : "btn-gray"}>Todos</Link>
        {cats.map((c) => <Link key={c.id} href={`/blog?categoria=${c.slug}`} className={cat === c.slug ? "btn btn-sm" : "btn-gray"}>{c.name}</Link>)}
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        {posts.map((p) => (
          <Link key={p.id} href={`/blog/${p.slug}`} className="card hover:shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {p.image_small && <img src={mediaUrl(p.image_small) ?? ""} alt="" className="mb-3 aspect-video w-full rounded object-cover" />}
            <div className="text-xs text-gray-400">{dateBR(p.created_at)}</div>
            <h2 className="font-semibold">{p.title}</h2>
            <p className="mt-1 line-clamp-3 text-sm text-gray-600">{p.summary}</p>
          </Link>
        ))}
      </div>
      <Pagination page={page} pages={Math.ceil(total / 12)} params={sp} base="/blog" />
    </div>
  );
}
