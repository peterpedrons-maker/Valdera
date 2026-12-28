// Brejo Fundo (níveis 28–36): 780 × 780 m de várzea alagada.
// Nas contas daqui, `lz` = z local (sul = +390; norte = −390). Chega-se pelo norte, pela estrada que afundou na saída da Mata do Breu.
//
//   Isto era a Várzea: arroz, gado, cana, um moinho e uma vila. Sessenta anos atrás os arcos do império caíram lá em cima, na Estrada Velha.
//   A fonte secou, o ribeirão secou, a lagoa da Baixada secou. A água não sumiu: achou outro caminho, e desceu toda pra cá.
//   No verão da grande seca a Várzea era o único lugar com água. O moleiro, Januário, fechou a comporta pra não perder uma gota, e a vila
//   bateu palma. O moinho rodou dia e noite. A água subia um palmo por semana, e ninguém achou ruim, até entrar na primeira cozinha.
//   Quando ele foi abrir, a manivela já estava três braças abaixo. Levou onze anos mergulhando pra chegar nela, e abriu. O brejo baixou um
//   palmo e parou no dia seguinte. A vila nunca acreditou que ele abriu.
//   Abriu. O que tapa a saída é outra coisa: um filhote de jacaré que viveu no tanque do moinho, pra criança ver. Ele gosta de deitar
//   na boca da comporta, porque é por ali que o peixe passa. Ninguém mais dava comida, então ele foi atrás.
//   Terra seca não sobrou nem pra enterrar: os mortos da Várzea foram em canoa, amarrados numa estaca. E canoa solta.
//
// Do norte pro sul: o Porto das Estacas, o arrozal, as talhas; o varal dos catadores, a eira, o curral; o enterro das canoas, a vila debaixo
// d'água, o alambique; os tanques, a jangada, o coreto; e no fundo o dique que não segurou, o moinho e a comporta.
import { MEIO, faixaDe } from "./faixas";
import { fora, mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import { ILHAS } from "./ilhas";
import { ninhos, type Modo, type Renda, type SpawnZone, type Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const FZ = MEIO.brejo;
export const FHALF = 390;
const I = ILHAS.brejo;
export const naBrejo = (z: number) => faixaDe(z) === 5;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.071 + z * 0.059 + 0.4) * Math.cos(x * 0.053 - z * 0.077 + 1.9) + Math.sin(x * 0.033 - z * 0.029 + 2.2) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos: o que a vila levantou acima da água, um dique por vez
export const NORTE_F = -5; // x por onde se chega
const L = (...l: P2[]): P2[] => l.map(([x, z]) => I.leva(x, z));
// os lugares que vieram com o mapa grande
export const NOVOS_F = {
  canavial: [-76, -330], pitus: [84, -330], farinha: [-236, -322], ponte: [64, -166], escola: [-66, -66], garcas: [324, -204], celeiro: [222, -16], mangue: [-334, 244],
  sino: [-70, 146], arado: [66, 150], sangradouro: [270, 290], prego: [-204, 330], casca: [92, 292], dona: [-304, 326], tabuado: [300, 132],
} satisfies Record<string, P2>;
const N = NOVOS_F;
export const VOLTAS_F: Volta[] = amarra([
  { kind: "road", w: 2.0, p: [...L([-5, -138], [-5, -122], [-3, -106]), [6, -312], [0, -258], [-18, -186], [-6, -108], [15, -30], [0, 54], [-20, 138], [-12, 216], [4, 290], [7, 330], ...L([2, 92], [2, 102])] }, // o aterro: a estrada velha, até a comporta
  { kind: "lane", w: 1.6, p: [[0, -260], [50, -254], [96, -247], ...L([18, -88], [34, -87], [58, -87], [80, -87])] }, // → porto
  { kind: "path", w: 1.2, p: [...L([80, -87], [92, -78]), [238, -196], [264, -150], ...L([92, -38])] }, // porto → curral
  { kind: "path", w: 1.2, p: [...L([92, -38], [82, -33]), [220, -84], [180, -90], ...L([54, -29], [44, -30], [34, -28]), [70, -78], [2, -76]] }, // curral → eira → aterro
  { kind: "path", w: 1.2, p: [...L([92, -38]), [304, -66], [312, -20], ...L([97, 2], [96, 12], [98, 22]), [306, 90], N.tabuado, [290, 160], [254, 188], ...L([70, 71], [62, 72], [54, 74]), [130, 234], [66, 238], [-6, 238]] }, // curral → alambique → Tabuado → coreto → aterro
  { kind: "path", w: 1.2, p: [...L([96, 12], [86, 16]), [234, 62], [190, 82], ...L([57, 29], [48, 30], [38, 29]), [90, 78], [40, 70], [-3, 66]] }, // alambique → jangada → aterro
  { kind: "path", w: 1.2, p: [[-3, -274], [-60, -286], ...L([-36, -94], [-46, -92], [-56, -88]), [-190, -256], [-236, -226], ...L([-85, -72], [-92, -70], [-91, -60]), [-268, -164], [-216, -140], ...L([-56, -44], [-46, -44], [-36, -45]), [-80, -138], [-10, -132]] }, // arrozal → talhas → varal
  { kind: "path", w: 1.2, p: [[-268, -164], [-304, -112], [-292, -74], ...L([-92, -14], [-85, -8]), [-230, -4], [-186, 34], ...L([-56, 15], [-46, 14], [-34, 14]), [-76, 44], [-2, 46]] }, // → canoas → várzea velha
  { kind: "path", w: 1.2, p: [...L([-92, -14]), [-310, 16], [-314, 80], ...L([-97, 42], [-94, 50], [-88, 58]), [-240, 212], [-190, 252], ...L([-48, 91], [-38, 92], [-28, 92]), [-60, 292], [4, 312]] }, // → tanques → dique → comporta
  { kind: "path", w: 1.1, p: [...L([62, 72]), [206, 262], [182, 312], [124, 346], ...L([58, 107], [46, 108])] }, // → moinho
  // ---- com o mapa grande
  { kind: "path", w: 1.05, p: [[4, -330], [-34, -338], N.canavial, [-110, -314], [-132, -286]] }, // canavial → arrozal
  { kind: "path", w: 1.05, p: [[5, -318], [44, -328], N.pitus, [118, -300], [130, -262]] }, // cercado de pitus → porto
  { kind: "path", w: 1.05, p: [[-150, -272], [-190, -302], N.farinha, [-274, -290], [-284, -246], [-276, -216]] }, // casa de farinha → talhas
  { kind: "path", w: 1.05, p: [[-17, -176], [24, -170], N.ponte, [100, -146], [126, -100]] }, // ponte caída → eira
  { kind: "path", w: 1.05, p: [[4, -58], [-30, -62], N.escola, [-100, -90], [-124, -126]] }, // escola → varal
  { kind: "path", w: 1.05, p: [[222, -220], [270, -218], N.garcas, [330, -160], [290, -122]] }, // ninhal das garças
  { kind: "path", w: 1.05, p: [[184, -88], [206, -54], N.celeiro, [234, 24], [240, 58]] }, // celeiro à deriva
  { kind: "path", w: 1.05, p: [[-284, 160], [-320, 200], N.mangue, [-316, 280], N.dona, [-262, 334], N.prego, [-150, 312], [-122, 284]] }, // tanques → mangue → poço da Dona → prego → dique
  { kind: "path", w: 1.05, p: [[-18, 150], [-44, 150], N.sino, [-110, 118], [-134, 66]] }, // capela → várzea
  { kind: "path", w: 1.05, p: [[-17, 158], [26, 156], N.arado, [104, 128], [134, 96]] }, // lavoura funda → jangada
  { kind: "path", w: 1.05, p: [[264, 184], [286, 236], N.sangradouro, [236, 300], [196, 290]] }, // sangradouro
  { kind: "path", w: 1.05, p: [[4, 286], [44, 296], N.casca, [130, 318], [142, 338]] }, // ninho do jacaré → moinho
], FHALF, 30);
export const { caminho, noCaminho } = tracado(VOLTAS_F, FHALF, FZ, { x: () => 1e4, w: 2 }, 1);

// ------------------------------------------------------------------ água e lama. Na água não se entra: ela é barreira e lugar de
// pescar. O que se pisa é o chão encharcado em volta (`umido`) e, no máximo, a beirinha molhada (BEIRA)
export const NIVEL = -0.05; // altura da água: um tantinho abaixo do chão seco
export const BEIRA = 0.45; // metros de margem molhada em que ainda se pisa
const LAMA = 2.75; // largura da faixa de lama entre o seco e a água
// o canal do moinho: do poço do porto até a comporta, no sul. Nas pontas é o de sempre; no meio, passa por entre os lugares
const canal0 = (lz: number) => 26 * smooth((40 - lz) / 90) + 17 + 7 * Math.sin(lz / 17) - 15 * smooth((lz - 70) / 34);
const PORTO = I.desl("porto"), SUL = I.desl("sul"), CN = -190, CS = 346;
const CANAL: P2[] = [[CN, canal0(CN - PORTO[1]) + PORTO[0]], [-140, 190], [-80, 212], [-20, 196], [40, 222], [100, 206], [160, 142], [220, 104], [280, 66], [326, 34], [CS, canal0(CS - SUL[1]) + SUL[0]]]; // z local, x
export const canalX = tabela((lz: number) => {
  if (lz <= CN) return canal0(lz - PORTO[1]) + PORTO[0];
  if (lz >= CS) return canal0(lz - SUL[1]) + SUL[0];
  let i = 0;
  while (lz > CANAL[i + 1][0]) i++;
  const [a, x] = CANAL[i], [b, y] = CANAL[i + 1], t = (lz - a) / (b - a);
  return x + (y - x) * (t * 0.35 + smooth(t) * 0.65) + 3 * Math.sin((lz - CN) / 13) * smooth((lz - CN) / 30) * smooth((CS - lz) / 30);
});
// poços fundos: x, z, raio x, raio z
const POCOS: [number, number, number, number][] = [...([
  [60, -51, 27, 11], [28, -58, 15, 9], // o poço do porto
  [-28, -68, 15, 10], [-66, -64, 13, 9], [-50, -114, 22, 7], [50, -118, 26, 6],
  [-68, -24, 14, 11], [-28, -20, 16, 13], [-48, 39, 19, 8], [-78, 30, 9, 11], [-22, 36, 11, 10],
  [68, -4, 16, 14], [30, 2, 11, 11], [116, -60, 8, 14], [76, 46, 15, 9], [48, 52, 13, 9], [112, 74, 9, 16], [22, 50, 8, 10],
  [-116, -4, 8, 18], [-68, 50, 12, 11], [-36, 62, 15, 13], [-34, 74, 21, 6], [-102, 86, 14, 14], [-50, 114, 26, 6], [70, 104, 18, 10], [22, 104, 9, 14],
] as [number, number, number, number][]).map(([x, z, a, b]): [number, number, number, number] => [...I.junto(x, z), a, b]),
  // o que a água tomou entre um lugar e outro
  [-60, -232, 34, 20], [60, -214, 26, 16], [-196, -196, 26, 22], [-330, -190, 22, 26], [-330, -290, 26, 24], [-150, -352, 34, 12], [30, -362, 16, 14], [150, -346, 34, 16], [250, -300, 38, 22], [300, -262, 24, 18], [340, -90, 16, 30], [250, -160, 14, 16],
  [70, -124, 24, 14], [66, -30, 30, 22], [-60, -14, 34, 16], [-110, -36, 26, 16], [-190, -70, 34, 24], [-220, 90, 34, 26], [-340, 20, 14, 34], [-200, 160, 32, 24], [-60, 96, 30, 16], [60, 104, 28, 16], [120, 176, 24, 20], [66, 196, 34, 18],
  [250, 110, 22, 20], [336, 60, 16, 20], [340, 190, 18, 26], [310, 240, 18, 20], [226, 340, 30, 16], [320, 330, 22, 20], [60, 262, 26, 12], [-60, 216, 32, 22], [-150, 222, 26, 16], [-270, 262, 22, 18], [-250, 296, 24, 14], [-110, 346, 36, 14], [-344, 300, 14, 20], [-50, 336, 24, 14],
];
// chão que a vila aterrou ou que sempre foi alto: aqui a água não entra (x, z, raio)
export const SECO: [number, number, number][] = [...([
  [42, -86, 15], [58, -86, 18], [74, -86, 16], [86, -84, 7], [44, -72, 8], [57, -72, 7], [69, -72, 9], // o porto
  [-46, -92, 5], [-92, -70, 8], [92, -38, 7], [-46, -44, 9], [44, -30, 11], [-92, -14, 6], [96, 12, 10], [-94, 50, 7], [48, 30, 5], [62, 72, 8], [-38, 92, 6], [47, 108, 4], [2, 98, 7],
] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.junto(x, z), q]),
  ...Object.entries(NOVOS_F).flatMap(([k, [x, z]]): [number, number, number][] => (k === "tabuado" ? [[286, 128, 17], [312, 128, 17], [300, 142, 18], [318, 152, 9]] : [[x, z - 3, 10]])),
];
// passagens de tábua por cima do fundo: ponta a ponta e meia-largura
export const CAIS0: [number, number, number, number, number][] = [[57, -70, 57, -48, 1.6], [46, -56, 57, -56, 1.1]]; // medidas antigas
export const CAIS = CAIS0.map(([ax, az, bx, bz, w]): [number, number, number, number, number] => [...I.junto(ax, az), ...I.junto(bx, bz), w]);
const G = FHALF + 24, GN = G * 2 + 1;
let grade: Float32Array | null = null, crua: Float32Array, molhado: Float32Array, feito: Uint8Array; // crua: a água que haveria ali se ninguém tivesse aterrado o caminho
// o que tem que ficar firme: cada ninho e o carreiro dele até o caminho, e os lugares em que se vive ou se luta com espaço (cápsulas: ponta, ponta, raio)
function firmes() {
  const l: [number, number, number, number, number][] = LIVRES.map(([x, z, r]) => [x, z, x, z, r]);
  for (const q of BREJO_ZONES) for (const [nx, nz] of ninhos(q)) {
    const x = nx, z = nz - FZ;
    let b: P2 = [x, z], bd = 1e9;
    for (const v of VOLTAS_F) for (let k = 0; k + 1 < v.p.length; k++) {
      const [ax, az] = v.p[k], dx = v.p[k + 1][0] - ax, dz = v.p[k + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) (bd = d), (b = [ax + dx * t, az + dz * t]);
    }
    l.push([x, z, x, z, 3.6], [x, z, b[0], b[1], 2.4]);
  }
  return l;
}
const LIVRES: [number, number, number][] = [...([[58, -86, 32], [58, -58, 16], [NORTE_F, -118, 9], [2, 103, 14], [49, 107, 8]] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.junto(x, z), q]),
  [-236, 246, 8], [244, 246, 8], [300, 134, 30], ...Object.values(NOVOS_F).map(([x, z]): [number, number, number] => [x, z, 9])];
// cada pedaço do mapa só olha o que passa perto dele
const CEL = 16, CN2 = Math.ceil((FHALF + 40) / CEL) * 2, naCelula = (x: number, lz: number) => (Math.floor(lz / CEL) + CN2 / 2) * CN2 + Math.floor(x / CEL) + CN2 / 2;
let perto: { f: [number, number, number, number, number][]; p: typeof POCOS; s: typeof SECO }[] | null = null;
function reparte() {
  const f = firmes();
  return Array.from({ length: CN2 * CN2 }, (_, k) => {
    const cx = ((k % CN2) - CN2 / 2 + 0.5) * CEL, cz = (Math.floor(k / CN2) - CN2 / 2 + 0.5) * CEL;
    return {
      f: f.filter(([ax, az, bx, bz, r]) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L)) : 0; return Math.hypot(cx - ax - dx * t, cz - az - dz * t) < r + 16; }),
      s: SECO.filter(([x, z, q]) => Math.hypot(cx - x, cz - z) < q + 30),
      p: POCOS.filter(([x, z, rx, rz]) => Math.hypot((cx - x) / (rx + 14), (cz - z) / (rz + 14)) < 1.7),
    };
  });
}
// a água de verdade, a partir do quanto o chão é encharcado: longe do que é firme, o charco inteiro afunda
const raiz = (a: number, b: number) => Math.sqrt(a * a + b * b), LONGE: [number, number, number] = [-10, -9, -7];
function alaga(u: number, x: number, lz: number, seco: number, firme: [number, number, number, number, number][]): number {
  let livre = seco;
  for (const [ax, az, bx, bz, r] of firme) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (lz - az) * dz) / L)) : 0;
    livre = Math.min(livre, raiz(x - ax - dx * t, lz - az - dz * t) - r);
  }
  return u - LAMA + 3.8 * smooth(livre / 2.6) * smooth((u + 0.3) / 0.9);
}
const onda = I.mistura((x, lz) => Math.sin(x * 0.62 + lz * 0.21) * 0.8 + Math.sin(lz * 0.55 - x * 0.17) * 0.8 + Math.sin((x + lz) * 1.1) * 0.35), charco = I.mistura(ruido);
function conta(x: number, lz: number): [number, number, number] {
  const e = fora("brejo", x, lz);
  if (e > 14 && Math.abs(lz) < FHALF - 44) return LONGE; // encosta fechada
  const wob = onda(x, lz), aqui = (perto ??= reparte())[naCelula(x, lz)];
  let f = 3 - Math.abs(x - canalX(lz)) - Math.max(0, -48 + PORTO[1] - lz) * 0.8;
  for (const [cx, cz, rx, rz] of aqui.p) f = Math.max(f, (1 - raiz((x - cx) / rx, (lz - cz) / rz)) * Math.min(rx, rz));
  let a = Math.max(Math.min(9, f + LAMA + BEIRA + wob), Math.min(2.4, (charco(x, lz) - 0.5) * 13 + wob * 0.8));
  const c = caminho(x, lz + FZ), dique = (c.d - c.w - 0.5) * 1.15;
  for (const [cx, cz, r] of aqui.s) a = Math.min(a, (raiz(x - cx, lz - cz) - r) * 0.85 + wob * 0.5);
  for (const [ax, az, bx, bz, w] of CAIS) {
    // o chão debaixo do cais acaba antes da última tábua: não sobra terra na ponta
    const dx = bx - ax, dz = bz - az, k = w / Math.hypot(dx, dz), t = Math.max(k, Math.min(1 - k, ((x - ax) * dx + (lz - az) * dz) / (dx * dx + dz * dz)));
    a = Math.min(a, (raiz(x - ax - dx * t, lz - az - dz * t) - w) * 1.6);
  }
  // a encosta em volta; no sul o canal passa por ela
  const sai = lz > FHALF - 30 ? 5 - Math.abs(x - canalX(lz)) : -9;
  a = Math.min(a, Math.max((-1.5 - e) * 0.5 + wob * 0.6, Math.min(sai + 2, 9)));
  const u = Math.min(a, dique);
  // o moinho está dentro d'água até a verga: a água encosta na porta, e o seco começa logo depois da soleira
  const moinho = Math.min(3, (104.4 + SUL[1] - lz) * 1.4, 15 - Math.abs(x - SUL[0] - 40) + wob, lz - SUL[1] - 82 + wob);
  return [Math.max(alaga(u, x, lz, c.d - c.w - 1.8, aqui.f), moinho), Math.max(alaga(a, x, lz, 9, aqui.f), -9), Math.max(u, moinho)];
}
// feita aos ladrilhos, na primeira vez que alguém pergunta
const LAD = 32, LN = Math.ceil(GN / LAD);
function ladrilho(bi: number, bj: number) {
  if (!grade) grade = new Float32Array(GN * GN), crua = new Float32Array(GN * GN), molhado = new Float32Array(GN * GN), feito = new Uint8Array(LN * LN);
  if (feito[bj * LN + bi]) return;
  feito[bj * LN + bi] = 1;
  for (let j = bj * LAD; j < Math.min(GN, (bj + 1) * LAD); j++) for (let i = bi * LAD; i < Math.min(GN, (bi + 1) * LAD); i++) [grade[j * GN + i], crua[j * GN + i], molhado[j * GN + i]] = conta(i - G, j - G);
}
// A margem que se vê: a mesma água, alisada. O campo de cima salta de metro em metro, e desenhado cru a ilha saía com canto reto
let lisa: Float32Array | null = null, passada: Uint8Array;
const PESO = [1, 4, 6, 4, 1];
function alisa(bi: number, bj: number) {
  if (!lisa) (lisa = new Float32Array(GN * GN)), (passada = new Uint8Array(LN * LN));
  if (bi < 0 || bj < 0 || bi >= LN || bj >= LN || passada[bj * LN + bi]) return;
  passada[bj * LN + bi] = 1;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (bi + a >= 0 && bj + b >= 0 && bi + a < LN && bj + b < LN) ladrilho(bi + a, bj + b);
  const de = (i: number, j: number) => Math.max(-2.6, Math.min(2.6, grade![Math.max(0, Math.min(GN - 1, j)) * GN + Math.max(0, Math.min(GN - 1, i))]));
  for (let j = bj * LAD; j < Math.min(GN, (bj + 1) * LAD); j++) for (let i = bi * LAD; i < Math.min(GN, (bi + 1) * LAD); i++) {
    let s = 0;
    for (let q = -2; q <= 2; q++) for (let p = -2; p <= 2; p++) s += de(i + p, j + q) * PESO[p + 2] * PESO[q + 2];
    lisa[j * GN + i] = Math.min(s / 256, de(i, j) + 0.7); // dique estreito não pode sumir debaixo d'água
  }
}
export function aguaVista(x: number, z: number): number {
  const fx = Math.max(0, Math.min(GN - 1.001, x + G)), fz = Math.max(0, Math.min(GN - 1.001, z - FZ + G)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * GN + i;
  const bi = (i / LAD) | 0, bj = (j / LAD) | 0, bk = ((i + 1) / LAD) | 0, bl = ((j + 1) / LAD) | 0;
  if (!lisa || !(passada[bj * LN + bi] & passada[bj * LN + bk] & passada[bl * LN + bi] & passada[bl * LN + bk])) alisa(bi, bj), alisa(bk, bj), alisa(bi, bl), alisa(bk, bl);
  const g = lisa!;
  return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + GN] * (1 - u) + g[o + GN + 1] * u) * v;
}
// metros pra dentro da água: negativo é chão
export const agua = (x: number, z: number) => le(0, x, z);
// o quanto o chão é encharcado: até 0 é seco; daí pra cima é lama, com água ou sem
export const umido = (x: number, z: number) => le(1, x, z);
function le(qual: 0 | 1 | 2, x: number, z: number): number {
  const fx = Math.max(0, Math.min(GN - 1.001, x + G)), fz = Math.max(0, Math.min(GN - 1.001, z - FZ + G)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * GN + i;
  const bi = (i / LAD) | 0, bj = (j / LAD) | 0, bk = ((i + 1) / LAD) | 0, bl = ((j + 1) / LAD) | 0;
  if (!feito || !(feito[bj * LN + bi] & feito[bj * LN + bk] & feito[bl * LN + bi] & feito[bl * LN + bk])) ladrilho(bi, bj), ladrilho(bk, bj), ladrilho(bi, bl), ladrilho(bk, bl);
  const g = qual === 0 ? grade! : qual === 1 ? molhado : crua;
  return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + GN] * (1 - u) + g[o + GN + 1] * u) * v;
}
export const fundo = (x: number, z: number) => agua(x, z) > BEIRA;
const noCais = (x: number, lz: number, k = 0) => CAIS.some(([ax, az, bx, bz, w]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (lz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, lz - az - dz * t) < w + k;
});
// onde o chão é de tábua: o cais, e todo trecho de caminho que cruza água
export const tabua = (x: number, z: number) => noCais(x, z - FZ) || (noCaminho(x, z) && (le(2, x, z) > 0.2 || (x > 24 + PORTO[0] && x < 84 + PORTO[0] && z < FZ - 80 + PORTO[1]))); // no porto a rua inteira é de tábua

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
export const PLANOS_F: [number, number, number, number][] = [...([[60, -84, 32, 44], [44, -30, 12, 20], [96, 12, 11, 19], [62, 72, 9, 17], [-46, -44, 11, 20], [2, 98, 9, 17]] as [number, number, number, number][]).map(([x, z, a, b]): [number, number, number, number] => [...I.junto(x, z), a, b]), [300, 132, 32, 46], ...Object.values(NOVOS_F).map(([x, z]): [number, number, number, number] => [x, z, 9, 18])];
export const BARRANCOS_F: Plateau[] = [];

// ------------------------------------------------------------------ lugares
export const CHEGADA_F: [number, number] = [NORTE_F, -380 + FZ]; // vindo da Mata do Breu
export const PORTO_VOLTA: [number, number] = [58 + PORTO[0], -84 + PORTO[1] + FZ]; // onde se acorda depois de morrer aqui
export const TABUADO_VOLTA: [number, number] = [300, 136 + FZ]; // e quem cai na metade do sul
// medidas antigas (o desenho anda com a ilha: brejo-marcos.ts)
export const MARCOS_F = {
  porto: [58, -86] as P2,
  arrozal: [-46, -92] as P2,
  talhas: [-92, -70] as P2,
  curral: [92, -38] as P2,
  varal: [-46, -44] as P2,
  eira: [44, -30] as P2,
  canoas: [-92, -14] as P2,
  alambique: [96, 12] as P2,
  varzea: [-46, 16] as P2,
  jangada: [48, 30] as P2,
  tanques: [-94, 50] as P2,
  coreto: [62, 72] as P2,
  dique: [-38, 92] as P2,
  moinho: [44, 100] as P2,
  comporta: [2, 102] as P2,
};
// clareiras: aqui não nasce árvore (x, z local, raio)
export const LIMPO_F: [number, number, number][] = [...([
  [58, -86, 32], [58, -56, 16], [-46, -92, 15], [-92, -70, 13], [92, -38, 14], [-46, -44, 14], [44, -30, 14], [-92, -14, 14], [96, 12, 14], [-46, 18, 18], [48, 30, 14], [-94, 50, 14], [62, 72, 14], [-38, 92, 15], [49, 107, 9], [2, 104, 16], [NORTE_F, -118, 7],
] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.leva(x, z), q]),
  [-236, 246, 7], [244, 246, 7], // onde andam os dois raros
  ...Object.entries(NOVOS_F).map(([k, [x, z]]): [number, number, number] => [x, z, k === "tabuado" ? 28 : 13])];
const terreiro0 = I.nasIlhas((x, lz) => {
  const c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(58, -83, 7, 4) * 1.3, c(34, -82, 4, 3), c(56, -94, 26, 2.6) * 1.1, c(57, -69, 20, 3) * 1.3, c(-46, -44, 9, 7) * 1.2, c(44, -30, 11, 9), c(96, 12, 10, 8) * 1.2, c(62, 72, 8, 7), c(2, 98, 8, 6), c(-92, -70, 8, 6), c(92, -38, 8, 6), c(-94, 50, 7, 5));
});
const PISADO: [keyof typeof NOVOS_F, number, number, number][] = [["farinha", 10, 7, 1.1], ["ponte", 9, 6, 0.9], ["escola", 9, 7, 1], ["celeiro", 9, 7, 1], ["sino", 10, 8, 1.1], ["arado", 11, 8, 1.1], ["sangradouro", 10, 7, 1.1], ["prego", 12, 8, 1.2], ["casca", 10, 7, 0.9], ["canavial", 8, 6, 0.8]];
const terreiroEm = naGrade(FHALF + 34, 1, 1, (x, lz, g, o) => void (g[o] = terreiroCru(x, lz + FZ)));
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - FZ, 0);
function terreiroCru(x: number, z: number): number {
  const lz = z - FZ; let k = terreiro0(x, lz);
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  if (Math.abs(x - 300) < 34 && Math.abs(lz - 134) < 30) k = Math.max(k, 1.2 - Math.hypot((x - 300) / 23, (lz - 133) / 4.4)); // Tabuado
  return k;
}
// árvore de brejo: em moita, na beira da água. Nunca no meio de clareira nem no fundo
const moitas = I.mistura((x, lz) => smooth((ruido(x * 1.7 + 40, (lz - 1540) * 1.7 - 12) - 0.42) * 2.6) * 0.8);
const mataEm = naGrade(FHALF + 34, 2, 1, (x, lz, g, o) => void (g[o] = mata0(x, lz + FZ)));
export const mata = (x: number, z: number): number => mataEm(x, z - FZ, 0);
function mata0(x: number, z: number): number {
  const lz = z - FZ, a = umido(x, z), borda = mataFora("brejo", x, lz);
  let f = moitas(x, lz);
  f *= smooth((a + 6) / 4) * smooth((LAMA + 1 - a) / 2); // no charco, até a beira da água
  for (const [cx, cz, r] of LIMPO_F) if (Math.abs(x - cx) < r + 5 && Math.abs(lz - cz) < r + 5) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.6) / 4);
  return Math.max(f, borda * smooth((1 - a) / 2));
}
// várzea: verde de arroz bravo na beira, palha onde o sol pega, lodo perto do fundo
export function bioma(x: number, z: number): Biome {
  const lz = z - FZ, a = umido(x, z), wob = (ruido(x * 2.1 + 17, z * 2.1 - 33) - 0.5) * 0.3, sul = smooth((lz - 30) / 300);
  return { autumn: 0, dark: 0.2 + 0.5 * sul + wob * 0.3, dry: Math.max(0, 0.3 - sul * 0.3 + wob), lush: smooth((a + 5) / 5) * 0.8 * (1 - sul * 0.5), waste: sul * 0.18 };
}
// flor de brejo só na beira do porto e no enterro das canoas, onde alguém planta
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - FZ, d = Math.min(Math.hypot(x + 276, lz + 42) / 9, Math.hypot(x - 34 - PORTO[0], lz + 76 - PORTO[1]) / 5, Math.hypot(x - 291, lz - 141) / 4, Math.hypot(x - 311, lz - 140) / 4, Math.hypot(x - N.sino[0], lz - N.sino[1] - 5) / 4);
  return { d: d < 1 ? 0.45 : 0, kind: 0 };
}

export const LUGARES_F: Area[] = [...(
  [
    ["Porto das Estacas", 58, -82, 34], ["Arrozal Afogado", -46, -92, 17], ["Poço das Talhas", -92, -70, 15], ["Curral Alagado", 92, -38, 16], ["Varal das Redes", -46, -44, 16], ["Eira de Pedra", 44, -30, 16],
    ["Enterro das Canoas", -92, -14, 17], ["Alambique", 96, 12, 16], ["Várzea Velha", -46, 18, 20], ["Jangada dos Catadores", 48, 30, 17], ["Tanque das Sanguessugas", -94, 50, 17], ["Coreto", 62, 72, 16],
    ["Dique Rompido", -38, 92, 17], ["Moinho Submerso", 50, 102, 15], ["Comporta do Moinho", -3, 107, 15], ["Aterro Velho", NORTE_F, -118, 14],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x: I.leva(x, z)[0], z: I.leva(x, z)[1] + FZ, r })),
  ...([
    ["Tabuado", "tabuado", 32], ["Canavial Bravo", "canavial", 18], ["Cercado de Pitus", "pitus", 18], ["Casa de Farinha", "farinha", 18], ["Ponte Caída", "ponte", 18], ["Escola da Várzea", "escola", 18], ["Ninhal das Garças", "garcas", 19],
    ["Celeiro à Deriva", "celeiro", 18], ["Mangue Fechado", "mangue", 20], ["Capela do Sino", "sino", 18], ["Lavoura Funda", "arado", 18], ["Sangradouro", "sangradouro", 19], ["Tudo por um Prego", "prego", 19], ["Ninho do Jacaré", "casca", 19], ["Poço da Dona", "dona", 19],
  ] as [string, keyof typeof NOVOS_F, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + FZ, r })),
];
export function lugarAt(x: number, z: number): string {
  let best = "Brejo Fundo", bd = 1;
  for (const a of LUGARES_F) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + FZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
const V = (x: number, lz: number, ...q: Parameters<typeof Z> extends [number, number, ...infer U] ? U : never): SpawnZone => Z(...(I.leva(x, lz).map(Math.round) as P2), ...q); // lugar antigo
export const BREJO_ZONES: SpawnZone[] = [
  V(-46, -92, 13, 7, [28, 29], 28, S("arrozal", "Arrozal Afogado", "Taipa-Velha", "pocao", "sozinho", "Uma sanguessuga por vez, e devagar. Se ela grudar, bata até soltar: ela se cura no seu sangue."), ["sanguessuga", 1]),
  V(-92, -70, 11, 6, [28, 29], 28, S("talhas", "Poço das Talhas", "Zunido", "essencia", "cuidado", "Mosquitos de três em três. A febre tira força do seu braço, então mate depressa."), ["mosquito", 3]),
  V(92, -38, 12, 6, [29, 30], 30, S("curral", "Curral Alagado", "Papo-de-Boi", "ouro", "sozinho", "Um sapo só, mas a língua puxa de cinco passos. Saia da linha reta quando ele abrir a boca."), ["sapo-boi", 1]),
  V(-46, -44, 12, 6, [29, 31], 30, S("varal", "Varal das Redes", "Mão-de-Nó", "ouro", "cuidado", "Dois catadores. A rede prende quem fica parado: ande assim que ele girar o braço."), ["catador-brejo", 2]),
  V(44, -30, 12, 6, [30, 31], 30, S("eira", "Eira de Pedra", "Casca-Quente", "xp", "sozinho", "Um lagarto tomando sol. A rabada pega em volta dele todo: dê um passo pra trás."), ["lagarto-brejo", 1]),
  V(-92, -14, 12, 6, [31, 32], 32, S("canoas", "Enterro das Canoas", "O Primeiro da Fila", "pedra", "cuidado", "Dois afogados. Eles só levantam quando você chega perto: chame um de cada vez."), ["afogado-brejo", 2]),
  V(96, 12, 12, 6, [31, 32], 32, S("alambique", "Alambique", "Bico-Doce", "essencia", "grupo", "Quatro mosquitos de uma vez, bêbados de melaço. Golpe em área limpa o alambique."), ["mosquito", 4]),
  V(-46, 17, 14, 6, [32, 33], 34, S("varzea", "Várzea Velha", "Sineiro", "xp", "grupo", "Três afogados saindo de baixo dos telhados. Não pare no meio da rua."), ["afogado-brejo", 3]),
  V(48, 30, 12, 6, [32, 34], 34, S("jangada", "Jangada dos Catadores", "Dona do Prego", "equip", "grupo", "Dois catadores e o lagarto que eles criam na corrente. Fuja da rede, ou o lagarto te alcança."), ["catador-brejo", 2], ["lagarto-brejo", 1]),
  V(-94, 50, 12, 6, [33, 34], 34, S("tanques", "Tanque das Sanguessugas", "Sangria", "pocao", "grupo", "Três sanguessugas, e todas se curam em você. Derrube uma inteira antes de passar pra outra."), ["sanguessuga", 3]),
  V(62, 72, 12, 6, [34, 35], 34, S("coreto", "Coreto", "O Regente", "pedra", "cuidado", "Dois sapos cantando em dupla, um puxa e o outro espera. Fique do lado, nunca na frente."), ["sapo-boi", 2]),
  V(-38, 92, 13, 6, [34, 36], 36, S("dique", "Dique Rompido", "Cauda-de-Serra", "equip", "grupo", "Dois lagartos e um sapo. O melhor lugar do brejo pra equipamento, e o pior pra errar o passo."), ["lagarto-brejo", 2], ["sapo-boi", 1]),
  // ---- com o mapa grande: do norte pro sul
  Z(...N.canavial, 14, 7, [28, 29], 28, S("canavial", "Canavial Bravo", "Facão Sem Dono", "ouro", "sozinho", "Um catador por vez, escondido na cana. Ande de lado e a rede cai no vazio."), ["catador-brejo", 1]),
  Z(...N.pitus, 14, 6, [28, 30], 28, S("pitus", "Cercado de Pitus", "Pinça-Mestra", "pedra", "cuidado", "Pitus aos pares, de casca dura. A pinça fecha na frente: bata pelo lado."), ["pitu-loca", 2]),
  Z(...N.farinha, 14, 6, [29, 30], 30, S("farinha", "Casa de Farinha", "Tapioca", "pocao", "cuidado", "Duas sanguessugas, gordas de mandioca. Não deixe as duas grudarem juntas."), ["sanguessuga", 2]),
  Z(...N.ponte, 14, 6, [29, 31], 30, S("ponte", "Ponte Caída", "Arco Partido", "xp", "cuidado", "Dois lagartos deitados na pedra quente. Acorde um só."), ["lagarto-brejo", 2]),
  Z(...N.escola, 14, 6, [30, 31], 32, S("escola", "Escola da Várzea", "Chamada", "xp", "cuidado", "Dois afogados que ainda sobem pra aula. Chame um de cada vez."), ["afogado-brejo", 2]),
  Z(...N.garcas, 15, 6, [30, 32], 28, S("garcas", "Ninhal das Garças", "Agulha Preta", "essencia", "grupo", "Cinco mosquitos por ninho. Golpe em área, e não pare no meio da nuvem."), ["mosquito", 5]),
  Z(...N.celeiro, 14, 6, [31, 32], 32, S("celeiro-b", "Celeiro à Deriva", "Porta Falsa", "ouro", "grupo", "Três catadores repartindo a carga. Puxe pra longe da parede."), ["catador-brejo", 3]),
  Z(...N.mangue, 15, 6, [32, 33], 32, S("mangue", "Mangue Fechado", "Bafo-Doce", "pocao", "grupo", "Dois sapos e dois mosquitos. O mosquito primeiro, sempre."), ["sapo-boi", 2], ["mosquito", 2]),
  Z(...N.sino, 14, 6, [32, 33], 34, S("sino", "Capela do Sino", "Badalo", "equip", "grupo", "Quatro afogados, e vêm quando o sino toca. Lute do lado seco."), ["afogado-brejo", 4]),
  Z(...N.arado, 14, 6, [32, 34], 32, S("arado", "Lavoura Funda", "Sulco Comprido", "pedra", "cuidado", "Bagres aos pares, andando no barro. Escorregam pra cima de você em linha reta."), ["bagre-andejo", 2]),
  Z(...N.sangradouro, 15, 6, [33, 34], 34, S("sangradouro", "Sangradouro", "Garganta Seca", "xp", "grupo", "Três sapos em volta da vala. Entre um e outro sempre tem uma linha livre."), ["sapo-boi", 3]),
  Z(...N.prego, 15, 6, [33, 35], 34, S("prego", "Tudo por um Prego", "Freguês Antigo", "ouro", "grupo", "Quatro catadores, e a rede de um cobre a do outro. Não fique no meio da loja."), ["catador-brejo", 4]),
  Z(...N.casca, 15, 6, [34, 36], 36, S("casca", "Ninho do Jacaré", "Primogênito", "equip", "grupo", "Três lagartos guardando casca. A rabada pega em volta: saia dos três ao mesmo tempo."), ["lagarto-brejo", 3]),
  Z(...N.dona, 15, 6, [34, 36], 36, S("dona", "Poço da Dona", "Neta da Dona", "essencia", "grupo", "Quatro sanguessugas de uma vez. Quem não bate depressa engorda as quatro."), ["sanguessuga", 4]),
  // o chefe e os dois raros
  { monster: "boca-larga", x: 6, z: 361 + FZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [36, 36] },
  { monster: "dona-lama", x: -236, z: 246 + FZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [35, 35] },
  { monster: "papo-verde", x: 244, z: 246 + FZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [34, 34] },
];
