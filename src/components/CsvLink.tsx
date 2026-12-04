/** Link de exportação CSV gerado no servidor (data URI). */
export function CsvLink({ filename, header, rows }: { filename: string; header: string[]; rows: (string | number)[][] }) {
  const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
  const csv = [header, ...rows].map((r) => r.map(esc).join(";")).join("\n");
  return <a download={filename} href={`data:text/csv;charset=utf-8,${encodeURIComponent("﻿" + csv)}`} className="btn-gray">Exportar CSV</a>;
}
