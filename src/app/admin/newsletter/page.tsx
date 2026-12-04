import { db } from "@/lib/db";
import { dateBR } from "@/lib/format";
import { CsvLink } from "@/components/CsvLink";
import { DeleteButton } from "@/components/DeleteButton";

export default async function Newsletter() {
  const subs = await db.newsletterSubscriber.findMany({ orderBy: { createdAt: "desc" } });
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-2xl font-bold">Newsletter ({subs.length} assinantes)</h1>
        <CsvLink filename="newsletter.csv" header={["E-mail", "Data"]} rows={subs.map((s) => [s.email, dateBR(s.createdAt)])} /></div>
      <table className="table card p-0"><thead><tr><th>E-mail</th><th>Data</th><th /></tr></thead>
        <tbody>{subs.map((s) => <tr key={s.id}><td>{s.email}</td><td>{dateBR(s.createdAt)}</td><td><DeleteButton model="subscriber" id={s.id} back="/admin/newsletter" /></td></tr>)}</tbody></table>
    </>
  );
}
