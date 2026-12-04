import { ProductListing } from "@/components/ProductListing";

export const metadata = { title: "Produtos" };

export default async function Produtos({ searchParams }: PageProps<"/produtos">) {
  const sp = await searchParams;
  return <ProductListing basePath="/produtos" searchParams={sp} title={sp.q ? `Busca: ${sp.q}` : "Todos os produtos"} />;
}
