"""
Teste das integrações (frete por API, ERP Tiny, upload em massa, login social e fila de e-mails),
usando os simuladores scripts/asaas-mock.mjs (4010) e scripts/integracoes-mock.mjs (4020). Veja o README, seção "Testes".
Uso: python3 e2e/fluxo_integracoes.py [pasta_de_prints]
"""
import json, os, re, sys, tempfile, urllib.request
sys.path.insert(0, os.path.dirname(__file__))
from fluxo_v2 import BASE, SELLER, PRODUCT_SLUG, STATE_SP, sql, shot, login, webhook
from playwright.sync_api import sync_playwright

MOCK = "http://localhost:4020"


def mock_log():
    return json.loads(urllib.request.urlopen(MOCK + "/__log").read())


def ok_msg(page, testid):
    page.wait_for_selector(f"[data-testid={testid}] .text-green-700, [data-testid={testid}] .text-red-600, [data-testid={testid}] [role=status]", timeout=20000)
    return page.inner_text(f"[data-testid={testid}]")


def main():
    pid = sql(f"select id from products where slug='{PRODUCT_SLUG}'")
    old_sku = sql(f"select coalesce(sku,'') from products where id={pid}")
    sql(f"update products set sku='SKU-ERP-1', stock=50, weight=0.4, width=12, height=8, depth=18 where id={pid}")
    sql("delete from shipping_integrations where user_id=45; delete from erp_settings where user_id=45")
    g_old = sql("select coalesce(google_client_id,'') || '|' || coalesce(google_client_secret,'') from general_settings order by id limit 1")
    sql("update general_settings set google_client_id='gid-teste', google_client_secret='gsecret-teste'")
    try:
        with sync_playwright() as pw:
            exe = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"
            b = pw.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
            ctx = b.new_context(viewport={"width": 1280, "height": 900})
            page = ctx.new_page()

            # 1) Vendedor configura frete por API
            login(page, *SELLER)
            page.goto(BASE + "/dashboard/frete")
            f = "[data-testid=frete-form] "
            page.fill(f + "input[name=zip_code]", "01310-100")
            page.fill(f + "input[name=melhorenvio_token]", "token-me-teste")
            page.fill(f + "input[name=superfrete_token]", "token-sf-teste")
            for k, v in {"correios_usuario": "12345678000199", "correios_codigo_acesso": "codigo-teste", "correios_cartao": "0067599079", "correios_contrato": "9912208555", "correios_dr": "20"}.items():
                page.fill(f + f"input[name={k}]", v)
            page.click(f + "button")
            print("frete:", ok_msg(page, "frete-form").split("\n")[-1])
            assert sql("select count(*) from shipping_integrations where user_id=45") == "3", "integrações não salvas"
            shot(page, "40-frete-integracoes")

            # 2) ERP Tiny: OAuth, sincroniza estoque, importa produtos
            page.goto(BASE + "/dashboard/erp")
            page.select_option("[data-testid=erp-form] select[name=erp]", "tiny")
            page.fill("[data-testid=erp-form] input[name=client_id]", "cid-teste")
            page.fill("[data-testid=erp-form] input[name=client_secret]", "csecret-teste")
            page.click("[data-testid=erp-form] button")
            page.wait_for_selector("a:has-text('Conectar')")
            page.click("a:has-text('Conectar')")
            page.wait_for_url("**/dashboard/erp?ok=1")
            assert sql("select refresh_token from erp_settings where user_id=45") == "rt-tiny-auth"
            page.click("button:has-text('Sincronizar estoque agora')")
            page.wait_for_selector("text=Estoque sincronizado")
            assert sql(f"select stock from products where id={pid}") == "37", "estoque não sincronizado"
            cat = page.eval_on_selector("select[name=category_id]", "s => s.options[1].value")
            page.select_option("select[name=category_id]", cat)
            page.click("button:has-text('Importar produtos do ERP')")
            page.wait_for_selector("text=importados como rascunho")
            assert sql("select count(*) from products where user_id=45 and sku='SKU-ERP-NOVO' and is_draft") == "1", "importação do ERP falhou"
            shot(page, "41-erp")

            # 3) Upload em massa por CSV (cria um, atualiza outro pelo SKU)
            tpl = page.request.get(BASE + "/api/produtos/csv?modelo=1")
            assert tpl.ok and "title;sku;category_id" in tpl.text(), "modelo CSV inválido"
            csv = "title;sku;category_id;price;price_discounted;stock;tags;image_url\n" \
                  f"Kit Teste CSV;SKU-CSV-1;{cat};99,90;89,90;12;kit|teste;https://exemplo.test/a.jpg\n" \
                  ";SKU-ERP-1;;;;45;;\n" \
                  "Sem categoria;;;10,00;;1;;\n"
            path = os.path.join(tempfile.mkdtemp(), "produtos.csv")
            open(path, "w", encoding="utf-8").write(csv)
            page.goto(BASE + "/dashboard/produtos/upload-em-massa")
            page.set_input_files("[data-testid=bulk-form] input[name=file]", path)
            page.click("[data-testid=bulk-form] button")
            page.wait_for_selector("text=1 produtos criados, 1 atualizados")
            print("upload:", page.inner_text("[data-testid=bulk-form]").split("\n")[0][:160])
            assert sql("select price_discounted from products where user_id=45 and sku='SKU-CSV-1'") == "8990"
            assert sql(f"select stock from products where id={pid}") == "45"
            exp = page.request.get(BASE + "/api/produtos/csv")
            assert "SKU-CSV-1" in exp.text(), "exportação CSV sem o produto novo"
            shot(page, "42-upload-massa")
            ctx.clear_cookies()

            # 4) Cliente entra com Google e compra com frete cotado por API
            page.goto(BASE + "/conecte-se")
            page.click("a:has-text('Entrar com Google')")
            page.wait_for_load_state("networkidle")
            uid = sql("select id from users where google_id='g-1001'")
            assert uid, "usuário do Google não criado"
            page.goto(BASE + f"/{PRODUCT_SLUG}")
            page.click("[data-testid=add-to-cart] button")
            page.wait_for_url("**/carrinho")
            page.goto(BASE + "/checkout")
            if page.locator("[data-testid=address-form] input[name=first_name]").is_visible():
                a = "[data-testid=address-form] "
                for k, v in {"first_name": "Cliente", "last_name": "Google", "phone_number": "11999990000", "zip_code": "20040-020", "city": "Rio de Janeiro",
                             "neighborhood": "Centro", "address": "Rua da Assembleia", "number": "10"}.items():
                    page.fill(a + f"input[name={k}]", v)
                page.select_option(a + "select[name=state_id]", STATE_SP)
                page.click(a + "button")
                page.wait_for_url("**/checkout?endereco=*")
            main_txt = page.inner_text("main")
            for name in ["Correios PAC (até 7 dias úteis)", "SuperFrete" if False else "Mini Envios", "Correios SEDEX (até 2 dias úteis)"]:
                assert name in main_txt, f"cotação '{name}' não apareceu"
            assert "Jadlog" not in main_txt, "serviço com erro não deveria aparecer"
            shot(page, "43-checkout-frete-api")
            page.check("input[value='superfrete:17']")
            page.click("button:has-text('Atualizar')")
            page.wait_for_load_state("networkidle")
            page.fill("[data-testid=place-order] input[name=cpf]", "52998224725")
            page.check("[data-testid=place-order] input[value=asaas_pix]")
            page.click("[data-testid=place-order] button")
            page.wait_for_url("**/pagamento**")
            number = re.search(r"/pedido/(\d+)/pagamento", page.url).group(1)
            oid = sql(f"select id from orders where order_number={number}")
            ship = sql(f"select shipping_method || '|' || seller_shipping_cost from order_products where order_id={oid} limit 1")
            print("frete escolhido:", ship)
            assert ship.startswith("Mini Envios") and ship.endswith("|1210"), "frete da API não gravado no pedido"
            pay_id = sql(f"select payment_id from asaas_payments where order_id={oid}")
            webhook("PAYMENT_RECEIVED", pay_id)
            assert sql(f"select payment_status from orders where id={oid}") == "payment_received"
            calls = [c["path"] for c in mock_log()]
            assert "/tiny/pedidos" in calls, "pedido não enviado ao ERP"
            pedido = [c for c in mock_log() if c["path"] == "/tiny/pedidos"][-1]["body"]
            print("ERP recebeu:", json.dumps(pedido, ensure_ascii=False)[:200])
            assert pedido["valorFrete"] == 12.1 and pedido["ecommerce"]["numeroPedidoEcommerce"] == number

            # 5) Fila de e-mails processada pelo cron
            queued = int(sql("select count(*) from email_queue"))
            req = urllib.request.Request(BASE + "/api/asaas/repasses", headers={"Authorization": "Bearer cronteste"}, method="POST")
            res = json.loads(urllib.request.urlopen(req).read())
            print("cron:", res, "| e-mails na fila antes:", queued)
            assert res["emails"]["sent"] > 0, "nenhum e-mail enviado"
            b.close()
    finally:
        sql(f"update products set sku={'NULL' if not old_sku else repr(old_sku)} where id={pid}")
        gid, gsec = g_old.split("|", 1)
        sql(f"update general_settings set google_client_id={repr(gid) if gid else 'NULL'}, google_client_secret={repr(gsec) if gsec else 'NULL'}")
    print("OK: integrações")


if __name__ == "__main__":
    main()
