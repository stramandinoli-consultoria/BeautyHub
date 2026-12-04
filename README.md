# BeautyHub: marketplace Hair Brasil Shop

Recriação do marketplace B2B2C da Hair Brasil Shop (cosméticos, estética e beleza) em **Next.js 16 + PostgreSQL (Prisma 7)**.
Três áreas no mesmo projeto:

| Área | Rotas | O que faz |
|---|---|---|
| Loja | `/`, `/<categoria>`, `/<produto>-<id>`, `/produtos`, `/perfil/<loja>`, `/lojas`, `/marcas`, `/blog`, `/carrinho`, `/checkout`, páginas institucionais | Vitrine com várias lojas, busca e filtros, carrinho dividido por loja, checkout |
| Cliente | `/pedidos`, `/mensagens`, `/carteira`, `/lista-desejos`, `/configuracoes/editar-perfil` | Pedidos, confirmação de recebimento, reembolso, chat com a loja, saque |
| Lojista | `/comece-a-vender`, `/dashboard/...` | Cadastro de loja, produtos com variações e imagens, vendas e rastreio, cupons, zonas de frete, reembolsos |
| Admin | `/admin/...` | Pedidos, aprovação de lojas e produtos, categorias, marcas, campos, usuários e planos, saques e saldos, conteúdo, moderação, SAC, configurações (comissão, frete) |

As URLs da loja seguem o site atual (`/cabelos`, `/quem-somos`, `/nome-do-produto-1979`) para não perder SEO na migração.

## Rodar localmente

```bash
cp .env.example .env          # ajuste DATABASE_URL e SESSION_SECRET
npm install
npx prisma migrate dev        # cria as tabelas
npx prisma db seed            # dados de exemplo
npm run dev                   # http://localhost:3000
```

Contas de exemplo criadas pelo seed (só para desenvolvimento; troque antes de publicar):

| Perfil | E-mail | Senha |
|---|---|---|
| Admin | admin@beautyhub.test | admin12345 (ou `SEED_ADMIN_PASSWORD`) |
| Lojista | loja1@beautyhub.test | loja12345 |
| Cliente | cliente@beautyhub.test | cliente12345 |

## Teste de ponta a ponta

`e2e/fluxo_compra.py` (Playwright para Python) percorre: compra do cliente, pagamento confirmado pelo admin, envio com rastreio pelo lojista, confirmação de recebimento, saldo e saque, cadastro de produto, cadastro e aprovação de nova loja, e as proteções de acesso.

```bash
npm run build && npm start &
pip install playwright && playwright install chromium
python3 e2e/fluxo_compra.py   # use um banco recém-semeado
```

## Fluxo do dinheiro

1. O pedido é criado como "aguardando pagamento"; cada item guarda a comissão vigente e quanto o lojista recebe.
2. Pagamento confirmado (hoje manualmente no admin; depois pelo webhook do gateway) libera os itens para o lojista.
3. O lojista envia e informa o rastreio. Quando o cliente confirma o recebimento (ou o admin conclui o item), o valor entra no saldo do lojista.
4. O lojista pede saque (PIX); o admin paga e marca como pago, ou recusa e o valor volta ao saldo.

## Ainda não incluído (próximas etapas)

- Gateway de pagamento real (Pagar.me, Asaas ou Mercado Pago) com split e webhooks.
- Cálculo de frete por API (Correios, Melhor Envio, SuperFrete) e uso das zonas de frete do lojista no carrinho.
- Aplicação de cupons no checkout, programa de afiliados, planos pagos com cobrança, produtos digitais e cotações.
- E-mails transacionais (SMTP), recuperação de senha, login social.
- Integrações de ERP (Tiny, Bling), armazenamento de imagens em S3, importação dos dados do site atual.
