/**
 * Telas de configuração do admin, com as mesmas abas, campos e rótulos do painel original
 * (Personalize > Preferências da Home, Configurações > Preferências Gerais, etc.).
 * Cada campo aponta para a tabela/coluna onde o original grava o valor.
 */
export type Src = "general_settings" | "settings" | "product_settings" | "payment_settings" | "storage_settings" | "social" | "email_options" | "logo_size" | "settings_ser";
export type Kind = "text" | "textarea" | "rich" | "code" | "number" | "money" | "color" | "file" | "password" | "onoff" | "radio" | "select" | "check" | "faq";
export type Field = { name: string; src: Src; label: string; kind: Kind; options?: [string, string][]; help?: string; placeholder?: string; folder?: string };
export type Tab = { key: string; label: string; fields: Field[]; note?: string };
export type ConfigPage = { title: string; group: string; lang?: boolean; tabs: Tab[] };

const HAB: [string, string][] = [["1", "Habilitar"], ["0", "Desativar"]];
const SIM: [string, string][] = [["1", "Sim"], ["0", "Não"]];
const MOS: [string, string][] = [["1", "Mostrar"], ["0", "Esconder"]];
const f = (src: Src, name: string, label: string, kind: Kind = "text", extra: Partial<Field> = {}): Field => ({ src, name, label, kind, ...extra });
const G = (n: string, l: string, k: Kind = "text", e: Partial<Field> = {}) => f("general_settings", n, l, k, e);
const S = (n: string, l: string, k: Kind = "text", e: Partial<Field> = {}) => f("settings", n, l, k, e);
const P = (n: string, l: string, k: Kind = "text", e: Partial<Field> = {}) => f("product_settings", n, l, k, e);
const Y = (n: string, l: string, k: Kind = "text", e: Partial<Field> = {}) => f("payment_settings", n, l, k, e);
const on = (src: Src, n: string, l: string, opts = HAB) => f(src, n, l, "onoff", { options: opts });

const SOCIAL: [string, string][] = [
  ["facebook_url", "URL Facebook"], ["twitter_url", "URL do X (Twitter)"], ["instagram_url", "URL do Instagram"], ["tiktok_url", "URL do TikTok"],
  ["whatsapp_url", "URL do WhatsApp"], ["youtube_url", "URL do YouTube"], ["discord_url", "URL do Discord"], ["telegram_url", "URL do Telegram"],
  ["pinterest_url", "URL do Pinterest"], ["linkedin_url", "URL do Linkedin"], ["twitch_url", "URL do Twitch"], ["vk_url", "URL VK"],
];

export const CONFIG_PAGES: Record<string, ConfigPage> = {
  "preferencias-home": {
    title: "Preferências da Home", group: "Personalize", lang: true,
    tabs: [
      { key: "home", label: "Preferências da Home", fields: [
        G("application_name", "Nome da Aplicação"), S("site_title", "Título do site"), S("homepage_title", "Título da página inicial"),
        S("site_description", "Descrição do Site"), S("keywords", "Palavras-chave"), S("copyright", "Direito autoral"), S("about_footer", "Rodapé sobre a seção", "rich"),
      ] },
      { key: "contatos", label: "Configurar contatos", fields: [
        S("contact_address", "Endereço"), S("contact_email", "Endereço de email"), S("contact_phone", "Telefone"), S("contact_text", "Texto de contato", "rich"),
      ] },
      { key: "redes", label: "Redes Sociais", fields: SOCIAL.map(([n, l]) => f("social", n, l, "text", { placeholder: "https://" })) },
      { key: "facebook", label: "Comentários do Facebook", fields: [
        on("general_settings", "facebook_comment_status", "Comentários do Facebook"),
        G("facebook_comment", "Código do plug-in de comentários do Facebook", "code"),
      ] },
      { key: "cabecalho", label: "Códigos de cabeçalho personalizados", note: "Estes códigos serão adicionados ao cabeçalho do site (ex.: Google Tag Manager, pixel).", fields: [G("custom_header_codes", "Códigos de cabeçalho personalizados", "code")] },
      { key: "rodape", label: "Códigos de rodapé personalizados", note: "Estes códigos serão adicionados ao final da página.", fields: [G("custom_footer_codes", "Códigos de rodapé personalizados", "code")] },
      { key: "cookies", label: "Aviso de cookies", fields: [on("settings", "cookies_warning", "Mostrar aviso de cookies", SIM), S("cookies_warning_text", "Texto do aviso", "rich")] },
      { key: "upload-massa", label: "Documentação de Upload em Massa", fields: [S("bulk_upload_documentation", "Documentação de Upload em Massa", "rich")] },
      { key: "recaptcha", label: "reCAPTCHA", fields: [G("recaptcha_site_key", "Chave do site"), G("recaptcha_secret_key", "Chave secreta", "password")] },
      { key: "manutencao", label: "Modo de manutenção", fields: [
        G("maintenance_mode_title", "Título"), G("maintenance_mode_description", "Descrição", "textarea"), on("general_settings", "maintenance_mode_status", "Status"),
      ] },
    ],
  },
  "preferencias-gerais": {
    title: "Preferências Gerais", group: "Configurações",
    tabs: [
      { key: "modulos", label: "Módulos", fields: [
        on("general_settings", "physical_products_system", "Módulo de Produtos Físicos"), on("general_settings", "digital_products_system", "Módulo de Produtos Digitais"),
        on("general_settings", "marketplace_system", "Módulo para Marketplace (venda de produtos no marketplace)"),
        on("general_settings", "classified_ads_system", "Módulo para Anúncios / Classificados (adicionando um produto ou serviço como uma listagem comum)"),
        on("general_settings", "bidding_system", "Módulo para Cotação e/ou Licitação"), on("general_settings", "selling_license_keys_system", "Módulo para Venda de Licenças do Sistema"),
        on("general_settings", "multi_vendor_system", "Módulo de Multiloja"), G("timezone", "Fuso horário", "select", { options: [["America/Sao_Paulo", "America/Sao_Paulo"], ["America/Manaus", "America/Manaus"], ["America/Bahia", "America/Bahia"], ["America/Fortaleza", "America/Fortaleza"], ["America/Recife", "America/Recife"], ["America/Belem", "America/Belem"], ["America/Cuiaba", "America/Cuiaba"], ["America/Rio_Branco", "America/Rio_Branco"], ["America/Noronha", "America/Noronha"], ["UTC", "UTC"]] }),
      ] },
      { key: "geral", label: "Geral", fields: [
        on("general_settings", "multilingual_system", "Multilíngue"), on("general_settings", "rss_system", "RSS"), on("general_settings", "vendor_verification_system", "Verificação da loja"),
        on("general_settings", "show_vendor_contact_information", "Mostrar informações de contato da loja no site", SIM), on("general_settings", "guest_checkout", "Check-out de convidado"),
        on("general_settings", "location_search_header", "Pesquisar por localização"), on("general_settings", "pwa_status", "Aplicativo Web Progressivo (PWA)"),
        G("pwa_logo", "Logo PWA", "file", { folder: "logo" }),
      ] },
      { key: "produtos", label: "Produtos", fields: [
        on("general_settings", "approve_before_publishing", "Aprovação de Produto para Novos Produtos"),
        G("approve_after_editing", "Aprovação de Produto para Produtos Editados", "radio", { options: [["1", "Ativar, Não Ocultar Produtos"], ["2", "Ativar, Ocultar Produtos até a aprovação"], ["0", "Desativar"]] }),
        on("general_settings", "promoted_products", "Produtos em destaque"), on("general_settings", "vendor_bulk_product_upload", "Upload de produtos em massa da loja"),
        on("general_settings", "show_sold_products", "Mostrar produtos vendidos no site", SIM),
        G("product_link_structure", "Estrutura de link de produto", "radio", { options: [["slug-id", "domain.com/slug-id"], ["id-slug", "domain.com/id-slug"]] }),
        on("general_settings", "reviews", "Avaliações"), on("general_settings", "product_comments", "Comentários no produto"), on("general_settings", "blog_comments", "Comentários no blog"),
        on("general_settings", "comment_approval_system", "Aprovação de comentários"),
      ] },
      { key: "comprar", label: "Comprar", fields: [
        on("general_settings", "refund_system", "Reembolso"), on("general_settings", "profile_number_of_sales", "Mostrar Número de Vendas no Perfil", SIM),
        on("general_settings", "vendors_change_shop_name", "Permitir que os lojistas alterem o nome da loja", SIM),
        on("general_settings", "show_customer_email_seller", "Mostrar e-mail do cliente à loja", SIM), on("general_settings", "show_customer_phone_seller", "Mostrar o número de telefone do cliente à loja", SIM),
        on("general_settings", "auto_approve_orders", "Aprovar Automaticamente Pedidos Não Aprovados (após x dias)", SIM), G("auto_approve_orders_days", "Número de dias", "number"),
        on("general_settings", "request_documents_vendors", "Solicitar documentos para abrir uma loja", SIM), G("explanation_documents_vendors", "Explicação de entrada (Ex.: RG, CNPJ)", "textarea"),
      ] },
      { key: "carteira", label: "Carteira", fields: [on("payment_settings", "wallet_deposit", "Depósito na Carteira"), on("payment_settings", "pay_with_wallet_balance", "Pagamentos com o Saldo da Carteira")] },
      { key: "upload", label: "Upload de arquivo", fields: [
        P("image_file_format", "Formato de arquivo de imagem", "radio", { options: [["JPG", "JPG"], ["WEBP", "WEBP"], ["PNG", "PNG"], ["original", "Manter o formato de arquivo original"]] }),
        P("is_product_image_required", "Upload de imagem do produto", "radio", { options: [["1", "Obrigatório"], ["0", "Opcional"]] }),
        P("product_image_limit", "Limite de upload de imagens do produto", "number"), P("max_file_size_image", "Tamanho máximo do arquivo (Imagem) em MB", "number"),
        P("max_file_size_video", "Tamanho máximo do arquivo (Vídeo) em MB", "number"), P("max_file_size_audio", "Tamanho máximo do arquivo (Áudio) em MB", "number"),
      ] },
    ],
  },
  "preferencias-modulos": {
    title: "Preferências dos Módulos", group: "Configurações",
    tabs: [
      { key: "marketplace", label: "Módulo do Marketplace", note: "Adicionar um produto para venda", fields: [P("marketplace_sku", "SKU", "check"), P("marketplace_variations", "Variações", "check"), P("marketplace_shipping", "Envio", "check"), P("marketplace_product_location", "Localização", "check")] },
      { key: "classificados", label: "Módulo de Anúncios / Classificados", note: "Adicione um produto ou serviço como uma listagem comum", fields: [P("classified_price", "Preço", "check"), P("classified_price_required", "Preço obrigatório", "check"), P("classified_external_link", "Link externo", "check"), P("classified_product_location", "Localização", "check")] },
      { key: "fisicos", label: "Módulo de Produtos Físicos", fields: [P("physical_demo_url", "URL de demonstração", "check"), P("physical_video_preview", "Pré-visualização do vídeo", "check"), P("physical_audio_preview", "Pré-visualização de áudio", "check")] },
      { key: "digitais", label: "Módulo de Produtos Digitais", fields: [P("digital_demo_url", "URL de demonstração", "check"), P("digital_video_preview", "Pré-visualização do vídeo", "check"), P("digital_audio_preview", "Pré-visualização de áudio", "check"), P("digital_external_link", "Link de download externo", "check"), P("digital_allowed_file_extensions", "Extensões de arquivo permitidas", "text", { help: "Separe por vírgula. Ex.: zip,pdf,mp3" })] },
      { key: "busca", label: "Busca e Listagem de Produtos", fields: [P("sort_by_featured_products", "Mostrar Produtos em Destaque Primeiro nos Resultados de Busca", "check"), P("pagination_per_page", "Paginação (Número de produtos em cada página)", "number")] },
    ],
  },
  "logo-visual": {
    title: "Logo e visual", group: "Personalize",
    tabs: [
      { key: "visual", label: "Logo e visual", fields: [
        G("site_color", "Cor", "color"), G("logo", "Logotipo", "file", { folder: "logo" }), G("logo_email", "E-mail do logotipo", "file", { folder: "logo" }),
        G("favicon", "Favicon (16x16px)", "file", { folder: "logo" }), f("logo_size", "logo_width", "Tamanho do Logo: largura (px)", "number"), f("logo_size", "logo_height", "Tamanho do Logo: altura (px)", "number"),
      ] },
      { key: "marca-dagua", label: "Marca d'água", fields: [
        G("watermark_text", "Texto"), G("watermark_font_size", "Tamanho da fonte", "number"),
        G("watermark_vrt_alignment", "Alinhamento vertical", "select", { options: [["top", "Topo"], ["center", "Centro"], ["bottom", "Base"]] }),
        G("watermark_hor_alignment", "Alinhamento horizontal", "select", { options: [["left", "Esquerda"], ["center", "Centro"], ["right", "Direita"]] }),
        on("general_settings", "watermark_product_images", "Adicionar marca d'água às imagens do produto", SIM), on("general_settings", "watermark_blog_images", "Adicionar marca d'água às imagens do blog", SIM),
        on("general_settings", "watermark_thumbnail_images", "Adicionar marca d'água a imagens em miniatura (pequenas)", SIM),
      ] },
    ],
  },
  tema: {
    title: "Tema", group: "Personalize",
    tabs: [{ key: "tema", label: "Tema", fields: [
      G("menu_limit", "Limite do Mega Menu (Número de links que aparecem no menu)", "number"),
      G("selected_navigation", "Modelo de Menu", "radio", { options: [["1", "Menu 1"], ["2", "Menu 2"]] }),
      G("fea_categories_design", "Categorias em destaque", "radio", { options: [["grid_layout", "Layout em Grade"], ["round_boxes", "Caixas Redondas"]] }),
    ] }],
  },
  "banner-principal": {
    title: "Configurações do banner principal", group: "Personalize",
    tabs: [{ key: "slider", label: "Configurações do banner principal", fields: [
      on("general_settings", "slider_status", "Status"),
      G("slider_type", "Tipo", "radio", { options: [["full_width", "Largura total"], ["boxed", "Em caixa"]] }),
      G("slider_effect", "Efeito", "radio", { options: [["fade", "Desvanecer"], ["slide", "Deslizar"]] }),
    ] }],
  },
  "pagina-inicial-opcoes": {
    title: "Configurar Página Inicial", group: "Personalize",
    tabs: [{ key: "secoes", label: "Configurações", note: "Categorias em destaque e produtos por categoria são marcados na edição de cada categoria; os banners ficam em \"Banners da página inicial\".", fields: [
      on("general_settings", "featured_categories", "Categorias em Destaque", MOS), on("general_settings", "index_promoted_products", "Produtos em Destaque", MOS),
      on("general_settings", "index_latest_products", "Produtos Mais recentes", MOS), on("general_settings", "index_blog_slider", "Banner do blog", MOS),
      G("index_promoted_products_count", "Número de produtos em destaque para mostrar", "number"), G("index_latest_products_count", "Número de produtos mais recentes para mostrar", "number"),
    ] }],
  },
  fonte: {
    title: "Fonte", group: "Personalize", lang: true,
    tabs: [{ key: "fonte", label: "Configurações de fonte", fields: [S("site_font", "Fonte do site", "select"), S("dashboard_font", "Fonte do painel", "select")] }],
  },
  email: {
    title: "E-mail", group: "Configurações",
    tabs: [
      { key: "email", label: "E-mail", fields: [
        G("mail_service", "Serviço de correio", "select", { options: [["codeigniter", "SMTP"], ["swift", "Swift Mailer (SMTP)"], ["php", "PHP Mailer (SMTP)"], ["mailjet", "Mailjet"]] }),
        G("mail_protocol", "Protocolo de correio", "select", { options: [["smtp", "SMTP"], ["mail", "Correspondência"]] }),
        G("mail_encryption", "Criptografia", "select", { options: [["tls", "TLS"], ["ssl", "SSL"]] }),
        G("mail_host", "Host de correio"), G("mail_port", "Porta de correio"), G("mail_username", "Nome de usuário de e-mail"), G("mail_password", "Senha de correio", "password"),
        G("mail_title", "Título do correio"), G("mail_reply_to", "Responder a"),
        G("mailjet_api_key", "Mailjet: chave de API", "password"), G("mailjet_secret_key", "Mailjet: chave secreta", "password"), G("mailjet_email_address", "Mailjet: e-mail remetente"),
      ] },
      { key: "opcoes", label: "Opções de e-mail", fields: [
        on("general_settings", "email_verification", "Verificação de e-mail"),
        on("email_options", "new_product", "Enviar e-mail quando um novo produto for adicionado", SIM),
        on("email_options", "new_order", "Enviar e-mail ao cliente após a compra (Enviar resumo do pedido)", SIM),
        on("email_options", "order_shipped", "Enviar e-mail ao cliente quando o pedido for enviado", SIM),
        on("email_options", "contact_messages", "Envie mensagens de contato para endereço de e-mail", SIM),
        on("email_options", "shop_opening_request", "E-mails de solicitação de abertura de loja", SIM),
        on("email_options", "bidding_system", "E-mails de cotação", SIM), on("email_options", "support_system", "E-mails do Sistema de suporte"),
        G("mail_options_account", "Endereço de email (Os e-mails do administrador serão enviados para este endereço)"),
      ] },
    ],
  },
  "login-social": {
    title: "Login nas Redes Sociais", group: "Marketing",
    tabs: [
      { key: "facebook", label: "Facebook", fields: [G("facebook_app_id", "ID do aplicativo"), G("facebook_app_secret", "Chave secreta do aplicativo", "password")] },
      { key: "google", label: "Google", fields: [G("google_client_id", "ID do Cliente"), G("google_client_secret", "Chave secreta do cliente", "password")] },
      { key: "vk", label: "VKontakte", fields: [G("vk_app_id", "ID do aplicativo"), G("vk_secure_key", "Chave segura", "password")] },
    ],
  },
  seo: {
    title: "Ferramentas de SEO", group: "Marketing",
    tabs: [
      { key: "sitemap", label: "Gerar Sitemap", fields: [
        P("sitemap_frequency", "Frequência", "select", { options: [["none", "Nenhum"], ["always", "Sempre"], ["hourly", "De hora em hora"], ["daily", "Diário"], ["weekly", "Semanalmente"], ["monthly", "Por mês"], ["yearly", "Anual"], ["never", "Nunca"]] }),
        P("sitemap_last_modification", "Última modificação", "radio", { options: [["none", "Nenhum"], ["server_response", "Resposta do servidor"]] }),
        P("sitemap_priority", "Prioridade", "radio", { options: [["none", "Nenhum"], ["automatically", "Prioridade calculada automaticamente"]] }),
      ] },
      { key: "analytics", label: "Código do Google Analytics", fields: [G("google_analytics", "Código do Google Analytics", "code")] },
    ],
  },
  "preferencias-retirada": {
    title: "Preferências de Retirada", group: "Financeiro",
    tabs: [
      { key: "pix", label: "PIX / Conta bancária (IBAN)", fields: [on("payment_settings", "payout_iban_enabled", "Status"), Y("min_payout_iban", "Valor mínimo de pagamento (R$)", "money")] },
      { key: "paypal", label: "PayPal", fields: [on("payment_settings", "payout_paypal_enabled", "Status"), Y("min_payout_paypal", "Valor mínimo de pagamento (R$)", "money")] },
      { key: "bitcoin", label: "Bitcoin", fields: [on("payment_settings", "payout_bitcoin_enabled", "Status"), Y("min_payout_bitcoin", "Valor mínimo de pagamento (R$)", "money")] },
      { key: "swift", label: "SWIFT", fields: [on("payment_settings", "payout_swift_enabled", "Status"), Y("min_payout_swift", "Valor mínimo de pagamento (R$)", "money")] },
    ],
  },
  "moeda-config": {
    title: "Moeda", group: "Configurações",
    tabs: [
      { key: "moeda", label: "Configurações de moeda", fields: [Y("default_currency", "Moeda padrão", "select"), on("payment_settings", "allow_all_currencies_for_classied", "Permitir todas as moedas para listagem normal", SIM)] },
      { key: "conversor", label: "Conversor de moeda", fields: [
        on("payment_settings", "currency_converter", "Status"), on("payment_settings", "auto_update_exchange_rates", "Atualizar automaticamente as taxas de câmbio", SIM),
        Y("currency_converter_api", "API de conversão de moeda", "select", { options: [["", "Selecione"], ["fixer", "Fixer.io"], ["currencyapi", "Currencyapi.net"], ["openexchangerates", "Openexchangerates.org"]] }),
        Y("currency_converter_api_key", "Chave da API de conversão", "password"),
      ] },
    ],
  },
  "armazenamento-config": {
    title: "Armazenamento", group: "Configurações",
    tabs: [{ key: "armazenamento", label: "Armazenamento", fields: [
      f("storage_settings", "storage", "Armazenamento", "radio", { options: [["local", "Armazenamento local"], ["aws_s3", "Armazenamento AWS S3"]] }),
      f("storage_settings", "aws_key", "Chave de acesso AWS"), f("storage_settings", "aws_secret", "Chave secreta da AWS", "password"),
      f("storage_settings", "aws_bucket", "Nome do bucket"), f("storage_settings", "aws_region", "Região"),
    ] }],
  },
  cache: {
    title: "Sistema de Cache", group: "Configurações",
    tabs: [
      { key: "cache", label: "Sistema de Cache", fields: [on("general_settings", "cache_system", "Status"), on("general_settings", "refresh_cache_database_changes", "Atualizar arquivos de cache quando o banco de dados for alterado", SIM), G("cache_refresh_time", "Tempo de atualização do cache (minutos)", "number")] },
      { key: "estatico", label: "Cache estático", fields: [on("general_settings", "cache_static_system", "Status")] },
    ],
  },
  "newsletter-config": {
    title: "Newsletter", group: "Marketing",
    tabs: [{ key: "newsletter", label: "Configurações", fields: [on("general_settings", "newsletter_status", "Status"), on("general_settings", "newsletter_popup", "Pop-up do newsletter"), G("newsletter_image", "Imagem do pop-up", "file", { folder: "blocks" })] }],
  },
  "planos-destaque": {
    title: "Planos dos Produtos em Destaque", group: "Financeiro",
    tabs: [{ key: "precos", label: "Preços", fields: [Y("price_per_day", "Preço por dia (R$)", "money"), Y("price_per_month", "Preço por mês (R$)", "money"), on("payment_settings", "free_product_promotion", "Promoção Gratuita")] }],
  },
  "planos-config": {
    title: "Planos de Assinaturas: configurações", group: "Financeiro",
    tabs: [{ key: "planos", label: "Configurações", fields: [on("general_settings", "membership_plans_system", "Status"), on("general_settings", "allow_free_plan_multiple_times", "Permitir que o Plano Gratuito Seja Usado Várias Vezes", SIM)] }],
  },
  "programa-afiliados": {
    title: "Programa de Afiliados", group: "Marketing", lang: true,
    tabs: [
      { key: "config", label: "Configurações", fields: [
        on("general_settings", "affiliate_status", "Status"),
        G("affiliate_type", "Tipo de Programa", "radio", { options: [["site_based", "Baseado no marketplace (para todos os produtos)"], ["seller_based", "Baseado na loja (para produtos das lojas que aderirem)"]] }),
        G("affiliate_commission_rate", "Taxa de Comissão de Referência (%)", "number"), G("affiliate_discount_rate", "Taxa de Desconto para o Cliente (%)", "number"),
        G("affiliate_image", "Imagem (1200x980px)", "file", { folder: "blocks" }),
      ] },
      { key: "conteudo", label: "Conteúdo da página", fields: [
        f("settings_ser", "affiliate_description.title", "Título"), f("settings_ser", "affiliate_description.description", "Descrição", "textarea"),
        f("settings_ser", "affiliate_content.title", "Título do conteúdo"), f("settings_ser", "affiliate_content.content", "Conteúdo", "rich"),
      ] },
      { key: "como-funciona", label: "Como funciona", fields: [0, 1, 2].flatMap((i) => [f("settings_ser", `affiliate_works.${i}.title`, `Passo ${i + 1}: título`), f("settings_ser", `affiliate_works.${i}.description`, `Passo ${i + 1}: descrição`, "textarea")]) },
      { key: "faq", label: "Perguntas frequentes", fields: [f("settings_ser", "affiliate_faq", "Perguntas frequentes", "faq")] },
    ],
  },
  "pais-unico": {
    title: "Países: modo de um único país", group: "Configurações",
    tabs: [{ key: "pais", label: "Modo de Um Único País", fields: [on("general_settings", "single_country_mode", "Modo de Um Único País"), G("single_country_id", "País", "select")] }],
  },
  "marcas-config": {
    title: "Marcas: configurações", group: "Produtos",
    tabs: [{ key: "marcas", label: "Configurações de marca", fields: [on("product_settings", "brand_status", "Status"), on("product_settings", "is_brand_optional", "Opcional", SIM), P("brand_where_to_display", "Onde exibir", "radio", { options: [["2", "Informações adicionais"], ["1", "Detalhes do produto"]] })] }],
  },
  "espaco-publicitario-config": {
    title: "Código do Google AdSense", group: "Marketing",
    tabs: [{ key: "adsense", label: "Google AdSense", fields: [G("google_adsense_code", "Código do Google AdSense", "code")] }],
  },
};
