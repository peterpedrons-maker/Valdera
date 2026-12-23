#!/usr/bin/env python3
"""Esculpe as peças da interface (molduras, encaixes, botões, aros, barras).

Mesma ideia das texturas do cenário: nada é "degradê de CSS". Cada peça nasce de um mapa de ALTURA,
recebe luz de cima à esquerda e a cor do material. Material diz pra que a coisa serve:
  couro + latão = o que é seu (mochila, personagem, barra)   pergaminho = palavras (conversa,
  missão, mapa)   ferro = encaixe onde vai um item.

Tudo sai no DOBRO do tamanho de tela. Saída: src/assets/ui/*.webp
Uso: /usr/bin/python3 tools/interface.py [nomes…]   (numpy, scipy, pillow)
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "src", "assets", "ui")
SS = 2  # amostras por pixel (tira o serrilhado)
rng = np.random.default_rng(7)


def ss(a, b, t):
    c = np.clip((t - a) / (b - a + 1e-9), 0, 1)
    return c * c * (3 - 2 * c)


def hexc(h):
    return np.array([int(h[i : i + 2], 16) for i in (1, 3, 5)], float) / 255


def ramp(t, stops):
    """rampa de cor pintada: t em 0..1, stops = [(pos, '#cor'), …]"""
    p = [s[0] for s in stops]
    c = np.array([hexc(s[1]) for s in stops])
    return np.stack([np.interp(t, p, c[:, i]) for i in range(3)], -1)


def grid(w, h):
    y, x = np.mgrid[0 : h * SS, 0 : w * SS]
    return (x + 0.5) / SS, (y + 0.5) / SS


def fnoise(shape, s, wrap=True):
    a = gaussian_filter(rng.standard_normal(shape), s * SS, mode="wrap" if wrap else "nearest")
    return a / a.std()


def rbox(x, y, cx, cy, hx, hy, r):
    """distância até um retângulo de canto redondo (negativa dentro)"""
    qx, qy = np.abs(x - cx) - hx + r, np.abs(y - cy) - hy + r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0)) + np.minimum(np.maximum(qx, qy), 0) - r


def cut(x, y, cx, cy, hx, hy, r):
    """retângulo de canto MORDIDO pra dentro (cantoneira de ourives)"""
    d = np.maximum(np.abs(x - cx) - hx, np.abs(y - cy) - hy)
    k = r - np.hypot(np.abs(x - cx) - hx, np.abs(y - cy) - hy)
    return np.maximum(d, k)


def torus(d, r):
    """meia-cana: altura de um filete de raio r em volta da linha d = 0"""
    return np.sqrt(np.clip(r * r - d * d, 0, None))


LATAO = [(0, "#1d1006"), (0.22, "#4a2d10"), (0.42, "#8a5c22"), (0.6, "#bd8a38"), (0.78, "#e3bd66"), (0.92, "#fbe9ae"), (1, "#fffbe6")]
FERRO = [(0, "#0b0a09"), (0.25, "#242220"), (0.45, "#403d3a"), (0.65, "#625f5b"), (0.85, "#928d86"), (1, "#e2e6e6")]
COURO = [(0, "#0d0907"), (0.3, "#1c1410"), (0.5, "#2a1f18"), (0.7, "#3b2c21"), (1, "#5c4633")]
PERGA = [(0, "#5a3d1e"), (0.25, "#a37c47"), (0.5, "#d3b27a"), (0.72, "#e6cd9b"), (1, "#f6e6bf")]
VINHO = [(0, "#1a0505"), (0.3, "#4a100d"), (0.55, "#7e1f16"), (0.8, "#b5402a"), (1, "#f0a070")]


def lit(h, k=1.0, amb=0.42, spec=0.55):
    """luz pintada: volta 0..1 pela inclinação do relevo (luz de cima à esquerda)"""
    gy, gx = np.gradient(h * k * SS)
    n = 1 / np.sqrt(gx**2 + gy**2 + 1)
    lx, ly, lz = -0.42, -0.68, 0.6
    dif = np.clip((-gx * lx - gy * ly + lz) * n, 0, 1)
    # brilho estreito, como pincelada clara na quina
    hx, hy, hz = lx / 1.62, ly / 1.62, (lz + 1) / 1.62
    s = np.clip((-gx * hx - gy * hy + hz) * n, 0, 1) ** 26
    ao = np.clip((gaussian_filter(h, 3 * SS) - h) * 0.12, 0, 0.5)
    return np.clip(amb * 0.35 + dif * 0.62 + s * spec - ao, 0, 1)


def over(base, col, a):
    """pinta col (rgb) com alfa a por cima de base (rgba reta)"""
    a = np.clip(a, 0, 1)
    A = a + base[..., 3] * (1 - a)
    rgb = (col * a[..., None] + base[..., :3] * (base[..., 3] * (1 - a))[..., None]) / np.maximum(A, 1e-6)[..., None]
    return np.concatenate([rgb, A[..., None]], -1)


def empty(x):
    return np.zeros(x.shape + (4,))


def edge(d, w=0.5):
    return ss(w, -w, d)


def shade(img, d, r, k):
    """sombra que uma peça joga em volta (d = distância até ela)"""
    return over(img, np.zeros(3), k * np.exp(-np.clip(d, 0, None) / r))


def save(name, img, q=88):
    a = img[..., 3:4]
    pm = np.concatenate([img[..., :3] * a, a], -1)
    H, W = pm.shape[0] // SS, pm.shape[1] // SS
    pm = pm.reshape(H, SS, W, SS, 4).mean((1, 3))
    rgb = pm[..., :3] / np.maximum(pm[..., 3:4], 1e-5)
    o = np.clip(np.concatenate([rgb, pm[..., 3:4]], -1) * 255 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(o, "RGBA")
    if o[..., 3].min() == 255:
        im = im.convert("RGB")
    im.save(os.path.join(OUT, name + ".webp"), quality=q, alpha_quality=95, method=6)
    print(f"{name:14} {W}×{H}  {os.path.getsize(os.path.join(OUT, name + '.webp')) / 1024:.1f} KB")


def scratches(shape, n=0.05):
    a = rng.standard_normal(shape)
    return gaussian_filter(a, (0.4 * SS, 7 * SS)) * n * 9 + gaussian_filter(rng.standard_normal(shape), 1.3 * SS) * n * 2


# ---------------------------------------------------------------- fundos que se repetem
def leather(shape):
    # couro curtido: grão miúdo (células de ruído) e manchas largas de uso
    a, b = fnoise(shape, 1.25), fnoise(shape, 1.25)
    h = 0.42 * np.minimum(np.abs(a), np.abs(b)) + 0.1 * fnoise(shape, 0.8)
    t = lit(h, 0.8, 0.5, 0.1)
    return ramp(np.clip(0.38 + (t - t.mean()) * 0.8 + fnoise(shape, 30) * 0.03, 0, 1), COURO)


def couro():
    x, _ = grid(256, 256)
    img = empty(x)
    img[..., :3], img[..., 3] = leather(x.shape), 1
    save("couro", img, 92)


def paper(shape):
    f = fnoise(shape, 1.0) * 0.022 + fnoise(shape, 5) * 0.03 + fnoise(shape, 30) * 0.05
    fib = gaussian_filter(rng.standard_normal(shape), (0.6 * SS, 5 * SS), mode="wrap")
    return ramp(np.clip(0.7 + f + fib / fib.std() * 0.014, 0, 1), PERGA)


def pergaminho():
    x, _ = grid(256, 256)
    img = empty(x)
    img[..., :3], img[..., 3] = paper(x.shape), 1
    save("papel", img, 80)


# ---------------------------------------------------------------- molduras (9 pedaços)
def studs(x, y, W, H, m, r):
    """distância até o cravo de cada canto"""
    return np.hypot(np.abs(x - W / 2) - (W / 2 - m), np.abs(y - H / 2) - (H / 2 - m)) - r


def spike(x, y, W, H, m, L, w):
    """folha de trigo: sai do cravo do canto e corre por cima do filete"""
    ax, ay = W / 2 - np.abs(x - W / 2) - m, H / 2 - np.abs(y - H / 2) - m
    a = np.where((ax > 0) & (ax < L), w * np.sin(np.pi * np.clip(ax / L, 0, 1) ** 0.62) - np.abs(ay), -9)
    b = np.where((ay > 0) & (ay < L), w * np.sin(np.pi * np.clip(ay / L, 0, 1) ** 0.62) - np.abs(ax), -9)
    return np.maximum(a, b)


def moldura():
    """janela: borda de couro costurado, filete de latão e cantoneira com folha de trigo. corte = 60"""
    W = H = 200
    x, y = grid(W, H)
    img = empty(x)
    d = rbox(x, y, W / 2, H / 2, W / 2 - 8, H / 2 - 8, 9)
    img = shade(img, d, 3.2, 0.62) * np.where(rbox(x, y, W / 2, H / 2, W / 2, H / 2, 14) < 0, 1, 1)[..., None]
    # tira de couro da borda
    lh = 3.2 * ss(0, 5, -d) + np.abs(fnoise(x.shape, 1.6)) * 0.3
    img = over(img, ramp(np.clip(lit(lh, 0.9, 0.5, 0.15) * 0.82, 0, 1), COURO), edge(d))
    # filete principal
    r = -d - 13
    mask = edge(np.abs(r) - 5)
    img = shade(img, np.abs(r) - 5, 2.4, 0.75 * 1.0) if False else over(img, np.zeros(3), 0.6 * np.exp(-np.clip(np.abs(r) - 5, 0, None) / 2) * edge(d))
    h = torus(r, 5) * 1.0 - 1.5 * np.exp(-((r - 1.8) ** 2) / 0.6)
    h = h + scratches(x.shape, 0.03)
    img = over(img, ramp(lit(h, 0.8), LATAO), mask)
    # fio fino de dentro
    r2 = -d - 22.5
    img = over(img, ramp(lit(torus(r2, 1.6), 0.9) * 0.82, LATAO), edge(np.abs(r2) - 1.5))
    # miolo escurecido junto da borda (o couro do fundo é outra imagem)
    inn = -d - 24
    img = over(img, np.zeros(3), 0.55 * np.exp(-np.clip(inn, 0, None) / 9) * (inn > 0))
    # cantoneira
    lf = spike(x, y, W, H, 21, 38, 6.4)
    img = over(img, np.zeros(3), 0.7 * np.exp(-np.clip(-lf, 0, None) / 1.6) * edge(d))
    vein = np.minimum(np.abs(W / 2 - np.abs(x - W / 2) - 21), np.abs(H / 2 - np.abs(y - H / 2) - 21))
    img = over(img, ramp(lit(np.clip(lf, 0, 4.5) * 1.1 - 1.3 * np.exp(-(vein**2) / 0.8), 0.9), LATAO), edge(-lf))
    st = studs(x, y, W, H, 21, 10.5)
    img = over(img, np.zeros(3), 0.75 * np.exp(-np.clip(st, 0, None) / 1.8) * edge(d - 2))
    ring_h = torus(st + 2.8, 2.8) * 1.1
    dome = np.sqrt(np.clip(7.0**2 - np.clip(st + 10.5, 0, 7) ** 2, 0, None)) * 0.75
    img = over(img, ramp(lit(ring_h, 0.95), LATAO), edge(st))
    img = over(img, ramp(np.clip(lit(dome, 0.9, 0.35, 0.8), 0, 1), VINHO), edge(st + 5.4))
    save("moldura", img)


def moldura_fina():
    """dica, alvo, lista: chapa escura com um fio de latão. corte = 24"""
    W = H = 96
    x, y = grid(W, H)
    img = empty(x)
    d = cut(x, y, W / 2, H / 2, W / 2 - 5, H / 2 - 5, 9)
    img = shade(img, d, 2.4, 0.6)
    img = over(img, hexc("#0c0908"), edge(d))
    r = -d - 3.6
    img = over(img, ramp(lit(torus(r, 2.6) + scratches(x.shape, 0.02), 0.95), LATAO), edge(np.abs(r) - 2.5))
    img[..., 3] = np.where(-d > 7.5, 0, img[..., 3])
    save("fina", img)


def folha():
    """pergaminho: beirada irregular, queimada, com sombra. corte = 48, meio repete"""
    W = H = 240
    x, y = grid(W, H)
    img = empty(x)
    per = 144  # o trecho do meio tem 144 px: o rasgado repete sem emenda

    def tear(t):
        t = (t - 48) / per * 2 * np.pi
        return 1.5 * np.sin(3 * t + 1) + 1.1 * np.sin(7 * t + 2.2) + 0.8 * np.sin(13 * t) + 0.5 * np.sin(29 * t + 0.6)

    edges = [y - 9 - tear(x), H - 9 - y - tear(x + 40), x - 9 - tear(y + 20), W - 9 - x - tear(y + 77)]
    d = -np.minimum.reduce(edges)
    d = np.maximum(d, rbox(x, y, W / 2, H / 2, W / 2 - 8, H / 2 - 8, 14))
    img = shade(img, d + 1, 3.4, 0.6)
    pc = paper(x.shape)
    burn = np.exp(-np.clip(-d, 0, None) / 5.5)
    pc = pc * (1 - 0.62 * burn[..., None] * np.array([0.75, 1, 1.2]))
    hl = ss(0, 1.6, -d) * ss(4.5, 1.6, -d) * 0.25
    img = over(img, np.clip(pc + hl[..., None], 0, 1), edge(d))
    # o meio fica transparente: entra o papel que se repete
    img[..., 3] *= 1 - ss(30, 44, -d)
    save("folha", img)


# ---------------------------------------------------------------- encaixe de item (52 px na tela)
def encaixe():
    for name, on in (("encaixe", 0), ("encaixe-on", 1)):
        W = H = 104
        x, y = grid(W, H)
        img = empty(x)
        d = rbox(x, y, W / 2, H / 2, W / 2 - 2, H / 2 - 2, 9)
        img = over(img, hexc("#060505"), edge(d - 1.6))
        r = -d - 4
        mat = LATAO if on else FERRO
        t = lit(torus(r, 4.6) + scratches(x.shape, 0.03), 0.85)
        img = over(img, ramp(np.clip(t * (1.1 if on else 0.86), 0, 1), mat), edge(d))
        inn = d + 8
        well = ramp(np.clip(0.3 + 0.18 * (y / H) + fnoise(x.shape, 2) * 0.012, 0, 1), [(0, "#070605"), (0.5, "#1d1a18"), (1, "#3a3430")])
        img = over(img, well, edge(inn))
        # sombra do fundo: funda em cima e à esquerda
        dep = np.exp(-np.clip(np.minimum(y - 9, (x - 9) * 1.3), 0, None) / 8)
        img = over(img, np.zeros(3), 0.75 * dep * edge(inn))
        img = over(img, hexc("#8d857a" if not on else "#ffe9b0"), 0.35 * edge(np.abs(inn + 0.8) - 0.6) * ss(H * 0.45, H, y))
        save(name, img)


# ---------------------------------------------------------------- botões e etiquetas
def botao():
    W, H = 160, 84
    for name, mat, base in (("botao", VINHO, 0.52), ("botao-2", COURO, 0.6)):
        x, y = grid(W, H)
        img = empty(x)
        d = cut(x, y, W / 2, H / 2, W / 2 - 5, H / 2 - 6, 11)
        img = shade(img, d - 0.5, 2.2, 0.65)
        r = -d - 4
        img = over(img, ramp(lit(torus(r, 4.4) + scratches(x.shape, 0.03), 0.85), LATAO), edge(d))
        inn = -d - 8
        t = base + 0.2 * ss(H * 0.75, H * 0.12, y) - 0.12 * ss(H * 0.5, H, y) + fnoise(x.shape, 2) * 0.012
        t = t - 0.3 * np.exp(-np.clip(inn, 0, None) / 2.5) + 0.16 * np.exp(-((inn - 5) ** 2) / 3) * ss(H * 0.5, 0, y)
        img = over(img, ramp(np.clip(t, 0, 1), mat), edge(-inn))
        save(name, img)
    # aba
    for name, on in (("aba", 0), ("aba-on", 1)):
        W, H = 96, 64
        x, y = grid(W, H)
        img = empty(x)
        d = rbox(x, y, W / 2, H / 2 + 12, W / 2 - 3, H / 2 + 8, 14)
        r = -d - 3
        img = over(img, ramp(lit(torus(r, 3) * 1.0, 0.95) * (1 if on else 0.55), LATAO), edge(d))
        t = (0.62 if on else 0.3) + 0.14 * ss(H, 0, y) + fnoise(x.shape, 2) * 0.012
        img = over(img, ramp(np.clip(t, 0, 1), COURO), edge(d + 5.6))
        save(name, img)


def placa():
    """tarja do título da janela. corte lateral = 44"""
    W, H = 200, 80
    x, y = grid(W, H)
    img = empty(x)
    ax = np.abs(x - W / 2)
    hy = np.where(ax > W / 2 - 34, np.interp(ax, [W / 2 - 34, W / 2 - 8], [31, 0]), 31)
    pt = np.minimum(31 - np.abs(y - H / 2), (W / 2 - 8 - ax) * 0.76 + 0 * hy + 31 - np.abs(y - H / 2) - 26 + 0)
    d = -np.minimum(31 - np.abs(y - H / 2), ((W / 2 - 6 - ax) * 1.0 - np.abs(y - H / 2) * 0.72))
    img = shade(img, d, 2.6, 0.7)
    r = -d - 4
    img = over(img, ramp(lit(torus(r, 4.2) - 1.0 * np.exp(-((r - 0.2) ** 2) / 0.5) + scratches(x.shape, 0.03), 0.85), LATAO), edge(d))
    inn = -d - 8
    t = 0.4 + 0.22 * ss(H * 0.8, H * 0.1, y) - 0.28 * np.exp(-np.clip(inn, 0, None) / 3) + fnoise(x.shape, 2) * 0.014
    img = over(img, ramp(np.clip(t, 0, 1), VINHO), edge(-inn))
    save("placa", img)


def fechar():
    W = H = 56
    x, y = grid(W, H)
    img = empty(x)
    rr = np.hypot(x - W / 2, y - H / 2)
    d = rr - 24
    img = shade(img, d, 2, 0.6)
    img = over(img, ramp(lit(torus(-d - 4, 4), 0.9), LATAO), edge(d))
    dome = np.sqrt(np.clip(30**2 - rr**2, 0, None))
    img = over(img, ramp(np.clip(lit(dome, 0.7, 0.4, 0.3) * 0.72, 0, 1), VINHO), edge(rr - 17))
    u, v = (x - W / 2 + y - H / 2) * 0.7071, (x - W / 2 - y + H / 2) * 0.7071
    c = np.minimum(np.maximum(np.abs(u) - 9, np.abs(v) - 1.9), np.maximum(np.abs(v) - 9, np.abs(u) - 1.9))
    img = over(img, np.zeros(3), 0.6 * edge(c - 1.4))
    img = over(img, hexc("#fff0c8"), edge(c))
    save("fechar", img)


# ---------------------------------------------------------------- aros (retrato e minimapa)
def aro():
    for name, W, thick, n in (("aro-retrato", 208, 15, 4), ("aro-mapa", 400, 19, 8)):
        H = W
        x, y = grid(W, H)
        img = empty(x)
        px, py = x - W / 2, y - H / 2
        rr, a = np.hypot(px, py), np.arctan2(py, px)
        R = W / 2 - 14
        d = np.abs(rr - (R - thick / 2)) - thick / 2
        img = shade(img, d, 3.4, 0.7)
        r = rr - (R - thick / 2)
        h = torus(r, thick / 2) * 0.8 - 1.7 * np.exp(-((r + thick * 0.16) ** 2) / 1.0) + 0.45 * np.cos(a * (72 if W > 300 else 40)) * np.exp(-((r - thick * 0.22) ** 2) / 5)
        img = over(img, ramp(lit(h + scratches(x.shape, 0.03), 0.85), LATAO), edge(d))
        # cravos: losangos nos pontos cardeais (no mapa, com folha pros lados)
        for i in range(n):
            t = i * 2 * np.pi / n - np.pi / 2 + (0 if W > 300 else np.pi / 4)
            cx, cy = np.cos(t) * (R - thick / 2), np.sin(t) * (R - thick / 2)
            u = (px - cx) * np.cos(t) + (py - cy) * np.sin(t)
            v = -(px - cx) * np.sin(t) + (py - cy) * np.cos(t)
            big = 1 if (W < 300 or i % 2 == 0) else 0.62
            leaf = 5.0 * big - np.abs(u) - np.abs(v) * 0.26
            s = 12.5 * big - np.abs(u) - np.abs(v)
            both = np.maximum(leaf, s)
            img = over(img, np.zeros(3), 0.7 * np.exp(-np.clip(-both, 0, None) / 1.6))
            img = over(img, ramp(lit(np.clip(leaf, 0, 4), 0.9), LATAO), edge(-leaf))
            img = over(img, ramp(lit(np.clip(s, 0, 4) * 1.2, 0.8), LATAO), edge(-s))
            s2 = s - 5.5 * big
            img = over(img, ramp(lit(np.clip(s2, 0, 6) * 0.9, 0.8, 0.4, 0.7), VINHO), edge(-s2))
        # sombra que o aro joga pra dentro do vidro
        ins = R - thick - rr
        img = over(img, np.zeros(3), 0.6 * np.exp(-np.clip(ins, 0, None) / 6) * (ins > 0))
        save(name, img)


# ---------------------------------------------------------------- barra de vida/mana: tubo com ponteiras. corte lateral = 26
def tubo():
    W, H = 120, 44
    x, y = grid(W, H)
    img = empty(x)
    d = rbox(x, y, W / 2, H / 2, W / 2 - 4, H / 2 - 4, 7)
    img = shade(img, d, 2, 0.6)
    r = -d - 3
    img = over(img, ramp(lit(torus(r, 3.2) + scratches(x.shape, 0.02), 0.95), LATAO), edge(d) * edge(-d - 6.4))
    for sx in (-1, 1):
        cx = W / 2 + sx * (W / 2 - 9)
        s = 9.5 - np.abs(x - cx) - np.abs(y - H / 2) * 0.52
        s = np.minimum(s, 40)
        img = over(img, np.zeros(3), 0.6 * np.exp(-np.clip(-s, 0, None) / 1.3) * edge(d - 1))
        img = over(img, ramp(lit(np.clip(s, 0, 4), 0.95), LATAO), edge(-s))
    # sombra de dentro do tubo
    inn = -d - 6.4
    img = over(img, np.zeros(3), 0.6 * np.exp(-np.clip(inn + (y - H / 2) * 0.25, 0, None) / 2.6) * (inn > 0))
    save("tubo", img)


def enchimento():
    """líquido das barras, em tons de cinza claro/escuro: a cor vem do CSS (background-blend)"""
    W, H = 256, 32
    x, y = grid(W, H)
    v = y / H
    t = 0.6 + 0.32 * np.exp(-((v - 0.26) ** 2) / 0.012) - 0.3 * ss(0.5, 1, v) + 0.1 * np.exp(-((v - 0.9) ** 2) / 0.006)
    t = t + fnoise(x.shape, 7) * 0.05 * ss(0, 0.5, v)
    img = np.concatenate([np.repeat(np.clip(t, 0, 1)[..., None], 3, -1), np.ones(x.shape + (1,))], -1)
    save("liquido", img, 84)


def divisor():
    W, H = 240, 24
    x, y = grid(W, H)
    img = empty(x)
    ax = np.abs(x - W / 2)
    line = 1.7 * np.clip(1 - ax / (W / 2 - 4), 0, 1) ** 0.4 - np.abs(y - H / 2)
    s = 8.5 - ax - np.abs(y - H / 2)
    leaf = np.where(ax < 40, 3.6 * np.sin(np.pi * np.clip((ax - 6) / 34, 0, 1) ** 0.6) - np.abs(y - H / 2), -9)
    for q, k in ((line, 1.5), (leaf, 3), (s, 4)):
        img = over(img, np.zeros(3), 0.55 * np.exp(-np.clip(-q, 0, None) / 1.2) * (ax < W / 2 - 6))
        img = over(img, ramp(lit(np.clip(q, 0, k) * 1.2, 0.9), LATAO), edge(-q))
    save("divisor", img)


ALL = [couro, pergaminho, moldura, moldura_fina, folha, encaixe, botao, placa, fechar, aro, tubo, enchimento, divisor]
if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    pick = sys.argv[1:]
    for f in ALL:
        if not pick or f.__name__ in pick:
            f()
