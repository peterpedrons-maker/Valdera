# maquete dos dois andares: python maquete.py planta.json saida andar largura amostras
import bpy, sys, json, math, random, time
from mathutils import Vector
T0 = time.time(); src, out, andar, larg, am = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), int(sys.argv[5])
A = json.load(open(src))[andar]; FS = 48; O = A["open"]; random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
def mat(n, c, r=0.85, m=0.0, e=None, f=0.0, var=0.0):
    M = bpy.data.materials.new(n); M.use_nodes = True; N = M.node_tree.nodes; L = M.node_tree.links; b = N["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*c, 1); b.inputs["Roughness"].default_value = r; b.inputs["Metallic"].default_value = m
    if e: b.inputs["Emission Color"].default_value = (*e, 1); b.inputs["Emission Strength"].default_value = f
    if var:
        t = N.new("ShaderNodeTexNoise"); t.inputs["Scale"].default_value = 1.7; t.inputs["Detail"].default_value = 7
        g = N.new("ShaderNodeNewGeometry"); L.new(g.outputs["Position"], t.inputs["Vector"])
        i = N.new("ShaderNodeObjectInfo"); mx = N.new("ShaderNodeMath"); mx.operation = "MULTIPLY_ADD"; mx.inputs[1].default_value = 0.35; L.new(i.outputs["Random"], mx.inputs[0]); L.new(t.outputs["Fac"], mx.inputs[2])
        h = N.new("ShaderNodeHueSaturation"); h.inputs["Color"].default_value = (*c, 1); mr = N.new("ShaderNodeMapRange"); mr.inputs[1].default_value = .3; mr.inputs[2].default_value = 1.05; mr.inputs[3].default_value = 1 - var; mr.inputs[4].default_value = 1 + var
        L.new(mx.outputs[0], mr.inputs[0]); L.new(mr.outputs[0], h.inputs["Value"]); L.new(h.outputs[0], b.inputs["Base Color"])
        bp = N.new("ShaderNodeBump"); bp.inputs["Strength"].default_value = .35; bp.inputs["Distance"].default_value = .08; L.new(t.outputs["Fac"], bp.inputs["Height"]); L.new(bp.outputs[0], b.inputs["Normal"])
    return M
PEDRA = mat("pedra", (.34, .29, .24), var=.45); BARRO = mat("barro", (.42, .20, .115), var=.4); FULIGEM = mat("fuligem", (.15, .125, .12), .7, var=.5); AREIA = mat("areia", (.36, .27, .18), .95, var=.4); OURO_V = mat("chao-rei", (.24, .19, .16), .8, var=.45)
PAREDE = mat("parede", (.20, .15, .12), .95, var=.35); TOPO = mat("topo", (.44, .36, .29), .9, var=.3); FUNDO = mat("fundo", (.05, .04, .04), 1)
FOGO = mat("fogo", (1, .3, .04), .4, 0, (1, .24, .02), 1.9); QUENTE = mat("quente", (.7, .25, .05), .45, .4, (1, .17, .01), .75); BRASA = mat("brasa", (.8, .2, .03), .4, .3, (1, .13, .01), .9); BRONZE = mat("bronze", (.50, .27, .10), .34, .95, var=.35); VELHO = mat("bronze velho", (.24, .29, .22), .55, .7, var=.4); FERRO = mat("ferro", (.12, .12, .13), .45, .9); MADEIRA = mat("madeira", (.26, .14, .07), .8, var=.4); TERRA = mat("terracota", (.60, .29, .16), .8, var=.3); COURO = mat("couro", (.34, .13, .07), .6, var=.3); CORRE = mat("grade", (.07, .06, .06), .5, .8)
INIM = mat("inimigo", (.62, .10, .07), .5); ATIRA = mat("atira", (.85, .42, .06), .5); HER = [mat(f"h{i}", c, .4) for i, c in enumerate([(.10, .28, .75), (.9, .82, .5), (.1, .5, .2), (.45, .15, .65), (.7, .7, .75)])]
def poe(o, m, liso=False, bev=0.0):
    o.data.materials.clear(); o.data.materials.append(m)
    if bev: q = o.modifiers.new("b", "BEVEL"); q.width = bev; q.segments = 3
    if liso or bev:
        for p in o.data.polygons: p.use_smooth = True
    return o
def cubo(x, z, y, sx, sz, sy, m, bev=0.0, rot=0.0):  # y: altura do pé
    bpy.ops.mesh.primitive_cube_add(size=1, location=(x, -z, y + sy / 2), rotation=(0, 0, rot)); o = bpy.context.object; o.scale = (sx, sz, sy); bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); return poe(o, m, False, bev)
def bola(x, z, y, r, m, e=(1, 1, 1), rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=16, radius=r, location=(x, -z, y), rotation=rot); o = bpy.context.object; o.scale = e; return poe(o, m, True)
def tubo(x, z, y, r, h, m, r2=None, rot=(0, 0, 0), v=20):
    bpy.ops.mesh.primitive_cone_add(vertices=v, radius1=r, radius2=r if r2 is None else r2, depth=h, location=(x, -z, y + h / 2), rotation=rot); return poe(bpy.context.object, m, True)
def luz(x, z, y, w, c, r=.4):
    l = bpy.data.lights.new("l", "POINT"); l.energy = w; l.color = c; l.shadow_soft_size = r; o = bpy.data.objects.new("l", l); o.location = (x, -z, y); sc.collection.objects.link(o)
Q = (1, .42, .12)
em = lambda a, x, z: a[0] <= x <= a[2] and a[1] <= z <= a[3]
# ---- chão e paredes: uma malha por peça, copiada
def molde(m, h, mt, folga=.03, bev=.05):
    bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.scale = (1 - folga, 1 - folga, h); bpy.ops.object.transform_apply(scale=True); b = o.modifiers.new("b", "BEVEL"); b.width = bev; b.segments = 2; poe(o, mt); d = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(d)); bpy.data.objects.remove(o); return me
LAJE = {k: molde(k, .3, m) for k, m in dict(p=PEDRA, b=BARRO, f=FULIGEM, a=AREIA, r=OURO_V).items()}; MURO = molde("m", 1, PAREDE, 0, .02); CAPA = molde("c", .16, TOPO, -.04, .05)
def copia(me, x, z, y, sy=1): o = bpy.data.objects.new("q", me); o.location = (x, -z, y); o.scale = (1, 1, sy); sc.collection.objects.link(o)
POCO1 = (17, 22, 30, 33)
def tipo(x, z):
    if andar == 0: return "b" if x < 13 and z < 39 else "f" if x > 34 and z < 39 else "b" if x < 16 and z < 21 else "f" if x > 31 and z < 21 else "p"
    return "r" if 16 <= x <= 33 and 16 <= z <= 35 else "a" if x > 34 else "p" if z < 10 or x < 14 else "a"
livre = lambda x, z: 0 <= x < FS and 0 <= z < FS and O[z * FS + x] > 0
bpy.ops.mesh.primitive_plane_add(size=400, location=(24, -24, -5)); poe(bpy.context.object, FUNDO)
# ---- peças
def boneco(x, z, m, h=1.0, y=0, rot=0, arma=FERRO):
    tubo(x, z, y, .30 * h, .82 * h, m, .17 * h); bola(x, z, y + 1.0 * h, .2 * h, m); tubo(x, z, y, .36 * h, .07, FERRO); cubo(x + .3 * h, z + .1, y + .3 * h, .07 * h, .07 * h, .95 * h, arma)
def cabeca(x, z, y, r, m): bola(x, z, y + r, r, m, (.82, .9, 1.08)); bola(x, z + r * .86, y + r * .95, r * .2, m, (.7, 1, 1.4)); tubo(x, z, y + r * 1.75, r * .7, r * .5, m, r * .82, v=8)
def estante(x0, z0, x1, z1, m=TERRA):
    sx, sz = x1 - x0 + 1, z1 - z0 + 1; cx, cz = (x0 + x1) / 2, (z0 + z1) / 2
    for y in (.0, .62, 1.24): cubo(cx, cz, y, sx * .94, sz * .94, .09, MADEIRA)
    for a in (-.45, .45):
        for b in (-.45, .45): cubo(cx + a * sx, cz + b * sz, 0, .1, .1, 1.75, MADEIRA)
    for y in (.09, .71, 1.33):
        for i in range(int(sx * 1.6)):
            for j in range(int(sz * 1.6)):
                if random.random() < .85: cabeca(x0 - .2 + i / 1.6 + random.uniform(-.05, .05), z0 - .2 + j / 1.6, y, random.uniform(.19, .24), random.choice([m, m, TERRA]))
def forno(x, z, s=1.0, w=90):
    tubo(x, z, 0, 1.15 * s, 1.5 * s, TERRA if andar == 0 and x < 20 else PAREDE, .95 * s); bola(x, z, 1.5 * s, .95 * s, PAREDE, (1, 1, .7)); tubo(x, z, 1.9 * s, .34 * s, 1.5 * s, PAREDE, .28 * s)
    bola(x, z + 1.0 * s, .55 * s, .46 * s, FOGO, (1, .45, .9)); luz(x, z + 2 * s, 1.0, w, Q)
def canal(pts, w=.55, m=FOGO):
    for (a, b), (c, d) in zip(pts, pts[1:]):
        cx, cz, sx, sz = (a + c) / 2, (b + d) / 2, abs(a - c) + w, abs(b - d) + w; cubo(cx, cz, .0, sx + .34, sz + .34, .07, CORRE, .02); cubo(cx, cz, .045, sx, sz, .06, m); 
        for t in (.25, .75): luz(a + (c - a) * t, b + (d - b) * t, .8, 14, Q)
def sucata(x0, z0, x1, z1, n):
    for _ in range(n):
        x, z = random.uniform(x0, x1), random.uniform(z0, z1); k = 1 - max(abs(x - (x0 + x1) / 2) / ((x1 - x0) / 2 + .01), abs(z - (z0 + z1) / 2) / ((z1 - z0) / 2 + .01)); y = random.uniform(0, .25 + 1.5 * k); m = random.choice([BRONZE, BRONZE, VELHO, FERRO, BRONZE]); r = [random.uniform(-1, 1) for _ in range(3)]; q = random.random()
        if q < .35: o = tubo(x, z, y, .28, .26, m, .34, r)
        elif q < .55: o = tubo(x, z, y, .1, .42, m, .27, r)
        elif q < .75: bpy.ops.mesh.primitive_torus_add(major_radius=.24, minor_radius=.055, location=(x, -z, y + .1), rotation=r); poe(bpy.context.object, m, True)
        else: cubo(x, z, y, .5, .1, .1, m, .02, random.uniform(0, 3))
def marca(x, z, r, m=BRASA): bpy.ops.mesh.primitive_torus_add(major_radius=r, minor_radius=.05, major_segments=64, location=(x, -z, .04)); poe(bpy.context.object, m, True)
def gigante(x, z, s, y=0, deitado=False):  # o rei. Deitado: cabeça pro norte
    P = []; ad = lambda o: P.append(o) or o
    b = BRONZE; q = QUENTE if deitado else BRONZE; X = lambda ox, oy, sx, sy, p, m, bv=.12: ad(cubo(ox, 0, oy, sx, p, sy, m, bv))
    for l in (-1, 1):
        X(.42 * l, 0, .56, .3, .95, b); X(.4 * l, .25, .46, 1.5, .52, b, .16); X(1.02 * l, 1.55, .4, 1.25, .44, q if deitado else b, .16); ad(bola(1.0 * l, 0, 2.95, .42, q if deitado else b)); ad(bola(1.05 * l, .05, 1.45, .27, q if deitado else b))
    X(0, 1.55, 1.35, .5, .72, b, .16); X(0, 1.95, 1.62, 1.15, .84, q, .26); X(0, 2.95, .5, .35, .45, q, .1); ad(bola(0, 0, 3.6, .47, q, (.86, .9, 1.1))); ad(bola(0, .43, 3.55, .1, q, (.8, 1, 1.6))); ad(tubo(0, 0, 3.88, .43, .3, b, .52, v=8))
    for i in range(8): a = i * math.pi / 4 + .39; ad(tubo(.47 * math.cos(a), .47 * math.sin(a), 4.12, .11, .3, b, .01))
    if not deitado:
        for l in (-1, 1): ad(bola(.17 * l, .41, 3.66, .075, FOGO))
        for (cx, cy, r, t) in [(-.3, 2.6, .5, .7), (.25, 2.35, -.6, .8), (.05, 2.85, .1, .5), (-.4, .9, .3, .6), (.42, 1.15, -.35, .6), (1.05, 2.1, .3, .5)]: o = ad(cubo(cx, .44 if cy > 2 else .28, cy, .06, .05, t, FOGO)); o.rotation_euler[1] = r
        ad(tubo(1.12, .3, .1, .07, 3.3, FERRO)); ad(bola(1.12, .3, 3.5, .36, FERRO, (1, 1, .75))); ad(bola(1.12, .3, 3.62, .29, FOGO, (1, 1, .55)))
    bpy.ops.object.empty_add(location=(0, 0, 0)); e = bpy.context.object
    for o in P: o.parent = e
    e.scale = (s, s, s); e.location = (x, -z, y)
    if deitado: e.rotation_euler = (math.radians(-90), 0, 0)
    return e
if andar == 0:
    sucata(15.6, 40.8, 19.4, 43.6, 150); sucata(29, 44, 32.4, 46.4, 130); sucata(33.4, 45, 36, 46.4, 24)
    for i, h in enumerate(HER): boneco(22 + i * 1.05, 45 - (1.3 if i == 0 else .0) + (i % 2) * .5, h, 1.15)
    # o poço: paredes, barro em volta, e ele deitado
    cubo(23.5, 27.5, -4.2, 14, 12, .3, FULIGEM)
    for a in [(23.5, 21.9, 14, .2), (16.6, 27.5, .2, 12), (30.4, 27.5, .2, 12), (23.5, 33.6, 14, .2)]: cubo(a[0], a[1], -4.2, a[2], a[3], 4.2, PAREDE)
    cubo(24, 27.6, -3.9, 7.6, 11.6, 3.35, TERRA, .25); gigante(24, 33.0, 2.42, .12, True); luz(24, 25, 4, 200, Q, 1.2)
    for x in (18.6, 29.4): luz(x, 28, -2.4, 160, Q, .6)
    canal([(13.6, 18.6), (16.4, 18.6)]); canal([(16.2, 21.9), (16.2, 31.4), (20.6, 31.4)]); canal([(33.4, 18.6), (31.0, 18.6)]); canal([(31.2, 21.9), (31.2, 26.2), (27.8, 26.2)])
    for x in (17.4, 29.6): tubo(x, 34.6, 0, .16, 2.6, MADEIRA); 
    estante(4, 30, 5, 31); estante(7, 27, 8, 28); estante(2, 26, 3, 26); estante(9.6, 34, 10, 36)
    forno(8.5, 6.5); forno(37, 6.5, 1.15, 160); forno(41, 6.5, 1.15, 160)
    for z in (26, 31): cubo(44.9, z, .3, 1.1, 2.6, .25, MADEIRA, .05); cubo(44.9, z, .55, .95, 2.3, .8, COURO, .3); cubo(44.9, z, 1.35, 1.1, 2.6, .2, MADEIRA, .05); tubo(43.6, z, .75, .16, .9, FERRO, .1, (0, math.radians(-90), 0))
    # as duas metades do molde do rosto, uma de frente pra outra
    for l in (-1, 1):
        o = bola(8 + 2.6 * l, 11, 1.75, 1.7, TERRA, (.95, 1, 1.12)); md = o.modifiers.new("c", "BOOLEAN"); c = cubo(8 + 2.6 * l - 1.0 * l, 11, -1, 2.1, 6, 7, TERRA); c.hide_render = True; md.object = c
        i = bola(8 + 2.62 * l, 11, 1.75, 1.36, BRASA, (.3, .95, 1.08)); tubo(8 + 2.8 * l, 11, 0, .5, .5, TERRA, .3)
    marca(8, 11, 4.6)
    # Dona Malho: bigorna em pé, com o malho de forja
    cubo(39, 11, 0, 1.6, 1.1, .5, FERRO, .1); cubo(39, 11, .5, .95, .8, 1.0, FERRO, .15); cubo(39, 11, 1.5, 2.7, 1.2, .8, FERRO, .14); tubo(40.9, 11, 1.62, .42, 1.1, FERRO, .02, (0, math.radians(90), 0)); bola(38.6, 11.62, 1.95, .12, FOGO); bola(39.3, 11.62, 1.95, .12, FOGO); tubo(36.9, 11.6, 0, .1, 3.2, MADEIRA); cubo(36.9, 11.6, 2.8, 1.7, .9, .9, FERRO, .1); luz(39, 13, 2, 60, Q)
    canal([(39, 8.2), (39, 9.4)]); canal([(33, 15.5), (44.5, 15.5)], .6, BRASA); canal([(35, 9), (35, 19.4)], .6, BRASA); canal([(43, 9), (43, 19.4)], .6, BRASA)
    for x, z in [(19.5, 8.6), (28, 8.4), (28.2, 17.2)]: cabeca(x, z, 0, .75, VELHO)
    for i in range(5): cubo(24, 5.6 - i * .75, -.1 - i * .34, 4.6, .74, .3, PEDRA, .03)
    for x in (21, 27): luz(x, 10, 2.4, 60, Q)
else:
    for i, (a, b, c, d) in enumerate(A["correntes"]): canal([((a + c) / 2, b - .3), ((a + c) / 2, d + .3)], 1.5, FOGO if i == 1 else BRASA)
    for a, b, c, d in [(46, 12, 46, 22), (35, 13, 35, 15), (35, 20, 35, 22)]: estante(a, b, c, d, VELHO)
    for _ in range(26): cabeca(random.uniform(42.5, 45), random.uniform(10.2, 12.5), random.choice([0, 0, .45]), random.uniform(.3, .48), random.choice([VELHO, BRONZE]))
    for x, z in [(39.5, 32.5)]: cubo(x, z, .75, 2, 2, .14, MADEIRA, .03); cabeca(x, z, .89, .7, BRONZE); [cubo(x + a, z + b, 0, .16, .16, .75, MADEIRA) for a in (-.8, .8) for b in (-.8, .8)]
    for x in (20.5, 31.5): cubo(x, 43, .7, 2, 1, .14, MADEIRA, .03); cubo(x, 43, .84, 1.2, .3, .3, BRONZE, .1, .3); [cubo(x + a, 43, 0, .16, .8, .7, MADEIRA) for a in (-.8, .8)]
    # a primeira prova: a cozinheira de bronze, com a panela
    tubo(7, 28, 0, 1.0, 1.7, BRONZE, .55); bola(7, 28, 1.95, .62, BRONZE, (1.05, .85, .9)); bola(7, 28, 2.85, .4, BRONZE); bola(7, 27.75, 3.2, .26, BRONZE)
    for l in (-1, 1): tubo(7 + .75 * l, 28.35, 1.25, .16, 1.1, BRONZE, .14, (math.radians(-50), 0, 0))
    tubo(7, 29.1, 1.3, .55, .5, VELHO, .66); marca(7, 28, 3.4, BRONZE); luz(7, 30, 3, 70, (1, .75, .45))
    for x, z in [(2, 24), (12, 24), (2, 36), (12, 36)]: tubo(x, z, 0, .1, 1.7, FERRO); bola(x, z, 1.8, .22, FOGO); luz(x, z, 2.2, 45, Q)
    # o molde aberto, vazio, com o desenho dele no barro
    cubo(24.5, 24, 0, 6.3, 9.3, .55, TERRA, .15); f = .57
    for a in [(24.5, 20.6, 1.1, 1.2), (24.5, 23.2, 3, 2.9), (22.6, 23.8, .8, 3.2), (26.4, 23.8, .8, 3.2), (23.8, 26.4, .95, 3.4), (25.2, 26.4, .95, 3.4)]: cubo(a[0], a[1], f, a[2], a[3], .02, FULIGEM, .0)
    for a in [(23.8, 27.2, .5, 1.2), (25.2, 26.8, .4, .8), (24.6, 23.6, .9, .7)]: cubo(a[0], a[1], f + .02, a[2], a[3], .03, FOGO)
    gigante(24.2, 18.0, 1.55); luz(24.5, 21, 5, 260, Q, 1); luz(24.5, 27, 2, 90, Q); marca(24.2, 18.0, 2.9)
    for x, z, r in [(19, 22, .8), (18.6, 26.5, 1.0), (30.5, 25, .9), (29.4, 30.4, 1.1), (20, 31.6, .8)]: tubo(x, z, 0, r, .05, FOGO); luz(x, z, .8, 22, Q)
    for x, z in [(16.6, 16.6), (32.6, 16.6), (16.6, 34.6), (32.6, 34.6)]: tubo(x, z, 0, .45, 2.7, PAREDE, .35)
    for i in range(4): cubo(24, 2.2 + i * .5, 1.35 - i * .42, 4.4, .5, .3, PEDRA, .03)
    # quem ainda despeja, lá de cima, da beirada
    cubo(24.5, 14.6, 2.0, 7, 1.3, .2, MADEIRA, .04); boneco(25.8, 14.6, COURO, 1.25, 2.2); tubo(23.2, 14.9, 2.4, .6, .6, FERRO, .75); tubo(23.2, 14.9, 2.95, .62, .08, FOGO); luz(23.2, 15.4, 3.6, 50, Q)
    for x, z in [(22, 6), (26.6, 6), (18, 41), (34, 41), (10, 42), (37, 30), (45.4, 36.6)]: luz(x, z, 2.2, 55, Q)
LONGE = {"foleiro", "atira-barro"}
for z in A["zones"]:
    if z.get("boss"): continue
    g = [k for k, n in z["mix"] for _ in range(n)]; g.sort(key=lambda k: k in LONGE); nf = sum(k not in LONGE for k in g); sul = z["sala"] in ("cinzeis",)  # quem atira fica atrás
    esq = z["sala"] == "acabamento"
    for i, k in enumerate(g):
        lg = k in LONGE; j = i - nf if lg else i; n = len(g) - nf if lg else nf; lado = (j - (n - 1) / 2) * 1.15; fr = -.9 if lg else .7
        if z["sala"] == "corrida" or z["sala"] == "boca" or z["sala"] in ("formas", "foles"): dx, dz = lado, fr
        elif esq: dx, dz = -fr * -1 if False else fr, lado
        else: dx, dz = lado, -fr
        boneco(z["x"] + dx, z["z"] + dz, ATIRA if lg else INIM, 1.45 if k == "refugo" else 1.15)
H = 1.9
for z in range(FS):
    for x in range(FS):
        if livre(x, z):
            if andar == 0 and em(POCO1, x, z): continue
            copia(LAJE[tipo(x, z)], x, z, -.15 + random.uniform(-.035, .035))
        elif any(livre(x + a, z + b) for a in (-1, 0, 1) for b in (-1, 0, 1)):
            sul = any(livre(x + a, z - 1) for a in (-1, 0, 1)) and not livre(x, z + 1); h = .75 if sul else H  # a parede da frente fica baixa, pra se ver a sala
            copia(MURO, x, z, h / 2 - .3, h + .6); copia(CAPA, x, z, h + .05)
# ---- câmera de cima, um pouco de lado, sem perspectiva: a maquete lê igual à planta
cam = bpy.data.cameras.new("c"); cam.type = "ORTHO"; co = bpy.data.objects.new("c", cam); sc.collection.objects.link(co); sc.camera = co
az, el = math.radians(-14), math.radians(52); V = [float(v) for v in sys.argv[6].split(",")] if len(sys.argv) > 6 else None  # vista de perto: x,z,largura,giro,inclinação
if V: az, el = math.radians(V[3]), math.radians(V[4])
alvo = Vector((V[0], -V[1], 1)) if V else Vector((24, -24, 0)); d = Vector((math.sin(az) * math.cos(el), -math.cos(az) * math.cos(el), math.sin(el))); co.location = alvo + d * 90; co.rotation_euler = (alvo - co.location).to_track_quat("-Z", "Y").to_euler(); cam.ortho_scale = V[2] if V else 58; cam.clip_end = 300
sol = bpy.data.lights.new("s", "SUN"); sol.energy = 1.5; sol.color = (1, .9, .78); sol.angle = .25; so = bpy.data.objects.new("s", sol); so.rotation_euler = (math.radians(38), math.radians(-28), 0); sc.collection.objects.link(so)
w = bpy.data.worlds.new("w"); w.use_nodes = True; w.node_tree.nodes["Background"].inputs[0].default_value = (.13, .11, .13, 1); w.node_tree.nodes["Background"].inputs[1].default_value = .7; sc.world = w
sc.render.engine = "CYCLES"; sc.cycles.samples = am; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; sc.cycles.use_light_tree = True; sc.render.resolution_x = larg; sc.render.resolution_y = int(larg * (.62 if V else .84)); sc.view_settings.view_transform = "Khronos PBR Neutral"; sc.view_settings.exposure = .35
sc.render.image_settings.file_format = "PNG"; sc.render.filepath = out + ".png"
from bpy_extras.object_utils import world_to_camera_view as W2
bpy.context.view_layer.update(); f = lambda x, z, y=0: (lambda v: [round(v.x * 100, 2), round((1 - v.y) * 100, 2)])(W2(sc, co, Vector((x, -z, y))))
json.dump({"salas": {str(s["n"]): f((s["area"][0] + s["area"][2]) / 2, s["area"][1] + .5) for s in A["salas"]}, "seg": [[s["o"], *f(s["x"], s["z"])] for s in A["segredos"]], "grade": {"o": f(0, 0), "x": f(48, 0), "z": f(0, 48)}}, open(out + ".json", "w"))
print("montou em", round(time.time() - T0)); bpy.ops.render.render(write_still=True)
