import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { LANG_ID, pickLang } from "@/lib/php";
import { brandName, cards, categoryTree, imageUrl } from "@/lib/catalog";
import { brl, dateBR, discountPercent } from "@/lib/format";
import { getCurrentUser } from "@/lib/auth";
import { getConfig, mediaUrl } from "@/lib/settings";
import { ActionForm } from "@/components/ActionForm";
import { ProductGrid } from "@/components/ProductCard";
import { ProductGallery } from "@/components/ProductGallery";
import { FacebookIcon, HeartIcon, WhatsappIcon } from "@/components/Icons";
import { addComment, addReview, addToCart, reportAbuse, requestQuote, startChat, toggleWishlist } from "@/app/actions/shop";

export async function ProductPage({ productId }: { productId: bigint }) {
  const p = await db.products.findUnique({
    where: { id: productId },
    include: {
      details: { where: { lang_id: LANG_ID } }, images: { orderBy: [{ is_main: "desc" }, { id: "asc" }] }, seller: true, brand: true,
      variations: { where: { is_visible: true }, include: { options: true } }, tags: { where: { lang_id: LANG_ID } },
      custom_values: true,
    },
  });
  if (!p || !p.seller) notFound();
  const user = await getCurrentUser();
  const isOwner = user && (user.id === p.user_id || user.role_id === 1);
  const visible = p.status && p.visibility && !p.is_draft && !p.is_rejected && !p.seller.banned;
  if (!visible && !isOwner) notFound();
  await db.products.update({ where: { id: p.id }, data: { pageviews: { increment: 1 } } });

  const [cfg, tree, comments, reviews, related, inWish, deliveryTime, fields] = await Promise.all([
    getConfig(), categoryTree(),
    db.comments.findMany({ where: { product_id: p.id, status: true }, orderBy: { created_at: "desc" }, take: 50 }),
    db.reviews.findMany({ where: { product_id: p.id }, orderBy: { created_at: "desc" }, take: 50 }),
    cards({ where: { category_id: p.category_id, id: { not: p.id } }, take: 5 }),
    user ? db.wishlist.findFirst({ where: { user_id: user.id, product_id: p.id } }) : null,
    p.shipping_delivery_time_id ? db.shipping_delivery_times.findUnique({ where: { id: p.shipping_delivery_time_id } }) : null,
    db.custom_fields.findMany({ where: { id: { in: p.custom_values.map((v) => v.field_id ?? 0) }, status: true }, include: { options: true }, orderBy: { field_order: "asc" } }),
  ]);
  const reviewerIds = [...new Set(reviews.map((r) => r.user_id ?? 0))];
  const reviewers = await db.users.findMany({ where: { id: { in: reviewerIds } }, select: { id: true, username: true } });
  const d = p.details[0];
  const off = discountPercent(p.price, p.price_discounted);
  const cat = p.category_id ? tree.byId.get(p.category_id) : undefined;
  const parent = cat?.parent_id ? tree.byId.get(cat.parent_id) : undefined;
  const outOfStock = p.product_type !== "digital" && (p.stock ?? 0) <= 0 && !p.variations.length;
  const back = `/${p.slug}`;
  return (
    <div className="container-hub py-6">
      <nav className="mb-5 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
        <Link href="/" className="hover:text-brand">Home</Link>
        {parent && <><span>/</span><Link href={`/${parent.slug}`} className="hover:text-brand">{parent.name}</Link></>}
        {cat && <><span>/</span><Link href={parent ? `/${parent.slug}/${cat.slug}` : `/${cat.slug}`} className="hover:text-brand">{cat.name}</Link></>}
        <span>/</span><span className="line-clamp-1 text-ink">{d?.title}</span>
      </nav>
      {!visible && <p className="mb-4 rounded bg-yellow-50 p-3 text-sm text-yellow-800">Este produto não está visível na loja (aguardando aprovação, rascunho ou oculto).</p>}
      <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
        <ProductGallery alt={d?.title ?? ""} images={p.images.map((img) => ({ big: imageUrl(img, "big") ?? "", small: imageUrl(img, "small") ?? "" }))} />
        <div>
          {p.brand && <div className="mb-1 font-display text-xs font-semibold uppercase tracking-[0.15em] text-brand">{brandName(p.brand)}</div>}
          <h1 className="font-display text-2xl font-semibold leading-snug text-ink md:text-[28px]" data-testid="product-title">{d?.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-gray-500">
            <span>Vendido por: <Link href={`/perfil/${p.seller.slug}`} className="font-semibold text-ink hover:text-brand">{p.seller.username}</Link></span>
            {Number(p.rating ?? 0) > 0 && <span className="text-amber-500">{"★".repeat(Math.round(Number(p.rating)))} <span className="text-gray-500">({reviews.length})</span></span>}
            <span>{p.pageviews ?? 0} visualizações</span>
          </div>
          {p.listing_type !== "bidding" && (
            <div className="mt-5 rounded-2xl bg-soft p-5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-display text-3xl font-bold text-ink">{brl(off > 0 ? p.price_discounted : p.price)}</span>
                {off > 0 && <><span className="text-gray-400 line-through">{brl(p.price)}</span><span className="rounded-md bg-sale px-2 py-0.5 text-xs font-bold text-white">-{off}%</span></>}
              </div>
              <dl className="mt-3 grid grid-cols-[90px_1fr] gap-y-1 text-sm">
                {p.product_type !== "digital" && <><dt className="text-gray-500">Status</dt><dd className={outOfStock ? "font-semibold text-sale" : "font-semibold text-emerald-600"}>{outOfStock ? "Esgotado" : "Em estoque"}</dd></>}
                {p.sku && <><dt className="text-gray-500">SKU</dt><dd>{p.sku}</dd></>}
              </dl>
            </div>
          )}
          {d?.short_description && <p className="mt-3 text-sm text-gray-700">{d.short_description}</p>}
          {p.seller.vacation_mode && <p className="mt-3 rounded bg-yellow-50 p-2 text-sm">{p.seller.vacation_message || "O vendedor está de férias."}</p>}

          {p.listing_type === "bidding" ? (
            <ActionForm action={requestQuote} submit="Solicitar orçamento" className="mt-6 space-y-3">
              <input type="hidden" name="product_id" value={String(p.id)} />
              <div><label className="label">Quantidade</label><input name="quantity" type="number" min={1} defaultValue={1} className="input w-32" /></div>
            </ActionForm>
          ) : p.listing_type === "ordinary_listing" ? (
            p.external_link && <a href={p.external_link} className="btn mt-6">Comprar no site do vendedor</a>
          ) : (
            <ActionForm action={addToCart} submit={outOfStock ? "" : "Adicionar ao carrinho"} className="mt-6 space-y-4" buttonClass="btn-hub h-12 w-full text-base" testId="add-to-cart">
              <input type="hidden" name="product_id" value={String(p.id)} />
              {p.variations.map((v) => {
                const stockMatters = !p.variations.some((x) => x.use_different_price) || !!v.use_different_price;
                return (
                <div key={v.id}>
                  <label className="label">{pickLang(v.label_names, "label")}</label>
                  <select name={`variation${v.id}`} className="select" required defaultValue={String(v.options.find((o) => o.is_default)?.id ?? (v.options.length === 1 ? v.options[0].id : ""))}>
                    <option value="">Selecione</option>
                    {v.options.map((o) => (
                      <option key={o.id} value={o.id} disabled={stockMatters && o.stock !== null && o.stock <= 0}>
                        {pickLang(o.option_names, "option_name")}
                        {v.use_different_price && !o.use_default_price && Number(o.price) > 0 ? ` - ${brl(Number(o.price_discounted) || o.price)}` : ""}
                        {stockMatters && o.stock !== null && o.stock <= 0 ? " (esgotado)" : ""}
                      </option>
                    ))}
                  </select>
                </div>
              );
              })}
              {outOfStock ? <p className="font-semibold text-red-600">Esgotado</p> : (
                <div><label className="label">Quantidade</label><input name="product_quantity" type="number" min={1} max={p.stock ?? undefined} defaultValue={1} className="input h-11 w-28 text-center" /></div>
              )}
            </ActionForm>
          )}
          <div className="mt-4 flex flex-wrap gap-3 text-sm">
            <form action={toggleWishlist}><input type="hidden" name="product_id" value={String(p.id)} /><input type="hidden" name="back" value={back} /><button className={`inline-flex items-center gap-2 rounded-lg border px-3 py-2 transition ${inWish ? "border-accent text-accent" : "border-line hover:border-ink"}`}><HeartIcon className="h-4 w-4" />{inWish ? "Na lista de desejos" : "Adicionar à lista de desejos"}</button></form>
            <ShareLinks title={d?.title ?? ""} path={back} />
          </div>
          <ul className="mt-6 space-y-1 text-sm text-gray-600">
            {p.product_type !== "digital" && <li>Estoque: {p.variations.length ? "conforme a opção" : p.stock}</li>}
            {deliveryTime && <li>Prazo de entrega: {pickLang(deliveryTime.option_array, "option")}</li>}
            {cfg.product.marketplace_product_location && p.address && <li>Localização: {p.address}</li>}
            {p.demo_url && <li><a href={p.demo_url} className="text-brand">Ver demonstração</a></li>}
          </ul>
        </div>
      </div>

      <section className="mt-14 grid gap-10 md:grid-cols-3">
        <div className="md:col-span-2">
          <h2 className="mb-4 border-b border-line pb-3 font-display text-lg font-semibold text-ink">Descrição</h2>
          <div className="prose-content text-sm" dangerouslySetInnerHTML={{ __html: d?.description ?? "" }} />
          {fields.length > 0 && (
            <>
              <h2 className="mb-4 mt-10 border-b border-line pb-3 font-display text-lg font-semibold text-ink">Informações adicionais</h2>
              <table className="table">
                <tbody>
                  {fields.map((f) => {
                    const vals = p.custom_values.filter((v) => v.field_id === f.id);
                    const text = vals.map((v) => (v.selected_option_id ? pickLang(f.options.find((o) => o.id === v.selected_option_id)?.name_data, "name") : v.field_value)).filter(Boolean).join(", ");
                    return <tr key={f.id}><th className="w-1/3">{pickLang(f.name_array, "name")}</th><td>{text}</td></tr>;
                  })}
                </tbody>
              </table>
            </>
          )}
          {p.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{p.tags.map((t) => <Link key={t.id} href={`/produtos?search=${encodeURIComponent(t.tag ?? "")}`} className="badge">{t.tag}</Link>)}</div>}

          <h2 className="mb-4 mt-10 border-b border-line pb-3 font-display text-lg font-semibold text-ink">Avaliações ({reviews.length})</h2>
          {reviews.map((r) => (
            <div key={r.id} className="border-b py-2 text-sm"><b>{reviewers.find((u) => u.id === r.user_id)?.username}</b> <span className="text-yellow-500">{"★".repeat(r.rating ?? 0)}</span> <span className="text-xs text-gray-400">{dateBR(r.created_at)}</span><p>{r.review}</p></div>
          ))}
          <ActionForm action={addReview} submit="Enviar avaliação" className="mt-3 space-y-2">
            <input type="hidden" name="product_id" value={String(p.id)} />
            <select name="rating" className="select w-40" defaultValue="5">{[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{"★".repeat(n)}</option>)}</select>
            <textarea name="review" className="input" rows={2} placeholder="Sua avaliação" />
          </ActionForm>

          <h2 className="mb-4 mt-10 border-b border-line pb-3 font-display text-lg font-semibold text-ink">Comentários ({comments.length})</h2>
          {comments.map((c) => <div key={c.id} className="border-b py-2 text-sm"><b>{c.name}</b> <span className="text-xs text-gray-400">{dateBR(c.created_at)}</span><p>{c.comment}</p></div>)}
          <ActionForm action={addComment} submit="Comentar" className="mt-3 space-y-2">
            <input type="hidden" name="product_id" value={String(p.id)} />
            {!user && <div className="grid grid-cols-2 gap-2"><input name="name" placeholder="Nome" className="input" /><input name="email" type="email" placeholder="E-mail" className="input" /></div>}
            <textarea name="comment" className="input" rows={2} placeholder="Seu comentário" />
          </ActionForm>
        </div>
        <aside className="space-y-4">
          <div className="card text-sm">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {p.seller.avatar && <img src={mediaUrl(p.seller.avatar) ?? ""} alt="" className="h-12 w-12 rounded-full object-cover" />}
              <div><Link href={`/perfil/${p.seller.slug}`} className="font-semibold">{p.seller.username}</Link><div className="text-xs text-gray-500">{p.seller.number_of_sales ?? 0} vendas</div></div>
            </div>
            <ActionForm action={startChat} submit="Enviar mensagem ao vendedor" className="mt-3 space-y-2" buttonClass="btn-outline w-full">
              <input type="hidden" name="receiver_id" value={p.seller.id} />
              <input type="hidden" name="product_id" value={String(p.id)} />
              <input type="hidden" name="subject" value={d?.title ?? ""} />
              <textarea name="message" rows={2} className="input" placeholder="Sua pergunta" />
            </ActionForm>
          </div>
          <details className="card text-sm">
            <summary className="cursor-pointer">Denunciar este produto</summary>
            <ActionForm action={reportAbuse} submit="Enviar denúncia" className="mt-2 space-y-2" buttonClass="btn-gray">
              <input type="hidden" name="item_type" value="product" /><input type="hidden" name="item_id" value={String(p.id)} />
              <textarea name="description" rows={2} className="input" required />
            </ActionForm>
          </details>
        </aside>
      </section>
      {related.length > 0 && <section className="mt-14"><h2 className="mb-4 font-display text-xl font-semibold text-ink">Você também pode gostar</h2><ProductGrid products={related} /></section>}
    </div>
  );
}

function ShareLinks({ title, path }: { title: string; path: string }) {
  const url = `${process.env.SITE_URL ?? ""}${path}`;
  const t = encodeURIComponent(title), u = encodeURIComponent(url);
  return (
    <div className="flex items-center gap-2 text-gray-500">
      <span>Compartilhar:</span>
      <a href={`https://wa.me/?text=${t}%20${u}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className="grid h-8 w-8 place-items-center rounded-full border border-line hover:border-emerald-500 hover:text-emerald-600"><WhatsappIcon className="h-4 w-4" /></a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${u}`} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="grid h-8 w-8 place-items-center rounded-full border border-line hover:border-blue-600 hover:text-blue-600"><FacebookIcon className="h-4 w-4" /></a>
    </div>
  );
}
