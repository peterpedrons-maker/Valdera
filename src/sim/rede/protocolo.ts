import type { CharacterData } from "../character";
import { aparenciaVale, type Aparencia } from "../data/aparencia";
import { CLASSES } from "../data/classes";
import type { Aviso, Banca, Brasao, Ficha, Papel, Pedido, Visao } from "../social/tipos";
import { ehLado, type Lado } from "../faccoes";
import type { ClassId, EquipSlot, ItemInstance } from "../types";
import type { Resposta } from "../acoes";
import type { Quadro, Quer } from "./foto";

// PROTOCOLO DO ONLINE (ONLINE.md). O que viaja entre o jogo e o servidor, em JSON por WebSocket. O jogo manda `DoJogo`, o servidor manda `DoServidor`.
// Regra: o que chega do jogo é um pedido, nunca um fato. Quem lê aqui confere tipo, tamanho e limite antes de usar.
export const VERSAO = 5; // muda quando o jogo antigo deixa de entender o servidor
export const PASSO_MS = 100; // de quanto em quanto tempo saem as posições
export const VISTA = 26; // até quantos quadrados se enxerga outro jogador
export const VEL_MAX = 11; // quadrados por segundo: a montaria mais rápida com folga. Acima disso o servidor puxa de volta
export const BONECOS_MAX = 8;
export const NOME = /^[A-Za-zÀ-ÖØ-öø-ÿ]{3,14}$/, LOGIN = /^[a-z0-9_.-]{3,24}$/;
export const SENHA_MIN = 8, SENHA_MAX = 128, MSG_MAX = 96 * 1024;

export interface Boneco { id: string; nome: string; cls: ClassId; nv: number; ap?: Aparencia; fant?: string | null; equip: Partial<Record<EquipSlot, ItemInstance>>; mapa: string }
// o que se vê de quem está por perto: chega uma vez, quando entra na vista
export interface Perto { id: string; nome: string; titulo?: string | null; cls: ClassId; nv: number; ap?: Aparencia; fant?: string | null; equip: Partial<Record<EquipSlot, ItemInstance>>; guilda: { nome: string; sigla: string; brasao: Brasao } | null; banca: string | null; x: number; z: number; lado: number; montaria: string | null; fac?: Lado | null; pat?: number; rep?: number }
// quem é quem no servidor: a lista já vem do maior nível pro menor (a: inimigos, c: chefes, pct: quanto falta do nível)
export interface LinhaRank { id: string; nome: string; cls: ClassId; ap?: Aparencia; nv: number; pct: number; sigla: string | null; a: number; c: number; h?: number; fac?: Lado | null; on: boolean }
export interface Ranking { em: number; gente: LinhaRank[]; guildas: { nome: string; sigla: string; brasao: Brasao; nv: number; xp: number; membros: number }[] }
export type Passo = [id: string, x: number, z: number, lado: number, anda: 0 | 1, vida: number, golpe: number]; // vida em 0 a 100

export type DoJogo =
  | { t: "oi"; versao: number }
  | { t: "conta.cria"; login: string; senha: string; convite?: string } | { t: "conta.entra"; login: string; senha: string } | { t: "conta.volta"; chave: string } | { t: "conta.sai" }
  | { t: "conta.resgata"; login: string; codigo: string; senha: string } // esqueceu a senha: o código que apareceu ao criar a conta
  | { t: "conta.senha"; atual: string; senha: string } | { t: "conta.codigo"; senha: string } // trocar a senha; pedir um código de resgate novo
  | { t: "boneco.cria"; nome: string; cls: ClassId; ap?: Aparencia } | { t: "boneco.apaga"; id: string; nome: string } | { t: "boneco.entra"; id: string } | { t: "boneco.sai" }
  | { t: "ando"; mapa: string; x: number; z: number; lado: number; anda: boolean; golpe: number; montaria: string | null; lugar: string; cidade: boolean; hp: number; mp: number }
  | { t: "pisa"; e: number; l: [number, number][] } | { t: "quer"; q: Quer } // a luta: por onde pisei e o que quero (servidor/luta.ts)
  | { t: "faz"; n: number; a: string; args: unknown[] } // loja, mochila, ofício, missão (acoes.ts); volta `feito` com o mesmo número
  | { t: "guarda"; rev: number; d: CharacterData } // só nas provas do servidor (ensaio)
  | { t: "social"; p: Pedido } | { t: "barraca.ve"; id: string } | { t: "ranking" }
  // caixa-preta: a tela engasgou numa luta de chefe. `jogo`: quanto disso foi conta do jogo; o resto é placa de vídeo ou navegador. Só pra servidor que avisou no `oi` que entende
  | { t: "tranco"; ms: number; jogo: number; chefe: string; ev: string; prog: number; obj: number; nivel: number; fps: number; placa: string }
  | { t: "ping"; n: number };

export type DoServidor =
  | { t: "oi"; versao: number; ensaio: boolean; convite: boolean; tranco?: boolean; faccoes?: boolean; teste?: boolean } // convite: só cria conta quem tem um
  | { t: "erro"; de: string; texto: string }
  | { t: "conta"; chave: string; login: string; bonecos: Boneco[]; resgate?: string } | { t: "fora"; texto: string }
  | { t: "ajustes"; a: Record<string, number | string>; dono: boolean } // os números que o dono mudou (ajustes.ts): chega antes de entrar no mundo e a cada mudança
  | { t: "dentro"; eu: string; rev: number; d: CharacterData; hora: number }
  | { t: "bolsa"; rev: number; gold: number; inv: CharacterData["inv"]; uidSeq: number } // a mochila mudou lá: o jogo troca a dele por esta
  | { t: "rev"; rev: number }
  | { t: "chega"; gente: Perto[] } | { t: "some"; ids: string[] } | { t: "passos"; l: Passo[] }
  | { t: "q"; q: Quadro } | { t: "feito"; n: number; r: Resposta }
  | { t: "grupo"; l: { id: string; x: number; z: number; mapa: string; lugar: string; hp: number; hpMax: number; mp: number; mpMax: number }[] } // os companheiros, de segundo em segundo
  | { t: "ranking"; r: Ranking }
  | { t: "volta"; x: number; z: number } // andou mais do que dava: fica onde o servidor diz
  | { t: "aviso"; a: Aviso } | { t: "visao"; v: Visao } | { t: "barraca"; b: Banca | null }
  | { t: "reinicio"; em: number } // o servidor fecha pra atualizar daqui a tantos segundos
  | { t: "pong"; n: number };

const tem = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);
const num = (v: unknown, a: number, b: number) => typeof v === "number" && Number.isFinite(v) && v >= a && v <= b, txt = (v: unknown, m: number) => typeof v === "string" && v.length <= m;
const obj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
// forma de cada pedido social: nome do campo → teste. Quem não passa aqui nem chega na Central
const id = (v: unknown) => txt(v, 64), nome = (v: unknown) => txt(v, 40), n = (v: unknown) => num(v, 0, 1e12), bool = (v: unknown) => typeof v === "boolean", brasao = (v: unknown) => obj(v) && ["forma", "campo", "c1", "c2", "simbolo", "cs"].every((k) => num(v[k], 0, 64));
const talvez = (f: (v: unknown) => boolean) => (v: unknown) => v === undefined || f(v), papel = (v: unknown) => ["tanque", "suporte", "atacante"].includes(v as Papel);
const FORMA: Record<Pedido["t"], Record<string, (v: unknown) => boolean>> = {
  "grupo.convida": { nome }, "grupo.sai": {}, "grupo.expulsa": { id }, "grupo.lider": { id }, "grupo.papel": { papel }, "grupo.saque": { saque: (v) => txt(v, 12) }, "grupo.modo": { modo: (v) => txt(v, 12) },
  "anuncio.poe": { alvo: (v) => txt(v, 80), nota: (v) => txt(v, 140), quer: (v) => obj(v) && ["tanque", "suporte", "atacante"].every((k) => num(v[k], 0, 9)) }, "anuncio.tira": {}, "anuncio.pede": { id: n },
  "fila.entra": { quais: (v) => Array.isArray(v) && v.length <= 20 && v.every((q) => txt(q, 24)) }, "fila.sai": {}, "fila.responde": { sim: bool }, "masmorra.sai": {},
  "arena.ve": {}, "arena.entra": { modo: (v) => v === "1v1" || v === "2v2", dupla: talvez(bool) }, "arena.sai": {}, "arena.responde": { sim: bool }, "arena.desiste": {}, "arena.compra": { id: (v) => txt(v, 40) },
  convite: { id: n, sim: bool }, "amigo.pede": { nome }, "amigo.tira": { id }, "amigo.nota": { id, nota: (v) => txt(v, 200) }, ignora: { nome, sim: bool },
  "guilda.cria": { nome, sigla: (v) => txt(v, 8), brasao }, "guilda.convida": { nome }, "guilda.sai": {}, "guilda.dissolve": {}, "guilda.expulsa": { id }, "guilda.cargo": { id, cargo: (v) => txt(v, 12) }, "guilda.recado": { texto: (v) => txt(v, 400) }, "guilda.brasao": { brasao }, "guilda.doa": { pct: (v) => num(v, 0, 100) },
  "faccao.ve": {}, "faccao.jura": { lado: ehLado }, "faccao.soldo": {},
  "duelo.pede": { id }, "duelo.desiste": {},
  "troca.pede": { id }, "troca.poe": { uid: id, qtd: talvez(n) }, "troca.tira": { uid: id }, "troca.ouro": { n }, "troca.trava": {}, "troca.confirma": {}, "troca.cancela": {},
  "barraca.abre": { nome, itens: (v) => Array.isArray(v) && v.length <= 12 && v.every((q) => obj(q) && id(q.uid) && n(q.preco)) }, "barraca.fecha": {}, "barraca.compra": { dono: id, uid: id, qtd: n },
  "leilao.ve": { rev: n }, "leilao.poe": { uid: talvez(id), rec: talvez((v) => txt(v, 40)), qtd: n, preco: n, horas: talvez(n) }, "leilao.compra": { id: n, qtd: n, preco: n }, "leilao.tira": { id: n }, "leilao.saca": {},
  sorteio: { id: n, quer: bool }, fala: { canal: (v) => txt(v, 12), texto: (v) => txt(v, 400), para: talvez(nome), itens: talvez((v) => Array.isArray(v) && v.length <= 3 && v.every(id)) },
};
export function pedidoVale(p: unknown): p is Pedido {
  if (!obj(p) || typeof p.t !== "string" || !tem(FORMA, p.t)) return false;
  return Object.entries(FORMA[p.t as Pedido["t"]]).every(([k, f]) => f(p[k]));
}
// nomes que todo objeto do JavaScript já tem ("constructor", "__proto__"…): nenhum código do jogo se chama assim, e com um deles dá pra enganar uma tabela
const magico = (v: unknown) => typeof v === "string" && v in Object.prototype;
// até onde vai o mundo, com folga pra muitos mapas novos. Já foi 4.000 em `ando`, com Altamonte em 6.800: quem entrava lá era tomado por trapaceiro e perdia a ligação.
// É só pra barrar número absurdo (quem confere passo por passo é a luta), então tem que ser UM limite só, bem maior que o mapa mais longe (npm run online confere todos)
const MUNDO = 60000, longe = (v: unknown) => num(v, -MUNDO, MUNDO);
const cel = (v: unknown) => longe(v) && Number.isInteger(v);
const QUER: Record<Quer["k"], (q: Record<string, unknown>) => boolean> = {
  manso: (q) => typeof q.v === "boolean", postura: (q) => txt(q.p, 20), alvo: (q) => (q.id === null || num(q.id, -1e12, 1e12)) && (q.so === undefined || typeof q.so === "boolean"), cast: (q) => txt(q.id, 40) && ((q.x === undefined && q.z === undefined) || (longe(q.x) && longe(q.z))), para: () => true, pocao: (q) => txt(q.id, 40), monta: () => true, apeia: () => true,
  pega: (q) => num(q.c, 0, 1e12) && txt(q.q, 64), colhe: (q) => num(q.p, 0, 1e12) && talvez(bool)(q.corpo), tudo: () => true, acorda: () => true, levanta: () => true, amigo: (q) => q.id === null || id(q.id),
};
const CAMPOS: Record<DoJogo["t"], (m: Record<string, unknown>) => boolean> = {
  oi: (m) => num(m.versao, 0, 1e6), "conta.cria": (m) => txt(m.login, 64) && txt(m.senha, 1024) && (m.convite === undefined || txt(m.convite, 40)),
  "conta.resgata": (m) => txt(m.login, 64) && txt(m.codigo, 40) && txt(m.senha, 1024), "conta.senha": (m) => txt(m.atual, 1024) && txt(m.senha, 1024), "conta.codigo": (m) => txt(m.senha, 1024),
  "conta.entra": (m) => txt(m.login, 64) && txt(m.senha, 1024), "conta.volta": (m) => txt(m.chave, 128), "conta.sai": () => true,
  "boneco.cria": (m) => txt(m.nome, 40) && typeof m.cls === "string" && tem(CLASSES, m.cls) && (m.ap === undefined || aparenciaVale(m.ap)), "boneco.apaga": (m) => id(m.id) && nome(m.nome), "boneco.entra": (m) => id(m.id), "boneco.sai": () => true,
  ando: (m) => txt(m.mapa, 24) && longe(m.x) && longe(m.z) && num(m.lado, -100, 100) && bool(m.anda) && num(m.golpe, 0, 1e9) && (m.montaria === null || txt(m.montaria, 40)) && txt(m.lugar, 60) && bool(m.cidade) && num(m.hp, 0, 1e7) && num(m.mp, 0, 1e7),
  pisa: (m) => num(m.e, 0, 1e12) && Array.isArray(m.l) && m.l.length <= 8 && m.l.every((q) => Array.isArray(q) && q.length === 2 && cel(q[0]) && cel(q[1])), quer: (m) => obj(m.q) && typeof m.q.k === "string" && tem(QUER, m.q.k) && !Object.values(m.q).some(magico) && QUER[m.q.k as Quer["k"]](m.q),
  faz: (m) => num(m.n, 0, 1e12) && txt(m.a, 24) && Array.isArray(m.args) && m.args.length <= 6 && m.args.every((q) => !magico(q) && (q === null || ["string", "number", "boolean"].includes(typeof q))),
  guarda: (m) => num(m.rev, 0, 1e12) && obj(m.d), social: (m) => pedidoVale(m.p), "barraca.ve": (m) => id(m.id), tranco: (m) => ["ms", "jogo", "prog", "obj", "nivel", "fps"].every((k) => num(m[k], 0, 1e6)) && txt(m.chefe, 40) && txt(m.ev, 160) && txt(m.placa, 80), ranking: () => true, ping: (m) => num(m.n, 0, 1e12),
};
export function leDoJogo(cru: string): DoJogo | null {
  if (cru.length > MSG_MAX) return null;
  let m: unknown;
  try { m = JSON.parse(cru); } catch { return null; }
  if (!obj(m) || typeof m.t !== "string" || !tem(CAMPOS, m.t) || !CAMPOS[m.t as DoJogo["t"]](m)) return null;
  return m as unknown as DoJogo;
}
export const fichaVista = (f: Ficha): Pick<Perto, "id" | "nome" | "titulo" | "cls" | "nv" | "ap" | "fant" | "equip" | "fac" | "pat" | "rep"> => ({ id: f.id, nome: f.nome, titulo: f.titulo ?? null, cls: f.cls, nv: f.nv, ap: f.ap, fant: f.fant ?? null, equip: f.equip, fac: f.fac ?? null, pat: f.pat ?? 0, rep: f.rep ?? 0 });
