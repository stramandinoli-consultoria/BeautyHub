/**
 * Define senhas conhecidas em contas do banco ANONIMIZADO, para testar localmente.
 * Uso: npx tsx scripts/contas-de-teste.ts <id:senha> [<id:senha> ...]
 * Ex.: npx tsx scripts/contas-de-teste.ts 1:teste1234 45:teste1234
 * Recusa rodar se o banco tiver e-mails reais (só roda em base importada com --anonimizar) ou em produção.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Não use em produção.");
  const real = await db.users.count({ where: { NOT: { email: { endsWith: "@exemplo.test" } } } });
  if (real > 0) throw new Error(`Há ${real} usuário(s) com e-mail real. Este script só roda em banco anonimizado.`);
  const args = process.argv.slice(2);
  if (!args.length) throw new Error("Informe id:senha");
  for (const a of args) {
    const [id, pw] = a.split(":");
    const u = await db.users.update({ where: { id: Number(id) }, data: { password: await bcrypt.hash(pw, 10), banned: false } });
    console.log(`Usuário ${u.id} (${u.username}) → login ${u.email}`);
  }
}
main().finally(() => db.$disconnect());
