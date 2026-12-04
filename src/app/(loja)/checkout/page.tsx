import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { checkout, getCart } from "@/app/actions/shop";
import { brl } from "@/lib/format";

export const metadata = { title: "Finalizar compra" };

export default async function Checkout({ searchParams }: PageProps<"/checkout">) {
  const user = await requireUser("/checkout");
  const cart = await getCart(user.id);
  if (!cart.count) redirect("/carrinho");
  const [states, sp] = await Promise.all([db.state.findMany({ orderBy: { name: "asc" } }), searchParams]);
  return (
    <form action={checkout} className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-[1fr_320px]">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Finalizar compra</h1>
        {sp.erro && <p className="rounded bg-red-50 p-2 text-sm text-red-700">Preencha o endereço de entrega.</p>}
        <div className="card grid gap-3 sm:grid-cols-2">
          <h2 className="font-bold sm:col-span-2">Endereço de entrega</h2>
          <div className="sm:col-span-2"><label className="label">Destinatário</label><input name="recipient" required defaultValue={`${user.firstName} ${user.lastName}`} className="input" /></div>
          <div><label className="label">CEP</label><input name="zipCode" required className="input" /></div>
          <div><label className="label">Telefone</label><input name="phone" defaultValue={user.phone ?? ""} className="input" /></div>
          <div className="sm:col-span-2"><label className="label">Rua</label><input name="street" required className="input" /></div>
          <div><label className="label">Número</label><input name="number" required className="input" /></div>
          <div><label className="label">Complemento</label><input name="complement" className="input" /></div>
          <div><label className="label">Bairro</label><input name="neighborhood" required className="input" /></div>
          <div><label className="label">Cidade</label><input name="city" required className="input" /></div>
          <div><label className="label">Estado</label><select name="uf" required className="input">{states.map((s) => <option key={s.uf} value={s.uf}>{s.name}</option>)}</select></div>
        </div>
        <div className="card space-y-2">
          <h2 className="font-bold">Pagamento</h2>
          {[["pix", "PIX"], ["boleto", "Boleto"], ["cartao", "Cartão de crédito"]].map(([v, l], i) => (
            <label key={v} className="flex items-center gap-2"><input type="radio" name="paymentMethod" value={v} defaultChecked={i === 0} /> {l}</label>
          ))}
          <p className="text-xs text-gray-500">O pedido é criado como “aguardando pagamento”. A cobrança real será feita pelo gateway configurado (Pagar.me, Asaas ou Mercado Pago).</p>
        </div>
      </div>
      <aside className="card h-fit space-y-2">
        <h2 className="font-bold">Resumo</h2>
        {cart.groups.flatMap((g) => g.items).map((it) => <p key={it.id} className="flex justify-between text-sm"><span className="truncate pr-2">{it.quantity}× {it.product.title}</span></p>)}
        <p className="flex justify-between border-t pt-2 text-sm"><span>Subtotal</span><span>{brl(cart.subtotal)}</span></p>
        <p className="flex justify-between text-sm"><span>Frete</span><span>{brl(cart.shipping)}</span></p>
        <p className="flex justify-between border-t pt-2 font-bold"><span>Total</span><span className="text-brand">{brl(cart.total)}</span></p>
        <button className="btn w-full">Confirmar pedido</button>
      </aside>
    </form>
  );
}
