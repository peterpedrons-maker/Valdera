import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, boulder, bush, choupo, deadTree, floraAtlas, oak, rockCluster, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosAltamonte } from "./altamonte-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { AHALF, ALTAMONTE_ZONES, AZ, BARRANCOS_A, CHEGADA_A, CHOUPOS, LIMPO_A, NOVOS_A, TRIGAIS, bioma, caminho, flores, lajes, mata, naRoca, noCaminho, noTrigo, terreiro } from "../sim/data/altamonte";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Campos de Altamonte: monta o desenho do sétimo mapa (traçado em sim/data/altamonte.ts, construções em altamonte-marcos.ts e
// altamonte-lugares.ts). Paleta própria: campo claro de capim dourado, trigo passado do ponto com papoula, choupo em fila na estrada real.
const tmp = new THREE.Vector3();
export function* buildAltamonte(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(83), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, AZ, AHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_A, "#7c8a50");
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
  yield* buildMarcosAltamonte(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(AZ));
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
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.95, 3, "#7c8a44", "#d8d088", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.95, 0.8, 3, "#9a8a48", "#ecd89a", 5) }),
    trigo: () => ({ wood: null, leaves: standing(CELL.wheat, 1.0, 1.1, 3, "#a87c34", "#f2d484", 2) }),
    trigo2: () => ({ wood: null, leaves: standing(CELL.wheat, 0.95, 0.95, 3, "#9a7430", "#e8c670", 7) }),
    papoula: () => ({ wood: null, leaves: standing(CELL.poppy, 0.9, 0.7, 3, "#b84a30", "#ff8a5a", 4) }),
    flor: () => ({ wood: null, leaves: standing(CELL.daisy, 0.85, 0.6, 3, "#c8c8a0", "#fffbe8", 6) }),
    fern: () => ({ wood: null, leaves: rosette(3, CELL.fern, "green", 8, 0.56, 0.5, 1.4) }),
    folhaL: () => ({ wood: null, leaves: rosette(6, CELL.broad, "lime", 7, 0.5, 0.5, 1.2) }),
    bushVerde: () => ({ wood: null, leaves: bush(5, "green", null) }),
    bushFlor: () => ({ wood: null, leaves: bush(4, "green", "#f0e0f0") }),
    bushSeco: () => ({ wood: null, leaves: bush(7, "dry", null) }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_A.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => ALTAMONTE_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && !naRoca(x, z) && Math.hypot(x - CHEGADA_A[0], z - CHEGADA_A[1]) > 5;

  const trees = new Plants({
    car1: () => oak(31, "green"), car2: () => oak(32, "lime"), car3: () => oak(33, "green"), car4: () => oak(34, "gold"), bir1: () => birch(5, "lime"), bir2: () => birch(6, "gold"),
    cho1: () => choupo(1, "lime"), cho2: () => choupo(2, "green"), cho3: () => choupo(3, "gold"),
  });
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  // a fila de choupos da estrada real; no norte sobrou o toco de cada um (viraram estaca)
  for (const [x, lz, vivo] of CHOUPOS) {
    const z = lz + AZ, s = 1.15 + rnd() * 0.25;
    if (!grid.free(x, z, 0.36)) continue;
    if (vivo) trees.add(rnd() < 0.12 ? "cho3" : rnd() < 0.5 ? "cho1" : "cho2", mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.15))), block(x, z, 0.36), shade(x, z, 1.7, 0.62), bare(x, z, 0.6);
    else stumps.push(mtx(x, -0.05, z, 0.95 + rnd() * 0.2, rnd() * 6)), block(x, z, 0.35), shade(x, z, 1, 0.55);
  }
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (AHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (AHALF * 2 + 22)), z = lz + AZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const b = bioma(x, z), q = rnd();
    if (b.waste > 0.22 ? q < 0.5 : q < 0.025) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      if (b.waste > 0.22 && q < 0.3) stumps.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.4, rnd() * 6)), block(x, z, 0.35);
      else deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s);
      shade(x, z, 1.4, 0.5);
      continue;
    }
    const tipo = q > 0.9 ? pick(["cho1", "cho2"]) : q > 0.76 ? pick(["bir1", "bir2"]) : pick(["car1", "car2", "car1", "car3", "car3", "car4"]), fino = q > 0.76, s = fino ? 1.05 + rnd() * 0.35 : 1.15 + rnd() * 0.6;
    if (!grid.free(x, z, 0.36, (fino ? 0.72 : 1.0) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2)));
    block(x, z, 0.36), shade(x, z, (fino ? 1 : 1.55) * s, 0.66), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // o trigo que ninguém colheu, e papoula onde ele falhou
  for (const [cx, cz, w, h] of TRIGAIS) {
    yield;
    for (let lz = cz - h + 0.3; lz < cz + h; lz += 0.66) for (let x = cx - w + 0.3; x < cx + w; x += 0.62) {
      const z = lz + AZ;
      if (!noTrigo(x, z) || terreiro(x, z) > 0.25 || !grid.free(x, z, 0.3) || rnd() < 0.08) continue;
      low.add(rnd() < 0.07 ? "papoula" : rnd() < 0.5 ? "trigo" : "trigo2", mtx(x + (rnd() - 0.5) * 0.36, -0.05, z + (rnd() - 0.5) * 0.3, 0.88 + rnd() * 0.3, rnd() * 6.28, 0.85 + rnd() * 0.35));
    }
  }

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]), claras = variants((s) => boulder(s, 2, "#8a8272", "#b8ae9a", null, 1), [6, 9, 12, 15]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * AHALF * 2.05), lz = Math.round((rnd() - 0.5) * AHALF * 2.05), z = lz + AZ, w = bioma(x, z).waste;
    if (rnd() > 0.004 + Math.max(0, slope(x, z) - 0.1) * 2.4 + mata(x, z) * 0.03 + w * 0.12 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.3 ? claras : rocks).add(mtx(x, -0.08, z, s * (w > 0.3 ? 0.8 : 1), rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("altamonte", AZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushVerde", "bushSeco", "bushFlor"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - AZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (naRoca(x, z)) return;
    if (b.waste > 0.3) return q < 0.35 ? low.add("capim2", m) : undefined;
    if (mata(x, z) > 0.35) return q < 0.4 ? low.add("fern", m) : q < 0.58 ? low.add("folhaL", m) : q < 0.7 ? thick("bushVerde") : q < 0.74 ? void shrooms.push(m) : low.add("capim", m);
    if (u.d > 0.3 && u.kind !== 3) return low.add(u.kind === 1 ? "papoula" : "flor", m);
    if (q < 0.45) low.add("capim", m);
    else if (q < 0.9) low.add("capim2", m);
    else thick(q < 0.96 ? "bushFlor" : "bushSeco");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.07) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - AZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.4;
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * AHALF * 1.98, z = (rnd() - 0.5) * AHALF * 1.98 + AZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.35 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < -0.2 || !grid.free(x, z, 0.4, 0.3)) continue;
    for (let k = 0, n = 1 + rnd() * 3; k < n; k++) under(x + (rnd() - 0.5) * 2.4, z + (rnd() - 0.5) * 2.4);
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  if (shrooms.length) g.add(instanced(mushroomGeo(3), mat, shrooms, false, DRAW.small));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: naRoca, forest: mata, plaza: zero, paved: lajes, yard: terreiro, biome: bioma, ao, tons: { grass: tom("#7f9656"), shade: tom("#648047"), dry: tom("#b3a268"), forest: tom("#5c7440"), olive: tom("#a29c56"), moss: tom("#728c48") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: naRoca, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_A[0], z: CHEGADA_A[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, AZ, AHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [214, 204, 180] : [184, 156, 110];
    if (noTrigo(x, z)) return [220, 182, 92];
    if (naRoca(x, z)) return [196, 164, 100];
    if (terreiro(x, z) > 0.25) return [168, 146, 108];
    const f = mata(x, z), b = bioma(x, z), p = BARRANCOS_A.some((q) => Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) < 0.92) ? 14 : 0;
    return [Math.round(136 - f * 62 + b.dry * 26 + b.waste * 20 + p), Math.round(156 - f * 48 - b.waste * 30 + p), Math.round(82 - f * 28 + b.waste * 24 + p)];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + AHALF, lz + AHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const [x, lz, vivo] of CHOUPOS) ponto(x, lz, vivo ? 1.4 : 0.8, vivo ? "#4a6e30" : "#7a6a4e");
  // o castelo: muralha, torres e a torre grande
  ctx.fillStyle = "#6e6a70", ctx.fillRect(-49 + AHALF, -336 + AHALF, 58, 32), ctx.fillStyle = "#a8a2a0", ctx.fillRect(-45 + AHALF, -332 + AHALF, 50, 24);
  for (const [x, z] of [[-48, -306], [8, -306], [-48, -334], [8, -334], [-26, -306], [-14, -306]]) ponto(x, z, 4, "#4a5a86");
  ponto(-20, -326, 6, "#4a5a86");
  for (const [id, [x, z]] of Object.entries(NOVOS_A)) if (!["penhora", "seara", "castelo", "portao"].includes(id)) ponto(x, z, 2.6, "#7a6a52");

  abre();
  pintaCasas(ctx, casas, -AHALF, AZ - AHALF);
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
