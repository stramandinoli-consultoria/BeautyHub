import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { brl, dateBR, discountPercent, productUrl } from "@/lib/format";
import { cardInclude, publicProductWhere } from "@/lib/queries";
import { ProductImage } from "./ProductImage";
import { ProductGrid } from "./ProductCard";
import { addToCart, askSeller, postComment, postReview, reportAbuse, toggleWishlist } from "@/app/actions/shop";
import { ShippingCalc } from "./ShippingCalc";

type SP = Record<string, string | string[] | undefined>;

export async function ProductPage({ id, searchParams }: { id: number; searchParams: SP }) {
  const user = await getCurrentUser();
  const p = await db.product.findUnique({
    where: { id },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      shop: { include: { user: true } },
      category: { include: { parent: true } },
      brand: true,
      variations: { where: { visible: true }, include: { options: true } },
      customValues: { include: { field: true } },
      comments: { where: { approved: true }, orderBy: { createdAt: "desc" } },
      reviews: { include: { user: true }, orderBy: { createdAt: "desc" } },
    },
  });
  const isOwner = user && (user.role === "ADMIN" || user.id === p?.shop.userId);
  if (!p || (!isOwner && (p.status !== "ACTIVE" || !p.visible || p.shop.status !== "APPROVED"))) notFound();
  if (!isOwner) await db.product.update({ where: { id }, data: { pageViews: { increment: 1 } } });

  const [moreFromShop, related, inWishlist] = await Promise.all([
    db.product.findMany({ where: { ...publicProductWhere, shopId: p.shopId, id: { not: p.id } }, include: cardInclude, take: 5 }),
    db.product.findMany({ where: { ...publicProductWhere, categoryId: p.categoryId, id: { not: p.id } }, include: cardInclude, take: 5 }),
    user ? db.wishlistItem.findUnique({ where: { userId_productId: { userId: user.id, productId: p.id } } }) : null,
  ]);
  const off = discountPercent(p.price, p.priceDiscounted);
  const back = productUrl(p);
  const avg = p.reviews.length ? p.reviews.reduce((a, r) => a + r.rating, 0) / p.reviews.length : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <nav className="mb-4 text-xs text-gray-500">
        <Link href="/">Home</Link>
        {p.category?.parent && <> › <Link href={`/${p.category.parent.slug}`}>{p.category.parent.name}</Link></>}
        {p.category && <> › <Link href={`/${p.category.slug}`}>{p.category.name}</Link></>}
        {" › "}{p.title}
      </nav>
      {p.status !== "ACTIVE" && <p className="mb-4 rounded bg-yellow-50 p-3 text-sm text-yellow-800">Pré-visualização: este produto está com status “{p.status}” e não aparece para clientes.</p>}
      {searchParams.denuncia && <p className="mb-4 rounded bg-green-50 p-3 text-sm text-green-800">Denúncia enviada. Obrigado.</p>}

      <div className="grid gap-8 md:grid-cols-2">
        <div className="space-y-3">
          <div className="aspect-square overflow-hidden rounded-lg border"><ProductImage url={p.images[0]?.url} title={p.title} /></div>
          {p.images.length > 1 && (
            <div className="grid grid-cols-5 gap-2">{p.images.map((i) => <div key={i.id} className="aspect-square overflow-hidden rounded border"><ProductImage url={i.url} title={p.title} /></div>)}</div>
          )}
        </div>
        <div>
          <h1 className="text-2xl font-bold">{p.title}</h1>
          <p className="mt-1 text-sm text-gray-500">
            Vendido por <Link href={`/perfil/${p.shop.slug}`} className="font-semibold text-brand">{p.shop.name}</Link>
            {p.brand && <> · Marca: {p.brand.name}</>}
            {p.reviews.length > 0 && <> · ★ {avg.toFixed(1)} ({p.reviews.length})</>}
          </p>
          <div className="mt-4 flex items-baseline gap-3">
            {off > 0 ? (
              <>
                <span className="text-3xl font-extrabold text-brand">{brl(p.priceDiscounted)}</span>
                <span className="text-gray-400 line-through">{brl(p.price)}</span>
                <span className="rounded bg-brand px-2 py-0.5 text-xs font-bold text-white">-{off}%</span>
              </>
            ) : (
              <span className="text-3xl font-extrabold text-brand">{brl(p.price)}</span>
            )}
          </div>
          <p className="mt-2 text-sm">
            {p.stock > 0 ? <span className="text-green-700">Em estoque</span> : <span className="text-red-600">Esgotado</span>}
            {p.sku && <span className="ml-3 text-gray-500">SKU: {p.sku}</span>}
          </p>
          {p.shortDescription && <p className="mt-3 text-gray-700">{p.shortDescription}</p>}

          <form action={addToCart} className="mt-5 space-y-3">
            <input type="hidden" name="productId" value={p.id} />
            <input type="hidden" name="back" value={back} />
            {p.variations.map((v) => (
              <div key={v.id}>
                <label className="label">{v.label}</label>
                <div className="flex flex-wrap gap-2">
                  {v.options.map((o, i) => (
                    <label key={o.id} className="cursor-pointer">
                      <input type="radio" name={`opt_${v.label}`} value={o.name} defaultChecked={i === 0} className="peer sr-only" />
                      <span className="inline-flex items-center gap-1 rounded border px-3 py-1.5 text-sm peer-checked:border-brand peer-checked:bg-brand-light">
                        {o.colorHex && <span className="h-4 w-4 rounded-full border" style={{ background: o.colorHex }} />}
                        {o.name}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
            <div className="flex items-center gap-3">
              <input type="number" name="quantity" defaultValue={1} min={1} max={Math.max(1, p.stock)} className="input w-20" />
              <button className="btn flex-1" disabled={p.stock <= 0 || p.listingType !== "SALE"}>
                {p.listingType === "SALE" ? "Adicionar ao carrinho" : "Solicite um orçamento"}
              </button>
            </div>
          </form>
          <div className="mt-3 flex flex-wrap gap-2 text-sm">
            <form action={toggleWishlist}>
              <input type="hidden" name="productId" value={p.id} /><input type="hidden" name="back" value={back} />
              <button className="btn-gray">{inWishlist ? "♥ Na lista de desejos" : "♡ Adicionar à lista de desejos"}</button>
            </form>
            <a className="btn-gray" target="_blank" rel="noopener" href={`https://wa.me/?text=${encodeURIComponent(p.title)}`}>Compartilhar no WhatsApp</a>
          </div>

          <ShippingCalc />

          <div className="mt-6 rounded-lg border p-4">
            <p className="font-semibold">{p.shop.name}</p>
            <p className="text-xs text-gray-500">Membro desde {dateBR(p.shop.createdAt)}</p>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-semibold text-brand">Faça uma pergunta</summary>
              <form action={askSeller} className="mt-2 space-y-2">
                <input type="hidden" name="sellerId" value={p.shop.userId} />
                <input type="hidden" name="productId" value={p.id} />
                <input type="hidden" name="subject" value={p.title} />
                <input type="hidden" name="back" value={back} />
                <textarea name="text" required rows={3} className="input" placeholder="Sua pergunta para a loja" />
                <button className="btn btn-sm">Enviar</button>
              </form>
            </details>
            <details className="mt-2">
              <summary className="cursor-pointer text-xs text-gray-500">Denunciar este produto</summary>
              <form action={reportAbuse} className="mt-2 space-y-2">
                <input type="hidden" name="targetType" value="product" /><input type="hidden" name="targetId" value={p.id} />
                <input type="hidden" name="back" value={back} />
                <textarea name="description" rows={2} className="input" placeholder="Descreva o problema" />
                <button className="btn-gray">Enviar denúncia</button>
              </form>
            </details>
          </div>
        </div>
      </div>

      <section className="mt-10 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div>
          <h2 className="mb-3 text-lg font-bold">Descrição</h2>
          <div className="prose-content text-gray-800" dangerouslySetInnerHTML={{ __html: p.description ?? "" }} />
          <table className="table mt-6 max-w-md">
            <tbody>
              {p.heightCm && <tr><th>Altura</th><td>{Number(p.heightCm)} cm</td></tr>}
              {p.widthCm && <tr><th>Largura</th><td>{Number(p.widthCm)} cm</td></tr>}
              {p.depthCm && <tr><th>Comprimento</th><td>{Number(p.depthCm)} cm</td></tr>}
              {p.weightG && <tr><th>Peso</th><td>{p.weightG} g</td></tr>}
              {p.customValues.map((cv) => <tr key={cv.id}><th>{cv.field.name}</th><td>{cv.value}</td></tr>)}
            </tbody>
          </table>
        </div>
        <div className="space-y-6">
          <div>
            <h2 className="mb-3 text-lg font-bold">Avaliações ({p.reviews.length})</h2>
            {p.reviews.map((r) => (
              <div key={r.id} className="border-b py-2 text-sm">
                <p className="text-brand">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)} <span className="text-gray-600">{r.user.firstName}</span></p>
                {r.text && <p>{r.text}</p>}
              </div>
            ))}
            {searchParams.avaliacao === "compra" && <p className="text-sm text-red-600">Só quem comprou este produto pode avaliar.</p>}
            {user && (
              <form action={postReview} className="mt-3 space-y-2">
                <input type="hidden" name="productId" value={p.id} /><input type="hidden" name="back" value={back} />
                <select name="rating" className="input" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} estrela(s)</option>)}</select>
                <textarea name="text" rows={2} className="input" placeholder="Sua avaliação" />
                <button className="btn btn-sm">Avaliar</button>
              </form>
            )}
          </div>
          <div>
            <h2 className="mb-3 text-lg font-bold">Comentários ({p.comments.length})</h2>
            {searchParams.comentario && <p className="mb-2 text-sm text-green-700">Comentário enviado para aprovação.</p>}
            {p.comments.map((c) => (
              <div key={c.id} className="border-b py-2 text-sm"><p className="font-semibold">{c.name}</p><p>{c.text}</p></div>
            ))}
            <form action={postComment} className="mt-3 space-y-2">
              <input type="hidden" name="productId" value={p.id} /><input type="hidden" name="back" value={back} />
              {!user && <><input name="name" required placeholder="Nome" className="input" /><input name="email" type="email" placeholder="E-mail" className="input" /></>}
              <textarea name="text" required rows={2} className="input" placeholder="Seu comentário" />
              <button className="btn btn-sm">Postar comentário</button>
            </form>
          </div>
        </div>
      </section>

      {moreFromShop.length > 0 && <section className="mt-12"><h2 className="mb-4 text-lg font-bold">Mais de {p.shop.name}</h2><ProductGrid products={moreFromShop} /></section>}
      {related.length > 0 && <section className="mt-12"><h2 className="mb-4 text-lg font-bold">Você pode gostar</h2><ProductGrid products={related} /></section>}
    </div>
  );
}
