import { requireSeller } from "@/lib/auth";
import { ProductTable } from "@/components/ProductTable";

export default async function SellerProducts({ searchParams }: PageProps<"/dashboard/produtos">) {
  const user = await requireSeller();
  return <ProductTable sp={await searchParams} base="/dashboard/produtos" sellerId={user.id} />;
}
