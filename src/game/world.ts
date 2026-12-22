import * as THREE from "three";
import { PIXEL_TEXTURES, animeMaterial, applyTexFilter } from "./materials";
import {
  type GroundFns, boatGeo, lampPostGeo, lilyGeo, logGeo, merge, mushroomGeo, paintGround,
  piece, rng, scarecrowGeo, shrineGeo, stumpGeo, texturedBox,
} from "./props";
import { CELL, type Plant, birch, boulder, bush, deadTree, floraAtlas, oak, pine, rockCluster, rosette, standing, willow } from "./flora";
import { MAP_R, buildGrass, grassData } from "./grass";
import { terrainH } from "../sim/terrain";
import { ObstacleGrid, type Obstacle } from "../sim/collision";
import { buildWater } from "./water";
import { buildVillage } from "./village";
import { DETAIL, stoneBlockTexture } from "./detail";
import {
  BRIDGE, CAMP, FARM, LAKE, LANDMARKS, MAP_HALF, MILL, NORTH_EXIT, PLAYER_START as START, SPAWN_ZONES, STONES, WALL_Z, WHEAT_FIELDS,
  PIER, SHALLOW, biome, forest, lakeR, inWheat, nearestRoad, onPier, onRoad, plaza, roadX, water, waterAt,
} from "../sim/data/vale";

// Vale do Trigal: 320 × 320 m (traçado em sim/data/vale.ts). Aqui só se constrói o desenho.

export { SPAWN_ZONES, type Obstacle };
export const WORLD_HALF = MAP_HALF;
export const PLAYER_START = new THREE.Vector3(START.x, 0, START.z);

export interface Torch {
  power: number;
  light: THREE.PointLight;
  flame: THREE.Mesh;
  pos: THREE.Vector3;
  seed: number;
}

const tmpF = new THREE.Vector3();
// lugares sem árvore (construções e marcos): x, z, raio
const LM = LANDMARKS;
const QUIET: [number, number, number][] = [
  [STONES.x, STONES.z, 14], [STONES.x + 17, STONES.z - 9, 6], [CAMP.x, CAMP.z, 12], [FARM.x, FARM.z, 19], [MILL.x, MILL.z, 8],
  [LM.pen[0], LM.pen[1], 13], [LM.oak[0], LM.oak[1], 15], [LM.hut[0], LM.hut[1], 9], [LM.fall[0], LM.fall[1], 13], [LM.tower[0], LM.tower[1], 9],
  [LM.bearCave[0], LM.bearCave[1], 10], [LM.wolfDen[0], LM.wolfDen[1], 8], [LM.statue[0], LM.statue[1], 9], [0, 146, 21],
];
// ------------------------------------------------------------------ helpers
// Instâncias divididas em blocos: cada bloco tem a própria esfera envolvente, então o que está
// fora da câmera (e da sombra) nem é desenhado.
const CHUNK = 32;
// distância de desenho por bloco de instâncias (a câmera livre vê longe): árvore e pedra vão
// longe, tufo de grama e flor só perto. A neblina esconde o corte.
const CULL: { mesh: THREE.Object3D; x: number; z: number; r: number }[] = [];
export const DRAW = { big: 190, mid: 100, small: 55 };
function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], shadow = true, cullR = DRAW.big, chunk = CHUNK) {
  const group = new THREE.Group();
  const cells = new Map<string, THREE.Matrix4[]>();
  const v = new THREE.Vector3();
  for (const m of mats) {
    v.setFromMatrixPosition(m);
    const k = `${Math.floor(v.x / chunk)},${Math.floor(v.z / chunk)}`;
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(m);
  }
  for (const list of cells.values()) {
    const m = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((x, i) => m.setMatrixAt(i, x));
    m.computeBoundingSphere();
    m.castShadow = shadow;
    m.receiveShadow = true;
    group.add(m);
    m.boundingSphere!.radius += 18; // folga pro relevo (a esfera é calculada no plano)
    const c = m.boundingSphere!.center;
    CULL.push({ mesh: m, x: c.x, z: c.z, r: cullR + m.boundingSphere!.radius });
  }
  return group;
}
const mtx = (x: number, y: number, z: number, s: number, ry: number, sy = s) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy, s));

function variants(make: (seed: number) => THREE.BufferGeometry, seeds: number[]) {
  const geos = seeds.map(make);
  const lists: THREE.Matrix4[][] = seeds.map(() => []);
  return {
    add: (m: THREE.Matrix4, r: number) => lists[Math.floor(r * geos.length) % geos.length].push(m),
    build: (g: THREE.Group, mat: THREE.Material, shadow = true, cullR = DRAW.big) => geos.forEach((geo, i) => lists[i].length && g.add(instanced(geo, mat, lists[i], shadow, cullR))),
  };
}

// plantas: tronco/galhos (material normal) + cartões de folha (alpha test), as duas malhas
// instanciadas com as mesmas matrizes. Só monta os modelos das espécies que foram usadas.
class Plants {
  private lists = new Map<string, THREE.Matrix4[]>();
  constructor(private make: Record<string, () => Plant>) {}
  add(kind: string, m: THREE.Matrix4) {
    (this.lists.get(kind) ?? this.lists.set(kind, []).get(kind)!).push(m);
  }
  build(g: THREE.Group, mat: THREE.Material, leafMat: THREE.Material, shadow: boolean, cullR: number, chunk = CHUNK) {
    for (const [k, list] of this.lists) {
      const geo = this.make[k]();
      if (geo.wood) g.add(instanced(geo.wood, mat, list, shadow, cullR, chunk));
      g.add(instanced(geo.leaves, leafMat, list, shadow, cullR, chunk));
    }
  }
}

const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0, shadow = true) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.rotation.y = ry;
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
};

// ------------------------------------------------------------------ chão em blocos
// Cada bloco de 32 m tem a própria textura pintada pixel a pixel; os blocos perto da câmera são
// pintados aos poucos (alguns milissegundos por quadro) e os longe são descartados.
const GCH = 32;
const GN = 512;
interface GroundChunk {
  ix: number;
  iz: number;
  canvas: HTMLCanvasElement;
  img: ImageData;
  row: number;
  mesh: THREE.Mesh | null;
}
class GroundChunks {
  private chunks = new Map<string, GroundChunk>();
  // malha subdividida (1 m) pra acompanhar o relevo
  private plane = new THREE.PlaneGeometry(GCH, GCH, 32, 32).rotateX(-Math.PI / 2);
  constructor(private group: THREE.Group, private fns: GroundFns) {}

  private paint(c: GroundChunk, rows: number) {
    const r1 = Math.min(GN, c.row + rows);
    paintGround(c.img.data, GN, c.ix * GCH, c.iz * GCH, GCH, c.row, r1, this.fns);
    c.row = r1;
    if (c.row >= GN) {
      c.canvas.getContext("2d")!.putImageData(c.img, 0, 0);
      const t = new THREE.CanvasTexture(c.canvas);
      t.magFilter = t.minFilter = THREE.NearestFilter;
      t.generateMipmaps = false;
      t.colorSpace = THREE.SRGBColorSpace;
      applyTexFilter(t);
      PIXEL_TEXTURES.add(t);
      const mat = animeMaterial({ vertexColors: false, ground: true });
      mat.map = t;
      const m = new THREE.Mesh(this.plane, mat);
      m.position.set(c.ix * GCH + GCH / 2, -0.05, c.iz * GCH + GCH / 2);
      m.receiveShadow = true;
      m.frustumCulled = false; // a caixa não conhece o relevo
      this.group.add(m);
      c.mesh = m;
    }
  }

  // pinta o que falta em volta de (fx, fz) gastando no máximo `budgetMs`
  update(fx: number, fz: number, budgetMs: number, radius = 64) {
    const t0 = performance.now();
    const i0 = Math.floor((fx - radius) / GCH), i1 = Math.floor((fx + radius) / GCH);
    const j0 = Math.floor((fz - radius) / GCH), j1 = Math.floor((fz + radius) / GCH);
    const want: [number, number, number][] = [];
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        if (Math.abs(i * GCH + GCH / 2) > MAP_HALF + 40 || Math.abs(j * GCH + GCH / 2) > MAP_HALF + 40) continue;
        want.push([i, j, Math.hypot(i * GCH + GCH / 2 - fx, j * GCH + GCH / 2 - fz)]);
      }
    want.sort((a, b) => a[2] - b[2]);
    for (const [i, j] of want) {
      const k = `${i},${j}`;
      let c = this.chunks.get(k);
      if (!c) {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = GN;
        c = { ix: i, iz: j, canvas, img: canvas.getContext("2d")!.createImageData(GN, GN), row: 0, mesh: null };
        this.chunks.set(k, c);
      }
      while (!c.mesh) {
        this.paint(c, 40);
        if (performance.now() - t0 > budgetMs) return;
      }
    }
    // descarta blocos bem longe
    for (const [k, c] of this.chunks) {
      if (Math.hypot(c.ix * GCH + GCH / 2 - fx, c.iz * GCH + GCH / 2 - fz) > radius + 56) {
        if (c.mesh) {
          this.group.remove(c.mesh);
          const m = c.mesh.material as THREE.MeshToonMaterial;
          if (m.map) PIXEL_TEXTURES.delete(m.map);
          m.map?.dispose();
          m.dispose();
        }
        this.chunks.delete(k);
      }
    }
  }
}

// ------------------------------------------------------------------ construção do mundo
export interface WorldBuild {
  torches: Torch[];
  grid: ObstacleGrid;
  solids: Obstacle[]; // construções e marcos grandes (a câmera não entra neles)
  spinners: { obj: THREE.Object3D; speed: number }[];
  mist: [number, number, number][];
  setQuality(grassK: number, drawK: number): void;
  minimap: HTMLCanvasElement;
  update(dt: number, focus: THREE.Vector3, cam: THREE.Vector3, player: THREE.Vector3): void;
}

export function buildWorld(scene: THREE.Scene): WorldBuild {
  const rnd = rng(11);
  const g = new THREE.Group();
  scene.add(g);
  const grid = new ObstacleGrid();
  const block = (x: number, z: number, r: number) => grid.add({ x, z, r });
  const spinners: WorldBuild["spinners"] = [];
  const torches: Torch[] = [];
  const mat = animeMaterial({ vertexColors: true });

  // ---- mapas auxiliares: sombra de contato (0,5 m) e chão sem grama (1 m)
  const AN = MAP_R * 4;
  const aoMap = new Float32Array(AN * AN);
  const shade = (x: number, z: number, r: number, k: number) => {
    const i0 = Math.max(0, Math.floor((x - r + MAP_R) * 2)), i1 = Math.min(AN - 1, Math.ceil((x + r + MAP_R) * 2));
    const j0 = Math.max(0, Math.floor((z - r + MAP_R) * 2)), j1 = Math.min(AN - 1, Math.ceil((z + r + MAP_R) * 2));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i / 2 - MAP_R - x, j / 2 - MAP_R - z) / r;
        if (d < 1) aoMap[j * AN + i] = 1 - (1 - aoMap[j * AN + i]) * (1 - k * (1 - d) * (1 - d * 0.4));
      }
  };
  const ao = (x: number, z: number) => {
    const fx = Math.max(0, Math.min(AN - 1.001, (x + MAP_R) * 2)), fz = Math.max(0, Math.min(AN - 1.001, (z + MAP_R) * 2));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * AN + i;
    return (aoMap[o] * (1 - u) + aoMap[o + 1] * u) * (1 - v) + (aoMap[o + AN] * (1 - u) + aoMap[o + AN + 1] * u) * v;
  };
  const bareSpots: [number, number, number][] = [];
  const bare = (x: number, z: number, r: number) => bareSpots.push([x, z, r]);

  // ---- água: rio com correnteza e lago parado (shader próprio). Quem bloqueia a água funda é
  // sim/data/vale.ts (pushFromDeepWater); o raso dá pra pisar.
  const waterMesh = buildWater();
  g.add(waterMesh.mesh);

  // ---- ponte de madeira sobre o Rio Manso
  {
    const parts: THREE.BufferGeometry[] = [];
    const L = BRIDGE.halfLen, W = BRIDGE.halfW + 0.2;
    for (let t = -L; t <= L; t += 0.42)
      parts.push(piece(new THREE.BoxGeometry(W * 2, 0.12, 0.38), "#7a5634", { p: [0, 0.03 + (1 - (t / L) ** 2) * 0.25, t], top: "#94704a", seed: Math.round(t * 10) + 50, vary: 0.14 }));
    for (const sx of [-1, 1]) {
      for (let t = -L; t <= L + 0.01; t += L / 3) parts.push(piece(new THREE.BoxGeometry(0.16, 1.1, 0.16), "#5e4129", { p: [sx * W, 0.5 + (1 - (t / L) ** 2) * 0.25, t], top: "#7a5636" }));
      parts.push(piece(new THREE.BoxGeometry(0.1, 0.1, L * 2), "#6a4a2e", { p: [sx * W, 1.13, 0], top: "#8a6440" }));
    }
    g.add(mesh(merge(parts), mat, BRIDGE.x, 0, BRIDGE.z, BRIDGE.ang));
    // os corrimãos seguram quem anda na ponte (senão dava pra pular de lado no rio)
    const ca = Math.cos(BRIDGE.ang), sa = Math.sin(BRIDGE.ang);
    for (const sx of [-1, 1])
      for (let t = -L + 0.3; t <= L - 0.3; t += 0.45) block(BRIDGE.x + ca * sx * (W + 0.15) + sa * t, BRIDGE.z - sa * sx * (W + 0.15) + ca * t, 0.18);
  }

  // ---- muralha de Tresvias (sul): pedra com ameias, torres redondas com telhado e o portão
  // pedra em fiadas pintada (resolução alta) + rachaduras de detalhe por cima
  const stoneMat = animeMaterial({ vertexColors: false, detail: DETAIL.stone });
  stoneMat.map = stoneBlockTexture();
  {
    // muralha e torres mais altas (escala oldschool): só cresce pra cima, a base continua igual
    const wallG = new THREE.Group();
    wallG.scale.set(1, 1.75, 1);
    g.add(wallG);
    const wallParts: THREE.BufferGeometry[] = [];
    const wallH = 3.6, wallD = 1.7, far = MAP_HALF + 14;
    for (const sx of [-1, 1]) {
      const x0 = sx * 3.2, x1 = sx * far;
      wallParts.push(texturedBox(Math.abs(x1 - x0), wallH, wallD, new THREE.Vector3((x0 + x1) / 2, wallH / 2 - 0.05, WALL_Z), 2));
      for (let x = Math.min(x0, x1) + 0.4; x < Math.max(x0, x1) - 0.3; x += 1.0)
        for (const dz of [-wallD / 2 + 0.2, wallD / 2 - 0.2]) wallParts.push(texturedBox(0.55, 0.55, 0.4, new THREE.Vector3(x, wallH + 0.22, WALL_Z + dz), 2));
    }
    for (let x = -2.8; x <= 2.9; x += 1.0) wallParts.push(texturedBox(0.55, 0.55, 0.4, new THREE.Vector3(x, wallH + 0.3, WALL_Z - wallD / 2 - 0.1), 2));
    const wallMesh = new THREE.Mesh(merge(wallParts), stoneMat);
    wallMesh.castShadow = true;
    wallMesh.receiveShadow = true;
    wallG.add(wallMesh);

    const towerMat = animeMaterial({ vertexColors: false, detail: DETAIL.stone });
    towerMat.map = stoneBlockTexture().clone();
    towerMat.map.repeat.set(2.5, 1.6);
    towerMat.map.needsUpdate = true;
    const roofParts: THREE.BufferGeometry[] = [];
    const towerGeo = new THREE.CylinderGeometry(1.6, 1.75, 6.4, 12);
    for (const tx of [-4.6, 4.6, -48, 48, -96, 96, -144, 144]) {
      wallG.add(mesh(towerGeo, towerMat, tx, 3.15, WALL_Z));
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        roofParts.push(piece(new THREE.BoxGeometry(0.5, 0.5, 0.4), "#8a8694", { p: [tx + Math.cos(a) * 1.5, 6.55, WALL_Z + Math.sin(a) * 1.5], r: [0, -a, 0], top: "#a29eac" }));
      }
      roofParts.push(piece(new THREE.ConeGeometry(2.0, 2.6, 12), "#3e4a6e", { tex: DETAIL.shingle, p: [tx, 8.0, WALL_Z], top: "#5a6a96", vary: 0.1 }));
      roofParts.push(piece(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), "#3a2a20", { p: [tx, 9.6, WALL_Z] }));
      roofParts.push(piece(new THREE.BoxGeometry(0.6, 0.35, 0.03), "#2f5fd0", { p: [tx + 0.3, 9.95, WALL_Z] }));
      for (const side of [1, -1]) {
        const bz = WALL_Z + side * 1.75;
        roofParts.push(piece(new THREE.BoxGeometry(1.1, 2.2, 0.06), "#2a52b8", { p: [tx, 3.6, bz], top: "#3a6ad8" }));
        roofParts.push(piece(new THREE.BoxGeometry(1.1, 0.12, 0.08), "#e0b23e", { p: [tx, 4.72, bz + side * 0.02] }));
        roofParts.push(piece(new THREE.OctahedronGeometry(0.28, 0), "#f0c84a", { p: [tx, 3.8, bz + side * 0.05], s: [1, 1, 0.3] }));
        roofParts.push(piece(new THREE.ConeGeometry(0.55, 0.5, 4), "#2a52b8", { p: [tx, 2.25, bz], r: [Math.PI, Math.PI / 4, 0], s: [1, 1, 0.12] }));
      }
      block(tx, WALL_Z, 1.8);
    }
    const roofMesh = new THREE.Mesh(merge(roofParts), mat);
    roofMesh.castShadow = true;
    wallG.add(roofMesh);
    const flameGeo = new THREE.OctahedronGeometry(0.14, 0);
    const brazier = merge([
      piece(new THREE.CylinderGeometry(0.07, 0.1, 1.5, 6), "#4a3422", { p: [0, 0.75, 0], top: "#6a4a30" }),
      piece(new THREE.CylinderGeometry(0.26, 0.14, 0.22, 8), "#3e3e48", { p: [0, 1.55, 0], top: "#6a6a78" }),
      piece(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8), "#ff8a2a", { p: [0, 1.64, 0] }),
    ]);
    for (const sx of [-1, 1]) {
      g.add(mesh(brazier, mat, sx * 2.4, -0.05, WALL_Z - 1.7));
      const flame = new THREE.Mesh(flameGeo, new THREE.MeshBasicMaterial({ color: "#ffcf5a" }));
      flame.scale.set(1, 1.6, 1);
      flame.position.set(sx * 2.4, 1.85, WALL_Z - 1.7);
      g.add(flame);
      const light = new THREE.PointLight("#ffb860", 8, 7, 1.6);
      light.position.copy(flame.position).add(new THREE.Vector3(0, 0.2, 0));
      g.add(light);
      torches.push({ power: 8, light, flame, pos: flame.position.clone(), seed: sx * 3.1 });
    }
  }

  // ---- placas nas encruzilhadas
  const signGeo = merge([
    piece(new THREE.BoxGeometry(0.14, 1.6, 0.14), "#5e4129", { p: [0, 0.8, 0], top: "#7a5636" }),
    piece(new THREE.BoxGeometry(1.2, 0.34, 0.07), "#9a7048", { p: [0.35, 1.4, 0], top: "#b08458" }),
    piece(new THREE.ConeGeometry(0.2, 0.25, 3), "#9a7048", { p: [1.05, 1.4, 0], r: [0, 0, -Math.PI / 2], s: [1, 1, 0.35] }),
    piece(new THREE.BoxGeometry(1.1, 0.3, 0.07), "#8a6440", { p: [-0.3, 1.0, 0.02], top: "#a07850" }),
    piece(new THREE.ConeGeometry(0.18, 0.22, 3), "#8a6440", { p: [-0.95, 1.0, 0.02], r: [0, 0, Math.PI / 2], s: [1, 1, 0.35] }),
  ]);
  const sign = (x: number, z: number, ry: number) => {
    g.add(mesh(signGeo, mat, x, -0.05, z, ry));
    block(x, z, 0.25);
  };
  sign(roadX(138) + 2.6, 138, 0.5);
  sign(roadX(96) + 2.6, 99, -0.3);
  sign(roadX(64) - 2.6, 61, 2.6);
  sign(BRIDGE.x + 3, BRIDGE.z + BRIDGE.halfLen + 1.5, 0.2);
  sign(NORTH_EXIT.x + 3, NORTH_EXIT.z + 6, 0.4);

  // ---- Sítio do Moleiro: casa, moinho, poço, feno e espantalhos
  {
    // moinho
    const mill = new THREE.Group();
    const pm = animeMaterial({ vertexColors: false, color: "#e2d8c2", detail: DETAIL.plaster });
    mill.add(mesh(new THREE.CylinderGeometry(1.25, 1.75, 5.6, 8), pm, 0, 2.8, 0));
    mill.add(
      mesh(
        merge([
          piece(new THREE.CylinderGeometry(1.8, 1.85, 0.35, 8), "#7a7480", { p: [0, 0.17, 0], top: "#8e8896" }),
          piece(new THREE.CylinderGeometry(1.32, 1.32, 0.18, 8), "#5e4129", { p: [0, 5.6, 0] }),
          piece(new THREE.ConeGeometry(1.75, 2.0, 8), "#8a3a2e", { tex: DETAIL.shingle, p: [0, 6.65, 0], top: "#b04a36", jitter: 0.04, vary: 0.1 }),
          piece(new THREE.BoxGeometry(0.85, 1.4, 0.2), "#5e4129", { p: [0, 0.85, 1.62] }),
          piece(new THREE.BoxGeometry(0.5, 0.55, 0.16), "#3a2a3a", { p: [0, 3.4, 1.42] }),
          piece(new THREE.BoxGeometry(0.5, 0.55, 0.16), "#3a2a3a", { p: [0, 3.4, -1.42] }),
          piece(new THREE.BoxGeometry(0.62, 0.08, 0.22), "#5e4129", { p: [0, 3.1, 1.46] }),
        ]),
        mat,
        0,
        0,
        0,
      ),
    );
    const bladeParts = [piece(new THREE.CylinderGeometry(0.2, 0.2, 0.3, 8), "#4a3422", { r: [Math.PI / 2, 0, 0] })];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const c = Math.cos(a), s2 = Math.sin(a);
      bladeParts.push(piece(new THREE.BoxGeometry(0.12, 3.2, 0.08), "#5e4129", { p: [-s2 * 1.6, c * 1.6, 0.05], r: [0, 0, a] }));
      bladeParts.push(piece(new THREE.BoxGeometry(0.62, 2.5, 0.03), "#e8dcc4", { p: [-s2 * 1.9 + c * 0.36, c * 1.9 + s2 * 0.36, 0.08], r: [0, 0, a], top: "#f4ecdc", vary: 0.04 }));
    }
    const blades = mesh(merge(bladeParts), mat, 0, 5.2, 1.5);
    mill.add(blades);
    mill.position.set(MILL.x, -0.05, MILL.z);
    mill.rotation.y = -0.3;
    mill.scale.setScalar(1.6);
    g.add(mill);
    spinners.push({ obj: blades, speed: 0.5 });
    block(MILL.x, MILL.z, 3.0);

    const crow = scarecrowGeo();
    for (const f of WHEAT_FIELDS) {
      const cx = (f.x0 + f.x1) / 2 + 3, cz = (f.z0 + f.z1) / 2;
      g.add(mesh(crow, mat, cx, -0.05, cz, rnd() * 6));
      block(cx, cz, 0.3);
    }
  }

  // cercas em volta dos trigais (com aberturas onde passa caminho)
  {
    const parts: THREE.BufferGeometry[] = [];
    const fence = (x0: number, z0: number, x1: number, z1: number) => {
      const len = Math.hypot(x1 - x0, z1 - z0);
      const n = Math.max(1, Math.round(len / 1.6));
      for (let i = 0; i < n; i++) {
        const ax = x0 + ((x1 - x0) * i) / n, az = z0 + ((z1 - z0) * i) / n;
        const bx = x0 + ((x1 - x0) * (i + 1)) / n, bz = z0 + ((z1 - z0) * (i + 1)) / n;
        if (onRoad((ax + bx) / 2, (az + bz) / 2, 1.2)) continue;
        parts.push(piece(new THREE.BoxGeometry(0.15, 0.9, 0.15), "#6a4a2e", { p: [ax, 0.38, az], r: [(rnd() - 0.5) * 0.1, rnd(), (rnd() - 0.5) * 0.1], top: "#8a6440", seed: i }));
        const ry = Math.atan2(bx - ax, bz - az);
        for (const h of [0.32, 0.62]) parts.push(piece(new THREE.BoxGeometry(0.06, 0.09, len / n), "#7a5634", { p: [(ax + bx) / 2, h, (az + bz) / 2], r: [0, ry, 0], top: "#94704a" }));
      }
    };
    for (const f of WHEAT_FIELDS) {
      const m = 0.6;
      fence(f.x0 - m, f.z0 - m, f.x1 + m, f.z0 - m);
      fence(f.x1 + m, f.z0 - m, f.x1 + m, f.z1 + m);
      fence(f.x1 + m, f.z1 + m, f.x0 - m, f.z1 + m);
      fence(f.x0 - m, f.z1 + m, f.x0 - m, f.z0 - m);
    }
    const fm = new THREE.Mesh(merge(parts), mat);
    fm.castShadow = true;
    g.add(fm);
  }

  // ---- saída norte: paliçada fechada (a Estrada Velha vem numa próxima etapa)
  {
    const parts: THREE.BufferGeometry[] = [];
    for (let x = -14; x <= 14; x += 0.55) {
      const h = 2.6 + Math.sin(x * 3.1) * 0.4;
      parts.push(piece(new THREE.CylinderGeometry(0.24, 0.26, h, 6), "#6a4a2e", { p: [x, h / 2, 0], top: "#8a6440", jitter: 0.03, seed: Math.round(x * 10) }));
      parts.push(piece(new THREE.ConeGeometry(0.25, 0.6, 6), "#a8906a", { p: [x, h + 0.3, 0], seed: Math.round(x * 10) }));
    }
    parts.push(piece(new THREE.BoxGeometry(29, 0.2, 0.15), "#4e3422", { p: [0, 1.0, 0.3] }));
    parts.push(piece(new THREE.BoxGeometry(29, 0.2, 0.15), "#4e3422", { p: [0, 2.0, 0.3] }));
    g.add(mesh(merge(parts), mat, NORTH_EXIT.x, -0.05, NORTH_EXIT.z - 4));
    for (let x = -14; x <= 14; x += 2) block(NORTH_EXIT.x + x, NORTH_EXIT.z - 4, 1.1);
  }

  // ---- construções e marcos (village.ts)
  const leafMat = animeMaterial({ vertexColors: true, leaf: true });
  leafMat.map = floraAtlas();
  leafMat.alphaTest = 0.45;
  leafMat.alphaToCoverage = true;
  const glow: { mesh: THREE.Mesh; base: number }[] = [];
  const mist: [number, number, number][] = [];
  const solids: Obstacle[] = [];
  buildVillage({
    g, mat, leaf: leafMat, shade, bare, glow, mist,
    block(x, z, r) {
      block(x, z, r);
      if (r >= 0.95) solids.push({ x, z, r });
    },
    flame(p, size, power) {
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16 * size, 0), new THREE.MeshBasicMaterial({ color: "#ffb84a" }));
      flame.position.set(...p);
      g.add(flame);
      const light = new THREE.PointLight("#ff9a40", power, 10, 1.6);
      light.position.set(p[0], p[1] + 0.8, p[2]);
      g.add(light);
      torches.push({ power, light, flame, pos: flame.position.clone(), seed: p[0] });
    },
  });
  {
    const shrine = shrineGeo();
    for (const z of [118, 40, -70, -120]) {
      const x = roadX(z) + (z % 2 ? -3 : 3);
      g.add(mesh(shrine, mat, x, -0.05, z, z % 2 ? 1.4 : -1.4));
      block(x, z, 0.5);
      shade(x, z, 1.4, 0.7);
    }
  }

  // lampiões ao longo da estrada perto da cidade (com luzinha que tremula)
  {
    const lamp = lampPostGeo();
    const flameGeo = new THREE.BoxGeometry(0.12, 0.14, 0.12);
    const flameMat = new THREE.MeshBasicMaterial({ color: "#ffd88a" });
    for (const z of [154, 140, 126, 112]) {
      const side = z % 28 === 0 ? 1 : -1;
      const x = roadX(z) + side * 2.5;
      const ry = side > 0 ? Math.PI : 0;
      g.add(mesh(lamp, mat, x, -0.05, z, ry));
      block(x, z, 0.25);
      const fx = x + Math.cos(ry) * 0.5, fz = z - Math.sin(ry) * 0.5;
      const flame = new THREE.Mesh(flameGeo, flameMat);
      flame.position.set(fx, 2.08, fz);
      g.add(flame);
      const light = new THREE.PointLight("#ffc070", 3, 6, 1.6);
      light.position.set(fx, 2.0, fz);
      g.add(light);
      torches.push({ power: 2.2, light, flame, pos: flame.position.clone(), seed: z * 0.37 });
    }
  }

  // ---- Lago Espelho: píer de madeira com um barco, juncos e nenúfares
  {
    const { x: px, z: pz, fx, fz, ry, len } = PIER;
    const parts: THREE.BufferGeometry[] = [];
    for (let t = -1.5; t < len; t += 0.4)
      parts.push(piece(new THREE.BoxGeometry(1.6, 0.1, 0.36), "#7a5634", { p: [0, 0.08, t], top: "#94704a", seed: Math.round(t * 10) + 300, vary: 0.16 }));
    for (let t = 0; t < len; t += 2) for (const sx of [-0.75, 0.75]) parts.push(piece(new THREE.CylinderGeometry(0.1, 0.1, 1.0, 6), "#4e3422", { p: [sx, -0.2, t + 0.2], top: "#6a4a30" }));
    g.add(mesh(merge(parts), mat, px, -0.05, pz, ry));
    // o píer é chão firme: blocos nas laterais seguram quem anda nele
    for (let t = 0.5; t < len; t += 0.5) for (const sx of [-1, 1]) block(px + fx * t + fz * sx * 1.05, pz + fz * t - fx * sx * 1.05, 0.2);
    block(px + fx * (len + 0.3), pz + fz * (len + 0.3), 0.6);
    g.add(mesh(boatGeo(), mat, px + fx * (len - 1.5) + fz * 2.5, -0.28, pz + fz * (len - 1.5) - fx * 2.5, ry + 0.15));
  }
  const low = new Plants({
    reed: () => ({ wood: null, leaves: standing(CELL.cattail, 1.0, 1.5, 3, "#c8c8b8", "#ffffff", 1) }),
    reed2: () => ({ wood: null, leaves: standing(CELL.cattail, 1.3, 1.15, 3, "#b8c0a8", "#f4ffe8", 2) }),
    fern: () => ({ wood: null, leaves: rosette(1, CELL.fern, "green", 9, 0.85, 0.52, 1.25) }),
    fernDark: () => ({ wood: null, leaves: rosette(2, CELL.fern, "deep", 10, 0.95, 0.5, 1.15) }),
    fernGold: () => ({ wood: null, leaves: rosette(3, CELL.fern, "gold", 8, 0.8, 0.5, 1.4) }),
    broad: () => ({ wood: null, leaves: rosette(4, CELL.broad, "green", 5, 0.62, 1.0, 1.2) }),
    broadDark: () => ({ wood: null, leaves: rosette(5, CELL.broad, "deep", 5, 0.7, 1.0, 1.0) }),
    bush: () => ({ wood: null, leaves: bush(1, "green", null) }),
    bushWhite: () => ({ wood: null, leaves: bush(2, "green", "#ffffff") }),
    bushPink: () => ({ wood: null, leaves: bush(3, "deep", "#ff8ac0") }),
    bushBerry: () => ({ wood: null, leaves: bush(4, "deep", "#e02a2a") }),
    bushRed: () => ({ wood: null, leaves: bush(5, "orange", null) }),
    bushLime: () => ({ wood: null, leaves: bush(6, "lime", "#ffe060") }),
    bushDry: () => ({ wood: null, leaves: bush(7, "dry", null) }),
    wheat: () => ({ wood: null, leaves: standing(CELL.wheat, 0.92, 1.0, 2, "#a87a2c", "#ffe08c", 1) }),
    wheat2: () => ({ wood: null, leaves: standing(CELL.wheat, 0.85, 1.12, 2, "#b0842e", "#fff0a8", 2) }),
    tall: () => ({ wood: null, leaves: standing(CELL.tall, 1.0, 1.05, 3, "#6a7a34", "#d8dc88", 3) }),
  });
  const pickOf = (list: string[]) => list[Math.floor(rnd() * list.length) % list.length];

  const lilies = variants(lilyGeo, [2, 3, 4]);
  const wetRocks = variants((s) => boulder(s, 2, "#5c6266", "#9aa0a4", "#5a7a3c"), [6, 9]);
  for (let i = 0; i < 9000; i++) {
    const x = -MAP_HALF + rnd() * (MAP_HALF * 2), z = -30 + rnd() * 110;
    const w = waterAt(x, z);
    if (w.inside < -1.2 || onRoad(x, z, 1.5) || (Math.abs(z - BRIDGE.z) < BRIDGE.halfLen + 2 && Math.abs(x - BRIDGE.x) < 4)) continue;
    if (onPier(x, z, 0.5)) continue;
    // taboas em moitas (não uma cerca contínua)
    if (w.inside < 0.6 && rnd() < 0.4 && Math.sin(x * 0.37) * Math.sin(z * 0.29 + x * 0.11) > 0.05) low.add(rnd() < 0.5 ? "reed" : "reed2", mtx(x, -0.06, z, 0.75 + rnd() * 0.5, rnd() * 6.28));
    else if (w.kind === "lake" && w.inside > 2.2 && w.inside < 8 && rnd() < 0.09) lilies.add(mtx(x, 0.0, z, 0.9 + rnd() * 0.5, rnd() * 6.28), rnd());
    else if (w.kind === "river" && w.inside > 0.2 && w.inside < SHALLOW && rnd() < 0.035 && grid.free(x, z, 0.3, 0.6)) {
      wetRocks.add(mtx(x, -0.08, z, 0.3 + rnd() * 0.35, rnd() * 6.28), rnd());
      block(x, z, 0.3);
    }
  }
  lilies.build(g, mat, false, DRAW.mid);
  wetRocks.build(g, mat);

  // ---- árvores: a mata fica nas bordas e nos bosques, com espécies e cores de cada bioma
  const clear = (x: number, z: number, pad: number) => {
    if (onRoad(x, z, pad) || inWheat(x, z) || plaza(x, z) > 0) return false;
    const w = water(x, z);
    if (w.depth > 0 || w.bank > 0.2) return false;
    if (Math.hypot(x - START.x, z - START.z) < 8) return false;
    if (z > WALL_Z - 3) return false;
    return true;
  };
  const inClearing = (x: number, z: number) =>
    SPAWN_ZONES.some((zn) => Math.hypot(x - zn.x, z - zn.z) < zn.radius * 0.75) || QUIET.some(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < r);

  const O = (seed: number, pal: string) => () => oak(seed, pal);
  const Bi = (seed: number, pal: string) => () => birch(seed, pal);
  const trees = new Plants({
    oakG1: O(1, "green"), oakG2: O(2, "green"), oakG3: O(3, "green"), oakD1: O(4, "deep"), oakD2: O(5, "deep"), oakL: O(6, "lime"),
    oakY1: O(7, "gold"), oakY2: O(8, "gold"), oakO1: O(9, "orange"), oakO2: O(10, "orange"), oakR: O(11, "red"),
    birL1: Bi(1, "lime"), birL2: Bi(2, "lime"), birY: Bi(3, "gold"),
    pine1: () => pine(1), pine2: () => pine(2), pine3: () => pine(3), pineB: () => pine(4, "pineBlue"),
    willow1: () => willow(1), willow2: () => willow(2),
  });
  const PINES = ["pine1", "pine2", "pine3", "pineB"], GREENS = ["oakG1", "oakG2", "oakG3", "oakD1", "oakL"];
  const deads: THREE.Matrix4[] = [];
  const treeAt: { x: number; z: number; s: number; f: number }[] = [];
  const plant = (kind: string, x: number, z: number, s: number, r: number, sh: number) => {
    trees.add(kind, mtx(x, -0.05, z, s, rnd() * 6.28, s * (0.92 + rnd() * 0.16)));
    block(x, z, r);
    shade(x, z, sh, 0.62);
    shade(x, z, r * 3.2, 0.7);
    bare(x, z, r * 1.7);
  };
  // salgueiros na beira do lago
  for (const a of [1.35, 1.75, 2.95, 3.6, 5.1, 5.75]) {
    const R = lakeR(a) + 2.4, x = LAKE.x + Math.cos(a) * R, z = LAKE.z + Math.sin(a) * R;
    if (waterAt(x, z).inside > -1.2 || onRoad(x, z, 2) || inWheat(x, z) || !grid.free(x, z, 0.8, 2)) continue;
    plant(rnd() < 0.5 ? "willow1" : "willow2", x, z, 1.5 + rnd() * 0.4, 0.45, 2.8);
    treeAt.push({ x, z, s: 2.6, f: 0.2 });
  }
  for (let i = 0; i < 17000; i++) {
    // tudo que bloqueia nasce no centro de um quadrado: o que se vê é exatamente o que se desvia
    const x = Math.round((rnd() - 0.5) * (MAP_HALF * 2 + 24)), z = Math.round(-MAP_HALF - 12 + rnd() * (WALL_Z - 6 + MAP_HALF + 12));
    const f = forest(x, z), field = inClearing(x, z);
    // campo aberto quase sem árvore (uma ou outra solta); a mata fica nas bordas e nos bosques
    if (rnd() > (f < 0.3 || field ? 0.03 : f * 0.75)) continue;
    if (!clear(x, z, 2) || QUIET.some(([cx, cz, q]) => Math.hypot(x - cx, z - cz) < q) || waterAt(x, z).inside > -2.4) continue;
    const b = biome(x, z);
    const q = rnd();
    if (b.waste > 0.35 && q < 0.6) {
      const s = 1.2 + rnd() * 0.6;
      if (!grid.free(x, z, 0.5, 2.2)) continue;
      deads.push(mtx(x, -0.05, z, s, rnd() * 6.28));
      block(x, z, 0.2 * s);
      shade(x, z, 1.6, 0.5);
      continue;
    }
    // visto de cima, árvore de uns 2 a 3 quadrados de copa: grande perto do herói, sem tapar a tela
    let kind: string;
    if (b.dark > 0.4) kind = q < 0.72 ? pickOf(PINES) : pickOf(["oakD1", "oakD2", "oakG3"]);
    else if (b.autumn > 0.4) kind = q < 0.16 ? pickOf(PINES) : q < 0.34 ? "birY" : q < 0.92 ? pickOf(["oakY1", "oakY2", "oakO1", "oakO2", "oakR", "oakO1"]) : "oakL";
    else if (b.dry > 0.4) kind = q < 0.45 ? "birY" : pickOf(["oakL", "oakY1", "oakG2"]);
    else if (b.lush > 0.4) kind = q < 0.35 ? pickOf(["birL1", "birL2"]) : pickOf(["oakG1", "oakG2", "oakL"]);
    else if (f > 0.55) kind = q < 0.52 ? pickOf(PINES) : q < 0.84 ? pickOf(GREENS) : q < 0.93 ? pickOf(["birL1", "birL2"]) : pickOf(["oakY1", "oakO1"]);
    else kind = q < 0.14 ? pickOf(PINES) : q < 0.7 ? pickOf(GREENS) : q < 0.86 ? pickOf(["birL1", "birL2"]) : pickOf(["oakY2", "oakO2", "oakR"]);
    const pn = kind.startsWith("pine"), bi = kind.startsWith("bir");
    const s = pn ? 1.25 + rnd() * 0.6 : bi ? 1.15 + rnd() * 0.45 : 1.2 + rnd() * 0.55;
    const r = 0.36;
    const pad = (pn ? 0.85 : bi ? 0.75 : 1.2) * s;
    if (!grid.free(x, z, r, pad)) continue;
    plant(kind, x, z, s, r, (pn ? 1.3 : bi ? 1.0 : 1.7) * s);
    treeAt.push({ x, z, s, f });
  }
  trees.build(g, mat, leafMat, true, DRAW.big, 22);
  g.add(instanced(deadTree(1), mat, deads.filter((_, i) => i % 2 === 0)), instanced(deadTree(2), mat, deads.filter((_, i) => i % 2 === 1)));

  // ---- pedras: grupos soltos, mais na mata e nas encostas, com alguns matacões
  const rocks = variants(rockCluster, [3, 4, 5, 6, 7, 8]);
  const slope = (x: number, z: number) => Math.hypot(terrainH(x + 1, z) - terrainH(x - 1, z), terrainH(x, z + 1) - terrainH(x, z - 1)) / 2;
  for (let i = 0; i < 3600; i++) {
    const x = Math.round((rnd() - 0.5) * MAP_HALF * 2.05), z = Math.round((rnd() - 0.5) * MAP_HALF * 2.05);
    const want = 0.13 + slope(x, z) * 1.6 + biome(x, z).waste * 0.6;
    if (rnd() > want || !clear(x, z, 1.5)) continue;
    const s = rnd() < 0.05 ? 2.2 + rnd() * 1.2 : 0.55 + rnd() * 0.35;
    if (!grid.free(x, z, 0.7 * s, 0.8)) continue;
    rocks.add(mtx(x, -0.08, z, s, rnd() * 6.28), rnd());
    block(x, z, Math.max(0.35, 0.68 * s));
    shade(x, z, 1.5 * s, 0.75);
    bare(x, z, 0.7 * s);
  }
  rocks.build(g, mat);

  // ---- mata rasteira: nasce em volta das árvores (samambaia, folha larga, arbusto, cogumelo),
  // e no campo só moitas soltas
  const stumps: THREE.Matrix4[] = [], logs: THREE.Matrix4[] = [], shrooms: THREE.Matrix4[] = [];
  const under = (x: number, z: number, f: number) => {
    if (!clear(x, z, 0.9)) return;
    const b = biome(x, z), q = rnd();
    const s = 0.85 + rnd() * 0.6, m = mtx(x, -0.05, z, s, rnd() * 6.28);
    if (b.waste > 0.4) return low.add(q < 0.5 ? "bushDry" : "tall", m);
    const big = () => {
      shade(x, z, 1.1 * s, 0.6);
      bare(x, z, 0.5 * s);
    };
    if (b.autumn > 0.4) {
      if (q < 0.34) low.add("fernGold", m);
      else if (q < 0.62) big(), low.add("bushRed", m);
      else if (q < 0.72) shrooms.push(m);
      else low.add(q < 0.86 ? "fern" : "tall", m);
    } else if (b.dark > 0.35 || f > 0.6) {
      if (q < 0.45) low.add("fernDark", m);
      else if (q < 0.66) low.add("broadDark", m);
      else if (q < 0.76) shrooms.push(m);
      else big(), low.add(q < 0.88 ? "bushBerry" : "bush", m);
    } else if (b.dry > 0.4) low.add(q < 0.55 ? "tall" : q < 0.8 ? "bushLime" : "bushDry", m);
    else if (q < 0.25) low.add("fern", m);
    else if (q < 0.42) low.add("broad", m);
    else if (q < 0.5) low.add("tall", m);
    else big(), low.add(pickOf(["bush", "bush", "bushWhite", "bushPink", "bushLime"]), m);
  };
  for (const t of treeAt) {
    const n = t.f > 0.4 ? 1 + Math.floor(rnd() * 3) : 1 + Math.floor(rnd() * 2);
    for (let k = 0; k < n; k++) {
      const a = rnd() * 6.28, d = 0.45 * t.s + rnd() * 2.4;
      under(t.x + Math.cos(a) * d, t.z + Math.sin(a) * d, t.f);
    }
    if (rnd() < 0.09) {
      const a = rnd() * 6.28, x = Math.round(t.x + Math.cos(a) * 2.4), z = Math.round(t.z + Math.sin(a) * 2.4);
      if (clear(x, z, 1.2) && grid.free(x, z, 0.5, 0.4)) {
        const st = rnd() < 0.4;
        (st ? stumps : logs).push(mtx(x, -0.05, z, 0.9 + rnd() * 0.5, rnd() * 6.28));
        block(x, z, st ? 0.35 : 0.5);
        shade(x, z, 1.3, 0.6);
      }
    }
  }
  for (let i = 0; i < 2300; i++) {
    const x = (rnd() - 0.5) * MAP_HALF * 1.98, z = (rnd() - 0.5) * MAP_HALF * 1.98;
    if (forest(x, z) < 0.3 && grid.free(x, z, 0.4, 0.4)) for (let k = 0; k < 1 + rnd() * 2; k++) under(x + (rnd() - 0.5) * 2.2, z + (rnd() - 0.5) * 2.2, 0);
  }
  g.add(instanced(stumpGeo(1), mat, stumps, true, DRAW.mid), instanced(logGeo(2), mat, logs, true, DRAW.mid), instanced(mushroomGeo(3), mat, shrooms, false, DRAW.small));

  for (const f of WHEAT_FIELDS)
    for (let z = f.z0 + 0.35; z < f.z1; z += 0.62)
      for (let x = f.x0 + 0.3; x < f.x1; x += 0.6) {
        if (!inWheat(x, z) || rnd() < 0.05) continue;
        low.add(rnd() < 0.5 ? "wheat" : "wheat2", mtx(x + (rnd() - 0.5) * 0.3, -0.05, z + (rnd() - 0.5) * 0.2, 0.9 + rnd() * 0.25, rnd() * 6.28, 0.85 + rnd() * 0.3));
      }
  low.build(g, mat, leafMat, false, DRAW.mid);

  // ---- chão: um mapa pintado do vale inteiro (visto de longe, e que dá a cor da grama) + blocos
  // detalhados em volta do jogador + a grama
  for (const [x, z, r] of [[FARM.x - 3, FARM.z, 8], [FARM.x + 3, FARM.z, 8], [MILL.x, MILL.z, 5.5]] as const) shade(x, z, r, 0.8), bare(x, z, r * 0.62);
  const fns: GroundFns = { nearestRoad, water, inWheat, forest, plaza, biome, ao };
  const BN = MAP_R * 4;
  const baseImg = new Uint8ClampedArray(BN * BN * 4);
  paintGround(baseImg, BN, -MAP_R, -MAP_R, MAP_R * 2, 0, BN, fns);
  const baseMap = new THREE.DataTexture(new Uint8Array(baseImg.buffer), BN, BN);
  baseMap.colorSpace = THREE.SRGBColorSpace;
  baseMap.magFilter = THREE.LinearFilter;
  baseMap.minFilter = THREE.LinearMipmapLinearFilter;
  baseMap.generateMipmaps = true;
  baseMap.anisotropy = 4;
  baseMap.needsUpdate = true;
  {
    const baseMat = animeMaterial({ vertexColors: false, ground: true });
    baseMat.map = baseMap;
    const near = new THREE.PlaneGeometry(MAP_R * 2, MAP_R * 2, MAP_R, MAP_R).rotateX(-Math.PI / 2);
    const uv = near.attributes.uv, ps = near.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + MAP_R) / (MAP_R * 2), (ps.getZ(i) + MAP_R) / (MAP_R * 2));
    const base = new THREE.Mesh(near, baseMat);
    base.position.y = -0.14;
    base.receiveShadow = true;
    base.frustumCulled = false;
    g.add(base);
    // campo além do mapa, até o pé da serra
    const far = new THREE.Mesh(new THREE.RingGeometry(MAP_R - 4, MAP_R + 480, 64, 12).rotateX(-Math.PI / 2), animeMaterial({ vertexColors: false, color: "#557a3c", ground: true }));
    far.position.y = -0.6;
    far.frustumCulled = false;
    g.add(far);
  }
  const ground = new GroundChunks(g, fns);
  ground.update(START.x, START.z, 1e9, 12);
  const bareMap = new Float32Array((MAP_R * 2) ** 2);
  for (const [x, z, r] of bareSpots)
    for (let j = Math.floor(z - r); j <= z + r; j++)
      for (let i = Math.floor(x - r); i <= x + r; i++) {
        const u = i + MAP_R, v = j + MAP_R;
        if (u < 0 || v < 0 || u >= MAP_R * 2 || v >= MAP_R * 2) continue;
        const k = Math.max(0, Math.min(1, (r + 0.35 - Math.hypot(i + 0.5 - x, j + 0.5 - z)) / 0.7));
        bareMap[v * MAP_R * 2 + u] = Math.max(bareMap[v * MAP_R * 2 + u], k);
      }
  const small = typeof window !== "undefined" && window.innerWidth < 900;
  const grass = buildGrass(grassData((x, z) => bareMap[Math.floor(z + MAP_R) * MAP_R * 2 + Math.floor(x + MAP_R)]), baseMap, small ? 2 : 4.2);
  g.add(grass.mesh);

  // ---- minimapa: 1 pixel por metro, mesmas regras do chão
  const minimap = document.createElement("canvas");
  {
    const S = MAP_HALF * 2;
    minimap.width = minimap.height = S;
    const ctx = minimap.getContext("2d")!;
    const img = ctx.createImageData(S, S);
    for (let py = 0; py < S; py++)
      for (let px = 0; px < S; px++) {
        const x = px - MAP_HALF + 0.5, z = py - MAP_HALF + 0.5;
        let c: [number, number, number];
        const w = water(x, z);
        if (w.depth > 0) c = onRoad(x, z) && Math.abs(z - BRIDGE.z) < BRIDGE.halfLen ? [150, 110, 70] : [58, 112, 150];
        else if (onRoad(x, z, 0.6)) c = [176, 146, 104];
        else if (w.bank > 0.3) c = [176, 162, 120];
        else if (inWheat(x, z)) c = [200, 168, 84];
        else if (z > WALL_Z - 1.5) c = [130, 126, 140];
        else {
          const f = forest(x, z);
          c = [Math.round(84 - f * 40), Math.round(136 - f * 50), Math.round(62 - f * 22)];
        }
        const i = (py * S + px) * 4;
        img.data[i] = c[0];
        img.data[i + 1] = c[1];
        img.data[i + 2] = c[2];
        img.data[i + 3] = 255;
      }
    ctx.putImageData(img, 0, 0);
    ctx.fillStyle = "#b04a36";
    ctx.fillRect(FARM.x + MAP_HALF - 3, FARM.z + MAP_HALF - 2, 6, 4);
    ctx.fillRect(MILL.x + MAP_HALF - 2, MILL.z + MAP_HALF - 2, 4, 4);
    ctx.fillStyle = "#e8d8a8";
    ctx.fillRect(CAMP.x + MAP_HALF - 3, CAMP.z + MAP_HALF - 3, 6, 6);
    // marcos: carvalho, cabana, torre, cachoeira, tocas e telhados de Tresvias
    const dot = (x: number, z: number, r: number, c: string) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(x + MAP_HALF, z + MAP_HALF, r, 0, Math.PI * 2);
      ctx.fill();
    };
    dot(...LM.oak, 6, "#2e6a2e");
    dot(...LM.oak, 3.5, "#4e9a44");
    dot(...LM.tower, 3.6, "#9a96a2");
    dot(...LM.tower, 1.8, "#5a5662");
    dot(...LM.hut, 2.6, "#7a5a3a");
    dot(...LM.fall, 3.4, "#dff2fa");
    dot(...LM.bearCave, 3, "#3a343c");
    dot(...LM.wolfDen, 3, "#3a343c");
    dot(...LM.statue, 1.6, "#e8e4e0");
    ctx.fillStyle = "#c8c8d4";
    ctx.beginPath();
    ctx.arc(STONES.x + MAP_HALF, STONES.z + MAP_HALF, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  let t = 0;
  let cullTick = 0;
  let drawK = 1;
  return {
    torches,
    grid,
    solids,
    spinners,
    mist,
    minimap,
    setQuality(grassK, dk) {
      grass.setDensity(grassK);
      drawK = dk;
    },
    update(dt, focus, cam, player) {
      // distância de desenho (a cada poucos quadros)
      if ((cullTick = (cullTick + 1) % 6) === 0)
        for (const c of CULL) c.mesh.visible = Math.hypot(c.x - cam.x, c.z - cam.z) < c.r * drawK;
      t += dt;
      waterMesh.update(t);
      for (const q of glow) (q.mesh.material as THREE.MeshBasicMaterial).color.setRGB(0.25, 0.8, 1.1).multiplyScalar(q.base * (0.85 + 0.35 * Math.sin(t * 1.4)));
      grass.update(tmpF.copy(focus).lerp(player, 0.35), player);
      // nos primeiros segundos pinta mais rápido (o chão em volta do início)
      ground.update(focus.x, focus.z, t < 3 ? 40 : 6, 80);
    },
  };
}
