"use client";
import { useActionState } from "react";

export type FormState = { error?: string; ok?: string } | undefined;

/** Formulário genérico para server actions (state, formData), com mensagens de erro/sucesso. */
export function ActionForm({
  action, children, submit = "Salvar", className = "space-y-3", buttonClass = "btn", testId,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  children: React.ReactNode; submit?: string; className?: string; buttonClass?: string; testId?: string;
}) {
  const [state, act, pending] = useActionState(action, undefined);
  return (
    <form action={act} className={className} data-testid={testId}>
      {state?.error && <p className="rounded bg-red-50 p-2 text-sm text-red-700" role="alert">{state.error}</p>}
      {state?.ok && <p className="rounded bg-green-50 p-2 text-sm text-green-700" role="status">{state.ok}</p>}
      {children}
      {submit && <button className={buttonClass} disabled={pending}>{pending ? "Aguarde..." : submit}</button>}
    </form>
  );
}
