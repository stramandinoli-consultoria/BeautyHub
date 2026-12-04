import Link from "next/link";
import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { moderateComment } from "@/app/actions/admin";

export default async function Comentarios({ searchParams }: PageProps<"/admin/comentarios">) {
  const approved = (await searchParams).aprovados === "1";
  const comments = await db.comment.findMany({ where: { approved }, include: { product: true, blogPost: true }, orderBy: { createdAt: "desc" }, take: 300 });
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Comentários</h1>
      <div className="mb-4 flex gap-2"><Link href="/admin/comentarios" className={!approved ? "btn btn-sm" : "btn-gray"}>Pendentes</Link><Link href="/admin/comentarios?aprovados=1" className={approved ? "btn btn-sm" : "btn-gray"}>Aprovados</Link></div>
      <table className="table card p-0"><thead><tr><th>Nome</th><th>E-mail</th><th>Comentário</th><th>Onde</th><th>IP</th><th>Data</th><th /></tr></thead>
        <tbody>{comments.map((c) => (
          <tr key={c.id}><td>{c.name}</td><td>{c.email}</td><td>{c.text}</td><td>{c.product?.title ?? c.blogPost?.title}</td><td>{c.ip}</td><td>{dateBR(c.createdAt)}</td>
            <td className="whitespace-nowrap">{!approved && <form action={moderateComment} className="inline"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="approve" /><button className="btn btn-sm mr-1">Aprovar</button></form>}
              <form action={moderateComment} className="inline"><input type="hidden" name="id" value={c.id} /><input type="hidden" name="action" value="delete" /><button className="text-red-600">Excluir</button></form></td></tr>
        ))}</tbody></table>
    </>
  );
}
