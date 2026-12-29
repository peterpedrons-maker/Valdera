import * as THREE from "three";
import type { Forma } from "../sim/formas";
import { animeMaterial } from "./materials";
import { type Andar, soloEm } from "./solo";
import { SURF, TRI } from "./surface";
import type { VFX } from "./vfx";

// O CHÃO QUE SENTE. Um golpe pesado racha o piso do tamanho dele, e o que levanta é O PRÓPRIO PISO: a área se parte em pedaços que se encaixam,
// cada um com a pintura exata daquele lugar (solo.ts). Uma borda do pedaço fica PRESA no chão, só a outra sobe, e embaixo dela tem terra até o fundo:
// nada boia, nada gira solto no ar. Pela fresta se vê terra escura fina, nunca um buraco. No fim o pedaço deita de volta e o piso está inteiro.
// Regra (VISUAL.md §6): o efeito tem o tamanho da área que machuca, e tudo que sai do chão tem raiz nele.
export type Chao = "pedra" | "terra" | "capim" | "madeira" | "gelo" | "brasa" | "areia";
const CORES: Record<Chao, [lado: string, topo: string, fio: string]> = {
  pedra: ["#7d7266", "#a59c90", "#a89e90"], terra: ["#6b4a33", "#8f6a48", "#9a7650"], capim: ["#6e4e36", "#7f8a42", "#8a8a4c"],
  madeira: ["#7a563a", "#9c7550", "#d2ab7c"], gelo: ["#4f98cc", "#8cc4ea", "#d8f0ff"], brasa: ["#6a4030", "#8a5a42", "#b8744c"], areia: ["#a07a4a", "#dcbb80", "#dcc08c"],
};
// a pintura do lado de cada piso (triplanar)
const SUP: Record<Chao, number> = { pedra: TRI + SURF.rocha, terra: TRI + SURF.terra, capim: TRI + SURF.terra, madeira: TRI + SURF.madeira, gelo: 0, brasa: TRI + SURF.rocha, areia: TRI + SURF.terra };
const { sin, cos, PI, max, min, random: rnd, hypot, round, floor } = Math;
type Papel = 0 | 1 | 2; // lado, topo, fio
interface Molde { p: number[]; n: number[]; c: Papel[]; k: number[] } // k: claro ou escuro naquele vértice
const tri = (m: Molde, a: number[], b: number[], c: number[], papel: Papel, ka = 1, kb = ka, kc = ka) => {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = hypot(n[0], n[1], n[2]) || 1;
  m.p.push(...a, ...b, ...c);
  for (let i = 0; i < 3; i++) m.n.push(n[0] / l, n[1] / l, n[2] / l), m.c.push(papel);
  m.k.push(ka, kb, kc);
};
// torrão: pedacinho torto, de quina gasta
function torrao(): Molde {
  const m: Molde = { p: [], n: [], c: [], k: [] }, n = 5 + floor(rnd() * 2), g0 = rnd() * 6, r = Array.from({ length: n }, () => 0.36 + rnd() * 0.22), em = (i: number, k: number, y: number) => { const a = g0 - ((i % n) / n) * 2 * PI; return [sin(a) * r[i % n] * k, y, cos(a) * r[i % n] * k]; }, alto = Array.from({ length: n }, () => 0.2 + rnd() * 0.2);
  for (let i = 0; i < n; i++) {
    const a = em(i, 0.55, alto[i]), b = em(i + 1, 0.55, alto[(i + 1) % n]), c = em(i, 1, 0), d = em(i + 1, 1, 0), e = em(i, 0.5, -0.4), f = em(i + 1, 0.5, -0.4);
    tri(m, [0, 0.36, 0], b, a, 1, 1.05), tri(m, a, b, c, 2, 0.95), tri(m, b, d, c, 2, 0.95), tri(m, c, d, e, 0, 0.9, 0.9, 0.6), tri(m, d, f, e, 0, 0.9, 0.6, 0.6);
  }
  return m;
}
let TORROES: Molde[] | null = null;

// um pedaço do piso: contorno no lugar, dobradiça (hx, hz) e o rumo (dx, dz) do lado que sobe
interface Pedaco { pts: [number, number][]; hx: number; hz: number; dx: number; dz: number; len: number; ang: number; t0: number; fino: boolean }
// v: x, z no lugar; e = altura do vértice por cima da placa; f = 1 no pé (fica enterrado)
interface Malha { mesh: THREE.Mesh; v: Float32Array; de: Pedaco[]; n: Int32Array }
interface Graveto { m: Molde; i0: number; at: THREE.Vector3; v: THREE.Vector3; w: THREE.Vector3; s: number; t0: number; pousa: number }
interface Quebra { malhas: Malha[]; gr: Graveto[]; grm: THREE.Mesh | null; t: number; dur: number; sobe: number; pousa: number; marca: THREE.Mesh[]; espirro: { x: number; z: number; t: number; c: readonly string[] }[] }
export interface Rompe {
  chao: Chao;
  alto?: number; // quanto o piso levanta (1 = na altura do joelho)
  dur?: number;
  luz?: string; // luz que corre pelas frestas
  jeito?: "placa" | "torrao" | "gelo" | "brasa"; // habilidade de jogador diz o seu: placa é do Guerreiro, torrão do Bárbaro, gelo e brasa do Mago
  pedras?: number; // pedacinhos que pulam
  vel?: number; // metros por segundo com que a quebra corre
  atraso?: number;
  so?: "risco" | "placas"; // só racha (nada levanta), ou levanta sem luz
}
const eu = new THREE.Euler(), qa = new THREE.Quaternion(), nn = new THREE.Vector3(), cor = new THREE.Color(), cor2 = new THREE.Color();
const GRAVIDADE = 17, FUNDO = -0.24;
// sorteio que se repete no mesmo ponto: os dois pedaços vizinhos concordam sobre a quina que dividem
const acaso = (a: number, b: number) => { const q = sin(a * 127.1 + b * 311.7) * 43758.5453; return q - floor(q); };

function reparte(f: Forma, o: Rompe, grao: number, semente: number): Pedaco[] {
  const l: Pedaco[] = [], H = o.alto ?? 1, vel = o.vel ?? 16, t00 = o.atraso ?? 0;
  // `rumo`: pra que lado o pedaço sobe
  const poe = (pts0: [number, number][], rumo: number, d: number, k: number, fino = false) => {
    const n = pts0.length, cx = pts0.reduce((s, p) => s + p[0], 0) / n, cz = pts0.reduce((s, p) => s + p[1], 0) / n;
    let ar = 0; for (let i = 0; i < n; i++) { const [a, b] = [pts0[i], pts0[(i + 1) % n]]; ar += a[1] * b[0] - b[1] * a[0]; }
    if (Math.abs(ar) < 0.05) return;
    const pts = (ar > 0 ? pts0 : [...pts0].reverse()).map(([x, z]) => { const L = hypot(x - cx, z - cz) || 1, q = max(0.6, 1 - 0.018 / L); return [cx + (x - cx) * q, cz + (z - cz) * q] as [number, number]; });
    const dx = sin(rumo), dz = cos(rumo), s = pts.map(([x, z]) => x * dx + z * dz), a = min(...s), b = max(...s), len = b - a;
    // a câmera olha do sul: o que sobe virado pra ela fica mais baixo, senão tapa o herói e o alvo
    const alt = min(0.62, 0.47 * H * k * (0.6 + rnd() * 0.7)) * (1 - 0.3 * max(0, dz)), c0 = cx * dx + cz * dz;
    l.push({ pts, hx: cx + dx * (a - c0), hz: cz + dz * (a - c0), dx, dz, len, ang: Math.asin(min(0.78, alt / max(0.3, len))), t0: t00 + d / vel, fino });
  };
  if (o.chao === "madeira") {
    // tábua levanta por uma ponta, no sentido do assoalho
    const cx = f.k === "faixa" ? f.x + sin(f.a) * (f.f0 + f.f1) / 2 : f.x, cz = f.k === "faixa" ? f.z + cos(f.a) * (f.f0 + f.f1) / 2 : f.z, R = f.k === "faixa" ? (f.f1 - f.f0) / 2 + f.hw : f.r1, W = 0.3;
    const deitada = (soloEm(cx, cz) as { troca?: boolean } | null)?.troca !== true;
    for (let i = -Math.ceil(R / W); i <= Math.ceil(R / W); i++) {
      let u = -R - acaso(i, semente) * 1.2;
      while (u < R) {
        const c = 0.8 + acaso(i * 3 + u, semente + 2) * 0.7, m = u + c / 2, w = i * W, x = deitada ? cx + m : cx + w, z = deitada ? cz + w : cz + m;
        if (cabe(f, x, z) && rnd() < 0.62) {
          const q: [number, number][] = [[u, w - W / 2], [u + c, w - W / 2], [u + c - 0.05, w - 0.02], [u + c + 0.05, w + 0.06], [u + c - 0.02, w + W / 2], [u, w + W / 2]], ida = m > 0 ? 1 : -1, d = hypot(x - f.x, z - f.z);
          poe(q.map(([a, b]) => (deitada ? [cx + a, cz + b] : [cx + b, cz + a]) as [number, number]), deitada ? (ida > 0 ? PI / 2 : -PI / 2) : ida > 0 ? 0 : PI, d, 0.8 * (1 - 0.45 * d / max(1, R)), true);
        }
        u += c + 0.01;
      }
    }
    return l;
  }
  if (f.k === "faixa") {
    // o golpe corre em linha: o piso abre no meio e as duas beiras levantam
    const L = f.f1 - f.f0, nl = max(1, round(L / (grao * 0.95))), nc = max(1, round(f.hw / grao)), s = sin(f.a), c = cos(f.a);
    // cada fileira anda meio passo em relação à vizinha e a racha é torta: nada de tabuleiro
    const beira = (j: number, u: number) => { const q = u / (grao * 0.62), k = floor(q), m = q - k, z = (i: number) => acaso(i, j + semente) - 0.5, e = z(k) * (1 - m) + z(k + 1) * m; return (j / nc) * f.hw + e * grao * (Math.abs(j) === nc ? 0.7 : 0.5); };
    const corte = (i: number, col: number) => f.f0 + min(L, max(0, ((i + (col & 1 ? 0.5 : 0) + (acaso(i, col * 7 + semente) - 0.5) * 0.42) / nl) * L));
    const em = (j: number, u: number): [number, number] => { const v = beira(j, u); return [f.x + s * u + c * v, f.z + c * u - s * v]; };
    for (let j = -nc; j < nc; j++) for (let i = j & 1 ? -1 : 0; i < nl; i++) {
      const u0 = corte(i, j), u1 = corte(i + 1, j), vies0 = (acaso(i, j + semente + 3) - 0.5) * grao * 0.4, vies1 = (acaso(i + 1, j + semente + 3) - 0.5) * grao * 0.4;
      if (u1 - u0 < 0.16) continue;
      const dentro = j === -1 || j === 0, um = (u0 + u1) / 2, k = (0.6 + 0.4 * sin(PI * min(1, 0.25 + ((um - f.f0) / L) * 0.75))) * (dentro ? 1 : 0.55);
      if (rnd() < (dentro ? 0.06 : 0.3)) continue;
      const lado = j >= 0 ? 1 : -1; // pro lado de fora
      poe([em(j, u0), em(j, um), em(j, u1), em(j + 1, u1 + vies1), em(j + 1, um), em(j + 1, u0 + vies0)], f.a - lado * (PI / 2) + (rnd() - 0.5) * 0.9, um - f.f0, k * (0.75 + rnd() * 0.5));
    }
  } else {
    // pancada redonda: anéis de pedaços. A maioria levanta a beira de FORA, como borda de cratera; uns poucos, a de dentro
    const cheio = f.ha >= PI, w = f.r1 - f.r0, nr = max(1, round(w / grao)), dA = cheio ? 2 * PI : f.ha * 2, a00 = cheio ? acaso(semente, 1) * 6 : f.a - f.ha;
    const raio = (j: number, a: number) => { const r = f.r0 + (j / nr) * w; const m = a * 1.6 + semente, k = floor(m), u = m - k, larga = j === nr ? 0.28 : 0.85, onda = (i: number) => acaso(i, j + semente) - 0.5; return r < 0.05 ? 0.04 : max(0.1, r + (onda(k) * (1 - u) + onda(k + 1) * u) * grao * larga + (acaso(floor(a * 7), j + semente) - 0.5) * grao * 0.3); };
    const em = (j: number, a: number): [number, number] => { const r = raio(j, a); return [f.x + sin(a) * r, f.z + cos(a) * r]; };
    for (let j = 0; j < nr; j++) {
      const rm = f.r0 + ((j + 0.5) / nr) * w, n = max(cheio ? 5 : 2, round((dA * rm) / grao)), g0 = cheio ? acaso(j, semente + 5) : 0;
      const risco = (i: number, fora: number) => { const q = cheio ? i % n : i, borda = !cheio && (i === 0 || i === n); return a00 + ((q + g0 + (borda ? 0 : (acaso(q + fora * 31, j + semente) - 0.5) * 0.8)) / n) * dA + (cheio && i === n ? 2 * PI : 0); };
      for (let i = 0; i < n; i++) {
        const a0 = risco(i, 0), a1 = risco(i + 1, 0), b0 = risco(i, 1), b1 = risco(i + 1, 1), am = (a0 + a1 + b0 + b1) / 4;
        if (rnd() < (o.chao === "gelo" ? 0.42 : 0.16)) continue;
        const pts = rm - w / nr / 2 < 0.05 ? [em(j, am), em(j + 1, b0), em(j + 1, (b0 + b1) / 2), em(j + 1, b1)] : [em(j, a0), em(j, (a0 + a1) / 2), em(j, a1), em(j + 1, b1), em(j + 1, (b0 + b1) / 2), em(j + 1, b0)];
        poe(pts, am + (rnd() < 0.8 ? 0 : PI) + (rnd() - 0.5) * 0.4, rm - f.r0, 0.62 + 0.38 * ((j + 1) / nr));
      }
    }
  }
  return l;
}
function cabe(f: Forma, x: number, z: number) {
  const dx = x - f.x, dz = z - f.z;
  if (f.k === "faixa") { const u = dx * sin(f.a) + dz * cos(f.a), v = dx * cos(f.a) - dz * sin(f.a); return u > f.f0 - 0.1 && u < f.f1 + 0.1 && Math.abs(v) < f.hw + 0.05; }
  const r = hypot(dx, dz), da = Math.atan2(sin(Math.atan2(dx, dz) - f.a), cos(Math.atan2(dx, dz) - f.a));
  return r >= f.r0 - 0.1 && r <= f.r1 && (f.ha >= PI || Math.abs(da) <= f.ha);
}

export class Terra {
  private l: Quebra[] = [];
  // o material do CENÁRIO, nunca o de gente (`char`): aquele puxa tudo 42 cm pra câmera (o pé enterrado aparece por cima do piso) e lê a altura do
  // morro no meio da malha, não debaixo de cada pedaço. Era isso que fazia a pedra boiar
  private mat = animeMaterial({ vertexColors: true });
  constructor(private cena: THREE.Scene, private vfx: VFX) {}

  rompe(f: Forma | { f: Forma; atraso: number }[], o: Rompe) {
    TORROES ??= Array.from({ length: 7 }, torrao);
    while (this.l.length >= 9) this.some(this.l[0]);
    const lista = Array.isArray(f) ? f : [{ f, atraso: 0 }], chao: Chao = o.jeito === "gelo" || o.jeito === "brasa" ? o.jeito : o.chao, H = o.alto ?? 1, risco = o.so === "risco";
    const area = lista.reduce((s, { f }) => s + (f.k === "faixa" ? (f.f1 - f.f0) * f.hw * 2 : min(PI, f.ha) * (f.r1 ** 2 - f.r0 ** 2)), 0);
    // golpe grande tem pedaço grande; o Bárbaro arranca torrão miúdo e grosso
    const grao = max(min(0.95, 0.5 + Math.sqrt(area) * 0.075), Math.sqrt(area / 75)) * (o.jeito === "torrao" ? 0.8 : o.jeito === "gelo" ? 1.15 : 1);
    const q0: Rompe = { ...o, chao: o.jeito === "gelo" ? "gelo" : o.chao }, ps = lista.flatMap(({ f, atraso }) => reparte(f, { ...q0, atraso: (o.atraso ?? 0) + atraso }, grao, rnd() * 99));
    if (!ps.length) return;
    const fx = lista[0].f.x, fz = lista[0].f.z, dur = o.dur ?? 1.35 + min(0.5, area * 0.02), t0 = min(...ps.map((p) => p.t0)), solo = chao === "gelo" ? null : soloEm(fx, fz), y0 = (solo ?? soloEm(fx, fz))?.y ?? -0.03;
    const q: Quebra = { malhas: [], gr: [], grm: null, t: 0, dur: dur + t0, sobe: max(...ps.map((p) => p.t0)) + 0.34, pousa: 0, marca: [], espirro: [] };
    // ---- a fresta: terra escura e fina em volta de cada pedaço, e a luz que corre por ela
    const escuro = chao === "gelo" ? "#bfe6fa" : chao === "madeira" ? "#2e1d10" : "#33241a", w = risco ? 0.035 : 0.05;
    if (chao === "gelo") for (const { f } of lista) if (f.k === "arco") { const g = this.geada(f.x, f.z, f.r1 * 1.12, y0 + 0.01); this.acende(g, ps, dur + t0, false, 1), q.marca.push(g); }
    const marca = this.fresta(risco ? ps.filter(() => rnd() < 0.6) : ps, escuro, w, risco ? 0.12 : 0.17, y0 + 0.012, !risco, chao === "gelo" ? 0.6 : 0.66);
    this.acende(marca, ps, dur + t0, false, 1), q.marca.push(marca);
    if (o.luz && o.so !== "placas") this.acende(this.fresta(ps.filter((p) => rnd() < 0.62 || p.len < 0.4), o.luz, 0.045, 0.16, y0 + 0.03, false, 0.95), ps, (dur + t0) * 0.62, true, 0.9);
    // ---- o piso que levanta
    if (!risco) {
      const grupos = new Map<Andar | null, Pedaco[]>();
      for (const p of ps) { const s = solo && soloEm(p.pts[0][0], p.pts[0][1]); grupos.get(s) ? grupos.get(s)!.push(p) : grupos.set(s, [p]); }
      for (const [s, l] of grupos) q.malhas.push(this.topo(l, s, chao, y0));
      q.malhas.push(this.lado(ps, chao, y0));
      for (const m of q.malhas) this.cena.add(m.mesh);
    }
    // ---- farelo: miúdo, pula perto e fica assentado, meio enterrado
    const nv = o.pedras ?? min(26, round(4 + area * 1.4)), C = CORES[chao];
    for (let i = 0; i < nv + (risco ? 0 : min(40, ps.length)); i++) {
      const p = ps[floor(rnd() * ps.length)], voa = i < nv, u = rnd(), ex = p.hx + p.dx * p.len * (voa ? 0.6 : 1) - p.dz * (u - 0.5) * p.len * 0.9, ez = p.hz + p.dz * p.len * (voa ? 0.6 : 1) + p.dx * (u - 0.5) * p.len * 0.9;
      const s = (voa ? 0.08 + rnd() ** 2 * 0.17 : 0.09 + rnd() * 0.12) * (o.jeito === "torrao" ? 1.3 : 1), vy = voa ? 2.6 + rnd() * 3.2 * (0.5 + 0.5 * H) : 1 + rnd() * 0.8, h = voa ? 0.7 + rnd() * 1.6 : 0.5 + rnd() * 0.5, a = Math.atan2(p.dx, p.dz) + (rnd() - 0.5) * 1.6;
      q.gr.push({ m: TORROES[floor(rnd() * TORROES.length)], i0: 0, at: new THREE.Vector3(ex, y0 + 0.05, ez), v: new THREE.Vector3(sin(a) * h, vy, cos(a) * h), w: new THREE.Vector3((rnd() - 0.5) * 16, rnd() * 6, (rnd() - 0.5) * 16), s, t0: p.t0 + rnd() * 0.05, pousa: (2 * vy) / GRAVIDADE });
    }
    if (q.gr.length) this.cena.add((q.grm = this.junta(q.gr, C)));
    q.pousa = max(0, ...q.gr.map((g) => g.t0 + g.pousa)) + 0.05;
    // terra que espirra pelas frestas, no instante em que cada pedaço salta
    if (chao !== "gelo") for (const p of ps) if (rnd() < (risco ? 0.25 : 0.55)) q.espirro.push({ x: p.hx + p.dx * p.len * 0.7, z: p.hz + p.dz * p.len * 0.7, t: p.t0, c: C });
    this.l.push(q), this.poe(q, y0);
    q.grm && (q.grm.userData.y0 = y0);
    for (const m of q.malhas) m.mesh.userData.y0 = y0;
  }
  // geada: mancha clara de beira recortada, que corre do meio pra fora
  private geada(x: number, z: number, r: number, y: number) {
    const N = 40, pos: number[] = [], col: number[] = [], t: number[] = [], s = rnd() * 99, k = [0, 0.4, 0.78, 1], op = [0.3, 0.42, 0.36, 0];
    cor2.set("#a9d6f2");
    const v = (i: number, j: number) => { const a = (i / N) * 2 * PI, q = k[j] * r * (j > 1 ? 0.86 + 0.24 * acaso(i % N, s) : 1); pos.push(x + sin(a) * q, y, z + cos(a) * q), col.push(cor2.r, cor2.g, cor2.b, op[j]), t.push(k[j] * 0.14); };
    for (let i = 0; i < N; i++) for (let j = 0; j < 3; j++) v(i, j), v(i, j + 1), v(i + 1, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)), (g.userData.t = t), (g.userData.a = col.filter((_, i) => i % 4 === 3));
    return new THREE.Mesh(g);
  }
  // contorno de cada pedaço como fita: cheia (tem sombra debaixo do que levantou) ou só a risca. Some suave pra fora
  private fresta(ps: Pedaco[], c: string, w: number, halo: number, y: number, cheia: boolean, op: number) {
    const pos: number[] = [], col: number[] = [], t: number[] = [];
    cor2.set(c);
    const v = (x: number, z: number, a: number, t0: number) => (pos.push(x, y, z), col.push(cor2.r, cor2.g, cor2.b, a), t.push(t0));
    for (const p of ps) {
      const n = p.pts.length, cx = p.pts.reduce((s, q) => s + q[0], 0) / n, cz = p.pts.reduce((s, q) => s + q[1], 0) / n, e = (i: number, k: number) => { const [x, z] = p.pts[i % n], L = hypot(x - cx, z - cz) || 1; return [x + ((x - cx) / L) * k, z + ((z - cz) / L) * k] as const; };
      for (let i = 0; i < n; i++) {
        // fita de grossura desigual: racha de verdade engorda e afina
        const wi = w * (0.6 + acaso(p.pts[i][0], p.pts[i][1]) * 0.9), wj = w * (0.6 + acaso(p.pts[(i + 1) % n][0], p.pts[(i + 1) % n][1]) * 0.9);
        const a = e(i, wi * 0.5), b = e(i + 1, wj * 0.5), c1 = e(i, wi + halo), d = e(i + 1, wj + halo), a0 = e(i, -wi * 0.5), b0 = e(i + 1, -wj * 0.5);
        if (cheia) v(cx, cz, op, p.t0), v(...a, op, p.t0), v(...b, op, p.t0);
        else v(...a0, op, p.t0), v(...a, op, p.t0), v(...b, op, p.t0), v(...a0, op, p.t0), v(...b, op, p.t0), v(...b0, op, p.t0);
        v(...a, op * 0.5, p.t0), v(...c1, 0, p.t0), v(...b, op * 0.5, p.t0), v(...b, op * 0.5, p.t0), v(...c1, 0, p.t0), v(...d, 0, p.t0);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)), g.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)), (g.userData.t = t), (g.userData.a = col.filter((_, i) => i % 4 === 3));
    return new THREE.Mesh(g);
  }
  private acende(m: THREE.Mesh, _ps: Pedaco[], dur: number, soma: boolean, forca: number) {
    const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: soma ? THREE.AdditiveBlending : THREE.NormalBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    (m.material as THREE.Material).dispose(), (m.material = mat), (m.frustumCulled = false);
    const C = m.geometry.attributes.color as THREE.BufferAttribute, T = m.geometry.userData.t as number[], A = m.geometry.userData.a as number[], fim = max(0, ...T) + 0.09;
    let feito = false;
    const corre = (t: number) => { if (feito) return; feito = t > fim; for (let i = 0; i < T.length; i++) C.setW(i, A[i] * min(1, max(0, (t - T[i]) / 0.07))); C.needsUpdate = true; };
    corre(0), (m.userData.dur = dur);
    this.vfx.addTimed(m, dur, (_, _k, t) => { corre(t); const k = t / m.userData.dur; mat.opacity = forca * (soma ? (k < 0.2 ? 1 : max(0, 1 - (k - 0.2) / 0.8) ** 1.6) : min(1, max(0, (1 - k) / 0.24))); });
  }
  // a face de cima: a pintura do próprio chão
  private topo(l: Pedaco[], s: Andar | null, chao: Chao, y0: number): Malha {
    const v: number[] = [], n: number[] = [], uv: number[] = [], suv: number[] = [], tex: number[] = [], col: number[] = [], bloco = s && "x0" in s ? s : null, feito = s && "tex" in s ? s : null;
    cor.set(feito ? feito.cor : CORES[chao][1]);
    l.forEach((p, i) => {
      const k = p.pts.length, cx = p.pts.reduce((a, q) => a + q[0], 0) / k, cz = p.pts.reduce((a, q) => a + q[1], 0) / k, tom = feito ? 1.04 : 0.94 + rnd() * 0.12;
      const vert = (x: number, z: number, e: number, c = 1) => {
        v.push(x, z, e, 0), n.push(i);
        if (bloco) uv.push((x - bloco.x0) / bloco.l, (z - bloco.z0) / bloco.l);
        if (feito) suv.push(...((feito.troca ? [z / feito.m, x / feito.m] : [x / feito.m, z / feito.m]) as [number, number])), tex.push(feito.tex);
        if (!bloco) col.push(cor.r * tom * c, cor.g * tom * c, cor.b * tom * c);
      };
      const q = p.pts.map(([x, z]) => { const L = hypot(x - cx, z - cz) || 1, r = max(0.5, 1 - 0.035 / L); return [cx + (x - cx) * r, cz + (z - cz) * r]; });
      const claro = chao === "gelo" ? 1.3 : 1;
      for (let j = 0; j < k; j++) { const a = q[j], b = q[(j + 1) % k]; vert(cx, cz, 0.014, claro), vert(a[0], a[1], 0.014), vert(b[0], b[1], 0.014); }
    });
    return this.malha(v, n, l, y0, { uv: bloco && uv, suv: feito && suv, tex: feito && tex, color: !bloco && col }, s?.mat ?? this.mat);
  }
  // quina gasta e clara, e o lado de terra que desce até debaixo do chão
  private lado(l: Pedaco[], chao: Chao, y0: number): Malha {
    const v: number[] = [], n: number[] = [], col: number[] = [], C = CORES[chao], brasa = chao === "brasa";
    l.forEach((p, i) => {
      const k = p.pts.length, cx = p.pts.reduce((a, q) => a + q[0], 0) / k, cz = p.pts.reduce((a, q) => a + q[1], 0) / k, tom = 0.92 + rnd() * 0.16;
      const vert = (x: number, z: number, e: number, f: number, c: string, m: number) => (v.push(x, z, e, f), n.push(i), cor.set(c).multiplyScalar(m * tom), col.push(cor.r, cor.g, cor.b));
      const q = p.pts.map(([x, z]) => { const L = hypot(x - cx, z - cz) || 1, r = max(0.5, 1 - 0.035 / L); return [cx + (x - cx) * r, cz + (z - cz) * r]; });
      for (let j = 0; j < k; j++) {
        const h = (j + 1) % k, a = p.pts[j], b = p.pts[h], qa = q[j], qb = q[h], m = 0.88 + acaso(j, i) * 0.2;
        vert(qa[0], qa[1], 0.014, 0, C[2], 1), vert(a[0], a[1], -0.012, 0, C[2], 0.86), vert(qb[0], qb[1], 0.014, 0, C[2], 1), vert(qb[0], qb[1], 0.014, 0, C[2], 1), vert(a[0], a[1], -0.012, 0, C[2], 0.86), vert(b[0], b[1], -0.012, 0, C[2], 0.86);
        const pe = brasa ? "#ff7a2a" : C[0], ke = brasa ? 1.15 : 0.5;
        vert(a[0], a[1], -0.012, 0, C[0], m), vert(a[0], a[1], 0, 1, pe, ke), vert(b[0], b[1], -0.012, 0, C[0], m), vert(b[0], b[1], -0.012, 0, C[0], m), vert(a[0], a[1], 0, 1, pe, ke), vert(b[0], b[1], 0, 1, pe, ke);
      }
    });
    return this.malha(v, n, l, y0, { color: col, tex: n.map(() => SUP[chao]) }, this.mat);
  }
  private malha(v: number[], n: number[], de: Pedaco[], y0: number, extra: Record<string, number[] | null | false | undefined>, mat: THREE.Material): Malha {
    const g = new THREE.BufferGeometry(), N = n.length, xs = de.map((p) => p.hx), zs = de.map((p) => p.hz);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage)), g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
    for (const [k, a] of Object.entries(extra)) if (a) g.setAttribute(k, new THREE.Float32BufferAttribute(a, k === "color" ? 3 : k === "tex" ? 1 : 2));
    const x = (min(...xs) + max(...xs)) / 2, z = (min(...zs) + max(...zs)) / 2;
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y0 + 0.5, z), max(...de.map((p) => hypot(p.hx - x, p.hz - z))) + 4);
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    return { mesh, v: new Float32Array(v), de, n: new Int32Array(n) };
  }
  private junta(gr: Graveto[], C: readonly string[]) {
    let n = 0;
    for (const p of gr) (p.i0 = n), (n += p.m.c.length);
    const g = new THREE.BufferGeometry(), col = new Float32Array(n * 3), xs = gr.map((p) => p.at.x), zs = gr.map((p) => p.at.z), x = (min(...xs) + max(...xs)) / 2, z = (min(...zs) + max(...zs)) / 2;
    for (const p of gr) { const tom = 0.86 + rnd() * 0.24; for (let i = 0; i < p.m.c.length; i++) cor.set(C[p.m.c[i]]).multiplyScalar(p.m.k[i] * tom), cor.toArray(col, (p.i0 + i) * 3); }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)), g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)), g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, 0.5, z), max(...gr.map((p) => hypot(p.at.x - x, p.at.z - z))) + 5);
    const m = new THREE.Mesh(g, this.mat);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  private poe(q: Quebra, y0: number) {
    const fim = q.dur - q.t, volta = min(1, max(0, fim / 0.45)), suave = volta * volta * (3 - 2 * volta);
    for (const m of q.malhas) {
      const P = m.mesh.geometry.attributes.position as THREE.BufferAttribute, N = m.mesh.geometry.attributes.normal as THREE.BufferAttribute, p = P.array as Float32Array, n = N.array as Float32Array, { v } = m;
      const S = m.de.map((o) => {
        // sobe de estalo, passa um pouco, assenta a três quartos e, no fim, deita de volta no lugar
        const t = q.t - o.t0, u = min(1, max(0, t / 0.1)), k = t <= 0 ? 0 : u < 1 ? u * u * 1.12 : 0.76 + 0.36 * max(0, 1 - (t - 0.1) / 0.17) ** 2, a = o.ang * k * suave;
        return [sin(a), cos(a), t > 0 && suave > 0.02 ? 1 : 0];
      });
      for (let i = 0, j = 0, w = 0; i < m.n.length; i++, j += 3, w += 4) {
        const o = m.de[m.n[i]], [se, co, on] = S[m.n[i]], x = v[w], z = v[w + 1], e = v[w + 2], s = max(0, (x - o.hx) * o.dx + (z - o.hz) * o.dz), pe = v[w + 3];
        const vai = pe ? -s * (1 - co) - s * se * (o.fino ? 0 : 0.16) : -s * (1 - co) - e * se;
        p[j] = x + o.dx * vai, p[j + 2] = z + o.dz * vai;
        p[j + 1] = !on ? -3 : pe ? (o.fino ? y0 + max(-0.12, s * se - 0.06) : y0 + FUNDO) : y0 + s * se + e * co;
      }
      for (let i = 0; i < p.length; i += 9) {
        const ax = p[i + 3] - p[i], ay = p[i + 4] - p[i + 1], az = p[i + 5] - p[i + 2], bx = p[i + 6] - p[i], by = p[i + 7] - p[i + 1], bz = p[i + 8] - p[i + 2];
        nn.set(ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx).normalize();
        for (let k = 0; k < 9; k += 3) (n[i + k] = nn.x), (n[i + k + 1] = nn.y), (n[i + k + 2] = nn.z);
      }
      P.needsUpdate = N.needsUpdate = true;
    }
    if (!q.grm) return;
    const P = q.grm.geometry.attributes.position as THREE.BufferAttribute, N = q.grm.geometry.attributes.normal as THREE.BufferAttribute, p = P.array as Float32Array, n = N.array as Float32Array;
    for (const o of q.gr) {
      const t = q.t - o.t0, u = min(max(0, t), o.pousa), s = t <= 0 ? 0 : o.s * suave;
      qa.setFromEuler(eu.set(o.w.x * u, o.w.y * u, o.w.z * u));
      const x = o.at.x + o.v.x * u, z = o.at.z + o.v.z * u, y = t >= o.pousa ? y0 + s * 0.06 : max(y0 + s * 0.06, o.at.y + o.v.y * u - 0.5 * GRAVIDADE * u * u), { p: a, n: b } = o.m;
      for (let i = 0, j = o.i0 * 3; i < a.length; i += 3, j += 3) {
        nn.set(a[i] * s, a[i + 1] * s, a[i + 2] * s).applyQuaternion(qa), (p[j] = nn.x + x), (p[j + 1] = nn.y + y), (p[j + 2] = nn.z + z);
        nn.set(b[i], b[i + 1], b[i + 2]).applyQuaternion(qa), (n[j] = nn.x), (n[j + 1] = nn.y), (n[j + 2] = nn.z);
      }
    }
    P.needsUpdate = N.needsUpdate = true;
  }
  update(dt: number) {
    for (const q of [...this.l]) {
      q.t += dt;
      if (q.espirro.length) q.espirro = q.espirro.filter((e) => e.t > q.t || void this.vfx.torroes(nn.set(e.x, 0, e.z), 0.2, 1, e.c[1], e.c[0]));
      if (q.t >= q.dur) this.some(q);
      else if (q.t < max(q.sobe, q.pousa) || q.dur - q.t < 0.5) this.poe(q, ((q.grm ?? q.malhas[0]?.mesh)?.userData.y0 as number) ?? -0.03); // assentado, não custa nada
    }
  }
  private some(q: Quebra) {
    for (const m of [...q.malhas.map((m) => m.mesh), ...(q.grm ? [q.grm] : [])]) this.cena.remove(m), m.geometry.dispose();
    this.l.splice(this.l.indexOf(q), 1);
  }
  // tem aviso no chão: o que já quebrou volta pro lugar depressa, pra ninguém procurar o vermelho atrás de pedra
  baixa() {
    for (const q of this.l) if (q.t > 0.22) (q.dur = min(q.dur, q.t + 0.36)), q.marca.forEach((m) => (m.userData.dur = min(m.userData.dur as number, q.dur + 0.05)));
  }
  clear() {
    for (const q of [...this.l]) this.some(q);
  }
}
