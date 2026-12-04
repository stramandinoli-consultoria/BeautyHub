import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";

export const metadata = { title: "Blog" };

export default async function Blog() {
  const [cats, posts] = await Promise.all([
    db.blogCategory.findMany({ orderBy: { sortOrder: "asc" } }),
    db.blogPost.findMany({ include: { category: true }, orderBy: { createdAt: "desc" } }),
  ]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold">Blog</h1>
      <div className="mb-6 flex gap-2">{cats.map((c) => <Link key={c.id} href={`/blog/${c.slug}`} className="badge hover:bg-brand-light">{c.name}</Link>)}</div>
      <div className="grid gap-4 md:grid-cols-2">
        {posts.map((p) => (
          <Link key={p.id} href={`/blog/${p.category.slug}/${p.slug}`} className="card hover:shadow-md">
            <span className="badge">{p.category.name}</span>
            <h2 className="mt-2 font-semibold">{p.title}</h2>
            <p className="text-sm text-gray-600">{p.summary}</p>
            <p className="mt-2 text-xs text-gray-400">{dateBR(p.createdAt)}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
