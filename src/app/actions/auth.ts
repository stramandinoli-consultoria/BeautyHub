"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, hashPassword, verifyPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";

export type FormState = { error?: string; ok?: string } | undefined;

async function uniqueUserSlug(base: string) {
  let s = slugify(base) || "usuario";
  let i = 1;
  while (await db.user.findUnique({ where: { slug: s } })) s = `${slugify(base)}-${++i}`;
  return s;
}

function safeNext(next: unknown) {
  const n = String(next ?? "/");
  return n.startsWith("/") && !n.startsWith("//") ? n : "/";
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await db.user.findUnique({ where: { email } });
  if (!user || !(await verifyPassword(password, user.passwordHash))) return { error: "E-mail ou senha incorretos." };
  if (user.status !== "ACTIVE") return { error: "Esta conta está bloqueada." };
  await createSession(user.id);
  const h = await headers();
  await db.loginActivity.create({ data: { userId: user.id, ip: h.get("x-forwarded-for")?.split(",")[0] ?? null, userAgent: h.get("user-agent") } });
  await db.user.update({ where: { id: user.id }, data: { lastSeenAt: new Date() } });
  redirect(safeNext(form.get("next")));
}

const RegisterSchema = z.object({
  firstName: z.string().trim().min(2, "Informe seu nome."),
  lastName: z.string().trim().min(1, "Informe seu sobrenome."),
  email: z.email("E-mail inválido.").trim().toLowerCase(),
  password: z.string().min(8, "A senha precisa ter pelo menos 8 caracteres."),
  confirm: z.string(),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = RegisterSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const d = parsed.data;
  if (d.password !== d.confirm) return { error: "As senhas não conferem." };
  if (!form.get("terms")) return { error: "Aceite os termos e condições." };
  if (await db.user.findUnique({ where: { email: d.email } })) return { error: "Este e-mail já está cadastrado." };
  const user = await db.user.create({
    data: {
      email: d.email, passwordHash: await hashPassword(d.password), firstName: d.firstName, lastName: d.lastName,
      slug: await uniqueUserSlug(`${d.firstName} ${d.lastName}`),
    },
  });
  await createSession(user.id);
  redirect(safeNext(form.get("next")));
}

const SellerSchema = z.object({
  shopName: z.string().trim().min(3, "Informe o nome da loja."),
  phone: z.string().trim().min(8, "Informe o telefone."),
  taxId: z.string().trim().min(11, "Informe CPF ou CNPJ."),
  uf: z.string().length(2, "Selecione o estado."),
  city: z.string().trim().min(2, "Informe a cidade."),
  zipCode: z.string().trim().min(8, "Informe o CEP."),
  description: z.string().trim().optional(),
});

/** Cadastro de lojista. Cria conta se o visitante não estiver logado. */
export async function registerSeller(_: FormState, form: FormData): Promise<FormState> {
  let user = await getCurrentUser();
  if (!user) {
    const res = RegisterSchema.safeParse(Object.fromEntries(form));
    if (!res.success) return { error: res.error.issues[0].message };
    if (res.data.password !== res.data.confirm) return { error: "As senhas não conferem." };
    if (await db.user.findUnique({ where: { email: res.data.email } })) return { error: "Este e-mail já está cadastrado. Entre na sua conta primeiro." };
    const created = await db.user.create({
      data: {
        email: res.data.email, passwordHash: await hashPassword(res.data.password), firstName: res.data.firstName,
        lastName: res.data.lastName, slug: await uniqueUserSlug(`${res.data.firstName} ${res.data.lastName}`),
      },
    });
    await createSession(created.id);
    user = { ...created, shop: null };
  }
  if (user.shop) return { error: "Você já tem uma loja cadastrada." };
  const parsed = SellerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!form.get("terms")) return { error: "Aceite os termos e condições." };
  const d = parsed.data;
  let shopSlug = slugify(d.shopName);
  if (await db.shop.findUnique({ where: { slug: shopSlug } })) shopSlug = `${shopSlug}-${user.id}`;
  const state = await db.state.findUnique({ where: { uf: d.uf } });
  await db.user.update({ where: { id: user.id }, data: { phone: d.phone, taxId: d.taxId, stateId: state?.id } });
  await db.shop.create({
    data: { userId: user.id, name: d.shopName, slug: shopSlug, phone: d.phone, zipCode: d.zipCode, description: d.description },
  });
  redirect("/comece-a-vender?status=enviado");
}

export async function logout() {
  await destroySession();
  redirect("/");
}
