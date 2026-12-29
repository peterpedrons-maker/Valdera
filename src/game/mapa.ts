import { BLOCOS } from "./solo";
import { METADE, PISA, fora } from "../sim/data/contornos";
import type { Mapa } from "../sim/data/passagens";
import * as THREE from "three";
import { animeMaterial } from "./materials";
import type { Plant } from "./flora";
import { type GroundFns, type GroundMem, paintGround } from "./props";
import { type Grass, buildGrass, grassData, type GrassFns } from "./grass";
import { terrainH } from "../sim/terrain";

// OFICINA DE MAPAS: o que todo mapa ao ar livre usa. Instâncias em blocos com distância de desenho, plantas,
// chão pintado em blocos sob demanda, sombra de contato, grama e o desenho do minimapa. O Vale do Trigal
// (world.ts) e a Estrada Velha (estrada.ts) são montados com estas peças.

// ------------------------------------------------------------------ helpers
// Instâncias divididas em blocos: cada bloco tem a própria esfera envolvente, então o que está
// fora da câmera (e da sombra) nem é desenhado.
const CHUNK = 32;
// distância de desenho por bloco de instâncias: a câmera de cima só vê uns 15 m em volta; a sobra
// é pra árvore alta e pra sombra que entram na tela vindo de fora.
// Num mapa grande são quinze mil blocos: a malha de cada um só nasce quando você chega perto, e é solta quando a quadra fica longe.
interface Corte { mesh: THREE.Object3D | null; x: number; z: number; r: number; em?: Cull; faz?: () => THREE.InstancedMesh } // `em`: o que tem dentro da quadra
export type Cull = Corte[];
const QUADRA = 128; // as quadras longe somem inteiras
let CULL: Cull = [];
// cada mapa junta as suas malhas numa lista própria
export const novaLista = (): Cull => (CULL = []);
export const DRAW = { big: 34, mid: 24, small: 18 };
const maior = (e: ArrayLike<number>) => Math.sqrt(Math.max(e[0] ** 2 + e[1] ** 2 + e[2] ** 2, e[4] ** 2 + e[5] ** 2 + e[6] ** 2, e[8] ** 2 + e[9] ** 2 + e[10] ** 2));
export function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], shadow = true, cullR = DRAW.big, chunk = CHUNK) {
  const group = new THREE.Group(), cells = new Map<string, THREE.Matrix4[]>();
  for (const m of mats) {
    const k = `${Math.floor(m.elements[12] / chunk)},${Math.floor(m.elements[14] / chunk)}`;
    (cells.get(k) ?? cells.set(k, []).get(k)!).push(m);
  }
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  const b = geo.boundingSphere!, v = new THREE.Vector3(), quadras = new Map<string, { g: THREE.Group; em: Cull }>();
  for (const list of cells.values()) {
    const dados = new Float32Array(list.length * 16), n = list.length, caixa = new THREE.Box3(), esfera = new THREE.Sphere();
    list.forEach((m, i) => (m.toArray(dados, i * 16), caixa.expandByPoint(v.copy(b.center).applyMatrix4(m))));
    caixa.getCenter(esfera.center);
    for (const m of list) esfera.radius = Math.max(esfera.radius, v.copy(b.center).applyMatrix4(m).distanceTo(esfera.center) + b.radius * maior(m.elements));
    // o relevo é somado no shader: sobe a esfera junto (a folga cobre a inclinação dentro do bloco)
    const c = esfera.center;
    c.y += terrainH(c.x, c.z), (esfera.radius += 6);
    const k = `${Math.floor(c.x / QUADRA)},${Math.floor(c.z / QUADRA)}`;
    let q = quadras.get(k);
    if (!q) {
      quadras.set(k, (q = { g: new THREE.Group(), em: [] }));
      group.add(q.g);
      CULL.push({ mesh: q.g, x: (Math.floor(c.x / QUADRA) + 0.5) * QUADRA, z: (Math.floor(c.z / QUADRA) + 0.5) * QUADRA, r: cullR + QUADRA * 0.71 + chunk, em: q.em });
    }
    q.em.push({
      mesh: null, x: c.x, z: c.z, r: cullR + esfera.radius,
      faz() {
        const m = new THREE.InstancedMesh(geo, mat, 0);
        m.instanceMatrix = new THREE.InstancedBufferAttribute(dados, 16);
        m.count = n, (m.boundingSphere = esfera), (m.castShadow = shadow), (m.receiveShadow = true), (m.matrixAutoUpdate = false);
        return m;
      },
    });
  }
  return group;
}
// peças repetidas num lugar só, desenhadas dentro do grupo desse lugar (sem lista de distância)
export function repete(geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) {
  const m = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((x, i) => m.setMatrixAt(i, x)), m.computeBoundingSphere(), (m.boundingSphere!.radius += 8), (m.castShadow = m.receiveShadow = true);
  return m;
}
// distância de desenho: esconde o que está longe de `cam`
export function corta(l: Cull, cam: THREE.Vector3, k: number, pai?: THREE.Object3D) {
  for (const c of l) {
    const d = Math.hypot(c.x - cam.x, c.z - cam.z), perto = d < c.r * (c.em ? 1 : k);
    if (perto && !c.mesh && c.faz) pai!.add((c.mesh = c.faz())), c.mesh.updateMatrixWorld();
    if (c.mesh) c.mesh.visible = perto;
    if (!c.em) continue;
    if (perto) corta(c.em, cam, k, c.mesh!);
    else if (d > c.r + 48 && c.mesh!.children.length) solta(c.em);
  }
}
// devolve a memória do que ficou pra trás; se você voltar, nasce de novo
function solta(l: Cull) {
  for (const c of l) if (c.mesh && c.faz) c.mesh.removeFromParent(), (c.mesh as THREE.InstancedMesh).dispose(), (c.mesh = null);
}
export const soltaTudo = (l: Cull) => l.forEach((c) => c.em && solta(c.em));
// mapa que ficou pra trás sai da placa de vídeo inteiro. Se você voltar, cada coisa sobe de novo quando aparecer
export const daPlaca = (g: THREE.Object3D) => g.traverse((o) => {
  const q = (o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry;
  if (q && Object.values(q.attributes).every((a) => a.array)) q.dispose(); // casa já entregou a cópia da memória pra placa: essa fica
});
export const mtx = (x: number, y: number, z: number, s: number, ry: number, sy = s) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(s, sy, s));

export function variants(make: (seed: number) => THREE.BufferGeometry, seeds: number[]) {
  const geos = seeds.map(make);
  const lists: THREE.Matrix4[][] = seeds.map(() => []);
  return {
    add: (m: THREE.Matrix4, r: number) => lists[Math.floor(r * geos.length) % geos.length].push(m),
    build: (g: THREE.Group, mat: THREE.Material, shadow = true, cullR = DRAW.big) => geos.forEach((geo, i) => { if (lists[i].length) g.add(instanced(geo, mat, lists[i], shadow, cullR)), (lists[i] = []); }),
  };
}

// plantas: tronco/galhos (material normal) + cartões de folha (alpha test), as duas malhas
// instanciadas com as mesmas matrizes. Só monta os modelos das espécies que foram usadas.
export class Plants {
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
    this.lists.clear(); // os blocos já têm a cópia deles: dezenas de milhares de matrizes soltas pesam
  }
}

export const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, ry = 0, shadow = true) => {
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
export const PINCEL = { ms: 6, voo: false, falta: false, rumo: [] as [number, number][] }; // milissegundos por quadro pintando chão novo; `rumo`: por onde o grifo vai passar, pintado antes de ele chegar lá
const GCH = 32;
const GN = 512;
// textura que só a placa de vídeo usa: depois de enviada, a cópia da memória vai embora
export function larguei(this: unknown, t?: THREE.Texture) { (t!.image as { data: null }).data = null; }
const VAZIO = new Uint8Array(0);
interface GroundChunk {
  ix: number;
  iz: number;
  tint: Uint8Array;
  w1: Uint8Array;
  w2: Uint8Array;
  row: number;
  mem: GroundMem;
  mesh: THREE.Mesh | null;
}
export class GroundChunks {
  private chunks = new Map<string, GroundChunk>();
  // malha subdividida (0,5 m) pra acompanhar o relevo e os barrancos
  private plane = new THREE.PlaneGeometry(GCH, GCH, 64, 64).rotateX(-Math.PI / 2);
  constructor(private group: THREE.Group, private fns: GroundFns, private mx = 0, private mz = 0, private half = 200) {
    const uv = this.plane.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
  }

  private paint(c: GroundChunk, rows: number) {
    const r1 = Math.min(GN, c.row + rows);
    paintGround(c.tint, GN, c.ix * GCH, c.iz * GCH, GCH, c.row, r1, this.fns, c.w1, c.w2, c.mem);
    c.row = r1;
    if (c.row < GN) return;
    c.mem = {};
    const tx = (d: Uint8Array, color: boolean) => {
      const t = new THREE.DataTexture(d as Uint8Array<ArrayBuffer>, GN, GN);
      t.magFilter = t.minFilter = THREE.LinearFilter;
      if (color) t.colorSpace = THREE.SRGBColorSpace;
      t.needsUpdate = true;
      t.onUpdate = larguei; // já está na placa de vídeo: a cópia da memória (3 MB por bloco) não serve pra mais nada
      return t;
    };
    const w: [THREE.Texture, THREE.Texture] = [tx(c.w1, false), tx(c.w2, false)];
    const mat = animeMaterial({ vertexColors: false, ground: true, weights: w, areia: this.fns.areia, terra: this.fns.terra });
    mat.map = tx(c.tint, true);
    const m = new THREE.Mesh(this.plane, mat);
    m.userData.tex = [mat.map, ...w];
    m.position.set(c.ix * GCH + GCH / 2, -0.05, c.iz * GCH + GCH / 2);
    m.receiveShadow = true;
    m.frustumCulled = false; // a caixa não conhece o relevo
    m.renderOrder = 1; // depois do que fica em cima: o que está tapado nem é pintado
    this.group.add(m);
    BLOCOS.add((m.userData.solo = { mat, x0: c.ix * GCH, z0: c.iz * GCH, l: GCH, y: -0.05 }));
    c.mesh = m;
    c.tint = c.w1 = c.w2 = VAZIO;
  }

  // pinta o que falta em volta de (fx, fz) gastando no máximo `budgetMs`
  private ult = 0;
  update(fx: number, fz: number, budgetMs: number, radius = 64) {
    const t0 = performance.now();
    // com poucos quadros por segundo sobra processador: a fatia cresce junto, senão o chão demora a aparecer
    budgetMs = Math.max(budgetMs, Math.min(14, (t0 - this.ult) * 0.12));
    this.ult = t0;
    const i0 = Math.floor((fx - radius) / GCH), i1 = Math.floor((fx + radius) / GCH);
    const j0 = Math.floor((fz - radius) / GCH), j1 = Math.floor((fz + radius) / GCH);
    const want: [number, number, number][] = [];
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) {
        if (Math.abs(i * GCH + GCH / 2 - this.mx) > this.half || Math.abs(j * GCH + GCH / 2 - this.mz) > this.half) continue;
        want.push([i, j, Math.hypot(i * GCH + GCH / 2 - fx, j * GCH + GCH / 2 - fz)]);
      }
    // depois do que está em volta, o que a viagem vai mostrar
    const vis = new Set(want.map(([i, j]) => `${i},${j}`));
    PINCEL.rumo.forEach(([x, z], n) => {
      for (let i = Math.floor((x - 24) / GCH); i <= Math.floor((x + 24) / GCH); i++) for (let j = Math.floor((z - 22) / GCH); j <= Math.floor((z + 18) / GCH); j++) {
        if (vis.has(`${i},${j}`) || Math.abs(i * GCH + GCH / 2 - this.mx) > this.half || Math.abs(j * GCH + GCH / 2 - this.mz) > this.half) continue;
        vis.add(`${i},${j}`), want.push([i, j, 33 + n * 0.1]);
      }
    });
    want.sort((a, b) => a[2] - b[2]);
    for (const [i, j, longe] of want) {
      const k = `${i},${j}`;
      let c = this.chunks.get(k);
      if (!c) {
        const mk = () => new Uint8Array(GN * GN * 4);
        c = { ix: i, iz: j, tint: mk(), w1: mk(), w2: mk(), row: 0, mem: {}, mesh: null };
        this.chunks.set(k, c);
      }
      while (!c.mesh) {
        this.paint(c, 4); // fatia fina: o orçamento de tempo é respeitado
        if (performance.now() - t0 > budgetMs) return void (PINCEL.falta = longe < 34); // o que falta aparece na tela?
      }
    }
    PINCEL.falta = false;
    this.larga(fx, fz, radius + 72);
  }
  // descarta blocos bem longe (ou todos, ao sair do mapa)
  larga(fx: number, fz: number, far: number) {
    for (const [k, c] of this.chunks) {
      if (Math.hypot(c.ix * GCH + GCH / 2 - fx, c.iz * GCH + GCH / 2 - fz) > far) {
        if (c.mesh) {
          this.group.remove(c.mesh), BLOCOS.delete(c.mesh.userData.solo);
          (c.mesh.userData.tex as THREE.Texture[]).forEach((t) => t.dispose());
          (c.mesh.material as THREE.Material).dispose();
        }
        this.chunks.delete(k);
      }
    }
  }
}


// montar um mapa é trabalho de segundos: cada parte para num `yield`, e quem chama decide se respira ali (Game.viaja) ou vai direto
export function tudo<T>(g: Generator<void, T>): T {
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}
// ------------------------------------------------------------------ construções prontas
// A colisão já foi medida: daqui em diante ninguém mais lê os pontos das construções, só a placa de vídeo. Cada malha passa a caber só
// lá (um mapa grande segurava uns 50 MB à toa). Só vale pro que é deste mapa: o que é instanciado divide a malha com os outros.
export function entrega(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh, g = m.geometry;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !(g?.attributes.color instanceof THREE.InterleavedBufferAttribute)) return;
    if (!(g.attributes.position as THREE.BufferAttribute).array) return;
    g.computeBoundingBox(), g.computeBoundingSphere();
    const some = function (this: { array: unknown }) { this.array = null; };
    for (const a of Object.values(g.attributes)) {
      if (a instanceof THREE.InterleavedBufferAttribute) (a.data as unknown as { onUploadCallback: unknown }).onUploadCallback = some;
      else (a as THREE.BufferAttribute).onUpload(some);
    }
  });
}
// joga fora o desenho de um mapa que ficou pra trás. Os materiais ficam (jogar fora obrigaria a preparar os programas de novo na volta),
// e o que ainda aparece noutro lugar (`usa`) também
export function desmonta(root: THREE.Object3D, usa: THREE.Object3D[]) {
  root.removeFromParent();
  const fica = new Set<THREE.BufferGeometry>(), some = new Set<THREE.BufferGeometry>();
  for (const r of usa) r.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) fica.add(g); });
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.geometry && !fica.has(m.geometry)) some.add(m.geometry);
    if ((m as THREE.InstancedMesh).isInstancedMesh) (m as THREE.InstancedMesh).dispose();
  });
  some.forEach((g) => g.dispose());
  root.clear();
}
// ------------------------------------------------------------------ solo de um mapa
// Sombra de contato, manchas sem capim, chão de longe, blocos de perto e grama, em volta de (ox, oz).
export class Solo {
  readonly R: number;
  private AN: number;
  private aoMap: Uint8Array; // 0 a 255: é só uma sombra macia, e em número quebrado passava de 10 MB
  private bareSpots: [number, number, number][] = [];
  constructor(readonly ox: number, readonly oz: number, readonly half: number) {
    this.R = half + 16;
    this.AN = this.R * 4;
    this.aoMap = new Uint8Array(this.AN * this.AN);
  }
  shade = (x: number, z: number, r: number, k: number) => {
    const { AN, R, aoMap } = this, X = x - this.ox, Z = z - this.oz;
    const i0 = Math.max(0, Math.floor((X - r + R) * 2)), i1 = Math.min(AN - 1, Math.ceil((X + r + R) * 2));
    const j0 = Math.max(0, Math.floor((Z - r + R) * 2)), j1 = Math.min(AN - 1, Math.ceil((Z + r + R) * 2));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const d = Math.hypot(i / 2 - R - X, j / 2 - R - Z) / r;
        if (d < 1) aoMap[j * AN + i] = 255.5 - (255 - aoMap[j * AN + i]) * (1 - k * (1 - d) * (1 - d * 0.4));
      }
  };
  ao = (x: number, z: number) => {
    const { AN, R, aoMap } = this;
    const fx = Math.max(0, Math.min(AN - 1.001, (x - this.ox + R) * 2)), fz = Math.max(0, Math.min(AN - 1.001, (z - this.oz + R) * 2));
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * AN + i;
    return ((aoMap[o] * (1 - u) + aoMap[o + 1] * u) * (1 - v) + (aoMap[o + AN] * (1 - u) + aoMap[o + AN + 1] * u) * v) / 255;
  };
  bare = (x: number, z: number, r: number) => void this.bareSpots.push([x, z, r]);

  // no fim de tudo: pinta o chão de longe, prepara os blocos de perto e planta a grama
  *fecha(g: THREE.Group, fns: GroundFns, grama: GrassFns, start: { x: number; z: number }, fundo = -0.14, seg = 88): Generator<void, { ground: GroundChunks; grass: Grass }> {
    const { R, ox, oz } = this, BN = R * 2 * (R > 300 ? 1 : 2); // mapa grande: 1 ponto por metro no chão de longe (o de perto é pintado em blocos)
    if (R > 300) seg = Math.round(seg * R / 176);
    const baseImg = new Uint8ClampedArray(BN * BN * 4);
    for (let r = 0, mem = {}; r < BN; r += 16, yield) paintGround(baseImg, BN, ox - R, oz - R, R * 2, r, Math.min(BN, r + 16), fns, undefined, undefined, mem);
    const baseMap = new THREE.DataTexture(new Uint8Array(baseImg.buffer), BN, BN);
    baseMap.colorSpace = THREE.SRGBColorSpace;
    baseMap.magFilter = THREE.LinearFilter;
    baseMap.minFilter = THREE.LinearMipmapLinearFilter;
    baseMap.generateMipmaps = true;
    baseMap.anisotropy = 4;
    baseMap.needsUpdate = true;
    baseMap.onUpdate = larguei;
    const baseMat = animeMaterial({ vertexColors: false, ground: true });
    baseMat.map = baseMap;
    const near = new THREE.PlaneGeometry(R * 2, R * 2, seg, seg).rotateX(-Math.PI / 2);
    const uv = near.attributes.uv, ps = near.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + R) / (R * 2), (ps.getZ(i) + R) / (R * 2));
    // no pé de barranco a malha grossa faria uma rampa e furaria o chão de perto: ali ela desce pro nível de baixo
    const passo = (R * 2) / seg;
    for (let i = 0; i < ps.count; i++) {
      if (i % 6000 === 0) yield;
      const x = ps.getX(i) + ox, z = ps.getZ(i) + oz, h = terrainH(x, z);
      let lo = h;
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) lo = Math.min(lo, terrainH(x + a * passo, z + b * passo), terrainH(x + a * passo * 0.5, z + b * passo * 0.5));
      if (h - lo > 1.1) ps.setY(i, lo - h);
    }
    const base = new THREE.Mesh(near, baseMat);
    base.position.set(ox, fundo, oz);
    base.receiveShadow = true;
    base.frustumCulled = false;
    base.renderOrder = 2; // e o chão de longe por último: perto de você ele está todo debaixo do outro
    g.add(base);
    const ground = new GroundChunks(g, fns, ox, oz, this.half + 40);
    yield;
    do { ground.update(start.x, start.z, 24, 12); yield; } while (PINCEL.falta);
    const bareMap = new Float32Array((R * 2) ** 2);
    for (const [x, z, r] of this.bareSpots)
      for (let j = Math.floor(z - r); j <= z + r; j++)
        for (let i = Math.floor(x - r); i <= x + r; i++) {
          const u = i - ox + R, v = j - oz + R;
          if (u < 0 || v < 0 || u >= R * 2 || v >= R * 2) continue;
          const k = Math.max(0, Math.min(1, (r + 0.35 - Math.hypot(i + 0.5 - x, j + 0.5 - z)) / 0.7));
          bareMap[v * R * 2 + u] = Math.max(bareMap[v * R * 2 + u], k);
        }
    const small = typeof window !== "undefined" && window.innerWidth < 900;
    const dados = yield* grassData((x, z) => bareMap[Math.floor(z - oz + R) * R * 2 + Math.floor(x - ox + R)], (x, z) => this.ao(x, z), grama, ox, oz, R);
    dados.onUpdate = larguei;
    const grass = buildGrass(dados, baseMap, small ? 2 : 4.2, ox, oz, R);
    g.add(grass.mesh);
    grass.mesh.userData.tex = [baseMap, dados];
    return { ground, grass };
  }
}

// A beirada que fecha o mapa: por toda a linha do contorno (sim/data/contornos.ts), onde a mata deixou vão entra pedra ou moita. Assim
// não existe parede invisível: onde não se passa, tem alguma coisa na frente.
export function cercaViva(id: Mapa, cz: number, rnd: () => number, livre: (x: number, z: number) => boolean, poe: (x: number, z: number, pedra: boolean, s: number) => void) {
  const h = METADE[id] + 14;
  for (let lz = -h; lz <= h; lz++)
    for (let x = -h; x <= h; x++) {
      const f = fora(id, x, lz);
      if (f <= PISA || f > PISA + 1.5 || !livre(x, lz + cz)) continue;
      poe(x, lz + cz, Math.sin(x * 0.21 + lz * 0.13) + Math.sin(lz * 0.17 - x * 0.09) + rnd() * 0.9 > 0.75, 0.85 + rnd() * 0.45);
    }
}

// minimapa: 1 pixel por metro. Fora do contorno, o desenho escurece: ali não se vai
export function* desenhaMini(ox: number, oz: number, half: number, cor: (x: number, z: number) => [number, number, number]): Generator<void, { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D }> {
  const S = half * 2, c = document.createElement("canvas");
  c.width = c.height = S;
  const ctx = c.getContext("2d")!, img = ctx.createImageData(S, S);
  for (let py = 0; py < S; py++, py % 24 || (yield))
    for (let px = 0; px < S; px++) img.data.set([...cor(ox + px - half + 0.5, oz + py - half + 0.5), 255], (py * S + px) * 4);
  ctx.putImageData(img, 0, 0);
  return { canvas: c, ctx };
}
