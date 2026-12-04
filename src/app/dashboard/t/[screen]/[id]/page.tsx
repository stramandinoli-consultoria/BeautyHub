import { requireSeller } from "@/lib/auth";
import { CrudForm } from "@/components/crud/CrudForm";

export default async function SellerScreenEdit({ params }: PageProps<"/dashboard/t/[screen]/[id]">) {
  const user = await requireSeller();
  const { screen, id } = await params;
  return <CrudForm area="seller" screenKey={screen} id={id === "novo" ? null : decodeURIComponent(id)} sellerId={user.id} />;
}
