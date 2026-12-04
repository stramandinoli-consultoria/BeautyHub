import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getCart, updateCartItem } from "@/app/actions/shop";
import { brl, effectivePrice, productUrl } from "@/lib/format";
import { ProductImage } from "@/components/ProductImage";

export const metadata = { title: "Carrinho" };

export default async function Carrinho() {
  const user = await requireUser("/carrinho");
  const cart = await getCart(user.id);
  if (!cart.count)
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Seu carrinho está vazio</h1>
        <Link href="/produtos" className="btn mt-6">Ver produtos</Link>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Carrinho</h1>
        {cart.groups.map((g) => (
          <div key={g.shop.id} className="card">
            <p className="mb-3 text-sm text-gray-500">Vendido por <b className="text-ink">{g.shop.name}</b></p>
            {g.items.map((it) => (
              <div key={it.id} className="flex items-center gap-4 border-t py-3">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded"><ProductImage url={it.product.images[0]?.url} title={it.product.title} /></div>
                <div className="flex-1">
                  <Link href={productUrl(it.product)} className="font-medium hover:text-brand">{it.product.title}</Link>
                  {it.options && <p className="text-xs text-gray-500">{Object.entries(JSON.parse(it.options)).map(([k, v]) => `${k}: ${v}`).join(", ")}</p>}
                  <p className="text-sm text-brand">{brl(effectivePrice(it.product))}</p>
                </div>
                <form action={updateCartItem} className="flex items-center gap-2">
                  <input type="hidden" name="id" value={it.id} />
                  <input type="number" name="quantity" defaultValue={it.quantity} min={0} className="input w-16" />
                  <button className="btn-gray">Atualizar</button>
                </form>
                <form action={updateCartItem}><input type="hidden" name="id" value={it.id} /><input type="hidden" name="quantity" value="0" /><button className="text-sm text-red-600">Remover</button></form>
              </div>
            ))}
            <p className="border-t pt-2 text-right text-sm">Frete da loja: {g.shipping ? brl(g.shipping) : "Grátis"}</p>
          </div>
        ))}
      </div>
      <aside className="card h-fit space-y-2">
        <h2 className="font-bold">Resumo</h2>
        <p className="flex justify-between text-sm"><span>Subtotal</span><span>{brl(cart.subtotal)}</span></p>
        <p className="flex justify-between text-sm"><span>Frete</span><span>{brl(cart.shipping)}</span></p>
        <p className="flex justify-between border-t pt-2 font-bold"><span>Total</span><span className="text-brand">{brl(cart.total)}</span></p>
        <Link href="/checkout" className="btn w-full">Finalizar compra</Link>
      </aside>
    </div>
  );
}
