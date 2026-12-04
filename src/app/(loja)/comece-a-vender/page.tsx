import Link from "next/link";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { SellerForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Comece a vender" };

export default async function ComeceAVender() {
  const user = await getCurrentUser();
  const states = await db.state.findMany({ orderBy: { name: "asc" } });
  if (user?.shop) {
    const s = user.shop.status;
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Sua loja: {user.shop.name}</h1>
        {s === "PENDING" && <p className="mt-3 text-gray-700">Recebemos seu cadastro. Ele está em análise pela equipe do marketplace.</p>}
        {s === "REJECTED" && <p className="mt-3 text-red-700">Seu cadastro foi recusado. Motivo: {user.shop.rejectReason ?? "não informado"}.</p>}
        {s === "APPROVED" && <Link href="/dashboard" className="btn mt-6">Ir para o Painel do Lojista</Link>}
      </div>
    );
  }
  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:grid-cols-2">
      <div>
        <h1 className="text-3xl font-bold">Comece a vender</h1>
        <p className="mt-3 text-gray-700">Abra sua loja no marketplace e venda para todo o Brasil. A verificação do lojista é feita uma única vez, para evitar spam e fraudes.</p>
        <ol className="mt-6 list-decimal space-y-2 pl-5 text-gray-700">
          <li>Cadastre sua conta e sua loja.</li>
          <li>Aguarde a aprovação do marketplace.</li>
          <li>Cadastre seus produtos e escolha um plano.</li>
          <li>Venda e receba pelo marketplace, com saque por PIX.</li>
        </ol>
      </div>
      <div className="card"><SellerForm loggedIn={!!user} states={states} /></div>
    </div>
  );
}
