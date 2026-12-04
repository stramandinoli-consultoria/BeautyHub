import os
import re, sys
from playwright.sync_api import sync_playwright, expect

B = os.environ.get("BASE_URL", "http://localhost:3000")
import os
SHOTS = os.environ.get("SHOTS_DIR", "e2e/telas/")
os.makedirs(SHOTS, exist_ok=True)

def login(page, email, pw, next_="/"):
    page.goto(f"{B}/conecte-se?next={next_}")
    page.fill("input[name=email]", email); page.fill("input[name=password]", pw)
    page.click("button:has-text('Entrar')"); page.wait_for_load_state("networkidle")

def logout(ctx):
    ctx.clear_cookies()

with sync_playwright() as p:
    br = p.chromium.launch(executable_path=os.environ.get("CHROME_PATH") or None)
    ctx = br.new_context(viewport={"width": 1366, "height": 900})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    page.goto(B + "/"); page.screenshot(path=SHOTS + "01-home.png", full_page=True)
    page.goto(B + "/cabelos"); page.screenshot(path=SHOTS + "02-categoria.png")
    page.goto(B + "/shampoo-hidratacao-profunda-300ml-1"); page.screenshot(path=SHOTS + "03-produto.png", full_page=True)

    # 1) Cliente compra
    login(page, "cliente@beautyhub.test", "cliente12345", "/shampoo-hidratacao-profunda-300ml-1")
    page.click("button:has-text('Adicionar ao carrinho')"); page.wait_for_url("**/carrinho")
    expect(page.locator("text=Shampoo Hidratação Profunda")).to_be_visible()
    page.goto(B + "/secador-profissional-2200w-18"); page.click("button:has-text('Adicionar ao carrinho')"); page.wait_for_url("**/carrinho")
    page.screenshot(path=SHOTS + "04-carrinho.png", full_page=True)
    page.click("text=Finalizar compra")
    for n, v in [("zipCode", "01001-000"), ("street", "Praça da Sé"), ("number", "100"), ("neighborhood", "Sé"), ("city", "São Paulo")]:
        page.fill(f"input[name={n}]", v)
    page.select_option("select[name=uf]", "SP")
    page.screenshot(path=SHOTS + "05-checkout.png", full_page=True)
    page.click("button:has-text('Confirmar pedido')"); page.wait_for_url(re.compile(r".*/pedidos/\d+.*"))
    order_no = re.search(r"/pedidos/(\d+)", page.url).group(1)
    expect(page.locator("text=Pedido criado")).to_be_visible()
    print("pedido", order_no)

    # 2) Admin confirma pagamento
    logout(ctx); login(page, "admin@beautyhub.test", "admin12345", "/admin")
    page.screenshot(path=SHOTS + "06-admin-home.png", full_page=True)
    page.goto(B + "/admin/pedidos"); page.click(f"tr:has-text('#{order_no}') >> text=Detalhes")
    page.click("button:has-text('Pagamento recebido')"); page.wait_for_load_state("networkidle")
    expect(page.locator("text=Pagamento Pago")).to_be_visible()
    page.screenshot(path=SHOTS + "07-admin-pedido.png", full_page=True)
    page.goto(B + "/admin/produtos"); page.screenshot(path=SHOTS + "08-admin-produtos.png")

    # 3) Lojista envia
    logout(ctx); login(page, "loja1@beautyhub.test", "loja12345", "/dashboard/vendas")
    row = page.locator("tr", has_text=f"#{order_no}").first
    row.locator("select[name=status]").select_option("SHIPPED")
    row.locator("input[name=trackingCode]").fill("BR123456789")
    row.locator("button:has-text('Salvar')").click(); page.wait_for_load_state("networkidle")
    expect(page.locator("tr", has_text=f"#{order_no}").first.locator("text=Enviado")).to_be_visible()
    page.screenshot(path=SHOTS + "09-lojista-vendas.png", full_page=True)

    # 4) Cliente confirma recebimento -> saldo do lojista
    logout(ctx); login(page, "cliente@beautyhub.test", "cliente12345", f"/pedidos/{order_no}")
    page.click("button:has-text('Confirmar recebimento')"); page.wait_for_load_state("networkidle")
    expect(page.locator("td", has_text="Concluído").first).to_be_visible()

    # 5) Lojista vê saldo e pede saque
    logout(ctx); login(page, "loja1@beautyhub.test", "loja12345", "/carteira")
    bal = page.locator("text=Saldo disponível").locator("..").inner_text(); print("saldo", bal.replace("\n", " "))
    page.fill("input[name=details]", "chave-pix-teste"); page.fill("input[name=amount]", "10")
    page.click("button:has-text('Solicitar saque')"); expect(page.locator("text=Pedido de saque enviado")).to_be_visible()

    # 6) Lojista cadastra produto -> pendente
    page.goto(B + "/dashboard/adicionar-produto"); page.screenshot(path=SHOTS + "10-lojista-adicionar-produto.png", full_page=True)
    page.select_option("select[name=categoryId]", label="Cabelos › Shampoo")
    page.fill("input[name=title]", "Shampoo Teste Automatizado 250ml")
    page.fill("input[name=price]", "59,90"); page.fill("input[name=stock]", "7")
    page.fill("textarea[name=variations]", "Tamanho: 250ml, 500ml\nCor: Rosa=#ff69b4")
    page.set_input_files("input[name=images]", os.path.join(os.path.dirname(__file__), "img.png"))
    page.check("input[type=checkbox][required]")
    page.click("button:has-text('Enviar produto')"); page.wait_for_url("**/dashboard/produtos**")
    expect(page.locator("tr", has_text="Shampoo Teste Automatizado").locator("text=Pendente")).to_be_visible()
    page.screenshot(path=SHOTS + "11-lojista-produtos.png", full_page=True)

    # 7) Novo lojista se cadastra
    logout(ctx); page.goto(B + "/comece-a-vender")
    for n, v in [("firstName", "Nova"), ("lastName", "Lojista"), ("email", "nova@beautyhub.test"), ("password", "senha12345"), ("confirm", "senha12345"),
                 ("taxId", "12345678000199"), ("shopName", "Nova Loja Teste"), ("phone", "11999999999"), ("city", "Campinas"), ("zipCode", "13000-000")]:
        page.fill(f"[name={n}]", v)
    page.select_option("select[name=uf]", "SP"); page.check("input[name=terms]")
    page.click("button:has-text('Enviar cadastro')"); page.wait_for_load_state("networkidle")
    expect(page.locator("text=em análise")).to_be_visible()

    # 8) Admin aprova loja, produto e saque
    logout(ctx); login(page, "admin@beautyhub.test", "admin12345", "/admin/lojas")
    page.screenshot(path=SHOTS + "12-admin-solicitacoes-loja.png", full_page=True)
    page.locator("tr", has_text="Nova Loja Teste").locator("button:has-text('Aprovar')").click(); page.wait_for_load_state("networkidle")
    page.goto(B + "/admin/produtos?list=pending")
    page.locator("tr", has_text="Shampoo Teste Automatizado").locator("button:has-text('Aprovar')").click(); page.wait_for_load_state("networkidle")
    page.goto(B + "/admin/saques"); page.locator("tr", has_text="chave-pix-teste").locator("button:has-text('Pago')").click(); page.wait_for_load_state("networkidle")
    expect(page.locator("tr", has_text="chave-pix-teste").locator("text=APPROVED")).to_be_visible()
    page.goto(B + "/admin/configuracoes"); page.screenshot(path=SHOTS + "13-admin-configuracoes.png", full_page=True)

    # 9) Produto aprovado aparece na loja; nova loja pode acessar painel
    page.goto(B + "/produtos?q=Teste+Automatizado"); expect(page.locator("text=Shampoo Teste Automatizado")).to_be_visible()
    page.click("text=Shampoo Teste Automatizado"); expect(page.locator("text=500ml")).to_be_visible()
    logout(ctx); login(page, "nova@beautyhub.test", "senha12345", "/dashboard")
    expect(page.locator("text=Painel do Lojista · Nova Loja Teste")).to_be_visible()

    # 10) Proteções
    page.goto(B + "/admin"); assert "/admin" not in page.url, "lojista acessou admin!"
    logout(ctx); page.goto(B + "/dashboard"); assert "conecte-se" in page.url

    print("ERROS JS:", errors)
    br.close()
    print("OK")
