import { LoginForm } from "@/components/forms/AuthForms";

export const metadata = { title: "Conecte-se" };

export default async function Login({ searchParams }: PageProps<"/conecte-se">) {
  const next = String((await searchParams).next ?? "/");
  return (
    <div className="mx-auto max-w-sm px-4 py-12">
      <h1 className="mb-6 text-center text-2xl font-bold">Conecte-se</h1>
      <div className="card"><LoginForm next={next} /></div>
    </div>
  );
}
