import { NextResponse } from "next/server";
import { getCurrentUser, isVendor } from "@/lib/auth";
import { collectEntries, importBulkImages } from "@/lib/bulk-images";

export const maxDuration = 300;

/** Recebe ZIP (até 500 MB), imagens soltas ou uma pasta (até 20 arquivos) e vincula pelo SKU no nome do arquivo. */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !isVendor(user)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const fd = await req.formData();
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (!files.length) return NextResponse.json({ error: "Selecione um ZIP, imagens ou uma pasta." }, { status: 400 });
  const zips = files.filter((f) => /\.zip$/i.test(f.name));
  if (zips.some((z) => z.size > 500 * 1024 * 1024)) return NextResponse.json({ error: "O ZIP pode ter até 500 MB." }, { status: 400 });
  if (files.length - zips.length > 20) return NextResponse.json({ error: "No envio direto, o limite é de 20 arquivos. Use um ZIP para lotes maiores." }, { status: 400 });
  try {
    const entries = await collectEntries(files);
    const results = await importBulkImages(user.id, entries, fd.get("mode") === "replace" ? "replace" : "add");
    return NextResponse.json({ results });
  } catch (e) {
    return NextResponse.json({ error: `Não foi possível ler os arquivos: ${(e as Error).message}` }, { status: 400 });
  }
}
