"""
Teste de ponta a ponta do BeautyHub v2 (banco importado com --anonimizar + simulador do Asaas).

Pré-requisitos (veja o README):
  node scripts/asaas-mock.mjs
  npx tsx scripts/contas-de-teste.ts 1:teste1234 45:teste1234
  ASAAS_BASE_URL=http://localhost:4010/v3 ASAAS_API_KEY=mock ASAAS_ENV=sandbox ASAAS_WEBHOOK_TOKEN=mocktoken CRON_SECRET=cronteste PORT=3100 npx next start

Uso: python3 e2e/fluxo_v2.py [pasta_de_prints]
"""
import json, os, re, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://localhost:3100")
SHOTS = sys.argv[1] if len(sys.argv) > 1 else None
ADMIN = ("usuario1@exemplo.test", "teste1234")
SELLER = ("usuario45@exemplo.test", "teste1234")
PRODUCT_SLUG = os.environ.get("PRODUCT_SLUG", "tonalizante-ckamura-color-intense-conhaque-banho-de-brilho-100g-1969")
STATE_SP = "431"
errors = []


def sql(q):
    url = os.environ.get("DATABASE_URL", "postgresql://beauty:beauty@localhost:5432/hbs").split("?")[0]
    return subprocess.check_output(["psql", url, "-At", "-c", q], text=True).strip()


def shot(page, name):
    if SHOTS:
        os.makedirs(SHOTS, exist_ok=True)
        page.screenshot(path=f"{SHOTS}/{name}.png", full_page=True)


def check(page, url, name=None):
    r = page.goto(BASE + url)
    status = r.status if r else 0
    body = page.content()
    if status >= 500 or "Application error" in body or "Unhandled Runtime Error" in body:
        errors.append(f"{url} -> {status}")
        print("ERRO", url, status)
    if name:
        shot(page, name)
    return status


def login(page, email, pw):
    page.goto(BASE + "/conecte-se")
    page.fill("[data-testid=login-form] input[name=email]", email)
    page.fill("[data-testid=login-form] input[name=password]", pw)
    page.click("[data-testid=login-form] button")
    page.wait_for_load_state("networkidle")


def webhook(event, payment_id):
    req = urllib.request.Request(BASE + "/api/asaas/webhook", data=json.dumps({"event": event, "payment": {"id": payment_id}}).encode(),
                                 headers={"Content-Type": "application/json", "asaas-access-token": "mocktoken"}, method="POST")
    return json.loads(urllib.request.urlopen(req).read())


def submit_crud(page):
    page.click("[data-testid=crud-form] button")
    page.wait_for_load_state("networkidle")


def main():
    with sync_playwright() as p:
        exe = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"
        browser = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
        ctx = browser.new_context(viewport={"width": 1366, "height": 900})
        page = ctx.new_page()

        # 1) Loja pública
        for url, name in [("/", "01-home"), ("/produtos?search=shampoo", "02-busca"), ("/cabelos", "03-categoria"), (f"/{PRODUCT_SLUG}", "04-produto"),
                          ("/lojas", None), ("/marcas", None), ("/blog", None), ("/contato", None), ("/central-de-ajuda", None), ("/quem-somos", None),
                          ("/perfil/ckamura-store", None), ("/comece-a-vender", None)]:
            check(page, url, name)

        # 2) Admin: todas as telas do menu, a tela de criar e a primeira de editar
        login(page, *ADMIN)
        check(page, "/admin", "10-admin")
        links = sorted(set(re.findall(r'href="(/admin[^"#]*)"', page.content())))
        for l in links:
            l = l.replace("&amp;", "&")
            check(page, l)
            if l.startswith("/admin/t/"):
                if page.locator("a:has-text('+ Adicionar')").count():
                    check(page, l + "/novo")
                    page.goto(BASE + l)
                first = page.locator("[data-testid=crud-table] a:has-text('Editar'), [data-testid=crud-table] a:has-text('Detalhes')").first
                if first.count():
                    check(page, first.get_attribute("href"))
        check(page, "/admin/t/gateways", "11-admin-gateways")
        check(page, "/admin/produtos?lista=pendentes", "12-admin-produtos")
        check(page, "/admin/config/preferencias-home", "13-admin-config")
        pid_admin = sql("select id from products where not is_deleted order by id limit 1")
        check(page, f"/admin/produtos/{pid_admin}")
        check(page, "/admin/categorias/novo")
        print("Telas do admin visitadas:", len(links))
        ctx.clear_cookies()

        # 3) Vendedor: carteira Asaas (subconta), zona de envio, cupom
        login(page, *SELLER)
        check(page, "/dashboard", "20-vendedor")
        sql("delete from asaas_accounts where user_id=45")
        page.goto(BASE + "/dashboard/asaas")
        page.fill("[data-testid=asaas-create] input[name=cpfCnpj]", "12345678000190")
        page.fill("[data-testid=asaas-create] input[name=name]", "Loja Teste Ltda")
        page.fill("[data-testid=asaas-create] input[name=email]", "loja@exemplo.test")
        page.click("[data-testid=asaas-create] button")
        page.wait_for_selector("[data-testid=asaas-wallet]")
        shot(page, "21-vendedor-asaas")
        sql("delete from shipping_zone_methods where user_id=45; delete from shipping_zone_locations where user_id=45; "
            "delete from shipping_zones where user_id=45; delete from coupons where coupon_code='TESTE10'")
        page.goto(BASE + "/dashboard/t/zonas-envio/novo")
        page.fill("input[name=name_array__name]", "Sudeste")
        page.fill("[name=estimated_delivery]", "3 a 5 dias úteis")
        submit_crud(page)
        zone = sql("select id from shipping_zones where user_id=45 order by id desc limit 1")
        assert zone, "zona não criada"
        page.goto(BASE + "/dashboard/t/locais-zona/novo")
        page.fill("input[name=zone_id]", zone)
        page.fill("input[name=state_id]", STATE_SP)
        submit_crud(page)
        page.goto(BASE + "/dashboard/t/metodos-envio/novo")
        page.fill("input[name=zone_id]", zone)
        page.fill("input[name=name_array__name]", "Entrega padrão")
        page.fill("[name=method_type]", "flat_rate")
        page.fill("input[name=flat_rate_cost]", "15,00")
        page.check("input[name=status]")
        submit_crud(page)
        page.goto(BASE + "/dashboard/t/cupons/novo")
        page.fill("input[name=coupon_code]", "TESTE10")
        page.fill("input[name=discount_rate]", "10")
        page.fill("input[name=coupon_count]", "100")
        page.fill("input[name=minimum_order_amount]", "1,00")
        submit_crud(page)
        assert sql("select count(*) from coupons where coupon_code='TESTE10' and seller_id=45") == "1", "cupom não criado"
        check(page, "/dashboard/t/metodos-envio", "22-vendedor-frete")
        for u in ["/dashboard/produtos", "/dashboard/produtos/novo", "/dashboard/vendas", "/dashboard/loja", "/dashboard/saques", "/dashboard/reembolsos",
                  "/dashboard/orcamentos", "/dashboard/t/ganhos", "/dashboard/t/comentarios", "/dashboard/t/avaliacoes", "/dashboard/t/chaves-api",
                  "/dashboard/erp", "/dashboard/frete", "/dashboard/produtos/upload-em-massa", "/dashboard/t/prazos-entrega", "/dashboard/t/classes-envio", "/dashboard/t/saques", "/dashboard/t/pagamentos-destaque"]:
            check(page, u)
        pid = sql("select id from products where user_id=45 and status and not is_deleted order by id limit 1")
        check(page, f"/dashboard/produtos/{pid}", "23-vendedor-produto")
        ctx.clear_cookies()

        # 4) Cliente: cadastro, carrinho, checkout PIX com cupom e frete da zona
        stamp = str(int(time.time()))
        page.goto(BASE + "/registro")
        f = "[data-testid=register-form] "
        page.fill(f + "input[name=username]", f"cliente{stamp}")
        page.fill(f + "input[name=email]", f"cliente{stamp}@exemplo.test")
        page.fill(f + "input[name=password]", "senha1234")
        page.fill(f + "input[name=confirm_password]", "senha1234")
        page.check(f + "input[name=terms]")
        page.click(f + "button")
        page.wait_for_load_state("networkidle")
        page.goto(BASE + f"/{PRODUCT_SLUG}")
        page.click("[data-testid=add-to-cart] button")
        page.wait_for_url("**/carrinho")
        shot(page, "30-carrinho")
        page.goto(BASE + "/checkout")
        a = "[data-testid=address-form] "
        for k, v in {"first_name": "Cliente", "last_name": "Teste", "phone_number": "11999990000", "zip_code": "01001000", "city": "São Paulo",
                     "neighborhood": "Sé", "address": "Praça da Sé", "number": "1"}.items():
            page.fill(a + f"input[name={k}]", v)
        page.select_option(a + "select[name=state_id]", STATE_SP)
        page.click(a + "button")
        page.wait_for_url("**/checkout?endereco=*")
        page.fill("input[name=cupom]", "TESTE10")
        page.click("button:has-text('Atualizar')")
        page.wait_for_load_state("networkidle")
        assert "Cupom TESTE10 aplicado" in page.inner_text("main"), "cupom não aplicado: " + page.url + " " + " | ".join(l for l in page.inner_text("main").split("\n") if "upom" in l or "R$" in l)
        assert "Entrega padrão" in page.inner_text("main"), "frete da zona não apareceu"
        shot(page, "31-checkout")
        page.fill("[data-testid=place-order] input[name=cpf]", "52998224725")
        page.check("[data-testid=place-order] input[value=asaas_pix]")
        page.click("[data-testid=place-order] button")
        page.wait_for_url("**/pagamento**")
        page.wait_for_selector("[data-testid=pix-payload]")
        shot(page, "32-pagamento-pix")
        number = re.search(r"/pedido/(\d+)/pagamento", page.url).group(1)
        oid = sql(f"select id from orders where order_number={number}")
        pay_id = sql(f"select payment_id from asaas_payments where order_id={oid}")
        print("Pedido", number, "| cobrança", pay_id, "| splits", sql(f"select count(*) from asaas_order_splits where order_id={oid}"))
        print("Totais:", sql(f"select price_subtotal, price_shipping, coupon_discount, price_total from orders where id={oid}"))
        mock = json.loads(urllib.request.urlopen("http://localhost:4010/__log").read())
        charge = [c for c in mock if c["path"] == "/payments" and c["method"] == "POST"][-1]["body"]
        print("Cobrança enviada ao Asaas:", charge)
        assert charge.get("split"), "cobrança sem split"
        assert sum(s["fixedValue"] for s in charge["split"]) <= charge["value"], "split maior que a cobrança"

        # 5) Webhook do Asaas confirma o pagamento (repetido de propósito: não pode duplicar)
        print(webhook("PAYMENT_RECEIVED", pay_id))
        print(webhook("PAYMENT_RECEIVED", pay_id))
        assert sql(f"select payment_status from orders where id={oid}") == "payment_received"
        assert sql(f"select count(*) from transactions where order_id={oid} and payment_status='payment_received'") == "1"
        page.reload()
        page.wait_for_selector("[data-testid=payment-ok]")
        ctx.clear_cookies()

        # 6) Vendedor envia; cliente confirma; ganho gerado
        login(page, *SELLER)
        page.goto(BASE + f"/dashboard/vendas/{oid}")
        page.select_option("select[name=order_status]", "shipped")
        page.fill("input[name=shipping_tracking_number]", "BR123456789")
        page.click("button:has-text('Atualizar')")
        page.wait_for_load_state("networkidle")
        shot(page, "40-vendedor-venda")
        assert sql(f"select order_status from order_products where order_id={oid}") == "shipped"
        ctx.clear_cookies()
        login(page, f"cliente{stamp}@exemplo.test", "senha1234")
        page.goto(BASE + f"/pedidos/{number}")
        page.click("button:has-text('Confirmar recebimento')")
        page.wait_for_load_state("networkidle")
        shot(page, "41-cliente-pedido")
        assert sql(f"select order_status from order_products where order_id={oid}") == "completed"
        print("Ganho do vendedor (earned, commission):", sql(f"select earned_amount, commission from earnings where order_number={number}"))
        for u in ["/pedidos", "/mensagens", "/configuracoes", "/lista-desejos", "/reembolsos", "/chamados", "/chamados/novo", "/orcamentos", "/downloads"]:
            check(page, u)
        ctx.clear_cookies()

        # 7) Admin vê o pedido com o split
        login(page, *ADMIN)
        check(page, f"/admin/pedidos/{oid}", "50-admin-pedido")
        browser.close()

    req = urllib.request.Request(BASE + "/api/asaas/repasses", headers={"Authorization": "Bearer cronteste"}, method="POST")
    print("Cron de repasses:", urllib.request.urlopen(req).read().decode())
    print("ERROS:", errors if errors else "nenhum")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
