#!/usr/bin/env python3
"""PINTADO À MÃO: as texturas do Valdera (regras em VISUAL.md, seção 2).

A diferença pra tools/texturas.py, de onde vêm as ferramentas:
  * poucas formas, grandes; nada de grão fino (de longe não vira chuvisco);
  * o volume é PINTADO: cada pedra, telha ou tábua tem topo claro e quente, base escura e fria, um fio de luz na quina
    de cima e uma sombra larga embaixo. O relevo de verdade fica de leve;
  * tudo passa por um filtro de pincel (Kuwahara): a mancha tem borda, o miolo é liso.
Uso: python3.12 tools/pintura.py [nomes…]
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
import numpy as np
from PIL import Image
from texturas import N, OUT, X, Y, blur, fbm, leaves, noise, norm, prova, rgb, splat, ss, strokes, voronoi

QUENTE, FRIO = rgb(1.10, 1.01, 0.84), rgb(0.86, 0.95, 1.20)


def pincel(c, r=5.0, q=9.0):
    """Kuwahara de 8 setores: cada ponto pega a média do lado mais liso em volta dele"""
    m = np.stack([blur(c[..., i], r * 0.62) for i in range(3)], -1)
    l = c.mean(-1)
    v = np.maximum(blur(l * l, r * 0.62) - blur(l, r * 0.62) ** 2, 0)
    v = np.sqrt(v) * 60
    num, den = np.zeros_like(c), np.zeros((N, N, 1))
    for k in range(8):
        dx, dy = int(round(np.cos(k * np.pi / 4) * r)), int(round(np.sin(k * np.pi / 4) * r))
        w = 1 / (1 + np.roll(v, (dy, dx), (0, 1)) ** q * 1e-1 + 1e-6)[..., None] + 1e-6
        num += np.roll(m, (dy, dx), (0, 1)) * w
        den += w
    return num / den


def tom(lum, w):
    """w −1 frio … +1 quente"""
    w = np.clip(np.asarray(w), -1, 1)[..., None]
    return np.asarray(lum)[..., None] * np.where(w > 0, 1 + (QUENTE - 1) * w, 1 + (FRIO - 1) * -w)


def volume(e, larg, luz=0.34, som=0.34, fio=4.0):
    """luz e sombra pintadas numa forma, pela distância até a borda: (multiplicador, temperatura)"""
    es = blur(e, 2.2)
    gx, gy = np.roll(es, -1, 1) - np.roll(es, 1, 1), np.roll(es, -1, 0) - np.roll(es, 1, 0)
    L = np.hypot(gx, gy) + 1e-6
    f = (gx * 0.42 + gy * 0.9) / L  # +1: borda de cima; −1: borda de baixo
    clara = np.clip(f, 0, 1) * ss(fio * 0.3, fio * 0.7, e) * (1 - ss(fio, fio * 2.6, e))
    escura = np.clip(-f, 0, 1) * (1 - ss(larg * 0.3, larg, e))
    return 1 + clara * luz - escura * som, clara * 1.3 - escura * 0.9


def salva(name, h, col, relevo=0.45, r=5.0, final=0.85):
    c = pincel(col, r) * final + col * (1 - final)
    c = np.clip(c / c.reshape(-1, 3).mean(0) * 0.5, 0, 1)
    hs = blur(h, 1.6)
    s = relevo * 9
    gx, gy = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) * 0.5 * s, (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) * 0.5 * s
    im = np.zeros((N * 2, N * 2, 3))
    im[:N, :N] = c
    im[:N, N:] = np.clip(-gx * 0.5 + 0.5, 0, 1)[..., None]
    im[N:, :N] = np.clip(-gy * 0.5 + 0.5, 0, 1)[..., None]
    im[N:, N:] = norm(h)[..., None]
    Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name + ".webp"), quality=88, method=6)


def grama(r):
    # três manchas de tom e poucos tufos largos, de ponta clara: é tapete, não é capim fio a fio
    b1, b2 = noise(r, 64), noise(r, 30)
    lum = 0.96 + 0.06 * ss(0.44, 0.52, b1) - 0.05 * ss(0.56, 0.62, b2)
    col = tom(lum, (b1 - 0.5) * 0.9) * rgb(0.95, 1.0, 0.92)
    h = 0.3 + b1 * 0.1
    nt = 34
    tx, ty, tone = r.random(nt) * N, r.random(nt) * N, r.random(nt)
    i = np.repeat(np.arange(nt), 7)
    n = len(i)
    a = -np.pi / 2 + np.linspace(-1.05, 1.05, 7)[None, :].repeat(nt, 0).ravel() + (r.random(n) - 0.5) * 0.3
    L = (24 + 22 * np.cos(a + np.pi / 2)) * (0.75 + 0.5 * tone[i])
    g0 = rgb(0.86, 0.93, 0.86) * np.ones((n, 1))
    g1 = rgb(1.10, 1.13, 0.90) * (0.94 + 0.14 * tone[i])[:, None]
    z = 0.42 + r.random(n) * 0.1
    splat(h, col, strokes(r, tx[i] + (r.random(n) - 0.5) * 10, ty[i], a, L, np.full(n, 11.0), (r.random(n) - 0.5) * 0.9, z, z + 0.25, g0, g1, ns=70, nw=17))
    salva("grama", h, col, 0.28, 4.0, 0.92)


def terra(r):
    # quase lisa: a mancha larga vem do shader do chão (no mundo, sem repetir); aqui só a pincelada curta e pedrinha
    b1, b2 = noise(r, 22, 12), noise(r, 16, 9)
    col = tom(0.97 + 0.045 * ss(0.46, 0.54, b1) - 0.04 * ss(0.56, 0.62, b2), (b1 - 0.5) * 0.5) * rgb(1, 0.9, 0.76)
    h = 0.4 + b1 * 0.14 + b2 * 0.12
    _, e, rn, rel = voronoi(r, 8, 8, 0.95, 6)
    rad = 0.13 + rn[..., 1] * 0.16
    d = np.hypot(rel[..., 0], rel[..., 1] * 1.25) / rad
    tem = rn[..., 0] < 0.17
    m = tem & (d < 1)
    lz = np.clip(-(rel[..., 0] * 0.42 + rel[..., 1] * 0.9) / rad, -1, 1)
    som = tem * (1 - ss(1.0, 1.45, np.hypot(rel[..., 0] - 0.04, rel[..., 1] * 1.25 - 0.06) / rad))
    col = col * (1 - 0.2 * som)[..., None]
    col = np.where(m[..., None], tom(1.0 + 0.16 * lz + rn[..., 2] * 0.06, lz * 0.8), col)
    h = np.where(m, 0.72 + np.sqrt(np.clip(1 - d ** 2, 0, 1)) * 0.2, h)
    salva("terra", h, col, 0.3, 4.5)


def pedras(r, nome, nx, ny, jit, borda, junta, jw, sx=1.0, warp=16, var=0.20, relevo=0.5, junta_h=0.2, musgo=0.0, luz=0.34, som=0.34, cai=1.0):
    cid, e, rn, rel = voronoi(r, nx, ny, jit, warp, sx=sx, brick=True)
    e = blur(e, 2.6)  # canto redondo
    k = ss(jw * 0.6, jw * 1.5, e)
    v, w = volume(e - jw, borda, luz, som, 5.0)
    w = w * min(1.0, 0.2 + 0.8 * cai)
    face = noise(r, 26)
    lum = (0.90 + rn[..., 0] * var) * (1 - (rel[..., 1] * 0.22 + rel[..., 0] * 0.07) * cai) * (0.96 + 0.09 * ss(0.46, 0.54, face) * (0.4 + 0.6 * cai)) * v
    pd = tom(lum, w + ((rn[..., 1] - 0.5) * 1.5 - rel[..., 1] * 0.5) * (0.25 + 0.75 * cai))
    g = noise(r, 30)
    jn = junta * (0.92 + 0.16 * g)[..., None]
    if musgo:
        q = (ss(0.52, 0.6, g) * musgo)[..., None]
        jn = jn * (1 - q) + rgb(0.62, 0.74, 0.42) * q
    h = junta_h + k * (0.45 + rn[..., 2] * 0.12) + k * ss(0, borda, e) * 0.16
    salva(nome, h, jn * (1 - k[..., None]) + pd * k[..., None], relevo, 5.0, 0.8)


def calcada(r):
    # pedra grande e gasta, quase de um tom só: o chão de cidade é fundo, quem salta é gente
    pedras(r, "calcada", 5, 6, 0.62, 24, rgb(0.86, 0.83, 0.78), 3.0, var=0.07, relevo=0.16, musgo=0.35, luz=0.07, som=0.06, cai=0.3)


def lajota(r):
    pedras(r, "lajota", 3, 4, 0.55, 28, rgb(0.70, 0.67, 0.63), 3.6, var=0.09, relevo=0.24, musgo=0.4, luz=0.11, som=0.11, cai=0.5)


def alvenaria(r):
    pedras(r, "alvenaria", 5, 7, 0.75, 22, rgb(0.50, 0.46, 0.46), 4.4, sx=0.78, var=0.32, relevo=0.6, luz=0.42, som=0.42)


def cantaria(r):
    pedras(r, "cantaria", 3, 5, 0.18, 24, rgb(0.52, 0.49, 0.50), 4.0, sx=0.6, warp=7, var=0.22, relevo=0.55, luz=0.36, som=0.34)


def pedra(r):
    # face lascada: planos grandes de tom parecido, com o fio de luz na quina
    _, e, rn, rel = voronoi(r, 4, 5, 0.95, 26)
    b, eb = noise(r, 30), blur(e, 2)
    fio = ss(1.0, 3.0, eb) * (1 - ss(4.0, 8.0, eb))
    lum = 0.95 + rn[..., 0] * 0.10 - rel[..., 1] * 0.10 + 0.05 * ss(0.46, 0.54, b) + fio * 0.09 * (rel[..., 1] < 0) - (1 - ss(0, 2.0, eb)) * 0.10
    salva("pedra", 0.5 + rel[..., 0] * (rn[..., 1] - 0.5) * 0.3 + rel[..., 1] * (rn[..., 2] - 0.5) * 0.3, tom(lum, (rn[..., 0] - 0.5) * 0.7 + fio * 0.5), 0.45, 5.0)


def reboco(r):
    # massa passada à colher: manchas largas de creme quente e sombra fria, um ou outro remendo
    b1, b2, b3 = noise(r, 70), noise(r, 34, 22), noise(r, 18, 12)
    lum = 0.95 + 0.07 * ss(0.44, 0.54, b1) + 0.05 * ss(0.5, 0.56, b2) - 0.05 * ss(0.6, 0.66, b3)
    n = 26
    h, col = 0.4 + b1 * 0.2, tom(lum, (b1 - 0.5) * 1.1)
    lm = 0.97 + r.random(n) * 0.06
    c = np.repeat(lm[:, None], 3, 1) * rgb(1.02, 1.0, 0.96)
    s = strokes(r, r.random(n) * N, r.random(n) * N, (r.random(n) - 0.5) * 0.9, 70 + r.random(n) * 80, 26 + r.random(n) * 20, (r.random(n) - 0.5) * 1.2, np.full(n, 0.7), np.full(n, 0.72), c, c, taper=0.5, ns=170, nw=60)
    col2, h2 = col.copy(), h.copy()
    splat(h2, col2, s)
    col = col * 0.62 + col2 * 0.38
    salva("reboco", h * 0.8 + h2 * 0.2, col, 0.3, 7.0)


def madeira(r):
    # três tábuas: veio em poucas faixas largas, fio de luz em cima, sombra funda embaixo
    ph = N / 3
    p = np.floor(Y / ph).astype(int) % 3
    fy = Y / ph - np.floor(Y / ph)
    R = r.random((3, 4))
    ond = (noise(r, 90, 30) - 0.5) * 26
    from scipy.ndimage import map_coordinates
    g = map_coordinates(noise(r, 150, 5.5), [Y + ond, X], order=1, mode="wrap")
    g2 = map_coordinates(noise(r, 90, 3.0), [Y + ond, X], order=1, mode="wrap")
    lum = 0.90 + R[p, 0] * 0.12 + 0.10 * ss(0.50, 0.56, g) - 0.10 * (1 - ss(0.36, 0.43, g)) - 0.11 * ss(0.68, 0.72, g2)
    lum *= 1.08 - fy * 0.18
    ed = np.minimum(fy, 1 - fy) * ph
    lum *= 1 + 0.30 * ss(3, 6, fy * ph) * (1 - ss(8, 13, fy * ph)) - 0.55 * (1 - ss(1.5, 6, ed)) - 0.2 * (1 - ss(6, 22, (1 - fy) * ph))
    for i in range(3):
        kx, ky = r.random() * N, (i + 0.35 + r.random() * 0.3) * ph
        d = np.hypot(((X - kx + N / 2) % N - N / 2) * 0.55, Y - ky) / 13
        lum *= 1 - 0.32 * (1 - ss(0.6, 1.0, d)) + 0.14 * ss(0.9, 1.1, d) * (1 - ss(1.3, 1.7, d))
    salva("madeira", ss(1, 7, ed) * 0.6 + g * 0.3, tom(lum, (lum - 0.95) * 4 + (R[p, 1] - 0.5)), 0.5, 4.0, 0.9)


def fiadas(r, nome, cols, rows, reta):
    """telha de barro (ponta redonda) ou tabuinha (ponta reta e torta): grande, uma a uma"""
    cw, rh = N / cols, N / rows
    h, col = np.zeros((N, N)), np.ones((N, N, 3))
    J = r.random((rows, cols, 6))
    best = np.full((N, N), -1.0)
    for j in range(rows + 2):
        jj = j % rows
        for i in range(-1, cols + 1):
            q = J[jj, i % cols]
            cx, hw = (i + 0.5 + (0.5 if jj % 2 else 0)) * cw + (q[0] - 0.5) * 6, cw * (0.5 - (q[4] * 0.03 if reta else 0.005))
            top, L = (j - 1) * rh, rh * 1.4 + (q[1] - 0.5) * rh * (0.22 if reta else 0.12)
            xs, ys = np.meshgrid(np.arange(int(cx - hw - 1), int(cx + hw + 2)), np.arange(int(top), int(top + L + 2)))
            u, v = (xs - cx) / hw, (ys - top) / L
            lim = 1 - (q[2] - 0.5) * 0.14 * u - (np.abs(u) ** 6) * 0.05 if reta else 1 - 0.36 * (1 - np.sqrt(np.clip(1 - u ** 2, 0, 1)))
            m = (np.abs(u) < 1) & (v < lim) & (v >= 0)
            u, v, lm = u[m], v[m], lim[m]
            yy, xx = ys[m] % N, xs[m] % N
            ponta = (lm - v) * L  # px até a beirada de baixo
            lado = (1 - np.abs(u)) * hw
            # corpo: escuro onde some debaixo da de cima, clareia até a ponta; fio de luz na beirada, lado direito na sombra
            lum = (0.86 + q[3] * 0.24) * (0.74 + 0.36 * ss(0.28, 0.95, v))
            fio = ss(1.5, 4, ponta) * (1 - ss(5, 10, ponta))
            lum = lum * (1 + 0.30 * fio) * (1 - 0.24 * ss(0.35, 1.0, u)) * (1 + 0.10 * ss(0.3, 0.9, -u)) * (1 - 0.45 * (1 - ss(0.5, 4.5, lado)))
            w = (q[2] - 0.5) * 1.5 + fio * 0.8 - (1 - ss(0.3, 0.6, v)) * 0.6
            c = tom(lum, w)
            o = v >= best[yy, xx]
            best[yy[o], xx[o]] = v[o]
            col[yy[o], xx[o]] = c[o]
            h[yy[o], xx[o]] = (0.1 + v * 0.5 + (0 if reta else 0.2 * np.sqrt(np.clip(1 - u ** 2, 0, 1))))[o]
    salva(nome, h, col, 0.55, 4.0, 0.8)


def telha(r):
    fiadas(r, "telha", 6, 5, False)


def lasca(r):
    fiadas(r, "lasca", 6, 5, True)


def palha(r):
    # feixes largos em quatro fiadas, com a ponta clara e a sombra da fiada de cima
    n = 620
    h, col = np.zeros((N, N)), np.ones((N, N, 3)) * rgb(0.62, 0.54, 0.44)
    row = r.integers(0, 4, n)
    y0 = row * (N / 4) - 6 + r.random(n) * 26
    c = (0.88 + 0.24 * r.random(n))[:, None] * np.where(r.random(n)[:, None] > 0.5, rgb(1.06, 1.0, 0.86), rgb(1.0, 0.97, 0.94))
    z = 0.2 + r.random(n) * 0.3
    splat(h, col, strokes(r, r.random(n) * N, y0, np.pi / 2 + (r.random(n) - 0.5) * 0.34, 118 + r.random(n) * 50, 15 + r.random(n) * 9, (r.random(n) - 0.5) * 0.25, z, z + 0.35, c * 0.66, c * 1.12, taper=0.55, ns=180, nw=26))
    salva("palha", h, col, 0.45, 4.5, 0.9)


def folhico(r):
    # folha grande e pouca, quase do mesmo tom: tapete de outono, não confete
    h = noise(r, 30) * 0.2
    col = tom(0.84 + 0.08 * noise(r, 24), np.full((N, N), 0.3)) * rgb(1.0, 0.92, 0.82)
    pal = np.array([[1.0, 0.92, 0.78], [0.94, 0.84, 0.72], [1.06, 0.99, 0.82], [0.90, 0.88, 0.74]])
    splat(h, col, leaves(r, 120, (30, 44), (0.12, 0.4), pal * 0.86, dark=0.9))
    splat(h, col, leaves(r, 85, (32, 48), (0.45, 0.9), pal * 1.04, dark=0.92))
    salva("folhico", h, col, 0.3, 4.5, 0.9)


def cascalho(r):
    # areia batida com pedra miúda em grupos: clara, calma, sem salpico
    b1, b2 = noise(r, 24, 14), noise(r, 60)
    col = tom(0.97 + 0.05 * ss(0.46, 0.54, b1), (b1 - 0.4) * 0.6) * rgb(1, 0.95, 0.84)
    h = 0.4 + b1 * 0.16
    for nx, p, q in ((14, 0.30, 0.30), (8, 0.20, 0.27)):
        _, e, rn, rel = voronoi(r, nx, nx, 0.9, 5)
        rad = q * (0.55 + rn[..., 1] * 0.45)
        d = np.hypot(rel[..., 0], rel[..., 1] * 1.2) / rad
        tem = rn[..., 0] < p * ss(0.35, 0.6, b2) * 1.5
        lz = np.clip(-(rel[..., 0] * 0.42 + rel[..., 1] * 0.9) / rad, -1, 1)
        col = col * (1 - 0.16 * tem * (1 - ss(1.0, 1.4, np.hypot(rel[..., 0] - 0.05, rel[..., 1] * 1.2 - 0.07) / rad)))[..., None]
        m = tem & (d < 1)
        col = np.where(m[..., None], tom(0.95 + 0.14 * lz + rn[..., 2] * 0.08, lz * 0.6 - 0.2), col)
        h = np.where(m, 0.66 + np.sqrt(np.clip(1 - d ** 2, 0, 1)) * 0.2, h)
    salva("cascalho", h, col, 0.35, 4.0)


def rocha(r):
    # lajes largas de encosta, partidas na horizontal
    _, e, rn, rel = voronoi(r, 4, 6, 0.85, 22, sx=0.62, brick=True)
    e = blur(e, 2.2)
    k = ss(1.0, 4.5, e)
    v, w = volume(e - 2, 26, 0.24, 0.26, 5.0)
    b = noise(r, 26)
    lum = (0.92 + rn[..., 0] * 0.15) * (1 - rel[..., 1] * 0.16) * (0.97 + 0.07 * ss(0.46, 0.54, b)) * v
    col = tom(lum, w + (rn[..., 1] - 0.5) * 0.9)
    jn = rgb(0.66, 0.62, 0.62) * np.ones((N, N, 1))
    salva("rocha", 0.3 + k * (0.4 + rn[..., 2] * 0.2) + rel[..., 1] * (rn[..., 3] - 0.5) * 0.3, jn * (1 - k[..., None]) + col * k[..., None], 0.7, 5.0, 0.85)


def tijolo(r):
    # treze centímetros viram vinte: tijolo grande, torto, cada um de um tom
    rows, cols = 9, 6
    rh, cw = N / rows, N / cols
    wx, wy = X + (noise(r, 18) - 0.5) * 9, Y + (noise(r, 18) - 0.5) * 9
    j = np.floor(wy / rh).astype(int) % rows
    fx = (wx / cw + (j % 2) * 0.5) % cols
    i = np.floor(fx).astype(int) % cols
    u, vv = fx - np.floor(fx), wy / rh - np.floor(wy / rh)
    e = blur(np.minimum(np.minimum(u, 1 - u) * cw, np.minimum(vv, 1 - vv) * rh), 1.8)
    R = r.random((rows, cols, 4))[j, i]
    k = ss(2.0, 5.0, e)
    v, w = volume(e - 2.6, 16, 0.30, 0.30, 4.0)
    col = tom((0.86 + R[..., 0] * 0.26) * (1.06 - vv * 0.14) * v, w + (R[..., 1] - 0.5) * 1.4)
    salva("tijolo", 0.2 + k * (0.5 + R[..., 2] * 0.12), rgb(0.72, 0.68, 0.70) * (1 - k[..., None]) + col * k[..., None], 0.5, 4.0, 0.85)


def casca(r):
    # placas compridas de casca (o tronco corre em x), com sulco escuro entre elas
    wy = noise(r, 60, 24)
    _, e, rn, rel = voronoi(r, 3, 8, 0.9, 30, sx=0.32, brick=True)
    e = blur(e, 2.0)
    k = ss(1.5, 7.0, e)
    v, w = volume(e - 2, 18, 0.26, 0.28, 5.0)
    g = noise(r, 44, 5)
    lum = (0.90 + rn[..., 0] * 0.18) * (0.95 + 0.10 * ss(0.47, 0.55, g)) * v
    col = tom(lum, w + (rn[..., 1] - 0.5) * 0.9 + (wy - 0.5) * 0.6)
    salva("casca", 0.2 + k * (0.5 + rn[..., 2] * 0.15), rgb(0.58, 0.52, 0.52) * (1 - k[..., None]) + col * k[..., None], 0.7, 4.5, 0.88)


def arada(r):
    # leira larga e macia, com torrão pintado na crista
    f = 0.5 - 0.5 * np.cos((Y + (noise(r, 40) - 0.5) * 18) / N * 2 * np.pi * 4)
    b = noise(r, 20, 9)
    lum = 0.80 + 0.26 * ss(0.15, 0.9, f) + 0.07 * ss(0.5, 0.58, b) * f - 0.05 * ss(0.58, 0.64, noise(r, 14, 8))
    salva("arada", f * 0.6 + b * 0.2, tom(lum, (f - 0.45) * 1.2) * rgb(1, 0.92, 0.82), 0.5, 5.0, 0.92)


def pano(r):
    # dobra larga pintada, sem trama
    f, g = noise(r, 70, 24), noise(r, 30, 60)
    salva("pano", f * 0.4 + g * 0.2, tom(0.94 + 0.09 * ss(0.44, 0.56, f) + 0.04 * ss(0.5, 0.58, g), (f - 0.5) * 0.9), 0.3, 6.0, 0.95)


ALL = [grama, terra, folhico, calcada, lajota, pedra, cantaria, alvenaria, reboco, madeira, telha, lasca, palha, cascalho, rocha, tijolo, casca, arada, pano]
if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    for f in ALL:
        if not args or f.__name__ in args:
            f(np.random.default_rng(sum(ord(c) * 31 ** i for i, c in enumerate(f.__name__)) % 2 ** 32))
            print("ok", f.__name__, flush=True)
    for a in sys.argv[1:]:
        if a.startswith("--prova="):
            prova(a[8:], [f.__name__ for f in ALL])
