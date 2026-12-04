import { notFound } from "next/navigation";
import { getScreen } from "@/lib/crud";
import { CrudList } from "@/components/crud/CrudList";
import { CrudForm } from "@/components/crud/CrudForm";

export default async function AdminScreen({ params, searchParams }: PageProps<"/admin/t/[screen]">) {
  const { screen } = await params;
  const s = getScreen("admin", screen);
  if (!s) notFound();
  if (s.single) return <CrudForm area="admin" screenKey={screen} id={null} />;
  return <CrudList area="admin" screenKey={screen} sp={await searchParams} />;
}
