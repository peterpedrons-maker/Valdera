import type { Fx, MonsterTpl, Move, Traits } from "./monsters";

// Todos os monstros dos mapas (BESTIARIO.md) em dados: corpo, nível, tipo de atributo e jeito de lutar.
// Números finos saem do tipo (`ARCH`); aqui fica só o que torna cada um diferente. O desenho está em
// src/game/bichos e src/game/pessoas; quem executa golpes e manias é src/sim/bicho.ts.

type Num = Pick<MonsterTpl, "behavior" | "hp" | "atk" | "def" | "acc" | "eva" | "speed" | "aggro" | "attackCd" | "windup" | "power" | "radius">;
const n = (behavior: Num["behavior"], hp: number, atk: number, def: number, acc: number, eva: number, speed: number, cd: [number, number], windup: number, power: number, radius = 0.45): Num => ({ behavior, hp, atk, def, acc, eva, speed, aggro: 6, attackCd: cd, windup, power, radius });
const ARCH = {
  enxame: n("pack", 0.55, 0.75, 0.6, 1.05, 1.5, 3.6, [1.2, 2.1], 0.32, 0.9, 0.35),
  bando: n("pack", 0.8, 0.9, 0.75, 1.05, 1.35, 3.5, [1.4, 2.3], 0.42, 1),
  agil: n("charger", 0.8, 1, 0.75, 1.1, 1.6, 3.6, [1.3, 2.2], 0.38, 1.05),
  comum: n("charger", 1.05, 1, 1, 1, 1, 2.8, [1.6, 2.6], 0.5, 1.15),
  forte: n("brute", 1.45, 1.2, 1.2, 1, 0.75, 2.4, [1.9, 2.9], 0.6, 1.3, 0.55),
  gigante: n("brute", 2.2, 1.4, 1.3, 0.95, 0.5, 2, [2.3, 3.4], 0.75, 1.5, 0.8),
  pedra: n("brute", 1.7, 1.2, 1.9, 0.95, 0.4, 1.7, [2.2, 3.2], 0.7, 1.4, 0.7),
  longe: n("charger", 0.8, 0.95, 0.8, 1.05, 1.05, 2.6, [1.8, 2.8], 0.55, 1),
  mago: n("charger", 0.8, 1.1, 0.65, 1.15, 0.95, 2.4, [2, 3], 0.6, 1.05),
  planta: n("charger", 1.3, 1.1, 1, 1.1, 0.3, 0, [1.6, 2.4], 0.45, 1.2, 0.55),
};
type Arch = keyof typeof ARCH;
type Row = [id: string, name: string, arch: Arch, how: string, moves: Move[], t?: Traits, more?: Partial<MonsterTpl>];
const LONG: [number, number] = [8, 12], MID: [number, number] = [6, 9], OFT: [number, number] = [4, 6.5];

// golpes que se repetem com números diferentes
const corre = (p = 1.6, r = 5, o: Partial<Move> = {}): Move => ({ s: "linha", r, w: 0.85, p, every: LONG, go: "corre", ...o });
const pula = (p = 1.3, r = 3, o: Partial<Move> = {}): Move => ({ s: "alvo", r, w: 0.6, p, every: LONG, go: "pula", ...o });
const area = (p = 1.6, r = 5, o: Partial<Move> = {}): Move => ({ s: "area", r, w: 1.1, p, every: LONG, ...o });
const alvo = (p = 0.6, r = 5, o: Partial<Move> = {}): Move => ({ s: "alvo", r, w: 0.75, p, every: LONG, ...o });
const linha = (p = 1.5, r = 6, o: Partial<Move> = {}): Move => ({ s: "linha", r, w: 0.9, p, every: MID, ...o });
const leque = (p = 1.5, o: Partial<Move> = {}): Move => ({ s: "leque", w: 0.95, p, every: LONG, ...o });
const arco = (p = 1.6, o: Partial<Move> = {}): Move => ({ s: "arco", w: 0.8, p, every: MID, ...o });
const volta = (p = 1.5, r = 1, o: Partial<Move> = {}): Move => ({ s: "volta", r, w: 0.9, p, every: MID, ...o });
const ven = (p: number, s = 6): Fx["dot"] => ["veneno", p, s], sangue = (p: number, s = 5): Fx["dot"] => ["sangue", p, s], fogo = (p: number, s = 4): Fx["dot"] => ["fogo", p, s];

interface Mapa { nome: string; nv: [number, number]; l: Row[]; raros: [string, string, string, Partial<MonsterTpl> & { m?: Move; tr?: Traits }][] }
export const MAPAS: Mapa[] = [
  { nome: "Vale do Trigal", nv: [1, 15], l: [
    ["raposa", "Raposa Ladra", "agil", "Rouba ouro e foge", [pula(0.8, 3, { every: MID, fx: { steal: "ouro" } })], { flee: true }, { levels: [2, 11] }],
    ["vespa-trigal", "Vespa do Trigal", "enxame", "Enxame rápido", [], {}, { levels: [1, 9], bite: { p: 0.12, dot: ven(0.5, 4) } }],
    ["gralha", "Gralha do Restolho", "enxame", "Aos pares; bica e sobe", [pula(0.9, 3, { every: MID, name: "Bicada", c: "#d8d0c0" })], {}, { levels: [3, 5], body: "corvo", scale: 0.82, tint: "#c8b8a8" }],
    ["espinheiro", "Espinheiro", "planta", "Não anda; prende quem passa", [alvo(0.6, 3, { every: MID, fx: { root: 1.6 }, name: "Raiz" })], { still: true, range: 4, shot: "#8ab04a", seta: true }, { levels: [6, 11] }],
  ], raros: [["orelha-cortada", "Orelha-Cortada", "lobo", { levels: [12, 12], tint: "#c8b8b0", m: volta(1.2, 1, { fx: { dot: sangue(0.8) } }) }], ["roi-corda", "Rói-Corda", "ratazana", { levels: [5, 5], tint: "#d8c0a8", m: pula(1.3, 4, { fx: { dot: sangue(0.5) } }) }], ["presa-de-ferro", "Presa de Ferro", "javali", { levels: [11, 11], tint: "#8a94a8", m: volta(1.4, 1, { fx: { push: 2 } }) }]] },
  { nome: "Estrada Velha", nv: [12, 20], l: [
    ["cao-selvagem", "Cão Selvagem", "bando", "Em bando; morde e recua", [], {}, { retreat: true }],
    ["bandido", "Bandido", "comum", "Golpe duplo", [arco(1.4)], { combo: 2 }],
    ["besteiro-bandido", "Besteiro Bandido", "longe", "De longe; foge de perto", [linha(1.5, 6)], { range: 5, shot: "#d8c8a0", seta: true, kite: true }],
    ["batedor-bandido", "Batedor Bandido", "agil", "Joga areia: você erra mais", [leque(0.5, { w: 0.6, fx: { blind: 4 }, name: "Areia nos olhos", c: "#e0c890" })]],
    ["mula", "Mula Endoidada", "forte", "Coice que empurra", [arco(1.4, { fx: { push: 3 }, name: "Coice" })]],
    ["gaviao-estrada", "Gavião da Estrada", "agil", "Mergulha em linha", [corre(1.4, 6, { w: 0.7 })]],
  ], raros: [["ze-tres-dedos", "Zé Três-Dedos", "bandido", { tint: "#ffd890", m: leque(0.6, { fx: { blind: 4, steal: "ouro" }, name: "A sua bolsa" }) }], ["mula-sem-dono", "Mula-Sem-Dono", "mula", { tint: "#8a7a9a", m: corre(1.7, 6) }]] },
  { nome: "Morro dos Ogros", nv: [16, 26], l: [
    ["bode", "Bode Montês", "comum", "Cabeçada que atordoa", [corre(1.3, 4, { fx: { stun: 1 }, name: "Cabeçada" })]],
    ["ogro", "Ogro", "gigante", "Pancada em área", [arco(1.7, { r: 2, w: 1.1, name: "Porretada" })]],
    ["ogro-atirador", "Ogro Atirador", "gigante", "Pedra de longe, com aviso", [area(1.5, 6, { w: 1.3, every: MID, name: "Pedra" })], {}, { hp: 1.7 }],
    ["ogro-filhote", "Filhote de Ogro", "comum", "Chama os grandes quando apanha", [], { alarm: true }],
    ["texugo", "Texugo Bravo", "comum", "Enterra e sai do outro lado", [alvo(1.5, 5, { go: "cava", w: 1.1, name: "Sumiu na terra" })]],
    ["rocha-rolante", "Rocha Rolante", "pedra", "Desce o morro em linha reta", [corre(1.8, 7, { w: 1, every: OFT, fx: { push: 1 } })], {}, { hp: 1.1, speed: 1.2 }],
  ], raros: [["panela-funda", "Panela-Funda", "ogro", { tint: "#ffb890", m: area(1.6, 5, { pool: ["fogo", 5], name: "Sopa quente" }) }], ["chifre-torto", "Chifre-Torto", "bode", { tint: "#b8a8c8", m: volta(1.4, 1, { fx: { push: 2 } }) }]] },
  { nome: "Baixada dos Corvos", nv: [20, 28], l: [
    ["corvo", "Corvo Gigante", "enxame", "Em bando; cega por um instante", [pula(1, 4, { fx: { blind: 2.5 } })]],
    ["aldeao-corrompido", "Aldeão Corrompido", "comum", "Lento; agarra", [alvo(0.8, 1, { w: 0.7, every: MID, fx: { root: 2 }, name: "Agarrão" })], {}, { speed: 1.5, undead: true, hp: 1.3 }],
    ["espantalho", "Espantalho Vivo", "forte", "Parado até você chegar perto", [volta(1.5)], { calm: 2 }],
    ["coveiro-corrompido", "Coveiro Corrompido", "forte", "Pá em meia-lua", [arco(1.7, { every: OFT })], {}, { undead: true }],
    ["cao-morto", "Cão de Curral Morto", "agil", "Rápido; sangra", [pula(1.1, 3, { fx: { dot: sangue(1) } })], {}, { undead: true, bite: { p: 0.2, dot: sangue(0.6) } }],
    ["abobora", "Abóbora Brava", "comum", "Explode ao morrer", [pula(1.2, 2)], { boom: { p: 1.6, w: 1 } }, { speed: 2.4 }],
  ], raros: [["noiva-do-poco", "A Noiva do Poço", "carpideira", { tint: "#f0f4ff", undead: true, m: area(1.4, 5, { fx: { slow: 3 }, name: "Água do poço", c: "#6aa8d8" }) }], ["penas-negras", "Penas-Negras", "corvo", { tint: "#6a5a8a", m: volta(1.3, 2, { fx: { blind: 4 }, name: "Revoada" }) }]] },
  { nome: "Mata do Breu", nv: [25, 33], l: [
    ["lobo-negro", "Lobo Negro", "bando", "Em bando; ataca pelas costas", [pula(1.3)], { back: 1.6 }],
    ["aranha-gigante", "Aranha Gigante", "comum", "Teia que prende", [alvo(0.5, 5, { fx: { root: 2 }, name: "Teia", c: "#f4f0ff" })]],
    ["viuva-cinza", "Viúva-Cinza", "agil", "Veneno forte", [pula(0.8, 3, { fx: { dot: ven(2.4, 8) } })], {}, { bite: { p: 0.25, dot: ven(1.2) } }],
    ["morcego-tronco", "Morcego de Tronco", "enxame", "Suga vida", [], {}, { retreat: true, speed: 3, bite: { p: 0.6, leech: 1 } }],
    ["cogumelo", "Cogumelo Andante", "comum", "Nuvem de esporo no chão", [volta(0.6, 1, { pool: ["veneno", 6], name: "Esporos", c: "#a8d84a" })], {}, { speed: 1.8 }],
    ["lenhador-perdido", "Lenhador Perdido", "forte", "Machado pesado, com aviso", [arco(2.2, { w: 1.2, name: "Derrubada" })]],
    ["cervo", "Cervo Corrompido", "forte", "Galhada em leque", [leque(1.6, { name: "Galhada" })]],
    ["urso-negro", "Urso Negro", "gigante", "Fúria com pouca vida", [arco(1.7)], { rage: [0.4, 1.4] }],
  ], raros: [["oito-olhos", "Oito-Olhos", "viuva-cinza", { tint: "#d86a6a", m: area(0.6, 5, { fx: { root: 2 }, pool: ["veneno", 5], name: "Ninho" }) }], ["lenhador-sem-sombra", "O Lenhador sem Sombra", "lenhador-perdido", { tint: "#8a90b8", m: { s: "cruz", r: 4, w: 1.1, p: 1.9, every: MID, name: "Quatro toras" } }]] },
  { nome: "Brejo Fundo", nv: [28, 36], l: [
    ["sapo-boi", "Sapo-Boi", "forte", "Puxa com a língua", [linha(0.7, 5, { w: 0.7, fx: { pull: true }, name: "Língua", c: "#ff8aa0" })]],
    ["sanguessuga", "Sanguessuga", "comum", "Gruda e rouba vida", [alvo(1, 1, { w: 0.6, every: MID, fx: { root: 1.2, leech: 2 } })], {}, { speed: 1.9, bite: { p: 0.7, leech: 0.8 } }],
    ["lagarto-brejo", "Lagarto do Brejo", "forte", "Rabada pra trás", [volta(1.5, 1, { fx: { push: 2 }, name: "Rabada" })]],
    ["mosquito", "Mosquito Gigante", "enxame", "Enxame; febre", [], {}, { bite: { p: 0.15, weak: 4, dot: ["febre", 0.6, 6] } }],
    ["afogado-brejo", "Afogado do Brejo", "comum", "Sai da água de surpresa", [alvo(1.1, 1, { w: 0.7, fx: { root: 1.5 }, name: "Agarrão" })], { hide: 1.8, calm: 2 }, { undead: true }],
    ["catador-brejo", "Catador do Brejo", "comum", "Rede que prende", [area(0.4, 4, { w: 0.9, fx: { root: 1.8 }, name: "Rede", c: "#d8c8a0" })]],
  ], raros: [["dona-lama", "Dona Lama", "sanguessuga", { tint: "#8a6a4a", m: area(1.2, 5, { pool: ["gelo", 5], fx: { slow: 3 }, name: "Lamaçal", c: "#7a5a3a" }) }], ["papo-verde", "Papo-Verde", "sapo-boi", { tint: "#a8ff8a", m: volta(1.6, 2, { w: 1.1, name: "Pulo do sapo" }) }]] },
  { nome: "Campos de Altamonte", nv: [30, 38], l: [
    ["desertor", "Desertor", "bando", "Em dupla; um defende o outro", [arco(1.3, { fx: { push: 1 }, name: "Escudada" })], { wall: 30 }, { def: 1.15, eva: 0.9, speed: 2.8 }],
    ["cavaleiro-desertor", "Cavaleiro Desertor", "forte", "Carga em linha longa", [corre(1.9, 7, { w: 1 })], {}, { def: 1.5 }],
    ["mastim", "Mastim de Guerra", "agil", "Segura e não solta", [pula(1.2, 3, { fx: { root: 2, dot: sangue(0.8) } })]],
    ["arqueiro-desertor", "Arqueiro Desertor", "longe", "Chuva de flecha em área", [area(1.4, 6, { every: MID, name: "Chuva de flechas" })], { range: 5, shot: "#c8a878", seta: true }],
    ["touro", "Touro Bravo", "forte", "Arrancada que vira na parede", [corre(1.8, 7, { every: OFT })]],
    ["falcao-caca", "Falcão de Caça", "agil", "Marca você pros outros", [pula(0.9, 5, { every: MID, fx: { expose: 6 }, name: "Marcado" })]],
  ], raros: [["sir-ulrico", "Sir Ulrico, o Traidor", "cavaleiro-desertor", { tint: "#ffa0a0", m: { s: "x", r: 3, w: 1, p: 1.7, every: MID, name: "Golpe do traidor" } }], ["chifre-de-prata", "Chifre-de-Prata", "touro", { tint: "#d8e4f0", m: volta(1.6, 2, { w: 1.1 }) }]] },
  { nome: "Minas de Ferrovale", nv: [40, 48], l: [
    ["goblin", "Goblin de Turno", "comum", "Picareta que quebra a defesa", [arco(1.5, { fx: { expose: 5 }, name: "Quebra-pedra" })], {}, { speed: 3, hp: 0.92 }],
    ["goblin-estopim", "Goblin do Estopim", "longe", "Bomba de pavio comprido", [area(1.7, 6, { w: 1.45, every: MID, name: "Pavio aceso", c: "#ffb040" })], { range: 5, shot: "#4a4450", seta: true }, { hp: 0.95 }],
    ["goblin-feitor", "Goblin Feitor", "forte", "O apito apressa os outros", [volta(1, 2, { w: 1, every: MID, fx: { slow: 2 }, name: "Atrasado!", c: "#ffe08a" })], { war: 22 }],
    ["escoriano", "Filhote de Escória", "forte", "Enche o peito e sopra brasa", [leque(1.6, { w: 1.1, every: MID, pool: ["fogo", 3], fx: { dot: fogo(0.9) }, name: "Sopro", c: "#ff8a2a" })], {}, { speed: 2.6 }],
    ["morcego-cego", "Morcego Cego", "enxame", "Grito que atordoa", [volta(0.6, 2, { w: 1, every: LONG, fx: { stun: 1 }, name: "Grito", c: "#c8b8ff" })], {}, { retreat: true, speed: 3 }],
    ["golem-ferro", "Golem de Ferro", "pedra", "Defesa alta, lento", [arco(1.8, { w: 1.1 })], {}, { def: 2.3, speed: 1.4 }],
    ["toupeira", "Toupeira de Rocha", "forte", "Surge embaixo de você", [area(1.6, 6, { go: "cava", w: 1.2, every: MID, name: "Cavou" })]],
    ["carrinho", "Carrinho Desgovernado", "comum", "Corre em linha reta e não para", [corre(1.8, 8, { every: [2.5, 4], w: 0.8 })], { still: true }, { def: 1.5, eva: 0.6 }],
    ["lampiao", "Lampião Vivo", "agil", "Queima quem encosta", [area(1, 4, { pool: ["fogo", 5], name: "Óleo aceso" })], {}, { bite: { p: 0.35, dot: fogo(0.8) } }],
  ], raros: [["vagoneiro", "O Vagoneiro", "carrinho", { tint: "#ffb060", m: { s: "cruz", r: 5, w: 1, p: 1.6, every: MID } }], ["veio-vivo", "Veio-Vivo", "golem-ferro", { tint: "#ffe08a", m: { s: "tabuleiro", w: 1.3, p: 1.5, every: LONG, name: "O veio se abre" } }]] },
  { nome: "Floresta Funda", nv: [32, 40], l: [
    ["galhudo", "Galhudo", "comum", "Árvore magra que levantou seca; a galhada abre em leque", [leque(1.55, { every: MID, name: "Galhada", c: "#e8c890" })], {}, { hp: 1.05, speed: 2.7 }],
    ["lodo-musgo", "Lodo de Musgo", "comum", "Encostado em árvore, a ferida fecha", [volta(1.1, 1, { w: 0.85, fx: { slow: 2.5 }, name: "Abraço molhado", c: "#a8d86a" })], { moss: 0.05 }, { speed: 1.9, hp: 1.2, atk: 0.9 }],
    ["vigia-pedra", "Vigia de Pedra", "pedra", "Marco com olho: quem ela encara fica lento", [alvo(0.7, 7, { w: 0.95, every: MID, fx: { slow: 4 }, name: "Encarada", c: "#ffd84a" }), linha(1.25, 7, { w: 1, every: LONG, name: "Olhar reto", c: "#ffe89a" })], { range: 4, shot: "#ffd84a" }, { hp: 1, atk: 0.95, def: 1.5, speed: 2 }],
    ["sombra-mato", "Sombra do Mato", "agil", "A árvore foi embora e a sombra ficou: só os olhos aparecem", [pula(1.35, 4, { every: MID, name: "Escureceu", c: "#b89aff" })], { hide: 2 }, { speed: 3.4 }],
    ["troll-raiz", "Troll da Raiz", "gigante", "Com pouca vida, fica muito pior", [arco(1.7, { r: 2, w: 1.05, fx: { push: 1 }, name: "Patada" }), area(1.35, 5, { w: 1.15, name: "Torrão", c: "#c8a06a" })], { rage: [0.4, 1.3] }, { hp: 1.8, atk: 1.15 }],
    ["tronco-vivo", "Tronco Vivo", "gigante", "Raiz que prende em volta", [volta(1, 2, { w: 1.1, fx: { root: 2 }, name: "Raízes", c: "#b8e07a" })], {}, { speed: 1.4, hp: 1.9, atk: 1.2 }],
  ], raros: [["musgo-velho", "Musgo-Velho", "lodo-musgo", { tint: "#c8ff9a", m: volta(1, 2, { fx: { root: 1.6 }, name: "Tapete" }) }], ["dama-da-raiz", "A Dama da Raiz", "tronco-vivo", { tint: "#ffc0e0", m: { s: "cruz", r: 5, w: 1.1, p: 1.5, every: MID, fx: { root: 1.5 }, name: "Raiz funda" } }]] },
  { nome: "Salinas Mortas", nv: [36, 44], l: [
    ["encrostado", "Encrostado", "comum", "Marinheiro que o sal guardou; joga sal e você não se cura", [leque(0.9, { w: 0.85, every: MID, fx: { noheal: 5 }, name: "Sal na ferida", c: "#f4eeea" })], {}, { hp: 1.05, speed: 2.5 }],
    ["ferrao-sal", "Ferrão de Sal", "comum", "O braço é a lança: estocada comprida, em linha, com veneno", [linha(1.25, 5, { w: 0.8, fx: { dot: ven(1.6) }, name: "Ferroada", c: "#ff8ab0" })], {}, { def: 1.15, speed: 2.8, hp: 0.92, atk: 0.82 }],
    ["diabrete-seco", "Diabrete Seco", "enxame", "Em bando; morde mais forte quem já está ferido", [pula(0.95, 3, { every: MID, name: "Bote seco", c: "#ffc890" })], { hungry: 1.35 }, { speed: 3.6 }],
    ["viuva-cais", "Viúva do Cais", "agil", "Fareja ferida: vem de longe atrás de quem está com pouca vida", [corre(1.3, 5, { w: 0.8, every: MID, fx: { slow: 2 }, name: "Véu", c: "#c8e8ff" })], { scent: true, hungry: 1.2 }, { atk: 0.95, speed: 3.1, undead: true }],
    ["golem-sal", "Golem de Sal", "pedra", "Quebra em dois ao morrer", [arco(1.65, { r: 2, w: 1.05, fx: { push: 1 }, name: "Braçada" })], { split: ["golem-sal-menor", 2] }, { speed: 1.8, hp: 1.3, atk: 1 }],
    ["olho-vidro", "Olho de Vidro", "longe", "Boia de rede com um olho dentro; o reflexo cega", [linha(1.35, 7, { w: 1, every: MID, name: "Raio de vidro", c: "#a8fff0" }), volta(0.5, 3, { w: 1, every: LONG, fx: { blind: 3 }, name: "Reflexo", c: "#e8fff8" })], { range: 5, shot: "#8af0e0" }, { speed: 2.4, atk: 0.85 }],
  ], raros: [["capitao-vela", "O Capitão da Vela", "encrostado", { tint: "#ffe0a8", undead: true, m: arco(1.7, { r: 3, w: 1, fx: { push: 2 }, name: "Virar de bordo" }) }], ["riso-seco", "Riso-Seco", "diabrete-seco", { tint: "#ff9a7a", hp: 6, atk: 1.25, scale: 1.6, m: volta(0.6, 2, { w: 1, fx: { confuse: 2.5 }, name: "Gargalhada" }) }]] },
  { nome: "Subida do Passo", nv: [40, 48], l: [
    ["goblin-neve", "Goblin da Neve", "comum", "Joga o machado em linha; de perto se atrapalha", [linha(1.35, 6, { w: 0.85, every: MID, name: "Machado!", c: "#cfe6f4", v: "voa:machadinha" })], {}, { hp: 1, speed: 2.9 }],
    ["ogro-serra", "Ogro da Serra", "forte", "Abaixa a testa de pedra e vem: joga longe quem ficar na frente", [corre(1.45, 5, { w: 1.05, fx: { push: 4 }, name: "Cabeçada", c: "#e8d8b0" })], {}, { hp: 1.15, speed: 2.3 }],
    ["garra-branca", "Garra-Branca", "agil", "Demônio da neve: dois botes seguidos", [pula(1.15, 4, { every: OFT, w: 0.75, name: "Bote", c: "#bfe8ff" }), pula(1.15, 4, { every: OFT, w: 0.45, name: "Outro bote", c: "#bfe8ff" })], {}, { speed: 3.3 }],
    ["gargula-passo", "Gárgula do Passo", "agil", "Sobe e cai em cima; a sombra chega primeiro", [pula(1.55, 6, { w: 0.9, every: MID, name: "Mergulho", c: "#d8dce8" })], {}, { speed: 2.9, def: 1.2, atk: 1 }],
    ["sineiro-gelo", "Sineiro de Gelo", "longe", "Apanhou, toca: quem está perto vem ajudar", [volta(1.05, 2, { w: 1.05, every: MID, fx: { slow: 3 }, name: "Badalada", c: "#a8ecff" })], { alarm: true, range: 4, shot: "#a8ecff" }, { hp: 1.05, speed: 2.2, undead: true }],
    ["bloco-vivo", "Bloco Vivo", "pedra", "Pula e desmonta em cima de você", [area(1.75, 3, { go: "pula", w: 1.2, name: "Desabamento", c: "#d8e4f0" })], {}, { hp: 1.25, speed: 1.9 }],
  ], raros: [["barba-de-gelo", "Barba-de-Gelo", "ogro-serra", { tint: "#c0e4ff", hp: 6, m: volta(1.5, 2, { fx: { slow: 4 }, name: "Suspiro" }) }], ["velha-do-passo", "A Velha do Passo", "sacerdote-musgo", { tint: "#d0d8e8", tr: { range: 5, shot: "#c0e4ff" }, m: area(1.5, 6, { pool: ["gelo", 6], name: "Nevasca" }) }]] },
  { nome: "Garganta dos Saqueadores", nv: [42, 50], l: [
    ["saqueador", "Saqueador", "comum", "Cimitarra em giro", [volta(1.2, 1, { every: MID, w: 0.75, name: "Giro", c: "#ffd8a0" })], {}, { speed: 3, atk: 0.86, hp: 0.92 }],
    ["lanceiro-saqueador", "Lanceiro Saqueador", "comum", "Alcança 2 quadrados e estoca em linha", [linha(1.35, 4, { w: 0.8, every: MID, name: "Estocada", c: "#ffe0b0" })], { range: 2 }, { atk: 0.88 }],
    ["serpe-areia", "Serpe de Areia", "agil", "Abre a gola e dá o bote; o veneno soma", [pula(1.1, 4, { w: 0.75, every: OFT, name: "Bote", c: "#c8e85a", fx: { dot: ven(0.8, 6) } })], {}, { atk: 0.88, bite: { p: 0.3, dot: ven(0.5, 6) } }],
    ["atirador-funda", "Atirador de Funda", "longe", "Atordoa de longe", [alvo(1, 6, { w: 0.95, every: MID, fx: { stun: 0.9 }, name: "Pedrada", c: "#e8c8a0" })], { range: 5, shot: "#a8a098", seta: true, kite: true }],
    ["besta-carga", "Besta de Carga", "gigante", "Corre reto, sem fazer curva, e leva quem está na frente", [corre(1.5, 8, { w: 1, every: MID, fx: { push: 2 }, name: "Atropelo", c: "#e8b890" })], {}, { speed: 2.4, hp: 0.82, atk: 0.86 }],
    ["curandeira", "Curandeira Saqueadora", "mago", "Cura os outros: mate primeiro", [], { range: 4, shot: "#8affc8", heal: 0.14, kite: true }],
  ], raros: [["dente-de-ouro", "Dente-de-Ouro", "saqueador", { tint: "#ffe08a", m: pula(1.5, 5, { fx: { steal: "ouro" } }) }], ["serpe-do-poco", "A Serpe do Poço", "serpe-areia", { body: "serpe-do-poco", hp: 6, m: area(1.2, 6, { pool: ["veneno", 6], name: "Água parada" }) }]] },
  { nome: "Praia Cinza", nv: [38, 46], l: [
    ["caranguejo", "Caranguejo-Rocha", "forte", "Fecha e fica quase imune", [arco(1.5)], { guard: [6, 3, 85] }, { def: 1.5 }],
    ["foca", "Foca-Leopardo", "comum", "Desliza e atropela", [corre(1.5, 6)]],
    ["naufrago-louco", "Náufrago Louco", "agil", "Ataca sem ritmo", [arco(1.6, { w: 0.5, every: [2, 11] })], {}, { attackCd: [0.5, 3.6] }],
    ["gaivota", "Gaivota Ladra", "agil", "Rouba poção", [pula(0.7, 5, { every: MID, fx: { steal: "poção" } })], { flee: true }],
    ["agua-viva", "Água-Viva da Areia", "comum", "Choque em volta", [volta(1.4, 1, { w: 0.8, every: OFT, fx: { stun: 0.7 }, name: "Choque", c: "#8ae0ff" })], {}, { speed: 1.2 }],
    ["estrela-espinho", "Estrela-Espinho", "planta", "Espinhos em cruz", [{ s: "cruz", r: 4, w: 0.9, p: 1.5, every: OFT }], {}, { speed: 0.9 }],
  ], raros: [["pinca-de-coral", "Pinça-de-Coral", "caranguejo", { tint: "#ff9aa0", m: alvo(1.2, 1, { fx: { root: 2 } }) }], ["ultimo-naufrago", "O Último Náufrago", "naufrago-louco", { tint: "#ffd8a0", m: { s: "x", r: 3, w: 0.7, p: 1.5, every: MID } }]] },
  { nome: "Porto Quebrado", nv: [44, 52], l: [
    ["pirata", "Pirata", "comum", "Corte duplo", [arco(1.5)], { combo: 2 }],
    ["atirador-pirata", "Atirador Pirata", "longe", "Tiro em linha, com aviso", [linha(2, 7, { w: 1.1, c: "#ffd070" })], { range: 5, shot: "#ffd070", seta: true, kite: true }],
    ["papagaio", "Papagaio de Briga", "agil", "Repete a última habilidade contra você", [], { copy: "habilidade" }],
    ["grumete-bombeiro", "Grumete Bombeiro", "longe", "Bomba no chão", [area(1.8, 6, { w: 1.4, every: OFT, name: "Bomba!", c: "#ff8a3a" })], { range: 4, shot: "#5a5a64", seta: true, kite: true }],
    ["rato", "Rato de Porão", "enxame", "Enxame", [], {}, { hp: 0.45 }],
    ["brutamontes", "Brutamontes do Cais", "gigante", "Barril em área", [area(1.7, 5, { w: 1.2, fx: { slow: 3 }, name: "Barril" })]],
  ], raros: [["perna-de-ferro", "Perna-de-Ferro", "pirata", { tint: "#a8b0c0", m: volta(1.6, 1, { fx: { push: 2 } }) }], ["contramestra", "A Contramestra", "batedor-bandido", { tint: "#ffb0b0", m: linha(1.7, 6) }]] },
  { nome: "Cemitério de Navios", nv: [50, 58], l: [
    ["marujo-afogado", "Marujo Afogado", "bando", "Agarra em grupo", [alvo(0.8, 1, { w: 0.7, every: MID, fx: { root: 1.8 }, name: "Agarrão" })], {}, { undead: true, speed: 2.4, eva: 0.8, hp: 1 }],
    ["serpente-mare", "Serpente da Maré", "forte", "Jato em linha", [linha(1.6, 6, { fx: { push: 2 }, name: "Jato", c: "#6ac8f0" })]],
    ["polvo", "Polvo da Proa", "gigante", "Prende com 4 tentáculos", [{ s: "x", r: 3, w: 1, p: 1.1, every: MID, fx: { root: 2 }, name: "Tentáculos" }], {}, { speed: 1.3 }],
    ["ancora", "Âncora Viva", "pedra", "Puxa e esmaga", [linha(0.7, 5, { w: 0.8, fx: { pull: true }, name: "Corrente" }), arco(2, { w: 1.1 })]],
    ["canhoneiro-fantasma", "Canhoneiro Fantasma", "longe", "Tiro em área, longe", [area(1.9, 8, { w: 1.4, every: MID, name: "Fogo!", c: "#8ad0ff" })], { range: 6, shot: "#8ad0ff" }, { undead: true }],
    ["peixe-lanterna", "Peixe-Lanterna", "comum", "Atrai e morde", [alvo(0.4, 6, { w: 1, fx: { pull: true }, name: "Luz funda", c: "#aaff8a" }), arco(1.7, { w: 0.6 })]],
  ], raros: [["sete-mastros", "Sete-Mastros", "polvo", { tint: "#c88ad8", m: volta(1.6, 2, { w: 1.1 }) }], ["sereia-muda", "A Sereia Muda", "carpideira", { tint: "#8ae8d8", m: volta(0.8, 3, { w: 1.2, fx: { confuse: 4 }, name: "Canto sem voz" }) }]] },
  { nome: "Costa Gelada", nv: [46, 54], l: [
    ["lobo-branco", "Lobo Branco", "bando", "Em bando; congela o passo", [pula(1.2, 3, { fx: { slow: 3 } })], {}, { bite: { p: 0.2, slow: 2 } }],
    ["morsa", "Morsa", "gigante", "Presas em cone", [leque(1.7)], {}, { speed: 1.5 }],
    ["cacador-gelo", "Caçador de Gelo", "comum", "Arpão que puxa", [linha(1.1, 6, { w: 0.8, fx: { pull: true }, name: "Arpão" })], { range: 2 }],
    ["pinguim", "Pinguim-Rei", "bando", "Em fila; escorrega em linha", [corre(1.3, 6, { w: 0.7, every: MID })], {}, { speed: 2.2 }],
    ["vulto-nevasca", "Vulto da Nevasca", "agil", "Some na neve", [alvo(1.5, 6, { go: "some", w: 0.8, every: MID, fx: { slow: 2 } })], { hide: 1.6 }, { undead: true }],
    ["gelo-vivo", "Gelo Vivo", "comum", "Estilhaça ao morrer", [linha(1.2, 5, { c: "#b8ecff" })], { boom: { p: 1.4, w: 0.9, fx: { slow: 4 } } }, { def: 1.4 }],
  ], raros: [["bigode-branco", "Bigode-Branco", "morsa", { tint: "#ffffff", m: volta(1.7, 2, { w: 1.2 }) }], ["arpoador", "O Arpoador", "cacador-gelo", { tint: "#8ab0ff", m: { s: "cruz", r: 5, w: 1, p: 1.5, every: MID } }]] },
  { nome: "Vale dos Trolls", nv: [52, 60], l: [
    ["troll-gelo", "Troll do Gelo", "gigante", "Recupera vida: não pare", [arco(1.7, { r: 2 })], { regen: 0.012 }],
    ["troll-arremessador", "Troll Arremessador", "gigante", "Bola de neve em área", [area(1.5, 7, { every: MID, fx: { slow: 3 }, name: "Bola de neve", c: "#e8f6ff" })], {}, { hp: 1.8 }],
    ["mamute", "Mamute Jovem", "gigante", "Pisão em volta", [volta(1.6, 2, { w: 1.1, fx: { stun: 0.7 }, name: "Pisão" })], {}, { hp: 2.6 }],
    ["xama-troll", "Xamã Troll", "mago", "Fortalece os outros", [area(1.3, 5, { c: "#c08aff" })], { range: 5, shot: "#c08aff", war: 35 }, { hp: 1.3 }],
    ["lobo-montado", "Lobo Montado", "agil", "O cavaleiro continua a pé", [corre(1.5, 5)], { split: ["cavaleiro-a-pe", 1] }, { hp: 1.1 }],
    ["doninha", "Doninha das Neves", "agil", "Rouba e foge", [pula(0.8, 4, { every: MID, fx: { steal: "ouro" } })], { flee: true }],
  ], raros: [["nariz-de-pedra", "Nariz-de-Pedra", "troll-gelo", { tint: "#b8b0a8", m: area(1.7, 5) }], ["mae-troll", "Mãe-Troll", "xama-troll", { tint: "#ffb0d0", m: volta(1.4, 2, { fx: { weak: 6 }, name: "Praga de mãe" }) }]] },
  { nome: "Penhasco dos Grifos", nv: [58, 66], l: [
    ["aguia-gigante", "Águia Gigante", "forte", "Ergue e solta", [pula(1.4, 6, { every: MID, fx: { push: 3, stun: 0.8 }, name: "Garras" })], {}, { speed: 3.4, eva: 1.3 }],
    ["grifo-jovem", "Grifo Jovem", "forte", "Mergulho e patada", [pula(1.5, 6, { w: 0.8 }), arco(1.6)], {}, { speed: 3.2 }],
    ["urso-branco", "Urso Branco", "gigante", "Patada que congela", [arco(1.7, { fx: { root: 1.4, slow: 4 }, c: "#b8ecff" })]],
    ["harpia", "Harpia da Rocha", "agil", "Grito que confunde", [volta(0.6, 3, { w: 1.1, every: LONG, fx: { confuse: 3.5 }, name: "Grito", c: "#e0a8ff" })]],
    ["cabra-abismo", "Cabra do Abismo", "agil", "Pula por cima de você", [corre(1.4, 5, { every: OFT, w: 0.65 })]],
    ["sentinela-congelada", "Sentinela Congelada", "pedra", "Acorda quando você passa", [arco(2, { w: 1.1, fx: { slow: 4 } })], { calm: 2 }, { undead: true, speed: 2.2 }],
  ], raros: [["pena-de-prata", "Pena-de-Prata", "grifo-jovem", { tint: "#e8f0ff", m: { s: "x", r: 4, w: 0.9, p: 1.6, every: MID, name: "Lâminas de pena" } }], ["vigia-eterno", "O Vigia Eterno", "sentinela-congelada", { tint: "#a8c8ff", m: { s: "tabuleiro", w: 1.3, p: 1.5, every: LONG, fx: { slow: 3 } } }]] },
  { nome: "Campos de Cinza", nv: [56, 64], l: [
    ["javali-cinzas", "Javali das Cinzas", "forte", "Deixa rastro de fogo", [corre(1.6, 6, { pool: ["fogo", 5] })], { trail: "fogo" }],
    ["besouro-brasa", "Besouro de Brasa", "enxame", "Explode ao morrer", [], { boom: { p: 1.3, w: 0.9, fx: { dot: fogo(1) } } }, { hp: 0.7 }],
    ["cao-fuligem", "Cão de Fuligem", "bando", "Em bando; fumaça que cega", [volta(0.5, 1, { every: LONG, fx: { blind: 3 }, name: "Fumaça", c: "#5a5450" })]],
    ["queimado", "Queimado", "comum", "Abraça e incendeia", [alvo(0.8, 1, { w: 0.7, every: MID, fx: { root: 1.2, dot: fogo(2) }, name: "Abraço" })], {}, { undead: true }],
    ["arbusto-chamas", "Arbusto em Chamas", "planta", "Fogo que se espalha", [volta(0.8, 2, { every: OFT, pool: ["fogo", 6] })], { still: true, range: 5, shot: "#ff8a3a" }],
    ["urubu-cinza", "Urubu de Cinza", "longe", "Joga brasa de cima", [area(1.1, 6, { every: MID, pool: ["fogo", 5], name: "Brasa" })], { range: 4, shot: "#ff8a3a", kite: true }, { speed: 3.2, eva: 1.4 }],
  ], raros: [["casca-quente", "Casca-Quente", "besouro-brasa", { tint: "#ffb04a", hp: 9, m: volta(1.5, 2, { pool: ["fogo", 5] }) }], ["a-queimada", "A Queimada", "queimado", { tint: "#ffa08a", m: { s: "cruz", r: 5, w: 1.1, p: 1.4, every: MID, pool: ["fogo", 5] } }]] },
  { nome: "Forjas Mortas", nv: [62, 70], l: [
    ["ferreiro-corrompido", "Ferreiro Corrompido", "forte", "Martelada que atordoa", [volta(1.5, 1, { fx: { stun: 1 }, name: "Martelada" })]],
    ["golem-pedra", "Golem de Pedra", "pedra", "Punho em área", [area(1.8, 3, { w: 1.2, name: "Punho" })], {}, { hp: 2 }],
    ["fole", "Fole Vivo", "comum", "Sopro em cone", [leque(1.4, { every: OFT, fx: { dot: fogo(1), push: 1 }, name: "Sopro", c: "#ff8a3a" })], {}, { speed: 1.6 }],
    ["corrente", "Corrente Viva", "comum", "Prende dois quadrados", [linha(0.9, 4, { fx: { root: 2 }, name: "Elo", c: "#a8b0c0" })], { range: 2 }],
    ["aprendiz-queimado", "Aprendiz Queimado", "comum", "Conserta os golens", [arco(1.3)], { heal: 0.18 }],
    ["tenaz", "Tenaz", "agil", "Segura e aperta", [alvo(1.3, 1, { w: 0.55, every: MID, fx: { root: 1.8, dot: sangue(1.4) }, name: "Aperto" })]],
  ], raros: [["malho-cego", "Malho-Cego", "ferreiro-corrompido", { tint: "#b0b8c8", m: { s: "cruz", r: 4, w: 1, p: 1.8, every: MID } }], ["primeira-forja", "A Primeira Forja", "fole", { tint: "#ff9a5a", m: { s: "tabuleiro", w: 1.3, p: 1.4, every: LONG, pool: ["fogo", 4] } }]] },
  { nome: "Boca da Cratera", nv: [68, 76], l: [
    ["salamandra", "Salamandra", "comum", "Cuspe de fogo em linha", [linha(1.4, 6, { fx: { dot: fogo(1.2) }, name: "Cuspe", c: "#ff7a2a" })]],
    ["golem-brasa", "Golem de Brasa", "pedra", "Chão quente em volta", [volta(1.2, 2, { w: 1.1, pool: ["fogo", 6] })]],
    ["lagarto-lava", "Lagarto de Lava", "forte", "Mergulha na lava", [area(1.6, 6, { go: "cava", w: 1.2, every: MID, pool: ["fogo", 4], name: "Mergulhou" })]],
    ["ave-fogo", "Ave de Fogo", "agil", "Renasce uma vez", [corre(1.5, 6, { pool: ["fogo", 3] })], { revive: [0.6, 3] }],
    ["bolha-enxofre", "Bolha de Enxofre", "comum", "Veneno em área", [area(0.9, 5, { every: MID, pool: ["veneno", 6], c: "#e8e04a" })], { leave: ["veneno", 6] }, { speed: 1.4 }],
    ["adorador-cratera", "Adorador da Cratera", "mago", "Chama fogo do chão", [{ s: "tabuleiro", w: 1.3, p: 1.4, every: LONG, name: "A cratera ouve", c: "#ff5a1a" }, area(1.4, 6)], { range: 5, shot: "#ff7a2a" }],
  ], raros: [["lingua-de-fogo", "Língua-de-Fogo", "salamandra", { tint: "#ffe04a", m: leque(1.6, { pool: ["fogo", 5] }) }], ["ave-que-nao-morre", "A Ave que Não Morre", "ave-fogo", { tint: "#fff0a0", tr: { revive: [1, 3] }, m: volta(1.5, 2) }]] },
  { nome: "Mata Alta", nv: [62, 70], l: [
    ["pantera", "Pantera", "agil", "Invisível; primeiro golpe fortíssimo", [pula(1.4, 5)], { hide: 3 }],
    ["jiboia", "Jiboia", "forte", "Aperta e segura", [alvo(0.8, 2, { w: 0.7, every: MID, fx: { root: 2.5, dot: ["aperto", 2.2, 3] }, name: "Aperto" })], {}, { speed: 1.9 }],
    ["vespa-gigante", "Vespa Gigante", "enxame", "Enxame; veneno", [], {}, { bite: { p: 0.25, dot: ven(0.9) } }],
    ["macaco", "Macaco Atirador", "longe", "Joga coco de longe", [area(1.3, 6, { w: 0.9, every: OFT, name: "Coco" })], { range: 5, shot: "#7a4a2a", seta: true, kite: true }, { speed: 3.4, eva: 1.5 }],
    ["planta-boca", "Planta-Boca", "planta", "Engole quem chega perto", [alvo(2, 2, { w: 0.8, every: MID, fx: { root: 1.5, dot: ["ácido", 1.4, 4] }, name: "Bocada" }), area(1.2, 6, { pool: ["veneno", 4], name: "Cuspe" })], { still: true, calm: 2 }],
    ["cacador-mata", "Caçador da Mata", "longe", "Dardo que adormece", [alvo(0.6, 6, { w: 0.9, fx: { stun: 1.6 }, name: "Dardo do sono", c: "#9a7aff" })], { range: 5, shot: "#8ad04a", seta: true, kite: true }],
  ], raros: [["sombra-pintada", "Sombra-Pintada", "pantera", { tint: "#ffd07a", m: volta(1.6, 1, { fx: { dot: sangue(1.4) } }) }], ["cipo-vivo", "O Cipó Vivo", "planta-boca", { tint: "#c0ff7a", m: { s: "x", r: 4, w: 1, p: 1.3, every: MID, fx: { root: 1.6 } } }]] },
  { nome: "Ruínas Cobertas", nv: [70, 78], l: [
    ["gorila", "Gorila", "gigante", "Bate no peito e enfurece", [volta(1.6, 1, { w: 1 })], { rage: [0.6, 1.5] }],
    ["aranha-papagaio", "Aranha-Papagaio", "comum", "Teia colorida que confunde", [area(0.5, 5, { fx: { confuse: 3, slow: 3 }, name: "Teia de cores", c: "#ff8ae0" })]],
    ["guardiao-pedra", "Guardião de Pedra", "pedra", "Só anda quando você anda", [arco(2, { w: 1 })], { gaze: "anda" }, { speed: 3.4 }],
    ["serpente-emplumada", "Serpente Emplumada", "forte", "Sopro em curva", [{ s: "curva", r: 5, w: 1, p: 1.6, every: MID, name: "Sopro", c: "#5ae0a8" }, arco(1.5, { fx: { push: 2 } })], { range: 3, shot: "#5ae0a8" }],
    ["sacerdote-musgo", "Sacerdote do Musgo", "mago", "Cura e amaldiçoa", [alvo(0.8, 6, { fx: { weak: 6 }, name: "Maldição", c: "#a8e05a" })], { range: 5, shot: "#a8e05a", heal: 0.18 }],
    ["tatu", "Tatu de Pedra", "forte", "Enrola e rola", [corre(1.6, 8, { every: MID })], { guard: [5, 2.5, 80] }],
  ], raros: [["costas-de-prata", "Costas-de-Prata", "gorila", { tint: "#dfe4f4", m: area(1.9, 5, { go: "pula", w: 1.2 }) }], ["a-mascara", "A Máscara", "sacerdote-musgo", { tint: "#ffd84a", m: { s: "tabuleiro", w: 1.2, p: 1.5, every: LONG, fx: { confuse: 2 } } }]] },
  { nome: "Praia dos Mortos", nv: [72, 82], l: [
    ["soldado-ossos", "Soldado de Ossos", "comum", "Escudo erguido de frente", [arco(1.5)], { guard: [4, 3, 75] }, { undead: true }],
    ["arqueiro-ossos", "Arqueiro de Ossos", "longe", "Salva em linha", [linha(1.6, 7)], { range: 6, shot: "#e8dcc0", seta: true }, { undead: true }],
    ["caranguejo-carniceiro", "Caranguejo Carniceiro", "forte", "Come os caídos e cresce", [arco(1.5)], { eat: true }],
    ["cavalo-ossos", "Cavalo de Ossos", "forte", "Carga", [corre(1.8, 8)], {}, { undead: true, speed: 3.4 }],
    ["gaivota-morta", "Gaivota Morta", "enxame", "Bando que atrapalha a mira", [], {}, { undead: true, bite: { p: 0.3, blind: 2.5 } }],
    ["remador", "Remador Eterno", "forte", "Remo em meia-lua", [arco(1.7, { r: 2, every: OFT })], { range: 2 }, { undead: true }],
  ], raros: [["faroleiro", "O Faroleiro", "zelador", { tint: "#ffe8a0", undead: true, m: { s: "cruz", r: 7, w: 1.2, p: 1.6, every: MID, fx: { blind: 3 }, name: "O farol" } }], ["quilha-partida", "Quilha-Partida", "remador", { tint: "#8ad8e0", m: area(1.6, 6, { fx: { slow: 3 } }) }]] },
  { nome: "Necrópole de Aurem", nv: [78, 88], l: [
    ["cao-ossos", "Cão de Ossos", "bando", "Em bando; não morre sozinho", [pula(1.2, 4)], { bond: true }, { undead: true }],
    ["carpideira", "Carpideira", "mago", "Choro que enfraquece", [volta(0.7, 3, { w: 1.1, every: LONG, fx: { weak: 6 }, name: "Choro", c: "#a8a8ff" })], { range: 4, shot: "#a8a8ff" }, { undead: true }],
    ["cavaleiro-sem-rosto", "Cavaleiro sem Rosto", "gigante", "Golpe carregado", [arco(2.6, { r: 2, w: 1.6, name: "Carregando" })], {}, { undead: true, speed: 2.4 }],
    ["anjo-pedra", "Anjo de Pedra", "pedra", "Só anda quando você olha pro outro lado", [arco(2.2, { w: 0.7 })], { gaze: "costas", back: 1.5 }, { speed: 4.4 }],
    ["vela", "Vela Viva", "comum", "Apaga a luz em volta", [volta(0.4, 3, { w: 1, every: LONG, fx: { blind: 4 }, pool: ["sombra", 5], name: "Escuridão", c: "#3a2a4a" })], {}, { speed: 1.8 }],
    ["zelador", "Zelador", "mago", "Levanta os mortos em volta", [area(1.3, 5)], { range: 4, shot: "#a8e08a", raise: "morto-raso" }, { hp: 1.2 }],
  ], raros: [["viuva-de-marmore", "A Viúva de Mármore", "anjo-pedra", { tint: "#f0e8ff", m: volta(1.8, 2) }], ["sineiro", "O Sineiro", "cavaleiro-sem-rosto", { tint: "#ffcf8a", m: volta(1.2, 3, { w: 1.3, fx: { stun: 1.2 }, name: "Badalada" }) }]] },
  { nome: "Arrabalde", nv: [82, 92], l: [
    ["legionario", "Legionário Corrompido", "bando", "Em formação: juntos, defendem mais", [arco(1.4, { fx: { push: 1 } })], { form: 18 }, { hp: 1.1, def: 1.2, eva: 0.8, speed: 2.7 }],
    ["mastim-imperial", "Mastim Imperial", "agil", "Rastreia; não perde o alvo", [pula(1.4, 4, { fx: { dot: sangue(1) } })], { scent: true }],
    ["balestreiro-imperial", "Balestreiro Imperial", "longe", "Virote que atravessa", [linha(1.9, 9, { w: 1.1 })], { range: 6, shot: "#c8a8ff", seta: true }],
    ["porta-escudo", "Porta-Escudo", "pedra", "Protege quem está atrás", [arco(1.4, { fx: { push: 2 } })], { wall: 50 }, { speed: 2.2 }],
    ["mendigo", "Mendigo Louco", "comum", "Foge e volta com ajuda", [], { alarm: true, combo: 2 }, { hp: 0.9 }],
    ["carroca-guerra", "Carroça de Guerra", "gigante", "Atropela pela rua", [corre(2, 9, { w: 1.1, every: OFT, fx: { push: 2 } })], { still: true }],
  ], raros: [["capitao-severo", "Capitão Severo", "legionario", { tint: "#ffd06a", hp: 9, m: { s: "cruz", r: 4, w: 1, p: 1.8, every: MID } }], ["cadela-do-imperador", "A Cadela do Imperador", "mastim-imperial", { tint: "#d0a8ff", m: volta(1.5, 1, { fx: { dot: sangue(1.6) } }) }]] },
  { nome: "Bairro dos Alquimistas", nv: [88, 96], l: [
    ["alquimista", "Alquimista Corrompido", "mago", "Frasco: fogo, gelo ou veneno", [area(1.1, 6, { every: MID, pool: ["fogo", 5], name: "Frasco vermelho" }), area(1.1, 6, { every: MID, pool: ["gelo", 5], fx: { slow: 3 }, name: "Frasco azul" }), area(1.1, 6, { every: MID, pool: ["veneno", 5], name: "Frasco verde" })], { range: 4, shot: "#8aff6a", kite: true }],
    ["cobaia", "Cobaia", "comum", "Muda de forma na metade da vida", [arco(1.3)], { turn: "cobaia-solta" }],
    ["frasco", "Frasco Vivo", "agil", "Deixa poça ao morrer", [pula(1.1, 3)], { leave: ["veneno", 8] }],
    ["homunculo", "Homúnculo", "enxame", "Pequeno, rápido, em grupo", [pula(1, 3)], { combo: 2 }],
    ["automato", "Autômato", "pedra", "Segue um padrão fixo de golpes", [{ s: "cruz", r: 4, w: 0.9, p: 1.5, every: [3, 3] }, { s: "x", r: 4, w: 0.9, p: 1.5, every: [3, 3] }, volta(1.7, 1, { every: [3, 3] })], { seq: true }],
    ["gosma", "Gosma", "comum", "Se divide em duas", [], { split: ["gosma-menor", 2] }, { speed: 2, bite: { p: 0.3, slow: 2 } }],
  ], raros: [["experimento-doze", "Experimento Doze", "cobaia", { tint: "#c0ffb0", m: volta(1.6, 2, { pool: ["veneno", 4] }) }], ["destilador", "O Destilador", "alquimista", { tint: "#ffb0ff", m: { s: "tabuleiro", w: 1.2, p: 1.5, every: LONG, pool: ["veneno", 4] } }]] },
  { nome: "Cidade Alta", nv: [92, 100], l: [
    ["guarda-imperial", "Guarda Imperial", "forte", "Contra-ataca se você insistir", [linha(1.6, 3)], { range: 2, counter: 6 }, { def: 1.5 }],
    ["estatua-viva", "Estátua Viva", "pedra", "Golpe lento e devastador", [area(2.8, 3, { w: 1.7, name: "O peso" })], { calm: 3 }, { hp: 2.2 }],
    ["dama-corte", "Dama da Corte", "mago", "Encanta: você ataca errado", [alvo(0.6, 6, { w: 1, fx: { confuse: 3, blind: 4 }, name: "Encanto", c: "#ff8ac8" })], { range: 5, shot: "#ff8ac8" }],
    ["lebreu", "Lebréu de Prata", "agil", "Rapidíssimo", [pula(1.2, 5, { every: OFT, w: 0.45 })], {}, { speed: 5, eva: 2, attackCd: [0.9, 1.5] }],
    ["mago-corte", "Mago da Corte", "mago", "Raios em tabuleiro", [{ s: "tabuleiro", w: 1.2, p: 1.7, every: MID, name: "Tempestade", c: "#8ab8ff" }], { range: 6, shot: "#8ab8ff" }],
    ["armadura-vazia", "Armadura Vazia", "forte", "Levanta de novo se não for quebrada", [arco(1.6)], { revive: [0.5, 4], smash: true }, { def: 1.6 }],
  ], raros: [["provador-real", "O Provador Real", "alquimista", { tint: "#ffe0a0", m: leque(1.6, { fx: { dot: ven(2.4) } }) }], ["a-duquesa", "A Duquesa", "dama-corte", { tint: "#ffd0ff", m: volta(1.4, 2, { fx: { confuse: 3 } }) }]] },
  { nome: "Ferida da Pedra-Mãe", nv: [96, 100], l: [
    ["estilhaco", "Estilhaço Vivo", "agil", "Teleporta entre cristais", [alvo(1.5, 7, { go: "some", w: 0.7, every: OFT })], { range: 4, shot: "#e08aff" }],
    ["eco-imperio", "Eco do Império", "comum", "Copia a sua classe", [], { copy: "classe" }, { undead: true, hp: 1.4 }],
    ["devorador", "Devorador", "gigante", "Rouba bênçãos", [linha(1.3, 4, { fx: { steal: "bênção", leech: 1.5 }, name: "Fome" })]],
    ["raiz-cristal", "Raiz de Cristal", "planta", "Fura o chão em linha", [linha(1.7, 7, { every: OFT, fx: { root: 1 }, c: "#c07aff" })], { still: true }, { def: 1.8 }],
    ["vulto-partido", "Vulto Partido", "agil", "Existe em dois lugares", [alvo(1.3, 5, { go: "some", w: 0.75, every: MID })], { twin: true }, { undead: true }],
    ["rasgo", "Rasgo", "mago", "Puxa tudo pra perto", [volta(0.6, 5, { w: 1.2, every: MID, fx: { pull: true }, name: "O vazio puxa", c: "#c04aff" }), volta(1.8, 1, { w: 0.9 })], { still: true, range: 4, shot: "#c04aff" }],
  ], raros: [["eco-perdido", "O Eco Perdido", "eco-imperio", { tint: "#ffe0ff", m: { s: "tabuleiro", w: 1.1, p: 1.6, every: LONG } }], ["a-lasca", "A Lasca", "estilhaco", { tint: "#8af0ff", m: { s: "x", r: 6, w: 0.9, p: 1.7, every: MID } }]] },
];

const drops = (hp: number, k = 1) => ({ gold: hp < 0.6 ? 0.42 : 0.75, potHp: 0.1 + hp * 0.02, potMp: 0.07, equip: Math.min(1, (0.05 + hp * 0.03) * k), refine: Math.min(1, (0.04 + hp * 0.015) * k) });
// experiência: o que ele aguenta mais o que ele dá trabalho
const xpOf = (t: Pick<MonsterTpl, "hp" | "atk" | "def"> & { moves?: Move[]; t?: Traits }) => Math.round((0.3 + 0.55 * t.hp + 0.22 * t.atk * t.def + 0.05 * (t.moves?.length ?? 0) + (t.t?.range ? 0.08 : 0)) * 100) / 100;

export const BESTIARIO: Record<string, MonsterTpl> = {};
function add(id: string, name: string, arch: Arch, levels: [number, number], how: string, moves: Move[], t: Traits = {}, more: Partial<MonsterTpl> = {}) {
  const b: MonsterTpl = { id, name, levels, ...ARCH[arch], reach: 1.4, xp: 1, scale: 1, how, moves, t, drops: { gold: 0, potHp: 0, potMp: 0, equip: 0, refine: 0 }, ...more };
  if (b.speed === 0) t.still = true;
  b.xp = more.xp ?? xpOf(b);
  if (!more.drops) b.drops = drops(b.hp);
  BESTIARIO[id] = b;
}
for (const { nome, nv: [lo, hi], l } of MAPAS)
  l.forEach(([id, name, arch, how, moves, t, more], i) => {
    // cada um ocupa uma fatia da faixa do mapa
    const w = Math.max(2, Math.round((hi - lo) * 0.42)), a = lo + Math.round(((hi - lo - w) * i) / Math.max(1, l.length - 1));
    add(id, name, arch, [a, a + w], how, moves, t, { map: nome, ...more });
  });
// ---- masmorra da Estrada Velha: Mina do Corvo (data/mina.ts). Em cima, a quadrilha; embaixo, quem nunca subiu.
const MINA = { map: "Mina do Corvo", tesouro: ["corvo", "batedor"] as [string, string] };
add("barrileiro", "Barrileiro da Quadrilha", "longe", [14, 16], "Joga barril de pólvora de longe", [area(1.5, 5, { w: 1.25, every: MID, name: "Barril", v: "cai:barril fogo", c: "#ff9a3a" })], { range: 4, shot: "#ffb04a", kite: true }, MINA);
add("mineiro-soterrado", "Mineiro Soterrado", "comum", [15, 17], "Continua cavando; a picareta quebra a defesa", [arco(1.4, { fx: { expose: 4 }, name: "Picaretada" })], {}, { ...MINA, undead: true });
add("carregador-soterrado", "Carregador Soterrado", "forte", [15, 18], "Atira pedra de longe e esmaga de perto", [area(1.45, 5, { w: 1.15, every: MID, name: "Pedregulho", v: "cai:pedra terra", c: "#c8b8a0" })], {}, { ...MINA, undead: true });
add("corvo-mina", "Corvo da Mina", "enxame", [16, 18], "Em revoada; cega por um instante", [pula(1, 4, { fx: { blind: 2 } })], {}, MINA);
add("preso-ambar", "Preso no Âmbar", "pedra", [17, 18], "Lento e duro; a resina prende quem encosta", [volta(1.2, 1, { w: 1.1, fx: { root: 1.2 }, name: "Resina", c: "#ffb02a" })], {}, { ...MINA, undead: true });
// ---- masmorra de garimpo: Celeiro Abandonado (data/celeiro.ts). Quem comeu do centeio preto vê inimigo em todo canto
const CELEIRO = { map: "Celeiro Abandonado", tesouro: ["-", "milicia"] as [string, string], garimpo: true };
add("ratazana-silo", "Ratazana da Tulha", "enxame", [17, 19], "Em bando; a mordida adoece", [pula(0.9, 3)], {}, { ...CELEIRO, body: "ratazana", scale: 1.5, bite: { p: 0.16, dot: ven(0.6, 5) } });
add("ratazana-inchada", "Ratazana Inchada", "forte", [17, 19], "Ao morrer, estoura em pó de esporão", [corre(1.3, 4)], { boom: { p: 0.9, w: 1.2, fx: { confuse: 1.2 }, pool: ["veneno", 3] } }, CELEIRO);
add("peao-endoidado", "Peão Endoidado", "comum", [17, 18], "O forcado fura em linha; ferido, não para mais", [linha(1.3, 2, { w: 0.75, name: "Forcado" })], { rage: [0.35, 1.25] }, CELEIRO);
add("miliciano-endoidado", "Miliciano Endoidado", "comum", [18, 20], "Lado a lado, um cobre o outro com o escudo", [arco(1.2, { fx: { push: 1 }, name: "Escudada" })], { form: 14 }, CELEIRO);
add("besteiro-endoidado", "Besteiro Endoidado", "longe", [18, 20], "Atira no que vê e no que não vê", [linha(1.4, 6)], { range: 5, shot: "#d8c8a0", seta: true, kite: true }, CELEIRO);
add("cabo-endoidado", "Cabo Endoidado", "forte", [19, 20], "Grita, e os outros batem mais forte", [arco(1.5, { name: "Alabarda" })], { war: 25 }, CELEIRO);
// ---- masmorra de desafio: Fortim Abandonado (data/fortim.ts). Doze gerações cercadas; pra eles, o forasteiro é você
const FORTIM = { map: "Fortim Abandonado", tesouro: ["-", "forasteiro"] as [string, string], desafio: true };
add("vigia-forasteiro", "Vigia do Fortim", "forte", [25, 27], "Lança e escudo; lado a lado, um cobre o outro", [linha(1.35, 3, { w: 0.8, fx: { push: 1 }, name: "Estocada" })], { form: 16 }, { ...FORTIM, speed: 2.6 });
add("arqueiro-forasteiro", "Arqueiro do Fortim", "longe", [25, 28], "Três flechas seguidas, cada uma onde você está; foge de perto", [linha(1.05, 6, { w: 0.65, again: 2, name: "Três flechas" })], { range: 5, shot: "#d8c8a0", seta: true, kite: true }, FORTIM);
add("lacador-forasteiro", "Laçador do Fortim", "agil", [25, 28], "O laço puxa você pra perto; a faca vem logo atrás", [linha(0.7, 6, { w: 0.8, fx: { pull: true }, name: "Laço", v: "fio", c: "#e2bf6a" }), arco(1.35, { every: OFT, name: "Faca curva", fx: { dot: sangue(0.7) } })], {}, FORTIM);
add("tecela-forasteira", "Tecelã do Fortim", "agil", [25, 27], "Estica o fio no chão: quem pisa fica preso", [alvo(0.5, 5, { every: MID, fx: { root: 1.6 }, name: "Fio esticado", v: "fio", c: "#d9822e" })], { range: 3, shot: "#d9822e" }, FORTIM);
add("cavador-forasteiro", "Cavador do Fortim", "forte", [27, 28], "A picareta quebra a defesa; ferido, não para mais", [arco(1.5, { fx: { expose: 4 }, name: "Picaretada" })], { rage: [0.35, 1.25] }, FORTIM);
add("cabra-cega", "Cabra-Cega", "bando", [25, 28], "Nunca viu o sol: ataca pelo barulho, em linha reta", [corre(1.3, 5, { w: 0.75, fx: { stun: 0.6 }, name: "Marrada" })], {}, FORTIM);
// ---- masmorra da Baixada: Cripta da Vila Velha (data/cripta.ts). Esperam três toques de um sino que caiu
const CRIPTA = { map: "Cripta da Vila Velha", tesouro: ["cripta", "caminhante"] as [string, string] };
add("traca-mortalha", "Traça de Mortalha", "enxame", [20, 21], "Em nuvem; o pó da asa cega por um instante", [pula(0.95, 4, { fx: { blind: 1.6 } })], {}, CRIPTA);
add("cera-viva", "Cera Viva", "comum", [20, 21], "Lenta; espalha cera, e deixa uma poça fria ao cair", [volta(1.15, 1, { w: 1, fx: { slow: 2.5 }, name: "Cera derretida", c: "#f0e4c0" })], { leave: ["gelo", 5] }, { ...CRIPTA, speed: 2 });
add("finado", "Finado de Família", "comum", [20, 22], "Levanta de novo se não cair com uma habilidade", [alvo(1.1, 1, { w: 0.7, every: MID, fx: { root: 1.2 }, name: "Aperto de mão" })], { revive: [0.4, 3.5], smash: true }, { ...CRIPTA, undead: true });
add("irmao-vela", "Irmão da Vela", "longe", [20, 22], "Atira chama fria e cuida dos outros", [linha(1.2, 6, { fx: { slow: 2 }, name: "Chama fria", c: "#8ad8ff" })], { range: 5, shot: "#8ad8ff", heal: 0.16 }, { ...CRIPTA, undead: true });
add("coralista", "Irmão do Coro", "longe", [21, 22], "Enquanto canta, os outros batem mais forte", [leque(0.9, { r: 4, w: 0.9, fx: { weak: 4 }, name: "Nota grave", c: "#a8b8f0" })], { range: 4, shot: "#a8b8f0", war: 22 }, { ...CRIPTA, undead: true });
add("jacente", "Jacente", "pedra", [21, 22], "Estátua de túmulo: só se mexe quando você chega perto", [arco(1.9, { r: 2, w: 1.15, name: "Espada de pedra" })], { calm: 2 }, CRIPTA);
// ---- masmorra do Morro: Esconderijo dos Bandidos (data/esconderijo.ts). A quadrilha de verdade, com a farda dos guardas
const ESCONDE = { map: "Esconderijo dos Bandidos", tesouro: ["cofre", "carcereiro"] as [string, string] };
add("carcereiro-falso", "Carcereiro Falso", "forte", [23, 25], "Prende o seu pé no grilhão e bate com a maça", [alvo(0.7, 2, { w: 0.8, every: MID, fx: { root: 1.8 }, name: "Grilhão", v: "sobe:corrente", c: "#aab0ba" }), arco(1.45, { name: "Maça de ponta" })], {}, { ...ESCONDE, speed: 2.5 });
add("mastim-cela", "Mastim das Celas", "bando", [23, 25], "Em matilha; morde e não larga: sangra", [pula(1.15, 4, { fx: { dot: sangue(0.9) }, name: "Dentada" })], {}, { ...ESCONDE, bite: { p: 0.15, dot: sangue(0.5) } });
add("besteiro-tocaia", "Besteiro de Tocaia", "longe", [23, 25], "Mira demorada: o tiro atravessa a sala; foge de perto", [linha(1.9, 8, { w: 1.25, name: "Tiro mirado", v: "tiro", c: "#ffd890" })], { range: 6, shot: "#d8c8a0", seta: true, kite: true }, ESCONDE);
add("arrombador", "Arrombador", "agil", [23, 25], "O pé de cabra abre a sua guarda; o segundo golpe vem na brecha", [arco(1.0, { w: 0.6, every: OFT, fx: { expose: 4 }, name: "Pé de cabra" })], { combo: 2 }, ESCONDE);
add("moedeiro", "Moedeiro", "longe", [23, 25], "Joga concha de chumbo derretido, que fica queimando no chão", [area(1.2, 5, { w: 1.15, every: MID, pool: ["fogo", 4], name: "Chumbo quente", v: "fogo", c: "#ff9a3a" })], { range: 3, shot: "#ffb05a" }, ESCONDE);
add("homem-bau", "Homem do Baú", "comum", [23, 25], "Parece um baú. Espera você chegar perto", [pula(1.6, 2, { w: 0.7, fx: { steal: "ouro" }, name: "Surpresa!" }), volta(1.2, 1, { name: "Facas" })], { calm: 2 }, ESCONDE);
// ---- masmorra de desafio do Brejo: Moinho Submerso (data/moinho.ts). Os que ficaram acabando a moagem, e o que a pedra puxou
const MOINHO = { map: "Moinho Submerso", tesouro: ["-", "cacada"] as [string, string], desafio: true };
add("enfarinhado", "Enfarinhado", "comum", [34, 36], "A farinha segura: bate com a pá, e caído ainda levanta uma vez", [arco(1.4, { name: "Pá de grão", v: "vento", c: "#e8e2d2" })], { revive: [0.3, 5], smash: true }, MOINHO);
add("ensacadora", "Ensacadora", "longe", [34, 36], "O saco estoura e a farinha cega você", [area(0.9, 6, { w: 1.1, every: MID, fx: { blind: 3 }, name: "Saco furado", v: "cai:saco farinha", c: "#f0ebde" })], { range: 5, shot: "#e8e2d2", seta: true, kite: true }, MOINHO);
add("rebolo", "Rebolo", "pedra", [34, 36], "Pedra de afiar solta: desce a sala em linha reta e volta", [corre(1.7, 7, { w: 0.95, every: OFT, fx: { push: 1, dot: sangue(0.5) }, name: "Rebolo" })], {}, { ...MOINHO, hp: 1.25, speed: 2.2 });
add("massa-azeda", "Massa Azeda", "comum", [34, 36], "Gruda no pé. Morta, cresce de novo em duas", [alvo(0.8, 3, { fx: { slow: 3 }, name: "Grude", c: "#ece2c8" })], { split: ["massa-menor", 2] }, { ...MOINHO, speed: 2, hp: 1.3 });
add("pitu-loca", "Pitu de Loca", "forte", [34, 36], "Fecha a casca e quase não sente; a pinça prende", [alvo(1.2, 2, { w: 0.75, every: MID, fx: { root: 1.6 }, name: "Pinça", c: "#c8e0e8" })], { guard: [7, 2.5, 80] }, { ...MOINHO, def: 1.5 });
add("bagre-andejo", "Bagre-Andejo", "bando", [34, 36], "Anda na nadadeira, em bando; o bigode dá choque", [volta(0.9, 1, { w: 0.7, fx: { stun: 0.5 }, name: "Bigode", v: "raio", c: "#9ae8ff" })], {}, { ...MOINHO, speed: 3 });
// ---- Campo de Prova: não existe no mundo, só no pátio de treino
add("boneco-treino", "Boneco de Treino", "pedra", [1, 100], "Palha, estopa e um elmo velho: apanha o dia inteiro, não revida e se refaz", [], { still: true, boneco: true }, { map: "Campo de Prova", hp: 40, atk: 0, def: 1, eva: 0 });
// ---- masmorra de garimpo do Breu: Serraria Velha (data/serraria.ts). Quem ficou lá dentro foi ficando de madeira
const SERRARIA = { map: "Serraria Velha", tesouro: ["-", "vigia"] as [string, string], garimpo: true };
add("serrador", "Serrador", "forte", [30, 32], "Vai e vem com a serra: o corte sangra", [arco(1.2, { w: 0.85, fx: { dot: sangue(1) }, name: "Vai e vem", v: "corte serragem", c: "#e8c890" })], { combo: 2 }, SERRARIA);
add("breeiro", "Breeiro", "longe", [30, 32], "Joga concha de breu fervendo, que gruda e queima; foge de perto", [area(0.9, 5, { w: 1.15, every: MID, fx: { slow: 2.5 }, pool: ["fogo", 3], name: "Concha de breu", v: "cai:pingo fogo", c: "#ff9a3a" })], { range: 5, shot: "#ff9a3a", seta: true, kite: true }, SERRARIA);
add("vigia-dentro", "Vigia de Dentro", "comum", [31, 32], "Apanhou, toca a corneta: quem ouve, vem", [linha(1.4, 3, { w: 0.8, name: "Alto lá", v: "corte", c: "#c8e0ff" })], { alarm: true, wall: 20 }, SERRARIA);
add("cupim-soldado", "Cupim Soldado", "bando", [30, 32], "Em bando; a pinça corta a armadura", [alvo(1, 1, { w: 0.55, every: MID, fx: { expose: 4 }, name: "Pinçada", c: "#ffd890" })], {}, { ...SERRARIA, speed: 3.2 });
add("serragem-viva", "Serragem Viva", "agil", [30, 32], "Redemoinho de pó: cega e escapa da lâmina", [volta(0.7, 1, { w: 0.7, fx: { blind: 2.5 }, name: "Pó nos olhos", v: "serragem vento", c: "#f0d8a0" })], {}, { ...SERRARIA, eva: 1.8, hp: 0.65 });
add("lamina-solta", "Lâmina Solta", "agil", [30, 32], "Fita de aço que rasteja e dá o bote em linha reta", [corre(1.35, 5, { w: 0.75, every: OFT, fx: { dot: sangue(1.1) }, name: "Bote de aço", v: "corte", c: "#e8f0f8" })], {}, { ...SERRARIA, def: 1.3 });
add("caixao-raiz", "Caixão Enraizado", "pedra", [31, 32], "Parece mais um da fila. A raiz segura o seu pé e a tampa bate", [alvo(0.8, 4, { w: 0.85, every: MID, fx: { root: 1.8 }, name: "Raiz", v: "sobe:raiz", c: "#c8a060" }), arco(1.5, { w: 1, name: "Tampada" })], { calm: 3, regen: 0.006 }, { ...SERRARIA, undead: true });
// ---- masmorra de especialidade do Breu: Casulos do Breu (data/casulos.ts). Quem está de pé está dormindo: ninguém morre aqui, só volta a dormir
const CASULOS = { map: "Casulos do Breu", tesouro: ["cordoaria", "cacada"] as [string, string] };
add("aranhico", "Aranhiço", "enxame", [33, 35], "Nasceu sem tratador: em bando, pula no que se mexe", [pula(0.9, 4, { w: 0.5, fx: { slow: 1.2 } })], {}, CASULOS);
add("cordoeira", "Aranha Cordoeira", "comum", [33, 35], "Joga o fio de longe e puxa você; de perto, enrola", [linha(0.7, 6, { w: 0.85, fx: { pull: true }, name: "Fio de arco", v: "fio", c: "#f4eed8" }), alvo(0.8, 2, { every: OFT, fx: { root: 1.5 }, name: "Enrola" })], {}, CASULOS);
add("perdigueiro", "Perdigueiro da Cordoaria", "bando", [33, 35], "Aponta a caça: quem ele morde apanha mais dos outros", [alvo(0.9, 1, { w: 0.5, every: MID, fx: { expose: 5 }, name: "Aponta", c: "#ffd890" })], {}, { ...CASULOS, speed: 3.9 });
add("cacador-dormindo", "Caçador que Dorme", "longe", [33, 35], "De olhos fechados, não erra: a flecha leva fio e prende o passo", [linha(1.5, 7, { w: 0.85, fx: { slow: 3 }, name: "Flecha de fio", v: "tiro fio", c: "#f4eed8" })], { range: 6, shot: "#e8dcc0", seta: true, kite: true }, CASULOS);
add("armadeiro", "Armadeiro", "agil", [33, 35], "Joga a boca de ferro onde você vai pisar, e vem de facão", [area(1.2, 6, { w: 1, every: MID, fx: { root: 1.4, dot: sangue(0.7) }, name: "Dentada", v: "sobe:armadilha", c: "#c8b090" }), arco(1.35, { every: OFT, name: "Facão" })], {}, CASULOS);
add("mal-acordado", "Mal-Acordado", "forte", [34, 35], "Meio dentro do casulo: quanto mais apanha, mais acorda", [alvo(1.1, 1, { w: 0.9, every: MID, fx: { root: 1.2, weak: 4 }, name: "Abraço" }), arco(1.45, { name: "Braço solto" })], { rage: [0.5, 1.35] }, { ...CASULOS, speed: 2 });
add("carretel-solto", "Carretel Solto", "pedra", [33, 35], "Rola em linha reta. Quem toca são os aranhiços lá dentro: quebrou, eles saem", [corre(1.6, 7, { w: 0.95, every: OFT, fx: { push: 1 }, name: "Desenrola", v: "fio terra", c: "#e8dcc0" })], { split: ["aranhico-novo", 2] }, { ...CASULOS, hp: 1.05, speed: 1.6 });
// ---- masmorra de especialidade de Altamonte: Castelo dos Desertores (data/castelo.ts). O cerco acabou, e ninguém lá dentro acredita
const CASTELO = { map: "Castelo dos Desertores", tesouro: ["castelo", "desertor"] as [string, string] };
add("sentinela-cerco", "Sentinela do Cerco", "comum", [38, 40], "Escudo na frente: quem está do lado dela apanha menos", [arco(1.35, { fx: { push: 2 }, name: "Escudada", c: "#a8c0f0" })], { wall: 28 }, { ...CASTELO, def: 1.35, eva: 0.85, speed: 2.5 });
add("piqueiro", "Piqueiro da Brecha", "comum", [38, 40], "O pique chega antes dele: espeta a três passos e empurra", [linha(1.5, 3, { w: 0.8, every: OFT, fx: { push: 1 }, name: "Pique", v: "corte", c: "#d8e4f4" }), arco(1.2, { name: "Varre" })], {}, CASTELO);
add("besteiro-seteira", "Besteiro da Seteira", "longe", [38, 40], "Demora pra armar. Quando solta, atravessa a sala inteira", [linha(1.9, 9, { w: 1.15, fx: { dot: sangue(0.7) }, name: "Virote", v: "tiro", c: "#ffd8a0" })], { range: 6, shot: "#c8a878", seta: true, kite: true }, { ...CASTELO, attackCd: [2.3, 3.3] });
add("racionado", "Racionado", "enxame", [38, 39], "Meia fatia por dia. Vem correndo pro que você tem na bolsa", [pula(0.9, 3, { every: MID, fx: { steal: "poção" }, name: "Dá aqui" })], {}, { ...CASTELO, speed: 3.9 });
add("caldeireiro", "Caldeireiro do Piche", "forte", [38, 40], "Vira a concha de piche aceso onde você está. Caiu, o resto derrama", [area(1.2, 5, { w: 1.05, every: MID, pool: ["fogo", 4], name: "Piche", v: "chama", c: "#ff8a3a" })], { leave: ["fogo", 4] }, CASTELO);
add("ganso-guarda", "Ganso de Guarda", "enxame", [38, 40], "Apanhou, grita: todo mundo que estiver perto acorda", [alvo(0.95, 1, { w: 0.45, every: OFT, fx: { dot: sangue(0.4, 3) }, name: "Beliscão", c: "#fff4d8" }), pula(0.8, 3, { fx: { push: 1 }, name: "Asa" })], { alarm: true }, { ...CASTELO, speed: 4 });
add("escorpiao-muralha", "Escorpião de Muralha", "pedra", [38, 40], "Balista de três homens, e quem ficou aprendeu a armar sozinho. Não anda", [linha(2.1, 10, { w: 1.3, every: OFT, fx: { push: 3 }, name: "Lança de muralha", v: "tiro terra", c: "#ffcf90" })], { still: true, range: 8, shot: "#8a6a44", seta: true }, { ...CASTELO, hp: 1.35, attackCd: [3, 4.2] });
// ---- masmorra de Ferrovale: Poços (data/pocos.ts). Só criatura: os goblins que moram embaixo, o que veio pelo calor, e a ninhada passada
const POCOS = { map: "Poços de Ferrovale", tesouro: ["ferrovale", "-"] as [string, string] };
add("foguista", "Goblin Foguista", "longe", [45, 47], "Joga uma pá de brasa em leque, e o chão fica quente; foge de perto", [leque(1.15, { r: 4, w: 1.05, every: MID, pool: ["fogo", 3], name: "Pá de brasa", v: "brasas fogo", c: "#ff9a3a" })], { range: 4, shot: "#ff9a3a", seta: true, kite: true }, POCOS);
add("goblin-porta", "Goblin da Comporta", "forte", [45, 47], "Anda atrás de uma porta de forno: quem está do lado dele apanha menos", [corre(1.35, 4, { w: 0.95, every: MID, fx: { push: 2, stun: 0.3 }, name: "Porta na cara", v: "terra vento", c: "#ffb070" }), arco(1.3, { name: "Portada", fx: { push: 1 } })], { wall: 26, guard: [7, 2.2, 70] }, { ...POCOS, def: 1.5, speed: 2.4 });
add("troll-carga", "Troll de Carga", "gigante", [45, 47], "Carrega viga e bate com a viga. Se você parar de bater, a ferida fecha", [arco(1.85, { r: 3, w: 1.15, every: OFT, fx: { push: 2 }, name: "Vigada", v: "terra corte", c: "#e8c890" }), area(1.5, 5, { w: 1.2, id: "entulho", name: "Joga entulho", v: "joga:pedra terra", c: "#c8b8a0" })], { regen: 0.008 }, { ...POCOS, hp: 1.9 });
add("diabrete", "Diabrete de Fole", "enxame", [45, 48], "Em bando; entra pela gola e esquenta", [pula(0.85, 4, { every: MID, fx: { dot: fogo(0.7) }, name: "Pula-brasa", v: "fogo", c: "#ff7a3a" })], {}, { ...POCOS, speed: 3.9 });
add("salamandra-caldeira", "Salamandra de Caldeira", "agil", [46, 48], "O chão por onde ela passa continua queimando", [leque(1.1, { r: 3, w: 0.9, every: MID, fx: { dot: fogo(0.8) }, name: "Bafo de caldeira", v: "brasas", c: "#ffb04a" }), corre(1.2, 4, { w: 0.8, name: "Escorrega" })], { trail: "fogo" }, { ...POCOS, def: 1.1 });
add("lacraia-ferro", "Lacraia de Ferro", "bando", [46, 48], "Come ferro: a pinça abre a sua armadura", [alvo(1.1, 1, { w: 0.55, every: MID, fx: { expose: 4 }, name: "Pinça", c: "#e8b090" }), corre(1.2, 5, { w: 0.75, fx: { dot: sangue(0.8) }, name: "Rasteira" })], {}, { ...POCOS, def: 1.5, hp: 1 });
add("draco-cinza", "Draco de Cinza", "gigante", [47, 48], "Da ninhada passada: já sopra de verdade, e não deixa ninguém chegar perto da cama", [leque(1.6, { r: 5, w: 1.2, every: MID, pool: ["fogo", 4], name: "Sopro de cinza", v: "brasas fogo", c: "#ff8a3a" }), volta(1.3, 2, { w: 0.95, fx: { push: 2 }, id: "rabada", name: "Rabada", v: "terra vento", c: "#cfc4c8" })], {}, { ...POCOS, hp: 1.8, speed: 2.5 });
// ---- masmorra da Garganta: Forte dos Saqueadores (data/forte.ts). Só criatura: o que a sede de vinte e sete homens pôs em pé
const FORTE = { map: "Forte dos Saqueadores", tesouro: ["-", "saqueador"] as [string, string] }, CISTERNA = { map: "Forte dos Saqueadores", tesouro: ["-", "alcateia"] as [string, string] };
add("guarda-barro", "Guarda de Barro", "bando", [47, 49], "Anda em dupla e em passo: um levanta a tampa, o outro bate", [arco(1.25, { every: MID, fx: { push: 1 }, name: "Tampada", v: "terra corte", c: "#e8b48a" })], { wall: 30 }, { ...FORTE, def: 1.35 });
add("carregador-barro", "Carregador de Barro", "gigante", [48, 49], "Duas jarras num pau, e as duas batem", [volta(1.5, 3, { w: 1.1, every: OFT, fx: { push: 2 }, name: "Canga inteira", v: "terra corte", c: "#e8b48a" }), area(1.45, 4, { w: 1.15, id: "larga", name: "Larga a carga", fx: { stun: 0.4 }, v: "terra", c: "#ffd0a0" })], {}, FORTE);
add("sedento", "O Sedento", "agil", [47, 50], "Magro como corda. Agarra e não larga: você fica mais lento", [corre(1.3, 5, { w: 0.8, every: MID, fx: { slow: 2 }, name: "Me dá um gole", v: "garras vento", c: "#ffc89a" })], {}, { ...FORTE, def: 0.85 });
add("canequinho", "Canequinho", "enxame", [47, 49], "Um caneco com pé. Em bando, e com fome de ser enchido", [pula(0.8, 4, { every: MID, name: "Canecada", v: "corte", c: "#e8ecf4" })], {}, { ...FORTE, speed: 3.9 });
add("agua-presa", "Água Presa", "longe", [48, 50], "Trinta anos de tampa: quando acha uma fresta, sai com força", [leque(1.2, { r: 5, w: 1, every: MID, fx: { push: 2, slow: 1.5 }, name: "Jorro", v: "onda", c: "#a8f0f4" })], { range: 5, shot: "#8ae4ea" }, CISTERNA);
// ---- masmorra de garimpo das Salinas: Pedreira de Salgema (data/pedreira.ts). Ninguém ali nasceu: foi esculpido por saudade, ou por quem foi
const PEDREIRA = { map: "Pedreira de Salgema", tesouro: ["-", "-"] as [string, string], garimpo: true };
add("copia-mineiro", "Cópia de Mineiro", "bando", [43, 45], "Em fila, no mesmo passo. Copiaram até o jeito de bater a picareta", [arco(1.25, { every: MID, fx: { expose: 3 }, name: "Picaretada", v: "corte terra", c: "#ffe8d8" })], {}, { ...PEDREIRA, def: 1.2 });
add("saudade-sal", "Saudade de Sal", "longe", [43, 45], "Levanta o lampião pra ver se é você. Não é", [linha(1.2, 7, { w: 1, every: MID, fx: { blind: 1.6 }, name: "É você?", v: "luz", c: "#ffdc90" })], { range: 5, shot: "#ffd070", kite: true }, PEDREIRA);
add("arandela", "Arandela", "enxame", [43, 45], "Castiçal que desceu da parede. Anda nas velas, em bando", [pula(0.85, 4, { every: MID, fx: { dot: fogo(0.6) }, name: "Pingo de cera", v: "fogo", c: "#ffc060" })], {}, { ...PEDREIRA, speed: 3.9 });
add("rascunho", "Rascunho", "gigante", [43, 45], "Ficou pela metade: uma mão pronta, a outra ainda é bloco", [area(1.7, 4, { w: 1.2, every: OFT, fx: { stun: 0.5 }, name: "Mão de bloco", v: "terra", c: "#ffe8d8" }), volta(1.4, 2, { w: 1.05, fx: { push: 2 }, id: "vira-ombro", name: "Vira o ombro", v: "terra vento", c: "#e8d8d4" })], {}, { ...PEDREIRA, def: 1.4 });
add("salmoura-viva", "Salmoura Viva", "forte", [44, 45], "Rasteja, engole o que cai, e deixa o chão molhado", [leque(1.25, { r: 4, w: 1.05, every: MID, fx: { slow: 2 }, name: "Golfada", v: "onda", c: "#b0f0e4" })], { trail: "gelo" }, PEDREIRA);
// ---- masmorra de grupo, nível 15: Aqueduto Afogado (data/aqueduto.ts). O turno que ninguém mandou parar, e o que a água trouxe
const AQUED = { map: "Aqueduto Afogado", tesouro: ["-", "-"] as [string, string] };
add("aguadeiro", "Aguadeiro Afogado", "comum", [15, 17], "Larga o balde e agarra: quem ele segura não anda", [alvo(0.7, 1, { w: 0.8, every: MID, fx: { root: 1.2 }, name: "Mão gelada", v: "onda", c: "#8ad8d0" }), arco(1.3, { id: "baldada", name: "Baldada", v: "onda corte", c: "#a8e8e0" })], {}, { ...AQUED, body: "marujo-afogado", tint: "#a8d8c8", undead: true, speed: 2.5 });
add("lanterna-funda", "Lanterna Funda", "longe", [15, 17], "A luz dela fecha a ferida dos outros: enquanto brilha, ninguém cai", [alvo(0.5, 6, { w: 1, every: LONG, fx: { blind: 1.4 }, name: "Clarão verde", c: "#c0ff9a" })], { range: 4, shot: "#c0ff9a", heal: 0.06 }, { ...AQUED, body: "peixe-lanterna", scale: 0.86 });
add("jorro-vivo", "Jorro Vivo", "longe", [15, 17], "O canal criou corpo: esguicha em linha e empurra", [linha(1.3, 6, { w: 1, every: MID, fx: { push: 2 }, name: "Esguicho", v: "onda", c: "#8ad8f0" })], { range: 4, shot: "#8ad8f0" }, { ...AQUED, body: "serpente-mare", scale: 0.8 });
add("medusa-tanque", "Medusa do Tanque", "comum", [15, 17], "Boia rente ao chão. O choque pega todo mundo em volta", [volta(1.1, 1, { w: 0.95, every: MID, fx: { stun: 0.6 }, name: "Choque", v: "raio", c: "#9ae8ff" })], {}, { ...AQUED, body: "agua-viva", speed: 1.9 });
add("polvo-registro", "Polvo do Registro", "gigante", [16, 17], "Agarrado na roda do registro. Enquanto gira, sai mais uma medusa do cano", [volta(0.8, 2, { w: 1.1, every: [11, 14], call: ["medusa-tanque", 1], name: "Abre o registro", v: "onda", c: "#a8e8d8" }), { id: "bracos", s: "x", r: 3, w: 1.1, p: 1.1, every: MID, fx: { root: 1.2 }, name: "Braços", v: "onda", c: "#7ac8b8" }], { still: true }, { ...AQUED, body: "polvo", scale: 0.8, tint: "#a8e0c8" });
add("estrela-dreno", "Estrela do Dreno", "pedra", [16, 17], "Tapa o dreno com o corpo. A água sai em cruz, com força", [{ s: "cruz", r: 6, w: 1.25, p: 1.35, every: [3.4, 4.4], fx: { push: 2 }, name: "Jato em cruz", v: "onda", c: "#8ad8f0" }], { still: true }, { ...AQUED, body: "estrela-espinho", scale: 1.25, tint: "#ffd0a0" });
// ---- masmorra de grupo, nível 22: Fundição do Rei Morto (data/fundicao.ts). A oficina que não parou, e o que saiu errado do molde
const FUND = { map: "Fundição do Rei Morto", tesouro: ["-", "-"] as [string, string] };
add("oleiro", "Oleiro de Barro", "pedra", [22, 23], "Alisa o molde com o corpo inteiro. A mão dele pesa e gruda", [arco(1.4, { w: 0.95, fx: { slow: 2 }, name: "Mão de barro", v: "terra", c: "#e0a070" })], {}, { ...FUND, body: "copia-mineiro", tint: "#c87848", speed: 1.9 });
add("atira-barro", "Aprendiz de Molde", "longe", [22, 23], "Joga cabeça de barro que deu errado, e nunca acaba", [area(1.2, 5, { w: 1.05, every: MID, fx: { blind: 1 }, name: "Cabeça de barro", v: "joga:bloco-sal terra", c: "#e0a070" })], { range: 4, shot: "#e0a070", seta: true }, { ...FUND, body: "aprendiz-queimado", tint: "#e0b090" });
add("concheiro", "Concheiro", "comum", [22, 24], "Leva a concha cheia de metal. O que pinga continua queimando", [arco(1.4, { name: "Vira a concha", v: "chama", c: "#ffa040", pool: ["fogo", 3] }), linha(1.3, 4, { w: 1, name: "Despeja", v: "chama", c: "#ffa040" })], {}, { ...FUND, body: "caldeireiro", tint: "#ffd8a8" });
add("foleiro", "Foleiro", "longe", [22, 24], "Sopra fogo em linha e empurra quem ficou no caminho", [linha(1.3, 6, { w: 1, every: MID, fx: { push: 2 }, name: "Sopro de forja", v: "chama vento", c: "#ffb060" })], { range: 4, shot: "#ffb060" }, { ...FUND, body: "aprendiz-queimado", tint: "#ffc890" });
add("refugo", "Refugo", "gigante", [23, 24], "Saiu do molde com a cara de outra pessoa. Lento, e cada pancada vale por três", [volta(1.6, 2, { w: 1.15, every: MID, fx: { stun: 0.7 }, name: "Pancada de sino", v: "sino terra", c: "#f0c068" }), linha(1.5, 5, { w: 1.1, every: LONG, go: "corre", name: "Rola", v: "terra", c: "#e0b060" })], {}, { ...FUND, body: "golem-ferro", tint: "#ffcf80", scale: 0.92, speed: 1.6 });
add("cinzeladora", "Cinzeladora", "agil", [23, 24], "Rápida. Vai direto em quem veste pano, com um cinzel em cada mão", [linha(1.4, 5, { w: 0.8, every: OFT, go: "corre", fx: { dot: ["sangue", 0.6, 4] }, name: "Estocada de cinzel", v: "corte", c: "#fff0c8" })], {}, { ...FUND, body: "batedor-bandido", tint: "#e8c890", speed: 3.5 });
export const MASMORRAS = [{ nome: "Fundição do Rei Morto", nv: [22, 26] as [number, number], ids: ["oleiro", "atira-barro", "concheiro", "foleiro", "refugo", "cinzeladora", "metade-esquerda", "metade-direita", "rosto-inteiro", "dona-malho", "primeira-prova", "rei-de-bronze"] }, { nome: "Aqueduto Afogado", nv: [15, 18] as [number, number], ids: ["aguadeiro", "lanterna-funda", "jorro-vivo", "medusa-tanque", "polvo-registro", "estrela-dreno", "barca-viva", "severino"] }, { nome: "Pedreira de Salgema", nv: [43, 45] as [number, number], ids: ["copia-mineiro", "saudade-sal", "arandela", "rascunho", "salmoura-viva", "cabrestante", "lustre-mor", "mestre-cinzel", "esteio"] }, { nome: "Forte dos Saqueadores", nv: [47, 50] as [number, number], ids: ["guarda-barro", "carregador-barro", "sedento", "canequinho", "agua-presa", "rastrilho", "mae-jarras", "farda", "a-sede"] }, { nome: "Poços de Ferrovale", nv: [45, 48] as [number, number], ids: ["foguista", "goblin-porta", "troll-carga", "diabrete", "salamandra-caldeira", "lacraia-ferro", "draco-cinza", "dois-turnos", "fornalho", "mil-rebites", "dona-cinza"] }, { nome: "Castelo dos Desertores", nv: [38, 40] as [number, number], ids: ["sentinela-cerco", "piqueiro", "besteiro-seteira", "racionado", "caldeireiro", "ganso-guarda", "escorpiao-muralha", "fabricio", "quadrado", "anselma", "tomas"] }, { nome: "Casulos do Breu", nv: [33, 35] as [number, number], ids: ["aranhico", "cordoeira", "perdigueiro", "cacador-dormindo", "armadeiro", "mal-acordado", "carretel-solto", "gaspar", "quirino", "rendeira", "leocadia"] }, { nome: "Serraria Velha", nv: [30, 32] as [number, number], ids: ["serrador", "breeiro", "vigia-dentro", "cupim-soldado", "serragem-viva", "lamina-solta", "caixao-raiz", "tiburcio", "barroso", "dorvalina", "olegario"] }, { nome: "Moinho Submerso", nv: [34, 37] as [number, number], ids: ["enfarinhado", "ensacadora", "rebolo", "massa-azeda", "pitu-loca", "bagre-andejo", "balbina", "casal", "cevado", "damasia"] }, { nome: "Cripta da Vila Velha", nv: [20, 22] as [number, number], ids: ["traca-mortalha", "cera-viva", "finado", "irmao-vela", "coralista", "jacente", "elias", "mortalha", "celestino", "honorio"] }, { nome: "Esconderijo dos Bandidos", nv: [23, 25] as [number, number], ids: ["carcereiro-falso", "mastim-cela", "besteiro-tocaia", "arrombador", "moedeiro", "homem-bau", "trinco", "cunha", "nalva", "brites"] }, { nome: "Fortim Abandonado", nv: [25, 28] as [number, number], ids: ["vigia-forasteiro", "arqueiro-forasteiro", "lacador-forasteiro", "tecela-forasteira", "cavador-forasteiro", "cabra-cega", "boldo", "sarnai", "baio", "arslan"] }, { nome: "Celeiro Abandonado", nv: [17, 20] as [number, number], ids: ["ratazana-silo", "ratazana-inchada", "peao-endoidado", "miliciano-endoidado", "besteiro-endoidado", "cabo-endoidado", "joao-palha", "barriguda", "rangel"] }, { nome: "Mina do Corvo", nv: [14, 18] as [number, number], ids: ["barrileiro", "mineiro-soterrado", "carregador-soterrado", "corvo-mina", "preso-ambar", "pavio", "brandao", "cala-bico"] }];
// quem só aparece por causa de outro
const small = { drops: { gold: 0.2, potHp: 0.04, potMp: 0.03, equip: 0.01, refine: 0.02 } };
add("golem-sal-menor", "Lasca de Golem", "comum", [36, 44], "Metade de um golem de sal", [], {}, { body: "golem-sal", scale: 0.62, hp: 0.36, atk: 0.75, def: 1.3, xp: 0.3, ...small });
add("aranhico-novo", "Aranhiço", "enxame", [33, 35], "Morava no carretel", [], {}, { ...CASULOS, body: "aranhico", scale: 0.78, hp: 0.35, xp: 0.2, ...small });
add("massa-menor", "Naco de Massa", "enxame", [34, 36], "Um pedaço da massa, ainda crescendo", [], {}, { ...MOINHO, body: "massa-azeda", scale: 0.62, hp: 0.4, xp: 0.25, ...small });
add("cavaleiro-a-pe", "Cavaleiro Derrubado", "comum", [52, 60], "Perdeu o lobo, não a briga", [arco(1.4)], {}, { body: "cacador-gelo", scale: 0.95, hp: 0.6, xp: 0.35, ...small });
add("morto-raso", "Morto de Cova Rasa", "comum", [78, 88], "Levantado pelo Zelador", [], {}, { body: "aldeao-corrompido", undead: true, hp: 0.5, speed: 2, xp: 0.2, ...small });
add("cobaia-solta", "Cobaia Solta", "gigante", [88, 96], "O que estava dentro dela", [volta(1.6, 1, { w: 0.9 }), pula(1.5, 4)], { rage: [0.3, 1.3] }, { body: "gorila", tint: "#a8ff8a", scale: 1.05, hp: 1.05, xp: 1.3 });
add("gosma-menor", "Gosma Pequena", "enxame", [88, 96], "Metade de uma gosma", [], {}, { body: "gosma", scale: 0.62, hp: 0.4, xp: 0.25, ...small });

// Raros: o parente mais forte da espécie, com cor, tamanho e um golpe só dele. `RAROS` guarda de quem ele vem;
// a montagem final fica em monsters.ts, porque dois deles são do Vale e já existiam.
export const RAROS = MAPAS.flatMap((m) => m.raros.map(([id, name, from, o]) => ({ id, name, from, map: m.nome, top: m.nv[1], o })));
export function rarify(base: MonsterTpl, r: (typeof RAROS)[number]): MonsterTpl {
  const { m, tr, ...o } = r.o, moves = [...(base.moves ?? []), ...(m ? [m] : [])].map((q) => ({ ...q, every: [q.every[0] * 0.8, q.every[1] * 0.8] as [number, number] }));
  const L = Math.max(1, r.top - 1);
  return { ...base, id: r.id, name: r.name, map: r.map, rare: true, body: base.body ?? base.id, levels: [L, L], hp: base.hp * 5.5, atk: base.atk * 1.22, def: base.def * 1.15, scale: base.scale * 1.28, attackCd: [base.attackCd[0] * 0.9, base.attackCd[1] * 0.9], moves, t: { ...base.t, ...tr, flee: undefined, twin: base.t?.twin }, how: `Raro. ${base.how ?? ""}`, xp: base.xp * 7, drops: { gold: 1, potHp: 1, potMp: 0.6, equip: 1, refine: 0.9 }, ...o };
}
