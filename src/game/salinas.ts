import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, oak, boulder, bush, deadTree, floraAtlas, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosSalinas } from "./salinas-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_S, CHEGADA_S, SALINAS_ZONES, SHALF, SZ, LIMPO_S, NOVOS_S, bioma, caminho, flores, fundo, lama, mata, noCaminho, sal, terreiro } from "../sim/data/salinas";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Salinas Mortas: monta o desenho do décimo mapa (traçado em sim/data/salinas.ts, construções em salinas-marcos.ts). Na costa velha, capim
// de praia e tamarga; no fundo do mar, placa de sal, cristal e casco. Quem fecha o mapa lá embaixo não é mata: é pedra de sal.
const tmp = new THREE.Vector3();
export function* buildSalinas(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(127), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, SZ, SHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_S, "#c4b4ae");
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
  yield* buildMarcosSalinas(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(SZ));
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
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.72, 3, "#7a7a48", "#d8d08c", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.85, 0.5, 3, "#8a8250", "#ece0a8", 5) }),
    verde: () => ({ wood: null, leaves: standing(CELL.tall, 0.95, 0.6, 3, "#4a7a34", "#b0d870", 7) }),
    sangue: () => ({ wood: null, leaves: standing(CELL.tall, 0.6, 0.34, 4, "#8a4a5c", "#d89aa0", 11) }), // salicórnia: a única planta que gosta
    flor: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.55, 3, "#9a7ab0", "#e8d0f4", 6) }),
    branca: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.55, 3, "#a8b45a", "#fff6d0", 9) }),
    bushVerde: () => ({ wood: null, leaves: bush(5, "tamarga", null) }),
    bushFlor: () => ({ wood: null, leaves: bush(4, "tamarga", "#f0c0d8") }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_S.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => SALINAS_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_S[0], z - CHEGADA_S[1]) > 5;

  const trees = new Plants({
    car1: () => oak(51, "tamarga", true), car2: () => oak(52, "tamarga"), bir1: () => birch(9, "tamarga"),
  });
  const rocks = variants((s) => boulder(s, 2, "#7c7266", "#b8ac9a", null, 1), [3, 4, 5, 7, 8]), claras = variants((s) => boulder(s, 2, "#b0a09e", "#f0e6e0", null, 1), [6, 9, 12, 15]);
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (SHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (SHALF * 2 + 22)), z = lz + SZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const q = rnd();
    if (fundo(x, lz) > 0.35) {
      // fundo do mar: pedra de sal, das grandes, e um pau seco aqui e ali
      const s = 1.5 + rnd() * 1.9;
      if (q < 0.1) { if (grid.free(x, z, 0.4, 1.6)) deads.push(mtx(x, -0.05, z, 1.2 + rnd() * 0.7, rnd() * 6.28)), block(x, z, 0.3); continue; }
      if (!grid.free(x, z, 0.62 * s, 0.1)) continue;
      claras.add(mtx(x, -0.1, z, s, rnd() * 6.28, s * (0.9 + rnd() * 0.8)), rnd()), block(x, z, Math.max(0.45, 0.62 * s)), shade(x, z, 1.4 * s, 0.6), bare(x, z, 0.6 * s);
      continue;
    }
    if (q < 0.12) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s), shade(x, z, 1.4, 0.5);
      continue;
    }
    const fino = q > 0.8, tipo = fino ? "bir1" : pick(["car1", "car2"]), s = fino ? 1.0 + rnd() * 0.35 : 0.95 + rnd() * 0.5;
    if (!grid.free(x, z, 0.36, (fino ? 0.8 : 1.35) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2)));
    block(x, z, 0.36), shade(x, z, (fino ? 1.1 : 1.9) * s, 0.66), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * SHALF * 2.05), lz = Math.round((rnd() - 0.5) * SHALF * 2.05), z = lz + SZ, w = sal(x, z);
    if (rnd() > 0.007 + Math.max(0, slope(x, z) - 0.16) * 2 + mata(x, z) * 0.03 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.4 ? claras : rocks).add(mtx(x, -0.08, z, s * (w > 0.4 ? 0.8 : 1), rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("salinas", SZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra || sal(x, z) > 0.3) (sal(x, z) > 0.3 ? claras : rocks).add(mtx(x, -0.08, z, s * (pedra ? 1 : 1.15), rnd() * 6.28), rnd());
    else low.add(["bushVerde", "bushVerde", "bushFlor"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - SZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (sal(x, z) > 0.25) return q < 0.5 ? low.add("sangue", m) : undefined;
    if (b.lush > 0.4) return u.d > 0.3 ? low.add("branca", m) : low.add("verde", m);
    if (u.d > 0.3) return low.add(u.kind ? "flor" : "branca", m);
    if (q < 0.5) low.add("capim", m);
    else if (q < 0.93) low.add("capim2", m);
    else thick(q < 0.97 ? "bushVerde" : "bushFlor");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.1) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - SZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.75; // virou caverna de navio
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * SHALF * 1.98, z = (rnd() - 0.5) * SHALF * 1.98 + SZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.35 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < (sal(x, z) > 0.25 ? 0.62 : -0.3) || !grid.free(x, z, 0.4, 0.3)) continue;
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
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: zeroB, forest: mata, plaza: zero, paved: zero, yard: (x, z) => Math.max(terreiro(x, z), lama(x, z)), biome: bioma, ao, po: sal, areia: "#c2b6b4", terra: "#93826f", racha: true, tons: { grass: tom("#8f8a5a"), shade: tom("#7c7a50"), dry: tom("#b8a878"), lush: tom("#6a9040"), forest: tom("#6a6a44"), olive: tom("#8a8450"), moss: tom("#6e7a48"), waste: tom("#a09070") } },
    { limit: (x, z) => sal(x, z) > 0.3 || lama(x, z) > 0.3 || !!casaEm(Math.round(x), Math.round(z)), field: zeroB, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_S[0], z: CHEGADA_S[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, SZ, SHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [214, 204, 180] : [184, 156, 110];
    if (terreiro(x, z) > 0.25) return [150, 116, 92];
    const f = mata(x, z), q = sal(x, z), l = lama(x, z), p = BARRANCOS_S.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.92) ? -22 : 0, b = bioma(x, z);
    if (f > 0.35) return fundo(x, z - SZ) > 0.35 ? [186, 174, 172] : [104, 112, 72];
    const c = [168 - b.lush * 70, 158 - b.lush * 14, 112 - b.lush * 44], s = [230, 222, 218], m = [176, 156, 138];
    return c.map((v, i) => Math.round((v * (1 - q) + s[i] * q) * (1 - l) + m[i] * l + p)) as [number, number, number];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + SHALF, lz + SHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // o cais da cidade, a Lagoa Rosa, Poço Doce, a ilha e a bacia
  const [cx, cz] = NOVOS_S.marebaixa; ctx.fillStyle = "#6c6054", ctx.fillRect(cx - 78 + SHALF, cz + 14.4 + SHALF, 34, 3.4);
  ponto(NOVOS_S.rosa[0] - 1, NOVOS_S.rosa[1] - 11, 9, "#d88a9c"), ponto(NOVOS_S.pocodoce[0], NOVOS_S.pocodoce[1] - 11, 3, "#3a90a4"), ponto(NOVOS_S.farol[0] + 7, NOVOS_S.farol[1] - 11, 3.4, "#a84a38"), ponto(NOVOS_S.farol[0] + 7, NOVOS_S.farol[1] - 11, 1.8, "#ffe08a");
  ponto(...NOVOS_S.bacia, 15, "#a8ccd4"), ponto(...NOVOS_S.bacia, 8, "#5a94a6");
  for (const [id, [x, z]] of Object.entries(NOVOS_S)) if (!["marebaixa", "pocodoce", "bacia"].includes(id)) ponto(x, z, 2.6, "#8a7a6a");

  abre();
  pintaCasas(ctx, casas, -SHALF, SZ - SHALF);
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
