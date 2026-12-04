import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTimeBR } from "@/lib/format";
import { replyChat } from "@/app/actions/account";

export default async function Conversa({ params }: PageProps<"/mensagens/[id]">) {
  const user = await requireUser("/mensagens");
  const chat = await db.chat.findFirst({ where: { id: Number((await params).id), OR: [{ sender_id: user.id }, { receiver_id: user.id }] }, include: { messages: { orderBy: { id: "asc" } } } });
  if (!chat) notFound();
  await db.chat_messages.updateMany({ where: { chat_id: chat.id, receiver_id: user.id, is_read: false }, data: { is_read: true } });
  return (
    <div className="card">
      <h1 className="mb-4 text-xl font-bold">{chat.subject}</h1>
      <div className="space-y-2">
        {chat.messages.map((m) => (
          <div key={m.id} className={`max-w-[80%] rounded-lg p-3 text-sm ${m.sender_id === user.id ? "ml-auto bg-brand-light" : "bg-gray-100"}`}>
            <p className="whitespace-pre-wrap">{m.message}</p><p className="mt-1 text-right text-xs text-gray-400">{dateTimeBR(m.created_at)}</p>
          </div>
        ))}
      </div>
      <form action={replyChat} className="mt-4 flex gap-2"><input type="hidden" name="chat_id" value={chat.id} /><textarea name="message" rows={2} className="input" required /><button className="btn">Enviar</button></form>
    </div>
  );
}
