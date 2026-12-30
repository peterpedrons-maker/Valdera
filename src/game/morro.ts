import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, boulder, bush, deadTree, floraAtlas, oak, pine, rockCluster, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosMorro } from "./morro-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_M, CHEGADA_M, LIMPO_M, MARCOS_M, MHALF, MORRO_ZONES, MZ, NOVOS_M, POMAR, POMAR0, arvoreSo, bioma, caminho, flores, lajes, mata, noCaminho, terreiro } from "../sim/data/morro";
import { ILHAS } from "../sim/data/ilhas";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Morro dos Ogros: monta o desenho do terceiro mapa (traçado em sim/data/morro.ts, construções em morro-marcos.ts).
// Paleta própria: capim cinza-esverdeado com urze roxa, pinheiro escuro nas dobras e pó de pedra clara onde se corta.
const tmp = new THREE.Vector3();
export function* buildMorro(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(61), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, MZ, MHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_M, "#66734f");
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
  yield* buildMarcosMorro(site);
  yield;
  const casas = montaCasas(site, casasDe(MZ));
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
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.95, 3, "#5f6c46", "#bcc48e", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.7, 3, "#6a6c48", "#c8c69a", 5) }),
    urze: () => ({ wood: null, leaves: standing(CELL.lavender, 0.95, 0.66, 3, "#c088a0", "#ffb8d0", 2) }),
    fern: () => ({ wood: null, leaves: rosette(3, CELL.fern, "deep", 8, 0.56, 0.5, 1.4) }),
    fernDry: () => ({ wood: null, leaves: rosette(6, CELL.fern, "dry", 8, 0.56, 0.5, 1.3) }),
    bushDeep: () => ({ wood: null, leaves: bush(5, "deep", null) }),
    bushUrze: () => ({ wood: null, leaves: bush(4, "deep", "#b070c0") }),
    bushDry: () => ({ wood: null, leaves: bush(7, "dry", null) }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_M.some(([cx, cz, r]) => Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => MORRO_ZONES.some((q) => q.spot && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_M[0], z - CHEGADA_M[1]) > 5;

  const trees = new Plants({
    pine1: () => pine(1), pine2: () => pine(2), pine3: () => pine(3), pine4: () => pine(4),
    bir1: () => birch(3, "lime"), bir2: () => birch(4, "gold"),
    maca1: () => oak(21, "lime"), maca2: () => oak(22, "deep"),
  });
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  // o pomar em fileira; na cova vazia ficou o toco ou o pé arrancado
  const temPe = new Set(POMAR.map((p) => p.join()));
  for (let i = 0; i < 35; i++) {
    const x = POMAR0[0] + (i % 7) * 4, lz = POMAR0[1] + Math.floor(i / 7) * 5, z = lz + MZ;
    if (noCaminho(x, z, 1.6)) continue;
    if (temPe.has([x, lz].join())) {
      const s = 0.72 + rnd() * 0.12;
      trees.add(i % 3 ? "maca1" : "maca2", mtx(x, -0.05, z, s, rnd() * 6.28));
      block(x, z, 0.36), shade(x, z, 1.4, 0.6), bare(x, z, 0.7);
    } else if (i % 2) stumps.push(mtx(x, -0.05, z, 0.8, rnd() * 6)), block(x, z, 0.35), shade(x, z, 1, 0.5);
    else logs.push(mtx(x, -0.02, z, 0.95, rnd() * 6)), block(x, z, 0.5), bare(x + 1, z, 0.9), shade(x + 1, z, 1, 0.5);
  }
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (MHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (MHALF * 2 + 22)), z = lz + MZ;
    const f = mata(x, z);
    if (rnd() > (spot(x, z) ? 0 : f < 0.3 ? arvoreSo(x, z) * 4 : f * 0.85) || quieto(x, lz) || !clear(x, z, 2)) continue;
    const b = bioma(x, z), q = rnd();
    if (b.waste > 0.35 ? q < 0.55 : q < 0.03) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      // perto da pedreira o pinheiro virou rolete: sobrou o toco
      if (b.waste > 0.35 && q < 0.4) stumps.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.4, rnd() * 6)), block(x, z, 0.35);
      else deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s);
      shade(x, z, 1.4, 0.5);
      continue;
    }
    const bi = q > 0.86, s = bi ? 1.05 + rnd() * 0.4 : 1.2 + rnd() * 0.75;
    if (!grid.free(x, z, 0.36, (bi ? 0.75 : 0.8) * s)) continue;
    trees.add(bi ? pick(["bir1", "bir2"]) : pick(["pine1", "pine2", "pine3", "pine4"]), mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.22)));
    block(x, z, 0.36), shade(x, z, (bi ? 1 : 1.35) * s, 0.66), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]), claras = variants((s) => boulder(s, 2, "#948a74", "#c4b89c", null, 1), [6, 9, 12, 15]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * MHALF * 2.05), lz = Math.round((rnd() - 0.5) * MHALF * 2.05), z = lz + MZ, w = bioma(x, z).waste;
    if (rnd() > 0.03 + Math.max(0, slope(x, z) - 0.1) * 2.4 + mata(x, z) * 0.08 + w * 0.3 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.3 ? claras : rocks).add(mtx(x, -0.08, z, s * (w > 0.3 ? 0.8 : 1), rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("morro", MZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushDeep", "bushDry", "bushUrze"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - MZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (b.waste > 0.45) return q < 0.3 ? low.add("capim2", m) : undefined;
    if (mata(x, z) > 0.35) return q < 0.5 ? low.add("fern", m) : q < 0.62 ? thick("bushDeep") : q < 0.68 ? void shrooms.push(m) : low.add(q < 0.84 ? "fernDry" : "capim", m);
    if (u.kind === 2 && u.d > 0.12) return low.add("urze", m);
    if (q < 0.4) low.add("capim", m);
    else if (q < 0.8) low.add("capim2", m);
    else if (q < 0.9) low.add("urze", m);
    else thick(q < 0.95 ? "bushUrze" : "bushDry");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.07) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - MZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.4;
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // urze e capim alto em manchas, pela encosta aberta
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * MHALF * 1.98, z = (rnd() - 0.5) * MHALF * 1.98 + MZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.35 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < -0.2 || !grid.free(x, z, 0.4, 0.3)) continue;
    for (let k = 0, n = 1 + rnd() * 3; k < n; k++) under(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4);
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  if (shrooms.length) g.add(instanced(mushroomGeo(3), mat, shrooms, false, DRAW.small));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, nada = () => false;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: nada, forest: mata, plaza: zero, paved: lajes, yard: terreiro, biome: bioma, ao, po: (x, z) => bioma(x, z).waste, tons: { grass: tom("#7c8464"), shade: tom("#646e54"), dry: tom("#a09874"), forest: tom("#4e5c44"), olive: tom("#867f58"), moss: tom("#586848"), waste: tom("#a0968a") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: nada, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_M[0], z: CHEGADA_M[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, MZ, MHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [206, 194, 166] : [166, 142, 104];
    if (terreiro(x, z) > 0.25) return [150, 136, 112];
    const f = mata(x, z), w = bioma(x, z).waste, p = BARRANCOS_M.some((q) => Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) < 0.92) ? 14 : 0;
    return [Math.round(112 - f * 52 + w * 44 + p), Math.round(124 - f * 40 + w * 20 + p), Math.round(84 - f * 34 + w * 40 + p)];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + MHALF, lz + MHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#8a7c62";
  ctx.strokeRect(-33 + MHALF, 336 + MHALF, 65, 39);
  ctx.strokeRect(POMAR0[0] - 3 + MHALF, POMAR0[1] - 2 + MHALF, 31, 25);
  ctx.strokeRect(ILHAS.morro.leva(105, 51)[0] + MHALF, ILHAS.morro.leva(105, 51)[1] + MHALF, 16, 15);
  for (const [x, lz] of POMAR) ponto(x, lz, 1.2, "#4a6a30");
  for (const [x, z, r, c] of [[11, 105, 3.4, "#5a4a3a"], [48, -8, 2.2, "#3a342c"], [38, -46, 2.8, "#7a5a3e"], [35.6, -57.4, 2.8, "#7a5a3e"], [46.6, -64, 2.8, "#7a5a3e"], [62.6, -44.6, 2.8, "#7a5a3e"], [59.4, -66.4, 2.8, "#7a5a3e"], [83.4, -86.6, 2, "#d0b88a"], [90.4, -88.4, 2.6, "#d0b88a"], [97.2, -86, 2, "#d0b88a"], [MARCOS_M.trono[0], -121, 3, "#5c3f63"], [15, -25, 1.8, "#5a4a42"]] as const) ponto(...ILHAS.morro.leva(x, z), r, c);
  for (const [x, z] of Object.values(NOVOS_M)) ponto(x, z, 2.6, "#8a7c62");

  abre();
  pintaCasas(ctx, casas, -MHALF, MZ - MHALF);
  let t = 0, tick = 0, drawK = 1;
  return {
    casas, torches, grid, solids, spinners: [], mist: [], lamps, smokes, minimap,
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
