// Garganta dos Saqueadores (níveis 42–50): 780 × 780 m de pedra vermelha ao sul das Salinas Mortas. Nas contas daqui, `lz` = z local
// (sul = +390, norte = −390); chega-se pelo NORTE e só se desce. O último mapa antes do 50.
//
//   A estrada do sal passa por aqui: um corredor de pedra sem sombra, e água só em quatro poços. Cada poço tinha um dono, e o dono não cobrava.
//   Quem chega com sede bebe; depois conversa. Eram quatro irmãos: Samira, Nassim, Tarik e o mais novo.
//   A Coroa mandou tampar os poços e vender a água no caneco. Três irmãos sentaram em cima da tampa e disseram que dali não saíam. Não saíram.
//   O mais novo tinha ido pedir por eles em Altamonte. Esperou onze dias na antessala. Ofereceram água.
//   Khaled voltou, pegou a arma de cada irmão e hoje carrega as quatro. Rouba tudo que passa na estrada. Menos água: essa ele devolve.
//
// De cima pra baixo: a boca da garganta, com a cidade que mora na sombra de um arco; o meio, onde ficam os poços; e o fundo, onde a areia
// engole. No fim da estrada está a tenda dele, armada em cima do único poço aberto.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const KZ = MEIO.garganta;
export const KHALF = 390;
export const naGarganta = (z: number) => faixaDe(z) === 11;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.061 + z * 0.074 + 0.6) * Math.cos(x * 0.078 - z * 0.057 + 2.9) + Math.sin(x * 0.036 + z * 0.031 + 1.2) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// a estrada do sal desce pelo fundo da garganta, em curva de rio, porque foi rio. Uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, 0], [292, 0], [252, -18], [204, -34], [154, -2], [104, 50], [54, 66], [4, 30], [-46, -36], [-98, -68], [-150, -44], [-202, 16], [-240, 30], [-460, 30]];
export const gargX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const FIM_K = 296; // a estrada acaba na porta da tenda
const R = (lz: number): P2 => [gargX(lz), lz];
export const NOVOS_K = {
  porteira: [130, -322], toldos: [214, -326], ossada: [306, -296], pedagio: [264, -214], arco: [128, -206], furna: [344, -176],
  cercado: [-86, -326], duna: [-186, -314], samira: [-146, -232], telha: [-268, -262], ninho: [-334, -178], curva: [-222, -146],
  carroca: [196, -118], nassim: [304, -76], paredao: [-186, -58], lanceiros: [124, -28], mercado: [246, 10], tarik: [-108, 22], aqueduto: [-322, -14],
  mirador: [342, 84], miragem: [124, 158], areia: [290, 178], cofre: [222, 262], forte: [-296, 232], tampas: [-132, 214], ameia: [126, 298],
  // onde ninguém caça
  sombra: [30, -292], vau: [-226, 98], tenda: [0, 324],
} satisfies Record<string, P2>;
const N = NOVOS_K;
const CIDADE: P2 = N.sombra, VILA: P2 = N.vau;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.5, p: [R(-308), [76, -308], N.porteira, [172, -338], N.toldos, [262, -324], N.ossada, [336, -240], N.furna, [342, -126], N.nassim] }, // cidade → leste → Poço do Nassim
  { kind: "lane", w: 1.35, p: [N.nassim, [330, -26], [340, 30], N.mirador, [334, 134], N.areia, [268, 226], N.cofre, [176, 288], N.ameia, [72, 304], R(290)] }, // Nassim → vigia → areia → cofre → tenda
  { kind: "lane", w: 1.5, p: [R(-308), [-18, -314], N.cercado, [-134, -332], N.duna, [-232, -296], N.telha, [-314, -226], N.ninho, [-344, -118], [-340, -62], N.aqueduto] }, // cidade → oeste → aqueduto
  { kind: "lane", w: 1.35, p: [N.aqueduto, [-306, 46], [-268, 80], VILA] }, // aqueduto → Vau Seco
  { kind: "lane", w: 1.35, p: [VILA, [-276, 140], [-306, 184], N.forte, [-262, 288], [-190, 306], [-110, 296], [-50, 292], R(284)] }, // vila → portão do forte → tenda
  { kind: "path", w: 1.1, p: [R(-216), [76, -218], N.arco, [196, -200], N.pedagio, [310, -204], N.furna] },
  { kind: "path", w: 1, p: [N.porteira, [142, -264], N.arco] },
  { kind: "path", w: 1, p: [N.ossada, [290, -252], N.pedagio] },
  { kind: "path", w: 1.1, p: [R(-226), [-52, -226], N.samira, [-206, -240], N.telha] },
  { kind: "path", w: 1, p: [N.cercado, [-124, -284], N.samira] },
  { kind: "path", w: 1.1, p: [R(-140), [-128, -148], N.curva, [-280, -160], N.ninho] },
  { kind: "path", w: 1.1, p: [R(-118), [0, -112], [80, -124], [140, -126], N.carroca, [252, -104], N.nassim] },
  { kind: "path", w: 1, p: [N.carroca, [226, -168], N.pedagio] },
  { kind: "path", w: 1.1, p: [R(-74), [-122, -72], N.paredao, [-252, -44], N.aqueduto] },
  { kind: "path", w: 1, p: [N.curva, [-206, -100], N.paredao] },
  { kind: "path", w: 1.1, p: [R(-24), [54, -30], N.lanceiros, [184, -8], N.mercado, [296, 30], N.mirador] },
  { kind: "path", w: 1, p: [N.lanceiros, [156, -70], N.carroca] },
  { kind: "path", w: 1.1, p: [R(12), [-30, 14], N.tarik, [-160, 56], VILA] },
  { kind: "path", w: 1.1, p: [R(134), [76, 146], N.miragem, [200, 168], N.areia] },
  { kind: "path", w: 1, p: [N.mercado, [204, 78], [150, 114], N.miragem] },
  { kind: "path", w: 1.1, p: [R(196), [-80, 206], N.tampas, [-190, 178], [-214, 140], VILA] },
  { kind: "path", w: 1, p: [N.tampas, [-206, 236], N.forte] },
  { kind: "path", w: 1, p: [N.miragem, [142, 228], N.ameia] },
], KHALF, 53, gargX, FIM_K);
export const { caminho, noCaminho } = tracado(VOLTAS, KHALF, KZ, { x: gargX, w: 2.1, fim: -460, sul: FIM_K }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
// o FUNDO da garganta: um corredor que acompanha a estrada, cinco metros abaixo do planalto. Alarga na cidade, no Vau Seco e na tenda
export const DESCE = 5;
const roda = (x: number, lz: number, c: P2, r: number, b: number) => smooth((r + b - Math.hypot(x - c[0], lz - c[1])) / b);
export const fundo = (x: number, lz: number) => Math.max(
  smooth((30 + 7 * Math.sin(lz * 0.05 + 1) + 4 * Math.sin(lz * 0.13) - Math.abs(x - gargX(lz))) / 15),
  roda(x, lz, CIDADE, 58, 18), roda(x, lz, VILA, 40, 18), roda(x, lz, N.tenda, 40, 16));
export const PLANOS_K: [number, number, number, number][] = [
  [...CIDADE, 58, 78], [...VILA, 40, 58], [...N.tenda, 38, 54], [...N.areia, 19, 30], [...N.miragem, 18, 29], [...N.forte, 18, 29],
  ...Object.entries(N).filter(([k]) => !["sombra", "vau", "tenda", "areia", "miragem", "forte"].includes(k)).map(([, [x, z]]): [number, number, number, number] => [x, z, 14, 24]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + KZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
// as MESAS: pedra vermelha cortada reta, de costas pro norte, que é de onde não se olha
export const BARRANCOS_K: Plateau[] = [
  P(92, -258, 13, 8, 3.8, -1.4), P(196, -272, 15, 9, 4.0, -1.57), P(214, -240, 11, 7, 3.2, 3.4), P(-66, -272, 14, 8, 3.8, -1.7), P(-212, -274, 13, 8, 3.4, 0.4), P(-96, -186, 14, 8, 4.0, -1.57),
  P(70, -166, 14, 9, 4.0, -1.57), P(300, -140, 13, 8, 3.6, -1.2), P(150, -84, 13, 8, 3.6, 3.6), P(248, -52, 14, 9, 4.0, -1.57), P(-290, -96, 14, 9, 3.8, -1.57), P(-136, -108, 13, 7, 3.6, -1.57),
  P(48, -74, 13, 8, 3.8, -1.57), P(-108, -28, 13, 7, 3.4, -1.8), P(-226, 0, 15, 9, 4.0, -1.57), P(-262, 40, 10, 7, 3.0, 2.6), P(172, 40, 14, 9, 4.0, -1.57), P(286, 62, 12, 8, 3.6, 3.2),
  P(-28, 74, 14, 8, 3.8, -1.57), P(-130, 104, 14, 9, 4.0, -1.57), P(230, 130, 14, 8, 3.8, -1.57), P(56, 206, 13, 8, 3.8, -1.57), P(180, 218, 12, 8, 3.4, 3.8), P(-74, 254, 12, 7, 3.4, 0.2), P(-228, 196, 11, 7, 3.2, 5.2), P(-220, 268, 12, 8, 3.4, -1.2), P(296, 254, 14, 9, 4.0, -1.57), P(-354, 150, 9, 14, 3.4, 0.1),
];

// ------------------------------------------------------------------ lugares
export const CHEGADA_K: [number, number] = [30, -380 + KZ]; // vindo das Salinas Mortas
export const SOMBRA_VOLTA: [number, number] = [36, -284 + KZ]; // onde se acorda depois de morrer aqui
export const VAU_VOLTA: [number, number] = [-226, 112 + KZ]; // e quem cai na metade de baixo
export const LIMPO_K: [number, number, number][] = [...Object.entries(NOVOS_K).map(([k, [x, z]]): [number, number, number] => [x, z, k === "sombra" ? 50 : k === "vau" ? 34 : k === "tenda" ? 38 : 17]),
  [-24, 118, 10], [214, -40, 10]]; // onde andam os dois raros

const PISADO: [keyof typeof NOVOS_K, number, number, number][] = [
  ["toldos", 14, 9, 1.3], ["cercado", 14, 10, 1.4], ["pedagio", 13, 9, 1.3], ["telha", 13, 9, 1.4], ["lanceiros", 15, 11, 1.4], ["mercado", 16, 11, 1.5], ["cofre", 13, 9, 1.1], ["forte", 17, 10, 1.4], ["ameia", 13, 9, 1.2],
  ["samira", 9, 7, 1.1], ["nassim", 9, 7, 1.1], ["tarik", 9, 7, 1.1], ["tenda", 24, 16, 1.4],
];
const terreiroEm = naGrade(KHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 62) k = Math.max(k, c(30, -288, 17, 15) * 1.5, c(30, -276, 46, 5) * 1.3, c(30, -314, 42, 4.6) * 1.3);
  if (Math.hypot(x - VILA[0], lz - VILA[1]) < 40) k = Math.max(k, c(VILA[0], VILA[1], 15, 9) * 1.4);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - KZ, 0);
// 0 … 1: areia solta por cima da terra. Em língua no planalto, funda onde o vento para: na duna, na curva morta e na areia que engole
const areiaEm = naGrade(KHALF + 34, 1, 1, (x, lz, g, o) => {
  const w = (ruido(x * 0.8 + lz * 0.5 + 9, lz * 1.7 - x * 0.3 - 17) - 0.5) * 1.05 + (ruido(x * 1.9 + lz * 1.3 - 5, lz * 2.7 - x * 0.9 + 11) - 0.5) * 0.3, sul = smooth((lz - 60) / 240);
  let f = smooth((-0.12 + sul * 0.26 + w) * 2.4);
  for (const [cx, cz, r] of [[...N.duna, 24], [...N.curva, 17], [...N.areia, 25], [...N.miragem, 18], [...N.toldos, 11]] as [number, number, number][]) f = Math.max(f, smooth((r + w * 10 - Math.hypot(x - cx, lz - cz)) / 9));
  g[o] = f * (1 - 0.85 * smooth((44 + w * 10 - Math.hypot(x - CIDADE[0], lz - CIDADE[1])) / 12));
});
export const areia = (x: number, z: number): number => areiaEm(x, z - KZ, 0);
// árvore aqui é acácia, e longe uma da outra; junta só em volta de poço e no Vau Seco. A borda é paredão com espinheiro
const POCOS: P2[] = [N.samira, N.nassim, N.tarik];
const mataEm = naGrade(KHALF + 34, 2, 1, (x, lz, g, o) => {
  let f = 0.36 * smooth((ruido(x * 0.7 + 14, lz * 0.7 - 31) - 0.35) * 3.5) * (1 - fundo(x, lz) * 0.55);
  for (const [cx, cz] of POCOS) f = Math.max(f, 0.62 * smooth((34 - Math.hypot(x - cx, lz - cz)) / 9));
  f = Math.max(f, 0.6 * smooth((52 - Math.hypot(x - VILA[0], lz - VILA[1])) / 10));
  for (const [cx, cz, r] of LIMPO_K) if (Math.abs(x - cx) < r + 5 && Math.abs(lz - cz) < r + 5) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.62) / 4);
  g[o] = Math.max(f, mataFora("garganta", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - KZ, 0);
const biomaEm = naGrade(KHALF + 34, 4, 3, (x, lz, g, o) => {
  const wob = (ruido(x * 2.2 + 17, lz * 2.2 - 9) - 0.5) * 0.5, agua = [...POCOS, VILA].reduce((m, [cx, cz]) => Math.max(m, smooth((36 - Math.hypot(x - cx, lz - cz)) / 14)), 0);
  g[o] = Math.max(0, 0.6 + wob - agua * 0.6), g[o + 1] = agua * 0.7, g[o + 2] = Math.max(0, 0.16 + wob * 0.8 - agua) * (1 - fundo(x, lz) * 0.6);
});
export const bioma = (x: number, z: number): Biome => { const lz = z - KZ; return { autumn: 0, dark: 0, dry: biomaEm(x, lz, 0), lush: biomaEm(x, lz, 1), waste: biomaEm(x, lz, 2) }; };
// flor: só onde tem água embaixo
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - KZ, n = ruido(x * 3.3 + 7, z * 3.3 - 29) * 0.6 + ruido(x * 7.1 - 9, z * 7.1 + 13) * 0.4;
  return { d: areia(x, z) > 0.5 ? 0 : smooth((n - 0.72 + biomaEm(x, lz, 1) * 0.5) * 4) * 0.55, kind: n > 0.66 ? 0 : 2 };
}

export const LUGARES_K: Area[] = ([
  ["Sombra Grande", "sombra", 50], ["Vau Seco", "vau", 34], ["Tenda do Khaled", "tenda", 38],
  ["Porteira de Osso", "porteira", 20], ["Toldos Rasgados", "toldos", 21], ["Ossada", "ossada", 20], ["Pedágio", "pedagio", 20], ["Arco Partido", "arco", 20], ["Furna das Serpes", "furna", 21],
  ["Cercado das Bestas", "cercado", 21], ["Duna Que Anda", "duna", 22], ["Poço da Samira", "samira", 20], ["Olaria", "telha", 20], ["Ninho Quente", "ninho", 21], ["Curva Morta", "curva", 21],
  ["Carroça do Cobrador", "carroca", 21], ["Poço do Nassim", "nassim", 20], ["Paredão Pintado", "paredao", 21], ["Pátio das Lanças", "lanceiros", 21], ["Mercado do Roubado", "mercado", 22], ["Poço do Tarik", "tarik", 20], ["Aqueduto do Rei", "aqueduto", 21],
  ["Ninho da Vigia", "mirador", 21], ["Miragem", "miragem", 21], ["Areia Que Engole", "areia", 23], ["Furna do Ouro", "cofre", 21], ["Portão do Forte", "forte", 23], ["Três Tampas", "tampas", 20], ["Ameia Vermelha", "ameia", 21],
] as [string, keyof typeof NOVOS_K, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + KZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Garganta dos Saqueadores", bd = 1;
  for (const a of LUGARES_K) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + KZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const GARGANTA_ZONES: SpawnZone[] = [
  Z(...N.porteira, 15, 7, [42, 42], 28, S("porteira", "Porteira de Osso", "Primeiro Pedágio", "xp", "sozinho", "Um saqueador por vez. O giro dele pega em volta: um passo pra trás e um pra frente."), ["saqueador", 1]),
  Z(...N.cercado, 16, 6, [42, 43], 30, S("cercado", "Cercado das Bestas", "Sem Dono", "ouro", "sozinho", "Uma besta de cada vez. Ela corre reto e não faz curva: saia da frente, não corra na frente."), ["besta-carga", 1]),
  Z(...N.toldos, 15, 7, [42, 43], 28, S("toldos", "Toldos Rasgados", "Dono da Feira", "xp", "cuidado", "Dois saqueadores por toldo. Puxe pela ponta."), ["saqueador", 2]),
  Z(...N.duna, 16, 6, [43, 43], 30, S("duna", "Duna Que Anda", "Crista", "essencia", "sozinho", "Uma serpe na areia. O veneno soma: mate depressa ou saia de perto pra ele passar."), ["serpe-areia", 1]),
  Z(...N.ossada, 15, 6, [43, 44], 30, S("ossada", "Ossada", "Costela", "essencia", "cuidado", "Duas serpes no meio dos ossos. Não deixe as duas morderem."), ["serpe-areia", 2]),
  Z(...N.pedagio, 15, 6, [43, 44], 30, S("pedagio", "Pedágio", "Cancela", "ouro", "sozinho", "Um lanceiro. Ele alcança mais longe que você: entre depois da estocada."), ["lanceiro-saqueador", 1]),
  Z(...N.arco, 15, 6, [44, 44], 30, S("arco", "Arco Partido", "Pontaria", "pedra", "cuidado", "Dois de funda em cima da pedra. Encoste, que de perto a funda não gira."), ["atirador-funda", 2]),
  Z(...N.samira, 15, 6, [44, 44], 30, S("samira", "Poço da Samira", "Duas Lâminas", "xp", "cuidado", "Um saqueador e um lanceiro guardando a tampa. O da lança por último."), ["saqueador", 1], ["lanceiro-saqueador", 1]),
  Z(...N.telha, 16, 6, [44, 45], 32, S("telha", "Olaria", "Cozido", "pedra", "grupo", "Um de funda atrás de três cimitarras. Ele primeiro."), ["saqueador", 3], ["atirador-funda", 1]),
  Z(...N.furna, 16, 6, [44, 45], 30, S("furna", "Furna das Serpes", "Troca de Pele", "essencia", "grupo", "Três serpes na boca da furna. Uma de cada vez, com antídoto na mão."), ["serpe-areia", 3]),
  Z(...N.ninho, 16, 6, [45, 45], 32, S("ninho", "Ninho Quente", "A Que Choca", "equip", "cuidado", "Duas serpes que não saem de perto do ovo. Elas avançam juntas."), ["serpe-areia", 2]),
  Z(...N.curva, 16, 6, [45, 45], 32, S("curva", "Curva Morta", "Atolado", "ouro", "cuidado", "Duas bestas na areia do rio velho. Faça uma bater na outra."), ["besta-carga", 2]),
  Z(...N.carroca, 16, 7, [45, 46], 28, S("carroca", "Carroça do Cobrador", "Onze Dias", "xp", "grupo", "Quatro saqueadores na carroça da Coroa. Golpe largo."), ["saqueador", 4]),
  Z(...N.nassim, 15, 6, [45, 46], 32, S("nassim", "Poço do Nassim", "Ponta Seca", "equip", "grupo", "Dois lanceiros e quem cura os dois. Comece por ela."), ["lanceiro-saqueador", 2], ["curandeira", 1]),
  Z(...N.paredao, 16, 6, [46, 46], 32, S("paredao", "Paredão Pintado", "Mão na Pedra", "essencia", "grupo", "Dois de funda no alto e uma curandeira embaixo."), ["atirador-funda", 2], ["curandeira", 1]),
  Z(...N.lanceiros, 16, 6, [46, 46], 30, S("lanceiros", "Pátio das Lanças", "Mestre de Lança", "xp", "grupo", "Três lanceiros treinando. As estocadas saem juntas: fique de lado."), ["lanceiro-saqueador", 3]),
  Z(...N.tarik, 15, 6, [46, 47], 32, S("tarik", "Poço do Tarik", "Marreta", "pedra", "grupo", "Uma besta amarrada na tampa e dois saqueadores soltando ela."), ["besta-carga", 1], ["saqueador", 2]),
  Z(...N.mercado, 17, 7, [46, 47], 28, S("mercado", "Mercado do Roubado", "Preço Bom", "ouro", "grupo", "Três cimitarras e uma curandeira na barraca do fundo. Ouro como em lugar nenhum."), ["saqueador", 3], ["curandeira", 1]),
  Z(...N.aqueduto, 16, 6, [47, 47], 32, S("aqueduto", "Aqueduto do Rei", "Goteira Seca", "pedra", "grupo", "Três de funda nos arcos. Vá de pilar em pilar."), ["atirador-funda", 3]),
  Z(...N.mirador, 15, 6, [47, 47], 34, S("mirador", "Ninho da Vigia", "Viu Primeiro", "essencia", "grupo", "Dois de funda e um lanceiro na subida. Eles já viram você."), ["atirador-funda", 2], ["lanceiro-saqueador", 1]),
  Z(...N.miragem, 16, 6, [47, 48], 32, S("miragem", "Miragem", "Água Longe", "xp", "grupo", "Duas serpes e uma besta que veio beber o que não tem."), ["serpe-areia", 2], ["besta-carga", 1]),
  Z(...N.tampas, 16, 6, [48, 48], 34, S("tampas", "Três Tampas", "Quem Vela", "equip", "grupo", "Duas curandeiras e um lanceiro. Elas curam uma à outra: escolha uma e não largue."), ["curandeira", 2], ["lanceiro-saqueador", 1]),
  Z(...N.areia, 17, 6, [48, 49], 34, S("areia", "Areia Que Engole", "Só o Dorso", "essencia", "grupo", "Quatro serpes. O chão daqui prende o pé: não pare."), ["serpe-areia", 4]),
  Z(...N.cofre, 16, 6, [48, 49], 34, S("cofre", "Furna do Ouro", "Tesoureiro", "ouro", "grupo", "Duas bestas carregadas e o de funda que conta as sacas."), ["besta-carga", 2], ["atirador-funda", 1]),
  Z(...N.forte, 17, 6, [49, 49], 36, S("forte", "Portão do Forte", "Sentinela", "equip", "grupo", "Dois lanceiros no portão, um de funda na ameia e uma curandeira."), ["lanceiro-saqueador", 2], ["atirador-funda", 1], ["curandeira", 1]),
  Z(...N.ameia, 17, 6, [49, 50], 36, S("ameia", "Ameia Vermelha", "Braço Direito", "equip", "grupo", "A guarda do Khaled: duas cimitarras, duas lanças e quem cura. O último lugar antes dele."), ["saqueador", 2], ["lanceiro-saqueador", 2], ["curandeira", 1]),
  // o chefe e os dois raros
  { monster: "khaled", x: N.tenda[0], z: N.tenda[1] + KZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [50, 50] },
  { monster: "dente-de-ouro", x: 214, z: -40 + KZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [47, 47] },
  { monster: "serpe-do-poco", x: -24, z: 118 + KZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [49, 49] },
];
