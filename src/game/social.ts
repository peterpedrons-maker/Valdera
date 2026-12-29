import * as THREE from "three";
import { CLASSES } from "../sim/data/classes";
import { tpl } from "../sim/data/items";
import { Central, type Guardado } from "../sim/social/central";
import { Ensaio, type Boneco } from "../sim/social/ensaio";
import { PAPEL_DE } from "../sim/social/regras";
import type { Aviso, Brasao, Canal, Ficha, Pedido, Visao } from "../sim/social/tipos";
import type { Character } from "../sim/character";
import type { EquipSlot, ItemInstance } from "../sim/types";
import type { TileWorld } from "../sim/tiles";
import { sfx } from "./audio";
import { CLASS_APPEARANCE, type Equipment } from "./gear";
import { vestir } from "./gear-classe";
import { HERO_SCALE, Hero } from "./hero";
import type { Overlay } from "./overlay";
import { MAIN_OF } from "./rig";

// O LADO DO JOGO no social: leva os pedidos à Central, traz a visão de volta pras janelas e desenha os outros jogadores. Aqui a Central é local.
// No online só o miolo de `pede` e `ouve` muda (vira mensagem de rede): janela, painel e desenho não sabem onde ela mora.
const CHAVE = "valdera-classico:social:v1", EU = "eu";
export const COR_CANAL: Record<Canal, string> = { local: "#ffe04a", grupo: "#8fc4ff", guilda: "#7fe08a", sussurro: "#f3a0e0", comercio: "#ffc58a", sistema: "#cfc4a8" };
interface Casa { ch: Character; W: TileWorld; cena: THREE.Object3D; overlay: Overlay; prova: () => boolean; onde: () => { mapa: string; lugar: string; cidade: boolean }; diz: (text: string, color: string, canal: Canal, de?: string) => void; warn: (t: string) => void; bolsa: () => void; bolha: (t: string) => void }
class Outro {
  h: Hero;
  golpes = 0;
  caido = false;
  constructor(public b: Boneco, cena: THREE.Object3D) {
    this.h = new Hero(cena as THREE.Scene);
    const eq: Equipment = {}, d = b.d;
    for (const [slot, it] of Object.entries(d.equip) as [EquipSlot, ItemInstance][]) { const t = tpl(it.tpl); if (t.visual && slot !== "weapon" && slot !== "offhand") eq[slot as "head"] = t.visual; }
    const w = (d.equip.weapon && tpl(d.equip.weapon.tpl).weaponVisual) ?? { type: CLASSES[d.cls].weapon, variant: 0 }, shield = d.equip.offhand ? tpl(d.equip.offhand.tpl).shieldVisual ?? null : null;
    this.h.setOutfit(w.type, CLASS_APPEARANCE[MAIN_OF[w.type]], vestir(MAIN_OF[w.type], eq), w.variant, shield, 0.62);
    this.h.facing = b.w.facing;
  }
  update(dt: number) {
    const b = this.b;
    if (b.caido > 0 !== this.caido) (this.caido = b.caido > 0) ? this.h.die() : this.h.revive();
    if (b.golpe > this.golpes) this.h.swing();
    this.golpes = b.golpe;
    this.h.update(dt, b.w.pos as THREE.Vector3, b.w.facing, b.anda, b.luta);
  }
  dispose() {
    const r = this.h.rig;
    r.group.removeFromParent(), r.mesh.skeleton.dispose(), r.face?.dispose(), r.material.dispose(), r.weaponMaterial.dispose();
  }
}

export class Social {
  C: Central;
  ensaio: Ensaio;
  alvo: string | null = null; // o jogador em quem se clicou
  private vistos = new Map<string, Outro>();
  private cache: { v: number; q: Visao | null } = { v: -1, q: null };
  private t = 0;
  constructor(private g: Casa) {
    this.C = new Central((para, a) => (para === EU ? this.ouve(a) : this.ensaio?.ouve(para, a)));
    if (!g.prova()) this.abre();
    this.C.entra(this.ficha(), { d: g.ch.d, uid: () => g.ch.uid() });
    this.ensaio = new Ensaio(this.C, g.W, EU, [0, 0]);
    g.W.reparte = (xp, nv) => this.C.reparte(EU, xp, nv).find((q) => q.id === EU)?.xp ?? xp;
    g.W.sorteia = (it) => this.C.sorteia(EU, it);
  }
  private ficha(): Ficha {
    const { ch, W } = this.g, d = ch.d, o = this.g.onde(), antes = this.C?.contas.get(EU)?.f; // trocou de classe, volta pro papel dela
    return { id: EU, nome: d.name, cls: d.cls, nv: d.level, papel: antes && antes.cls === d.cls ? antes.papel : PAPEL_DE[d.cls], online: true, visto: 0, ...o, x: W.me.x, z: W.me.z, hp: Math.ceil(d.hp), hpMax: ch.stats.hpMax, mp: Math.floor(d.mp), mpMax: ch.stats.mpMax, equip: d.equip };
  }
  pede(p: Pedido) { this.C.pede(EU, p); }
  get visao(): Visao {
    if (this.cache.v !== this.C.versao) this.cache = { v: this.C.versao, q: this.C.visao(EU) };
    return this.cache.q!;
  }
  // a mesa de troca conta o tempo, então não pode sair do cache
  get espera() { return this.visao.troca ? this.C.visao(EU)!.troca!.espera : 0; }
  brasaoDe(id: string): { nome: string; sigla: string; brasao: Brasao } | null { return this.C.guildaDe(id) ?? null; }
  get outros(): { id: string; x: number; z: number; grupo: boolean }[] {
    const g = this.visao.grupo?.membros;
    return this.ensaio.gente.map((b) => ({ id: b.p.id, x: b.w.pos.x, z: b.w.pos.z, grupo: !!g?.some((m) => m.id === b.p.id) }));
  }
  private ouve(a: Aviso) {
    if (a.t === "erro") return this.g.warn(a.texto);
    if (a.t === "bolsa") return this.g.bolsa();
    if (a.t === "toque") return sfx.social(a.som);
    const pre = a.canal === "grupo" ? "[Grupo] " : a.canal === "guilda" ? "[Guilda] " : a.canal === "comercio" ? "[Comércio] " : "";
    if (a.canal === "sussurro" && !a.meu) this.ultimo = a.nome ?? null;
    this.g.diz(a.canal === "sussurro" ? (a.meu ? `Pra ${a.para}: ${a.texto}` : `${a.nome} sussurra: ${a.texto}`) : pre + (a.nome ? `${a.nome}: ` : "") + a.texto, COR_CANAL[a.canal], a.canal, a.meu ? undefined : a.nome);
  }
  // barra: /g grupo, /gu guilda, /c comércio, /s Nome mensagem, /r responde a quem falou por último
  ultimo: string | null = null;
  fala(texto: string, canal: Canal) {
    const m = /^\/(gu?|c|s|r|l)\s+(.*)$/i.exec(texto);
    let para: string | undefined;
    if (m) {
      const k = m[1].toLowerCase();
      canal = k === "g" ? "grupo" : k === "gu" ? "guilda" : k === "c" ? "comercio" : k === "l" ? "local" : "sussurro", texto = m[2];
      if (k === "s") { const q = /^(\S+)\s+(.*)$/.exec(texto); if (!q) return this.g.warn("Escreva /s Nome mensagem."); (para = q[1]), (texto = q[2]); }
      if (k === "r") { if (!this.ultimo) return this.g.warn("Ninguém sussurrou pra você ainda."); para = this.ultimo; }
    } else if (texto.startsWith("/")) return this.g.warn("Comandos: /g grupo, /gu guilda, /c comércio, /s Nome mensagem, /r responder.");
    if (canal === "sussurro") para ??= this.ultimo ?? undefined;
    if (canal === "local") this.g.bolha(texto);
    this.pede({ t: "fala", canal, texto, para });
  }

  // ------------------------------------------------------------------ ensaio
  liga(centro: [number, number]) {
    if (!this.g.prova() || this.ensaio.ativo) return;
    this.g.ch.d.gold = Math.max(this.g.ch.d.gold, 900000);
    for (const [q, n] of [["pocao-mana-g", 20], ["pedra-refino-medio", 5], ["espada-bronze", 1]] as [string, number][]) try { tpl(q), this.g.ch.pickUp({ uid: this.g.ch.uid(), tpl: q, qty: n }); } catch { /* item que não existe mais */ }
    this.ensaio = new Ensaio(this.C, this.g.W, EU, centro);
    this.ensaio.chega(this.g.ch.d.level);
    this.g.bolsa();
  }
  desliga() {
    if (this.visao.grupo) this.pede({ t: "grupo.sai" });
    this.ensaio.vai(), (this.alvo = null);
    for (const [id, o] of this.vistos) o.dispose(), this.g.overlay.tiraPessoa(id);
    this.vistos.clear();
  }

  // ------------------------------------------------------------------ cada quadro
  passa(dt: number) {
    this.C.passa(Date.now());
    if ((this.t -= dt) <= 0) (this.t = 0.2), this.C.atualiza(EU, this.ficha());
    if (this.ensaio.ativo) this.ensaio.passa(dt);
  }
  desenha(dt: number, naVista: (x: number, z: number) => boolean) {
    const grupo = this.visao.grupo?.membros;
    let novos = 1; // um corpo novo por quadro
    for (const b of this.ensaio.gente) {
      const p = b.w.pos as THREE.Vector3, ve = naVista(p.x, p.z);
      let o = this.vistos.get(b.p.id);
      if (!o && ve && novos-- > 0) this.vistos.set(b.p.id, (o = new Outro(b, this.g.cena)));
      if (!o) continue;
      o.h.rig.group.visible = ve && o.h.ready;
      if (ve) o.update(dt);
      const g = this.C.guildaDe(b.p.id), banca = this.C.bancas.get(b.p.id);
      this.g.overlay.pessoa(b.p.id, p, 1.86 * HERO_SCALE, ve && o.h.ready, { nome: b.p.nome, guilda: g?.nome ?? "", fala: b.fala?.text ?? "", banca: banca?.nome ?? "", hp: b.d.hp / b.ch.stats.hpMax, tom: grupo?.some((m) => m.id === b.p.id) ? "grupo" : this.alvo === b.p.id ? "alvo" : "" });
    }
  }
  // clicou num jogador
  escolhe(id: string | null) {
    this.alvo = id;
  }

  // ------------------------------------------------------------------ salvar
  private abre() {
    try {
      const q = JSON.parse(localStorage.getItem(CHAVE) ?? "null") as { nome: string; dados: Guardado } | null;
      if (q?.nome === this.g.ch.d.name) this.C.abre(q.dados);
    } catch { /* sem armazenamento: começa sem amigos nem guilda */ }
  }
  guarda() {
    if (this.g.prova()) return;
    try { localStorage.setItem(CHAVE, JSON.stringify({ nome: this.g.ch.d.name, dados: this.C.guarda() })); } catch { /* segue sem salvar */ }
  }
  dispose() {
    for (const o of this.vistos.values()) o.dispose();
    this.vistos.clear();
  }
}
