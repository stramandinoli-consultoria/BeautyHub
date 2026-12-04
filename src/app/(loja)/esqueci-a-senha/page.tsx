import { forgotPassword } from "@/app/actions/auth";
import { ActionForm } from "@/components/ActionForm";

export const metadata = { title: "Redefinir senha" };

export default function Page() {
  return (
    <div className="mx-auto my-10 max-w-md card">
      <h1 className="mb-4 text-center text-xl font-bold">Redefinir senha</h1>
      <ActionForm action={forgotPassword} submit="Enviar" buttonClass="btn w-full">
        <div><label className="label">E-mail</label><input name="email" type="email" required className="input" /></div>
      </ActionForm>
    </div>
  );
}
