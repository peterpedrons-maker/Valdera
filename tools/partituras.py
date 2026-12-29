"""As partituras do Valdera. Cada função devolve uma Musica (musica.py). Tempos em batidas; "nota:duração", ~ enfeite, ! acento, r pausa.

O motivo do Valdera (lá-ré-mi-fá#) abre o menu, aparece calmo no Vale, virado pra menor na Estrada e com raiva nos chefes.
Instrumentos do banco GM: 15 saltério, 24 alaúde, 41 viola, 42 violoncelo, 43 contrabaixo, 46 harpa, 47 tímpano, 48/49 cordas, 52/53 coro,
56 trompete, 57 trombone, 60 trompa, 68 oboé, 69 corne inglês, 70 fagote, 73 flauta, 74 flauta doce, 79 ocarina, 109 gaita, 110 rabeca, 116 tambor grande.
"""
from musica import Musica, confere

# bateria (canal 10)
BUMBO, SURDO, TOM, PANDEIRO, CHOCALHO, CONGA, CONGA_ABAFADA, PALMA, TRIANGULO, BLOCO = 35, 41, 45, 54, 70, 64, 62, 39, 81, 77

def menu():
    m = Musica("menu", 76, 4, 28, 3, "salao", -18)
    A = "D | C | G/B | D | Bm | G | A | A"
    A2 = "D | C | G/B | D | Bm | G | A | D"
    B = "Bm | F#m | G | D | Em | Bm | G | A"
    a = "A4:1.5 D5:.5 E5:1 F#5:1 | E5:1.5 D5:.5 C5:2 | B4:1 D5:1 G5:1.5 F#5:.5 | F#5:1 E5:1 D5:2 | D5:1.5 E5:.5 F#5:1 B5:1 | A5:1 G5:1 D5:2 | E5:1.5 D5:.5 C#5:1 B4:1 | A4:3 r:1"
    a2 = "A4:1.5 D5:.5 E5:1 F#5:1 | E5:1.5 D5:.5 C5:2 | B4:1 D5:1 G5:1.5 F#5:.5 | F#5:1 E5:1 D5:2 | D5:1.5 E5:.5 F#5:1 B5:1 | A5:1 G5:1 D5:2 | E5:1 G5:1 F#5:1 E5:1 | D5:4"
    b = "F#5:2 D5:1 F#5:1 | A5:2 F#5:1 C#5:1 | B4:1 D5:1 G5:1 A5:1 | F#5:3 E5:1 | G5:2 B5:1 G5:1 | F#5:2 D5:2 | E5:1 D5:1 B4:1 D5:1 | C#5:2 E5:2"
    for i, (x, y) in enumerate(((A, a), (A2, a2), (B, b))): confere("menu", 4 + i * 8, x, y, 4)
    h = m.parte(46, -25, -0.35, 0.35)
    arp = [(0, 0, 1.1), (.5, 1, .8), (1, 2, .85), (1.5, 3, .9), (2, 4, 1), (2.5, 3, .8), (3, 2, .8), (3.5, 1, .7)]
    h.dedilha(0, "D | C | G | A", arp, 38, 62, 2.4)
    for c, x in ((4, A), (12, A2), (20, B)): h.dedilha(c, x, arp, 38, 66, 2.4)
    f = m.parte(73, -21, 0.12, 0.4)
    f.canto(4, a, 78)
    v = m.parte(110, -23.5, 0.3, 0.35, agudo=6500)
    v.canto(12, a2, 78)
    t = m.parte(60, -23, -0.15, 0.5)
    t.canto(20, b, 80, -1)
    t.canto(12, "D4:4 | G4:2 E4:2 | G4:2 D4:2 | A4:3 F#4:1 | F#4:2 D4:2 | B3:2 G4:2 | A4:2 C#4:2 | D4:4", 60)
    c = m.parte(48, -25, 0, 0.45)
    c.cama(0, "D | C | G | A", 62, 3, 44), c.cama(4, A, 62, 3, 50), c.cama(12, A2, 62, 4, 62), c.cama(20, B, 62, 4, 72)
    c.expr((0, 60), (4, 84), (12, 96), (20, 110), (27, 116), (28, 90))
    k = m.parte(52, -27, 0, 0.6)
    k.cama(20, B, 66, 3, 66)
    x = m.parte(42, -25, 0.2, 0.3)
    p = [(0, "r", 2, 1), (2, "q", 1.9, .8)]
    x.baixo(4, A, [(0, "r", 3.9, 1)], 38, 66), x.baixo(12, A2, p, 38, 72), x.baixo(20, B, p, 38, 80)
    q = m.parte(47, -28, 0, 0.5)
    q.baixo(20, B, [(0, "r", 1, 1), (3.5, "r", .5, .6)], 38, 76)
    return m

def tresvias():
    # dança de feira em 6/8 (o tempo aqui é a colcheia)
    m = Musica("tresvias", 268, 6, 66, 5, "taverna", -20)
    A = "G | G | F | C | G | Em | F | G"
    B = "C | G | F | C | C | G | F | G"
    C = "Em | Dm | C | G | Am | Em | F | D"
    a = "D5:2 G5:1 G5:2 A5:1 | B5:2 A5:1 G5:3~ | A5:2 F5:1 F5:2 G5:1 | G5:2 E5:1 C5:3 | D5:2 G5:1 G5:2 A5:1 | B5:2 C6:1 B5:2 G5:1 | A5:2 G5:1 F5:2 A5:1 | G5:5 r:1"
    b = "E5:1 G5:1 C6:1 C6:2 B5:1 | B5:1 A5:1 G5:1 D5:3~ | F5:1 A5:1 C6:1 C6:2 A5:1 | G5:3 E5:3 | E5:1 G5:1 C6:1 D6:2 C6:1 | B5:2 G5:1 D5:2 G5:1 | A5:1 G5:1 F5:1 A5:2 F5:1 | G5:5 r:1"
    c = "E5:3 G5:3 | F5:2 E5:1 D5:3~ | E5:2 G5:1 C5:3 | B4:3 D5:3 | C5:2 E5:1 A5:3 | G5:2 A5:1 B5:3 | A5:2 G5:1 F5:2 C5:1 | D5:5 r:1"
    form = [(2, A, a, "f"), (10, A, a, "r"), (18, B, b, "f"), (26, B, b, "r"), (34, C, c, "f"), (42, C, c, "r"), (50, A, a, "fr"), (58, B, b, "fr")]
    for x, y in ((A, a), (B, b), (C, c)): confere("tresvias", 0, x, y, 6)
    fl = m.parte(74, -22, 0.2, 0.3)
    ra = m.parte(110, -23, -0.25, 0.3, agudo=6000)
    al = m.parte(24, -23.5, -0.4, 0.22)
    sa = m.parte(15, -27, 0.45, 0.3)
    bx = m.parte(43, -25, 0.05, 0.2)
    pa = m.parte(0, -28, 0.3, 0.2, bateria=True)
    tb = m.parte(0, -27, -0.1, 0.25, bateria=True)
    ga = m.parte(109, -34, 0, 0.3, agudo=2600)
    jig = [(0, 1), (2, -.6), (3, .85), (5, -.6)]
    al.rasga(0, "G | G", jig, 43, 60)
    pa.bate(0, 2, {PANDEIRO: [(0, 1), (2, .5), (3, .8), (5, .5)]})
    for c0, x, y, quem in form:
        i = form.index((c0, x, y, quem))
        if "f" in quem: fl.canto(c0, y, 82, 0, 0.92)
        if "r" in quem: ra.canto(c0, y, 80, 0 if quem == "r" else -1, 0.96)
        al.rasga(c0, x, jig, 43, 62)
        bx.baixo(c0, x, [(0, "r", 2.6, 1), (3, "q", 2.4, .8)], 36, 74)
        tb.bate(c0, 8, {CONGA: [(0, 1), (3, .7)], CONGA_ABAFADA: [(2, .5), (5, .55)]}, 78)
        pa.bate(c0, 8, {PANDEIRO: [(0, .9), (1, .35), (2, .5), (3, .8), (4, .35), (5, .5)]}, 74)
        if i in (3, 5, 6, 7): sa.dedilha(c0, x, [(0, 2, 1), (1, 3, .7), (2, 4, .8), (3, 5, .9), (4, 4, .7), (5, 3, .7)], 48, 56, 1.2)
        if i in (0, 1, 6, 7): ga.cama(c0, " | ".join(["G5"] * 8), 50, 2, 60)
    return m

def vale():
    m = Musica("vale", 84, 3, 44, 7, "campo", -21)
    A = "F | C/E | Dm | Am | Bb | F | Gm | C"
    A2 = "F | C/E | Dm | Am | Bb | F | C | F"
    B = "Dm | Bb | F | C | Dm | Bb | Gm | C"
    I = "F | Bb | F | C | Dm | Bb | C | F"
    a = "C5:2 F5:1 | G5:2 E5:1 | F5:1 E5:1 D5:1 | C5:3 | D5:2 F5:1 | A5:2 G5:.5 F5:.5 | G5:1.5 A5:.5 Bb5:1 | G5:3"
    a2 = "C5:2 F5:1 | G5:2 E5:1 | F5:1 E5:1 D5:1 | C5:3 | D5:1 F5:1 Bb5:1 | A5:2 F5:1 | G5:1 F5:1 E5:1 | F5:3"
    b = "A5:2 F5:1 | Bb5:1.5 A5:.5 F5:1 | A5:1 G5:1 F5:1 | E5:2 G5:1 | F5:1 A5:1 D6:1 | D6:1.5 C6:.5 Bb5:1 | Bb5:1 A5:1 G5:1 | G5:2 E5:1"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("vale", 0, x, y, 3)
    h = m.parte(46, -25, -0.3, 0.35)
    val = [(0, 0, 1.1), (.5, 2, .75), (1, 3, .85), (1.5, 4, .85), (2, 3, .8), (2.5, 2, .7)]
    h.dedilha(0, "F | Bb | F | C", val, 41, 58, 2.6)
    for c, x in ((4, A), (12, A2), (20, B), (28, I), (36, A2)): h.dedilha(c, x, val, 41, 62, 2.6)
    f = m.parte(73, -23, 0.15, 0.45)
    f.canto(4, a, 74), f.canto(12, a2, 78), f.canto(36, a2, 80)
    o = m.parte(68, -24, -0.1, 0.4)
    o.canto(20, b, 74)
    ca = m.parte(24, -26.5, 0.35, 0.25)
    ca.dedilha(28, I, [(0, 3, 1), (.5, 4, .8), (1, 5, 1), (2, 4, .8)], 46, 66, 1.8)
    ca.dedilha(12, A2, [(1, 3, .7), (2, 4, .7)], 46, 56, 1.2), ca.dedilha(36, A2, [(1, 3, .8), (2, 4, .8)], 46, 56, 1.2)
    c = m.parte(49, -28, 0, 0.5)
    c.cama(4, A, 60, 3, 48), c.cama(12, A2, 60, 3, 56), c.cama(20, B, 60, 4, 64), c.cama(28, I, 60, 3, 46), c.cama(36, A2, 60, 4, 62)
    x = m.parte(42, -27.5, 0.2, 0.3)
    for q, y, v in ((12, A2, 60), (20, B, 70), (36, A2, 68)): x.baixo(q, y, [(0, "r", 2.9, 1)], 41, v)
    vi = m.parte(41, -27.5, -0.35, 0.4)
    vi.canto(36, "A4:3 | G4:3 | A4:2 F4:1 | E4:3 | F4:3 | F4:2 A4:1 | Bb4:1 A4:1 G4:1 | A4:3", 62)
    return m

def estrada():
    m = Musica("estrada", 92, 4, 36, 11, "campo", -20)
    A = "Dm | C | Dm | Am | F | C | G | Dm"
    B = "Bb | F | C | Dm | Bb | F | A | A"
    a = "D5:1 A5:1.5 G5:.5 F5:1 | E5:1.5 F5:.5 G5:1 E5:1 | F5:1 E5:.5 D5:.5 A4:2 | C5:1 D5:1 E5:2 | F5:1.5 G5:.5 A5:1 C6:1 | G5:1.5 F5:.5 E5:1 C5:1 | D5:1 G5:1 B5:1 A5:.5 G5:.5 | A5:1 F5:1 D5:2"
    b = "D6:2 Bb5:1 F5:1 | C6:2 A5:1 F5:1 | G5:1 E5:1 G5:1 C6:1 | A5:3 r:1 | Bb5:1.5 A5:.5 F5:1 D5:1 | A5:1.5 G5:.5 F5:1 C5:1 | E5:1 C#5:1 E5:1 A5:1 | C#5:2 E5:2"
    for x, y in ((A, a), (B, b)): confere("estrada", 0, x, y, 4)
    al = m.parte(24, -23, -0.35, 0.25)
    os = [(0, 0, 1.15), (.5, 3, .7), (1, 2, .85), (1.5, 4, .75), (2, 1, 1), (2.5, 3, .7), (3, 2, .85), (3.5, 4, .8)]
    al.dedilha(0, "Dm | Dm | C | Dm", os, 38, 66, 1.4)
    form = [(4, A, a, 0), (12, A, a, 1), (20, B, b, 2), (28, A, a, 3)]
    for c, x, y, i in form: al.dedilha(c, x, os, 38, 66, 1.4)
    ci = m.parte(69, -22.5, 0.15, 0.4)
    ci.canto(4, a, 78, -1), ci.canto(28, a, 74, -1)
    ra = m.parte(110, -23, 0.25, 0.4, agudo=5800)
    ra.canto(12, a, 80), ra.canto(20, b, 84), ra.canto(28, a, 84)
    c = m.parte(48, -27, 0, 0.45)
    c.cama(12, A, 60, 3, 52), c.cama(20, B, 60, 4, 66), c.cama(28, A, 60, 4, 66)
    x = m.parte(42, -25, 0.1, 0.3)
    x.baixo(4, A, [(0, "r", 3.9, 1)], 38, 62)
    for q, y in ((12, A), (20, B), (28, A)): x.baixo(q, y, [(0, "r", 1.4, 1), (1.5, "r", .5, .6), (2, "q", 1.8, .85)], 38, 74)
    t = m.parte(0, -26, 0, 0.35, bateria=True)
    marcha = {SURDO: [(0, 1), (2.5, .5)], CONGA_ABAFADA: [(1, .5), (3, .6), (3.5, .4)]}
    t.bate(2, 2, marcha, 60), t.bate(4, 8, marcha, 62), t.bate(12, 24, marcha, 76)
    p = m.parte(0, -31, 0.4, 0.3, bateria=True)
    p.bate(12, 24, {PANDEIRO: [(1, .8), (3, .9)]}, 64)
    tr = m.parte(60, -27, -0.2, 0.5)
    tr.canto(28, "D4:4 | E4:2 G4:2 | F4:2 D4:2 | E4:4 | F4:2 A4:2 | G4:2 E4:2 | D4:2 G4:2 | F4:2 D4:2", 66)
    return m

def morro():
    # canto de trabalho: o malho bate no 1 e no 3, e ninguém mandou parar
    m = Musica("morro", 74, 4, 28, 13, "salao", -20)
    A = "Em | Em | F | Em | Am | G | F | Em"
    B = "C | G | Am | Em | C | G | F | Em"
    a = "E3:2! G3:1 F3:1 | E3:3 B2:1 | F3:2! A3:1 G3:1 | G3:1 F3:1 E3:2 | A3:1.5! B3:.5 C4:1 A3:1 | B3:1.5 A3:.5 G3:2 | A3:1! G3:1 F3:1 A3:1 | E3:3 r:1"
    b = "G4:2 E4:1 G4:1 | B3:2 D4:2 | E4:1.5 D4:.5 C4:1 A3:1 | B3:3 r:1 | C4:1 E4:1 G4:1 E4:1 | D4:1 B3:1 G4:2 | A4:1.5 G4:.5 F4:1 C4:1 | E4:4"
    for x, y in ((A, a), (B, b)): confere("morro", 0, x, y, 4)
    t = m.parte(116, -23, 0, 0.45)
    for c in range(28):
        f = .7 if c < 4 else .8 if 12 <= c < 20 else 1
        for q, k, v in ((0, 40, 100), (2, 40, 84), (2.75, 45, 54), (3.5, 45, 62)): t.n(c * 4 + q, 1, k, v * f)
    # o malho na pedra: bigorna seca e bloco
    p = m.parte(0, -28.5, 0.35, 0.5, bateria=True)
    p.bate(0, 12, {BLOCO: [(1, .8), (3, 1)], 76: [(3, .5)]}, 84), p.bate(20, 8, {BLOCO: [(1, .8), (3, 1)], 76: [(3, .5)]}, 92)
    g = m.parte(70, -22, -0.2, 0.35)
    vc = m.parte(42, -24, 0.15, 0.35)
    for q in (g, vc): q.canto(4, a, 86), q.canto(20, a, 94)
    tb = m.parte(57, -26, 0.3, 0.45)
    tb.canto(20, a, 78)
    co = m.parte(53, -25.5, 0, 0.6)
    co.cama(12, B, 55, 3, 66), co.canto(20, "E3:4 | E3:4 | F3:4 | E3:4 | A3:4 | G3:4 | F3:4 | E3:4", 74, 0)
    tr = m.parte(60, -22.5, -0.1, 0.5)
    tr.canto(12, b, 80)
    c = m.parte(48, -27, 0, 0.45)
    c.cama(12, B, 57, 4, 62), c.cama(20, A, 52, 3, 66)
    x = m.parte(43, -25, 0, 0.3)
    x.baixo(2, "Em | Em", [(0, "r", 3.9, 1)], 28, 66), x.baixo(4, A, [(0, "r", 1.8, 1), (2, "r", 1.9, .8)], 28, 76), x.baixo(12, B, [(0, "r", 3.9, 1)], 33, 70), x.baixo(20, A, [(0, "r", 1.8, 1), (2, "r", 1.9, .8)], 28, 82)
    return m

def baixada():
    # a valsa do casamento de Clarice, sessenta anos depois. Sem sino: ele caiu
    m = Musica("baixada", 88, 3, 42, 17, "igreja", -21)
    A = "Am | Am | Dm | E | Am | F | E | Am"
    B = "C | G | Am | F | C | G | E | E"
    a = "E5:2 A5:1 | C6:1.5 B5:.5 A5:1 | F5:2 A5:1 | G#5:2 E5:1 | A5:1 C6:1 E6:1 | C6:2 A5:1 | B5:1 G#5:1 E5:1 | A5:3"
    b = "G5:2 E5:1 | D5:2 G5:1 | E5:1 A5:1 C6:1 | A5:2 F5:1 | G5:1 E5:1 C5:1 | B4:1 D5:1 G5:1 | G#5:2 B5:1 | E5:3"
    for x, y in ((A, a), (B, b)): confere("baixada", 0, x, y, 3)
    dr = m.parte(109, -33, 0, 0.5, agudo=1500)
    dr.cama(0, " | ".join(["A5"] * 12), 48, 2, 56, 1.1), dr.cama(30, " | ".join(["A5"] * 12), 48, 2, 56, 1.1)
    # saltério: a valsa com dentes faltando
    sa = m.parte(15, -24.5, -0.3, 0.45)
    oco = [(0, 0, 1), (1, 3, .55), (2, 4, .5)]
    falha = [(0, 0, 1), (2, 3, .5)]
    for i, q in enumerate(A.split("|")): sa.dedilha(4 + i, q, falha if i % 3 == 1 else oco, 45, 60, 1.6)
    for i, q in enumerate((A + "|" + B).split("|")): sa.dedilha(12 + i, q, falha if i % 4 == 3 else oco, 45, 64, 1.6)
    for i, q in enumerate(A.split("|")): sa.dedilha(32 + i, q, falha if i % 2 else oco, 45, 58, 1.6)
    cx = m.parte(10, -26, 0.3, 0.6)
    cx.canto(4, a, 58)
    cx.canto(28, "E5:1 A5:1 C6:1 | B5:3 | r:3 | r:3", 50)
    ra = m.parte(40, -23, 0.1, 0.5, agudo=5200)
    ra.canto(12, a, 74), ra.canto(20, b, 82), ra.canto(32, a, 66, -1)
    c = m.parte(49, -27.5, 0, 0.6)
    c.cama(12, A, 58, 3, 46), c.cama(20, B, 60, 4, 64), c.cama(32, A, 57, 3, 50)
    k = m.parte(52, -27.5, 0, 0.75)
    k.cama(32, A, 62, 3, 56), k.cama(28, "Am | E | Am | E", 60, 2, 40)
    x = m.parte(43, -27, 0, 0.35)
    for q, y in ((12, A), (20, B), (32, A)): x.baixo(q, y, [(0, "r", 2.5, 1)], 33, 66)
    sa.dedilha(40, "Am | Am", [(0, 0, .8)], 45, 50, 3)
    return m

def breu():
    # a corneta do vigia: dois toques longos e um curto. Começa longe, e no fim quem responde é a mata
    m = Musica("breu", 66, 4, 24, 23, "igreja", -21)
    A = "Dm | Dm | Bb | C | Dm | Gm | A | Dm"
    B = "F | C | Dm | Bb | Gm | Dm | A | A"
    a = "D4:3 F4:1 | A4:2 G4:1 F4:1 | D4:3 F4:1 | E4:2 G4:2 | F4:1.5 E4:.5 D4:2 | Bb3:2 D4:1 G4:1 | E4:2 C#4:2 | D4:4"
    b = "A4:2 C5:1 A4:1 | G4:3 E4:1 | F4:2 D4:1 F4:1 | D4:3 r:1 | G4:1.5 A4:.5 Bb4:2 | A4:2 F4:1 D4:1 | E4:2 A4:1 G4:1 | C#4:4"
    for x, y in ((A, a), (B, b)): confere("breu", 0, x, y, 4)
    # a corneta: longo, longo, curto. Fora do canto, sempre de longe
    co = m.parte(60, -27, -0.55, 0.85, agudo=2600)
    chama = "A3:2.5 r:.5 A3:1 | A3:1.5 r:.5 D4:.75 r:1.25"
    co.canto(1, chama, 78), co.canto(10, chama, 66, 0), co.canto(21, chama, 84)
    # resposta, mais longe ainda, do outro lado
    re = m.parte(58, -33, 0.6, 0.95, agudo=1500)
    re.canto(3, "D3:2.5 r:.5 D3:1 | D3:4", 56), re.canto(22, "D3:3 r:1 | A2:4", 62)
    x = m.parte(43, -25, 0, 0.45)
    x.baixo(0, "Dm | Dm | Dm | Dm", [(0, "r", 3.95, 1)], 38, 58), x.baixo(4, A, [(0, "r", 3.9, 1)], 38, 66), x.baixo(12, B, [(0, "r", 1.9, 1), (2, "q", 1.9, .75)], 38, 72), x.baixo(20, "Dm | Dm | Dm | Dm", [(0, "r", 3.95, 1)], 38, 60)
    c = m.parte(49, -27, 0, 0.6)
    c.cama(4, A, 57, 3, 48), c.cama(12, B, 60, 4, 60), c.cama(20, "Dm | Gm | A | Dm", 57, 3, 46)
    # o canto: clarinete grave primeiro, violoncelo depois
    cl = m.parte(71, -23, 0.15, 0.55)
    cl.canto(4, a, 74)
    vc = m.parte(42, -22.5, -0.1, 0.5)
    vc.canto(12, b, 84)
    # harpa rara, como pingo
    h = m.parte(46, -27, 0.35, 0.7)
    for i, q in enumerate((A + "|" + B).split("|")): h.dedilha(4 + i, q, [(0, 0, 1), (1.5, 3, .55), (3, 4, .45)] if i % 2 else [(0, 0, 1), (2.5, 4, .5)], 50, 52, 2.4)
    # o machado, muito longe: dois golpes e espera
    t = m.parte(0, -33, 0.5, 0.9, bateria=True)
    t.bate(5, 7, {77: [(0, 1), (2, .8)]}, 62), t.bate(12, 8, {SURDO: [(0, 1), (3.5, .4)]}, 54)
    return m

def brejo():
    # barcarola: o balanço é de remo, e quem marca o contratempo são os sapos (dois fagotes, um de cada lado da água)
    m = Musica("brejo", 156, 6, 38, 29, "campo", -21)
    A = "Gm | F | Eb | Gm | Cm | Gm | D | D"
    A2 = "Gm | F | Eb | Gm | Cm | Gm | D | Gm"
    B = "Bb | F | Gm | Eb | Bb | F | Cm | D"
    a = "G4:2 Bb4:1 D5:3 | C5:2 A4:1 F4:3 | G4:2 Bb4:1 Eb5:3 | D5:5 r:1 | Eb5:2 D5:1 C5:3 | Bb4:2 A4:1 G4:3 | A4:2 F#4:1 D4:3 | A4:5 r:1"
    a2 = "G4:2 Bb4:1 D5:3 | C5:2 A4:1 F4:3 | G4:2 Bb4:1 Eb5:3 | D5:5 r:1 | Eb5:2 D5:1 C5:3 | Bb4:2 A4:1 G4:3 | F#4:2 A4:1 C5:3 | Bb4:2 A4:1 G4:3"
    b = "D5:2 F5:1 Bb5:3 | A5:2 F5:1 C5:3 | D5:2 Bb4:1 G4:3 | G4:2 Bb4:1 Eb5:3 | F5:2 D5:1 Bb4:3 | C5:2 A4:1 F4:3 | Eb5:2 C5:1 G4:3 | F#4:2 A4:1 D5:3"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("brejo", 0, x, y, 6)
    # o remo: harpa grave na ida, alaúde na volta
    h = m.parte(46, -25, -0.3, 0.45)
    rema = [(0, 0, 1.1), (1, 2, .6), (2, 3, .7), (3, 1, .9), (4, 3, .6), (5, 2, .55)]
    h.dedilha(0, "Gm | Gm | Eb | D", rema, 41, 58, 2.6)
    for c, x in ((4, A), (12, A2), (20, B), (28, A2)): h.dedilha(c, x, rema, 41, 60, 2.6)
    h.dedilha(36, "Gm | Gm", [(0, 0, 1), (1, 1, .7), (2, 2, .7), (3, 3, .8)], 41, 54, 4)
    al = m.parte(24, -28, 0.35, 0.3)
    al.dedilha(20, B, [(0, 1, .9), (2, 3, .6), (3, 2, .8), (5, 3, .5)], 48, 58, 1.8), al.dedilha(28, A2, [(0, 1, .9), (3, 2, .8)], 48, 54, 2.2)
    # sapos: nota curta e gorda, sempre fora do tempo, um pergunta e o outro responde
    s1 = m.parte(70, -26, -0.6, 0.5, agudo=1800)
    s2 = m.parte(70, -27, 0.6, 0.55, agudo=1500)
    s1.canto(1, " | ".join(["r:4 G2:.4 r:.6 G2:.3 r:.7", "r:6"] * 5 ), 74), s2.canto(2, " | ".join(["r:1 D2:.5 r:4.5", "r:6"] * 5), 70)
    s1.canto(20, " | ".join(["r:4 Bb2:.4 r:1.6", "r:6", "r:4 G2:.4 r:.6 G2:.3 r:.7", "r:6"] * 2), 70), s2.canto(29, " | ".join(["r:1 D2:.5 r:1.5 D2:.4 r:2.6", "r:6"] * 4), 72)
    # canto: ocarina primeiro, viola no meio, os dois no fim
    oc = m.parte(79, -22.5, 0.12, 0.5)
    oc.canto(4, a, 74)
    vi = m.parte(41, -22, -0.12, 0.45, agudo=5600)
    vi.canto(12, a2, 78, -1), vi.canto(20, b, 84, -1)
    ci = m.parte(69, -24, 0.2, 0.5)
    ci.canto(20, "Bb4:3 D5:3 | C5:3 A4:3 | Bb4:3 D5:3 | Bb4:3 G4:3 | Bb4:3 F4:3 | A4:3 C5:3 | G4:3 Eb4:3 | F#4:3 A4:3", 66)
    oc.canto(28, a2, 70), vi.canto(28, a2, 62, -1)
    c = m.parte(48, -27.5, 0, 0.55)
    c.cama(12, A2, 57, 3, 46), c.cama(20, B, 60, 4, 60), c.cama(28, A2, 57, 3, 48)
    x = m.parte(43, -25.5, 0, 0.35)
    for q, y in ((4, A), (12, A2), (20, B), (28, A2)): x.baixo(q, y, [(0, "r", 2.8, 1), (3, "q", 2.6, .7)], 34, 66)
    # água no casco
    t = m.parte(0, -33, 0.3, 0.6, bateria=True)
    t.bate(4, 32, {CHOCALHO: [(0, .7), (3, 1)]}, 46)
    return m

def altamonte():
    # a marcha da tropa que foi embora: quem lembra dela é uma trompa só, longe. No meio volta o tempo bom, em maior, e a marcha acaba
    # sem o último compasso, porque ninguém marchou esse
    m = Musica("altamonte", 84, 4, 30, 41, "campo", -20)
    A = "Em | D | C | G | Am | Em | B | B"
    B = "G | D | Em | C | G | D | C | B"
    A2 = "Em | D | C | G | Am | D | Em | Em"
    a = "E4:1.5 F#4:.5 G4:1 B4:1 | A4:2 F#4:1 D4:1 | E4:1.5 G4:.5 C5:2 | B4:3 r:1 | C5:1.5 B4:.5 A4:1 C5:1 | B4:2 G4:1 E4:1 | F#4:1.5 A4:.5 B4:2 | D#4:3 r:1"
    b = "D5:1.5 B4:.5 G4:1 D5:1 | F#5:2 D5:1 A4:1 | G5:1.5 F#5:.5 E5:1 B4:1 | C5:2 E5:2 | D5:1.5 B4:.5 G4:1 B4:1 | A4:2 D5:1 F#5:1 | E5:2 C5:1 G4:1 | F#4:2 D#4:2"
    a2 = "E4:1.5 F#4:.5 G4:1 B4:1 | A4:2 F#4:1 D4:1 | E4:1.5 G4:.5 C5:2 | B4:3 r:1 | C5:1.5 B4:.5 A4:1 C5:1 | D5:2 A4:1 F#4:1 | G4:3 F#4:1 | E4:4"
    for x, y in ((A, a), (B, b), (A2, a2)): confere("altamonte", 0, x, y, 4)
    # vento no campo: harpa aberta, devagar
    h = m.parte(46, -25.5, -0.35, 0.5)
    onda = [(0, 0, 1), (1, 1, .7), (1.5, 2, .7), (2, 3, .85), (3, 2, .6), (3.5, 4, .55)]
    for c, x in ((0, "Em | Em | C | D"), (4, A), (12, B), (20, A2)): h.dedilha(c, x, onda, 40, 56, 2.6)
    h.dedilha(28, "Em | Em", [(0, 0, 1), (.5, 1, .8), (1, 2, .8), (1.5, 3, .8), (2, 4, .8)], 40, 54, 4)
    # a trompa, de longe; e a chamada que ninguém responde
    t = m.parte(60, -23, -0.3, 0.7, agudo=3600)
    t.canto(1, "r:2 B3:.75 B3:.25 E4:1 | r:4", 66), t.canto(4, a, 78), t.canto(27, "r:2 B3:.75 B3:.25 E4:1", 58)
    # o tempo bom: rabeca e oboé em terças
    ra = m.parte(110, -22.5, 0.2, 0.4, agudo=6200)
    ra.canto(12, b, 84), ra.canto(20, a2, 74, -1)
    ob = m.parte(68, -24, -0.12, 0.45)
    ob.canto(12, "B4:2 B4:2 | A4:3 F#4:1 | B4:2 G4:2 | E4:2 G4:2 | B4:2 G4:2 | F#4:2 A4:2 | G4:2 E4:2 | D#4:4", 64), ob.canto(20, a2, 72)
    vc = m.parte(42, -25, 0.1, 0.4)
    vc.canto(20, "E3:4 | F#3:4 | G3:4 | G3:2 D3:2 | A3:2 C4:2 | A3:2 F#3:2 | B3:3 A3:1 | G3:4", 70)
    c = m.parte(48, -27, 0, 0.55)
    c.cama(4, A, 58, 3, 46), c.cama(12, B, 62, 4, 66), c.cama(20, A2, 58, 3, 52)
    c.expr((0, 60), (4, 78), (12, 104), (19, 112), (20, 88), (28, 70))
    x = m.parte(43, -25.5, 0, 0.3)
    x.baixo(4, A, [(0, "r", 1.9, 1), (2, "q", 1.9, .75)], 36, 66), x.baixo(12, B, [(0, "r", 1.9, 1), (2, "q", 1.4, .8), (3.5, "r", .5, .6)], 36, 74), x.baixo(20, A2, [(0, "r", 3.9, 1)], 36, 64)
    # tambor de marcha, abafado: some antes do fim
    k = m.parte(116, -31, 0.15, 0.6)
    marcha = [(0, "r", .5, 1), (2, "r", .4, .7), (2.75, "r", .2, .45), (3, "r", .4, .7)]
    k.baixo(4, A, marcha, 38, 58), k.baixo(12, B, marcha, 38, 66), k.baixo(20, "Em | D | C | G | Am", [(0, "r", .5, 1), (2, "r", .4, .7)], 38, 54)
    return m

def ferrovale():
    # canto de trabalho de quem gosta do trabalho: baixo teimoso de martelo, rabeca torta e fagote de goblin. A bigorna marca o ponto,
    # sempre no mesmo lugar, e a melodia é que chega atrasada. No meio abre: é a cava vista de cima, e alguma coisa grande lá embaixo
    m = Musica("ferrovale", 96, 4, 36, 53, "campo", -20)
    A = "Dm | Dm | C | Dm | Gm | Dm | A | A"
    B = "F | C | Gm | Dm | Bb | F | A | A"
    A2 = "Dm | Dm | C | Dm | Gm | A | Dm | Dm"
    a = "D4:1 F4:.5 G4:.5 A4:1 F4:1 | D4:1 F4:.5 E4:.5 D4:2 | E4:1 G4:.5 E4:.5 C4:1 E4:1 | D4:3 r:1 | G4:1 Bb4:.5 A4:.5 G4:1 D4:1 | F4:1 A4:.5 G4:.5 F4:1 D4:1 | E4:1 C#4:1 A3:1 C#4:1 | E4:3 r:1"
    b = "A4:2 C5:1 F5:1 | E5:2 G4:2 | D5:1.5 C5:.5 Bb4:1 G4:1 | A4:3 F4:1 | D5:2 F5:1 D5:1 | C5:2 A4:2 | C#5:1.5 B4:.5 A4:1 E4:1 | A4:4"
    a2 = "D4:1 F4:.5 G4:.5 A4:1 F4:1 | D4:1 F4:.5 E4:.5 D4:2 | E4:1 G4:.5 E4:.5 C4:1 E4:1 | D4:3 r:1 | G4:1 Bb4:.5 A4:.5 G4:1 D4:1 | E4:1 C#4:1 A3:1 E4:1 | D4:3 A3:1 | D4:4"
    for x, y in ((A, a), (B, b), (A2, a2)): confere("ferrovale", 0, x, y, 4)
    # o martelo: contrabaixo em pizzicato e caixa grave, dois golpes e a volta
    p = m.parte(45, -23, -0.1, 0.35)
    golpe = [(0, "r", .5, 1), (1, "r", .4, .6), (1.5, "q", .4, .7), (2, "r", .5, .95), (3, "q", .4, .7)]
    p.baixo(0, "Dm | Dm", golpe, 36, 62)
    p.baixo(2, A, golpe, 36, 72), p.baixo(10, A, golpe, 36, 76), p.baixo(26, A2, golpe, 36, 70)
    # fagote de goblin, e a rabeca que entra na volta
    f = m.parte(70, -22.5, -0.25, 0.35)
    f.canto(2, a, 80, -1), f.canto(26, a2, 74, -1), f.canto(34, "r:2 A3:.5 G3:.5 F3:.5 E3:.5 | D3:4", 60)
    ra = m.parte(110, -23, 0.25, 0.4, agudo=6000)
    ra.canto(10, a, 80)
    cl = m.parte(71, -25, 0.05, 0.4)
    cl.canto(10, "A4:2 F4:2 | F4:2 D4:2 | G4:2 E4:2 | F4:3 r:1 | D4:2 G4:2 | D4:2 A4:2 | C#4:2 E4:2 | C#4:4", 58), cl.canto(26, a2, 60)
    # a cava aberta: trompa e cordas, sem martelo; o fole respira por baixo
    t = m.parte(60, -22.5, -0.2, 0.6, agudo=4000)
    t.canto(18, b, 80, -1)
    c = m.parte(48, -25, 0, 0.55)
    c.cama(18, B, 68, 4, 60), c.cama(26, A2, 52, 3, 50)
    c.expr((0, 60), (18, 84), (22, 114), (25, 104), (28, 76), (35, 60))
    x = m.parte(43, -24, 0, 0.35)
    x.baixo(18, B, [(0, "r", 3.9, 1)], 34, 76), x.baixo(26, A2, [(0, "r", 3.9, .8)], 34, 58)
    h = m.parte(46, -26, 0.35, 0.45)
    h.dedilha(18, B, [(0, 0, 1), (.5, 1, .7), (1, 2, .75), (1.5, 3, .8), (2, 4, .85), (3, 2, .6)], 42, 54, 2.4)
    # tambor grave no lugar do bumbo da máquina
    k = m.parte(116, -28, 0.1, 0.5)
    bate = [(0, "r", .5, 1), (2, "r", .4, .8), (3.5, "r", .2, .5)]
    k.baixo(0, "Dm | Dm", bate, 36, 54), k.baixo(2, A, bate, 36, 60), k.baixo(10, A, bate, 36, 66), k.baixo(26, A2, bate, 36, 56)
    return m

def floresta():
    # valsa de quem anda devagar porque pesa: o contrabaixo é o passo de uma árvore (um pé, espera, o outro pé quase atrasado), e em volta
    # a madeira estala fora do tempo. O clarinete começa sozinho; na volta a flauta responde de longe, e no meio a copa inteira se abre
    m = Musica("floresta", 92, 3, 38, 67, "campo", -21)
    A = "Am | F | C | G | Dm | Am | E | E"
    B = "F | G | Em | Am | F | C | Dm | E"
    A2 = "Am | F | C | G | Dm | Am | E | Am"
    a = "A4:1.5 B4:.5 C5:1 | A4:2 F4:1 | G4:1.5 A4:.5 G4:1 | D4:3~ | F4:1.5 G4:.5 A4:1 | C5:2 A4:1 | B4:1 G#4:1 E4:1 | B4:2 r:1"
    a2 = "A4:1.5 B4:.5 C5:1 | A4:2 F4:1 | G4:1.5 A4:.5 G4:1 | D4:3~ | F4:1.5 G4:.5 A4:1 | C5:2 A4:1 | B4:1 G#4:1 E4:1 | A4:3"
    b = "C5:1 F5:1 A5:1 | G5:2 D5:1 | E5:1.5 D5:.5 B4:1 | C5:2 A4:1 | A4:1 C5:1 F5:1 | E5:2 G4:1 | D5:1 F5:1 A4:1 | G#4:2 B4:1"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("floresta", 0, x, y, 3)
    # luz entre as folhas
    h = m.parte(46, -25, -0.35, 0.5)
    folha = [(0, 0, 1), (.5, 2, .7), (1, 3, .8), (1.5, 4, .65), (2, 3, .7), (2.5, 2, .55)]
    for c, x in ((0, "Am | F | Am | E"), (4, A), (12, A), (20, B), (28, A2)): h.dedilha(c, x, folha, 41, 56, 2.6)
    h.dedilha(36, "Am | Am", [(0, 0, 1), (.5, 1, .8), (1, 2, .8), (1.5, 3, .8), (2, 4, .8)], 41, 52, 4)
    # o passo
    x = m.parte(43, -23.5, 0, 0.35)
    passo = [(0, "r", 1.5, 1), (2.06, "q", .8, .7)]
    x.baixo(2, "Am | E", passo, 33, 62)
    for c, y in ((4, A), (12, A), (20, B), (28, A2)): x.baixo(c, y, passo, 33, 72)
    k = m.parte(116, -30, 0, 0.6)
    for c, y in ((2, "Am | E"), (4, A), (12, A), (28, A2)): k.baixo(c, y, [(0, "r", .6, 1), (2.06, "r", .4, .5)], 33, 54)
    # madeira que estala: um bloco de cada lado, nunca no tempo
    e1 = m.parte(0, -31, -0.6, 0.6, bateria=True)
    e2 = m.parte(0, -32, 0.6, 0.6, bateria=True)
    e1.bate(4, 16, {BLOCO: [(1.35, .8), (1.6, .5)]}, 48), e2.bate(5, 30, {BLOCO: [(2.6, .7)]}, 44)
    # quem canta: clarinete; na volta, flauta longe e viola por baixo; no fim os dois
    cl = m.parte(71, -22, 0.1, 0.45)
    cl.canto(4, a, 76), cl.canto(28, a2, 72)
    fl = m.parte(73, -24.5, -0.35, 0.65)
    fl.canto(12, a, 66, 1), fl.canto(35, "r:1 E5:.5 D5:.5 C5:1 | A4:3", 50)
    vi = m.parte(41, -23.5, 0.3, 0.45, agudo=5400)
    vi.canto(12, "E4:3 | C4:3 | E4:3 | B3:3 | A3:3 | E4:3 | D4:3 | B3:2 E4:1", 68), vi.canto(28, "C4:3 | C4:3 | E4:3 | B3:3 | A3:3 | E4:3 | D4:3 | C4:3", 62)
    # a copa abre
    c = m.parte(48, -25, 0, 0.55)
    c.cama(12, A, 58, 3, 46), c.cama(20, B, 65, 4, 66), c.cama(28, A2, 58, 3, 48)
    c.expr((0, 60), (12, 74), (20, 92), (24, 114), (27, 104), (30, 76), (37, 58))
    t = m.parte(60, -24, -0.2, 0.6, agudo=4200)
    t.canto(20, b, 74, -1)
    ob = m.parte(68, -24, 0.15, 0.45)
    ob.canto(20, b, 74)
    co = m.parte(52, -28, 0, 0.7)
    co.cama(20, B, 62, 3, 58)
    return m

def salinas():
    # canção de marujo cantada em terra seca: o balanço do casco continua (forte no 1, leve no 3), mas ninguém sai do lugar. A concertina
    # respira feito maré, a viola dedilha, e o sino do porto bate de vez em quando fora da conta. Na parte do meio o violino pede o mar de volta
    m = Musica("salinas", 88, 3, 38, 71, "campo", -21)
    A = "Dm | C | Dm | Am | Bb | F | C | Dm"
    B = "F | C | Gm | Dm | Bb | F | Gm | A"
    A2 = "Dm | C | Dm | Am | Bb | F | A | Dm"
    a = "D5:1.5 E5:.5 F5:1 | E5:2 C5:1 | D5:1.5 C5:.5 A4:1 | A4:3~ | Bb4:1.5 C5:.5 D5:1 | C5:2 A4:1 | G4:1.5 A4:.5 C5:1 | D5:2 r:1"
    a2 = "D5:1.5 E5:.5 F5:1 | E5:2 C5:1 | D5:1.5 C5:.5 A4:1 | A4:3~ | Bb4:1.5 C5:.5 D5:1 | C5:2 A4:1 | A4:1 C#5:1 E5:1 | D5:3"
    b = "A5:1.5 G5:.5 F5:1 | G5:2 E5:1 | D5:1 G5:1 Bb5:1 | A5:3 | F5:1.5 G5:.5 F5:1 | C5:2 F5:1 | D5:1 Bb4:1 G4:1 | A4:2 C#5:1"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("salinas", 0, x, y, 3)
    # viola de mão: o casco balançando
    v = m.parte(24, -24, -0.3, 0.45)
    onda = [(0, 0, 1), (.5, 2, .65), (1, 3, .8), (1.5, 2, .55), (2, 4, .85), (2.5, 3, .55)]
    for c, x in ((0, "Dm | C | Dm | A"), (4, A), (12, A), (20, B), (28, A2)): v.dedilha(c, x, onda, 45, 60, 2)
    v.dedilha(36, "Dm | Dm", [(0, 0, 1), (.5, 1, .8), (1, 2, .8), (1.5, 3, .8), (2, 4, .8)], 45, 54, 4)
    x = m.parte(43, -24, 0, 0.35)
    for c, y in ((4, A), (12, A), (20, B), (28, A2)): x.baixo(c, y, [(0, "r", 1.6, 1), (2, "q", .8, .6)], 33, 68)
    # o sino do porto, na hora da maré
    s = m.parte(14, -28, 0.45, 0.8)
    s.canto(0, "D4:3 | r:3 | r:3 | r:1 D4:2", 52), s.canto(19, "r:2 A3:1", 46), s.canto(27, "r:1.5 D4:1.5", 48), s.canto(36, "D4:3", 50)
    # quem canta: concertina; na volta entra o assobio longe
    c = m.parte(23, -22.5, 0.12, 0.45, agudo=5200)
    c.canto(4, a, 74), c.canto(12, a, 66), c.canto(28, a2, 72)
    f = m.parte(78, -28, -0.4, 0.75)
    f.canto(12, "r:3 | r:3 | A5:2 G5:1 | E5:3 | F5:2 D5:1 | F5:3 | E5:2 G5:1 | F5:2 r:1", 56), f.canto(34, "r:1 E5:1 C#5:1 | D5:3 | A5:3", 48)
    # fole por baixo: enche e esvazia
    k = m.parte(48, -26, 0, 0.6)
    k.cama(12, A, 57, 3, 46), k.cama(20, B, 62, 4, 66), k.cama(28, A2, 57, 3, 48)
    k.expr((0, 60), (12, 70), (16, 86), (20, 92), (24, 114), (27, 102), (30, 76), (37, 56))
    w = m.parte(40, -23.5, -0.12, 0.55, agudo=5600)
    w.canto(20, b, 76)
    w.canto(28, "F4:3 | E4:3 | F4:3 | C4:3 | D4:3 | F4:3 | E4:3 | D4:3", 56)
    o = m.parte(60, -26, 0.25, 0.65, agudo=3600)
    o.canto(20, b, 66, -1)
    # corda no mastro
    t = m.parte(0, -33, 0.55, 0.6, bateria=True)
    t.bate(5, 30, {BLOCO: [(2.55, .6)]}, 40)
    return m

def passo():
    # quem sobe canta baixo. O berrante chama de longe (duas notas, a segunda espera), o coro responde sem palavra, e o violoncelo anda no
    # passo de quem leva peso. No meio o calor da cidade: a rabeca e o alaúde. No fim volta o berrante, e ninguém responde
    m = Musica("passo", 66, 4, 30, 83, "campo", -21)
    A = "Am | F | C | G | Am | F | Dm | E"
    B = "F | C | Dm | Am | F | C | Dm | E"
    A2 = "Am | F | C | G | Dm | F | E | Am"
    a = "A4:2 C5:1 B4:1 | A4:3 F4:1 | G4:2 E4:1 G4:1 | D4:3 B4:1 | C5:2 E5:1 C5:1 | C5:2 A4:2 | D5:1.5 C5:.5 A4:1 F4:1 | E4:3 r:1"
    b = "C5:2 F5:2 | E5:3 C5:1 | D5:1.5 E5:.5 F5:2 | E5:3 C5:1 | A4:1 C5:1 F5:2 | E5:2 G5:2 | F5:2 D5:1 A4:1 | B4:3 r:1"
    a2 = "A4:2 C5:1 B4:1 | A4:3 F4:1 | G4:2 E4:1 G4:1 | D4:3 B4:1 | D5:2 A4:1 D5:1 | C5:2 A4:2 | B4:2 G#4:2 | A4:4"
    for x, y in ((A, a), (B, b), (A2, a2)): confere("passo", 0, x, y, 4)
    # o passo: violoncelo e contrabaixo, um pé de cada vez
    x = m.parte(43, -23, 0, 0.4)
    for c, y in ((2, A), (10, B), (18, A2)): x.baixo(c, y, [(0, "r", 1.8, 1), (2, "q", 1.6, .7)], 33, 66)
    c = m.parte(42, -23, 0.14, 0.55)
    c.canto(2, a, 72, -1), c.canto(18, a2, 74, -1)
    # alaúde: fogo baixo
    v = m.parte(24, -25, -0.32, 0.45)
    onda = [(0, 0, 1), (.5, 1, .6), (1, 2, .75), (1.5, 3, .6), (2, 4, .85), (2.5, 3, .6), (3, 2, .7), (3.5, 1, .55)]
    v.dedilha(6, "Am | F | Dm | E", onda, 45, 50, 2), v.dedilha(10, B, onda, 45, 60, 2), v.dedilha(18, A2, onda, 45, 50, 2)
    # rabeca, na cidade
    w = m.parte(40, -24, -0.12, 0.55, agudo=5200)
    w.canto(10, b, 74)
    # coro sem palavra
    k = m.parte(52, -25, 0, 0.7)
    k.cama(0, "Am | Am", 57, 3, 44), k.cama(2, A, 57, 3, 50), k.cama(10, B, 60, 4, 58), k.cama(18, A2, 57, 4, 54), k.cama(26, "Am | F | Am | Am", 57, 3, 44)
    k.expr((0, 50), (4, 74), (9, 92), (12, 104), (16, 112), (18, 84), (24, 96), (28, 54))
    # o berrante: longe, e mais longe
    f = m.parte(60, -24, 0.4, 0.85, agudo=2600)
    f.canto(0, "A3:1.5 E4:2.5 | r:4", 72), f.canto(8, "r:2 A3:.5 E4:1.5 | r:4", 50), f.canto(17, "r:2 E4:2", 54), f.canto(26, "A3:1.5 E4:2.5 | r:4 | A3:1.5 E4:2.5 | r:4", 60)
    # sino do primeiro patamar, um tom que não é do acorde, bem longe
    s = m.parte(14, -31, -0.5, 0.9)
    s.canto(1, "r:2 A3:2", 46), s.canto(9, "r:3 E4:1", 42), s.canto(17, "A3:4", 44), s.canto(27, "r:2 A3:2", 46), s.canto(29, "A3:4", 40)
    return m

def garganta():
    # tropa que anda na hora do sol baixo: alaúde no grave, tambor de mão sem pressa, e o violoncelo segurando a nota do chão. A flauta canta o
    # tema como quem chama um irmão; no meio são quatro vozes, e na volta falta uma de cada vez, até ficar uma só
    m = Musica("garganta", 72, 4, 30, 91, "campo", -21)
    A = "E | E | Am | E | Dm | Am | F | E"
    B = "Am | Dm | F | E | Am | Dm | F | E"
    a = "E4:2 G#4:1 A4:1 | B4:2 G#4:2 | A4:1.5 B4:.5 C5:2 | B4:3 r:1 | A4:2 F4:1 D4:1 | E4:2 C5:1 A4:1 | F4:1 A4:1 C5:2 | B4:2 G#4:2"
    b = "C5:2 B4:1 A4:1 | D5:2 A4:2 | C5:2 A4:1 F4:1 | E4:2 G#4:2 | A4:1 C5:1 E5:2 | D5:2 F5:1 D5:1 | C5:1 A4:1 F4:2 | E4:4"
    for x, y in ((A, a), (B, b)): confere("garganta", 0, x, y, 4)
    # o chão
    x = m.parte(43, -23, 0, 0.4)
    for c, y in ((2, A), (10, B), (18, A)): x.baixo(c, y, [(0, "r", 2.6, 1), (3, "q", 0.9, .6)], 33, 62)
    d = m.parte(42, -27, -0.1, 0.5)
    d.cama(0, " | ".join(["E5"] * 10), 40, 2, 48), d.cama(18, " | ".join(["E5"] * 12), 40, 2, 46)
    # alaúde: a volta curta de quem anda
    v = m.parte(24, -23, -0.3, 0.42)
    onda = [(0, 0, 1), (1, 2, .6), (1.5, 1, .55), (2, 3, .8), (3, 2, .6), (3.5, 1, .5)]
    v.dedilha(2, A, onda, 43, 54, 2), v.dedilha(10, B, onda, 43, 62, 2), v.dedilha(18, A, onda, 43, 54, 2), v.dedilha(26, "E | F | E", onda, 43, 44, 2)
    # tambor de mão
    t = m.parte(0, -26, 0, 0.45, bateria=True)
    t.bate(4, 22, {CONGA: [(0, 1), (2.5, .6)], CONGA_ABAFADA: [(1, .4), (1.5, .3), (3, .5)]}, 58)
    # flauta de cana e as quatro vozes
    f = m.parte(75, -24, 0.3, 0.8, agudo=3200)
    f.canto(2, a, 68), f.canto(18, a, 64)
    c = m.parte(42, -23, 0.14, 0.55)
    c.canto(10, b, 74, -1), c.canto(18, a, 60, -1)
    w = m.parte(41, -25, -0.16, 0.55, agudo=5000)
    w.canto(10, b, 66)
    k = m.parte(52, -26, 0, 0.7)
    k.cama(0, "E | E", 57, 3, 40), k.cama(10, B, 57, 4, 56), k.cama(18, "E | E | Am | E", 57, 3, 50), k.cama(22, "Dm | Am | F | E", 57, 2, 46), k.cama(26, "E | F | E | E", 57, 1, 42)
    k.expr((0, 46), (10, 88), (14, 104), (17, 108), (18, 82), (24, 74), (29, 44))
    return m

def acampamento():
    m = Musica("acampamento", 70, 4, 22, 19, "campo", -22)
    P = "G | D/F# | Em | C | G | D | C | G"
    Q = "Em | C | G | D | Em | C | Am | D"
    p = "B4:1 D5:1 G5:2 | F#5:1.5 E5:.5 D5:2 | E5:1 G5:1 B4:2 | C5:1 E5:1 D5:1 C5:1 | B4:1 D5:1 G5:1 A5:1 | A5:1 F#5:1 D5:2 | E5:1.5 D5:.5 C5:1 E5:1 | D5:4"
    q = "G5:2 F#5:1 E5:1 | E5:1 D5:1 C5:2 | B4:1 D5:1 G5:2 | F#5:3 r:1 | B5:1.5 A5:.5 G5:1 E5:1 | G5:1 E5:1 C5:2 | C5:1 E5:1 A5:1 G5:1 | F#5:2 A5:1 F#5:1"
    for x, y in ((P, p), (Q, q)): confere("acampamento", 0, x, y, 4)
    a = m.parte(24, -23, -0.12, 0.3)
    b = m.parte(24, -26, -0.12, 0.3)
    ar = [(0, 0, 1.15), (.5, 2, .7), (1, 3, .8), (1.5, 2, .65), (2, 1, 1), (2.5, 3, .7), (3, 2, .75), (3.5, 3, .65)]
    b.dedilha(0, "G", ar, 43, 58, 2.2), b.dedilha(1, P, ar, 43, 60, 2.2), b.dedilha(9, Q, ar, 43, 60, 2.2), b.dedilha(17, "G | D | C | G", ar, 43, 58, 2.2), b.dedilha(21, "G", [(0, 0, 1), (.12, 2, .8), (.24, 3, .8), (.36, 4, .8)], 43, 56, 3.5)
    a.canto(1, p, 74, 0, 1.4), a.canto(17, "B4:1 D5:1 G5:1 A5:1 | A5:1 F#5:1 D5:2 | E5:1.5 D5:.5 C5:1 E5:1 | D5:4", 68, 0, 1.4)
    o = m.parte(79, -26, 0.3, 0.5)
    o.canto(9, q, 66)
    vc = m.parte(42, -29, 0.2, 0.4)
    vc.baixo(9, Q, [(0, "r", 3.9, 1)], 38, 54)
    return m

def fortim():
    # gente de longe acampada num forte morto: escala de fora, tambor de mão, saltério
    m = Musica("fortim", 100, 4, 36, 23, "salao", -21)
    A = "E | E5 | E | E5 | Am | Dm | F | E"
    a = "E4:.5 F4:.5 G#4:1 A4:.5 G#4:.5 F4:1 | E4:3 r:1 | r:1 B4:1 C5:.5 B4:.5 A4:1 | G#4:1 F4:1 E4:2 | A4:1 C5:1 B4:1 A4:1 | D5:1.5 C5:.5 A4:1 F4:1 | C5:1 A4:1 F4:1 A4:1 | G#4:1 F4:1 E4:2"
    confere("fortim", 0, A, a, 4)
    dr = m.parte(42, -26, -0.1, 0.45)
    dr.cama(0, " | ".join(["E5"] * 36), 40, 2, 54, 1.1)
    t = m.parte(0, -23, 0, 0.4, bateria=True)
    r1 = {CONGA: [(0, 1), (1.5, .7), (3, .8)], CONGA_ABAFADA: [(.5, .4), (1, .5), (2, .55), (2.5, .5), (3.5, .6)]}
    t.bate(2, 34, r1, 72)
    tk = m.parte(116, -26, 0, 0.5)
    for c in range(4, 36):
        for q, v in ((0, 92), (2.5, 62)): tk.n(c * 4 + q, 1, 40, v)
    pa = m.parte(0, -31, 0.4, 0.4, bateria=True)
    pa.bate(12, 24, {PANDEIRO: [(1, .6), (2, .4), (3, .8), (3.5, .4)]}, 66)
    s = m.parte(15, -23, 0.25, 0.4)
    s.canto(4, a, 76), s.canto(28, a, 80)
    ch = m.parte(111, -26, -0.25, 0.45, agudo=4200)
    ch.canto(12, a, 72, 0, 1.0)
    vi = m.parte(41, -24, -0.2, 0.45)
    vi.canto(20, "E4:4 | F4:2 G#4:2 | A4:3 G#4:1 | E4:4 | C5:2 B4:1 A4:1 | A4:2 F4:2 | F4:1 A4:1 C5:2 | B4:2 G#4:2", 74), vi.canto(28, a, 74, -1)
    c = m.parte(48, -28, 0, 0.5)
    c.cama(20, "E5 | F | Am | E5 | Am | Dm | F | E", 56, 3, 60), c.cama(28, A, 56, 3, 62)
    return m

def mina():
    # quase nada: um bordão, vozes longe e uma nota de harpa que se perde no escuro
    m = Musica("mina", 56, 4, 22, 29, "caverna", -26)
    P = "Dm | Dm | Bb | Bb | Gm | Gm | Eb | Eb | Dm | Dm | Bb | Bb | Gm | Gm | A | A | Dm | Dm | Eb | Eb | Dm | Dm"
    b = m.parte(43, -27, 0, 0.5)
    b.cama(0, " | ".join(["D5"] * 22), 33, 2, 58, 1.1)
    k = m.parte(53, -27, 0, 1.0)
    k.cama(4, " | ".join(P.split(" | ")[4:]), 55, 3, 52)
    k.expr((0, 40), (4, 50), (8, 95), (12, 55), (16, 100), (19, 60), (22, 40))
    h = m.parte(46, -29, 0.35, 0.9)
    for t, n, v in ((3, "A4", 54), (7, "D5", 46), (8, "F5", 50), (18, "D5", 50), (19, "Bb4", 44), (27, "G4", 52), (29, "Bb4", 46), (36, "A4", 54), (38, "F4", 46), (39, "D4", 50), (50, "G5", 40), (51, "D5", 44), (58, "E4", 52), (61, "C#5", 48), (67, "A4", 54), (70, "D5", 46), (75, "G4", 48), (79, "Bb4", 40), (82, "D4", 52)):
        from musica import nota
        h.n(t, 6, nota(n), v)
    v = m.parte(42, -29, -0.3, 0.8)
    v.canto(8, "D3:4 | F3:2 E3:2 | D3:4 | r:4 | Bb2:4 | D3:2 G3:2 | A3:4 | C#3:4", 56)
    return m

def cripta():
    # o coro da cripta: órgão e voz de homem, sempre a mesma página, e param sempre no mesmo lugar, esperando um sino que não toca
    m = Musica("cripta", 62, 4, 24, 31, "igreja", -22)
    A = "Dm | Gm | C | F | Bb | Gm | A | A"
    a = "A3:1 D4:1 E4:1 F4:1 | G4:2 F4:1 D4:1 | E4:2 D4:1 C4:1 | F4:3 r:1 | F4:1 E4:1 D4:2 | Bb3:1 D4:1 G4:2 | E4:2 D4:1 C#4:1 | E4:2 r:2"
    b = "F3:2 A3:2 | Bb3:2 G3:2 | G3:2 E3:2 | A3:3 r:1 | F3:2 Bb3:2 | G3:2 Bb3:2 | A3:2 G3:1 E3:1 | C#4:2 r:2"
    for q in (4, 14): confere("cripta", q, A, a, 4), confere("cripta", q, A, b, 4)
    p = m.parte(43, -30, 0, 0.6)
    p.cama(0, " | ".join(["D5"] * 4), 33, 2, 52, 1.1), p.cama(12, "D5 | D5", 33, 2, 46, 1.1), p.cama(22, "D5 | D5", 33, 2, 46, 1.1)
    o = m.parte(19, -25, -0.1, 0.9)
    o.canto(1, "D3:4 | A3:2 D3:2 | r:4", 52)
    o.cama(4, "Dm | Gm | C | F | Bb | Gm | A", 55, 3, 54), o.cama(14, "Dm | Gm | C | F | Bb | Gm | A", 57, 4, 74)
    o.n(44, 1.9, 45, 54), o.n(84, 1.9, 45, 74), o.n(84, 1.9, 57, 74)
    for i, k in enumerate((38, 43, 36, 41, 46, 43, 45)): o.n((14 + i) * 4, 3.9, k, 72)
    t = m.parte(52, -22, 0.12, 0.9)
    t.canto(4, a, 74), t.canto(14, a, 96)
    g = m.parte(53, -24.5, -0.2, 0.9)
    g.canto(4, b, 62), g.canto(14, b, 88, -1), g.canto(14, b, 74)
    v = m.parte(42, -26, 0.25, 0.7)
    v.canto(14, a, 70, -1)
    # o lugar do sino: só a sala, e alguém que vira a mesma página
    h = m.parte(46, -31, 0.3, 1.0)
    h.n(50, 5, 57, 46), h.n(91, 5, 57, 46), h.n(93, 3, 62, 38)
    return m

def esconderijo():
    # quem anda na ponta do pé e conta moeda: corda beliscada, fagote sonso e um cravo que não erra a conta
    m = Musica("esconderijo", 96, 4, 36, 41, "salao", -22)
    A = "Gm | Gm | Cm | D | Eb | Cm | D | Gm"
    B = "Bb | F | Gm | D | Eb | Bb | Cm | D"
    a = "G3:.5! Bb3:.5 D4:1 r:.5 C4:.5 Bb3:1 | G3:1.5 A3:.5 Bb3:1 r:1 | C4:.5! D4:.5 Eb4:1 r:.5 D4:.5 C4:1 | A3:1 F#3:1 D3:1 r:1 | Eb3:.5! G3:.5 Bb3:1 r:.5 Ab3:.5 G3:1 | C4:1 G3:1 Eb3:1 r:1 | D3:.5 F#3:.5 A3:1 C4:1 A3:1 | G3:2 r:2"
    b = "D5:2 Bb4:1 F4:1 | C5:2 A4:2 | Bb4:1 A4:.5 G4:.5 D4:2 | A4:3 r:1 | G4:2 Bb4:1 Eb5:1 | D5:2 Bb4:2 | C5:1 Bb4:.5 A4:.5 G4:1 Eb4:1 | F#4:3 r:1"
    for x, y in ((A, a), (B, b)): confere("esconderijo", 0, x, y, 4)
    pz = m.parte(45, -22, -0.15, 0.35)
    passo = [(0, "r", .35, 1), (1, "q", .35, .7), (2, "r", .35, .9), (2.5, "r", .3, .5), (3, "q", .35, .75)]
    form = [(4, A), (12, A), (20, B), (28, A)]
    pz.baixo(0, "Gm | Gm | Gm | D", passo, 36, 74)
    for c, x in form: pz.baixo(c, x, passo, 36, 80)
    fg = m.parte(70, -20.5, 0.1, 0.4)
    fg.canto(4, a, 86), fg.canto(12, a, 92), fg.canto(28, a, 94)
    conta = [(q * .5, k, v) for q, (k, v) in enumerate(((0, 1), (2, .6), (1, .75), (2, .6), (3, .9), (2, .6), (1, .75), (2, .55)))]
    cr = m.parte(6, -27, 0.35, 0.35, agudo=5200)
    cr.dedilha(12, A, conta, 60, 62, .45), cr.dedilha(20, B, conta, 60, 66, .45), cr.dedilha(28, A, conta, 60, 66, .45)
    vi = m.parte(42, -23.5, -0.25, 0.5)
    vi.canto(20, b, 84, -1)
    ob = m.parte(68, -25, 0.25, 0.45)
    ob.canto(20, b, 74)
    st = m.parte(48, -29, 0, 0.5)
    st.cama(12, A, 55, 3, 50), st.cama(20, B, 57, 3, 60), st.cama(28, A, 57, 3, 58)
    t = m.parte(0, -27, -0.1, 0.4, bateria=True)
    t.bate(0, 36, {BLOCO: [(1, .6), (3, .7)], TRIANGULO: [(3.5, .3)]}, 60)
    t.bate(12, 24, {CONGA_ABAFADA: [(0, .7), (1.5, .45), (2, .6), (3.5, .5)], CHOCALHO: [(q * .5, .4 + .2 * (q % 2)) for q in range(8)]}, 62)
    return m

def moinho():
    # a valsa que a banda tocava no coreto na noite em que a água chegou, lembrada devagar, lá de baixo. A mó marca o tempo, e nunca adianta
    m = Musica("moinho", 84, 3, 36, 53, "igreja", -23)
    A = "Dm | Gm | A | Dm | Bb | Gm | A | A"
    A2 = "Dm | Gm | A | Dm | Bb | Gm | A | Dm"
    B = "F | C | Gm | Dm | Bb | F | Gm | A"
    a = "D5:2 A4:1 | Bb4:2 G4:1 | A4:1 C#5:1 E5:1 | D5:3 | F5:2 D5:1 | Bb4:2 D5:1 | C#5:2 E5:1 | A4:2 r:1"
    a2 = "D5:2 A4:1 | Bb4:2 G4:1 | A4:1 C#5:1 E5:1 | D5:3 | F5:2 D5:1 | Bb4:1 A4:1 G4:1 | E4:1 G4:1 C#5:1 | D5:3"
    b = "A4:2 C5:1 | G4:2 E5:1 | D5:2 Bb4:1 | A4:3 | D5:2 F5:1 | C5:2 A4:1 | Bb4:1 A4:1 G4:1 | A4:2 r:1"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("moinho", 0, x, y, 3)
    # a mó: madeira no um, e o eixo respondendo atrasado
    t = m.parte(0, -31, -0.35, 0.6, bateria=True)
    t.bate(0, 36, {CHOCALHO: [(0, .8), (1.5, .45)]}, 44)
    # caixinha de música: é como a melodia fica quando ninguém mais a toca direito
    cx = m.parte(10, -25, 0.15, 0.7)
    cx.canto(4, a, 58), cx.canto(28, a2, 54)
    h = m.parte(46, -26, -0.2, 0.6)
    v = [(0, 0, 1.0), (1, 2, .55), (2, 3, .5)]
    h.dedilha(0, "Dm | Dm | Gm | A", v, 38, 52, 2.6)
    for c, x in ((4, A), (12, A2), (20, B), (28, A2)): h.dedilha(c, x, v, 38, 55, 2.6)
    # a tuba do coreto, sozinha, lá no fundo
    tu = m.parte(58, -25.5, 0.3, 0.75, agudo=1500)
    for q, x in ((12, A2), (20, B)): tu.baixo(q, x, [(0, "r", 1.4, 1)], 31, 60)
    vc = m.parte(42, -23.5, -0.1, 0.6, agudo=4200)
    vc.canto(12, a2, 70, -1), vc.canto(20, b, 74, -1)
    c = m.parte(48, -30, 0, 0.7)
    c.cama(12, A2, 55, 3, 40), c.cama(20, B, 57, 3, 48), c.cama(28, A2, 55, 3, 40)
    return m

def serraria():
    # canto de trabalho de quem serra a dois: um puxa, o outro devolve. Só que ninguém devolve. A serra marca o tempo e, longe, a corneta
    # do vigia chama: dois longos e um curto
    m = Musica("serraria", 74, 4, 28, 71, "salao", -22.5)
    A = "Em | Em | C | D | Em | Am | B | B"
    A2 = "Em | Em | C | D | Em | Am | B | Em"
    B = "G | D | Am | Em | C | G | Am | B"
    a = "E4:2 G4:1 B4:1 | A4:1 G4:1 E4:2 | E4:2 G4:1 C5:1 | B4:1 A4:1 F#4:2 | G4:2 E4:1 G4:1 | A4:1 C5:1 E5:2 | D#5:2 B4:2 | F#4:2 r:2"
    a2 = "E4:2 G4:1 B4:1 | A4:1 G4:1 E4:2 | E4:2 G4:1 C5:1 | B4:1 A4:1 F#4:2 | G4:2 E4:1 G4:1 | A4:1 C5:1 E5:2 | D#5:2 F#4:2 | E4:4"
    b = "B4:2 D5:1 B4:1 | A4:1 D5:1 F#5:2 | E5:2 C5:1 A4:1 | B4:1 G4:1 E4:2 | E5:2 G5:1 E5:1 | D5:1 B4:1 G4:2 | A4:1 C5:1 E5:2 | D#5:2 r:2"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("serraria", 0, x, y, 4)
    # a serra: vai no um, volta no três, e o malho de madeira responde
    t = m.parte(0, -28, -0.25, 0.55, bateria=True)
    t.bate(0, 28, {CHOCALHO: [(0, .8), (.25, .35), (2, .6), (2.25, .28)]}, 50)
    t.bate(4, 24, {CONGA_ABAFADA: [(0, .6), (3.5, .35)]}, 48)
    # saltério de martelo e baixo de corda, o par que trabalha
    s = m.parte(15, -24.5, 0.2, 0.6)
    v = [(0, 0, 1.0), (1, 2, .5), (2, 1, .75), (3, 3, .45)]
    s.dedilha(0, "Em | Em | Am | B", v, 40, 54, 1.6)
    for c, x in ((4, A), (12, B), (20, A2)): s.dedilha(c, x, v, 40, 57, 1.6)
    bx = m.parte(43, -25.5, -0.15, 0.5, agudo=1800)
    for q, x in ((4, A), (12, B), (20, A2)): bx.baixo(q, x, [(0, "r", 1.8, 1), (2, "r", 1.6, .7)], 28, 58)
    # a voz de quem puxa: rabeca grave; na volta, o outro lado do cabo já não responde
    r = m.parte(42, -22.5, -0.1, 0.65, agudo=4200)
    r.canto(4, a, 70, -1), r.canto(12, b, 74, -1)
    fl = m.parte(75, -25.5, 0.25, 0.85)
    fl.canto(20, a2, 60)
    # dois longos e um curto, atrás da parede
    tr = m.parte(60, -29, 0.45, 1.0, agudo=1400)
    for q in (3, 11, 19, 27): tr.canto(q, "B3:1.4 r:0.1 B3:1.4 r:0.1 E4:0.5 r:0.5", 62)
    c = m.parte(48, -30.5, 0, 0.75)
    c.cama(12, B, 55, 3, 46), c.cama(20, A2, 53, 3, 40)
    return m

def casulos():
    # cantiga de ninar. Quem canta está acordada há quarenta e três anos, de boca fechada, pra não acordar ninguém. A corda de arco dedilha,
    # um coração bate a cada dois compassos, e a melodia nunca chega na última nota: se chegar, alguém acorda
    m = Musica("casulos", 63, 3, 36, 83, "igreja", -23)
    A = "Am | F | C | G | Am | Dm | E | E"
    A2 = "Am | F | C | G | Am | Dm | E | Am"
    B = "F | C | Dm | Am | F | C | Dm | E"
    a = "E5:2 C5:1 | A4:2 C5:1 | G4:2 E4:1 | G4:1 B4:1 D5:1 | C5:2 A4:1 | F4:1 A4:1 D5:1 | B4:3 | G#4:2 r:1"
    a2 = "E5:2 C5:1 | A4:2 C5:1 | G4:2 E4:1 | G4:1 B4:1 D5:1 | C5:2 A4:1 | F4:1 A4:1 D5:1 | B4:2 G#4:1 | A4:1 r:2"
    b = "A4:1 C5:1 F5:1 | E5:2 C5:1 | D5:1 F5:1 A5:1 | E5:3 | C5:1 A4:1 F4:1 | G4:2 E4:1 | F4:1 A4:1 D5:1 | B4:2 r:1"
    for x, y in ((A, a), (A2, a2), (B, b)): confere("casulos", 0, x, y, 3)
    # o coração: dois toques surdos, e um silêncio comprido
    t = m.parte(0, -31, 0, 0.6, bateria=True)
    for q in range(0, 36, 2): t.bate(q, 1, {CONGA_ABAFADA: [(0, .8), (.42, .5)]}, 44)
    # corda de arco: tripa dedilhada, seca, uma nota por vez
    v = [(0, 0, 1.0), (1, 2, .6), (2, 1, .5)]
    p = m.parte(45, -25, -0.25, 0.55)
    p.dedilha(0, "Am | Am | F | E", v, 40, 54, .5)
    for c, x in ((4, A), (12, B), (20, A), (28, A2)): p.dedilha(c, x, v, 40, 56, .5)
    # a harpa é o fio: sobe fina por cima, e só na volta
    h = m.parte(46, -26.5, 0.3, 0.7)
    vh = [(.5, 2, .5), (1.5, 3, .55), (2.5, 4, .45)]
    h.dedilha(12, B, vh, 52, 50, 2.4), h.dedilha(28, A2, vh, 52, 46, 2.4)
    # a voz, de boca fechada
    z = m.parte(53, -23.5, 0.05, 0.75, agudo=3600)
    z.canto(4, a, 62, -1), z.canto(28, a2, 60, -1)
    # quem responde é a viola, de dentro do casulo
    vc = m.parte(41, -24.5, -0.15, 0.7, agudo=3800)
    vc.canto(12, b, 66, -1), vc.canto(20, a, 62, -1)
    c = m.parte(49, -31, 0, 0.7)
    c.cama(4, A, 55, 3, 38), c.cama(12, B, 57, 3, 46), c.cama(20, A, 55, 3, 42), c.cama(28, A2, 55, 3, 38)
    return m

def castelo():
    # a mesma marcha de Altamonte, de quem voltou dela: em menor, devagar, atrás de uma parede. O tambor da ronda não para nunca. Em cima dele
    # gente vivendo há um ano no mesmo lugar: viola, um clarinete que assobia a marcha e esquece o fim, a sanfona velha do salão
    m = Musica("castelo", 76, 4, 36, 97, "salao", -22)
    A = "Em | Em | C | G | Am | Em | B | B"
    B = "G | D | Em | C | Am | Em | F#m | B"
    a = "E4:1.5 F#4:.5 G4:1 B4:1 | G4:2 E4:2 | E4:1.5 G4:.5 C5:2 | B4:3 r:1 | C5:1.5 B4:.5 A4:1 C5:1 | B4:2 G4:1 E4:1 | F#4:1.5 A4:.5 B4:2 | r:4"
    b = "D5:1 B4:1 G4:2 | A4:1.5 B4:.5 A4:1 F#4:1 | G4:3 E4:1 | E4:2 G4:2 | C5:1 A4:1 E4:2 | B4:1.5 A4:.5 G4:1 E4:1 | C#5:2 A4:1 F#4:1 | D#4:2 r:2"
    for x, y in ((A, a), (B, b)): confere("castelo", 0, x, y, 4)
    # a ronda: uma batida funda e três miúdas, trinta e seis compassos sem falhar
    t = m.parte(116, -26, 0.1, 0.6)
    for c in range(36):
        for q, v in ((0, 78), (2, 46), (3, 52), (3.5, 38)): t.n(c * 4 + q, .8, 38 if q == 0 else 42, v)
    # a viola de quem está de folga
    v = m.parte(24, -23.5, -0.3, 0.35)
    ar = [(0, 0, 1.1), (1, 2, .7), (1.5, 3, .7), (2, 1, .9), (3, 3, .7), (3.5, 2, .6)]
    v.dedilha(2, "Em | Em", ar, 40, 50, 1.8), v.dedilha(4, A, ar, 40, 58, 1.8), v.dedilha(12, B, ar, 40, 60, 1.8), v.dedilha(20, A, ar, 40, 58, 1.8), v.dedilha(28, A, ar, 40, 52, 1.8)
    # quem assobia a marcha: clarinete, e no fim da frase ninguém completa
    cl = m.parte(71, -22.5, 0.2, 0.5, agudo=4200)
    cl.canto(4, a, 70), cl.canto(28, a, 60)
    # a dança do salão: a sanfona e a rabeca, longe
    sf = m.parte(21, -26.5, -0.15, 0.6, agudo=3600)
    sf.canto(12, b, 66)
    ra = m.parte(110, -25, 0.32, 0.55, agudo=5000)
    ra.canto(12, b, 62, -1), ra.canto(20, a, 72)
    # a trompa do cerco, do outro lado do muro. Podia ser verdade
    tr = m.parte(60, -28, -0.45, 0.85, agudo=2600)
    tr.canto(11, "r:2 B3:.75 B3:.25 E4:1", 60), tr.canto(27, "r:2 B3:.75 B3:.25 E4:1", 56)
    vc = m.parte(42, -25.5, -0.05, 0.4)
    vc.baixo(4, A, [(0, "r", 3.9, 1)], 36, 54), vc.baixo(12, B, [(0, "r", 1.9, 1), (2, "q", 1.9, .75)], 36, 60), vc.baixo(20, A, [(0, "r", 3.9, 1)], 36, 62)
    c = m.parte(48, -30, 0, 0.6)
    c.cama(12, B, 55, 3, 44), c.cama(20, A, 55, 3, 52)
    return m

def pocos():
    # embaixo da cidade dos goblins. O canto de trabalho deles, o mesmo de cima, só que cochichado: tem alguém dormindo. O contrabaixo e o
    # violoncelo sobem e descem devagar, dois compassos de cada vez: é a respiração dela. No meio ela canta pros ovos, no corne inglês, uma
    # cantiga de ninar que é a melodia dos goblins mais lenta e virada do avesso. Ninguém sabe quem aprendeu com quem
    m = Musica("pocos", 72, 4, 36, 61, "salao", -21.5)
    A = "Dm | Dm | Gm | Dm | Bb | Gm | A | A"
    B = "F | C | Dm | Bb | F | Gm | A | A"
    a = "D4:1 F4:.5 G4:.5 A4:1 F4:1 | D4:1 F4:.5 E4:.5 D4:2 | G4:1 Bb4:.5 A4:.5 G4:1 D4:1 | F4:1 A4:.5 G4:.5 F4:2 | D4:1 F4:.5 E4:.5 D4:1 Bb3:1 | D4:1 G4:.5 F4:.5 D4:2 | E4:1 C#4:1 A3:1 C#4:1 | E4:3 r:1"
    b = "C5:3 A4:1 | G4:2 E4:2 | F4:1.5 G4:.5 A4:2 | D5:3 Bb4:1 | C5:3 A4:1 | Bb4:2 G4:1 D4:1 | E4:2 A4:2 | C#5:4"
    b2 = "C5:3 A4:1 | G4:2 E4:2 | F4:1.5 G4:.5 A4:2 | D5:3 F5:1 | C5:3 A4:1 | Bb4:2 G4:1 D4:1 | E4:2 C#4:2 | A3:4"
    for x, y in ((A, a), (B, b), (B, b2)): confere("pocos", 0, x, y, 4)
    # a respiração: enche em dois compassos, esvazia em dois, a música inteira
    r = m.parte(43, -23, 0, 0.6, agudo=1800)
    for c in range(0, 36, 4): r.n(c * 4, 8.2, 38, 66), r.n(c * 4 + 8, 7.8, 33, 56)
    r.expr(*[(c, 60 if (c // 2) % 2 == 0 else 104) for c in range(0, 36, 2)])
    v = m.parte(42, -25.5, -0.2, 0.55, agudo=2600)
    v.baixo(4, A, [(0, "r", 3.9, 1)], 40, 50), v.baixo(12, B, [(0, "r", 1.9, 1), (2, "q", 1.9, .7)], 40, 60), v.baixo(20, B, [(0, "r", 1.9, 1), (2, "q", 1.9, .75)], 40, 64), v.baixo(28, A, [(0, "r", 3.9, .8)], 40, 46)
    # o cochicho: saltério e fagote, bem perto do ouvido, com pausa pra escutar
    s = m.parte(15, -26, -0.35, 0.35, agudo=5200)
    s.canto(4, a, 58), s.canto(28, a, 50)
    f = m.parte(70, -25.5, 0.2, 0.4, agudo=3000)
    f.canto(8, "D3:1 F3:.5 E3:.5 D3:1 Bb2:1 | D3:1 G3:.5 F3:.5 D3:2 | E3:2 C#3:2 | A2:3 r:1", 58), f.canto(28, a, 52, -1)
    # martelinho com pano na ponta
    h = m.parte(116, -30, 0.15, 0.5, agudo=1500)
    for c in list(range(4, 12)) + list(range(28, 36)):
        for q, k in ((0, 52), (1.5, 34), (2, 44), (3, 34)): h.n(c * 4 + q, .6, 45 if q else 41, k)
    # ela canta
    ci = m.parte(69, -21.5, 0.05, 0.65, agudo=5200)
    ci.canto(12, b, 78), ci.canto(20, b2, 74)
    hp = m.parte(46, -25, 0.32, 0.6)
    vh = [(0, 0, .9), (1, 2, .7), (2, 3, .75), (3, 1, .6)]
    hp.dedilha(12, B, vh, 48, 50, 3), hp.dedilha(20, B, [(0, 0, .9), (.5, 1, .55), (1, 2, .7), (2, 4, .75), (2.5, 3, .55), (3, 2, .6)], 48, 52, 3)
    co = m.parte(53, -28, -0.05, 0.8, agudo=2800)
    co.cama(20, B, 57, 3, 50), co.cama(0, "Dm | Dm | Dm | Dm", 50, 2, 34)
    c = m.parte(49, -28.5, 0, 0.7)
    c.cama(12, B, 60, 3, 44), c.cama(20, B, 60, 4, 56), c.cama(28, A, 57, 2, 34)
    # doze gotas de cristal no fim da cantiga: ela conta os ovos. Faltam sete
    g = m.parte(10, -30, 0.4, 0.8)
    for i, k in enumerate((81, 84, 86, 89, 93)): g.n(26 * 4 + i * .75, 2, k, 46 - i * 3)
    return m

def pedreira():
    # o hino que os mineiros cantavam no domingo, na capela de sal, com o mar em cima. Agora quem canta são as estátuas, e elas decoraram de ouvido:
    # a primeira volta é certa, na segunda a frase acaba um tempo antes, e na última cada voz segue a do lado, e não o hino. A picareta marca o passo
    m = Musica("pedreira", 60, 4, 34, 131, "igreja", -22)
    A = "Dm | Gm | Dm | A | Bb | F | Gm | Dm"
    B = "F | C | Dm | Bb | Gm | Dm | A | A"
    a = "D4:2 F4:1 A4:1 | G4:2 Bb4:2 | A4:3 F4:1 | E4:4 | D4:1 F4:1 Bb4:2 | A4:2 C5:1 A4:1 | G4:1.5 F4:.5 D4:2 | D4:4"
    b = "C5:2 A4:2 | G4:2 E4:2 | F4:1 A4:1 D5:2 | D5:2 Bb4:2 | Bb4:2 G4:2 | A4:2 F4:2 | E4:2 A4:2 | C#4:4"
    for x, y in ((A, a), (B, b)): confere("pedreira", 0, x, y, 4)
    # a picareta, longe: dois golpes e um respiro
    p = m.parte(0, -30, 0.4, 0.85, bateria=True)
    for c in range(2, 32):
        for q, v in ((1, 62), (2.5, 40 if c % 3 else 0)):
            if v: p.n(c * 4 + q, .3, BLOCO, v)
    # harmônio e contrabaixo: o chão
    h = m.parte(20, -26, 0, 0.7, agudo=2600)
    h.cama(0, "Dm | Dm", 50, 3, 40), h.cama(2, A, 50, 3, 50), h.cama(10, B, 53, 4, 54), h.cama(18, A, 50, 3, 48), h.cama(26, A, 50, 3, 46)
    x = m.parte(43, -25, 0, 0.5)
    for c, y in ((2, A), (10, B), (18, A), (26, A)): x.baixo(c, y, [(0, "r", 3.9, 1)], 26, 58)
    # as vozes: homem no grave primeiro, depois o coro todo
    v = m.parte(52, -23, -0.1, 0.8)
    v.canto(2, a, 62, -1), v.canto(10, b, 66, -1), v.canto(18, "D4:2 F4:1 A4:1 | G4:2 Bb4:1 r:1 | A4:3 r:1 | E4:3 r:1 | D4:1 F4:1 Bb4:1 r:1 | A4:2 C5:1 r:1 | G4:1.5 F4:.5 D4:1 r:1 | D4:2 r:2", 60, -1)
    w = m.parte(53, -26, 0.2, 0.85)
    w.canto(10, "F4:4 | E4:4 | D4:4 | F4:4 | D4:4 | D4:4 | C#4:4 | E4:4", 56), w.canto(26, a, 54, -1)
    # violoncelo na volta em que elas erram, e a celesta: pingente batendo em pingente
    c = m.parte(42, -24, 0.16, 0.6)
    c.canto(18, a, 60, -1), c.canto(26, "D4:4 | Bb3:4 | A3:4 | C#4:4 | D4:4 | C4:4 | Bb3:4 | A3:4", 56, -1)
    k = m.parte(8, -28, -0.35, 0.9)
    k.dedilha(10, B, [(.5, 4, .8), (2.25, 5, .6)], 60, 44, 1.6), k.dedilha(26, A, [(.75, 5, .7), (1.5, 4, .5), (3, 5, .6)], 60, 42, 1.6)
    return m

def forte():
    # o tema da Garganta com sede: a mesma melodia, devagar, com buraco no lugar das notas que faltam. Cordas beliscadas pingam o tempo todo, uma
    # gota de cada vez, e nunca duas juntas. O coro dorme embaixo. Na última volta a melodia vem inteira, e é a água quem canta
    m = Musica("forte", 63, 4, 34, 113, "igreja", -22)
    A = "E | E | Am | E | F | Am | F | E"
    B = "Am | F | Dm | E | Am | Dm | F | E"
    a = "E4:2 r:2 | B4:2 G#4:2 | A4:1.5 B4:.5 C5:2 | B4:2 r:2 | A4:2 F4:2 | E4:1 A4:1 C5:2 | A4:2 F4:2 | G#4:3 r:1"
    b = "C5:2 A4:2 | A4:1 C5:1 F5:2 | D5:2 A4:2 | B4:3 G#4:1 | E5:2 C5:2 | A4:1 D5:1 F5:2 | C5:2 A4:2 | B4:2 G#4:2"
    for x, y in ((A, a), (B, b)): confere("forte", 0, x, y, 4)
    # o chão: contrabaixo e o coro que dorme
    x = m.parte(43, -23, 0, 0.55)
    for c, y in ((2, A), (10, B), (18, A), (26, A)): x.baixo(c, y, [(0, "r", 3.8, 1)], 28, 60)
    k = m.parte(52, -26.5, 0, 0.8)
    k.cama(0, "E | E", 50, 3, 40), k.cama(2, A, 50, 3, 46), k.cama(10, B, 52, 4, 54), k.cama(18, A, 50, 3, 46), k.cama(26, A, 52, 4, 52)
    k.expr((0, 40), (10, 78), (14, 100), (18, 70), (26, 88), (31, 96), (33, 44))
    # a gota: corda beliscada, sempre fora do tempo forte
    g = m.parte(45, -23.5, -0.35, 0.75)
    pinga = [(.5, 4, .9), (1.75, 2, .6), (3, 5, .8)]
    pinga2 = [(.5, 4, .9), (1.5, 3, .6), (2.25, 5, .75), (3.5, 2, .6)]
    g.dedilha(0, "E | E", pinga, 52, 50, .6), g.dedilha(2, A, pinga, 52, 56, .6), g.dedilha(10, B, pinga2, 52, 58, .6), g.dedilha(18, A, pinga, 52, 56, .6), g.dedilha(26, A, pinga2, 52, 60, .6)
    # o tambor da ordem unida, com um homem só
    t = m.parte(116, -27, 0.12, 0.7)
    for c in range(4, 26):
        for q, v in ((0, 70), (2.5, 40), (3, 48)): t.n(c * 4 + q, .8, 38 if q == 0 else 43, v)
    # quem canta: o violoncelo com sede, o oboé de quem sobrou, e no fim os dois
    c = m.parte(42, -22.5, 0.15, 0.6)
    c.canto(2, a, 66, -1), c.canto(18, a, 70, -1), c.canto(26, a, 72, -1)
    o = m.parte(68, -25, -0.18, 0.7, agudo=3600)
    o.canto(10, b, 62), o.canto(26, a, 58)
    h = m.parte(46, -25.5, 0.36, 0.7)
    h.dedilha(26, A, [(0, 0, 1), (.5, 1, .7), (1, 2, .8), (1.5, 3, .8), (2, 4, .9), (2.5, 3, .7), (3, 2, .7), (3.5, 1, .6)], 40, 54, 2.6)
    return m

def chefe():
    m = Musica("chefe", 148, 4, 52, 31, "salao", -17.5)
    A = "Dm | Dm | Bb | C | Dm | Dm | Gm | A"
    B = "Gm | Dm | Bb | F | Gm | Dm | Eb | A"
    a = "A4:1.5! D5:.5 E5:1 F5:1 | F5:1.5 E5:.5 D5:2 | Bb4:1! D5:1 F5:2 | E5:1.5 D5:.5 C5:2 | D5:1.5! E5:.5 F5:1 A5:1 | A5:2 F5:1 D5:1 | G5:1.5! F5:.5 D5:1 Bb4:1 | C#5:2 E5:2"
    b = "G5:2 Bb5:2 | A5:3 F5:1 | F5:2 D5:2 | C5:2 A5:2 | Bb5:2 G5:2 | F5:2 A5:2 | G5:2 Bb5:2 | A5:4"
    for x, y in ((A, a), (B, b)): confere("chefe", 0, x, y, 4)
    os = m.parte(48, -23, -0.25, 0.25, grave=70)
    pat = [(0, 0, 1.2), (.5, 0, .7), (1, 2, .9), (1.5, 0, .7), (2, 1, 1.05), (2.5, 0, .7), (3, 2, .95), (3.5, 1, .8)]
    form = [(4, A), (12, A), (20, B), (32, A), (40, B)]
    os.dedilha(0, "Dm | Dm | Dm | Dm", pat, 38, 88, .32, 4), os.dedilha(28, "Dm | Dm | Eb | A", pat, 38, 84, .32, 4), os.dedilha(48, "Dm | Dm | Eb | A", pat, 38, 92, .32, 4)
    for c, x in form: os.dedilha(c, x, pat, 38, 94, .32, 4)
    x = m.parte(43, -24, 0.1, 0.2)
    for c, y in [(0, "Dm | Dm | Dm | Dm"), (28, "Dm | Dm | Eb | A"), (48, "Dm | Dm | Eb | A")] + form: x.baixo(c, y, [(0, "r", .9, 1), (1.5, "r", .4, .8), (2, "r", .9, .9), (3, "q", .8, .85)], 28, 92)
    t = m.parte(116, -21.5, 0, 0.35)
    for c in range(52):
        vazio = 28 <= c < 32
        for q, k, v in ((0, 38, 112), (1.5, 43, 76), (2, 38, 92), (3, 43, 82), (3.5, 43, 90)):
            if not (vazio and q in (1.5, 3.5)): t.n(c * 4 + q, .6, k, v)
        if c % 8 == 3 or c in (31, 51):
            for i in range(4): t.n(c * 4 + 2 + i * .5, .4, 48 - i * 2, 88 + i * 7)
    p = m.parte(0, -27, 0.3, 0.3, bateria=True)
    p.bate(4, 48, {SURDO: [(0, 1), (2, .8)], PANDEIRO: [(1, .7), (3, .8)]}, 84)
    tp = m.parte(60, -20.5, -0.1, 0.35)
    tp.canto(4, a, 100, -1), tp.canto(12, a, 104, 0, .95), tp.canto(32, a, 108, 0, .95)
    tb = m.parte(57, -24, 0.2, 0.35)
    tb.canto(12, a, 92, -1, .95), tb.canto(32, a, 98, -1, .95), tb.cama(20, B, 50, 3, 74), tb.cama(40, B, 50, 3, 82)
    vi = m.parte(48, -22, 0.25, 0.4)
    vi.canto(20, b, 96), vi.canto(40, b, 104)
    k = m.parte(52, -23, 0, 0.55)
    k.cama(20, B, 62, 4, 84), k.cama(40, B, 62, 4, 96), k.cama(28, "Dm | Dm | Eb | A", 57, 2, 60), k.cama(48, "Dm | Dm | Eb | A", 60, 3, 76)
    ti = m.parte(47, -26, 0, 0.45)
    for c, y in form: ti.baixo(c, y, [(0, "r", 1, 1), (3.5, "r", .5, .7)], 38, 94)
    return m

# ---------------------------------------------------------------- vinhetas (tocam uma vez, por cima)
def _v(nome, bpm, comp, sala="salao", lufs=-17, semente=1):
    return Musica(nome, bpm, 4, comp, semente, sala, lufs, True)
def nivel():
    m = _v("v-nivel", 116, 2)
    h = m.parte(46, -24, -0.3, 0.4)
    for i, k in enumerate((50, 54, 57, 62, 66, 69, 74, 78, 81, 86)): h.n(i * .1, 3, k, 66 + i * 2)
    t = m.parte(60, -20, 0, 0.45)
    t.canto(0, "A4:.75 D5:.25 E5:.5 F#5:2.5 | r:4", 96)
    b = m.parte(57, -24, 0.2, 0.4)
    b.canto(0, "D4:1.5 A3:2.5 | r:4", 84)
    c = m.parte(48, -25, 0, 0.5)
    c.cama(0, "G D", 62, 4, 80)
    q = m.parte(47, -25, 0, 0.4)
    q.n(1.5, 2, 38, 100)
    return m
def missao():
    m = _v("v-missao", 104, 2, "taverna")
    f = m.parte(74, -20, 0.1, 0.35)
    f.canto(0, "G5:.5 A5:.5 B5:.5 D6:1.5~ r:1 | r:4", 84)
    a = m.parte(24, -21, -0.2, 0.3)
    a.rasga(0, "C G", [(0, 1)], 43, 78, 3)
    s = m.parte(15, -24, 0.3, 0.4)
    s.n(1.5, 3, 79, 70), s.n(1.75, 3, 83, 64), s.n(2, 3, 86, 66)
    return m
def aceita():
    m = _v("v-aceita", 104, 1, "taverna", -19)
    a = m.parte(24, -20, 0, 0.3)
    a.rasga(0, "Em D", [(0, 1)], 43, 74, 2.4)
    f = m.parte(74, -22, 0.15, 0.35)
    f.canto(0, "B4:.5 E5:.5 F#5:1.5 r:1.5", 74)
    return m
def morte():
    m = _v("v-morte", 66, 2, "igreja", -18)
    v = m.parte(42, -20, 0, 0.45)
    v.canto(0, "D4:1 C4:1 Bb3:1 A3:1 | D3:4", 84)
    k = m.parte(52, -23, 0, 0.7)
    k.cama(0, "Gm A | Dm", 57, 3, 66)
    t = m.parte(116, -24, 0, 0.5)
    t.n(0, 1, 38, 96), t.n(4, 1, 36, 104)
    return m
def vitoria():
    m = _v("v-vitoria", 112, 3, "salao", -16.5)
    t = m.parte(60, -19, -0.1, 0.4)
    t.canto(0, "A4:.75 D5:.25 E5:1 F#5:1 A5:1 | G5:1 F#5:.5 E5:.5 D5:2 | r:4", 104)
    b = m.parte(57, -22, 0.2, 0.4)
    b.cama(0, "D A | G D | D", 52, 3, 88)
    c = m.parte(48, -22, 0, 0.45)
    c.cama(0, "D A | G D | D", 62, 4, 90)
    k = m.parte(52, -24, 0, 0.6)
    k.cama(1, "G D | D", 64, 4, 82)
    q = m.parte(47, -23, 0, 0.4)
    for z, n, v in ((0, 38, 104), (2, 45, 90), (4, 43, 96), (5.5, 38, 74), (5.75, 38, 80), (6, 38, 110)): q.n(z, 2, n, v)
    return m
def raro():
    m = _v("v-raro", 120, 2, "salao", -18)
    h = m.parte(46, -21, -0.1, 0.5)
    for i, k in enumerate((62, 66, 69, 73, 78, 81, 85, 90)): h.n(i * .16, 4, k, 64 + i * 3)
    s = m.parte(10, -25, 0.25, 0.6)
    s.n(1.3, 4, 86, 66), s.n(1.6, 4, 90, 60), s.n(1.9, 4, 93, 62)
    c = m.parte(48, -26, 0, 0.6)
    c.cama(0, "D", 66, 3, 66)
    return m
def lugar():
    m = _v("v-lugar", 84, 2, "salao", -20)
    t = m.parte(60, -21, 0, 0.6)
    t.canto(0, "D4:1.5 A4:.5 G4:2 | r:4", 72)
    h = m.parte(46, -24, -0.3, 0.5)
    h.dedilha(0, "D G", [(0, 0, 1), (.25, 1, .8), (.5, 2, .8), (.75, 3, .8), (1, 4, .9)], 38, 64, 3)
    c = m.parte(49, -26, 0, 0.6)
    c.cama(0, "D G", 62, 3, 54)
    return m

MUSICAS = {f.__name__ if not f.__name__ in ("nivel", "missao", "aceita", "morte", "vitoria", "raro", "lugar") else "v-" + f.__name__: f
           for f in (menu, tresvias, vale, estrada, morro, baixada, breu, brejo, altamonte, ferrovale, floresta, salinas, passo, garganta, acampamento, fortim, mina, cripta, esconderijo, moinho, serraria, casulos, castelo, pocos, pedreira, forte, chefe, nivel, missao, aceita, morte, vitoria, raro, lugar)}
