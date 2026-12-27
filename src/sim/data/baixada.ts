// Baixada dos Corvos (níveis 20–28): 780 × 780 m, onde a água do ribeirão da Estrada Velha ia parar. Nas contas daqui, `lz` = z local
// (sul = +390; norte = −390). Chega-se pelo oeste, descendo o leito seco. Os lugares do mapa pequeno são ilhas (ilhas.ts), em MEDIDAS
// ANTIGAS; os que vieram com o grande estão em NOVOS_B.
//
//   Vila Velha vivia de criar corvo: todo mineiro da serra descia com um na gaiola. Quando a mina caiu, ninguém mais
//   comprou, e o criador abriu os viveiros numa manhã. No mesmo verão os arcos do império desabaram, o ribeirão secou e
//   a lagoa virou barro. Sobrou um poço só. Um corvo com sede caiu dentro.
//   Naquela semana casou a filha do moleiro, e a vila inteira bebeu à saúde dela.
//   A febre começou pela noiva. O coveiro, Anísio, contou os moradores no livro da igreja, duzentos e doze, e pra não se
//   atrasar abriu uma cova pra cada um, com o nome. Encheu noventa e sete. Os outros foram embora numa noite, pra Tresvias.
//   Deixaram os cães presos: voltavam em três dias. Isso faz sessenta anos.
//   A pedra do altar era presente dos mineiros, com um pedaço de âmbar do tamanho de um polegar no meio. Quem foi enterrado
//   perto dela não ficou quieto. O coveiro também não: ainda faltam cento e quinze.
//
// Do oeste pro leste e do sul pro norte: a porteira onde Tresvias acampou agora; as roças com os espantalhos vestidos de
// gente; a vila, a mesa do casamento e o poço; a igreja, o cemitério, as covas abertas; e, no alto, a última.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade } from "./grade";
import { ILHAS, emenda } from "./ilhas";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const BZ = MEIO.baixada;
export const BHALF = 390;
const I = ILHAS.baixada;
export const naBaixada = (z: number) => faixaDe(z) === 3;
export const OESTE = 186; // z local por onde se chega
export const LESTE_B = 12; // z local da estrada da madeira, que vai pra Mata do Breu
export const NORTE_B = 262; // x da Estrada dos Anjos, que sobe pros Campos de Altamonte
export const CHEGADA_B_NORTE: [number, number] = [NORTE_B, -380 + BZ]; // voltando de lá
export const CHEGADA_B_LESTE: [number, number] = [380, LESTE_B + BZ]; // voltando de lá

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.089 + z * 0.077 + 0.4) * Math.cos(x * 0.061 - z * 0.081 + 1.1) + Math.sin(x * 0.034 + z * 0.043 + 2.2) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const baixadaX0 = (lz: number) => Math.sin(lz / 33) * 10; // a rua velha, que ia de Tresvias até o cemitério (medidas antigas)
const anda = (id: string, a: number, b: number): [number, number, number, number] => { const [dx, dz] = I.desl(id); return [a, b, dz, dx]; };
export const baixadaX = emenda(baixadaX0, [anda("ultima", -420, -326), anda("igreja", -154, -108), anda("praca", -4, 52), anda("muro", 326, 420)]);
export const FIM_B = -100 + I.desl("ultima")[1]; // acaba aos pés da última cova
const R = (lz: number): P2 => [baixadaX(lz), lz], L = (...l: P2[]): P2[] => l.map(([x, z]) => I.leva(x, z));
// os lugares que vieram com o mapa grande
export const NOVOS_B = {
  pombal: [-262, 268], cera: [24, 200], mortalha: [204, 262], horta: [-246, 40], lavadeiras: [66, 88], barranco: [324, 290], caixoes: [176, 84], paletos: [-334, 30],
  coro: [74, -104], ossario: [96, -262], breu: [322, -96], carretas: [-150, -152], canil: [-290, -300], estatuas: [262, -300], vigilia: [330, 60],
} satisfies Record<string, P2>;
const N = NOVOS_B;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.7, p: [...L([-134, 62], [-120, 62], [-106, 64], [-92, 66], [-74, 65]), [-280, 190], [-220, 186], [-150, 180], [-70, 174], R(170)] }, // leito seco → porteira → vila
  { kind: "path", w: 1.1, p: [...L([-86, 68], [-78, 80]), [-300, 240], N.pombal, [-220, 284], ...L([-56, 95]), [-110, 280], ...L([-14, 90]), R(262)] }, // porteira → pombal → roça → aboboral
  { kind: "lane", w: 1.35, p: [[-230, 186], [-200, 160], ...L([-63, 48], [-60, 34], [-65, 14]), N.horta, ...L([-74, -4], [-77, -20]), [-226, -110], [-200, -190], ...L([-62, -66], [-56, -82]), [-104, -278], R(-284)] }, // volta do oeste
  { kind: "lane", w: 1.35, p: [R(262), [60, 282], ...L([24, 95], [40, 96]), [170, 280], N.mortalha, [238, 232], ...L([90, 66]), [292, 140], [284, 70], ...L([88, 4]), [250, -50], [224, -120], ...L([64, -56]), [160, -230], N.ossario, [50, -280], R(-284)] }, // volta do leste
  { kind: "path", w: 1.1, p: [R(150), [60, 152], ...L([36, 52]), [170, 170], [226, 186], ...L([90, 66])] }, // vila → casas de baixo → moinho
  { kind: "path", w: 1.1, p: [R(20), ...L([22, 6]), [80, 14], [140, 8], [200, 10], ...L([88, 4])] }, // praça → vala
  { kind: "lane", w: 1.5, p: [...L([88, 4]), [296, 6], [330, 8], ...L([120, 4], [134, 4])] }, // vala → estrada da madeira → Mata do Breu
  { kind: "path", w: 1.1, p: [...L([-77, -20]), [-190, -90], N.carretas, [-100, -140], ...L([-20, -36]), R(-122)] }, // milharal → carretas → igreja
  { kind: "path", w: 1, p: [[-212, -160], [-250, -170], ...L([-100, -60])] }, // → figueira
  { kind: "path", w: 1, p: L([-60, 36], [-46, 36]) }, // viveiro → beira da lagoa
  // ---- com o mapa grande
  { kind: "path", w: 1.05, p: [R(230), [10, 216], N.cera, [40, 176], [60, 156]] }, // casa da cera → casas de baixo
  { kind: "path", w: 1.05, p: [[108, 140], [92, 112], N.lavadeiras, [48, 62], [24, 42]] }, // casas de baixo → lavadeiras → praça
  { kind: "path", w: 1, p: [N.lavadeiras, [110, 90], N.caixoes, [212, 60], [246, 28]] }, // lavadeiras → carpinteiro → vala
  { kind: "path", w: 1, p: [[246, 236], [286, 262], N.barranco, [336, 246], [306, 214]] }, // mortalha → barranco → moinho
  { kind: "path", w: 1, p: [N.horta, [-286, 30], N.paletos, [-350, 80], [-352, 140], [-350, 172]] }, // horta → fileira de paletós → porteira
  { kind: "path", w: 1.05, p: [R(-60), [40, -76], N.coro, [120, -130], [160, -160], [184, -176]] }, // ensaio do coro → cemitério
  { kind: "path", w: 1, p: [[264, -4], [300, -46], N.breu, [312, -150], [270, -190], [222, -186]] }, // vala → beira do breu → cemitério
  { kind: "path", w: 1, p: [[208, -196], [240, -250], N.estatuas, [216, -318], [160, -304], [112, -274]] }, // cemitério → estátuas → ossário
  { kind: "lane", w: 1.5, p: [N.estatuas, [262, -330], [262, -364], [262, -400]] }, // estátuas → Estrada dos Anjos → Altamonte
  { kind: "path", w: 1, p: [[-184, -256], [-240, -280], N.canil, [-318, -256], [-314, -208]] }, // covas → cães do coveiro → figueira
  { kind: "path", w: 1.05, p: [[322, 8], [326, 30], N.vigilia, [320, 100], [294, 130]] }, // Vigília, entre a estrada da madeira e a volta do leste
], BHALF, 47, baixadaX, FIM_B);
export const { caminho, noCaminho } = tracado(VOLTAS, BHALF, BZ, { x: baixadaX, w: 2, fim: FIM_B }, 1);

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
export const LAGOA: [number, number, number, number] = [...I.leva(-29, 34), 8, 15]; // fundo seco: x, z local, raio do fundo, raio da borda
export const PLANOS_B: [number, number, number, number][] = [
  ...[[-92, 66, 20, 36], [2, 8, 25, 42], [36, 52, 17, 29], [-14, -44, 17, 29], [42, 98, 13, 22], [92, 66, 11, 20], [88, 4, 13, 22], [66, -60, 17, 28], [-56, -82, 15, 25], [-58, 96, 13, 22]].map(([x, z, a, b]): [number, number, number, number] => [...I.leva(x, z), a, b]),
  [N.vigilia[0], N.vigilia[1], 42, 58], ...[N.pombal, N.cera, N.mortalha, N.horta, N.lavadeiras, N.caixoes, N.coro, N.ossario, N.carretas, N.canil, N.estatuas].map(([x, z]): [number, number, number, number] => [x, z, 11, 22]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + BZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
const Q = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => P(...I.leva(x, lz), rx, rz, h, dir);
export const BARRANCOS_B: Plateau[] = [
  Q(-1, -118, 13, 8, 2.6, 1.57), // o alto da última cova
  Q(-104, 28, 11, 9, 2.6, 0.2), Q(-108, 24, 6, 5, 2.2, 0.4), // beira do antigo ribeirão
  Q(-24, -112, 9, 6, 2.2, 1.3),
  Q(112, -34, 9, 13, 2.8, 3.1),
  Q(56, 24, 8, 5, 1.9, 1.7),
  Q(100, -104, 13, 8, 2.8, 2.4),
  P(334, 300, 14, 9, 2.8, 3.4), P(312, -112, 13, 9, 2.8, 2.6), P(-300, -286, 11, 8, 2.4, 0.6), P(60, 330, 13, 8, 2.4, 3.6), P(-120, 230, 12, 8, 2.2, 1.6), P(-60, 60, 11, 7, 2.2, 2.4), P(150, -60, 14, 9, 2.6, 0.8), P(-260, -130, 12, 9, 2.4, 0.2), P(40, -200, 12, 8, 2.4, 2.2), P(-340, 100, 11, 9, 2.6, 0.4),
];

// ------------------------------------------------------------------ lugares
export const PORTEIRA = { x: -352, z: 190 + BZ };
export const CHEGADA_B: [number, number] = [-380, OESTE + BZ]; // vindo da Estrada Velha, pelo leito seco
export const PORTEIRA_VOLTA: [number, number] = [-350, 195 + BZ]; // onde se acorda depois de morrer aqui
export const VIGILIA_VOLTA: [number, number] = [328, 66 + BZ]; // e quem cai na metade do leste
// medidas antigas (o desenho anda com a ilha: baixada-marcos.ts)
export const MARCOS_B = {
  porteira: [-92, 66] as P2,
  roca: [-58, 96] as P2,
  viveiro: [-62, 34] as P2,
  aboboral: [-14, 88] as P2,
  curral: [42, 98] as P2,
  casas: [36, 52] as P2,
  moinho: [92, 66] as P2,
  praca: [2, 8] as P2,
  mesa: [-9, 9] as P2, // a mesa do casamento
  poco: [10, 0] as P2,
  vala: [88, 4] as P2,
  milharal: [-78, -20] as P2,
  igreja: [-18, -52] as P2,
  cemiterio: [66, -60] as P2,
  covas: [-56, -82] as P2,
  figueira: [-104, -64] as P2,
  ultima: [-1, -114] as P2,
  muro: [baixadaX0(114), 114] as P2, // onde Tresvias fechou a estrada
};
const M = MARCOS_B;
export const LIMPO_B: [number, number, number][] = [...([
  [-92, 66, 24], [-58, 96, 15], [-62, 34, 15], [-14, 88, 14], [42, 98, 15], [36, 52, 19], [92, 66, 14], [2, 8, 27], [88, 4, 14], [-78, -20, 14], [-16, -46, 19], [66, -60, 19], [-56, -82, 17], [-104, -64, 9], [-1, -114, 12], [M.muro[0], 114, 10], [-29, 34, 12], [-122, 62, 9],
] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.leva(x, z), q]), ...Object.entries(NOVOS_B).map(([k, [x, z]]): [number, number, number] => [x, z, k === "vigilia" ? 30 : 11])];
// roças: sulco de arado aberto, sem nada nascendo (x, z local, meia-largura, meia-altura)
export const ROCAS0: [number, number, number, number][] = [[-58, 97, 13, 8], [-14, 89, 11, 7], [-79, -20, 12, 10]]; // medidas antigas
export const ROCAS: [number, number, number, number][] = [...ROCAS0.map(([x, z, a, b]): [number, number, number, number] => [...I.leva(x, z), a, b]), [N.paletos[0], N.paletos[1], 13, 9], [N.horta[0], N.horta[1] - 5, 11, 5]];
export const naRoca = (x: number, z: number) => ROCAS.some(([a, b, w, h]) => Math.abs(x - a) < w && Math.abs(z - BZ - b) < h) && !noCaminho(x, z, 0.4);
export const lagoa = (x: number, z: number) => smooth((LAGOA[3] - Math.hypot(x - LAGOA[0], (z - BZ - LAGOA[1]) * 1.15) + Math.sin(x * 0.6) * 0.8) / 4);

const terreiro0 = I.nasIlhas((x, lz) => {
  const c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(-92, 66, 20, 14) * 1.2, c(2, 8, 20, 15) * 1.2, c(36, 52, 15, 12), c(-62, 34, 11, 9), c(42, 98, 12, 9) * 1.3, c(92, 66, 9, 8), c(-12, -34, 12, 9), c(88, 4, 10, 8), c(66, -60, 14, 11) * 0.8, c(-56, -82, 14, 11) * 1.3, c(-1, -112, 11, 8) * 1.2);
});
const PISADO: [keyof typeof NOVOS_B, number, number, number][] = [["pombal", 10, 8, 1.0], ["cera", 11, 8, 1.1], ["mortalha", 11, 8, 1.0], ["lavadeiras", 10, 8, 1.1], ["caixoes", 12, 9, 1.2], ["coro", 10, 8, 0.9], ["ossario", 12, 9, 1.1], ["carretas", 12, 9, 1.2], ["canil", 11, 9, 1.2], ["estatuas", 11, 9, 0.8]];
const terreiroEm = naGrade(BHALF + 34, 1, 1, (x, lz, g, o) => void (g[o] = terreiroCru(x, lz + BZ)));
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - BZ, 0);
function terreiroCru(x: number, z: number): number {
  const lz = z - BZ; let k = Math.max(terreiro0(x, lz), lagoa(x, z) * 1.3);
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  if (Math.abs(x - 330) < 32 && Math.abs(lz - 60) < 30) k = Math.max(k, 1.2 - Math.hypot((x - 330) / 22, (lz - 62) / 4.4)); // Vigília
  return k;
}
// a praça ainda tem calçamento; a rua, só uns pedaços
const PRACA = I.leva(2, 8);
export function lajes(x: number, z: number): number {
  const lz = z - BZ, [px, pz] = PRACA, d = Math.hypot(x - px, (lz - pz) * 1.15);
  const praca = smooth((14 - d) / 5) * (0.72 + 0.3 * ruido(x * 2.1, z * 2.3)), r = caminho(x, z);
  return Math.max(praca, r.kind === "road" && r.d < r.w + 0.3 && lz < 190 && lz > -160 ? 0.3 + 0.35 * ruido(x * 3 + 9, z * 1.7) : 0);
}
const mata0 = I.campo((x, lz) => {
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  const f = Math.max(blob(-108, -62, 26, 26) * 0.75, blob(-104, 104, 26, 20), blob(112, 106, 22, 22), blob(16, 72, 14, 7) * 0.5, blob(66, 32, 18, 9) * 0.55, blob(-34, -62, 13, 9) * 0.6, blob(110, -66, 20, 24) * 0.8, blob(44, -104, 24, 13) * 0.8, blob(-88, -108, 28, 16) * 0.9, blob(-42, 6, 13, 10) * 0.5, blob(36, -28, 17, 11) * 0.55);
  return Math.max(f, smooth((ruido(x + 31, lz + BZ) - 0.88) * 5) * 0.4);
});
const mataEm = naGrade(BHALF + 34, 2, 1, (x, lz, g, o) => void (g[o] = Math.max(mata0(x, lz), smooth((ruido(x + 31, lz) - 0.85) * 5) * 0.55, mataFora("baixada", x, lz))));
export const mata = (x: number, z: number): number => mataEm(x, z - BZ, 0);
// salgueiro em roda da lagoa: plantaram pra segurar a margem, e a raiz ainda procura água
export function salgueiro(x: number, z: number): number {
  const d = Math.hypot(x - LAGOA[0], z - BZ - LAGOA[1]);
  return d > 14.5 && d < 18 ? 0.2 : 0;
}
// baixada: capim cor de palha, terra preta onde se plantava, sombra nas bordas, barro rachado na lagoa
const bio = (f: (b: (cx: number, cz: number, rx: number, rz: number) => number) => number) => I.campo((x, lz) => {
  const wob = (ruido(x * 2.3 + 40, (lz + BZ) * 2.3 - 20) - 0.5) * 0.35;
  return f((cx, cz, rx, rz) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5));
});
const waste0 = bio((b) => Math.max(b(-56, -82, 17, 14), b(-1, -114, 14, 11), b(88, 4, 13, 10) * 0.8)), autumn0 = bio((b) => Math.max(b(-108, -62, 34, 34), b(44, -104, 34, 20), b(66, 32, 24, 14) * 0.7, b(-14, -46, 24, 16) * 0.7));
const biomaEm = naGrade(BHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (ruido(x * 2.3 + 40, lz * 2.3 - 20) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_B, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  const w = Math.max(waste0(x, lz), b("ossario", 16) * 0.8, b("canil", 14) * 0.8, b("carretas", 14) * 0.6), a = Math.max(autumn0(x, lz), b("estatuas", 34), b("barranco", 30) * 0.8, b("breu", 26) * 0.6);
  g[o] = a, g[o + 1] = Math.max(0.3, smooth((ruido(x * 0.7, lz * 0.7 + 90) - 0.3) * 2) * 0.8), g[o + 2] = Math.max(0.35, 0.72 + wob - w * 0.3 - a * 0.3), g[o + 3] = w * 0.42;
});
export const bioma = (x: number, z: number): Biome => { const lz = z - BZ; return { autumn: biomaEm(x, lz, 0), dark: biomaEm(x, lz, 1), dry: biomaEm(x, lz, 2), lush: 0, waste: biomaEm(x, lz, 3) }; };
// flor só onde alguém ainda leva: margarida no cemitério; papoula brotou sozinha na vala
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - BZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const mar = Math.max(near(198, -180, 22), near(330, 60, 26), near(262, -300, 20)), pap = Math.max(near(264, 12, 20), near(150, 40, 40) * 0.6, near(-60, -40, 44) * 0.5);
  return { d: smooth((n - 0.66 + Math.max(mar, pap) * 0.34) * 4) * (0.05 + Math.max(mar * 0.3, pap * 0.7)), kind: pap > mar ? 1 : 0 };
}

export const LUGARES_B: Area[] = [...(
  [
    ["Porteira da Baixada", -92, 66, 24], ["Roça dos Espantalhos", -58, 96, 18], ["Viveiro Aberto", -62, 34, 17], ["Lagoa Seca", -29, 34, 15], ["Aboboral", -14, 88, 16], ["Curral da Espera", 42, 98, 18], ["Casas de Baixo", 36, 52, 18],
    ["Moinho do Noivo", 92, 66, 17], ["Praça de Vila Velha", 2, 8, 22], ["Vala da Febre", 88, 4, 17], ["Milharal Seco", -78, -20, 18], ["Igreja sem Sino", -14, -44, 19], ["Cemitério de Vila Velha", 66, -60, 20],
    ["Covas Abertas", -56, -82, 19], ["Figueira dos Corvos", -104, -64, 13], ["A Última Cova", -1, -114, 14], ["Muro da Febre", M.muro[0], 114, 11],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x: I.leva(x, z)[0], z: I.leva(x, z)[1] + BZ, r })),
  ...([
    ["Vigília", "vigilia", 32], ["Pombal Vazio", "pombal", 18], ["Casa da Cera", "cera", 18], ["Casa da Mortalha", "mortalha", 18], ["Horta do Boticário", "horta", 18], ["Poço das Lavadeiras", "lavadeiras", 18], ["Barranco Fofo", "barranco", 19],
    ["Oficina do Carpinteiro", "caixoes", 18], ["Fileira de Paletós", "paletos", 19], ["Ensaio do Coro", "coro", 18], ["Ossário", "ossario", 19], ["Beira do Breu", "breu", 19], ["Carretas da Febre", "carretas", 18], ["Canil do Coveiro", "canil", 19], ["Jardim das Estátuas", "estatuas", 20],
  ] as [string, keyof typeof NOVOS_B, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + BZ, r })),
];
export function lugarAt(x: number, z: number): string {
  let best = "Baixada dos Corvos", bd = 1;
  for (const a of LUGARES_B) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 12 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + BZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
const V = (x: number, lz: number, ...q: Parameters<typeof Z> extends [number, number, ...infer U] ? U : never): SpawnZone => Z(...(I.leva(x, lz).map(Math.round) as P2), ...q); // lugar antigo
export const BAIXADA_ZONES: SpawnZone[] = [
  V(-58, 96, 14, 7, [20, 21], 28, S("roca-b", "Roça dos Espantalhos", "Paletó de Domingo", "ouro", "sozinho", "Ficam parados até você chegar perto. Escolha um, e saia do giro dele."), ["espantalho", 1]),
  V(-62, 34, 13, 6, [20, 22], 28, S("viveiro", "Viveiro Aberto", "Bico-Rachado", "essencia", "cuidado", "Corvos de três em três. A bicada cega por um instante: não ande no escuro, bata parado."), ["corvo", 3]),
  V(-14, 88, 13, 6, [21, 22], 28, S("aboboral", "Aboboral", "Moranga-Mãe", "pocao", "cuidado", "Estouram quando morrem. Derrube e dê dois passos pra trás."), ["abobora", 2]),
  V(42, 98, 13, 6, [21, 23], 28, S("curral-b", "Curral da Espera", "Fiel", "xp", "cuidado", "Cães aos pares, rápidos, e a mordida sangra. Encoste numa parede."), ["cao-morto", 2]),
  V(36, 52, 13, 6, [22, 23], 30, S("casas", "Casas de Baixo", "Dona da Casa Três", "ouro", "cuidado", "Voltaram pra casa e não gostam de visita. São lentos: não deixe agarrar."), ["aldeao-corrompido", 2]),
  V(92, 66, 12, 6, [22, 24], 30, S("moinho", "Moinho do Noivo", "Sombra-de-Pá", "essencia", "grupo", "Quatro corvos de uma vez. Golpe em área limpa o ninho inteiro."), ["corvo", 4]),
  V(2, 8, 15, 6, [23, 24], 32, S("praca", "Praça de Vila Velha", "Padrinho", "xp", "grupo", "Os convidados, de três em três. Puxe um grupo por vez, pra longe da mesa."), ["aldeao-corrompido", 3]),
  V(88, 4, 12, 6, [24, 25], 32, S("vala-b", "Vala da Febre", "Cal-na-Mão", "pedra", "grupo", "Um coveiro e os dois que ele estava enterrando. Tire o da pá primeiro."), ["coveiro-corrompido", 1], ["aldeao-corrompido", 2]),
  V(-78, -20, 13, 6, [24, 25], 30, S("milharal", "Milharal Seco", "Vestido de Noiva", "pocao", "cuidado", "Espantalhos aos pares. O giro de um pega você enquanto olha pro outro."), ["espantalho", 2]),
  V(-5, -36, 11, 6, [25, 26], 34, S("igreja", "Igreja sem Sino", "Sacristão", "equip", "grupo", "Dois da missa e o cão que esperava na porta."), ["aldeao-corrompido", 2], ["cao-morto", 1]),
  V(66, -60, 14, 6, [25, 27], 34, S("cemiterio", "Cemitério de Vila Velha", "Pá-de-Prata", "equip", "grupo", "Os ajudantes de Anísio. O melhor lugar da Baixada pra equipamento."), ["coveiro-corrompido", 2], ["aldeao-corrompido", 1]),
  V(-56, -82, 14, 6, [26, 28], 36, S("covas", "Covas Abertas", "O Que Falta", "pedra", "grupo", "Dois coveiros e dois cães. Não pare na beira das covas."), ["coveiro-corrompido", 2], ["cao-morto", 2]),
  // ---- com o mapa grande: da porteira pra dentro
  Z(...N.pombal, 15, 7, [20, 21], 28, S("pombal", "Pombal Vazio", "Pena Suja", "essencia", "sozinho", "Corvos aos pares, brigando pela casa que era das pombas."), ["corvo", 2]),
  Z(...N.cera, 14, 6, [20, 21], 30, S("cera", "Casa da Cera", "Pavio Longo", "pocao", "cuidado", "Cera aos pares, lenta. A poça queima: lute andando pra trás."), ["cera-viva", 2]),
  Z(...N.mortalha, 14, 7, [21, 22], 28, S("mortalha", "Casa da Mortalha", "Rainha do Linho", "xp", "cuidado", "Traças em nuvem, de quatro em quatro. Golpe em área rende muito, e o pó cega."), ["traca-mortalha", 4]),
  Z(...N.horta, 14, 6, [21, 23], 28, S("horta", "Horta do Boticário", "Amarga-Boca", "pocao", "cuidado", "Abóboras aos pares, no meio da erva. Estouram: derrube e afaste."), ["abobora", 2]),
  Z(...N.lavadeiras, 14, 6, [22, 23], 30, S("lavadeiras", "Poço das Lavadeiras", "Torce-Pano", "pedra", "cuidado", "Vieram buscar água, como todo dia. Aos pares, e agarram."), ["aldeao-corrompido", 2]),
  Z(...N.barranco, 14, 6, [22, 24], 28, S("barranco", "Barranco Fofo", "Unha de Raiz", "essencia", "cuidado", "Texugos aos pares. Terra que se mexe é aviso: saia de cima."), ["texugo", 2]),
  Z(...N.caixoes, 14, 6, [23, 24], 32, S("caixoes", "Oficina do Carpinteiro", "Mede-Palmo", "equip", "cuidado", "Um coveiro veio buscar a encomenda, e o cliente veio junto."), ["coveiro-corrompido", 1], ["aldeao-corrompido", 1]),
  Z(...N.paletos, 15, 6, [24, 25], 30, S("paletos", "Fileira de Paletós", "Chapéu de Domingo", "ouro", "grupo", "Espantalhos de três em três. Um giro por vez, e nunca no meio deles."), ["espantalho", 3]),
  Z(...N.coro, 14, 6, [24, 25], 32, S("coro", "Ensaio do Coro", "Voz de Contralto", "xp", "grupo", "Dois da vela e um que canta. Cale o que canta primeiro."), ["irmao-vela", 2], ["coralista", 1]),
  Z(...N.ossario, 15, 6, [24, 26], 32, S("ossario", "Ossário", "Sem Sobrenome", "equip", "grupo", "Finados de três em três. Acabe com habilidade, ou eles se levantam."), ["finado", 3]),
  Z(...N.carretas, 14, 6, [25, 26], 32, S("carretas", "Carretas da Febre", "Roda Mole", "pedra", "cuidado", "Dois coveiros por carreta. A pá vem em meia-lua: fique colado ou longe."), ["coveiro-corrompido", 2]),
  Z(...N.breu, 15, 6, [25, 27], 30, S("beira-breu", "Beira do Breu", "Sombra da Divisa", "xp", "grupo", "Lobos negros que desceram da mata. Três, e um vem sempre pelas costas."), ["lobo-negro", 3]),
  Z(...N.canil, 14, 6, [26, 27], 30, S("canil-b", "Canil do Coveiro", "Primeiro da Fila", "xp", "grupo", "Quatro cães por vez, e a mordida sangra. Encoste no barranco."), ["cao-morto", 4]),
  Z(...N.estatuas, 15, 6, [26, 28], 36, S("estatuas", "Jardim das Estátuas", "Anjo Torto", "equip", "grupo", "Só se mexem quando você encosta ou dá as costas. Aos pares, duros como a pedra que são."), ["jacente", 2]),
  // o chefe e os dois raros
  { monster: "coveiro-mor", x: -3, z: -341 + BZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [28, 28] },
  { monster: "noiva-do-poco", x: 40, z: -30 + BZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [26, 26] },
  { monster: "penas-negras", x: -300, z: -182 + BZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [25, 25] },
];
