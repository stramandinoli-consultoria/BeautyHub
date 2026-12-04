import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { authorizeUrl } from "@/lib/erp";

export async function GET(req: Request, ctx: RouteContext<"/api/erp/connect/[erp]">) {
  const { erp } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/conecte-se", req.url));
  const s = await db.erp_settings.findFirst({ where: { user_id: user.id, erp } });
  if (!s?.client_id) return NextResponse.redirect(new URL("/dashboard/erp?erro=Salve+o+Client+ID+antes", req.url));
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("bh_erp_state", state, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: process.env.NODE_ENV === "production" && !req.url.startsWith("http://") });
  return NextResponse.redirect(authorizeUrl(s, state));
}
