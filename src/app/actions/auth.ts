"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { db } from "@/lib/db";
import { createSession, destroySession, hashPassword, ROLE, verifyPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";

import type { FormState } from "@/components/ActionForm";
export type { FormState };

async function logActivity(userId: number) {
  const h = await headers();
  await db.user_login_activities.create({
    data: { user_id: userId, ip_address: (h.get("x-forwarded-for") ?? "").split(",")[0] || "127.0.0.1", user_agent: (h.get("user-agent") ?? "").slice(0, 255) },
  });
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const user = await db.users.findFirst({ where: { OR: [{ email }, { username: email }] } });
  if (!user || !(await verifyPassword(password, user.password))) return { error: "E-mail ou senha incorretos." };
  if (user.banned) return { error: "Sua conta está suspensa." };
  await createSession(user.id);
  await db.users.update({ where: { id: user.id }, data: { last_seen: new Date() } });
  await logActivity(user.id);
  const next = String(fd.get("next") ?? "");
  redirect(next.startsWith("/") && !next.startsWith("//") ? next : user.role_id === ROLE.ADMIN ? "/admin" : "/");
}

export async function register(_: FormState, fd: FormData): Promise<FormState> {
  const username = String(fd.get("username") ?? "").trim();
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (username.length < 3) return { error: "O nome de usuário precisa ter pelo menos 3 letras." };
  if (!/^\S+@\S+\.\S+$/.test(email)) return { error: "Informe um e-mail válido." };
  if (password.length < 4) return { error: "A senha precisa ter pelo menos 4 caracteres." };
  if (password !== String(fd.get("confirm_password") ?? "")) return { error: "As senhas não conferem." };
  if (!fd.get("terms")) return { error: "Você precisa aceitar os Termos e Condições." };
  if (await db.users.findFirst({ where: { email } })) return { error: "Este e-mail já está cadastrado." };
  if (await db.users.findFirst({ where: { username } })) return { error: "Este nome de usuário já está em uso." };
  let slug = slugify(username) || `usuario-${Date.now()}`;
  if (await db.users.findFirst({ where: { slug } })) slug = `${slug}-${Date.now() % 10000}`;
  const user = await db.users.create({
    data: {
      username, slug, email, password: await hashPassword(password), role_id: ROLE.MEMBER, user_type: "registered", email_status: true,
      token: randomBytes(16).toString("hex"), balance: BigInt(0), number_of_sales: 0, banned: false, first_name: String(fd.get("first_name") ?? "") || null,
      last_name: String(fd.get("last_name") ?? "") || null, show_email: false, show_phone: false, show_location: false, send_email_new_message: true,
      is_active_shop_request: false, vacation_mode: false, last_seen: new Date(),
    },
  });
  await createSession(user.id);
  await logActivity(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

/** Gera o token de redefinição (users.token). O envio do e-mail entra na fila email_queue, como no original. */
export async function forgotPassword(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const user = await db.users.findFirst({ where: { email } });
  if (user) {
    const token = randomBytes(16).toString("hex");
    await db.users.update({ where: { id: user.id }, data: { token } });
    await db.email_queue.create({
      data: { email_type: "reset_password", email_address: email, email_subject: "Redefinição de senha", email_data: JSON.stringify({ token }), email_priority: 1, template_path: "email/reset_password", attempts: 0, available_at: BigInt(0) },
    });
  }
  return { ok: "Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha." };
}

export async function resetPassword(_: FormState, fd: FormData): Promise<FormState> {
  const token = String(fd.get("token") ?? "");
  const password = String(fd.get("password") ?? "");
  if (!token || password.length < 4) return { error: "Link inválido ou senha muito curta." };
  const user = await db.users.findFirst({ where: { token } });
  if (!user) return { error: "Link inválido ou expirado." };
  await db.users.update({ where: { id: user.id }, data: { password: await hashPassword(password), token: randomBytes(16).toString("hex") } });
  return { ok: "Senha alterada. Você já pode entrar." };
}
