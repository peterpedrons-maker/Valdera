import { CAVE_ENTRANCES } from "./caves";
import { ENTRADAS, LUG } from "./entradas";
import { ZONAS } from "./lugares";
import { MONSTERS } from "./monsters";
import { NOME_MAPA, mapaDe, type Mapa } from "./passagens";
import { PEDRAS, VIAGEM } from "./pedras";
import { eAlvo, verDaMissao, type Passo, type Quest } from "./people";
import { comVer, meio, verDe } from "./versoes";

// A LINHA DO OBJETIVO (REGRAS.md, "Como se escreve uma missão"): quantos, quem, onde e pra que lado, montada com o alvo de verdade. Mudou o acampamento, mudou a linha.
const PLURAL: Record<string, string> = { Alfa: "Alfa", Cão: "Cães", Ancião: "Anciãos", Anciã: "Anciãs", Aldeão: "Aldeões", "Sapo-Boi": "Sapos-Boi", "Viúva-Cinza": "Viúvas-Cinza", "Garra-Branca": "Garras-Brancas", "Cabra-Cega": "Cabras-Cegas", "Curandeira-Mor": "Curandeiras-Mor", "Bagre-Andejo": "Bagres-Andejos" };
const um = (p: string): string => PLURAL[p] ?? (/ão$/.test(p) ? p.replace(/ão$/, "ões") : /m$/.test(p) ? p.replace(/m$/, "ns") : /[aeu]l$/.test(p) ? p.replace(/l$/, "is") : /il$/.test(p) ? p.replace(/il$/, "is") : /ês$/.test(p) ? p.replace(/ês$/, "eses") : /[rz]$/.test(p) ? p + "es" : /s$/.test(p) ? p : p + "s");
// "Aranha das Fendas" → "Aranhas das Fendas": só o que vem antes da preposição vai pro plural
export function plural(nome: string): string {
  const l = nome.split(" "), i = l.findIndex((p) => /^(d[aeo]s?|sem|com)$/.test(p));
  return l.map((p, k) => (i < 0 || k < i ? um(p) : p)).join(" ");
}
// "na Campina dos Lobos", "no Cemitério", "nos Arcos Partidos"
const FEM = new Set(["Flor", "Torre", "Ponte", "Grade", "Nau", "Ameia", "Árvore", "Raiz-Ponte", "Pirâmide"]), MASC = new Set(["Mapa"]);
export function em(lugar: string): string {
  const p = lugar.split(" ")[0];
  if (/^(A|O|As|Os|Um|Uma|Tudo|Quem)$/.test(p)) return `em “${lugar}”`;
  const pl = /s$/.test(p) && !/ês$/.test(p), s = pl ? p.slice(0, -1) : p, f = FEM.has(s) || (!MASC.has(s) && /(a|ã|ção|ssão|dade|gem)$/.test(s));
  return `n${f ? "a" : "o"}${pl ? "s" : ""} ${lugar}`;
}
const doDe = (c: string) => (/^(Posto|Pouso|Porto)/.test(c) ? "do" : /^(Porteira|Vila)/.test(c) ? "da" : "de");
const LADO = ["a leste", "a sudeste", "ao sul", "a sudoeste", "a oeste", "a noroeste", "ao norte", "a nordeste"];
export const lado = (dx: number, dz: number) => LADO[(Math.round(Math.atan2(dz, dx) / (Math.PI / 4)) + 8) % 8];
export interface Lugar { x: number; z: number; mapa: Mapa; nome: string; txt: string } // txt: "na Campina dos Lobos, a oeste de Tresvias"
const cidadeDe = (x: number, z: number, mapa: Mapa) => PEDRAS.filter((p) => p.mapa === mapa).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
// como se diz onde fica (x, z) pra quem está com `de`, o morador que pediu
function diz(nome: string, x: number, z: number, de: { x: number; z: number }, dentro = true): Lugar {
  const mapa = mapaDe(z), c = cidadeDe(de.x, de.z, mapaDe(de.z)), aqui = mapa === mapaDe(de.z);
  return { x, z, mapa, nome, txt: `${dentro ? em(nome) : `perto d${em(nome).slice(1)}`}, ${aqui && c ? `${lado(x - c.x, z - c.z)} ${doDe(c.nome)} ${c.nome}` : `região: ${NOME_MAPA[mapa]}`}` };
}
const PORTA: Record<string, string> = { ratazana: "Porão dos Palheiros", "aranha-mae": "Gruta do Carvalho", "m-mina": "Mina do Corvo", "m-celeiro": "Celeiro Abandonado", "m-esconderijo": "Esconderijo dos Bandidos", "m-fortim": "Fortim Abandonado", "m-cripta": "Cripta da Vila Velha", "m-serraria": "Serraria Velha", "m-casulos": "Casulos do Breu", "m-moinho": "Moinho Submerso", "m-castelo": "Castelo dos Desertores", "m-pedreira": "Pedreira de Salgema", "m-pocos": "Poços de Ferrovale", "m-forte": "Forte dos Saqueadores" };
// onde está o alvo desta missão, visto do morador que pediu. Entre os acampamentos certos, o mais perto dele
export function lugarDaMissao(q: Quest, de: { x: number; z: number }, monstro = q.monster): Lugar | null {
  if (q.faz) return null;
  const porta = PORTA[q.id] ?? PORTA[monstro], e = porta && ENTRADAS.find((k) => k[1] === porta);
  if (e) return diz(porta, e[2][0], e[2][1], de);
  const nv = q.nv, l = (Object.values(ZONAS).flat()).filter((z) => !z.feroz && (z.mix ? z.mix.map(([i]) => i) : [z.monster]).some((i) => i === monstro && (q.passos || q.partes || eAlvo(q, i, verDe(i, meio(z))))));
  if (!l.length) { const c = monstro === "rei-sepulto" && CAVE_ENTRANCES.find((k) => k.id === "urso-rei"); return c ? diz(c.name, c.x, c.z, de) : null; }
  const longe = (z: (typeof l)[number]) => Math.hypot(z.x - de.x, z.z - de.z) + (mapaDe(z.z) === mapaDe(de.z) ? 0 : 1e5) + (z.levels[0] <= nv && nv <= z.levels[1] ? 0 : 1e4);
  const z = l.reduce((a, b) => (longe(b) < longe(a) ? b : a));
  if (z.spot) return diz(z.spot.name, z.x, z.z, de);
  const perto = [...LUG[mapaDe(z.z)].map((a) => ({ n: a.name, x: a.x, z: a.z })), ...VIAGEM.filter((p) => p.mapa === mapaDe(z.z)).map((p) => ({ n: p.nome, x: p.x, z: p.z }))].reduce((a, b) => (Math.hypot(b.x - z.x, b.z - z.z) < Math.hypot(a.x - z.x, a.z - z.z) ? b : a));
  const d = Math.hypot(perto.x - z.x, perto.z - z.z);
  return diz(perto.n, z.x, z.z, de, d < 30);
}
// A ÁREA DA MISSÃO no mapa, como no WoW (dono, 02/01/2027: "não precisa mostrar exatamente onde está o inimigo, mas mostre uma área"). Os acampamentos do alvo que ficam perto uns dos outros
// viram uma área só, maior que eles e um pouco fora do centro; longe, são áreas separadas, todas com o número da missão. `alvo`: o lugar da etapa de agora, pra masmorra, conversa e marco
export interface Area { x: number; z: number; r: number }
const AREA_MAX = 105;
export function areasDaMissao(q: Quest, m: Mapa, p?: Passo, alvo?: { mapa: Mapa; x: number; z: number } | null): Area[] {
  const monstro = p ? (p.k === "fala" || p.k === "vai" ? null : p.monster) : q.faz ? null : q.monster, perto = (r: number): Area[] => (alvo?.mapa === m ? [{ x: alvo.x, z: alvo.z, r }] : []);
  if (!monstro || PORTA[q.id] || PORTA[monstro] || q.partes) return perto(34);
  const l = ZONAS[m].filter((z) => !z.feroz && (z.mix ? z.mix.map(([i]) => i) : [z.monster]).some((i) => i === monstro && (q.passos || eAlvo(q, i, verDe(i, meio(z)))))).sort((a, b) => a.x - b.x || a.z - b.z), g: (typeof l)[] = [];
  const cobre = (c: typeof l): Area => { const x = (Math.min(...c.map((z) => z.x - z.radius)) + Math.max(...c.map((z) => z.x + z.radius))) / 2, y = (Math.min(...c.map((z) => z.z - z.radius)) + Math.max(...c.map((z) => z.z + z.radius))) / 2; return { x, z: y, r: Math.max(...c.map((z) => Math.hypot(z.x - x, z.z - y) + z.radius)) }; };
  for (const z of l) { const c = g.filter((c) => cobre([...c, z]).r <= AREA_MAX && c.some((o) => Math.hypot(o.x - z.x, o.z - z.z) < o.radius + z.radius + 62)).sort((a, b) => cobre([...a, z]).r - cobre([...b, z]).r)[0]; c ? c.push(z) : g.push([z]); }
  const r = g.map((c, i) => { const a = cobre(c), v = (q.id.length * 1.7 + q.nv + i * 2.4) % (Math.PI * 2), fora = Math.min(14, 5 + a.r * 0.2); return { x: a.x + Math.cos(v) * fora, z: a.z + Math.sin(v) * fora, r: Math.max(40, a.r + fora + 16) }; }); // o desvio não muda: a mesma missão desenha sempre igual
  return r.length ? r : perto(34);
}
const ARTIGO: Record<string, string> = { "Aranha-Mãe": "a ", "Rei Sepulto": "o ", "Musgo-Velho": "o ", "Veio-Vivo": "o ", "Boca-Larga": "o " };
const baixa = (n: string) => (ARTIGO[n] ?? "") + n.replace(/^(O|A|Os|As) /, (m) => m.toLowerCase()) + (n.includes(",") ? "," : "");
// quem se caça, com a versão certa: "Lobo Jovem"
export const alvoDe = (q: Quest): string => (q.partes || q.passos ? MONSTERS[q.monster].name : comVer(q.monster, verDaMissao(q)).name);
export function objetivo(q: Quest, de: { x: number; z: number }): string {
  if (q.faz) return `${q.faz.txt}.`;
  const l = lugarDaMissao(q, de), onde = l ? ` ${l.txt}` : "";
  if (q.partes) return `Entre ${l ? l.txt : "na masmorra"}, e derrote os ${["", "", "dois", "três", "quatro", "cinco"][q.partes.length]} chefes.`;
  return `Derrote ${q.n > 1 && !q.passos ? `${q.n} ${plural(alvoDe(q))}` : baixa(alvoDe(q))}${onde}.`;
}
// cada etapa, dita do mesmo jeito. `nome`: como se chama quem está na conversa
export function dizPasso(_q: Quest, p: Passo, de: { x: number; z: number }, gente: (id: string) => { nome: string; x: number; z: number } | undefined): string {
  if (p.k === "fala") { const g = gente(p.quem), c = g && cidadeDe(g.x, g.z, mapaDe(g.z)); return `Fale com ${g?.nome ?? p.quem}${c ? `, em ${c.nome}` : ""}`; }
  if (p.k === "vai") { const v = VIAGEM.find((k) => k.id === p.pedra)!; return `Investigue ${diz(v.nome, v.x, v.z, de).txt.replace(/^n/, "").replace(/^em /, "")}`; }
  return `Derrote ${baixa(MONSTERS[p.monster].name).replace(/,$/, "")}`;
}
export const pedraDoPasso = (id: string) => VIAGEM.find((k) => k.id === id);
