import { notFound } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { mediaUrl } from "@/lib/settings";
import { dateBR } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Post({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await db.blog_posts.findFirst({ where: { slug }, include: { category: true } });
  if (!post) notFound();
  const [tags, comments] = await Promise.all([
    db.blog_tags.findMany({ where: { post_id: post.id } }),
    db.blog_comments.findMany({ where: { post_id: post.id, status: true }, orderBy: { created_at: "desc" } }),
  ]);
  async function comment(fd: FormData) {
    "use server";
    const u = await getCurrentUser();
    const text = String(fd.get("comment") ?? "").trim();
    if (!text) return;
    await db.blog_comments.create({ data: { post_id: post!.id, user_id: u?.id ?? 0, name: u?.username ?? String(fd.get("name") ?? ""), email: u?.email ?? String(fd.get("email") ?? ""), comment: text, status: false } });
    revalidatePath(`/blog/${slug}`);
  }
  return (
    <article className="mx-auto max-w-3xl px-4 py-8">
      <div className="text-xs text-gray-500">{post.category?.name} · {dateBR(post.created_at)}</div>
      <h1 className="mb-4 text-3xl font-bold">{post.title}</h1>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {post.image_default && <img src={mediaUrl(post.image_default) ?? ""} alt="" className="mb-6 w-full rounded-lg" />}
      <div className="prose-content" dangerouslySetInnerHTML={{ __html: post.content ?? "" }} />
      {tags.length > 0 && <div className="mt-6 flex flex-wrap gap-2">{tags.map((t) => <span key={t.id} className="badge">{t.tag}</span>)}</div>}
      <h2 className="mb-2 mt-10 text-lg font-bold">Comentários ({comments.length})</h2>
      {comments.map((c) => <div key={c.id} className="border-b py-2 text-sm"><b>{c.name}</b><p>{c.comment}</p></div>)}
      <form action={comment} className="mt-4 space-y-2">
        <div className="grid grid-cols-2 gap-2"><input name="name" placeholder="Nome" className="input" /><input name="email" placeholder="E-mail" className="input" /></div>
        <textarea name="comment" className="input" rows={3} required placeholder="Comentário (publicado após aprovação)" />
        <button className="btn">Comentar</button>
      </form>
    </article>
  );
}
