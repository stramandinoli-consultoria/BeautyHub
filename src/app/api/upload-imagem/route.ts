import { NextResponse } from "next/server";
import { getCurrentUser, isAdmin, isVendor } from "@/lib/auth";
import { saveUpload } from "@/lib/upload";
import { mediaUrl } from "@/lib/settings";

/** Envio de imagens pelo editor de texto (páginas, blog, base de conhecimento, descrição de produto). */
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user || !(isAdmin(user) || isVendor(user))) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const fd = await req.formData();
  const f = fd.get("file");
  if (!(f instanceof File)) return NextResponse.json({ error: "Arquivo ausente" }, { status: 400 });
  try {
    const path = await saveUpload(f, "images", { imagesOnly: true, prefix: "img" });
    return NextResponse.json({ url: mediaUrl(path), path });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 400 });
  }
}
