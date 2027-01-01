import type { ModoMasmorra } from "../data/grupo";
import type { Aparencia } from "../data/aparencia";
import type { Lado as Faccao } from "../faccoes";
import type { ArenaAqui, ArenaVista, ModoArena } from "./arena";
import type { GuerraVista } from "./guerra";
import type { ClassId, EquipSlot, InvEntry, ItemInstance } from "../types";

// SOCIAL (SOCIAL.md). O que circula entre quem joga e a Central. O jogo só faz `Pedido`; quem decide é a Central, que responde com `Aviso` e com
// a `Visao` nova de cada um. Hoje a Central roda dentro do jogo; no online ela roda no servidor e estes mesmos tipos viajam pela rede.
export type Papel = "tanque" | "suporte" | "atacante";
export type Saque = "livre" | "rodizio" | "dado";
// geral: todo mundo que está jogando, é o que sai quando se digita. local: só quem está na tela
export type Canal = "geral" | "local" | "grupo" | "guilda" | "faccao" | "sussurro" | "comercio" | "sistema";
export type Cargo = "mestre" | "oficial" | "veterano" | "membro" | "recruta";
export interface Brasao { forma: number; campo: number; c1: number; c2: number; simbolo: number; cs: number }

// o que todo mundo pode ver de um jogador
export interface Ficha {
  id: string;
  nome: string;
  titulo?: string | null; // o título de conquista que ele escolheu levar junto do nome
  cls: ClassId;
  ap?: Aparencia;
  fant?: string | null; // a fantasia vestida
  nv: number;
  papel: Papel;
  online: boolean;
  visto: number; // última vez que esteve no mundo (ms)
  mapa: string; // o mapa em que está: só se troca ou se cura quem está no mesmo
  lugar: string; // o nome do lugar, pra ler na lista
  cidade: boolean; // está numa cidade: é onde se abre barraca
  x: number; z: number;
  fac?: Faccao | null; pat?: number; rep?: number; // facção, patente e o degrau da reputação (faccoes.ts)
  hp: number; hpMax: number; mp: number; mpMax: number;
  equip: Partial<Record<EquipSlot, ItemInstance>>;
}
// o que é do jogador e a Central mexe por ele: numa troca, os dois lados mudam juntos ou não muda nada
export interface Bolsa { d: { gold: number; inv: InvEntry[]; rec?: Record<string, number>; equip?: Partial<Record<EquipSlot, ItemInstance>>; cofre?: { inv: InvEntry[] }; level?: number; fac?: Faccao; facEm?: number; honra?: number; rep?: number; gm?: true }; uid(): string }

export interface Convite { id: number; tipo: "grupo" | "guilda" | "amigo" | "troca" | "pedido" | "duelo"; de: string; nome: string; texto: string; ate: number; total: number; guilda?: string }
export interface Membro { id: string; cargo: Cargo; doou: number; entrou: number; pct: number }
export interface Guilda { id: string; nome: string; sigla: string; brasao: Brasao; recado: string; xp: number; membros: Membro[]; livro: { q: number; texto: string }[] }
export interface Grupo { id: number; lider: string; membros: string[]; saque: Saque; vez: number; modo: ModoMasmorra }
export interface Anuncio { id: number; dono: string; alvo: string; nota: string; quer: Record<Papel, number>; ate: number }
export interface Lado { ouro: number; itens: ItemInstance[]; travou: boolean; confirmou: boolean }
export interface Troca { id: number; a: string; b: string; lados: Record<string, Lado>; mexeu: number }
export interface Banca { dono: string; nome: string; itens: { item: ItemInstance; preco: number }[]; vendeu: number; livro: string[] }
// LEILÃO: a coisa sai da mochila e fica com o leiloeiro, de dono ausente ou não. `preco`: o de cada um. `rec`: recurso do saco, que não é item de mochila
export interface Lote { id: number; dono: string; nome: string; cls?: Ficha["cls"]; nv?: number; item?: ItemInstance; rec?: string; qtd: number; preco: number }
export interface Gaveta { ouro: number; itens: ItemInstance[]; rec: Record<string, number>; livro: string[] } // o que o leiloeiro guarda pra você: venda, sobra, anúncio que venceu
export interface Pregao { rev: number; lotes: Lote[]; gaveta: Gaveta }
export interface Sorteio { id: number; item: ItemInstance; ate: number; total: number; votos: Record<string, "quer" | "passa">; entre: string[] }

export type Pedido =
  | { t: "grupo.convida"; nome: string }
  | { t: "grupo.sai" } | { t: "grupo.expulsa" | "grupo.lider"; id: string }
  | { t: "grupo.papel"; papel: Papel } | { t: "grupo.saque"; saque: Saque } | { t: "grupo.modo"; modo: ModoMasmorra }
  | { t: "anuncio.poe"; alvo: string; nota: string; quer: Record<Papel, number> } | { t: "anuncio.tira" } | { t: "anuncio.pede"; id: number }
  | { t: "convite"; id: number; sim: boolean }
  | { t: "fila.entra"; quais: string[]; completa?: boolean } | { t: "fila.sai" } | { t: "fila.responde"; sim: boolean } | { t: "masmorra.sai" } // masmorra de grupo (fila.ts)
  | { t: "arena.ve" } | { t: "arena.entra"; modo: ModoArena; dupla?: boolean } | { t: "arena.sai" } | { t: "arena.responde"; sim: boolean } | { t: "arena.desiste" } | { t: "arena.compra"; id: string } // arena de PvP (arena.ts). `dupla`: com a outra pessoa do grupo
  | { t: "amigo.pede"; nome: string } | { t: "amigo.tira"; id: string } | { t: "amigo.nota"; id: string; nota: string } | { t: "ignora"; nome: string; sim: boolean }
  | { t: "guilda.cria"; nome: string; sigla: string; brasao: Brasao } | { t: "guilda.convida"; nome: string } | { t: "guilda.sai" } | { t: "guilda.dissolve" }
  | { t: "guilda.expulsa"; id: string } | { t: "guilda.cargo"; id: string; cargo: Cargo } | { t: "guilda.recado"; texto: string } | { t: "guilda.brasao"; brasao: Brasao } | { t: "guilda.doa"; pct: number }
  | { t: "faccao.ve" } | { t: "faccao.jura"; lado: Faccao } | { t: "faccao.soldo" }
  | { t: "duelo.pede"; id: string } | { t: "duelo.desiste" }
  | { t: "troca.pede"; id: string } | { t: "troca.poe"; uid: string; qtd?: number } | { t: "troca.tira"; uid: string } | { t: "troca.ouro"; n: number } | { t: "troca.trava" } | { t: "troca.confirma" } | { t: "troca.cancela" }
  | { t: "barraca.abre"; nome: string; itens: { uid: string; preco: number }[] } | { t: "barraca.fecha" } | { t: "barraca.compra"; dono: string; uid: string; qtd: number }
  | { t: "leilao.ve"; rev: number } | { t: "leilao.poe"; uid?: string; rec?: string; qtd: number; preco: number; horas?: number } | { t: "leilao.compra"; id: number; qtd: number; preco: number } | { t: "leilao.tira"; id: number } | { t: "leilao.saca" }
  | { t: "sorteio"; id: number; quer: boolean }
  | { t: "fala"; canal: Canal; texto: string; para?: string; itens?: string[] }; // itens: os uids do que se está mostrando

export type Aviso =
  | { t: "texto"; canal: Canal; de?: string; nome?: string; texto: string; meu?: boolean; para?: string; itens?: ItemInstance[]; grande?: boolean } // grande: anúncio do dono do servidor, no meio da tela
  | { t: "erro"; texto: string }
  | { t: "leilao"; p: Pregao }
  | { t: "guerra"; g: GuerraVista }
  | { t: "arena"; a: ArenaVista }
  | { t: "bolsa" } // o ouro ou a mochila mudaram
  | { t: "toque"; som: "convite" | "entrou" | "saiu" | "moeda" | "fecha" | "dado" | "carta" };

// tudo o que a janela de um jogador precisa mostrar
export interface Visao {
  eu: Ficha;
  grupo: { lider: string; saque: Saque; modo: ModoMasmorra; membros: Ficha[] } | null;
  amigos: (Ficha & { nota: string; guilda: string | null })[];
  ignorados: { id: string; nome: string }[];
  guilda: (Omit<Guilda, "membros"> & { nv: number; falta: [number, number]; vagas: number; membros: (Membro & { f: Ficha })[]; meu: Membro }) | null;
  convites: Convite[];
  anuncios: (Anuncio & { nome: string; cls: ClassId; nv: number; tem: number; meu: boolean })[];
  troca: { com: Ficha; meu: Lado; dele: Lado; espera: number } | null;
  banca: Banca | null;
  sorteios: Sorteio[];
  // masmorra de grupo: a fila em que se está, a chamada pra responder, e a cópia em que se está dentro
  fila: { quais: string[]; desde: number; junto: number; completa?: boolean; tem: Record<Papel, number> } | null;
  chamada: { n: number; qual: string; ate: number; total: number; respondi: boolean; quem: { papel: Papel; sim: boolean }[] } | null;
  dentro: string | null;
  arena?: ArenaAqui; // a fila da arena e a chamada. Servidor de antes não manda
}
