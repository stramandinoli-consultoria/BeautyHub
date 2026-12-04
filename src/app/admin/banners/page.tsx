import Link from "next/link";
import { db } from "@/lib/db";
import { saveSlide, saveTestimonial } from "@/app/actions/admin";
import { DeleteButton } from "@/components/DeleteButton";
import { Flash } from "@/components/PanelShell";

export default async function Banners({ searchParams }: PageProps<"/admin/banners">) {
  const sp = await searchParams;
  const [slides, testimonials] = await Promise.all([db.slide.findMany({ orderBy: { sortOrder: "asc" } }), db.testimonial.findMany({ orderBy: { createdAt: "desc" } })]);
  const edit = sp.editar ? slides.find((s) => s.id === Number(sp.editar)) : undefined;
  return (
    <>
      <h1 className="mb-4 text-2xl font-bold">Banner principal</h1>
      <Flash show={sp.salvo}>Banner salvo.</Flash>
      <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
        <table className="table card h-fit p-0"><thead><tr><th>Ordem</th><th>Título</th><th>Link</th><th>Imagem</th><th>Ativo</th><th /></tr></thead>
          <tbody>{slides.map((s) => <tr key={s.id}><td>{s.sortOrder}</td><td>{s.title}</td><td>{s.link}</td><td>{s.imageUrl ? "Sim" : "Gradiente"}</td><td>{s.active ? "Sim" : "Não"}</td>
            <td className="whitespace-nowrap"><Link href={`/admin/banners?editar=${s.id}`} className="mr-2 text-brand">Editar</Link><DeleteButton model="slide" id={s.id} back="/admin/banners" /></td></tr>)}</tbody></table>
        <form action={saveSlide} className="card space-y-3" key={edit?.id ?? "new"}>
          <h2 className="font-bold">{edit ? "Editar banner" : "Adicionar banner principal"}</h2>
          {edit && <input type="hidden" name="id" value={edit.id} />}
          <div><label className="label">Título</label><input name="title" defaultValue={edit?.title ?? ""} className="input" /></div>
          <div><label className="label">Descrição</label><input name="description" defaultValue={edit?.description ?? ""} className="input" /></div>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Link</label><input name="link" defaultValue={edit?.link ?? ""} className="input" /></div>
            <div><label className="label">Texto do botão</label><input name="buttonText" defaultValue={edit?.buttonText ?? ""} className="input" /></div>
            <div><label className="label">Cor do texto</label><input name="textColor" type="color" defaultValue={edit?.textColor ?? "#ffffff"} className="input h-10" /></div>
            <div><label className="label">Cor do botão</label><input name="buttonColor" type="color" defaultValue={edit?.buttonColor ?? "#ffffff"} className="input h-10" /></div>
            <div><label className="label">Ordem</label><input name="sortOrder" defaultValue={edit?.sortOrder ?? 0} className="input" /></div>
          </div>
          <div><label className="label">Imagem (1920x600)</label><input name="image" type="file" accept="image/*" className="input" /></div>
          <div><label className="label">Imagem para celular (768x500)</label><input name="mobile" type="file" accept="image/*" className="input" /></div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={edit?.active ?? true} /> Ativo</label>
          <button className="btn">Salvar</button>
        </form>
      </div>
      <h2 className="mb-3 mt-10 text-xl font-bold">Depoimentos</h2>
      <form action={saveTestimonial} className="card mb-4 grid gap-3 md:grid-cols-4">
        <input name="name" required placeholder="Nome" className="input" /><input name="title" placeholder="Cargo / cidade" className="input" />
        <input name="text" required placeholder="Depoimento" className="input md:col-span-2" /><button className="btn">Adicionar</button>
      </form>
      <table className="table card p-0"><tbody>{testimonials.map((t) => <tr key={t.id}><td>{t.name}</td><td>{t.title}</td><td>{t.text}</td><td><DeleteButton model="testimonial" id={t.id} back="/admin/banners" /></td></tr>)}</tbody></table>
    </>
  );
}
