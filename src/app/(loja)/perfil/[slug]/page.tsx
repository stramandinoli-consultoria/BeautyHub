import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { dateBR } from "@/lib/format";
import { ProductListing } from "@/components/ProductListing";
import { askSeller, reportAbuse, toggleFollow } from "@/app/actions/shop";

export default async function Perfil({ params, searchParams }: PageProps<"/perfil/[slug]">) {
  const { slug } = await params;
  const shop = await db.shop.findUnique({
    where: { slug },
    include: { user: { include: { _count: { select: { followers: true, following: true } }, state: true } }, _count: { select: { products: { where: { status: "ACTIVE", visible: true } } } } },
  });
  if (!shop || shop.status !== "APPROVED") notFound();
  const me = await getCurrentUser();
  const following = me ? await db.follow.findUnique({ where: { followerId_followedId: { followerId: me.id, followedId: shop.userId } } }) : null;
  const back = `/perfil/${slug}`;
  const social = [["Facebook", shop.facebookUrl], ["Instagram", shop.instagramUrl], ["WhatsApp", shop.whatsappUrl], ["YouTube", shop.youtubeUrl]].filter(([, u]) => u);
  return (
    <>
      <div className="bg-brand-light">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-6 px-4 py-8">
          <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand text-3xl font-bold text-white">{shop.name[0]}</div>
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{shop.name}</h1>
            {shop.description && <p className="text-gray-700">{shop.description}</p>}
            <p className="mt-1 text-xs text-gray-500">
              Membro desde {dateBR(shop.createdAt)}{shop.user.state && <> · {shop.user.state.name}</>}
              {" · "}{shop._count.products} produtos · {shop.user._count.followers} seguidores · seguindo {shop.user._count.following}
            </p>
            {social.length > 0 && <div className="mt-2 flex gap-3 text-sm">{social.map(([n, u]) => <a key={n} href={u!} target="_blank" rel="noopener" className="text-brand">{n}</a>)}</div>}
            {shop.vacationMode && <p className="mt-2 rounded bg-yellow-100 p-2 text-sm">{shop.vacationMessage || "Loja em férias."}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <form action={toggleFollow}><input type="hidden" name="userId" value={shop.userId} /><input type="hidden" name="back" value={back} /><button className="btn w-full">{following ? "Deixar de seguir" : "Seguir"}</button></form>
            <details><summary className="btn-outline cursor-pointer">Faça uma pergunta</summary>
              <form action={askSeller} className="mt-2 space-y-2"><input type="hidden" name="sellerId" value={shop.userId} /><input type="hidden" name="back" value={back} /><textarea name="text" required className="input" /><button className="btn btn-sm">Enviar</button></form>
            </details>
            <details><summary className="cursor-pointer text-xs text-gray-500">Denunciar esta loja</summary>
              <form action={reportAbuse} className="mt-2 space-y-2"><input type="hidden" name="targetType" value="shop" /><input type="hidden" name="targetId" value={shop.id} /><input type="hidden" name="back" value={back} /><textarea name="description" className="input" /><button className="btn-gray">Enviar</button></form>
            </details>
          </div>
        </div>
      </div>
      {shop.policies && <details className="mx-auto mt-4 max-w-7xl px-4"><summary className="cursor-pointer font-semibold">Políticas da loja</summary><div className="prose-content mt-2 text-sm" dangerouslySetInnerHTML={{ __html: shop.policies }} /></details>}
      <ProductListing basePath={back} searchParams={await searchParams} baseWhere={{ shopId: shop.id }} title="Produtos" showShopFilter={false} />
    </>
  );
}
