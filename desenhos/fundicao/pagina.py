# junta o texto e as fotos tiradas no jogo (tools/fotos-andar.mjs) num arquivo só: python pagina.py pasta-das-fotos saida.html
import sys, base64, io, os
from PIL import Image
P, SAI = sys.argv[1], sys.argv[2]; AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "../..")
def foto(n, w, c=(0, 0, 1, 1)):
    im = Image.open(f"{P}/{n}.png").convert("RGB"); W, H = im.size; im = im.crop((int(W * c[0]), int(H * c[1]), int(W * c[2]), int(H * c[3])))
    if im.width > w: im = im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, "WEBP", quality=86, method=6); return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode(), im.size
fonte = lambda f: "data:font/woff2;base64," + base64.b64encode(open(os.path.join(RAIZ, "src/assets/fonts", f), "rb").read()).decode()
# números e segredos em pontos da foto do andar inteiro, numa folha de 900 x 720
MAPAS = {"0": ("m1", (.105, .0, .885, .785), {1: (440, 515), 2: (320, 350), 3: (240, 300), 4: (185, 200), 5: (645, 335), 6: (650, 170), 7: (450, 172)}, [(650, 495), (150, 286), (735, 428)], "O primeiro andar inteiro, visto de cima, no jogo"),
         "1": ("m2", (.1, .0, .885, .785), {8: (430, 82), 9: (590, 77), 10: (670, 190), 11: (640, 425), 12: (500, 515), 13: (215, 365), 14: (410, 385)}, [(752, 338), (128, 535)], "O segundo andar inteiro, visto de cima, no jogo")}
def mapa(k):
    n, c, nums, seg, alt = MAPAS[k]; src, (w, h) = foto(n, 1170, c); f = lambda x, y: ((x / 900 - c[0]) / (c[2] - c[0]) * 100, (y / 720 - c[1]) / (c[3] - c[1]) * 100)
    return f'<figure class="mapa"><img src="{src}" width="{w}" height="{h}" alt="{alt}">' + "".join('<b style="left:%.2f%%;top:%.2f%%"%s>%d</b>' % (*f(*p), ' class="extra"' if i == 13 else "", i) for i, p in nums.items()) + "".join('<i style="left:%.2f%%;top:%.2f%%"></i>' % f(*p) for p in seg) + "</figure>"
def img(n, alt, c=(0, 0, 1, 1), w=1000): src, (a, b) = foto(n, w, c); return f'<img src="{src}" width="{a}" height="{b}" alt="{alt}">'
H = open(os.path.join(AQUI, "texto.html")).read()
T = {"F1": fonte("almendra-latin-700-normal.woff2"), "F2": fonte("alegreya-latin-500-normal.woff2"), "F3": fonte("alegreya-latin-700-normal.woff2"), "MAPA0": mapa("0"), "MAPA1": mapa("1"),
     "ponte": img("2-frio", "O herói atravessa o poço andando em cima do rei de bronze", (0, .13, 1, 1), 1280), "brasa": img("1-poco", "O poço com o molde: as pernas já frias, o peito e o rosto ainda em brasa"), "formas": img("3-formas", "Sala das formas, com as estantes de cabeças de barro"), "cabecas": img("6-cabecas", "Sala das cabeças, com dois Refugos"), "corredor": img("9-corredor", "Corredor do rescaldo"),
     "barro": img("4-barro", "A sala das Duas Metades", (.13, 0, .75, .88)), "fogo": img("5-fogo", "A sala de Dona Malho", (.2, .05, .82, .93)), "prova": img("13-prova", "A sala da Primeira Prova", (.21, 0, .83, .88)), "rei": img("8-rei", "O Rei de Bronze, em frente ao molde vazio", (.2, 0, .88, .64))}
for k, v in T.items(): H = H.replace("{{" + k + "}}", v)
assert "{{" not in H, H[H.index("{{"):][:40]
open(SAI, "w").write(H); print(len(H) // 1024, "KB")
