import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, rng, stumpGeo, tom } from "./props";
import { CELL, oak, boulder, bush, deadTree, floraAtlas, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosGarganta } from "./garganta-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_K, CHEGADA_K, GARGANTA_ZONES, KHALF, KZ, LIMPO_K, NOVOS_K, areia, bioma, caminho, flores, fundo, gargX, mata, noCaminho, terreiro } from "../sim/data/garganta";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Garganta dos Saqueadores: monta o desenho do décimo segundo mapa (traçado em sim/data/garganta.ts, construções em garganta-marcos.ts). Acácia
// rala no planalto, tamareira só onde tem água, e agulha de pedra vermelha fechando a borda. A cobertura do chão aqui é areia solta.
const tmp = new THREE.Vector3();
// copa de acácia: chata e larga, em cima de um tronco comprido
const copada = (p: ReturnType<typeof oak>) => { p.leaves.scale(1.35, 0.5, 1.35).translate(0, 1.55, 0), p.wood?.scale(0.8, 1.12, 0.8); return p; };
export function* buildGarganta(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(151), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, KZ, KHALF), { shade, ao } = solo;
  const { bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_K, "#a48060", undefined, ["#b0755a", "#a26850", "#bc8468"], "#5e3a2e");
  const leafMat = animeMaterial({ vertexColors: true, leaf: true });
  leafMat.map = floraAtlas();
  leafMat.alphaTest = 0.45;
  leafMat.alphaToCoverage = true;
  const site: Site = {
    g, mat, leaf: leafMat, shade: (x, z, r, k) => { if (r > 1.5 || !naRua(x, z)) shade(x, z, r, k); }, bare, glow: [], mist: [], lamps, smokes,
    block(x, z, r) {
      if (r <= 0.5 && naRua(x, z)) return; // miudeza de rua: se ficou alguma coisa ali, solidTiles acha
      block(x, z, r);
      if (r >= 0.95) solids.push({ x, z, r });
    },
    flame(p, size, power) {
      const flame = flameMesh(), light = new THREE.PointLight("#ff9a40", power, 10, 1.6);
      flame.position.set(...p);
      flame.userData.s = size;
      light.position.set(p[0], p[1] + 0.8, p[2]);
      g.add(flame, light);
      const t: Torch = { power, light, flame, pos: flame.position.clone(), seed: p[0] };
      torches.push(t);
      return t;
    },
  };
  const spinners: WorldBuild["spinners"] = [];
  yield* buildMarcosGarganta(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(KZ));
  fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
  yield;
  // tudo que é sólido no desenho vira parede
  varreLuzes(lamps, torches);
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
  entrega(g);
  yield;
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira

  // ------------------------------------------------------------------ plantas
  const low = new Plants({
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.62, 3, "#8a6a34", "#ecc878", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.85, 0.44, 3, "#a07a40", "#f4dca0", 5) }),
    verde: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.6, 3, "#5e6a30", "#b4c46c", 7) }), // onde tem água embaixo
    flor: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.5, 3, "#5e6a34", "#ffd0a0", 6) }),
    rubra: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.5, 3, "#5e6a34", "#ff8a6a", 9) }),
    moita: () => ({ wood: null, leaves: bush(5, "acacia", null) }),
    espinho: () => ({ wood: null, leaves: bush(4, "acaciaSeca", "#e8a848") }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_K.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => GARGANTA_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_K[0], z - CHEGADA_K[1]) > 5;

  const trees = new Plants({
    aca1: () => copada(oak(71, "acacia")), aca2: () => copada(oak(72, "acacia")), aca3: () => copada(oak(73, "acaciaSeca")),
  });
  const rocks = variants((s) => boulder(s, 2, "#7e4c38", "#c08a6a", null, 1), [3, 4, 5, 7, 8]), claras = variants((s) => boulder(s, 2, "#9c7252", "#dcb88e", null, 1), [6, 9, 12, 15]);
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (KHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (KHALF * 2 + 22)), z = lz + KZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const q = rnd();
    // na borda é paredão: agulha de pedra e pouca árvore. No meio, acácia longe uma da outra
    const beira = Math.max(Math.abs(x), Math.abs(lz)) > 322;
    if (q < (beira ? 0.62 : 0.2)) {
      const s = 1.2 + rnd() * (beira ? 2 : 1);
      if (!grid.free(x, z, 0.62 * s, 0.15)) continue;
      (rnd() < 0.7 ? rocks : claras).add(mtx(x, -0.1, z, s, rnd() * 6.28, s * (0.9 + rnd() * 1.1)), rnd()), block(x, z, Math.max(0.45, 0.62 * s)), shade(x, z, 1.4 * s, 0.65), bare(x, z, 0.6 * s);
      continue;
    }
    if (q > 0.9) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s), shade(x, z, 1.4, 0.5);
      continue;
    }
    const fino = q < 0.34, tipo = rnd() < 0.3 ? "aca3" : pick(["aca1", "aca2"]), s = fino ? 0.7 + rnd() * 0.25 : 0.95 + rnd() * 0.45;
    if (!grid.free(x, z, 0.36, (fino ? 1.2 : 2.1) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.25)));
    block(x, z, 0.36), shade(x, z, (fino ? 1.3 : 2.3) * s, 0.6), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * KHALF * 2.05), lz = Math.round((rnd() - 0.5) * KHALF * 2.05), z = lz + KZ, w = areia(x, z);
    if (rnd() > 0.007 + Math.max(0, slope(x, z) - 0.24) * 1.1 + mata(x, z) * 0.02 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.8 && rnd() < 0.3 ? claras : rocks).add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // as PAREDES da garganta: na quina onde o planalto cai pro leito, arenito em pé, um encostado no outro. Abre onde passa caminho e onde a duna venceu
  yield;
  for (let lz = -372; lz < 352; lz += 1.7) for (const l of [-1, 1]) {
    let a = gargX(lz);
    for (let k = 0; k < 130 && fundo(a, lz) > 0.5; k++) a += l * 0.7;
    const x = Math.round(a + (rnd() - 0.5) * 1.8), Z = Math.round(lz + KZ), abre = Math.sin(lz * 0.057 + l * 1.3) + Math.sin(lz * 0.021 - l) * 0.7;
    if (Math.abs(x) > 330 || abre < -0.75 || quieto(x, lz, 0.8) || !clear(x, Z, 3)) continue;
    const s = 1.5 + rnd() * 1.1, alto = 1.5 + rnd() * 1.1 + Math.max(0, abre) * 0.5;
    if (!grid.free(x, Z, 0.3, 0.3)) continue;
    rocks.add(mtx(x, -0.15, Z, s, rnd() * 6.28, s * alto), rnd()), block(x, Z, Math.max(0.6, 0.72 * s)), shade(x, Z, 1.6 * s, 0.75), bare(x, Z, 0.9 * s);
    if (rnd() < 0.55) (rnd() < 0.5 ? claras : rocks).add(mtx(x + l * 1.6, -0.1, Z + (rnd() - 0.5) * 1.5, s * 0.8, rnd() * 6.28, s * alto * 0.62), rnd()), block(x + l * 1.6, Z, 0.8);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("garganta", KZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra || rnd() < 0.6) (rnd() < 0.35 ? claras : rocks).add(mtx(x, -0.08, z, s * (pedra ? 1 : 1.15), rnd() * 6.28), rnd());
    else low.add(["moita", "espinho", "espinho"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - KZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    const n = areia(x, z);
    if (n > 0.6) return q < 0.16 ? low.add("capim2", m) : undefined;
    if (u.d > 0.3) return low.add(u.kind ? "flor" : "rubra", m);
    if (b.lush > 0.3) return q < 0.9 ? low.add("verde", m) : thick("moita");
    if (q < 0.55) low.add("capim", m);
    else if (q < 0.94) low.add("capim2", m);
    else thick("espinho");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.1) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - KZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.75; // virou estaca de tenda
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * KHALF * 1.98, z = (rnd() - 0.5) * KHALF * 1.98 + KZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.3 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < (areia(x, z) > 0.6 ? 0.55 : -0.3) || !grid.free(x, z, 0.4, 0.3)) continue;
    for (let k = 0, n = 1 + rnd() * 3; k < n; k++) under(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4);
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, zeroB = () => false;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: zeroB, forest: mata, plaza: zero, paved: zero, yard: terreiro, biome: bioma, ao, po: areia, areia: "#c4a27c", terra: "#7e6354", tons: { grass: tom("#93735a"), shade: tom("#7e624e"), dry: tom("#a88c68"), lush: tom("#7c7a4c"), forest: tom("#7a6048"), olive: tom("#87744e"), moss: tom("#78704a"), waste: tom("#96705a") } },
    { limit: (x, z) => areia(x, z) > 0.3 || !!casaEm(Math.round(x), Math.round(z)), field: zeroB, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_K[0], z: CHEGADA_K[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, KZ, KHALF, (x, z) => {
    const lz = z - KZ;
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [236, 200, 150] : [214, 172, 122];
    if (terreiro(x, z) > 0.25) return [168, 112, 78];
    const f = mata(x, z), q = areia(x, z), p = BARRANCOS_K.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.92) ? -34 : 0, d = (fundo(x + 4, lz + 4) - fundo(x - 4, lz - 4)) * 46 - fundo(x, lz) * 12;
    if (f > 0.42) return Math.max(Math.abs(x), Math.abs(lz)) > 322 ? [122, 70, 48] : [128, 124, 66];
    const c = [176, 112, 72], s = [216, 166, 110];
    return c.map((v, i) => Math.round(Math.max(40, Math.min(255, v * (1 - q) + s[i] * q + p + d)))) as [number, number, number];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + KHALF, lz + KHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // os quatro poços, cada um com a cor do dono, a cisterna, a cacimba e a tenda
  for (const [id, c] of [["samira", "#d0523c"], ["nassim", "#f0be5c"], ["tarik", "#4cacb4"]] as const) ponto(NOVOS_K[id][0], NOVOS_K[id][1] - 7, 6, "#4a2c20"), ponto(NOVOS_K[id][0], NOVOS_K[id][1] - 7, 4, c);
  ponto(NOVOS_K.sombra[0] - 10, NOVOS_K.sombra[1] + 4, 4, "#4cacb4"), ponto(NOVOS_K.vau[0] - 9, NOVOS_K.vau[1] + 11, 3, "#4cacb4"), ponto(NOVOS_K.tenda[0] - 1, NOVOS_K.tenda[1] + 21, 9, "#96281f"), ponto(NOVOS_K.tenda[0] - 1, NOVOS_K.tenda[1] + 21, 3, "#f0e0bc");
  for (const [id, [x, z]] of Object.entries(NOVOS_K)) if (!["sombra", "vau", "tenda", "samira", "nassim", "tarik"].includes(id)) ponto(x, z, 2.6, "#4a2c20");

  abre();
  pintaCasas(ctx, casas, -KHALF, KZ - KHALF);
  let t = 0, tick = 0, drawK = 1;
  return {
    casas, torches, grid, solids, spinners, mist: [], lamps, smokes, minimap,
    setQuality(grassK, dk) {
      grass.setDensity(grassK);
      drawK = dk;
    },
    larga: () => (ground.larga(0, 0, -1), soltaTudo(lista), daPlaca(g)),
    solta: () => (grass.mesh.userData.tex as THREE.Texture[]).forEach((t) => t.dispose()),
    update(dt, focus, cam, player) {
      if ((tick = (tick + 1) % 6) === 0) corta(lista, cam, drawK);
      t += dt;
      grass.update(tmp.copy(focus).lerp(player, 0.35), player);
      ground.update(focus.x, focus.z, t < 3 && !PINCEL.voo ? 40 : PINCEL.ms, 40);
    },
  };
}
