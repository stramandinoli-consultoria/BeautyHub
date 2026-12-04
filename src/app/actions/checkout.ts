"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { writeCart } from "@/lib/cart";
import { UF } from "@/lib/format";
import { buildCheckout } from "@/lib/checkout";
import { createAsaasCharge, createOrder, type ShippingAddress } from "@/lib/orders";
import { asaasErrorMessage, type BillingKey } from "@/lib/asaas";
import type { FormState } from "@/components/ActionForm";
import { emailOrderPlaced } from "@/lib/notify";

export async function saveAddress(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/checkout");
  const g = (k: string) => String(fd.get(k) ?? "").trim();
  for (const k of ["first_name", "last_name", "email", "phone_number", "zip_code", "address", "number", "neighborhood", "city", "state_id"])
    if (!g(k)) return { error: "Preencha todos os campos obrigatórios do endereço." };
  const state = await db.location_states.findUnique({ where: { id: Number(g("state_id")) } });
  const a = await db.shipping_addresses.create({
    data: {
      user_id: user.id, title: g("title") || "Meu endereço", first_name: g("first_name"), last_name: g("last_name"), email: g("email"), phone_number: g("phone_number"),
      zip_code: g("zip_code"), address: g("address"), number: g("number"), neighborhood: g("neighborhood"), address_info: g("address_info"), city: g("city"),
      uf: UF[state?.name ?? ""] ?? "", state_id: state?.id ?? null, country_id: "30", address_type: "shipping",
    },
  });
  redirect(`/checkout?endereco=${a.id}`);
}

export async function placeOrder(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/checkout");
  const addressId = Number(fd.get("endereco"));
  const addr = await db.shipping_addresses.findFirst({ where: { id: addressId, user_id: user.id } });
  if (!addr) return { error: "Escolha o endereço de entrega." };
  const method = String(fd.get("payment_method") ?? "");
  const cpf = String(fd.get("cpf") ?? "").replace(/\D/g, "");
  if (method.startsWith("asaas_") && cpf.length !== 11 && cpf.length !== 14) return { error: "Informe um CPF ou CNPJ válido para o pagamento." };
  const picks: Record<string, string> = {};
  for (const [k, v] of fd.entries()) if (k.startsWith("ship_")) picks[k] = String(v);
  const co = await buildCheckout({ userId: user.id, stateId: addr.state_id, zipCode: addr.zip_code, picks, couponCode: String(fd.get("cupom") ?? "") || undefined });
  if (!co.lines.length) return { error: "Seu carrinho está vazio." };
  if (!co.payments.some((p) => p.key === method)) return { error: "Escolha a forma de pagamento." };
  for (const l of co.lines) if (l.productType !== "digital" && l.quantity > l.stock) return { error: `Estoque insuficiente para "${l.title}".` };
  if (cpf && cpf !== (user.tax_registration_number ?? "").replace(/\D/g, "")) await db.users.update({ where: { id: user.id }, data: { tax_registration_number: cpf } });

  const address: ShippingAddress = {
    first_name: addr.first_name ?? "", last_name: addr.last_name ?? "", email: addr.email ?? "", phone_number: addr.phone_number ?? "", zip_code: addr.zip_code ?? "",
    address: addr.address ?? "", number: addr.number ?? "", neighborhood: addr.neighborhood ?? "", address_info: addr.address_info ?? "", city: addr.city ?? "",
    uf: addr.uf ?? "", state_id: addr.state_id, country_id: 30,
  };
  const labels: Record<string, string> = { bank_transfer: "Bank Transfer", cash_on_delivery: "Cash On Delivery" };
  const order = await createOrder({ buyer: user, lines: co.lines, shipping: co.shipping, address, paymentMethod: labels[method] ?? "Asaas", coupon: co.coupon });
  if (method === "cash_on_delivery") await db.order_products.updateMany({ where: { order_id: BigInt(order.id) }, data: { order_status: "order_processing" } });
  await writeCart([]);
  await emailOrderPlaced(order.id);

  if (method.startsWith("asaas_")) {
    try {
      await createAsaasCharge(order.id, method.replace("asaas_", "") as BillingKey, {
        name: `${address.first_name} ${address.last_name}`.trim(), email: address.email || user.email || "", cpfCnpj: cpf, phone: address.phone_number,
      });
    } catch (e) {
      console.error("Asaas", e, (await headers()).get("host"));
      redirect(`/pedido/${order.order_number}/pagamento?erro=${encodeURIComponent(asaasErrorMessage(e))}`);
    }
  }
  redirect(`/pedido/${order.order_number}/pagamento`);
}

/** Gera de novo a cobrança (ex.: falha de comunicação na primeira tentativa ou troca de forma de pagamento). */
export async function retryCharge(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser("/pedidos");
  const order = await db.orders.findFirst({ where: { order_number: BigInt(String(fd.get("order_number"))), buyer_id: user.id } });
  if (!order || order.payment_status !== "awaiting_payment") return { error: "Pedido não encontrado ou já pago." };
  const billing = String(fd.get("billing")) as BillingKey;
  const ship = JSON.parse(order.shipping_data ?? "{}");
  try {
    await createAsaasCharge(order.id, billing, { name: `${ship.first_name ?? ""} ${ship.last_name ?? ""}`.trim() || user.username || "", email: ship.email || user.email || "", cpfCnpj: user.tax_registration_number ?? "", phone: ship.phone_number });
  } catch (e) {
    return { error: asaasErrorMessage(e) };
  }
  redirect(`/pedido/${order.order_number}/pagamento`);
}
