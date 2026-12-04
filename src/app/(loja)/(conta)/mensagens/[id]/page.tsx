import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { sendMessage } from "@/app/actions/account";

export default async function Conversa({ params }: PageProps<"/mensagens/[id]">) {
  const user = await requireUser("/mensagens");
  const id = Number((await params).id);
  const conv = await db.conversation.findUnique({ where: { id }, include: { messages: { include: { sender: true }, orderBy: { createdAt: "asc" } } } });
  if (!conv || (![conv.buyerId, conv.sellerId].includes(user.id) && user.role !== "ADMIN")) notFound();
  await db.chatMessage.updateMany({ where: { conversationId: id, senderId: { not: user.id } }, data: { read: true } });
  return (
    <>
      <h1 className="mb-4 text-xl font-bold">{conv.subject}</h1>
      <div className="space-y-2">
        {conv.messages.map((m) => (
          <div key={m.id} className={`max-w-[75%] rounded-lg p-3 text-sm ${m.senderId === user.id ? "ml-auto bg-brand-light" : "bg-gray-100"}`}>
            <p className="text-xs font-semibold">{m.sender.firstName}</p>{m.text}
          </div>
        ))}
      </div>
      <form action={sendMessage} className="mt-4 flex gap-2">
        <input type="hidden" name="conversationId" value={conv.id} />
        <input name="text" required className="input" placeholder="Escreva sua mensagem" />
        <button className="btn">Enviar</button>
      </form>
    </>
  );
}
