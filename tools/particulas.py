# Monta src/assets/fx/particulas.webp: 16 pinturas do Kenney Particle Pack (CC0, CREDITOS.md) numa folha 4x4.
# python3 tools/particulas.py <pasta PNG do pacote>
import sys
from PIL import Image
L = "smoke_04 smoke_05 smoke_07 smoke_08 fire_01 flame_04 muzzle_04 muzzle_02 dirt_01 dirt_02 spark_02 star_07 scorch_03 trace_06 light_01 twirl_03".split()
C, F = 256, 0.9  # folga em volta: na redução uma pintura não vaza na outra
o = Image.new("L", (C * 4, C * 4), 0)
for i, n in enumerate(L):
    im = Image.open(f"{sys.argv[1]}/{n}.png").convert("RGBA"); fundo = Image.new("RGBA", im.size, (0, 0, 0, 255)); fundo.alpha_composite(im)
    k = int(C * F); g = fundo.convert("L").resize((k, k), Image.LANCZOS)
    o.paste(g, ((i % 4) * C + (C - k) // 2, (i // 4) * C + (C - k) // 2))
o.convert("RGB").save("src/assets/fx/particulas.webp", quality=82, method=6)
