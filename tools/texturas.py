#!/usr/bin/env python3
"""Pinta as texturas próprias do Valdera Clássico (nada de foto, nada baixado).

Cada superfície nasce de um mapa de ALTURA (pedra, junta, veio, folha…) e de uma cor pintada por
cima dele. As mesmas regras valem pra todas — é isso que dá unidade ao jogo:
  * a junta/fresta escurece e a quina clareia (pincelada de volume);
  * luz vindo de cima à esquerda, de leve, já pintada na cor;
  * manchas largas de tom quente/frio, sem ruído fino;
  * um filtro de mediana junta os pixels em pinceladas.

Saída: src/assets/surf/<nome>.webp, 1024×1024 em quatro quadros de 512:
  cor (modulação em volta de 50%) | inclinação em x
  inclinação em y                  | altura
Uso: /usr/bin/python3 tools/texturas.py [nomes…]   (precisa de numpy, scipy e pillow)
"""
import os, sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, median_filter, map_coordinates
from scipy.spatial import cKDTree

N = 512
OUT = os.path.join(os.path.dirname(__file__), "..", "src", "assets", "surf")
Y, X = np.mgrid[0:N, 0:N].astype(np.float32)


# ---------------------------------------------------------------- ferramentas
def blur(a, s):
    return gaussian_filter(a, s, mode="wrap")


def norm(a):
    return (a - a.min()) / (a.max() - a.min() + 1e-9)


def noise(r, s, sy=None):
    """ruído suave sem emenda, 0..1; s = tamanho da mancha em pixels"""
    a = gaussian_filter(r.standard_normal((N, N)), (sy or s, s), mode="wrap")
    a = a / a.std()
    return np.clip(a * 0.22 + 0.5, 0, 1)


def fbm(r, s, oct=4, gain=0.5):
    a, k, t = np.zeros((N, N)), 1.0, 0.0
    for _ in range(oct):
        a += (noise(r, s) - 0.5) * k
        t += k
        k *= gain
        s = max(0.8, s / 2)
    return np.clip(a / t * 1.6 + 0.5, 0, 1)


def ss(a, b, t):
    c = np.clip((t - a) / (b - a), 0, 1)
    return c * c * (3 - 2 * c)


def voronoi(r, nx, ny, jit=0.75, warp=0.0, sx=1.0, brick=False):
    """células sem emenda: devolve (id, distância até a borda em px, rnd por célula, vetor do centro)"""
    cw, ch = N / nx, N / ny
    pts = []
    for j in range(ny):
        for i in range(nx):
            ox = 0.5 if (brick and j % 2) else 0.0
            pts.append(((i + 0.5 + ox + (r.random() - 0.5) * jit) * cw, (j + 0.5 + (r.random() - 0.5) * jit) * ch))
    pts = np.array(pts) % N
    n = len(pts)
    all_p = np.concatenate([pts + np.array([a * N, b * N]) for a in (-1, 0, 1) for b in (-1, 0, 1)])
    qx, qy = X.copy(), Y.copy()
    if warp:
        qx += (noise(r, 14) - 0.5) * warp
        qy += (noise(r, 14) - 0.5) * warp
    sc = np.array([sx, 1.0])
    t = cKDTree(all_p * sc)
    q = np.stack([qx.ravel(), qy.ravel()], 1) * sc
    d, k = t.query(q, k=3)
    a, b = all_p[k[:, 0]] * sc, all_p[k[:, 1]] * sc
    c = all_p[k[:, 2]] * sc

    def edge(a, b):
        m = (a + b) / 2
        v = b - a
        L = np.linalg.norm(v, axis=1) + 1e-6
        return np.abs(((m - q) * v).sum(1) / L)

    e = np.minimum(edge(a, b), edge(a, c)).reshape(N, N)
    cid = (k[:, 0] % n).reshape(N, N)
    rel = ((q - a) / np.array([cw, ch])).reshape(N, N, 2)
    return cid, e, r.random((n, 4))[cid], rel


def splat(h, col, items):
    """carimba traços (x, y, z, cor) já amostrados: quem é mais alto cobre"""
    x, y, z, c = items
    xi, yi = np.floor(x).astype(int) % N, np.floor(y).astype(int) % N
    o = np.argsort(z)
    xi, yi, z, c = xi[o], yi[o], z[o], c[o]
    m = z > h[yi, xi]
    h[yi[m], xi[m]] = z[m]
    col[yi[m], xi[m]] = c[m]


def strokes(r, x0, y0, ang, L, W, bend, z0, z1, c0, c1, taper=1.0, ns=44, nw=9):
    """lâminas curvas que afinam: arrays por lâmina → amostras"""
    n = len(x0)
    t = np.linspace(0, 1, ns)[None, :, None]
    s = np.linspace(-1, 1, nw)[None, None, :]
    a = ang[:, None, None] + bend[:, None, None] * t
    # integra a curva aproximando pela direção média
    am = ang[:, None, None] + bend[:, None, None] * t * 0.5
    px = x0[:, None, None] + np.cos(am) * L[:, None, None] * t
    py = y0[:, None, None] + np.sin(am) * L[:, None, None] * t
    w = W[:, None, None] * (1 - t ** 2.2 * taper) * 0.5
    px = px - np.sin(a) * w * s
    py = py + np.cos(a) * w * s
    prof = 1 - np.abs(s) * 0.35
    z = (z0[:, None, None] * (1 - t) + z1[:, None, None] * t) + prof * 0.05
    # nervura: um lado claro, outro escuro
    k = (0.72 + 0.4 * t) * (1 + 0.10 * np.sign(s) * (np.abs(s) > 0.2))
    c = (c0[:, None, None, :] * (1 - t[..., None]) + c1[:, None, None, :] * t[..., None]) * k[..., None]
    z = np.broadcast_to(z, px.shape)
    return px.ravel(), py.ravel(), z.ravel(), c.reshape(-1, 3)


def leaves(r, n, size, z, pal, dark=0.75):
    """folhas caídas (losango arredondado com nervura)"""
    m = 56
    u, v = np.meshgrid(np.linspace(-1, 1, m), np.linspace(-1, 1, m))
    ins = np.abs(v) < (1 - np.abs(u) ** 1.7) * 0.52
    u, v = u[ins][None, :], v[ins][None, :]
    a = r.random(n)[:, None] * 6.283
    s = (size[0] + r.random(n) * (size[1] - size[0]))[:, None]
    cx, cy = r.random(n)[:, None] * N, r.random(n)[:, None] * N
    x = cx + (u * np.cos(a) - v * np.sin(a)) * s
    y = cy + (u * np.sin(a) + v * np.cos(a)) * s
    zz = z[0] + r.random(n)[:, None] * (z[1] - z[0]) + (0.3 - np.abs(v)) * 0.08 + u * 0.03
    c = pal[r.integers(0, len(pal), n)][:, None, :] * (dark + r.random(n)[:, None, None] * (1.15 - dark))
    rib = (np.abs(v) < 0.05)[..., None]
    side = (1 + 0.12 * np.sign(v))[..., None]
    c = c * side * np.where(rib, 1.18, 1.0)
    return x.ravel(), y.ravel(), np.broadcast_to(zz, x.shape).ravel(), np.broadcast_to(c, x.shape + (3,)).reshape(-1, 3)


def rgb(*v):
    return np.array(v, dtype=np.float64)


def tint(shape_or_val, warm, k=1.0):
    """tom: warm em −1 (frio) … +1 (quente)"""
    w = np.asarray(warm)[..., None] * k
    return np.asarray(shape_or_val)[..., None] * (1 + w * np.where(w > 0, rgb(0.09, 0.01, -0.13), rgb(0.06, 0.01, -0.055)))


def finish(name, h, col, relief=1.0, cav=1.0, light=0.35, soft=5, spread=6.0):
    """regras comuns: fresta escura, quina clara, luz de cima à esquerda, pincelada; depois normaliza"""
    h = h.astype(np.float64)
    fine = h - blur(h, spread)
    wide = h - blur(h, spread * 4)
    k = 1 + np.clip(fine * 1.6, -0.45, 0.28) * cav + np.clip(wide * 0.6, -0.2, 0.14) * cav
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 0.5
    gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 0.5
    k *= 1 + np.clip((gx * 0.5 + gy * 0.85) * 5, -0.3, 0.3) * light
    c = col * k[..., None]
    if soft:
        med = np.stack([median_filter(c[..., i], size=soft, mode="wrap") for i in range(3)], -1)
        c = med * 0.8 + c * 0.2
    m = c.reshape(-1, 3).mean(0)
    # média neutra: quem manda na cor é a tinta do modelo; a variação de tom fica
    c = c / m * 0.5
    c = np.clip(0.5 + (c - 0.5), 0, 1)
    s = relief * 9.0
    hs = blur(h, 0.8)
    gx = (np.roll(hs, -1, 1) - np.roll(hs, 1, 1)) * 0.5 * s
    gy = (np.roll(hs, -1, 0) - np.roll(hs, 1, 0)) * 0.5 * s
    nx, ny = np.clip(-gx * 0.5 + 0.5, 0, 1), np.clip(-gy * 0.5 + 0.5, 0, 1)
    im = np.zeros((N * 2, N * 2, 3))
    im[:N, :N] = c
    im[:N, N:] = nx[..., None]
    im[N:, :N] = ny[..., None]
    im[N:, N:] = norm(h)[..., None]
    os.makedirs(OUT, exist_ok=True)
    Image.fromarray((im * 255 + 0.5).astype(np.uint8)).save(os.path.join(OUT, name + ".webp"), quality=84, method=6)


# ---------------------------------------------------------------- superfícies
def grama(r):
    h = fbm(r, 40) * 0.12
    col = np.ones((N, N, 3)) * rgb(0.42, 0.52, 0.26)
    nt = 230
    tx, ty = r.random(nt) * N, r.random(nt) * N
    tone = r.random(nt)
    per = 17
    i = np.repeat(np.arange(nt), per)
    n = len(i)
    ang = -np.pi / 2 + (r.random(n) - 0.5) * 2.9
    L = 26 + r.random(n) * 34
    W = 6.5 + r.random(n) * 4
    z0 = 0.10 + tone[i] * 0.22
    z1 = z0 + 0.28 + r.random(n) * 0.25
    g0 = rgb(0.38, 0.50, 0.24) * (0.95 + 0.1 * r.random(n))[:, None]
    warm = (tone[i] - 0.5)[:, None]
    g1 = (rgb(0.62, 0.72, 0.34) + warm * rgb(0.16, 0.05, -0.08)) * (0.9 + 0.2 * r.random(n))[:, None]
    splat(h, col, strokes(r, tx[i] + (r.random(n) - 0.5) * 16, ty[i] + (r.random(n) - 0.5) * 12, ang, L, W, (r.random(n) - 0.5) * 1.2, z0, z1, g0, g1))
    col *= (0.93 + 0.14 * noise(r, 45))[..., None]
    base = col.mean((0, 1))
    col = base + (col - base) * 0.72  # contraste contido: o chão não disputa com o personagem
    finish("grama", h, col, relief=0.8, cav=0.55, light=0.2, soft=3)


def terra(r):
    h = fbm(r, 46, 5) * 0.55
    col = tint(0.92 + 0.16 * noise(r, 50), (noise(r, 36) - 0.5) * 2, 0.7) * rgb(1, 0.86, 0.68)
    # placas de terra seca, bem de leve
    h += fbm(r, 12, 3) * 0.16
    _, e, rn, _ = voronoi(r, 4, 4, 0.9, 40)
    h -= (1 - ss(0, 5, e)) * 0.07 * ss(0.5, 0.62, noise(r, 40))
    # pedrinhas
    _, e, rn, rel = voronoi(r, 22, 22, 0.95, 5)
    peb = (rn[..., 0] < 0.10 * (0.1 + 1.6 * noise(r, 40))) & (np.hypot(rel[..., 0], rel[..., 1]) < 0.2 + rn[..., 1] * 0.2)
    dome = np.sqrt(np.clip(1 - (np.hypot(rel[..., 0], rel[..., 1]) / (0.2 + rn[..., 1] * 0.2)) ** 2, 0, 1))
    h = np.where(peb, h + 0.1 + dome * 0.22, h)
    col = np.where(peb[..., None], tint(0.80 + rn[..., 2] * 0.2, rn[..., 3] - 0.5), col)
    finish("terra", h, col, relief=0.95, cav=0.9)


def folhico(r):
    h = fbm(r, 30, 5) * 0.35
    col = tint(0.6 + 0.2 * noise(r, 24), np.full((N, N), 0.3)) * rgb(1, 0.85, 0.62)
    n = 60
    tw = strokes(r, r.random(n) * N, r.random(n) * N, r.random(n) * 6.28, 30 + r.random(n) * 60, 4 + r.random(n) * 3, (r.random(n) - 0.5) * 0.8,
                 np.full(n, 0.42), np.full(n, 0.5), np.tile(rgb(0.5, 0.38, 0.27), (n, 1)), np.tile(rgb(0.62, 0.5, 0.36), (n, 1)), taper=0.6)
    splat(h, col, tw)
    pal = np.array([[0.80, 0.58, 0.32], [0.70, 0.46, 0.25], [0.88, 0.70, 0.40], [0.60, 0.55, 0.30], [0.64, 0.38, 0.22]])
    low = leaves(r, 700, (11, 20), (0.12, 0.34), pal * 0.62)
    splat(h, col, low)
    splat(h, col, leaves(r, 620, (12, 23), (0.3, 0.85), pal))
    finish("folhico", h, col, relief=0.8, cav=0.8, soft=3)


def cascalho(r):
    h = fbm(r, 30, 5) * 0.3
    col = tint(0.95 + 0.1 * noise(r, 40), np.full((N, N), 0.5)) * rgb(1, 0.93, 0.78)
    for nx, p, rr, up in ((30, 0.5, 0.42, 0.16), (15, 0.4, 0.42, 0.34)):
        _, e, rn, rel = voronoi(r, nx, nx, 0.8, 4)
        rad = rr * (0.6 + rn[..., 1] * 0.5)
        d = np.hypot(rel[..., 0], rel[..., 1] * (1 + rn[..., 3] * 0.5)) / rad
        m = (rn[..., 0] < p) & (d < 1)
        h = np.where(m, np.maximum(h, 0.15 + np.sqrt(np.clip(1 - d ** 2, 0, 1)) * up + rn[..., 2] * 0.05), h)
        col = np.where(m[..., None], tint(0.72 + rn[..., 2] * 0.5, (rn[..., 3] - 0.5) * 2), col)
    finish("cascalho", h, col, relief=1.0, cav=0.9)


def calcada(r):
    # chão de cidade: calmo de propósito. Pedras maiores, quase do mesmo tom, junta rasa: quem tem que saltar é gente e monstro
    cid, e, rn, rel = voronoi(r, 7, 8, 0.5, 9, brick=True)
    e = blur(e, 1.2)
    dome = ss(0.5, 13, e)
    grain = fbm(r, 9, 3)
    h = dome * (0.72 + rn[..., 0] * 0.16) + (grain - 0.5) * 0.09 * dome
    # inclinação própria de cada pedra
    h += dome * (rel[..., 0] * (rn[..., 1] - 0.5) + rel[..., 1] * (rn[..., 2] - 0.5)) * 0.16
    stone = tint(0.93 + rn[..., 0] * 0.11, (rn[..., 1] - 0.5) * 0.7) * (0.97 + 0.06 * grain)[..., None]
    gr = tint(0.80 + 0.06 * noise(r, 12), np.full((N, N), 0.5))
    moss = ss(0.6, 0.76, noise(r, 34)) * 0.45
    gr = gr * (1 - moss[..., None]) + rgb(0.60, 0.68, 0.48) * moss[..., None]
    k = ss(1.0, 4.5, e)[..., None]
    h += (1 - k[..., 0]) * moss * 0.16
    finish("calcada", h, gr * (1 - k) + stone * k, relief=0.7, cav=0.22)


def lajota(r):
    cid, e, rn, rel = voronoi(r, 4, 5, 0.7, 10, brick=True)
    e = blur(e, 1.0)
    grain = fbm(r, 16, 4)
    k = ss(2, 7, e)
    h = k * (0.7 + rn[..., 0] * 0.1) + (grain - 0.5) * 0.12 * k + k * rel[..., 0] * (rn[..., 1] - 0.5) * 0.12
    # lascas nas quinas e trincas
    h -= k * ss(0.6, 0.75, noise(r, 7)) * 0.05
    stone = tint(0.86 + rn[..., 0] * 0.22, (rn[..., 1] - 0.5) * 1.6) * (0.9 + 0.2 * grain)[..., None]
    moss = ss(0.5, 0.65, noise(r, 28))[..., None]
    gr = rgb(0.55, 0.5, 0.42) * (1 - moss) + rgb(0.45, 0.58, 0.28) * moss
    finish("lajota", h, gr * (1 - k[..., None]) + stone * k[..., None], relief=1.1, cav=0.5)


def arada(r):
    w = Y + (noise(r, 30) - 0.5) * 26
    f = 0.5 - 0.5 * np.cos(w / N * 2 * np.pi * 4)
    h = f ** 0.8 * 0.42 + fbm(r, 16, 4) * 0.32
    _, e, rn, _ = voronoi(r, 26, 26, 0.9, 6)
    h += ss(0, 5, e) * (rn[..., 0] > 0.45) * 0.12 * f
    col = tint(0.80 + 0.28 * f, (noise(r, 26) - 0.4) * 1.5) * rgb(1, 0.82, 0.64)
    finish("arada", h, col, relief=1.2, cav=0.8)


def rocha(r):
    # camadas quase horizontais, partidas em blocos: cada bloco com a própria face
    w = (noise(r, 60) - 0.5) * 50
    h, col = np.zeros((N, N)), np.zeros((N, N, 3))
    cid, e, rn, rel = voronoi(r, 5, 9, 0.85, 26, sx=0.62, brick=True)
    e = blur(e, 1.0)
    facet = rel[..., 0] * (rn[..., 0] - 0.5) * 0.9 + rel[..., 1] * (rn[..., 1] - 0.35) * 0.8
    _, e2, rn2, rel2 = voronoi(r, 11, 17, 0.9, 16, sx=0.7)
    facet += (rel2[..., 0] * (rn2[..., 0] - 0.5) + rel2[..., 1] * (rn2[..., 1] - 0.5)) * 0.28
    grain = fbm(r, 14, 4)
    h = 0.35 + rn[..., 2] * 0.28 + facet * 0.5 + (grain - 0.5) * 0.16
    h -= (1 - ss(0, 5, e)) * 0.26 + (1 - ss(0, 3, blur(e2, 0.8))) * 0.05
    col = tint(0.88 + rn[..., 2] * 0.24, (rn[..., 3] - 0.5) * 1.6) * (0.88 + 0.24 * grain)[..., None]
    lich = ss(0.63, 0.72, noise(r, 22))[..., None] * 0.35
    col = col * (1 - lich) + rgb(0.86, 0.9, 0.62) * lich
    finish("rocha", h, col, relief=1.6, cav=0.5)


def pedra(r):
    # pedra lavrada sem junta: pra blocos modelados um a um e pedregulhos
    grain = fbm(r, 26, 5)
    _, e, rn, rel = voronoi(r, 6, 6, 0.95, 34)
    facet = rel[..., 0] * (rn[..., 0] - 0.5) + rel[..., 1] * (rn[..., 1] - 0.5)
    h = 0.5 + facet * 0.34 + (grain - 0.5) * 0.34
    pits = ss(0.66, 0.74, noise(r, 5)) * ss(0.45, 0.6, noise(r, 30))
    h -= pits * 0.12 + (1 - ss(0, 3, blur(e, 1))) * 0.05
    col = tint(0.90 + 0.2 * grain, (noise(r, 44) - 0.5) * 1.8)
    lich = ss(0.64, 0.73, noise(r, 20))[..., None] * 0.3
    col = col * (1 - lich) + rgb(0.88, 0.93, 0.66) * lich
    finish("pedra", h, col, relief=1.1, cav=0.8)


def blocos(rnd, name, rows, wmin, wmax, gap, rough, round_, moss_k, relief):
    """parede de pedra em fiadas: rows fiadas, largura variada"""
    r = rnd
    ex, cid, rn = np.zeros((N, N)), np.zeros((N, N), int), np.zeros((N, N, 4))
    rel = np.zeros((N, N, 2))
    wx = X + (noise(r, 16) - 0.5) * rough * 2
    wy = Y + (noise(r, 16) - 0.5) * rough * 2
    rh = N / rows
    ri = np.floor(wy / rh).astype(int) % rows
    fy = wy / rh - np.floor(wy / rh)
    for j in range(rows):
        cuts = [0.0]
        while cuts[-1] < N - wmin * 1.2:
            cuts.append(min(N, cuts[-1] + wmin + r.random() * (wmax - wmin)))
        if N - cuts[-1] < wmin * 0.7:
            cuts.pop()
        cuts = np.array(cuts)
        off = r.random() * N
        m = ri == j
        px = (wx[m] - off) % N
        i = np.searchsorted(cuts, px, side="right") - 1
        a, b = cuts[i], np.append(cuts, N)[i + 1]
        dx = np.minimum(px - a, b - px)
        dy = np.minimum(fy[m], 1 - fy[m]) * rh
        # canto arredondado
        q = round_
        ddx, ddy = np.clip(q - dx, 0, q), np.clip(q - dy, 0, q)
        ex[m] = np.where((dx < q) & (dy < q), q - np.hypot(ddx, ddy), np.minimum(dx, dy))
        R = r.random((len(cuts) + 1, 4))
        rn[m] = R[i]
        rel[m] = np.stack([(px - (a + b) / 2) / (b - a), fy[m] - 0.5], 1)
    e = blur(ex, 0.9)
    k = ss(gap * 0.5, gap * 0.5 + 6, e)
    grain = fbm(r, 11, 4)
    h = k * (0.62 + rn[..., 0] * 0.22) + k * (rel[..., 0] * (rn[..., 1] - 0.5) + rel[..., 1] * (rn[..., 2] - 0.5)) * 0.3 + (grain - 0.5) * 0.16 * k
    chips = ss(0.64, 0.72, noise(r, 6)) * k
    h -= chips * 0.08
    st = tint(0.80 + rn[..., 0] * 0.32, (rn[..., 3] - 0.5) * 2) * (0.9 + 0.2 * grain)[..., None] * (1.06 - 0.16 * (rel[..., 1] + 0.5))[..., None]
    mk = (ss(0.52, 0.66, noise(r, 30)) * moss_k)[..., None]
    gr = rgb(0.66, 0.62, 0.57) * (1 - mk) + rgb(0.44, 0.56, 0.28) * mk
    mg = mk * ss(0.0, 0.5, rel[..., 1])[..., None] * 0.6
    st = st * (1 - mg) + rgb(0.56, 0.7, 0.36) * mg
    finish(name, h, gr * (1 - k[..., None]) + st * k[..., None], relief=relief, cav=0.4)


def cantaria(r):
    blocos(r, "cantaria", 6, 90, 170, 5, 3, 9, 0.7, 1.25)


def alvenaria(r):
    cid, e, rn, rel = voronoi(r, 8, 11, 0.8, 9, sx=0.75, brick=True)
    e = blur(e, 1.0)
    k = ss(2, 9, e)
    grain = fbm(r, 9, 3)
    h = k * (0.6 + rn[..., 0] * 0.3) + k * (rel[..., 0] * (rn[..., 1] - 0.5) + rel[..., 1] * (rn[..., 2] - 0.5)) * 0.5 + (grain - 0.5) * 0.12
    st = tint(0.74 + rn[..., 0] * 0.42, (rn[..., 3] - 0.45) * 2.4) * (0.9 + 0.2 * grain)[..., None]
    gr = rgb(0.80, 0.74, 0.64) * (0.75 + 0.2 * noise(r, 10))[..., None]
    finish("alvenaria", h, gr * (1 - k[..., None]) + st * k[..., None], relief=1.2, cav=0.35)


def tijolo(r):
    blocos(r, "tijolo", 14, 62, 76, 4, 2, 4, 0.0, 1.1)


def reboco(r):
    # colher de pedreiro: arcos largos e baixos, mancha de umidade, poucas trincas
    h = np.zeros((N, N))
    n = 150
    x0, y0 = r.random(n) * N, r.random(n) * N
    a = r.random(n) * 6.28
    col0 = np.ones((N, N, 3))
    lum = 0.95 + r.random(n) * 0.1
    st = strokes(r, x0, y0, a, 60 + r.random(n) * 80, 46 + r.random(n) * 34, (r.random(n) - 0.5) * 2, r.random(n) * 0.8, r.random(n) * 0.8,
                 np.repeat(lum[:, None], 3, 1), np.repeat(lum[:, None], 3, 1), taper=0.4, ns=150, nw=100)
    st = (st[0], st[1], st[2], np.repeat(np.repeat(lum, 150 * 100)[:, None], 3, 1))
    splat(h, col0, st)
    h = blur(h, 2.2) * 0.35 + fbm(r, 24, 4) * 0.3
    col = np.stack([blur(col0[..., i], 2.5) for i in range(3)], -1)
    blot = noise(r, 50)
    col = col * tint(0.93 + 0.14 * blot, (noise(r, 60) - 0.5) * 1.6, 0.6)
    _, e, rn, _ = voronoi(r, 3, 3, 0.9, 60)
    crack = (1 - ss(0.4, 2.2, e)) * ss(0.5, 0.6, noise(r, 40))
    h -= crack * 0.25
    col *= (1 - crack * 0.25)[..., None]
    finish("reboco", h, col, relief=0.75, cav=0.7, light=0.5)


def madeira(r):
    # veio ao longo de x: três tábuas por repetição, nós e fendas
    planks = 3
    ph = N / planks
    p = np.floor(Y / ph).astype(int)
    fy = Y / ph - p
    R = r.random((planks, 6))
    h, col = np.zeros((N, N)), np.ones((N, N, 3))
    warp = np.zeros((N, N))
    knots = [(r.random() * N, (i + 0.25 + r.random() * 0.5) * ph, 9 + r.random() * 9) for i in range(planks) for _ in range(2)]
    kn = np.zeros((N, N))
    for kx, ky, kr in knots:
        dx = (X - kx + N / 2) % N - N / 2
        dy = Y - ky
        m = p == int(ky // ph)
        d = np.hypot(dx * 0.55, dy) / kr
        warp += np.where(m, np.sign(dy) * np.exp(-(d / 2.2) ** 2) * kr * 0.95, 0)
        kn = np.maximum(kn, np.where(m, 1 - ss(0.55, 1.0, d), 0))
    yy = Y - warp
    g1 = noise(r, 90, 1.5)
    g2 = noise(r, 160, 4)
    c = [yy, X]
    g1 = map_coordinates(g1, c, order=1, mode="wrap")
    g2 = map_coordinates(g2, c, order=1, mode="wrap")
    grain = np.clip(0.55 * g1 + 0.45 * g2, 0, 1)
    edge = np.minimum(fy, 1 - fy) * ph
    k = ss(1.0, 6, edge)
    h = k * (0.6 + R[p, 0] * 0.12) + (grain - 0.5) * 0.42 * k + kn * 0.05
    crack = ss(0.72, 0.82, map_coordinates(noise(r, 70, 1.8), c, order=1, mode="wrap")) * k
    h -= crack * 0.2
    col = tint((0.84 + R[p, 1] * 0.22) * (0.70 + 0.6 * grain), (R[p, 2] - 0.5) * 1.4 + (grain - 0.5) * 1.4) * (1 - 0.38 * kn)[..., None]
    col *= (0.45 + 0.55 * k)[..., None]
    finish("madeira", h, col, relief=0.95, cav=0.8, light=0.45, soft=3)


def telha(r, name="telha", cols=9, rows=8, flat=False):
    """fiadas de telha de barro (ponta redonda) ou de lasca de madeira/ardósia (ponta reta)"""
    cw, rh = N / cols, N / rows
    h = np.zeros((N, N))
    col = np.ones((N, N, 3))
    J = r.random((rows, cols, 5))
    best = np.full((N, N), -1.0)
    for j in range(rows + 2):  # de cima pra baixo: a fiada de cima cobre a de baixo
        jj = j % rows
        y0 = (j - 1) * rh
        for i in range(-1, cols + 1):
            ii = i % cols
            q = J[jj, ii]
            cx = (i + 0.5 + (0.5 if jj % 2 else 0)) * cw + (q[0] - 0.5) * 4
            hw = cw * (0.49 if not flat else 0.485 - q[4] * 0.04)
            top, L = y0, rh * 1.42 + (q[1] - 0.5) * 8
            xa, xb = int(cx - hw - 1), int(cx + hw + 2)
            ya, yb = int(top), int(top + L + 2)
            xs, ys = np.meshgrid(np.arange(xa, xb), np.arange(ya, yb))
            u, v = (xs - cx) / hw, (ys - top) / L
            if flat:
                inside = (np.abs(u) < 1) & (v < 1 - (q[2] - 0.5) * 0.06 * u) & (v >= 0)
                prof = 0.10 * (1 - np.abs(u) ** 8)
            else:
                lim = 1 - 0.30 * (1 - np.sqrt(np.clip(1 - u ** 2, 0, 1)))
                inside = (np.abs(u) < 1) & (v < lim) & (v >= 0)
                prof = 0.26 * np.sqrt(np.clip(1 - u ** 2, 0, 1))
            z = 0.12 + v * 0.42 + prof + q[3] * 0.05
            m = inside
            yy, xx = ys[m] % N, xs[m] % N
            pr = v[m]  # quem já vem de mais longe é da fiada de cima: cobre a de baixo
            lum = (0.78 + q[1] * 0.4) * (0.82 + 0.3 * v[m])
            wm = (q[2] - 0.45) * 2.0
            c = lum[:, None] * (1 + wm * rgb(0.12, 0.0, -0.10))
            o = pr >= best[yy, xx]
            # a fiada de cima cobre; na mesma fiada, a última
            best[yy[o], xx[o]] = pr[o]
            h[yy[o], xx[o]] = z[m][o]
            col[yy[o], xx[o]] = c[o]
    if flat:
        g = noise(r, 2.0, 46)
        h += (g - 0.5) * 0.12
        col *= (0.86 + 0.28 * g)[..., None]
    else:
        h += (fbm(r, 10, 3) - 0.5) * 0.07
    moss = ss(0.60, 0.70, noise(r, 26))[..., None] * 0.4
    col = col * (1 - moss) + rgb(0.62, 0.78, 0.42) * moss
    finish(name, h, col, relief=1.3, cav=1.0, light=0.4, soft=3)


def lasca(r):
    telha(r, "lasca", 8, 7, True)


def palha(r):
    n = 5200
    h = np.zeros((N, N))
    col = np.ones((N, N, 3)) * rgb(0.55, 0.45, 0.28)
    row = r.integers(0, 5, n)
    y0 = row * (N / 5) + r.random(n) * 34
    c1 = np.array([[0.95, 0.80, 0.48], [0.84, 0.68, 0.38], [0.74, 0.60, 0.36], [0.98, 0.86, 0.58]])[r.integers(0, 4, n)] * (0.85 + 0.25 * r.random(n))[:, None]
    z = 0.2 + r.random(n) * 0.35
    splat(h, col, strokes(r, r.random(n) * N, y0, np.pi / 2 + (r.random(n) - 0.5) * 0.3, 80 + r.random(n) * 50, 3.6 + r.random(n) * 2.4, (r.random(n) - 0.5) * 0.2, z, z + 0.35, c1 * 0.66, c1, taper=0.5, ns=130, nw=6))
    finish("palha", h, col, relief=0.9, cav=0.9, soft=3)


def casca(r):
    # sulcos ao longo de x (o tronco corre em x), placas que se abrem
    wx = X
    wy = Y + (noise(r, 70, 26) - 0.5) * 90
    cid, e, rn, rel = voronoi(r, 4, 13, 0.95, 24, sx=0.30, brick=True)
    e = blur(e, 1.0)
    k = ss(1, 11, e)
    g = noise(r, 26, 2.2)
    h = k * (0.55 + rn[..., 0] * 0.25) + (g - 0.5) * 0.3
    col = tint((0.72 + 0.28 * k) * (0.85 + rn[..., 0] * 0.3) * (0.85 + 0.3 * g), (rn[..., 1] - 0.5) * 1.5)
    moss = ss(0.6, 0.72, noise(r, 34))[..., None] * 0.35
    col = col * (1 - moss) + rgb(0.66, 0.78, 0.42) * moss
    finish("casca", h, col, relief=1.3, cav=0.4, soft=3)


def pano(r):
    # lona/tecido: dobras largas e trama grossa, bem discreta
    f = noise(r, 60, 22)
    h = f * 0.5 + noise(r, 14, 40) * 0.25
    t = (np.sin(X / N * 2 * np.pi * 64) * np.sin(Y / N * 2 * np.pi * 64)) * 0.5 + 0.5
    h += t * 0.03
    col = tint(0.93 + 0.14 * blur(f, 2), (noise(r, 40) - 0.5)) * (0.97 + 0.06 * t)[..., None]
    finish("pano", h, col, relief=0.5, cav=0.3, soft=0, spread=14)


def ferro(r):
    _, e, rn, rel = voronoi(r, 13, 13, 0.9, 4)
    d = np.hypot(rel[..., 0], rel[..., 1])
    h = 0.5 - np.exp(-(d * 2) ** 2) * 0.2 * rn[..., 0] + fbm(r, 20, 4) * 0.2
    col = tint(0.88 + 0.24 * fbm(r, 30, 4), (noise(r, 26) - 0.5) * 1.4)
    rust = ss(0.62, 0.74, noise(r, 24))[..., None] * 0.45
    col = col * (1 - rust) + rgb(1.05, 0.72, 0.5) * rust
    finish("ferro", h, col, relief=0.8, cav=0.7)


def couro(r):
    # couro batido: grão miúdo, vincos compridos e gasto claro nas partes altas
    _, e, rn, _ = voronoi(r, 26, 26, 0.95, 6)
    grain = ss(0, 5, blur(e, 0.8))
    crease = np.abs(noise(r, 60, 16) - 0.5) * 2
    v = 1 - ss(0.0, 0.10, crease)
    big = noise(r, 46)
    h = 0.5 + grain * 0.13 - v * 0.22 + big * 0.3
    worn = ss(0.55, 0.75, big)
    col = tint(0.88 + 0.10 * grain + 0.16 * worn - 0.16 * v, (noise(r, 40) - 0.4) * 1.4)
    finish("couro", h, col, relief=0.9, cav=0.7, soft=3)


def pelo(r):
    # mechas ao longo de y, em tufos que se sobrepõem
    n = 3000
    h = np.zeros((N, N))
    col = np.ones((N, N, 3)) * 0.62
    c1 = (0.80 + 0.40 * r.random(n))[:, None] * np.repeat(np.ones((n, 1)), 3, 1) * (1 + (r.random(n)[:, None] - 0.5) * np.array([[0.10, 0.0, -0.12]]))
    z = r.random(n) * 0.6
    splat(h, col, strokes(r, r.random(n) * N, r.random(n) * N, np.pi / 2 + (r.random(n) - 0.5) * 0.5, 54 + r.random(n) * 46, 8 + r.random(n) * 7, (r.random(n) - 0.5) * 0.7, z, z + 0.35, c1 * 0.72, c1, taper=1.0, ns=104, nw=13))
    finish("pelo", h, col, relief=0.75, cav=0.7, soft=3)


ALL = [couro, pelo, grama, terra, folhico, cascalho, calcada, lajota, arada, rocha, pedra, cantaria, alvenaria, tijolo, reboco, madeira, telha, lasca, palha, casca, pano, ferro]


def prova(path, names):
    """folha de prova: cada textura iluminada de lado, tingida com uma cor típica"""
    tone = dict(grama=(0.33, 0.52, 0.2), terra=(0.62, 0.46, 0.3), folhico=(0.42, 0.36, 0.2), cascalho=(0.75, 0.66, 0.48), calcada=(0.62, 0.59, 0.56), lajota=(0.66, 0.63, 0.58),
                arada=(0.46, 0.33, 0.22), rocha=(0.55, 0.51, 0.48), pedra=(0.6, 0.57, 0.54), cantaria=(0.62, 0.6, 0.6), alvenaria=(0.6, 0.56, 0.5), tijolo=(0.66, 0.36, 0.26), reboco=(0.88, 0.8, 0.64),
                madeira=(0.5, 0.35, 0.22), telha=(0.72, 0.34, 0.22), lasca=(0.42, 0.42, 0.5), palha=(0.78, 0.62, 0.34), casca=(0.42, 0.32, 0.23), pano=(0.75, 0.25, 0.25), ferro=(0.4, 0.41, 0.46), couro=(0.5, 0.31, 0.19), pelo=(0.5, 0.48, 0.45))
    cols = 5
    rows = -(-len(names) // cols)
    S = 300
    sheet = np.zeros((rows * S, cols * S, 3))
    for i, n in enumerate(names):
        a = np.asarray(Image.open(os.path.join(OUT, n + ".webp")).convert("RGB")) / 255.0
        c, nx, ny = a[:N, :N], a[:N, N:, 0] * 2 - 1, a[N:, :N, 0] * 2 - 1
        nz = 1 / np.sqrt(1 + nx * nx + ny * ny)
        l = np.clip((nx * 0.55 - ny * 0.4 + 0.75) * nz, 0, 2) / 0.75
        im = np.clip(c * 2 * np.array(tone[n]) * (0.4 + 0.6 * l)[..., None], 0, 1)
        im = np.asarray(Image.fromarray((im * 255).astype(np.uint8)).resize((S, S), Image.LANCZOS)) / 255
        y, x = (i // cols) * S, (i % cols) * S
        sheet[y:y + S, x:x + S] = im
    Image.fromarray((sheet * 255).astype(np.uint8)).save(path)


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    for f in ALL:
        # sem nome, só as que ainda são daqui: as outras são pintadas por pintura.py
        if (not args and f in (couro, pelo, ferro)) or f.__name__ in args:
            f(np.random.default_rng(sum(ord(c) * 31 ** i for i, c in enumerate(f.__name__)) % 2 ** 32))
            print("ok", f.__name__, flush=True)
    for a in sys.argv[1:]:
        if a.startswith("--prova="):
            prova(a[8:], [f.__name__ for f in ALL if not args or f.__name__ in args])
