import type { Character, CharacterData } from "../sim/character";
import { type Ranking, type DoServidor, type Passo, type Perto } from "../sim/rede/protocolo";
import type { Linha } from "../rede/linha";
import type { Lado } from "../sim/faccoes";
import { PAPEL_DE } from "../sim/social/regras";
import type { Aviso, Banca, Brasao, Ficha, Pedido, Visao } from "../sim/social/tipos";

// O MUNDO COM OUTRAS PESSOAS, do lado do jogo (ONLINE.md). Conta pro servidor onde você está, e guarda quem está por perto com o caminho de cada
// um. As posições chegam dez vezes por segundo e a tela desenha sessenta: por isso todo mundo aparece ATRASO segundos no passado, sempre entre dois
// pontos que já chegaram. É o que faz a pessoa andar liso mesmo com a internet engasgando.
const ATRASO = 0.17, ANDO_S = 0.1, PARADO_S = 1, GUARDA_S = 5, SALTO = 9;
// o que o jogo precisa saber de um corpo pra desenhar, venha ele do ensaio ou do servidor
export interface Corpo {
  id: string; nome: string; titulo?: string | null; cara: string; d: Pick<CharacterData, "cls" | "equip" | "ap" | "fant">;
  pos: { x: number; y: number; z: number }; facing: number; anda: boolean; luta: boolean; golpe: number; caido: boolean; vida: number; fala: string; montaria: string | null; fac?: Lado | null; pat?: number; rep?: number;
}
export class Vizinho implements Corpo {
  id: string; nome: string; titulo: string | null = null; cara = ""; d: Corpo["d"]; nv: number; guilda: Perto["guilda"]; banca: string | null;
  pos = { x: 0, y: 0, z: 0 }; facing = 0; anda = false; golpe = 0; vida = 1; fala = ""; montaria: string | null; fac: Lado | null = null; pat = 0; rep = 0;
  private falaT = 0;
  private brigaT = 0;
  private pts: { t: number; x: number; z: number; lado: number; anda: boolean }[] = [];
  constructor(p: Perto) { (this.id = p.id), (this.nome = p.nome), (this.nv = p.nv), (this.guilda = p.guilda), (this.banca = p.banca), (this.montaria = p.montaria), (this.d = p), (this.pos.x = p.x), (this.pos.z = p.z), (this.facing = p.lado); this.troca(p); }
  // mudou de roupa, de nível ou de guilda
  troca(p: Perto) {
    (this.nome = p.nome), (this.titulo = p.titulo ?? null), (this.nv = p.nv), (this.guilda = p.guilda), (this.banca = p.banca), (this.montaria = p.montaria), (this.d = { cls: p.cls, equip: p.equip, ap: p.ap, fant: p.fant });
    (this.fac = p.fac ?? null), (this.pat = p.pat ?? 0), (this.rep = p.rep ?? 0);
    this.cara = JSON.stringify([p.cls, p.ap, p.fant ?? "", Object.entries(p.equip).map(([k, i]) => k + i.tpl)]);
  }
  get caido() { return this.vida <= 0; }
  get luta() { return this.brigaT > 0; }
  briga() { this.brigaT = 5; }
  diz(texto: string) { (this.fala = texto), (this.falaT = 5); }
  passo([, x, z, lado, anda, vida, golpe]: Passo, t: number) {
    const u = this.pts[this.pts.length - 1];
    if (u && Math.hypot(u.x - x, u.z - z) > SALTO) this.pts = []; // escada, passagem ou voo: aparece lá, não corre até lá
    this.pts.push({ t, x, z, lado, anda: !!anda });
    if (this.pts.length > 12) this.pts.shift();
    if (golpe > this.golpe) (this.golpe = golpe), (this.brigaT = 5);
    this.vida = vida / 100;
  }
  passa(dt: number, agora: number) {
    if ((this.falaT -= dt) <= 0) this.fala = "";
    this.brigaT -= dt;
    const t = agora - ATRASO, l = this.pts;
    while (l.length > 2 && l[1].t <= t) l.shift();
    const a = l[0], b = l[1];
    if (!a) return;
    if (!b || t <= a.t) return void ((this.pos.x = a.x), (this.pos.z = a.z), (this.facing = a.lado), (this.anda = a.anda && t - a.t < 0.5));
    const k = Math.min(1, (t - a.t) / Math.max(0.01, b.t - a.t));
    (this.pos.x = a.x + (b.x - a.x) * k), (this.pos.z = a.z + (b.z - a.z) * k), (this.facing = b.lado), (this.anda = (a.anda || b.anda) && t - b.t < 0.5);
  }
}
export interface Onde { mapa: string; lugar: string; cidade: boolean }
interface Casa { ch: Character; me: () => { x: number; z: number; facing: number; t: number; montaria: string | null; bate: boolean }; onde: () => Onde; ouve: (a: Aviso) => void; bolsa: () => void; poe: (x: number, z: number) => void; diz: (t: string) => void }
const BOLSA = new Set<Pedido["t"]>(["troca.pede", "troca.poe", "troca.ouro", "barraca.abre", "barraca.compra", "guilda.cria"]);

export class Rede {
  gente = new Map<string, Vizinho>();
  versao = 0;
  private v: Visao | null = null;
  private vista: Banca | null = null; // a barraca que está aberta na tela
  private vistaT = 0;
  rank: Ranking | null = null;
  private rankT = -1e9;
  // com a aba aberta, pede de novo a cada meio minuto
  veRanking() { const a = performance.now(); if (a - this.rankT > 30e3) (this.rankT = a), this.linha.manda({ t: "ranking" }); return this.rank; }
  private rev: number;
  private andoT = 0; private parado = 0; private guardaT = GUARDA_S; private golpe = 0; private batia = false; private ult = "";
  private solta: (() => void)[] = [];
  constructor(readonly linha: Linha, private g: Casa, rev: number) {
    this.rev = rev;
    let caiu = false;
    this.solta.push(linha.ouve((m) => this.chegou(m)), linha.olha(() => {
      if (linha.estado === "caiu" && !caiu) (caiu = true), g.diz("A ligação com o servidor caiu. Tentando voltar…");
      if (linha.estado === "ligada" && caiu) (caiu = false), g.diz("Ligação de volta.");
    }));
  }
  private chegou(m: DoServidor) {
    const t = performance.now() / 1000;
    switch (m.t) {
      case "chega": for (const p of m.gente) { const q = this.gente.get(p.id); q ? q.troca(p) : this.gente.set(p.id, new Vizinho(p)); } return void this.versao++;
      case "some": for (const id of m.ids) this.gente.delete(id); return void this.versao++;
      case "passos": for (const p of m.l) this.gente.get(p[0])?.passo(p, t); return;
      case "visao": (this.v = m.v), (this.vT = t), this.versao++; return;
      // onde e como estão os do grupo: chega de segundo em segundo, sem mandar a visão inteira de novo
      case "grupo": for (const { id, ...f } of m.l) { const q = this.v?.grupo?.membros.find((o) => o.id === id); if (q) Object.assign(q, f); } return;
      case "aviso": if (m.a.t === "texto" && (m.a.canal === "local" || m.a.canal === "geral") && m.a.de) this.gente.get(m.a.de)?.diz(m.a.texto); return this.g.ouve(m.a);
      case "bolsa": return this.poeBolsa(m.rev, m);
      case "ranking": return void (this.rank = m.r);
      case "barraca": (this.vista = m.b), this.versao++; return;
      case "volta": return this.g.poe(m.x, m.z);
      case "ajustes": return void (this.g.ch.recompute(), this.g.bolsa(), this.versao++);
      case "erro": if (m.de !== "guarda") this.g.ouve({ t: "erro", texto: m.texto }); return;
      // voltou depois de cair. Se a mochila mudou lá enquanto isso (uma troca que fechou), vale a de lá; senão, a daqui, que é mais nova
      case "dentro": this.gente.clear(), (this.ult = ""), m.rev !== this.rev ? this.poeBolsa(m.rev, m.d) : (this.guardaT = 0); return void this.versao++;
    }
  }
  private poeBolsa(rev: number, b: { gold: number; inv: CharacterData["inv"]; uidSeq: number }) {
    const d = this.g.ch.d;
    (this.rev = rev), (d.gold = b.gold), (d.uidSeq = Math.max(d.uidSeq, b.uidSeq)), d.inv.splice(0, d.inv.length, ...b.inv), this.g.bolsa();
  }
  // a pausa antes de travar a troca: o servidor diz quanto faltava quando a mesa mudou, e daí em diante conta aqui
  private vT = 0;
  get espera() { return Math.max(0, (this.v?.troca?.espera ?? 0) - (performance.now() / 1000 - this.vT)); }
  get visao(): Visao { return this.v ?? { eu: this.euFicha(), grupo: null, amigos: [], ignorados: [], guilda: null, convites: [], anuncios: [], troca: null, banca: null, sorteios: [], fila: null, chamada: null, dentro: null }; }
  private euFicha(): Ficha { const { d, stats: s } = this.g.ch, w = this.g.me(); return { id: this.linha.eu ?? "eu", nome: d.name, cls: d.cls, ap: d.ap, fant: d.fant, nv: d.level, papel: PAPEL_DE[d.cls], online: true, visto: 0, ...this.g.onde(), x: w.x, z: w.z, hp: d.hp, hpMax: s.hpMax, mp: d.mp, mpMax: s.mpMax, equip: d.equip }; }

  // ------------------------------------------------------------------ o que as janelas perguntam (o mesmo que a Central responde quando ela mora aqui)
  contas = { get: (id: string): { f: Ficha } | undefined => {
    const q = this.gente.get(id), v = this.v, f = v?.grupo?.membros.find((m) => m.id === id) ?? v?.amigos.find((m) => m.id === id) ?? v?.guilda?.membros.find((m) => m.id === id)?.f ?? (v?.eu.id === id ? v.eu : undefined);
    if (!q) return f && { f };
    const o = this.g.onde(), base: Ficha = f ?? { id, nome: q.nome, cls: q.d.cls, nv: q.nv, papel: PAPEL_DE[q.d.cls], online: true, visto: 0, ...o, x: 0, z: 0, hp: q.vida * 100, hpMax: 100, mp: 0, mpMax: 1, equip: {} };
    return { f: { ...base, fac: q.fac, pat: q.pat, rep: q.rep, ap: q.d.ap, fant: q.d.fant, equip: q.d.equip, nv: q.nv, x: Math.round(q.pos.x), z: Math.round(q.pos.z) } };
  } };
  bancas = {
    has: (id: string) => (id === "eu" || id === this.linha.eu ? !!this.v?.banca : !!this.gente.get(id)?.banca),
    get: (id: string): Banca | undefined => {
      const q = this.gente.get(id);
      if (!q?.banca) return undefined;
      const a = performance.now(); // enquanto a janela está aberta, o balcão se atualiza de segundo em segundo
      if (a - this.vistaT > 1000 || (this.vista?.dono !== id && a - this.vistaT > 250)) (this.vistaT = a), this.linha.manda({ t: "barraca.ve", id });
      return this.vista?.dono === id ? this.vista : { dono: id, nome: q.banca, itens: [], vendeu: 0, livro: [] };
    },
  };
  guildas = { get: (id: string): { brasao: Brasao; nome: string } | undefined => (this.v?.guilda?.id === id ? this.v.guilda : undefined) };
  guildaDe(id: string) { const g = this.v?.guilda; return this.gente.get(id)?.guilda ?? (g && (id === this.linha.eu || g.membros.some((m) => m.id === id)) ? g : null); }
  comBanca(_: string, inv: CharacterData["inv"]) { return inv; }

  // ------------------------------------------------------------------ o que vai pro servidor
  pede(p: Pedido) {
    if (this.linha.estado !== "ligada") return this.g.ouve({ t: "erro", texto: "Sem ligação com o servidor agora." });
    if (BOLSA.has(p.t)) this.guarda(); // o servidor precisa saber do que você acabou de pegar antes de mexer na mochila
    this.linha.manda({ t: "social", p });
  }
  guarda() { this.guardaT = GUARDA_S; if (this.linha.ensaio && this.linha.estado === "ligada") this.linha.manda({ t: "guarda", rev: this.rev, d: this.g.ch.d }); }
  passa(dt: number) {
    const agora = performance.now() / 1000;
    for (const q of this.gente.values()) q.passa(dt, agora);
    const w = this.g.me();
    if (w.bate && !this.batia) this.golpe++;
    this.batia = w.bate;
    if (this.linha.estado !== "ligada") return;
    (this.andoT -= dt), (this.parado += dt);
    if (this.andoT <= 0) {
      const { ch } = this.g, o = this.g.onde(), m = { mapa: o.mapa, x: Math.round(w.x * 100) / 100, z: Math.round(w.z * 100) / 100, lado: Math.round(w.facing * 100) / 100, anda: w.t < 1, golpe: this.golpe, montaria: w.montaria, lugar: o.lugar.slice(0, 40), cidade: o.cidade, hp: Math.max(0, Math.ceil(ch.d.hp)), mp: Math.max(0, Math.floor(ch.d.mp)) };
      const k = JSON.stringify(m);
      this.andoT = ANDO_S;
      if (k !== this.ult || this.parado >= PARADO_S) (this.ult = k), (this.parado = 0), this.linha.manda({ t: "ando", ...m });
    }
    if ((this.guardaT -= dt) <= 0) this.guarda();
  }
  dispose() { this.guarda(); for (const f of this.solta) f(); this.gente.clear(); }
}
