/**
 * Troca a marca antiga (Overex / Overex Tecnologia) pela strcore.consultoria em todos os textos do banco.
 *
 * Uso:
 *   npx tsx scripts/trocar-marca.ts            simula: mostra o que mudaria, sem gravar
 *   npx tsx scripts/trocar-marca.ts --aplicar  grava tudo numa única transação
 *
 * Rode de novo depois de reimportar o backup (scripts/importar-backup.ts), que traz a marca antiga.
 * Campos serializados do PHP (a:…{s:N:"…"}) têm o tamanho de cada texto recalculado em bytes,
 * para não corromper pedidos, faturas e configurações.
 */
import "dotenv/config";
import { Client } from "pg";

const APLICAR = process.argv.includes("--aplicar");
const NOVA_MARCA = "strcore.consultoria";
const NOVO_SLUG = "strcore-consultoria";

/** Ordem importa: e-mails e domínios antes do nome solto. */
const TROCAS: [RegExp, string][] = [
  [/admin@overex\.com\.br/gi, "admin@strcore.com.br"],
  [/overextecnologia@gmail\.com/gi, "contato@strcore.com.br"],
  [/https?:\/\/(?:[a-z0-9-]+\.)*overex\.com\.br\/?/gi, "https://strcore.com.br/"],
  [/(?:[a-z0-9-]+\.)*overex\.com\.br/gi, "strcore.com.br"],
  [/\[?overex\s*(?:marketplace|tecnologia|store|shop)\]?/gi, NOVA_MARCA],
  [/overex\s*tecnologia/gi, NOVA_MARCA],
  [/overex/gi, NOVA_MARCA],
];

/** Colunas que viram identificadores (URL, cupom): usam forma sem ponto/maiúsculas. */
const IDENTIFICADORES: Record<string, (v: string) => string> = {
  slug: (v) => v.replace(/overex/gi, NOVO_SLUG),
  tag_slug: (v) => v.replace(/overex/gi, NOVO_SLUG),
  coupon_code: (v) => v.replace(/overex/gi, "strcore"),
};

/** Valor serializado do PHP: array (a:N:{) ou objeto (O:N:"Classe":N:{). */
const SERIALIZADO = /^(?:a:\d+:\{|O:\d+:"[^"]+":\d+:\{)/;

const trocarTexto = (s: string) => TROCAS.reduce((acc, [re, novo]) => acc.replace(re, novo), s);

/** Aplica a troca dentro de um valor serializado do PHP, recalculando s:N:"..." em bytes. */
function trocarSerializado(input: string): string {
  const buf = Buffer.from(input, "utf8");
  const out: Buffer[] = [];
  let i = 0, last = 0;
  while (i < buf.length) {
    // procura s:<n>:" fora de strings (estamos sempre fora, porque pulamos o conteúdo de cada string)
    if (buf[i] === 0x73 /* s */ && buf[i + 1] === 0x3a /* : */ && (i === 0 || [0x7b, 0x3b, 0x7d].includes(buf[i - 1]))) {
      let j = i + 2, n = 0;
      while (buf[j] >= 0x30 && buf[j] <= 0x39) n = n * 10 + (buf[j++] - 0x30);
      if (j > i + 2 && buf[j] === 0x3a && buf[j + 1] === 0x22) {
        const start = j + 2, end = start + n;
        if (buf[end] === 0x22 && buf[end + 1] === 0x3b) {
          const txt = buf.subarray(start, end).toString("utf8");
          const novo = SERIALIZADO.test(txt) ? trocarSerializado(txt) : trocarTexto(txt);
          if (novo !== txt) {
            out.push(buf.subarray(last, i));
            const nb = Buffer.from(novo, "utf8");
            out.push(Buffer.from(`s:${nb.length}:"`, "utf8"), nb, Buffer.from('";', "utf8"));
            last = end + 2;
          }
          i = end + 2;
          continue;
        }
      }
    }
    i++;
  }
  out.push(buf.subarray(last));
  return Buffer.concat(out).toString("utf8");
}

export function trocar(coluna: string, v: string) {
  if (IDENTIFICADORES[coluna]) return IDENTIFICADORES[coluna](v);
  if (SERIALIZADO.test(v)) return trocarSerializado(v);
  return trocarTexto(v);
}

async function main() {
  const pg = new Client({ connectionString: process.env.DATABASE_URL });
  await pg.connect();
  const cols = await pg.query(`select c.table_name, c.column_name from information_schema.columns c
    join information_schema.tables t on t.table_name = c.table_name and t.table_schema = c.table_schema and t.table_type = 'BASE TABLE'
    where c.table_schema = 'public' and c.data_type in ('text','character varying') and c.table_name <> '_prisma_migrations'`);
  const pks = await pg.query(`select tc.table_name, kcu.column_name from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
    where tc.table_schema = 'public' and tc.constraint_type = 'PRIMARY KEY'`);
  const pkOf = new Map<string, string[]>();
  for (const r of pks.rows) pkOf.set(r.table_name, [...(pkOf.get(r.table_name) ?? []), r.column_name]);

  if (APLICAR) await pg.query("BEGIN");
  const resumo = new Map<string, number>();
  try {
    for (const { table_name: t, column_name: c } of cols.rows) {
      const pk = pkOf.get(t);
      const { rows } = await pg.query(`select ${pk ? pk.map((k) => `"${k}"`).join(",") + "," : "ctid::text as __ctid,"} "${c}" as v from "${t}" where "${c}" ilike '%overex%'`);
      for (const r of rows) {
        const novo = trocar(c, r.v);
        if (novo === r.v) continue;
        if (/overex/i.test(novo)) throw new Error(`Sobrou "overex" em ${t}.${c}: ${novo.slice(0, 120)}`);
        if (SERIALIZADO.test(r.v) && !serializadoValido(novo)) throw new Error(`Serializado inválido após troca em ${t}.${c}`);
        resumo.set(`${t}.${c}`, (resumo.get(`${t}.${c}`) ?? 0) + 1);
        if (APLICAR) {
          const where = pk ? pk.map((k, i) => `"${k}" = $${i + 2}`).join(" and ") : "ctid = $2::tid";
          await pg.query(`update "${t}" set "${c}" = $1 where ${where}`, [novo, ...(pk ? pk.map((k) => r[k]) : [r.__ctid])]);
        }
      }
    }
    if (APLICAR) await pg.query("COMMIT");
  } catch (e) {
    if (APLICAR) await pg.query("ROLLBACK");
    throw e;
  } finally {
    await pg.end();
  }
  const total = [...resumo.values()].reduce((a, b) => a + b, 0);
  console.log([...resumo].sort((a, b) => b[1] - a[1]).map(([k, n]) => `  ${k}: ${n}`).join("\n"));
  console.log(`${APLICAR ? "Alterados" : "Seriam alterados"}: ${total} valores em ${resumo.size} colunas.${APLICAR ? "" : " Rode com --aplicar para gravar."}`);
}

/** Confere que todo s:N:"..." tem exatamente N bytes. */
export function serializadoValido(s: string) {
  const buf = Buffer.from(s, "utf8");
  for (let i = 0; i < buf.length; i++) {
    if (buf[i] === 0x73 && buf[i + 1] === 0x3a && (i === 0 || [0x7b, 0x3b, 0x7d].includes(buf[i - 1]))) {
      let j = i + 2, n = 0;
      while (buf[j] >= 0x30 && buf[j] <= 0x39) n = n * 10 + (buf[j++] - 0x30);
      if (buf[j] !== 0x3a || buf[j + 1] !== 0x22) continue;
      const end = j + 2 + n;
      if (buf[end] !== 0x22 || buf[end + 1] !== 0x3b) return false;
      i = end + 1;
    }
  }
  return true;
}

// Só executa quando chamado direto (permite importar trocar() em outros scripts).
if (/trocar-marca\.ts$/.test(process.argv[1] ?? "")) {
  main().catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
