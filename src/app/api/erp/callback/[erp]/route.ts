import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { exchangeCode } from "@/lib/erp";

export async function GET(req: Request, ctx: RouteContext<"/api/erp/callback/[erp]">) {
  const { erp } = await ctx.params;
  const url = new URL(req.url);
  const back = (q: string) => NextResponse.redirect(new URL(`/dashboard/erp?${q}`, req.url));
  const jar = await cookies();
  const state = jar.get("bh_erp_state")?.value;
  jar.delete("bh_erp_state");
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/conecte-se", req.url));
  if (!state || state !== url.searchParams.get("state")) return back("erro=Sessão+de+autorização+expirada,+tente+de+novo");
  const code = url.searchParams.get("code");
  if (!code) return back(`erro=${encodeURIComponent(url.searchParams.get("error_description") ?? "Autorização negada")}`);
  const s = await db.erp_settings.findFirst({ where: { user_id: user.id, erp } });
  if (!s) return back("erro=ERP+não+configurado");
  try { await exchangeCode(s, code); } catch (e) { return back(`erro=${encodeURIComponent(e instanceof Error ? e.message : "Falha")}`); }
  return back("ok=1");
}
