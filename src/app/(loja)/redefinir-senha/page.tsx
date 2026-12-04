import { resetPassword } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";

export const metadata = { title: "Nova senha" };

export default async function Page({ searchParams }: PageProps<"/redefinir-senha">) {
  const token = String((await searchParams).token ?? "");
  return (
    <div className="mx-auto my-10 max-w-md card">
      <h1 className="mb-4 text-center text-xl font-bold">Nova senha</h1>
      <ActionForm action={resetPassword} submit="Alterar senha" buttonClass="btn w-full">
        <input type="hidden" name="token" value={token} />
        <div><label className="label">Nova senha</label><input name="password" type="password" required className="input" /></div>
      </ActionForm>
    </div>
  );
}
