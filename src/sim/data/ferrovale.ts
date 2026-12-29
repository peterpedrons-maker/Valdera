// Minas de Ferrovale (níveis 40–48): 780 × 780 m a noroeste dos Campos de Altamonte. Nas contas daqui, `lz` = z local (sul = +390, por
// onde se chega; norte = −390). É mapa de CRIATURA: gente, só na cidade.
//
//   A Liga de Ferrovale vivia de ferro. Quando a guerra dobrou a encomenda, mandou fundir uma máquina de cavar sozinha, a Broca, e ela
//   cavou. Cavou o turno da noite, o domingo, o feriado. Uma manhã os mineiros foram desligar e não acharam onde.
//   No terceiro mês a Broca abriu a parede errada. Do outro lado havia uma cidade de goblins, com lampião aceso, almoço no fogo e um
//   aviso: "não cavar". Os mineiros largaram tudo e correram. Os goblins esperaram uma semana, por educação, e entraram.
//   Acharam ferramenta boa, estrada pronta e o livro de regras da mina, que ninguém tinha lido. Leram. Hoje cumprem turno, batem ponto,
//   multam atraso e tiram o dobro do ferro. Só não sabem pra quem mandar: empilham.
//   E alguém esquenta a fornalha lá embaixo sem gastar carvão. Os goblins chamam de Dona Cinza, e descem uma vez por mês pra pagar.
//
// Do sul pro norte: a cidade que a Liga ergueu do lado de fora do portão; as lavras do turno do dia; a cava grande, em degraus; o
// lado queimado, onde nada cresce; e, no fim da estrada, a boca dos poços.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const GZ = MEIO.ferrovale;
export const GHALF = 390;
export const naFerrovale = (z: number) => faixaDe(z) === 7;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.079 + z * 0.074 + 4.1) * Math.cos(x * 0.062 - z * 0.071 + 1.7) + Math.sin(x * 0.035 + z * 0.037 + 2.9) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// a estrada do minério, do portão sul até a boca dos poços: uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, 214], [350, 214], [300, 204], [236, 178], [170, 118], [104, 88], [30, 100], [-40, 84], [-110, 34], [-180, -10], [-262, -24], [-460, -24]];
export const ferroX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const OESTE_G = 270; // z local por onde o sal das Salinas chega
export const FIM_G = -304; // a estrada acaba na boca dos poços
const R = (lz: number): P2 => [ferroX(lz), lz];
export const NOVOS_G = {
  refugo: [322, 222], lavra: [96, 326], desvio: [84, 232], barragem: [322, 326], polvora: [12, 318], falsa: [-74, 336], britador: [330, 116], balanca: [226, 146], coque: [-4, 214],
  dormentes: [-108, 236], alojamento: [-196, 320], guindaste: [322, 8], ferrugem: [-296, 270], ponte: [186, 44], respiros: [-26, 114], fundicao: [236, -62], ferramentaria: [-162, 150], terracos: [16, 6],
  fole: [-312, 138], sucata: [334, -118], veio: [-96, 40], torre: [-250, 30], ninhada: [226, -176], trilhoalto: [112, -146], cinzeiro: [326, -238], turno: [-312, -204], escoria: [128, -280],
  // onde ninguém caça
  bocaferro: [204, 304], toco: [-206, -98], boca: [-24, -268], pocos: [-24, -318], cratera: [-140, -214],
} satisfies Record<string, P2>;
const N = NOVOS_G;
const CIDADE: P2 = N.bocaferro;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.6, p: [R(306), [262, 318], N.barragem, [346, 276], N.refugo, [346, 170], N.britador, [346, 62], N.guindaste, [348, -52], N.sucata] }, // cidade → barragem → refugo → britador → guindaste → sucata
  { kind: "lane", w: 1.35, p: [N.sucata, [348, -176], N.cinzeiro, [290, -276], [230, -302], N.escoria, [80, -304], [24, -282], R(-258)] }, // sucata → cinzeiro → rio de escória → boca
  { kind: "lane", w: 1.6, p: [R(298), [150, 312], N.lavra, [54, 334], N.polvora, [-34, 340], N.falsa, [-132, 340], N.alojamento] }, // cidade → lavra → pólvora → boca falsa → alojamento
  { kind: "lane", w: 1.35, p: [N.alojamento, [-250, 306], N.ferrugem, [-326, 208], N.fole, [-318, 84], [-290, 48], N.torre] }, // alojamento → ferrugem → fole → torre
  { kind: "lane", w: 1.5, p: [N.ferrugem, [-336, 271], [-392, 270], [-430, 270]] }, // ferrugem → Salinas Mortas
  { kind: "lane", w: 1.35, p: [N.torre, [-252, -20], [-232, -58], N.toco] }, // torre → Toco Aceso
  { kind: "lane", w: 1.35, p: [N.toco, [-262, -124], [-304, -156], N.turno, [-270, -238], [-206, -234], N.cratera, [-84, -240], [-50, -262], R(-262)] }, // Toco → salão do turno → cratera → boca
  { kind: "path", w: 1.1, p: [R(230), [128, 232], N.desvio, [40, 218], N.coque, [-56, 226], N.dormentes, [-154, 262], [-180, 294], N.alojamento] }, // desvio → coque → dormentes → alojamento
  { kind: "path", w: 1.1, p: [R(196), [180, 168], N.balanca, [276, 134], N.britador] }, // balança → britador
  { kind: "path", w: 1.1, p: [[226, 146], [222, 96], N.ponte, [144, 26], R(24)] }, // balança → ponte partida
  { kind: "path", w: 1.1, p: [N.ponte, [214, -8], N.fundicao, [284, -76], N.sucata] }, // ponte → fundição → sucata
  { kind: "path", w: 1.1, p: [R(110), [36, 120], N.respiros, [-84, 128], N.ferramentaria, [-226, 156], [-274, 132], N.fole] }, // respiros → ferramentaria → fole
  { kind: "path", w: 1, p: [[-4, 214], [-22, 166], N.respiros] }, // coque → respiros
  { kind: "path", w: 1, p: [N.dormentes, [-140, 196], N.ferramentaria] }, // dormentes → ferramentaria
  { kind: "path", w: 1.1, p: [R(6), [58, 0], N.terracos, [-36, 26], N.veio, [-150, 22], [-204, 34], N.torre] }, // terraços → veio → torre
  { kind: "path", w: 1, p: [N.veio, [-110, 92], N.ferramentaria] }, // veio → ferramentaria
  { kind: "path", w: 1.1, p: [N.veio, [-128, -30], [-164, -70], N.toco] }, // veio → Toco
  { kind: "path", w: 1.1, p: [R(-108), [70, -132], N.trilhoalto, [166, -168], N.ninhada, [274, -206], N.cinzeiro] }, // rampa alta → ninhada → cinzeiro
  { kind: "path", w: 1.1, p: [N.fundicao, [238, -118], N.ninhada] }, // fundição → ninhada
  { kind: "path", w: 1, p: [N.trilhoalto, [128, -212], N.escoria] }, // rampa alta → rio de escória
  { kind: "path", w: 1.1, p: [R(-150), [-56, -150], [-104, -176], N.cratera] }, // estrada → cratera da Broca
], GHALF, 53, ferroX, FIM_G);
export const { caminho, noCaminho } = tracado(VOLTAS, GHALF, GZ, { x: ferroX, w: 2.4, fim: FIM_G }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts): a cava em degraus e as pilhas de estéril
export const PLANOS_G: [number, number, number, number][] = [
  [...CIDADE, 58, 78], [...N.toco, 40, 58], [...N.boca, 22, 34], [...N.pocos, 30, 46], [...N.cratera, 20, 32], [...N.terracos, 16, 26], [...N.fundicao, 16, 28], [...N.alojamento, 16, 28], [...N.turno, 17, 28], [...N.fole, 15, 26],
  ...[N.refugo, N.lavra, N.desvio, N.barragem, N.polvora, N.falsa, N.britador, N.balanca, N.coque, N.dormentes, N.guindaste, N.ferrugem, N.ponte, N.respiros, N.ferramentaria, N.sucata, N.veio, N.torre, N.ninhada, N.trilhoalto, N.cinzeiro, N.escoria].map(([x, z]): [number, number, number, number] => [x, z, 13, 23]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + GZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_G: Plateau[] = [
  P(14, -30, 24, 15, 2.6, 1.6), P(12, -40, 17, 9, 2.6, 1.6), P(10, -46, 10, 5, 2.4, 1.6), // Terraços da Cava, três degraus
  P(-84, 356, 18, 9, 3.4, 1.6), P(-96, 66, 15, 9, 3.0, 4.7), P(-268, 58, 13, 10, 3.2, 3.9), // boca falsa, veio aberto, torre
  P(350, 200, 12, 14, 3.0, 2.8), P(272, 244, 14, 9, 2.8, 4.0), P(142, 176, 12, 8, 2.6, 5.2), P(48, 276, 13, 8, 2.6, 1.2), P(-50, 280, 14, 9, 2.8, 5.0), P(-150, 288, 11, 8, 2.6, 0.6),
  P(-346, 306, 13, 11, 3.2, 5.8), P(-240, 214, 15, 10, 3.0, 0.4), P(-350, 40, 12, 14, 3.2, 0.1), P(-34, 164, 10, 7, 2.4, 2.0), P(150, 92, 13, 8, 2.6, 0.2), P(272, 62, 13, 9, 2.8, 2.6),
  P(280, -26, 11, 8, 2.6, 3.8), P(150, -56, 14, 9, 3.0, 4.4), P(290, -156, 13, 9, 3.0, 2.2), P(68, -206, 14, 10, 3.2, 5.6), P(190, -240, 15, 9, 3.0, 1.2), P(356, -300, 11, 13, 3.4, 3.0),
  P(-60, -96, 15, 9, 3.0, 3.6), P(-310, -60, 13, 10, 3.0, 0.6), P(-200, -178, 13, 8, 2.8, 5.0), P(-250, -286, 15, 10, 3.2, 1.2), P(-110, -290, 14, 9, 3.0, 5.2), P(-352, -136, 11, 12, 3.2, 0.2),
];

// ------------------------------------------------------------------ lugares
export const CHEGADA_G: [number, number] = [214, 380 + GZ]; // vindo dos Campos de Altamonte
export const CHEGADA_G_OESTE: [number, number] = [-380, OESTE_G + GZ]; // voltando das Salinas Mortas
export const BOCAFERRO_VOLTA: [number, number] = [204, 316 + GZ]; // onde se acorda depois de morrer aqui
export const TOCO_VOLTA: [number, number] = [-206, -86 + GZ]; // e quem cai na metade de cima
export const LIMPO_G: [number, number, number][] = Object.entries(NOVOS_G).map(([k, [x, z]]): [number, number, number] => [x, z, k === "bocaferro" ? 46 : k === "toco" ? 32 : k === "pocos" ? 30 : k === "cratera" ? 19 : k === "boca" ? 20 : 14]);

const PISADO: [keyof typeof NOVOS_G, number, number, number][] = [
  ["refugo", 14, 10, 1.3], ["lavra", 14, 10, 1.3], ["desvio", 14, 9, 1.3], ["barragem", 14, 10, 1.2], ["polvora", 12, 9, 1.2], ["falsa", 13, 9, 1.2], ["britador", 14, 10, 1.4], ["balanca", 13, 9, 1.2], ["coque", 14, 10, 1.3], ["dormentes", 14, 9, 1.2],
  ["alojamento", 15, 10, 1.2], ["guindaste", 13, 9, 1.3], ["ferrugem", 14, 11, 1.1], ["ponte", 13, 9, 1.2], ["respiros", 13, 9, 1.1], ["fundicao", 15, 10, 1.4], ["ferramentaria", 13, 9, 1.2], ["terracos", 17, 12, 1.4], ["fole", 13, 10, 1.3], ["sucata", 15, 10, 1.3],
  ["veio", 13, 9, 1.3], ["torre", 13, 9, 1.2], ["ninhada", 13, 10, 1.3], ["trilhoalto", 13, 9, 1.2], ["cinzeiro", 14, 10, 1.4], ["turno", 16, 11, 1.4], ["escoria", 15, 10, 1.4], ["boca", 22, 15, 1.7], ["cratera", 19, 15, 1.6],
];
const terreiroEm = naGrade(GHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 60) k = Math.max(k, c(204, 306, 22, 14) * 1.4, c(176, 298, 22, 4.4) * 1.3, c(236, 298, 22, 4.4) * 1.3, c(178, 330, 20, 3.6) * 1.2, c(234, 330, 20, 3.6) * 1.2);
  if (Math.hypot(x - N.toco[0], lz - N.toco[1]) < 48) k = Math.max(k, c(-206, -96, 18, 11) * 1.3, c(-216, -108, 20, 3.6) * 1.1, c(-192, -86, 14, 3.4) * 1.1);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - GZ, 0);
// a estrada do minério é calçada de ponta a ponta, por causa do peso das carretas. Os goblins repõem a pedra toda segunda-feira
export function lajes(x: number, z: number): number {
  const r = caminho(x, z);
  return r.kind !== "road" || r.d > r.w + 0.4 ? 0 : 0.66 + 0.4 * ruido(x * 3 + 9, z * 1.7);
}
// pinho que sobrou: os mineiros cortaram o resto pra escora. No norte não tem nenhum, só toco e poste
const CAPOES: [number, number, number, number][] = [
  [262, 356, 20, 13], [140, 356, 24, 12], [360, 270, 18, 24], [268, 194, 20, 14], [38, 366, 22, 10], [-134, 372, 24, 10], [150, 268, 15, 11], [34, 256, 15, 10], [-56, 184, 18, 13], [-246, 346, 22, 13], [-350, 236, 20, 26], [-210, 200, 18, 13], [-104, 168, 16, 11],
  [288, 60, 15, 12], [146, 122, 15, 11], [52, 60, 18, 13], [-60, 74, 14, 9], [-196, 92, 20, 14], [-350, -10, 18, 24], [-160, -20, 16, 12], [40, 160, 15, 11], [-268, -70, 15, 11], [356, 60, 14, 20], [-270, 88, 14, 9],
];
const mataEm = naGrade(GHALF + 34, 2, 1, (x, lz, g, o) => {
  const w = (ruido(x * 2.1 + 14, lz * 2.1 - 30) - 0.5) * 0.5; let f = 0;
  for (const [cx, cz, rx, rz] of CAPOES) if (Math.abs(x - cx) < rx * 1.6 && Math.abs(lz - cz) < rz * 1.6) f = Math.max(f, smooth((1.12 + w - Math.hypot((x - cx) / rx, (lz - cz) / rz)) / 0.4));
  g[o] = Math.max(f, mataFora("ferrovale", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - GZ, 0);
// 0 … 1: quanto o chão está queimado. Começa na altura da fundição e no norte é tudo cinza
export const queimado = (x: number, lz: number) => smooth((-60 - lz + (ruido(x, lz) - 0.5) * 90) / 130) * (1 - 0.7 * smooth((52 - Math.hypot(x - N.toco[0], lz - N.toco[1])) / 24));
const biomaEm = naGrade(GHALF + 34, 4, 4, (x, lz, g, o) => {
  const wob = (ruido(x * 2.3 + 40, lz * 2.3 - 20) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_G, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  const q = queimado(x, lz), lavra = Math.max(b("refugo", 22), b("britador", 22), b("coque", 22), b("terracos", 34), b("ferrugem", 24), b("veio", 22), b("barragem", 22), b("sucata", 24), b("lavra", 20)), casa = Math.max(b("bocaferro", 46), b("toco", 34));
  g[o] = Math.max(0, 0.42 + wob - q * 0.3) * (1 - casa * 0.4); // ferrugem: o capim daqui é alaranjado
  g[o + 1] = Math.min(1, 0.46 + wob + q * 0.3), g[o + 2] = Math.max(0, casa * 0.34 - q * 0.4), g[o + 3] = Math.max(0, Math.max(0.05 + wob * 0.2, lavra * 0.27) * (1 - casa * 0.8) * (1 - q * 0.75)); // acima de 0,3 aparece rocha cinza, e aqui a pedra é vermelha
});
export const bioma = (x: number, z: number): Biome => { const lz = z - GZ; return { autumn: biomaEm(x, lz, 0), dark: queimado(x, lz), dry: biomaEm(x, lz, 1), lush: biomaEm(x, lz, 2), waste: biomaEm(x, lz, 3) }; };
// flor quase não tem: a da janela da cidade, a da horta dos goblins, e uma amarela que gosta de ferrugem
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - GZ, n = ruido(x * 3.1 + 11, z * 3.1 - 47) * 0.6 + ruido(x * 7.7 - 5, z * 7.7 + 31) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const casa = Math.max(near(...CIDADE, 46), near(...N.toco, 34)), amarela = Math.max(near(...N.ferrugem, 34), near(...N.barragem, 30)) * 0.8;
  return { d: smooth((n - 0.62 + Math.max(casa, amarela) * 0.3) * 4) * (0.03 + Math.max(casa * 0.22, amarela * 0.6)) * (1 - queimado(x, lz)), kind: amarela > casa ? 3 : 0 };
}

export const LUGARES_G: Area[] = ([
  ["Bocaferro", "bocaferro", 44], ["Toco Aceso", "toco", 33], ["Boca dos Poços", "boca", 22], ["Poços de Ferrovale", "pocos", 26], ["Cratera da Broca", "cratera", 22],
  ["Pilha de Refugo", "refugo", 20], ["Lavra Rasa", "lavra", 20], ["Encruzilhada das Carretas", "desvio", 20], ["Barragem de Rejeito", "barragem", 20], ["Casa de Pólvora", "polvora", 19], ["Boca Falsa", "falsa", 20], ["Britador", "britador", 20],
  ["Balança do Fiscal", "balanca", 19], ["Fornos de Coque", "coque", 20], ["Pátio das Escoras", "dormentes", 20], ["Alojamento Vazio", "alojamento", 21], ["Guindaste Torto", "guindaste", 20], ["Poço de Ferrugem", "ferrugem", 21], ["Ponte Partida", "ponte", 20],
  ["Respiros", "respiros", 20], ["Fundição Parada", "fundicao", 21], ["Ferramentaria", "ferramentaria", 20], ["Terraços da Cava", "terracos", 24], ["Grande Fole", "fole", 21], ["Monte de Sucata", "sucata", 21], ["Veio Aberto", "veio", 20], ["Torre do Poço", "torre", 20],
  ["Ninhada de Escória", "ninhada", 21], ["Rampa Alta", "trilhoalto", 20], ["Cinzeiro", "cinzeiro", 21], ["Salão do Turno", "turno", 23], ["Rio de Escória", "escoria", 22],
] as [string, keyof typeof NOVOS_G, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + GZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Minas de Ferrovale", bd = 1;
  for (const a of LUGARES_G) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 27 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + GZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const FERROVALE_ZONES: SpawnZone[] = [
  Z(...N.lavra, 16, 7, [40, 41], 28, S("lavra", "Lavra Rasa", "Pá de Prata", "xp", "sozinho", "Goblins um a um, cavando. A picareta quebra a defesa: não fique na frente dela."), ["goblin", 1]),
  Z(...N.refugo, 15, 7, [40, 41], 28, S("refugo", "Pilha de Refugo", "Catador-Mor", "ouro", "cuidado", "Dois por pilha, catando o que a Liga jogou fora. Puxe o da beirada."), ["goblin", 2]),
  Z(...N.barragem, 15, 6, [40, 42], 30, S("barragem", "Barragem de Rejeito", "Unha Preta", "essencia", "sozinho", "Toupeiras uma a uma. O chão estufa antes de ela subir: ande."), ["toupeira", 1]),
  Z(...N.polvora, 14, 6, [41, 42], 30, S("polvora", "Casa de Pólvora", "Pavio Molhado", "pedra", "cuidado", "Dois goblins de estopim. A bomba demora a estourar: encoste neles enquanto isso."), ["goblin-estopim", 2]),
  Z(...N.desvio, 15, 6, [41, 42], 30, S("desvio", "Encruzilhada das Carretas", "Freio Nenhum", "xp", "sozinho", "Um carrinho de cada vez, e ele só anda reto. Um passo pro lado, e bata nele parado."), ["carrinho", 1]),
  Z(...N.falsa, 14, 7, [41, 42], 28, S("falsa", "Boca Falsa", "Orelha Furada", "essencia", "grupo", "Morcegos de três em três. O grito atordoa quem está colado: espalhe a briga."), ["morcego-cego", 3]),
  Z(...N.britador, 15, 5, [41, 43], 34, S("britador", "Britador", "Mandíbula", "equip", "sozinho", "Um golem de cada vez, lento e duro. Bata e saia do arco."), ["golem-ferro", 1]),
  Z(...N.coque, 15, 6, [42, 43], 30, S("coque", "Fornos de Coque", "Brasa Mansa", "pocao", "cuidado", "Lampiões aos pares. O óleo fica aceso no chão: não pise de novo no mesmo lugar."), ["lampiao", 2]),
  Z(...N.balanca, 15, 6, [42, 43], 32, S("balanca", "Balança do Fiscal", "Peso Justo", "ouro", "grupo", "Dois de picareta e um de estopim, em volta da balança. Vá no de estopim."), ["goblin", 2], ["goblin-estopim", 1]),
  Z(...N.dormentes, 15, 6, [42, 43], 30, S("dormentes", "Pátio das Escoras", "Roda Solta", "pedra", "cuidado", "Dois carrinhos, e os caminhos deles se cruzam. Fique onde eles não passam."), ["carrinho", 2]),
  Z(...N.alojamento, 16, 6, [42, 44], 32, S("alojamento", "Alojamento Vazio", "Beliche de Cima", "ouro", "grupo", "Três goblins por barraco, trocando de turno. Um de cada vez, e longe da porta."), ["goblin", 3]),
  Z(...N.guindaste, 15, 6, [42, 44], 34, S("guindaste", "Guindaste Torto", "Orelha no Sino", "equip", "cuidado", "Um feitor e um de picareta. O apito do feitor apressa os outros: derrube ele antes."), ["goblin-feitor", 1], ["goblin", 1]),
  Z(...N.ferrugem, 16, 6, [43, 44], 30, S("ferrugem", "Poço de Ferrugem", "Bicho de Baixo", "essencia", "cuidado", "Duas toupeiras. Quando uma sobe, a outra já está descendo."), ["toupeira", 2]),
  Z(...N.ponte, 15, 6, [43, 44], 32, S("ponte", "Ponte Partida", "Última Viagem", "pedra", "grupo", "Dois de estopim e um carrinho que passa no meio. Não lute no caminho dele."), ["goblin-estopim", 2], ["carrinho", 1]),
  Z(...N.respiros, 15, 7, [43, 45], 28, S("respiros", "Respiros", "Vento Encanado", "essencia", "grupo", "Quatro morcegos por respiro. Golpe em área, e saia antes do grito."), ["morcego-cego", 4]),
  Z(...N.ferramentaria, 15, 6, [44, 45], 34, S("ferramentaria", "Ferramentaria", "Chave Mestra", "pedra", "grupo", "Um feitor e dois de estopim, com caixa de ferramenta pra se esconder atrás."), ["goblin-feitor", 1], ["goblin-estopim", 2]),
  Z(...N.fundicao, 16, 6, [44, 45], 34, S("fundicao", "Fundição Parada", "Molde Quebrado", "equip", "grupo", "Um golem e dois lampiões. O golem segura, os lampiões queimam: apague os dois primeiro."), ["golem-ferro", 1], ["lampiao", 2]),
  Z(...N.terracos, 17, 6, [44, 45], 34, S("terracos", "Terraços da Cava", "Três Degraus", "xp", "cuidado", "Dois golens por degrau. Lentos: ande em volta e eles se atrapalham."), ["golem-ferro", 2]),
  Z(...N.fole, 15, 6, [44, 46], 30, S("fole", "Grande Fole", "Sopro Quente", "pocao", "grupo", "Três lampiões na boca do fole. O vento espalha o óleo: comece pela ponta."), ["lampiao", 3]),
  Z(...N.veio, 15, 6, [45, 46], 32, S("veio", "Veio Aberto", "Fio de Ouro", "ouro", "grupo", "Duas toupeiras e o goblin que recolhe o que elas desenterram."), ["toupeira", 2], ["goblin", 1]),
  Z(...N.torre, 15, 6, [45, 46], 34, S("torre", "Torre do Poço", "Livro de Ponto", "equip", "cuidado", "Dois feitores. Separados são fáceis; juntos, um apressa o outro sem parar."), ["goblin-feitor", 2]),
  Z(...N.sucata, 16, 6, [45, 46], 34, S("sucata", "Monte de Sucata", "Sem Garantia", "pedra", "cuidado", "Dois golens montados do que sobrou. Batem devagar e longe."), ["golem-ferro", 2]),
  Z(...N.ninhada, 15, 6, [45, 47], 34, S("ninhada", "Ninhada de Escória", "Casca Quente", "essencia", "sozinho", "Filhotes de dragão, um a um. Enchem o peito antes de soprar: dê a volta."), ["escoriano", 1]),
  Z(...N.trilhoalto, 15, 6, [46, 47], 32, S("trilhoalto", "Rampa Alta", "Sem Volta", "xp", "grupo", "Dois carrinhos e um de estopim, que joga a bomba dentro deles."), ["carrinho", 2], ["goblin-estopim", 1]),
  Z(...N.cinzeiro, 16, 6, [46, 48], 34, S("cinzeiro", "Cinzeiro", "Primeira Muda", "essencia", "cuidado", "Dois filhotes. Se os sopros se cruzarem, não há lado bom: puxe um só."), ["escoriano", 2]),
  Z(...N.escoria, 16, 6, [47, 48], 34, S("escoria", "Rio de Escória", "Rabo de Fornalha", "xp", "grupo", "Dois filhotes e um lampião, na beira da escória. O chão já é quente sem ajuda."), ["escoriano", 2], ["lampiao", 1]),
  Z(...N.turno, 17, 6, [47, 48], 36, S("turno", "Salão do Turno", "Presidente da Mesa", "equip", "grupo", "Dois feitores e dois de estopim, em assembleia. O melhor equipamento do mapa, e a pior discussão."), ["goblin-feitor", 2], ["goblin-estopim", 2]),
  // a chefe e os dois raros
  { monster: "broca", x: N.cratera[0], z: N.cratera[1] + GZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [48, 48] },
  { monster: "vagoneiro", x: 130, z: 70 + GZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [45, 45] },
  { monster: "veio-vivo", x: -60, z: -60 + GZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [47, 47] },
];
