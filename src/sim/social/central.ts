import { trocaArma } from "../troca-armas";
import { GRUPO_MIN, MODO } from "../data/grupo";
import { ITEM_TPL } from "../data/items";
import { INV_H, INV_W, addItem } from "../inventory";
import { xpPorNivel } from "../progression";
import type { InvEntry, ItemInstance } from "../types";
import {
  AMIGOS_MAX, ANUNCIO_S, BANCA_IMPOSTO, BANCA_TAXA, BANCA_VAGAS, CARGO, CARGOS, CONVITE_S, DOA_MAX, GRUPO_MAX, GUILDA_NV, GUILDA_OURO, IGNORA_MAX, LONGE_TROCA,
  LONGE_LOCAL, LONGE_XP, PAPEL, SAQUE, SORTEIO_S, TROCA_PAUSA, TROCA_VAGAS, acima, bonusGuilda, brasaoVale, limpa, mesmo, nivelGuilda, parteXp, participa, pode, vagasGuilda,
} from "./regras";
import { RECURSO, SACO_MAX } from "../data/oficios";
import { LEILAO, liquido, taxaLeilao } from "./regras";
import { especial } from "../data/especiais";
import { ArenaFila, type ArenaGuardada, type ModoArena } from "./arena";
import { CHAMA_S, Fila, daChamada, type Turma } from "./fila";
import { LADOS, NV_FACCAO, OUTRO, TROCA_LADO_DIAS, ehLado, type Lado as Faccao } from "../faccoes";
import { Guerra, type GuerraGuardada, type Lutador } from "./guerra";
import type { Anuncio, Aviso, Banca, Bolsa, Convite, Ficha, Gaveta, Grupo, Guilda, Lado, Lote, Membro, Pedido, Sorteio, Troca, Visao } from "./tipos";

// A CENTRAL. Quem decide tudo que envolve mais de um jogador: grupo, amizade, guilda, troca, barraca, dado e conversa. Não conhece tela nem
// teclado, não confia em quem pede, e é a peça que no online sai do jogo e vai morar no servidor. `pede` recebe um pedido, `visao` diz o que
// aquele jogador enxerga, e os avisos saem por `avisa`. O relógio (`agora`) vem de fora, pra o teste poder andar com ele.
interface Conta { f: Ficha; bolsa: Bolsa | null; amigos: Map<string, string>; ignora: Set<string>; guilda: string | null; falas: number[] }
export interface Guardado { contas: { f: Ficha; amigos: [string, string][]; ignora: string[]; guilda: string | null }[]; guildas: Guilda[]; seq: number; leilao?: { lotes: Lote[]; gavetas: [string, Gaveta][]; cofre?: number }; guerra?: GuerraGuardada; arena?: ArenaGuardada }

export class Central {
  contas = new Map<string, Conta>();
  guildas = new Map<string, Guilda>();
  grupos = new Map<number, Grupo>();
  private convites: (Convite & { para: string })[] = [];
  private anuncios: Anuncio[] = [];
  private trocas: Troca[] = [];
  bancas = new Map<string, Banca>();
  private sorteios: Sorteio[] = [];
  lotes: Lote[] = [];
  private gavetas = new Map<string, Gaveta>();
  private leilaoRev = 1;
  cofreLeilao = 0; // tudo que o leilão cobrou. Fica guardado pra facção que dominar a terra repartir por dia (PVP.md)
  guerra = new Guerra();
  leiloeiro: (id: string) => boolean = () => true; // está na frente dele? Quem sabe é o mundo
  private seq = 1;
  agora = Date.now();
  versao = 0; // muda a cada coisa que alguma janela mostra
  duelo: ((a: string, b: string, comeca: boolean) => string | void) | null = null; // devolve por que não pode
  desiste: ((id: string) => void) | null = null;
  // masmorra de grupo: abrir a cópia, sair dela e saber quem está dentro é com o mundo. `abreEspecial` devolve por que não pode
  abreEspecial: ((nome: string, quem: string[]) => string | void) | null = null;
  deixaEspecial: ((id: string) => void) | null = null;
  naEspecial: (id: string) => string | null = () => null;
  fila = new Fila((qual, turmas) => this.portal(qual, turmas), (id, texto) => this.diz(id, texto));
  // arena de PvP: abrir o pátio e dizer quem pode ir é com o mundo
  abreArena: ((modo: ModoArena, times: [string[], string[]]) => string | void) | null = null;
  podeArena: (id: string) => string | void = () => undefined;
  arena = new ArenaFila((id) => this.f(id), (modo, times) => (this.abreArena ? this.abreArena(modo, times) : "A arena só existe no mundo online."), (id, texto) => this.diz(id, texto), (id) => this.avisa(id, { t: "toque", som: "convite" }));
  constructor(private avisa: (para: string, a: Aviso) => void, private dado: () => number = Math.random) {}

  // ------------------------------------------------------------------ quem está no mundo
  entra(f: Ficha, bolsa: Bolsa) {
    const c = this.contas.get(f.id);
    if (c) Object.assign(c.f, f, { online: true }), (c.bolsa = bolsa);
    else this.contas.set(f.id, { f: { ...f, online: true }, bolsa, amigos: new Map(), ignora: new Set(), guilda: null, falas: [] });
    this.contam(f.id, `${f.nome} entrou no mundo.`);
    if (this.cheia(f.id)) this.diz(f.id, "O leiloeiro, em Tresvias, tem ouro ou coisa sua pra entregar.");
    this.muda();
  }
  sai(id: string) {
    const c = this.contas.get(id);
    if (!c?.f.online) return;
    this.fila.sai(id, `${c.f.nome} saiu do mundo, e o grupo saiu da fila.`);
    this.arena.sai(id, `${c.f.nome} saiu do mundo, e vocês saíram da fila da arena.`);
    this.cancelaTroca(id), this.fechaBanca(id, true), this.saiGrupo(id);
    this.convites = this.convites.filter((q) => q.de !== id && q.para !== id);
    c.f.online = false, c.f.visto = this.agora, c.bolsa = null;
    this.contam(id, `${c.f.nome} saiu do mundo.`);
    this.muda();
  }
  // vida, lugar, nível: chega o tempo todo e não refaz janela nenhuma
  atualiza(id: string, p: Partial<Ficha>) {
    const c = this.contas.get(id);
    if (!c) return;
    const antes = c.f.lugar + c.f.nv + c.f.mapa;
    Object.assign(c.f, p);
    if (c.f.lugar + c.f.nv + c.f.mapa !== antes) this.muda();
    if (this.bancas.has(id) && !c.f.cidade) this.fechaBanca(id);
  }
  private muda() { this.versao++; }
  private f(id: string) { return this.contas.get(id)?.f; }
  private nome(id: string) { return this.f(id)?.nome ?? "alguém"; }
  // pelo nome: quem está no mundo vem antes, depois quem foi visto por último
  acha(nome: string) { return [...this.contas.values()].filter((c) => mesmo(c.f.nome, nome)).sort((a, b) => +b.f.online - +a.f.online || b.f.visto - a.f.visto)[0]; }
  // personagem apagado: some daqui também, senão o nome dele fica preso a um fantasma quando alguém usa de novo
  esquece(id: string) {
    if (!this.contas.has(id) || this.contas.get(id)!.f.online) return;
    this.contas.delete(id), this.gavetas.delete(id), this.guerra.esquece(id), this.arena.esquece(id);
    for (const c of this.contas.values()) c.amigos.delete(id), c.ignora.delete(id);
    this.convites = this.convites.filter((q) => q.de !== id && q.para !== id), this.muda();
  }
  // amigos e gente da guilda sabem quando você chega e quando sai
  private contam(id: string, texto: string) {
    const eu = this.contas.get(id)!;
    for (const [k, c] of this.contas) if (k !== id && c.f.online && (c.amigos.has(id) || (eu.guilda && c.guilda === eu.guilda))) this.avisa(k, { t: "texto", canal: "sistema", texto });
  }
  private erro(id: string, texto: string) { this.avisa(id, { t: "erro", texto }); }
  private diz(id: string, texto: string) { this.avisa(id, { t: "texto", canal: "sistema", texto }); }

  // ------------------------------------------------------------------ o relógio: o que venceu, vence
  passa(agora: number) {
    this.agora = agora;
    const vencidos = this.convites.filter((q) => q.ate <= agora);
    if (vencidos.length) {
      this.convites = this.convites.filter((q) => q.ate > agora);
      for (const q of vencidos) if (q.tipo !== "amigo") this.diz(q.de, `${this.nome(q.para)} não respondeu.`);
      this.muda();
    }
    if (this.fila.passa(agora)) { for (const c of this.fila.chamadas) for (const id of daChamada(c)) if (c.ate === agora + CHAMA_S * 1000) this.avisa(id, { t: "toque", som: "convite" }); this.muda(); }
    if (this.arena.passa(agora)) this.muda();
    if (agora >= this.guerraT || agora < this.guerraT - 60e3) {
      this.guerraT = agora + 20e3, this.contaLados();
      const pagou = this.guerra.vira(agora, this.cofreLeilao, (k) => this.f(k));
      if (pagou !== null) { this.cofreLeilao -= pagou; const texto = this.guerra.noticia(); for (const [k, c] of this.contas) if (c.f.online) this.avisa(k, { t: "texto", canal: "sistema", texto, grande: true }), this.avisa(k, { t: "toque", som: "carta" }); this.muda(); }
    }
    const an = this.anuncios.length;
    this.anuncios = this.anuncios.filter((q) => q.ate > agora && this.f(q.dono)?.online);
    if (an !== this.anuncios.length) this.muda();
    for (const s of [...this.sorteios]) if (s.ate <= agora || s.entre.every((k) => s.votos[k])) this.resolve(s);
    for (const t of [...this.trocas]) if (!this.perto(t.a, t.b, LONGE_TROCA + 4)) this.cancelaTroca(t.a, "Vocês se afastaram.");
  }
  private perto(a: string, b: string, r: number) {
    const p = this.f(a), q = this.f(b);
    return !!p?.online && !!q?.online && p.mapa === q.mapa && Math.max(Math.abs(p.x - q.x), Math.abs(p.z - q.z)) <= r;
  }

  // ------------------------------------------------------------------ facção
  private guerraT = 0;
  // conta quem jogou nas últimas duas semanas: é o tamanho de cada lado
  private contaLados() { const n: [number, number] = [0, 0]; for (const c of this.contas.values()) if (c.f.fac && (c.f.online || this.agora - c.f.visto < 14 * 86400e3)) n[c.f.fac === "dravok" ? 0 : 1]++; this.guerra.gente = n; }
  // o lado da guilda é o do primeiro que jurou nela, começando pelo Mestre
  ladoDaGuilda(g: Guilda | null | undefined): Faccao | null { for (const c of CARGOS) for (const m of g?.membros ?? []) if (m.cargo === c) { const l = this.f(m.id)?.fac; if (l) return l; } return null; }
  // dois lados juntos, só na masmorra de grupo (a fila monta o grupo sozinha)
  private rixa(a: string, b: string) { const p = this.f(a)?.fac, q = this.f(b)?.fac; return p && q && p !== q ? `${this.nome(b)} é de ${LADOS[q].nome}. Os dois lados só andam juntos nas masmorras de grupo.` : null; }
  private jura(id: string, eu: Conta, lado: Faccao): string | void {
    const d = eu.bolsa?.d;
    if (!d || !ehLado(lado)) return;
    if ((d.level ?? eu.f.nv) < NV_FACCAO) return `A escolha é no nível ${NV_FACCAO}.`;
    if (d.fac === lado) return `Você já é de ${LADOS[lado].nome}.`;
    if (d.fac) { const falta = Math.ceil(TROCA_LADO_DIAS - (this.agora - (d.facEm ?? 0)) / 86400e3); if (falta > 0) return `Quem jurou só troca de lado depois de ${TROCA_LADO_DIAS} dias. ${falta === 1 ? "Falta 1 dia" : `Faltam ${falta} dias`}.`; }
    const g = this.grupoDe(id), contra = g?.membros.find((k) => k !== id && this.f(k)?.fac === OUTRO[lado]);
    if (contra) return `${this.nome(contra)}, do seu grupo, é de ${LADOS[OUTRO[lado]].nome}. Saia do grupo antes.`;
    const gu = this.guildaDe(id), dela = gu && this.ladoDaGuilda({ ...gu, membros: gu.membros.filter((m) => m.id !== id) });
    if (dela && dela !== lado) return `A sua guilda é de ${LADOS[dela].nome}. Escolha o mesmo lado, ou saia dela antes.`;
    const manda = (c: string) => c === "mestre" || c === "oficial";
    if (gu && !dela && !manda(gu.membros.find((m) => m.id === id)!.cargo) && gu.membros.some((m) => manda(m.cargo) && (this.f(m.id)?.nv ?? 0) >= NV_FACCAO)) return "Quem escolhe o lado da guilda é o Mestre ou um Oficial. Fale com eles, ou saia da guilda antes.";
    if (d.fac) d.honra = 0;
    (d.fac = lado), (d.facEm = this.agora), (eu.f.fac = lado), this.contaLados();
    this.avisa(id, { t: "bolsa" }), this.avisa(id, { t: "toque", som: "carta" });
    for (const [k, c] of this.contas) if (c.f.online && c.f.fac === lado) this.avisa(k, { t: "texto", canal: "faccao", texto: k === id ? `Você jurou lealdade a ${LADOS[lado].nome}. ${LADOS[lado].lema}` : `${eu.f.nome} jurou lealdade a ${LADOS[lado].nome}.` });
  }
  // gente derrubou gente (quem viu foi o mundo). Devolve o que cada um ganhou, pra tela
  abate(quem: string, caiu: string, reagiu: boolean, mapa: string, ajuda: string[]) {
    const l = (id: string): Lutador | null => { const c = this.contas.get(id); return c?.bolsa ? { id, d: c.bolsa.d as Lutador["d"] } : null; }, a = l(quem), b = l(caiu);
    if (!a || !b) return null;
    if (this.trocaDe(caiu)) this.cancelaTroca(caiu);
    this.fechaBanca(caiu);
    return this.guerra.abate(a, b, reagiu, mapa, ajuda.flatMap((k) => l(k) ?? []));
  }
  // ------------------------------------------------------------------ pedidos
  pede(id: string, p: Pedido): void {
    const eu = this.contas.get(id);
    if (!eu?.f.online) return;
    const e = this.trata(id, eu, p);
    if (e) this.erro(id, e);
    this.muda();
  }
  // devolve o que deu errado, em palavras, ou nada
  private trata(id: string, eu: Conta, p: Pedido): string | void {
    const g = this.grupoDe(id), gu = eu.guilda ? this.guildas.get(eu.guilda) : undefined, meu = gu?.membros.find((m) => m.id === id);
    switch (p.t) {
      // ---- grupo
      case "grupo.convida": {
        const o = this.alvo(id, p.nome);
        if (typeof o === "string") return o;
        if (g && g.lider !== id) return "Só o líder convida.";
        if (g && g.membros.length >= GRUPO_MAX) return "O grupo está cheio.";
        if (this.grupoDe(o.f.id)) return `${o.f.nome} já está num grupo.`;
        for (const k of g?.membros ?? [id]) { const r = this.rixa(k, o.f.id); if (r) return r; }
        return this.convida("grupo", id, o.f.id, `${eu.f.nome} chama você pro grupo.`);
      }
      case "grupo.sai": return g ? void (this.naEspecial(id) && this.deixaEspecial?.(id), this.saiGrupo(id)) : "Você não está em grupo."; // sair do grupo é sair da cópia dele
      case "grupo.expulsa": case "grupo.lider": {
        if (!g || g.lider !== id) return "Só o líder faz isso.";
        if (p.id === id || !g.membros.includes(p.id)) return;
        if (p.t === "grupo.expulsa") return void (this.diz(p.id, "Você foi tirado do grupo."), this.naEspecial(p.id) && this.deixaEspecial?.(p.id), this.saiGrupo(p.id));
        g.lider = p.id;
        return void this.noGrupo(g, `${this.nome(p.id)} agora lidera o grupo.`);
      }
      case "grupo.papel": return PAPEL[p.papel] ? void (eu.f.papel = p.papel) : undefined;
      case "grupo.modo": {
        if (!g || g.lider !== id) return "Só o líder escolhe a masmorra.";
        if (!MODO[p.modo] || g.modo === p.modo) return;
        if (p.modo === "grupo" && g.membros.length < GRUPO_MIN) return `A masmorra de grupo pede ${GRUPO_MIN} pessoas ou mais.`;
        g.modo = p.modo;
        return void this.noGrupo(g, `Masmorra: ${MODO[p.modo][0].toLowerCase()}.`);
      }
      case "grupo.saque": {
        if (!g || g.lider !== id) return "Só o líder escolhe como dividir o saque.";
        if (!SAQUE[p.saque] || g.saque === p.saque) return;
        g.saque = p.saque;
        return void this.noGrupo(g, `Saque do grupo: ${SAQUE[p.saque][0].toLowerCase()}.`);
      }
      // ---- procurar grupo
      case "anuncio.poe": {
        if (g && g.lider !== id) return "Só o líder anuncia o grupo.";
        const n = (k: unknown) => Math.max(0, Math.min(GRUPO_MAX, Math.floor(Number(k) || 0))), quer = { tanque: n(p.quer.tanque), suporte: n(p.quer.suporte), atacante: n(p.quer.atacante) };
        const vagas = GRUPO_MAX - (g?.membros.length ?? 1), soma = quer.tanque + quer.suporte + quer.atacante;
        if (!soma) return "Diga quem você procura.";
        if (soma > vagas) return `Só ${vagas === 1 ? "cabe mais 1" : `cabem mais ${vagas}`} no grupo.`;
        this.anuncios = this.anuncios.filter((q) => q.dono !== id);
        return void this.anuncios.push({ id: this.seq++, dono: id, alvo: limpa(p.alvo, 40) || "Caçar juntos", nota: limpa(p.nota, 70), quer, ate: this.agora + ANUNCIO_S * 1000 });
      }
      case "anuncio.tira": return void (this.anuncios = this.anuncios.filter((q) => q.dono !== id));
      case "anuncio.pede": {
        const a = this.anuncios.find((q) => q.id === p.id);
        if (!a || a.dono === id) return "Esse anúncio já saiu do quadro.";
        if (g) return "Saia do seu grupo antes.";
        if (!a.quer[eu.f.papel]) return `Eles não procuram ${PAPEL[eu.f.papel].toLowerCase()}.`;
        if (this.contas.get(a.dono)?.ignora.has(id)) return "Esse anúncio já saiu do quadro.";
        { const r = this.rixa(id, a.dono); if (r) return r; }
        return this.convida("pedido", id, a.dono, `${eu.f.nome}, ${PAPEL[eu.f.papel].toLowerCase()} de nível ${eu.f.nv}, quer entrar no grupo.`);
      }
      case "convite": return this.responde(id, p.id, p.sim);
      // ---- masmorra de grupo
      case "fila.entra": {
        const quem = g?.membros ?? [id], quais = [...new Set(Array.isArray(p.quais) ? p.quais : [])].filter((q) => especial(q));
        if (g && g.lider !== id) return "Só o líder põe o grupo na fila.";
        if (!quais.length) return "Escolha uma masmorra.";
        for (const k of quem) {
          const f = this.f(k)!, falta = quais.map((q) => especial(q)!).find((q) => f.nv < q.nv);
          if (!f.online) return `${f.nome} não está no mundo agora.`;
          if (falta) return `${falta.nome} pede nível ${falta.nv}, e ${k === id ? "você" : f.nome} tem ${f.nv}.`;
          if (this.naEspecial(k)) return `${k === id ? "Você" : f.nome} já está numa masmorra.`;
        }
        const t: Turma = { ids: [...quem], de: id, papel: Object.fromEntries(quem.map((k) => [k, this.f(k)!.papel])), quais, desde: this.agora, completa: !!p.completa && quem.length < GRUPO_MAX };
        this.fila.entra(t);
        for (const k of quem) if (quem.length < GRUPO_MIN || t.completa) this.diz(k, quem.length > 1 ? "Seu grupo está na fila das masmorras." : "Você está na fila das masmorras.");
        return;
      }
      case "fila.sai": return this.fila.de(id) ? this.fila.sai(id, `${eu.f.nome} tirou o grupo da fila.`) : undefined;
      case "fila.responde": return this.fila.responde(id, !!p.sim);
      case "masmorra.sai": return this.naEspecial(id) ? void this.deixaEspecial?.(id) : "Você não está numa masmorra de grupo.";
      // ---- arena
      case "arena.ve": return void this.avisa(id, { t: "arena", a: this.arena.vista(id, this.agora) });
      case "arena.entra": {
        const outro = p.dupla ? g?.membros.filter((k) => k !== id) ?? [] : [];
        if (p.dupla && outro.length !== 1) return "Pra entrar em dupla, o grupo tem que ter só vocês dois.";
        for (const k of [id, ...outro]) { const por = this.podeArena(k); if (por) return k === id ? por : `${this.nome(k)} não pode entrar agora.`; }
        return this.arena.entra(id, [id, ...outro], p.modo, this.agora);
      }
      case "arena.sai": return this.arena.sai(id, `${eu.f.nome} tirou vocês da fila da arena.`);
      case "arena.responde": { const por = p.sim && this.podeArena(id); return por ? por : this.arena.responde(id, !!p.sim, this.agora); }
      case "arena.desiste": return void this.deixaEspecial?.(id);
      case "arena.compra": { const r = this.arena.compra(id, String(p.id)); if (!r) this.avisa(id, { t: "toque", som: "moeda" }), this.avisa(id, { t: "arena", a: this.arena.vista(id, this.agora) }); return r; }
      // ---- amigos
      case "amigo.pede": {
        const o = this.alvo(id, p.nome);
        if (typeof o === "string") return o;
        if (eu.amigos.has(o.f.id)) return `${o.f.nome} já é seu amigo.`;
        if (eu.amigos.size >= AMIGOS_MAX) return "Sua lista de amigos está cheia.";
        return this.convida("amigo", id, o.f.id, `${eu.f.nome} quer ser seu amigo.`);
      }
      case "amigo.tira": return void (eu.amigos.delete(p.id), this.contas.get(p.id)?.amigos.delete(id));
      case "amigo.nota": return void (eu.amigos.has(p.id) && eu.amigos.set(p.id, limpa(p.nota, 40)));
      case "ignora": {
        const o = this.acha(limpa(p.nome, 20));
        if (!o || o === eu) return "Não há ninguém com esse nome.";
        if (!p.sim) return void eu.ignora.delete(o.f.id);
        if (eu.ignora.size >= IGNORA_MAX) return "Sua lista de ignorados está cheia.";
        eu.ignora.add(o.f.id), eu.amigos.delete(o.f.id), o.amigos.delete(id);
        this.convites = this.convites.filter((q) => !(q.de === o.f.id && q.para === id));
        return void this.diz(id, `Você não ouve mais ${o.f.nome}.`);
      }
      // ---- guilda
      case "guilda.cria": {
        const nome = limpa(p.nome, 24), sigla = limpa(p.sigla, 4).toUpperCase();
        if (gu) return "Você já tem uma guilda.";
        if (eu.f.nv < GUILDA_NV) return `Só a partir do nível ${GUILDA_NV}.`;
        if (!/^[\p{L}][\p{L}' ]{2,23}$/u.test(nome)) return "O nome da guilda tem de 3 a 24 letras.";
        if (!/^[\p{L}\d]{2,4}$/u.test(sigla)) return "A sigla tem de 2 a 4 letras.";
        if (!brasaoVale(p.brasao)) return "Esse brasão não existe.";
        for (const q of this.guildas.values()) if (mesmo(q.nome, nome) || q.sigla === sigla) return "Já existe uma guilda com esse nome ou essa sigla.";
        if (!eu.bolsa || eu.bolsa.d.gold < GUILDA_OURO) return "Ouro insuficiente.";
        eu.bolsa.d.gold -= GUILDA_OURO, this.avisa(id, { t: "bolsa" });
        const q: Guilda = { id: "g" + this.seq++, nome, sigla, brasao: { ...p.brasao }, recado: "", xp: 0, membros: [{ id, cargo: "mestre", doou: 0, entrou: this.agora, pct: 0 }], livro: [] };
        this.guildas.set(q.id, q), (eu.guilda = q.id), this.anota(q, `${eu.f.nome} fundou a guilda.`);
        return void this.diz(id, `${nome} está fundada. Agora falta gente.`);
      }
      case "guilda.convida": {
        if (!gu || !meu) return "Você não tem guilda.";
        if (!pode(meu.cargo, "convida")) return "Seu cargo não convida.";
        const o = this.alvo(id, p.nome);
        if (typeof o === "string") return o;
        if (o.guilda) return `${o.f.nome} já tem guilda.`;
        { const l = this.ladoDaGuilda(gu); if (l && o.f.fac && o.f.fac !== l) return `${o.f.nome} é de ${LADOS[o.f.fac].nome}, e a guilda é de ${LADOS[l].nome}.`; }
        if (gu.membros.length >= vagasGuilda(nivelGuilda(gu.xp)[0])) return "Não há vaga. A guilda ganha vagas quando sobe de nível.";
        return this.convida("guilda", id, o.f.id, `${eu.f.nome} chama você pra guilda ${gu.nome}.`, gu.id);
      }
      case "guilda.sai": {
        if (!gu || !meu) return "Você não tem guilda.";
        if (meu.cargo === "mestre" && gu.membros.length > 1) return "Passe o cargo de Mestre antes de sair.";
        return void this.saiGuilda(gu, id, `${eu.f.nome} saiu da guilda.`);
      }
      case "guilda.dissolve": {
        if (!gu || meu?.cargo !== "mestre") return "Só o Mestre dissolve a guilda.";
        for (const m of [...gu.membros]) this.diz(m.id, `A guilda ${gu.nome} foi dissolvida.`), this.contas.get(m.id) && (this.contas.get(m.id)!.guilda = null);
        return void this.guildas.delete(gu.id);
      }
      case "guilda.expulsa": {
        const o = gu?.membros.find((m) => m.id === p.id);
        if (!gu || !meu || !o || !pode(meu.cargo, "expulsa") || !acima(meu.cargo, o.cargo)) return "Seu cargo não tira essa pessoa.";
        this.diz(o.id, `Você foi tirado da guilda ${gu.nome}.`);
        return void this.saiGuilda(gu, o.id, `${eu.f.nome} tirou ${this.nome(o.id)} da guilda.`);
      }
      case "guilda.cargo": {
        const o = gu?.membros.find((m) => m.id === p.id);
        if (!gu || !meu || !o || o === meu || !CARGO[p.cargo] || !pode(meu.cargo, "cargo") || !acima(meu.cargo, o.cargo)) return "Seu cargo não muda esse.";
        if (p.cargo === "mestre") {
          if (meu.cargo !== "mestre") return "Só o Mestre passa o cargo.";
          meu.cargo = "oficial", o.cargo = "mestre";
          return void this.anota(gu, `${this.nome(o.id)} é Mestre da guilda.`, true);
        }
        if (!acima(meu.cargo, p.cargo)) return "Você só dá cargo abaixo do seu.";
        o.cargo = p.cargo;
        return void this.anota(gu, `${this.nome(o.id)} agora é ${CARGO[p.cargo]}.`, true);
      }
      case "guilda.recado": return !gu || !meu || !pode(meu.cargo, "recado") ? "Seu cargo não muda o recado." : void ((gu.recado = limpa(p.texto, 160)), this.anota(gu, `${eu.f.nome} mudou o recado.`));
      case "guilda.brasao": return !gu || !meu || !pode(meu.cargo, "brasao") ? "Só o Mestre muda o brasão." : !brasaoVale(p.brasao) ? "Esse brasão não existe." : void ((gu.brasao = { ...p.brasao }), this.anota(gu, `${eu.f.nome} mudou o brasão.`));
      case "guilda.doa": return meu ? void (meu.pct = Math.max(0, Math.min(DOA_MAX, Math.round(Number(p.pct) || 0)))) : "Você não tem guilda.";
      // ---- duelo: aqui só o convite; quem confere e começa a luta é o mundo (servidor/luta.ts)
      case "faccao.ve": return void this.avisa(id, { t: "guerra", g: this.guerra.vista(id, this.agora, this.cofreLeilao) });
      case "faccao.jura": return this.jura(id, eu, p.lado) ?? void this.avisa(id, { t: "guerra", g: this.guerra.vista(id, this.agora, this.cofreLeilao) });
      case "faccao.soldo": {
        const n = this.guerra.soldo.get(id) ?? 0;
        if (!n || !eu.bolsa) return "Não há soldo esperando.";
        this.guerra.soldo.delete(id), (eu.bolsa.d.gold += n);
        this.avisa(id, { t: "bolsa" }), this.avisa(id, { t: "toque", som: "moeda" }), this.diz(id, `Soldo recebido: ${n.toLocaleString("pt-BR")} de ouro.`);
        return void this.avisa(id, { t: "guerra", g: this.guerra.vista(id, this.agora, this.cofreLeilao) });
      }
      case "duelo.pede": {
        const o = this.contas.get(p.id), r = o && this.alvo(id, o.f.nome);
        if (!o || typeof r === "string") return (r as string) ?? "Essa pessoa saiu.";
        const nao = this.duelo ? this.duelo(id, p.id, false) : "Duelo só no mundo online.";
        return nao || this.convida("duelo", id, p.id, `${eu.f.nome} (nível ${eu.f.nv}) chama você pra um duelo. Ninguém morre nem perde nada.`);
      }
      case "duelo.desiste": return void this.desiste?.(id);
      // ---- troca
      case "troca.pede": {
        const o = this.contas.get(p.id), r = o && this.alvo(id, o.f.nome);
        if (!o || typeof r === "string") return (r as string) ?? "Essa pessoa saiu.";
        if (!this.perto(id, p.id, LONGE_TROCA)) return "Chegue mais perto pra trocar.";
        if (this.trocaDe(id) || this.trocaDe(p.id)) return "Um de vocês já está trocando.";
        if (this.bancas.has(id)) return "Feche a barraca antes.";
        return this.convida("troca", id, p.id, `${eu.f.nome} quer trocar com você.`);
      }
      case "troca.poe": case "troca.tira": case "troca.ouro": case "troca.trava": case "troca.confirma": case "troca.cancela": return this.naTroca(id, eu, p);
      // ---- barraca
      case "barraca.abre": {
        if (this.bancas.has(id)) return "Sua barraca já está aberta.";
        if (this.trocaDe(id)) return "Termine a troca antes.";
        if (!eu.f.cidade) return "Barraca só se abre na cidade.";
        if (!eu.bolsa || eu.bolsa.d.gold < BANCA_TAXA) return `Abrir a barraca custa ${BANCA_TAXA} de ouro.`;
        const l: Banca["itens"] = [];
        for (const q of p.itens.slice(0, BANCA_VAGAS)) {
          const it = eu.bolsa.d.inv.find((e) => e.item.uid === q.uid)?.item, preco = Math.floor(Number(q.preco));
          if (!it || l.some((k) => k.item.uid === q.uid)) return "Um dos itens não está mais na mochila.";
          if (!(preco >= 1 && preco <= 2e9)) return `Ponha um preço em ${ITEM_TPL[it.tpl].name}.`;
          l.push({ item: it, preco });
        }
        if (!l.length) return "Ponha alguma coisa pra vender.";
        eu.bolsa.d.gold -= BANCA_TAXA, this.avisa(id, { t: "bolsa" });
        // a mercadoria sai da mochila e vai pro balcão: ninguém vende o que já gastou
        for (const q of l) eu.bolsa.d.inv = this.sem(eu.bolsa.d.inv, q.item.uid);
        this.bancas.set(id, { dono: id, nome: limpa(p.nome, 28) || `Barraca de ${eu.f.nome}`, itens: l, vendeu: 0, livro: [] });
        return;
      }
      case "barraca.fecha": return this.fechaBanca(id);
      case "barraca.compra": return this.compra(id, eu, p.dono, p.uid, Math.floor(Number(p.qtd)));
      case "leilao.ve": case "leilao.poe": case "leilao.compra": case "leilao.tira": case "leilao.saca": return this.noLeilao(id, eu, p);
      case "sorteio": {
        const s = this.sorteios.find((q) => q.id === p.id && q.entre.includes(id));
        if (s && !s.votos[id]) s.votos[id] = p.quer ? "quer" : "passa";
        return;
      }
      case "fala": return this.fala(id, eu, p);
    }
  }
  // a outra pessoa: existe, está aqui e aceita ouvir você
  private alvo(id: string, nome: string): Conta | string {
    const o = this.acha(limpa(nome, 20));
    if (!o) return "Não há ninguém com esse nome.";
    if (o.f.id === id) return "Esse é você.";
    if (!o.f.online) return `${o.f.nome} não está no mundo agora.`;
    if (this.contas.get(id)!.ignora.has(o.f.id)) return `Você está ignorando ${o.f.nome}.`;
    if (o.ignora.has(id)) return `${o.f.nome} não está recebendo convites.`; // não conta que é com você
    return o;
  }
  private convida(tipo: Convite["tipo"], de: string, para: string, texto: string, guilda?: string): string | void {
    if (this.convites.some((q) => q.tipo === tipo && q.de === de && q.para === para)) return "O convite já está com essa pessoa.";
    if (this.convites.filter((q) => q.de === de).length >= 8) return "Espere responderem os outros convites.";
    const total = tipo === "amigo" ? 86400 : CONVITE_S;
    this.convites.push({ id: this.seq++, tipo, de, para, nome: this.nome(de), texto, total, ate: this.agora + total * 1000, guilda });
    this.avisa(para, { t: "toque", som: "convite" });
    this.diz(de, tipo === "pedido" ? "Pedido enviado ao líder." : `Convite enviado a ${this.nome(para)}.`);
  }
  private responde(id: string, n: number, sim: boolean): string | void {
    const q = this.convites.find((k) => k.id === n && k.para === id);
    if (!q) return "Esse convite já venceu.";
    this.convites = this.convites.filter((k) => k !== q);
    if (!sim) return void this.diz(q.de, `${this.nome(id)} recusou.`);
    const de = this.contas.get(q.de), eu = this.contas.get(id)!;
    if (!de?.f.online && q.tipo !== "amigo") return "Quem convidou já saiu.";
    if (q.tipo === "amigo") {
      if (!de) return;
      if (eu.amigos.size >= AMIGOS_MAX || de.amigos.size >= AMIGOS_MAX) return "Uma das listas de amigos está cheia.";
      eu.amigos.set(q.de, ""), de.amigos.set(id, "");
      return void (this.diz(id, `${de.f.nome} é seu amigo.`), this.diz(q.de, `${eu.f.nome} é seu amigo.`));
    }
    if (q.tipo === "grupo") return this.junta(q.de, id);
    if (q.tipo === "pedido") {
      const g = this.grupoDe(id);
      if (g && g.lider !== id) return "Só o líder aceita.";
      return this.junta(id, q.de);
    }
    if (q.tipo === "guilda") {
      const gu = this.guildas.get(q.guilda!);
      if (!gu || eu.guilda) return gu ? "Você já tem guilda." : "Essa guilda não existe mais.";
      if (gu.membros.length >= vagasGuilda(nivelGuilda(gu.xp)[0])) return "A guilda encheu.";
      const l = this.ladoDaGuilda(gu), meu = eu.f.fac;
      if (l && meu && l !== meu) return `A guilda é de ${LADOS[l].nome}, e você é de ${LADOS[meu].nome}.`;
      gu.membros.push({ id, cargo: "recruta", doou: 0, entrou: this.agora, pct: 0 }), (eu.guilda = gu.id);
      this.avisa(id, { t: "toque", som: "entrou" });
      return void this.anota(gu, `${eu.f.nome} entrou na guilda.`, true);
    }
    if (q.tipo === "duelo") return this.duelo?.(q.de, id, true) || undefined;
    if (this.trocaDe(id) || this.trocaDe(q.de)) return "Um de vocês já está trocando.";
    if (!this.perto(id, q.de, LONGE_TROCA)) return "Vocês estão longe um do outro.";
    if (this.bancas.has(id)) return "Feche a barraca antes.";
    const lado = (): Lado => ({ ouro: 0, itens: [], travou: false, confirmou: false });
    this.trocas.push({ id: this.seq++, a: q.de, b: id, lados: { [q.de]: lado(), [id]: lado() }, mexeu: this.agora });
  }

  // ------------------------------------------------------------------ grupo
  grupoDe(id: string) { return [...this.grupos.values()].find((g) => g.membros.includes(id)); }
  private junta(lider: string, novo: string): string | void {
    if (this.grupoDe(novo)) return `${this.nome(novo)} já está num grupo.`;
    let g = this.grupoDe(lider);
    if (g && g.membros.length >= GRUPO_MAX) return "O grupo está cheio.";
    for (const k of g?.membros ?? [lider]) { const r = this.rixa(k, novo); if (r) return r; }
    if (!g) (g = { id: this.seq++, lider, membros: [lider], saque: "dado", vez: 0, modo: "normal" }), this.grupos.set(g.id, g);
    g.membros.push(novo);
    // a vaga que ele veio preencher sai do quadro; quadro cheio, anúncio fora
    const a = this.anuncios.find((q) => q.dono === g.lider);
    if (a) (a.quer[this.f(novo)!.papel] = Math.max(0, a.quer[this.f(novo)!.papel] - 1)), (g.membros.length >= GRUPO_MAX || !(a.quer.tanque + a.quer.suporte + a.quer.atacante)) && (this.anuncios = this.anuncios.filter((q) => q !== a));
    this.anuncios = this.anuncios.filter((q) => q.dono !== novo);
    for (const m of g.membros) this.avisa(m, { t: "toque", som: "entrou" });
    this.noGrupo(g, `${this.nome(novo)} entrou no grupo.`);
  }
  private saiGrupo(id: string) {
    const g = this.grupoDe(id);
    if (!g) return;
    this.fila.sai(id, "O grupo mudou e saiu da fila das masmorras.");
    this.noGrupo(g, `${this.nome(id)} saiu do grupo.`);
    g.membros = g.membros.filter((m) => m !== id);
    this.anuncios = this.anuncios.filter((q) => q.dono !== id);
    for (const s of this.sorteios) if (s.entre.includes(id) && !s.votos[id] && !g.membros.length) s.votos[id] = "passa";
    if (g.membros.length < 2) {
      for (const m of g.membros) this.diz(m, "O grupo se desfez.");
      return void this.grupos.delete(g.id);
    }
    if (g.modo === "grupo" && g.membros.length < GRUPO_MIN) (g.modo = "normal"), this.noGrupo(g, "Pouca gente pra masmorra de grupo: voltou pra normal.");
    if (g.lider === id) (g.lider = g.membros[0]), this.noGrupo(g, `${this.nome(g.lider)} agora lidera o grupo.`);
  }
  private noGrupo(g: Grupo, texto: string) { for (const m of g.membros) this.avisa(m, { t: "texto", canal: "grupo", texto }); }
  // caça em grupo: o que cada um leva de um monstro. Só conta quem está perto e perto do nível dele. O que sai da guilda já vai descontado
  reparte(quem: string, xp: number, nvBicho: number): { id: string; xp: number; guilda: number }[] {
    const g = this.grupoDe(quem), perto = (g?.membros ?? [quem]).filter((m) => m === quem || this.perto(quem, m, LONGE_XP)), l = perto.filter((m) => m === quem || participa(this.f(m)!.nv, nvBicho));
    return l.map((id) => {
      const c = this.contas.get(id)!, gu = c.guilda ? this.guildas.get(c.guilda) : undefined, m = gu?.membros.find((q) => q.id === id);
      let n = xp * parteXp(l.length) * xpPorNivel(this.f(id)!.nv, nvBicho);
      n *= 1 + this.guerra.bonus(c.f.fac, c.f.mapa);
      if (gu && l.some((k) => k !== id && this.contas.get(k)!.guilda === gu.id)) n *= 1 + bonusGuilda(nivelGuilda(gu.xp)[0]);
      n = Math.max(1, Math.round(n));
      const doa = m?.pct ? Math.floor((n * m.pct) / 100) : 0;
      if (gu && m && doa) this.doou(gu, m, doa);
      return { id, xp: n - doa, guilda: doa };
    });
  }
  private doou(gu: Guilda, m: Membro, n: number) {
    const antes = nivelGuilda(gu.xp)[0];
    gu.xp += n, m.doou += n;
    this.muda();
    const nv = nivelGuilda(gu.xp)[0];
    if (nv > antes) this.anota(gu, `A guilda chegou ao nível ${nv}: agora são ${vagasGuilda(nv)} vagas.`, true);
  }
  // de quem é o corpo que caiu: null = de qualquer um do grupo
  vez(quem: string): string | null {
    const g = this.grupoDe(quem);
    if (!g || g.saque === "livre") return g ? null : quem;
    const l = g.membros.filter((m) => m === quem || this.perto(quem, m, LONGE_XP));
    return l[g.vez++ % l.length];
  }
  // peça rara: quem quer, quer; quem não quer, passa. O dado decide
  sorteia(quem: string, item: ItemInstance): boolean {
    const g = this.grupoDe(quem);
    if (!g || g.saque !== "dado") return false;
    const entre = g.membros.filter((m) => m === quem || this.perto(quem, m, LONGE_XP));
    return this.sorteiaEntre(entre, item);
  }
  // só joga o dado quem pode usar a peça; os outros nem recebem a pergunta. Se ela não serve pra ninguém dali, todos podem (é pra vender)
  sorteiaEntre(entre: string[], item: ItemInstance): boolean {
    entre = entre.filter((m) => this.contas.has(m));
    if (entre.length < 2) return false;
    const t = ITEM_TPL[item.tpl], serve = entre.filter((m) => !t.classes || t.classes.includes(this.f(m)!.cls)), pode = serve.length ? serve : entre;
    this.sorteios.push({ id: this.seq++, item, ate: this.agora + SORTEIO_S * 1000, total: SORTEIO_S, votos: Object.fromEntries(entre.filter((m) => !pode.includes(m)).map((m) => [m, "passa" as const])), entre });
    for (const m of entre) pode.includes(m) ? this.avisa(m, { t: "toque", som: "dado" }) : this.avisa(m, { t: "texto", canal: "sistema", texto: `${t.name} foi pro dado, mas a sua classe não usa.` });
    this.muda();
    return true;
  }
  saqueDe(quem: string) { return this.grupoDe(quem)?.saque ?? null; }
  // o servidor vai fechar: dado que ainda rola é decidido agora, com quem já escolheu. Troca e barraca se desfazem quando cada um sai
  encerra() { for (const s of [...this.sorteios]) this.resolve(s); }
  private resolve(s: Sorteio) {
    this.sorteios = this.sorteios.filter((q) => q !== s);
    const nome = ITEM_TPL[s.item.tpl].name, todos = (texto: string) => { for (const m of s.entre) this.avisa(m, { t: "texto", canal: "sistema", texto }); };
    const quer = s.entre.filter((m) => s.votos[m] === "quer" && this.f(m)?.online), l = quer.map((id) => ({ id, n: 1 + Math.floor(this.dado() * 100), d: this.dado() })).sort((a, b) => b.n - a.n || b.d - a.d);
    if (l.length) todos(`${nome}: ${l.map((q) => `${this.nome(q.id)} tirou ${q.n}`).join(", ")}.`);
    // mochila cheia: passa pro seguinte, e ninguém perde a peça calado. Se ninguém quis, vai pra quem tiver espaço, na ordem
    for (const q of l.length ? l : s.entre.map((id) => ({ id }))) {
      const b = this.contas.get(q.id)?.bolsa;
      if (!b) continue;
      if (this.poe(b, [s.item])) { this.avisa(q.id, { t: "bolsa" }), todos(l.length ? `${this.nome(q.id)} ficou com ${nome}.` : `Ninguém quis ${nome}. Ficou com ${this.nome(q.id)}.`); break; }
      this.erro(q.id, "Mochila cheia: a peça passou pro próximo.");
    }
    this.muda();
  }

  // ------------------------------------------------------------------ guilda
  private anota(gu: Guilda, texto: string, conta = false) {
    gu.livro.unshift({ q: this.agora, texto }), (gu.livro.length = Math.min(gu.livro.length, 40));
    if (conta) for (const m of gu.membros) this.avisa(m.id, { t: "texto", canal: "guilda", texto });
  }
  private saiGuilda(gu: Guilda, id: string, texto: string) {
    gu.membros = gu.membros.filter((m) => m.id !== id);
    const c = this.contas.get(id);
    if (c) c.guilda = null;
    if (!gu.membros.length) return void this.guildas.delete(gu.id);
    this.anota(gu, texto, true);
  }
  guildaDe(id: string) { const g = this.contas.get(id)?.guilda; return g ? this.guildas.get(g) : undefined; }

  // ------------------------------------------------------------------ troca
  trocando(id: string) { return !!this.trocaDe(id); }
  private trocaDe(id: string) { return this.trocas.find((t) => t.a === id || t.b === id); }
  private cancelaTroca(id: string, porque?: string) {
    const t = this.trocaDe(id);
    if (!t) return;
    this.trocas = this.trocas.filter((q) => q !== t);
    for (const k of [t.a, t.b]) this.diz(k, porque ?? (k === id ? "Troca cancelada." : `${this.nome(id)} cancelou a troca.`));
    this.muda();
  }
  private naTroca(id: string, eu: Conta, p: Pedido): string | void {
    const t = this.trocaDe(id);
    if (!t || !eu.bolsa) return "Você não está trocando.";
    const o = t.a === id ? t.b : t.a, meu = t.lados[id], dele = t.lados[o], inv = eu.bolsa.d.inv;
    if (p.t === "troca.cancela") return this.cancelaTroca(id);
    if (p.t === "troca.trava") {
      if (this.agora - t.mexeu < TROCA_PAUSA * 1000) return "A troca acabou de mudar. Confira de novo.";
      return void (meu.travou = true);
    }
    if (p.t === "troca.confirma") {
      if (!meu.travou || !dele.travou) return "Os dois precisam travar primeiro.";
      meu.confirmou = true;
      return dele.confirmou ? this.fecha(t) : undefined;
    }
    // qualquer mudança destrava os dois: ninguém troca a peça na última hora
    if (p.t === "troca.ouro") {
      const n = Math.max(0, Math.floor(Number(p.n) || 0));
      if (n > eu.bolsa.d.gold) return "Você não tem tanto ouro.";
      meu.ouro = n;
    } else if (p.t === "troca.poe") {
      const it = inv.find((e) => e.item.uid === p.uid)?.item;
      if (!it) return "Isso não está na sua mochila.";
      if (meu.itens.some((q) => q.uid === p.uid)) return;
      if (meu.itens.length >= TROCA_VAGAS) return "Não cabe mais nada na mesa.";
      meu.itens.push({ ...it, qty: Math.max(1, Math.min(it.qty, Math.floor(p.qtd ?? it.qty))) });
    } else if (p.t === "troca.tira") meu.itens = meu.itens.filter((q) => q.uid !== p.uid);
    t.mexeu = this.agora;
    for (const l of [meu, dele]) l.travou = l.confirmou = false;
  }
  private fecha(t: Troca): string | void {
    const [A, B] = [t.a, t.b].map((k) => ({ id: k, b: this.contas.get(k)!.bolsa!, l: t.lados[k] }));
    this.trocas = this.trocas.filter((q) => q !== t);
    // confere de novo, com o que cada um tem AGORA, e monta as duas mochilas antes de mexer em qualquer uma
    const falha = (texto: string) => { for (const k of [A.id, B.id]) this.erro(k, texto); };
    for (const s of [A, B]) if (s.b.d.gold < s.l.ouro || s.l.itens.some((q) => !this.tem(s.b, q))) return falha("Alguma coisa da mesa não está mais com o dono. Nada mudou.");
    const nova = (s: typeof A, o: typeof A) => { let inv = s.b.d.inv.map((e) => ({ ...e, item: { ...e.item } })); for (const q of s.l.itens) inv = this.tira(inv, q.uid, q.qty); for (const q of o.l.itens) if (addItem(inv, { ...q, uid: s.b.uid() }) > 0) return null; return inv; };
    const na = nova(A, B), nb = nova(B, A);
    if (!na || !nb) return falha(`Não cabe na mochila de ${this.nome(na ? B.id : A.id)}. Nada mudou.`);
    A.b.d.inv = na, B.b.d.inv = nb;
    A.b.d.gold += B.l.ouro - A.l.ouro, B.b.d.gold += A.l.ouro - B.l.ouro;
    for (const k of [A.id, B.id]) this.avisa(k, { t: "bolsa" }), this.avisa(k, { t: "toque", som: "moeda" }), this.diz(k, "Troca feita.");
  }
  private tem(b: Bolsa, q: ItemInstance) { const it = b.d.inv.find((e) => e.item.uid === q.uid)?.item; return !!it && it.tpl === q.tpl && it.qty >= q.qty; }
  private sem(inv: InvEntry[], uid: string) { return inv.filter((e) => e.item.uid !== uid); }
  private tira(inv: InvEntry[], uid: string, n: number) { return inv.flatMap((e) => (e.item.uid !== uid ? [e] : e.item.qty > n ? [{ ...e, item: { ...e.item, qty: e.item.qty - n } }] : [])); }
  // tudo ou nada
  private poe(b: Bolsa, l: ItemInstance[]) {
    const inv = b.d.inv.map((e) => ({ ...e, item: { ...e.item } }));
    for (const q of l) if (addItem(inv, { ...q, uid: b.uid() }, INV_W, INV_H) > 0) return false;
    b.d.inv = inv;
    return true;
  }

  // ------------------------------------------------------------------ barraca
  private compra(id: string, eu: Conta, dono: string, uid: string, qtd: number): string | void {
    const b = this.bancas.get(dono), v = this.contas.get(dono), i = b?.itens.findIndex((q) => q.item.uid === uid) ?? -1;
    if (!b || !v?.bolsa || i < 0) return "Isso já foi vendido.";
    if (dono === id) return "Essa barraca é sua.";
    if (!this.perto(id, dono, LONGE_TROCA)) return "Chegue mais perto da barraca.";
    const q = b.itens[i];
    if (!(qtd >= 1) || qtd > q.item.qty) return "Não tem tudo isso.";
    const total = q.preco * qtd;
    if (!eu.bolsa || eu.bolsa.d.gold < total) return "Ouro insuficiente.";
    if (!this.poe(eu.bolsa, [{ ...q.item, qty: qtd }])) return "Mochila cheia.";
    const fica = Math.max(1, Math.round(total * (1 - BANCA_IMPOSTO)));
    eu.bolsa.d.gold -= total, v.bolsa.d.gold += fica, (b.vendeu += fica);
    if (qtd === q.item.qty) b.itens.splice(i, 1);
    else q.item = { ...q.item, qty: q.item.qty - qtd };
    const nome = ITEM_TPL[q.item.tpl].name + (qtd > 1 ? ` ×${qtd}` : "");
    b.livro.unshift(`${eu.f.nome} levou ${nome} por ${total.toLocaleString("pt-BR")}`);
    for (const k of [id, dono]) this.avisa(k, { t: "bolsa" }), this.avisa(k, { t: "toque", som: "moeda" });
    this.diz(id, `Comprou ${nome} de ${v.f.nome}.`), this.diz(dono, `${eu.f.nome} comprou ${nome}. Entraram ${fica.toLocaleString("pt-BR")} de ouro.`);
    if (!b.itens.length) this.diz(dono, "Vendeu tudo. A barraca fechou."), this.fechaBanca(dono);
  }
  // o que sobrou volta pra mochila. Não coube tudo, ela continua aberta com o resto; saindo do mundo, volta de qualquer jeito
  private fechaBanca(id: string, jeito = false): string | void {
    const b = this.bancas.get(id), c = this.contas.get(id);
    if (!b) return;
    if (c?.bolsa) b.itens = b.itens.filter((q) => !this.poe(c.bolsa!, [q.item]));
    if (b.itens.length && !jeito) return this.avisa(id, { t: "bolsa" }), "Mochila cheia: abra espaço pra recolher o resto.";
    if (c?.bolsa) for (const q of b.itens) c.bolsa.d.inv = [...c.bolsa.d.inv, { item: q.item, x: 0, y: INV_H - 1 }];
    this.bancas.delete(id);
    this.avisa(id, { t: "bolsa" }), this.avisa(id, { t: "toque", som: "fecha" });
    this.muda();
  }

  // ------------------------------------------------------------------ leilão
  // A coisa sai de quem vende na hora, e daí em diante é daqui: ninguém gasta nem perde o que anunciou, mesmo fora do jogo. O ouro da venda, o que não
  // vendeu e o que foi retirado esperam na gaveta de cada um, sem prazo.
  private nomeLote(q: Pick<Lote, "item" | "rec" | "qtd">) { return `${q.item ? ITEM_TPL[q.item.tpl].name + (q.item.refine ? ` +${q.item.refine}` : "") : RECURSO[q.rec!]?.nome ?? "Recurso"}${q.qtd > 1 ? ` ×${q.qtd}` : ""}`; }
  private gaveta(id: string): Gaveta { let g = this.gavetas.get(id); if (!g) this.gavetas.set(id, (g = { ouro: 0, itens: [], rec: {}, livro: [] })); return g; }
  private cheia(id: string) { const g = this.gavetas.get(id); return !!g && (g.ouro > 0 || g.itens.length > 0 || Object.keys(g.rec).length > 0); }
  temNoLeilao(id: string) { return this.cheia(id) || this.lotes.some((q) => q.dono === id); }
  private naGaveta(id: string, q: Pick<Lote, "item" | "rec" | "qtd">, conta?: string) {
    const g = this.gaveta(id);
    if (q.item) g.itens.push({ ...q.item, qty: q.qtd });
    else g.rec[q.rec!] = (g.rec[q.rec!] ?? 0) + q.qtd;
    if (conta) g.livro.unshift(conta), (g.livro.length = Math.min(12, g.livro.length));
  }
  private mostraLeilao(id: string) { this.avisa(id, { t: "leilao", p: { rev: this.leilaoRev, lotes: this.lotes, gaveta: this.gaveta(id) } }); }
  private noLeilao(id: string, eu: Conta, p: Extract<Pedido, { t: `leilao.${string}` }>): string | void {
    if (!this.leiloeiro(id)) return "Chegue mais perto do leiloeiro.";
    if (p.t === "leilao.ve") return p.rev === this.leilaoRev ? undefined : this.mostraLeilao(id);
    if (!eu.bolsa) return;
    if (this.trocaDe(id)) return "Termine a troca antes.";
    const d = eu.bolsa.d, inteiro = (v: unknown, a: number, b: number) => typeof v === "number" && Number.isInteger(v) && v >= a && v <= b, fim = (texto: string, som = true) => { this.leilaoRev++, this.avisa(id, { t: "bolsa" }), som && this.avisa(id, { t: "toque", som: "moeda" }), this.diz(id, texto), this.mostraLeilao(id); };
    if (p.t === "leilao.poe") {
      if (!inteiro(p.preco, 1, LEILAO.preco) || !inteiro(p.qtd, 1, 999) || p.preco * p.qtd > LEILAO.preco) return "Ponha quantidade e preço.";
      if (this.lotes.filter((q) => q.dono === id).length >= LEILAO.porPessoa) return `Você já tem ${LEILAO.porPessoa} anúncios. Tire um antes.`;
      if (this.lotes.length >= LEILAO.total) return "O leilão está lotado agora. Tente mais tarde.";
      const taxa = taxaLeilao(p.preco, p.qtd), lote: Lote = { id: this.seq++, dono: id, nome: eu.f.nome, cls: eu.f.cls, nv: eu.f.nv, qtd: p.qtd, preco: p.preco };
      if (d.gold < taxa) return `Anunciar isto custa ${taxa.toLocaleString("pt-BR")} de ouro.`;
      if (p.uid) {
        const it = d.inv.find((e) => e.item.uid === p.uid)?.item;
        if (!it || it.qty < p.qtd) return "Isso não está mais na sua mochila.";
        lote.item = { ...structuredClone(it), qty: 1 }, (d.inv = this.tira(d.inv, it.uid, p.qtd));
      } else if (p.rec && Object.prototype.hasOwnProperty.call(RECURSO, p.rec)) {
        if ((d.rec?.[p.rec] ?? 0) < p.qtd) return "Você não tem tudo isso.";
        lote.rec = p.rec; if (!(d.rec![p.rec] -= p.qtd)) delete d.rec![p.rec];
      } else return "Escolha o que vender.";
      d.gold -= taxa, (this.cofreLeilao += taxa), this.lotes.push(lote);
      return fim(`${this.nomeLote(lote)} está no leilão.`);
    }
    if (p.t === "leilao.compra") {
      const q = this.lotes.find((k) => k.id === p.id);
      if (!q) return this.mostraLeilao(id), "Isso já foi vendido.";
      if (q.dono === id) return "Esse anúncio é seu.";
      if (q.preco !== p.preco || !inteiro(p.qtd, 1, q.qtd)) return this.mostraLeilao(id), "Não tem mais tudo isso.";
      const total = q.preco * p.qtd, leva = { ...q, qtd: p.qtd };
      if (d.gold < total) return "Ouro insuficiente.";
      if (q.item) { if (!this.poe(eu.bolsa, [{ ...structuredClone(q.item), qty: p.qtd }])) return "Mochila cheia."; }
      else { const s = (d.rec ??= {}); if ((s[q.rec!] ?? 0) + p.qtd > SACO_MAX) return "O seu saco não aguenta mais disso."; s[q.rec!] = (s[q.rec!] ?? 0) + p.qtd; }
      d.gold -= total;
      if (!(q.qtd -= p.qtd)) this.lotes = this.lotes.filter((k) => k !== q);
      const g = this.gaveta(q.dono), fica = liquido(total);
      (this.cofreLeilao += total - fica), (g.ouro += fica), g.livro.unshift(`${this.nomeLote(leva)}: vendeu por ${total.toLocaleString("pt-BR")}, ficam ${fica.toLocaleString("pt-BR")}.`), (g.livro.length = Math.min(12, g.livro.length));
      this.diz(q.dono, `Vendeu no leilão: ${this.nomeLote(leva)}. São ${fica.toLocaleString("pt-BR")} de ouro, esperando com o leiloeiro.`), this.avisa(q.dono, { t: "toque", som: "moeda" });
      return fim(`Comprou ${this.nomeLote(leva)} por ${total.toLocaleString("pt-BR")}.`);
    }
    if (p.t === "leilao.tira") {
      const q = this.lotes.find((k) => k.id === p.id && k.dono === id);
      if (!q) return this.mostraLeilao(id), "Esse anúncio já acabou.";
      this.lotes = this.lotes.filter((k) => k !== q), this.naGaveta(id, q);
    }
    // entrega o que couber; o resto continua guardado
    const g = this.gaveta(id), ouro = g.ouro, s = (d.rec ??= {});
    if (p.t === "leilao.saca" && !this.cheia(id)) return "Não há nada seu aqui.";
    d.gold += ouro, (g.ouro = 0), (g.itens = g.itens.filter((it) => !this.poe(eu.bolsa!, [it])));
    for (const [k, n] of Object.entries(g.rec)) { const cabe = Math.min(n, SACO_MAX - (s[k] ?? 0)); if (cabe > 0) s[k] = (s[k] ?? 0) + cabe; if (n > cabe) g.rec[k] = n - Math.max(0, cabe); else delete g.rec[k]; }
    fim(this.cheia(id) ? "Entregue o que coube. O resto espera aqui: abra espaço na mochila." : ouro ? `Recebeu ${ouro.toLocaleString("pt-BR")} de ouro.` : "Tudo de volta com você.");
  }

  // o que está no balcão continua sendo do dono: é assim que se salva o personagem de barraca aberta
  // com coisa na mesa ou no balcão, a mochila que vale é a daqui
  ocupada(id: string) { return this.bancas.has(id) || !!this.trocaDe(id); }
  comBanca(id: string, inv: InvEntry[]): InvEntry[] {
    const b = this.bancas.get(id), l = inv.map((e) => ({ ...e, item: { ...e.item } }));
    for (const q of b?.itens ?? []) if (addItem(l, { ...q.item }) > 0) l.push({ item: q.item, x: 0, y: INV_H - 1 });
    return l;
  }

  // ------------------------------------------------------------------ conversa
  // o que se mostra na conversa tem que ser seu, e vai como está agora: ninguém inventa item
  private mostra(eu: Conta, uids?: string[]): ItemInstance[] | undefined {
    const d = eu.bolsa?.d; if (!d || !uids?.length) return;
    const l = [...d.inv.map((q) => q.item), ...Object.values(d.equip ?? {}), ...(d.cofre?.inv ?? []).map((q) => q.item)], r = [...new Set(uids)].slice(0, 3).flatMap((u) => { const it = l.find((q) => q?.uid === u); return it ? [structuredClone(it)] : []; });
    return r.length ? r : undefined;
  }
  private fala(id: string, eu: Conta, p: Extract<Pedido, { t: "fala" }>): string | void {
    const itens = this.mostra(eu, p.itens), texto = limpa(p.texto, itens ? 220 : 120);
    if (!texto) return;
    eu.falas = eu.falas.filter((q) => this.agora - q < 6000);
    if (eu.falas.length >= 6) return "Calma. Espere um pouco pra falar de novo.";
    eu.falas.push(this.agora);
    let quem: string[] = [];
    if (p.canal === "sussurro") {
      const o = this.acha(limpa(p.para ?? "", 20));
      if (!o || !o.f.online) return "Essa pessoa não está no mundo agora.";
      if (o === eu) return "Falar sozinho não precisa de sussurro.";
      if (!o.ignora.has(id)) this.avisa(o.f.id, { t: "texto", canal: "sussurro", de: id, nome: eu.f.nome, texto, itens }), this.avisa(o.f.id, { t: "toque", som: "carta" });
      return void this.avisa(id, { t: "texto", canal: "sussurro", de: id, nome: eu.f.nome, texto, itens, meu: true, para: o.f.nome });
    }
    if (p.canal === "grupo") { const g = this.grupoDe(id); if (!g) return "Você não está em grupo."; quem = g.membros; }
    else if (p.canal === "guilda") { const g = this.guildaDe(id); if (!g) return "Você não tem guilda."; quem = g.membros.map((m) => m.id); }
    else if (p.canal === "faccao") { const l = eu.f.fac; if (!l) return `Você ainda não escolheu um lado. A escolha é no nível ${NV_FACCAO}.`; quem = [...this.contas].filter(([, c]) => c.f.fac === l).map(([k]) => k); }
    else if (p.canal === "comercio" || p.canal === "geral") quem = [...this.contas.keys()];
    else if (p.canal === "local") quem = [...this.contas.keys()].filter((k) => k === id || this.perto(id, k, LONGE_LOCAL));
    else return;
    for (const k of quem) { const c = this.contas.get(k); if (c?.f.online && !c.ignora.has(id)) this.avisa(k, { t: "texto", canal: p.canal, de: id, nome: eu.f.nome, texto, itens, meu: k === id }); }
  }

  // ------------------------------------------------------------------ o que cada um vê
  // voltou da queda pra dentro da cópia: entra de novo no grupo que está lá
  volta(id: string, colegas: string[]) { const o = colegas.find((k) => k !== id && this.f(k)?.online); if (o && !this.grupoDe(id)) this.junta(o, id), this.muda(); }
  private daFila(id: string): Pick<Visao, "fila" | "chamada"> {
    const t = this.fila.de(id), c = this.fila.chamada(id), tem = { tanque: 0, suporte: 0, atacante: 0 };
    if (t) for (const q of this.fila.turmas) if (q.quais.some((k) => t.quais.includes(k))) for (const k of q.ids) tem[q.papel[k]]++;
    // na chamada ninguém sabe quem são os outros: só o papel e quem já disse sim
    return { fila: t && { quais: t.quais, desde: t.desde, junto: t.ids.length, completa: t.completa, tem }, chamada: c && { n: c.n, qual: c.qual, ate: c.ate, total: CHAMA_S, respondi: c.sim.has(id), quem: c.turmas.flatMap((q) => q.ids.map((k) => ({ papel: q.papel[k], sim: c.sim.has(k) }))) } };
  }
  // todo mundo aceitou: viram um grupo só e o portal abre
  private portal(qual: string, turmas: Turma[]) {
    const e = especial(qual), ids = turmas.flatMap((t) => t.ids).filter((k) => this.f(k)?.online);
    if (!e || !ids.length) return;
    const inteiro = turmas.length === 1 && this.grupoDe(ids[0]);
    if (!inteiro) {
      const lider = turmas.slice().sort((a, b) => b.ids.length - a.ids.length)[0].ids.find((k) => this.grupoDe(k)?.lider === k) ?? ids.find((k) => this.f(k)!.papel === "tanque") ?? ids[0];
      for (const k of ids) this.saiGrupo(k);
      const n = this.seq++;
      this.grupos.set(n, { id: n, lider, membros: [lider, ...ids.filter((k) => k !== lider)], saque: "dado", vez: 0, modo: "normal" });
    }
    const nao = this.abreEspecial ? this.abreEspecial(e.nome, ids) : "Masmorra de grupo só no mundo online.";
    for (const k of ids) nao ? this.erro(k, nao) : this.diz(k, `O portal abriu: ${e.nome}.`);
    this.muda();
  }
  visao(id: string): Visao | null {
    const c = this.contas.get(id);
    if (!c) return null;
    const g = this.grupoDe(id), gu = this.guildaDe(id), t = this.trocaDe(id), [nv, tem, falta] = nivelGuilda(gu?.xp ?? 0);
    return {
      eu: c.f,
      grupo: g ? { lider: g.lider, saque: g.saque, modo: g.modo, membros: g.membros.map((m) => this.f(m)!) } : null,
      amigos: [...c.amigos].flatMap(([k, nota]) => { const f = this.f(k); return f ? [{ ...f, nota, guilda: this.guildaDe(k)?.nome ?? null }] : []; }).sort((a, b) => +b.online - +a.online || a.nome.localeCompare(b.nome)),
      ignorados: [...c.ignora].map((k) => ({ id: k, nome: this.nome(k) })),
      guilda: gu ? { ...gu, nv, falta: [tem, falta], vagas: vagasGuilda(nv), meu: gu.membros.find((m) => m.id === id)!, membros: gu.membros.map((m) => ({ ...m, f: this.f(m.id)! })).sort((a, b) => CARGOS.indexOf(a.cargo) - CARGOS.indexOf(b.cargo) || +b.f.online - +a.f.online || a.f.nome.localeCompare(b.f.nome)) } : null,
      convites: this.convites.filter((q) => q.para === id),
      anuncios: this.anuncios.filter((q) => !c.ignora.has(q.dono)).map((q) => { const f = this.f(q.dono)!; return { ...q, nome: f.nome, cls: f.cls, nv: f.nv, tem: this.grupoDe(q.dono)?.membros.length ?? 1, meu: q.dono === id }; }),
      troca: t ? { com: this.f(t.a === id ? t.b : t.a)!, meu: t.lados[id], dele: t.lados[t.a === id ? t.b : t.a], espera: Math.max(0, TROCA_PAUSA - (this.agora - t.mexeu) / 1000) } : null,
      banca: this.bancas.get(id) ?? null,
      sorteios: this.sorteios.filter((s) => s.entre.includes(id) && !s.votos[id]),
      ...this.daFila(id), dentro: this.naEspecial(id), arena: this.arena.aqui(id, this.agora),
    };
  }

  // ------------------------------------------------------------------ guardar e abrir
  guarda(): Guardado {
    return { contas: [...this.contas.values()].map((c) => ({ f: { ...c.f, equip: {} }, amigos: [...c.amigos], ignora: [...c.ignora], guilda: c.guilda })), guildas: [...this.guildas.values()], seq: this.seq, guerra: this.guerra.guarda(), arena: this.arena.guarda(), leilao: { cofre: this.cofreLeilao, lotes: this.lotes, gavetas: [...this.gavetas].filter(([k]) => this.cheia(k) || this.gavetas.get(k)!.livro.length) } };
  }
  abre(g: Guardado) {
    for (const c of g.contas) this.contas.set(c.f.id, { f: { ...c.f, online: false }, bolsa: null, amigos: new Map(c.amigos), ignora: new Set(c.ignora), guilda: c.guilda, falas: [] });
    for (const q of g.guildas) this.guildas.set(q.id, q);
    if (g.guerra) this.guerra.abre(g.guerra);
    if (g.arena) this.arena.abreDe(g.arena);
    this.seq = Math.max(this.seq, g.seq);
    if (g.leilao) (this.lotes = g.leilao.lotes.map((q) => { const { ate: _prazo, ...l } = q as Lote & { ate?: number }; return l; })) /* os de antes tinham prazo */, (this.cofreLeilao = g.leilao.cofre ?? 0), (this.gavetas = new Map(g.leilao.gavetas)), (this.seq = Math.max(this.seq, 1, ...this.lotes.map((q) => q.id + 1)));
    for (const q of this.lotes) if (q.item) trocaArma(q.item); // peça anunciada antes de as armas mudarem
    for (const g of this.gavetas.values()) for (const it of g.itens) trocaArma(it);
  }
}
