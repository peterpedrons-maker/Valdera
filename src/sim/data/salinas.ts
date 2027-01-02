// Salinas Mortas (níveis 36–44): 780 × 780 m a oeste das Minas de Ferrovale. Nas contas daqui, `lz` = z local (sul = +390, norte = −390);
// chega-se pelo LESTE, que era a costa. É mapa de CRIATURA: gente, só na cidade e no vilarejo. Bicho de verdade, nenhum.
//
//   Aqui era mar. Numa noite de maré cheia o rei mandou a filha embora de barco, e ela não quis ir. Ficou na ponta do cais e pediu ao mar
//   que ninguém mais saísse dali. O mar foi quem saiu.
//   De manhã os barcos estavam em pé na areia, com a rede ainda na água que não tinha. Quem estava embarcado virou sal com a mão no remo.
//   Quem estava em terra ficou. O sal guarda bem: guarda peixe, guarda carne, guarda gente. Tem marinheiro que levantou, sacudiu a
//   crosta e voltou pro serviço.
//   A cidade do porto nunca fechou o porto. O mestre anuncia a maré duas vezes por dia, a alfândega carimba, o farol acende. No dia em
//   que o mar voltar, ninguém vai dizer que Maré Baixa estava dormindo.
//   A moça continua na ponta do último cais, lá no norte. Cresceu. O sal faz isso com quem espera.
//
// Do leste pro noroeste: a costa velha, com cais, varal e estaleiro; a rampa por onde os barcos desciam; o fundo do mar, branco e chato;
// Poço Doce, a única água que se bebe; e a bacia onde a última água foi embora.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const SZ = MEIO.salinas;
export const SHALF = 390;
export const naSalinas = (z: number) => faixaDe(z) === 9;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.068 + z * 0.077 + 1.2) * Math.cos(x * 0.071 - z * 0.063 + 2.9) + Math.sin(x * 0.036 + z * 0.034 + 0.6) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// o canal: por onde os navios entravam. É a estrada mais reta do reino, porque foi feita pra quilha. Uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, 262], [220, 262], [196, 246], [160, 206], [110, 150], [60, 106], [0, 66], [-60, 44], [-120, 50], [-180, 22], [-236, -22], [-280, -34], [-460, -34]];
export const canalX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const SUL_S = 200, FIM_S = -294; // o canal começa na porta da cidade e acaba na bacia
export const SUL_X = -26; // x por onde se sai pra Garganta dos Saqueadores
export const LESTE_S = 200; // z local por onde se chega, vindo de Ferrovale
const R = (lz: number): P2 => [canalX(lz), lz];
export const NOVOS_S = {
  varal: [334, 292], cais: [316, 96], estaleiro: [264, 312], rampa: [222, 100], tendal: [150, 196], farol: [334, 10], poita: [128, 312], moinho: [54, 236], alfandega: [246, 22],
  tanques: [28, 330], comboio: [142, -26], recife: [-24, 118], sino: [222, -76], rosa: [-66, 242], jangada: [-140, 330], ilha: [-128, 84], cristal: [336, -132], costelas: [-250, 296], navio: [-172, 190],
  funil: [-46, -44], vidro: [-304, 176], piramides: [178, -152], procissao: [-134, -122], nau: [250, -246], fenda: [-324, -138], guarda: [-196, -262],
  // onde ninguém caça
  marebaixa: [292, 200], pocodoce: [-236, -20], bacia: [-34, -318],
} satisfies Record<string, P2>;
const N = NOVOS_S;
const CIDADE: P2 = N.marebaixa, VILA: P2 = N.pocodoce;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.7, p: [[430, 200], [388, 200], [340, 200], [292, 200], [266, 200], R(196)] }, // Ferrovale → cidade → canal
  { kind: "lane", w: 1.5, p: [[286, 202], [284, 240], [276, 280], N.estaleiro, [196, 326], N.poita, [78, 326], N.tanques, [-26, 340], [-84, 338], N.jangada, [-196, 326], N.costelas] }, // costa sul, do estaleiro à costela
  { kind: "lane", w: 1.5, p: [[-26, 340], [SUL_X, 372], [SUL_X, 430]] }, // a estrada do sal: sai do mar e entra na pedra
  { kind: "lane", w: 1.35, p: [N.costelas, [-296, 252], N.vidro, [-322, 110], [-300, 44], VILA] }, // costela → vidro → Poço Doce
  { kind: "lane", w: 1.5, p: [[302, 198], [312, 160], N.cais, [340, 56], N.farol, [322, -34], [276, -62], N.sino] }, // cidade → cais → farol → sino
  { kind: "lane", w: 1.35, p: [N.sino, [270, -104], N.cristal, [340, -190], [300, -226], N.nau, [204, -280], [150, -296], [84, -290], [20, -282], R(-276)] }, // sino → cristal → nau → bacia
  { kind: "lane", w: 1.35, p: [VILA, [-284, -56], N.fenda, [-316, -206], [-262, -252], N.guarda, [-130, -290], [-80, -290], R(-274)] }, // vila → fenda → guarda → bacia
  { kind: "path", w: 1.1, p: [[318, 204], [336, 246], N.varal, [304, 314], N.estaleiro] },
  { kind: "path", w: 1.1, p: [R(130), [196, 118], N.rampa, [268, 92], N.cais] },
  { kind: "path", w: 1.1, p: [N.rampa, [236, 60], N.alfandega, [290, 6], N.farol] },
  { kind: "path", w: 1.1, p: [R(170), [186, 182], N.tendal, [100, 214], N.moinho] },
  { kind: "path", w: 1, p: [N.moinho, [40, 284], N.tanques] },
  { kind: "path", w: 1, p: [N.tendal, [146, 254], N.poita] },
  { kind: "path", w: 1.1, p: [N.moinho, [-6, 244], N.rosa, [-120, 222], N.navio, [-220, 236], N.costelas] },
  { kind: "path", w: 1.1, p: [R(70), [60, 92], N.recife, [-78, 104], N.ilha, [-184, 40], VILA] },
  { kind: "path", w: 1, p: [N.recife, [-34, 180], N.rosa] },
  { kind: "path", w: 1, p: [N.navio, [-160, 134], N.ilha] },
  { kind: "path", w: 1.1, p: [R(-10), [102, -20], N.comboio, [198, -40], [226, -4], N.alfandega] },
  { kind: "path", w: 1.1, p: [N.comboio, [150, -88], N.piramides, [206, -204], N.nau] },
  { kind: "path", w: 1, p: [N.sino, [222, -116], N.piramides] },
  { kind: "path", w: 1.1, p: [R(-46), [0, -40], N.funil, [-88, -88], N.procissao, [-184, -74], VILA] },
  { kind: "path", w: 1, p: [N.procissao, [-158, -190], N.guarda] },
  { kind: "path", w: 1, p: [R(-140), [104, -158], N.piramides] },
], SHALF, 53, canalX, FIM_S);
export const { caminho, noCaminho } = tracado(VOLTAS, SHALF, SZ, { x: canalX, w: 2.2, fim: FIM_S, sul: SUL_S }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
// a COSTA: a leste dela é terra; a oeste, o fundo do mar, dois metros mais baixo
export const costaX = (lz: number) => 262 + 15 * Math.sin(lz * 0.021 + 0.6) + 7 * Math.sin(lz * 0.055) - 34 * smooth((lz - 236) / 60) + 22 * smooth((-40 - lz) / 120);
// 0 em terra … 1 no fundo do mar. A Ilha do Padre continua sendo ilha
export const fundo = (x: number, lz: number) => smooth((costaX(lz) + 7 - x) / 17) * (1 - 0.9 * smooth((30 - Math.hypot(x - N.ilha[0], lz - N.ilha[1])) / 12));
export const PLANOS_S: [number, number, number, number][] = [
  [...CIDADE, 54, 76], [...VILA, 42, 60], [...N.bacia, 34, 52], [...N.procissao, 17, 28], [...N.guarda, 17, 28], [...N.nau, 17, 28],
  ...Object.entries(N).filter(([k]) => !["marebaixa", "pocodoce", "bacia", "procissao", "guarda", "nau"].includes(k)).map(([, [x, z]]): [number, number, number, number] => [x, z, 14, 24]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + SZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_S: Plateau[] = [
  P(354, 40, 11, 13, 2.8, 2.8), P(-340, 206, 12, 12, 2.6, 0.2), P(366, -150, 9, 14, 3.0, 3.0), P(-346, -110, 11, 12, 3.0, 0.2), P(-226, -292, 14, 8, 3.0, 1.2), P(282, -284, 14, 8, 2.8, 1.8), // farol, vidro, cristal, fenda, guarda, nau
  P(88, 270, 11, 7, 2.2, 5.0), P(184, 254, 12, 7, 2.2, 4.4), P(-20, 292, 12, 7, 2.2, 4.8), P(-104, 286, 13, 8, 2.4, 1.0), P(-196, 252, 11, 7, 2.2, 0.6), P(-240, 120, 13, 9, 2.6, 5.6),
  P(4, 176, 11, 7, 2.2, 2.4), P(50, 140, 11, 7, 2.0, 1.0), P(-64, 32, 12, 7, 2.2, 2.2), P(90, -70, 11, 7, 2.2, 0.4), P(198, 40, 9, 7, 2.0, 3.4), P(-10, -110, 13, 8, 2.4, 3.8),
  P(-94, -200, 13, 8, 2.6, 0.6), P(110, -228, 13, 8, 2.6, 4.6), P(-252, -140, 13, 9, 2.6, 5.4), P(250, -180, 12, 8, 2.6, 2.4), P(-350, -30, 10, 12, 2.8, 0.1), P(-60, 356, 14, 7, 2.4, 4.7),
];

// ------------------------------------------------------------------ lugares
export const CHEGADA_S: [number, number] = [380, LESTE_S + SZ]; // vindo das Minas de Ferrovale
export const CHEGADA_S_SUL: [number, number] = [SUL_X, 380 + SZ]; // vindo da Garganta
export const MARE_VOLTA: [number, number] = [300, 210 + SZ]; // onde se acorda depois de morrer aqui
export const POCO_VOLTA: [number, number] = [-236, -12 + SZ]; // e quem cai na metade de cima
export const LIMPO_S: [number, number, number][] = [...Object.entries(NOVOS_S).map(([k, [x, z]]): [number, number, number] => [x, z, k === "marebaixa" ? 46 : k === "pocodoce" ? 34 : k === "bacia" ? 36 : 17]),
  [60, 40, 10], [-230, 60, 10]]; // onde andam os dois raros

const PISADO: [keyof typeof NOVOS_S, number, number, number][] = [
  ["varal", 13, 9, 1.2], ["cais", 13, 9, 1.1], ["estaleiro", 15, 10, 1.3], ["farol", 13, 10, 1.1], ["alfandega", 13, 9, 1.1],
];
const terreiroEm = naGrade(SHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 60) k = Math.max(k, c(292, 202, 18, 12) * 1.5, c(322, 200, 24, 5) * 1.3, c(312, 226, 26, 3.8) * 1.2, c(316, 178, 26, 3.8) * 1.2);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - SZ, 0);
// 0 … 1: quanto sal tem no chão. Cobre o fundo do mar inteiro, menos a ilha, a horta de Poço Doce e a terra dos barrancos
const salEm = naGrade(SHALF + 34, 1, 1, (x, lz, g, o) => {
  const w = (ruido(x * 2.4 + 11, lz * 2.4 - 23) - 0.5) * 0.4, f = smooth((costaX(lz) - 1 - x) / 11 + 0.2 + w);
  const crista = smooth((1.1 + w - Math.hypot(x - N.cristal[0], lz - N.cristal[1]) / 24) / 0.3); // em terra, só a Ponta de Cristal
  g[o] = Math.max(crista * 0.9, f * (1 - 0.8 * lama(x, lz + SZ)) * (1 - smooth((27 + w * 8 - Math.hypot(x - N.ilha[0], lz - N.ilha[1])) / 5)) * (1 - smooth((25 + w * 8 - Math.hypot(x - VILA[0], lz - VILA[1])) / 6)));
});
export const sal = (x: number, z: number): number => salEm(x, z - SZ, 0);
// 0 … 1: onde o sal não pegou e o fundo do mar é lama seca: o leito dos regos por onde a maré corria, que se abrem em poça nas curvas
export const lama = (x: number, z: number): number => {
  const lz = z - SZ, torto = 26 * Math.sin(lz * 0.031 + 0.4) + 11 * Math.sin(lz * 0.083 + x * 0.02), v = ruido(x * 0.3 + torto * 0.3 + 60, lz * 0.24 + 0.3 * 18 * Math.sin(x * 0.037) - 35), w = ruido(x * 1.3 + 8, lz * 1.3 + 40);
  const rego = smooth((0.03 + 0.05 * w - Math.abs(v - 0.5)) / 0.03), poca = smooth((v - 0.97 - 0.12 * w) * 9);
  return Math.max(rego, poca) * smooth((fundo(x, lz) - 0.7) * 5) * (1 - smooth((42 - Math.hypot(x - N.bacia[0], lz - N.bacia[1])) / 10)) * 0.8;
};
// mata: só na costa velha (tamarga, torta de vento) e na borda. No fundo do mar o que tem em pé é mastro
const mataEm = naGrade(SHALF + 34, 2, 1, (x, lz, g, o) => {
  let f = (0.5 + 0.5 * ruido(x, lz + 5000)) * smooth((ruido(x * 0.6 + 14, lz * 0.6 - 31) - 0.42) * 4) * (1 - fundo(x, lz)) * 0.8;
  for (const [cx, cz, r] of LIMPO_S) if (Math.abs(x - cx) < r + 5 && Math.abs(lz - cz) < r + 5) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.62) / 4);
  g[o] = Math.max(f, mataFora("salinas", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - SZ, 0);
const biomaEm = naGrade(SHALF + 34, 4, 3, (x, lz, g, o) => {
  const wob = (ruido(x * 2.2 + 17, lz * 2.2 - 9) - 0.5) * 0.35, mar = fundo(x, lz), poco = smooth((1.2 + wob - Math.hypot(x - VILA[0], lz - VILA[1]) / 28) / 0.4), ilha = smooth((1.2 + wob - Math.hypot(x - N.ilha[0], lz - N.ilha[1]) / 26) / 0.4);
  g[o] = Math.max(0, 0.55 + wob) * (1 - poco * 0.9), g[o + 1] = Math.max(0, poco + ilha * 0.5), g[o + 2] = (1 - mar) * 0.12 * ruido(x * 2, lz * 2);
});
export const bioma = (x: number, z: number): Biome => { const lz = z - SZ; return { autumn: 0, dark: 0, dry: biomaEm(x, lz, 0), lush: biomaEm(x, lz, 1), waste: biomaEm(x, lz, 2) }; };
// flor: a rosada de areia salgada na costa, e tudo que couber em volta do único poço de água doce
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - SZ, n = ruido(x * 3.3 + 7, z * 3.3 - 29) * 0.6 + ruido(x * 7.1 - 9, z * 7.1 + 13) * 0.4, s = sal(x, z);
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5)), poco = near(...VILA, 30), ilha = near(...N.ilha, 24);
  return { d: s > 0.4 ? 0 : smooth((n - 0.58 + Math.max(poco, ilha) * 0.3) * 4) * (0.1 + Math.max(poco * 0.7, ilha * 0.4)), kind: poco > ilha ? 0 : 2 };
}

export const LUGARES_S: Area[] = ([
  ["Maré Baixa", "marebaixa", 46], ["Poço Doce", "pocodoce", 34], ["Bacia da Rainha", "bacia", 36],
  ["Varal de Peixe", "varal", 20], ["Cais Sem Mar", "cais", 20], ["Estaleiro", "estaleiro", 21], ["Rampa dos Barcos", "rampa", 20], ["Montes de Sal", "tendal", 21], ["Farol Aceso", "farol", 20], ["Cemitério de Âncoras", "poita", 21], ["Moinho de Bombear", "moinho", 20],
  ["Alfândega de Baixo", "alfandega", 20], ["Tanques", "tanques", 21], ["Comboio do Sal", "comboio", 21], ["Recife Seco", "recife", 20], ["Sino da Maré", "sino", 20], ["Lagoa Rosa", "rosa", 21], ["Jangadas", "jangada", 20], ["Ilha do Padre", "ilha", 21],
  ["Ponta de Cristal", "cristal", 21], ["Costela Grande", "costelas", 23], ["O Boa Viagem", "navio", 23], ["Redemoinho Parado", "funil", 22], ["Praia de Vidro", "vidro", 21], ["Pirâmides da Coroa", "piramides", 22], ["Procissão", "procissao", 22], ["Nau Capitânia", "nau", 23],
  ["Fenda de Salmoura", "fenda", 21], ["Guarda da Rainha", "guarda", 22],
] as [string, keyof typeof NOVOS_S, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + SZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Salinas Mortas", bd = 1;
  for (const a of LUGARES_S) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + SZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const SALINAS_ZONES: SpawnZone[] = [
  Z(...N.varal, 15, 7, [36, 36], 28, S("varal", "Varal de Peixe", "Barriga Vazia", "xp", "cuidado", "Dois diabretes por vez. São fracos, mas mordem depressa: um golpe largo pega os dois."), ["diabrete-seco", 2]),
  Z(...N.cais, 15, 7, [36, 37], 28, S("cais", "Cais Sem Mar", "Ainda Embarcado", "xp", "sozinho", "Encrostados um a um. O punhado de sal não deixa você se curar: saia da frente."), ["encrostado", 1]),
  Z(...N.estaleiro, 16, 6, [36, 37], 28, S("estaleiro", "Estaleiro", "Mestre de Quilha", "ouro", "cuidado", "Dois encrostados que não pararam de martelar."), ["encrostado", 2]),
  Z(...N.rampa, 15, 6, [36, 38], 30, S("rampa", "Rampa dos Barcos", "Ponta Fina", "pedra", "sozinho", "Um ferrão de cada vez. Ele fura em linha reta: ande de lado."), ["ferrao-sal", 1]),
  Z(...N.tendal, 15, 7, [37, 38], 28, S("tendal", "Montes de Sal", "Pá de Ninguém", "xp", "grupo", "Quatro diabretes escorregando nos montes. Golpe em área."), ["diabrete-seco", 4]),
  Z(...N.farol, 15, 6, [37, 38], 32, S("farol", "Farol Aceso", "Quem Ficou Olhando", "essencia", "sozinho", "Uma viúva por vez. Ela gruda em quem está machucado."), ["viuva-cais", 1]),
  Z(...N.poita, 16, 5, [37, 38], 34, S("poita", "Cemitério de Âncoras", "Peso Morto", "equip", "sozinho", "Um golem de sal. Quebrado, vira dois pequenos: guarde fôlego."), ["golem-sal", 1]),
  Z(...N.moinho, 15, 6, [37, 38], 32, S("moinho", "Moinho de Bombear", "Olho do Catavento", "pedra", "sozinho", "Um olho de vidro. O raio dele volta: saia da linha e fique fora dela."), ["olho-vidro", 1]),
  Z(...N.alfandega, 15, 6, [38, 39], 30, S("alfandega", "Alfândega de Baixo", "Carimbo Seco", "ouro", "grupo", "Dois encrostados na mesa e um olho que confere tudo."), ["encrostado", 2], ["olho-vidro", 1]),
  Z(...N.tanques, 16, 6, [38, 39], 30, S("tanques", "Tanques", "Flor de Sal", "pedra", "cuidado", "Dois ferrões. As estocadas se cruzam: fique do lado de fora."), ["ferrao-sal", 2]),
  Z(...N.comboio, 16, 6, [38, 39], 30, S("comboio", "Comboio do Sal", "Cocheiro", "ouro", "grupo", "Três encrostados que ainda esperam a carroça andar."), ["encrostado", 3]),
  Z(...N.recife, 15, 7, [38, 39], 28, S("recife", "Recife Seco", "Coral", "xp", "grupo", "Cinco diabretes em toca de coral. Encoste as costas numa pedra."), ["diabrete-seco", 5]),
  Z(...N.sino, 15, 6, [39, 40], 32, S("sino", "Sino da Maré", "Meia-Noite", "essencia", "cuidado", "Duas viúvas. Quem está com a vida cheia elas demoram a ver."), ["viuva-cais", 2]),
  Z(...N.rosa, 15, 6, [39, 40], 32, S("rosa", "Lagoa Rosa", "Reflexo", "pedra", "cuidado", "Dois olhos na beira da água. Um raio de cada vez."), ["olho-vidro", 2]),
  Z(...N.jangada, 15, 6, [39, 40], 30, S("jangada", "Jangadas", "Rede Vazia", "pocao", "grupo", "Um encrostado puxando rede e três diabretes dentro dela."), ["encrostado", 1], ["diabrete-seco", 3]),
  Z(...N.ilha, 16, 6, [39, 41], 32, S("ilha", "Ilha do Padre", "Batina", "essencia", "grupo", "Uma viúva e dois encrostados no adro. Aqui a grama é verde: só isso."), ["viuva-cais", 1], ["encrostado", 2]),
  Z(...N.cristal, 16, 6, [40, 41], 32, S("cristal", "Ponta de Cristal", "Agulha", "pedra", "grupo", "Três ferrões entre as pontas. Veneno em cima de veneno: um de cada vez."), ["ferrao-sal", 3]),
  Z(...N.costelas, 17, 5, [40, 41], 36, S("costelas", "Costela Grande", "Entre as Costelas", "equip", "cuidado", "Um golem dentro do esqueleto de uma coisa que ninguém sabe o que era, e dois diabretes que moram nele."), ["golem-sal", 1], ["diabrete-seco", 2]),
  Z(...N.navio, 17, 6, [40, 41], 32, S("navio", "O Boa Viagem", "Contramestre", "equip", "grupo", "A tripulação inteira: dois encrostados e um ferrão no lugar do arpão."), ["encrostado", 2], ["ferrao-sal", 1]),
  Z(...N.funil, 16, 6, [40, 42], 32, S("funil", "Redemoinho Parado", "Centro", "essencia", "grupo", "Três olhos em roda. No meio dela todos acertam; por fora, só um."), ["olho-vidro", 3]),
  Z(...N.vidro, 15, 6, [41, 42], 34, S("vidro", "Praia de Vidro", "Onda Parada", "pedra", "grupo", "Um olho e um golem. Derrube o olho antes, que o golem é lento."), ["olho-vidro", 1], ["golem-sal", 1]),
  Z(...N.piramides, 16, 5, [41, 42], 36, S("piramides", "Pirâmides da Coroa", "Imposto", "ouro", "grupo", "Um golem e três diabretes cobrando a parte deles."), ["golem-sal", 1], ["diabrete-seco", 3]),
  Z(...N.procissao, 16, 6, [41, 43], 34, S("procissao", "Procissão", "Última da Fila", "essencia", "grupo", "Três viúvas entre gente que virou sal andando. Não se machuque à toa: elas sentem."), ["viuva-cais", 3]),
  Z(...N.nau, 17, 6, [42, 43], 34, S("nau", "Nau Capitânia", "Almirante", "equip", "grupo", "Dois encrostados e a viúva do almirante."), ["encrostado", 2], ["viuva-cais", 1]),
  Z(...N.fenda, 16, 6, [42, 43], 34, S("fenda", "Fenda de Salmoura", "Beira", "pedra", "grupo", "Dois ferrões e um golem na borda da última água."), ["ferrao-sal", 2], ["golem-sal", 1]),
  Z(...N.guarda, 17, 5, [43, 44], 36, S("guarda", "Guarda da Rainha", "Dama de Companhia", "equip", "grupo", "Um golem e três ferrões, de guarda no caminho dela. O melhor lugar da salina, e o mais difícil."), ["golem-sal", 1], ["ferrao-sal", 3]),
  // a chefe e os dois raros
  { monster: "rainha-sal", x: N.bacia[0], z: N.bacia[1] + SZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [44, 44] },
  { monster: "capitao-vela", x: 60, z: 40 + SZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [41, 41] },
  { monster: "riso-seco", x: -230, z: 60 + SZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [43, 43] },
];
