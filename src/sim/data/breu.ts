// Mata do Breu (níveis 25–33): 780 × 780 m de pinheiro fechado.
// Nas contas daqui, `lz` = z local (sul = +390; norte = −390). Chega-se pelo oeste, na estrada da madeira que vem da Baixada.
//
//   O breu das tochas e dos cascos do império saía daqui: pinheiro sangrado, resina na cumbuca, forno. Cada resineiro cuidava do
//   seu pinhal, e de noite ninguém entrava. Quem se atrasava seguia a corneta do vigia: dois toques longos e um curto.
//   Há sessenta anos o coveiro de Vila Velha encomendou duzentos e doze caixões, com pressa. Quarenta lenhadores passaram a
//   cortar dia e noite, e pra render mais derrubaram o Pinheiro-Mãe, em que nunca ninguém tinha encostado. No miolo tinha âmbar.
//   Naquela noite os lampiões foram apagando, um atrás do outro. Cada lenhador foi marcando a casca, pra achar a volta.
//   Todos marcaram. Agora toda árvore tem marca.
//   O vigia, Simão, tocou até acabar o fôlego. Depois entrou pra buscar um por um, chamando com a boca. Não parou até hoje.
//   Noventa e sete caixões foram entregues. Cento e quinze ficaram prontos no pátio da serraria.
//
// Do oeste pro leste e do sul pro norte: o Pouso da Lanterna; a casa do resineiro, o pinhal das cumbucas e os fornos; a serraria;
// a derrubada e o rancho dos quarenta; o toco do Pinheiro-Mãe no meio; e, no fundo, as teias e a torre da corneta.
import { MEIO, faixaDe } from "./faixas";
import { SUMIU, fora, mataFora } from "./contornos";
import { naGrade } from "./grade";
import { ILHAS, emenda } from "./ilhas";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const DZ = MEIO.breu;
export const DHALF = 390;
const I = ILHAS.breu;
export const naBreu = (z: number) => faixaDe(z) === 4;
export const OESTE_D = 120; // z local por onde se chega
export const NORTE_D = 112; // e o x por onde se sai pra Floresta Funda: a picada dos medidores

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.083 + z * 0.071 + 1.7) * Math.cos(x * 0.067 - z * 0.079 + 0.3) + Math.sin(x * 0.037 + z * 0.041 + 0.9) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const breuX0 = (lz: number) => Math.sin(lz / 36) * 11; // a estrada de arrasto, por onde descia a tora (medidas antigas)
const anda = (id: string, a: number, b: number): [number, number, number, number] => { const [dx, dz] = I.desl(id); return [a, b, dz, dx]; };
export const breuX = emenda(breuX0, [anda("torre", -420, -308), anda("mae", -124, -84), anda("sul", 350, 430)]);
export const FIM_D = -101 + I.desl("torre")[1]; // acaba no pé da torre
const R = (lz: number): P2 => [breuX(lz), lz], L = (...l: P2[]): P2[] => l.map(([x, z]) => I.leva(x, z));
// os lugares que vieram com o mapa grande
export const NOVOS_D = {
  tocos: [-290, 230], cervo: [-318, 318], busca: [-172, 152], boiada: [-62, 172], tora: [60, 330], tanque: [206, 200], marcas: [-62, 40], fio: [330, 40],
  urso: [-330, -60], raizes: [280, -60], capela: [-46, -200], ambar: [110, -210], fiacao: [230, -290], muda: [-250, -290], volta: [190, -120],
} satisfies Record<string, P2>;
const N = NOVOS_D;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.8, p: [...L([-134, 40], [-120, 40], [-104, 42], [-90, 46], [-70, 44]), [-290, 122], [-210, 114], [-110, 100], [-40, 98], R(96)] }, // Baixada → pouso → estrada de arrasto
  { kind: "path", w: 1.2, p: [...L([-86, 50], [-80, 66]), [-326, 180], [-306, 212], N.tocos, [-240, 246], ...L([-66, 80], [-46, 88]), [-120, 266], ...L([-20, 88]), R(258)] }, // pouso → primeiro corte → resineiro → pinhal
  { kind: "lane", w: 1.4, p: [[-284, 122], [-262, 96], [-240, 60], ...L([-70, 10], [-80, -8]), [-254, -40], ...L([-84, -28], [-76, -48]), [-226, -150], [-190, -190], ...L([-60, -64], [-40, -78]), [-110, -250], [-60, -282], R(-290)] }, // volta do oeste
  { kind: "lane", w: 1.4, p: [R(258), [50, 268], ...L([22, 84], [44, 86], [58, 84]), [184, 262], [236, 238], [266, 196], ...L([92, 58], [94, 46], [95, 32]), [288, 80], [278, 30], [270, 0], N.raizes, [274, -130], [244, -180], [196, -214], [124, -244], [60, -278], R(-290)] }, // volta do leste
  { kind: "path", w: 1.2, p: [[184, 262], [226, 290], ...L([82, 102])] }, // → serraria
  { kind: "path", w: 1.2, p: [R(118), [60, 122], ...L([26, 41], [44, 40], [62, 41]), [200, 128], [244, 134], ...L([94, 46])] }, // → derrubada
  { kind: "path", w: 1.2, p: [R(12), [40, 10], [90, 10], ...L([34, 4], [50, 3], [66, 4]), [220, 8], [270, 0]] }, // → rancho dos quarenta
  { kind: "path", w: 1.2, p: [R(-56), [-50, -48], ...L([-28, -15], [-42, -14], [-54, -12]), [-180, -30], [-220, -18], [-252, -22]] }, // → roda
  { kind: "path", w: 1.1, p: [[274, -130], [298, -146], ...L([104, -48], [105, -54])] }, // → casulos
  // ---- com o mapa grande
  { kind: "path", w: 1, p: [N.tocos, [-312, 272], N.cervo] }, // primeiro corte → salgueiro do cervo
  { kind: "path", w: 1, p: [[-196, 113], N.busca, [-134, 210], [-104, 266]] }, // acampamento da busca → pinhal
  { kind: "path", w: 1, p: [R(176), N.boiada, [-82, 220], [-80, 266]] }, // curral dos bois
  { kind: "path", w: 1, p: [R(314), [30, 324], N.tora, [104, 308], ...L([34, 86])] }, // tora atravessada → fornos
  { kind: "path", w: 1, p: [[180, 262], [194, 230], N.tanque, [200, 164], [198, 128]] }, // tanque de breu
  { kind: "path", w: 1, p: [R(42), N.marcas, [-110, 30], [-160, 20], [-206, 24], ...L([-70, 10])] }, // encruzilhada das marcas → toca
  { kind: "path", w: 1, p: [[288, 80], [318, 66], N.fio, [318, 2], [282, -20]] }, // ponte de fio
  { kind: "path", w: 1, p: [[-254, -40], [-296, -46], N.urso, [-346, -10], [-336, 44], [-302, 86], [-284, 118]] }, // toca do urso
  { kind: "path", w: 1.05, p: [R(-194), N.capela, [-96, -212], [-132, -220], [-150, -236]] }, // capela
  { kind: "path", w: 1.05, p: [R(-172), [60, -190], [104, -203], [118, -208], [126, -222], [130, -240]] }, // poça de âmbar
  { kind: "path", w: 1, p: [[196, -214], [222, -250], N.fiacao, [176, -314], [100, -310], [36, -298]] }, // fiação
  { kind: "lane", w: 1.9, p: [R(-298), [18, -302], [44, -305], [72, -307], [100, -310]] }, // a estrada vira antes da torre: quem segue por ela chega na Floresta Funda sem procurar
  { kind: "lane", w: 1.9, p: [[100, -310], [108, -334], [112, -362], [112, -388], [112, -430]] }, // → Floresta Funda
  { kind: "path", w: 1, p: [[-170, -238], [-208, -272], N.muda, [-300, -250], [-314, -180], [-280, -110], [-254, -60]] }, // muda do pinheiro
  { kind: "path", w: 1.1, p: [[274, -130], [230, -122], [190, -117], [130, -116], [76, -106], [52, -84], R(-72)] }, // Boa Volta
], DHALF, 47, breuX, FIM_D);
export const { caminho, noCaminho } = tracado(VOLTAS, DHALF, DZ, { x: breuX, w: 2.1, fim: FIM_D }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
export const PLANOS_D: [number, number, number, number][] = [...([[-88, 45, 33, 47], [-62, 84, 14, 24], [40, 88, 15, 25], [88, 106, 15, 25], [44, 40, 17, 28], [50, 3, 16, 27], [6, -34, 17, 28], [-40, -14, 13, 23], [2, -113, 14, 24], [104, -54, 13, 22], [-52, -70, 13, 23]] as [number, number, number, number][]).map(([x, z, a, b]): [number, number, number, number] => [...I.leva(x, z), a, b]),
  [N.volta[0], N.volta[1], 42, 58], ...[N.busca, N.boiada, N.tanque, N.marcas, N.capela, N.ambar, N.fiacao, N.muda, N.raizes].map(([x, z]): [number, number, number, number] => [x, z, 11, 22])];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + DZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
const Q = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => P(...I.leva(x, lz), rx, rz, h, dir);
export const BARRANCOS_D: Plateau[] = [
  Q(-94, 12, 12, 10, 2.8, 0.1), Q(-99, 7, 7, 6, 2.2, 0.3), // o barranco da toca
  Q(120, -58, 9, 14, 3.0, 3.1), Q(108, -72, 12, 7, 2.8, 1.6), // a garganta dos casulos
  Q(30, 62, 9, 6, 2.0, 1.7),
  Q(-28, 58, 10, 6, 2.1, 1.5),
  Q(-14, -58, 9, 6, 2.0, 1.6),
  Q(66, -22, 9, 7, 2.2, 2.0),
  Q(-104, -72, 11, 12, 2.6, 0.4),
  P(-342, -76, 12, 8, 2.8, 1.2), P(60, 350, 14, 8, 2.6, 4.4), P(346, 60, 9, 13, 2.8, 3.1), P(-40, 210, 12, 8, 2.4, 0.4), P(-120, -120, 13, 9, 2.6, 0.9), P(150, 60, 12, 8, 2.4, 2.4), P(-330, -210, 11, 12, 2.8, 0.2),
  P(-150, -320, 13, 9, 2.6, 1.4), P(330, -290, 12, 10, 2.8, 2.8), P(330, 250, 10, 13, 2.8, 3.3), P(-200, 330, 13, 9, 2.6, 4.6), P(96, -150, 11, 7, 2.2, 5.2),
];

// ------------------------------------------------------------------ lugares
export const POUSO_D = { x: -350, z: 126 + DZ };
export const CHEGADA_D: [number, number] = [-380, OESTE_D + DZ]; // vindo da Baixada, pela estrada da madeira
export const CHEGADA_D_SUL: [number, number] = [Math.round(breuX(378)), 380 + DZ]; // voltando do Brejo Fundo
export const CHEGADA_D_NORTE: [number, number] = [NORTE_D, -379 + DZ]; // voltando da Floresta Funda
export const POUSO_D_VOLTA: [number, number] = [-348, 131 + DZ]; // onde se acorda depois de morrer aqui
export const VOLTA_VOLTA: [number, number] = [190, -114 + DZ]; // e quem cai na metade do norte
// medidas antigas (o desenho anda com a ilha: breu-marcos.ts)
export const MARCOS_D = {
  pouso: [-90, 46] as P2,
  resineiro: [-62, 84] as P2,
  cumbucas: [-22, 90] as P2,
  fornos: [40, 88] as P2,
  serraria: [90, 109] as P2,
  toca: [-75, 10] as P2,
  pinguela: [94, 46] as P2,
  derrubada: [44, 40] as P2,
  roda: [-40, -14] as P2,
  oco: [-82, -34] as P2,
  rancho: [50, 3] as P2,
  veu: [-52, -70] as P2,
  mae: [8, -35] as P2, // o toco do Pinheiro-Mãe
  casulos: [104, -54] as P2,
  torre: [2, -114] as P2,
  atoleiro: [breuX0(114), 114] as P2, // a estrada do sul, que o brejo engoliu
};
const M = MARCOS_D;
// clareiras: aqui não nasce árvore (x, z local, raio)
export const LIMPO_D: [number, number, number][] = [...([
  [-88, 45, 32], [-62, 84, 14], [-22, 88, 13], [40, 88, 15], [90, 108, 15], [-74, 9, 14], [94, 47, 13], [44, 40, 18], [-40, -14, 14], [-82, -33, 14], [50, 3, 17], [-52, -70, 13], [8, -34, 17], [104, -53, 14], [2, -109, 21], [M.atoleiro[0], 116, 11],
] as [number, number, number][]).map(([x, z, q]): [number, number, number] => [...I.leva(x, z), q]),
  [196, 62, 7], [176, -176, 7], // onde andam os dois raros
  ...Object.entries(NOVOS_D).map(([k, [x, z]]): [number, number, number] => [x, z, k === "volta" ? 30 : 13])];
const ATOLA = I.leva(M.atoleiro[0], 118);
// a pinguela passa por cima de um córrego seco; o atoleiro é barro mole
export const barro = (x: number, z: number) => smooth((12 - Math.hypot(x - ATOLA[0], (z - DZ - ATOLA[1]) * 1.1) + Math.sin(x * 0.7) * 0.9) / 4);

const terreiro0 = I.nasIlhas((x, lz) => {
  const c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(-88, 44, 25, 9) * 1.3, c(-99, 63, 9, 3) * 1.2, c(-70, 64, 10, 3) * 1.2, c(-62, 85, 9, 8), c(40, 88, 13, 10) * 1.3, c(90, 106, 13, 10) * 1.2, c(44, 40, 14, 12) * 0.8, c(50, 3, 13, 11) * 1.2, c(8, -34, 12, 10), c(-75, 10, 9, 8), c(104, -54, 11, 9) * 0.9, c(2, -113, 10, 8), c(-82, -33, 9, 7) * 0.8);
});
const PISADO: [keyof typeof NOVOS_D, number, number, number][] = [["busca", 12, 9, 1.2], ["boiada", 13, 9, 1.3], ["tanque", 11, 8, 1.1], ["marcas", 9, 7, 0.9], ["capela", 10, 8, 1.1], ["raizes", 11, 9, 0.8], ["fiacao", 11, 9, 0.8], ["tora", 10, 6, 0.8], ["urso", 10, 7, 0.9]];
const terreiroEm = naGrade(DHALF + 34, 1, 1, (x, lz, g, o) => void (g[o] = terreiroCru(x, lz + DZ)));
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - DZ, 0);
function terreiroCru(x: number, z: number): number {
  const lz = z - DZ; let k = Math.max(terreiro0(x, lz), barro(x, z) * 1.3);
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  if (Math.abs(x - 190) < 34 && Math.abs(lz + 118) < 30) k = Math.max(k, 1.25 - Math.hypot((x - 190) / 24, (lz + 117) / 4.6), 1.1 - Math.hypot((x - 190) / 9, (lz + 107) / 5)); // Boa Volta
  return k;
}
// a mata: fechada em tudo que não é clareira nem caminho. O corte de sessenta anos atrás ainda se vê, mais ralo, em volta da derrubada
const DERRUBADA = I.leva(46, 30);
const mataEm = naGrade(DHALF + 34, 2, 1, (x, lz, g, o) => {
  if (fora("breu", x, lz) > SUMIU) return void (g[o] = 0);
  const z = lz + 4000; // só pra o sorteio não repetir o de outro mapa
  let f = (0.62 + 0.38 * ruido(x, z)) * (1 - 0.8 * smooth((ruido(x * 0.52 + 9, z * 0.52 - 40) - 0.6) * 5)); // clareira solta, onde uma árvore velha caiu
  f *= 1 - 0.6 * smooth(1.3 - Math.hypot((x - DERRUBADA[0]) / 34, (lz - DERRUBADA[1]) / 36));
  for (const [cx, cz, r] of LIMPO_D) if (Math.abs(x - cx) < r + 4 && Math.abs(lz - cz) < r + 4) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.5) / 3.5);
  g[o] = Math.max(f, mataFora("breu", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - DZ, 0);
// chão de agulha de pinheiro: frio e escuro no fundo, mais seco no corte, morto em volta das teias
const bio = (f: (b: (cx: number, cz: number, rx: number, rz: number) => number) => number) => I.nasIlhas((x, lz) => {
  const wob = (ruido(x * 2.1 + 17, (lz + DZ) * 2.1 - 33) - 0.5) * 0.3;
  return f((cx, cz, rx, rz) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5));
});
const waste0 = bio((b) => Math.max(b(104, -56, 20, 18), b(-52, -72, 17, 14) * 0.8, b(8, -35, 13, 11) * 0.5)), dry0 = bio((b) => Math.max(b(44, 40, 20, 18), b(40, 88, 18, 14) * 0.8));
const biomaEm = naGrade(DHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (ruido(x * 2.1 + 17, lz * 2.1 - 33) - 0.5) * 0.3, b = (id: keyof typeof NOVOS_D, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  const w = Math.max(waste0(x, lz), b("fio", 17) * 0.8, b("fiacao", 20), b("tanque", 14) * 0.7), d = Math.max(dry0(x, lz), b("tocos", 18) * 0.8, b("boiada", 15) * 0.6);
  g[o] = 0.75 + 0.25 * smooth(ruido(x * 0.6, lz * 0.6 + 50)) - d * 0.45, g[o + 1] = Math.max(0.12 + wob * 0.3, d * 0.7), g[o + 2] = Math.max(0, 0.35 - w - d) * 0.6 + b("muda", 16) * 0.5 + b("volta", 26) * 0.35, g[o + 3] = w * 0.5;
});
export const bioma = (x: number, z: number): Biome => { const lz = z - DZ; return { autumn: 0, dark: biomaEm(x, lz, 0), dry: biomaEm(x, lz, 1), lush: biomaEm(x, lz, 2), waste: biomaEm(x, lz, 3) }; };
// flor nenhuma: sem sol não abre. Só na sepultura que alguém cuida, em Boa Volta e em volta da muda
const FLOR: [number, number, number][] = [[...I.leva(-101, 53), 2.6], [178, -108, 5], [204, -110, 5], [N.muda[0], N.muda[1], 6]];
export function flores(x: number, z: number): { d: number; kind: number } {
  return { d: FLOR.some(([a, b, r]) => Math.hypot(x - a, z - DZ - b) < r) ? 0.5 : 0, kind: 0 };
}

export const LUGARES_D: Area[] = [...(
  [
    ["Pouso da Lanterna", -88, 45, 33], ["Casa do Resineiro", -62, 84, 16], ["Pinhal das Cumbucas", -22, 90, 17], ["Fornos de Breu", 40, 88, 17], ["Serraria Velha", 90, 108, 17], ["Toca do Barranco", -75, 10, 16],
    ["Pinguela das Teias", 94, 46, 16], ["Derrubada Velha", 44, 40, 20], ["Roda de Cogumelos", -40, -14, 16], ["Tronco Oco", -82, -34, 16], ["Rancho dos Quarenta", 50, 3, 19], ["Véu das Viúvas", -52, -70, 16],
    ["Pinheiro-Mãe", 8, -34, 19], ["Boca dos Casulos", 104, -54, 16], ["Torre da Corneta", 2, -113, 15], ["Estrada Afundada", M.atoleiro[0], 116, 12],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x: I.leva(x, z)[0], z: I.leva(x, z)[1] + DZ, r })),
  ...([
    ["Boa Volta", "volta", 32], ["Primeiro Corte", "tocos", 19], ["Barreiro do Cervo", "cervo", 19], ["Acampamento da Busca", "busca", 18], ["Curral dos Bois", "boiada", 18], ["Tora Atravessada", "tora", 18], ["Tanque de Breu", "tanque", 18],
    ["Encruzilhada das Marcas", "marcas", 18], ["Ponte de Fio", "fio", 18], ["Toca do Urso", "urso", 19], ["Tocos de Pé", "raizes", 19], ["Capela dos Chapéus", "capela", 18], ["Poça de Âmbar", "ambar", 18], ["Fiação", "fiacao", 20], ["Muda do Pinheiro", "muda", 19],
  ] as [string, keyof typeof NOVOS_D, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + DZ, r })),
];
export function lugarAt(x: number, z: number): string {
  let best = "Mata do Breu", bd = 1;
  for (const a of LUGARES_D) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + DZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
const V = (x: number, lz: number, ...q: Parameters<typeof Z> extends [number, number, ...infer U] ? U : never): SpawnZone => Z(...(I.leva(x, lz).map(Math.round) as P2), ...q); // lugar antigo
export const BREU_ZONES: SpawnZone[] = [
  V(-62, 84, 12, 7, [25, 26], 28, S("resineiro", "Casa do Resineiro", "Bafo-de-Mofo", "pocao", "sozinho", "Um cogumelo por vez, e lentos. Saia da nuvem que eles soltam no chão."), ["cogumelo", 1]),
  V(-22, 88, 12, 6, [25, 27], 28, S("cumbucas", "Pinhal das Cumbucas", "Língua-de-Resina", "essencia", "cuidado", "Morcegos de três em três, e a mordida cura eles. Mate um de cada vez, depressa."), ["morcego-tronco", 3]),
  V(-74, 5, 10, 6, [26, 27], 28, S("toca", "Toca do Barranco", "Dente-Trincado", "xp", "cuidado", "Lobos aos pares, e pelas costas mordem mais forte. Encoste no barranco."), ["lobo-negro", 2]),
  V(40, 88, 13, 6, [26, 28], 30, S("fornos", "Fornos de Breu", "Carvoeiro", "ouro", "sozinho", "Um lenhador só, mas o machado dele derruba árvore. Quando levantar, saia da frente."), ["lenhador-perdido", 1]),
  V(94, 47, 12, 6, [27, 28], 30, S("pinguela", "Pinguela das Teias", "Perna-Comprida", "pedra", "cuidado", "Duas aranhas. A teia prende de longe: chegue perto logo, ou saia do alcance."), ["aranha-gigante", 2]),
  V(44, 40, 15, 6, [28, 29], 32, S("derrubada", "Derrubada Velha", "Último Turno", "ouro", "cuidado", "Dois lenhadores. Fique do lado de um e o outro perde o golpe."), ["lenhador-perdido", 2]),
  V(-40, -14, 13, 6, [28, 29], 30, S("roda", "Roda de Cogumelos", "Chapéu-Preto", "pocao", "grupo", "Três nuvens ao mesmo tempo. Puxe pra fora da roda antes de bater."), ["cogumelo", 3]),
  V(-82, -33, 13, 6, [28, 30], 32, S("oco", "Tronco Oco", "Asa-de-Couro", "essencia", "grupo", "Quatro morcegos de uma vez. Golpe em área limpa o tronco inteiro."), ["morcego-tronco", 4]),
  V(50, 3, 14, 6, [29, 31], 34, S("rancho", "Rancho dos Quarenta", "Mestre de Turma", "equip", "grupo", "Dois lenhadores e o lobo que anda com eles. Tire o lobo primeiro."), ["lenhador-perdido", 2], ["lobo-negro", 1]),
  V(-52, -70, 13, 6, [30, 31], 32, S("veu", "Véu das Viúvas", "Noiva-Cinza", "essencia", "cuidado", "Duas viúvas, rápidas, e o veneno dura. Tenha poção na mão antes de entrar."), ["viuva-cinza", 2]),
  V(8, -34, 15, 6, [31, 32], 34, S("mae", "Pinheiro-Mãe", "Olho-de-Âmbar", "xp", "grupo", "A matilha inteira, de quatro em quatro. Encoste no toco: ninguém te pega pelas costas."), ["lobo-negro", 4]),
  V(104, -53, 13, 6, [31, 33], 36, S("casulos", "Boca dos Casulos", "Fiandeira", "equip", "grupo", "Uma prende e a outra envenena. O melhor lugar da mata pra equipamento."), ["aranha-gigante", 2], ["viuva-cinza", 2]),
  // ---- com o mapa grande: do pouso pra dentro
  Z(...N.tocos, 14, 7, [25, 26], 28, S("tocos", "Primeiro Corte", "Chapéu-Rachado", "pocao", "cuidado", "Nasceram em cima dos tocos e andam aos pares. Lute fora da nuvem."), ["cogumelo", 2]),
  Z(...N.boiada, 14, 6, [25, 27], 28, S("boiada", "Curral dos Bois", "Focinho Branco", "xp", "cuidado", "Lobos aos pares, dentro do curral. Fique de costas pra cerca."), ["lobo-negro", 2]),
  Z(...N.tora, 14, 6, [26, 27], 30, S("tora", "Tora Atravessada", "Cunha-Mestra", "ouro", "sozinho", "Um lenhador por vez, ainda tentando soltar a tora. O machado desce em linha."), ["lenhador-perdido", 1]),
  Z(...N.busca, 14, 6, [26, 28], 28, S("busca", "Acampamento da Busca", "Apaga-Fogueira", "essencia", "cuidado", "Morcegos de três em três, dormindo dentro das barracas. A mordida cura eles."), ["morcego-tronco", 3]),
  Z(...N.cervo, 15, 6, [27, 28], 30, S("cervo", "Barreiro do Cervo", "Galhada Torta", "xp", "sozinho", "Baixou a cabeça, vem correndo. Saia da linha e bata pelo lado."), ["cervo", 1]),
  Z(...N.tanque, 14, 6, [27, 29], 30, S("tanque", "Tanque de Breu", "Oito Patas Pretas", "pedra", "cuidado", "Duas aranhas que vivem do que fica preso no breu. Não deixe a teia te segurar lá."), ["aranha-gigante", 2]),
  Z(...N.marcas, 14, 6, [28, 29], 32, S("marcas", "Encruzilhada das Marcas", "Sem Rumo", "ouro", "cuidado", "Um lenhador e o lobo que vem atrás dele. O lobo procura as suas costas."), ["lenhador-perdido", 1], ["lobo-negro", 1]),
  Z(...N.fio, 14, 6, [29, 30], 32, S("fio", "Ponte de Fio", "Tece-Longe", "essencia", "cuidado", "Uma prende e a outra envenena. Mate a cinza primeiro."), ["viuva-cinza", 1], ["aranha-gigante", 1]),
  Z(...N.urso, 15, 6, [29, 30], 34, S("urso", "Toca do Urso", "Rapa-Colmeia", "equip", "sozinho", "Um urso só, com vida de três. Quando ficar de pé, afaste."), ["urso-negro", 1]),
  Z(...N.raizes, 15, 6, [30, 31], 34, S("raizes", "Tocos de Pé", "Raiz de Setecentos", "pedra", "sozinho", "Lento e duro. A raiz sai do chão embaixo de você: não pare no lugar."), ["tronco-vivo", 1]),
  Z(...N.capela, 14, 6, [30, 31], 34, S("capela", "Capela dos Chapéus", "O Que Rezava", "equip", "grupo", "Três lenhadores juntos. Puxe pela porta, um de cada vez se der."), ["lenhador-perdido", 3]),
  Z(...N.ambar, 14, 6, [30, 32], 30, S("ambar", "Poça de Âmbar", "Mel-de-Pedra", "pocao", "grupo", "Quatro cogumelos em volta da poça. Golpe em área, e nunca parado."), ["cogumelo", 4]),
  Z(...N.fiacao, 15, 6, [31, 33], 34, S("fiacao", "Fiação", "Roca Velha", "essencia", "grupo", "Três viúvas. O veneno soma: beba antes de precisar."), ["viuva-cinza", 3]),
  Z(...N.muda, 15, 6, [32, 33], 36, S("muda", "Muda do Pinheiro", "Guarda da Muda", "xp", "grupo", "Dois ursos rondando a árvore nova. Um por vez, longe dela."), ["urso-negro", 2]),
  // o chefe e os dois raros
  { monster: "uivo", x: 6, z: -336 + DZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [33, 33] },
  { monster: "oito-olhos", x: 176, z: -176 + DZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [32, 32] },
  { monster: "lenhador-sem-sombra", x: 196, z: 62 + DZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [30, 30] },
];
