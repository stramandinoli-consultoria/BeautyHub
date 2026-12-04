import Link from "next/link";
import { login } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";
import { SocialButtons } from "@/components/SocialButtons";

export const metadata = { title: "Conecte-se" };

export default async function LoginPage({ searchParams }: PageProps<"/conecte-se">) {
  const sp = await searchParams;
  const next = String(sp.next ?? "");
  return (
    <div className="mx-auto my-10 max-w-md card">
      <h1 className="mb-4 text-center text-xl font-bold">Conecte-se</h1>
      {typeof sp.erro === "string" && <p className="mb-3 rounded bg-red-50 p-2 text-sm text-red-700">{sp.erro}</p>}
      <SocialButtons next={next} />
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
