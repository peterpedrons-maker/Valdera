import * as THREE from "three";
import type { Forma } from "../sim/formas";
import { animeMaterial } from "./materials";
import type { VFX } from "./vfx";

// O CHÃO QUE QUEBRA. Um golpe pesado abre o piso do tamanho dele: placas grandes levantam e tombam pra fora, no meio fica o buraco escuro,
// e pedra voa e cai. É uma malha só por golpe, na cor do que se pisa ali. Regra (VISUAL.md §6): o efeito tem o tamanho da área que
// machuca. Coisinha repetida de quadrado em quadrado parece enfeite, e ninguém tem medo de enfeite.
export type Chao = "pedra" | "terra" | "capim" | "madeira" | "gelo" | "brasa" | "areia";
const CORES: Record<Chao, [lado: string, topo: string, fio: string, fundo: string]> = {
  pedra: ["#6a635c", "#a59c90", "#d9d0c0", "#3a302a"], terra: ["#54392a", "#8f6a48", "#b98f62", "#3c2718"], capim: ["#5a3f2b", "#7f8a42", "#b39a5e", "#3c2718"],
  madeira: ["#5e412b", "#9c7550", "#d8b080", "#3a2618"], gelo: ["#4f90c0", "#bfe6fa", "#ffffff", "#7dbbdc"], brasa: ["#2c1d1a", "#54392f", "#ff9a3a", "#5a1405"], areia: ["#a8814e", "#dcbb80", "#f4dca8", "#3a2614"],
};
const { sin, cos, PI, max, min, random: rnd } = Math;
type Papel = 0 | 1 | 2 | 3; // lado, topo, fio, fundo
interface Molde { p: number[]; n: number[]; c: Papel[]; k: number[] } // k: claro ou escuro naquele vértice
const tri = (m: Molde, a: number[], b: number[], c: number[], papel: Papel, ka = 1, kb = ka, kc = ka) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1;
  m.p.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) m.n.push(n[0] / l, n[1] / l, n[2] / l), m.c.push(papel);
  m.k.push(ka, kb, kc);
};
// placa de piso arrancada: polígono torto, quina gasta e clara, lado que escurece pra baixo. Cabe num cubo de lado 1
function placa(gorda: number): Molde {
  const m: Molde = { p: [], n: [], c: [], k: [] }, n = 4 + Math.floor(rnd() * 4), g0 = rnd() * 6, est = 0.72 + rnd() * 0.5, r = Array.from({ length: n }, () => 0.34 + rnd() * 0.24), t = 0.5 * gorda, giro = Array.from({ length: n }, () => (rnd() - 0.5) * 0.55);
  const em = (i: number, k: number, y: number) => { const a = g0 - ((i % n) / n) * 2 * PI + giro[i % n], q = r[i % n] * k; return [sin(a) * q * est, y, (cos(a) * q) / Math.sqrt(est)]; }, alto = Array.from({ length: n }, () => t * (0.7 + rnd() * 0.55));
  const topo = Array.from({ length: n }, (_, i) => em(i, 0.84, alto[i])), beira = Array.from({ length: n }, (_, i) => em(i, 1, alto[i] * 0.62)), baixo = Array.from({ length: n }, (_, i) => em(i, 0.74 + rnd() * 0.16, -t));
  const meio = [0, t * 1.02, 0];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    tri(m, meio, topo[j], topo[i], 1, 1.08, 0.9 + ((i * 3) % 4) * 0.045, 0.9 + ((i * 3) % 4) * 0.045);
    tri(m, topo[i], topo[j], beira[i], 2), tri(m, topo[j], beira[j], beira[i], 2);
    tri(m, beira[i], beira[j], baixo[i], 0, 1.05, 1.05, 0.5), tri(m, beira[j], baixo[j], baixo[i], 0, 1.05, 0.5, 0.5);
  }
  return m;
}
// tábua de assoalho arrancada: comprida, com a ponta de cima em lasca
function tabua(): Molde {
  const m: Molde = { p: [], n: [], c: [], k: [] }, w = 0.5, t = 0.09, dentes = 5, ponta = Array.from({ length: dentes + 1 }, () => -0.5 + rnd() * 0.3), fundo = 0.5;
  for (let i = 0; i < dentes; i++) {
    const x0 = -w + (i / dentes) * 2 * w, x1 = -w + ((i + 1) / dentes) * 2 * w, z0 = ponta[i], z1 = ponta[i + 1], k = 0.9 + (i % 2) * 0.14;
    tri(m, [x0, t, z0], [x0, t, fundo], [x1, t, z1], 1, k), tri(m, [x1, t, z1], [x0, t, fundo], [x1, t, fundo], 1, k), tri(m, [x0, -t, z0], [x1, -t, z1], [x0, -t, fundo], 0, 0.7), tri(m, [x1, -t, z1], [x1, -t, fundo], [x0, -t, fundo], 0, 0.7);
    tri(m, [x0, t, z0], [x1, t, z1], [x0, -t, z0], 2), tri(m, [x1, t, z1], [x1, -t, z1], [x0, -t, z0], 2);
  }
  for (const s of [-1, 1]) { const x = w * s, z = s < 0 ? ponta[0] : ponta[dentes], a = [x, t, z], b = [x, t, fundo], c = [x, -t, z], d = [x, -t, fundo]; s > 0 ? (tri(m, a, b, c, 0), tri(m, b, d, c, 0)) : (tri(m, a, c, b, 0), tri(m, b, c, d, 0)); }
  return m;
}
// pedaço chato no chão: trapézio de um comprimento, com largura nas duas pontas
const chato = (w0: number, w1: number, l: number, papel: Papel, k = 1): Molde => {
  const m: Molde = { p: [], n: [], c: [], k: [] };
  tri(m, [-w0, 0, 0], [w1, 0, l], [w0, 0, 0], papel, k), tri(m, [-w0, 0, 0], [-w1, 0, l], [w1, 0, l], papel, k);
  return m;
};
let PLACAS: Molde[] | null = null, TORROES: Molde[] | null = null, TABUAS: Molde[] | null = null;

interface Peca { m: Molde; i0: number; em: THREE.Vector3; q0: THREE.Quaternion; q1: THREE.Quaternion; s: THREE.Vector3; t0: number; modo: "ergue" | "chato" | "voa"; v?: THREE.Vector3; w?: THREE.Vector3; pousa?: number }
interface Quebra { mesh: THREE.Mesh<THREE.BufferGeometry>; l: Peca[]; t: number; dur: number; sobe: number }
export interface Rompe {
  chao: Chao;
  alto?: number; // quanto as placas sobem (1 = na altura do peito)
  dur?: number;
  luz?: string; // luz que escapa da fenda
  jeito?: "placa" | "torrao" | "gelo" | "brasa"; // habilidade de jogador diz o seu: placa é do Guerreiro, torrão do Bárbaro, gelo e brasa do Mago
  pedras?: number; // pedaços que voam
  vel?: number; // metros por segundo com que a quebra corre
  atraso?: number;
  so?: "fenda" | "placas"; // só uma das duas partes
}
const Y = new THREE.Vector3(0, 1, 0), X = new THREE.Vector3(1, 0, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pp = new THREE.Vector3(), nn = new THREE.Vector3(), ss = new THREE.Vector3(), cor = new THREE.Color();
const GRAVIDADE = 17;
export class Terra {
  private l: Quebra[] = [];
  private mat = animeMaterial({ vertexColors: true, char: true });
  constructor(private cena: THREE.Scene, private vfx: VFX) {}

  rompe(f: Forma, o: Rompe) {
    PLACAS ??= Array.from({ length: 9 }, () => placa(0.34)), TORROES ??= Array.from({ length: 7 }, () => placa(0.95)), TABUAS ??= Array.from({ length: 6 }, tabua);
    while (this.l.length >= 9) this.some(this.l[0]);
    const pecas: Peca[] = [], H = o.alto ?? 1, vel = o.vel ?? 16, t00 = o.atraso ?? 0, luz: Peca[] = [], chao: Chao = o.jeito === "gelo" || o.jeito === "brasa" ? o.jeito : o.chao, pau = chao === "madeira", lib = pau ? TABUAS : o.jeito === "torrao" || (!o.jeito && (chao === "terra" || chao === "capim")) ? TORROES : PLACAS;
    // `a`: pra que lado tomba. `len`: tamanho da placa no rumo do tombo
    const ergue = (x: number, z: number, a: number, len0: number, larg0: number, tomba0: number, d: number) => {
      // a câmera olha do sul: o que tomba pra ela fica mais baixo e deitado, senão a pedra tapa o herói e o alvo
      const sul = max(0, cos(a)), k = 0.86 - 0.36 * sul, len = len0 * k, larg = larg0 * (0.9 - 0.12 * sul), tomba = tomba0 * (1 - 0.42 * sul);
      const q1 = new THREE.Quaternion().setFromAxisAngle(Y, a + (rnd() - 0.5) * 0.5).multiply(qa.setFromAxisAngle(X, tomba)).multiply(qb.setFromAxisAngle(Y, (rnd() - 0.5) * 0.6));
      pecas.push({ m: lib[Math.floor(rnd() * lib.length)], i0: 0, em: new THREE.Vector3(x, len * (lib === TORROES ? 0.16 : 0.2) * sin(tomba), z), q0: new THREE.Quaternion().setFromAxisAngle(Y, a), q1, s: pau ? new THREE.Vector3(larg * 0.42, len * 0.8, len * 1.25) : new THREE.Vector3(larg, len * (lib === TORROES ? 0.6 : 0.85), len), t0: t00 + d / vel, modo: "ergue" });
    };
    // fenda: risco escuro e torto, largo no meio e fino nas pontas
    const fenda = (x: number, z: number, a: number, L: number, w: number, d0: number) => {
      const n = max(3, Math.round(L / 0.42)), pts = Array.from({ length: n + 1 }, (_, i) => { const u = (i / n) * L, v = i && i < n ? (rnd() - 0.5) * w * 1.7 : 0; return [x + sin(a) * u + cos(a) * v, z + cos(a) * u - sin(a) * v]; }), lg = (i: number) => w * (0.12 + sin(PI * min(1, 0.12 + (i / n) * 0.88)) ** 0.7) * (0.75 + rnd() * 0.5), ls = Array.from({ length: n + 1 }, (_, i) => (i === n ? 0.01 : lg(i)));
      for (let i = 0; i < n; i++) {
        const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), q = new THREE.Quaternion().setFromAxisAngle(Y, Math.atan2(x1 - x0, z1 - z0)), t0 = t00 + (d0 + (i / n) * L) / vel;
        const pc = (k: number, y: number, papel: Papel, c = 1): Peca => ({ m: chato(ls[i] * k, ls[i + 1] * k, l + 0.03, papel, c), i0: 0, em: new THREE.Vector3(x0, y, z0), q0: q, q1: q, s: new THREE.Vector3(1, 1, 1), t0, modo: "chato" });
        pecas.push(pc(1.5, 0.026, 0, 0.62), pc(1, 0.036, 3));
        if (o.luz) luz.push(pc(0.62, 0.05, 3));
      }
    };
    const placas = o.so !== "fenda", riscos = o.so !== "placas", area = f.k === "faixa" ? (f.f1 - f.f0) * f.hw * 2 : f.ha * (f.r1 ** 2 - f.r0 ** 2);
    if (f.k === "faixa") {
      const L = f.f1 - f.f0, s = sin(f.a), c = cos(f.a), larga = f.hw > 0.9, em = (u: number, v: number): [number, number] => [f.x + s * u + c * v, f.z + c * u - s * v];
      if (riscos) fenda(...em(f.f0, 0), f.a, L, min(0.26, f.hw * 0.34), 0), larga && [-1, 1].forEach((q) => fenda(...em(f.f0 + 0.6, q * f.hw * 0.62), f.a + q * 0.06, L * 0.8, 0.16, 0.5));
      if (placas) for (let u = 0.35; u < L; u += larga ? 0.78 : 0.66) for (const q of [-1, 1]) {
        const k = (0.62 + 0.38 * sin(PI * min(1, 0.2 + (u / L) * 0.75))) * (0.8 + rnd() * 0.45), len = (larga ? 1.55 : 1.3) * k * (0.55 + 0.45 * H);
        ergue(...em(f.f0 + u + (rnd() - 0.5) * 0.3, q * (larga ? f.hw * (0.42 + rnd() * 0.3) : f.hw * 0.62)), f.a + (q * PI) / 2 + q * -0.35, len, len * (0.8 + rnd() * 0.35), (0.62 + rnd() * 0.45) * (0.6 + 0.4 * H), u);
      }
    } else {
      const cheio = f.ha >= PI, r1 = f.r1, r0 = f.r0, w = r1 - r0, a0 = cheio ? rnd() * 6 : f.a - f.ha, dA = cheio ? 2 * PI : f.ha * 2, em = (a: number, r: number): [number, number] => [f.x + sin(a) * r, f.z + cos(a) * r];
      if (riscos) {
        const n = max(3, Math.round((dA * (r0 + w * 0.6)) / 1.35));
        for (let i = 0; i < n; i++) { const a = a0 + ((i + (cheio ? 0 : 0.5)) / n) * dA + (rnd() - 0.5) * 0.3, r = r0 > 0.3 ? r0 + 0.1 : 0.12; fenda(...em(a, r), a, (r1 - r) * (0.86 + rnd() * 0.22), min(0.19, 0.08 + r1 * 0.032), r - r0); }
        // o buraco do meio
        if (r0 < 0.3 && placas) for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI + rnd() * 0.3, l = r1 * (0.15 + rnd() * 0.09) * (cheio ? 1 : 0.5); pecas.push({ m: chato(0.02, l * 0.52, l, 3), i0: 0, em: new THREE.Vector3(f.x, 0.034, f.z), q0: qa.setFromAxisAngle(Y, a).clone(), q1: qa.clone(), s: new THREE.Vector3(1, 1, 1), t0: t00, modo: "chato" }); }
      }
      // anéis de placa, do miolo pra beirada: as de fora são as maiores
      if (placas) for (let r = r0 > 0.3 ? r0 + min(0.55, w * 0.5) : min(0.75, r1 * 0.5); r < r1 - 0.12 || r === r0 + w * 0.5; r += 0.95) {
        const g = (0.6 + 0.4 * ((r - r0) / max(0.5, w))) * (0.55 + 0.45 * H), len0 = min(1.5, 0.75 + r1 * 0.26) * g, n = max(2, Math.round((dA * r) / (len0 * 0.92)));
        for (let i = 0; i < n; i++) { const a = a0 + ((i + 0.5) / n) * dA + (rnd() - 0.5) * 0.18, len = len0 * (0.78 + rnd() * 0.44); if (rnd() < 0.93) ergue(...em(a, r + (rnd() - 0.5) * 0.22), a, len, len * (0.8 + rnd() * 0.3), (0.5 + rnd() * 0.5) * (0.6 + 0.4 * H), r - r0); }
      }
    }
    // pedra que voa e cai em volta
    const nv = o.pedras ?? min(16, Math.round(3 + area * 0.9));
    for (let i = 0; i < nv; i++) {
      const u = rnd(), a = f.k === "faixa" ? f.a + (rnd() < 0.5 ? 1 : -1) * (PI / 2 - 0.5) : f.ha >= PI ? rnd() * 2 * PI : f.a + (rnd() - 0.5) * 2 * f.ha, d = f.k === "faixa" ? f.f0 + u * (f.f1 - f.f0) : f.r0 + u * (f.r1 - f.r0) * 0.8;
      const at = f.k === "faixa" ? new THREE.Vector3(f.x + sin(f.a) * d, 0.2, f.z + cos(f.a) * d) : new THREE.Vector3(f.x + sin(a) * d, 0.2, f.z + cos(a) * d), s = 0.17 + rnd() ** 2 * 0.36, h = 1.4 + rnd() * 2.2, vy = 4.6 + rnd() * 3.8 * (0.5 + 0.5 * H);
      pecas.push({ m: pau ? TABUAS[Math.floor(rnd() * 6)] : TORROES[Math.floor(rnd() * TORROES.length)], i0: 0, em: at, q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), s: pau ? new THREE.Vector3(s * 0.5, s, s * 2) : new THREE.Vector3(s, s, s), t0: t00 + d / vel, modo: "voa", v: new THREE.Vector3(sin(a) * h, vy, cos(a) * h), w: new THREE.Vector3(rnd() * 12 - 6, rnd() * 8 - 4, rnd() * 12 - 6), pousa: (vy + Math.sqrt(vy * vy + 2 * GRAVIDADE * 0.12)) / GRAVIDADE });
    }
    const raio = f.k === "faixa" ? f.f1 + f.hw : f.r1, dur = o.dur ?? 1.25 + min(0.5, area * 0.02), mesh = this.junta(pecas, CORES[chao], this.mat, f.x, f.z, raio);
    mesh.castShadow = mesh.receiveShadow = true;
    this.cena.add(mesh);
    const q: Quebra = { mesh, l: pecas, t: 0, dur: dur + t00, sobe: max(...pecas.map((p) => p.t0 + (p.pousa ?? 0.2))) };
    this.l.push(q), this.poe(q);
    if (o.luz && luz.length) this.acende(luz, o.luz, f.x, f.z, raio, dur);
  }
  // a luz que sai da fenda: acende na pancada e morre antes do chão fechar
  private acende(luz: Peca[], c: string, x: number, z: number, raio: number, dur: number) {
    const m = this.junta(luz, ["#ffffff", "#ffffff", "#ffffff", "#ffffff"], new THREE.MeshBasicMaterial({ color: c, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }), x, z, raio), q: Quebra = { mesh: m, l: luz, t: 0, dur: 99, sobe: 0 }, t1 = max(...luz.map((p) => p.t0)) + 0.1;
    this.vfx.addTimed(m, dur * 0.8, (_, k, t) => {
      if (t < t1 + 0.1) (q.t = t), this.poe(q);
      (m.material as THREE.MeshBasicMaterial).opacity = k < 0.25 ? 1 : max(0, 1 - (k - 0.25) / 0.75) ** 1.5;
    });
  }
  private junta(pecas: Peca[], C: readonly string[], mat: THREE.Material, x: number, z: number, raio: number) {
    let n = 0;
    for (const p of pecas) (p.i0 = n), (n += p.m.c.length);
    const g = new THREE.BufferGeometry(), col = new Float32Array(n * 3);
    for (const p of pecas) { const tom = 0.88 + rnd() * 0.22; for (let i = 0; i < p.m.c.length; i++) cor.set(C[p.m.c[i]]).multiplyScalar(p.m.k[i] * (p.m.c[i] === 3 ? 1 : tom)), cor.toArray(col, (p.i0 + i) * 3); }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)), g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)), g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0.5, z), raio + 4);
    return new THREE.Mesh(g, mat);
  }
  // escreve a pose de cada pedaço
  private poe(q: Quebra) {
    const P = q.mesh.geometry.attributes.position as THREE.BufferAttribute, N = q.mesh.geometry.attributes.normal as THREE.BufferAttribute, p = P.array as Float32Array, n = N.array as Float32Array, fim = q.dur - q.t;
    for (const o of q.l) {
      const t = q.t - o.t0, some = min(1, max(0, fim / 0.42)), some2 = some * some * (3 - 2 * some);
      pp.copy(o.em), ss.copy(o.s);
      if (t <= 0) ss.setScalar(0);
      else if (o.modo === "voa") {
        const u = min(t, o.pousa!);
        pp.set(o.em.x + o.v!.x * u, max(o.s.x * 0.25, o.em.y + o.v!.y * u - 0.5 * GRAVIDADE * u * u), o.em.z + o.v!.z * u);
        qa.setFromEuler(eu.set(o.w!.x * u, o.w!.y * u, o.w!.z * u)), ss.multiplyScalar(some2);
      } else if (o.modo === "chato") qa.copy(o.q1), (ss.x *= min(1, t / 0.07) * some2);
      else {
        // sobe de estalo, passa um pouco e assenta; no fim, afunda
        const u = min(1, t / 0.11), k = u < 1 ? u * u * 1.14 : 1 + 0.14 * max(0, 1 - (t - 0.11) / 0.14);
        qa.slerpQuaternions(o.q0, o.q1, k), (pp.y = (pp.y + 0.12) * k - 0.12 - (1 - some2) * o.s.z * 0.95);
      }
      const { p: a, n: b } = o.m;
      for (let i = 0, j = o.i0 * 3; i < a.length; i += 3, j += 3) {
        nn.set(a[i] * ss.x, a[i + 1] * ss.y, a[i + 2] * ss.z).applyQuaternion(qa), (p[j] = nn.x + pp.x), (p[j + 1] = nn.y + pp.y), (p[j + 2] = nn.z + pp.z);
        nn.set(b[i] / (o.s.x || 1), b[i + 1] / (o.s.y || 1), b[i + 2] / (o.s.z || 1)).normalize().applyQuaternion(qa), (n[j] = nn.x), (n[j + 1] = nn.y), (n[j + 2] = nn.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  update(dt: number) {
    for (const q of [...this.l]) {
      q.t += dt;
      if (q.t >= q.dur) this.some(q);
      else if (q.t < q.sobe + 0.3 || q.dur - q.t < 0.45) this.poe(q); // assentado, não custa nada
    }
  }
  private some(q: Quebra) {
    this.cena.remove(q.mesh), q.mesh.geometry.dispose(), this.l.splice(this.l.indexOf(q), 1);
  }
  // tem aviso no chão: o que já quebrou volta pro chão depressa, pra ninguém procurar o vermelho atrás de pedra
  baixa() {
    for (const q of this.l) if (q.t > 0.22) q.dur = Math.min(q.dur, q.t + 0.36);
  }
  clear() {
    for (const q of [...this.l]) this.some(q);
  }
}
const eu = new THREE.Euler();
