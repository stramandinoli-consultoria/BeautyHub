import { ProductTable } from "@/components/ProductTable";

export default async function AdminProdutos({ searchParams }: PageProps<"/admin/produtos">) {
  return <ProductTable sp={await searchParams} base="/admin/produtos" admin />;
}
