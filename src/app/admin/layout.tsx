import { requireRole } from "@/lib/auth";
import { PanelShell } from "@/components/PanelShell";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const user = await requireRole(["ADMIN"], "/admin");
  return (
    <PanelShell
      title="Painel do Marketplace"
      userName={`${user.firstName} ${user.lastName}`}
      nav={[
        { links: [["/admin", "Início"]] },
        { title: "Pedidos", links: [["/admin/pedidos", "Pedidos"], ["/admin/transacoes", "Transações"], ["/admin/reembolsos", "Reembolsos"]] },
        { title: "Produtos", links: [["/admin/produtos", "Produtos"], ["/admin/produtos?list=pending", "Pendentes"], ["/admin/categorias", "Categorias"], ["/admin/marcas", "Marcas"], ["/admin/campos-personalizados", "Campos personalizados"]] },
        { title: "Lojas e usuários", links: [["/admin/lojas", "Solicitações de loja"], ["/admin/usuarios", "Lojas e usuários"], ["/admin/atividades-login", "Atividades de login"]] },
        { title: "Financeiro", links: [["/admin/saques", "Saques"], ["/admin/saldos", "Saldo dos membros"], ["/admin/planos", "Planos de assinatura"]] },
        { title: "Conteúdo", links: [["/admin/banners", "Banners e depoimentos"], ["/admin/paginas", "Páginas"], ["/admin/blog", "Blog"], ["/admin/newsletter", "Newsletter"]] },
        { title: "Contato e SAC", links: [["/admin/comentarios", "Comentários"], ["/admin/avaliacoes", "Avaliações"], ["/admin/mensagens", "Mensagens de contato"], ["/admin/chamados", "Chamados"], ["/admin/base-de-conhecimento", "Base de conhecimento"], ["/admin/denuncias", "Denúncias"]] },
        { title: "Configurações", links: [["/admin/configuracoes", "Configurações gerais"]] },
      ]}
    >
      {children}
    </PanelShell>
  );
}
