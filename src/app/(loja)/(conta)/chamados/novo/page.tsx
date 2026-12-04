import { ActionForm } from "@/components/ActionForm";
import { openTicket } from "@/app/actions/account";

export default function Novo() {
  return (
    <ActionForm action={openTicket} submit="Abrir chamado" className="card space-y-3">
      <h1 className="text-xl font-bold">Novo chamado</h1>
      <input name="subject" placeholder="Assunto" className="input" required />
      <textarea name="message" rows={5} className="input" placeholder="Descreva sua dúvida" required />
    </ActionForm>
  );
}
