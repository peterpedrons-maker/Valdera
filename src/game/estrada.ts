import { naRua, varreLuzes } from "./ruas";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { logGeo, mushroomGeo, rng, stumpGeo, tom } from "./props";
import { CELL, birch, boulder, bush, deadTree, floraAtlas, oak, pine, rockCluster, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, variants, entrega } from "./mapa";
import { buildCliffs } from "./cliffs";
import { buildMarcos } from "./estrada-marcos";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { ATERRO, BARRANCOS, arvoreSo, CHEGADA, EHALF, ESTRADA_ZONES, EZ, LIMPO, NOVOS_E, bioma, caminho, flores, lajes, leito, leitoZ, mata, noCaminho, terreiro } from "../sim/data/estrada";
import { ILHAS } from "../sim/data/ilhas";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Estrada Velha: monta o desenho do segundo mapa (traçado em sim/data/estrada.ts, construções em estrada-marcos.ts).
// Paleta própria: capim dourado e seco no meio, mata de outono a oeste, terra batida onde a quadrilha mora.
const tmp = new THREE.Vector3();
export function* buildEstrada(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(29), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, EZ, EHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [];

  buildCliffs({ g, mat, block, bare, shade }, BARRANCOS, "#8b8748");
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
  yield* buildMarcos(site);
  yield;
  const casas = montaCasas(site, casasDe(EZ));
  fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
  yield;
  // tudo que é sólido no desenho vira parede; o caminho em si fica sempre livre onde não foi marcado à mão
  varreLuzes(lamps, torches);
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
  entrega(g);
  yield;
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira

  // ------------------------------------------------------------------ plantas
  const low = new Plants({
    seco: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 1.05, 3, "#8a7434", "#ecd894", 3) }),
    seco2: () => ({ wood: null, leaves: standing(CELL.tall, 0.9, 0.8, 3, "#7a6a34", "#d8c884", 5) }),
    trigo: () => ({ wood: null, leaves: standing(CELL.wheat, 0.9, 0.85, 2, "#8a6c30", "#e8d08c", 1) }),
    taboa: () => ({ wood: null, leaves: standing(CELL.cattail, 1.0, 1.25, 3, "#a89a70", "#e8dcb0", 1) }),
    fernGold: () => ({ wood: null, leaves: rosette(3, CELL.fern, "gold", 8, 0.56, 0.5, 1.4) }),
    fernDry: () => ({ wood: null, leaves: rosette(6, CELL.fern, "dry", 8, 0.56, 0.5, 1.3) }),
    bushDry: () => ({ wood: null, leaves: bush(7, "dry", null) }),
    bushRed: () => ({ wood: null, leaves: bush(5, "orange", null) }),
    bushBerry: () => ({ wood: null, leaves: bush(4, "deep", "#e02a2a") }),
    bushLime: () => ({ wood: null, leaves: bush(6, "lime", "#ffe060") }),
  });
  const pick = (l: string[]) => l[Math.floor(rnd() * l.length) % l.length];
  const quieto = (x: number, lz: number, k = 1) => LIMPO.some(([cx, cz, r]) => Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => ESTRADA_ZONES.some((q) => q.spot && Math.hypot(x - q.x, z - q.z) < q.radius * 0.9);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && leito(x, z - EZ) <= 0 && Math.hypot(x - CHEGADA[0], z - CHEGADA[1]) > 5;

  const O = (s: number, p: string) => () => oak(s, p), B = (s: number, p: string) => () => birch(s, p);
  const trees = new Plants({
    oakY1: O(7, "gold"), oakY2: O(8, "gold"), oakO1: O(9, "orange"), oakO2: O(10, "orange"), oakR: O(11, "red"), oakL: O(6, "lime"), oakD: O(12, "dry"),
    birY: B(3, "gold"), birO: B(4, "orange"), pine1: () => pine(1), pine2: () => pine(2), pine3: () => pine(3),
  });
  const deads: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 88000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (EHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (EHALF * 2 + 22)), z = lz + EZ;
    const f = mata(x, z), cacada = spot(x, z);
    if (rnd() > (cacada ? 0 : f < 0.3 ? arvoreSo(x, z) : f * 0.75) || quieto(x, lz) || !clear(x, z, 2)) continue;
    const b = bioma(x, z), q = rnd();
    if (b.waste > 0.35 ? q < 0.7 : q < 0.05) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28)), block(x, z, 0.2 * s), shade(x, z, 1.6, 0.5);
      continue;
    }
    let kind: string;
    if (b.dark > 0.4) kind = q < 0.75 ? pick(["pine1", "pine2", "pine3"]) : pick(["oakR", "oakO1"]);
    else if (b.autumn > 0.4) kind = q < 0.13 ? pick(["pine1", "pine3"]) : q < 0.36 ? pick(["birY", "birO"]) : pick(["oakY1", "oakY2", "oakO1", "oakO2", "oakR", "oakO1"]);
    else kind = q < 0.36 ? "birY" : q < 0.86 ? pick(["oakY1", "oakY2", "oakL", "oakD"]) : pick(["oakO2", "pine2"]);
    const pn = kind.startsWith("pine"), bi = kind.startsWith("bir"), s = pn ? 1.25 + rnd() * 0.6 : bi ? 1.15 + rnd() * 0.45 : 1.2 + rnd() * 0.55;
    if (!grid.free(x, z, 0.36, (pn ? 0.85 : bi ? 0.75 : 1.2) * s)) continue;
    trees.add(kind, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.92 + rnd() * 0.16)));
    block(x, z, 0.36), shade(x, z, (pn ? 1.3 : bi ? 1.0 : 1.7) * s, 0.62), shade(x, z, 1.15, 0.7), bare(x, z, 0.61);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ------------------------------------------------------------------ pedras: encosta, terra ruim e o leito seco
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]), rolled = variants((s) => boulder(s, 2, "#857a6c", "#b8ac9a", null), [6, 9, 12]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 18000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * EHALF * 2.05), lz = Math.round((rnd() - 0.5) * EHALF * 2.05), z = lz + EZ;
    if (rnd() > 0.02 + Math.max(0, slope(x, z) - 0.12) * 2 + mata(x, z) * 0.1 + bioma(x, z).waste * 0.4 || quieto(x, lz) || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.05 ? 2.2 + rnd() * 1.2 : 0.55 + rnd() * 0.35;
    if ((s > 1 && spot(x, z)) || !grid.free(x, z, 0.7 * s, 0.8)) continue;
    rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.75), bare(x, z, 0.7 * s);
  }
  for (let i = 0; i < 27000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * EHALF * 2, lz = leitoZ(x) - 6 + rnd() * 12, k = leito(x, lz), z = lz + EZ;
    if (k <= 0 || noCaminho(x, z, 1) || Math.hypot(x - ATERRO.x, lz - ATERRO.z) < 5) continue;
    const q = rnd();
    if (k < 0.35 && q < 0.09) low.add("taboa", mtx(x, -0.06, z, 0.75 + rnd() * 0.5, rnd() * 6.28));
    else if (q < 0.2) rolled.add(mtx(x, -0.06, z, 0.1 + rnd() ** 2 * 0.3, rnd() * 6.28), rnd());
    else if (q < 0.208) {
      const X = Math.round(x), Z = Math.round(z), s = 0.55 + rnd() * 0.35;
      if (!grid.free(X, Z, 0.5, 1.2)) continue;
      rolled.add(mtx(X, -0.08, Z, s, rnd() * 6.28), rnd()), block(X, Z, 0.42), shade(X, Z, 1.2 * s, 0.7);
    }
  }
  // onde a mata da beirada deixou vão, pedra e moita fecham
  yield;
  cercaViva("estrada", EZ, rnd, (x, z) => grid.free(x, z, 0.27), (x, z, pedra, s) => {
    if (pedra) rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    else low.add(["bushDry", "bushBerry", "bushRed"][Math.floor(rnd() * 3)], mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  yield;
  rocks.build(g, mat), rolled.build(g, mat, true, DRAW.mid);

  // ------------------------------------------------------------------ rasteiras
  const stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [];
  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - EZ, 0.7)) return;
    const b = bioma(x, z), q = rnd(), s = 0.85 + rnd() * 0.6, m = mtx(x, -0.05, z, s, rnd() * 6.28);
    const thick = (kind: string) => {
      const X = Math.round(x), Z = Math.round(z);
      if (spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("seco2", m);
      low.add(kind, mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
    };
    if (b.waste > 0.4) return q < 0.4 ? thick("bushDry") : low.add("seco2", m);
    if (b.autumn > 0.4) {
      if (q < 0.4) low.add("fernGold", m);
      else if (q < 0.62) thick(q < 0.54 ? "bushRed" : "bushBerry");
      else if (q < 0.7) shrooms.push(m);
      else low.add(q < 0.85 ? "fernDry" : "seco", m);
    } else if (q < 0.34) low.add("seco", m);
    else if (q < 0.6) low.add("trigo", m);
    else if (q < 0.82) low.add("seco2", m);
    else thick(q < 0.92 ? "bushDry" : "bushLime");
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d);
    }
    if (rnd() < 0.09) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (!clear(x, z, 1.2) || quieto(x, z - EZ) || !grid.free(x, z, 0.5, 0.4)) continue;
      const st = rnd() < 0.4;
      (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, st ? 0.35 : 0.5), shade(x, z, 1.3, 0.6);
    }
  }
  // touceiras de capim dourado em manchas, pelo campo
  for (let i = 0; i < 17000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * EHALF * 1.98, z = (rnd() - 0.5) * EHALF * 1.98 + EZ;
    if (mata(x, z) > 0.3 || Math.sin(x * 0.13 + 2) * Math.sin(z * 0.11) < -0.1 || !grid.free(x, z, 0.4, 0.3)) continue;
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
    { nearestRoad: caminho, water: (x, z) => ({ depth: 0, bank: noCaminho(x, z, 0.4) ? 0 : Math.min(0.72, leito(x, z - EZ) * 2.2) }), inWheat: nada, forest: mata, plaza: zero, paved: lajes, yard: terreiro, biome: bioma, ao, tons: { grass: tom("#7c8450"), shade: tom("#667044"), dry: tom("#968e60"), forest: tom("#6a5c34"), olive: tom("#94743a"), moss: tom("#5a6438"), waste: tom("#8c7a54") } },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: nada, nearestRoad: caminho, waterAt: (x, z) => ({ inside: noCaminho(x, z, 0.4) ? -99 : -1.25 - (0.32 - leito(x, z - EZ)) * 6 }), forest: mata, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA[0], z: CHEGADA[1] },
    -0.6, 88, // o chão de longe fica mais fundo: não pode furar o leito nem a beira dos barrancos
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, EZ, EHALF, (x, z) => {
    if (noCaminho(x, z, 0.5)) return caminho(x, z).kind === "road" ? [190, 176, 150] : [168, 136, 92];
    if (leito(x, z - EZ) > 0) return [196, 178, 132];
    if (terreiro(x, z) > 0.25) return [138, 112, 78];
    const f = mata(x, z), b = bioma(x, z), a = b.autumn * f;
    return [Math.round(138 - f * 46 + a * 34), Math.round(130 - f * 44 - a * 14), Math.round(66 - f * 24)];
  });
  const ponto = (x: number, lz: number, r: number, c: string) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(x + EHALF, lz + EHALF, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const I = ILHAS.estrada, la = (x: number, z: number): [number, number] => { const [X, Z] = I.leva(x, z); return [X + EHALF, Z + EHALF]; };
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#6a4a2e";
  ctx.beginPath();
  ctx.ellipse(...la(2, 97), 32, 21, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#8a8276";
  ctx.strokeRect(...la(-102, -122), 36, 22);
  ctx.lineWidth = 3;
  ctx.setLineDash([5, 2]);
  ctx.beginPath();
  ctx.moveTo(...la(60, 34));
  ctx.lineTo(...la(112, 58));
  ctx.stroke();
  ctx.setLineDash([]);
  for (const [x, z, r, c] of [[80, 97, 4, "#6a4a34"], [-108, 51, 3.4, "#3a343c"], [58, -8, 2, "#b0603e"], [64, -10, 2, "#b0603e"], [72, -9, 2, "#b0603e"], [101, -68, 2.4, "#e8d8a8"], [45, -87, 3, "#8a2f2a"]] as const) ponto(...I.leva(x, z), r, c);
  for (const [x, z] of Object.values(NOVOS_E)) ponto(x, z, 2.6, "#7a6a54");

  abre();
  pintaCasas(ctx, casas, -EHALF, EZ - EHALF);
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
