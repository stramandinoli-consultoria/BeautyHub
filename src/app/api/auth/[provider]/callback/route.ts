import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { db } from "@/lib/db";
import { createSession, ROLE } from "@/lib/auth";
import { fetchProfile, upsertSocialUser, type Provider } from "@/lib/social";

export async function GET(req: Request, ctx: RouteContext<"/api/auth/[provider]/callback">) {
  const p = (await ctx.params).provider as Provider;
  const url = new URL(req.url);
  const fail = (m: string) => NextResponse.redirect(new URL(`/conecte-se?erro=${encodeURIComponent(m)}`, req.url));
  const jar = await cookies();
  let saved: { state?: string; next?: string } = {};
  try { saved = JSON.parse(jar.get("bh_oauth")?.value ?? "{}"); } catch {}
  jar.delete("bh_oauth");
  if (!saved.state || saved.state !== url.searchParams.get("state")) return fail("Sessão de login expirada. Tente de novo.");
  const code = url.searchParams.get("code");
  if (!code) return fail("Login cancelado.");
  try {
    const user = await upsertSocialUser(p, await fetchProfile(p, code, url.origin));
    if (user.banned) return fail("Sua conta está suspensa.");
    await createSession(user.id);
    const h = await headers();
    await db.users.update({ where: { id: user.id }, data: { last_seen: new Date() } });
    await db.user_login_activities.create({ data: { user_id: user.id, ip_address: (h.get("x-forwarded-for") ?? "").split(",")[0] || "127.0.0.1", user_agent: (h.get("user-agent") ?? "").slice(0, 255) } });
    return NextResponse.redirect(new URL(saved.next && saved.next !== "/" ? saved.next : user.role_id === ROLE.ADMIN ? "/admin" : "/", req.url));
  } catch (e) { return fail(e instanceof Error ? e.message : "Falha no login social"); }
}
