"use client";
import { useActionState } from "react";
import Link from "next/link";
import { login, register, registerSeller, type FormState } from "@/app/actions/auth";

function Err({ state }: { state: FormState }) {
  return state?.error ? <p className="rounded bg-red-50 p-2 text-sm text-red-700">{state.error}</p> : null;
}

export function LoginForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(login, undefined);
  return (
    <form action={action} className="space-y-3">
      <Err state={state} />
      <input type="hidden" name="next" value={next} />
      <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
      <div><label className="label">Senha</label><input name="password" type="password" required className="input" /></div>
      <button className="btn w-full" disabled={pending}>Entrar</button>
      <p className="text-center text-sm">Não tem conta? <Link href={`/registro?next=${encodeURIComponent(next)}`} className="text-brand">Registre-se</Link></p>
    </form>
  );
}

function AccountFields() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Primeiro nome</label><input name="firstName" required className="input" /></div>
        <div><label className="label">Sobrenome</label><input name="lastName" required className="input" /></div>
      </div>
      <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
      <div className="grid grid-cols-2 gap-3">
        <div><label className="label">Senha</label><input name="password" type="password" required minLength={8} className="input" /></div>
        <div><label className="label">Confirmar senha</label><input name="confirm" type="password" required className="input" /></div>
      </div>
    </>
  );
}

function Terms() {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input type="checkbox" name="terms" required /> Li e aceito os <Link href="/termos-e-condicoes" className="text-brand" target="_blank">Termos e Condições Gerais</Link>
    </label>
  );
}

export function RegisterForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(register, undefined);
  return (
    <form action={action} className="space-y-3">
      <Err state={state} />
      <input type="hidden" name="next" value={next} />
      <AccountFields />
      <Terms />
      <button className="btn w-full" disabled={pending}>Registro</button>
    </form>
  );
}

export function SellerForm({ loggedIn, states }: { loggedIn: boolean; states: { uf: string; name: string }[] }) {
  const [state, action, pending] = useActionState(registerSeller, undefined);
  return (
    <form action={action} className="space-y-3">
      <Err state={state} />
      {!loggedIn && <AccountFields />}
      <div><label className="label">CPF/CNPJ</label><input name="taxId" required className="input" /></div>
      <div><label className="label">Nome da loja</label><input name="shopName" required className="input" /></div>
      <div><label className="label">Telefone</label><input name="phone" required className="input" /></div>
      <div className="grid grid-cols-3 gap-3">
        <div><label className="label">Estado</label><select name="uf" required className="input">{states.map((s) => <option key={s.uf} value={s.uf}>{s.name}</option>)}</select></div>
        <div><label className="label">Cidade</label><input name="city" required className="input" /></div>
        <div><label className="label">CEP</label><input name="zipCode" required className="input" /></div>
      </div>
      <div><label className="label">Descrição da loja</label><textarea name="description" rows={3} className="input" /></div>
      <Terms />
      <button className="btn w-full" disabled={pending}>Enviar cadastro</button>
    </form>
  );
}
