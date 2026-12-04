import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { cache } from "react";
import { db } from "@/lib/db";
import type { Role } from "@/generated/prisma/enums";

const COOKIE = "bh_session";
const key = () => new TextEncoder().encode(process.env.SESSION_SECRET);

export async function hashPassword(pw: string) {
  return bcrypt.hash(pw, 10);
}
export async function verifyPassword(pw: string, hash: string) {
  return bcrypt.compare(pw, hash);
}

export async function createSession(userId: number) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key());
    const user = await db.user.findUnique({
      where: { id: Number(payload.uid) },
      include: { shop: true },
    });
    if (!user || user.status !== "ACTIVE") return null;
    return user;
  } catch {
    return null;
  }
});

export async function requireUser(next = "/") {
  const user = await getCurrentUser();
  if (!user) redirect(`/conecte-se?next=${encodeURIComponent(next)}`);
  return user;
}

export async function requireRole(roles: Role[], next = "/") {
  const user = await requireUser(next);
  if (!roles.includes(user.role)) redirect("/");
  return user;
}

/** Lojista com loja aprovada (ou admin). */
export async function requireSeller() {
  const user = await requireUser("/dashboard");
  if (user.role === "ADMIN" && user.shop) return { user, shop: user.shop };
  if (!user.shop) redirect("/comece-a-vender");
  if (user.shop.status !== "APPROVED") redirect("/comece-a-vender?status=pendente");
  return { user, shop: user.shop };
}
