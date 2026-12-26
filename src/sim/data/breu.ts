// Mata do Breu (níveis 25–33): 260 × 260 m de pinheiro fechado; o meio fica em (0, −1260).
// Nas contas daqui, `lz` = z local (sul = +130; norte = −130). Chega-se pelo oeste, na estrada da madeira que vem da Baixada.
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
import { SUMIU, fora, mataFora } from "./contornos";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const DZ = -1260;
export const DHALF = 130;
export const naBreu = (z: number) => z <= -1120 && z > -1400; // mais longe já é o Brejo Fundo (brejo.ts)
export const OESTE_D = 40; // z local por onde se chega

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.083 + z * 0.071 + 1.7) * Math.cos(x * 0.067 - z * 0.079 + 0.3) + Math.sin(x * 0.037 + z * 0.041 + 0.9) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
export const breuX = (lz: number) => Math.sin(lz / 36) * 11; // a estrada de arrasto, por onde descia a tora
export const FIM_D = -101; // acaba no pé da torre
const R = (lz: number): P2 => [breuX(lz), lz];
const VOLTAS: Volta[] = [
  { kind: "lane", w: 1.8, p: [[-134, OESTE_D], [-120, 40], [-104, 42], [-90, 46], [-70, 44], [-46, 38], [-22, 34], R(33)] }, // Baixada → pouso → estrada de arrasto
  { kind: "path", w: 1.2, p: [[-86, 50], [-80, 66], [-66, 80], [-46, 88], [-20, 88], R(82)] }, // pouso → resineiro → pinhal
  { kind: "lane", w: 1.4, p: [[-70, 44], [-66, 28], [-70, 10], [-80, -8], [-84, -28], [-76, -48], [-60, -64], [-40, -78], [-20, -88], R(-90)] }, // volta do oeste
  { kind: "lane", w: 1.4, p: [R(78), [22, 84], [44, 86], [66, 80], [84, 66], [94, 46], [96, 24], [90, 2], [92, -20], [84, -42], [68, -60], [48, -74], [26, -86], R(-90)] }, // volta do leste
  { kind: "path", w: 1.2, p: [[66, 80], [74, 92], [82, 102]] }, // → serraria
  { kind: "path", w: 1.2, p: [R(40), [22, 41], [44, 40], [70, 42], [94, 46]] }, // → derrubada
  { kind: "path", w: 1.2, p: [R(4), [20, 5], [50, 3], [70, 4], [90, 2]] }, // → rancho dos quarenta
  { kind: "path", w: 1.2, p: [R(-14), [-20, -16], [-42, -14], [-62, -10], [-80, -8]] }, // → roda
  { kind: "path", w: 1.1, p: [[92, -20], [104, -30], [108, -42], [105, -54]] }, // → casulos
];
export const { caminho, noCaminho } = tracado(VOLTAS, DHALF, DZ, { x: breuX, w: 2.1, fim: FIM_D });

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
export const PLANOS_D: [number, number, number, number][] = [[-88, 45, 33, 47], [-62, 84, 14, 24], [40, 88, 15, 25], [88, 106, 15, 25], [44, 40, 17, 28], [50, 3, 16, 27], [6, -34, 17, 28], [-40, -14, 13, 23], [2, -113, 14, 24], [104, -54, 13, 22], [-52, -70, 13, 23]];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + DZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_D: Plateau[] = [
  P(-94, 12, 12, 10, 2.8, 0.1), P(-99, 7, 7, 6, 2.2, 0.3), // o barranco da toca
  P(120, -58, 9, 14, 3.0, 3.1), P(108, -72, 12, 7, 2.8, 1.6), // a garganta dos casulos
  P(30, 62, 9, 6, 2.0, 1.7),
  P(-28, 58, 10, 6, 2.1, 1.5),
  P(-14, -58, 9, 6, 2.0, 1.6),
  P(66, -22, 9, 7, 2.2, 2.0),
  P(-104, -72, 11, 12, 2.6, 0.4),
];

// ------------------------------------------------------------------ lugares
export const POUSO_D = { x: -90, z: 46 + DZ };
export const CHEGADA_D: [number, number] = [-120, OESTE_D + DZ]; // vindo da Baixada, pela estrada da madeira
export const CHEGADA_D_SUL: [number, number] = [Math.round(breuX(118)), 120 + DZ]; // voltando do Brejo Fundo
export const POUSO_D_VOLTA: [number, number] = [-88, 51 + DZ]; // onde se acorda depois de morrer aqui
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
  atoleiro: [breuX(114), 114] as P2, // a estrada do sul, que o brejo engoliu
};
const M = MARCOS_D;
// clareiras: aqui não nasce árvore (x, z local, raio)
export const LIMPO_D: [number, number, number][] = [
  [-88, 45, 32], [-62, 84, 14], [-22, 88, 13], [40, 88, 15], [90, 108, 15], [-74, 9, 14], [94, 47, 13], [44, 40, 18], [-40, -14, 14], [-82, -33, 14], [50, 3, 17], [-52, -70, 13], [8, -34, 17], [104, -53, 14], [2, -109, 21], [M.atoleiro[0], 116, 11],
  [66, 24, 7], [72, -62, 7], // onde andam os dois raros
];
// a pinguela passa por cima de um córrego seco; o atoleiro é barro mole
export const barro = (x: number, z: number) => smooth((12 - Math.hypot(x - M.atoleiro[0], (z - DZ - 118) * 1.1) + Math.sin(x * 0.7) * 0.9) / 4);

export function terreiro(x: number, z: number): number {
  const lz = z - DZ, c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, barro(x, z) * 1.3, c(-88, 44, 25, 9) * 1.3, c(-99, 63, 9, 3) * 1.2, c(-70, 64, 10, 3) * 1.2, c(-62, 85, 9, 8), c(40, 88, 13, 10) * 1.3, c(90, 106, 13, 10) * 1.2, c(44, 40, 14, 12) * 0.8, c(50, 3, 13, 11) * 1.2, c(8, -34, 12, 10), c(-75, 10, 9, 8), c(104, -54, 11, 9) * 0.9, c(2, -113, 10, 8), c(-82, -33, 9, 7) * 0.8);
}
// a mata: fechada em tudo que não é clareira nem caminho. O corte de sessenta anos atrás ainda se vê, mais ralo, em volta da derrubada
export function mata(x: number, z: number): number {
  const lz = z - DZ, borda = mataFora("breu", x, lz);
  let f = 0.62 + 0.38 * ruido(x, z);
  f *= 1 - 0.6 * smooth(1.3 - Math.hypot((x - 46) / 30, (lz - 30) / 34));
  for (const [cx, cz, r] of LIMPO_D) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.5) / 3.5);
  return fora("breu", x, lz) > SUMIU ? 0 : Math.max(f, borda);
}
// chão de agulha de pinheiro: frio e escuro no fundo, mais seco no corte, morto em volta das teias
export function bioma(x: number, z: number): Biome {
  const lz = z - DZ, wob = (ruido(x * 2.1 + 17, z * 2.1 - 33) - 0.5) * 0.3;
  const blob = (cx: number, cz: number, rx: number, rz: number) => smooth((1.25 + wob - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.5);
  const waste = Math.max(blob(104, -56, 20, 18), blob(-52, -72, 17, 14) * 0.8, blob(8, -35, 13, 11) * 0.5);
  const dry = Math.max(blob(44, 40, 26, 22), blob(40, 88, 18, 14) * 0.8);
  return { autumn: 0, dark: 0.75 + 0.25 * smooth(ruido(x * 0.6, z * 0.6 + 50)) - dry * 0.45, dry: Math.max(0.12 + wob * 0.3, dry * 0.7), lush: Math.max(0, 0.35 - waste - dry) * 0.6, waste: waste * 0.5 };
}
// flor nenhuma: sem sol não abre. Só no pouso, na sepultura que alguém cuida
export function flores(x: number, z: number): { d: number; kind: number } {
  const d = Math.hypot(x + 101, z - DZ - 53);
  return { d: d < 2.6 ? 0.5 : 0, kind: 0 };
}

export const LUGARES_D: Area[] = (
  [
    ["Pouso da Lanterna", -88, 45, 33], ["Casa do Resineiro", -62, 84, 16], ["Pinhal das Cumbucas", -22, 90, 17], ["Fornos de Breu", 40, 88, 17], ["Serraria Velha", 90, 108, 17], ["Toca do Barranco", -75, 10, 16],
    ["Pinguela das Teias", 94, 46, 16], ["Derrubada Velha", 44, 40, 20], ["Roda de Cogumelos", -40, -14, 16], ["Tronco Oco", -82, -34, 16], ["Rancho dos Quarenta", 50, 3, 19], ["Véu das Viúvas", -52, -70, 16],
    ["Pinheiro-Mãe", 8, -34, 19], ["Boca dos Casulos", 104, -54, 16], ["Torre da Corneta", 2, -113, 15], ["Estrada Afundada", M.atoleiro[0], 116, 12],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x, z: z + DZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Mata do Breu", bd = 1;
  for (const a of LUGARES_D) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 12 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + DZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const BREU_ZONES: SpawnZone[] = [
  Z(-62, 84, 12, 7, [25, 26], 28, S("resineiro", "Casa do Resineiro", "Bafo-de-Mofo", "pocao", "sozinho", "Um cogumelo por vez, e lentos. Saia da nuvem que eles soltam no chão."), ["cogumelo", 1]),
  Z(-22, 88, 12, 6, [25, 27], 28, S("cumbucas", "Pinhal das Cumbucas", "Língua-de-Resina", "essencia", "cuidado", "Morcegos de três em três, e a mordida cura eles. Mate um de cada vez, depressa."), ["morcego-tronco", 3]),
  Z(-74, 5, 10, 6, [26, 27], 28, S("toca", "Toca do Barranco", "Dente-Trincado", "xp", "cuidado", "Lobos aos pares, e pelas costas mordem mais forte. Encoste no barranco."), ["lobo-negro", 2]),
  Z(40, 88, 13, 6, [26, 28], 30, S("fornos", "Fornos de Breu", "Carvoeiro", "ouro", "sozinho", "Um lenhador só, mas o machado dele derruba árvore. Quando levantar, saia da frente."), ["lenhador-perdido", 1]),
  Z(94, 47, 12, 6, [27, 28], 30, S("pinguela", "Pinguela das Teias", "Perna-Comprida", "pedra", "cuidado", "Duas aranhas. A teia prende de longe: chegue perto logo, ou saia do alcance."), ["aranha-gigante", 2]),
  Z(44, 40, 15, 6, [28, 29], 32, S("derrubada", "Derrubada Velha", "Último Turno", "ouro", "cuidado", "Dois lenhadores. Fique do lado de um e o outro perde o golpe."), ["lenhador-perdido", 2]),
  Z(-40, -14, 13, 6, [28, 29], 30, S("roda", "Roda de Cogumelos", "Chapéu-Preto", "pocao", "grupo", "Três nuvens ao mesmo tempo. Puxe pra fora da roda antes de bater."), ["cogumelo", 3]),
  Z(-82, -33, 13, 6, [28, 30], 32, S("oco", "Tronco Oco", "Asa-de-Couro", "essencia", "grupo", "Quatro morcegos de uma vez. Golpe em área limpa o tronco inteiro."), ["morcego-tronco", 4]),
  Z(50, 3, 14, 6, [29, 31], 34, S("rancho", "Rancho dos Quarenta", "Mestre de Turma", "equip", "grupo", "Dois lenhadores e o lobo que anda com eles. Tire o lobo primeiro."), ["lenhador-perdido", 2], ["lobo-negro", 1]),
  Z(-52, -70, 13, 6, [30, 31], 32, S("veu", "Véu das Viúvas", "Noiva-Cinza", "essencia", "cuidado", "Duas viúvas, rápidas, e o veneno dura. Tenha poção na mão antes de entrar."), ["viuva-cinza", 2]),
  Z(8, -34, 15, 6, [31, 32], 34, S("mae", "Pinheiro-Mãe", "Olho-de-Âmbar", "xp", "grupo", "A matilha inteira, de quatro em quatro. Encoste no toco: ninguém te pega pelas costas."), ["lobo-negro", 4]),
  Z(104, -53, 13, 6, [31, 33], 36, S("casulos", "Boca dos Casulos", "Fiandeira", "equip", "grupo", "Uma prende e a outra envenena. O melhor lugar da mata pra equipamento."), ["aranha-gigante", 2], ["viuva-cinza", 2]),
  // o chefe e os dois raros
  { monster: "uivo", x: 2, z: -112 + DZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [33, 33] },
  { monster: "oito-olhos", x: 72, z: -62 + DZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [32, 32] },
  { monster: "lenhador-sem-sombra", x: 66, z: 24 + DZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [30, 30] },
];
