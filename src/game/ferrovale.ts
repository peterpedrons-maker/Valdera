import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, boulder, bush, deadTree, floraAtlas, pine, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosFerrovale } from "./ferrovale-marcos";
import { flameMesh } from "./flame";
import { merge } from "./props";
import { DM, DMT, ferro } from "./ferrovale-pecas";
import { viga } from "./estrada-marcos";
import { box } from "./village";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_G, CHEGADA_G, FERROVALE_ZONES, FIM_G, GHALF, GZ, LIMPO_G, NOVOS_G, bioma, caminho, ferroX, flores, lajes, mata, noCaminho, queimado, terreiro } from "../sim/data/ferrovale";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Minas de Ferrovale: monta o desenho do oitavo mapa (traçado em sim/data/ferrovale.ts, construções em ferrovale-marcos.ts e
// ferrovale-lugares.ts). Paleta própria: capim cor de ferrugem, pinho escuro onde a Liga não cortou, e cinza no norte, onde nada cresce.
const tmp = new THREE.Vector3();
export function* buildFerrovale(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(97), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, GZ, GHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_G, "#7e6a48");
  const leafMat = animeMaterial({ vertexColors: true, leaf: true });
  leafMat.map = floraAtlas();
  leafMat.alphaTest = 0.45;
  leafMat.alphaToCoverage = true;
  const site: Site = {
    g, mat, leaf: leafMat, shade, bare, glow: [], mist: [], lamps, smokes,
    block(x, z, r) {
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
  yield* buildMarcosFerrovale(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(GZ));
  fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
  yield;
  // tudo que é sólido no desenho vira parede
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
  entrega(g);
  yield;
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira

  // ------------------------------------------------------------------ plantas
  const low = new Plants({
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.8, 3, "#6a6c34", "#c4b45c", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.95, 0.66, 3, "#7c6234", "#d0a058", 5) }),
    cinza: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.5, 3, "#54484a", "#94868a", 7) }),
    amarela: () => ({ wood: null, leaves: standing(CELL.daisy, 0.85, 0.6, 3, "#c89a2a", "#ffe070", 6) }),
    fern: () => ({ wood: null, leaves: rosette(3, CELL.fern, "ferro", 8, 0.56, 0.5, 1.4) }),
    bushVerde: () => ({ wood: null, leaves: bush(5, "ferro", null) }),
    bushFlor: () => ({ wood: null, leaves: bush(4, "dry", "#e8b050") }),
    bushSeco: () => ({ wood: null, leaves: bush(7, "dry", null) }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_G.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => FERROVALE_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_G[0], z - CHEGADA_G[1]) > 5;

  const trees = new Plants({
    pin1: () => pine(41, "pine"), pin2: () => pine(42, "pine"), pin3: () => pine(43, "ferro"), bir1: () => birch(7, "gold"), bir2: () => birch(8, "rubro"),
  });
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (GHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (GHALF * 2 + 22)), z = lz + GZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const q = rnd();
    if (queimado(x, lz) > 0.45 ? q < 0.85 : q < 0.05) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      if (q < (queimado(x, lz) > 0.45 ? 0.42 : 0.03)) stumps.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.4, rnd() * 6)), block(x, z, 0.35);
      else deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s);
      shade(x, z, 1.4, 0.5);
      continue;
    }
    const fino = q > 0.84, tipo = fino ? pick(["bir1", "bir2"]) : pick(["pin1", "pin2", "pin1", "pin3"]), s = fino ? 1.05 + rnd() * 0.35 : 1.1 + rnd() * 0.65;
    if (!grid.free(x, z, 0.36, (fino ? 0.72 : 1.0) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2)));
    block(x, z, 0.36), shade(x, z, (fino ? 1 : 1.55) * s, 0.66), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  if (deads.length) g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // o trilho: uma linha só, do portão da Liga até a boca dos poços, sem quina nas curvas. É baixo, dá pra andar por cima
  {
    const passo = 1.24, secao = merge([...[-0.31, 0.31].map((d, i) => viga(1.7, 0.08, 0.24, [0, 0.03, d], [0, 0, 0], DM, DMT, i + 2)), ...[-0.5, 0.5].map((d) => ferro(box(0.08, 0.1, passo + 0.06, 0.01), [d, 0.12, 0], [0, 0, 0], "#5e5052", "#b0a4a4"))]), l: THREE.Matrix4[] = [];
    for (let lz = 389; lz > FIM_G - 3; ) { const x = ferroX(lz), dx = ferroX(lz - 1) - x, k = passo / Math.hypot(1, dx); l.push(mtx(x + (dx * k) / 2, 0, lz - k / 2 + GZ, 1, Math.atan2(-dx, 1))), (lz -= k); }
    g.add(instanced(secao, mat, l, false, DRAW.big));
  }
  yield;

  // ------------------------------------------------------------------ pedra solta: desce da encosta e sobra do corte
  const rocks = variants((s) => boulder(s, 2, "#6a4e42", "#b0866c", null, 1), [3, 4, 5, 7, 8]), claras = variants((s) => boulder(s, 2, "#5a4e4a", "#988a84", null, 1), [6, 9, 12, 15]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 29000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * GHALF * 2.05), lz = Math.round((rnd() - 0.5) * GHALF * 2.05), z = lz + GZ, w = queimado(x, lz);
    if (rnd() > 0.007 + Math.max(0, slope(x, z) - 0.1) * 2.4 + mata(x, z) * 0.03 + w * 0.03 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.4 ? claras : rocks).add(mtx(x, -0.08, z, s * (w > 0.4 ? 0.8 : 1), rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("ferrovale", GZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushVerde", "bushSeco", "bushFlor"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - GZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (queimado(x, z - GZ) > 0.55) return q < 0.16 ? low.add("cinza", m) : undefined; // no queimado, só uns fiapos
    if (b.waste > 0.2) return q < 0.35 ? low.add("capim2", m) : undefined;
    if (mata(x, z) > 0.35) return q < 0.42 ? low.add("fern", m) : q < 0.56 ? thick("bushVerde") : q < 0.6 ? void shrooms.push(m) : low.add("capim", m);
    if (u.d > 0.3) return low.add("amarela", m);
    if (q < 0.4) low.add("capim", m);
    else if (q < 0.9) low.add("capim2", m);
    else thick(q < 0.95 ? "bushFlor" : "bushSeco");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.16) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - GZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.75; // cortaram pra escora
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * GHALF * 1.98, z = (rnd() - 0.5) * GHALF * 1.98 + GZ, u = flores(x, z);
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
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: zeroB, forest: mata, plaza: zero, paved: lajes, yard: terreiro, biome: bioma, ao, tons: { grass: tom("#6a7440"), shade: tom("#525e36"), dry: tom("#8a8048"), lush: tom("#5c7a40"), forest: tom("#404c30"), olive: tom("#746c3e"), moss: tom("#4a4248"), waste: tom("#6c5646") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: zeroB, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_G[0], z: CHEGADA_G[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, GZ, GHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [214, 204, 180] : [184, 156, 110];
    if (terreiro(x, z) > 0.25) return [150, 116, 92];
    const f = mata(x, z), q = queimado(x, z - GZ), b = bioma(x, z), p = BARRANCOS_G.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.92) ? 16 : 0;
    return [Math.round(128 - f * 70 - q * 34 + p), Math.round(130 - f * 52 - q * 48 - b.waste * 10 + p), Math.round(76 - f * 24 + q * 6 + b.waste * 6 + p)];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + GHALF, lz + GHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // o trilho, as chaminés da cidade, o toco grande e a boca dos poços
  for (let lz = 384; lz > FIM_G; lz -= 3) ponto(ferroX(lz), lz, 0.7, "#5a4640");
  for (const [x, z] of [[158, 318], [252, 304], [230, -72], [214, -14]]) ponto(x, z, 2.2, "#8a4a38");
  ponto(-206, -118, 5, "#6a4c34"), ponto(-206, -118, 3.4, "#d8b078"), ponto(-24, -310, 6, "#4a3a36"), ponto(-24, -308, 3, "#1c1212");
  ponto(...NOVOS_G.cratera, 8, "#54403a"), ponto(...NOVOS_G.cratera, 4, "#3a2c28");
  for (let i = 0; i < 16; i++) ponto(NOVOS_G.escoria[0] - 17 + i * 2.2, NOVOS_G.escoria[1] - 9 + Math.sin(i * 0.55) * 1.7, 1.6, "#ff8a30");
  for (const [id, [x, z]] of Object.entries(NOVOS_G)) if (!["bocaferro", "toco", "boca", "pocos", "cratera", "escoria"].includes(id)) ponto(x, z, 2.6, "#7a5a4a");

  abre();
  pintaCasas(ctx, casas, -GHALF, GZ - GHALF);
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
