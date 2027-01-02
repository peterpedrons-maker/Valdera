import { TESTE, noNivel } from "../src/sim/teste";
import { MONSTERS } from "../src/sim/data/monsters";
import { ajusta, ajustaTudo, mudados, type Valor } from "../src/sim/ajustes";
import { ehClassica } from "../src/sim/data/classico";
import { REP_VOLTA, patenteDe, repDe } from "../src/sim/faccoes";
import { semeia, tituloDe } from "../src/sim/conquistas";
import { migraCozinha, migraFerr } from "../src/sim/coleta";
import { completa } from "../src/sim/loot";
import type { Aparencia } from "../src/sim/data/aparencia";
import { Character, newCharacter, type CharacterData } from "../src/sim/character";
import { INV_H, INV_W } from "../src/sim/inventory";
import { tpl } from "../src/sim/data/items";
import { BONECOS_MAX, NOME, VEL_MAX, VISTA, fichaVista, type Boneco, type DoServidor, type Passo, type Perto } from "../src/sim/rede/protocolo";
import type { LinhaRank, Ranking } from "../src/sim/rede/protocolo";
import { Central } from "../src/sim/social/central";
import { PAPEL_DE, nivelGuilda } from "../src/sim/social/regras";
import { acertaCurva, xpToNext } from "../src/sim/progression";
import { trocaArmas, trocaVeste } from "../src/sim/troca-armas";
import type { Ficha, Pedido } from "../src/sim/social/tipos";
import type { ClassId } from "../src/sim/types";
import { fazAcao, type Resposta, type Quem as Pedinte } from "../src/sim/acoes";
import type { Quer } from "../src/sim/rede/foto";
import { Rng } from "../src/sim/rng";
import { randomBytes, randomUUID } from "node:crypto";
import type { Banco } from "./banco";
import { Cerca, frase, type Quem, type Tipo } from "./cerca";
import { PEOPLE } from "../src/sim/data/people";
import type { Chao } from "./chao";
import { Luta } from "./luta";

// O MUNDO DO SERVIDOR. Quem está dentro, onde está, quem enxerga quem, e a Central do social com as mochilas de verdade.
// A luta e as ações moram aqui também (`Luta`, `acoes.ts`): o jogo de cada um só manda vontades. O modo ensaio, sem luta e aceitando o personagem que o
// jogo manda (`guarda`), existe só pras provas, e a porta não abre pra fora assim.
export interface Linha { manda(m: DoServidor): void; derruba(texto: string): void }
interface Dentro { id: string; conta: string; linha: Linha; ch: Character; rev: number; sujo: boolean; f: Ficha; lado: number; anda: boolean; golpe: number; montaria: string | null; ult: number; saldo: number; ve: Map<string, string>; visao: number; foi: string }
const CELA = VISTA;
const SOLTAS = new Set(["atributo", "sobe", "barra", "trocaBarra", "viu", "usaMontaria", "presente", "fantasia"]); // não mexem na mochila: valem até no meio de uma troca
export class Mundo {
  dentro = new Map<string, Dentro>();
  C: Central;
  private casas = new Map<string, Set<Dentro>>();
  private socialSalvo = -1; private grupoT = 0;
  private grupoV = -1;
  private pressa = false; // trocou, vendeu ou comprou: vai pro disco já, os dois lados juntos. Servidor que cai logo depois não desfaz negócio fechado
  L: Luta | null = null;
  private rng = new Rng(randomBytes(4).readUInt32LE()); // dado de verdade: com o relógio dava pra adivinhar a hora boa de refinar
  cerca: Cerca;
  fechando = false;
  constructor(private b: Banco, private ensaio: boolean, dado?: () => number, private chao?: Chao) {
    this.C = new Central((para, a) => {
      const d = this.dentro.get(para); if (!d) return;
      if (a.t === "bolsa") return this.mochila(d);
      d.linha.manda({ t: "aviso", a });
    }, dado);
    ajustaTudo(b.ajustes()); // o que o dono mudou no modo admin vale desde que o servidor abre
    this.C.duelo = (a, b, comeca) => (this.L ? this.L.duela(a, b, comeca) : "Duelo só no mundo online.");
    this.C.desiste = (id) => this.L?.desiste(id);
    this.C.abreEspecial = (nome, quem) => { const r = this.L ? this.L.abre(nome, quem) : "Masmorra de grupo só no mundo online."; return typeof r === "string" ? r : undefined; };
    this.C.deixaEspecial = (id) => this.L?.deixa(id);
    this.C.naEspecial = (id) => { const c = this.L?.copiaDe(id); return c && !c.disputa ? c.nome : null; };
    this.C.abreArena = (modo, times) => (this.L ? this.L.abreArena(modo, times) : "A arena só existe no mundo online.");
    this.C.podeArena = (id) => this.L?.podeArena(id);
    this.C.leiloeiro = (id) => { const w = this.L?.jog.get(id)?.W.me; return !this.L || (!!w && !w.dead && this.chao!.gente.some(([k, x, z, , anda]) => PEOPLE[k]?.service === "leilao" && Math.max(Math.abs(x - w.x), Math.abs(z - w.z)) <= 8 + (anda ?? 0))); };
    this.cerca = new Cerca(b, (t, certeza) => { const texto = `${certeza ? "Trapaça" : "Suspeita"}: ${t}`; this.alerta(texto), this.proDono(texto); });
    const g = b.social(); if (g) this.C.abre(g);
    const vivos = b.vivos(); for (const id of [...this.C.contas.keys()]) if (!vivos.has(id)) this.C.esquece(id); // apagados de antes, que ficaram presos ao nome
    if (!ensaio) {
      if (!chao) throw new Error("Falta o chão (servidor/chao.gz).");
      const L = (this.L = new Luta(chao));
      L.nota = (id, tipo, d) => this.nota(id, tipo, d), L.matou = (id) => { const q = this.quem(id); if (q) this.cerca.matou(q); };
      L.grupoDe = (id) => this.C.grupoDe(id)?.membros ?? [];
      L.acabouArena = (modo, times, venceu, placar) => { const r = this.C.arena.resultado(modo, times, venceu, placar, this.C.agora); this.C.versao++; this.pressa = true; return r; };
      L.reparte = (id, xp, nv) => this.C.reparte(id, xp, nv);
      L.abate = (q, c, reagiu, mapa, ajuda) => this.C.abate(q, c, reagiu, mapa, ajuda);
      L.pontua = (id, mapa, n) => { const e = this.dentro.get(id); if (e) this.C.guerra.soma({ id, d: e.ch.d }, mapa, n); };
    }
  }
  // ------------------------------------------------------------------ a cerca e o dono
  alerta: (texto: string) => void = () => {}; // pra fora daqui: o vigia mostra no PC do dono
  private quem(id: string): Quem | null { const e = this.dentro.get(id); return e ? { conta: e.conta, login: this.b.contaPorId(e.conta)?.login ?? "?", boneco: e.f.nome } : null; }
  nota(id: string, tipo: Tipo, detalhe?: string) { const q = this.quem(id), e = this.dentro.get(id); if (q && e && this.cerca.nota(tipo, q, detalhe)) setTimeout(() => this.tira(id, "O servidor desligou você: chegaram pedidos que o jogo não faz."), 0); }
  // tira do mundo, salvando. Pode voltar: quem impede de voltar é o bloqueio
  tira(id: string, texto: string) { const e = this.dentro.get(id); if (e) this.sai(id), e.linha.derruba(texto); }
  private proDono(texto: string) { const d = this.b.donos(); if (d.size) for (const e of this.dentro.values()) if (d.has(e.conta)) this.diz(e, texto); }
  private diz(e: Dentro, texto: string) { e.linha.manda({ t: "aviso", a: { t: "texto", canal: "sistema", texto } }); }
  // recados com barra que só o dono dá, de dentro do jogo. Devolve false se não é com ele
  comando(id: string, texto: string): boolean {
    const an = /^\/an[uú]ncio(?:\s+([^]*))?$/i.exec(texto.trim()), quem = this.dentro.get(id);
    if (an && quem) {
      if (!this.b.donos().has(quem.conta)) return this.diz(quem, "Só quem cuida do servidor usa esse comando."), true;
      const t = (an[1] ?? "").replace(/\s+/g, " ").trim().slice(0, 160); return t ? this.avisa(t) : this.diz(quem, "Falta o texto: /anuncio Hoje tem chefe às nove"), true;
    }
    const m = /^\/(avisos|expulsar|bloquear|desbloquear)(?:\s+(\S+))?(?:\s+(.+))?$/i.exec(texto.trim()), e = this.dentro.get(id); if (!m || !e) return false;
    if (!this.b.donos().has(e.conta)) return this.diz(e, "Só quem cuida do servidor usa esse comando."), true;
    const cmd = m[1].toLowerCase(); if (cmd === "avisos") { const l = this.b.alertas(true); for (const a of l.slice(0, 8)) this.diz(e, frase(a)); this.diz(e, l.length ? "Pra falar com todo mundo: /anuncio texto. Pra tirar alguém: /expulsar Nome, /bloquear Nome motivo, /desbloquear Nome." : "Nenhum aviso novo."), this.b.viuAlertas(null); return true; }
    const q = m[2] && this.b.contaDoBoneco(this.semAcento(m[2])); if (!q) return this.diz(e, m[2] ? `Não existe personagem chamado ${m[2]}.` : `Falta o nome: /${cmd} Nome`), true;
    if (q.id === e.conta) return this.diz(e, "Essa conta é a sua."), true;
    const la = [...this.dentro.values()].find((o) => o.conta === q.id);
    if (cmd === "expulsar") return this.diz(e, la ? `${la.f.nome} saiu do mundo.` : `${q.nome} não está no mundo.`), la && this.tira(la.id, "Quem cuida do servidor tirou você do mundo."), true;
    this.b.bloqueia(q.id, cmd === "bloquear" ? (m[3] ?? "").slice(0, 120) : null), this.diz(e, cmd === "bloquear" ? `A conta de ${q.nome} foi bloqueada. O personagem continua guardado.` : `${q.nome} pode entrar de novo.`);
    return true;
  }
  // ------------------------------------------------------------------ personagens da conta
  lista(conta: string): Boneco[] { return this.b.bonecos(conta).map((q) => { const d = JSON.parse(q.dados) as CharacterData; return { id: q.id, nome: q.nome, cls: q.cls, nv: q.nv, ap: d.ap, fant: d.fant ?? null, equip: trocaVeste(d.equip), mapa: d.mapa ?? "vale" }; }); }
  cria(conta: string, nome: string, cls: ClassId, ap?: Aparencia): string | null {
    nome = nome.trim().normalize("NFC");
    if (!NOME.test(nome)) return "O nome tem de 3 a 14 letras, sem espaço nem número.";
    if (/^gm/i.test(nome)) return "Nome que começa com GM é reservado.";
    nome = nome[0].toUpperCase() + nome.slice(1).toLowerCase();
    if (this.b.bonecos(conta).length >= BONECOS_MAX) return `Cada conta tem até ${BONECOS_MAX} personagens.`;
    // Jose e José são o mesmo nome: ninguém se passa por outro com um acento
    return this.b.criaBoneco(randomUUID(), conta, this.semAcento(nome), newCharacter(nome, cls, ap)) ? null : "Esse nome já tem dono.";
  }
  private semAcento(n: string) { return n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  apaga(conta: string, id: string, nome: string): string | null {
    const q = this.b.boneco(id, conta);
    if (!q) return "Esse personagem não é seu.";
    if (this.dentro.has(id)) return "Ele está no mundo. Saia antes.";
    if (q.nome.toLowerCase() !== nome.trim().toLowerCase()) return "Escreva o nome dele pra confirmar.";
    if (this.C.contas.get(id)?.guilda) return "Ele ainda está numa guilda. Saia dela antes.";
    if (this.C.temNoLeilao(id)) return "Ele tem coisa no leilão. Tire tudo com o leiloeiro antes.";
    if (!this.b.apagaBoneco(id, conta)) return "Não deu pra apagar.";
    return this.C.esquece(id), null;
  }
  // ------------------------------------------------------------------ entrar e sair
  entra(conta: string, id: string, linha: Linha): string | null {
    const q = this.b.boneco(id, conta);
    if (!q) return "Esse personagem não é seu.";
    for (const o of [...this.dentro.values()]) if (o.conta === conta) this.sai(o.id), o.linha.derruba("Sua conta entrou de outro lugar.");
    const d = this.arruma(JSON.parse(q.dados) as CharacterData), cru = TESTE.ligado && (!d.livre || (ehClassica(d.cls) && !d.molde)), ch = new Character(d);
    semeia(d);
    if (cru) noNivel(ch, d.livre ? d.level : 30, 0); // mundo de teste: já chega com tudo aberto
    ch.learn(); // habilidade que entrou no jogo depois que ele passou do nível dela (Chamar Montaria, Retorno): aprende ao entrar
    const f: Ficha = { id, nome: d.name, titulo: tituloDe(d), cls: d.cls, ap: d.ap, fant: d.fant ?? null, nv: d.level, papel: this.C.contas.get(id)?.f.papel ?? PAPEL_DE[d.cls], online: true, visto: 0, mapa: d.mapa ?? "vale", lugar: "", cidade: false, x: 0, z: 0, hp: d.hp, hpMax: ch.stats.hpMax, mp: d.mp, mpMax: ch.stats.mpMax, equip: d.equip };
    const e: Dentro = { id, conta, linha, ch, rev: q.rev, sujo: false, f, lado: 0, anda: false, golpe: 0, montaria: null, ult: 0, saldo: 0, ve: new Map(), visao: -1, foi: "" };
    this.dentro.set(id, e);
    linha.manda({ t: "ajustes", a: mudados(), dono: this.b.donos().has(conta) });
    linha.manda({ t: "dentro", eu: id, rev: e.rev, d, hora: Date.now() });
    if (this.reabre > Date.now()) linha.manda({ t: "reinicio", em: (this.reabre - Date.now()) / 1000 });
    this.C.entra(f, { d, uid: () => ch.uid() }), (e.f = this.C.contas.get(id)!.f);
    if (this.L) { d.cofre ??= { inv: [], gold: 0, seq: 1 }; const J = this.L.entra(id, ch); (J.W.sorteia = (it) => this.C.sorteia(id, it)), (J.W.sorteiaEntre = (l, it) => this.C.sorteiaEntre(l, it)), (J.W.livre = () => this.C.saqueDe(id) === "livre"); const c = this.L.copiaDe(id); if (c && !c.disputa) this.C.volta(id, [...c.gente.keys()]); this.situa(e); }
    if (this.b.donos().has(conta)) { const l = this.b.alertas(true); if (l.length) this.diz(e, `${l.length === 1 ? "Há um aviso novo" : `Há ${l.length} avisos novos`} da cerca. O último: ${frase(l[0])} Escreva /avisos pra ver.`); }
    return null;
  }
  sai(id: string) {
    const e = this.dentro.get(id); if (!e) return;
    const J = this.L?.jog.get(id), q = this.quem(id)!;
    if (J && !this.fechando && !J.W.me.dead && J.W.combatT > 0 && e.ch.d.hp < e.ch.stats.hpMax * 0.3) this.cerca.nota("foge", q);
    this.cerca.saiu(q), this.L?.sai(id);
    this.C.sai(id); // devolve o que estava na mesa de troca e na barraca antes de salvar
    this.dentro.delete(id), this.tiraDaCasa(e);
    for (const o of this.dentro.values()) if (o.ve.delete(id)) o.linha.manda({ t: "some", ids: [id] });
    this.b.junto(() => (this.b.salva(id, e.rev, e.ch.d), this.b.salvaSocial(this.C.guarda()))), (this.socialSalvo = this.C.versao);
  }
  // item de modelo que não existe mais sai da mochila, como no jogo
  private arruma(d: CharacterData) { acertaCurva(d); trocaArmas(d, () => "i" + d.uidSeq++) /* antes do filtro: arma que mudou de nome não pode sumir */; const vale = (t: string) => { try { tpl(t); return true; } catch { return false; } }; d.inv = d.inv.filter((q) => vale(q.item.tpl)); for (const [k, it] of Object.entries(d.equip)) if (!vale(it.tpl)) delete d.equip[k as "head"]; if (d.vendidos) d.vendidos = d.vendidos.filter((q) => vale(q.it.tpl)); for (const it of [...d.inv.map((q) => q.item), ...Object.values(d.equip), ...(d.cofre?.inv ?? []).map((q) => q.item), ...(d.vendidos ?? []).map((q) => q.it)]) if (it && vale(it.tpl)) completa(it); migraFerr(d); migraCozinha(d); return d; }

  // ------------------------------------------------------------------ andar
  ando(id: string, m: { mapa: string; x: number; z: number; lado: number; anda: boolean; golpe: number; montaria: string | null; lugar: string; cidade: boolean; hp: number; mp: number }, agora = Date.now()) {
    const e = this.dentro.get(id); if (!e) return;
    if (this.L) return void this.C.atualiza(id, { lugar: m.lugar.slice(0, 40) }); // com a luta aqui, onde você está quem sabe é o servidor
    const dt = Math.min(2, (agora - e.ult) / 1000), novo = !e.ult || m.mapa !== e.f.mapa;
    if (!novo) {
      // cada segundo dá direito a VEL_MAX quadrados, e sobra até um segundo guardado: internet que engasga não vira trapaça
      e.saldo = Math.min(VEL_MAX, e.saldo + dt * VEL_MAX); const d = Math.max(Math.abs(m.x - e.f.x), Math.abs(m.z - e.f.z));
      if (d > e.saldo + 0.5 && !this.salta(e.f, m)) return void ((e.ult = agora), e.linha.manda({ t: "volta", x: e.f.x, z: e.f.z }));
      e.saldo = Math.max(0, e.saldo - d);
    } else e.saldo = VEL_MAX;
    e.ult = agora, e.lado = m.lado, e.anda = m.anda, e.golpe = m.golpe, e.montaria = m.montaria;
    const c = `${m.mapa}:${Math.floor(m.x / CELA)}:${Math.floor(m.z / CELA)}`;
    if (c !== e.foi) this.tiraDaCasa(e), (e.foi = c), (this.casas.get(c) ?? this.casas.set(c, new Set()).get(c)!).add(e);
    this.C.atualiza(id, { mapa: m.mapa, x: m.x, z: m.z, lugar: m.lugar.slice(0, 40), cidade: m.cidade, hp: Math.min(m.hp, e.f.hpMax), mp: Math.min(m.mp, e.f.mpMax) });
  }
  // a tela de alguém engasgou numa luta de chefe: vai pro diário, com o chefe, o golpe e a placa. Até 12 por pessoa a cada hora
  private trancos = new Map<string, number[]>();
  tranco(id: string, m: { ms: number; jogo: number; chefe: string; ev: string; prog: number; obj: number; nivel: number; fps: number; placa: string }, agora = Date.now()) {
    const e = this.dentro.get(id), l = (this.trancos.get(id) ?? []).filter((t) => agora - t < 3600e3); if (!e || l.length >= 12) return false;
    l.push(agora), this.trancos.set(id, l); const limpa = (t: string) => t.replace(/[^\wÀ-ÿ .,:()/-]/g, "");
    console.log(`Tela engasgou: ${e.f.nome}, ${limpa(m.chefe)}: ${Math.round(m.ms)} ms (jogo ${Math.round(m.jogo)}), ${Math.round(m.fps)} quadros, gráficos ${m.nivel}, programas ${m.prog}, peças ${m.obj}, placa ${limpa(m.placa)}. Antes: ${limpa(m.ev)}`);
    return true;
  }
  // põe na ficha o que a luta sabe: lugar, vida, nível, roupa
  private situa(e: Dentro) {
    const J = this.L!.jog.get(e.id); if (!J) return;
    const w = J.W.me, d = e.ch.d, s = e.ch.stats, mapa = w.x >= 1000 ? "masmorra" : this.L!.mapa(e.id)!, x = Math.round(w.pos.x * 100) / 100, z = Math.round(w.pos.z * 100) / 100;
    e.lado = w.facing, e.anda = w.t < 1, e.golpe = J.golpes, e.montaria = J.W.montado?.id ?? null;
    const c = `${mapa}${this.L!.copiaDe(e.id)?.n ?? ""}:${Math.floor(x / CELA)}:${Math.floor(z / CELA)}`;
    if (c !== e.foi) this.tiraDaCasa(e), (e.foi = c), (this.casas.get(c) ?? this.casas.set(c, new Set()).get(c)!).add(e);
    this.C.atualiza(e.id, { mapa, x, z, hp: Math.ceil(d.hp), hpMax: s.hpMax, mp: Math.floor(d.mp), mpMax: s.mpMax, nv: d.level, titulo: tituloDe(d), fac: d.fac ?? null, pat: patenteDe(d.honra), rep: repDe(d.rep), cls: d.cls, ap: d.ap, fant: d.fant ?? null, equip: d.equip, cidade: mapa !== "masmorra" && this.chao!.gente.filter(([, a, b]) => Math.abs(a - w.x) < 30 && Math.abs(b - w.z) < 30).length >= 3 });
    { const t = this.C.arena.tem.get(e.id); if (t && t.length !== (d.arTits?.length ?? 0)) (d.arTits = [...t]), (e.sujo = true); } // título da arena: quem guarda é a Central, e a ficha leva junto
    J.W.guildaId = this.C.contas.get(e.id)?.guilda ?? null;
    J.W.tanque = !!this.C.grupoDe(e.id) && e.f.papel === "tanque";
  }
  // vinte vezes por segundo
  luta(dt?: number) { this.L?.passa(dt); }
  pisa(id: string, ep: number, l: [number, number][]) { this.L?.pisa(id, ep, l); }
  quer(id: string, q: Quer) {
    this.L?.quer(id, q);
    // a tela acabou de ficar pronta: o que foi dito enquanto ela carregava se perdeu. Diz de novo quem está em volta, senão essa gente fica invisível (01/01/2027)
    if (q.k === "tudo") { const e = this.dentro.get(id); if (e) { for (const k of e.ve.keys()) e.ve.set(k, ""); e.visao = -1; } }
  }
  // MODO ADMIN (sim/ajustes.ts): só a conta do dono. Muda o número, grava, e conta pra todo mundo na mesma hora
  private admin(e: Dentro, k: unknown, v: unknown): Resposta {
    if (!this.b.donos().has(e.conta)) return { ok: false, reason: "" };
    const era = mudados();
    if (k === "tudo" && v === null) ajustaTudo({}); else { const x = typeof k === "string" && (v === null || typeof v === "number" || typeof v === "string") ? ajusta(k, v) : "Isso não dá pra mudar aqui."; if (x) return { ok: false, reason: x }; }
    const novo = mudados(); this.b.salvaAjustes(novo), this.ajustou(era, novo);
    for (const o of this.dentro.values()) { o.ch.recompute(), (o.sujo = true), o.linha.manda({ t: "ajustes", a: novo, dono: this.b.donos().has(o.conta) }); this.L?.refaz(o.id); }
    console.log(`admin: ${this.b.contaPorId(e.conta)?.login ?? "?"} pôs ${String(k)} em ${v === null ? "original" : String(v).slice(0, 120)}`);
    return { ok: true };
  }
  // os inimigos que já estão de pé acompanham, menos os que estão brigando: ninguém muda no meio da luta
  private ajustou(era: Record<string, Valor>, novo: Record<string, Valor>) {
    const muda = new Set([...Object.keys(era), ...Object.keys(novo)].filter((k) => era[k] !== novo[k])), toca = (k: string) => muda.has(k), r = (k: string) => Number(novo[k] ?? 1) / Number(era[k] || 1);
    // lugar de caça: os ninhos são cópias dele. Quem já está de pé fica; quem nascer de agora em diante já vem do jeito novo
    if ([...muda].some((k) => k.startsWith("z/"))) for (const A of this.L?.arenas() ?? []) for (const n of A.zones) { const z = n.in?.zone; if (z && muda.has(`z/${z.spot!.id}/respawn`)) n.respawn = z.respawn * (n.solto ? 1.5 : 1); if (z && (muda.has(`z/${z.spot!.id}/nv0`) || muda.has(`z/${z.spot!.id}/nv1`))) n.levels = n.solto ? [z.levels[0], z.levels[0]] : z.levels; if (z && muda.has(`z/${z.spot!.id}/quem`)) n.solto ? (n.monster = z.mix?.[0][0] ?? z.monster) : (n.mix = z.mix); }
    if (![...muda].some((k) => /^(m|t|v)\/|^g\/(comum|chefe|xp-inimigo)/.test(k))) return;
    for (const A of this.L?.arenas() ?? []) for (const m of A.mobs) {
      if (m.gente || m.angry || m.sim.state === "dead") continue; const t = m.sim.tpl, s = m.sim.stats, f = t.boss ? "chefe" : "comum", x = (c: string, g?: string) => (toca(`m/${t.id}/${c}`) ? r(`m/${t.id}/${c}`) : 1) * (g && toca(g) ? r(g) : 1), cheio = m.sim.hp / s.hpMax;
      m.sim.stats = { ...s, hpMax: Math.max(1, Math.round(s.hpMax * x("hp", `g/${f}-vida`))), atk: s.atk * x("atk", `g/${f}-atk`), def: s.def * x("def"), res: s.res * x("res"), acc: s.acc * x("acc"), eva: s.eva * x("eva"), xp: s.xp * x("xp", "g/xp-inimigo") }; m.sim.hp = m.sim.stats.hpMax * cheio;
      const b = MONSTERS[t.id]; if (b && b !== t) { if (toca(`t/${t.id}/speed`)) t.speed = b.speed; if (toca(`t/${t.id}/aggro`)) t.aggro = b.aggro; if (["gold", "equip", "refine", "potHp"].some((c) => toca(`t/${t.id}/${c}`))) t.drops = b.drops; if (toca(`t/${t.id}/cd0`) || toca(`t/${t.id}/cd1`)) t.attackCd = b.attackCd; if (toca(`t/${t.id}/windup`)) t.windup = b.windup; if (toca(`t/${t.id}/power`)) t.power = b.power; if (toca(`t/${t.id}/reach`)) t.reach = b.reach; }
    }
  }
  faz(id: string, a: string, args: unknown[]): Resposta {
    const e = this.dentro.get(id), J = this.L?.jog.get(id); if (!e || !J) return { ok: false, reason: "" };
    if (a === "admin") return this.admin(e, args[0], args[1]);
    const w = J.W.me, r = J.W.me.dead ? { ok: false, reason: "" } : !SOLTAS.has(a) && this.C.trocando(id) ? { ok: false, reason: "Termine a troca antes." } : fazAcao({ ch: e.ch, W: J.W, cofre: e.ch.d.cofre!, rng: this.rng, ...this.terreno(id, a), onde: () => this.L!.mapa(id)!, perto: (npc) => this.chao!.gente.some(([k, x, z, an, anda]) => k === npc && an === J.andar && Math.max(Math.abs(x - w.x), Math.abs(z - w.z)) <= 6 + (anda ?? 0)) }, a, args);
    // visita regou: quem é dono fica sabendo, e a ficha dele guarda
    if (a === "terraRega" && r.ok) { const t = this.L!.terraEm(id), o = t && !t.meu ? this.dentro.get(t.dono) : null; if (o) (o.sujo = true), o.linha.manda({ t: "aviso", a: { t: "texto", canal: "sistema", texto: `${e.f.nome} regou a sua plantação.` } }); }
    // a ficha de verdade vai antes da resposta: quando o jogo mostra "+7", a espada na mão já é +7
    if (a === "refina" && r.ok && r.done) this.festeja(e, String(args[1]));
    this.L!.refaz(id), (e.sujo = true), e.linha.manda({ t: "q", q: this.L!.ficha(id) });
    // recusa sem explicação é a de quem pede o que a tela não mostra; e loja de longe, só com a janela aberta à força
    if (r.reason === "Chegue mais perto.") this.L!.acerta(id); // a tela achava que dava: acerta o lugar, e o próximo clique já vale
    if (!r.ok && !w.dead) { if (!r.reason) this.nota(id, "impossivel", `Pediu: ${a.slice(0, 24)}.`); else if (r.reason === "Chegue mais perto." && !this.chao!.gente.some(([, x, z]) => Math.max(Math.abs(x - w.x), Math.abs(z - w.z)) <= 16)) this.nota(id, "longe", `Pediu: ${a.slice(0, 24)}.`); }
    return r;
  }
  // o terreno próprio: em qual se está, e as portas pra ir, voltar e visitar. Só visita quem o dono deixa: amigos, ou amigos e guilda
  private podeVisitar(id: string, dono: string) { const c = this.C.contas.get(dono), v = this.dentro.get(dono)?.ch.d.terra?.visita; return !!c && !!v && v !== "ninguem" && !c.ignora.has(id) && (c.amigos.has(id) || (v === "guilda" && !!c.guilda && c.guilda === this.C.contas.get(id)?.guilda)); }
  private terreno(id: string, a: string): Pick<Pedinte, "terra" | "viagem"> {
    const t = this.L!.terraEm(id), q = t && { dono: t.ch, meu: t.meu, andar: t.andar, x: t.x, z: t.z }; if (!a.startsWith("terra")) return { terra: q };
    return { terra: q, viagem: {
      vai: (dono) => (!dono || dono === id ? this.L!.vaiPraTerra(id, id) : this.podeVisitar(id, dono) ? this.L!.vaiPraTerra(id, dono) : "Essa pessoa não está recebendo visita."),
      sai: () => this.L!.deixa(id),
      lista: () => [...this.dentro.values()].filter((o) => o.id !== id && o.ch.d.terra && this.podeVisitar(id, o.id)).map((o) => ({ id: o.id, nome: o.f.nome, nv: o.ch.d.level, cls: o.ch.d.cls })).slice(0, 40),
    } };
  }
  // +10 pra cima todo mundo fica sabendo; do +13 em diante, no meio da tela
  private festeja(e: Dentro, uid: string) { const it = e.ch.find(uid), n = it?.refine ?? 0; if (!it || n < 10) return; const texto = `${e.f.nome} conseguiu ${tpl(it.tpl).name} +${n}!`; for (const o of this.dentro.values()) o.linha.manda({ t: "aviso", a: { t: "texto", canal: "sistema", texto, itens: [structuredClone(it)], grande: n >= 13 } }); }
  // de minuto em minuto: quanto ouro cada um tem
  // e o nome sujo vai limpando com o tempo jogado
  limpaNomes() { for (const e of this.dentro.values()) { const d = e.ch.d; if ((d.rep ?? 0) < 0) d.rep = Math.min(0, d.rep! + REP_VOLTA); } }
  confereOuro() { this.limpaNomes(); if (this.L) for (const e of this.dentro.values()) this.cerca.ouro(this.quem(e.id)!, e.ch.d.level, e.ch.d.gold + (e.ch.d.cofre?.gold ?? 0)); }
  // escada, passagem e voo: masmorra mora depois de x = 1000, e trocar de um lado pro outro é um salto de verdade
  private salta(a: { x: number }, b: { x: number }) { return (a.x >= 1000) !== (b.x >= 1000) || (this.ensaio && b.x >= 1000); }
  private tiraDaCasa(e: Dentro) { const s = this.casas.get(e.foi); if (s) { s.delete(e); if (!s.size) this.casas.delete(e.foi); } e.foi = ""; }

  // ------------------------------------------------------------------ o que cada um enxerga, dez vezes por segundo
  private aparencia(o: Dentro) { const g = this.C.guildaDe(o.id), eq = Object.entries(o.f.equip).map(([k, i]) => k + i.tpl + (i.refine ?? 0)).join(); return `${o.f.nv}|${o.f.fac ?? ""}${o.f.pat ?? 0}${o.f.rep ?? 0}|${o.f.titulo ?? ""}|${o.f.ap ? Object.values(o.f.ap).join() : ""}|${o.f.fant ?? ""}|${eq}|${g?.sigla ?? ""}|${g ? Object.values(g.brasao).join() : ""}|${this.C.bancas.get(o.id)?.nome ?? ""}|${o.montaria ?? ""}`; }
  private perto(o: Dentro): Perto { const g = this.C.guildaDe(o.id); return { ...fichaVista(o.f), guilda: g ? { nome: g.nome, sigla: g.sigla, brasao: g.brasao } : null, banca: this.C.bancas.get(o.id)?.nome ?? null, x: o.f.x, z: o.f.z, lado: o.lado, montaria: o.montaria }; }
  passo(agora = Date.now()) {
    this.C.passa(agora);
    if (this.pressa) this.salva();
    if (this.L) {
      for (const e of this.dentro.values()) this.situa(e);
      if (this.grupoV !== this.C.versao) (this.grupoV = this.C.versao), this.L.grupos();
      for (const [id, q] of this.L.quadros()) this.dentro.get(id)?.linha.manda({ t: "q", q });
    }
    // onde estão os do grupo, mesmo do outro lado do mundo
    if (agora - this.grupoT >= 1000 || agora < this.grupoT) {
      this.grupoT = agora;
      for (const e of this.dentro.values()) {
        const l = (this.C.grupoDe(e.id)?.membros ?? []).flatMap((id) => { const f = id !== e.id && this.dentro.get(id)?.f; return f ? [{ id, x: Math.round(f.x), z: Math.round(f.z), mapa: f.mapa, lugar: f.lugar, hp: f.hp, hpMax: f.hpMax, mp: f.mp, mpMax: f.mpMax }] : []; });
        if (l.length) e.linha.manda({ t: "grupo", l });
      }
    }
    const cara = new Map<Dentro, string>(), de = (o: Dentro) => { let c = cara.get(o); if (!c) cara.set(o, (c = this.aparencia(o))); return c; };
    for (const e of this.dentro.values()) {
      if (e.foi) {
        const [mapa, cx, cz] = e.foi.split(":"), chega: Perto[] = [], l: Passo[] = [], ha = new Set<string>();
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of this.casas.get(`${mapa}:${+cx + i}:${+cz + j}`) ?? []) {
          if (o === e || Math.max(Math.abs(o.f.x - e.f.x), Math.abs(o.f.z - e.f.z)) > VISTA) continue;
          ha.add(o.id); if (e.ve.get(o.id) !== de(o)) chega.push(this.perto(o)), e.ve.set(o.id, de(o));
          l.push([o.id, Math.round(o.f.x * 100) / 100, Math.round(o.f.z * 100) / 100, Math.round(o.lado * 100) / 100, o.anda ? 1 : 0, Math.round((100 * o.f.hp) / Math.max(1, o.f.hpMax)), o.golpe]);
        }
        const some = [...e.ve.keys()].filter((k) => !ha.has(k)); for (const k of some) e.ve.delete(k);
        if (some.length) e.linha.manda({ t: "some", ids: some });
        if (chega.length) e.linha.manda({ t: "chega", gente: chega });
        if (l.length) e.linha.manda({ t: "passos", l });
      }
      if (e.visao !== this.C.versao) e.visao = this.C.versao, e.linha.manda({ t: "visao", v: this.C.visao(e.id)! });
    }
  }
  // o balcão de alguém, pra quem está perto o bastante pra ver. O livro de vendas é só do dono
  balcao(id: string, de: string) { const e = this.dentro.get(id), b = this.C.bancas.get(de); if (e) e.linha.manda({ t: "barraca", b: b && e.ve.has(de) ? { ...b, vendeu: 0, livro: [] } : null }); }
  // o ranking se refaz no máximo a cada meio minuto: quem está dentro conta com a ficha de agora, os outros com a que está guardada
  private rank: Ranking | null = null;
  ranking(id: string, agora = Date.now()) {
    if (!this.rank || agora - this.rank.em > 30e3 || agora < this.rank.em) {
      const l = this.b.todos().flatMap((q): LinhaRank[] => {
        const e = this.dentro.get(q.id); let d: CharacterData; try { d = e?.ch.d ?? (JSON.parse(q.dados) as CharacterData); } catch { return []; }
        if (d.gm) return []; // personagem de teste do dono
        const need = xpToNext(d.level); return [{ id: q.id, nome: d.name, cls: d.cls, ap: d.ap, nv: d.level, pct: Number.isFinite(need) ? Math.min(99.9, Math.round((1000 * d.xp) / need) / 10) : 0, sigla: this.C.guildaDe(q.id)?.sigla ?? null, a: d.feitos?.a ?? 0, c: d.feitos?.c ?? 0, h: d.fac ? Math.round(d.honra ?? 0) : 0, fac: d.fac ?? null, on: !!e }];
      }).sort((p, q) => q.nv - p.nv || q.pct - p.pct || p.nome.localeCompare(q.nome));
      // os 100 primeiros de cada lista (e de cada classe), numa só
      const vai = new Set<LinhaRank>([l, [...l].sort((p, q) => q.a - p.a), [...l].sort((p, q) => q.c - p.c), l.filter((q) => q.fac).sort((p, q) => q.h! - p.h!)].flatMap((k) => k.slice(0, 100))), por = new Map<string, number>();
      for (const q of l) { const n = (por.get(q.cls) ?? 0) + 1; por.set(q.cls, n); if (n <= 20) vai.add(q); }
      this.rank = { em: agora, gente: l.filter((q) => vai.has(q)), guildas: [...this.C.guildas.values()].sort((p, q) => q.xp - p.xp || q.membros.length - p.membros.length).slice(0, 50).map((g) => ({ nome: g.nome, sigla: g.sigla, brasao: g.brasao, nv: nivelGuilda(g.xp)[0], xp: g.xp, membros: g.membros.length })) };
    }
    this.dentro.get(id)?.linha.manda({ t: "ranking", r: this.rank });
  }
  social(id: string, p: Pedido) {
    if (p.t === "fala" && p.texto.startsWith("/") && this.comando(id, p.texto)) return;
    if (p.t !== "troca.confirma" && p.t !== "barraca.compra" && p.t !== "faccao.soldo" && !p.t.startsWith("leilao.")) return void this.C.pede(id, p);
    // ouro que passa de mão em mão não é ouro que apareceu do nada
    const era = new Map([...this.dentro.values()].map((e) => [e, e.ch.d.gold])); this.C.pede(id, p);
    for (const [e, g] of era) if (e.ch.d.gold !== g) this.cerca.recebeu(this.quem(e.id)!, e.ch.d.gold - g);
  }

  // ------------------------------------------------------------------ mochila e salvar
  // mudou aqui (troca, barraca, guilda): sobe a revisão e manda a mochila nova. O que o jogo mandar com a revisão velha não vale mais
  private mochila(e: Dentro) { e.rev++, (e.sujo = this.pressa = true); const d = e.ch.d; if (this.L) return this.L.refaz(e.id); e.linha.manda({ t: "bolsa", rev: e.rev, gold: d.gold, inv: d.inv, uidSeq: d.uidSeq }); }
  guarda(id: string, rev: number, d: CharacterData): string | null {
    const e = this.dentro.get(id); if (!e) return null;
    if (!this.ensaio) return "Este servidor não aceita personagem vindo do jogo.";
    if (rev !== e.rev) return null; // chegou atrasado: a mochila daqui é mais nova, e o jogo já está recebendo ela
    if (this.C.ocupada(id)) return null; // com mercadoria na mesa ou no balcão, quem manda na mochila é só a Central
    const a = e.ch.d; if (d.name !== a.name || d.version !== 1 || !Array.isArray(d.inv) || d.inv.length > INV_W * INV_H || typeof d.gold !== "number" || !(d.gold >= 0)) return "Personagem inválido.";
    try { const novo = new Character(this.arruma(structuredClone(d))); Object.assign(a, novo.d), e.ch.recompute(); } catch { return "Personagem inválido."; }
    e.sujo = true, this.C.atualiza(id, { nv: a.level, cls: a.cls, ap: a.ap, fant: a.fant ?? null, equip: a.equip, hpMax: e.ch.stats.hpMax, mpMax: e.ch.stats.mpMax });
    return null;
  }
  // grava tudo o que mudou de uma vez: numa troca, os dois lados vão pro disco juntos
  salva() {
    if (this.L) for (const e of this.dentro.values()) (e.sujo = true), (e.ch.d.mapa = this.L.mapa(e.id) ?? e.ch.d.mapa), this.L.ondeParou(e.id); // com a luta aqui, vida e experiência mudam o tempo todo
    const l = [...this.dentro.values()].filter((e) => e.sujo), so = this.socialSalvo !== this.C.versao;
    if (!l.length && !so) return 0;
    this.b.junto(() => { for (const e of l) this.b.salva(e.id, e.rev, { ...e.ch.d, inv: this.C.comBanca(e.id, e.ch.d.inv) }); if (so) this.b.salvaSocial(this.C.guarda()); });
    for (const e of l) e.sujo = false; this.pressa = false, this.socialSalvo = this.C.versao; return l.length;
  }
  // recado do servidor pra todo mundo que está jogando
  avisa(texto: string) { for (const e of this.dentro.values()) e.linha.manda({ t: "aviso", a: { t: "texto", canal: "sistema", texto, grande: true } }); }
  // guarda todo mundo e fecha. Não manda ninguém embora: a ligação cai, e o jogo de cada um volta sozinho quando o servidor reabrir
  // saída segura antes de desligar: decide os dados, tira cada um do mundo (troca e barraca devolvem tudo) e grava. Daí em diante ninguém entra (porta.ts)
  recolhe() { if (this.fechando) return; this.fechando = true; if (this.L) this.L.fechando = true; this.C.encerra(); for (const e of [...this.dentro.values()]) try { this.sai(e.id); } catch (x) { console.error("recolhe", x); } this.salva(); }
  // quanto falta pra fechar, em segundos: aparece contando na tela de todos, e de quem entrar no meio
  private reabre = 0;
  reinicia(s: number) { this.reabre = Date.now() + s * 1000; for (const e of this.dentro.values()) e.linha.manda({ t: "reinicio", em: s }); }
  fecha() { this.fechando = true; if (this.L) this.L.fechando = true; for (const e of [...this.dentro.values()]) this.sai(e.id); }
}
