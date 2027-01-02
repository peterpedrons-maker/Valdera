import { TESTE, limpa } from "../src/sim/teste";
import { PROVA_AT } from "../src/sim/data/caves";
import { abateu } from "../src/sim/conquistas";
import { newCharacter, Character, type CharacterData } from "../src/sim/character";
import { andarDe, casaEm, type Andar } from "../src/sim/data/casas";
import { LIDER_A_CADA, RENDA } from "../src/sim/data/spots";
import { REGIOES } from "../src/sim/data/oficios";
import type { PontoVisto } from "../src/sim/coleta";
import { DISPUTA, GUERRA, PVP, type Disputa, hostil, reagiu, regraAqui, rivalDe } from "../src/sim/pvp";
import { DOMINIO } from "../src/sim/faccoes";
import { SKILL } from "../src/sim/data/skills";
import { FLOORS, floorAt, PORTALS } from "../src/sim/data/caves";
import { QUESTS, contaNa } from "../src/sim/data/people";
import { ZONAS, acorda } from "../src/sim/data/lugares";
import { mapaDe, type Mapa } from "../src/sim/data/passagens";
import { Rng } from "../src/sim/rng";
import { comecaSalas, chaveSala, type Masmorra } from "../src/sim/salas";
import { pedraDe } from "../src/sim/data/pedras";
import { PATIO, PATIO_PONTAS } from "../src/sim/data/patio";
import { CHEGA_T, SAIDA_T, TERRENO } from "../src/sim/data/terreno";
import type { TerraVista } from "../src/sim/terreno";
import { Arena, TileWorld, cheb, key as chaveDe, type Aliado, type Ev, type EstadoOutro, type Mob } from "../src/sim/tiles";
import { bicho, corpo, jeito, passoBicho, soDados, vaiEv, type Jeito, type Quadro, type Quer } from "../src/sim/rede/foto";
import { VISTA } from "../src/sim/rede/protocolo";
import type { Chao } from "./chao";
import type { Tipo } from "./cerca";

// A LUTA NO SERVIDOR. Uma Arena com o mundo inteiro dentro (mapas e masmorras com entrada no mapa), vinte passos por segundo. O jogo de cada um manda
// só vontades: pisei ali, quero bater nesse, usei isto. Quem anda depressa demais, atravessa parede ou diz que acertou não tem como: a conta é daqui.
export const PASSO_LUTA = 0.05;
const vidaDe = (ch: Character) => Math.max(0, ch.d.hp) / Math.max(1, ch.stats.hpMax);
const FILA = 8, DORME = 90e3; // passos que se aceita receber adiantado
const V = () => ({ x: 0, y: 0, z: 0 }) as never;
// o que os outros também veem. O resto é só de quem fez ou sofreu
const DE_OUTRO = new Set<Ev["k"]>(["spell", "shot", "burst", "pulso", "anjo", "apoio"]); // o que os outros veem um jogador fazer
const DE_TODOS = new Set<Ev["k"]>(["mark", "unmark", "golpe", "special", "slam", "bite", "mend", "cry", "morph", "phase", "boss", "summon", "nasce", "lider", "despawn", "apaga", "mecboss", "trap"]);
// cópia de masmorra: `gente` guarda pra onde cada um volta e, se caiu a internet, onde estava lá dentro
export interface Copia { n: number; nome: string; A: Arena; gente: Map<string, { volta: [number, number, number]; onde?: [number, number] }>; boca: [number, number]; disputa?: Disputa; antes?: Map<string, { hp: number; mp: number; cds: Record<string, number> }>; espera?: number; vazia: number; gente0: number; caiu: number; fim: number; terra?: string /* de quem é o terreno */ }
const COPIAS_MAX = 30, TERRENOS_MAX = 150, COPIA_VAZIA = 10 * 60e3, CAIU_TODO = 6e3, FIM_VOLTA = 3 * 60e3;
interface Jog {
  id: string; W: TileWorld; ch: Character; andar: Andar; fila: [number, number][]; epoca: number; poe: Quadro["poe"] | null; onde: [number, number];
  ve: Map<number, { v: number; p: string }>; eu: Record<string, string>; d: Record<string, string>; corpos: string; pontos: string; dT: number; golpes: number; terra: string; dorme: number; ev: Ev[]; viu: Map<string, string>; quer: { q: Quer; ate: number }[]; tv?: { s: string; v: TerraVista } | null;
}
export class Luta {
  A = new Arena(true);
  jog = new Map<string, Jog>();
  private rng = new Rng(Date.now() >>> 0);
  private jeitos = new Map<number, { s: string; j: Jeito; v: number }>();
  // de fora: quem é do grupo de quem, e como se reparte a experiência (a Central sabe)
  grupoDe: (id: string) => string[] = () => [];
  reparte: (id: string, xp: number, nv: number) => { id: string; xp: number }[] = (id, xp) => [{ id, xp }];
  nota: (id: string, tipo: Tipo, detalhe?: string) => void = () => {}; // a cerca (cerca.ts) quer saber de quem força
  matou: (id: string) => void = () => {};
  // facções: a Central faz a conta de honra, reputação e domínio
  abate: (quem: string, caiu: string, reagiu: boolean, mapa: string, ajuda: string[]) => { honra: number; rep: number; ajuda: [string, number][] } | null = () => null;
  pontua: (id: string, mapa: string, n: number) => void = () => {};
  fechando = false; // o servidor está saindo: ninguém "foge" por causa disso
  constructor(private chao: Chao) {
    // alguém tem que semear o mundo antes de o primeiro jogador chegar: este nunca entra nele
    const m = chao.para(() => 0), z = new TileWorld(new Character(newCharacter("Zelador", "guerreiro")), m, this.rng, [...Object.values(ZONAS).flat(), ...FLOORS.flatMap((f) => f.zones)], [1, 466], V(), V, m.morador, this.A);
    this.A.sai(z);
    this.A.derrubou = (Q, C) => {
      const mapa = mapaDe(C.me.z), r = this.abate(Q.eu, C.eu, reagiu(C, Q), mapa, Q.outros.filter((o) => Q.companheiro(o) && cheb(o.me.x, o.me.z, C.me.x, C.me.z) <= VISTA).map((o) => o.eu));
      Q.events.push({ k: "guerra", fase: "venceu", com: C.ch.d.name, honra: r?.honra ?? 0, rep: r?.rep ?? 0 });
      for (const [k, n] of r?.ajuda ?? []) this.jog.get(k)?.W.events.push({ k: "guerra", fase: "venceu", com: C.ch.d.name, honra: n, ajuda: 1 });
      for (const o of this.jog.values()) if (o.W !== Q && o.W !== C && o.W.A === this.A && mapaDe(o.W.me.z) === mapa && o.W.me.x < 1000) o.ev.push({ k: "log", text: `${Q.ch.d.name} derrubou ${C.ch.d.name}.`, color: "#ff9a6a" });
    };
    // coleta: cada região sorteia entre os lugares bons gravados com o chão, longe de outro ponto e de quem está jogando
    REGIOES.forEach((r, i) => { const bons = chao.coleta[i] ?? []; this.A.jaz.abre(r, () => { for (let k = 0; k < 40 && bons.length; k++) { const q = this.rng.pick(bons); if (this.A.jaz.pontos.every((p) => cheb(p.x, p.z, ...q) >= 3) && this.A.jogadores.every((W) => cheb(W.me.x, W.me.z, ...q) >= 4) && !this.A.occ.has(chaveDe(...q))) return q; } return null; }); });
  }
  entra(id: string, ch: Character): Jog {
    this.sai(id);
    // no mesmo lugar em que saiu, não importa há quanto tempo. Só vai pra cidade quem nunca entrou, ou se fecharam o quadrado numa versão nova
    const s = TESTE.ligado ? ([...PROVA_AT, 0] as [number, number, Andar]) : ch.d.onde, mapa = (ch.d.mapa ?? "vale") as Mapa, volta = s && !FLOORS[floorAt(s[0], s[1])]?.povo && !this.chao.para(() => s[2] as Andar).blocked(s[0], s[1]) ? s : null, onde: [number, number] = volta ? [volta[0], volta[1]] : acorda(mapa, ...([0, 9e3] as [number, number]));
    const J: Jog = { id, ch, W: null!, andar: (volta?.[2] ?? 0) as Andar, fila: [], epoca: 1, poe: null, onde, ve: new Map(), eu: {}, d: {}, corpos: "", pontos: "", dT: 0, golpes: 0, terra: "", dorme: 0, ev: [], viu: new Map(), quer: [] }, m = this.chao.para(() => J.andar), parede = m.blocked;
    m.blocked = (x, z) => parede(x, z) || (!!J.W && J.W.A.fechado.size > 0 && J.W.A.fechado.has(chaveDe(x, z))); // portão de sala que ainda não abriu
    const W = (J.W = new TileWorld(ch, m, this.rng, [], onde, V(), V, m.morador, this.A));
    W.eu = id, W.companheiro = (o) => this.turma(id).includes(o.eu), W.guiado = () => this.anda(J), W.follow = false;
    W.reparte = (xp, nv) => { let meu = xp; for (const q of this.reparte(id, xp, nv)) if (q.id === id) meu = q.xp; else this.jog.get(q.id)?.ch.gainXp(q.xp); return meu; };
    this.jog.set(id, J);
    const c = this.copiaDe(id); if (c) this.troca(J, c.A, ...(c.gente.get(id)!.onde ?? c.boca)); // voltou a tempo: a cópia do grupo ainda está aberta
    if (c?.disputa) { this.poeNoPatio(J, c.disputa); if (c.disputa.fase !== "conta") (ch.d.hp = 0), (W.me.dead = true); } // entra de pé na próxima rodada
    else if (!c && ch.d.hp <= 0) W.respawn(...(TESTE.ligado ? PROVA_AT : acorda(mapa, ...onde))); // saiu do jogo caído: volta de pé na cidade
    J.onde = [W.me.x, W.me.z], (J.poe = [J.epoca, W.me.x, W.me.z, 0]);
    this.teto(J);
    W.voltaReforcos();
    this.cochila(J);
    this.grupos();
    return J;
  }
  // enquanto a tela de quem chegou ainda monta o lugar, monstro nenhum o vê: ninguém morre carregando
  private cochila(J: Jog) { (J.terra = this.terra(J)), (J.dorme = Date.now() + DORME), (J.fila = []), J.W.stop(), J.W.A.sai(J.W); }
  private desperta(J: Jog) { if (J.dorme) (J.dorme = 0), J.W.A.entra(J.W), J.W.poePe(J.W.me); }
  // chegou: volta pro mundo e conta tudo de novo pra tela dele
  private acorda(J: Jog) { this.desperta(J), (J.W.protT = GUERRA.chega), J.ve.clear(), J.viu.clear(), (J.eu = {}), (J.tv = null), (J.d = {}), (J.corpos = ""), (J.pontos = ""), (J.dT = 0), (J.ev = []); }
  // a tela e o servidor discordam de onde a pessoa está: vale o servidor, e os dois ficam no mesmo lugar
  acerta(id: string) { const J = this.jog.get(id); if (!J || J.W.me.dead) return; if (J.dorme) this.acorda(J); if (!J.fila.length) this.volta(J); }
  private terra(J: Jog) { const m = J.W.me, i = floorAt(m.x, m.z); return i >= 0 ? `${i}:${this.copiaDe(J.id)?.n ?? ""}` : mapaDe(m.z); }
  // quem está caído acorda na cidade
  ondeParou(id: string) { const J = this.jog.get(id); if (J) { const c = this.copiaDe(id); J.ch.d.onde = c ? c.gente.get(id)!.volta : J.W.me.dead ? undefined : [J.W.me.x, J.W.me.z, J.andar]; } }
  sai(id: string) {
    const J = this.jog.get(id);
    if (!J) return;
    if (!this.fechando) J.W.foge(); // saiu no meio da briga com gente: caiu
    this.ondeParou(id);
    J.ch.d.mapa = this.mapa(id)!;
    const c = this.copiaDe(id), era = c?.antes?.get(id); if (era) (J.ch.patio = false), J.ch.recompute(), (J.ch.d.hp = Math.min(J.ch.stats.hpMax, Math.max(1, era.hp))), (J.ch.d.mp = Math.min(J.ch.stats.mpMax, era.mp)); // da arena só se leva o que se trouxe
    if (c) c.gente.get(id)!.onde = J.W.me.dead || c.disputa ? undefined : [J.W.me.x, J.W.me.z]; // caiu a internet: a cópia guarda o lugar
    if (TESTE.ligado) limpa(J.W, id); // quem ele invocou vai junto
    J.W.guardaReforcos();
    J.W.A.sai(J.W), this.jog.delete(id), this.grupos();
  }
  // o mapa em que está (dentro de masmorra, o da entrada dela)
  mapa(id: string): Mapa | null { const J = this.jog.get(id); if (!J) return null; const c = this.copiaDe(id); if (c) return mapaDe(c.gente.get(id)!.volta[1]); const f = FLOORS[floorAt(J.W.me.x, J.W.me.z)]; return f ? ((f.mapa as Mapa | undefined) ?? "vale") : mapaDe(J.W.me.z); }
  // ------------------------------------------------------------------ passos
  pisa(id: string, epoca: number, l: [number, number][]) {
    const J = this.jog.get(id);
    if (!J || epoca !== J.epoca || J.W.me.dead) return; // passo de antes de o servidor mudar você de lugar
    if (J.dorme) this.acorda(J); // está andando: já chegou, mesmo que o aviso não tenha vindo
    J.fila.push(...l);
    if (J.fila.length > FILA) this.nota(id, "corre"), this.volta(J); // adiantado demais: ninguém corre assim
  }
  private volta(J: Jog) { (J.fila = []), J.W.stop(), (J.poe = [++J.epoca, J.W.me.x, J.W.me.z, 0]), (J.onde = [J.W.me.x, J.W.me.z]); }
  private anda(J: Jog) {
    const W = J.W, m = W.me, q = J.fila[0];
    if (m.t < 1 || !q) return;
    J.fila.shift();
    const dx = q[0] - m.x, dz = q[1] - m.z;
    if (cheb(q[0], q[1], m.x, m.z) !== 1) return this.nota(J.id, "salto"), this.volta(J);
    if (W.st.stun || W.st.root || W.barrado(...q)) return this.volta(J);
    // no jogo da pessoa o monstro aparece um instante atrasado: se ele acabou de entrar no quadrado, ninguém é puxado de volta por isso
    if (!W.step(m, dx, dz, W.vel)) { const o = W.mobAt(q[0], q[1]); const parede = W.map.blocked(...q); if (parede) this.nota(J.id, "parede"); if (!o || o.t >= 1 || parede) return this.volta(J); W.levantaPe(m), (m.fx = m.x), (m.fz = m.z), (m.x = q[0]), (m.z = q[1]), W.poePe(m), (m.t = 0), (m.dur = (dx && dz ? 1.35 : 1) / W.vel), (m.facing = Math.atan2(dx, dz)); }
    if (W.chan && !W.fincado) W.stopChan(); // andou: levanta, larga a ferramenta, desiste do Retorno
    J.onde = [m.x, m.z];
    const c = casaEm(m.x, m.z);
    J.andar = c ? andarDe(c, m.x, m.z, J.andar) : 0;
    this.teto(J);
  }
  // ------------------------------------------------------------------ cópias (MASMORRAS-GRUPO.md): um chão só do grupo que abriu
  copias: Copia[] = [];
  arenas(): Arena[] { return [this.A, ...this.copias.map((c) => c.A)]; }
  private copiaN = 1;
  private chaos(): Arena[] { return [this.A, ...this.copias.map((c) => c.A)]; }
  copiaDe(id: string): Copia | null { return this.copias.find((c) => c.gente.has(id)) ?? null; }
  // abre uma cópia dos andares de uma masmorra e leva a turma pra dentro. Quem morreu, duela ou está noutra cópia não vai
  abre(nome: string, quem: string[]): Copia | string {
    const fs = FLOORS.filter((f) => f.name === nome), l = quem.flatMap((id) => this.jog.get(id) ?? []);
    if (!fs.length) return "Essa masmorra não existe.";
    if (this.copias.filter((c) => !c.terra).length >= COPIAS_MAX) return "Há grupos demais em masmorra agora. Tente daqui a pouco.";
    for (const J of l) if (J.W.me.dead || J.W.duelo || this.copiaDe(J.id)) return `${J.ch.d.name} não pode entrar agora.`;
    if (!l.length) return "Não há ninguém pra entrar.";
    const A = new Arena(true, true), m = this.chao.para(() => 0);
    A.time = this.A.time;
    const Z = new TileWorld(new Character(newCharacter("Zelador", "guerreiro")), m, this.rng, fs.flatMap((f) => f.povo ?? f.zones), [1, 466], V(), V, m.morador, A);
    Z.poeGrupo(l.length), A.sai(Z), comecaSalas(A, fs);
    const porta = PORTALS.find((p) => p.dir === "down" && FLOORS[p.floor] === fs[0]), c: Copia = { n: this.copiaN++, nome, A, gente: new Map(), boca: porta?.to ?? [fs[0].up[0], fs[0].up[1] - 1], vazia: 0, gente0: l.length, caiu: 0, fim: 0 };
    this.copias.push(c);
    for (const J of l) c.gente.set(J.id, { volta: [J.W.me.x, J.W.me.z, J.andar] }), this.troca(J, A, ...c.boca);
    return c;
  }
  // ------------------------------------------------------------------ terreno próprio (src/sim/terreno.ts): a cópia é do dono, e vive enquanto houver alguém nela
  vaiPraTerra(id: string, dono: string): string | void {
    const J = this.jog.get(id), D = this.jog.get(dono); if (!J) return "Você não está no mundo.";
    if (!D?.ch.d.terra) return "Essa pessoa não está no mundo agora.";
    if (J.W.me.dead) return "Levante antes.";
    if (J.W.duelo || J.W.pvpT > 0) return "Termine a briga antes.";
    const aqui = this.copiaDe(id); if (aqui && !aqui.terra) return "Saia da masmorra antes.";
    if (aqui?.terra === dono) return;
    let c = this.copias.find((q) => q.terra === dono);
    if (!c) {
      if (this.copias.filter((q) => q.terra).length >= TERRENOS_MAX) return "O Campo Novo está cheio agora. Tente daqui a pouco.";
      const A = new Arena(true, true), m = this.chao.para(() => 0), f = FLOORS.find((q) => q.name === TERRENO)!; A.time = this.A.time;
      const Z = new TileWorld(new Character(newCharacter("Zelador", "guerreiro")), m, this.rng, [], [1, 466], V(), V, m.morador, A); A.sai(Z);
      this.copias.push((c = { n: this.copiaN++, nome: TERRENO, A, gente: new Map(), boca: [f.ox + CHEGA_T[0], f.oz + CHEGA_T[1]], vazia: 0, gente0: 1, caiu: 0, fim: 0, terra: dono }));
    }
    const volta = aqui?.gente.get(id)!.volta ?? [J.W.me.x, J.W.me.z, J.andar]; aqui?.gente.delete(id); // de um terreno direto pro outro: a volta é a do mundo
    c.gente.set(id, { volta }), this.troca(J, c.A, ...c.boca), (J.W.me.facing = Math.PI);
  }
  // em que terreno se está, e onde, no tabuleiro dele
  terraEm(id: string): { dono: string; ch: Character; meu: boolean; andar: number; x: number; z: number } | null {
    const c = this.copiaDe(id), J = this.jog.get(id), D = c?.terra ? this.jog.get(c.terra) : null, f = J && FLOORS[floorAt(J.W.me.x, J.W.me.z)];
    return c?.terra && J && D?.ch.d.terra && f?.name === TERRENO ? { dono: c.terra, ch: D.ch, meu: c.terra === id, andar: -f.depth - 1, x: J.W.me.x - f.ox, z: J.W.me.z - f.oz } : null;
  }
  // o que a tela desenha. `em`: a hora de agora, só quando algo muda, pra tela acertar o relógio dela
  private terraVista(J: Jog): TerraVista | null {
    const c = this.copiaDe(J.id), D = c?.terra ? this.jog.get(c.terra) : null, t = D?.ch.d.terra; if (!c?.terra || !t) return (J.tv = null);
    const s = JSON.stringify([c.terra, t, D!.ch.d.name]); if (J.tv?.s !== s) J.tv = { s, v: { dono: c.terra, nome: D!.ch.d.name, meu: c.terra === J.id, covas: structuredClone(t.covas), tem: { ...t.tem }, visita: t.visita, em: Date.now() } };
    return J.tv.v;
  }
  private passaTerra(c: Copia) {
    const f = FLOORS.find((q) => q.name === TERRENO)!, pode = this.jog.has(c.terra!);
    for (const id of [...c.gente.keys()]) {
      const J = this.jog.get(id); if (!J) { if (id !== c.terra && !pode) c.gente.delete(id); continue; }
      const m = J.W.me; if (!pode || (m.t >= 1 && m.z - f.oz === SAIDA_T[1] && Math.abs(m.x - f.ox - SAIDA_T[0]) <= 1)) this.deixa(id); // passou da porteira, ou o dono saiu do jogo
    }
    const tem = [...c.gente.keys()].some((id) => this.jog.has(id)); if (tem) c.vazia = 0; else c.vazia ||= Date.now();
    if (!c.gente.size || (c.vazia && Date.now() - c.vazia > COPIA_VAZIA)) this.copias = this.copias.filter((q) => q !== c);
  }
  // ------------------------------------------------------------------ arena (ARENA-PVP.md): uma cópia do pátio pra cada luta. A Central junta os times e faz as contas; aqui corre a hora
  acabouArena: (modo: Disputa["modo"], times: Disputa["times"], venceu: -1 | 0 | 1, placar: [number, number]) => Map<string, { dp: number; p: number; marcas: number }> = () => new Map();
  podeArena(id: string): string | void {
    const J = this.jog.get(id); if (!J) return "Você não está no mundo.";
    if (J.W.me.dead) return "Levante antes.";
    if (this.copiaDe(id)) return "Saia da masmorra antes.";
    if (J.W.duelo || J.W.pvpT > 0) return "Termine a briga antes.";
  }
  abreArena(modo: Disputa["modo"], times: Disputa["times"]): string | void {
    const ids = times.flat(), f = FLOORS.find((q) => q.name === PATIO)!;
    for (const id of ids) { const por = this.podeArena(id); if (por) return `${this.jog.get(id)?.ch.d.name ?? "Alguém"} não pôde entrar agora.`; }
    if (this.copias.filter((c) => !c.terra).length >= COPIAS_MAX + 10) return "O pátio está cheio agora.";
    const A = new Arena(true, true), m = this.chao.para(() => 0), d: Disputa = { modo, times, fase: "conta", t: DISPUTA.conta, rodada: 1, placar: [0, 0], ultimo: null };
    A.time = this.A.time;
    const Z = new TileWorld(new Character(newCharacter("Zelador", "guerreiro")), m, this.rng, [], [1, 466], V(), V, m.morador, A); A.sai(Z);
    const c: Copia = { n: this.copiaN++, nome: PATIO, A, gente: new Map(), boca: [f.ox + 24, f.oz + 24], vazia: 0, gente0: ids.length, caiu: 0, fim: 0, disputa: d, antes: new Map(), espera: 0 };
    this.copias.push(c);
    for (const id of ids) { const J = this.jog.get(id)!, W = J.W; c.gente.set(id, { volta: [W.me.x, W.me.z, J.andar] }), c.antes!.set(id, { hp: J.ch.d.hp, mp: J.ch.d.mp, cds: { ...W.cds } }); this.troca(J, A, ...this.ponta(c, id)), this.poeNoPatio(J, d); }
    this.grupos(); // daqui pra frente aliado é quem está no seu time
    this.rodadaNova(c);
  }
  private poeNoPatio(J: Jog, d: Disputa) { (J.W.disputa = d), (J.ch.patio = true), J.ch.recompute(); }
  private ponta(c: Copia, id: string): [number, number] { const f = FLOORS.find((q) => q.name === PATIO)!, t = c.disputa!.times, i = t[0].includes(id) ? 0 : 1, [x, z] = PATIO_PONTAS[i][t[0].length === 1 ? 0 : t[i].indexOf(id)]; return [f.ox + x + (t[0].length === 1 ? (i ? -1 : 1) : 0), f.oz + z]; }
  private noPatio(c: Copia, time: number): Jog[] { return c.disputa!.times[time].flatMap((id) => { const J = this.jog.get(id); return J && c.gente.has(id) && J.W.A === c.A ? [J] : []; }); }
  private rodadaNova(c: Copia) {
    const d = c.disputa!; (d.fase = "conta"), (d.t = DISPUTA.conta);
    for (const J of [0, 1].flatMap((i) => this.noPatio(c, i))) { const p = this.ponta(c, J.id); J.W.rodada(...p), (J.W.me.facing = d.times[0].includes(J.id) ? Math.PI : 0), (J.fila = []), (J.onde = [J.W.me.x, J.W.me.z]), (J.poe = [++J.epoca, J.W.me.x, J.W.me.z, 0]); J.W.st.root = DISPUTA.conta; }
    this.contaTodos(c, { k: "arena", fase: "conta", n: DISPUTA.conta, placar: d.placar });
  }
  private contaTodos(c: Copia, e: Extract<Ev, { k: "arena" }>, por?: (id: string, time: 0 | 1) => Partial<Extract<Ev, { k: "arena" }>>) {
    for (const i of [0, 1] as const) for (const J of this.noPatio(c, i)) J.W.events.push({ ...e, placar: i ? [e.placar[1], e.placar[0]] : [e.placar[0], e.placar[1]], ...por?.(J.id, i) });
  }
  private passaArena(c: Copia, dt: number) {
    const d = c.disputa!, l = [this.noPatio(c, 0), this.noPatio(c, 1)], ficou = d.times.map((t) => t.some((id) => c.gente.has(id)));
    if (d.fase === "fim") { if ((d.t -= dt) <= 0) this.fechaArena(c); return; }
    if (!ficou[0] || !ficou[1]) return this.fimArena(c, ficou[0] ? 0 : ficou[1] ? 1 : -1); // desistiu
    const antes = Math.ceil(d.t); d.t -= dt;
    if (d.fase === "conta") {
      // um time inteiro sem internet: espera um pouco antes de dar a luta pro outro
      if (!l[0].length || !l[1].length) { (c.espera! += dt), (d.t = Math.max(d.t, 1)); if (c.espera! > DISPUTA.espera) this.fimArena(c, l[0].length ? 0 : l[1].length ? 1 : -1); return; }
      if (l.flat().some((J) => J.dorme) && (c.espera! += dt) < DISPUTA.espera) return void (d.t = DISPUTA.conta); // ainda carregando o pátio
      const n = Math.max(0, Math.ceil(d.t));
      if (n < antes && n > 0) this.contaTodos(c, { k: "arena", fase: "conta", n, placar: d.placar });
      if (d.t <= 0) { (d.fase = "luta"), (d.t = DISPUTA.dura); for (const J of l.flat()) delete J.W.st.root, (J.W.target ??= J.W.rivais[0] ?? null); this.contaTodos(c, { k: "arena", fase: "vale", n: d.rodada, placar: d.placar }); }
      return;
    }
    if (d.fase === "entre") { if (d.t <= 0) d.rodada++, this.rodadaNova(c); return; }
    const pe = l.map((q) => q.filter((J) => !J.W.me.dead));
    if (pe[0].length && pe[1].length && d.t > 0) return;
    // acabou o tempo: leva quem perdeu menos vida, em porcentagem
    const resta = pe.map((q, i) => q.reduce((s, J) => s + vidaDe(J.ch), 0) / d.times[i].length), dif = Math.abs(resta[0] - resta[1]) < 0.01 ? 0 : resta[0] - resta[1], quem: -1 | 0 | 1 = dif > 0 ? 0 : dif < 0 ? 1 : -1;
    if (quem === 0 || quem === 1) d.placar[quem]++;
    d.ultimo = quem;
    const venceu = d.placar[0] >= DISPUTA.vence ? 0 : d.placar[1] >= DISPUTA.vence ? 1 : d.rodada >= DISPUTA.rodadas ? (d.placar[0] > d.placar[1] ? 0 : d.placar[1] > d.placar[0] ? 1 : -1) : null;
    if (venceu !== null) return this.fimArena(c, venceu);
    (d.fase = "entre"), (d.t = DISPUTA.entre);
    for (const J of l.flat()) J.W.calm(), J.W.soltaAlvo();
    this.contaTodos(c, { k: "arena", fase: "rodada", n: d.rodada, placar: d.placar }, (_id, i) => ({ venceu: quem < 0 ? null : quem === i }));
  }
  private fimArena(c: Copia, venceu: -1 | 0 | 1) {
    const d = c.disputa!; (d.fase = "fim"), (d.t = DISPUTA.fim), (d.ultimo = venceu);
    const r = this.acabouArena(d.modo, d.times, venceu, d.placar);
    for (const J of [0, 1].flatMap((i) => this.noPatio(c, i))) J.W.calm(), J.W.soltaAlvo();
    this.contaTodos(c, { k: "arena", fase: "fim", n: d.rodada, placar: d.placar }, (id, i) => ({ venceu: venceu < 0 ? null : venceu === i, ...r.get(id) }));
  }
  private fechaArena(c: Copia) { for (const id of [...c.gente.keys()]) this.saiDoPatio(c, id); this.copias = this.copias.filter((q) => q !== c); }
  // de volta pro lugar exato, com a vida e as recargas de antes
  private saiDoPatio(c: Copia, id: string) {
    const v = c.gente.get(id)?.volta, a = c.antes!.get(id), J = this.jog.get(id); c.gente.delete(id); if (!v || !J) return;
    J.W.rodada(...c.boca), (J.W.disputa = null), (J.ch.patio = false), J.ch.recompute();
    (J.andar = v[2] as Andar), this.troca(J, this.A, v[0], v[1]), (J.W.protT = GUERRA.chega);
    if (a) Object.assign(J.W.cds, a.cds), (J.ch.d.hp = Math.min(J.ch.stats.hpMax, Math.max(1, a.hp))), (J.ch.d.mp = Math.min(J.ch.stats.mpMax, a.mp));
    this.grupos();
  }
  private placarDe(J: Jog) {
    const d = J.W.disputa; if (!d || !this.copiaDe(J.id)) return null;
    const i = d.times[0].includes(J.id) ? 0 : 1, um = (id: string) => { const o = this.jog.get(id), c = this.copiaDe(id); return { id, nome: o?.ch.d.name ?? "fora", cls: o?.ch.d.cls ?? "guerreiro", hp: o && c ? Math.max(0, Math.round(vidaDe(o.ch) * 100)) : 0, caiu: !o || !c || o.W.me.dead }; };
    return { modo: d.modo, fase: d.fase, ate: Math.round((J.W.A.time + d.t) * 10) / 10, rodada: d.rodada, placar: i ? [d.placar[1], d.placar[0]] : d.placar, nos: d.times[i].map(um), eles: d.times[1 - i].map(um) };
  }
  // sai da cópia e volta pra onde estava quando o portal abriu
  deixa(id: string) {
    const c = this.copiaDe(id), J = this.jog.get(id); if (!c) return;
    if (c.disputa) return this.saiDoPatio(c, id); // desistiu: a próxima volta do relógio dá a luta pro outro lado
    const v = c.gente.get(id)!.volta;
    c.gente.delete(id);
    if (!J) return;
    if (J.W.me.dead) J.W.respawn(v[0], v[1]);
    J.andar = v[2] as Andar, this.troca(J, this.A, v[0], v[1]);
  }
  private troca(J: Jog, A: Arena, x: number, z: number) {
    const W = J.W;
    W.apeia(), W.stop(), W.stopChan(), W.soltaAlvo();
    W.A.sai(W), (W.A = A), W.moveTo(x, z);
    W.nGrupo = this.copiaDe(J.id)?.gente0 ?? 0; // quem um chefe chama no meio da luta vem do tamanho do grupo que entrou
    (J.fila = []), (J.onde = [W.me.x, W.me.z]), (J.poe = [++J.epoca, W.me.x, W.me.z, 0]);
    this.teto(J), this.cochila(J);
  }
  // cópia sem ninguém dentro fecha depois de um tempo; nela nada renasce; e quem saiu pela porta volta pro mundo de todos
  private cuida() {
    for (const c of [...this.copias]) {
      if (c.disputa) continue; // a arena tem o relógio dela
      if (c.terra) { this.passaTerra(c); continue; }
      c.A.respawns.length = 0;
      for (const id of [...c.gente.keys()]) { const J = this.jog.get(id); if (J && floorAt(J.W.me.x, J.W.me.z) < 0) c.gente.delete(id), this.troca(J, this.A, J.W.me.x, J.W.me.z); }
      // pisou no portal do fim: volta pra onde estava quando ele abriu
      if (c.A.saida) for (const id of [...c.gente.keys()]) { const m = this.jog.get(id)?.W.me; if (m && !m.dead && m.x === c.A.saida[0] && m.z === c.A.saida[1] && m.t >= 1) this.deixa(id); }
      const l = [...c.gente.keys()].flatMap((id) => this.jog.get(id) ?? []), agora = Date.now();
      // caiu todo mundo: uns segundos no chão, e o grupo volta pra onde estava. Com um de pé (ou a tempo do Reviver), a luta continua
      if (!l.length || l.some((J) => !J.W.me.dead)) c.caiu = 0;
      else if (!c.caiu) { c.caiu = agora; for (const J of l) J.W.events.push({ k: "conta", text: `O grupo inteiro caiu. ${c.nome} fecha, e vocês voltam pra onde estavam.` }); }
      else if (agora - c.caiu > CAIU_TODO) { for (const J of l) this.deixa(J.id); this.copias = this.copias.filter((q) => q !== c); continue; }
      // terminou: dá tempo de pegar o que caiu, e depois a volta é sozinha
      if (c.A.saida) { c.fim ||= agora; if (agora - c.fim > FIM_VOLTA) for (const J of l) this.deixa(J.id); }
      const tem = [...c.gente.keys()].some((id) => this.jog.has(id));
      if (tem) c.vazia = 0; else c.vazia ||= Date.now();
      if (!c.gente.size || (c.vazia && Date.now() - c.vazia > COPIA_VAZIA)) this.copias.splice(this.copias.indexOf(c), 1);
    }
  }
  // montaria só a céu aberto: casa e masmorra não
  private teto(J: Jog) { const m = J.W.me; J.W.podeMontar = !casaEm(m.x, m.z) && floorAt(m.x, m.z) < 0; }
  // ------------------------------------------------------------------ vontades
  quer(id: string, q: Quer) {
    const J = this.jog.get(id);
    if (!J || J.quer.length > 12) return;
    if (q.k === "tudo") return this.acorda(J), void (J.poe = [++J.epoca, J.W.me.x, J.W.me.z, 0]);
    if (J.dorme) return;
    J.quer.push({ q, ate: J.W.A.time + 1.2 });
  }
  private mob(A: Arena, id: number) { return A.mobs.find((m) => m.id === id) ?? (id < -2e6 ? A.jogadores.map((W) => A.vulto(W)).find((m) => m.id === id) ?? null : null); }
  // dois jogadores se veem: mesmo chão (o mundo comum ou a mesma cópia) e perto
  private junto(a: Jog, b: Jog) { return a.W.A === b.W.A && cheb(a.W.me.x, a.W.me.z, b.W.me.x, b.W.me.z) <= VISTA; }
  // ------------------------------------------------------------------ duelo (src/sim/pvp.ts). Devolve por que não pode; `comeca`: aceitaram, vale agora
  duela(a: string, b: string, comeca: boolean): string | void {
    const A = this.jog.get(a), B = this.jog.get(b);
    if (!A || !B || A.dorme || B.dorme) return "Essa pessoa não está pronta.";
    for (const J of [A, B]) {
      const quem = J === A ? "Você" : J.ch.d.name;
      if (J.W.me.dead) return `${quem} está no chão.`;
      if (J.W.duelo) return `${quem} já está num duelo.`;
      if (J.W.combatT > 0) return `${quem} está em luta.`;
      if (floorAt(J.W.me.x, J.W.me.z) >= 0 || casaEm(J.W.me.x, J.W.me.z)) return "Duelo só a céu aberto.";
    }
    if (hostil(A.W, B.W)) return "Aqui vocês já podem lutar pra valer.";
    if (A.W.A !== B.W.A || cheb(A.W.me.x, A.W.me.z, B.W.me.x, B.W.me.z) > PVP.chama) return "Chegue mais perto.";
    if (!comeca) return;
    for (const J of [A, B]) J.W.apeia(), J.W.stop(), J.W.stopChan();
    A.W.duelo = B.W.duelo = { a: A.W, b: B.W, x: Math.round((A.W.me.x + B.W.me.x) / 2), z: Math.round((A.W.me.z + B.W.me.z) / 2), conta: PVP.conta + 0.001, t: PVP.dura };
  }
  desiste(id: string) { const W = this.jog.get(id)?.W; if (W?.duelo) W.fimDoDuelo(rivalDe(W)); }
  private faz(J: Jog, q: Quer): boolean {
    const W = J.W, chegando = J.fila.length > 0 || W.me.t < 1; // pegar, colher e subir esperam os pés chegarem
    switch (q.k) {
      case "manso": W.mudaManso(q.v); return true;
      case "postura": W.poePostura(q.p); return true;
      case "alvo": { const m = q.id === null ? null : this.mob(W.A, q.id); if (q.id !== null && (!m || (m.gente && !W.rivais.includes(m)))) return true; if (!m) return W.soltaAlvo(), true; W.largou = false; W.mudaManso(q.so === true); if (W.target !== m) W.target = m && m.sim.state !== "dead" && !m.sim.hide && cheb(m.x, m.z, W.me.x, W.me.z) <= VISTA ? m : null; return true; }
      case "cast": if (chegando && SKILL[q.id]?.kind === "channel") return false; W.cast(q.id, q.x === undefined || q.z === undefined ? undefined : [Math.round(q.x), Math.round(q.z)]); return true;
      case "para": W.stopChan(); return true;
      case "pocao": W.potion(q.id); return true;
      case "monta": if (!W.montado) W.monta(); return true;
      case "apeia": W.apeia(); return true;
      case "amigo": W.amigo = q.id; return true;
      case "pega": { if (chegando) return false; if (!q.c) return W.takeTodos(), true; const c = W.A.corpses.find((k) => k.id === q.c); if (c) W.take(c, q.q); return true; } // take confere de quem é
      case "colhe": { if (chegando) return false; const p = q.corpo ? W.A.corpses.find((k) => k.id === q.p)?.couro : W.jaz.pontos.find((k) => k.id === q.p); if (!p || W.me.dead || W.chan?.ponto === p || cheb(p.x, p.z, W.me.x, W.me.z) > (p.of === "pesca" ? 3 : 2)) return true;
        const nao = W.jaz.impede(J.ch, p) ?? (W.combatT > 0 && W.A.mobs.some((m) => m.angry && m.dono === W && cheb(m.x, m.z, W.me.x, W.me.z) < 12) ? "Só fora de luta." : null);
        if (nao) return W.events.push({ k: "warn", text: nao }), true;
        (W.combatT = 0), (W.target = null), W.colheAqui(p); return true; }
      case "tudo": return true;
      case "acorda": if (W.disputa) return true; if (W.me.dead) this.copiaDe(J.id) ? this.deixa(J.id) : W.respawn(...this.acordaEm(J)), (W.protT = GUERRA.chega); return true; // dentro da cópia, desistir é sair dela
      case "levanta": if (!W.disputa) W.reviver(this.perdeu.get(J.id) ?? 0); return true;
    }
  }
  private perdeu = new Map<string, number>();
  // caiu dentro de gruta: conta onde fica a boca dela
  private acordaEm(J: Jog): [number, number] { if (TESTE.ligado) return PROVA_AT; const i = floorAt(J.W.me.x, J.W.me.z), f = FLOORS[i], p = f && PORTALS.find((q) => q.dir === "down" && q.floor === i + f.depth + 1); return acorda(this.mapa(J.id)!, p?.x ?? J.W.me.x, p?.z ?? J.W.me.z); }
  // ------------------------------------------------------------------ grupo: o amigo do lado, visto pela regra
  // na arena, o time manda: quem é do seu grupo e caiu do outro lado é rival
  private turma(id: string): string[] { const d = this.copiaDe(id)?.disputa; return d ? (d.times[0].includes(id) ? d.times[0] : d.times[1]) : this.grupoDe(id); }
  grupos() {
    for (const J of this.jog.values()) J.W.aliados = this.turma(J.id).filter((k) => k !== J.id).flatMap((k) => { const o = this.jog.get(k); return o ? [this.aliado(o)] : []; });
  }
  private aliado(o: Jog): Aliado {
    const W = o.W, ch = o.ch;
    return {
      id: o.id, w: W.me, grupo: () => true, leva() { /* no servidor cada um leva no seu mundo: TileWorld.nosAliados */ },
      vida: () => ({ hp: ch.d.hp, max: ch.stats.hpMax, caido: W.me.dead }),
      cura: (k) => { const a = ch.d.hp; W.curado(k); return Math.round(ch.d.hp - a); },
      recebe: (r) => W.recebe(r),
      anjo: (k) => void W.buffs.push({ id: "anjo", name: "Anjo da Guarda", t: 30, max: 30, v: k * 100 }),
      levanta: (k) => { if (!W.me.dead) return; W.me.dead = false; ch.d.hp = Math.round(ch.stats.hpMax * k); ch.d.xp += this.perdeu.get(o.id) ?? 0; W.moveTo(W.me.x, W.me.z); W.protT = GUERRA.levanta; W.buffs.push({ id: "veu", name: SKILL.veu.name, t: 6, max: 6, v: 0, pool: Math.round(ch.stats.hpMax * 0.25) }); }, // tempo de respirar
    };
  }
  // ------------------------------------------------------------------ um passo do mundo
  passa(dt = PASSO_LUTA) {
    for (const J of this.jog.values()) if (J.dorme && Date.now() > J.dorme) this.acorda(J), this.volta(J);
    for (const J of this.jog.values()) J.quer = J.quer.filter(({ q, ate }) => { try { return !this.faz(J, q) && ate > J.W.A.time; } catch (e) { console.error("quer", q.k, e instanceof Error ? e.stack : e); return false; } });
    // todos os chãos no mesmo relógio: recarga e reforço de quem passa de um pro outro continuam valendo
    const hora = this.A.time, todos = this.chaos();
    for (const A of todos) (A.time = hora), A.passa(dt);
    if (this.jog.size) for (const A of todos) A.time = hora + dt;
    for (const c of [...this.copias]) if (c.disputa) this.passaArena(c, dt);
    this.cuida();
    for (const J of this.jog.values()) {
      const m = J.W.me;
      // a regra mudou você de lugar (salto, investida, puxão, escada): os passos que vinham de antes não valem mais
      if (m.x !== J.onde[0] || m.z !== J.onde[1]) { (J.fila = []), (J.onde = [m.x, m.z]), (J.poe = [++J.epoca, m.x, m.z, m.t < 1 ? m.dur : 0]); const c = casaEm(m.x, m.z); if (!c) J.andar = 0; this.teto(J); }
      if (this.terra(J) !== J.terra || (J.dorme && J.W.A.jogadores.includes(J.W))) this.cochila(J);
      const l = J.W.events;
      J.W.events = [];
      for (const e of l) {
        if (e.k === "swing") J.golpes++; // habilidade vai inteira, logo abaixo
        if (e.k === "die") this.perdeu.set(J.id, e.loss);
        if (e.k === "duelo" && e.fase === "venceu") for (const o of this.jog.values()) if (this.junto(o, J)) o.ev.push({ k: "log", text: `${J.ch.d.name} venceu ${e.com} num duelo.`, color: "#ffd84a" });
        if (e.k === "home") J.W.moveTo(...pedraDe(J.ch.d.lar).volta);
        if (e.k === "kill") this.missao(J, e.mob), this.matou(J.id);
        const v = vaiEv(e);
        J.ev.push(v);
        if (DE_TODOS.has(e.k)) { const [x, z] = this.lugar(J.W.A, e, m); for (const o of this.jog.values()) if (o !== J && o.W.A === J.W.A && cheb(o.W.me.x, o.W.me.z, x, z) <= VISTA) o.ev.push(v); }
        // o que se faz os outros também veem
        if (DE_OUTRO.has(e.k)) for (const o of this.jog.values()) if (o !== J && !o.dorme && this.junto(o, J) && !(e.k === "apoio" && (!e.em || e.em === o.id))) o.ev.push({ k: "deoutro", de: J.id, e: structuredClone(v) });
      }
    }
  }
  private lugar(A: Arena, e: Ev, m: { x: number; z: number }): [number, number] {
    const q = e as { id?: unknown; x?: number; z?: number }, b = typeof q.id === "number" ? this.mob(A, q.id) ?? A.corpses.find((c) => c.mob.id === q.id) : null;
    return b ? [b.x, b.z] : q.x !== undefined && q.z !== undefined ? [q.x, q.z] : [m.x, m.z];
  }
  // abate conta pra missão de todo mundo do grupo que está por perto
  private missao(J: Jog, m: Mob) {
    // no chefe, a façanha é de todo mundo que lutou, mesmo sem grupo
    const lutou = J.W.A.participou(m), so = lutou.length <= 1, deGrupo = (m.porte?.hp ?? 1) > 1;
    if (m.sim.tpl.boss) for (const W of new Set([J.W, ...lutou])) { const f = (W.ch.d.feitos ??= { a: 0, c: 0 }); f.c++, abateu(W.ch.d, m.sim.tpl.id, so, deGrupo); }
    if (J.W.A === this.A && m.x < 1000) this.pontua(J.id, mapaDe(m.z), m.sim.tpl.boss ? DOMINIO.chefe : (m.sim.tpl as { lider?: boolean }).lider ? DOMINIO.lider : DOMINIO.bicho);
    for (const id of new Set([J.id, ...this.grupoDe(J.id)])) {
      const o = this.jog.get(id);
      if (!o || o.W.A !== J.W.A || cheb(o.W.me.x, o.W.me.z, m.x, m.z) > VISTA) continue;
      (o.ch.d.feitos ??= { a: 0, c: 0 }).a++;
      if (!m.sim.tpl.boss) abateu(o.ch.d, m.sim.tpl.id, so, false);
      for (const q of QUESTS) { contaNa(q, o.ch.d.quests?.[q.id], m.sim.tpl.id, m.sim.tpl.ver); }
    }
  }
  // ------------------------------------------------------------------ o que cada um fica sabendo
  quadros(): Map<string, Quadro> {
    const out = new Map<string, Quadro>(), perto = new Set<Mob>(), l = [...this.jog.values()], estados = new Map<string, { s: string; e: EstadoOutro }>();
    const vistos = l.map((J) => J.dorme ? [] : [...J.W.A.mobs, ...J.W.rivais].filter((m) => cheb(m.x, m.z, J.W.me.x, J.W.me.z) <= VISTA && !(m.gente && m.sim.hide) && (perto.add(m), true)));
    for (const m of perto) { const j = jeito(m), s = JSON.stringify(j), a = this.jeitos.get(m.id); if (!a || a.s !== s) this.jeitos.set(m.id, { s, j, v: (a?.v ?? 0) + 1 }); }
    if (this.jeitos.size > 6000) { const vivos = new Set(this.chaos().flatMap((A) => A.mobs.map((m) => m.id))); for (const k of this.jeitos.keys()) if (!vivos.has(k)) this.jeitos.delete(k); }
    l.forEach((J, i) => {
      const q: Quadro = {}, ha = new Set<number>(), chega = [], p = [];
      for (const m of vistos[i]) {
        const a = J.ve.get(m.id), j = this.jeitos.get(m.id)!, s = `${m.x},${m.z},${Math.ceil(m.sim.hp)},${m.sim.state},${Math.round(m.facing * 10)},${m.sim.tpl.id}`;
        ha.add(m.id);
        if (!a) chega.push(bicho(m));
        else if (a.p.slice(a.p.lastIndexOf(",") + 1) !== m.sim.tpl.id) chega.push(bicho(m)); // mudou de forma
        if (!a || a.p !== s || a.v !== j.v) p.push(passoBicho(m, !a || a.v !== j.v ? j.j : undefined)), J.ve.set(m.id, { v: j.v, p: s });
      }
      const some = [...J.ve.keys()].filter((k) => !ha.has(k));
      for (const k of some) J.ve.delete(k);
      if (chega.length) q.chega = chega;
      if (p.length) q.p = p;
      if (some.length) q.some = some;
      if (!J.dorme) for (const o of l) if (o !== J) {
        const ve = !o.dorme && this.junto(o, J), a = J.viu.get(o.id);
        if (!ve) { if (a !== undefined) J.viu.delete(o.id), J.ev.push({ k: "deoutro", de: o.id, estado: null }); continue; }
        const e = estados.get(o.id) ?? (estados.set(o.id, this.estado(o)), estados.get(o.id)!);
        if (a !== e.s) J.viu.set(o.id, e.s), J.ev.push({ k: "deoutro", de: o.id, estado: e.e });
      }
      for (const k of J.viu.keys()) if (!this.jog.has(k)) J.viu.delete(k), J.ev.push({ k: "deoutro", de: k, estado: null });
      if (J.ev.length) (q.ev = J.ev), (J.ev = []);
      const ch = J.ch.takeEvents().filter((e) => e.type !== "xp");
      if (ch.length) q.ch = ch;
      if (J.poe) (q.poe = J.poe), (J.poe = null);
      const corpos = J.W.A.corpses.filter((c) => cheb(c.x, c.z, J.W.me.x, J.W.me.z) <= VISTA).map((c) => corpo(c, J.id, (id) => this.jog.get(id)?.ch.d.name)), sc = JSON.stringify(corpos);
      if (sc !== J.corpos) (J.corpos = sc), (q.corpos = corpos);
      if (!J.dorme) { const pt = J.W.A.jaz.pontos.filter((p) => cheb(p.x, p.z, J.W.me.x, J.W.me.z) <= 42).map((p): PontoVisto => [p.id, p.reg, p.x, p.z, p.resta, p.seed]), sp = JSON.stringify(pt); if (sp !== J.pontos) (J.pontos = sp), (q.pontos = pt); }
      const eu = this.muda(J.eu, this.eu(J)); if (eu) q.eu = eu;
      // vida, mana e experiência toda vez; o resto do personagem duas vezes por segundo, ou na hora em que algo aconteceu
      const d = J.ch.d, tudo = ch.length > 0 || !!q.ev?.some((e) => e.k === "kill" || e.k === "train" || e.k === "colheu" || e.k === "heal" || e.k === "status") || (J.dT = J.dT - 1) <= 0;
      if (tudo) J.dT = 5;
      const dd = this.muda(J.d, tudo ? (d as unknown as Record<string, unknown>) : { hp: d.hp, mp: d.mp, xp: d.xp, level: d.level, gold: d.gold }); if (dd) q.d = dd as Partial<CharacterData>;
      if (Object.keys(q).length) (q.h = Math.round(J.W.A.time * 100) / 100), out.set(J.id, q);
    });
    return out;
  }
  // a mochila mudou por fora da luta (loja, troca, ofício): manda a ficha inteira de novo, mesmo que daqui pareça igual
  refaz(id: string) { const J = this.jog.get(id); if (J) (J.d = {}), (J.dT = 0); }
  ficha(id: string): Quadro { const J = this.jog.get(id)!; return { d: this.muda(J.d, J.ch.d as unknown as Record<string, unknown>) as Partial<CharacterData> }; }
  private muda(velho: Record<string, string>, novo: Record<string, unknown>) {
    let o: Record<string, unknown> | null = null;
    for (const [k, v] of Object.entries(novo)) { const s = JSON.stringify(v) ?? "null"; if (velho[k] !== s) (velho[k] = s), ((o ??= {})[k] = v ?? null); }
    return o;
  }
  // o que está ligado em alguém, pra quem olha de fora. `s` muda só quando algo liga, desliga ou é fincado: o tempo correndo não conta
  private estado(J: Jog): { s: string; e: EstadoOutro } {
    const W = J.W, e: EstadoOutro = { b: W.me.dead ? [] : [...new Set(W.buffs.map((b) => b.id))], props: W.props.map((p) => ({ id: p.id, kind: p.kind, x: p.x, z: p.z, t: Math.round(p.t * 10) / 10, age: Math.round(p.age * 10) / 10 })) };
    if (W.cancao) e.can = W.cancao;
    if (W.combatT > 0) e.luta = 1;
    if (W.escondido) e.some = 1;
    if (W.chan && !W.chan.ponto) e.chan = W.chan.id;
    if (J.ch.d.cls === "barbaro") e.furia = Math.round(W.mec.n / 20) * 20;
    return { s: JSON.stringify({ ...e, props: e.props.map((p) => p.id) }), e };
  }
  private eu(J: Jog): Record<string, unknown> {
    const W = J.W, r = (n: number) => Math.round(n * 10) / 10, v = W.mecBoss, s = W.spotAt(W.me.x, W.me.z);
    return {
      spot: s && { name: s.name, lv: s.zone.levels, renda: RENDA[s.renda].nome, dica: s.dica, kills: s.due ? LIDER_A_CADA : s.kills, need: LIDER_A_CADA, lider: s.lider, vivo: !!s.boss },
      alvo: W.target?.id ?? null, cds: Object.fromEntries(Object.entries(W.cds).map(([k, t]) => [k, r(W.A.time + t)])), gcd: r(W.gcd > 0 ? W.A.time + W.gcd : 0), pot: r(W.potCd > 0 ? W.A.time + W.potCd : 0), golpe: r(W.me.atk > 0 ? W.A.time + W.me.atk : 0), golpeM: r(W.golpeM), tonCd: r(W.tonCd > 0 ? W.A.time + W.tonCd : 0), ton: W.ton && { id: W.ton.id, v: W.ton.v, tpl: W.ton.tpl, max: W.ton.max, ate: r(W.A.time + W.ton.t) }, luta: W.combatT > 0, prot: regraAqui(W.me.x, W.me.z) !== "seguro" && W.protT > 0 ? r(W.A.time + W.protT) : 0, pvp: W.pvpT > 0 ? r(W.A.time + W.pvpT) : 0,
      buffs: W.buffs.map((b) => ({ ...b, t: b.max >= 1e6 ? b.t : r(W.A.time + b.t), tick: undefined, pool: b.pool && Math.ceil(b.pool) })), apoios: W.apoios.l.map((q) => ({ ...q, t: r(W.A.time + q.t) })),
      st: Object.fromEntries(Object.entries(W.st).map(([k, t]) => [k, r(W.A.time + t!)])), stMax: W.stMax, lento: W.slowT > 0 ? r(W.A.time + W.slowT) : 0, sangra: W.bleed.map((b) => ({ ...b, t: r(W.A.time + b.t), tick: 1 })), pocas: W.pools.map((p) => ({ ...p, t: r(W.A.time + p.t), tick: 1 })),
      chan: W.chan && { id: W.chan.id, max: W.chan.max, de: r(W.A.time - W.chan.t), ponto: W.chan.ponto?.id }, montado: W.montado?.id ?? null, montando: W.montando && { id: W.montando.m.id, de: r(W.A.time - W.montando.t) },
      arena: this.placarDe(J), terra: this.terraVista(J), masm: this.masmorra(J), mec: soDados(W.mec), morto: W.me.dead, props: W.props.map((p) => ({ ...p, t: r(W.A.time + p.t), age: 0, de: r(W.A.time - p.age), tick: 0 })), vel: r(W.vel * 10) / 10, hpPct: J.ch.hpPct,
      furia: v && { m: v.m.id, d: v.d, dur: v.dur, de: r(W.A.time - v.t), esc: Math.ceil(v.esc), escMax: Math.ceil(v.escMax), raio: v.raio, passo: v.passo },
    };
  }
  // o que a tela precisa pra fechar os mesmos portões e acender o portal
  private masmorra(J: Jog): Masmorra | null { const c = this.copiaDe(J.id); return c && !c.disputa && !c.terra ? { nome: c.nome, limpas: c.A.salas.filter((v) => v.limpa).map((v) => chaveSala(v.f, v.s)), saida: c.A.saida } : null; }
  get hora() { return this.A.time; }
}
