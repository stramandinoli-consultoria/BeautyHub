import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser, isVendor } from "@/lib/auth";
import { mediaUrl } from "@/lib/settings";
import { dateBR } from "@/lib/format";
import { Listing } from "@/components/Listing";
import { toggleFollow } from "@/app/actions/shop";

export const dynamic = "force-dynamic";

export default async function Perfil({ params, searchParams }: PageProps<"/perfil/[slug]">) {
  const { slug } = await params;
  const seller = await db.users.findFirst({ where: { slug: decodeURIComponent(slug), banned: false } });
  if (!seller) notFound();
  const [me, followers, following, isFollowing, reviews] = await Promise.all([
    getCurrentUser(),
    db.followers.count({ where: { following_id: seller.id } }),
    db.followers.count({ where: { follower_id: seller.id } }),
    getCurrentUser().then((u) => (u ? db.followers.findFirst({ where: { follower_id: u.id, following_id: seller.id } }) : null)),
    db.reviews.aggregate({ where: { product_id: { in: (await db.products.findMany({ where: { user_id: seller.id }, select: { id: true } })).map((p) => p.id) } }, _avg: { rating: true }, _count: true }),
  ]);
  return (
    <div>
      <div className="relative h-48 bg-brand-light" style={seller.cover_image ? { backgroundImage: `url(${mediaUrl(seller.cover_image)})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined} />
      <div className="mx-auto -mt-12 flex max-w-7xl items-end gap-4 px-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={mediaUrl(seller.avatar) ?? "/avatar.svg"} alt="" className="h-24 w-24 rounded-full border-4 border-white bg-white object-cover" />
        <div className="pb-2">
          <h1 className="text-2xl font-bold" data-testid="shop-name">{seller.username}</h1>
          <p className="text-sm text-gray-500">
            {isVendor(seller) ? `${seller.number_of_sales ?? 0} vendas · ` : ""}{followers} seguidores · {following} seguindo · membro desde {dateBR(seller.created_at)}
            {reviews._count > 0 && ` · ★ ${(reviews._avg.rating ?? 0).toFixed(1)} (${reviews._count})`}
          </p>
        </div>
        {me && me.id !== seller.id && (
          <form action={toggleFollow} className="ml-auto pb-2">
            <input type="hidden" name="user_id" value={seller.id} /><input type="hidden" name="back" value={`/perfil/${seller.slug}`} />
            <button className="btn-outline">{isFollowing ? "Deixar de seguir" : "Seguir"}</button>
          </form>
        )}
      </div>
      {seller.about_me && <p className="mx-auto mt-4 max-w-7xl px-4 text-sm text-gray-700">{seller.about_me}</p>}
      {seller.vacation_mode && <p className="mx-auto mt-4 max-w-7xl rounded bg-yellow-50 px-4 py-2 text-sm">{seller.vacation_message || "Loja em modo férias."}</p>}
      {(seller.show_email || seller.show_phone || seller.show_location) && (
        <p className="mx-auto mt-2 max-w-7xl px-4 text-xs text-gray-500">
          {seller.show_email && seller.email} {seller.show_phone && seller.phone_number} {seller.show_location && seller.address}
        </p>
      )}
      <Listing title="Produtos" base={`/perfil/${seller.slug}`} sp={await searchParams} where={{ user_id: seller.id }} />
    </div>
  );
}
