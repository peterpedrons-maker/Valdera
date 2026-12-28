// Campos de Altamonte (níveis 30–38): 780 × 780 m ao norte da Baixada dos Corvos. Nas contas daqui, `lz` = z local (sul = +390, por
// onde se chega; norte = −390). Nasceu grande: não tem ilha, tudo está nas medidas de verdade.
//
//   Era o celeiro da Coroa: trigo, touro, falcão e cavalo. Quando a guerra com Ferrovale começou, a Coroa pediu mil homens ao conde
//   Aldemar. Ele mandou mil e dois: os dois a mais eram os filhos. Os dois morreram na primeira semana, e o conde encomendou dois
//   anjos de pedra ao lapidário da Baixada, pagos adiantado.
//   O soldo vinha da capital com um cavaleiro, Sir Ulrico, em sete arcas. Abriram na frente da tropa, e era pedra de rio. O conde
//   jurou que pagava do bolso: vendeu os cavalos, a prata, os sinos. Pagou três meses. No quarto, era tempo de colher, e os homens
//   foram embora numa noite, em fila, com as armas.
//   Conde de tropa que deserta perde a terra: é a lei. A Coroa leiloou tudo, porteira por porteira. Os desertores ocuparam o
//   castelo, que ninguém arrematou. O conde bate no portão toda manhã e diz o nome, e lá de dentro respondem que ele não mora ali.
//   A última prata da casa ele escondeu onde oficial nenhum penhora: nos chifres do touro.
//
// Do sul pro norte: a vila que nasceu em volta do leilão; os campos sem dono; os lugares do exército; e, no fim da estrada, o portão.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const AZ = MEIO.altamonte;
export const AHALF = 390;
export const naAltamonte = (z: number) => faixaDe(z) === 6;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.083 + z * 0.071 + 2.6) * Math.cos(x * 0.059 - z * 0.077 + 0.5) + Math.sin(x * 0.033 + z * 0.039 + 1.4) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// a estrada real, do sul até o portão do castelo: uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, 219], [350, 219], [318, 206], [250, 172], [180, 104], [110, 52], [40, 30], [-40, 36], [-120, 12], [-200, -20], [-262, -20], [-460, -20]];
export const altaX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const FIM_A = -301; // a estrada acaba na ponte levadiça
const R = (lz: number): P2 => [altaX(lz), lz];
export const NOVOS_A = {
  trigo: [96, 330], lacre: [306, 284], bivaque: [118, 252], justa: [316, 178], canil: [14, 288], adega: [-86, 336], moinhos: [-186, 300], falcoaria: [-312, 262],
  estrebaria: [204, 104], leiloada: [-22, 192], recado: [336, 52], forno: [-122, 216], curral: [-254, 160], alvos: [118, 16], arcas: [-78, 70], espadas: [-316, 40],
  capela: [262, -62], arena: [-186, -20], juramento: [142, -104], nomes: [-66, -78], penha: [330, -196], maquinas: [214, -214], estacas: [94, -236], invernada: [-330, -122],
  comando: [156, -324], cerco: [-150, -302],
  // onde ninguém caça
  penhora: [206, 320], seara: [-202, -160], portao: [-20, -268], castelo: [-20, -316], barreira: [-344, -238],
} satisfies Record<string, P2>;
const N = NOVOS_A;
const CIDADE: P2 = N.penhora;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.6, p: [R(262), [146, 258], N.bivaque, [66, 266], N.canil, [-34, 312], N.adega, [-136, 322], N.moinhos] }, // estrada real → bivaque → canil → adega → moinhos
  { kind: "lane", w: 1.35, p: [N.moinhos, [-240, 296], [-284, 290], N.falcoaria, [-306, 214], [-276, 186], N.curral, [-262, 118], [-296, 78], N.espadas] }, // moinhos → falcoaria → curral → espadas
  { kind: "lane", w: 1.35, p: [N.espadas, [-280, 18], [-236, -6], N.arena, [-184, -64], [-196, -112], N.seara] }, // espadas → arena → Seara
  { kind: "lane", w: 1.35, p: [N.seara, [-172, -204], [-156, -250], N.cerco, [-108, -292], [-64, -274], R(-256)] }, // Seara → cerco → portão
  { kind: "lane", w: 1.6, p: [R(324), [240, 326], [276, 310], N.lacre, [326, 232], N.justa, [340, 124], N.recado, [324, 0], [292, -36], N.capela] }, // vila → porteira lacrada → liça → torre → capela
  { kind: "lane", w: 1.35, p: [N.capela, [290, -112], [324, -150], N.penha, [280, -220], N.maquinas, [180, -264], N.comando, [100, -316], [52, -290], R(-254)] }, // capela → penha → máquinas → comando → portão
  { kind: "path", w: 1.1, p: [[66, 266], [70, 300], N.trigo, [140, 344], [178, 330], R(318)] }, // o trigo sem dono, por trás da vila
  { kind: "path", w: 1.1, p: [R(188), [62, 196], [18, 198], N.leiloada, [-70, 204], N.forno, [-176, 206], [-214, 176], N.curral] }, // casa leiloada → fornos → curral
  { kind: "path", w: 1.1, p: [[-122, 216], [-130, 262], [-160, 286]] }, // fornos → moinhos
  { kind: "path", w: 1.1, p: [R(132), [110, 120], [160, 112], N.estrebaria, [250, 122], [286, 150], N.justa] }, // estrebaria → liça
  { kind: "path", w: 1.1, p: [R(24), [76, 18], N.alvos, [170, 24], [226, 40], [286, 52], N.recado] }, // alvos → torre
  { kind: "path", w: 1.1, p: [[204, 104], [200, 66], [176, 26]] }, // estrebaria → alvos
  { kind: "path", w: 1.1, p: [R(66), [-14, 72], N.arcas, [-130, 64], [-190, 74], [-250, 60], [-296, 60]] }, // arcas → espadas
  { kind: "path", w: 1, p: [[-78, 70], [-104, 118], [-120, 168], N.forno] }, // arcas → fornos
  { kind: "path", w: 1.1, p: [R(-66), [-20, -74], N.nomes, [-112, -56], [-150, -34], N.arena] }, // poste dos nomes → arena
  { kind: "path", w: 1.1, p: [R(-94), [66, -98], [106, -108], N.juramento, [188, -96], [226, -74], N.capela] }, // carvalho → capela
  { kind: "path", w: 1.1, p: [R(-214), [30, -222], N.estacas, [144, -232], N.maquinas] }, // estacas → máquinas
  { kind: "path", w: 1, p: [[142, -104], [150, -150], [184, -186], N.maquinas] }, // carvalho → máquinas
  { kind: "path", w: 1.1, p: [[-66, -78], [-100, -118], [-150, -146], N.seara] }, // poste dos nomes → Seara
  { kind: "path", w: 1.1, p: [N.espadas, [-334, -6], [-326, -64], N.invernada, [-344, -176], N.barreira] }, // espadas → invernada → barreira de Ferrovale
  { kind: "path", w: 1.1, p: [N.seara, [-250, -186], [-300, -216], N.barreira] }, // Seara → barreira
  { kind: "lane", w: 1.8, p: [N.barreira, [-366, -238], [-388, -238], [-430, -238]] }, // barreira → Minas de Ferrovale
], AHALF, 47, altaX, FIM_A);
export const { caminho, noCaminho } = tracado(VOLTAS, AHALF, AZ, { x: altaX, w: 2.4, fim: FIM_A }, 1);

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
export const PLANOS_A: [number, number, number, number][] = [
  [...CIDADE, 60, 80], [...N.seara, 50, 68], [...N.portao, 20, 32], [...N.castelo, 34, 52], [...N.justa, 18, 30], [...N.arena, 17, 28], [...N.estrebaria, 16, 28], [...N.leiloada, 16, 28], [...N.adega, 15, 26],
  ...[N.lacre, N.bivaque, N.canil, N.moinhos, N.falcoaria, N.recado, N.forno, N.curral, N.alvos, N.arcas, N.capela, N.nomes, N.maquinas, N.estacas, N.comando, N.barreira].map(([x, z]): [number, number, number, number] => [x, z, 13, 24]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + AZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_A: Plateau[] = [
  P(346, -206, 16, 12, 3.8, 2.8), P(352, -212, 9, 7, 2.8, 2.6), // Penha dos Falcões, em dois degraus
  P(146, -122, 11, 8, 2.6, 1.4), // o alto do carvalho
  P(-342, 270, 13, 10, 3.0, 0.2), P(352, 62, 12, 10, 2.8, 3.0), P(-352, -132, 12, 12, 3.0, 0.3),
  P(-240, 236, 14, 9, 2.8, 0.9), P(-20, 252, 12, 8, 2.4, 2.2), P(270, 226, 13, 9, 2.6, 2.6), P(70, 78, 13, 8, 2.4, 0.4), P(-150, 122, 15, 9, 2.8, 1.8), P(-226, 20, 13, 8, 2.6, 5.0),
  P(236, 4, 14, 9, 2.8, 2.4), P(90, -46, 12, 8, 2.4, 1.0), P(-130, -200, 13, 9, 2.6, 5.4), P(258, -150, 14, 9, 2.8, 3.4), P(-260, -256, 14, 10, 3.0, 1.0), P(40, -168, 12, 8, 2.4, 0.4), P(-250, -76, 12, 8, 2.6, 2.4),
];

// ------------------------------------------------------------------ lugares
export const CHEGADA_A: [number, number] = [219, 380 + AZ]; // vindo da Baixada dos Corvos
export const OESTE_A = -238; // a barreira abriu: por aqui se passa pra Ferrovale
export const CHEGADA_A_OESTE: [number, number] = [-380, OESTE_A + AZ];
export const PENHORA_VOLTA: [number, number] = [206, 330 + AZ]; // onde se acorda depois de morrer aqui
export const SEARA_VOLTA: [number, number] = [-200, -148 + AZ]; // e quem cai na metade de cima
export const LIMPO_A: [number, number, number][] = Object.entries(NOVOS_A).map(([k, [x, z]]): [number, number, number] => [x, z, k === "penhora" ? 46 : k === "seara" ? 33 : k === "castelo" ? 38 : k === "justa" || k === "arena" ? 16 : k === "portao" ? 16 : 12]);
// roças: [x, z local, meia-largura, meia-altura]. Nas de trigo ninguém colheu; na Seara já é palha cortada
export const TRIGAIS: [number, number, number, number][] = [[92, 334, 24, 13], [-168, 270, 20, 11], [-226, 326, 15, 11], [-62, 160, 18, 12], [270, 82, 17, 12], [-216, 110, 17, 11], [52, 226, 15, 10]];
export const RESTOLHO: [number, number, number, number][] = [[-246, -122, 13, 11], [-166, -131, 11, 11]];
const dentro = (l: [number, number, number, number][], x: number, lz: number) => l.some(([a, b, w, h]) => Math.abs(x - a) < w && Math.abs(lz - b) < h);
export const noTrigo = (x: number, z: number) => dentro(TRIGAIS, x, z - AZ) && !noCaminho(x, z, 0.8);
export const naRoca = (x: number, z: number) => noTrigo(x, z) || (dentro(RESTOLHO, x, z - AZ) && !noCaminho(x, z, 0.8));

const PISADO: [keyof typeof NOVOS_A, number, number, number][] = [
  ["lacre", 11, 9, 1.1], ["bivaque", 14, 10, 1.1], ["justa", 20, 9, 1.3], ["canil", 12, 9, 1.2], ["adega", 13, 9, 1.1], ["moinhos", 13, 9, 1.0], ["falcoaria", 11, 9, 0.9], ["estrebaria", 15, 10, 1.2], ["leiloada", 13, 9, 1.1], ["recado", 10, 8, 1.0],
  ["forno", 12, 9, 1.2], ["curral", 13, 10, 1.3], ["alvos", 14, 8, 1.0], ["arcas", 11, 8, 1.1], ["espadas", 12, 9, 0.8], ["capela", 10, 8, 0.9], ["arena", 14, 13, 1.5], ["juramento", 9, 7, 0.9], ["nomes", 9, 7, 1.1], ["maquinas", 15, 10, 1.2],
  ["estacas", 13, 9, 1.1], ["invernada", 13, 10, 1.1], ["comando", 15, 10, 1.2], ["cerco", 15, 10, 1.3], ["portao", 24, 17, 1.7], ["barreira", 10, 8, 1.1],
];
const terreiroEm = naGrade(AHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 60) k = Math.max(k, c(206, 322, 20, 13) * 1.4, c(182, 312, 24, 4.4) * 1.3, c(234, 312, 22, 4.4) * 1.3, c(178, 344.6, 20, 3.4) * 1.2, c(238, 344.6, 20, 3.4) * 1.2);
  if (Math.hypot(x - N.seara[0], lz - N.seara[1]) < 50) k = Math.max(k, c(-200, -158, 20, 10) * 1.3, c(-204, -168, 24, 3.6) * 1.2, c(-222, -146, 9, 3) * 1.1);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - AZ, 0);
// a estrada real é calçada, e quem calçou cobrou por légua: inteira perto do castelo, faltando pedra perto da vila
export function lajes(x: number, z: number): number {
  const r = caminho(x, z), lz = z - AZ;
  if (r.kind !== "road" || r.d > r.w + 0.4) return 0;
  return lz < -40 ? 0.92 : lz < 200 ? 0.55 + 0.3 * ruido(x * 3 + 9, z * 1.7) : 0.25 + 0.4 * ruido(x * 3 + 9, z * 1.7);
}
// a estrada das roças: capões redondos entre um campo e outro, que o conde deixava pros falcões
const CAPOES: [number, number, number, number][] = [
  [-20, 356, 24, 15], [44, 318, 18, 13], [250, 254, 22, 16], [-264, 214, 20, 18], [-352, 200, 26, 34], [-60, 252, 24, 13], [160, 196, 26, 18], [260, 210, 18, 14], [364, 226, 22, 32], [8, 132, 22, 17], [-186, 146, 18, 13], [-160, 22, 24, 15],
  [80, 60, 20, 15], [268, 0, 20, 14], [180, -34, 24, 18], [-10, -10, 18, 13], [-254, -52, 22, 16], [-116, -160, 24, 16], [70, -148, 24, 16], [226, -146, 22, 16], [350, -90, 24, 26], [-282, -166, 18, 14], [-96, -226, 22, 14], [40, -330, 26, 15],
  [260, -290, 32, 22], [-234, -282, 26, 18], [-60, -356, 30, 14], [360, 130, 16, 24], [-300, 128, 20, 16], [-30, 40, 16, 12],
];
const mataEm = naGrade(AHALF + 34, 2, 1, (x, lz, g, o) => {
  const w = (ruido(x * 2.1 + 14, lz * 2.1 - 30) - 0.5) * 0.5; let f = 0;
  for (const [cx, cz, rx, rz] of CAPOES) if (Math.abs(x - cx) < rx * 1.6 && Math.abs(lz - cz) < rz * 1.6) f = Math.max(f, smooth((1.12 + w - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.4));
  g[o] = Math.max(f, mataFora("altamonte", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - AZ, 0);
// choupo dos dois lados da estrada real, a cada oito passos: a tropa marchava na sombra. Perto do castelo cortaram pra fazer estaca
export const CHOUPOS: [number, number, boolean][] = [];
for (let lz = 296; lz > -246; lz -= 8) for (const s of [-1, 1]) {
  const x = Math.round(altaX(lz) + s * 5), falta = Math.sin(lz * 7.3 + s * 2.1) > 0.82;
  if (!noCaminho(x, lz + AZ, 1.3) && !falta) CHOUPOS.push([x, lz, lz > -96]);
}
const biomaEm = naGrade(AHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (ruido(x * 2.3 + 40, lz * 2.3 - 20) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_A, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  // a guerra ficou no norte: chão revirado e queimado em volta do castelo
  const guerra = smooth((-190 - lz + (ruido(x, lz) - 0.5) * 60) / 90) * (1 - b("seara", 44));
  const w = Math.max(guerra * 0.26, b("cerco", 24) * 0.7, b("maquinas", 24) * 0.8, b("estacas", 20) * 0.7, b("comando", 22) * 0.4, b("espadas", 18) * 0.12, b("portao", 22) * 0.2);
  g[o] = smooth((ruido(x * 0.6 + 70, lz * 0.6) - 0.72) * 4) * 0.45;
  g[o + 1] = Math.max(0.24, 0.5 + wob + guerra * 0.24), g[o + 2] = Math.max(0, 0.42 - wob - guerra * 0.4 - w * 0.3), g[o + 3] = w * 0.6;
});
// campo aberto de cor clara: capim dourado e verde em manchas, papoula no meio do trigo
export const bioma = (x: number, z: number): Biome => { const lz = z - AZ; return { autumn: biomaEm(x, lz, 0), dark: 0, dry: biomaEm(x, lz, 1), lush: biomaEm(x, lz, 2), waste: biomaEm(x, lz, 3) }; };
// papoula em campo que ninguém ara; margarida na vila, na capela e na Seara
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - AZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  let pap = 0; for (const [cx, cz, w, h] of TRIGAIS) pap = Math.max(pap, near(cx, cz, Math.max(w, h) + 15));
  pap = Math.max(pap, near(...N.espadas, 32), near(...N.arcas, 26) * 0.8, near(230, -110, 50) * 0.8, near(-20, 0, 50) * 0.6);
  const mar = Math.max(near(...CIDADE, 46), near(...N.capela, 28), near(...N.seara, 40), near(...N.juramento, 24));
  return { d: smooth((n - 0.58 + Math.max(mar, pap) * 0.32) * 4) * (0.14 + Math.max(mar, pap) * 0.72), kind: pap > mar ? 1 : mar > 0.2 ? 0 : 3 };
}

export const LUGARES_A: Area[] = ([
  ["Vila da Penhora", "penhora", 44], ["Seara", "seara", 34], ["Castelo de Altamonte", "castelo", 30], ["Portão do Conde", "portao", 20], ["Barreira de Ferrovale", "barreira", 18],
  ["Trigo sem Dono", "trigo", 22], ["Porteira Lacrada", "lacre", 19], ["Bivaque da Estrada", "bivaque", 20], ["Campo de Justa", "justa", 24], ["Canil do Conde", "canil", 19], ["Adega do Conde", "adega", 20], ["Três Moinhos", "moinhos", 21],
  ["Falcoaria", "falcoaria", 20], ["Estrebaria Vazia", "estrebaria", 21], ["Casa Leiloada", "leiloada", 20], ["Torre do Recado", "recado", 19], ["Fornos do Rancho", "forno", 19], ["Curral do Meio", "curral", 20], ["Campo de Alvos", "alvos", 20],
  ["Arcas do Soldo", "arcas", 19], ["Campo das Espadas", "espadas", 20], ["Capela dos Dois Anjos", "capela", 19], ["Arena dos Touros", "arena", 21], ["Carvalho do Juramento", "juramento", 19], ["Poste dos Nomes", "nomes", 18], ["Penha dos Falcões", "penha", 20],
  ["Pátio das Máquinas", "maquinas", 21], ["Cerca de Estacas", "estacas", 20], ["Invernada dos Touros", "invernada", 21], ["Tenda do Comando", "comando", 21], ["Cerco Esquecido", "cerco", 21],
] as [string, keyof typeof NOVOS_A, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + AZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Campos de Altamonte", bd = 1;
  for (const a of LUGARES_A) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + AZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const ALTAMONTE_ZONES: SpawnZone[] = [
  Z(...N.trigo, 17, 7, [30, 31], 28, S("trigo", "Trigo sem Dono", "Espiga de Domingo", "ouro", "sozinho", "Espantalhos um a um, no meio do trigo. Ficam parados até você encostar."), ["espantalho", 1]),
  Z(...N.lacre, 14, 6, [30, 31], 30, S("lacre", "Porteira Lacrada", "Quebra-Lacre", "pocao", "cuidado", "Desertores aos pares. A escudada empurra: não lute de costas pra cerca."), ["desertor", 2]),
  Z(...N.bivaque, 15, 7, [30, 32], 30, S("bivaque", "Bivaque da Estrada", "Barraca Um", "xp", "cuidado", "As barracas ainda estão em linha, e eles também. Puxe a dupla da ponta."), ["desertor", 2]),
  Z(...N.adega, 15, 6, [31, 32], 30, S("adega", "Adega do Conde", "Copo Cheio", "ouro", "grupo", "Três por barril. Beberam o soldo que não veio. Um por vez, e longe da porta."), ["desertor", 3]),
  Z(...N.justa, 17, 6, [31, 33], 32, S("justa", "Campo de Justa", "Lança Partida", "equip", "cuidado", "Cavaleiros um a um, ainda treinando. A carga é comprida e reta: um passo pro lado."), ["cavaleiro-desertor", 1]),
  Z(...N.canil, 14, 7, [32, 33], 28, S("canil-a", "Canil do Conde", "Coleira de Prata", "essencia", "cuidado", "Mastins aos pares. Quando um segura, o outro já pulou."), ["mastim", 2]),
  Z(...N.forno, 14, 6, [32, 33], 30, S("forno", "Fornos do Rancho", "Pão de Ontem", "pocao", "grupo", "Três desertores por forno. O jantar é às seis, e a guarda também come."), ["desertor", 3]),
  Z(...N.moinhos, 15, 6, [32, 33], 32, S("moinhos", "Três Moinhos", "Vento Contra", "pedra", "cuidado", "Um de escudo e um de arco. Vá no de arco primeiro: ele mira onde você está."), ["desertor", 1], ["arqueiro-desertor", 1]),
  Z(...N.estrebaria, 16, 6, [32, 34], 32, S("estrebaria", "Estrebaria Vazia", "Ferradura", "ouro", "cuidado", "Um cavaleiro sem cavalo e um de escudo. Saia da linha dele e bata no outro."), ["cavaleiro-desertor", 1], ["desertor", 1]),
  Z(...N.leiloada, 15, 6, [32, 34], 32, S("leiloada", "Casa Leiloada", "Lote Quarenta", "ouro", "grupo", "Dois desertores e o mastim da casa, que mudou de dono."), ["desertor", 2], ["mastim", 1]),
  Z(...N.falcoaria, 14, 7, [33, 34], 28, S("falcoaria", "Falcoaria", "Luva Vazia", "essencia", "cuidado", "Falcões aos pares. Marcado, você apanha mais: derrube logo quem marcou."), ["falcao-caca", 2]),
  Z(...N.curral, 15, 6, [33, 34], 30, S("curral-a", "Curral do Meio", "Meia Tonelada", "xp", "sozinho", "Touros um a um. Eles viram na parede e voltam: saia duas vezes."), ["touro", 1]),
  Z(...N.recado, 14, 6, [33, 34], 32, S("recado", "Torre do Recado", "Olho de Falcão", "pedra", "cuidado", "Dois arqueiros. A chuva cai em volta de onde você parou: não pare."), ["arqueiro-desertor", 2]),
  Z(...N.capela, 14, 5, [33, 35], 36, S("capela-a", "Capela dos Dois Anjos", "O Mais Velho", "equip", "cuidado", "Jacentes aos pares. Lentos, duros, e a espada é de pedra maciça."), ["jacente", 2]),
  Z(...N.alvos, 15, 6, [34, 35], 32, S("alvos", "Campo de Alvos", "Na Mosca", "essencia", "cuidado", "Dois arqueiros por alvo. Encoste: de perto eles se atrapalham."), ["arqueiro-desertor", 2]),
  Z(...N.arcas, 14, 6, [34, 35], 32, S("arcas", "Arcas do Soldo", "Conta-Pedra", "pedra", "grupo", "Dois de escudo e um de arco, em volta de sete arcas de pedra. Ainda contam."), ["desertor", 2], ["arqueiro-desertor", 1]),
  Z(...N.espadas, 15, 6, [34, 35], 32, S("espadas", "Campo das Espadas", "Punho Solto", "equip", "cuidado", "Dois cavaleiros. Se os dois alinharem a carga, um passo resolve as duas."), ["cavaleiro-desertor", 2]),
  Z(...N.arena, 15, 6, [35, 36], 32, S("arena", "Arena dos Touros", "Último da Tarde", "xp", "cuidado", "Dois touros no redondel. A parede é deles: lute no meio."), ["touro", 2]),
  Z(...N.juramento, 14, 6, [35, 36], 34, S("juramento", "Carvalho do Juramento", "Mão no Peito", "xp", "grupo", "Dois que juraram e o mastim que não jurou nada."), ["desertor", 2], ["mastim", 1]),
  Z(...N.nomes, 14, 7, [35, 36], 28, S("nomes", "Poste dos Nomes", "Mil e Um", "essencia", "grupo", "Falcões de três em três. Marcam e mergulham: acabe com um de cada vez."), ["falcao-caca", 3]),
  Z(...N.penha, 15, 7, [36, 37], 28, S("penha", "Penha dos Falcões", "Asa da Condessa", "essencia", "grupo", "Três por ninho, em pedra alta. Encoste no barranco e espere o mergulho."), ["falcao-caca", 3]),
  Z(...N.estacas, 15, 6, [36, 37], 30, S("estacas", "Cerca de Estacas", "Dente na Estaca", "pocao", "grupo", "Três mastins por vão. O que segura não solta: derrube esse primeiro."), ["mastim", 3]),
  Z(...N.maquinas, 16, 6, [36, 37], 34, S("maquinas", "Pátio das Máquinas", "Contrapeso", "pedra", "grupo", "Um cavaleiro na frente e dois arcos atrás das máquinas. Dê a volta pelos arcos."), ["cavaleiro-desertor", 1], ["arqueiro-desertor", 2]),
  Z(...N.invernada, 16, 6, [36, 37], 32, S("invernada", "Invernada dos Touros", "Cerca Nenhuma", "ouro", "grupo", "Três touros sem cerca nenhuma. Puxe um, e corra em curva."), ["touro", 3]),
  Z(...N.cerco, 16, 6, [37, 38], 34, S("cerco", "Cerco Esquecido", "Última Trincheira", "xp", "grupo", "Três arcos e um falcão que marca. Quem fica marcado e parado não levanta."), ["arqueiro-desertor", 3], ["falcao-caca", 1]),
  Z(...N.comando, 16, 6, [37, 38], 36, S("comando", "Tenda do Comando", "General de Ninguém", "equip", "grupo", "Dois cavaleiros e um arqueiro. O melhor equipamento dos Campos, e a guarda mais dura."), ["cavaleiro-desertor", 2], ["arqueiro-desertor", 1]),
  // o chefe e os dois raros
  { monster: "conde", x: -20, z: -268 + AZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [38, 38] },
  { monster: "sir-ulrico", x: -112, z: 96 + AZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [36, 36] },
  { monster: "chifre-de-prata", x: -300, z: -86 + AZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [37, 37] },
];
