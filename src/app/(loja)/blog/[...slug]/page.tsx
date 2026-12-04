import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { postComment } from "@/app/actions/shop";

export default async function BlogSub({ params, searchParams }: PageProps<"/blog/[...slug]">) {
  const { slug } = await params;
  const [catSlug, postSlug] = slug.map((s) => decodeURIComponent(s).toLowerCase());
  const cat = await db.blogCategory.findUnique({ where: { slug: catSlug } });
  if (!cat) notFound();
  if (!postSlug) {
    const posts = await db.blogPost.findMany({ where: { categoryId: cat.id }, orderBy: { createdAt: "desc" } });
    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="mb-6 text-2xl font-bold">Blog: {cat.name}</h1>
        {posts.map((p) => <Link key={p.id} href={`/blog/${cat.slug}/${p.slug}`} className="card mb-3 block hover:shadow-md"><h2 className="font-semibold">{p.title}</h2><p className="text-sm text-gray-600">{p.summary}</p></Link>)}
      </div>
    );
  }
  const post = await db.blogPost.findUnique({ where: { slug: postSlug }, include: { comments: { where: { approved: true } } } });
  if (!post || post.categoryId !== cat.id) notFound();
  const back = `/blog/${cat.slug}/${post.slug}`;
  const sp = await searchParams;
  return (
    <article className="mx-auto max-w-3xl px-4 py-10">
      <Link href={`/blog/${cat.slug}`} className="badge">{cat.name}</Link>
      <h1 className="mt-2 text-3xl font-bold">{post.title}</h1>
      <p className="mb-6 text-sm text-gray-500">{dateBR(post.createdAt)}</p>
      <div className="prose-content" dangerouslySetInnerHTML={{ __html: post.content }} />
      <h2 className="mt-10 text-lg font-bold">Comentários ({post.comments.length})</h2>
      {sp.comentario && <p className="text-sm text-green-700">Comentário enviado para aprovação.</p>}
      {post.comments.map((c) => <div key={c.id} className="border-b py-2 text-sm"><b>{c.name}</b><p>{c.text}</p></div>)}
      <form action={postComment} className="mt-3 space-y-2">
        <input type="hidden" name="blogPostId" value={post.id} /><input type="hidden" name="back" value={back} />
        <input name="name" placeholder="Nome" className="input" />
        <textarea name="text" required className="input" placeholder="Seu comentário" />
        <button className="btn btn-sm">Postar comentário</button>
      </form>
    </article>
  );
}
