import { AJ, VEZ, type Valor } from "./data/aj";
import { POCAO_GRUPO_S, POCAO_S } from "./data/grupo";
import { ITEM_TPL } from "./data/items";
import { MONSTERS } from "./data/monsters";
import { SKILL, type Skill } from "./data/skills";
import { CLASSES } from "./data/classes";
import { ZONAS } from "./data/lugares";
import { lugarDaMissao } from "./data/objetivo";
import { type Mapa } from "./data/passagens";
import { PEOPLE, QUESTS, eAlvo, verDaMissao, type Quest } from "./data/people";
import type { SpawnZone } from "./data/spots";
import { VERSOES, comVer, meio, refazVersoes, verDe } from "./data/versoes";
import { MAX_LEVEL } from "./progression";

// MODO ADMIN (dono, 02/01/2027: "um modo admin onde eu consiga mover todos os valores que eu achar necessário"). Cada número mudado é uma chave com um valor, por cima das tabelas:
//   m/lobo/atk   quantas vezes o ataque do lobo (a conta do nível continua valendo)      t/lobo/speed   o valor escrito na ficha dele
//   h/bola/power a habilidade                                                            i/montante-ferro/atk   o item
//   x/30         a XP pra sair do 30                                                     c/mago/vida e g/ouro   a classe e o jogo inteiro
// Texto e lista valem igual:
//   q/lobos/title, q/lobos/alvo ("lobo@1")   a missão      n/abc   uma missão criada aqui      p/nilo/sells   o que o morador vende
//   z/campina/respawn   o lugar de caça      v/lobo/0   o nome de uma versão da espécie        t, h, i com name e desc   os nomes e as descrições
// Quem guarda, confere e espalha é o servidor; só a conta do dono pede. Tirar a chave devolve o número original. O jogo de um só não tem nada disto.
export interface Campo { k: string; nome: string; un?: "%" | "s" | "×"; max?: number; int?: boolean }
export const DO_BICHO: Campo[] = [{ k: "hp", nome: "Vida" }, { k: "atk", nome: "Ataque" }, { k: "def", nome: "Armadura" }, { k: "res", nome: "Resistência mágica" }, { k: "acc", nome: "Precisão" }, { k: "eva", nome: "Esquiva" }, { k: "xp", nome: "XP" }];
export const DA_FICHA: Campo[] = [{ k: "speed", nome: "Velocidade", max: 12 }, { k: "aggro", nome: "De quantos quadrados percebe", max: 30 }, { k: "gold", nome: "Chance de ouro", un: "%", max: 1 }, { k: "equip", nome: "Chance de equipamento", un: "%", max: 1 }, { k: "refine", nome: "Chance de pedra", un: "%", max: 1 }, { k: "potHp", nome: "Chance de poção", un: "%", max: 1 }, { k: "cd0", nome: "Entre golpes, no mínimo", un: "s", max: 30 }, { k: "cd1", nome: "Entre golpes, no máximo", un: "s", max: 30 }, { k: "windup", nome: "Aviso antes do golpe", un: "s", max: 5 }, { k: "power", nome: "Força do golpe comum", un: "%", max: 20 }, { k: "reach", nome: "Alcance do golpe", max: 12 }];
export const DA_HABILIDADE: Campo[] = [{ k: "power", nome: "Dano", un: "%", max: 50 }, { k: "hits", nome: "Golpes", max: 20, int: true }, { k: "dot", nome: "Dano aos poucos", un: "%", max: 50 }, { k: "val0", nome: "Efeito no nível 1 dela" }, { k: "val1", nome: "Efeito no nível 19 dela" }, { k: "cd", nome: "Recarga", un: "s", max: 7200 }, { k: "dur", nome: "Duração", un: "s", max: 7200 }, { k: "conj", nome: "Tempo de conjurar", un: "s", max: 20 }, { k: "mp", nome: "Mana", max: 1000, int: true }, { k: "imp", nome: "Ímpeto", max: 100, int: true }, { k: "range", nome: "Alcance", max: 12, int: true }, { k: "r", nome: "Raio da área", max: 8, int: true }, { k: "stun", nome: "Atordoa", un: "s", max: 20 }, { k: "slow", nome: "Deixa lento", un: "s", max: 30 }, { k: "root", nome: "Prende", un: "s", max: 20 }];
export const DO_ITEM: Campo[] = [{ k: "price", nome: "Preço base" }, { k: "level", nome: "Nível", max: 100, int: true }, { k: "time", nome: "Segundos entre golpes", un: "s", max: 6 }, { k: "healHp", nome: "Vida que recupera" }, { k: "healMp", nome: "Mana que recupera" }, { k: "for", nome: "Pede Força", int: true, max: 999 }, { k: "vit", nome: "Pede Vitalidade", int: true, max: 999 }, { k: "des", nome: "Pede Destreza", int: true, max: 999 }, { k: "int", nome: "Pede Inteligência", int: true, max: 999 }];
export const DA_CLASSE: Campo[] = [{ k: "vida", nome: "Vida", un: "×" }, { k: "dano", nome: "Ataque", un: "×" }, { k: "def", nome: "Armadura", un: "×" }, { k: "res", nome: "Resistência mágica", un: "×" }];
export const GERAL: (Campo & { sem: number; diz: string })[] = [
  { k: "xp-inimigo", nome: "XP dos inimigos", un: "×", sem: 1, diz: "Quanto rende derrubar inimigo" }, { k: "xp-missao", nome: "XP das missões", un: "×", sem: 1, diz: "" }, { k: "xp-nivel", nome: "XP pedida pra subir de nível", un: "×", sem: 1, diz: "Vale pros níveis que você não mudou um a um" },
  { k: "ouro", nome: "Ouro que cai", un: "×", sem: 1, diz: "" }, { k: "ouro-missao", nome: "Ouro das missões", un: "×", sem: 1, diz: "" }, { k: "itens", nome: "Equipamento que cai", un: "×", sem: 1, diz: "" }, { k: "raros", nome: "Heroico e lendário", un: "×", sem: 1, diz: "Quantas vezes mais chance" },
  { k: "venda", nome: "Ouro ao vender", un: "×", sem: 1, diz: "Peças, no comerciante" }, { k: "compra", nome: "Preço das lojas", un: "×", sem: 1, diz: "" }, { k: "refino", nome: "Chance de aprimorar", un: "×", sem: 1, diz: "" },
  { k: "comum-vida", nome: "Inimigo comum: vida", un: "×", sem: 1, diz: "" }, { k: "comum-atk", nome: "Inimigo comum: ataque", un: "×", sem: 1, diz: "" }, { k: "chefe-vida", nome: "Chefe: vida", un: "×", sem: 1, diz: "" }, { k: "chefe-atk", nome: "Chefe: ataque", un: "×", sem: 1, diz: "" },
  { k: "grupo-vida", nome: "Masmorra de grupo: vida", un: "×", sem: 1, diz: "Os do portal, por cima do que já têm" }, { k: "grupo-atk", nome: "Masmorra de grupo: ataque", un: "×", sem: 1, diz: "" }, { k: "pocao", nome: "Espera entre poções de vida", un: "s", sem: POCAO_S, max: 120, diz: "" }, { k: "pocao-grupo", nome: "A mesma espera, em masmorra de grupo", un: "s", sem: POCAO_GRUPO_S, max: 120, diz: "" },
];
const DE: Record<string, Campo[]> = { m: DO_BICHO, t: DA_FICHA, h: DA_HABILIDADE, c: DA_CLASSE };
const tem = (o: object, k: string) => Object.prototype.hasOwnProperty.call(o, k);

// ------------------------------------------------------------------ missões
export const simples = (q: Quest) => !q.partes && !q.faz && !q.passos; // a de caça: dá pra trocar o alvo e a quantidade
export interface Alvo { v: string; nome: string; nv: [number, number]; mapas: Mapa[]; chefe: boolean }
const quemMora = (z: SpawnZone) => (z.mix ? z.mix.map(([i]) => i) : [z.monster]);
// quem pode ser alvo: toda espécie (e versão) que mora em algum lugar de caça aberto. "lobo@1" é a segunda versão do lobo
export function alvos(): Alvo[] {
  const r = new Map<string, Alvo>();
  for (const [m, l] of Object.entries(ZONAS) as [Mapa, SpawnZone[]][]) for (const z of l) if (!z.feroz) for (const id of quemMora(z)) {
    const t = comVer(id, verDe(id, meio(z))), v = `${id}@${verDe(id, meio(z))}`, a = r.get(v); if (!t) continue;
    if (!a) r.set(v, { v, nome: t.name, nv: [...z.levels] as [number, number], mapas: [m], chefe: !!t.boss }); else (a.nv = [Math.min(a.nv[0], z.levels[0]), Math.max(a.nv[1], z.levels[1])]), a.mapas.includes(m) || a.mapas.push(m);
  }
  return [...r.values()].sort((a, b) => a.nv[0] - b.nv[0] || a.nome.localeCompare(b.nome));
}
const moraEm = (q: Quest) => !simples(q) || Object.values(ZONAS).flat().some((z) => !z.feroz && quemMora(z).some((i) => eAlvo(q, i, verDe(i, meio(z))))) || !!lugarDaMissao(q, { x: 0, z: 0 });
const perdidas = () => QUESTS.filter((q) => !q.off && !moraEm(q)).map((q) => q.title);
// prêmio: "pocao-vida-p|5", "hands-milicia-*|1" (a peça da classe de quem recebe) ou nada
const premio = (t: string): [string, number] | undefined => { const [id, n] = t.split("|"); return id ? [id, Number(n)] : undefined; };
export const premioTxt = (p?: [string, number]) => (p ? `${p[0]}|${p[1]}` : "");
function premioVale(t: string): string | null {
  if (!t) return null; const p = premio(t)!, [id, n] = p; if (t.split("|").length !== 2 || !Number.isInteger(n) || n < 1 || n > 500) return "A quantidade do prêmio vai de 1 a 500.";
  if (!id.endsWith("*")) return tem(ITEM_TPL, id) ? null : "Esse item não existe.";
  return id.length > 2 && Object.keys(CLASSES).every((c) => Object.values(ITEM_TPL).some((e) => e.id.startsWith(id.slice(0, -1)) && e.classes?.includes(c as never))) ? null : "Esse conjunto não tem peça pra toda classe.";
}
// uma missão criada aqui viaja inteira, escrita em JSON
export interface Nova { dono: string; title: string; alvo: string; n: number; nv: number; xp: number; gold: number; item: string; ask: string; wait: string; thanks: string }
const TAM = { title: 60, ask: 400, wait: 200, thanks: 400 };
export function leNova(t: string): Nova | string {
  let o: Nova; try { o = JSON.parse(t) as Nova; } catch { return "A missão veio torta."; }
  if (!o || typeof o !== "object") return "A missão veio torta.";
  const l: Nova = { dono: String(o.dono), title: limpa(String(o.title ?? "")), alvo: String(o.alvo), n: Number(o.n), nv: Number(o.nv), xp: Number(o.xp), gold: Number(o.gold), item: String(o.item ?? ""), ask: limpa(String(o.ask ?? "")), wait: limpa(String(o.wait ?? "")), thanks: limpa(String(o.thanks ?? "")) };
  if (!tem(PEOPLE, l.dono)) return "Escolha quem dá a missão."; if (!l.title) return "A missão precisa de um nome."; if (!l.ask) return "Escreva o que a pessoa pede."; if (!l.thanks) return "Escreva o agradecimento.";
  for (const [k, n] of Object.entries(TAM)) if (l[k as "ask"].length > n) return `Texto comprido demais: até ${n} letras.`;
  if (!alvos().some((a) => a.v === l.alvo)) return "Escolha quem se derrota."; const int = (n: number, a: number, b: number) => Number.isInteger(n) && n >= a && n <= b;
  if (!int(l.n, 1, 999)) return "A quantidade vai de 1 a 999."; if (!int(l.nv, 1, MAX_LEVEL)) return `O nível vai de 1 a ${MAX_LEVEL}.`; if (!int(l.xp, 0, 1e9) || !int(l.gold, 0, 1e9)) return "XP e ouro são números inteiros, de 0 pra cima.";
  return premioVale(l.item) ?? l;
}
export const ID_NOVA = (k: string) => `adm-${k}`;
function poeNova(k: string, t: string | null) {
  const id = ID_NOVA(k), i = QUESTS.findIndex((q) => q.id === id), era = QUESTS[i], l = t === null ? null : leNova(t);
  for (const p of Object.values(PEOPLE)) if (p.novas?.some((q) => q.id === id)) { p.novas = p.novas.filter((q) => q.id !== id); if (!p.novas.length) delete p.novas; }
  if (!l || typeof l === "string") { if (era) QUESTS.splice(i, 1); return; }
  const [monster, ver] = l.alvo.split("@"), q: Quest = { id, nova: true, title: l.title, monster, ver: Number(ver), n: l.n, nv: l.nv, xp: l.xp, gold: l.gold, item: premio(l.item), ask: l.ask, wait: l.wait, thanks: l.thanks };
  if (era) Object.assign(era, q); else QUESTS.push(q);
  (PEOPLE[l.dono].novas ??= []).push(era ?? q);
}

// ------------------------------------------------------------------ lugares de caça
const CAMPOS_Z = ["respawn", "nv0", "nv1", "quem"];
export const lugarZ = (id: string): SpawnZone | undefined => Object.values(ZONAS).flat().find((z) => z.spot?.id === id);
const umSo = (z: SpawnZone) => `${z.monster}*${z.groupSize[1]}`, SO_UM = new Set(Object.values(ZONAS).flat().filter((z) => !z.mix)); // os que nasceram com uma espécie só
const bando = (z: SpawnZone) => (z.mix ? z.mix.map(([i, n]) => `${i}*${n}`).join(",") : umSo(z));
function bandoVale(t: string): string | null {
  const l = t.split(",").map((q) => q.split("*")); if (!l.length || l.some(([i, n]) => !tem(MONSTERS, i ?? "") || !Number.isInteger(Number(n)) || Number(n) < 1)) return "Escolha os inimigos da lista.";
  if (l.some(([i]) => MONSTERS[i].boss || MONSTERS[i].rare || MONSTERS[i].ver !== undefined || i === "boneco-treino")) return "Chefe e raro não entram em bando."; return l.reduce((s, [, n]) => s + Number(n), 0) <= 8 ? null : "Um bando tem no máximo 8.";
}

// ------------------------------------------------------------------ de onde se lê e onde se escreve o valor de verdade (trocado no lugar; o resto pergunta ao AJ na hora da conta)
type Lugar = { le(): Valor | undefined; poe(v: Valor | undefined): void };
function lugar(k: string): Lugar | null {
  const [a, id, c] = k.split("/"), campo = (o: Record<string, unknown>, q: string): Lugar => ({ le: () => o[q] as Valor | undefined, poe: (v) => void (v === undefined ? delete o[q] : (o[q] = v)) });
  if (a === "t") {
    const t = MONSTERS[id]; if (["gold", "equip", "refine", "potHp"].includes(c)) return { le: () => t.drops[c as "gold"], poe: (v) => void (t.drops = { ...t.drops, [c]: (v as number) ?? 0 }) };
    if (c === "cd0" || c === "cd1") { const i = c === "cd0" ? 0 : 1; return { le: () => t.attackCd[i], poe: (v) => void (t.attackCd = i ? [t.attackCd[0], v as number] : [v as number, t.attackCd[1]]) }; }
    return campo(t as never, c);
  }
  if (a === "h") { const s = SKILL[id]; return c === "val0" || c === "val1" ? { le: () => s.val?.[c === "val0" ? 0 : 1], poe: (v) => { if (s.val && v !== undefined) s.val = c === "val0" ? [v as number, s.val[1]] : [s.val[0], v as number]; } } : campo(s as never, c); }
  if (a === "i") {
    const t = ITEM_TPL[id]; if (["price", "level", "name", "desc"].includes(c)) return campo(t as never, c);
    if (c === "time") return t.arm ? { le: () => t.arm!.time, poe: (v) => void (t.arm = { ...t.arm!, time: v as number }) } : null;
    if (c === "healHp" || c === "healMp") { const q = c === "healHp" ? "hp" : "mp"; return { le: () => t.heal?.[q], poe: (v) => void (t.heal = { ...t.heal, [q]: v }) }; }
    if (["for", "vit", "des", "int"].includes(c)) return { le: () => t.req?.[c as "for"], poe: (v) => void (t.req = { ...t.req, [c]: v }) };
    return { le: () => (t.base as Record<string, number> | undefined)?.[c], poe: (v) => void (t.base = { ...t.base, [c]: v }) };
  }
  if (a === "v") { const l = VERSOES[id]?.[Number(c)]; return l ? { le: () => l[1], poe: (v) => void (l[1] = v as string) } : null; }
  if (a === "p") { const p = PEOPLE[id]; return c === "sells" ? { le: () => p.sells?.join(","), poe: (v) => void (p.sells = v ? (v as string).split(",") : []) } : c === "preco" ? { le: () => p.preco ?? 1, poe: (v) => void (v === 1 ? delete p.preco : (p.preco = v as number)) } : campo(p as never, c); }
  if (a === "z") {
    const z = lugarZ(id); if (!z) return null;
    if (c === "quem") return { le: () => bando(z), poe: (v) => void (v && !(SO_UM.has(z) && v === umSo(z)) ? (z.mix = (v as string).split(",").map((q) => { const [i, n] = q.split("*"); return [i, Number(n)]; })) : delete z.mix) };
    return c === "respawn" ? campo(z as never, c) : { le: () => z.levels[c === "nv0" ? 0 : 1], poe: (v) => void (z.levels = c === "nv0" ? [v as number, z.levels[1]] : [z.levels[0], v as number]) };
  }
  if (a === "q") {
    const q = QUESTS.find((e) => e.id === id && !e.nova); if (!q) return null; const [f, n] = c.split("-"), i = Number(n);
    if (f === "alvo") return { le: () => `${q.monster}@${verDaMissao(q)}`, poe: (v) => { const [m, w] = (v as string).split("@"); (q.monster = m), (q.ver = Number(w)); } };
    if (f === "off") return { le: () => (q.off ? 1 : 0), poe: (v) => void (v ? (q.off = true) : delete q.off) };
    if (f === "diz") { const p = q.passos?.[i]; return !p || p.k === "mata" ? null : p.k === "fala" ? { le: () => p.diz, poe: (v) => void (p.diz = v as string) } : { le: () => p.ve, poe: (v) => void (p.ve = v as string) }; }
    const o = n === undefined ? q : q.partes?.[i]; if (!o) return null;
    if (f === "item") return { le: () => premioTxt(o.item), poe: (v) => { const p = premio((v as string) ?? ""); p ? (o.item = p) : delete o.item; } };
    return n === undefined ? campo(q as never, f) : { le: () => o[f as "xp"], poe: (v) => { (o[f as "xp"] = v as number), (q[f as "xp"] = q.partes!.reduce((s, p) => s + p[f as "xp"], 0)); } };
  }
  return null;
}
const limpa = (t: string) => t.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/ {2,}/g, " ").trim();
// a chave existe, e até onde o valor pode ir. O que não existia na tabela não nasce aqui: habilidade sem dano não passa a ter
export type Regra = { min: number; max: number; int?: boolean } | { letras: number; vazio?: boolean; confere?: (t: string) => string | null };
const DA_MISSAO: Record<string, Regra> = {
  title: { letras: TAM.title }, ask: { letras: TAM.ask }, wait: { letras: TAM.wait, vazio: true }, thanks: { letras: TAM.thanks }, diz: { letras: 400 }, item: { letras: 80, vazio: true, confere: premioVale }, alvo: { letras: 60, confere: (t) => (alvos().some((a) => a.v === t) ? null : "Esse inimigo não mora em nenhum lugar de caça.") },
  n: { min: 1, max: 999, int: true }, nv: { min: 1, max: MAX_LEVEL, int: true }, xp: { min: 0, max: 1e9, int: true }, gold: { min: 0, max: 1e9, int: true }, off: { min: 0, max: 1, int: true },
};
export function vale(k: unknown): Regra | null {
  if (typeof k !== "string" || k.length > 80) return null;
  const p = k.split("/"), [a, id, c] = p;
  if (a === "g" && p.length === 2) { const q = GERAL.find((g) => g.k === id); return q ? { min: 0, max: q.max ?? 100 } : null; }
  if (a === "x" && p.length === 2) { const n = Number(id); return Number.isInteger(n) && String(n) === id && n >= 1 && n < MAX_LEVEL ? { min: 1, max: 1e12, int: true } : null; }
  if (a === "n" && p.length === 2) return /^[a-z0-9]{3,16}$/.test(id) ? { letras: 2400, confere: (t) => { const l = leNova(t); return typeof l === "string" ? l : null; } } : null;
  if (p.length !== 3) return null;
  if (a === "q") {
    const q = QUESTS.find((e) => e.id === id && !e.nova), [f, n] = c.split("-"); if (!q || !tem(DA_MISSAO, f) || lugar(k) === null) return null;
    const porParte = ["xp", "gold", "item"].includes(f) && !!q.partes; if (n !== undefined && !/^\d$/.test(n)) return null;
    if ((n === undefined) === porParte && f !== "diz") return null; if ((f === "diz") !== (n !== undefined && !porParte)) return null;
    return (f === "alvo" && !simples(q)) || (f === "n" && (!!q.partes || !!q.passos)) ? null : DA_MISSAO[f];
  }
  if (a === "p") { if (!tem(PEOPLE, id)) return null; const o = PEOPLE[id]; return c === "hello" ? { letras: 400 } : c === "fim" && original(k) !== undefined ? { letras: 400 } : c === "preco" && (o.sells?.length || tem(ORIG, `p/${id}/sells`)) ? { min: 0.05, max: 20 } : c === "sells" && original(k) ? { letras: 4000, vazio: true, confere: (t) => (!t || t.split(",").every((i) => tem(ITEM_TPL, i)) ? (new Set(t.split(",")).size === t.split(",").length ? null : "Esse item já está à venda aqui.") : "Esse item não existe.") } : null; }
  if (a === "v") return tem(VERSOES, id) && lugar(k) ? { letras: 50 } : null;
  if (a === "z") { const z = lugarZ(id); return !z || !CAMPOS_Z.includes(c) ? null : c === "quem" ? (z.feroz ? null : { letras: 300, confere: bandoVale }) : c === "respawn" ? { min: 5, max: 86400, int: true } : { min: 1, max: 99, int: true }; }
  const dono = a === "t" ? MONSTERS : a === "h" ? SKILL : a === "i" ? ITEM_TPL : null;
  if (dono && (c === "name" || c === "desc")) return tem(dono, id) && !(a === "t" && (c === "desc" || tem(VERSOES, id))) && typeof original(k) === "string" ? { letras: c === "name" ? 50 : 500 } : null;
  const campo = a === "i" ? DO_ITEM.find((q) => q.k === c) : DE[a]?.find((q) => q.k === c);
  if (a === "m") return tem(MONSTERS, id) && campo ? { min: 0.001, max: 10000 } : null;
  if (a === "c") return tem(CLASSES, id) && campo ? { min: 0.05, max: 20 } : null;
  if (!dono || !tem(dono, id)) return null;
  if (a === "i" && !campo && !(ITEM_TPL[id].base && tem(ITEM_TPL[id].base!, c))) return null; if (a !== "i" && !campo) return null;
  if (original(k) === undefined) return null;
  return { min: c === "time" || c === "cd0" || c === "cd1" ? 0.3 : c === "windup" ? 0.15 : (c === "range" && a === "h") || c === "reach" ? 1 : 0, max: campo?.max ?? 1e7, int: campo?.int };
}
const ORIG: Record<string, Valor | undefined> = {};
export const original = (k: string): Valor | undefined => (tem(ORIG, k) ? ORIG[k] : lugar(k)?.le());
// muda um valor, ou devolve o original (null). Devolve por que não deu. `solto`: na carga da lista inteira não se confere missão por missão, que a ordem ainda está no meio
export function ajusta(k: string, v: Valor | null, solto = false): string | null {
  const q = vale(k); if (!q) return "Isso não dá pra mudar aqui.";
  if (v !== null) {
    if ("letras" in q) { if (typeof v !== "string") return "Aqui vai um texto."; if (!k.startsWith("n/")) v = limpa(v); if (!v && !q.vazio) return "Não pode ficar vazio."; if (v.length > q.letras) return `Texto comprido demais: até ${q.letras} letras.`; const e = q.confere?.(v); if (e) return e; }
    else if (typeof v !== "number" || !Number.isFinite(v) || v < q.min || v > q.max) return `Use um número de ${q.min.toLocaleString("pt-BR")} a ${q.max.toLocaleString("pt-BR")}.`; else if (q.int) v = Math.round(v);
  }
  const [a, id, c] = k.split("/"), mexeNoMapa = !solto && (a === "z" || (a === "q" && ["alvo", "off"].includes(c)) || a === "n"), antes = mexeNoMapa ? new Set(perdidas()) : null, tinha = AJ[k];
  const poe = (x: Valor | null) => {
    VEZ.n++;
    if (a === "n") { poeNova(id, x as string | null); if (x === null) delete AJ[k]; else AJ[k] = x; return; }
    const l = lugar(k); if (l) { if (!tem(ORIG, k)) ORIG[k] = l.le(); const volta = x === null || x === ORIG[k]; l.poe(volta ? ORIG[k] : x!); if (volta) { delete ORIG[k], delete AJ[k]; } else AJ[k] = x!; if (a === "t" || a === "v") refazVersoes(id); return; }
    if (x === null) delete AJ[k]; else AJ[k] = x;
  };
  poe(v);
  if (a === "z" && !solto) { const z = lugarZ(id)!; if (z.levels[0] > z.levels[1]) { poe(tinha ?? null); return "O nível menor não pode passar do maior."; } }
  if (a === "t" && !solto && (c === "cd0" || c === "cd1") && MONSTERS[id].attackCd[0] > MONSTERS[id].attackCd[1]) { poe(tinha ?? null); return "O mínimo não pode passar do máximo."; }
  if (antes) { const sem = perdidas().find((t) => !antes.has(t)); if (sem) { poe(tinha ?? null); return `Assim a missão “${sem}” ficaria sem ter onde cumprir. Mude a missão primeiro.`; } }
  return null;
}
// troca tudo de uma vez: ao abrir o servidor e ao chegar a lista dele no jogo. Primeiro os lugares, que as missões dependem deles. Chave que não existe mais (item que mudou de nome) fica de fora, calada
export function ajustaTudo(l: Record<string, Valor>) {
  for (const k of Object.keys(AJ)) if (!tem(l, k)) ajusta(k, null, true);
  const ordem = (k: string) => (k.startsWith("z/") ? 0 : k.startsWith("n/") ? 2 : 1); for (const [k, v] of Object.entries(l).sort((a, b) => ordem(a[0]) - ordem(b[0]))) if (AJ[k] !== v) ajusta(k, v, true);
}
export const mudados = (): Record<string, Valor> => ({ ...AJ });
export type { Skill, Valor };
