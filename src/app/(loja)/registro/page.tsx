import Link from "next/link";
import { register } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { SocialButtons } from "@/components/SocialButtons";

export const metadata = { title: "Registro" };

export default function RegisterPage() {
  return (
    <div className="mx-auto my-10 max-w-md card">
      <h1 className="mb-4 text-center text-xl font-bold">Registro</h1>
      <SocialButtons />
      <ActionForm action={register} submit="Registrar" buttonClass="btn w-full" testId="register-form">
        <div className="grid grid-cols-2 gap-3">
          <div><label className="label">Primeiro nome</label><input name="first_name" className="input" /></div>
          <div><label className="label">Sobrenome</label><input name="last_name" className="input" /></div>
        </div>
        <div><label className="label">Nome de usuário</label><input name="username" required className="input" /></div>
        <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
        <div><label className="label">Senha</label><input name="password" type="password" required className="input" /></div>
        <div><label className="label">Confirme a senha</label><input name="confirm_password" type="password" required className="input" /></div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="terms" /> Li e aceito os <Link href="/terms-conditions" target="_blank" className="text-brand">Termos e Condições</Link></label>
      </ActionForm>
      <p className="mt-4 text-center text-sm">Já tem conta? <Link href="/conecte-se" className="text-brand">Conecte-se</Link></p>
    </div>
  );
}
