import { notFound } from "next/navigation";
import { requireSeller } from "@/lib/auth";
import { getScreen } from "@/lib/crud";
import { CrudList } from "@/components/crud/CrudList";

export default async function SellerScreen({ params, searchParams }: PageProps<"/dashboard/t/[screen]">) {
  const user = await requireSeller();
  const { screen } = await params;
  if (!getScreen("seller", screen)) notFound();
  return <CrudList area="seller" screenKey={screen} sp={await searchParams} sellerId={user.id} />;
}
