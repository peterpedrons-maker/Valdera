# junta o texto, as vistas e os números num arquivo só: python pagina.py pasta-das-vistas saida.html
import sys, json, base64, io, os
import numpy as np
from PIL import Image
P, SAI = sys.argv[1], sys.argv[2]; AND = json.load(open(f"{P}/planta.json")); RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../..")
def foto(n, w, corta=False):
    im = Image.open(f"{P}/{n}.png").convert("RGB"); cx = None
    if corta:
        W, H = im.size; cx = corta; im = im.crop((int(W * cx[0]), int(H * cx[1]), int(W * cx[2]), int(H * cx[3])))
    if im.width > w: im = im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)
    q = np.asarray(im).astype(float) / 255; R, B = q[..., 0], q[..., 2]; m = np.clip((R - .8) / .12, 0, 1) * np.clip((R - B - .06) / .2, 0, 1)  # o metal claro puxa pro laranja e pro amarelo
    q[..., 2] *= 1 - .62 * m; q[..., 1] *= 1 + .1 * m; im = Image.fromarray((np.clip(q, 0, 1) * 255).astype("uint8"))
    b = io.BytesIO(); im.save(b, "WEBP", quality=84, method=6); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode(), im.size
def fonte(f): return "data:font/woff2;base64," + base64.b64encode(open(os.path.join(RAIZ, f), "rb").read()).decode()
CORTE = [(.0, .06, .97, .94), (.05, .0, .98, .99)]
# por onde se anda, em quadrados da planta. As duas alas saem do poço, uma pra cada lado
ROTA = [[[(24, 45), (24, 36), (13, 35), (6, 35), (6, 22), (7, 14), (13.6, 19), (14.4, 23), (14.4, 32)], [(24, 36), (34, 35), (41, 35), (41, 22), (40, 14), (33.6, 19), (33, 23), (33, 32)], [(24, 33), (24, 21), (24, 12), (24, 3)]],
        [[(24, 5), (43, 5), (42.6, 9), (41, 24), (41, 27), (41, 37), (40, 42), (24.5, 42), (24.5, 34)], [(24, 42), (14, 43), (7, 42), (7, 32)]]]
def mapa(a, alt):
    j = json.load(open(f"{P}/g{a}.json")); (x0, y0, x1, y1) = CORTE[a]; src, (w, h) = foto(f"g{a}", 1700, CORTE[a]); o, X, Z = (j["grade"][k] for k in "oxz")
    def c(x, z): px = o[0] + (X[0] - o[0]) * x / 48 + (Z[0] - o[0]) * z / 48; py = o[1] + (X[1] - o[1]) * x / 48 + (Z[1] - o[1]) * z / 48; return (px / 100 - x0) / (x1 - x0) * 100, (py / 100 - y0) / (y1 - y0) * 100
    s = ""
    for i, r in enumerate(ROTA[a]):
        pts = " ".join(f"{u:.2f},{v:.2f}" for u, v in (c(*p) for p in r)); s += f'<polyline class="{"extra" if a == 1 and i == 1 else ""}" points="{pts}"/>'
    lug = {1: (20.6, 45.4), 2: (18.6, 36.4), 3: (8.6, 24), 4: (4, 17), 5: (38.4, 27), 6: (43.6, 17.4), 7: (20, 14), 8: (22, 6.4), 9: (35.2, 3.6), 10: (38, 16), 11: (37.6, 29.5), 12: (24, 45.2), 13: (3.4, 33.5), 14: (19, 33.6)}
    ns = range(1, 8) if a == 0 else range(8, 15); pin = "".join('<b style="left:%.2f%%;top:%.2f%%"%s>%d</b>' % (*c(*lug[n]), ' class="extra"' if n == 13 else "", n) for n in ns)
    seg = "".join('<i style="left:%.2f%%;top:%.2f%%"></i>' % c(q["x"], q["z"]) for q in AND[a]["segredos"])
    return f'<figure class="mapa"><img src="{src}" width="{w}" height="{h}" alt="{alt}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">{s}</svg>{pin}{seg}</figure>'
def perto(n, alt): src, (w, h) = foto(n, 1000); return f'<img src="{src}" width="{w}" height="{h}" alt="{alt}">'
H = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "texto.html")).read()
for k, v in {"F1": fonte("src/assets/fonts/almendra-latin-700-normal.woff2"), "F2": fonte("src/assets/fonts/alegreya-latin-500-normal.woff2"), "F3": fonte("src/assets/fonts/alegreya-latin-700-normal.woff2")}.items(): H = H.replace("{{" + k + "}}", v)
H = H.replace("{{MAPA0}}", mapa(0, "Maquete do primeiro andar")).replace("{{MAPA1}}", mapa(1, "Maquete do segundo andar"))
for n, alt in [("c-rei", "O molde do rei no poço, metade já fria e metade em brasa"), ("c-metades", "As Duas Metades do molde do rosto"), ("c-malho", "Dona Malho entre as canaletas"), ("c-prova", "A Primeira Prova, com a panela na mão"), ("c-luta", "O Rei de Bronze no fundo do poço")]: H = H.replace("{{" + n + "}}", perto(n, alt))
open(SAI, "w").write(H); print(len(H) // 1024, "KB")
