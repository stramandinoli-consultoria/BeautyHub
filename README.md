# BeautyHub

Marketplace B2B2C de beleza em **Next.js 16 + PostgreSQL (Prisma 7)**, construído sobre **a mesma estrutura de banco do sistema atual**:
108 tabelas e os mesmos campos (só a tabela de sessões do PHP ficou de fora). Assim, um backup do site atual pode ser importado direto,
e as telas leem e gravam os mesmos dados (preços em centavos, textos multilíngues serializados, status dos pedidos, etc.).

| Área | Rotas |
|---|---|
| Loja | `/`, `/<categoria>/<subcategoria>`, `/<slug-do-produto>`, `/<página>`, `/produtos`, `/perfil/<loja>`, `/lojas`, `/marcas`, `/blog`, `/contato`, `/central-de-ajuda`, `/comece-a-vender` |
| Compra | `/carrinho`, `/checkout`, `/pedido/<nº>/pagamento` (PIX com QR Code, boleto, cartão, transferência, pagamento na entrega) |
| Cliente | `/pedidos`, `/reembolsos`, `/orcamentos`, `/downloads`, `/lista-desejos`, `/mensagens`, `/chamados`, `/configuracoes` |
| Vendedor | `/dashboard`: produtos com variações e imagens, vendas e rastreio, reembolsos, orçamentos, cupons, zonas/métodos/classes/prazos de envio, conta Asaas, saldo e saques, ERP, chaves de API |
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

## Teste de ponta a ponta

`e2e/fluxo_v2.py` (Playwright): abre todas as telas do admin e do vendedor, cria subconta Asaas, zona de frete e cupom,
cadastra um cliente, compra com PIX, confirma pelo webhook, o vendedor envia, o cliente confirma e o ganho do vendedor é gerado.

```bash
node scripts/asaas-mock.mjs &
ASAAS_BASE_URL=http://localhost:4010/v3 ASAAS_API_KEY=mock ASAAS_ENV=sandbox ASAAS_WEBHOOK_TOKEN=mocktoken CRON_SECRET=cronteste PORT=3100 npm start &
python3 e2e/fluxo_v2.py
```

## Ainda não implementado

- Cálculo de frete por API (Correios, SuperFrete, Melhor Envio): hoje o frete vem das zonas de envio do vendedor; vendedor sem zona aparece como "frete a combinar".
- Integrações de ERP (Tiny/Bling), envio real de e-mails (a fila `email_queue` é preenchida), login social, upload em massa por planilha, planos de assinatura pagos e programa de afiliados no checkout (as telas de cadastro existem).
