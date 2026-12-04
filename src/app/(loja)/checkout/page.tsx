import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { buildCheckout } from "@/lib/checkout";
import { brl } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { placeOrder, saveAddress } from "@/app/actions/checkout";

export const metadata = { title: "Finalizar compra" };
export const dynamic = "force-dynamic";

export default async function Checkout({ searchParams }: PageProps<"/checkout">) {
  const user = await requireUser("/checkout");
  const sp = await searchParams;
  const s = (k: string) => (typeof sp[k] === "string" ? (sp[k] as string) : "");
  const [addresses, states] = await Promise.all([
    db.shipping_addresses.findMany({ where: { user_id: user.id }, orderBy: { id: "desc" } }),
    db.location_states.findMany({ where: { country_id: 30 }, orderBy: { name: "asc" } }),
  ]);
  const addr = addresses.find((a) => String(a.id) === s("endereco")) ?? addresses[0];
  const picks: Record<string, string> = {};
  for (const k of Object.keys(sp)) if (k.startsWith("ship_")) picks[k] = s(k);
  const co = await buildCheckout({ userId: user.id, stateId: addr?.state_id ?? null, picks, couponCode: s("cupom") || undefined });
  if (!co.lines.length) redirect("/carrinho");

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Finalizar compra</h1>
      <div className="grid gap-6 md:grid-cols-3">
        <div className="space-y-6 md:col-span-2">
          <section className="card">
            <h2 className="mb-3 font-semibold">1. Endereço de entrega</h2>
            {addresses.length > 0 && (
              <form className="mb-4 space-y-2">
                {addresses.map((a) => (
                  <label key={a.id} className="flex items-start gap-2 text-sm">
                    <input type="radio" name="endereco" value={a.id} defaultChecked={a.id === addr?.id} />
                    <span><b>{a.title}</b> — {a.first_name} {a.last_name}, {a.address}, {a.number} {a.address_info} — {a.neighborhood}, {a.city}/{a.uf} — CEP {a.zip_code}</span>
                  </label>
                ))}
                <button className="btn-gray">Usar este endereço</button>
              </form>
            )}
            <details open={!addresses.length}>
              <summary className="cursor-pointer text-sm text-brand">+ Novo endereço</summary>
              <ActionForm action={saveAddress} submit="Salvar endereço" className="mt-3 grid grid-cols-2 gap-3" testId="address-form">
                <input name="title" placeholder="Nome do endereço (ex.: Casa)" className="input col-span-2" />
                <input name="first_name" placeholder="Nome" defaultValue={user.first_name ?? ""} className="input" />
                <input name="last_name" placeholder="Sobrenome" defaultValue={user.last_name ?? ""} className="input" />
                <input name="email" type="email" placeholder="E-mail" defaultValue={user.email ?? ""} className="input" />
                <input name="phone_number" placeholder="Telefone" defaultValue={user.phone_number ?? ""} className="input" />
                <input name="zip_code" placeholder="CEP" className="input" />
                <select name="state_id" className="select" defaultValue=""><option value="">Estado</option>{states.map((st) => <option key={st.id} value={st.id}>{st.name}</option>)}</select>
                <input name="city" placeholder="Cidade" className="input" />
                <input name="neighborhood" placeholder="Bairro" className="input" />
                <input name="address" placeholder="Rua / Avenida" className="input" />
                <input name="number" placeholder="Número" className="input" />
                <input name="address_info" placeholder="Complemento" className="input col-span-2" />
              </ActionForm>
            </details>
          </section>

          {addr && (
            <form className="card space-y-4">
              <h2 className="font-semibold">2. Frete e cupom</h2>
              <input type="hidden" name="endereco" value={addr.id} />
              {co.sellers.map((g) => (
                <div key={g.sellerId} className="text-sm">
                  <div className="mb-1 text-gray-500">Loja <b>{g.sellerName}</b> ({g.lines.length} item(ns))</div>
                  {g.options.map((o) => (
                    <label key={String(o.methodId)} className="flex items-center gap-2">
                      <input type="radio" name={`ship_${g.sellerId}`} value={String(o.methodId)} defaultChecked={o === g.picked} /> {o.name} — {o.cost ? brl(o.cost) : "Grátis"}
                    </label>
                  ))}
                </div>
              ))}
              <div className="flex gap-2"><input name="cupom" defaultValue={s("cupom")} placeholder="Cupom de desconto" className="input" /><button className="btn-gray">Atualizar</button></div>
              {co.couponError && <p className="text-sm text-red-600">{co.couponError}</p>}
              {co.coupon && <p className="text-sm text-green-700">Cupom {co.coupon.code} aplicado: -{brl(co.discount)}</p>}
            </form>
          )}

          {addr && (
            <ActionForm action={placeOrder} submit="Confirmar pedido" className="card space-y-3" buttonClass="btn w-full" testId="place-order">
              <h2 className="font-semibold">3. Pagamento</h2>
              <input type="hidden" name="endereco" value={addr.id} />
              <input type="hidden" name="cupom" value={co.coupon?.code ?? ""} />
              {co.sellers.map((g) => <input key={g.sellerId} type="hidden" name={`ship_${g.sellerId}`} value={String(g.picked.methodId)} />)}
              {!co.payments.length && <p className="text-sm text-red-600">Nenhuma forma de pagamento ativa. Configure em Admin › Configurações de pagamento.</p>}
              {co.payments.map((p, i) => (
                <label key={p.key} className="flex items-center gap-2 text-sm">
                  <input type="radio" name="payment_method" value={p.key} defaultChecked={i === 0} /> <b>{p.label}</b> {p.note && <span className="text-gray-500">— {p.note}</span>}
                </label>
              ))}
              <div><label className="label">CPF ou CNPJ do pagador</label><input name="cpf" defaultValue={user.tax_registration_number ?? ""} className="input" /></div>
            </ActionForm>
          )}
        </div>
        <aside className="card h-fit space-y-2 text-sm">
          <h2 className="mb-2 font-semibold">Resumo do pedido</h2>
          {co.lines.map((l) => <div key={l.key} className="flex justify-between gap-2"><span className="truncate">{l.quantity}× {l.title}</span><span>{brl(l.total)}</span></div>)}
          <hr />
          <div className="flex justify-between"><span>Subtotal</span><span>{brl(co.subtotal)}</span></div>
          <div className="flex justify-between"><span>Frete</span><span>{brl(co.shippingTotal)}</span></div>
          {co.discount > 0 && <div className="flex justify-between text-green-700"><span>Cupom</span><span>-{brl(co.discount)}</span></div>}
          <div className="flex justify-between text-base font-bold"><span>Total</span><span data-testid="checkout-total">{brl(co.total)}</span></div>
          {co.pixDiscount > 0 && <p className="text-xs text-gray-500">No PIX: {co.pixDiscount}% de desconto no total.</p>}
          <Link href="/carrinho" className="block pt-2 text-brand">‹ Voltar ao carrinho</Link>
        </aside>
      </div>
    </div>
  );
}
