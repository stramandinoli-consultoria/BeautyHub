import { RegisterForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Registro" };

export default async function Registro({ searchParams }: PageProps<"/registro">) {
  const next = String((await searchParams).next ?? "/");
  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="mb-6 text-center text-2xl font-bold">Criar conta</h1>
      <div className="card"><RegisterForm next={next} /></div>
    </div>
  );
}
