import { FAIXA, MEIO } from "./faixas";
// CASAS ONDE SE ENTRA. A planta é em quadrados: a parede ocupa os quadrados da borda (x ± W/2, z ± D/2, sempre inteiros), a porta são
// `vao` quadrados da parede da frente, e o que sobra dentro é chão. O desenho de cada interior fica em game/interiores.ts.
// SEGUNDO ANDAR: mesmo x e z do térreo, outra planta por cima (`cima`). Quem está em cima só pisa no que a planta de cima deixa.
export type TipoCasa = "taverna" | "ferraria" | "botica" | "armazem" | "gravador" | "capela" | "lar" | "joalheria" | "padaria" | "guarda" | "cabana" | "sitio"
  | "estalagem" | "forja" | "mezinha" | "deposito" | "canteiro" | "marcenaria" | "ervanario" | "peixaria"; // cidade menor e vilarejo: as mesmas lojas, em tamanho de quem só passa
export type Andar = 0 | 1;
type P = [number, number];
export interface Casa {
  id: string;
  nome: string;
  tipo: TipoCasa;
  x: number; // meio da casa
  z: number;
  W: number; // de meio a meio das paredes
  D: number;
  porta: number; // x do meio da porta (parede da frente)
  vao: 1 | 3; // quadrados de largura da porta
  piso: "madeira" | "pedra";
  cima?: {
    nome: string;
    planta: string[]; // uma linha por fileira, do fundo pra frente: # é chão, . é vão (dali se vê o térreo)
    escada: P[]; // em coordenadas do mundo: pé (térreo), degraus de baixo pra cima, patamar (em cima)
  };
}
export const PE_DIREITO = 2.7; // do térreo ao assoalho de cima, nas casas de dois andares
const c = (id: TipoCasa, nome: string, x: number, z: number, W: number, D: number, porta: number, vao: 1 | 3 = 3, piso: Casa["piso"] = "madeira"): Casa => ({ id, tipo: id, nome, x, z, W, D, porta, vao, piso });
// põe o andar de cima: escada na coluna `i`, com o pé na fileira `j` e subindo pro fundo
const sobrado = (q: Casa, nome: string, i: number, j: number, degraus: number, planta: string[]): Casa => {
  const X = q.x - q.W / 2 + 1 + i, Z = q.z - q.D / 2 + 1;
  return { ...q, cima: { nome, planta, escada: Array.from({ length: degraus + 2 }, (_, k): P => [X, Z + j - k]) } };
};
// z do meio dos outros mapas (estrada.ts, morro.ts e breu.ts importam o Vale, que importa este arquivo: aqui os números vão à mão)
const E = MEIO.estrada, M = MEIO.morro, B = MEIO.baixada, D = MEIO.breu, F = MEIO.brejo, A = MEIO.altamonte, G = MEIO.ferrovale, H = MEIO.floresta, S = MEIO.salinas, N = MEIO.passo, K = MEIO.garganta;
const T = 320; // Tresvias: CIDADE_Z do vale.ts
const v = (id: string, tipo: TipoCasa, nome: string, x: number, z: number, W: number, vao: 1 | 3 = 3, piso: Casa["piso"] = "madeira"): Casa => ({ id, tipo, nome, x, z, W, D: 8, porta: x, vao, piso });
export const CASAS: Casa[] = [
  sobrado(c("taverna", "Taverna do Caneco", -26, 137 + T, 18, 12, -26), "Quartos da taverna", 16, 8, 4, [
    "#################",
    "#################",
    "#################",
    "#################",
    "################.",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
    "#####............",
  ]),
  sobrado(c("armazem", "Armazém da Olívia", 24, 138 + T, 14, 10, 24), "Galeria do armazém", 12, 7, 4, [
    "#############",
    "#############",
    "#############",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
    "###..........",
  ]),
  sobrado(c("joalheria", "Joalheria da Iolanda", 41, 138 + T, 12, 10, 41), "Ateliê da Iolanda", 10, 8, 4, [
    "###########",
    "###########",
    "###########",
    "###########",
    "##########.",
    "##########.",
    "##########.",
    "##########.",
    "##########.",
  ]),
  c("ferraria", "Ferraria do Nilo", 20, 151 + T, 14, 8, 20, 3, "pedra"),
  c("botica", "Botica da Berta", -20, 151 + T, 12, 8, -20),
  c("gravador", "Oficina do Vasco", 16, 122 + T, 12, 8, 16),
  c("capela", "Capela do Sol", 36, 122 + T, 10, 10, 36, 3, "pedra"),
  c("guarda", "Casa da Guarda", 38, 151 + T, 12, 8, 38),
  c("padaria", "Padaria do Tobias", -35, 151 + T, 10, 8, -35),
  c("lar", "Casa da Lia", -44, 139 + T, 10, 8, -44, 1),
  c("cabana", "Cabana da Tereza", 284, 130, 6, 4, 283, 1),
  c("sitio", "Casa do Moleiro", 236, 318, 10, 6, 234, 1),
  // ---- Recanto das Ervas: vilarejo do Vale, no caminho do acampamento
  v("recanto-ervas", "ervanario", "Casa das Ervas", -252, 208, 10),
  v("recanto-casa", "lar", "Casa da Doroteia", -238, 210, 10, 1),
  // ---- Pouso dos Barqueiros: vilarejo do Vale, do outro lado da ponte
  v("barqueiros-estalagem", "estalagem", "Estalagem da Balsa", 13, 52, 12),
  v("barqueiros-botica", "mezinha", "Botica da Josefa", 51, 46, 10),
  v("barqueiros-casa", "lar", "Casa do Inácio", 5, 14, 10, 1),
  // ---- Posto da Estrada: cidade da milícia (Estrada Velha)
  v("posto-estalagem", "estalagem", "Estalagem do Arrieiro", -17, 343 + E, 12),
  v("posto-botica", "mezinha", "Botica da Matilde", -2, 343 + E, 10),
  v("posto-forja", "forja", "Forja do Bento", 24, 343 + E, 10, 3, "pedra"),
  v("posto-deposito", "deposito", "Armazém da Milícia", 23, 367 + E, 10),
  v("posto-quartel", "guarda", "Quartel do Posto", -16, 367 + E, 12),
  // ---- Légua Sete: vilarejo da Estrada Velha, na metade de cima
  v("legua-estalagem", "estalagem", "Estalagem da Légua Sete", 8, -208 + E, 12),
  v("legua-venda", "mezinha", "Venda da Aurora", 32, -208 + E, 10),
  v("legua-casa", "lar", "Casa do Anacleto", 40, -190 + E, 10, 1),
  // ---- Pouso dos Canteiros: cidade de pedreiro (Morro dos Ogros)
  v("canteiros-forja", "forja", "Forja do Ciro", -14, 343 + M, 10, 3, "pedra"),
  v("canteiros-estalagem", "estalagem", "Estalagem da Pedra Fria", 13, 343 + M, 12),
  v("canteiros-botica", "mezinha", "Botica da Luzia", -17, 367 + M, 10),
  v("canteiros-oficina", "canteiro", "Oficina dos canteiros", 14, 367 + M, 12, 3, "pedra"),
  // ---- Meia Encosta: vilarejo do Morro, do lado dos ogros
  v("encosta-estalagem", "estalagem", "Estalagem do Hilário", -68, -38 + M, 12),
  v("encosta-venda", "mezinha", "Venda da Nazaré", -48, -38 + M, 10),
  v("encosta-casa", "lar", "Casa do Gumercindo", -82, -20 + M, 10, 1),
  // ---- Vigília: quem voltou pra Baixada
  v("vigilia-estalagem", "estalagem", "Estalagem da Vela Acesa", 319, 55 + B, 12),
  v("vigilia-botica", "mezinha", "Botica do Teófilo", 341, 55 + B, 10),
  v("vigilia-casa", "lar", "Casa da Cremilda", 352, 84 + B, 10, 1),
  // ---- Pouso da Lanterna: cidade de lenhador (Mata do Breu)
  v("lanterna-forja", "forja", "Forja do Baltasar", -364, 111 + D, 10, 3, "pedra"),
  v("lanterna-estalagem", "estalagem", "Estalagem da Lanterna", -350, 111 + D, 12),
  v("lanterna-botica", "mezinha", "Botica da Guiomar", -336, 111 + D, 10),
  v("lanterna-deposito", "deposito", "Armazém da Madeira", -359, 137 + D, 10),
  v("lanterna-marcenaria", "marcenaria", "Marcenaria do Caetano", -330, 138 + D, 12),
  // ---- Boa Volta: vilarejo dos parentes dos quarenta
  v("volta-estalagem", "estalagem", "Estalagem dos Quarenta", 179, -125 + D, 12),
  v("volta-botica", "mezinha", "Botica do Leôncio", 203, -125 + D, 10),
  v("volta-casa", "lar", "Casa da Filomena", 164, -103 + D, 10, 1),
  // ---- Porto das Estacas: cidade de pescador (Brejo Fundo)
  v("porto-estalagem", "estalagem", "Estalagem do Remo", 156, -255 + F, 12),
  v("porto-forja", "forja", "Forja do Belmiro", 172, -255 + F, 10, 3, "pedra"),
  v("porto-botica", "mezinha", "Botica da Amparo", 187, -255 + F, 10),
  v("porto-peixaria", "peixaria", "Peixaria da Rosalva", 185, -231 + F, 12),
  v("porto-deposito", "deposito", "Armazém do Porto", 160, -231 + F, 10),
  // ---- Tabuado: vilarejo do sul do Brejo
  v("tabuado-estalagem", "estalagem", "Estalagem do Tabuado", 286, 125 + F, 12),
  v("tabuado-botica", "mezinha", "Botica do Domício", 314, 125 + F, 10),
  v("tabuado-casa", "lar", "Casa da Clotilde", 318, 151 + F, 10, 1),
  // ---- Vila da Penhora: a cidade que nasceu em volta do leilão (Campos de Altamonte). Estalagem não tem: as camas foram arrematadas
  v("penhora-forja", "forja", "Forja do Clemente", 168, 302 + A, 10, 3, "pedra"),
  v("penhora-botica", "mezinha", "Botica da Filipa", 184, 302 + A, 10),
  v("penhora-deposito", "deposito", "Armazém da Penhora", 224, 302 + A, 14),
  v("penhora-guarda", "guarda", "Posto dos Onze", 246, 302 + A, 12, 3, "pedra"),
  v("penhora-casa", "lar", "Casa da Leocádia", 172, 336 + A, 10, 1),
  // ---- Seara: os que desertaram pra colher, e colheram
  v("seara-estalagem", "estalagem", "Estalagem da Mafalda", -214, -184 + A, 12),
  v("seara-botica", "mezinha", "Botica do Zacarias", -166, -172 + A, 10),
  v("seara-casa", "lar", "Casa do Bráulio", -224, -148 + A, 10, 1),
  // Bocaferro, nas Minas de Ferrovale (data/ferrovale.ts): tudo da Liga, tudo de tijolo, tudo igual
  v("bocaferro-deposito", "deposito", "Armazém da Liga", 166, 290 + G, 14),
  v("bocaferro-forja", "forja", "Forja da Zuleica", 184, 290 + G, 10, 3, "pedra"),
  v("bocaferro-botica", "mezinha", "Botica do Dorival", 224, 290 + G, 10),
  v("bocaferro-guarda", "guarda", "Quartel do Portão", 241, 290 + G, 12, 3, "pedra"),
  v("bocaferro-estalagem", "estalagem", "Estalagem do Turno da Noite", 171, 322 + G, 14),
  v("bocaferro-casa", "lar", "Casa da Benedita", 246, 322 + G, 10, 1),
  // Toco Aceso: os goblins medem casa pela altura da visita, e deixaram porta de gente
  v("toco-estalagem", "estalagem", "Sopa do Turno", -228, -116 + G, 12),
  v("toco-botica", "mezinha", "Cogumelos da Mofa", -184, -116 + G, 10),
  // Marco Zero, na Floresta Funda (data/floresta.ts): a cidade dos medidores, em volta da pedra que não saiu do lugar
  v("marcozero-estalagem", "estalagem", "Estalagem do Metro e Meio", -84, 294 + H, 14),
  v("marcozero-botica", "mezinha", "Botica do Eustáquio", -61, 294 + H, 10),
  v("marcozero-forja", "forja", "Forja do Heraldo", -12, 294 + H, 12, 3, "pedra"),
  v("marcozero-deposito", "deposito", "Armazém de Corrente", 9, 294 + H, 12),
  v("marcozero-canteiro", "canteiro", "Oficina dos Marcos", -78, 318 + H, 12, 3, "pedra"),
  v("marcozero-casa", "lar", "Casa do Leopoldo", -8, 318 + H, 10, 1),
  // Fala Baixa: porta forrada de lã, pra não bater
  v("fala-estalagem", "estalagem", "Estalagem do Cochicho", 172, -124 + H, 12),
  v("fala-ervanario", "ervanario", "Sementes da Jacira", 216, -128 + H, 10),
  // Maré Baixa, nas Salinas Mortas (data/salinas.ts): o porto que nunca fechou
  v("mare-estalagem", "estalagem", "Estalagem da Preamar", 271, 184 + S, 14),
  v("mare-botica", "mezinha", "Botica do Salustiano", 290, 184 + S, 10),
  v("mare-forja", "forja", "Forja da Leopoldina", 325, 184 + S, 12, 3, "pedra"),
  v("mare-deposito", "deposito", "Armazém da Alfândega", 343, 184 + S, 12),
  v("mare-mestre", "lar", "Capitania do Porto", 302, 219 + S, 12, 1),
  v("mare-canteiro", "canteiro", "Oficina de Velas", 273, 219 + S, 10),
  // Poço Doce: a vila de uma água só
  v("poco-estalagem", "estalagem", "Pouso da Caneca", -238, -47 + S, 12),
  v("poco-ervanario", "ervanario", "Horta da Iracema", -204, -20 + S, 10),
  // Trinta e Uma, na Subida do Passo (data/passo.ts): uma fogueira por carroça que não desceu
  v("trinta-estalagem", "estalagem", "Estalagem do Cobertor", 20, 291 + N, 14),
  v("trinta-botica", "mezinha", "Botica do Frio", 39, 291 + N, 10),
  v("trinta-forja", "forja", "Forja da Genoveva", 85, 291 + N, 12, 3, "pedra"),
  v("trinta-deposito", "deposito", "Armazém da Subida", 104, 291 + N, 12),
  v("trinta-mestre", "lar", "Casa da Conta", 32, 253 + N, 12, 1),
  v("trinta-canteiro", "canteiro", "Oficina de Trenó", 90, 253 + N, 10),
  // Última Brasa: a vila que não deixa apagar
  v("brasa-estalagem", "estalagem", "Pouso do Turno", -233, -125 + N, 12),
  v("brasa-ervanario", "ervanario", "Estufa da Eulália", -194, -125 + N, 10),
  // Sombra Grande, na Garganta (data/garganta.ts): a cidade debaixo do arco
  v("sombra-estalagem", "estalagem", "Casa de Chá da Fátima", -10, -293 + K, 14),
  v("sombra-botica", "mezinha", "Botica da Soraia", 9, -293 + K, 10),
  v("sombra-forja", "forja", "Forja do Faruk", 55, -293 + K, 12, 3, "pedra"),
  v("sombra-deposito", "deposito", "Armazém do Baltazar", 74, -293 + K, 12),
  v("sombra-mestre", "lar", "Casa do Relógio", 2, -331 + K, 12, 1),
  v("sombra-canteiro", "canteiro", "Oficina da Nadir", 60, -331 + K, 10),
  // Vau Seco: a balsa ficou, o rio não
  v("vau-estalagem", "estalagem", "Pouso do Vau", -245, 77 + K, 12),
  v("vau-ervanario", "ervanario", "Canteiro da Salomé", -206, 77 + K, 10),
];
// as casas de um mapa, pelo z do meio dele
export const casasDe = (cz: number) => CASAS.filter((q) => Math.abs(q.z - cz) <= FAIXA / 2);
export const frente = (c: Casa) => c.z + c.D / 2;
export const naPorta = (c: Casa, x: number, z: number) => Math.abs(x - c.porta) <= (c.vao - 1) / 2 && z === frente(c);
export const dentroDe = (c: Casa, x: number, z: number) => (Math.abs(x - c.x) < c.W / 2 && Math.abs(z - c.z) < c.D / 2) || naPorta(c, x, z);
// a casa em que este quadrado está (a soleira conta)
const CHAO = new Map<number, Casa>(), chave = (x: number, z: number) => (z + 16384) * 65536 + x + 32768; // chave numérica: isto é perguntado milhões de vezes ao montar um mapa
for (const q of CASAS) for (let x = q.x - q.W / 2; x <= q.x + q.W / 2; x++) for (let z = q.z - q.D / 2; z <= frente(q); z++) if (dentroDe(q, x, z)) CHAO.set(chave(x, z), q);
export const casaEm = (x: number, z: number): Casa | null => CHAO.get(chave(x, z)) ?? null;
// a planta de cima tem chão aqui?
export const chaoDeCima = (c: Casa, x: number, z: number) => c.cima?.planta[z - (c.z - c.D / 2 + 1)]?.[x - (c.x - c.W / 2 + 1)] === "#";
// lugar na escada: 0 é o pé, 1 em diante os degraus, o último o patamar; -1 fora dela
const naEscada = (c: Casa, x: number, z: number) => c.cima?.escada.findIndex((q) => q[0] === x && q[1] === z) ?? -1;
export const degrau = (c: Casa, x: number, z: number) => { const k = naEscada(c, x, z); return k > 0 && k < c.cima!.escada.length - 1 ? k : 0; };
// na escada só se anda pra cima e pra baixo: nada de entrar nela pelo lado
export function passa(andar: Andar, ax: number, az: number, bx: number, bz: number): boolean {
  const c = casaEm(ax, az);
  if (!c?.cima) return true;
  const i = naEscada(c, ax, az), j = naEscada(c, bx, bz), n = c.cima.escada.length - 1, d = (k: number) => k > 0 && k < n;
  if (!d(i) && !d(j)) return true;
  if (i < 0 || j < 0 || Math.abs(i - j) !== 1) return false;
  // o patamar só existe em cima, e o pé só existe embaixo
  return andar ? i !== 0 && j !== 0 : i !== n && j !== n;
}
// em que andar fica quem pisa neste degrau (o último já é em cima, o primeiro já é embaixo)
export function andarDe(c: Casa, x: number, z: number, atual: Andar): Andar {
  if (!c.cima) return 0;
  const k = degrau(c, x, z);
  return !k ? atual : k === c.cima.escada.length - 2 ? 1 : k === 1 ? 0 : atual;
}
// altura do pé de quem está em (x, z), contínua: sobe com a escada
export function alturaEm(c: Casa, x: number, z: number, andar: Andar): number {
  if (!c.cima) return 0;
  const e = c.cima.escada, n = e.length - 2, [px, pz] = e[0];
  if (Math.abs(x - px) < 0.6) { const t = (pz - z - 0.5) / n; if (t > 0 && t < 1) return t * PE_DIREITO; }
  return andar * PE_DIREITO;
}
