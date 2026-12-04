import Link from "next/link";
import { db } from "@/lib/db";
import { mediaUrl } from "@/lib/settings";
import { ROLE } from "@/lib/auth";
import { Pagination, pageOf } from "@/components/Pagination";

export const metadata = { title: "Lojas" };
export const dynamic = "force-dynamic";

export default async function Lojas({ searchParams }: PageProps<"/lojas">) {
  const sp = await searchParams;
  const q = typeof sp.search === "string" ? sp.search : "";
  const page = pageOf(sp);
  const where = { role_id: { in: [ROLE.ADMIN, ROLE.VENDOR] }, banned: false, ...(q ? { username: { contains: q, mode: "insensitive" as const } } : {}) };
  const [shops, total] = await Promise.all([
    db.users.findMany({ where, orderBy: { number_of_sales: "desc" }, take: 40, skip: (page - 1) * 40 }),
    db.users.count({ where }),
  ]);
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between"><h1 className="text-2xl font-bold">Lojas</h1>
        <form><input name="search" defaultValue={q} placeholder="Buscar loja" className="input" /></form></div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {shops.map((s) => (
          <Link key={s.id} href={`/perfil/${s.slug}`} className="card text-center hover:shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={mediaUrl(s.avatar) ?? "/avatar.svg"} alt="" className="mx-auto mb-2 h-20 w-20 rounded-full object-cover" />
            <div className="truncate font-medium">{s.username}</div>
            <div className="text-xs text-gray-500">{s.number_of_sales ?? 0} vendas</div>
          </Link>
        ))}
      </div>
      <Pagination page={page} pages={Math.ceil(total / 40)} params={sp} base="/lojas" />
    </div>
  );
}
