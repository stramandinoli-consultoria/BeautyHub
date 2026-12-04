import { Listing } from "@/components/Listing";

export const metadata = { title: "Produtos" };

export default async function Produtos({ searchParams }: PageProps<"/produtos">) {
  const sp = await searchParams;
  const q = typeof sp.search === "string" ? sp.search : "";
  return <Listing title={q ? `Resultados para "${q}"` : sp.ofertas ? "Ofertas especiais" : sp.destaque ? "Produtos em destaque" : "Produtos"} base="/produtos" sp={sp} />;
}
