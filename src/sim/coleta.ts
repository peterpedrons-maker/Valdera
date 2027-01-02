import { aprendeu } from "./data/people";
import { chanceMao, comMao } from "./data/cozinha";
import { soma } from "./conquistas";
import { CHANCE_LENDA, COMUNS_P, LENDAS_P, ehPeixe, medida } from "./data/peixes";
import type { Character } from "./character";
import { ITEM_TPL } from "./data/items";
import { coletavel, BAU, CHANCE_BAU, FERRAMENTA, NIVEL_T, NOME_F, OFICIOS, OFICIO_MAX, GRAUS, RECURSO, REGIOES, SACO_MAX, XP_T, chanceAchado, recursosDe, tempoColeta, esforco, xpOficio, type OficioId, type Receita, type Regiao } from "./data/oficios";
import { LINHA } from "./data/fabrico";
import { CAPRICHO, chanceObra, fabrica } from "./loot";
import type { Rng } from "./rng";
import type { ItemInstance } from "./types";

// Regras da coleta e dos ofícios (dados em data/oficios.ts). TypeScript puro: no online, roda no servidor.

// ------------------------------------------------------------------ nível, ferramenta e Saco de Recursos
export const oficioLv = (ch: Character, of: OficioId) => ch.d.of?.[of]?.[0] ?? 1;
export const oficioXp = (ch: Character, of: OficioId) => ch.d.of?.[of]?.[1] ?? 0;
export const ferrLv = (ch: Character, of: OficioId) => ch.d.ferr?.[of] ?? 0;
// soma experiência; devolve o nível novo quando sobe
export function aprende(ch: Character, of: OficioId, xp: number): number {
  const t = ((ch.d.of ??= {})[of] ??= [1, 0]);
  const antes = t[0];
  t[1] += xp;
  while (t[0] < OFICIO_MAX && t[1] >= xpOficio(t[0])) (t[1] -= xpOficio(t[0])), t[0]++;
  if (t[0] >= OFICIO_MAX) t[1] = 0;
  return t[0] > antes ? t[0] : 0;
}
// recurso mora no saco; o resto, na mochila. `tem`: só daquele
export const tem = (ch: Character, id: string) => (RECURSO[id] ? ch.d.rec?.[id] ?? 0 : ch.count(id));
// Material mais alto serve no lugar do mais baixo; o contrário, nunca. A escada de um material: ele e os de cima, do mais barato pro mais caro.
// Vale pro que se coleta, pra Pedra de Refino, pergaminho, essência, runa...
const NIVEIS = ["baixo", "medio", "alto", "altissimo", "supremo"], escadas = new Map<string, string[]>();
export function escada(id: string): string[] {
  let l = escadas.get(id);
  if (!l) {
    const k = id.lastIndexOf("-"), base = id.slice(0, k), fim = id.slice(k + 1), g = RECURSO[id] ? (GRAUS as string[]) : NIVEIS, i = g.indexOf(fim);
    escadas.set(id, (l = i < 0 ? [id] : g.slice(i).flatMap((q) => (base === "peixe" ? COMUNS_P.map((f) => `${f}-${q}`) : [`${base}-${q}`])).filter((q) => (RECURSO[id] ? RECURSO[q] : ITEM_TPL[q]))));
  }
  return l;
}
export const quanto = (ch: Character, id: string) => escada(id).reduce((s, q) => s + tem(ch, q), 0);
export function poeSaco(ch: Character, id: string, n: number) {
  const s = (ch.d.rec ??= {}), q = Math.min(SACO_MAX, (s[id] ?? 0) + n) - (s[id] ?? 0);
  s[id] = (s[id] ?? 0) + q;
  return q;
}
// gasta primeiro o que foi pedido, e só depois sobe a escada
export function gasta(ch: Character, id: string, n: number) {
  for (const q of escada(id)) {
    const k = Math.min(n, tem(ch, q));
    if (k <= 0) continue;
    n -= k;
    if (!RECURSO[q]) ch.consume(q, k);
    else if ((ch.d.rec![q] -= k) <= 0) delete ch.d.rec![q];
  }
}
// numa receita, o refino em cadeia não pode comer o próprio produto (nem um melhor que ele)
const base = (id: string) => id.slice(0, id.lastIndexOf("-"));
export const quantoPra = (ch: Character, r: Receita, id: string) => (base(id) === base(r.sai[0]) ? tem(ch, id) : quanto(ch, id));

// ------------------------------------------------------------------ experiência do personagem por trabalhar
// Uma coleta vale um quarto de um monstro comum do seu nível; o recurso tem teto: minério de iniciante não ensina veterano.
const TETO_T: Record<string, number> = { cru: 12, baixo: 20, medio: 30, frio: 40, alto: 48, topo: 60 };
const mob = (L: number) => 8 + L * 9 + L * L * 0.8;
export const xpColeta = (nivel: number, tier: string, achado = false) => Math.round(0.25 * mob(Math.min(nivel, TETO_T[tier])) * (achado ? 4 : 1));
// fabricar paga pelo trabalho que há dentro da peça: uns 30% do que a coleta dela já pagou
const tierR = (r: Receita) => GRAUS[Math.max(0, ...r.entra.map(([id]) => GRAUS.indexOf(RECURSO[id]?.tier)))];
export const xpObra = (nivel: number, r: Receita) => Math.max(1, Math.round((0.25 * 0.3 * mob(Math.min(nivel, TETO_T[tierR(r)])) * esforco(r)) / 1.3));

// ------------------------------------------------------------------ balcão
export const folgaDe = (ch: Character, r: Receita) => Math.max(0, oficioLv(ch, r.of) - r.nivel);
export const oddsDe = (ch: Character, r: Receita) => chanceObra(folgaDe(ch, r));
export const ehEquip = (r: Receita) => !!ITEM_TPL[r.sai[0]]?.slot && !!LINHA[r.sai[0].split("-")[1]];
// as ferramentas eram três (ferro, prata, aço negro) e viraram seis: cada uma passa pro grau que já sabia cortar
// a Cozinha virou ofício próprio em 2027: quem já cozinhava com o nível de Pesca ou de Ervas começa com o maior dos dois, uma vez só
export function migraCozinha(d: Character["d"]) {
  if (d.cozV) return;
  d.cozV = 1;
  const a = d.of?.pesca, b = d.of?.ervas, m = !a || (b && (b[0] - a[0] || b[1] - a[1]) > 0) ? b : a;
  if (m && !d.of!.cozinha) d.of!.cozinha = [...m];
}
export function migraFerr(d: Character["d"]) {
  if (d.ferrV === 2) return;
  d.ferrV = 2;
  for (const k in d.ferr ?? {}) d.ferr![k] = [0, 2, 3, 5][d.ferr![k]] ?? d.ferr![k];
}
export const nomeDe = (id: string) => RECURSO[id]?.nome ?? ITEM_TPL[id].name;
// quantas vezes dá pra fazer agora
export const rende = (ch: Character, r: Receita) => Math.max(0, Math.min(99, ...r.entra.map(([id, n]) => Math.floor(quantoPra(ch, r, id) / n)), r.ouro ? Math.floor(ch.d.gold / r.ouro) : 99));
const GRAU = ["comum", "encantado", "raro", "heroico", "lendario"];
// o achado raro que o capricho gasta: o do ofício e do grau da peça
export const achadoDe = (r: Receita) => recursosDe(r.of, tierR(r)).find((q) => q.achado)?.id ?? null;
export type Feito = { ok: false; reason: string } | { ok: true; text: string; subiu: number; of: OficioId; xp: number; peca?: ItemInstance };
export function faz(ch: Character, r: Receita, vezes: number, rng: Rng, capricho = 0): Feito {
  if (oficioLv(ch, r.of) < r.nivel) return { ok: false, reason: `Precisa de ${OFICIOS[r.of].nome} ${r.nivel}.` };
  const n = Math.min(Math.round(vezes), rende(ch, r));
  if (n < 1) return { ok: false, reason: "Falta material ou ouro." };
  const [id, q] = r.sai, fino = ehEquip(r) ? achadoDe(r) : null, cada = fino ? CAPRICHO[capricho] ?? 0 : 0;
  // o achado que a receita já pede não pode ser contado duas vezes
  if (cada && quanto(ch, fino!) < n * (cada + (r.entra.find(([k]) => k === fino)?.[1] ?? 0))) return { ok: false, reason: `Falta ${nomeDe(fino!)} pro capricho.` };
  let fez = n, peca: ItemInstance | undefined; const saiu = [0, 0, 0];
  if (ehEquip(r)) {
    // peça por peça: cada uma sai de um jeito
    for (fez = 0; fez < n; fez++) {
      const it = fabrica(id, folgaDe(ch, r), rng, ch.uid(), ch.d.name, cada ? capricho : 0);
      if (ch.pickUp(it)) break;
      if (!peca || GRAU.indexOf(it.grade!) > GRAU.indexOf(peca.grade!)) peca = it;
    }
    if (!fez) return { ok: false, reason: "Mochila cheia." };
  } else if (RECURSO[id]) {
    if ((ch.d.rec?.[id] ?? 0) + q * n > SACO_MAX) return { ok: false, reason: "O saco não aguenta mais disso." };
    poeSaco(ch, id, q * n);
  } else if (r.fino) {
    // prato: cada panelada sai da mão de quem faz, simples, caprichada ou de mestre
    const c = chanceMao(folgaDe(ch, r));
    for (fez = 0; fez < n; fez++) {
      const m = Number(rng.weighted({ 0: c.simples, 1: c.caprichado, 2: c.mestre })), q2 = comMao(id, m), sobrou = ch.pickUp({ uid: ch.uid(), tpl: q2, qty: q });
      if (sobrou) { if (sobrou < q) ch.consume(q2, q - sobrou); break; }
      saiu[m] += q;
    }
    if (!fez) return { ok: false, reason: "Mochila cheia." };
    soma(ch.d, "prato-200", fez * q); if (saiu[2]) soma(ch.d, "prato-mestre");
  } else {
    // o que não couber na mochila não chega a ser feito
    const sobrou = ch.pickUp({ uid: ch.uid(), tpl: id, qty: q * n });
    fez = n - Math.ceil(sobrou / q);
    if (sobrou % q) ch.consume(id, q - (sobrou % q));
    if (!fez) return { ok: false, reason: "Mochila cheia." };
  }
  for (const [e, k] of r.entra) gasta(ch, e, k * fez);
  if (cada) gasta(ch, fino!, cada * fez);
  ch.d.gold -= r.ouro * fez;
  if (peca) { soma(ch.d, "obra-1"), soma(ch.d, "obra-100", fez); if (peca.grade === "heroico" || peca.grade === "lendario") soma(ch.d, "obra-fina"); }
  const xp = xpObra(ch.d.level, r) * fez;
  ch.gainXp(xp);
  return { ok: true, xp, peca, text: r.fino ? `${saiu.flatMap((k, m) => (k ? [`${nomeDe(comMao(id, m))} ×${k}`] : [])).join(", ")}.` : `${nomeDe(id)}${q * fez > 1 ? ` ×${q * fez}` : ""}.`, subiu: aprende(ch, r.of, r.xp * fez), of: r.of };
}
// FERRAMENTA É DE QUEM COMPROU (dono, 02/01/2027): fica na aba Recursos, comprar outra não apaga a antiga, e cada uma pode ser jogada fora. Trabalha-se sempre com a melhor.
export const ferrsDe = (ch: Character, of: OficioId): number[] => { const f = ferrLv(ch, of); return f ? [f, ...(ch.d.ferrX?.[of] ?? []).filter((n) => n < f).sort((a, b) => b - a)] : []; };
function passoFerr(ch: Character, of: OficioId, n: number) {
  const p = coletavel(of) ? FERRAMENTA[of][n - 1] : null;
  if (!p) return null;
  const falta = oficioLv(ch, of) < p.nivel ? `Precisa de ${OFICIOS[of].nome} ${p.nivel}.` : p.custa.some(([id, q]) => quanto(ch, id) < q) ? "Falta material." : ch.d.gold < p.ouro ? "Ouro insuficiente." : null;
  return { n, nome: NOME_F(of, n), ...p, falta };
}
// o que o ferreiro mostra: só o que o nível do ofício já liberou, e melhor que a que se tem. A seguinte aparece quando a pessoa trabalhou o bastante com a dela, não quando compra
export const ferrsNaLoja = (ch: Character, of: OficioId) => (coletavel(of) ? FERRAMENTA[of] : []).flatMap((p, i) => (i + 1 > ferrLv(ch, of) && oficioLv(ch, of) >= p.nivel ? [passoFerr(ch, of, i + 1)!] : []));
export function pegaFerr(ch: Character, of: OficioId, n = ferrLv(ch, of) + 1): { ok: boolean; text: string; n?: number } {
  const f = ferrLv(ch, of), p = n > f ? passoFerr(ch, of, n) : null;
  if (!p) return { ok: false, text: "Você já tem uma igual ou melhor." };
  if (p.falta) return { ok: false, text: p.falta };
  for (const [id, q] of p.custa) gasta(ch, id, q);
  ch.d.gold -= p.ouro;
  if (f) (ch.d.ferrX ??= {})[of] = ferrsDe(ch, of);
  (ch.d.ferr ??= {})[of] = n, (ch.d.ferrV = 2);
  return { ok: true, text: `${p.nome} na aba Recursos.`, n };
}
// joga fora uma delas. Era a melhor: passa a usar a seguinte que tiver
export function largaFerr(ch: Character, of: OficioId, n: number): boolean {
  const l = ferrsDe(ch, of); if (!l.includes(n)) return false;
  const [f, ...x] = l.filter((k) => k !== n);
  if (f) ch.d.ferr![of] = f; else delete ch.d.ferr![of];
  if (x.length) (ch.d.ferrX ??= {})[of] = x; else if (ch.d.ferrX) delete ch.d.ferrX[of];
  return true;
}

// ------------------------------------------------------------------ álbum do pescador: o maior de cada espécie
export interface Pescado { id: string; cm: number; novo: boolean; recorde: boolean }
export function anota(ch: Character, id: string, cm: number): Pescado {
  const a = (ch.d.peixes ??= {}), era = a[id] ?? 0;
  if (cm > era) a[id] = cm;
  if (!era) for (const c of id.startsWith("lenda-") ? ["lenda-1", "lenda-6"] : ["album-12", "album-24"]) soma(ch.d, c);
  return { id, cm, novo: !era, recorde: !!era && cm > era };
}
// ------------------------------------------------------------------ pontos no mundo
export type PontoVisto = [id: number, reg: number, x: number, z: number, resta: number, seed: number]; // `reg`: posição em REGIOES
export interface Ponto {
  id: number;
  reg: number;
  of: OficioId;
  tier: Regiao["tier"];
  x: number;
  z: number;
  resta: number; // coletas até se esgotar
  solto?: boolean; // anda de área em área
  casa?: number; // a área de origem, quando está fora dela
  espera?: number; // segundos até tentar de novo a área farta
  fica?: number; // segundos até trocar de lugar sozinho
  seed: number;
  corpo?: { t: number; pele?: number }; // couro: o corpo de onde sai
}
export const FIXOS = 0.5; // metade dos pontos de cada área é dela sempre; a outra metade anda entre as áreas do mapa
export class Jazidas {
  pontos: Ponto[] = [];
  regs: { r: Regiao; lugar: () => [number, number] | null }[] = [];
  private volta: { reg: number; t: number; solto?: boolean }[] = []; // reg: a área de origem
  private fartas = new Map<string, { t: number; l: number[] }>(); // por mapa, ofício e nível: as áreas que estão fartas agora
  private relogio = 0;
  visto: (x: number, z: number) => boolean = () => false; // tem jogador por perto? Ponto à vista não sai do lugar
  private seq = 1;
  constructor(private rng: Rng, private ocupa: (x: number, z: number, on: boolean) => void) {}
  // `lugar` sorteia um quadrado bom desta região (quem conhece o mapa é o jogo)
  abre(r: Regiao, lugar: () => [number, number] | null) {
    const i = this.regs.push({ r, lugar }) - 1;
    const fixos = Math.ceil(r.n * FIXOS);
    for (let k = 0; k < r.n; k++) if (!this.nasce(i)) this.volta.push({ reg: i, t: 5 + k * 5, solto: k >= fixos }); else if (k >= fixos) this.pontos[this.pontos.length - 1].solto = true;
  }
  // as áreas irmãs (mesmo mapa, mesmo ofício, mesmo nível): uma em cada três fica farta, e de meia em meia hora o sorteio troca
  private farta(casa: number): number[] {
    const { r } = this.regs[casa], k = `${r.mapa ?? r.andar} ${r.of} ${r.tier}`; let f = this.fartas.get(k);
    if (!f || f.t <= 0) {
      const l = this.regs.flatMap((q, i) => (q.r.mapa === r.mapa && q.r.andar === r.andar && q.r.of === r.of && q.r.tier === r.tier ? [i] : [])), era = f?.l ?? [], novas = l.filter((i) => !era.includes(i)), sai: number[] = [];
      if (l.length >= 3) for (let n = Math.round(l.length / 3); n > 0 && novas.length; n--) sai.push(novas.splice(Math.floor(this.rng.next() * novas.length), 1)[0]);
      this.fartas.set(k, (f = { t: this.rng.range(1500, 2100), l: sai }));
    }
    return f.l;
  }
  // `casa`: a área de origem. O ponto solto nasce numa área farta; se lá não couber mais, nasce em casa
  private nasce(casa: number, solto = false): boolean {
    const f = solto ? this.farta(casa) : []; let reg = f.length ? this.rng.pick(f) : casa, q = this.regs[reg].lugar(), espera = 0;
    if (!q && reg !== casa) (espera = 300), (q = this.regs[(reg = casa)].lugar()); // a farta está cheia: tenta de novo daqui a cinco minutos
    if (!q) return false;
    const { r } = this.regs[reg];
    this.pontos.push({ ...(solto && { solto }), ...(reg !== casa && { casa }), ...(espera && { espera }), fica: this.rng.range(600, 1500), id: this.seq++, reg, of: r.of, tier: r.tier, x: q[0], z: q[1], resta: this.rng.int(2, 4), seed: this.rng.int(1, 999) });
    this.ocupa(q[0], q[1], true);
    return true;
  }
  // online: os pontos à vista, contados pelo servidor. O que continua é o mesmo objeto, pra o desenho não recomeçar
  mostra(l: PontoVisto[]) {
    const velhos = new Map(this.pontos.map((p) => [p.id, p]));
    this.pontos = l.map(([id, reg, x, z, resta, seed]) => {
      const p = velhos.get(id) ?? { id, reg, of: REGIOES[reg].of, tier: REGIOES[reg].tier, x, z, resta, seed };
      if (!velhos.delete(id)) this.ocupa(x, z, true);
      return (p.resta = resta), p;
    });
    for (const p of velhos.values()) this.ocupa(p.x, p.z, false);
  }
  update(dt: number) {
    for (const f of this.fartas.values()) f.t -= dt;
    if ((this.relogio += dt) >= 10) this.muda(this.relogio), (this.relogio = 0);
    for (const v of [...this.volta]) {
      if ((v.t -= dt) > 0) continue;
      if (this.nasce(v.reg, v.solto)) this.volta.splice(this.volta.indexOf(v), 1);
      else v.t = 20;
    }
  }
  // de dez em dez segundos, alguns pontos que ninguém está vendo trocam de lugar: o solto, quando a área dele deixou de ser farta; qualquer um, depois de 10 a 25 minutos parado
  private muda(dt: number) {
    let n = 8; const mexeu = new Set<number>(); // um por área de cada vez: nenhuma fica vazia de repente
    for (const p of [...this.pontos]) {
      p.fica = (p.fica ?? 900) - dt, p.espera &&= Math.max(0, p.espera - dt);
      if (n <= 0 || mexeu.has(p.reg)) continue;
      const casa = p.casa ?? p.reg, f = p.solto && !p.espera ? this.farta(casa) : [];
      if ((p.fica > 0 && !(f.length && !f.includes(p.reg))) || this.visto(p.x, p.z)) continue;
      this.tira(p), this.volta.push({ reg: casa, t: this.rng.range(2, 12), solto: p.solto }), mexeu.add(p.reg), n--;
    }
  }
  private tira(p: Ponto) { this.pontos.splice(this.pontos.indexOf(p), 1), this.ocupa(p.x, p.z, false); }
  em(x: number, z: number) {
    return this.pontos.find((p) => p.x === x && p.z === z) ?? null;
  }
  // por que não dá, ou null
  impede(ch: Character, p: Ponto): string | null {
    const o = OFICIOS[p.of], f = ferrLv(ch, p.of), t = GRAUS.indexOf(p.tier) + 1;
    if (!f) return `Precisa de uma ${o.ferramenta}. O Nilo vende, em Tresvias.`;
    if (oficioLv(ch, p.of) < NIVEL_T[p.tier]) return `Precisa de ${o.nome} ${NIVEL_T[p.tier]}.`;
    if (f < t) return `A sua ferramenta não dá conta. Precisa de ${NOME_F(p.of, t)}.`;
    return null;
  }
  tempo(ch: Character, p: Ponto) {
    return tempoColeta(oficioLv(ch, p.of), ferrLv(ch, p.of)) / (1 + (ch.petisco?.colhe ?? 0) / 100);
  }
  colhe(ch: Character, p: Ponto): { id: string; n: number; achado: boolean; subiu: number; cheio: boolean; fim: boolean; bau: number; xp: number; carne?: number; peixe?: Pescado } {
    const lv = oficioLv(ch, p.of), l = recursosDe(p.of, p.tier), achado = this.rng.chance(chanceAchado(lv, ferrLv(ch, p.of)));
    let id = l.find((q) => q.achado)!.id;
    if (!achado) {
      let k = this.rng.next() * l.reduce((s, q) => s + q.peso, 0);
      id = (l.find((q) => q.peso && (k -= q.peso) <= 0) ?? l[0]).id;
    }
    // um corpo dá um corte só (o veio dá de 2 a 4): por isso cada corte tira de 2 a 4 couros e ensina o dobro. Assim uma fera rende o mesmo que um veio
    const n = achado ? 1 : (p.of === "couro" ? this.rng.int(2, 4) : 1) + (this.rng.chance(0.25 + lv * 0.004) ? 1 : 0), pos = poeSaco(ch, id, n);
    const fim = --p.resta <= 0, bau = p.of === "pesca" && this.rng.chance(CHANCE_BAU) ? this.rng.int(...BAU[p.tier]) : 0;
    if (p.corpo) p.corpo.pele = p.resta;
    else if (fim) {
      this.tira(p);
      this.volta.push({ reg: p.casa ?? p.reg, t: this.rng.range(60, 240), solto: p.solto });
    }
    const xp = pos ? xpColeta(ch.d.level, p.tier, achado) : 0;
    ch.gainXp(xp);
    if (pos) aprendeu(ch.d, "colhe", p.of);
    if (pos) soma(ch.d, "colhe-300"), soma(ch.d, "colhe-3000");
    // da fera sai carne junto do couro; do peixe se tira a medida, e de vez em quando aparece um que todo mundo conta e ninguém viu
    const carne = p.of === "couro" ? poeSaco(ch, `carne-${p.tier}`, this.rng.int(1, 2)) : 0;
    let peixe: Pescado | undefined;
    if (p.of === "pesca" && pos) { const lenda = this.rng.chance(CHANCE_LENDA) ? LENDAS_P.find((q) => q.tier === p.tier)!.id : null, qual = lenda ?? (ehPeixe(id) ? id : null); if (qual) { peixe = anota(ch, qual, medida(qual, () => this.rng.next())); if (lenda) ch.gainXp(xpColeta(ch.d.level, p.tier, true) * 5); } }
    return { ...(carne && { carne }), ...(peixe && { peixe }), id, xp, n: pos, achado, subiu: aprende(ch, p.of, XP_T[p.tier] * (achado ? 4 : 1) * (p.of === "couro" ? 2 : 1)), cheio: !pos, fim, bau };
  }
}
