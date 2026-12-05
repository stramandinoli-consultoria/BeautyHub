/**
 * Leitor de arrays serializados do PHP (formato usado nos campos *_array, name_data etc. do banco original).
 * Ex.: a:1:{i:0;a:2:{s:7:"lang_id";i:2;s:5:"label";s:3:"Cor";}}
 */
export function unserialize(input: string | null | undefined): unknown {
  if (!input) return null;
  const buf = Buffer.from(input, "utf8");
  let pos = 0;
  const readUntil = (ch: string) => {
    const end = buf.indexOf(ch, pos);
    const s = buf.subarray(pos, end).toString("utf8");
    pos = end + 1;
    return s;
  };
  const parse = (): unknown => {
    const type = String.fromCharCode(buf[pos]);
    pos += 2; // tipo + ':'
    switch (type) {
      case "N":
        return null;
      case "b":
        return readUntil(";") === "1";
      case "i":
        return parseInt(readUntil(";"), 10);
      case "d":
        return parseFloat(readUntil(";"));
      case "s": {
        const len = parseInt(readUntil(":"), 10);
        pos += 1; // aspas
        const s = buf.subarray(pos, pos + len).toString("utf8");
        pos += len + 2; // aspas + ;
        return s;
      }
      case "a": {
        const count = parseInt(readUntil(":"), 10);
        pos += 1; // {
        const obj: Record<string, unknown> = {};
        let isList = true;
        for (let i = 0; i < count; i++) {
          const k = parse() as string | number;
          if (k !== i) isList = false;
          obj[String(k)] = parse();
        }
        pos += 1; // }
        return isList ? Object.values(obj) : obj;
      }
      default:
        throw new Error(`Tipo PHP não suportado: ${type}`);
    }
  };
  try {
    return parse();
  } catch {
    return null;
  }
}

/** Serializa objetos simples para o formato PHP, para gravar campos no mesmo padrão do banco original. */
export function serialize(v: unknown): string {
  if (v === null || v === undefined) return "N;";
  if (typeof v === "boolean") return `b:${v ? 1 : 0};`;
  if (typeof v === "number") return Number.isInteger(v) ? `i:${v};` : `d:${v};`;
  if (typeof v === "string") return `s:${Buffer.byteLength(v, "utf8")}:"${v}";`;
  const entries = Array.isArray(v) ? v.map((x, i) => [i, x] as const) : Object.entries(v as object).map(([k, x]) => [/^(0|[1-9]\d*)$/.test(k) ? Number(k) : k, x] as const);
  return `a:${entries.length}:{${entries.map(([k, x]) => serialize(k) + serialize(x)).join("")}}`;
}

export const LANG_ID = 2; // Português, idioma do site original

/** Pega o valor de um campo multilíngue: [{lang_id, <campo>}]. */
export function pickLang(input: string | null | undefined, field: string, langId = LANG_ID): string {
  const arr = unserialize(input);
  if (!Array.isArray(arr)) return "";
  const items = arr as Record<string, unknown>[];
  const hit = items.find((x) => Number(x.lang_id) === langId) ?? items[0];
  const val = hit?.[field];
  return typeof val === "string" ? val : Array.isArray(val) ? val.join(", ") : "";
}

export function pickLangArray(input: string | null | undefined, field: string, langId = LANG_ID): string[] {
  const arr = unserialize(input);
  if (!Array.isArray(arr)) return [];
  const items = arr as Record<string, unknown>[];
  const hit = items.find((x) => Number(x.lang_id) === langId) ?? items[0];
  const val = hit?.[field];
  return Array.isArray(val) ? val.map(String) : [];
}

export function langArray(field: string, value: unknown, langId = LANG_ID) {
  return serialize([{ lang_id: langId, [field]: value }]);
}
