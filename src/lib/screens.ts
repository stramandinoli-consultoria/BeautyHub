/**
 * Telas do painel geradas a partir das tabelas originais.
 * Cada entrada reproduz uma tela do menu do admin (ou do vendedor) com as mesmas colunas e campos.
 */
export type RowAction = { label: string; set: Record<string, unknown>; when?: Record<string, unknown>; danger?: boolean; run?: string };
export type Screen = {
  title: string;
  table: string;
  group: string;
  list?: string[];
  search?: string[];
  where?: Record<string, unknown>;
  tabs?: { label: string; where: Record<string, unknown> }[];
  orderBy?: Record<string, "asc" | "desc">;
  fields?: string[];
  hide?: string[];
  money?: string[];
  readonly?: boolean;
  noCreate?: boolean;
  noDelete?: boolean;
  single?: Record<string, unknown>; // tela de configuração de uma linha só
  actions?: RowAction[];
  defaults?: Record<string, unknown>;
  langKeys?: Record<string, string[]>;
  area?: "admin" | "seller";
  scope?: string; // coluna com o id do vendedor nas telas do painel do vendedor
  help?: string;
  view?: string; // link "ver" (use {id})
  /** Colunas de imagem: botão "Selecione a imagem" (pasta em public/uploads, tamanho indicado, miniatura gerada em outra coluna). */
  images?: Record<string, ImageSpec>;
  colors?: string[];
  selects?: Record<string, [string, string][]>;
  rich?: string[]; // editor de texto formatado
  labels?: Record<string, string>;
  langMaps?: string[]; // colunas no formato idioma → texto (a:1:{i:2;s:...})
  adBanners?: boolean; // espaços publicitários: envio de banner que gera o código do anúncio
};
export type ImageSpec = { folder: string; size?: string; prefix?: string; thumb?: { col: string; width: number } };

const ANIM = ["none", "bounce", "flash", "pulse", "rubberBand", "shake", "swing", "tada", "wobble", "jello", "heartBeat", "bounceIn", "bounceInDown", "bounceInLeft", "bounceInRight", "bounceInUp",
  "fadeIn", "fadeInDown", "fadeInDownBig", "fadeInLeft", "fadeInLeftBig", "fadeInRight", "fadeInRightBig", "fadeInUp", "fadeInUpBig", "flip", "flipInX", "flipInY", "lightSpeedIn",
  "rotateIn", "rotateInDownLeft", "rotateInDownRight", "rotateInUpLeft", "rotateInUpRight", "slideInUp", "slideInDown", "slideInLeft", "slideInRight", "zoomIn", "zoomInDown", "zoomInLeft", "zoomInRight", "zoomInUp"]
  .map((a): [string, string] => [a, a]);

const A = "admin";
export const ADMIN_SCREENS: Record<string, Screen> = {
  // Personalize seu Marketplace
  paginas: { group: "Personalize", title: "Páginas", table: "pages", list: ["id", "title", "slug", "location", "visibility", "is_custom", "page_order"], search: ["title"], langKeys: {}, defaults: { lang_id: 2, is_custom: true, visibility: true }, rich: ["page_content"] },
  "pagina-inicial": { group: "Personalize", title: "Configurar página inicial (banners)", table: "homepage_banners", list: ["id", "banner_image_path", "banner_url", "banner_location", "banner_order", "banner_width"], orderBy: { banner_order: "asc" }, defaults: { lang_id: 2 }, help: "Locais: featured_categories, special_offers, featured_products, professional, testimonials, categories_<id da categoria>.", images: { banner_image_path: { folder: "blocks", size: "largura livre", prefix: "block" } }, selects: { lang_id: [["2", "Português"]] }, labels: { banner_image_path: "Banner", banner_url: "URL", banner_order: "Pedido", banner_width: "Largura do banner (%)", banner_location: "Localização", banner_is_slider: "Mostrar como slider", banner_autoplay: "Reprodução automática", lang_id: "Linguagem" } },
  slider: {
    group: "Personalize", title: "Banner principal", table: "slider", list: ["id", "image", "title", "link", "item_order"], orderBy: { item_order: "asc" }, defaults: { lang_id: 2 },
    fields: ["lang_id", "title", "description", "link", "item_order", "button_text", "text_color", "button_color", "button_text_color", "animation_title", "animation_description", "animation_button", "image", "image_mobile"],
    labels: { lang_id: "Linguagem", item_order: "Pedido", button_text: "Botão de texto", text_color: "Cor do texto", button_color: "Cor do botao", button_text_color: "Cor do texto do botão", animation_title: "Animação: Título", animation_description: "Animação: Descrição", animation_button: "Animação: Botão", image: "Imagem (1920x600)", image_mobile: "Imagem (for mobile) (768x500)" },
    colors: ["text_color", "button_color", "button_text_color"], selects: { lang_id: [["2", "Português"]], animation_title: ANIM, animation_description: ANIM, animation_button: ANIM },
    images: { image: { folder: "slider", size: "1920x600", prefix: "slider" }, image_mobile: { folder: "slider", size: "768x500", prefix: "slider" } },
  },
  "visual": { group: "Personalize", title: "Logo e visual", table: "general_settings", single: {}, fields: ["site_color", "site_block_color", "logo", "logo_email", "favicon", "logo_size", "watermark_text", "watermark_image_large", "watermark_image_mid", "watermark_image_small", "watermark_product_images", "watermark_blog_images", "watermark_thumbnail_images"] },
  "fontes": { group: "Personalize", title: "Fontes", table: "fonts", list: ["id", "font_name", "font_family", "font_source", "is_default"] },
  "blog-posts": { group: "Personalize", title: "Blog: posts", table: "blog_posts", list: ["id", "title", "category_id", "created_at"], search: ["title"], orderBy: { created_at: "desc" }, defaults: { lang_id: 2 }, view: "/blog/{slug}", images: { image_default: { folder: "blog", size: "880x410", prefix: "img", thumb: { col: "image_small", width: 500 } } }, hide: ["image_small", "storage"], rich: ["content"], labels: { image_default: "Imagem principal" } },
  "blog-categorias": { group: "Personalize", title: "Blog: categorias", table: "blog_categories", list: ["id", "name", "slug", "category_order"], defaults: { lang_id: 2 } },
  "blog-comentarios": { group: "Personalize", title: "Blog: comentários", table: "blog_comments", list: ["id", "post_id", "name", "comment", "status", "created_at"], noCreate: true, tabs: [{ label: "Pendentes", where: { status: false } }, { label: "Aprovados", where: { status: true } }], actions: [{ label: "Aprovar", set: { status: true }, when: { status: false } }] },
  "preferencias-home": { group: "Personalize", title: "Preferências do site", table: "settings", single: { lang_id: 2 }, hide: ["id", "lang_id", "created_at"] },

  // Lojas e usuários
  "solicitacoes-loja": {
    group: "Lojas e Usuários", title: "Solicitações de abertura de loja", table: "users", where: { is_active_shop_request: true }, noCreate: true,
    list: ["id", "username", "email", "first_name", "last_name", "phone_number", "tax_registration_number", "vendor_documents", "shop_request_date"],
    actions: [
      { label: "Aprovar", set: { role_id: 2, is_active_shop_request: false, shop_request_reject_reason: null }, run: "shop_approved" },
      { label: "Rejeitar", set: { is_active_shop_request: false, shop_request_reject_reason: "Solicitação recusada pelo administrador." }, danger: true, run: "shop_rejected" },
    ],
  },
  usuarios: {
    images: { avatar: { folder: "profile", size: "240x240", prefix: "avatar" }, cover_image: { folder: "profile", size: "1920x400", prefix: "cover" } }, labels: { avatar: "Avatar", cover_image: "Imagem de capa" },
    group: "Lojas e Usuários", title: "Lojas e usuários", table: "users", list: ["id", "username", "email", "role_id", "number_of_sales", "balance", "banned", "last_seen", "created_at"],
    search: ["username", "email", "first_name", "last_name"], money: ["balance", "commission_debt"], orderBy: { id: "desc" },
    tabs: [{ label: "Lojas (vendedores)", where: { role_id: 2 } }, { label: "Clientes", where: { role_id: 3 } }, { label: "Administradores", where: { role_id: 1 } }, { label: "Banidos", where: { banned: true } }],
    actions: [
      { label: "Banir", set: { banned: true }, when: { banned: false }, danger: true }, { label: "Desbanir", set: { banned: false }, when: { banned: true } },
      { label: "Tornar vendedor", set: { role_id: 2 }, when: { role_id: 3 } }, { label: "Tornar cliente", set: { role_id: 3 }, when: { role_id: 2 } },
    ],
    view: "/perfil/{slug}",
  },
  "atividades-login": { group: "Lojas e Usuários", title: "Atividades de login", table: "user_login_activities", list: ["id", "user_id", "ip_address", "user_agent", "created_at"], readonly: true, orderBy: { id: "desc" } },
  "exclusao-conta": {
    group: "Lojas e Usuários", title: "Solicitações de exclusão de conta", table: "users", where: { account_delete_req: true }, noCreate: true, list: ["id", "username", "email", "account_delete_req_date"],
    actions: [{ label: "Anonimizar e banir", set: { banned: true, account_delete_req: false }, run: "anonymize", danger: true }, { label: "Recusar", set: { account_delete_req: false } }],
  },
  funcoes: { group: "Lojas e Usuários", title: "Funções e permissões", table: "roles_permissions" },
  "planos-usuarios": { group: "Lojas e Usuários", title: "Planos dos vendedores", table: "users_membership_plans", list: ["id", "user_id", "plan_title", "plan_status", "payment_status", "plan_start_date", "plan_end_date"], money: ["price"] },

  // Pedidos
  transacoes: { group: "Pedidos", title: "Transações", table: "transactions", list: ["id", "payment_method", "payment_id", "order_id", "user_id", "payment_amount", "currency", "payment_status", "ip_address", "created_at"], money: ["payment_amount"], readonly: true, orderBy: { id: "desc" }, search: ["payment_id"] },
  reembolsos: {
    group: "Pedidos", title: "Reembolsos", table: "refund_requests", list: ["id", "order_number", "order_product_id", "buyer_id", "seller_id", "status", "is_completed", "created_at"], noCreate: true, orderBy: { id: "desc" },
    actions: [{ label: "Aprovar reembolso", set: { status: 1, is_completed: true }, when: { status: 0 }, run: "refund" }, { label: "Recusar", set: { status: 2, is_completed: true }, when: { status: 0 }, danger: true }],
  },
  "vendas-digitais": { group: "Pedidos", title: "Vendas digitais", table: "digital_sales", list: ["id", "order_id", "product_title", "seller_id", "buyer_id", "purchase_code", "license_key", "price", "purchase_date"], money: ["price"], readonly: true },
  cotacoes: { group: "Pedidos", title: "Cotações", table: "quote_requests", list: ["id", "product_title", "product_quantity", "seller_id", "buyer_id", "status", "price_offered", "created_at"], money: ["price_offered"], noCreate: true },
  "comprovantes": { group: "Pedidos", title: "Comprovantes de transferência", table: "bank_transfers", list: ["id", "report_type", "order_number", "user_id", "payment_note", "receipt_path", "status", "created_at"], noCreate: true, actions: [{ label: "Aprovar pagamento", set: { status: "approved" }, when: { status: "pending" }, run: "bank_transfer_paid" }, { label: "Recusar", set: { status: "declined" }, when: { status: "pending" }, danger: true }] },

  // Produtos (listas e edição completas estão em /admin/produtos)
  marcas: { group: "Produtos", title: "Marcas", table: "brands", list: ["id", "name", "image_path", "show_on_slider", "created_at"], search: ["name"], langKeys: { name_data: ["name"] }, langMaps: ["name_data"], images: { image_path: { folder: "blocks", size: "300x120", prefix: "brand" } }, labels: { image_path: "Logo da marca" } },
  "campos-personalizados": { group: "Produtos", title: "Campos personalizados", table: "custom_fields", list: ["id", "name_array", "field_type", "is_required", "is_product_filter", "field_order", "status"], langKeys: { name_array: ["name"] } },
  "campos-opcoes": { group: "Produtos", title: "Opções dos campos personalizados", table: "custom_fields_options", list: ["id", "field_id", "option_key", "name_data"], langKeys: { name_data: ["name"] } },
  "campos-categorias": { group: "Produtos", title: "Campos por categoria", table: "custom_fields_category", list: ["id", "field_id", "category_id"] },
  "pagamentos-destaque": { group: "Produtos", title: "Pagamentos de destaque", table: "promoted_transactions", list: ["id", "user_id", "product_id", "purchased_plan", "day_count", "payment_amount", "payment_method", "payment_status", "created_at"], money: ["payment_amount"], readonly: true },

  // Financeiro
  "pagamentos-planos": { group: "Financeiro", title: "Pagamentos de planos", table: "membership_transactions", list: ["id", "user_id", "plan_title", "payment_method", "payment_amount", "payment_status", "created_at"], money: ["payment_amount"], readonly: true },
  ganhos: { group: "Financeiro", title: "Comissões e ganhos", table: "earnings", list: ["id", "order_number", "user_id", "sale_amount", "vat_amount", "commission_rate", "commission", "shipping_cost", "earned_amount", "is_refunded", "created_at"], money: ["sale_amount", "vat_amount", "commission", "coupon_discount", "shipping_cost", "earned_amount", "affiliate_commission", "affiliate_discount"], readonly: true, orderBy: { id: "desc" } },
  depositos: { group: "Financeiro", title: "Depósitos na carteira", table: "wallet_deposits", list: ["id", "user_id", "payment_method", "deposit_amount", "payment_status", "created_at"], money: ["deposit_amount"], readonly: true },
  "gastos-carteira": { group: "Financeiro", title: "Gastos da carteira", table: "wallet_expenses", readonly: true },
  saques: {
    group: "Financeiro", title: "Pedidos de saque", table: "payouts", list: ["id", "user_id", "payout_method", "amount", "currency", "status", "created_at"], money: ["amount"], noCreate: true, orderBy: { id: "desc" },
    tabs: [{ label: "Pendentes", where: { status: false } }, { label: "Concluídos", where: { status: true } }],
    actions: [{ label: "Marcar como pago", set: { status: true }, when: { status: false } }, { label: "Recusar e devolver saldo", set: { status: true }, when: { status: false }, run: "payout_refund", danger: true }],
  },
  "contas-saque": { group: "Financeiro", title: "Contas de saque dos vendedores", table: "users_payout_accounts", readonly: true },
  "saldos-vendedores": { group: "Financeiro", title: "Saldo dos vendedores", table: "users", where: { role_id: 2 }, list: ["id", "username", "balance", "commission_debt", "number_of_sales"], fields: ["balance", "commission_debt"], money: ["balance", "commission_debt"], noCreate: true, noDelete: true },
  "asaas-contas": { group: "Financeiro", title: "Asaas: contas dos vendedores", table: "asaas_accounts", list: ["user_id", "environment", "account_id", "wallet_id", "creation_started"], readonly: true },
  "asaas-cobrancas": { group: "Financeiro", title: "Asaas: cobranças", table: "asaas_payments", list: ["order_id", "external_reference", "environment", "payment_id", "split_required", "principal_payout", "payout_days", "received_at"], readonly: true },
  "asaas-splits": { group: "Financeiro", title: "Asaas: divisão por item (split)", table: "asaas_order_splits", list: ["order_product_id", "order_id", "seller_id", "wallet_id", "gross_amount", "fee_amount", "split_amount"], money: ["gross_amount", "fee_amount", "split_amount"], readonly: true },
  "asaas-repasses": { group: "Financeiro", title: "Asaas: repasses agendados", table: "asaas_payouts", list: ["id", "order_id", "seller_id", "wallet_id", "amount", "status", "due_at", "transfer_id", "last_error"], money: ["amount"], noCreate: true, actions: [{ label: "Repassar agora", set: { due_at: 0 }, when: { status: "waiting" } }] },
  "faturas": { group: "Financeiro", title: "Faturas", table: "invoices", list: ["id", "order_number", "client_first_name", "client_last_name", "client_email", "created_at"], readonly: true, orderBy: { id: "desc" } },

  // Marketing
  "espacos-anuncio": { group: "Marketing", title: "Espaços publicitários", table: "ad_spaces", list: ["id", "ad_space", "desktop_width", "desktop_height", "mobile_width", "mobile_height"], adBanners: true, labels: { ad_space: "Espaço publicitário", ad_code_desktop: "Código do anúncio (computador)", ad_code_mobile: "Código do anúncio (celular)" } },
  "planos-assinatura": { group: "Marketing", title: "Planos de assinatura", table: "membership_plans", list: ["id", "title_array", "number_of_ads", "number_of_days", "price", "is_free", "is_popular", "plan_order"], money: ["price"], langKeys: { title_array: ["title"], features_array: ["features"] } },
  "precos-destaque": { group: "Marketing", title: "Preços de produto em destaque", table: "payment_settings", single: {}, fields: ["price_per_day", "price_per_month", "free_product_promotion"], money: ["price_per_day", "price_per_month"] },
  afiliados: { group: "Marketing", title: "Programa de afiliados", table: "general_settings", single: {}, fields: ["affiliate_status", "affiliate_type", "affiliate_commission_rate", "affiliate_discount_rate", "affiliate_image"] },
  "links-afiliado": { group: "Marketing", title: "Links de afiliado", table: "affiliate_links", readonly: true },
  "ganhos-afiliado": { group: "Marketing", title: "Ganhos de afiliados", table: "affiliate_earnings", money: ["earned_amount"], readonly: true },
  seo: { group: "Marketing", title: "SEO e analytics", table: "general_settings", single: {}, fields: ["google_analytics", "google_adsense_code", "sitemap_frequency", "sitemap_last_modification", "sitemap_priority"] },
  "login-social": { group: "Marketing", title: "Login social", table: "general_settings", single: {}, fields: ["facebook_app_id", "facebook_app_secret", "google_client_id", "google_client_secret", "vk_app_id", "vk_secure_key"] },
  newsletter: { group: "Marketing", title: "Newsletter (inscritos)", table: "subscribers", list: ["id", "email", "created_at"], search: ["email"], orderBy: { id: "desc" } },
  cupons: { group: "Marketing", title: "Cupons", table: "coupons", list: ["id", "coupon_code", "seller_id", "discount_rate", "coupon_count", "minimum_order_amount", "usage_type", "expiry_date", "is_public"], money: ["minimum_order_amount"], search: ["coupon_code"] },
  "cupons-usados": { group: "Marketing", title: "Cupons usados", table: "coupons_used", readonly: true, orderBy: { id: "desc" } },

  // Contato e SAC
  comentarios: { group: "Contato e SAC", title: "Comentários de produtos", table: "comments", list: ["id", "product_id", "name", "email", "comment", "status", "created_at"], noCreate: true, orderBy: { id: "desc" }, tabs: [{ label: "Pendentes", where: { status: false } }, { label: "Aprovados", where: { status: true } }], actions: [{ label: "Aprovar", set: { status: true }, when: { status: false } }] },
  avaliacoes: { group: "Contato e SAC", title: "Avaliações", table: "reviews", list: ["id", "product_id", "user_id", "rating", "review", "ip_address", "created_at"], noCreate: true, orderBy: { id: "desc" } },
  "mensagens-chat": { group: "Contato e SAC", title: "Mensagens (chat)", table: "chat_messages", list: ["id", "chat_id", "sender_id", "receiver_id", "message", "is_read", "created_at"], readonly: true, orderBy: { id: "desc" } },
  contatos: { group: "Contato e SAC", title: "Mensagens de contato", table: "contacts", list: ["id", "name", "email", "message", "created_at"], readonly: true, orderBy: { id: "desc" } },
  "base-conhecimento": { group: "Contato e SAC", title: "Base de conhecimento", table: "knowledge_base", list: ["id", "title", "slug", "category_id", "content_order"], defaults: { lang_id: 2 }, view: "/central-de-ajuda/{slug}", rich: ["content"] },
  "base-conhecimento-categorias": { group: "Contato e SAC", title: "Base de conhecimento: categorias", table: "knowledge_base_categories", list: ["id", "name", "slug", "category_order"], defaults: { lang_id: 2 } },
  denuncias: { group: "Contato e SAC", title: "Denúncias", table: "abuse_reports", list: ["id", "item_type", "item_id", "report_user_id", "description", "created_at"], readonly: true, orderBy: { id: "desc" } },

  // Configurações
  "config-pagamento": { group: "Configurações", title: "Configurações de pagamento", table: "payment_settings", single: {}, money: ["cash_on_delivery_debt_limit", "min_payout_paypal", "min_payout_bitcoin", "min_payout_iban", "min_payout_swift", "price_per_day", "price_per_month"] },
  gateways: { group: "Configurações", title: "Gateways de pagamento (Asaas e outros)", table: "payment_gateways", list: ["id", "name", "name_key", "environment", "status", "transaction_fee", "pix_discount", "asaas_escrow_days", "asaas_payout_days"], noDelete: true, help: "Asaas: chave de API em secret_key, token do webhook em other_key. Dias de custódia > 0 = o marketplace recebe tudo e repassa ao vendedor depois de asaas_payout_days." },
  impostos: { group: "Configurações", title: "Impostos", table: "taxes" },
  "config-gerais": { group: "Configurações", title: "Preferências gerais", table: "general_settings", single: {}, hide: ["id"] },
  "config-produtos": { group: "Configurações", title: "Configurações de produto", table: "product_settings", single: {}, hide: ["id"] },
  integracoes: { group: "Configurações", title: "Integrações (ERP)", table: "integrations" },
  "integracoes-frete": { group: "Configurações", title: "Integrações de frete dos vendedores", table: "shipping_integrations", readonly: true },
  idiomas: { group: "Configurações", title: "Idiomas", table: "languages", images: { flag_path: { folder: "blocks", size: "ícone da bandeira", prefix: "flag" } }, labels: { flag_path: "Ícone" } },
  moedas: { group: "Configurações", title: "Moedas", table: "currencies", list: ["id", "code", "name", "symbol", "exchange_rate", "status"] },
  paises: { group: "Configurações", title: "Países", table: "location_countries", search: ["name"] },
  estados: { group: "Configurações", title: "Estados", table: "location_states", search: ["name"] },
  cidades: { group: "Configurações", title: "Cidades", table: "location_cities", search: ["name"] },
  "config-email": { group: "Configurações", title: "Configurações de e-mail", table: "general_settings", single: {}, fields: ["mail_service", "mail_protocol", "mail_encryption", "mail_host", "mail_port", "mail_username", "mail_password", "mail_title", "mail_reply_to", "mailjet_api_key", "mailjet_secret_key", "mailjet_email_address", "email_verification", "email_options"] },
  "fila-email": { group: "Configurações", title: "Fila de e-mails", table: "email_queue", readonly: true, orderBy: { id: "desc" } },
  rotas: { group: "Configurações", title: "Rotas de URL", table: "routes" },
  armazenamento: { group: "Configurações", title: "Armazenamento", table: "storage_settings", single: {} },
  "chaves-api": { group: "Configurações", title: "Chaves de API", table: "api_keys", list: ["id", "user_id", "integration_name", "name", "is_active", "last_used_at", "expires_at"] },
  "tarefas": { group: "Configurações", title: "Tarefas agendadas", table: "background_jobs", readonly: true },
};
for (const s of Object.values(ADMIN_SCREENS)) s.area = A;

/** Telas do painel do vendedor (sempre filtradas pelo próprio vendedor). */
export const SELLER_SCREENS: Record<string, Screen> = {
  cupons: { group: "Vendas", title: "Cupons", table: "coupons", scope: "seller_id", list: ["id", "coupon_code", "discount_rate", "coupon_count", "minimum_order_amount", "usage_type", "expiry_date", "is_public"], money: ["minimum_order_amount"], hide: ["seller_id", "currency"], defaults: { currency: "BRL", usage_type: "single" } },
  "zonas-envio": { group: "Envio", title: "Zonas de envio", table: "shipping_zones", scope: "user_id", list: ["id", "name_array", "estimated_delivery"], hide: ["user_id"], langKeys: { name_array: ["name"] }, help: "Depois de criar a zona, cadastre os estados em \"Locais da zona\" e os métodos em \"Métodos de envio\"." },
  "locais-zona": { group: "Envio", title: "Locais da zona (estados)", table: "shipping_zone_locations", scope: "user_id", list: ["id", "zone_id", "country_id", "state_id"], hide: ["user_id", "continent_code"], defaults: { country_id: 30, continent_code: "SA" } },
  "metodos-envio": { group: "Envio", title: "Métodos de envio", table: "shipping_zone_methods", scope: "user_id", list: ["id", "zone_id", "name_array", "method_type", "flat_rate_cost", "free_shipping_min_amount", "local_pickup_cost", "status"], hide: ["user_id"], money: ["flat_rate_cost", "local_pickup_cost", "free_shipping_min_amount"], langKeys: { name_array: ["name"] }, help: "Tipos: flat_rate (taxa fixa), free_shipping (grátis acima do valor mínimo), local_pickup (retirada)." },
  "classes-envio": { group: "Envio", title: "Classes de remessa", table: "shipping_classes", scope: "user_id", hide: ["user_id"], langKeys: { name_array: ["name"] } },
  "prazos-entrega": { group: "Envio", title: "Prazos de entrega", table: "shipping_delivery_times", scope: "user_id", hide: ["user_id"], langKeys: { option_array: ["option"] } },
  comentarios: { group: "Loja", title: "Comentários", table: "comments", scope: "__product_owner", list: ["id", "product_id", "name", "comment", "status", "created_at"], readonly: true },
  avaliacoes: { group: "Loja", title: "Avaliações", table: "reviews", scope: "__product_owner", list: ["id", "product_id", "user_id", "rating", "review", "created_at"], readonly: true },
  "pagamentos-destaque": { group: "Loja", title: "Pagamentos de destaque", table: "promoted_transactions", scope: "user_id", money: ["payment_amount"], readonly: true },
  "chaves-api": { group: "Integrações", title: "Chaves de API", table: "api_keys", scope: "user_id", list: ["id", "integration_name", "name", "permissions", "is_active", "last_used_at"], hide: ["user_id", "api_secret"] },
  ganhos: { group: "Financeiro", title: "Ganhos", table: "earnings", scope: "user_id", list: ["order_number", "sale_amount", "commission_rate", "commission", "shipping_cost", "earned_amount", "created_at"], money: ["sale_amount", "commission", "shipping_cost", "earned_amount", "vat_amount", "coupon_discount"], readonly: true, orderBy: { id: "desc" } },
  saques: { group: "Financeiro", title: "Saques", table: "payouts", scope: "user_id", list: ["id", "payout_method", "amount", "status", "created_at"], money: ["amount"], readonly: true, orderBy: { id: "desc" } },
};
for (const s of Object.values(SELLER_SCREENS)) s.area = "seller";

export const ADMIN_GROUPS = ["Personalize", "Lojas e Usuários", "Pedidos", "Produtos", "Financeiro", "Marketing", "Contato e SAC", "Configurações"];
