// Baixada dos Corvos (níveis 20–28): 260 × 260 m, onde a água do ribeirão da Estrada Velha ia parar; o meio fica em (0, −980).
// Nas contas daqui, `lz` = z local (sul = +130; norte = −130). Chega-se pelo oeste, descendo o leito seco.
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
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const BZ = MEIO.baixada;
export const BHALF = 130;
export const naBaixada = (z: number) => faixaDe(z) === 3;
export const OESTE = 62; // z local por onde se chega
export const LESTE_B = 4; // z local da estrada da madeira, que vai pra Mata do Breu
export const CHEGADA_B_LESTE: [number, number] = [120, LESTE_B + BZ]; // voltando de lá

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.089 + z * 0.077 + 0.4) * Math.cos(x * 0.061 - z * 0.081 + 1.1) + Math.sin(x * 0.034 + z * 0.043 + 2.2) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const baixadaX = (lz: number) => Math.sin(lz / 33) * 10; // a rua velha, que ia de Tresvias até o cemitério
export const FIM_B = -100; // acaba aos pés da última cova
const R = (lz: number): P2 => [baixadaX(lz), lz];
const VOLTAS: Volta[] = [
  { kind: "lane", w: 1.7, p: [[-134, OESTE], [-120, 62], [-106, 64], [-92, 66], [-70, 64], [-46, 60], [-20, 57], R(55)] }, // leito seco → porteira → vila
  { kind: "path", w: 1.1, p: [[-86, 68], [-78, 80], [-70, 90], [-56, 95], [-36, 93], [-14, 90], R(88)] }, // porteira → roça → aboboral
  { kind: "lane", w: 1.35, p: [[-70, 64], [-63, 48], [-60, 34], [-65, 14], [-74, -4], [-77, -20], [-72, -44], [-62, -66], [-56, -82], [-34, -93], R(-92)] }, // volta do oeste
  { kind: "lane", w: 1.35, p: [R(88), [24, 95], [40, 96], [62, 89], [80, 78], [90, 66], [95, 46], [93, 24], [88, 4], [82, -20], [73, -42], [64, -56], [46, -75], [24, -87], R(-88)] }, // volta do leste
  { kind: "path", w: 1.1, p: [R(52), [22, 51], [36, 52], [58, 57], [76, 63], [90, 66]] }, // vila → casas de baixo → moinho
  { kind: "path", w: 1.1, p: [R(6), [22, 6], [46, 3], [66, 3], [88, 4]] }, // praça → vala
  { kind: "lane", w: 1.5, p: [[88, 4], [98, 1], [108, 2], [120, 4], [134, 4]] }, // vala → estrada da madeira → Mata do Breu
  { kind: "path", w: 1.1, p: [[-77, -20], [-54, -27], [-30, -33], R(-34)] }, // milharal → igreja
  { kind: "path", w: 1, p: [[-73, -42], [-88, -52], [-100, -60]] }, // → figueira
  { kind: "path", w: 1, p: [[-60, 36], [-46, 36]] }, // viveiro → beira da lagoa
];
export const { caminho, noCaminho } = tracado(VOLTAS, BHALF, BZ, { x: baixadaX, w: 2, fim: FIM_B });

// ------------------------------------------------------------------ relevo próprio (a mesma conta em GLSL: terrain.ts)
export const LAGOA: [number, number, number, number] = [-29, 34, 8, 15]; // fundo seco: x, z local, raio do fundo, raio da borda
export const PLANOS_B: [number, number, number, number][] = [[-92, 66, 20, 36], [2, 8, 25, 42], [36, 52, 17, 29], [-14, -44, 17, 29], [42, 98, 13, 22], [92, 66, 11, 20], [88, 4, 13, 22], [66, -60, 17, 28], [-56, -82, 15, 25], [-58, 96, 13, 22]];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + BZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_B: Plateau[] = [
  P(-1, -118, 13, 8, 2.6, 1.57), // o alto da última cova
  P(-104, 28, 11, 9, 2.6, 0.2), P(-108, 24, 6, 5, 2.2, 0.4), // beira do antigo ribeirão
  P(-24, -112, 9, 6, 2.2, 1.3),
  P(112, -34, 9, 13, 2.8, 3.1),
  P(56, 24, 8, 5, 1.9, 1.7),
  P(100, -104, 13, 8, 2.8, 2.4),
];

// ------------------------------------------------------------------ lugares
export const PORTEIRA = { x: -92, z: 66 + BZ };
export const CHEGADA_B: [number, number] = [-120, OESTE + BZ]; // vindo da Estrada Velha, pelo leito seco
export const PORTEIRA_VOLTA: [number, number] = [-90, 71 + BZ]; // onde se acorda depois de morrer aqui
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
  muro: [baixadaX(114), 114] as P2, // onde Tresvias fechou a estrada
};
const M = MARCOS_B;
export const LIMPO_B: [number, number, number][] = [
  [-92, 66, 24], [-58, 96, 15], [-62, 34, 15], [-14, 88, 14], [42, 98, 15], [36, 52, 19], [92, 66, 14], [2, 8, 27], [88, 4, 14], [-78, -20, 14], [-16, -46, 19], [66, -60, 19], [-56, -82, 17], [-104, -64, 9], [-1, -114, 12], [M.muro[0], 114, 10], [-29, 34, 12], [-122, 62, 9],
];
// roças: sulco de arado aberto, sem nada nascendo (x, z local, meia-largura, meia-altura)
export const ROCAS: [number, number, number, number][] = [[-58, 97, 13, 8], [-14, 89, 11, 7], [-79, -20, 12, 10]];
export const naRoca = (x: number, z: number) => ROCAS.some(([a, b, w, h]) => Math.abs(x - a) < w && Math.abs(z - BZ - b) < h) && !noCaminho(x, z, 0.4);
export const lagoa = (x: number, z: number) => smooth((LAGOA[3] - Math.hypot(x - LAGOA[0], (z - BZ - LAGOA[1]) * 1.15) + Math.sin(x * 0.6) * 0.8) / 4);

export function terreiro(x: number, z: number): number {
  const lz = z - BZ, c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, lagoa(x, z) * 1.3, c(-92, 66, 20, 14) * 1.2, c(2, 8, 20, 15) * 1.2, c(36, 52, 15, 12), c(-62, 34, 11, 9), c(42, 98, 12, 9) * 1.3, c(92, 66, 9, 8), c(-12, -34, 12, 9), c(88, 4, 10, 8), c(66, -60, 14, 11) * 0.8, c(-56, -82, 14, 11) * 1.3, c(-1, -112, 11, 8) * 1.2);
}
// a praça ainda tem calçamento; a rua, só uns pedaços
export function lajes(x: number, z: number): number {
  const lz = z - BZ, d = Math.hypot(x - 2, (lz - 8) * 1.15);
  const praca = smooth((14 - d) / 5) * (0.72 + 0.3 * ruido(x * 2.1, z * 2.3)), r = caminho(x, z);
  return Math.max(praca, r.kind === "road" && r.d < r.w + 0.3 && lz < 62 && lz > -56 ? 0.3 + 0.35 * ruido(x * 3 + 9, z * 1.7) : 0);
}
export function mata(x: number, z: number): number {
  const lz = z - BZ, blob = (cx: number, cz: number, rx: number, rz: number) => smooth(1.15 - Math.hypot((x - cx) / rx, (lz - cz) / rz));
  let f = Math.max(blob(-108, -62, 26, 26) * 0.75, blob(-104, 104, 26, 20), blob(112, 106, 22, 22), blob(16, 72, 14, 7) * 0.5, blob(66, 32, 18, 9) * 0.55, blob(-34, -62, 13, 9) * 0.6, blob(110, -66, 20, 24) * 0.8, blob(44, -104, 24, 13) * 0.8, blob(-88, -108, 28, 16) * 0.9, blob(-42, 6, 13, 10) * 0.5, blob(36, -28, 17, 11) * 0.55);
  f = Math.max(f, smooth((ruido(x + 31, z) - 0.88) * 5) * 0.4);
  return Math.max(f, mataFora("baixada", x, lz));
}
// salgueiro em roda da lagoa: plantaram pra segurar a margem, e a raiz ainda procura água
export function salgueiro(x: number, z: number): number {
  const d = Math.hypot(x - LAGOA[0], z - BZ - LAGOA[1]);
  return d > 14.5 && d < 18 ? 0.2 : 0;
}
// baixada: capim cor de palha, terra preta onde se plantava, sombra nas bordas, barro rachado na lagoa
export function bioma(x: number, z: number): Biome {
  const lz = z - BZ, wob = (ruido(x * 2.3 + 40, z * 2.3 - 20) - 0.5) * 0.35;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5);
  const waste = Math.max(blob(-56, -82, 17, 14), blob(-1, -114, 14, 11), blob(88, 4, 13, 10) * 0.8);
  const autumn = Math.max(blob(-108, -62, 34, 34), blob(44, -104, 34, 20), blob(66, 32, 24, 14) * 0.7, blob(-14, -46, 24, 16) * 0.7);
  return { autumn, dark: Math.max(0.3, smooth((ruido(x * 0.7, z * 0.7 + 90) - 0.3) * 2) * 0.8), dry: Math.max(0.35, 0.72 + wob - waste * 0.3 - autumn * 0.3), lush: 0, waste: waste * 0.42 };
}
// flor só onde alguém ainda leva: margarida no cemitério; papoula brotou sozinha na vala
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - BZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const mar = near(66, -60, 20), pap = near(88, 4, 17);
  return { d: smooth((n - 0.66 + Math.max(mar, pap) * 0.34) * 4) * (0.05 + Math.max(mar * 0.3, pap * 0.7)), kind: pap > mar ? 1 : 0 };
}

export const LUGARES_B: Area[] = (
  [
    ["Porteira da Baixada", -92, 66, 24], ["Roça dos Espantalhos", -58, 96, 18], ["Viveiro Aberto", -62, 34, 17], ["Lagoa Seca", -29, 34, 15], ["Aboboral", -14, 88, 16], ["Curral da Espera", 42, 98, 18], ["Casas de Baixo", 36, 52, 18],
    ["Moinho do Noivo", 92, 66, 17], ["Praça de Vila Velha", 2, 8, 22], ["Vala da Febre", 88, 4, 17], ["Milharal Seco", -78, -20, 18], ["Igreja sem Sino", -14, -44, 19], ["Cemitério de Vila Velha", 66, -60, 20],
    ["Covas Abertas", -56, -82, 19], ["Figueira dos Corvos", -104, -64, 13], ["A Última Cova", -1, -114, 14], ["Muro da Febre", M.muro[0], 114, 11],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x, z: z + BZ, r }));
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
export const BAIXADA_ZONES: SpawnZone[] = [
  Z(-58, 96, 14, 7, [20, 21], 28, S("roca-b", "Roça dos Espantalhos", "Paletó de Domingo", "ouro", "sozinho", "Ficam parados até você chegar perto. Escolha um, e saia do giro dele."), ["espantalho", 1]),
  Z(-62, 34, 13, 6, [20, 22], 28, S("viveiro", "Viveiro Aberto", "Bico-Rachado", "essencia", "cuidado", "Corvos de três em três. A bicada cega por um instante: não ande no escuro, bata parado."), ["corvo", 3]),
  Z(-14, 88, 13, 6, [21, 22], 28, S("aboboral", "Aboboral", "Moranga-Mãe", "pocao", "cuidado", "Estouram quando morrem. Derrube e dê dois passos pra trás."), ["abobora", 2]),
  Z(42, 98, 13, 6, [21, 23], 28, S("curral-b", "Curral da Espera", "Fiel", "xp", "cuidado", "Cães aos pares, rápidos, e a mordida sangra. Encoste numa parede."), ["cao-morto", 2]),
  Z(36, 52, 13, 6, [22, 23], 30, S("casas", "Casas de Baixo", "Dona da Casa Três", "ouro", "cuidado", "Voltaram pra casa e não gostam de visita. São lentos: não deixe agarrar."), ["aldeao-corrompido", 2]),
  Z(92, 66, 12, 6, [22, 24], 30, S("moinho", "Moinho do Noivo", "Sombra-de-Pá", "essencia", "grupo", "Quatro corvos de uma vez. Golpe em área limpa o ninho inteiro."), ["corvo", 4]),
  Z(2, 8, 15, 6, [23, 24], 32, S("praca", "Praça de Vila Velha", "Padrinho", "xp", "grupo", "Os convidados, de três em três. Puxe um grupo por vez, pra longe da mesa."), ["aldeao-corrompido", 3]),
  Z(88, 4, 12, 6, [24, 25], 32, S("vala-b", "Vala da Febre", "Cal-na-Mão", "pedra", "grupo", "Um coveiro e os dois que ele estava enterrando. Tire o da pá primeiro."), ["coveiro-corrompido", 1], ["aldeao-corrompido", 2]),
  Z(-78, -20, 13, 6, [24, 25], 30, S("milharal", "Milharal Seco", "Vestido de Noiva", "pocao", "cuidado", "Espantalhos aos pares. O giro de um pega você enquanto olha pro outro."), ["espantalho", 2]),
  Z(-5, -36, 11, 6, [25, 26], 34, S("igreja", "Igreja sem Sino", "Sacristão", "equip", "grupo", "Dois da missa e o cão que esperava na porta."), ["aldeao-corrompido", 2], ["cao-morto", 1]),
  Z(66, -60, 14, 6, [25, 27], 34, S("cemiterio", "Cemitério de Vila Velha", "Pá-de-Prata", "equip", "grupo", "Os ajudantes de Anísio. O melhor lugar da Baixada pra equipamento."), ["coveiro-corrompido", 2], ["aldeao-corrompido", 1]),
  Z(-56, -82, 14, 6, [26, 28], 36, S("covas", "Covas Abertas", "O Que Falta", "pedra", "grupo", "Dois coveiros e dois cães. Não pare na beira das covas."), ["coveiro-corrompido", 2], ["cao-morto", 2]),
  // o chefe e os dois raros
  { monster: "coveiro-mor", x: -1, z: -113 + BZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [28, 28] },
  { monster: "noiva-do-poco", x: 20, z: -16 + BZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [26, 26] },
  { monster: "penas-negras", x: -98, z: -60 + BZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [25, 25] },
];
