import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, isVendor } from "@/lib/auth";
import { LANG_ID } from "@/lib/php";
import { mediaUrl } from "@/lib/settings";
import { PRODUCT_CSV_COLUMNS, toCsv } from "@/lib/csv";

const money = (c: bigint | null) => (c == null ? "" : (Number(c) / 100).toFixed(2).replace(".", ","));

/** ?modelo=1 baixa a planilha modelo; sem parâmetro exporta os produtos do vendedor no mesmo formato. */
export async function GET(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isVendor(user)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const modelo = new URL(req.url).searchParams.get("modelo");
  let rows: (string | number | null)[][];
  if (modelo) {
    const cat = await db.categories.findFirst({ where: { visibility: true }, select: { id: true } });
    rows = [["Shampoo Hidratante 300ml", "SKU-001", cat?.id ?? 1, "49,90", "39,90", 10, "Resumo curto", "Descrição completa", "shampoo|hidratação", "", "0,35", "7", "20", "7", "", "https://exemplo.com/imagem1.jpg|https://exemplo.com/imagem2.jpg", ""]];
  } else {
    const ps = await db.products.findMany({ where: { user_id: user.id, is_deleted: false }, orderBy: { id: "asc" }, include: { images: { orderBy: { is_main: "desc" } } } });
    const dets = await db.product_details.findMany({ where: { product_id: { in: ps.map((p) => p.id) }, lang_id: LANG_ID } });
    const tags = await db.product_tags.findMany({ where: { product_id: { in: ps.map((p) => p.id) } } });
    rows = ps.map((p) => {
      const d = dets.find((x) => x.product_id === p.id);
      return [d?.title ?? "", p.sku, p.category_id, money(p.price), money(p.price_discounted), p.stock, d?.short_description ?? "", d?.description ?? "",
        tags.filter((t) => t.product_id === p.id).map((t) => t.tag).join("|"), p.brand_id, p.weight?.toString() ?? "", p.width?.toString() ?? "", p.height?.toString() ?? "", p.depth?.toString() ?? "",
        p.vat_rate ?? "", p.images.map((i) => mediaUrl(i.image_default)).filter(Boolean).join("|"), p.slug];
    });
  }
  return new NextResponse(toCsv(PRODUCT_CSV_COLUMNS, rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${modelo ? "modelo-produtos" : "meus-produtos"}.csv"` },
  });
}
