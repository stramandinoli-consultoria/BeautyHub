import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { dateBR } from "@/lib/format";

export const metadata = { title: "Mensagens" };

export default async function Mensagens() {
  const user = await requireUser("/mensagens");
  const convs = await db.conversation.findMany({
    where: { OR: [{ buyerId: user.id }, { sellerId: user.id }] },
    include: { buyer: true, seller: { include: { shop: true } } },
    orderBy: { updatedAt: "desc" },
  });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Mensagens</h1>
      {!convs.length && <p className="text-gray-500">Nenhuma conversa.</p>}
      {convs.map((c) => {
        const other = c.buyerId === user.id ? c.seller.shop?.name ?? c.seller.firstName : `${c.buyer.firstName} ${c.buyer.lastName}`;
        return <Link key={c.id} href={`/mensagens/${c.id}`} className="card mb-2 block hover:shadow"><b>{c.subject}</b><p className="text-sm text-gray-600">{other} · {dateBR(c.updatedAt)}</p></Link>;
      })}
    </>
  );
}
