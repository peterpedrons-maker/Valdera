// Floresta Funda (níveis 32–40): 780 × 780 m ao norte da Mata do Breu. Nas contas daqui, `lz` = z local (sul = +390, por onde se
// chega; norte = −390). É mapa de CRIATURA: gente, só na cidade e no vilarejo. Bicho de verdade, nenhum.
//
//   A Coroa queria a madeira daqui e mandou medir. Vieram trinta medidores com trinta marcos de pedra, corrente e livro. No quarto dia
//   os marcos amanheceram noutro lugar. Mediram de novo. Amanheceram noutro. Alguém reparou que os marcos tinham olho.
//   Foi na mesma semana em que os lenhadores do Breu derrubaram o Pinheiro-Mãe. O barulho levou três dias pra chegar aqui, de raiz em
//   raiz. A floresta escutou até o fim. Aí levantou.
//   Levantou de verdade: árvore de setecentos anos puxou a raiz do chão e foi andar. Ficou a cova onde ela morava, e tem bicho que gosta
//   de cova pronta. Em alguns lugares a árvore foi e a sombra ficou.
//   Dos trinta marcos, um só nunca saiu do lugar. Em volta dele os medidores montaram casa, e a casa virou cidade: Marco Zero. A Coroa
//   paga quando o mapa ficar pronto. Eles entregam um por ano, certo no dia, errado na semana seguinte.
//   No norte tem um lugar que ninguém nunca mediu, porque quem está lá é o que levantou primeiro.
//
// Do sul pro norte: Marco Zero; as primeiras medições, com estaca e cerca que não fecham; as covas das que foram embora; Fala Baixa,
// onde se planta uma pra cada uma que caiu; as que ainda estão levantando; e a clareira do Galhada.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const HZ = MEIO.floresta;
export const HHALF = 390;
export const naFloresta = (z: number) => faixaDe(z) === 8;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.071 + z * 0.082 + 2.3) * Math.cos(x * 0.066 - z * 0.069 + 0.8) + Math.sin(x * 0.033 + z * 0.039 + 5.1) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// a picada dos medidores, da divisa com o Breu até onde eles pararam de medir: uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, -40], [350, -40], [300, -34], [240, -8], [176, 18], [106, 6], [40, -28], [-30, -8], [-110, 30], [-180, 10], [-262, -20], [-460, -20]];
export const picadaX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const FIM_H = -296; // a picada acaba na beira da clareira
export const NORTE_H = 184; // x por onde se sai pra Subida do Passo
const R = (lz: number): P2 => [picadaX(lz), lz];
export const NOVOS_H = {
  estaca: [90, 320], poco: [-168, 322], buraco: [176, 262], medidores: [-150, 232], cerca: [92, 216], semarvore: [-262, 276], deitada: [282, 316], fila: [334, 216], covatroll: [-332, 186], serrote: [226, 140],
  olho: [-76, 150], ninho: [-226, 142], biombo: [84, 92], torre: [334, 84], tocadupla: [-334, 62], roda: [160, 34], rastro: [-138, 50], mesa: [286, -34], jardim: [-274, -50], suspiros: [66, -30], trinta: [-130, -84],
  raizponte: [336, -156], bercario: [-326, -184], casa: [86, -196], goela: [262, -258], primeira: [-190, -268],
  // onde ninguém caça
  marcozero: [-40, 300], falabaixa: [196, -112], clareira: [-20, -318],
} satisfies Record<string, P2>;
const N = NOVOS_H;
const CIDADE: P2 = N.marcozero, VILA: P2 = N.falabaixa;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.5, p: [R(304), [-8, 304], [26, 304], [54, 313], N.estaca, [138, 298], N.buraco, [228, 292], N.deitada, [340, 270], N.fila, [352, 150], N.torre, [344, 26], N.mesa] }, // cidade → leste → mesa
  { kind: "lane", w: 1.5, p: [N.mesa, [262, -78], VILA] }, // mesa → Fala Baixa
  { kind: "lane", w: 1.35, p: [VILA, [268, -132], N.raizponte, [324, -214], N.goela, [196, -288], [116, -298], [50, -298], R(-282)] }, // vila → raiz-ponte → goela → clareira
  { kind: "lane", w: 1.5, p: [[196, -288], [192, -324], [NORTE_H, -362], [NORTE_H, -430]] }, // a trilha do norte: sai da mata e sobe pro Passo
  { kind: "lane", w: 1.5, p: [R(302), [-60, 302], [-94, 304], [-124, 316], N.poco, [-220, 306], N.semarvore, [-312, 236], N.covatroll, [-350, 124], N.tocadupla, [-318, 4], N.jardim] }, // cidade → oeste → jardim
  { kind: "lane", w: 1.35, p: [N.jardim, [-312, -116], N.bercario, [-272, -236], N.primeira, [-110, -290], R(-280)] }, // jardim → berçário → primeira → clareira
  { kind: "path", w: 1.1, p: [R(258), [-84, 246], N.medidores, [-198, 250], N.semarvore] },
  { kind: "path", w: 1.1, p: [N.medidores, [-188, 188], N.ninho, [-282, 162], N.covatroll] },
  { kind: "path", w: 1.1, p: [R(230), [42, 230], N.cerca, [136, 232], N.buraco] },
  { kind: "path", w: 1.1, p: [N.cerca, [160, 182], N.serrote, [282, 116], N.torre] },
  { kind: "path", w: 1.1, p: [R(150), [-32, 158], N.olho, [-128, 126], [-176, 150], N.ninho] },
  { kind: "path", w: 1.1, p: [R(98), [42, 100], N.biombo, [124, 66], N.roda, [204, 18], [242, -12], N.mesa] },
  { kind: "path", w: 1.1, p: [R(44), [-82, 60], N.rastro, [-210, 82], [-272, 84], N.tocadupla] },
  { kind: "path", w: 1, p: [N.rastro, [-182, 8], [-230, -20], N.jardim] },
  { kind: "path", w: 1.1, p: [R(-26), [26, -34], N.suspiros, [118, -52], [152, -92], VILA] },
  { kind: "path", w: 1.1, p: [R(-72), [-58, -78], N.trinta, [-200, -82], N.jardim] },
  { kind: "path", w: 1, p: [N.trinta, [-162, -148], [-198, -208], N.primeira] },
  { kind: "path", w: 1.1, p: [R(-182), [48, -186], N.casa, [140, -168], VILA] },
  { kind: "path", w: 1, p: [N.casa, [130, -242], [196, -264], N.goela] },
], HHALF, 53, picadaX, FIM_H);
export const { caminho, noCaminho } = tracado(VOLTAS, HHALF, HZ, { x: picadaX, w: 2, fim: FIM_H }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
export const PLANOS_H: [number, number, number, number][] = [
  [...CIDADE, 58, 78], [...VILA, 42, 60], [...N.clareira, 34, 50], [...N.mesa, 17, 28], [...N.jardim, 17, 28], [...N.primeira, 17, 28],
  ...Object.entries(N).filter(([k]) => !["marcozero", "falabaixa", "clareira", "mesa", "jardim", "primeira"].includes(k)).map(([, [x, z]]): [number, number, number, number] => [x, z, 14, 24]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + HZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
export const BARRANCOS_H: Plateau[] = [
  P(-344, 208, 13, 9, 2.8, 4.7), P(-352, 40, 12, 12, 3.0, 0.4), P(300, -56, 15, 9, 2.8, 4.7), P(278, -280, 13, 9, 3.2, 4.0), // toca do troll, toca dupla, mesa, goela
  P(30, 262, 11, 7, 2.2, 5.4), P(222, 214, 13, 8, 2.6, 0.6), P(-206, 214, 12, 8, 2.4, 5.0), P(-300, 122, 12, 9, 2.6, 2.6), P(150, 134, 12, 8, 2.4, 1.2), P(282, 62, 12, 9, 2.6, 2.8),
  P(-64, 96, 11, 7, 2.2, 0.8), P(-190, -2, 13, 8, 2.6, 5.6), P(110, 6, 11, 8, 2.4, 3.6), P(-330, -110, 12, 10, 2.8, 0.2), P(-74, -140, 13, 8, 2.6, 2.0), P(140, -238, 13, 8, 2.6, 4.4),
  P(-250, -160, 14, 9, 2.8, 5.8), P(330, -90, 11, 10, 2.8, 3.2), P(-90, -230, 12, 8, 2.6, 0.9), P(56, -110, 11, 7, 2.2, 1.8), P(244, 366, 14, 8, 2.8, 4.6), P(-230, 356, 14, 8, 2.8, 4.8),
];
// as COVAS: onde a árvore morava antes de levantar e ir embora. O chão afunda, com um anel de terra remexida na beira. Dá pra passar por dentro
export const COVAS: [number, number, number][] = (() => {
  const l: [number, number, number][] = [[176, 262, 6.5], [-332, 186, 6], [-262, 276, 6], [-326, -184, 5.5], [262, -258, 7]];
  for (let i = 1; l.length < 64 && i < 900; i++) {
    const x = ((i * 0.6180339) % 1 - 0.5) * 730, z = ((i * 0.7548777) % 1 - 0.5) * 730, r = 3.6 + ((i * 0.3819) % 1) * 2.8;
    if (Object.entries(N).some(([k, [a, b]]) => Math.hypot(x - a, z - b) < (k === "marcozero" ? 62 : k === "falabaixa" ? 48 : k === "clareira" ? 46 : 24)) || l.some(([a, b]) => Math.hypot(x - a, z - b) < 42)) continue;
    if (noCaminho(x, z + HZ, r + 3) || BARRANCOS_H.some((p) => Math.hypot(x - p.x, z + HZ - p.z) < Math.max(p.rx, p.rz) + r + 3)) continue;
    l.push([Math.round(x), Math.round(z), r]);
  }
  return l;
})();
export function cova(x: number, lz: number): number { // −1 no fundo, um tantinho pra cima na beira
  for (const [cx, cz, r] of COVAS) { const dx = x - cx, dz = lz - cz; if (Math.abs(dx) < r * 1.7 && Math.abs(dz) < r * 1.7) { const d = Math.hypot(dx, dz) / r; if (d < 1.6) return d < 1 ? -(1 - smooth((d - 0.35) / 0.65)) + 0.22 * smooth((d - 0.7) / 0.3) : 0.22 * (1 - smooth((d - 1) / 0.6)); } }
  return 0;
}

// ------------------------------------------------------------------ lugares
export const CHEGADA_H: [number, number] = [-40, 380 + HZ]; // vindo da Mata do Breu
export const CHEGADA_H_NORTE: [number, number] = [NORTE_H, -380 + HZ]; // vindo da Subida do Passo
export const MARCO_VOLTA: [number, number] = [-36, 312 + HZ]; // onde se acorda depois de morrer aqui
export const FALA_VOLTA: [number, number] = [196, -100 + HZ]; // e quem cai na metade de cima
export const LIMPO_H: [number, number, number][] = [...Object.entries(NOVOS_H).map(([k, [x, z]]): [number, number, number] => [x, z, k === "marcozero" ? 48 : k === "falabaixa" ? 36 : k === "clareira" ? 36 : 17]),
  [-60, -150, 10], [240, 44, 10], // onde andam os dois raros
  ...COVAS.map(([x, z, r]): [number, number, number] => [x, z, r + 1.5])];

const PISADO: [keyof typeof NOVOS_H, number, number, number][] = [
  ["estaca", 13, 9, 1.1], ["poco", 12, 9, 0.7], ["buraco", 13, 11, 1.4], ["medidores", 14, 10, 1.3], ["cerca", 12, 9, 0.8], ["semarvore", 13, 10, 1.1], ["deitada", 14, 9, 1], ["fila", 14, 8, 1.1], ["covatroll", 14, 10, 1.4], ["serrote", 14, 10, 1.3],
  ["ninho", 13, 10, 1.1], ["biombo", 11, 8, 0.8], ["torre", 13, 9, 1.2], ["tocadupla", 14, 10, 1.3], ["roda", 15, 13, 1.1], ["rastro", 13, 9, 1.2], ["mesa", 15, 10, 1.2], ["suspiros", 11, 8, 0.7], ["trinta", 14, 11, 1.1],
  ["raizponte", 14, 9, 1.1], ["bercario", 14, 11, 1.3], ["casa", 13, 9, 1.2], ["goela", 15, 11, 1.5], ["primeira", 16, 12, 1.3], ["clareira", 24, 20, 0.9],
];
const terreiroEm = naGrade(HHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  for (const [cx, cz, r] of COVAS) if (Math.abs(x - cx) < r * 1.5 && Math.abs(lz - cz) < r * 1.5) k = Math.max(k, (1.35 - Math.hypot(x - cx, lz - cz) / r) * 1.1);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 60) k = Math.max(k, c(-40, 302, 17, 13) * 1.5, c(-70, 302, 28, 5) * 1.3, c(-4, 302, 25, 5) * 1.3, c(-50, 326, 34, 3.6) * 1.2, c(0, 326, 18, 3.4) * 1.1);
  if (Math.hypot(x - VILA[0], lz - VILA[1]) < 48) k = Math.max(k, c(196, -108, 15, 10) * 1.2, c(182, -114, 17, 3.2) * 1.1, c(212, -118, 15, 3.2) * 1.1);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - HZ, 0);
// a mata: alta e fechada, com vão grande onde uma delas saiu. É mais aberta que o Breu: aqui a árvore é larga e o sol passa
const mataEm = naGrade(HHALF + 34, 2, 1, (x, lz, g, o) => {
  const z = lz + 9000; // só pra o sorteio não repetir o de outro mapa
  let f = (0.58 + 0.42 * ruido(x, z)) * (1 - 0.92 * smooth((ruido(x * 0.44 + 21, z * 0.44 - 12) - 0.52) * 4.6));
  for (const [cx, cz, r] of LIMPO_H) if (Math.abs(x - cx) < r + 5 && Math.abs(lz - cz) < r + 5) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.62) / 4);
  g[o] = Math.max(f, mataFora("floresta", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - HZ, 0);
const biomaEm = naGrade(HHALF + 34, 4, 5, (x, lz, g, o) => {
  const wob = (ruido(x * 2.2 + 31, lz * 2.2 - 17) - 0.5) * 0.35, b = (id: keyof typeof NOVOS_H, r: number) => smooth((1.25 + wob - Math.hypot(x - N[id][0], lz - N[id][1]) / r) / 0.5);
  const norte = smooth((-150 - lz + (ruido(x, lz) - 0.5) * 120) / 170), casa = Math.max(b("marcozero", 46), b("falabaixa", 36)), musgo = Math.max(b("poco", 22), b("jardim", 28), b("olho", 22), b("cerca", 18)), seco = Math.max(b("serrote", 22), b("bercario", 22), b("buraco", 18));
  g[o] = norte * 0.5 * (1 - casa); // lá em cima a folha já virou: ela levantou no outono e ficou
  g[o + 1] = Math.max(0, 0.42 + 0.25 * ruido(x * 0.7, lz * 0.7 + 30) - casa * 0.4 - norte * 0.1), g[o + 2] = Math.max(0.04 + wob * 0.2, seco * 0.55), g[o + 3] = Math.max(0, 0.5 + wob * 0.6 + musgo * 0.5 - seco * 0.5), g[o + 4] = b("goela", 20) * 0.22;
});
export const bioma = (x: number, z: number): Biome => { const lz = z - HZ; return { autumn: biomaEm(x, lz, 0), dark: biomaEm(x, lz, 1), dry: biomaEm(x, lz, 2), lush: biomaEm(x, lz, 3), waste: biomaEm(x, lz, 4) }; };
// flor nasce onde o sol entrou: na beira da cova, em Fala Baixa e na clareira do norte, que é cor-de-rosa sem ninguém ter plantado
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - HZ, n = ruido(x * 3.3 + 7, z * 3.3 - 29) * 0.6 + ruido(x * 7.1 - 9, z * 7.1 + 13) * 0.4;
  const near = (cx: number, cz: number, r: number) => smooth((r - Math.hypot(x - cx, lz - cz)) / (r * 0.5));
  const rosa = Math.max(near(...N.clareira, 44), near(...N.jardim, 24) * 0.6), casa = Math.max(near(...CIDADE, 46) * 0.5, near(...VILA, 40)), cv = cova(x, lz) > 0.05 ? 0.5 : 0;
  return { d: smooth((n - 0.6 + Math.max(rosa, casa, cv) * 0.3) * 4) * (0.08 + Math.max(rosa * 0.7, casa * 0.45, cv)), kind: rosa > casa ? 1 : cv ? 3 : 0 };
}

export const LUGARES_H: Area[] = ([
  ["Marco Zero", "marcozero", 46], ["Fala Baixa", "falabaixa", 35], ["Clareira do Galhada", "clareira", 36],
  ["Estaca Um", "estaca", 20], ["Poço Verde", "poco", 20], ["A Que Foi Embora", "buraco", 21], ["Acampamento dos Medidores", "medidores", 21], ["Cerca Sem Lado", "cerca", 20], ["Sombra Sem Árvore", "semarvore", 20], ["Tronco Deitado", "deitada", 21],
  ["Fila de Marcos", "fila", 20], ["Cova do Troll", "covatroll", 21], ["Serra Esquecida", "serrote", 21], ["Olho d'Água", "olho", 20], ["Ninho de Galho", "ninho", 20], ["Biombo", "biombo", 19], ["Torre de Medir", "torre", 20], ["Toca Dupla", "tocadupla", 21],
  ["Roda dos Troncos", "roda", 22], ["Rastro de Raiz", "rastro", 20], ["Mesa de Pedra", "mesa", 21], ["Jardim de Musgo", "jardim", 22], ["Capão dos Suspiros", "suspiros", 19], ["Marco Trinta", "trinta", 21], ["Raiz-Ponte", "raizponte", 21], ["Berçário", "bercario", 21],
  ["Casa da Agrimensora", "casa", 20], ["Goela", "goela", 22], ["A Que Levantou Primeiro", "primeira", 23],
] as [string, keyof typeof NOVOS_H, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + HZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Floresta Funda", bd = 1;
  for (const a of LUGARES_H) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + HZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const FLORESTA_ZONES: SpawnZone[] = [
  Z(...N.estaca, 16, 7, [32, 33], 28, S("estaca", "Estaca Um", "Fincado", "xp", "sozinho", "Galhudos um a um. A galhada abre em leque: vá pro lado."), ["galhudo", 1]),
  Z(...N.poco, 15, 7, [32, 33], 28, S("poco", "Poço Verde", "Verde-Velho", "pocao", "sozinho", "Lodos lentos. Encostado em árvore ele se cura: puxe pro limpo."), ["lodo-musgo", 1]),
  Z(...N.buraco, 15, 6, [32, 34], 28, S("buraco", "A Que Foi Embora", "Raiz no Ar", "ouro", "cuidado", "Dois galhudos na beira da cova. Um leque de cada vez."), ["galhudo", 2]),
  Z(...N.medidores, 15, 6, [33, 34], 30, S("medidores", "Acampamento dos Medidores", "Errata", "pedra", "sozinho", "Uma vigia só. O olho mira onde você está: ande."), ["vigia-pedra", 1]),
  Z(...N.cerca, 15, 6, [33, 34], 30, S("cerca", "Cerca Sem Lado", "Lado de Fora", "pocao", "cuidado", "Dois lodos. A cerca não segura nenhum."), ["lodo-musgo", 2]),
  Z(...N.semarvore, 15, 6, [33, 34], 30, S("semarvore", "Sombra Sem Árvore", "Meio-Dia", "essencia", "sozinho", "Uma sombra por vez. Você só vê os olhos, até ela pular."), ["sombra-mato", 1]),
  Z(...N.deitada, 15, 6, [33, 35], 30, S("deitada", "Tronco Deitado", "Casca Solta", "xp", "cuidado", "Dois galhudos e um lodo que cola no tronco pra se curar."), ["galhudo", 2], ["lodo-musgo", 1]),
  Z(...N.fila, 15, 6, [34, 35], 32, S("fila", "Fila de Marcos", "Fora do Prumo", "pedra", "cuidado", "Duas vigias. Quem é olhado fica lento: apague uma depressa."), ["vigia-pedra", 2]),
  Z(...N.covatroll, 16, 5, [34, 35], 34, S("covatroll", "Cova do Troll", "Inquilino", "equip", "sozinho", "Um troll de cada vez. Com pouca vida ele piora: guarde o golpe forte pro fim."), ["troll-raiz", 1]),
  Z(...N.serrote, 15, 5, [34, 35], 34, S("serrote", "Serra Esquecida", "Dente de Serra", "equip", "sozinho", "Um tronco vivo, com a serra ainda presa nele. Saia da raiz e volte."), ["tronco-vivo", 1]),
  Z(...N.olho, 16, 6, [34, 36], 28, S("olho", "Olho d'Água", "Boca de Nascente", "pocao", "grupo", "Três lodos bebendo juntos. Golpe em área."), ["lodo-musgo", 3]),
  Z(...N.ninho, 15, 6, [35, 36], 30, S("ninho", "Ninho de Galho", "Penca", "xp", "grupo", "Três galhudos. Se os leques se fecharem, saia por trás."), ["galhudo", 3]),
  Z(...N.biombo, 14, 6, [35, 36], 32, S("biombo", "Biombo", "Atrás de Você", "essencia", "cuidado", "Duas sombras. Quando uma aparece, a outra já sumiu."), ["sombra-mato", 2]),
  Z(...N.torre, 15, 6, [35, 36], 32, S("torre", "Torre de Medir", "Conta Errada", "ouro", "grupo", "Uma vigia no alto e dois galhudos embaixo. Derrube a vigia antes."), ["vigia-pedra", 1], ["galhudo", 2]),
  Z(...N.tocadupla, 16, 5, [35, 37], 34, S("tocadupla", "Toca Dupla", "Dono da Direita", "equip", "cuidado", "Um troll e o lodo que mora com ele."), ["troll-raiz", 1], ["lodo-musgo", 1]),
  Z(...N.roda, 16, 5, [36, 37], 34, S("roda", "Roda dos Troncos", "Puxa a Roda", "xp", "grupo", "Um tronco no meio e um galhudo em volta. Bata no de fora e saia da roda."), ["tronco-vivo", 1], ["galhudo", 1]),
  Z(...N.rastro, 15, 6, [36, 37], 32, S("rastro", "Rastro de Raiz", "Pegada", "ouro", "grupo", "Duas sombras e uma vigia. Lento é quando a sombra pula: não fique no olho."), ["sombra-mato", 2], ["vigia-pedra", 1]),
  Z(...N.mesa, 16, 5, [36, 38], 34, S("mesa", "Mesa de Pedra", "Cabeceira", "equip", "grupo", "Dois trolls almoçando. Puxe um; o outro termina o prato."), ["troll-raiz", 2]),
  Z(...N.jardim, 17, 5, [36, 38], 30, S("jardim", "Jardim de Musgo", "Tapete", "pocao", "grupo", "Três lodos num chão macio, longe das árvores. Aqui eles não se curam."), ["lodo-musgo", 3]),
  Z(...N.suspiros, 14, 6, [37, 38], 32, S("suspiros", "Capão dos Suspiros", "Último Suspiro", "essencia", "grupo", "Três sombras. Fique no claro e espere: elas vêm."), ["sombra-mato", 3]),
  Z(...N.trinta, 16, 6, [37, 38], 32, S("trinta", "Marco Trinta", "O Que Conta", "pedra", "grupo", "Três vigias que se olham. Encoste numa e as outras erram."), ["vigia-pedra", 3]),
  Z(...N.raizponte, 16, 5, [37, 39], 34, S("raizponte", "Raiz-Ponte", "Pilar", "xp", "cuidado", "Dois troncos, um de cada lado da raiz. A raiz de um não alcança o outro."), ["tronco-vivo", 2]),
  Z(...N.bercario, 16, 5, [38, 39], 32, S("bercario", "Berçário", "Primeiro Passo", "essencia", "grupo", "As novas estão aprendendo a andar: dois galhudos e o tronco que ensina."), ["galhudo", 2], ["tronco-vivo", 1]),
  Z(...N.casa, 15, 6, [38, 39], 34, S("casa", "Casa da Agrimensora", "Hóspede", "ouro", "grupo", "Duas sombras dentro de casa e uma vigia na porta."), ["sombra-mato", 2], ["vigia-pedra", 1]),
  Z(...N.goela, 17, 5, [38, 40], 36, S("goela", "Goela", "Engole-Marco", "equip", "grupo", "Um troll na cova mais funda, e o tronco que tenta voltar pra dentro dela."), ["troll-raiz", 1], ["tronco-vivo", 1]),
  Z(...N.primeira, 17, 5, [39, 40], 36, S("primeira", "A Que Levantou Primeiro", "Segunda a Levantar", "equip", "grupo", "Dois troncos e uma vigia, de guarda na cova dele. O melhor lugar da floresta, e o mais difícil."), ["tronco-vivo", 2], ["vigia-pedra", 1]),
  // o chefe e os dois raros
  { monster: "galhada", x: N.clareira[0], z: N.clareira[1] + HZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [40, 40] },
  { monster: "musgo-velho", x: -60, z: -150 + HZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [37, 37] },
  { monster: "dama-da-raiz", x: 240, z: 44 + HZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [39, 39] },
];
