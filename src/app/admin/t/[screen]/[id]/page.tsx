import { CrudForm } from "@/components/crud/CrudForm";

export default async function AdminScreenEdit({ params }: PageProps<"/admin/t/[screen]/[id]">) {
  const { screen, id } = await params;
  return <CrudForm area="admin" screenKey={screen} id={id === "novo" ? null : decodeURIComponent(id)} />;
}
