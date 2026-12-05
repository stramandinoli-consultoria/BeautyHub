"""
Testa as telas de configuração do admin (Preferências da Home e demais): abre todas as abas,
salva valores e confere no banco, inclusive os campos serializados (redes sociais) e o editor de texto.
Pré-requisitos: os mesmos do fluxo_v2.py. Uso: python3 e2e/admin_config.py [pasta_de_prints]
"""
import os, re, sys
sys.path.insert(0, os.path.dirname(__file__))
from fluxo_v2 import BASE, ADMIN, login, sql, shot
from playwright.sync_api import sync_playwright

errors = []


def ok(cond, msg):
    print(("OK  " if cond else "FALHA ") + msg)
    if not cond:
        errors.append(msg)


def save(page):
    page.click("[data-testid=config-form] button[type=submit], [data-testid=config-form] button:has-text('Salvar alterações')")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(500)


with sync_playwright() as p:
    exe = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"
    browser = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
    page = browser.new_context(viewport={"width": 1366, "height": 900}).new_page()
    login(page, *ADMIN)

    # Todas as páginas e abas do menu abrem sem erro
    page.goto(BASE + "/admin")
    pages = sorted(set(re.findall(r'href="(/admin/config/[^"?#]+)"', page.content())))
    ok(len(pages) >= 20, f"{len(pages)} telas de configuração no menu")
    tabs_total = 0
    for url in pages:
        r = page.goto(BASE + url)
        ok(r.status < 400 and "Application error" not in page.content(), f"abre {url}")
        for t in sorted(set(re.findall(r'href="([^"]*aba=[^"]+)"', page.content()))):
            t = t.replace("&amp;", "&")
            r = page.goto(BASE + t if t.startswith("/") else BASE + url + t)
            tabs_total += 1
            if r.status >= 400 or "Application error" in page.content():
                ok(False, f"abre aba {t}")
    print("abas visitadas:", tabs_total)

    # Preferências da Home: aba principal com editor de texto
    page.goto(BASE + "/admin/config/preferencias-home")
    shot(page, "c01-preferencias-home") if len(sys.argv) > 1 else None
    page.fill("input[name=application_name]", "BeautyHub Teste")
    page.fill("input[name=site_title]", "Título Teste E2E")
    page.fill("input[name=copyright]", "Copyright 2026 BeautyHub")
    ed = page.locator("[contenteditable=true]").first
    ed.click(); page.keyboard.press("Control+A"); page.keyboard.type("Texto do rodapé E2E"); page.wait_for_timeout(300)
    page.keyboard.press("Control+A"); page.keyboard.press("Control+B")
    save(page)
    ok(sql("select application_name from general_settings order by id limit 1") == "BeautyHub Teste", "salva Nome da Aplicação")
    ok(sql("select site_title from settings where lang_id=2") == "Título Teste E2E", "salva Título do site")
    about = sql("select about_footer from settings where lang_id=2")
    ok("Texto do rodapé E2E" in about and ("<b>" in about or "<strong>" in about), f"editor salva HTML formatado ({about[:60]})")
    page.goto(BASE + "/admin/config/preferencias-home")
    ok(page.input_value("input[name=site_title]") == "Título Teste E2E", "valor volta preenchido")

    # Redes sociais (serializado PHP)
    page.goto(BASE + "/admin/config/preferencias-home?aba=redes")
    page.fill("input[name=instagram_url]", "https://instagram.com/teste_e2e")
    save(page)
    ok("instagram.com/teste_e2e" in sql("select social_media_data from settings where lang_id=2"), "salva Instagram no campo serializado")
    page.goto(BASE + "/")
    ok("instagram.com/teste_e2e" in page.content(), "Instagram aparece no rodapé da loja")
    ok("Título Teste E2E" in page.title(), "título do site na loja")

    # Códigos de rodapé
    page.goto(BASE + "/admin/config/preferencias-home?aba=rodape")
    page.fill("textarea[name=custom_footer_codes]", "<script>window.__e2e_rodape=1</script>")
    save(page)
    page.goto(BASE + "/")
    ok(page.evaluate("window.__e2e_rodape") == 1, "código de rodapé executa na loja")

    # Modo de manutenção
    page.goto(BASE + "/admin/config/preferencias-home?aba=manutencao")
    page.fill("input[name=maintenance_mode_title]", "Voltamos já")
    page.check("input[name=maintenance_mode_status][value='1']")
    save(page)
    ok(sql("select maintenance_mode_status from general_settings order by id limit 1") == "t", "liga manutenção")
    page.goto(BASE + "/")
    ok(page.locator("[data-testid=manutencao]").count() == 0, "admin continua vendo a loja")
    anon = browser.new_context().new_page()
    anon.goto(BASE + "/")
    ok("Voltamos já" in anon.content(), "visitante vê a página de manutenção")
    page.goto(BASE + "/admin/config/preferencias-home?aba=manutencao")
    page.check("input[name=maintenance_mode_status][value='0']")
    save(page)
    anon.goto(BASE + "/")
    ok("Voltamos já" not in anon.content(), "desliga manutenção")

    # Preferências de e-mail (serializado) e Preferências Gerais
    page.goto(BASE + "/admin/config/email?aba=opcoes")
    if page.locator("input[name=new_order]").count():
        page.check("input[name=new_order][value='0']") if page.locator("input[name=new_order][value='0']").count() else page.uncheck("input[name=new_order]")
        save(page)
        ok('"new_order";i:0' in sql("select email_options from general_settings order by id limit 1"), "salva opção de e-mail serializada")
    page.goto(BASE + "/admin/config/preferencias-gerais?aba=geral")
    shot(page, "c02-preferencias-gerais") if len(sys.argv) > 1 else None

    # Limpa o código de teste
    page.goto(BASE + "/admin/config/preferencias-home?aba=rodape")
    page.fill("textarea[name=custom_footer_codes]", "")
    save(page)
    browser.close()

print("\nFALHAS:", errors if errors else "nenhuma")
sys.exit(1 if errors else 0)
