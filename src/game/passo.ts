import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, rng, stumpGeo, tom } from "./props";
import { CELL, pine, boulder, bush, deadTree, floraAtlas, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosPasso } from "./passo-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_N, CHEGADA_N, PASSO_ZONES, NHALF, NZ, LIMPO_N, NOVOS_N, bioma, caminho, flores, mata, neve, noCaminho, patamar, terreiro } from "../sim/data/passo";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Subida do Passo: monta o desenho do décimo primeiro mapa (traçado em sim/data/passo.ts, construções em passo-marcos.ts). Pinheiro carregado
// embaixo, moita gelada no meio, pedra e bloco de gelo no alto. A neve é a camada de cobertura do chão, a mesma que nas Salinas é sal.
const tmp = new THREE.Vector3();
export function* buildPasso(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(139), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, NZ, NHALF), { shade, ao } = solo;
  const bare = (x: number, z: number, r: number) => void (neve(x, z) < 0.45 && solo.bare(x, z, r)); // debaixo da neve o chão não aparece em volta de nada
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_N, "#6c7c56", neve);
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
  yield* buildMarcosPasso(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(NZ));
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
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 0.62, 3, "#5e7050", "#c4d0a8", 3) }),
    capim2: () => ({ wood: null, leaves: standing(CELL.tall, 0.85, 0.46, 3, "#6e7a58", "#e8f0e4", 5) }),
    gelado: () => ({ wood: null, leaves: standing(CELL.tall, 0.8, 0.5, 4, "#7a96a6", "#dce8f2", 7) }), // capim que ficou de pé dentro do gelo
    flor: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.5, 3, "#5a7a68", "#f4f8ff", 6) }), // fura-neve
    azul: () => ({ wood: null, leaves: standing(CELL.daisy, 0.8, 0.5, 3, "#5a708a", "#b8d4ff", 9) }),
    bushVerde: () => ({ wood: null, leaves: bush(5, "pinho", null) }),
    bushFlor: () => ({ wood: null, leaves: bush(4, "pinhoNeve", "#d8503c") }), // azevinho
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO_N.some(([cx, cz, r]) => Math.abs(x - cx) < r * k && Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => PASSO_ZONES.some((q) => q.spot && Math.abs(x - q.x) < q.radius && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_N[0], z - CHEGADA_N[1]) > 5;

  const trees = new Plants({
    pin1: () => pine(61, "pinhoNeve"), pin2: () => pine(62, "pinhoNeve"), pin3: () => pine(63, "pinho"),
  });
  const rocks = variants((s) => boulder(s, 2, "#5f6673", "#ccd8e4", null, 1), [3, 4, 5, 7, 8]), claras = variants((s) => boulder(s, 2, "#8fb0c8", "#e2eef8", null, 1), [6, 9, 12, 15]);
  const deads: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 98000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (NHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (NHALF * 2 + 22)), z = lz + NZ, f = mata(x, z);
    if (f < 0.3 || rnd() > f * 0.82 || quieto(x, lz) || !clear(x, z, 2)) continue;
    const q = rnd();
    const alto = patamar(x, lz) > 11;
    if (alto && q < 0.72) {
      // depois do terceiro degrau não nasce árvore: é rocha com neve em cima e bloco de gelo
      const s = 1.3 + rnd() * 1.7;
      if (!grid.free(x, z, 0.62 * s, 0.15)) continue;
      (rnd() < 0.62 ? rocks : claras).add(mtx(x, -0.1, z, s, rnd() * 6.28, s * (0.9 + rnd() * 0.9)), rnd()), block(x, z, Math.max(0.45, 0.62 * s)), shade(x, z, 1.4 * s, 0.65), bare(x, z, 0.6 * s);
      continue;
    }
    if (q > (alto ? 0.86 : 0.95)) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s), shade(x, z, 1.4, 0.5);
      continue;
    }
    const fino = q < 0.24, tipo = lz > 172 && rnd() < 0.34 ? "pin3" : pick(["pin1", "pin2"]), s = fino ? 0.75 + rnd() * 0.3 : 1.05 + rnd() * 0.55;
    if (!grid.free(x, z, 0.36, (fino ? 0.8 : 1.35) * s)) continue;
    trees.add(tipo, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.25)));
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
    const x = Math.round((rnd() - 0.5) * NHALF * 2.05), lz = Math.round((rnd() - 0.5) * NHALF * 2.05), z = lz + NZ, w = neve(x, z);
    if (rnd() > 0.007 + Math.max(0, slope(x, z) - 0.24) * 1.1 + mata(x, z) * 0.02 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.06 ? 2 + rnd() * 1.3 : 0.5 + rnd() * 0.4;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (w > 0.8 && rnd() < 0.3 ? claras : rocks).add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("passo", NZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra || patamar(x, z - NZ) > 11) (rnd() < 0.35 ? claras : rocks).add(mtx(x, -0.08, z, s * (pedra ? 1 : 1.15), rnd() * 6.28), rnd());
    else low.add(["bushVerde", "bushVerde", "bushFlor"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), claras.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - NZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28), u = flores(x, z);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    const n = neve(x, z);
    if (n > 0.6) return q < 0.42 ? low.add("gelado", m) : q > 0.965 ? thick("bushFlor") : undefined;
    if (u.d > 0.3) return low.add(u.kind ? "flor" : "azul", m);
    if (b.dry > 0.9) return low.add("capim2", m);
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
      if (!clear(x, z, 1.2) || quieto(x, z - NZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.75; // virou lenha de vigília
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // capim alto em manchas, pelo campo aberto
  for (let i = 0; i < 26000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * NHALF * 1.98, z = (rnd() - 0.5) * NHALF * 1.98 + NZ, u = flores(x, z);
    if (mata(x, z) > 0.3 || rnd() > 0.35 + u.d || Math.sin(x * 0.12 + 1) * Math.sin(z * 0.1) < (neve(x, z) > 0.6 ? 0.55 : -0.3) || !grid.free(x, z, 0.4, 0.3)) continue;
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
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: zeroB, forest: mata, plaza: zero, paved: zero, yard: terreiro, biome: bioma, ao, po: neve, manto: true, areia: "#b4c6d9", terra: "#7d766e", tons: { grass: tom("#6f8058"), shade: tom("#5c6e54"), dry: tom("#9aa084"), lush: tom("#6e8a54"), forest: tom("#4e6250"), olive: tom("#727a5c"), moss: tom("#61724e"), waste: tom("#8a92a0") } },
    { limit: (x, z) => neve(x, z) > 0.42 || !!casaEm(Math.round(x), Math.round(z)), field: zeroB, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_N[0], z: CHEGADA_N[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, NZ, NHALF, (x, z) => {
    const lz = z - NZ;
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [176, 150, 122] : [158, 138, 120];
    if (terreiro(x, z) > 0.25) return [142, 128, 116];
    const f = mata(x, z), q = neve(x, z), p = BARRANCOS_N.some((o) => Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < 0.92) ? -46 : 0, d = (patamar(x, lz + 5) - patamar(x, lz - 5)) * 14;
    if (f > 0.35) return patamar(x, lz) > 11 ? [150, 166, 184] : lz > 172 ? [78, 104, 96] : [112, 138, 142];
    const c = [124, 138, 102], s = [228, 238, 246];
    return c.map((v, i) => Math.round(Math.max(60, Math.min(255, v * (1 - q) + s[i] * q + p + d)))) as [number, number, number];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + NHALF, lz + NHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  // a fogueira grande, o lago, a língua de gelo, a cascata, a vila e o berço
  ponto(NOVOS_N.trinta[0] + 11, NOVOS_N.trinta[1] + 4, 4, "#f0903a"), ponto(NOVOS_N.trinta[0] + 11, NOVOS_N.trinta[1] + 4, 2, "#ffe08a"), ponto(NOVOS_N.brasa[0] + 9, NOVOS_N.brasa[1] + 11, 3, "#f0903a");
  ponto(NOVOS_N.lago[0], NOVOS_N.lago[1] - 1, 13, "#9ccbe2"), ponto(NOVOS_N.geleira[0], NOVOS_N.geleira[1] - 2, 12, "#9ccbe2"), ponto(NOVOS_N.cascata[0], NOVOS_N.cascata[1] - 8, 7, "#9ccbe2");
  ponto(...NOVOS_N.berco, 16, "#f6fbff"), ponto(...NOVOS_N.berco, 5, "#8fb2cc");
  for (const [id, [x, z]] of Object.entries(NOVOS_N)) if (!["trinta", "brasa", "berco"].includes(id)) ponto(x, z, 2.6, "#5a5048");

  abre();
  pintaCasas(ctx, casas, -NHALF, NZ - NHALF);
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
