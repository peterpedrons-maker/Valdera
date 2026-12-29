import type { Aparencia } from "../src/sim/data/aparencia";
import { randomUUID } from "node:crypto";
import { Character, newCharacter, type CharacterData } from "../src/sim/character";
import { INV_H, INV_W } from "../src/sim/inventory";
import { tpl } from "../src/sim/data/items";
import { BONECOS_MAX, NOME, VEL_MAX, VISTA, fichaVista, type Boneco, type DoServidor, type Passo, type Perto } from "../src/sim/rede/protocolo";
import { Central } from "../src/sim/social/central";
import { PAPEL_DE } from "../src/sim/social/regras";
import type { Ficha, Pedido } from "../src/sim/social/tipos";
import type { ClassId } from "../src/sim/types";
import type { Banco } from "./banco";

// O MUNDO DO SERVIDOR. Quem está dentro, onde está, quem enxerga quem, e a Central do social com as mochilas de verdade.
// ATENÇÃO: nesta etapa a luta ainda roda no jogo de cada um, e o servidor aceita o personagem que ele manda (`guarda`). Isso só vale em ensaio, na
// própria máquina: `index.ts` se recusa a abrir pra fora assim. Ver ONLINE.md, "O que falta".
export interface Linha { manda(m: DoServidor): void; derruba(texto: string): void }
interface Dentro { id: string; conta: string; linha: Linha; ch: Character; rev: number; sujo: boolean; f: Ficha; lado: number; anda: boolean; golpe: number; montaria: string | null; ult: number; saldo: number; ve: Map<string, string>; visao: number; foi: string }
const CELA = VISTA;
export class Mundo {
  dentro = new Map<string, Dentro>();
  C: Central;
  private casas = new Map<string, Set<Dentro>>();
  private socialSalvo = -1;
  private pressa = false; // trocou, vendeu ou comprou: vai pro disco já, os dois lados juntos. Servidor que cai logo depois não desfaz negócio fechado
  constructor(private b: Banco, private ensaio: boolean, dado?: () => number) {
    this.C = new Central((para, a) => {
      const d = this.dentro.get(para); if (!d) return;
      if (a.t === "bolsa") return this.mochila(d);
      d.linha.manda({ t: "aviso", a });
    }, dado);
    const g = b.social(); if (g) this.C.abre(g);
  }
  // ------------------------------------------------------------------ personagens da conta
  lista(conta: string): Boneco[] { return this.b.bonecos(conta).map((q) => { const d = JSON.parse(q.dados) as CharacterData; return { id: q.id, nome: q.nome, cls: q.cls, nv: q.nv, ap: d.ap, equip: d.equip, mapa: d.mapa ?? "vale" }; }); }
  cria(conta: string, nome: string, cls: ClassId, ap?: Aparencia): string | null {
    nome = nome.trim().normalize("NFC");
    if (!NOME.test(nome)) return "O nome tem de 3 a 14 letras, sem espaço nem número.";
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
    return this.b.apagaBoneco(id, conta) ? null : "Não deu pra apagar.";
  }
  // ------------------------------------------------------------------ entrar e sair
  entra(conta: string, id: string, linha: Linha): string | null {
    const q = this.b.boneco(id, conta);
    if (!q) return "Esse personagem não é seu.";
    for (const o of [...this.dentro.values()]) if (o.conta === conta) this.sai(o.id), o.linha.derruba("Sua conta entrou de outro lugar.");
    const d = this.arruma(JSON.parse(q.dados) as CharacterData), ch = new Character(d);
    const f: Ficha = { id, nome: d.name, cls: d.cls, ap: d.ap, nv: d.level, papel: this.C.contas.get(id)?.f.papel ?? PAPEL_DE[d.cls], online: true, visto: 0, mapa: d.mapa ?? "vale", lugar: "", cidade: false, x: 0, z: 0, hp: d.hp, hpMax: ch.stats.hpMax, mp: d.mp, mpMax: ch.stats.mpMax, equip: d.equip };
    const e: Dentro = { id, conta, linha, ch, rev: q.rev, sujo: false, f, lado: 0, anda: false, golpe: 0, montaria: null, ult: 0, saldo: 0, ve: new Map(), visao: -1, foi: "" };
    this.dentro.set(id, e);
    linha.manda({ t: "dentro", eu: id, rev: e.rev, d, hora: Date.now() });
    this.C.entra(f, { d, uid: () => ch.uid() }), (e.f = this.C.contas.get(id)!.f);
    return null;
  }
  sai(id: string) {
    const e = this.dentro.get(id); if (!e) return;
    this.C.sai(id); // devolve o que estava na mesa de troca e na barraca antes de salvar
    this.dentro.delete(id), this.tiraDaCasa(e);
    for (const o of this.dentro.values()) if (o.ve.delete(id)) o.linha.manda({ t: "some", ids: [id] });
    this.b.junto(() => (this.b.salva(id, e.rev, e.ch.d), this.b.salvaSocial(this.C.guarda()))), (this.socialSalvo = this.C.versao);
  }
  // item de modelo que não existe mais sai da mochila, como no jogo
  private arruma(d: CharacterData) { const vale = (t: string) => { try { tpl(t); return true; } catch { return false; } }; d.inv = d.inv.filter((q) => vale(q.item.tpl)); for (const [k, it] of Object.entries(d.equip)) if (!vale(it.tpl)) delete d.equip[k as "head"]; return d; }

  // ------------------------------------------------------------------ andar
  ando(id: string, m: { mapa: string; x: number; z: number; lado: number; anda: boolean; golpe: number; montaria: string | null; lugar: string; cidade: boolean; hp: number; mp: number }, agora = Date.now()) {
    const e = this.dentro.get(id); if (!e) return;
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
  // escada, passagem e voo: masmorra mora depois de x = 1000, e trocar de um lado pro outro é um salto de verdade
  private salta(a: { x: number }, b: { x: number }) { return (a.x >= 1000) !== (b.x >= 1000) || (this.ensaio && b.x >= 1000); }
  private tiraDaCasa(e: Dentro) { const s = this.casas.get(e.foi); if (s) { s.delete(e); if (!s.size) this.casas.delete(e.foi); } e.foi = ""; }

  // ------------------------------------------------------------------ o que cada um enxerga, dez vezes por segundo
  private aparencia(o: Dentro) { const g = this.C.guildaDe(o.id), eq = Object.entries(o.f.equip).map(([k, i]) => k + i.tpl).join(); return `${o.f.nv}|${o.f.ap ? Object.values(o.f.ap).join() : ""}|${eq}|${g?.sigla ?? ""}|${g ? Object.values(g.brasao).join() : ""}|${this.C.bancas.get(o.id)?.nome ?? ""}|${o.montaria ?? ""}`; }
  private perto(o: Dentro): Perto { const g = this.C.guildaDe(o.id); return { ...fichaVista(o.f), guilda: g ? { nome: g.nome, sigla: g.sigla, brasao: g.brasao } : null, banca: this.C.bancas.get(o.id)?.nome ?? null, x: o.f.x, z: o.f.z, lado: o.lado, montaria: o.montaria }; }
  passo(agora = Date.now()) {
    this.C.passa(agora);
    if (this.pressa) this.salva();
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
  social(id: string, p: Pedido) { this.C.pede(id, p); }

  // ------------------------------------------------------------------ mochila e salvar
  // mudou aqui (troca, barraca, guilda): sobe a revisão e manda a mochila nova. O que o jogo mandar com a revisão velha não vale mais
  private mochila(e: Dentro) { e.rev++, (e.sujo = this.pressa = true); const d = e.ch.d; e.linha.manda({ t: "bolsa", rev: e.rev, gold: d.gold, inv: d.inv, uidSeq: d.uidSeq }); }
  guarda(id: string, rev: number, d: CharacterData): string | null {
    const e = this.dentro.get(id); if (!e) return null;
    if (!this.ensaio) return "Este servidor não aceita personagem vindo do jogo.";
    if (rev !== e.rev) return null; // chegou atrasado: a mochila daqui é mais nova, e o jogo já está recebendo ela
    if (this.C.ocupada(id)) return null; // com mercadoria na mesa ou no balcão, quem manda na mochila é só a Central
    const a = e.ch.d; if (d.name !== a.name || d.version !== 1 || !Array.isArray(d.inv) || d.inv.length > INV_W * INV_H || typeof d.gold !== "number" || !(d.gold >= 0)) return "Personagem inválido.";
    try { const novo = new Character(this.arruma(structuredClone(d))); Object.assign(a, novo.d), e.ch.recompute(); } catch { return "Personagem inválido."; }
    e.sujo = true, this.C.atualiza(id, { nv: a.level, cls: a.cls, ap: a.ap, equip: a.equip, hpMax: e.ch.stats.hpMax, mpMax: e.ch.stats.mpMax });
    return null;
  }
  // grava tudo o que mudou de uma vez: numa troca, os dois lados vão pro disco juntos
  salva() {
    const l = [...this.dentro.values()].filter((e) => e.sujo), so = this.socialSalvo !== this.C.versao;
    if (!l.length && !so) return 0;
    this.b.junto(() => { for (const e of l) this.b.salva(e.id, e.rev, { ...e.ch.d, inv: this.C.comBanca(e.id, e.ch.d.inv) }); if (so) this.b.salvaSocial(this.C.guarda()); });
    for (const e of l) e.sujo = false; this.pressa = false, this.socialSalvo = this.C.versao; return l.length;
  }
  fecha() { for (const e of [...this.dentro.values()]) this.sai(e.id), e.linha.derruba("O servidor vai reiniciar."); }
}
