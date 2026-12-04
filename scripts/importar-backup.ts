/**
 * Importa um backup MySQL da Hair Brasil Shop (formato "INSERT INTO `t` (...) VALUES (...);")
 * para o PostgreSQL do BeautyHub, que tem a mesma estrutura de tabelas.
 *
 * Uso:
 *   npx tsx scripts/importar-backup.ts caminho/backup.sql [--anonimizar] [--manter-segredos] [--tabelas=a,b] [--comissao=40]
 * --comissao=N      comissão do marketplace (%) gravada em payment_settings após a importação (padrão 40; --comissao=manter mantém a do backup)
 *
 * --anonimizar      troca e-mails, telefones, documentos e endereços por dados fictícios (para testes)
 * --manter-segredos mantém chaves de API e senhas de integrações (por padrão ficam vazias)
 *
 * O banco de destino precisa estar migrado (npx prisma migrate deploy) e vazio.
 */
import "dotenv/config";
import { createReadStream } from "node:fs";
import { createInterface } from "node:readline";
import { Client } from "pg";

const args = process.argv.slice(2);
const file = args.find((a) => !a.startsWith("--"));
const ANON = args.includes("--anonimizar");
const COMMISSION = (args.find((a) => a.startsWith("--comissao=")) ?? "--comissao=40").split("=")[1];
const KEEP_SECRETS = args.includes("--manter-segredos");
const ONLY = args.find((a) => a.startsWith("--tabelas="))?.split("=")[1].split(",");
const SKIP = new Set(["ci_sessions"]);

if (!file) {
  console.error("Informe o arquivo .sql do backup.");
  process.exit(1);
}

/** Lê a lista de valores de um INSERT, respeitando aspas e escapes do MySQL. */
export function parseValues(s: string): (string | null)[][] {
  const rows: (string | null)[][] = [];
  let i = 0;
  const n = s.length;
  while (i < n) {
    while (i < n && s[i] !== "(") i++;
    if (i >= n) break;
    i++;
    const row: (string | null)[] = [];
    while (i < n) {
      while (s[i] === " ") i++;
      if (s[i] === "'") {
        i++;
        let out = "";
        while (i < n) {
          const c = s[i];
          if (c === "\\") {
            const e = s[i + 1];
            out += e === "n" ? "\n" : e === "r" ? "\r" : e === "t" ? "\t" : e === "0" ? "" : e === "Z" ? "\x1a" : e;
            i += 2;
          } else if (c === "'" && s[i + 1] === "'") {
            out += "'";
            i += 2;
          } else if (c === "'") {
            i++;
            break;
          } else {
            out += c;
            i++;
          }
        }
        row.push(out);
      } else {
        let j = i;
        while (j < n && s[j] !== "," && s[j] !== ")") j++;
        const tok = s.slice(i, j).trim();
        row.push(tok.toUpperCase() === "NULL" ? null : tok);
        i = j;
      }
      while (s[i] === " ") i++;
      if (s[i] === ",") {
        i++;
        continue;
      }
      if (s[i] === ")") {
        i++;
        break;
      }
    }
    rows.push(row);
  }
  return rows;
}

const SECRET_COLUMNS: Record<string, string[]> = {
  payment_gateways: ["secret_key", "other_key", "wallet_uuid", "merchant_id"],
  integrations: ["public_key", "secret_key"],
  shipping_integrations: ["access_token", "refresh_token"],
  erp_settings: ["client_secret", "access_token", "refresh_token"],
  api_keys: ["api_key", "api_secret"],
  general_settings: ["mail_password", "mailjet_api_key", "mailjet_secret_key", "recaptcha_secret_key", "facebook_app_secret", "google_client_secret", "vk_secure_key"],
  storage_settings: ["aws_key", "aws_secret"],
  payment_settings: ["currency_converter_api_key"],
};

/** Campos pessoais trocados por dados fictícios com --anonimizar. */
function anonymize(table: string, rec: Record<string, string | null>) {
  const id = rec.id ?? "0";
  const set = (k: string, v: string | null) => {
    if (k in rec && rec[k] !== null) rec[k] = v;
  };
  if (table === "users") {
    set("email", `usuario${id}@exemplo.test`);
    set("phone_number", "11999990000");
    set("tax_registration_number", null);
    set("address", null);
    set("token", null);
    set("vendor_documents", null);
    if (rec.role_id !== "2" && rec.role_id !== "1") {
      set("first_name", "Cliente");
      set("last_name", id);
      set("username", `cliente-${id}`);
      set("slug", `cliente-${id}`);
    }
  }
  if (table === "shipping_addresses") {
    for (const k of ["first_name", "last_name"]) set(k, "Cliente");
    set("email", `endereco${id}@exemplo.test`);
    set("phone_number", "11999990000");
    set("address", "Rua Exemplo");
    set("number", "100");
    set("address_info", null);
  }
  if (table === "invoices") {
    for (const k of ["client_first_name", "client_last_name", "client_username"]) set(k, "Cliente");
    set("client_email", `fatura${id}@exemplo.test`);
    set("client_phone_number", null);
    set("client_tax_number", null);
    set("client_address", null);
  }
  if (table === "orders") {
    set("shipping", null);
    set("shipping_data", null);
  }
  if (["contacts", "support_tickets", "subscribers", "comments", "blog_comments"].includes(table)) {
    set("email", `contato${id}@exemplo.test`);
    if (table !== "subscribers") set("name", "Visitante");
  }
  if (["user_login_activities", "transactions", "comments", "reviews", "blog_comments", "wallet_deposits", "promoted_transactions", "membership_transactions", "bank_transfers"].includes(table))
    set("ip_address", "0.0.0.0");
  if (table === "users_payout_accounts") for (const k of Object.keys(rec)) if (!["id", "user_id"].includes(k)) rec[k] = null;
  if (table === "asaas_accounts") set("document_hash", "anon");
}

async function main() {
  const pg = new Client({ connectionString: process.env.DATABASE_URL });
  await pg.connect();
  const colTypes = new Map<string, Map<string, string>>();
  const res = await pg.query(`select table_name, column_name, data_type from information_schema.columns where table_schema='public'`);
  for (const r of res.rows) {
    if (!colTypes.has(r.table_name)) colTypes.set(r.table_name, new Map());
    colTypes.get(r.table_name)!.set(r.column_name, r.data_type);
  }

  const counts = new Map<string, number>();
  const buffers = new Map<string, { cols: string[]; rows: unknown[][] }>();

  async function flush(table: string) {
    const b = buffers.get(table);
    if (!b || !b.rows.length) return;
    const params: unknown[] = [];
    const tuples = b.rows.map((r) => `(${r.map((v) => { params.push(v); return `$${params.length}`; }).join(",")})`);
    await pg.query(`INSERT INTO "${table}" (${b.cols.map((c) => `"${c}"`).join(",")}) VALUES ${tuples.join(",")} ON CONFLICT DO NOTHING`, params);
    b.rows = [];
  }

  function convert(type: string | undefined, v: string | null) {
    if (v === null) return null;
    if (type === "boolean") return v !== "0" && v !== "";
    if (type?.startsWith("timestamp") || type === "date") return v.startsWith("0000-00-00") ? null : v;
    if (["integer", "bigint", "smallint", "double precision", "numeric", "real"].includes(type ?? "")) return v === "" ? null : v;
    return v;
  }

  const rl = createInterface({ input: createReadStream(file!, { encoding: "utf8" }), crlfDelay: Infinity });
  let pending = "";
  for await (const line of rl) {
    const stmt = pending ? `${pending}\n${line}` : line;
    if (!stmt.startsWith("INSERT INTO")) continue;
    if (!stmt.trimEnd().endsWith(");")) {
      pending = stmt;
      continue;
    }
    pending = "";
    const m = stmt.match(/^INSERT INTO `([^`]+)` \(([^)]*)\) VALUES ([\s\S]*);\s*$/);
    if (!m) continue;
    const table = m[1];
    if (SKIP.has(table) || (ONLY && !ONLY.includes(table))) continue;
    const types = colTypes.get(table);
    if (!types) continue;
    const cols = m[2].split(",").map((c) => c.trim().replace(/`/g, ""));
    for (const raw of parseValues(m[3])) {
      const rec: Record<string, string | null> = {};
      cols.forEach((c, i) => (rec[c] = raw[i] ?? null));
      if (!KEEP_SECRETS) {
        for (const c of SECRET_COLUMNS[table] ?? []) if (c in rec) rec[c] = null;
        if (table === "api_keys") {
          rec.api_key = `revogada-${rec.id}`;
          rec.api_secret = "";
          rec.is_active = "0";
        }
      }
      if (ANON) anonymize(table, rec);
      const keep = cols.filter((c) => types.has(c));
      if (!buffers.has(table)) buffers.set(table, { cols: keep, rows: [] });
      buffers.get(table)!.rows.push(keep.map((c) => convert(types.get(c), rec[c])));
      counts.set(table, (counts.get(table) ?? 0) + 1);
      if (buffers.get(table)!.rows.length >= 500) await flush(table);
    }
  }
  for (const t of buffers.keys()) await flush(t);

  // Ajusta as sequências de id para continuar após o maior id importado.
  for (const t of counts.keys()) {
    if (colTypes.get(t)?.has("id"))
      await pg.query(`SELECT setval(pg_get_serial_sequence('"${t}"','id'), GREATEST((SELECT COALESCE(MAX(id),0) FROM "${t}"),1))`).catch(() => null);
  }
  if (COMMISSION !== "manter" && counts.has("payment_settings")) {
    await pg.query("UPDATE payment_settings SET commission_rate = $1", [Number(COMMISSION)]);
    console.log(`Comissão do marketplace definida em ${COMMISSION}%.`);
  }
  await pg.end();
  console.log(`Importadas ${[...counts.values()].reduce((a, b) => a + b, 0)} linhas em ${counts.size} tabelas.`);
  console.log([...counts.entries()].sort((a, b) => b[1] - a[1]).map(([t, c]) => `${t}: ${c}`).join("\n"));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
