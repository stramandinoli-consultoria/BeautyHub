import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { DeleteButton } from "@/components/DeleteButton";

export default async function Mensagens() {
  const [msgs, convs] = await Promise.all([
    db.contactMessage.findMany({ orderBy: { createdAt: "desc" } }),
    db.conversation.findMany({ include: { buyer: true, seller: true, _count: { select: { messages: true } } }, orderBy: { updatedAt: "desc" }, take: 100 }),
  ]);
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Mensagens de contato</h1>
      <table className="table card mb-8 p-0"><thead><tr><th>Nome</th><th>E-mail</th><th>Mensagem</th><th>Data</th><th /></tr></thead>
        <tbody>{msgs.map((m) => <tr key={m.id}><td>{m.name}</td><td><a href={`mailto:${m.email}`} className="text-brand">{m.email}</a></td><td>{m.message}</td><td>{dateBR(m.createdAt)}</td><td><DeleteButton model="contact" id={m.id} back="/admin/mensagens" /></td></tr>)}</tbody></table>
      <h2 className="mb-2 text-lg font-bold">Mensagens de chat (cliente e loja)</h2>
      <table className="table card p-0"><thead><tr><th>Assunto</th><th>Remetente</th><th>Destinatário</th><th>Mensagens</th><th>Atualizado</th><th /></tr></thead>
        <tbody>{convs.map((c) => <tr key={c.id}><td>{c.subject}</td><td>{c.buyer.email}</td><td>{c.seller.email}</td><td>{c._count.messages}</td><td>{dateBR(c.updatedAt)}</td><td><a href={`/mensagens/${c.id}`} className="text-brand">Ver</a></td></tr>)}</tbody></table>
    </>
  );
}
