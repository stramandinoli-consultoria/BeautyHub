import { db } from "@/lib/db";
import { requireSeller } from "@/lib/auth";
import { brl, dateBR } from "@/lib/format";
import { ActionForm } from "@/components/ActionForm";
import { requestPayout, savePayoutAccount } from "@/app/actions/seller";

export default async function Saques() {
  const user = await requireSeller();
  const [ps, acc, list] = await Promise.all([db.payment_settings.findFirst(), db.users_payout_accounts.findFirst({ where: { user_id: user.id } }), db.payouts.findMany({ where: { user_id: user.id }, orderBy: { id: "desc" } })]);
  const methods = [ps?.payout_iban_enabled && ["iban", "PIX / conta bancária"], ps?.payout_paypal_enabled && ["paypal", "PayPal"], ps?.payout_swift_enabled && ["swift", "SWIFT"], ps?.payout_bitcoin_enabled && ["bitcoin", "Bitcoin"]].filter(Boolean) as string[][];
  return (
    <div className="space-y-4">
      <div className="card"><h1 className="text-xl font-bold">Saldo: {brl(user.balance)}</h1><p className="text-sm text-gray-500">Saldo de vendas pagas fora do Asaas (transferência, pagamento na entrega). Vendas pelo Asaas caem direto na sua carteira.</p></div>
      <div className="grid gap-4 lg:grid-cols-2">
        <ActionForm action={requestPayout} submit="Solicitar saque" className="card space-y-3">
          <h2 className="font-semibold">Solicitar saque</h2>
          <select name="payout_method" className="select">{methods.length ? methods.map(([k, l]) => <option key={k} value={k}>{l}</option>) : <option value="iban">PIX / conta bancária</option>}</select>
          <input name="amount" placeholder="Valor (R$)" className="input" />
        </ActionForm>
        <ActionForm action={savePayoutAccount} className="card space-y-3">
          <h2 className="font-semibold">Dados para receber</h2>
          <input name="iban_full_name" defaultValue={acc?.iban_full_name ?? ""} placeholder="Titular" className="input" />
          <input name="iban_bank_name" defaultValue={acc?.iban_bank_name ?? ""} placeholder="Banco" className="input" />
          <input name="iban_number" defaultValue={acc?.iban_number ?? ""} placeholder="Chave PIX ou agência/conta" className="input" />
          <input name="payout_paypal_email" defaultValue={acc?.payout_paypal_email ?? ""} placeholder="E-mail PayPal (opcional)" className="input" />
        </ActionForm>
      </div>
      <div className="card"><h2 className="mb-2 font-semibold">Histórico</h2><table className="table"><tbody>{list.map((p) => <tr key={p.id}><td>{p.payout_method}</td><td>{brl(p.amount)}</td><td>{p.status ? "Concluído" : "Pendente"}</td><td>{dateBR(p.created_at)}</td></tr>)}</tbody></table></div>
    </div>
  );
}
