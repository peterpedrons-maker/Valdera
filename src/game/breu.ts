import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, boulder, bush, deadTree, floraAtlas, pine, rockCluster, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcosBreu, troncoMarcado } from "./breu-marcos";
import { nevoa } from "./baixada";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { merge } from "./props";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BARRANCOS_D, BREU_ZONES, CHEGADA_D, DHALF, DZ, LIMPO_D, NOVOS_D, POUSO_D, barro, bioma, caminho, flores, mata, noCaminho, terreiro } from "../sim/data/breu";
import { ILHAS } from "../sim/data/ilhas";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Mata do Breu: monta o desenho do quinto mapa (traçado em sim/data/breu.ts, construções em breu-marcos.ts).
// Paleta própria: pinheiro azul-escuro, chão de agulha frio e calmo; a cor viva fica pro âmbar, pro lampião e pro cogumelo aceso.
const tmp = new THREE.Vector3();

export function* buildBreu(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(97), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, DZ, DHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS_D, "#3e5240");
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
  yield* buildMarcosBreu(site);
  yield;
  const casas = montaCasas(site, casasDe(DZ));
  fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
  varreLuzes(lamps, torches);
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
  entrega(g);
  yield;
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira

  // ------------------------------------------------------------------ plantas
  const quieto = (x: number, lz: number, k = 1) => LIMPO_D.some(([cx, cz, r]) => Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => BREU_ZONES.some((q) => q.spot && Math.hypot(x - q.x, z - q.z) < q.radius * 0.62);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_D[0], z - CHEGADA_D[1]) > 5;
  const low = new Plants({
    fern: () => ({ wood: null, leaves: rosette(6, CELL.fern, "breu", 8, 0.62, 0.55, 1.3) }),
    fern2: () => ({ wood: null, leaves: rosette(9, CELL.fern, "deep", 7, 0.5, 0.45, 1.2) }),
    capim: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.6, 3, "#25402e", "#6a8a5c", 5) }),
    moita: () => ({ wood: null, leaves: bush(7, "breu", null) }),
    amora: () => ({ wood: null, leaves: bush(4, "breuAzul", "#5a3a6a") }),
  });
  const trees = new Plants({ p1: () => pine(41, "breu"), p2: () => pine(42, "breuAzul"), p3: () => pine(43, "breu"), p4: () => pine(44, "breuAzul") });
  const deads: THREE.Matrix4[] = [], marcas: THREE.Matrix4[] = [], stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  // quem tentou sair foi marcando: tronco com corte de machado de um lado e do outro de todo caminho
  for (let i = 0; i < 48000 && marcas.length < 900; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * DHALF * 1.9), lz = Math.round((rnd() - 0.5) * DHALF * 1.9), z = lz + DZ, c = caminho(x, z), d = c.d - c.w;
    if (d < 1.2 || d > 2.6 || quieto(x, lz, 0.9) || terreiro(x, z) > 0.1 || !grid.free(x, z, 0.5, 4.2)) continue;
    marcas.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.35, (rnd() - 0.5) * 1.4)), block(x, z, 0.4), shade(x, z, 1.2, 0.6), bare(x, z, 0.6);
  }
  for (let i = 0; i < 140000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (DHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (DHALF * 2 + 22)), z = lz + DZ, f = mata(x, z);
    if (rnd() > (spot(x, z) ? 0 : f * 0.62) || quieto(x, lz, 0.6) || !clear(x, z, 1.7)) continue;
    const q = rnd();
    if (q < 0.07) {
      const s = 1.3 + rnd() * 0.8;
      if (!grid.free(x, z, 0.5, 2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.24 * s), shade(x, z, 1.5, 0.55), bare(x, z, 0.5);
      treeAt.push({ x, z, s });
      continue;
    }
    const s = 1.0 + rnd() * rnd() * 0.75 + rnd() * 0.12;
    if (!grid.free(x, z, 0.4, 1.2 * s)) continue;
    trees.add(`p${1 + Math.floor(rnd() * 4)}`, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.25)));
    block(x, z, 0.36), shade(x, z, 1.7 * s, 0.66), shade(x, z, 1.1, 0.7), bare(x, z, 0.7);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  for (let k = 0; k < 3; k++) { const l = deads.filter((_, i) => i % 3 === k); if (l.length) g.add(instanced(deadTree(k + 1), mat, l)); }
  for (let k = 0; k < 5; k++) { const l = marcas.filter((_, i) => i % 5 === k); if (l.length) g.add(instanced(merge(troncoMarcado(k + 1, 4 + k)), mat, l, true, DRAW.mid)); }

  // ------------------------------------------------------------------ pedra: só da encosta, com musgo
  const rocks = variants((s) => rockCluster(s), [3, 4, 5, 6]), musgo = variants((s) => boulder(s, 2, "#4e5450", "#7e867e", "#4e7044", 0.75), [6, 9, 12]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 32000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * DHALF * 2.05), lz = Math.round((rnd() - 0.5) * DHALF * 2.05), z = lz + DZ;
    if (rnd() > 0.012 + Math.max(0, slope(x, z) - 0.1) * 2.2 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.08 ? 1.6 + rnd() * 0.9 : 0.5 + rnd() * 0.45;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    (rnd() < 0.6 ? musgo : rocks).add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("breu", DZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) musgo.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["moita", "moita", "amora"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), musgo.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras: samambaia e cogumelo na sombra, pouco e em moita
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - DZ, 0.5) || barro(x, z) > 0.4) return;
    const q = rnd(), s = 0.8 + rnd() * 0.55, m = mtx(x, -0.05, z, s, rnd() * 6.28);
    if (q < 0.44) return low.add("fern", m);
    if (q < 0.66) return low.add("fern2", m);
    if (q < 0.8) return void shrooms.push(m);
    const X = Math.round(x), Z = Math.round(z);
    if (q < 0.92 || spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("capim", m);
    low.add(q < 0.965 ? "moita" : "amora", mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = Math.floor(rnd() * 2.6); k < n; k++) {
      const a = rnd() * 6.28, d = 0.6 * t.s + rnd() * 1.9;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.05) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - DZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.5;
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  if (stumps.length) g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid));
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  if (shrooms.length) g.add(instanced(mushroomGeo(5), mat, shrooms, false, DRAW.small));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);
  // névoa fria: grossa no fundo da mata e nas teias, nenhuma onde a lanterna alcança
  const perto = (x: number, lz: number, cx: number, cz: number, r: number) => Math.max(0, 1 - Math.hypot(x - cx, lz - cz) / r);
  const I = ILHAS.breu, NV = NOVOS_D, fria: [number, number, number][] = [[...I.leva(104, -54), 24], [...I.leva(-52, -70), 20], [...I.leva(2, -110), 24], [...I.leva(-40, -14), 18], [...I.leva(8, 116), 20], [...NV.fio, 20], [...NV.fiacao, 24], [...NV.busca, 18], [...NV.capela, 18], [...NV.marcas, 18]];
  const nev = nevoa(g, rnd, DHALF, DZ, (x, lz) => (Math.hypot(x - POUSO_D.x, lz + DZ - POUSO_D.z) < 26 || Math.hypot(x - NV.volta[0], lz - NV.volta[1]) < 32 ? -1 : 0.12 + mata(x, lz + DZ) * 0.18 + fria.reduce((k, [a, b, r]) => k + perto(x, lz, a, b, r) * 0.7, 0)), "#9ab4b0");

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, nada = () => false;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    { nearestRoad: caminho, water: () => ({ depth: 0, bank: 0 }), inWheat: nada, forest: mata, plaza: zero, paved: zero, yard: terreiro, biome: bioma, ao, folha: 0.32, tons: { grass: tom("#4e6a4a"), shade: tom("#3e5842"), dry: tom("#7c7a50"), forest: tom("#3a4a38"), olive: tom("#55603e"), moss: tom("#3e5c40"), waste: tom("#5c5e54") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: (x, z) => barro(x, z) > 0.45, nearestRoad: caminho, waterAt: () => ({ inside: -99 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_D[0], z: CHEGADA_D[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, DZ, DHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [158, 136, 100] : [130, 110, 82];
    if (barro(x, z) > 0.4) return [70, 64, 48];
    if (terreiro(x, z) > 0.25) return [112, 98, 74];
    const f = mata(x, z), w = bioma(x, z), p = BARRANCOS_D.some((q) => Math.hypot((x - q.x) / q.rx, (z - q.z) / q.rz) < 0.92) ? 14 : 0;
    return [Math.round(74 - f * 34 + w.dry * 40 + w.waste * 30 + p), Math.round(98 - f * 36 + w.dry * 16 + p), Math.round(74 - f * 24 + w.waste * 24 + p)];
  });
  const casa = (x: number, lz: number, w: number, d: number, c = "#4e3e34") => { const [X, Z] = I.leva(x, lz); ctx.fillStyle = c; ctx.fillRect(X - w / 2 + DHALF, Z - d / 2 + DHALF, w, d); };
  casa(-64, 79.4, 6, 5), casa(90, 108, 15, 8, "#5a4634"), casa(43, -4.6, 9, 4), casa(56.4, -5.2, 9, 4), casa(-82, -39, 13, 4, "#6a5440"), casa(2, -120, 4, 4, "#8a6a3a"), casa(-94, 38, 6, 4, "#8a8460");
  for (const [x, z, r, c] of [[33.6, 82, 2, "#8a5a46"], [40, 80.6, 2.4, "#8a5a46"], [46.6, 82.4, 2, "#8a5a46"], [8, -36, 4, "#c89a5c"], [8, -36, 1, "#ffb648"]] as const) (ctx.fillStyle = c), ctx.beginPath(), ctx.arc(I.leva(x, z)[0] + DHALF, I.leva(x, z)[1] + DHALF, r, 0, 7), ctx.fill();
  for (const [k, [x, z]] of Object.entries(NV)) if (k !== "volta") (ctx.fillStyle = "#8a7450"), ctx.beginPath(), ctx.arc(x + DHALF, z + DHALF, 2.6, 0, 7), ctx.fill();

  abre();
  pintaCasas(ctx, casas, -DHALF, DZ - DHALF);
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
      nev.uniforms.t.value = t;
      grass.update(tmp.copy(focus).lerp(player, 0.35), player);
      ground.update(focus.x, focus.z, t < 3 && !PINCEL.voo ? 40 : PINCEL.ms, 40);
    },
  };
}
