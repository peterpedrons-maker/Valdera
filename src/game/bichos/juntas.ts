import { max, min, type Bone, type Def, type V3 } from "./base";
import type { Prim } from "../sculpt";

// JUNTAS: todo corpo é esculpido em poucas peças (tronco, cabeça, coxa, canela…), e aqui ganha o esqueleto completo. Os ossos novos entram no
// fim da lista, sem mexer no número dos antigos (as poses de chefe usam esses números), e cada ponto da pele divide o peso entre os
// ossos do pedaço dele. Regra (VISUAL.md, "Inimigo se mexe como gente"): três ossos por perna, coluna que dobra, pescoço, mandíbula e ponta que balança.
//   quadrúpede: bacia → lombo → peito → pescoço → cabeça → mandíbula, orelhas; coxa → canela → pata; cauda em quatro.
//   bípede: bacia → barriga → peito → pescoço → cabeça → orelhas; braço → antebraço → mão; coxa → canela → pé.
export interface Perna { u: number; l: number; hip: V3; kn: V3; an: V3; frente: boolean; s: number; r?: number }
export interface AnatQ {
  tipo: "quad"; pel: V3; meio: V3; peito: V3; nuca: V3; cab: V3; pernas: Perna[];
  cauda: number[]; ponta?: V3; // ponta da cauda (o último pedaço é dividido em dois)
  mand?: { at: V3; prims: Prim[]; abre?: number }; orelhas?: { at: V3; prims: Prim[] }[];
  L: number; W: number; H: number; leg: number;
}
export interface AnatB { tipo: "bi"; leg: number; H: number; W: number; D: number; sh: number; peito: V3; nuca: V3; cab: V3; pernas: Perna[]; bracos: { u: number; l: number; a: V3; e: V3; h: V3; s: number }[]; mao: number; solta?: boolean }
// corpo de qualquer outro feitio: diz os ossos que faltam, quem passa a pender deles, e como a pele se reparte
export interface AnatL { tipo: "livre"; novos: { nome: string; at: V3; pai: number | string; prims?: Prim[]; dono?: number | string }[]; filhos?: [number, string][]; pesos: (J: Record<string, number>) => Juntas["pesos"]; fino?: number; malha?: (string | number)[] /* ossos em malha própria: membro que encosta noutro sem grudar */ }
export type Anat = AnatQ | AnatB | AnatL;
export type Peso = [number, number];
export interface Juntas { J: Record<string, number>; pesos: (g: number, x: number, y: number, z: number) => Peso[]; dono: number[] }

const sm = (t: number) => { const x = max(0, min(1, t)); return x * x * (3 - 2 * x); };
export function articula(d: Def): Def {
  const a = d.anat;
  if (!a || d.juntas) return d;
  const bones: Bone[] = d.bones.map((b) => ({ ...b })), J: Record<string, number> = {}, dono = bones.map((b) => b.parent);
  const novo = (nome: string, at: V3, parent: number, prims: Prim[] = [], de = -1) => { J[nome] = bones.length; bones.push({ at, parent, prims }); dono.push(de); return J[nome]; };
  if (a.tipo === "livre") {
    for (const q of a.novos) novo(q.nome, q.at, typeof q.pai === "string" ? J[q.pai] : q.pai, q.prims ?? [], typeof q.dono === "string" ? J[q.dono] : q.dono ?? -1);
    for (const [i, n] of a.filhos ?? []) bones[i].parent = J[n];
    const soltas = Object.fromEntries(a.novos.filter((q) => q.dono === -2 && q.prims?.length).map((q) => [J[q.nome], a.fino ?? 0.7]));
    for (const m of a.malha ?? []) soltas[typeof m === "string" ? J[m] : m] = 0.9;
    return { ...d, bones, fino: Object.keys(soltas).length ? { ...soltas, ...d.fino } : d.fino, juntas: { J, pesos: a.pesos(J), dono } };
  }
  // tornozelo: dali pra baixo é a pata
  const pes = a.pernas.map((q, i) => novo("pe" + i, q.an, q.l));
  const peDe = new Map(a.pernas.map((q, i) => [q.l, { y: q.an[1], pe: pes[i], z: max(0.07 * (a.leg / 0.5), (q.r ?? 0) * 1.5) }] as const));
  let pesos: Juntas["pesos"];
  if (a.tipo === "quad") {
    const c1 = novo("lombo", a.meio, 0), c2 = novo("peito", a.peito, c1), pc = novo("pescoco", a.nuca, c2);
    bones[1].parent = pc;
    for (const q of a.pernas) if (q.frente) bones[q.u].parent = c2;
    // sela, carga e o que mais estiver preso no lombo acompanha a coluna
    d.bones.forEach((b, i) => { if (b.parent === 0 && i > 1 && !a.pernas.some((q) => q.u === i) && !a.cauda.includes(i)) bones[i].parent = b.at[2] > a.peito[2] ? c2 : b.at[2] > a.pel[2] + (a.meio[2] - a.pel[2]) * 0.5 ? c1 : 0; });
    if (a.mand) novo("mand", a.mand.at, 1, a.mand.prims, -2);
    a.orelhas?.forEach((o, i) => novo("orelha" + i, o.at, 1, o.prims, 1));
    const cu = a.cauda, fim = cu[cu.length - 1], tb = bones[fim]?.at, te = a.ponta;
    if (te) novo("ponta", [(tb[0] + te[0]) / 2, (tb[1] + te[1]) / 2, (tb[2] + te[2]) / 2], fim);
    const z0 = a.pel[2], z1 = a.meio[2], z2 = a.peito[2], nd: V3 = [0, a.cab[1] - a.nuca[1], a.cab[2] - a.nuca[2]], nl = nd[1] ** 2 + nd[2] ** 2 || 1, tl = te ? (te[0] - tb[0]) ** 2 + (te[1] - tb[1]) ** 2 + (te[2] - tb[2]) ** 2 || 1 : 1;
    pesos = (g, x, y, z) => {
      if (g === 0) {
        const s1 = sm((z - z0 - (z1 - z0) * 0.15) / ((z1 - z0) * 0.95)), s2 = sm((z - z1 - (z2 - z1) * 0.1) / ((z2 - z1) * 0.95));
        const n = z > z2 ? sm((((y - a.nuca[1]) * nd[1] + (z - a.nuca[2]) * nd[2]) / nl - 0.12) / 0.75) : 0, t = 1 - n;
        return [[0, (1 - s1) * t], [c1, s1 * (1 - s2) * t], [c2, s1 * s2 * t], [pc, n]];
      }
      const p = peDe.get(g);
      if (p) { const w = sm((p.y + p.z * 0.6 - y) / p.z); return w <= 0 ? [[g, 1]] : [[g, 1 - w], [p.pe, w]]; }
      if (te && g === fim) { const w = sm((((x - tb[0]) * (te[0] - tb[0]) + (y - tb[1]) * (te[1] - tb[1]) + (z - tb[2]) * (te[2] - tb[2])) / tl - 0.28) / 0.44); return w <= 0 ? [[g, 1]] : [[g, 1 - w], [J.ponta, w]]; }
      return [[g, 1]];
    };
  } else {
    const pe = novo("peito", a.peito, 1), pc = novo("pescoco", a.nuca, pe);
    if (a.solta) dono[2] = -2; // osso e pedra: a cabeça é peça solta, sem pele puxando
    bones[2].parent = pc;
    d.bones.forEach((b, i) => { if (b.parent === 1 && i > 2) bones[i].parent = b.at[1] > a.peito[1] - a.H * 0.05 ? pe : 1; });
    const maos = a.bracos.map((q, i) => novo("mao" + i, q.h, q.l)), braco = new Map(a.bracos.map((q, i) => [q.l, { q, m: maos[i] }] as const)), coxas = a.pernas.map((q) => q);
    pesos = (g, x, y, z) => {
      if (g === 1) {
        // a barra da roupa acompanha a coxa de cada lado; da cintura pra cima, a barriga vira peito
        const w = sm((y - a.leg - a.H * 0.24) / (a.H * 0.4)), n = sm((y - a.nuca[1] + 0.02) / (a.H * 0.16 + 0.02)) * (Math.abs(x) < a.W * 0.6 ? 1 : 0), barra = sm((a.leg - 0.02 - y) / (a.leg * 0.5 + 0.02)) * 0.62;
        if (barra > 0) { const l = sm(x / (a.W * 1.1) + 0.5), e = coxas.find((q) => q.s > 0)!.u, r = coxas.find((q) => q.s < 0)!.u; return [[1, 1 - barra], [e, barra * l], [r, barra * (1 - l)]]; }
        return [[1, (1 - w) * (1 - n)], [pe, w * (1 - n)], [pc, n]];
      }
      const p = peDe.get(g);
      if (p) { const w = sm((p.y + 0.035 - y) / 0.07); return w <= 0 ? [[g, 1]] : [[g, 1 - w], [p.pe, w]]; }
      const b = braco.get(g);
      if (b) {
        // passou do punho, ou está longe do braço (a arma): é da mão
        const { e, h } = b.q, v: V3 = [h[0] - e[0], h[1] - e[1], h[2] - e[2]], l2 = v[0] ** 2 + v[1] ** 2 + v[2] ** 2 || 1, t = ((x - e[0]) * v[0] + (y - e[1]) * v[1] + (z - e[2]) * v[2]) / l2, k = max(0, min(1, t));
        const longe = Math.hypot(x - e[0] - v[0] * k, y - e[1] - v[1] * k, z - e[2] - v[2] * k) - a.mao * 1.25, w = max(sm((t - 0.8) / 0.22), sm(longe / 0.03));
        return w <= 0 ? [[g, 1]] : [[g, 1 - w], [b.m, w]];
      }
      return [[g, 1]];
    };
  }
  // a boca abre: a mandíbula é uma malha à parte, em grão fino por causa dos dentes
  // (cabeça solta também é malha à parte: fundida no corpo, esticava em tiras quando rolava)
  const fino = J.mand !== undefined ? { ...d.fino, [J.mand]: 0.62 } : a.tipo === "bi" && a.solta ? { 2: 0.8, ...d.fino } : d.fino;
  return { ...d, bones, fino, juntas: { J, pesos, dono } };
}
