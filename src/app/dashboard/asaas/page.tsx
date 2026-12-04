import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { asaasConfig } from "@/lib/asaas";
import { brl, dateTimeBR } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { createAsaasAccount, linkAsaasWallet } from "@/app/actions/seller";

export default async function SellerAsaas() {
  const user = await requireSeller();
  const cfg = await asaasConfig();
  const [acc, splits, payouts] = await Promise.all([
    db.asaas_accounts.findUnique({ where: { user_id_environment: { user_id: user.id, environment: cfg.environment } } }),
    db.asaas_order_splits.findMany({ where: { seller_id: user.id }, orderBy: { order_id: "desc" }, take: 30 }),
    db.asaas_payouts.findMany({ where: { seller_id: user.id }, orderBy: { id: "desc" }, take: 30 }),
  ]);
  return (
    <div className="space-y-4">
      <div className="card">
        <h1 className="text-xl font-bold">Recebimentos pelo Asaas</h1>
        <p className="text-sm text-gray-600">Ambiente: {cfg.environment === "production" ? "produção" : "sandbox (testes)"}. {cfg.escrowDays > 0 ? `O marketplace recebe o pagamento e repassa para sua carteira ${cfg.payoutDays} dias após a confirmação.` : "Sua parte de cada venda cai direto na sua carteira Asaas (split), já descontada a comissão."}</p>
        {acc?.wallet_id ? <p className="mt-3 rounded bg-green-50 p-3 text-sm text-green-800" data-testid="asaas-wallet">Carteira vinculada: <b>{acc.wallet_id}</b>{acc.account_id && <> · conta {acc.account_id}</>}</p>
          : acc?.creation_started ? <p className="mt-3 rounded bg-yellow-50 p-3 text-sm">Criação da subconta em andamento…</p> : null}
      </div>
      {!acc?.wallet_id && (
        <div className="grid gap-4 lg:grid-cols-2">
          <ActionForm action={createAsaasAccount} submit="Criar subconta Asaas" className="card grid grid-cols-2 gap-3" testId="asaas-create">
            <h2 className="col-span-2 font-semibold">Criar subconta (recomendado)</h2>
            <input name="name" placeholder="Nome ou razão social" defaultValue={`${user.first_name ?? ""} ${user.last_name ?? ""}`.trim()} className="input col-span-2" />
            <input name="email" placeholder="E-mail" defaultValue={user.email ?? ""} className="input" />
            <input name="cpfCnpj" placeholder="CPF ou CNPJ" defaultValue={user.tax_registration_number ?? ""} className="input" />
            <input name="mobilePhone" placeholder="Celular" defaultValue={user.phone_number ?? ""} className="input" />
            <input name="birthDate" type="date" className="input" title="Data de nascimento (pessoa física)" />
            <select name="companyType" className="select"><option value="">Tipo de empresa (CNPJ)</option><option value="MEI">MEI</option><option value="LIMITED">Limitada</option><option value="INDIVIDUAL">Individual</option><option value="ASSOCIATION">Associação</option></select>
            <input name="incomeValue" placeholder="Faturamento mensal (R$)" className="input" />
            <input name="postalCode" placeholder="CEP" defaultValue={user.zip_code ?? ""} className="input" />
            <input name="address" placeholder="Endereço" defaultValue={user.address ?? ""} className="input" />
            <input name="addressNumber" placeholder="Número" className="input" />
            <input name="province" placeholder="Bairro" className="input" />
          </ActionForm>
          <ActionForm action={linkAsaasWallet} submit="Vincular carteira" className="card space-y-3" buttonClass="btn-outline">
            <h2 className="font-semibold">Já tenho conta Asaas</h2>
            <p className="text-xs text-gray-500">No app do Asaas: Minha conta › Integrações › Wallet ID.</p>
            <input name="wallet_id" placeholder="Wallet ID (UUID)" className="input" />
            <input name="cpfCnpj" placeholder="CPF ou CNPJ da conta" className="input" />
          </ActionForm>
        </div>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Splits recebidos</h2>{splits.map((s) => <p key={s.order_product_id} className="border-b py-1">Pedido {s.order_id} · bruto {brl(s.gross_amount)} · comissão {brl(s.fee_amount)} · <b>{brl(s.split_amount)}</b></p>)}{!splits.length && <p className="text-gray-500">Nenhum.</p>}</div>
        <div className="card text-sm"><h2 className="mb-2 font-semibold">Repasses</h2>{payouts.map((p) => <p key={p.id} className="border-b py-1">Pedido {p.order_id} · {brl(p.amount)} · {p.status} · previsto {dateTimeBR(new Date(Number(p.due_at) * 1000))}</p>)}{!payouts.length && <p className="text-gray-500">Nenhum.</p>}</div>
      </div>
    </div>
  );
}
