import type { MenuGroup } from "@/components/PanelShell";
import { ADMIN_SCREENS } from "@/lib/screens";

/** Menu do admin na mesma ordem e com os mesmos nomes do painel original (+ itens próprios do BeautyHub no fim de cada grupo). */
const t = (k: string) => `/admin/t/${k}`, c = (k: string) => `/admin/config/${k}`;
export const ADMIN_MENU: MenuGroup[] = [
  { title: "Início", items: [{ href: "/admin", label: "Home" }] },
  { title: "Personalize seu Marketplace", items: [
    { href: t("paginas"), label: "Páginas" }, { href: c("pagina-inicial-opcoes"), label: "Configurar Página Inicial" }, { href: t("pagina-inicial"), label: "Banners da Página Inicial" },
    { href: t("slider"), label: "Banner principal" }, { href: c("banner-principal"), label: "Configurações do banner principal" }, { href: c("logo-visual"), label: "Logo e visual" }, { href: c("fonte"), label: "Fonte" }, { href: t("fontes"), label: "Fontes cadastradas" },
    { href: c("tema"), label: "Tema" }, { href: t("blog-posts"), label: "Postagens Blog" }, { href: t("blog-categorias"), label: "Categorias Blog" },
    { href: c("preferencias-home"), label: "Preferências da Home" },
  ] },
  { title: "Lojas e Usuários", items: [
    { href: t("solicitacoes-loja"), label: "Solicitações de abertura de loja" }, { href: t("usuarios"), label: "Lojas e Usuários" }, { href: t("atividades-login"), label: "Atividades de Login do Usuário" },
    { href: t("exclusao-conta"), label: "Solicitações de Exclusão de Conta" }, { href: t("funcoes"), label: "Funções e permissões" }, { href: t("planos-usuarios"), label: "Planos dos vendedores" },
  ] },
  { title: "Pedidos", items: [
    { href: "/admin/pedidos", label: "Pedidos" }, { href: t("transacoes"), label: "Transações" }, { href: t("reembolsos"), label: "Solicitações de reembolso" },
    { href: t("vendas-digitais"), label: "Vendas Digitais" }, { href: t("cotacoes"), label: "Solicitações de cotação" },
  ] },
  { title: "Produtos", items: [
    { href: "/admin/produtos", label: "Produtos" }, { href: "/admin/produtos?lista=pendentes", label: "Produtos Pendentes" }, { href: "/admin/produtos?lista=ocultos", label: "Produtos Ocultos" },
    { href: "/admin/produtos?lista=vendidos", label: "Produtos Vendidos" }, { href: "/admin/produtos?lista=rascunhos", label: "Produtos Rascunhos" }, { href: "/admin/produtos?lista=excluidos", label: "Produtos Excluídos" },
    { href: "/admin/categorias", label: "Categorias" }, { href: t("marcas"), label: "Marcas" }, { href: c("marcas-config"), label: "Configurações de marca" },
    { href: t("campos-personalizados"), label: "Campos personalizados" }, { href: t("campos-opcoes"), label: "Opções dos campos" }, { href: t("campos-categorias"), label: "Campos por categoria" },
  ] },
  { title: "Pagamentos", items: [
    { href: t("pagamentos-planos"), label: "Pagamentos de Planos" }, { href: t("pagamentos-destaque"), label: "Pagamentos dos Produtos em Destaque" }, { href: t("ganhos"), label: "Pagamentos de Comissão" },
    { href: t("depositos"), label: "Depósitos na Carteira" }, { href: t("comprovantes"), label: "Relatórios de Transferência Bancária" }, { href: t("gastos-carteira"), label: "Gastos da carteira" }, { href: t("faturas"), label: "Faturas" },
    { href: t("asaas-cobrancas"), label: "Asaas: cobranças" }, { href: t("asaas-splits"), label: "Asaas: divisão por item (split)" }, { href: t("asaas-repasses"), label: "Asaas: repasses agendados" }, { href: t("asaas-contas"), label: "Asaas: contas dos vendedores" },
  ] },
  { title: "Retiradas e Saldo", items: [
    { href: t("saques"), label: "Retiradas" }, { href: c("preferencias-retirada"), label: "Preferências de Retirada" }, { href: t("saldos-vendedores"), label: "Saldo dos Membros" }, { href: t("contas-saque"), label: "Contas de saque dos vendedores" },
  ] },
  { title: "Marketing", items: [
    { href: t("espacos-anuncio"), label: "Espaço Publicitário" }, { href: c("espaco-publicitario-config"), label: "Código do Google AdSense" },
    { href: t("planos-assinatura"), label: "Planos de Assinaturas" }, { href: c("planos-config"), label: "Configurações dos planos" }, { href: c("planos-destaque"), label: "Planos dos Produtos em Destaque" },
    { href: c("programa-afiliados"), label: "Programa de Afiliados" }, { href: t("links-afiliado"), label: "Links de afiliado" }, { href: t("ganhos-afiliado"), label: "Ganhos de afiliados" },
    { href: "/admin/produtos?lista=ofertas", label: "Produtos em Promoção" }, { href: "/admin/produtos?lista=destaque", label: "Produtos em Destaque" },
    { href: c("seo"), label: "Ferramentas de SEO" }, { href: c("login-social"), label: "Login nas Redes Sociais" },
    { href: t("newsletter"), label: "Newsletter" }, { href: c("newsletter-config"), label: "Configurações do newsletter" }, { href: t("cupons"), label: "Cupons" }, { href: t("cupons-usados"), label: "Cupons usados" },
  ] },
  { title: "Contato", items: [
    { href: t("comentarios"), label: "Comentários no produto" }, { href: t("blog-comentarios"), label: "Comentários no blog" }, { href: t("mensagens-chat"), label: "Mensagens de chat" },
    { href: t("contatos"), label: "Mensagens de contato" }, { href: t("avaliacoes"), label: "Avaliações" },
  ] },
  { title: "Atendimento ao Cliente (SAC)", items: [
    { href: "/admin/chamados", label: "Chamados" }, { href: t("base-conhecimento"), label: "Base de Conhecimento" }, { href: t("base-conhecimento-categorias"), label: "Categorias da base" }, { href: t("denuncias"), label: "Relatórios de abuso" },
  ] },
  { title: "Configurar Integrações", items: [
    { href: t("integracoes"), label: "Configurar Integrações (Melhor Envio, Tiny, Bling)" }, { href: t("integracoes-frete"), label: "Integrações de frete dos vendedores" },
  ] },
  { title: "Configurações", items: [
    { href: t("gateways"), label: "Configurar Pagamentos" }, { href: t("config-pagamento"), label: "Comissão, impostos e pagamentos" }, { href: c("preferencias-gerais"), label: "Preferências Gerais" },
    { href: c("preferencias-modulos"), label: "Preferências dos Módulos" }, { href: t("idiomas"), label: "Linguagem" }, { href: t("moedas"), label: "Moeda" }, { href: c("moeda-config"), label: "Configurações de moeda" },
    { href: t("paises"), label: "Países" }, { href: c("pais-unico"), label: "Modo de um único país" }, { href: t("estados"), label: "Estados" }, { href: t("cidades"), label: "Cidades" },
    { href: c("email"), label: "E-mail" }, { href: t("fila-email"), label: "Fila de e-mails" }, { href: t("rotas"), label: "Rotas de URL" }, { href: c("armazenamento-config"), label: "Armazenamento" },
    { href: c("cache"), label: "Sistema de Cache" }, { href: t("impostos"), label: "Impostos" }, { href: t("chaves-api"), label: "Chaves de API" }, { href: t("tarefas"), label: "Tarefas agendadas" },
  ] },
];

/** Telas genéricas que ficaram fora do menu (para não perder nenhuma). */
export function unlistedScreens() {
  const used = new Set(ADMIN_MENU.flatMap((g) => g.items.map((i) => i.href)));
  return Object.entries(ADMIN_SCREENS).filter(([k]) => !used.has(t(k)) && !["preferencias-home", "visual", "config-gerais", "config-produtos", "config-email", "armazenamento", "seo", "login-social", "precos-destaque", "afiliados"].includes(k));
}
