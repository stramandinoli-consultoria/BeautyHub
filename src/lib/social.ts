import "server-only";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { ROLE } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { emailWelcome } from "@/lib/notify";

/**
 * Login social (Google e Facebook), com as chaves das Configurações gerais do original
 * (general_settings.google_client_id/secret, facebook_app_id/secret) e vínculo em users.google_id / users.facebook_id.
 * Endpoints podem ser trocados por variáveis de ambiente para testes.
 */
export type Provider = "google" | "facebook";
const P = {
  google: {
    auth: process.env.GOOGLE_AUTH_URL ?? "https://accounts.google.com/o/oauth2/v2/auth",
    token: process.env.GOOGLE_TOKEN_URL ?? "https://oauth2.googleapis.com/token",
    me: process.env.GOOGLE_USERINFO_URL ?? "https://openidconnect.googleapis.com/v1/userinfo",
    scope: "openid email profile",
  },
  facebook: {
    auth: process.env.FACEBOOK_AUTH_URL ?? "https://www.facebook.com/v19.0/dialog/oauth",
    token: process.env.FACEBOOK_TOKEN_URL ?? "https://graph.facebook.com/v19.0/oauth/access_token",
    me: process.env.FACEBOOK_ME_URL ?? "https://graph.facebook.com/me?fields=id,name,email,first_name,last_name",
    scope: "email,public_profile",
  },
};

export async function socialKeys(p: Provider) {
  const g = await db.general_settings.findFirst({ orderBy: { id: "asc" } });
  return p === "google" ? { id: g?.google_client_id ?? "", secret: g?.google_client_secret ?? "" } : { id: g?.facebook_app_id ?? "", secret: g?.facebook_app_secret ?? "" };
}

export async function enabledProviders() {
  const out: Provider[] = [];
  for (const p of ["google", "facebook"] as Provider[]) { const k = await socialKeys(p); if (k.id && k.secret) out.push(p); }
  return out;
}

export const callbackUrl = (origin: string, p: Provider) => `${process.env.SITE_URL ?? origin}/api/auth/${p}/callback`;

export async function authUrl(p: Provider, origin: string, state: string) {
  const k = await socialKeys(p);
  const q = new URLSearchParams({ client_id: k.id, redirect_uri: callbackUrl(origin, p), response_type: "code", scope: P[p].scope, state });
  return `${P[p].auth}?${q}`;
}

type Profile = { id: string; email: string | null; first: string | null; last: string | null; name: string; avatar: string | null };

export async function fetchProfile(p: Provider, code: string, origin: string): Promise<Profile> {
  const k = await socialKeys(p);
  const body = new URLSearchParams({ client_id: k.id, client_secret: k.secret, code, redirect_uri: callbackUrl(origin, p), grant_type: "authorization_code" });
  const t = await fetch(P[p].token, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, body });
  const tj = (await t.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: { message?: string } | string };
  if (!tj.access_token) throw new Error(tj.error_description ?? (typeof tj.error === "object" ? tj.error?.message : tj.error) ?? "Falha no login social");
  const m = await fetch(P[p].me, { headers: { Authorization: `Bearer ${tj.access_token}`, Accept: "application/json" } });
  const u = (await m.json()) as Record<string, unknown>;
  if (p === "google") {
    if (u.email_verified === false) throw new Error("E-mail do Google não verificado.");
    return { id: String(u.sub), email: (u.email as string) ?? null, first: (u.given_name as string) ?? null, last: (u.family_name as string) ?? null, name: String(u.name ?? u.email ?? "usuario"), avatar: (u.picture as string) ?? null };
  }
  return { id: String(u.id), email: (u.email as string) ?? null, first: (u.first_name as string) ?? null, last: (u.last_name as string) ?? null, name: String(u.name ?? "usuario"), avatar: null };
}

/** Acha o usuário pelo id social; senão pelo e-mail (e vincula); senão cria um membro novo. */
export async function upsertSocialUser(p: Provider, prof: Profile) {
  const col = p === "google" ? "google_id" : "facebook_id";
  let user = await db.users.findFirst({ where: { [col]: prof.id } });
  if (!user && prof.email) {
    user = await db.users.findFirst({ where: { email: prof.email.toLowerCase() } });
    if (user) user = await db.users.update({ where: { id: user.id }, data: { [col]: prof.id } });
  }
  if (user) return user;
  if (!prof.email) throw new Error("Precisamos do seu e-mail. Autorize o acesso ao e-mail e tente de novo.");
  let username = prof.name.trim().slice(0, 40) || "usuario";
  if (await db.users.findFirst({ where: { username } })) username = `${username}${Date.now() % 10000}`;
  let slug = slugify(username) || `usuario-${Date.now()}`;
  if (await db.users.findFirst({ where: { slug } })) slug = `${slug}-${Date.now() % 10000}`;
  user = await db.users.create({
    data: {
      username, slug, email: prof.email.toLowerCase(), password: "", [col]: prof.id, role_id: ROLE.MEMBER, user_type: p, email_status: true, avatar: prof.avatar,
      token: randomBytes(16).toString("hex"), balance: BigInt(0), number_of_sales: 0, banned: false, first_name: prof.first, last_name: prof.last,
      show_email: false, show_phone: false, show_location: false, send_email_new_message: true, is_active_shop_request: false, vacation_mode: false, last_seen: new Date(),
    },
  });
  await emailWelcome(user.email!, username);
  return user;
}
