"""
Testa os botões "Selecione a imagem" do painel (como no original) e as imagens em massa do vendedor.
Pré-requisitos: os mesmos do fluxo_v2.py. Uso: python3 e2e/admin_imagens.py [pasta_de_prints]
"""
import io, json, os, sys, tempfile, zipfile
sys.path.insert(0, os.path.dirname(__file__))
from fluxo_v2 import BASE, ADMIN, SELLER, login, sql, shot
from PIL import Image
from playwright.sync_api import sync_playwright

errors = []
TMP = tempfile.mkdtemp()
PUBLIC = os.path.join(os.path.dirname(__file__), "..", "public")


def ok(cond, msg):
    print(("OK  " if cond else "FALHA ") + msg)
    if not cond:
        errors.append(msg)


def png(name, w, h, color):
    p = os.path.join(TMP, name)
    Image.new("RGB", (w, h), color).save(p)
    return p


def exists(rel):
    return bool(rel) and os.path.exists(os.path.join(PUBLIC, rel))


def submit(page):
    page.click("[data-testid=crud-form] > button")
    page.wait_for_load_state("networkidle")
    page.wait_for_timeout(400)


with sync_playwright() as p:
    exe = "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome"
    browser = p.chromium.launch(executable_path=exe if os.path.exists(exe) else None)
    page = browser.new_context(viewport={"width": 1366, "height": 900}).new_page()
    login(page, *ADMIN)

    # Banner principal: imagem de computador e de celular
    page.goto(BASE + "/admin/t/slider/novo")
    ok(page.locator("text=Selecione a imagem").count() >= 2, "banner principal tem 2 botões 'Selecione a imagem'")
    page.fill("input[name=title]", "Banner E2E")
    page.set_input_files("input[name=image]", png("desk.png", 1920, 600, (200, 40, 90)))
    page.set_input_files("input[name=image_mobile]", png("mob.png", 768, 500, (40, 90, 200)))
    ok(page.locator("[data-testid=image-field-image] img").count() == 1, "pré-visualização da imagem escolhida")
    if len(sys.argv) > 1: shot(page, "i01-banner-principal")
    submit(page)
    row = sql("select id||'|'||image||'|'||image_mobile from slider where title='Banner E2E' order by id desc limit 1").split("|")
    ok(len(row) == 3 and row[1].startswith("uploads/slider/") and exists(row[1]) and exists(row[2]), f"banner salvo com as duas imagens ({row[1:]})")
    page.goto(BASE + "/")
    ok(row[1] in page.content(), "banner aparece na loja")

    # Marcas, blog (com miniatura), usuário, idioma
    for url, col, q in [("/admin/t/marcas/3", "image_path", "select image_path from brands where id=3"),
                        ("/admin/t/usuarios/1", "avatar", "select avatar from users where id=1"),
                        ("/admin/t/idiomas/2", "flag_path", "select flag_path from languages where id=2")]:
        before = sql(q)
        page.goto(BASE + url)
        page.set_input_files(f"input[name={col}]", png(f"{col}.png", 300, 300, (10, 160, 90)))
        submit(page)
        v = sql(q)
        ok(exists(v) and v != before, f"{url} salva imagem nova ({v})")
    page.goto(BASE + "/admin/t/blog-posts/12")
    page.set_input_files("input[name=image_default]", png("blog.png", 1200, 600, (90, 20, 160)))
    submit(page)
    v = sql("select image_default||'|'||image_small from blog_posts where id=12").split("|")
    ok(exists(v[0]) and exists(v[1]) and v[1].endswith("_thumb.webp"), f"blog salva imagem e miniatura ({v})")

    # Espaço publicitário: banner vira o código do anúncio
    page.goto(BASE + "/admin/t/espacos-anuncio/1")
    page.fill("input[name=url_ad_code_desktop]", "https://exemplo.test/promo")
    page.set_input_files("input[name=file_ad_code_desktop]", png("ad.png", 728, 90, (250, 200, 0)))
    submit(page)
    code = sql("select ad_code_desktop from ad_spaces where id=1")
    ok("<img" in code and "exemplo.test/promo" in code, "espaço publicitário gera código com o banner")

    # Logo e visual (tela de configuração)
    page.goto(BASE + "/admin/config/logo-visual")
    page.set_input_files("input[name=logo]", png("logo.png", 260, 100, (0, 0, 0)))
    page.click("[data-testid=config-form] button:has-text('Salvar alterações')")
    page.wait_for_load_state("networkidle"); page.wait_for_timeout(400)
    ok(exists(sql("select logo from general_settings order by id limit 1")), "logo enviado pela tela Logo e visual")

    # Editor de texto: envio de imagem
    r = page.request.post(BASE + "/api/upload-imagem", multipart={"file": {"name": "x.png", "mimeType": "image/png", "buffer": open(png("x.png", 50, 50, (1, 2, 3)), "rb").read()}})
    j = r.json()
    ok(r.ok and "/uploads/images/" in j.get("url", ""), f"editor envia imagem ({j})")
    page.goto(BASE + "/admin/t/paginas/novo")
    ok(page.locator("button[title^='Adicionar imagem']").count() == 1, "editor tem botão 'Adicionar imagem'")

    # Vendedor: imagens em massa por SKU (ZIP)
    ctx2 = browser.new_context(viewport={"width": 1366, "height": 900})
    sp = ctx2.new_page()
    login(sp, *SELLER)
    pid, sku = sql("select id||'|'||sku from products where user_id=45 and not is_deleted and sku is not null and sku<>'' order by id limit 1").split("|")
    before = int(sql(f"select count(*) from images where product_id={pid}"))
    zp = os.path.join(TMP, "lote.zip")
    with zipfile.ZipFile(zp, "w") as z:
        for n, c in [(f"fotos/{sku}.jpg", (255, 0, 0)), (f"fotos/{sku} (1).png", (0, 255, 0)), ("fotos/NAOEXISTE.jpg", (0, 0, 255)), ("leia.txt", None)]:
            if c is None:
                z.writestr(n, "x"); continue
            b = io.BytesIO(); Image.new("RGB", (400, 400), c).save(b, "PNG" if n.endswith("png") else "JPEG"); z.writestr(n, b.getvalue())
    sp.goto(BASE + "/dashboard/produtos/imagens-em-massa")
    sp.check("input[name=mode][value=replace]")
    sp.set_input_files("input[name=files]", zp)
    sp.click("text=Enviar e iniciar processamento")
    sp.wait_for_selector("[data-testid=bulk-images-result]", timeout=30000)
    if len(sys.argv) > 1: shot(sp, "i02-imagens-em-massa")
    txt = sp.inner_text("[data-testid=bulk-images-result]")
    after = sql(f"select count(*)||'|'||sum(case when is_main then 1 else 0 end) from images where product_id={pid}")
    ok(after == "2|1", f"SKU {sku}: substituiu por 2 imagens, 1 principal (antes {before}, agora {after})")
    ok("SKU não encontrado" in txt and "Formato não aceito" in txt, "relatório mostra SKU inexistente e arquivo inválido")
    browser.close()

    sql("delete from slider where title='Banner E2E'")

print("\nFALHAS:", errors if errors else "nenhuma")
sys.exit(1 if errors else 0)
