import Link from "next/link";
import { login } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";

export const metadata = { title: "Conecte-se" };

export default async function LoginPage({ searchParams }: PageProps<"/conecte-se">) {
  const next = String((await searchParams).next ?? "");
  return (
    <div className="mx-auto my-10 max-w-md card">
      <h1 className="mb-4 text-center text-xl font-bold">Conecte-se</h1>
      <ActionForm action={login} submit="Entrar" buttonClass="btn w-full" testId="login-form">
        <input type="hidden" name="next" value={next} />
        <div><label className="label">E-mail ou usuário</label><input name="email" required className="input" /></div>
        <div><label className="label">Senha</label><input name="password" type="password" required className="input" /></div>
        <p className="text-right text-sm"><Link href="/esqueci-a-senha" className="text-brand">Esqueceu sua senha?</Link></p>
      </ActionForm>
      <p className="mt-4 text-center text-sm">Não tem conta? <Link href={`/registro?next=${encodeURIComponent(next)}`} className="text-brand">Registre-se</Link></p>
    </div>
  );
}
