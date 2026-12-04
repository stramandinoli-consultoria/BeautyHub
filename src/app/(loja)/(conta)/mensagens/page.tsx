import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateTimeBR } from "@/lib/format";

export const metadata = { title: "Mensagens" };

export default async function Mensagens() {
  const user = await requireUser("/mensagens");
  const chats = await db.chat.findMany({ where: { OR: [{ sender_id: user.id }, { receiver_id: user.id }] }, orderBy: { updated_at: "desc" }, include: { messages: { orderBy: { id: "desc" }, take: 1 } } });
  const others = await db.users.findMany({ where: { id: { in: chats.map((c) => (c.sender_id === user.id ? c.receiver_id! : c.sender_id!)) } }, select: { id: true, username: true } });
  const unread = await db.chat_messages.groupBy({ by: ["chat_id"], where: { receiver_id: user.id, is_read: false }, _count: true });
  return (
    <div className="card">
      <h1 className="mb-4 text-xl font-bold">Mensagens</h1>
      {!chats.length && <p className="text-gray-500">Nenhuma conversa.</p>}
      <ul className="divide-y">
        {chats.map((c) => {
          const other = others.find((u) => u.id === (c.sender_id === user.id ? c.receiver_id : c.sender_id));
          const n = unread.find((u) => u.chat_id === c.id)?._count ?? 0;
          return (
            <li key={c.id}><Link href={`/mensagens/${c.id}`} className="flex justify-between py-3 hover:bg-gray-50">
              <span><b>{other?.username}</b> — {c.subject}<br /><span className="text-sm text-gray-500">{c.messages[0]?.message?.slice(0, 80)}</span></span>
              <span className="text-right text-xs text-gray-400">{dateTimeBR(c.updated_at)}{n > 0 && <span className="ml-2 badge bg-brand text-white">{n}</span>}</span>
            </Link></li>
          );
        })}
      </ul>
    </div>
  );
}
