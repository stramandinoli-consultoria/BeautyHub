"""
Servidor de teste que imita a pasta /uploads do site antigo, gerando imagens de exemplo
(o formato segue a extensão pedida). Usado para testar scripts/baixar-imagens.ts e ver o layout
sem acesso ao site real. Uso: python3 e2e/imagens_mock.py [porta=4030]
"""
import hashlib, io, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from PIL import Image, ImageDraw

SIZES = {"slider": (1920, 600), "blocks": (1200, 360), "category": (400, 400), "blog": (800, 450), "logo": (400, 90), "profile": (300, 300)}
PALETTE = [(13, 27, 42), (91, 33, 182), (192, 38, 211), (244, 63, 94), (251, 146, 60)]


def gradient(w, h, a, b):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for x in range(w):
        t = x / max(1, w - 1)
        d.line([(x, 0), (x, h)], fill=tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3)))
    return img


def make(path):
    seed = int(hashlib.md5(path.encode()).hexdigest(), 16)
    folder = path.split("/")[2] if path.count("/") >= 2 else "images"
    if folder == "images":
        img = Image.new("RGB", (500, 500), (255, 255, 255))
        d = ImageDraw.Draw(img)
        c = PALETTE[1 + seed % 4]
        d.rounded_rectangle([170, 110, 330, 440], 28, fill=c)
        d.rectangle([205, 60, 295, 115], fill=(40, 40, 50))
        d.rectangle([185, 230, 315, 330], fill=(255, 255, 255))
        return img
    w, h = SIZES.get(folder, (800, 400))
    if "block" in path and seed % 3 == 0:
        w, h = 1200, 600
    a, b = PALETTE[seed % 2], PALETTE[2 + seed % 3]
    img = gradient(w, h, a, b)
    ImageDraw.Draw(img).text((40, h // 2 - 10), folder.upper(), fill=(255, 255, 255))
    return img


class H(BaseHTTPRequestHandler):
    def do_GET(self):
        p = self.path.split("?")[0]
        if not p.startswith("/uploads/"):
            self.send_response(404); self.end_headers(); return
        ext = p.rsplit(".", 1)[-1].lower()
        fmt = {"jpg": "JPEG", "jpeg": "JPEG", "png": "PNG", "webp": "WEBP", "gif": "GIF"}.get(ext)
        if not fmt:
            self.send_response(404); self.end_headers(); return
        buf = io.BytesIO()
        make(p).save(buf, fmt)
        self.send_response(200)
        self.send_header("Content-Type", f"image/{ext.replace('jpg', 'jpeg')}")
        self.end_headers()
        self.wfile.write(buf.getvalue())

    def log_message(self, *a):
        pass


ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1]) if len(sys.argv) > 1 else 4030), H).serve_forever()
