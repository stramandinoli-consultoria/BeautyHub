import Link from "next/link";
import { groupBySeller, pricedCart } from "@/lib/cart";
import { brl } from "@/lib/format";
import { removeFromCart, updateCartQuantity } from "@/app/actions/shop";

export const metadata = { title: "Carrinho" };
export const dynamic = "force-dynamic";

export default async function Carrinho() {
  const lines = await pricedCart();
  const groups = groupBySeller(lines);
  const subtotal = lines.reduce((a, l) => a + l.total, 0);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Carrinho de compras</h1>
      {!lines.length ? (
        <p className="card text-center">Seu carrinho está vazio. <Link href="/" className="text-brand">Continue comprando</Link></p>
      ) : (
        <div className="grid gap-6 md:grid-cols-3">
          <div className="space-y-4 md:col-span-2">
            {groups.map((g) => (
              <div key={g.sellerId} className="card">
                <div className="mb-2 text-sm text-gray-500">Vendido por <b>{g.sellerName}</b></div>
                {g.lines.map((l) => (
                  <div key={l.key} className="flex items-center gap-4 border-t py-3" data-testid="cart-line">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {l.image ? <img src={l.image} alt="" className="h-16 w-16 rounded object-cover" /> : <div className="h-16 w-16 rounded bg-gray-100" />}
                    <div className="flex-1">
                      <Link href={`/${l.slug}`} className="font-medium">{l.title}</Link>
                      {l.optionLabel && <div className="text-xs text-gray-500">{l.optionLabel}</div>}
                      <div className="text-sm">{brl(l.unit)}</div>
                      {l.quantity > l.stock && l.productType !== "digital" && <div className="text-xs text-red-600">Estoque disponível: {l.stock}</div>}
                    </div>
                    <form action={updateCartQuantity} className="flex items-center gap-1">
                      <input type="hidden" name="key" value={l.key} />
                      <input name="quantity" type="number" min={0} defaultValue={l.quantity} className="input w-16" />
                      <button className="btn-gray">OK</button>
                    </form>
                    <div className="w-24 text-right font-semibold">{brl(l.total)}</div>
                    <form action={removeFromCart}><input type="hidden" name="key" value={l.key} /><button className="text-sm text-red-600" aria-label="Remover">✕</button></form>
                  </div>
                ))}
              </div>
            ))}
          </div>
          <div className="card h-fit space-y-3">
            <div className="flex justify-between"><span>Subtotal</span><b>{brl(subtotal)}</b></div>
            <p className="text-xs text-gray-500">Frete e cupom são calculados no checkout.</p>
            <Link href="/checkout" className="btn w-full">Finalizar compra</Link>
          </div>
        </div>
      )}
    </div>
  );
}
