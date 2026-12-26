// Brejo Fundo (níveis 28–36): 260 × 260 m de várzea alagada; o meio fica em (0, −1540).
// Nas contas daqui, `lz` = z local (sul = +130; norte = −130). Chega-se pelo norte, pela estrada que afundou na saída da Mata do Breu.
//
//   Isto era a Várzea: arroz, gado, cana, um moinho e uma vila. Sessenta anos atrás os arcos do império caíram lá em cima, na Estrada Velha.
//   A fonte secou, o ribeirão secou, a lagoa da Baixada secou. A água não sumiu: achou outro caminho, e desceu toda pra cá.
//   No verão da grande seca a Várzea era o único lugar com água. O moleiro, Januário, fechou a comporta pra não perder uma gota, e a vila
//   bateu palma. O moinho rodou dia e noite. A água subia um palmo por semana, e ninguém achou ruim, até entrar na primeira cozinha.
//   Quando ele foi abrir, a manivela já estava três braças abaixo. Levou onze anos mergulhando pra chegar nela, e abriu. O brejo baixou um
//   palmo e parou no dia seguinte. A vila nunca acreditou que ele abriu.
//   Abriu. O que tapa a saída é outra coisa: um filhote de jacaré que viveu no tanque do moinho, pra criança ver. Ele gosta de deitar
//   na boca da comporta, porque é por ali que o peixe passa. Ninguém mais dava comida, então ele foi atrás.
//   Terra seca não sobrou nem pra enterrar: os mortos da Várzea foram em canoa, amarrados numa estaca. E canoa solta.
//
// Do norte pro sul: o Porto das Estacas, o arrozal, as talhas; o varal dos catadores, a eira, o curral; o enterro das canoas, a vila debaixo
// d'água, o alambique; os tanques, a jangada, o coreto; e no fundo o dique que não segurou, o moinho e a comporta.
import { MEIO, faixaDe } from "./faixas";
import { fora, mataFora } from "./contornos";
import { ninhos, type Modo, type Renda, type SpawnZone, type Spot } from "./spots";
import { tracado, type P2, type Volta } from "./tracado";
import type { Area, Biome, Plateau } from "./vale";

export const FZ = MEIO.brejo;
export const FHALF = 130;
export const naBrejo = (z: number) => faixaDe(z) === 5;

const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};
function ruido(x: number, z: number) {
  const s = Math.sin(x * 0.071 + z * 0.059 + 0.4) * Math.cos(x * 0.053 - z * 0.077 + 1.9) + Math.sin(x * 0.033 - z * 0.029 + 2.2) * 0.6;
  return s * 0.5 + 0.5;
}

// ------------------------------------------------------------------ caminhos: o que a vila levantou acima da água, um dique por vez
export const NORTE_F = -5; // x por onde se chega
export const VOLTAS_F: Volta[] = [
  { kind: "road", w: 2.0, p: [[NORTE_F, -138], [NORTE_F, -122], [-3, -106], [0, -86], [-6, -62], [-2, -36], [5, -10], [0, 18], [-7, 46], [-4, 72], [2, 92], [2, 102]] }, // o aterro: a estrada velha, até a comporta
  { kind: "lane", w: 1.6, p: [[0, -87], [18, -88], [34, -87], [58, -87], [80, -87]] }, // → porto
  { kind: "path", w: 1.2, p: [[80, -87], [92, -78], [102, -60], [92, -38]] }, // porto → curral
  { kind: "path", w: 1.2, p: [[92, -38], [72, -28], [44, -30], [22, -26], [1, -26]] }, // curral → eira → aterro
  { kind: "path", w: 1.2, p: [[92, -38], [106, -14], [96, 12], [106, 40], [90, 60], [62, 72], [34, 78], [-4, 76]] }, // curral → alambique → coreto → aterro
  { kind: "path", w: 1.2, p: [[96, 12], [74, 24], [48, 30], [24, 26], [-1, 24]] }, // alambique → jangada → aterro
  { kind: "path", w: 1.2, p: [[-1, -92], [-22, -96], [-46, -92], [-70, -84], [-92, -70], [-90, -52], [-68, -44], [-46, -44], [-24, -46], [-4, -44]] }, // arrozal → talhas → varal
  { kind: "path", w: 1.2, p: [[-90, -52], [-102, -36], [-92, -14], [-70, 0], [-46, 14], [-22, 14], [0, 14]] }, // → canoas → várzea velha
  { kind: "path", w: 1.2, p: [[-92, -14], [-106, 18], [-94, 50], [-78, 70], [-58, 84], [-38, 92], [-18, 92], [2, 94]] }, // → tanques → dique → comporta
  { kind: "path", w: 1.1, p: [[62, 72], [67, 90], [60, 106], [46, 108]] }, // → moinho
];
export const { caminho, noCaminho } = tracado(VOLTAS_F, FHALF, FZ, { x: () => 1e4, w: 2 });

// ------------------------------------------------------------------ água e lama. Na água não se entra: ela é barreira e lugar de
// pescar. O que se pisa é o chão encharcado em volta (`umido`) e, no máximo, a beirinha molhada (BEIRA)
export const NIVEL = -0.05; // altura da água: um tantinho abaixo do chão seco
export const BEIRA = 0.45; // metros de margem molhada em que ainda se pisa
const LAMA = 2.75; // largura da faixa de lama entre o seco e a água
// o canal do moinho: do poço do porto até a comporta, no sul
export const canalX = (lz: number) => 26 * smooth((40 - lz) / 90) + 17 + 7 * Math.sin(lz / 17) - 15 * smooth((lz - 70) / 34);
// poços fundos: x, z, raio x, raio z
const POCOS: [number, number, number, number][] = [
  [60, -51, 27, 11], [28, -58, 15, 9], // o poço do porto
  [-28, -68, 15, 10], [-66, -64, 13, 9], [-50, -114, 22, 7], [50, -118, 26, 6],
  [-68, -24, 14, 11], [-28, -20, 16, 13], [-48, 39, 19, 8], [-78, 30, 9, 11], [-22, 36, 11, 10],
  [68, -4, 16, 14], [30, 2, 11, 11], [116, -60, 8, 14], [76, 46, 15, 9], [48, 52, 13, 9], [112, 74, 9, 16], [22, 50, 8, 10],
  [-116, -4, 8, 18], [-68, 50, 12, 11], [-36, 62, 15, 13], [-34, 74, 21, 6], [-102, 86, 14, 14], [-50, 114, 26, 6], [70, 104, 18, 10], [22, 104, 9, 14],
];
// chão que a vila aterrou ou que sempre foi alto: aqui a água não entra (x, z, raio)
export const SECO: [number, number, number][] = [
  [42, -86, 15], [58, -86, 18], [74, -86, 16], [86, -84, 7], [44, -72, 8], [57, -72, 7], [69, -72, 9], // o porto
  [-46, -92, 5], [-92, -70, 8], [92, -38, 7], [-46, -44, 9], [44, -30, 11], [-92, -14, 6], [96, 12, 10], [-94, 50, 7], [48, 30, 5], [62, 72, 8], [-38, 92, 6], [47, 108, 4], [2, 98, 7],
];
// passagens de tábua por cima do fundo: ponta a ponta e meia-largura
export const CAIS: [number, number, number, number, number][] = [[57, -70, 57, -48, 1.6], [46, -56, 57, -56, 1.1]];
const G = FHALF + 24, GN = G * 2 + 1;
let grade: Float32Array | null = null, crua: Float32Array, molhado: Float32Array; // crua: a água que haveria ali se ninguém tivesse aterrado o caminho
// o que tem que ficar firme: cada ninho e o carreiro dele até o caminho, e os lugares em que se vive ou se luta com espaço
let firme: [number, number, number, number, number][] | null = null; // cápsulas: ponta, ponta, raio
function firmes() {
  const l: [number, number, number, number, number][] = LIVRES.map(([x, z, r]) => [x, z, x, z, r]);
  for (const q of BREJO_ZONES) for (const [nx, nz] of ninhos(q)) {
    const x = nx, z = nz - FZ;
    let b: P2 = [x, z], bd = 1e9;
    for (const v of VOLTAS_F) for (let k = 0; k + 1 < v.p.length; k++) {
      const [ax, az] = v.p[k], dx = v.p[k + 1][0] - ax, dz = v.p[k + 1][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))), d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < bd) (bd = d), (b = [ax + dx * t, az + dz * t]);
    }
    l.push([x, z, x, z, 3.6], [x, z, b[0], b[1], 2.4]);
  }
  return l;
}
const LIVRES: [number, number, number][] = [[58, -86, 32], [58, -58, 16], [NORTE_F, -118, 9], [2, 103, 14], [49, 107, 8], [-70, 92, 8], [92, 88, 8]];
// a água de verdade, a partir do quanto o chão é encharcado: longe do que é firme, o charco inteiro afunda
function alaga(u: number, x: number, lz: number, seco: number): number {
  let livre = seco;
  for (const [ax, az, bx, bz, r] of (firme ??= firmes())) {
    const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L ? Math.max(0, Math.min(1, ((x - ax) * dx + (lz - az) * dz) / L)) : 0;
    livre = Math.min(livre, Math.hypot(x - ax - dx * t, lz - az - dz * t) - r);
  }
  return u - LAMA + 3.8 * smooth(livre / 2.6) * smooth((u + 0.3) / 0.9);
}
function conta(x: number, lz: number): [number, number, number] {
  const wob = Math.sin(x * 0.62 + lz * 0.21) * 0.8 + Math.sin(lz * 0.55 - x * 0.17) * 0.8 + Math.sin((x + lz) * 1.1) * 0.35;
  let f = 3 - Math.abs(x - canalX(lz)) - Math.max(0, -48 - lz) * 0.8;
  for (const [cx, cz, rx, rz] of POCOS) f = Math.max(f, (1 - Math.hypot((x - cx) / rx, (lz - cz) / rz)) * Math.min(rx, rz));
  let a = Math.max(Math.min(9, f + LAMA + BEIRA + wob), Math.min(2.4, (ruido(x, lz) - 0.5) * 13 + wob * 0.8));
  const c = caminho(x, lz + FZ), dique = (c.d - c.w - 0.5) * 1.15;
  for (const [cx, cz, r] of SECO) a = Math.min(a, (Math.hypot(x - cx, lz - cz) - r) * 0.85 + wob * 0.5);
  for (const [ax, az, bx, bz, w] of CAIS) {
    // o chão debaixo do cais acaba antes da última tábua: não sobra terra na ponta
    const dx = bx - ax, dz = bz - az, k = w / Math.hypot(dx, dz), t = Math.max(k, Math.min(1 - k, ((x - ax) * dx + (lz - az) * dz) / (dx * dx + dz * dz)));
    a = Math.min(a, (Math.hypot(x - ax - dx * t, lz - az - dz * t) - w) * 1.6);
  }
  // a encosta em volta; no sul o canal passa por ela
  const e = fora("brejo", x, lz), sai = lz > 100 ? 5 - Math.abs(x - canalX(lz)) : -9;
  a = Math.min(a, Math.max((-1.5 - e) * 0.5 + wob * 0.6, Math.min(sai + 2, 9)));
  const u = Math.min(a, dique);
  // o moinho está dentro d'água até a verga: a água encosta na porta, e o seco começa logo depois da soleira
  const moinho = Math.min(3, (104.4 - lz) * 1.4, 15 - Math.abs(x - 40) + wob, lz - 82 + wob);
  return [Math.max(alaga(u, x, lz, c.d - c.w - 1.8), moinho), Math.max(alaga(a, x, lz, 9), -9), Math.max(u, moinho)];
}
function pronta() {
  grade = new Float32Array(GN * GN), crua = new Float32Array(GN * GN), molhado = new Float32Array(GN * GN);
  for (let j = 0; j < GN; j++) for (let i = 0; i < GN; i++) [grade[j * GN + i], crua[j * GN + i], molhado[j * GN + i]] = conta(i - G, j - G);
}
// metros pra dentro da água: negativo é chão
export const agua = (x: number, z: number) => le(0, x, z);
// o quanto o chão é encharcado: até 0 é seco; daí pra cima é lama, com água ou sem
export const umido = (x: number, z: number) => le(1, x, z);
function le(qual: 0 | 1 | 2, x: number, z: number): number {
  if (!grade) pronta();
  const g = [grade!, molhado, crua][qual];
  const fx = Math.max(0, Math.min(GN - 1.001, x + G)), fz = Math.max(0, Math.min(GN - 1.001, z - FZ + G)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, o = j * GN + i;
  return (g[o] * (1 - u) + g[o + 1] * u) * (1 - v) + (g[o + GN] * (1 - u) + g[o + GN + 1] * u) * v;
}
export const fundo = (x: number, z: number) => agua(x, z) > BEIRA;
const noCais = (x: number, lz: number, k = 0) => CAIS.some(([ax, az, bx, bz, w]) => {
  const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (lz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(x - ax - dx * t, lz - az - dz * t) < w + k;
});
// onde o chão é de tábua: o cais, e todo trecho de caminho que cruza água
export const tabua = (x: number, z: number) => noCais(x, z - FZ) || (noCaminho(x, z) && (le(2, x, z) > 0.2 || (x > 24 && x < 84 && z < FZ - 80))); // no porto a rua inteira é de tábua

// ------------------------------------------------------------------ relevo próprio (terrain.ts)
export const PLANOS_F: [number, number, number, number][] = [[60, -84, 32, 44], [44, -30, 12, 20], [96, 12, 11, 19], [62, 72, 9, 17], [-46, -44, 11, 20], [2, 98, 9, 17]];
export const BARRANCOS_F: Plateau[] = [];

// ------------------------------------------------------------------ lugares
export const CHEGADA_F: [number, number] = [NORTE_F, -120 + FZ]; // vindo da Mata do Breu
export const PORTO_VOLTA: [number, number] = [58, -84 + FZ]; // onde se acorda depois de morrer aqui
export const MARCOS_F = {
  porto: [58, -86] as P2,
  arrozal: [-46, -92] as P2,
  talhas: [-92, -70] as P2,
  curral: [92, -38] as P2,
  varal: [-46, -44] as P2,
  eira: [44, -30] as P2,
  canoas: [-92, -14] as P2,
  alambique: [96, 12] as P2,
  varzea: [-46, 16] as P2,
  jangada: [48, 30] as P2,
  tanques: [-94, 50] as P2,
  coreto: [62, 72] as P2,
  dique: [-38, 92] as P2,
  moinho: [44, 100] as P2,
  comporta: [2, 102] as P2,
};
// clareiras: aqui não nasce árvore (x, z local, raio)
export const LIMPO_F: [number, number, number][] = [
  [58, -86, 32], [58, -56, 16], [-46, -92, 15], [-92, -70, 13], [92, -38, 14], [-46, -44, 14], [44, -30, 14], [-92, -14, 14], [96, 12, 14], [-46, 18, 18], [48, 30, 14], [-94, 50, 14], [62, 72, 14], [-38, 92, 15], [49, 107, 9], [2, 104, 16], [NORTE_F, -118, 7],
  [-70, 92, 7], [92, 88, 7], // onde andam os dois raros
];
export function terreiro(x: number, z: number): number {
  const lz = z - FZ, c = (cx: number, cz: number, rx: number, rz = rx) => 1 - Math.hypot((x - cx) / rx, (lz - cz) / rz);
  return Math.max(0, c(58, -83, 7, 4) * 1.3, c(34, -82, 4, 3), c(56, -94, 26, 2.6) * 1.1, c(57, -69, 20, 3) * 1.3, c(-46, -44, 9, 7) * 1.2, c(44, -30, 11, 9), c(96, 12, 10, 8) * 1.2, c(62, 72, 8, 7), c(2, 98, 8, 6), c(-92, -70, 8, 6), c(92, -38, 8, 6), c(-94, 50, 7, 5));
}
// árvore de brejo: em moita, na beira da água. Nunca no meio de clareira nem no fundo
export function mata(x: number, z: number): number {
  const lz = z - FZ, a = umido(x, z), borda = mataFora("brejo", x, lz);
  let f = smooth((ruido(x * 1.7 + 40, z * 1.7 - 12) - 0.42) * 2.6) * 0.8;
  f *= smooth((a + 6) / 4) * smooth((LAMA + 1 - a) / 2); // no charco, até a beira da água
  for (const [cx, cz, r] of LIMPO_F) f *= smooth((Math.hypot(x - cx, lz - cz) - r * 0.6) / 4);
  return Math.max(f, borda * smooth((1 - a) / 2));
}
// várzea: verde de arroz bravo na beira, palha onde o sol pega, lodo perto do fundo
export function bioma(x: number, z: number): Biome {
  const lz = z - FZ, a = umido(x, z), wob = (ruido(x * 2.1 + 17, z * 2.1 - 33) - 0.5) * 0.3, sul = smooth((lz - 10) / 100);
  return { autumn: 0, dark: 0.2 + 0.5 * sul + wob * 0.3, dry: Math.max(0, 0.3 - sul * 0.3 + wob), lush: smooth((a + 5) / 5) * 0.8 * (1 - sul * 0.5), waste: sul * 0.18 };
}
// flor de brejo só na beira do porto e no enterro das canoas, onde alguém planta
export function flores(x: number, z: number): { d: number; kind: number } {
  const lz = z - FZ, d = Math.min(Math.hypot(x + 92, lz + 14) / 9, Math.hypot(x - 34, lz + 76) / 5);
  return { d: d < 1 ? 0.45 : 0, kind: 0 };
}

export const LUGARES_F: Area[] = (
  [
    ["Porto das Estacas", 58, -82, 34], ["Arrozal Afogado", -46, -92, 17], ["Poço das Talhas", -92, -70, 15], ["Curral Alagado", 92, -38, 16], ["Varal das Redes", -46, -44, 16], ["Eira de Pedra", 44, -30, 16],
    ["Enterro das Canoas", -92, -14, 17], ["Alambique", 96, 12, 16], ["Várzea Velha", -46, 18, 20], ["Jangada dos Catadores", 48, 30, 17], ["Tanque das Sanguessugas", -94, 50, 17], ["Coreto", 62, 72, 16],
    ["Dique Rompido", -38, 92, 17], ["Moinho Submerso", 50, 102, 15], ["Comporta do Moinho", -3, 107, 15], ["Aterro Velho", NORTE_F, -118, 14],
  ] as [string, number, number, number][]
).map(([name, x, z, r]) => ({ name, x, z: z + FZ, r }));
export function lugarAt(x: number, z: number): string {
  let best = "Brejo Fundo", bd = 1;
  for (const a of LUGARES_F) {
    const d = Math.hypot(x - a.x, z - a.z) / a.r;
    if (d < bd) (bd = d), (best = a.name);
  }
  return best;
}

// ------------------------------------------------------------------ spots: 12 lugares fixos de caça, do mais fraco ao mais forte
const S = (id: string, name: string, lider: string, renda: Renda, modo: Modo, dica: string): Spot => ({ id, name, lider, renda, modo, dica });
const Z = (x: number, lz: number, radius: number, groups: number, levels: P2, respawn: number, spot: Spot, ...mix: [string, number][]): SpawnZone => ({ monster: mix[0][0], x, z: lz + FZ, radius, groups, groupSize: [1, 1], respawn, levels, mix, spot });
export const BREJO_ZONES: SpawnZone[] = [
  Z(-46, -92, 13, 7, [28, 29], 28, S("arrozal", "Arrozal Afogado", "Taipa-Velha", "pocao", "sozinho", "Uma sanguessuga por vez, e devagar. Se ela grudar, bata até soltar: ela se cura no seu sangue."), ["sanguessuga", 1]),
  Z(-92, -70, 11, 6, [28, 29], 28, S("talhas", "Poço das Talhas", "Zunido", "essencia", "cuidado", "Mosquitos de três em três. A febre tira força do seu braço, então mate depressa."), ["mosquito", 3]),
  Z(92, -38, 12, 6, [29, 30], 30, S("curral", "Curral Alagado", "Papo-de-Boi", "ouro", "sozinho", "Um sapo só, mas a língua puxa de cinco passos. Saia da linha reta quando ele abrir a boca."), ["sapo-boi", 1]),
  Z(-46, -44, 12, 6, [29, 31], 30, S("varal", "Varal das Redes", "Mão-de-Nó", "ouro", "cuidado", "Dois catadores. A rede prende quem fica parado: ande assim que ele girar o braço."), ["catador-brejo", 2]),
  Z(44, -30, 12, 6, [30, 31], 30, S("eira", "Eira de Pedra", "Casca-Quente", "xp", "sozinho", "Um lagarto tomando sol. A rabada pega em volta dele todo: dê um passo pra trás."), ["lagarto-brejo", 1]),
  Z(-92, -14, 12, 6, [31, 32], 32, S("canoas", "Enterro das Canoas", "O Primeiro da Fila", "pedra", "cuidado", "Dois afogados. Eles só levantam quando você chega perto: chame um de cada vez."), ["afogado-brejo", 2]),
  Z(96, 12, 12, 6, [31, 32], 32, S("alambique", "Alambique", "Bico-Doce", "essencia", "grupo", "Quatro mosquitos de uma vez, bêbados de melaço. Golpe em área limpa o alambique."), ["mosquito", 4]),
  Z(-46, 17, 14, 6, [32, 33], 34, S("varzea", "Várzea Velha", "Sineiro", "xp", "grupo", "Três afogados saindo de baixo dos telhados. Não pare no meio da rua."), ["afogado-brejo", 3]),
  Z(48, 30, 12, 6, [32, 34], 34, S("jangada", "Jangada dos Catadores", "Dona do Prego", "equip", "grupo", "Dois catadores e o lagarto que eles criam na corrente. Fuja da rede, ou o lagarto te alcança."), ["catador-brejo", 2], ["lagarto-brejo", 1]),
  Z(-94, 50, 12, 6, [33, 34], 34, S("tanques", "Tanque das Sanguessugas", "Sangria", "pocao", "grupo", "Três sanguessugas, e todas se curam em você. Derrube uma inteira antes de passar pra outra."), ["sanguessuga", 3]),
  Z(62, 72, 12, 6, [34, 35], 34, S("coreto", "Coreto", "O Regente", "pedra", "cuidado", "Dois sapos cantando em dupla, um puxa e o outro espera. Fique do lado, nunca na frente."), ["sapo-boi", 2]),
  Z(-38, 92, 13, 6, [34, 36], 36, S("dique", "Dique Rompido", "Cauda-de-Serra", "equip", "grupo", "Dois lagartos e um sapo. O melhor lugar do brejo pra equipamento, e o pior pra errar o passo."), ["lagarto-brejo", 2], ["sapo-boi", 1]),
  // o chefe e os dois raros
  { monster: "boca-larga", x: 2, z: 101 + FZ, radius: 1, groups: 1, groupSize: [1, 1], respawn: 900, levels: [36, 36] },
  { monster: "dona-lama", x: -70, z: 92 + FZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4200, levels: [35, 35] },
  { monster: "papo-verde", x: 92, z: 88 + FZ, radius: 6, groups: 1, groupSize: [1, 1], respawn: 4800, levels: [34, 34] },
];
