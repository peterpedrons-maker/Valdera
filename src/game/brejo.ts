import { naRua, varreLuzes } from "./ruas";
import { fora } from "../sim/data/contornos";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import { lilyGeo, logGeo, rng, tom } from "./props";
import { CELL, boulder, bush, deadTree, floraAtlas, mangue, rosette, standing } from "./flora";
import { DRAW, PINCEL, Plants, Solo, cercaViva, corta, desenhaMini, instanced, mtx, novaLista, daPlaca, soltaTudo, entrega } from "./mapa";
import { buildMarcosBrejo, nivela } from "./brejo-marcos";
import { nevoa } from "./baixada";
import { flameMesh } from "./flame";
import { solidTiles } from "./solid";
import { fechaCasas, montaCasas, pintaCasas, reservaChao } from "./casas";
import { aguaMat, aguaParada } from "./water";
import type { Site } from "./village";
import { casaEm, casasDe } from "../sim/data/casas";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { terrainH } from "../sim/terrain";
import { BREJO_ZONES, CHEGADA_F, FHALF, FZ, LIMPO_F, NIVEL, NOVOS_F, BEIRA, agua, aguaVista, umido, bioma, caminho, flores, fundo, mata, noCaminho, tabua, terreiro } from "../sim/data/brejo";
import { ILHAS } from "../sim/data/ilhas";
import { passagem } from "../sim/data/passagens";
import type { Torch, WorldBuild } from "./world";

// Brejo Fundo: monta o desenho do sexto mapa (traçado em sim/data/brejo.ts, construções em brejo-marcos.ts).
// Paleta própria: verde de arroz bravo, lodo claro e água parada cor de chá; a cor viva fica pro pano, pro telhado e pra vitória-régia.
const tmp = new THREE.Vector3();

export function* buildBrejo(scene: THREE.Object3D): Generator<void, WorldBuild> {
  const rnd = rng(131), g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid(), block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const mat = animeMaterial({ vertexColors: true }), lista = novaLista();
  const solo = new Solo(0, FZ, FHALF), { shade, ao, bare } = solo;
  const torches: Torch[] = [], solids: Obstacle[] = [], lamps: [number, number, number][] = [], smokes: [number, number, number][] = [], spinners: WorldBuild["spinners"] = [];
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
  // ------------------------------------------------------------------ água: uma lâmina só, em blocos
  const amat = aguaMat([0.2, 0.27, 0.15], [0.09, 0.17, 0.12], [0.03, 0.09, 0.08], 0.5, 0.4);
  for (const m of aguaParada(FZ, FHALF + 14, NIVEL, aguaVista, 2.4, amat)) {
    const s = m.geometry.boundingSphere!;
    g.add(m), lista.push({ mesh: m, x: s.center.x, z: s.center.z, r: DRAW.big + s.radius });
  }
  yield* buildMarcosBrejo(site, spinners);
  yield;
  const casas = montaCasas(site, casasDe(FZ));
  fechaCasas(casas, solidTiles, (x, z) => block(x, z, 0.45));
  varreLuzes(lamps, torches);
  for (const [x, z] of solidTiles(g)) if (!passagem(x, z) && !casaEm(x, z) && grid.free(x, z, 0.27)) block(x, z, 0.45);
  entrega(g);
  yield;
  const abre = reservaChao(casas, grid); // nada nasce dentro de casa nem na soleira

  // ------------------------------------------------------------------ plantas
  const quieto = (x: number, lz: number, k = 1) => LIMPO_F.some(([cx, cz, r]) => Math.hypot(x - cx, lz - cz) < r * k);
  const spot = (x: number, z: number) => BREJO_ZONES.some((q) => q.spot && Math.hypot(x - q.x, z - q.z) < q.radius * 0.62);
  const clear = (x: number, z: number, pad: number) => !noCaminho(x, z, pad) && terreiro(x, z) < 0.12 && Math.hypot(x - CHEGADA_F[0], z - CHEGADA_F[1]) > 5;
  const low = new Plants({
    taboa: () => ({ wood: null, leaves: standing(CELL.tall, 0.8, 1.15, 4, "#4a5a30", "#a4a860", 5) }),
    taboa2: () => ({ wood: null, leaves: standing(CELL.tall, 0.7, 0.85, 3, "#3e5a34", "#8aa45c", 8) }),
    fern: () => ({ wood: null, leaves: rosette(6, CELL.fern, "brejo", 8, 0.6, 0.55, 1.3) }),
    moita: () => ({ wood: null, leaves: bush(7, "brejo", null) }),
    moita2: () => ({ wood: null, leaves: bush(4, "brejoSeco", "#d8c06a") }),
  });
  const trees = new Plants({ m1: () => mangue(3, "brejo"), m2: () => mangue(5, "brejoSeco"), m3: () => mangue(8, "brejo") });
  const deads: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], lirios: THREE.Matrix4[][] = [[], [], []], pedras: THREE.Matrix4[] = [], treeAt: { x: number; z: number; s: number }[] = [];
  for (let i = 0; i < 80000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * (FHALF * 2 + 22)), lz = Math.round((rnd() - 0.5) * (FHALF * 2 + 22)), z = lz + FZ, f = mata(x, z), a = agua(x, z);
    if (rnd() > f * 0.5 || quieto(x, lz, 0.75) || spot(x, z) || a > BEIRA || !clear(x, z, 1.9)) continue;
    const seca = rnd() < 0.1, s = seca ? 1.2 + rnd() * 0.7 : 0.95 + rnd() * rnd() * 0.55 + rnd() * 0.12;
    if (!grid.free(x, z, 0.5, 1.7 * s)) continue;
    const m = mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.95 + rnd() * 0.2));
    seca ? deads.push(m) : trees.add(`m${1 + Math.floor(rnd() * 3)}`, m);
    block(x, z, 0.4), shade(x, z, 1.8 * s, 0.5), bare(x, z, 0.8);
    treeAt.push({ x, z, s });
  }
  yield;
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  for (let k = 0; k < 3; k++) { const l = deads.filter((_, i) => i % 3 === k); if (l.length) g.add(instanced(deadTree(k + 1), mat, l)); }

  // taboa: em touceira no charco e na beira da água. É o que desenha a margem de longe
  for (let i = 0; i < 42000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * FHALF * 1.92, lz = (rnd() - 0.5) * FHALF * 1.92, z = lz + FZ, a = agua(x, z);
    if (umido(x, z) < 1.1 || a > BEIRA + 1 || (a < -1.6 && rnd() < 0.7) || !clear(x, z, 1.3) || quieto(x, lz, 0.55) || Math.sin(x * 0.27 + 1) * Math.sin(lz * 0.23 + x * 0.06) < 0.12) continue;
    for (let k = 0, n = 2 + Math.floor(rnd() * 3); k < n; k++) {
      const X = x + (rnd() - 0.5) * 1.7, Z = z + (rnd() - 0.5) * 1.4;
      if (clear(X, Z, 1.1)) low.add(rnd() < 0.6 ? "taboa" : "taboa2", mtx(X, -0.05, Z, 0.75 + rnd() * 0.5, rnd() * 6.28));
    }
  }
  // vitória-régia: no fundo parado, em roda, boiando na altura da água
  for (let i = 0; i < 6000; i++) {
    if (i % 4000 === 0) yield;
    const x = (rnd() - 0.5) * FHALF * 1.8, lz = (rnd() - 0.5) * FHALF * 1.8, z = lz + FZ;
    if (agua(x, z) < BEIRA + 0.6 || Math.sin(x * 0.19 + 4) * Math.sin(lz * 0.21) < 0.25) continue;
    for (let k = 0; k < 3; k++) {
      const X = x + (rnd() - 0.5) * 2.6, Z = z + (rnd() - 0.5) * 2.2;
      if (agua(X, Z) > 0.7) lirios[Math.floor(rnd() * 3)].push(mtx(X, NIVEL + 0.02 - nivela(X, Z), Z, 1.1 + rnd() * 1.1, rnd() * 6.28));
    }
  }
  lirios.forEach((l, i) => {
    if (!l.length) return;
    // a folha puxada pro oliva: no brejo o verde vivo briga com o que importa
    const q = lilyGeo(i + 2), c = q.attributes.color;
    for (let k = 0; k < c.count; k++) if (c.getY(k) > c.getX(k) * 1.15) c.setXYZ(k, c.getY(k) * 0.42, c.getY(k) * 0.55, c.getZ(k) * 0.7);
    g.add(instanced(q, mat, l, false, DRAW.mid));
  });

  // pedra só da encosta
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 22000; i++) {
    if (i % 4000 === 0) yield;
    const x = Math.round((rnd() - 0.5) * FHALF * 2.05), lz = Math.round((rnd() - 0.5) * FHALF * 2.05), z = lz + FZ;
    if (fora("brejo", x, lz) < -4 || rnd() > slope(x, z) * 1.6 || agua(x, z) > -1 || !clear(x, z, 1.5) || !grid.free(x, z, 0.7, 0.8)) continue;
    const s = 0.5 + rnd() * 0.9;
    pedras.push(mtx(x, -0.08, z, s, rnd() * 6.28)), block(x, z, Math.max(0.35, 0.68 * s)), shade(x, z, 1.5 * s, 0.7);
  }
  yield;
  cercaViva("brejo", FZ, rnd, (x, z) => grid.free(x, z, 0.27) && agua(x, z) <= BEIRA, (x, z, pedra, s) => {
    if (pedra) pedras.push(mtx(x, -0.08, z, s, rnd() * 6.28));
    else low.add(rnd() < 0.7 ? "moita" : "moita2", mtx(x, -0.05, z, s * 1.05, rnd() * 6.28));
    block(x, z, 0.45), shade(x, z, 1.3 * s, 0.65), bare(x, z, 0.6);
  });
  if (pedras.length) g.add(instanced(boulder(6, 2, "#5c5e52", "#8e907c", "#66783e", 0.75), mat, pedras));

  const under = (x: number, z: number) => {
    if (!clear(x, z, 0.9) || quieto(x, z - FZ, 0.6) || agua(x, z) > -0.4) return;
    const q = rnd(), s = 0.8 + rnd() * 0.5, X = Math.round(x), Z = Math.round(z);
    if (q < 0.6 || spot(X, Z) || !clear(X, Z, 1.2) || !grid.free(X, Z, 0.4, 0.15)) return low.add("fern", mtx(x, -0.05, z, s, rnd() * 6.28));
    low.add(q < 0.85 ? "moita" : "moita2", mtx(X, -0.05, Z, s, rnd() * 6.28)), block(X, Z, 0.4), shade(X, Z, 1.1 * s, 0.6), bare(X, Z, 0.5 * s);
  };
  yield;
  for (const t of treeAt) {
    for (let k = 0, n = Math.floor(rnd() * 2.8); k < n; k++) { const a = rnd() * 6.28, d = 1 + rnd() * 1.9; under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d); }
    if (rnd() > 0.06) continue;
    const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
    if (!clear(x, z, 1.4) || quieto(x, z - FZ) || fundo(x, z) || !grid.free(x, z, 0.5, 0.4)) continue;
    logs.push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28)), block(x, z, 0.5), shade(x, z, 1.3, 0.5);
  }
  if (logs.length) g.add(instanced(logGeo(2), mat, logs, true, DRAW.mid));
  yield;
  low.build(g, mat, leafMat, false, DRAW.mid);
  // bafo da água: ralo de dia, só em cima do fundo
  const nev = nevoa(g, rnd, FHALF, FZ, (x, lz) => (Math.hypot(x - 174, lz + 240) < 30 || Math.hypot(x - 300, lz - 134) < 30 ? -1 : agua(x, lz + FZ) > BEIRA ? 0.2 + Math.max(0, lz) / 900 : -0.4), "#c8ceb0");

  // ------------------------------------------------------------------ chão, grama e minimapa
  const zero = () => 0, nada = () => false;
  yield;
  const { ground, grass } = yield* solo.fecha(
    g,
    {
      nearestRoad: caminho, water: (x, z) => { const a = aguaVista(x, z); const u = umido(x, z); return a > 0 ? { depth: Math.min(1, 0.35 + a / 6), bank: 1 } : { depth: 0, bank: Math.max(0, Math.min(1, u / 1.6)) * (0.62 + 0.38 * Math.max(0, 1 + a / 1.2)) }; },
      inWheat: nada, forest: (x, z) => mata(x, z) * 0.6, plaza: zero, paved: zero, yard: terreiro, biome: bioma, ao, folha: 0.25, lodo: tom("#4c4a36"),
      tons: { grass: tom("#6c7c4a"), shade: tom("#596c42"), dry: tom("#948c5a"), forest: tom("#4c6238"), olive: tom("#7a7844"), moss: tom("#54703c"), lush: tom("#5e7a48"), waste: tom("#6e6a4c") },
    },
    { limit: (x, z) => !!casaEm(Math.round(x), Math.round(z)), field: nada, nearestRoad: caminho, waterAt: (x, z) => ({ inside: aguaVista(x, z) + 0.7 }), forest: (x, z) => mata(x, z) * 0.5, biome: bioma, plaza: zero, yard: terreiro, flowersAt: flores },
    { x: CHEGADA_F[0], z: CHEGADA_F[1] },
    -0.6, 88,
  );
  const { canvas: minimap, ctx } = yield* desenhaMini(0, FZ, FHALF, (x, z) => {
    if (tabua(x, z)) return [168, 132, 88];
    if (noCaminho(x, z, 0.4)) return caminho(x, z).kind === "road" ? [176, 156, 112] : [150, 130, 92];
    const a = agua(x, z);
    if (a > 0) return [48, 78, 74];
    if (umido(x, z) > 0.6) return [104, 104, 74];
    if (terreiro(x, z) > 0.25) return [138, 122, 86];
    const f = mata(x, z), w = bioma(x, z);
    return [Math.round(112 - f * 44 + w.dry * 40), Math.round(130 - f * 38 + w.dry * 12), Math.round(74 - f * 24)];
  });
  const I = ILHAS.brejo, casa = (x: number, lz: number, w: number, d: number, c = "#6a4e34") => { const [X, Z] = I.leva(x, lz); ctx.fillStyle = c; ctx.fillRect(X - w / 2 + FHALF, Z - d / 2 + FHALF, w, d); };
  for (const [x, lz, w, d] of [[-56, 8, 6, 4], [-38, 26, 6, 5], [-56, 26, 5, 4], [-34, 9, 5, 4], [96, 6, 7, 5], [48, 24, 8, 5]]) casa(x, lz, w, d);
  casa(44, 99, 10, 8, "#7a5a3c"), casa(2, 112, 9, 2, "#8a857a");
  for (const [x, z, r, c] of [[44, -30, 8, "#a8a08c"], [62, 72, 3, "#8a3a34"]] as const) (ctx.fillStyle = c), ctx.beginPath(), ctx.arc(I.leva(x, z)[0] + FHALF, I.leva(x, z)[1] + FHALF, r, 0, 7), ctx.fill();
  for (const [k, [x, z]] of Object.entries(NOVOS_F)) if (k !== "tabuado") (ctx.fillStyle = "#8a7450"), ctx.beginPath(), ctx.arc(x + FHALF, z + FHALF, 2.6, 0, 7), ctx.fill();

  abre();
  pintaCasas(ctx, casas, -FHALF, FZ - FHALF);
  let t = 0, tick = 0, drawK = 1;
  return {
    casas, torches, grid, solids, spinners, mist: [], lamps, smokes, minimap, fundo,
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
      amat.uniforms.uTime.value = t;
      grass.update(tmp.copy(focus).lerp(player, 0.35), player);
      ground.update(focus.x, focus.z, t < 3 && !PINCEL.voo ? 40 : PINCEL.ms, 40);
    },
  };
}
