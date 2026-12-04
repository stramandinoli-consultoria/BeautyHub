import { requireSeller } from "@/lib/auth";
import { PanelShell } from "@/components/PanelShell";

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  const { user, shop } = await requireSeller();
  return (
    <PanelShell
      title={`Painel do Lojista · ${shop.name}`}
      userName={`${user.firstName} ${user.lastName}`}
      nav={[
        { links: [["/dashboard", "Início"], ["/dashboard/loja-configuracoes", "Configurações da loja"], [`/perfil/${shop.slug}`, "Ver minha loja"]] },
        { title: "Produtos", links: [["/dashboard/adicionar-produto", "Adicionar produto"], ["/dashboard/produtos", "Produtos"], ["/dashboard/cupons", "Cupons"]] },
        { title: "Vendas", links: [["/dashboard/vendas", "Vendas"], ["/dashboard/reembolsos", "Reembolsos"], ["/carteira", "Carteira e saques"], ["/mensagens", "Mensagens"]] },
        { title: "Configurações", links: [["/dashboard/configuracoes-envio", "Envio e frete"], ["/dashboard/comentarios", "Comentários e avaliações"]] },
      ]}
    >
      {children}
    </PanelShell>
  );
}
