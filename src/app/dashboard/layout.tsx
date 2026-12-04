import { displayName, requireSeller } from "@/lib/auth";
import { SELLER_SCREENS } from "@/lib/screens";
import { PanelShell, type MenuGroup } from "@/components/PanelShell";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const user = await requireSeller();
  const fromScreens = (g: string) => Object.entries(SELLER_SCREENS).filter(([, s]) => s.group === g).map(([k, s]) => ({ href: `/dashboard/t/${k}`, label: s.title }));
  const menu: MenuGroup[] = [
    { title: "Início", items: [{ href: "/dashboard", label: "Painel" }, { href: `/perfil/${user.slug}`, label: "Ver minha loja" }] },
    { title: "Produtos", items: [{ href: "/dashboard/produtos/novo", label: "Adicionar produto" }, { href: "/dashboard/produtos", label: "Produtos" }, { href: "/dashboard/produtos?lista=pendentes", label: "Pendentes" }, { href: "/dashboard/produtos?lista=rascunhos", label: "Rascunhos" }, { href: "/dashboard/produtos/upload-em-massa", label: "Upload em massa (CSV)" }] },
    { title: "Vendas", items: [{ href: "/dashboard/vendas", label: "Vendas" }, { href: "/dashboard/vendas?status=completed", label: "Vendas concluídas" }, { href: "/dashboard/vendas?status=cancelled", label: "Vendas canceladas" }, { href: "/dashboard/reembolsos", label: "Reembolsos" }, { href: "/dashboard/orcamentos", label: "Orçamentos" }, ...fromScreens("Vendas")] },
    { title: "Financeiro", items: [{ href: "/dashboard/asaas", label: "Recebimentos (Asaas)" }, { href: "/dashboard/saques", label: "Saldo e saques" }, ...fromScreens("Financeiro")] },
    { title: "Envio", items: [{ href: "/dashboard/frete", label: "Integrações de frete" }, ...fromScreens("Envio")] },
    { title: "Loja", items: [{ href: "/dashboard/loja", label: "Configurações da loja" }, ...fromScreens("Loja")] },
    { title: "Integrações", items: [{ href: "/dashboard/erp", label: "ERP (Tiny / Bling)" }, ...fromScreens("Integrações")] },
  ];
  return <PanelShell title="Painel do vendedor" menu={menu} user={displayName(user)}>{children}</PanelShell>;
}
