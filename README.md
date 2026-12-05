# BeautyHub

Marketplace B2B2C de beleza em **Next.js 16 + PostgreSQL (Prisma 7)**, construído sobre **a mesma estrutura de banco do sistema atual**:
108 tabelas e os mesmos campos (só a tabela de sessões do PHP ficou de fora). Assim, um backup do site atual pode ser importado direto,
e as telas leem e gravam os mesmos dados (preços em centavos, textos multilíngues serializados, status dos pedidos, etc.).

| Área | Rotas |
|---|---|
| Loja | Login por e-mail, Google ou Facebook. `/`, `/<categoria>/<subcategoria>`, `/<slug-do-produto>`, `/<página>`, `/produtos`, `/perfil/<loja>`, `/lojas`, `/marcas`, `/blog`, `/contato`, `/central-de-ajuda`, `/comece-a-vender` |
| Compra | `/carrinho`, `/checkout`, `/pedido/<nº>/pagamento` (PIX com QR Code, boleto, cartão, transferência, pagamento na entrega) |
| Cliente | `/pedidos`, `/reembolsos`, `/orcamentos`, `/downloads`, `/lista-desejos`, `/mensagens`, `/chamados`, `/configuracoes` |
| Vendedor | `/dashboard`: produtos com variações e imagens, upload em massa por CSV, vendas e rastreio, reembolsos, orçamentos, cupons, zonas/métodos/classes/prazos de envio, integrações de frete, conta Asaas, saldo e saques, ERP (Tiny/Bling), chaves de API |
| Admin | `/admin`: todas as telas do menu original (personalização, lojas e usuários, pedidos, produtos e categorias, financeiro, Asaas, marketing, SAC, configurações) |

As telas de cadastro simples do admin são geradas a partir das próprias tabelas (`src/lib/screens.ts`), mostrando todos os campos de cada tabela.
Telas com regra própria (pedidos, produtos, categorias, chamados, checkout, painel do vendedor) têm código dedicado.

## Rodar localmente

```bash
cp .env.example .env                 # ajuste DATABASE_URL e SESSION_SECRET
npm install
npx prisma migrate deploy            # cria as 108 tabelas
npx tsx scripts/importar-backup.ts caminho/backup.sql --anonimizar   # importa o backup do site atual
npm run dev
```

O importador:
- apaga por padrão as chaves e senhas de integrações (Asaas, Pagar.me, Correios, ERP, SMTP...). Use `--manter-segredos` só no servidor de produção;
- com `--anonimizar` troca e-mails, telefones, CPFs e endereços de clientes por dados fictícios. **Use sempre em ambiente de teste.**
  Para teste, `npx tsx scripts/contas-de-teste.ts 1:senha 45:senha` define senhas em contas do banco anonimizado.

O backup **nunca** deve ser colocado neste repositório.

## Imagens

No site atual as imagens ficam no disco do próprio servidor (`storage_settings` = `local`), na pasta `uploads/` do sistema antigo,
e são servidas em `https://hairbrasilshop.com.br/uploads/...`. O banco guarda só o caminho:

| Pasta | O que tem | Onde o banco aponta |
|---|---|---|
| `uploads/images/AAAAMM/` | fotos de produtos e variações (`img_`, `img_lg_`, `img_sm_`) | `images`, `images_variation` (sem o prefixo `uploads/images/`) |
| `uploads/slider/` | slides da página inicial (desktop e celular) | `slider.image`, `slider.image_mobile` |
| `uploads/blocks/` | banners da página inicial, marcas, bandeiras | `homepage_banners`, `brands`, `languages` |
| `uploads/category/`, `uploads/blog/`, `uploads/logo/`, `uploads/profile/` | categorias, blog, logo/favicon, avatar e capa das lojas | `categories`, `blog_posts`, `blog_images`, `general_settings`, `users` |

Para trazer as imagens para este projeto (depois de importar o backup):

```bash
npx tsx scripts/baixar-imagens.ts                     # baixa as ~2.900 imagens do site atual para public/uploads/
npx tsx scripts/baixar-imagens.ts --listar            # só lista o que será baixado, por pasta
npx tsx scripts/baixar-imagens.ts --pasta-local=/caminho/uploads   # ou copia de um zip/FTP da pasta uploads do servidor
```

Depois deixe `MEDIA_BASE_URL=""` no `.env`. Arquivos já baixados são pulados (pode rodar de novo) e o resultado de cada um fica em
`public/uploads/_relatorio-imagens.csv`. A pasta `public/uploads/` não vai para o Git (o repositório é público).
Sem baixar, `MEDIA_BASE_URL="https://hairbrasilshop.com.br"` usa as imagens direto do site atual enquanto ele estiver no ar.

## Asaas

Configuração em Admin > Gateways de pagamento > asaas (ou nas variáveis `ASAAS_*` do `.env`).

- **Conta do vendedor**: em `/dashboard/asaas` o vendedor cria uma subconta (`POST /accounts`) ou informa o walletId da conta dele. Fica em `asaas_accounts`.
- **Cobrança**: no checkout é criado o cliente e a cobrança (PIX, boleto ou cartão) com `externalReference = pedido-<nº>`.
  - Modo **split** (padrão): a parte de cada vendedor (venda − cupom − comissão + frete) vai direto para a carteira dele na própria cobrança (`asaas_order_splits`).
  - Modo **repasse pela conta principal** (`asaas_escrow_days` > 0 ou vendedor sem carteira): o marketplace recebe tudo e o repasse é agendado em `asaas_payouts` para `asaas_payout_days` dias depois.
- **Webhook**: cadastre no Asaas `https://<seu-site>/api/asaas/webhook` com o token de autenticação igual a `ASAAS_WEBHOOK_TOKEN`.
  `PAYMENT_RECEIVED`/`PAYMENT_CONFIRMED` marcam o pedido como pago (transação, fatura, estoque); `PAYMENT_OVERDUE`/`PAYMENT_DELETED` cancelam e devolvem o estoque; `PAYMENT_REFUNDED` registra o reembolso.
- **Tarefa agendada**: chame `POST /api/asaas/repasses` com `Authorization: Bearer <CRON_SECRET>` a cada hora (repasses vencidos via `POST /transfers` e liberação de estoque de pedidos não pagos).
- Reembolso aprovado (admin ou vendedor) estorna o item no Asaas (`POST /payments/{id}/refund`).

Teste sem chave real com o simulador: `node scripts/asaas-mock.mjs` e `ASAAS_BASE_URL=http://localhost:4010/v3 ASAAS_API_KEY=mock`.
Antes de produção, teste com uma chave **sandbox** do Asaas.

## Comissão

O importador grava a comissão do marketplace em **40%** (`payment_settings.commission_rate`), porque no backup ela estava em 0%.
Use `--comissao=N` para outro valor ou `--comissao=manter` para manter a do backup. Depois dá para mudar em Admin > Configurações de pagamento.

## Frete por API

Em `/dashboard/frete` cada vendedor informa o CEP de origem e as credenciais das transportadoras (tabela `shipping_integrations`, como no original):

- **Melhor Envio**: token (escopo `shipping-calculate`). `POST /api/v2/me/shipment/calculate`.
- **SuperFrete**: token. `POST /api/v0/calculator` (PAC, SEDEX e Mini Envios).
- **Correios (contrato)**: usuário, código de acesso, cartão de postagem, contrato, DR e serviços (padrão `03220` SEDEX e `03298` PAC). Token de `/token/v1/autentica/cartaopostagem`, preço em `/preco/v1/nacional` e prazo em `/prazo/v1/nacional`.

No checkout as opções das zonas de envio e as cotações das APIs aparecem juntas, por loja, calculadas pelo CEP do endereço e pelo peso (kg) e medidas (cm) dos produtos.
Se uma transportadora falhar, as outras continuam aparecendo. `SHIPPING_ENV=sandbox` usa os ambientes de teste.

## ERP (Tiny e Bling)

Em `/dashboard/erp` o vendedor informa o Client ID e o Client Secret do aplicativo criado no ERP e clica em **Conectar** (OAuth2; URL de retorno `<SITE_URL>/api/erp/callback/tiny` ou `/bling`).

- Pedido pago é enviado ao ERP do vendedor (contato + pedido com itens pelo SKU, frete e endereço).
- Estoque sincronizado pelo SKU a cada hora pela tarefa agendada, ou na hora pelo botão (opcionalmente com preços).
- Importar produtos do ERP cria rascunhos com título, SKU, preço e estoque.

## E-mails

Os e-mails do original (novo pedido, pagamento confirmado, item enviado, boas-vindas, redefinir senha, loja aprovada/recusada, mensagens, contato, chamados, orçamentos, novo produto para aprovar)
entram na fila `email_queue` e a tarefa agendada envia pelo servidor configurado em Admin > Configurações de e-mail (SMTP ou Mailjet), com até 5 tentativas.
Os avisos para o admin seguem as opções de "E-mails de notificação". `MAIL_TRANSPORT=log` só registra no console (testes).

## Login social

Com as chaves preenchidas em Admin > Configurações gerais > Login social (`google_client_id/secret`, `facebook_app_id/secret`), aparecem os botões em `/conecte-se` e `/registro`.
URLs de retorno para cadastrar no Google/Facebook: `<SITE_URL>/api/auth/google/callback` e `<SITE_URL>/api/auth/facebook/callback`.
A conta é ligada por `users.google_id`/`facebook_id` ou pelo mesmo e-mail.

## Upload em massa

`/dashboard/produtos/upload-em-massa`: planilha CSV (`;` ou `,`) com as colunas da planilha modelo. Produto com SKU já existente na loja é atualizado; os demais são criados
(seguindo a regra de aprovação do admin). `image_url` aceita vários links separados por `|`. O botão "Exportar meus produtos" gera a planilha no mesmo formato.

## Tarefa agendada

Chame `POST /api/asaas/repasses` com `Authorization: Bearer <CRON_SECRET>` a cada 5 a 15 minutos: repasses vencidos, liberação de estoque de pedidos não pagos,
envio da fila de e-mails e (no máximo 1 vez por hora) sincronização de estoque com os ERPs.

## Teste de ponta a ponta

`e2e/fluxo_v2.py` (Playwright): abre todas as telas do admin e do vendedor, cria subconta Asaas, zona de frete e cupom,
cadastra um cliente, compra com PIX, confirma pelo webhook, o vendedor envia, o cliente confirma e o ganho do vendedor é gerado.

```bash
node scripts/asaas-mock.mjs &
ASAAS_BASE_URL=http://localhost:4010/v3 ASAAS_API_KEY=mock ASAAS_ENV=sandbox ASAAS_WEBHOOK_TOKEN=mocktoken CRON_SECRET=cronteste PORT=3100 npm start &
python3 e2e/fluxo_v2.py
```

`e2e/fluxo_integracoes.py` testa frete por API, ERP (OAuth, estoque, importação e envio do pedido), upload em massa, login com Google e a fila de e-mails,
com o simulador `scripts/integracoes-mock.mjs` (porta 4020). Inicie o app com as URLs apontando para ele:

```bash
node scripts/integracoes-mock.mjs &
M=http://localhost:4020
SITE_URL=http://localhost:3100 MAIL_TRANSPORT=log MELHORENVIO_BASE_URL=$M/melhorenvio SUPERFRETE_BASE_URL=$M/superfrete CORREIOS_BASE_URL=$M/correios \
TINY_AUTH_URL=$M/tiny-auth/auth TINY_TOKEN_URL=$M/tiny-auth/token TINY_BASE_URL=$M/tiny \
GOOGLE_AUTH_URL=$M/google/auth GOOGLE_TOKEN_URL=$M/google/token GOOGLE_USERINFO_URL=$M/google/userinfo \
ASAAS_BASE_URL=http://localhost:4010/v3 ASAAS_API_KEY=mock ASAAS_ENV=sandbox ASAAS_WEBHOOK_TOKEN=mocktoken CRON_SECRET=cronteste PORT=3100 npm start &
python3 e2e/fluxo_integracoes.py
```

## Ainda não implementado

- Planos de assinatura pagos e programa de afiliados no checkout (as telas de cadastro existem).
- Geração de etiqueta de envio pelas transportadoras (hoje o vendedor informa o código de rastreio).
