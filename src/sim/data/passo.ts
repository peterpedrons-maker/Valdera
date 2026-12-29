// Subida do Passo (níveis 40–48): 780 × 780 m de neve ao norte da Floresta Funda. Nas contas daqui, `lz` = z local (sul = +390, norte = −390);
// chega-se pelo SUL e só se sobe: três patamares, cada um mais branco que o de baixo. Mapa de CRIATURA: gente, só na cidade e no vilarejo.
//
//   O rei queria um porto no norte, e entre o rei e o porto tinha uma serra. Abriram o Passo. Trinta invernos ele funcionou, porque tinha
//   um guia: um ogro manso, enorme, que levava as carroças nas costas quando a neve subia. Cobrava em pão. Chamavam ele pelo nome.
//   Na noite da Grande Neve havia trezentas pessoas no caminho. O sineiro tocou até a corda gelar na mão dele. O guia saiu pra buscar.
//   Procurou três dias de olho aberto no branco. No quarto, o branco ficou dentro do olho.
//   Ele ainda procura. Não vê ninguém, mas ouve respirar. Quem ele acha, segura. E não larga, porque da última vez largou.
//   A cidade de baixo acende uma fogueira por noite, uma pra cada carroça que não desceu. Já fez a conta: falta lenha antes de faltar noite.
//
// De baixo pra cima: o pinheiral, onde a neve ainda deixa ver o capim; a Grande Neve, com a caravana parada no meio; e o alto, onde o vento
// não acumula nem neve, só gelo. No fim do caminho está o Berço da Avalanche.
import { MEIO, faixaDe } from "./faixas";
import { mataFora } from "./contornos";
import { naGrade, tabela } from "./grade";
import type { Modo, Renda, SpawnZone, Spot } from "./spots";
import { amarra, tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const NZ = MEIO.passo;
export const NHALF = 390;
export const noPasso = (z: number) => faixaDe(z) === 10;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.066 + z * 0.079 + 2.1) * Math.cos(x * 0.073 - z * 0.061 + 0.7) + Math.sin(x * 0.034 + z * 0.037 + 3.4) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos
// a estrada do rei: sobe em zigue-zague, porque carroça não sobe reto. Uma linha por estes pontos (z, x)
const EIXO: P2[] = [[460, 60], [236, 60], [206, 44], [160, -4], [112, -42], [64, -48], [14, -18], [-34, 26], [-86, 46], [-140, 34], [-196, 4], [-250, -18], [-292, -20], [-460, -20]];
export const passoX = tabela((lz) => {
  let i = 0;
  while (i < EIXO.length - 2 && lz < EIXO[i + 1][0]) i++;
  const p = (k: number) => EIXO[Math.max(0, Math.min(EIXO.length - 1, k))], [z0, x0] = p(i), [z1, x1] = p(i + 1), t = Math.max(0, Math.min(1, (lz - z0) / (z1 - z0)));
  const inc = (k: number) => (p(k + 1)[1] - p(k - 1)[1]) / (p(k + 1)[0] - p(k - 1)[0]), h = z1 - z0, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * h * inc(i) + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * h * inc(i + 1);
});
export const FIM_N = -294; // a estrada acaba na beira do berço
const R = (lz: number): P2 => [passoX(lz), lz];
export const NOVOS_N = {
  pinhal: [-62, 326], trenos: [178, 326], toras: [-150, 254], ponte: [164, 232], degelo: [-240, 316], sineta: [286, 300], pilha: [-62, 194], bivaque: [264, 196], curral: [-264, 212],
  mirante: [338, 130], lago: [78, 112], capela: [-164, 130], escada: [198, 90], veio: [-330, 108], carrocas: [-116, 30], cascata: [316, 18], parados: [96, -6], forno: [-298, 0],
  beiral: [214, -64], torre: [332, -112], muro: [126, -150], vento: [-328, -156], caravana: [-104, -192], geleira: [288, -218], salao: [-254, -252], cume: [168, -264],
  // onde ninguém caça
  trinta: [60, 292], brasa: [-214, -104], berco: [-20, -320],
} satisfies Record<string, P2>;
const N = NOVOS_N;
const CIDADE: P2 = N.trinta, VILA: P2 = N.brasa;
export const VOLTAS: Volta[] = amarra([
  { kind: "lane", w: 1.5, p: [R(308), [28, 308], [0, 314], N.pinhal, [-140, 326], N.degelo, [-284, 270], N.curral, [-318, 164], N.veio, [-346, 50], N.forno] }, // cidade → oeste → forno
  { kind: "lane", w: 1.35, p: [N.forno, [-290, -56], [-254, -92], VILA] }, // forno → Última Brasa
  { kind: "lane", w: 1.35, p: [VILA, [-276, -116], N.vento, [-318, -214], N.salao, [-190, -286], [-110, -292], R(-276)] }, // vila → vento → salão → berço
  { kind: "lane", w: 1.5, p: [R(308), [96, 308], [132, 316], N.trenos, [232, 322], N.sineta, [312, 246], N.bivaque, [320, 172], N.mirante, [352, 74], N.cascata] }, // cidade → leste → cascata
  { kind: "lane", w: 1.35, p: [N.cascata, [340, -46], N.torre, [330, -170], N.geleira, [236, -256], N.cume, [104, -290], R(-274)] }, // cascata → torre → geleira → cume → berço
  { kind: "path", w: 1.1, p: [N.pinhal, [-100, 290], N.toras, [-198, 292], N.degelo] },
  { kind: "path", w: 1.1, p: [N.toras, [-210, 240], N.curral] },
  { kind: "path", w: 1.1, p: [N.trenos, [178, 278], N.ponte, [214, 208], N.bivaque] },
  { kind: "path", w: 1.1, p: [R(212), [96, 220], N.ponte] },
  { kind: "path", w: 1.1, p: [R(190), [2, 196], N.pilha, [-110, 166], N.capela] },
  { kind: "path", w: 1, p: [N.pilha, [-108, 222], N.toras] },
  { kind: "path", w: 1.1, p: [N.capela, [-230, 134], [-284, 126], N.veio] },
  { kind: "path", w: 1.1, p: [R(126), [20, 122], N.lago, [136, 104], N.escada, [262, 114], N.mirante] },
  { kind: "path", w: 1, p: [N.escada, [248, 48], N.cascata] },
  { kind: "path", w: 1.1, p: [R(44), [-76, 38], N.carrocas, [-186, 20], [-240, 12], N.forno] },
  { kind: "path", w: 1, p: [N.carrocas, [-150, 78], N.capela] },
  { kind: "path", w: 1.1, p: [R(-10), [48, -8], N.parados, [154, -30], N.beiral, [272, -92], N.torre] },
  { kind: "path", w: 1.1, p: [R(-104), [-26, -84], [-96, -80], [-152, -92], VILA] },
  { kind: "path", w: 1.1, p: [R(-146), [80, -152], N.muro, [170, -108], N.beiral] },
  { kind: "path", w: 1, p: [N.muro, [150, -206], N.cume] },
  { kind: "path", w: 1.1, p: [R(-194), [-50, -194], N.caravana, [-160, -148], VILA] },
  { kind: "path", w: 1, p: [N.caravana, [-176, -222], N.salao] },
], NHALF, 53, passoX, FIM_N);
export const { caminho, noCaminho } = tracado(VOLTAS, NHALF, NZ, { x: passoX, w: 2.1, fim: FIM_N }, 1);

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
// os três degraus da serra: a linha onde cada patamar acaba, e quanto já se subiu dali pra cima
export const DEGRAUS: ((x: number) => number)[] = [
  (x) => 163 + 7 * Math.sin(x * 0.031 + 0.4) + 4 * Math.sin(x * 0.083),
  (x) => 62 + 6 * Math.sin(x * 0.034 + 2.0) + 4 * Math.sin(x * 0.079 + 1) - 4 * smooth((x - 120) / 60),
  (x) => -98 + 6 * Math.sin(x * 0.029 + 1.1) + 4 * Math.sin(x * 0.09) + 52 * smooth((-96 - x) / 50) + 6 * smooth((x - 150) / 40),
];
export const SOBE = 5.4;
export const patamar = (x: number, lz: number) => DEGRAUS.reduce((h, f) => h + SOBE * smooth((f(x) + 13 - lz) / 26), 0);
export const PLANOS_N: [number, number, number, number][] = [
  [...CIDADE, 58, 78], [...VILA, 40, 56], [...N.berco, 34, 52], [...N.lago, 19, 30], [...N.geleira, 18, 29], [...N.cascata, 17, 28],
  ...Object.entries(N).filter(([k]) => !["trinta", "brasa", "berco", "lago", "geleira", "cascata"].includes(k)).map(([, [x, z]]): [number, number, number, number] => [x, z, 14, 24]),
];
const P = (x: number, lz: number, rx: number, rz: number, h: number, dir: number): Plateau => ({ x, z: lz + NZ, rx, rz, h, dx: Math.cos(dir), dz: Math.sin(dir) });
// a rocha aparece onde o degrau é mais seco: quase toda na linha dos patamares, virada pro sul, que é de onde se olha
export const BARRANCOS_N: Plateau[] = [
  P(-206, 170, 14, 8, 3.4, -1.57), P(20, 166, 11, 7, 3.0, -1.57), P(118, 164, 14, 8, 3.4, -1.57), P(206, 160, 13, 8, 3.2, -1.57), P(-268, 158, 12, 8, 3.2, -1.4),
  P(26, 64, 13, 8, 3.4, -1.57), P(120, 62, 14, 8, 3.4, -1.57), P(-210, 66, 14, 8, 3.2, -1.57), P(-284, 60, 11, 8, 3.2, -1.4), P(196, 50, 10, 6, 2.8, -1.7), P(270, 66, 9, 6, 2.8, -1.7),
  P(-30, -112, 12, 8, 3.4, -1.57), P(86, -100, 13, 8, 3.4, -1.57), P(-150, -44, 14, 8, 3.2, -1.57), P(-220, -50, 10, 7, 3.0, -1.57), P(268, -130, 14, 8, 3.2, -1.57), P(170, -84, 9, 5, 2.4, -1.57),
  P(-20, 262, 10, 7, 2.4, 0.4), P(114, 262, 10, 7, 2.4, 2.4), P(222, 262, 12, 7, 2.6, 4.4), P(-60, -244, 12, 8, 3.0, 1.0), P(60, -230, 12, 8, 3.0, 2.2), P(222, -186, 11, 7, 2.8, 4.6), P(-200, -190, 12, 8, 3.0, 5.4), P(366, -20, 9, 14, 3.2, 3.1), P(-358, -60, 9, 14, 3.2, 0.1),
];

// ------------------------------------------------------------------ lugares
export const CHEGADA_N: [number, number] = [60, 380 + NZ]; // vindo da Floresta Funda
export const TRINTA_VOLTA: [number, number] = [66, 300 + NZ]; // onde se acorda depois de morrer aqui
export const BRASA_VOLTA: [number, number] = [-214, -90 + NZ]; // e quem cai na metade de cima
export const LIMPO_N: [number, number, number][] = [...Object.entries(NOVOS_N).map(([k, [x, z]]): [number, number, number] => [x, z, k === "trinta" ? 48 : k === "brasa" ? 34 : k === "berco" ? 36 : 17]),
  [-196, 78, 10], [204, -176, 10]]; // onde andam os dois raros

const PISADO: [keyof typeof NOVOS_N, number, number, number][] = [
  ["trenos", 13, 9, 1.2], ["toras", 13, 9, 1.1], ["bivaque", 12, 9, 1.2], ["curral", 14, 10, 1.4], ["forno", 13, 10, 1.4], ["carrocas", 13, 8, 0.9], ["salao", 15, 11, 1.3],
];
const terreiroEm = naGrade(NHALF + 34, 1, 1, (x, lz, g, o) => {
  let k = 0;
  for (const [id, rx, rz, f] of PISADO) k = Math.max(k, (1 - Math.hypot((x - N[id][0]) / rx, (lz - N[id][1]) / rz)) * f);
  const c = (cx: number, cz: number, rx: number, rz: number) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  if (Math.hypot(x - CIDADE[0], lz - CIDADE[1]) < 62) k = Math.max(k, c(60, 296, 15, 15) * 1.5, c(60, 308, 44, 5) * 1.3, c(60, 270, 40, 4.6) * 1.3);
  if (Math.hypot(x - VILA[0], lz - VILA[1]) < 40) k = Math.max(k, c(VILA[0], VILA[1], 14, 9) * 1.4);
  g[o] = Math.max(0, k);
});
export const terreiro = (x: number, z: number): number => terreiroEm(x, z - NZ, 0);
// 0 … 1: quanta neve cobre o chão. No pinheiral é em mancha; da Grande Neve pra cima não sobra capim. Rala em volta de toda fogueira
const neveEm = naGrade(NHALF + 34, 1, 1, (x, lz, g, o) => {
  const w = (ruido(x * 1.5 + 9, lz * 1.5 - 17) - 0.5) * 0.9 + (ruido(x * 4.1 - 5, lz * 4.1 + 11) - 0.5) * 0.3, alto = smooth((DEGRAUS[0](x) + 34 - lz) / 50);
  let f = Math.max(smooth((0.44 + w) * 2.2) * 0.96, smooth(alto * 1.7 + w * 0.5));
  for (const [cx, cz, r] of [[...CIDADE, 9], [...VILA, 6], [...N.forno, 7], [...N.curral, 8]] as [number, number, number][]) f *= 1 - 0.8 * smooth((r + w * 9 - Math.hypot(x - cx, lz - cz)) / 9);
  g[o] = f;
});
export const neve = (x: number, z: number): number => neveEm(x, z - NZ, 0);
// mata: pinheiro cerrado embaixo, ralo na Grande Neve, e nada depois do terceiro degrau a não ser a borda
const mataEm = naGrade(NHALF + 34, 2, 1, (x, lz, g, o) => {
  const p = patamar(x, lz) / SOBE;
  let f = (0.55 + 0.45 * ruido(x, lz + 5000)) * smooth((ruido(x * 0.6 + 14, lz * 0.6 - 31) - 0.3) * 4) * (p < 1 ? 1 - 0.35 * p : p < 2 ? 0.65 - 0.33 * (p - 1) : 0.46);
  for (const [cx, cz, r] of LIMPO_N) if (Math.abs(x - cx) < r + 5 && Math.abs(lz - cz) < r + 5) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.62) / 4);
  g[o] = Math.max(f, mataFora("passo", x, lz));
});
export const mata = (x: number, z: number): number => mataEm(x, z - NZ, 0);
const biomaEm = naGrade(NHALF + 34, 4, 3, (x, lz, g, o) => {
  const wob = (ruido(x * 2.2 + 17, lz * 2.2 - 9) - 0.5) * 0.4, p = patamar(x, lz) / SOBE;
  g[o] = Math.max(0, 0.3 + p * 0.25 + wob), g[o + 1] = 0, g[o + 2] = 0; // sem laje: em cima da neve ela aparecia feito remendo
});
export const bioma = (x: number, z: number): Biome => { const lz = z - NZ; return { autumn: 0, dark: 0.25, dry: biomaEm(x, lz, 0), lush: 0, waste: biomaEm(x, lz, 2) }; };
// flor: a que fura a neve. Só no pinheiral, e em volta da Última Brasa, onde plantam
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - NZ, n = ruido(x * 3.3 + 7, z * 3.3 - 29) * 0.6 + ruido(x * 7.1 - 9, z * 7.1 + 13) * 0.4, v = smooth((28 - Math.hypot(x - VILA[0], lz - VILA[1])) / 14);
  return { d: neve(x, z) > 0.55 ? 0 : smooth((n - 0.6 + v * 0.3) * 4) * 0.5, kind: n > 0.7 ? 0 : 2 };
}

export const LUGARES_N: Area[] = ([
  ["Trinta e Uma", "trinta", 48], ["Última Brasa", "brasa", 34], ["Berço da Avalanche", "berco", 36],
  ["Pinheiral Cortado", "pinhal", 20], ["Pátio dos Trenós", "trenos", 20], ["Descida das Toras", "toras", 20], ["Ponte de Corda", "ponte", 20], ["Toca do Degelo", "degelo", 20], ["Primeiro Sino", "sineta", 20], ["Pedras Empilhadas", "pilha", 20], ["Bivaque", "bivaque", 20], ["Curral de Ogro", "curral", 21],
  ["Mirante", "mirante", 20], ["Lago de Vidro", "lago", 22], ["Capela do Passo", "capela", 21], ["Escadaria do Rei", "escada", 21], ["Veio Azul", "veio", 20], ["Carroças da Frente", "carrocas", 21], ["Cascata Parada", "cascata", 21], ["Os que Pararam", "parados", 21], ["Forno de Ogro", "forno", 21],
  ["Beiral", "beiral", 21], ["Torre do Sinal", "torre", 21], ["Muro de Neve", "muro", 21], ["Garganta do Vento", "vento", 21], ["Caravana Perdida", "caravana", 23], ["Língua de Gelo", "geleira", 22], ["Salão dos Ogros", "salao", 23], ["Cume do Sino", "cume", 22],
] as [string, keyof typeof NOVOS_N, number][]).map(([name, id, r]) => ({ name, x: N[id][0], z: N[id][1] + NZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Subida do Passo", bd = 1;
  for (const a of LUGARES_N) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 26 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + NZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const PASSO_ZONES: SpawnZone[] = [
  Z(...N.pinhal, 15, 7, [40, 40], 28, S("pinhal", "Pinheiral Cortado", "Lenha dos Outros", "xp", "sozinho", "Um goblin por vez. O machado sai em linha reta: dê um passo pro lado."), ["goblin-neve", 1]),
  Z(...N.trenos, 15, 7, [40, 41], 28, S("trenos", "Pátio dos Trenós", "Primeiro da Fila", "xp", "cuidado", "Dois goblins brigando pelo mesmo trenó. Chegue perto que o machado deles pesa."), ["goblin-neve", 2]),
  Z(...N.toras, 16, 6, [40, 41], 30, S("toras", "Descida das Toras", "Testa Rachada", "ouro", "sozinho", "Um ogro de cada vez. Ele abaixa a cabeça e vem: não fique de costas pra uma tora."), ["ogro-serra", 1]),
  Z(...N.ponte, 15, 6, [40, 41], 30, S("ponte", "Ponte de Corda", "Pedágio", "essencia", "sozinho", "Uma gárgula por vez. Ela sobe antes de cair, e a sombra dela chega primeiro."), ["gargula-passo", 1]),
  Z(...N.degelo, 15, 6, [41, 41], 30, S("degelo", "Toca do Degelo", "Hálito", "essencia", "sozinho", "Uma garra-branca. São dois botes: desvie dos dois antes de bater."), ["garra-branca", 1]),
  Z(...N.sineta, 15, 6, [41, 42], 32, S("sineta", "Primeiro Sino", "Badalo", "pedra", "sozinho", "Um sineiro só. Se ele tocar, quem estiver perto vem: derrube antes da terceira batida."), ["sineiro-gelo", 1]),
  Z(...N.pilha, 16, 5, [41, 42], 34, S("pilha", "Pedras Empilhadas", "A de Baixo", "equip", "sozinho", "Um bloco vivo. Quando ele desmonta em cima de você, dói. Quando ele está no chão, é a sua vez."), ["bloco-vivo", 1]),
  Z(...N.bivaque, 15, 7, [42, 42], 28, S("bivaque", "Bivaque", "Cobertor Roubado", "xp", "grupo", "Três goblins em volta do fogo. Um golpe largo pega todo mundo."), ["goblin-neve", 3]),
  Z(...N.curral, 16, 6, [42, 42], 32, S("curral", "Curral de Ogro", "Porteira", "ouro", "cuidado", "Dois ogros na cerca. Deixe eles se atrapalharem."), ["ogro-serra", 2]),
  Z(...N.mirante, 15, 6, [42, 43], 32, S("mirante", "Mirante", "Olho na Estrada", "essencia", "cuidado", "Duas gárgulas no parapeito. Uma desce de cada vez."), ["gargula-passo", 2]),
  Z(...N.lago, 16, 6, [42, 43], 30, S("lago", "Lago de Vidro", "Embaixo do Gelo", "xp", "cuidado", "Duas garras-brancas no aberto. Não tem onde se esconder, nem elas."), ["garra-branca", 2]),
  Z(...N.capela, 15, 6, [43, 43], 32, S("capela", "Capela do Passo", "Vésperas", "pedra", "grupo", "Um sineiro na porta e uma garra-branca no telhado. O sino primeiro."), ["sineiro-gelo", 1], ["garra-branca", 1]),
  Z(...N.escada, 16, 6, [43, 43], 30, S("escada", "Escadaria do Rei", "Degrau Trezentos", "ouro", "grupo", "Dois goblins jogando de cima e um ogro subindo. Tire os de cima."), ["goblin-neve", 2], ["ogro-serra", 1]),
  Z(...N.veio, 15, 6, [43, 43], 32, S("veio", "Veio Azul", "Picareta", "pedra", "grupo", "Um bloco vivo e dois goblins que acham que mandam nele."), ["bloco-vivo", 1], ["goblin-neve", 2]),
  Z(...N.carrocas, 16, 7, [43, 44], 28, S("carrocas", "Carroças da Frente", "Mercadoria", "xp", "grupo", "Quatro goblins dentro das carroças. Encoste numa roda e deixe eles virem."), ["goblin-neve", 4]),
  Z(...N.cascata, 16, 6, [44, 44], 32, S("cascata", "Cascata Parada", "Gota", "essencia", "grupo", "Três garras-brancas. Saem do gelo uma atrás da outra: não junte todas."), ["garra-branca", 3]),
  Z(...N.parados, 16, 6, [44, 45], 32, S("parados", "Os que Pararam", "Quem Ia na Frente", "pedra", "cuidado", "Dois sineiros entre gente que gelou andando. Os dois chamam."), ["sineiro-gelo", 2]),
  Z(...N.forno, 16, 6, [44, 45], 30, S("forno", "Forno de Ogro", "Cozinheira", "pocao", "grupo", "Um ogro no forno e três goblins esperando a comida. A comida é você."), ["ogro-serra", 1], ["goblin-neve", 3]),
  Z(...N.beiral, 16, 6, [45, 45], 34, S("beiral", "Beiral", "Goteira", "essencia", "grupo", "Três gárgulas. Fique andando em volta: parado, as três acertam."), ["gargula-passo", 3]),
  Z(...N.torre, 15, 6, [45, 46], 34, S("torre", "Torre do Sinal", "Vigia da Noite", "equip", "grupo", "Duas gárgulas na torre e um sineiro no pé dela. O sino acorda as duas."), ["gargula-passo", 2], ["sineiro-gelo", 1]),
  Z(...N.muro, 16, 5, [46, 46], 36, S("muro", "Muro de Neve", "Ameia", "equip", "cuidado", "Dois blocos vivos. Os dois pulam: corra na direção de quem já caiu."), ["bloco-vivo", 2]),
  Z(...N.vento, 16, 6, [46, 46], 34, S("vento", "Garganta do Vento", "Assobio", "essencia", "grupo", "Duas garras-brancas no chão e uma gárgula por cima."), ["garra-branca", 2], ["gargula-passo", 1]),
  Z(...N.caravana, 17, 6, [46, 47], 34, S("caravana", "Caravana Perdida", "Carroça Trinta e Um", "equip", "grupo", "Dois sineiros chamando a caravana, e um ogro que atendeu."), ["sineiro-gelo", 2], ["ogro-serra", 1]),
  Z(...N.geleira, 16, 6, [46, 47], 34, S("geleira", "Língua de Gelo", "Rachadura", "pedra", "grupo", "Um bloco vivo e duas garras-brancas. O bloco é lento: corra em volta dele."), ["bloco-vivo", 1], ["garra-branca", 2]),
  Z(...N.salao, 17, 6, [47, 48], 36, S("salao", "Salão dos Ogros", "Dono da Mesa", "ouro", "grupo", "Três ogros à mesa. A cabeçada de um joga você na do outro."), ["ogro-serra", 3]),
  Z(...N.cume, 17, 5, [47, 48], 36, S("cume", "Cume do Sino", "Última Badalada", "equip", "grupo", "Dois sineiros e duas gárgulas em volta do sino grande. O melhor lugar da serra, e o mais difícil."), ["sineiro-gelo", 2], ["gargula-passo", 2]),
  // o chefe e os dois raros
  { monster: "olho-branco", x: N.berco[0], z: N.berco[1] + NZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [48, 48] },
  { monster: "barba-de-gelo", x: -196, z: 78 + NZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [45, 45] },
  { monster: "velha-do-passo", x: 204, z: -176 + NZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [47, 47] },
];
