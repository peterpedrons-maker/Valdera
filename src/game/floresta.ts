import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, oak, boulder, bush, deadTree, floraAtlas, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosFloresta } from "./floresta-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_H, CHEGADA_H, COVAS, FLORESTA_ZONES, HHALF, HZ, LIMPO_H, NOVOS_H, bioma, caminho, flores, mata, noCaminho, terreiro } from "../sim/data/floresta";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Floresta Funda: monta o desenho do nono mapa (traçado em sim/data/floresta.ts, construções em floresta-marcos.ts). Árvore larga de copa
// verde, chão de musgo e samambaia; no norte a folha já virou, e em volta da clareira do Galhada tudo é cor-de-rosa.
const tmp = new THREE.Vector3();
export function* buildFloresta(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(109), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, HZ, HHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_H, "#4e6a34");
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
  yield* buildMarcosFloresta(site);
  yield;
  const casas = montaCasas(site, casasDe(HZ));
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
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.72, 3, "#3e6a2e", "#a8cc62", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.95, 0.6, 3, "#4a6a34", "#b4c46a", 5) }),
    folha: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.5, 3, "#7a5a2c", "#e0a850", 7) }),
    flor: () => ({ wood: null, leaves: standing(CELL.daisy, 0.85, 0.6, 3, "#c86a9a", "#ffd0e4", 6) }),
    branca: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.55, 3, "#a8b45a", "#fff6d0", 9) }),
    fern: () => ({ wood: null, leaves: rosette(3, CELL.fern, "funda", 9, 0.66, 0.56, 1.4) }),
    fern2: () => ({ wood: null, leaves: rosette(6, CELL.fern, "fundaClara", 8, 0.5, 0.46, 1.4) }),
    bushVerde: () => ({ wood: null, leaves: bush(5, "funda", null) }),
    bushFlor: () => ({ wood: null, leaves: bush(4, "fundaClara", "#ffb8d4") }),
    bushSeco: () => ({ wood: null, leaves: bush(7, "orange", null) }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_H.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => FLORESTA_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_H[0], z - CHEGADA_H[1]) > 5;

  const trees = new Plants({
    car1: () => oak(41, "funda", true), car2: () => oak(42, "funda"), car3: () => oak(43, "fundaClara"), car4: () => oak(44, "orange"), bir1: () => birch(7, "fundaClara"), ros1: () => oak(45, "rosa"),
  });
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (HHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (HHALF * 2 + 22)), z = lz + HZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const q = rnd(), b = bioma(x, z), pertoDele = Math.hypot(x - NOVOS_H.clareira[0], lz - NOVOS_H.clareira[1]) < 62;
    if (q < 0.045) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      if (q < 0.03) stumps.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.4, rnd() * 6)), block(x, z, 0.35);
      else deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s);
      shade(x, z, 1.4, 0.5);
      continue;
    }
    const fino = q > 0.86, tipo = pertoDele && q > 0.4 ? "ros1" : fino ? "bir1" : rnd() < b.autumn * 1.3 ? "car4" : pick(["car1", "car2", "car1", "car3"]), s = fino ? 1.25 + rnd() * 0.45 : 1.25 + rnd() * 0.75;
    if (!grid.free(x, z, 0.36, (fino ? 0.8 : 1.35) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2)));
    block(x, z, 0.36), shade(x, z, (fino ? 1.1 : 1.9) * s, 0.66), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const rocks = variants((s) => boulder(s, 2, "#4a4e3e", "#7a7e64", null, 1), [3, 4, 5, 7, 8]), claras = variants((s) => boulder(s, 2, "#565850", "#84867a", null, 1), [6, 9, 12, 15]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * HHALF * 2.05), lz = Math.round((rnd() - 0.5) * HHALF * 2.05), z = lz + HZ, w = 0;
    if (rnd() > 0.007 + Math.max(0, slope(x, z) - 0.1) * 2.4 + mata(x, z) * 0.03 + w * 0.03 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.4 ? claras : rocks).add(mtx(x, -0.08, z, s * (w > 0.4 ? 0.8 : 1), rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("floresta", HZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushVerde", "bushVerde", "bushFlor"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - HZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (b.waste > 0.2) return q < 0.35 ? low.add("capim2", m) : undefined;
    if (mata(x, z) > 0.35) return q < 0.44 ? low.add(rnd() < 0.7 ? "fern" : "fern2", m) : q < 0.54 ? thick("bushVerde") : q < 0.6 ? void shrooms.push(m) : rnd() < b.autumn ? low.add("folha", m) : low.add("capim", m);
    if (u.d > 0.3) return low.add(u.kind === 1 ? "flor" : "branca", m);
    if (q < 0.4) low.add("capim", m);
    else if (q < 0.66) low.add(rnd() < b.autumn ? "folha" : "capim2", m);
    else if (q < 0.93) low.add("fern2", m);
    else thick(rnd() < b.autumn ? "bushSeco" : q < 0.97 ? "bushFlor" : "bushVerde");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.16) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - HZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.75; // cortaram pra escora
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * HHALF * 1.98, z = (rnd() - 0.5) * HHALF * 1.98 + HZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.35 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < -0.2 || !grid.free(x, z, 0.4, 0.3)) continue;
    for (let k = 0, n = 1 + rnd() * 3; k < n; k++) under(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4);
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  if (shrooms.length) g.add(instanced(mushroomGeo(3), mat, shrooms, false, DRAW.small));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, zeroB = () => false;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: zeroB, forest: mata, plaza: zero, paved: zero, yard: terreiro, biome: bioma, ao, tons: { grass: tom("#4a7038"), shade: tom("#38592c"), dry: tom("#8a8044"), lush: tom("#547f3c"), forest: tom("#2e4a26"), olive: tom("#6a7436"), moss: tom("#4a7030"), waste: tom("#5a5444") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: zeroB, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_H[0], z: CHEGADA_H[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, HZ, HHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [214, 204, 180] : [184, 156, 110];
    if (terreiro(x, z) > 0.25) return [150, 116, 92];
    const f = mata(x, z), b = bioma(x, z), p = BARRANCOS_H.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.92) ? 14 : 0;
    return [Math.round(96 - f * 52 + b.autumn * 60 + b.dry * 26 + p), Math.round(136 - f * 58 - b.autumn * 16 + p), Math.round(70 - f * 32 - b.autumn * 10 + p)];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + HHALF, lz + HHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // o Marco Zero, a avó de Fala Baixa, a clareira e as covas
  for (const [x, z, r] of COVAS) ponto(x, z, r * 0.55, "#5a4430");
  ponto(NOVOS_H.marcozero[0] - 11, NOVOS_H.marcozero[1] + 8, 3.2, "#c8c4b4"), ponto(NOVOS_H.marcozero[0] - 11, NOVOS_H.marcozero[1] + 8, 1.6, "#c8382a"), ponto(196, -136, 6, "#4a3626"), ponto(196, -136, 3.4, "#7a9a4a");
  ponto(...NOVOS_H.clareira, 15, "#d88aac"), ponto(...NOVOS_H.clareira, 8, "#f4bcd2");
  for (const [id, [x, z]] of Object.entries(NOVOS_H)) if (!["marcozero", "falabaixa", "clareira"].includes(id)) ponto(x, z, 2.6, "#8a7a5a");

  abre();
  pintaCasas(ctx, casas, -HHALF, HZ - HHALF);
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
