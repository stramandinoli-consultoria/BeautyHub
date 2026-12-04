import { NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { authUrl, enabledProviders, type Provider } from "@/lib/social";

export async function GET(req: Request, ctx: RouteContext<"/api/auth/[provider]">) {
  const p = (await ctx.params).provider as Provider;
  if (!(await enabledProviders()).includes(p)) return NextResponse.redirect(new URL("/conecte-se", req.url));
  const next = new URL(req.url).searchParams.get("next") ?? "";
  const state = randomBytes(16).toString("hex");
  (await cookies()).set("bh_oauth", JSON.stringify({ state, next: next.startsWith("/") && !next.startsWith("//") ? next : "/" }), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 600, secure: req.url.startsWith("https://") });
  return NextResponse.redirect(await authUrl(p, new URL(req.url).origin, state));
}
