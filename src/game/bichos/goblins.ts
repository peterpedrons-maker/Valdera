import { carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, IV, PI, both, cos, dado, max, min, mistura, mvAll, sin, type Bone, type Def, type Pose, type V3 } from "./base";
import { biped, cinta, curva, type BipO, type Tronco } from "./gigantes";

// Goblin: a mesma gente em vários ofícios. Rosto, orelha com osso próprio, roupa e o jeito de se mexer ficam aqui; cada ofício é
// uma linha em ferrovale.ts ou pocos.ts. Rosto e mãos saem em grão fino (Def.fino).
export const PELE = "#86a84e", SOMB = "#47602c", CLARA = "#c6d08a", CO = "#5a3a26", MD = "#7a5434", FE = "#8a8a94", FED = "#4a4a54", LT = "#c8963a", LTT = "#f0cc6a";
export const FINO = { sz: 0.45 } as Partial<Prim>, RETO = { fac: 20, reto: true } as Partial<Prim>;
export interface Cara { c?: string; d?: string; l?: string; olho?: string; orelha?: number; nariz?: number; topo?: (y: number) => Prim[]; rasgo?: boolean; dente?: number; velho?: boolean; bravo?: number }
// tubo por uma curva, com a grossura mudando ao longo dela
export const tubo = (pts: V3[], n: number, r: (t: number) => number, col: string, k = 0.01, e: Partial<Prim> = {}): Prim[] => { const q = curva(pts, n); return q.slice(1).map((b, i) => cone(q[i], b, r(i / n), r((i + 1) / n), col, k, e)); };
const tonsG = (o: Cara) => { const c = o.c ?? PELE, d = o.d ?? SOMB, l = o.l ?? CLARA; return { c, d, l, c1: mistura(c, l, 0.35), m: mistura(c, d, 0.5), rosa: mistura(l, "#d87a6a", 0.55), nar: mistura(c, "#c86a4a", 0.24) }; };

// testa curta, pálpebra pesada em cima do olho grande, nariz que chega antes dele e um sorriso que sobe até a bochecha
export const goblin = (o: Cara = {}) => (y: number): Prim[] => {
  const { c, d, c1, m, nar } = tonsG(o), n = o.nariz ?? 1, r = 0.05, ol = o.olho ?? "#ffd84a", br = o.bravo ?? 1, rnd = dado(Math.round(n * 77 + (o.orelha ?? 1) * 31)), P = (v: V3): V3 => [v[0], v[1] + y, v[2]];
  const riso: V3[] = [[-0.118, 0.052, 0.092], [-0.092, 0.012, 0.128], [-0.05, -0.012, 0.152], [0, -0.02, 0.16], [0.05, -0.012, 0.152], [0.092, 0.014, 0.128], [0.12, 0.062, 0.09]].map((v) => P(v as V3)), fio = curva(riso, 12);
  return [
    // crânio largo e chato, maçã do rosto, focinho e o queixo em ponta
    ell(P([0, 0.135, -0.018]), [0.152, 0.115, 0.145], c, 0.05), ell(P([0, 0.06, 0.0]), [0.125, 0.1, 0.12], c, 0.05), ell(P([0, 0.022, 0.085]), [0.094, 0.058, 0.076], c, 0.04),
    ...both((s) => [ell(P([0.088 * s, 0.064, 0.078]), [0.052, 0.042, 0.05], c1, 0.04), cone(P([0.11 * s, 0.03, 0.02]), P([0.04 * s, -0.062, 0.095]), 0.04, 0.034, c, 0.04)]), ell(P([0, -0.07, 0.116]), [0.044, 0.036, 0.038], c1, 0.03),
    // boca: funda, com gengiva, dente de todo tamanho e o beiço de baixo
    ...fio.slice(1).map((b, i) => carve(cone(fio[i], b, 0.0135 + 0.005 * sin((i / 12) * PI), 0.0135 + 0.005 * sin(((i + 1) / 12) * PI), c), 0.006)), ...fio.slice(1).map((b, i) => paint(cone(fio[i], b, 0.0175, 0.0175, "#3a1016"))),
    ...fio.slice(2, 11).flatMap((b, i) => { const alto = i % 2 === 0, L = (0.022 + rnd() * 0.02) * (o.velho && rnd() < 0.4 ? 0 : 1), z = b[2] + 0.002, f = i === (o.dente ?? 6); return L ? [cone([b[0], b[1] + (alto ? 0.016 : -0.018), z - 0.006], [b[0] + (rnd() - 0.5) * 0.006, b[1] + (alto ? 0.016 - L : -0.018 + L), z + 0.006], 0.0098, 0.0028, f ? LTT : IV, 0.001)] : []; }),
    ...fio.slice(1).map((b, i) => cone([fio[i][0], fio[i][1] - 0.026, fio[i][2] - 0.002], [b[0], b[1] - 0.026, b[2] - 0.002], 0.0095 + 0.004 * sin((i / 12) * PI), 0.0095 + 0.004 * sin(((i + 1) / 12) * PI), c1, 0.012)),
    // olho: globo inteiro, íris com aro escuro, pupila de gato, pálpebra de cima caída pro nariz e a bolsa de baixo
    ...both((s) => {
      const e = P([0.07 * s, 0.122, 0.112]);
      return [ell(e, [r * 1.12, r * 1.02, r * 0.8], mistura(d, DK, 0.55), 0.006), ell([e[0], e[1], e[2] + 0.008], [r * 0.94, r * 0.9, r * 0.8], "#f6ecc8", 0.002), ell([e[0] - 0.004 * s, e[1] - 0.002, e[2] + 0.022], [r * 0.66, r * 0.7, r * 0.6], mistura(ol, "#7a3a10", 0.5), 0.001), ell([e[0] - 0.004 * s, e[1] - 0.002, e[2] + 0.0265], [r * 0.56, r * 0.6, r * 0.55], ol, 0.001), ell([e[0] - 0.005 * s, e[1] - 0.002, e[2] + 0.035], [r * 0.15, r * 0.42, r * 0.44], DK, 0), ell([e[0] + 0.011, e[1] + 0.014, e[2] + 0.047], [r * 0.15, r * 0.15, r * 0.1], "#ffffff", 0),
        cone([e[0] - r * 0.95 * s, e[1] + r * (0.72 - 0.34 * br), e[2] + 0.018], [e[0] + r * 1.1 * s, e[1] + r * (0.72 + 0.3 * br), e[2] - 0.004], r * 0.42, r * 0.36, m, 0.006), tubo([[e[0] - r * 0.9 * s, e[1] - r * 0.7, e[2] + 0.016], [e[0], e[1] - r * 1.02, e[2] + 0.018], [e[0] + r * s, e[1] - r * 0.62, e[2] - 0.004]], 5, () => r * 0.2, m, 0.01),
        // sobrancelha de osso, que sobe pra fora
        tubo([P([0.012 * s, 0.158 - 0.012 * br, 0.142]), P([0.07 * s, 0.183, 0.128]), P([0.135 * s, 0.205 + 0.008 * br, 0.07])], 6, (t) => 0.026 - 0.012 * t, c, 0.018)].flat();
    }),
    // nariz: ponte fina, corpo comprido e a ponta gorda caída, com as asas e o furo
    ...tubo([P([0, 0.128, 0.128]), P([0, 0.112, 0.17]), P([0.002, 0.088, 0.17 + 0.075 * n]), P([0, 0.036, 0.172 + 0.105 * n]), P([-0.003, 0.0, 0.166 + 0.092 * n])], 12, (t) => 0.021 + 0.017 * sin(min(1, t * 1.25) * PI * 0.62) + (t > 0.62 ? 0.008 * sin(((t - 0.62) / 0.38) * PI) : 0) - (t > 0.9 ? 0.012 : 0), nar, 0.014),
    ...both((s) => [ell(P([0.03 * s, 0.072, 0.17]), [0.022, 0.018, 0.026], nar, 0.012), paint(ell(P([0.034 * s, 0.058, 0.185]), [0.01, 0.009, 0.012], "#3a2018"))]), ell(P([0.018, 0.108, 0.168 + 0.062 * n]), [0.0095, 0.0095, 0.0095], m, 0.004),
    // ruga na testa
    ...[0, 1].map((i) => carve(tubo([P([-0.06, 0.206 + i * 0.022, 0.112 - i * 0.02]), P([0, 0.198 + i * 0.022, 0.128 - i * 0.02]), P([0.06, 0.206 + i * 0.022, 0.112 - i * 0.02])], 1, () => 0.004, c)[0], 0.008)),
    ...(o.topo?.(y) ?? []),
  ];
};
// a orelha é um osso: folha comprida, com a concha por dentro, um rasgo de briga e a argola
export const orelhas = (o: Cara = {}, hs = 1) => (cab: V3): Bone[] => {
  const { c, c1, rosa, m } = tonsG(o), er = o.orelha ?? 1;
  void hs;
  return [1, -1].map((s) => {
    const p = (x: number, y: number, z: number): V3 => [s * (0.122 + x * er), y, z], eixo: V3[] = [p(0, 0.112, -0.012), p(0.1, 0.15, -0.03), p(0.21, 0.182, -0.07), p(0.34, 0.2, -0.135)];
    const L = (t: number) => 0.036 + 0.036 * sin(min(1, t * 1.5 + 0.12) * PI * 0.55) * (1 - t) ** 0.35 - 0.066 * max(0, t - 0.35) ** 1.15, frente = (v: V3, k: number): V3 => [v[0], v[1], v[2] + k];
    const prims: Prim[] = [
      ...tubo(eixo, 12, (t) => max(0.005, L(t)), c, 0.012, { sz: 0.42 }), ...tubo(eixo.map((v) => frente([v[0], v[1] + 0.012, v[2]], 0.008)), 12, (t) => max(0.004, L(t) * 0.92), c, 0.008, { sz: 0.34 }),
      ...tubo([frente(eixo[0], 0.022), frente(eixo[1], 0.026), frente(eixo[2], 0.021)], 8, (t) => 0.02 + 0.014 * sin(t * PI) - 0.012 * t, c, 0, {}).map((q) => carve(q, 0.012)), ...tubo([frente(eixo[0], 0.016), frente(eixo[1], 0.018), frente(eixo[2], 0.012)], 8, (t) => 0.03 + 0.016 * sin(t * PI) - 0.018 * t, rosa, 0).map(paint),
      ell(p(0.01, 0.098, 0.016), [0.026, 0.022, 0.018], c1, 0.012), ...tubo([p(0.03, 0.135, 0.01), p(0.12, 0.165, -0.01), p(0.2, 0.182, -0.05)], 5, (t) => 0.006 - 0.003 * t, m, 0.006),
      ...(o.rasgo ? [carve(ell(p(0.17 + 0.03 * s, 0.128, -0.05), [0.022, 0.03, 0.06], c), 0.004), ...(s > 0 ? [ring(p(0.09, 0.098, -0.02), 0.026, 0.007, LTT, 0.001), ring(p(0.13, 0.108, -0.034), 0.02, 0.006, LTT, 0.001)] : [])] : []),
    ];
    return { at: [cab[0] + 0.12 * s, cab[1] + 0.115, cab[2] - 0.012] as V3, parent: 2, prims: mvAll(prims, cab) };
  });
};
// camisa clara no meio, colete com a beirada grossa, botão, cinto e a barra da túnica
export const colete = (c: string, c2: string, o: { botao?: string; barra?: number; saia?: string } = {}) => (g: Tronco): Prim[] => {
  const { sh, W, D, hip, em } = g, esc = mistura(c, "#1a1014", 0.32), col = o.saia ?? c;
  return [
    paint(ell([0, sh - 0.12, -0.03], [W * 1.6, 0.36, D * 2.1], c)), paint(ell([0, sh - 0.14, D * 1.25], [W * 0.34, 0.32, D * 0.8], c2)),
    ...both((s) => cinta(g, [[W * 0.24 * s, sh + 0.075], [W * 0.33 * s, sh - 0.06], [W * 0.31 * s, hip + 0.1]], 0.015, esc)), ...[0, 1].flatMap((i) => { const e = em(-W * 0.36, sh - 0.12 - i * 0.075); return [ell([e[0], e[1], e[2] + 0.012], [0.015, 0.015, 0.009], o.botao ?? LTT, 0.002)]; }),
    // túnica: sai do cinto e abre em pregas
    { kind: "saia", c: [0, hip + 0.075, 0], len: o.barra ?? 0.17, r: W * 0.9, flare: W * 0.26, sz: (D * 1.12) / W, n: 9, amp: 0.016, liso: true, hem: 0.014, color: col, edge: mistura(col, "#1a1014", 0.4), fundo: "#241812", k: 0.01 } as Prim,
    ring([0, hip + 0.085, 0.004], W * 0.96, 0.024, CO, 0.004, { sz: (D * 1.12) / W } as Partial<Prim>), ...((e) => [ring([e[0], e[1], e[2] + 0.03], 0.0, 0.001, CO, 0), ell([0, hip + 0.085, e[2] + 0.018], [0.036, 0.031, 0.012], LT, 0.003), ell([0, hip + 0.085, e[2] + 0.028], [0.018, 0.015, 0.01], CO, 0.002)])(em(0, hip + 0.085)),
  ];
};
export const bota = (cor: string, r = 0.07) => (_s: number, k: V3, f: V3): Prim[] => [cone([k[0], k[1] - 0.02, k[2]], [f[0], f[1] + 0.05, f[2]], r * 0.92, r, cor, 0.008), ring([k[0], k[1] - 0.025, k[2] + 0.002], r * 0.95, 0.016, mistura(cor, "#ffffff", 0.18), 0.004)];

// ------------------------------------------------------------------------------------------------ o jeito de se mexer
const suave = (t: number) => { const x = max(0, min(1, t)); return x * x * (3 - 2 * x); }, solta = (t: number) => 1 - (1 - max(0, min(1, t))) ** 3;
// um tranco de vez em quando (a orelha que mexe sozinha, a fungada): 0 quase sempre, 1 no pico
const tique = (t: number, cada: number, dura: number, fase = 0) => { const x = (t + fase) % cada; return x < dura ? sin((x / dura) * PI) : 0; };
// dobra os joelhos e desce o corpo junto, com o pé no lugar. `a` é o ângulo da coxa
export function agacha(p: Pose, leg: number, a: number, b = a) {
  p.B[7].rotation.x -= a, (p.B[8].rotation.x += a * 1.85), (p.B[9].rotation.x -= b), (p.B[10].rotation.x += b * 1.85);
  p.root.position.y -= leg * 0.5 * (2 - cos(a) - cos(a * 0.85) + (2 - cos(b) - cos(b * 0.85))) * 0.5;
}
export type Oficio = "bate" | "joga" | "vara" | "nada";
export const gestoGoblin = (o: { leg: number; oficio: Oficio; peso?: number; na?: boolean }): Def["anim"] => (p) => {
  const { t, phase, run, st, k, B, root } = p, s = sin(phase), c = cos(phase), pe = o.peso ?? 1, par = 1 - run, seg = p.s ?? 0;
  const morto = st === "dead", arma = st === "windup" ? suave(k * 1.15) : 0, bate = st === "strike" ? solta(k) : 0, dor = st === "hit" ? 1 - k : 0, temR = o.oficio !== "nada" || !!o.na;
  const troca = sin(t * 0.55 / pe), olha = suave((sin(t * 0.7) + 0.35) * 2) - suave((sin(t * 0.43 + 2) + 0.35) * 2), fun = tique(t, 5.3, 0.5), res = sin((t * 2.1) / pe);
  root.position.set(0, 0, 0), root.rotation.set(0, 0, 0);
  // passada miúda e quicada: o corpo sobe duas vezes por ciclo, o quadril gira e o peito gira ao contrário
  root.position.y = (Math.abs(s) * 0.055 - 0.02) * run, root.position.x = troca * 0.018 * par;
  E(B[0], 0.05 * run, s * 0.16 * run, c * 0.07 * run + troca * 0.045 * par);
  E(B[1], 0.05 + run * 0.2 + res * 0.022, -s * 0.3 * run + troca * 0.05 * par, -troca * 0.06 * par - c * 0.05 * run);
  E(B[2], -0.03 - run * 0.16 + fun * -0.16 + res * 0.012, olha * 0.5 * par + s * 0.12 * run, sin(t * 0.9) * 0.06 * par + olha * 0.1 * par);
  E(B[7], -s * 0.82 * run - max(0, c) * 0.2 * run, 0, 0.05 * par), E(B[8], (0.1 + max(0, c) * 1.25) * run), E(B[9], s * 0.82 * run - max(0, -c) * 0.2 * run, 0, -0.05 * par), E(B[10], (0.1 + max(0, -c) * 1.25) * run);
  E(B[3], s * 0.75 * run - 0.08, 0, 0.1 + res * 0.02 + run * 0.1), E(B[4], -0.42 - 0.5 * run + s * 0.2 * run);
  E(B[5], temR ? -s * 0.34 * run - 0.2 : -s * 0.75 * run - 0.08, 0, -0.1 - res * 0.02 - run * 0.08), E(B[6], temR ? -0.95 - 0.15 * run + res * 0.03 : -0.42 - 0.5 * run - s * 0.2 * run);
  // coça a barriga de vez em quando
  const coca = par * tique(t, 9.1, 1.6, 3) * (st === "idle" || st === "wander" ? 1 : 0);
  B[3].rotation.x -= coca * 0.35, B[3].rotation.z -= coca * 0.25, (B[4].rotation.x -= coca * (0.9 + sin(t * 17) * 0.12)), (B[4].rotation.z -= coca * 0.5);
  agacha(p, o.leg, 0.14 * par * pe + 0.05 * (res * 0.5 + 0.5) * par);
  // orelha: atrasa na passada, cai pra trás correndo, levanta no susto e no ataque, desaba na dor
  let cai = -0.1 * run + 0.05 * sin(t * 1.3), vai = 0.25 * run, solo = tique(t, 3.7, 0.28), solo2 = tique(t, 4.9, 0.28, 1.4);
  cai += cos(2 * phase - 0.9) * 0.2 * run;
  if (arma) {
    const v = arma, tr = k > 0.6 ? sin(t * 46) * 0.02 : 0;
    agacha(p, o.leg, 0.42 * v), (cai += 0.4 * v), (vai -= 0.3 * v);
    if (o.oficio === "joga") {
      // peso na perna de trás, braço lá atrás, a outra mão apontando pra onde vai cair
      E(B[1], -0.34 * v, -0.75 * v, 0.1 * v + tr), E(B[2], 0.24 * v, 0.66 * v, 0), E(B[5], 0.4 - 1.9 * v, -0.3 * v, -0.9 * v), E(B[6], -0.7 - 1.1 * v), E(B[3], -1.45 * v, 0.2 * v, 0.1), E(B[4], -0.15), (B[7].rotation.x -= 0.4 * v), (root.position.z = -0.08 * v);
    } else if (o.oficio === "vara") {
      E(B[1], -0.2 * v, -0.35 * v, tr), E(B[2], 0.1 * v, 0.3 * v), E(B[5], -2.2 * v, 0, -0.25 * v), E(B[6], -0.95 + 0.5 * v), E(B[3], -0.7 * v, 0, 0.75 * v), E(B[4], -0.9 * v);
    } else E(B[1], -0.3 * v, -0.62 * v, 0.12 * v + tr), E(B[2], 0.22 * v, 0.54 * v, 0), E(B[5], -2.5 * v, -0.2 * v, -0.42 * v), E(B[6], -0.95 - 0.55 * v), E(B[3], -1.05 * v, 0.35 * v, 0.25 * v), E(B[4], -0.7 * v), (root.position.z = -0.07 * v);
  }
  if (st === "strike") {
    // o corpo inteiro vai junto: tronco destorce, perna da frente avança, o braço passa do ponto
    const v = bate, x = 1 - v;
    root.position.z = 0.26 * v - 0.07 * x, agacha(p, o.leg, 0.5 * v + 0.3 * x, 0.12 + 0.2 * x), (cai -= 0.35 * v), (vai += 0.55 * v);
    if (o.oficio === "joga") E(B[1], -0.34 + 0.98 * v, -0.75 + 1.4 * v, 0), E(B[2], 0.2 - 0.6 * v, 0.6 - 1.1 * v), E(B[5], -1.5 - 1.1 * sin(v * PI * 0.5) + 2.0 * v, 0, -0.9 * x), E(B[6], -1.8 + 1.65 * v), E(B[3], -1.45 * x + 0.7 * v, 0, 0.35), E(B[4], -0.5), (B[9].rotation.x += 0.5 * v);
    else if (o.oficio === "vara") E(B[1], -0.2 + 0.72 * v, -0.35 + 0.35 * v), E(B[2], -0.2 * v, 0.3 * x), E(B[5], -2.2 + 1.5 * v, 0, -0.25 * x), E(B[6], -0.45 + 0.15 * v), E(B[3], 0.4 * v - 0.7 * x, 0, 0.7), E(B[4], -0.5), (root.position.y -= 0.03 * sin(v * PI));
    else E(B[1], -0.3 + 0.98 * v, -0.62 + 1.2 * v, -0.1 * v), E(B[2], 0.22 - 0.72 * v, 0.54 - 0.95 * v), E(B[5], -2.5 + 2.55 * v, 0.1 * v, -0.42 * x + 0.12 * v), E(B[6], -1.5 + 1.3 * v), E(B[3], -1.05 * x + 0.75 * v, 0, 0.45), E(B[4], -0.7);
  }
  if (dor > 0) B[1].rotation.x -= 0.5 * dor, (B[1].rotation.y += 0.3 * dor), (B[2].rotation.x -= 0.42 * dor), (B[2].rotation.z += 0.3 * dor), (B[3].rotation.z += 0.8 * dor), (B[5].rotation.z -= 0.6 * dor), (root.position.z -= 0.12 * dor), (cai -= 0.9 * dor), agacha(p, o.leg, 0.3 * dor);
  if (morto) {
    // joelho cede, roda e cai de costas; bate no chão, quica um dedo e a orelha chega por último
    const j = suave(seg / 0.22), q = suave((seg - 0.14) / 0.34), qui = seg > 0.48 ? Math.abs(sin((seg - 0.48) * 11)) * Math.exp(-(seg - 0.48) * 7) : 0, fim = suave((seg - 0.3) / 0.4);
    E(B[1], -0.35 * j + 0.2 * q, 0.3 * q), E(B[2], -0.5 * j + 0.75 * q, 0.55 * q, 0.2 * q), E(B[3], -1.5 * j + 0.5 * q, 0, 0.6 + 0.75 * q), E(B[4], -0.7 + 0.35 * q), E(B[5], -1.7 * j + 0.9 * q, 0, -0.7 - 0.5 * q), E(B[6], -0.8 + 0.4 * q);
    E(B[7], -1.0 * j + 0.25 * q, 0, 0.2 * q), E(B[8], 1.3 * j - 0.45 * q), E(B[9], -0.8 * j + 0.55 * q, 0, -0.22 * q), E(B[10], 1.35 * j - 0.95 * q);
    root.position.set(0, -o.leg * 0.42 * j * (1 - q) + (0.12 * q + qui * 0.07) * 1, -0.1 * j - 0.1 * q), root.rotation.set(-1.45 * q + qui * 0.12, 0, 0.16 * q);
    cai = 0.55 * (1 - fim) - 0.5 * fim, vai = -0.4 * q, solo = solo2 = 0;
  }
  if (B[12]) E(B[11], 0, -vai - solo * 0.4, cai + solo * 0.3), E(B[12], 0, vai + solo2 * 0.4, -cai - solo2 * 0.3);
};
// ------------------------------------------------------------------------------------------------ montagem
export type Gob = Partial<BipO> & { cara?: Cara; oficio?: Oficio; peso?: number };
export function gob(o: Gob): Def {
  const cara: Cara = { c: o.c, d: o.d, l: o.l, ...o.cara }, { c, d, l, c1, m, nar } = tonsG(cara), leg = o.leg ?? 0.29, hs = o.hs ?? 1.42;
  return biped({
    c, d, l, belly: 0.4, T: [0.215, 0.38, 0.165], leg, lr: 0.078, arm: [0.5, 0.074, 0.06], hand: 0.08, neck: 0.1, hs, voxel: 0.0145, fino: { 2: 0.5, 4: 0.55, 6: 0.55, 11: 0.62, 12: 0.62 }, verruga: 0, scale: 1.16, vestido: true, couro: 9, pele: [c1, m, nar],
    gesto: gestoGoblin({ leg, oficio: o.oficio ?? "bate", peso: o.peso, na: !!o.R }), mais: orelhas(cara, hs), legs: bota(CO), ...o, tex: { [LT]: 3, [LTT]: 3, [FE]: 3, [FED]: 3, [c1]: 9, [m]: 9, [nar]: 9, ...o.tex }, head: goblin(cara),
  });
}
