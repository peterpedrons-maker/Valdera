import type { ArenaVista } from "@/sim/social/arena";
import { tituloDe } from "../sim/conquistas";
import { acende, apagaAura } from "./reforco-fx";
import type { ItemInstance } from "../sim/types";
import * as THREE from "three";
import { floorAt } from "../sim/data/caves";
import { tpl } from "../sim/data/items";
import { mapaDe } from "../sim/data/passagens";
import { Central, type Guardado } from "../sim/social/central";
import { Ensaio, type Boneco } from "../sim/social/ensaio";
import { PAPEL_DE } from "../sim/social/regras";
import type { GuerraVista } from "../sim/social/guerra";
import type { Aviso, Brasao, Canal, Ficha, Pedido, Pregao, Visao } from "../sim/social/tipos";
import type { Character } from "../sim/character";
import type { TileWorld } from "../sim/tiles";
import { sfx } from "./audio";
import { brilhaDe, trajeDe } from "./aparencia";
import { HERO_SCALE, Hero } from "./hero";
import { Cavalgada } from "./montada";
import { Rede, type Corpo } from "./rede";
import type { Linha } from "../rede/linha";
import type { Overlay } from "./overlay";
import { PalcoOutro } from "./palco-outro";
import type { GolpesFx } from "./golpes-fx";
import type { VFX } from "./vfx";
import type { EstadoOutro, Ev } from "../sim/tiles";

// O LADO DO JOGO no social: leva os pedidos à Central, traz a visão de volta pras janelas e desenha os outros jogadores. Aqui a Central é local.
// No online quem responde é `Rede` (rede.ts), com as mesmas perguntas e respostas: janela, painel e desenho não sabem onde a Central mora.
const CHAVE = "valdera-classico:social:v1", EU = "eu";
export const COR_CANAL: Record<Canal, string> = { geral: "#fff4dc", local: "#ffe04a", grupo: "#8fc4ff", guilda: "#7fe08a", faccao: "#ffb48a", sussurro: "#f3a0e0", comercio: "#ffc58a", sistema: "#cfc4a8" };
interface Casa { vfx: VFX; golpes: GolpesFx; linha?: { l: Linha; rev: number }; me: () => { x: number; z: number; facing: number; t: number; montaria: string | null; bate: boolean }; poe: (x: number, z: number) => void; livre: (x: number, z: number) => boolean; ch: Character; W: TileWorld; cena: THREE.Object3D; overlay: Overlay; prova: () => boolean; onde: () => { mapa: string; lugar: string; cidade: boolean }; diz: (text: string, color: string, canal: Canal, de?: string, itens?: ItemInstance[]) => void; warn: (t: string) => void; anuncia: (t: string) => void; bolsa: () => void; bolha: (t: string) => void }
// o que se pergunta à Central, more ela aqui ou no servidor
type Olhar = Pick<Rede, "contas" | "bancas" | "guildas" | "guildaDe" | "comBanca" | "versao">;
const doEnsaio = (b: Boneco): Corpo => ({ id: b.p.id, nome: b.p.nome, cara: "", d: b.d, pos: b.w.pos, facing: b.w.facing, anda: b.anda, luta: b.luta, golpe: b.golpe, caido: b.caido > 0, vida: b.d.hp / b.ch.stats.hpMax, fala: b.fala?.text ?? "", montaria: null });
class Outro {
  h: Hero;
  private golpes: number;
  private caido = false;
  private cara = "";
  private cavalo: Cavalgada | null = null;
  private monta: string | null = null;
  private tempo = Math.random() * 6;
  pos = new THREE.Vector3();
  palco: PalcoOutro | null = null; // a luz, o som e o que voa das habilidades dele
  estado: EstadoOutro | null = null;
  constructor(b: Corpo, private cena: THREE.Object3D, private livre: (x: number, z: number) => boolean, private faz: (h: Hero, cls: string, pos: THREE.Vector3) => PalcoOutro, private vfx: VFX) {
    this.h = new Hero(cena as THREE.Scene);
    this.golpes = b.golpe; // quem chega já bateu antes: não repete tudo de uma vez
    this.veste(b);
    this.h.facing = b.facing;
  }
  private veste(b: Corpo) {
    this.cara = b.cara;
    const { w, app, look, shield } = trajeDe(b.d);
    this.h.setOutfit(w.type, app, look, w.variant, shield, 0.62);
  }
  update(dt: number, b: Corpo) {
    if (b.cara !== this.cara) this.veste(b);
    if (b.caido !== this.caido) (this.caido = b.caido) ? this.h.die() : this.h.revive();
    if (this.h.ready && !this.palco) (this.palco = this.faz(this.h, b.d.cls, this.pos)), this.palco.estado(this.estado);
    if (b.golpe > this.golpes) this.h.swing(undefined, 1, b.facing), this.palco?.bate();
    this.golpes = b.golpe;
    this.pos.set(b.pos.x, b.pos.y, b.pos.z);
    if (b.montaria !== this.monta) {
      this.monta = b.montaria;
      if (b.montaria) (this.cavalo ??= new Cavalgada(this.cena, this.livre)), this.cavalo.chama(b.montaria, this.pos, b.facing), this.cavalo.sobe(this.pos);
      else this.cavalo?.desce(this.pos, b.facing);
    }
    this.h.update(dt, this.pos, b.facing, b.anda && !this.monta, b.luta && !this.monta, this.monta ? "sela" : false);
    this.cavalo?.queda(this.h), this.cavalo?.update(dt, this.pos, b.facing, this.h);
    this.palco?.update(dt, b.facing, b.caido);
    if (this.h.ready) acende(this.h, this.vfx, this.pos, (this.tempo += dt), dt, brilhaDe(b.d), null, 0.5);
  }
  get alto() { return this.cavalo?.altura ?? 0; }
  dispose() {
    const r = this.h.rig;
    this.cavalo?.larga(), this.palco?.dispose(), apagaAura(this.h);
    r.group.removeFromParent(), r.mesh.skeleton.dispose(), r.face?.dispose(), r.material.dispose(), r.weaponMaterial.dispose();
  }
}

export class Social {
  C: Olhar;
  pregao: Pregao | null = null; // o que o leiloeiro mostrou da última vez
  arena: ArenaVista | null = null; // pontos, ranking e prêmios da arena, da última vez que se abriu a janela
  guerra: GuerraVista | null = null; // a guerra das facções, como o servidor contou da última vez
  ensaio: Ensaio;
  rede: Rede | null = null;
  private casa: Central; // a Central daqui: é a de verdade fora do online, e fica vazia dentro dele
  alvo: string | null = null; // o jogador em quem se clicou
  private vistos = new Map<string, Outro>();
  private cache: { v: number; q: Visao | null } = { v: -1, q: null };
  private t = 0;
  constructor(private g: Casa) {
    this.casa = new Central((para, a) => (para === EU ? this.ouve(a) : this.ensaio?.ouve(para, a)));
    this.C = this.casa as unknown as Olhar;
    if (g.linha) {
      this.C = this.rede = new Rede(g.linha.l, { ch: g.ch, me: g.me, onde: g.onde, ouve: (a) => this.ouve(a), bolsa: g.bolsa, poe: g.poe, diz: (t) => g.diz(t, COR_CANAL.sistema, "sistema") }, g.linha.rev);
      this.ensaio = new Ensaio(this.casa, g.W, EU, [0, 0]);
      return;
    }
    if (!g.prova()) this.abre();
    this.casa.entra(this.ficha(), { d: g.ch.d, uid: () => g.ch.uid() });
    this.ensaio = new Ensaio(this.casa, g.W, EU, [0, 0]);
    g.W.reparte = (xp, nv) => this.casa.reparte(EU, xp, nv).find((q) => q.id === EU)?.xp ?? xp;
    g.W.sorteia = (it) => this.casa.sorteia(EU, it);
  }
  private ficha(): Ficha {
    const { ch, W } = this.g, d = ch.d, o = this.g.onde(), antes = this.casa?.contas.get(EU)?.f; // trocou de classe, volta pro papel dela
    return { id: EU, nome: d.name, titulo: tituloDe(d), cls: d.cls, ap: d.ap, fant: d.fant, nv: d.level, papel: antes && antes.cls === d.cls ? antes.papel : PAPEL_DE[d.cls], online: true, visto: 0, ...o, x: W.me.x, z: W.me.z, hp: Math.ceil(d.hp), hpMax: ch.stats.hpMax, mp: Math.floor(d.mp), mpMax: ch.stats.mpMax, equip: d.equip };
  }
  get eu() { return this.rede ? this.rede.linha.eu ?? EU : EU; }
  pede(p: Pedido) { this.rede ? this.rede.pede(p) : this.casa.pede(EU, p); }
  get visao(): Visao {
    if (this.rede) return this.rede.visao;
    if (this.cache.v !== this.casa.versao) this.cache = { v: this.casa.versao, q: this.casa.visao(EU) };
    return this.cache.q!;
  }
  // a mesa de troca conta o tempo, então não pode sair do cache
  get espera() { return this.rede ? this.rede.espera : this.visao.troca ? this.casa.visao(EU)!.troca!.espera : 0; }
  brasaoDe(id: string): { nome: string; sigla: string; brasao: Brasao } | null { return this.C.guildaDe(id) ?? null; }
  private get gente(): Corpo[] { return this.rede ? [...this.rede.gente.values()] : this.ensaio.gente.map(doEnsaio); }
  get outros(): { id: string; x: number; z: number; grupo: boolean }[] {
    const g = this.visao.grupo?.membros;
    return this.gente.map((b) => ({ id: b.id, x: b.pos.x, z: b.pos.z, grupo: !!g?.some((m) => m.id === b.id) }));
  }
  // os do grupo, pro minimapa e pro mapa: quem está à vista, pelo corpo dele; quem está longe, pelo último lugar que o servidor contou
  companheiros(andar: number | null, mapa: string) {
    const eu = this.eu;
    return (this.visao.grupo?.membros ?? []).filter((m) => m.id !== eu && m.online).map((m) => {
      const b = this.gente.find((q) => q.id === m.id), x = b?.pos.x ?? m.x, z = b?.pos.z ?? m.z, dentro = floorAt(Math.round(x), Math.round(z)), terra = mapaDe(z);
      return { id: m.id, nome: m.nome, x, z, mapa: dentro >= 0 ? "masmorra" : terra, aqui: andar === null ? dentro < 0 && terra === mapa : dentro === andar };
    });
  }
  private ouve(a: Aviso) {
    if (a.t === "erro") return this.g.warn(a.texto);
    if (a.t === "bolsa") return this.g.bolsa();
    if (a.t === "leilao") return void (this.pregao = a.p);
    if (a.t === "guerra") return void (this.guerra = a.g);
    if (a.t === "arena") return void (this.arena = a.a);
    if (a.t === "toque") return sfx.social(a.som);
    const pre = a.canal === "grupo" ? "[Grupo] " : a.canal === "guilda" ? "[Guilda] " : a.canal === "faccao" ? "[Facção] " : a.canal === "comercio" ? "[Comércio] " : a.canal === "local" ? "[Perto] " : "";
    if (a.grande) this.g.anuncia(a.texto);
    if (a.canal === "sussurro" && !a.meu) this.ultimo = a.nome ?? null;
    this.g.diz(a.canal === "sussurro" ? (a.meu ? `Pra ${a.para}: ${a.texto}` : `${a.nome} sussurra: ${a.texto}`) : pre + (a.nome ? `${a.nome}: ` : "") + a.texto, COR_CANAL[a.canal], a.canal, a.meu ? undefined : a.nome, a.itens);
  }
  // barra: /g grupo, /gu guilda, /c comércio, /s Nome mensagem, /r responde a quem falou por último
  ultimo: string | null = null;
  fala(texto: string, canal: Canal, itens?: string[]) {
    const m = /^\/(gu?|f|c|s|r|l|t)\s+(.*)$/i.exec(texto);
    let para: string | undefined;
    if (m) {
      const k = m[1].toLowerCase();
      canal = k === "g" ? "grupo" : k === "gu" ? "guilda" : k === "f" ? "faccao" : k === "c" ? "comercio" : k === "l" ? "local" : k === "t" ? "geral" : "sussurro", texto = m[2];
      if (k === "s") { const q = /^(\S+)\s+(.*)$/.exec(texto); if (!q) return this.g.warn("Escreva /s Nome mensagem."); (para = q[1]), (texto = q[2]); }
      if (k === "r") { if (!this.ultimo) return this.g.warn("Ninguém sussurrou pra você ainda."); para = this.ultimo; }
    } else if (this.rede && /^\/(avisos|an[uú]ncio|expulsar|bloquear|desbloquear)(\s|$)/i.test(texto)) return this.pede({ t: "fala", canal: "local", texto }); // do dono do servidor (servidor/mundo.ts)
    else if (texto.startsWith("/")) return this.g.warn("Comandos: /t todo mundo, /l só quem está perto, /g grupo, /gu guilda, /f facção, /c comércio, /s Nome mensagem, /r responder.");
    if (canal === "sussurro") para ??= this.ultimo ?? undefined;
    if (canal === "local" || canal === "geral") this.g.bolha(texto);
    this.pede({ t: "fala", canal, texto, para, ...(itens?.length ? { itens } : {}) });
  }

  // ------------------------------------------------------------------ ensaio
  liga(centro: [number, number]) {
    if (this.rede || !this.g.prova() || this.ensaio.ativo) return;
    this.g.ch.d.gold = Math.max(this.g.ch.d.gold, 900000);
    for (const [q, n] of [["pocao-mana-g", 20], ["pedra-refino-medio", 5], ["espada-bronze", 1]] as [string, number][]) try { tpl(q), this.g.ch.pickUp({ uid: this.g.ch.uid(), tpl: q, qty: n }); } catch { /* item que não existe mais */ }
    this.ensaio = new Ensaio(this.casa, this.g.W, EU, centro);
    this.ensaio.chega(this.g.ch.d.level);
    this.g.bolsa();
  }
  desliga() {
    if (this.visao.grupo) this.pede({ t: "grupo.sai" });
    this.ensaio.vai(), this.escolhe(null);
    for (const [id, o] of this.vistos) o.dispose(), this.g.overlay.tiraPessoa(id);
    this.vistos.clear();
  }

  // ------------------------------------------------------------------ cada quadro
  passa(dt: number) {
    if (this.rede) this.rede.passa(dt);
    else {
      this.casa.passa(Date.now());
      if ((this.t -= dt) <= 0) (this.t = 0.2), this.casa.atualiza(EU, this.ficha());
      if (this.ensaio.ativo) this.ensaio.passa(dt);
    }
    const g = this.visao.grupo; // o seu papel e a masmorra escolhida mudam as regras da luta
    (this.g.W.tanque = !!g && this.visao.eu.papel === "tanque"), this.g.W.poeGrupo(g?.modo === "grupo" ? g.membros.length : 0);
  }
  desenha(dt: number, naVista: (x: number, z: number) => boolean) {
    const grupo = this.visao.grupo?.membros;
    let novos = 1; // um corpo novo por quadro
    const ha = new Set<string>();
    for (const b of this.gente) {
      const ve = naVista(b.pos.x, b.pos.z);
      ha.add(b.id);
      let o = this.vistos.get(b.id);
      if (!o && ve && novos-- > 0) this.vistos.set(b.id, (o = this.nasce(b)));
      if (!o) continue;
      o.h.rig.group.visible = ve && o.h.ready;
      if (ve) o.update(dt, b);
      this.g.overlay.pessoa(b.id, o.pos, 1.86 * HERO_SCALE + o.alto, ve && o.h.ready, { nome: b.nome, titulo: b.titulo ?? null, faccao: b.fac || b.rep ? { lado: b.fac ?? null, pat: b.pat ?? 0, rep: b.rep ?? 0 } : null, guilda: this.C.guildaDe(b.id) ?? null, fala: b.fala, banca: this.C.bancas.has(b.id) ? this.placa(b.id) : "", hp: b.vida, tom: grupo?.some((m) => m.id === b.id) ? "grupo" : this.alvo === b.id ? "alvo" : this.relacao(b) });
    }
    // saiu do mundo ou da vista do servidor: o corpo vai embora junto
    for (const [id, o] of this.vistos) if (!ha.has(id)) o.dispose(), this.vistos.delete(id), this.g.overlay.tiraPessoa(id), this.alvo === id && this.escolhe(null);
  }
  // de que cor é o nome: o seu lado em azul, o outro em vermelho. Sem lado, ou se você não tem, fica branco
  relacao(b: Pick<Corpo, "fac">): "aliado" | "inimigo" | "" { const eu = this.g.ch.d.fac; return !eu || !b.fac ? "" : b.fac === eu ? "aliado" : "inimigo"; }
  private estados = new Map<string, EstadoOutro>(); // chega antes de o corpo existir: fica guardado
  private nasce(b: Corpo) {
    const o = new Outro(b, this.g.cena, this.g.livre, (h, cls, pos) => new PalcoOutro(this.g.cena as THREE.Scene, this.g.vfx, this.g.golpes, this.g.W, h, cls, pos, (id) => (id === this.eu ? null : this.corpo(id))), this.g.vfx);
    o.estado = this.estados.get(b.id) ?? null;
    return o;
  }
  // outro jogador usou uma habilidade, ou algo ligou e desligou nele
  deOutro(e: Ev & { k: "deoutro" }) {
    const o = this.vistos.get(e.de);
    if (e.estado !== undefined) {
      e.estado ? this.estados.set(e.de, e.estado) : this.estados.delete(e.de);
      if (o) (o.estado = e.estado), o.palco?.estado(e.estado);
    }
    if (!e.e) return;
    this.rede?.gente.get(e.de)?.briga();
    if (o?.h.rig.group.visible) o.palco?.faz(e.e);
  }
  private placa(id: string) { return this.rede ? this.rede.gente.get(id)?.banca ?? "" : this.casa.bancas.get(id)?.nome ?? ""; }
  quem(id: string): Corpo | null { return this.gente.find((q) => q.id === id) ?? null; }
  // onde está o corpo de alguém, se está desenhado
  corpo(id: string): THREE.Vector3 | null {
    const o = this.vistos.get(id);
    return o?.h.rig.group.visible ? o.pos.clone() : null;
  }
  // clicou num jogador. Se é do grupo, a cura e a guarda passam a ir pra ele
  escolhe(id: string | null) {
    this.alvo = this.g.W.amigo = id;
  }

  // ------------------------------------------------------------------ salvar
  private abre() {
    try {
      const q = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { nome: string; dados: Guardado } | null;
      if (q?.nome === this.g.ch.d.name) this.casa.abre(q.dados);
    } catch { /* sem armazenamento: começa sem amigos nem guilda */ }
  }
  guarda() {
    if (this.rede) return this.rede.guarda();
    if (this.g.prova()) return;
    try { localStorage.setItem(CHAVE, JSON.stringify({ nome: this.g.ch.d.name, dados: this.casa.guarda() })); } catch { /* segue sem salvar */ }
  }
  dispose() {
    this.rede?.dispose();
    for (const o of this.vistos.values()) o.dispose();
    this.vistos.clear();
  }
}
