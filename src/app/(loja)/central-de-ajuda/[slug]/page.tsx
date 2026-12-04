import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { rebrand } from "@/lib/settings";

export const dynamic = "force-dynamic";

export default async function Artigo({ params }: PageProps<"/central-de-ajuda/[slug]">) {
  const a = await db.knowledge_base.findFirst({ where: { slug: (await params).slug } });
  if (!a) notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/central-de-ajuda" className="text-sm text-brand">‹ Central de Ajuda</Link>
      <h1 className="my-4 text-2xl font-bold">{a.title}</h1>
      <div className="prose-content" dangerouslySetInnerHTML={{ __html: rebrand(a.content) }} />
    </div>
  );
}
