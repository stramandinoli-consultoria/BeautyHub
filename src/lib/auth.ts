import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { db } from "@/lib/db";

const COOKIE = "bh_session";
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export const ROLE = { ADMIN: 1, VENDOR: 2, MEMBER: 3 } as const;

/** Senhas do sistema original usam password_hash do PHP ($2y$), compatível com bcrypt. */
export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function verifyPassword(pw: string, hash: string | null) {
  if (!hash) return false;
  return bcrypt.compare(pw, hash.replace(/^\$2y\$/, "$2a$"));
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30d").sign(key());
  (await cookies()).set(COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const user = await db.users.findUnique({ where: { id: Number(payload.uid) } });
    if (!user || user.banned) return null;
    return user;
  } catch {
    return null;
  }
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export const isAdmin = (u: { role_id: number | null } | null) => u?.role_id === ROLE.ADMIN;
export const isVendor = (u: { role_id: number | null } | null) => u?.role_id === ROLE.VENDOR || u?.role_id === ROLE.ADMIN;
export const displayName = (u: { username: string | null; first_name: string | null; last_name: string | null }) =>
  u.username || `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim();

export async function requireUser(next = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/conecte-se?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireAdmin() {
  const user = await requireUser("/admin");
  if (!isAdmin(user)) redirect("/");
  return user;
}

/** Lojista aprovado (role Vendor) ou admin. Quem ainda não tem loja vai para "Comece a vender". */
export async function requireSeller() {
  const user = await requireUser("/dashboard");
  if (!isVendor(user)) redirect("/comece-a-vender");
  return user;
}
