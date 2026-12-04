import Link from "next/link";
import { db } from "@/lib/db";
import { brandName } from "@/lib/catalog";
import { mediaUrl } from "@/lib/settings";

export const metadata = { title: "Marcas" };
export const dynamic = "force-dynamic";

export default async function Marcas() {
  const brands = (await db.brands.findMany()).sort((a, b) => brandName(a).localeCompare(brandName(b)));
  return (
    <div className="mx-auto max-w-7xl px-4 py-6">
      <h1 className="mb-6 text-2xl font-bold">Marcas</h1>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
        {brands.map((b) => (
          <Link key={b.id} href={`/produtos?marca=${b.id}`} className="card flex flex-col items-center justify-center gap-2 text-center hover:shadow">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {b.image_path && <img src={mediaUrl(b.image_path) ?? ""} alt="" className="h-16 object-contain" />}
            <span className="text-sm font-medium">{brandName(b)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
