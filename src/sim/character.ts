import { aj } from "./data/aj";
import type { Terra } from "./terreno";
import type { TonicoId } from "./data/cozinha";
import type { Postura } from "./data/mecanicas";
import type { Lado } from "./faccoes";
import { juntaMissoes, type Feitas } from "./data/people";
import type { Vault } from "./vault";
import { aparenciaVale, nomeClasse, type Aparencia } from "./data/aparencia";
import { CLASSES, POINTS_PER_LEVEL, attrCost } from "./data/classes";
import { DESPERTAR_MAX } from "./data/fabrico";
import { ITEM_TPL, slotsOf, tpl } from "./data/items";
import { SUB_NV, ehClassica, passivasDe, precoSub, subDa } from "./data/classico";
import { SKILL, SKILL_MAX, classSkills, daSub, isPath, skillVal, trainNeed, type PathId, type Skill } from "./data/skills";
import { DOM, donsDe, donsValem, pontosDom } from "./data/talentos";
import { trocaArmas } from "./troca-armas";
import { INV_H, INV_W, addItem, canPlace, consume, countItem, findSpot, removeEntry, sortInv } from "./inventory";
import { CURVA, MAX_LEVEL, acertaCurva, deathXpLossPct, forcaDoNivel, xpToNext } from "./progression";
import { CAPS, computeStats, emptyStats, nomeItem } from "./stats";
import type { ClassId, EquipSlot, Grade, InvEntry, ItemInstance, Primary, Stats } from "./types";

// Estado persistente do personagem (o que vai pro save — e, no online, pro banco de dados).
export interface CharacterData {
  version: 1;
  name: string;
  cls: ClassId;
  level: number;
  xp: number;
  curva?: number; // em que curva de XP a barra dele está (progression.ts)
  points: number; // pontos de atributo livres
  alloc: Record<Primary, number>; // pontos distribuídos pelo jogador
  gold: number;
  hp: number;
  mp: number;
  inv: InvEntry[];
  equip: Partial<Record<EquipSlot, ItemInstance>>;
  espera?: ItemInstance[]; // peça que é sua e não coube na mochila: entra quando houver lugar
  sp: number; // pontos de habilidade livres
  skills: Record<string, number>; // nível de cada habilidade aprendida
  molde?: number; // 1: já está no molde clássico (data/classico.ts)
  sub?: PathId | null; // a subclasse escolhida
  antes?: { sp: number; skills: Record<string, number>; dons?: Record<string, number>; bar: (string | null)[] }; // como estava a distribuição antes do molde: dá pra voltar
  livre?: boolean; // mundo de teste: todas as habilidades, em qualquer nível
  path: PathId | null; // só em ficha antiga: o caminho que se escolhia (juntaCaminhos)
  dons?: Record<string, number>; // passivas de caminho: o grau de cada uma (data/talentos.ts)
  train: Record<string, [number, number]>; // treino: [nível, golpes desde o último nível]
  bar: (string | null)[]; // 2 fileiras de 10 atalhos: "s:habilidade" ou "i:item"
  uidSeq: number;
  mapa?: "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo" | "altamonte" | "ferrovale" | "floresta" | "salinas" | "passo" | "garganta"; // onde estava ao sair
  reviveu?: number; // Clérigo: quando usou o Reviver pela última vez
  feitos?: { a: number; c: number; v?: number }; // v: duelos ganhos. // inimigos e chefes que ajudou a derrubar, pro ranking
  onde?: [x: number, z: number, andar: number]; // online: onde estava ao sair. Entra de novo no mesmo lugar
  lar?: string; // Pedra de Retorno marcada (data/pedras.ts); sem isto, Tresvias
  retornou?: number; // quando usou o Retorno pela última vez: sair e entrar não zera a espera
  postura?: Postura; // Guerreiro: como estava lutando (data/mecanicas.ts)
  viu?: string[]; // mapas que já visitou (a carroça só leva pra onde se conhece)
  ap?: Aparencia; // corpo, rosto e cabelo escolhidos; sem isto, a cara de sempre da classe
  cont?: Record<string, number>; // conquistas: quanto já andou em cada uma (sim/conquistas.ts)
  conq?: string[]; // conquistas de que já pegou o prêmio
  peixes?: Record<string, number>; // álbum do pescador: o maior de cada espécie, em centímetros (data/peixes.ts)
  arTits?: string[]; // títulos ganhos na arena (social/arena.ts)
  titulo?: string; // a conquista cujo título leva junto do nome
  vendidos?: { it: ItemInstance; preco: number }[]; // o que vendeu por último, do mais novo pro mais velho: dá pra recomprar pelo que recebeu (acoes.ts)
  cofre?: Vault; // armazém, só no online (fora dele é da conta deste navegador: vault.ts)
  prova?: boolean; // personagem do Campo de Prova: não vai pro save
  gm?: true; // personagem do dono, só pra testar: não entra no ranking
  peca?: "medio" | "bom" | "melhor"; // mundo de teste: que equipamento a pessoa escolheu vestir
  reforcos?: [string, number][]; // reforço comum que estava no ar quando saiu do jogo: id e segundos que faltavam
  dia?: Record<string, string>; // chefe de desafio → dia em que caiu (só volta no seguinte)
  fac?: Lado; // a facção (faccoes.ts). Desde quando, a honra e a reputação
  facEm?: number;
  honra?: number;
  rep?: number;
  fants?: string[]; // as fantasias que ganhou (data/fantasias.ts)
  fant?: string | null; // a que está vestida: esconde o equipamento
  montarias?: string[]; // as que comprou (data/montarias.ts)
  montaria?: string; // a escolhida: é ela que vem quando chama
  licoes?: string[]; // lições que já entregaram o material (acoes.ts)
  quests?: Feitas; // missões aceitas (abates contados)
  missoesV?: number; // as de masmorra já viraram uma só nesta ficha (people.ts, juntaMissoes)
  of?: Record<string, [number, number]>; // ofícios: [nível, experiência] (sim/coleta.ts)
  ferr?: Record<string, number>; // a melhor ferramenta de cada ofício, de 1 a 6: é a que se usa
  ferrX?: Record<string, number[]>; // as outras que a pessoa ainda guarda
  ferrV?: number; // 2: já está na conta de seis
  terra?: Terra; // o terreno próprio (terreno.ts)
  cozV?: number; // 1: a Cozinha já saiu da Pesca
  rec?: Record<string, number>; // Saco de Recursos
  comida?: { id: string; t: number }; // prato que ainda faz efeito, e quantos segundos faltam
  petisco?: { id: string; t: number }; // e o petisco, que soma com ele
}

// poção acompanha a força do nível de quem bebe: a barra cresceu, o gole cresce junto
export const pocaoVida = (hp: number, nivel: number): number => Math.round(hp * forcaDoNivel(nivel));
export const descDe = (t: { desc?: string; heal?: { hp?: number } }, nivel: number): string => (t.heal?.hp ? (t.desc ?? "").replace(/[\d.]+(?= de HP)/, pocaoVida(t.heal.hp, nivel).toLocaleString("pt-BR")) : t.desc ?? "");
export type CharEvent =
  | { type: "levelUp"; level: number; mais?: { vida: number; atk: number; def: number } }
  | { type: "skill"; id: string }
  | { type: "xp"; amount: number }
  | { type: "gold"; amount: number }
  | { type: "loot"; name: string; qty: number; tpl?: string; grade?: Grade }
  | { type: "invFull"; name: string }
  | { type: "msg"; text: string };

// o dia de hoje no relógio de quem joga (no online, o do servidor)
export const hoje = (d = new Date()) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
export function newCharacter(name: string, cls: ClassId, ap?: Aparencia): CharacterData {
  const c = CLASSES[cls];
  const d: CharacterData = {
    version: 1,
    name,
    cls,
    ...(ap && { ap }),
    level: 1,
    xp: 0,
    curva: CURVA,
    points: 0,
    alloc: { vit: 0, int: 0, for: 0, des: 0 },
    gold: 0,
    hp: 1,
    mp: 1,
    inv: [],
    equip: {},
    sp: 0,
    skills: {},
    path: null,
    ...(ehClassica(cls) && { molde: 1, sub: null }),
    train: {},
    bar: emptyBar(cls),
    uidSeq: 1,
    cozV: 1,
  };
  const ch = new Character(d);
  for (const id of c.start.equip) {
    const t = tpl(id);
    d.equip[t.slot!] = { uid: ch.uid(), tpl: id, qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0 };
  }
  for (const [id, n] of c.start.inv) addItem(d.inv, { uid: ch.uid(), tpl: id, qty: n });
  ch.learn();
  ch.takeEvents();
  ch.recompute();
  d.hp = ch.stats.hpMax;
  d.mp = ch.impeto ? 0 : ch.stats.mpMax;
  return d;
}

export const ROUPA: Record<ClassId, string> = { guerreiro: "armadura", paladino: "placas-sagradas", cacador: "couro-leve", barbaro: "peles", mago: "tecido-runico", clerigo: "vestes-bentas", bardo: "casaco-estrada", ladino: "couro-silencioso" };

// quanto a habilidade de longe do Bardo ganha ao sair de perto, com as maracas
const MARACAS = 1.3;
const DISPUTA_REFORCO = 6;
// até 01/01/2027 se escolhia um caminho, e cada habilidade do outro custava um ponto pra abrir, dez níveis depois. Agora os dois chegam de graça: quem pagou recebe o ponto de volta
function juntaCaminhos(d: CharacterData) {
  // classe que entrou no molde clássico: a distribuição de antes fica guardada inteira (`antes`), e os pontos voltam todos
  if (ehClassica(d.cls) && !d.molde) {
    if (d.level > 1 || Object.keys(d.skills).length) d.antes = { sp: d.sp, skills: { ...d.skills }, dons: d.dons && { ...d.dons }, bar: [...d.bar] };
    (d.molde = 1), (d.path = null), (d.sub = null), (d.sp = Math.max(0, d.level - 1)), (d.skills = {}), delete d.dons;
    return;
  }
  if (!d.path) return;
  for (const s of classSkills(d.cls)) if (isPath(s.group) && s.group !== d.path && d.skills[s.id] > 0) d.sp++;
  d.path = null;
}
export class Character {
  d: CharacterData;
  stats: Stats = emptyStats();
  inactive: EquipSlot[] = [];
  poder = ""; // arma lendária desperta por inteiro: qual (data/fabrico.ts)
  sets: Record<string, number> = {}; // peças vestidas de cada conjunto
  hpPct = 0; // vida a mais de um efeito (Pele de Urso)
  // eventos desde a última leitura (a interface mostra no registro de mensagens)
  events: CharEvent[] = [];

  constructor(d: CharacterData) {
    this.d = d;
    const era = d.molde; juntaMissoes(d), juntaCaminhos(d);
    while (d.bar.length < ATALHOS) d.bar.push(null); // ficha de quando a barra era menor
    d.quests ??= {}; // todo personagem tem o caderno de missões, no jogo de um só e no servidor
    if (ehClassica(d.cls)) this.passivas();
    if (d.molde && !era && d.antes) this.learn(), (this.events = this.events.filter((e) => e.type !== "skill")), (d.bar = d.bar.map((r) => (r?.startsWith("s:") && SKILL[r.slice(2)]?.cls && !d.skills[r.slice(2)] ? null : r)));
    this.recompute();
  }
  // as passivas da subclasse sobem sozinhas: quem manda é o nível
  private passivas() { const p = passivasDe(this.d.cls, this.d.sub, this.d.livre ? 50 : this.d.level); if (Object.keys(p).length) this.d.dons = p; else delete this.d.dons; }
  get classica() { return ehClassica(this.d.cls); }
  // escolhe ou troca a subclasse: os pontos que estavam na outra voltam. Devolve por que não deu
  poeSub(sub: PathId): string | null {
    const d = this.d;
    if (!this.classica || !subDa(d.cls, sub)) return "Isso não existe.";
    if (!d.livre && d.level < SUB_NV) return `A subclasse abre no nível ${SUB_NV}.`;
    if (d.sub === sub) return "Você já é desta subclasse.";
    const ouro = d.sub && !d.livre ? precoSub(d.level) : 0;
    if (d.gold < ouro) return `Trocar de subclasse custa ${ouro.toLocaleString("pt-BR")} de ouro.`;
    d.gold -= ouro;
    for (const s of classSkills(d.cls)) if (isPath(s.group) && s.group !== sub && d.skills[s.id]) (d.sp += d.skills[s.id] - 1), delete d.skills[s.id];
    d.sub = sub;
    d.bar = d.bar.map((r) => (r?.startsWith("s:") && SKILL[r.slice(2)]?.cls && !d.skills[r.slice(2)] ? null : r));
    this.passivas(), this.learn(), this.recompute();
    return null;
  }

  semSub() { const d = this.d; for (const s of classSkills(d.cls)) if (isPath(s.group) && d.skills[s.id]) (d.sp += d.skills[s.id] - 1), delete d.skills[s.id]; (d.sub = null), (d.bar = d.bar.map((r) => (r?.startsWith("s:") && !d.skills[r.slice(2)] ? null : r))), this.passivas(); }

  uid() {
    return "i" + this.d.uidSeq++;
  }

  get prim(): Record<Primary, number> {
    const b = CLASSES[this.d.cls].base;
    const a = this.d.alloc;
    return { vit: b.vit + a.vit, int: b.int + a.int, for: b.for + a.for, des: b.des + a.des };
  }

  patio = false; // dentro da arena: comida e petisco não contam, e o reforço conta só até +6 (pvp.ts, DISPUTA)
  private get vestido() { return this.patio ? (Object.fromEntries(Object.entries(this.d.equip).map(([k, it]) => [k, it && (it.refine ?? 0) > DISPUTA_REFORCO ? { ...it, refine: DISPUTA_REFORCO } : it])) as CharacterData["equip"]) : this.d.equip; }
  recompute() {
    // a passiva que melhora a roupa de cada classe: só conta com a peça do peito vestida
    const id = ROUPA[this.d.cls], on = !!this.d.equip.chest && this.passive(id), v = on ? skillVal(SKILL[id], this.trainLv(id)) : 0;
    const train = { weapon: this.trainLv(this.weaponTrain), armor: id === "couro-leve" || id === "casaco-estrada" || id === "couro-silencioso" || id === "tecido-runico" ? 0 : v, eva: id === "couro-leve" || id === "casaco-estrada" || id === "couro-silencioso" ? v : 0, mres: id === "tecido-runico" ? v : 0, shield: this.trainLv("escudo"), crit: this.passive("olho") ? skillVal(SKILL.olho, this.trainLv("olho")) : 0, hp: this.hpPct };
    const r = computeStats(this.d.cls, this.d.level, this.prim, this.vestido, train);
    this.stats = r.stats;
    const prato = !this.patio && this.d.comida && ITEM_TPL[this.d.comida.id]?.comida, s = this.stats;
    if (prato) {
      if (prato.hpMax) s.hpMax = Math.round(s.hpMax * (1 + prato.hpMax / 100));
      if (prato.atk) (s.atk *= 1 + prato.atk / 100), (s.matk *= 1 + prato.atk / 100);
      if (prato.def) (s.def *= 1 + prato.def / 100), (s.mres *= 1 + prato.def / 100);
      if (prato.mpRegen) s.mpRegen *= 1 + prato.mpRegen / 100;
      if (prato.hpRegen) s.hpRegen *= 1 + prato.hpRegen / 100;
      if (prato.cura) s.buffPow += prato.cura;
      if (prato.critRate) s.critRate = Math.min(Math.max(CAPS.critRate!, s.critRate), s.critRate + prato.critRate);
      if (prato.atkSpd) s.atkSpd = Math.min(Math.max(CAPS.atkSpd!, s.atkSpd), s.atkSpd + prato.atkSpd);
    }
    const pet = this.patio ? null : this.petisco;
    if (pet?.moveSpd) s.moveSpd = Math.min(Math.max(CAPS.moveSpd!, s.moveSpd), s.moveSpd + pet.moveSpd);
    if (pet?.hpRegen) s.hpRegen *= 1 + pet.hpRegen / 100;
    if (pet?.mpRegen) s.mpRegen *= 1 + pet.mpRegen / 100;
    if (pet?.def) (s.def *= 1 + pet.def / 100), (s.mres *= 1 + pet.def / 100);
    if (this.d.dons) { const vida = this.dom("couro-bicho"), crit = this.dom("ponta-aco") + this.dom("lamina-fria"); if (vida) s.hpMax = Math.round(s.hpMax * (1 + vida / 100)); s.critDmg += crit; }
    const g = this.gole; // o tônico de agora
    if (g) { const k = 1 + g.v / 100; if (g.id === "furia") (s.atk *= k), (s.matk *= k); else if (g.id === "olho") s.critRate += g.v; else if (g.id === "carrasco") s.critDmg += g.v; else if (g.id === "pressa") s.atkSpd += g.v; else if (g.id === "fura") s.pen += g.v; else if (g.id === "gigante") s.hpMax = Math.round(s.hpMax * k); else if (g.id === "espelho") s.mres *= k; }
    { const c = (q: string) => aj(`c/${this.d.cls}/${q}`), v = c("vida"), a = c("dano"); if (v !== 1) s.hpMax = Math.round(s.hpMax * v); if (a !== 1) (s.atk *= a), (s.matk *= a); s.def *= c("def"), (s.mres = Math.min(90, s.mres * c("res"))); } // o que o dono mudou no modo admin
    this.inactive = r.inactive;
    const arma = this.d.equip.weapon;
    this.poder = arma && (arma.desp ?? 0) >= DESPERTAR_MAX && !r.inactive.includes("weapon") ? arma.tpl.slice(arma.tpl.lastIndexOf("-") + 1) : "";
    this.sets = r.sets;
    this.d.hp = Math.min(this.d.hp, this.stats.hpMax);
    this.d.mp = Math.min(this.d.mp, this.stats.mpMax);
  }

  get xpNeed() {
    return xpToNext(this.d.level);
  }

  gainXp(n: number) {
    if (this.d.level >= MAX_LEVEL || n <= 0 || (this.d.livre && !this.d.prova)) return; // no mundo de teste o nível é escolhido
    this.d.xp += Math.round(n);
    this.events.push({ type: "xp", amount: Math.round(n) });
    while (this.d.level < MAX_LEVEL && this.d.xp >= this.xpNeed) {
      const era = this.stats;
      this.d.xp -= this.xpNeed;
      this.d.level++;
      this.d.points += POINTS_PER_LEVEL;
      this.d.sp++;
      if (this.classica) this.passivas();
      this.recompute();
      this.d.hp = this.stats.hpMax;
      this.ganhaMp(this.stats.mpMax);
      const s = this.stats, arma = this.magico ? "matk" : "atk"; this.events.push({ type: "levelUp", level: this.d.level, mais: { vida: s.hpMax - era.hpMax, atk: Math.round(s[arma] - era[arma]), def: Math.round(s.def - era.def) } });
      this.learn();
    }
  }

  allocate(p: Primary): boolean {
    const c = attrCost(this.prim[p]);
    if (this.d.points < c) return false;
    this.d.alloc[p]++;
    this.d.points -= c;
    this.recompute();
    return true;
  }

  // devolve um ponto do atributo (ou todos), pelo mesmo preço que custou
  devolve(p: Primary): boolean {
    if (!(this.d.alloc[p] > 0)) return false;
    this.d.alloc[p]--;
    this.d.points += attrCost(this.prim[p]);
    this.recompute();
    return true;
  }
  devolveTudo() { for (const p of ["vit", "int", "for", "des"] as Primary[]) while (this.devolve(p)); }

  // ---------------------------------------------------------------- habilidades
  skillLv(id: string) {
    return Object.prototype.hasOwnProperty.call(this.d.skills, id) ? this.d.skills[id] : 0; // "constructor" e parentes existem em todo objeto: só vale o que é dele
  }
  // teto pelo nível do personagem, pra ninguém ter um golpe no máximo cedo demais
  get skillCap() {
    return Math.min(SKILL_MAX, 1 + Math.floor(this.d.level / 2));
  }
  passive(id: string) {
    const s = SKILL[id];
    return !s.soon && !s.velha && s.cls === this.d.cls && (!!this.d.livre || this.d.level >= s.lv);
  }
  // aprende sozinho tudo que o nível já libera e põe no primeiro atalho vago
  learn() {
    for (const s of classSkills(this.d.cls)) {
      if (s.soon || s.kind === "passive" || (s.lv > this.d.level && !this.d.livre) || this.d.skills[s.id] || !daSub(s, this.d.sub)) continue;
      this.gain(s);
    }
  }
  private gain(s: Skill) {
    this.d.skills[s.id] = 1;
    const i = this.d.bar.indexOf(null), vagas = this.d.bar.slice(0, 2 * BAR).filter((q) => q === null).length; // só nas duas primeiras: a terceira e a quarta são de quem quis abrir
    // Retorno e Chamar Montaria são de todo dia: com os dois caminhos abertos, as habilidades não podem tomar o lugar deles na barra
    const guarda = ["montar", "retorno"].filter((q) => q !== s.id && !this.d.skills[q]).length;
    if (i >= 0 && i < 2 * BAR && (vagas > guarda || s.id === "montar" || s.id === "retorno") && !this.d.bar.includes("s:" + s.id)) this.d.bar[i] = "s:" + s.id;
    // as duas fileiras cheias: vai pro lado delas
    else if (!this.d.bar.includes("s:" + s.id)) { const j = [0, 1].flatMap((f) => [10, 11, 12, 13, 14].map((c) => lugarDe(f, c))).find((q) => !this.d.bar[q]); if (j !== undefined) this.d.bar[j] = "s:" + s.id; }
    this.events.push({ type: "skill", id: s.id });
  }
  // gasta 1 ponto e sobe a habilidade. Devolve por que não deu. As dos dois caminhos chegam sozinhas, nos mesmos níveis (dono, 01/01/2027)
  canRaise(id: string): string | null {
    const s = Object.prototype.hasOwnProperty.call(SKILL, id) ? SKILL[id] : null, n = this.skillLv(id);
    if (!s) return "Isso não existe.";
    if (s.fixed) return "Esta não tem níveis.";
    if (s.kind === "passive") return "Sobe sozinha, com o uso.";
    if (s.soon) return "Ainda não dá pra usar.";
    if (n >= SKILL_MAX) return "No máximo.";
    if (!n) {
      return !daSub(s, this.d.sub) ? "É da outra subclasse." : `Chega no nível ${s.lv}.`;
    } else if (n >= this.skillCap) return `Pode subir de novo no seu nível ${n * 2}.`;
    return this.d.sp > 0 ? null : "Sem pontos de habilidade.";
  }
  raise(id: string): boolean {
    if (this.canRaise(id)) return false;
    this.d.sp--;
    this.d.skills[id]++;
    return true;
  }
  // tira 1 nível da habilidade e devolve o ponto. No nível 1 não desce: ela veio de graça
  podeDescer(id: string) {
    const s = Object.prototype.hasOwnProperty.call(SKILL, id) ? SKILL[id] : null, n = this.skillLv(id);
    return !!s && s.kind !== "passive" && n > 1;
  }
  desce(id: string): boolean {
    if (!this.podeDescer(id)) return false;
    this.d.sp++;
    this.d.skills[id]--;
    return true;
  }
  // devolve todos os pontos. Treino, atributos e o que está nos atalhos ficam (o que se perdeu sai deles)
  refazHabilidades() {
    const d = this.d;
    (d.sp = d.level - 1), (d.skills = {}), delete d.dons;
    if (this.classica) this.passivas();
    this.learn(), this.events.splice(0, this.events.length, ...this.events.filter((e) => e.type !== "skill")); // já conhecia: não anuncia tudo outra vez
    d.bar = d.bar.map((r) => (r?.startsWith("s:") && !d.skills[r.slice(2)] ? null : r));
    this.recompute();
  }
  setBar(i: number, ref: string | null) {
    if (ref) this.d.bar = this.d.bar.map((q) => (q === ref ? null : q)); // cada coisa num atalho só
    this.d.bar[i] = ref;
  }
  swapBar(a: number, b: number) {
    [this.d.bar[a], this.d.bar[b]] = [this.d.bar[b], this.d.bar[a]];
  }

  // ---------------------------------------------------------------- treino
  // a arma na mão (sem arma: os números da arma inicial da classe)
  get arm() {
    const w = this.d.equip.weapon, c = CLASSES[this.d.cls];
    return (w && tpl(w.tpl).arm) ?? { train: c.train, time: c.attackTime, range: c.range };
  }
  // bate com o ataque mágico? A classe manda, menos com arma de ataque físico (as maracas do Bardo)
  get magico() { return !!CLASSES[this.d.cls].magic && !(this.arm as { fisico?: boolean }).fisico; }
  // a mesma habilidade com a arma que está na mão. MARACAS: o que o Bardo joga longe sai de perto, e sai mais forte por isso (o ataque já é o físico)
  comArma(s: Skill): Skill {
    let q = s.cls === "bardo" && this.arm.train === "maracas" && s.kind === "bolt" && s.power ? { ...s, range: 2, power: s.power * MARACAS, desc: s.desc.replace(/,? ?a até \d+ quadrados/, ", de perto") } : s;
    if (this.d.dons && q.cls === this.d.cls) for (const id of Object.keys(this.d.dons)) { const d = DOM[id], v = d?.mod && this.dom(id), m = v && d.mod!(q, v); if (m) q = { ...q, ...m }; }
    return q;
  }
  // ---------------------------------------------------------------- passivas de caminho
  get armaTipo() { const w = this.d.equip.weapon; return w ? w.tpl.slice(0, w.tpl.indexOf("-")) : ""; }
  // o número da passiva no grau que se tem; 0 = não tem (ou é Maestria de outra arma)
  dom(id: string): number {
    const n = this.d.dons && Object.prototype.hasOwnProperty.call(this.d.dons, id) ? this.d.dons[id] : 0, d = n ? DOM[id] : undefined;
    return !d || (d.armas && !d.armas.includes(this.armaTipo)) ? 0 : d.val[Math.min(n, d.val.length) - 1];
  }
  get donsLivres() { return this.classica ? 0 : pontosDom(this.d.level) - Object.values(this.d.dons ?? {}).reduce((a, b) => a + b, 0); }
  // troca a distribuição inteira de uma vez: a janela monta, mostra, e só manda quando a pessoa confirma
  poeDons(r: Record<string, number>): string | null {
    if (this.classica) return "As passivas da subclasse sobem sozinhas, com o nível.";
    const por = donsValem(r, this.d.cls, this.d.level);
    if (por) return por;
    this.d.dons = Object.fromEntries(donsDe(this.d.cls).filter((d) => r[d.id]).map((d) => [d.id, r[d.id]]));
    if (!Object.keys(this.d.dons).length) delete this.d.dons;
    this.recompute();
    return null;
  }
  get weaponTrain() {
    return this.arm.train;
  }
  trainLv(id: string) {
    return this.d.train[id]?.[0] ?? 1;
  }
  // conta um golpe (`vale`: por quantos ele conta); devolve o nível novo quando sobe
  addTrain(id: string, cap: number, vale = 1): number {
    const t = (this.d.train[id] ??= [1, 0]);
    if (t[0] >= cap || (t[1] += vale) < trainNeed(t[0])) return 0;
    t[0]++;
    t[1] = 0;
    this.recompute();
    return t[0];
  }

  addGold(n: number) {
    this.d.gold += n;
    this.events.push({ type: "gold", amount: n });
  }

  // tenta guardar um item; devolve o que sobrou (0 = tudo coube)
  pickUp(it: ItemInstance): number {
    const t = tpl(it.tpl);
    const before = it.qty;
    const left = addItem(this.d.inv, it);
    const got = before - left;
    if (got > 0) this.events.push({ type: "loot", name: nomeItem(it), qty: got, tpl: it.tpl, grade: it.grade });
    if (left > 0) this.events.push({ type: "invFull", name: t.name });
    return left;
  }

  // um item da mochila ou do corpo
  find(uid: string): ItemInstance | null {
    return this.d.inv.find((e) => e.item.uid === uid)?.item ?? Object.values(this.d.equip).find((i) => i?.uid === uid) ?? null;
  }
  consume(tplId: string, n: number) {
    return consume(this.d.inv, tplId, n);
  }
  sortBag() {
    sortInv(this.d.inv);
  }
  // equipa um item da mochila; o que estava no espaço volta pra mochila (no mesmo lugar, se der)
  equip(uid: string, to?: EquipSlot): { ok: boolean; reason?: string } {
    const entry = this.d.inv.find((e) => e.item.uid === uid);
    if (!entry) return { ok: false };
    const t = tpl(entry.item.tpl);
    if (!t.slot) return { ok: false, reason: "Esse item não é equipável." };
    if (t.classes && !t.classes.includes(this.d.cls)) return { ok: false, reason: `Só ${t.classes.map((c) => nomeClasse(c, this.d.ap)).join(" e ")} pode usar.` };
    if (t.level > this.d.level) return { ok: false, reason: `Precisa do nível ${t.level}.` };
    const prim = this.prim;
    for (const [k, v] of Object.entries(t.req ?? {}) as [Primary, number][]) {
      if (prim[k] < v) return { ok: false, reason: "Atributos insuficientes pra usar esse item." };
    }
    // anel, brinco e bracelete: no espaço pedido, no primeiro vago ou no lugar do primeiro
    const opts = slotsOf(t.slot), slot = to && opts.includes(to) ? to : opts.find((k) => !this.d.equip[k]) ?? opts[0];
    const old = this.d.equip[slot];
    removeEntry(this.d.inv, uid);
    if (old) {
      // tenta pôr o antigo no lugar do novo; senão, em qualquer espaço
      if (canPlace(this.d.inv, old, entry.x, entry.y)) this.d.inv.push({ item: old, x: entry.x, y: entry.y });
      else {
        const spot = findSpot(this.d.inv, old);
        if (!spot) {
          this.d.inv.push(entry);
          return { ok: false, reason: "Sem espaço na mochila pra trocar." };
        }
        this.d.inv.push({ item: old, x: spot[0], y: spot[1] });
      }
    }
    this.d.equip[slot] = entry.item;
    this.recompute();
    return { ok: true };
  }

  unequip(slot: EquipSlot): { ok: boolean; reason?: string } {
    const it = this.d.equip[slot];
    if (!it) return { ok: false };
    if (slot === "weapon") return { ok: false, reason: "Não dá pra ficar sem arma." };
    const spot = findSpot(this.d.inv, it);
    if (!spot) return { ok: false, reason: "Mochila cheia." };
    this.d.inv.push({ item: it, x: spot[0], y: spot[1] });
    delete this.d.equip[slot];
    this.recompute();
    return { ok: true };
  }

  moveItem(uid: string, x: number, y: number): boolean {
    const e = this.d.inv.find((q) => q.item.uid === uid);
    if (!e || x < 0 || y < 0 || x >= INV_W || y >= INV_H) return false;
    const o = this.d.inv.find((q) => q !== e && q.x === x && q.y === y);
    if (o) {
      // em cima de outro item: junta pilhas iguais; senão, os dois trocam de lugar
      const max = tpl(o.item.tpl).stack;
      if (max && o.item.tpl === e.item.tpl) {
        const n = Math.min(max - o.item.qty, e.item.qty);
        o.item.qty += n;
        if ((e.item.qty -= n) <= 0) this.d.inv.splice(this.d.inv.indexOf(e), 1);
        return true;
      }
      o.x = e.x;
      o.y = e.y;
    }
    e.x = x;
    e.y = y;
    return true;
  }

  dropItem(uid: string): ItemInstance | null {
    return removeEntry(this.d.inv, uid)?.item ?? null;
  }

  count(tplId: string) {
    return countItem(this.d.inv, tplId);
  }

  // usa uma poção; devolve false se não tem ou se não precisa
  // come: o prato novo toma o lugar do antigo, e o petisco, o do petisco
  come(tplId: string): boolean {
    if (!(ITEM_TPL[tplId]?.comida ?? ITEM_TPL[tplId]?.petisco) || !consume(this.d.inv, tplId, 1)) return false;
    return this.serve(tplId), true;
  }
  serve(tplId: string) {
    const t = ITEM_TPL[tplId];
    if (t.petisco) this.d.petisco = { id: tplId, t: t.petisco.dur };
    else if (t.comida) this.d.comida = { id: tplId, t: t.comida.dur };
    this.recompute();
  }
  get petisco() { return this.d.petisco ? ITEM_TPL[this.d.petisco.id]?.petisco : undefined; }
  // quanto do dano a comida segura (0 a 1)
  get casca() { return (this.d.comida ? ITEM_TPL[this.d.comida.id]?.comida?.menos ?? 0 : 0) / 100; }
  gole: { id: TonicoId; v: number } | null = null; // tônico que mexe nos atributos, enquanto dura
  // o tempo do prato e do petisco passa; devolve o que acabou agora
  digere(dt: number): string[] {
    const foi: string[] = [];
    for (const k of ["comida", "petisco"] as const) { const c = this.d[k]; if (c && (c.t -= dt) <= 0) foi.push(c.id), delete this.d[k]; }
    if (foi.length) this.recompute();
    return foi;
  }
  usePotion(tplId: string): boolean {
    const t = tpl(tplId);
    if (!t.heal) return false;
    const needHp = (t.heal.hp ?? 0) > 0 && this.d.hp < this.stats.hpMax;
    const needMp = !this.impeto && (t.heal.mp ?? 0) > 0 && this.d.mp < this.stats.mpMax;
    if (!needHp && !needMp) return false;
    if (!consume(this.d.inv, tplId, 1)) return false;
    this.d.hp = Math.min(this.stats.hpMax, this.d.hp + pocaoVida(t.heal.hp ?? 0, this.d.level));
    this.ganhaMp(t.heal.mp ?? 0);
    return true;
  }

  // o Guerreiro não tem mana: a barra dele é o Ímpeto, e só enche batendo (mecanica.ts)
  get impeto() { return this.d.cls === "guerreiro"; }
  ganhaMp(n: number) { if (!this.impeto) this.d.mp = Math.min(this.stats.mpMax, this.d.mp + n); }
  spendMp(n: number): boolean {
    if (this.d.mp < n) return false;
    this.d.mp -= n;
    return true;
  }

  // regeneração por segundo (em luta, um quarto da vida e metade da mana)
  regen(dt: number, inCombat: boolean) {
    this.d.hp = Math.min(this.stats.hpMax, this.d.hp + this.stats.hpRegen * (inCombat ? 0.25 : 1) * dt);
    this.ganhaMp(this.stats.mpRegen * (inCombat ? 0.5 : 1) * dt);
  }

  takeDamage(n: number): boolean {
    this.d.hp = Math.max(0, this.d.hp - n);
    return this.d.hp <= 0;
  }

  // morte: perde 2% a 5% do XP do nível (nunca cai de nível) e renasce com metade do HP
  die(): number {
    const loss = this.d.level >= MAX_LEVEL ? 0 : Math.min(this.d.xp, Math.round((this.xpNeed * deathXpLossPct(this.d.level)) / 100));
    this.d.xp -= loss;
    return loss;
  }

  revive() {
    this.d.hp = Math.round(this.stats.hpMax * 0.5);
    this.d.mp = this.impeto ? 0 : Math.round(this.stats.mpMax * 0.5);
  }

  takeEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }
}

// atalhos: quatro fileiras de dez e, do lado de cada uma, até mais dez. O lugar 0 a 39 é o de sempre; do 40 em diante é o lado (40 a 49 do lado da primeira fileira, 50 a 59 da segunda…)
export const BAR = 10, FILEIRAS = 4, ATALHOS = BAR * FILEIRAS * 2;
export const lugarDe = (fileira: number, coluna: number) => (coluna < BAR ? fileira * BAR + coluna : (FILEIRAS + fileira) * BAR + coluna - BAR);
const emptyBar = (cls: ClassId): (string | null)[] => {
  const b: (string | null)[] = Array(ATALHOS).fill(null);
  (cls === "guerreiro" ? ["pocao-vida-p", "pocao-vida-m"] : ["pocao-vida-p", "pocao-mana-p", "pocao-vida-m", "pocao-mana-m"]).forEach((id, i) => (b[4 + i] = "i:" + id));
  return b;
};

// Ladino salvo quando existia a Dança das Facas: o Leque tomou o lugar dela no caminho, e a Adaga Arremessada o do Leque entre as básicas.
// O nível de cada uma vai junto, e o atalho também
function facas({ skills: s, bar }: CharacterData) {
  if (!s["danca-facas"] && !(s["leque-facas"] && !s.adaga)) return;
  const [dança, leque] = [s["danca-facas"], s["leque-facas"]], troca = (de: string, pra: string | null) => bar.forEach((q, i) => q === "s:" + de && (bar[i] = pra && "s:" + pra));
  delete s["danca-facas"], delete s["leque-facas"];
  if (leque) s.adaga = leque;
  if (dança) s["leque-facas"] = dança;
  troca("leque-facas", "adaga"), troca("danca-facas", "leque-facas");
}
// personagem salvo antes das regras novas: ganha pontos, treino e atalhos de acordo com o nível
function upgrade(d: CharacterData): CharacterData {
  if (d.skills) {
    acertaCurva(d), facas(d);
    new Character(d).learn(); // habilidade que entrou no jogo depois do último save
    return d;
  }
  const old = 40 * Math.pow(d.level, 2.2) + 60 * d.level;
  if (d.level < MAX_LEVEL) d.xp = Math.round(Math.min(0.99, d.xp / old) * xpToNext(d.level));
  d.curva = CURVA;
  Object.assign(d, { sp: d.level - 1, skills: {}, path: null, train: {}, bar: emptyBar(d.cls) });
  const ch = new Character(d);
  for (const id of [ch.weaponTrain, ...(d.cls === "paladino" ? ["escudo"] : [])]) d.train[id] = [Math.min(40, 1 + (d.level - 1) * 2), 0];
  if (d.train.escudo) d.train.escudo[0] = Math.ceil(d.train.escudo[0] / 2);
  ch.learn();
  ch.recompute();
  // alguma peça deixou de valer com os requisitos novos: devolve os pontos e cumpre o que ela pede
  if (ch.inactive.length) {
    d.alloc = { vit: 0, int: 0, for: 0, des: 0 };
    d.points = POINTS_PER_LEVEL * (d.level - 1);
    for (const it of Object.values(d.equip)) for (const [k, v] of Object.entries(tpl(it.tpl).req ?? {}) as [Primary, number][]) while (ch.prim[k] < v && ch.allocate(k));
    ch.recompute();
  }
  return d;
}

// ------------------------------------------------------------------ save no navegador
const SAVE_KEY = "valdera-classico:personagem:v1";
export function loadCharacter(): CharacterData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as CharacterData;
    if (d.version !== 1 || !CLASSES[d.cls]) return null;
    if (d.ap && !aparenciaVale(d.ap)) delete d.ap;
    trocaArmas(d, () => "i" + d.uidSeq++); // antes de descartar: arma que mudou de nome não pode sumir
    // descarta itens de modelos que não existem mais
    d.inv = d.inv.filter((e) => {
      try {
        tpl(e.item.tpl);
        return true;
      } catch {
        return false;
      }
    });
    return upgrade(d);
  } catch {
    return null;
  }
}
export function saveCharacter(d: CharacterData) {
  if (d.prova) return;
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(d));
  } catch {
    /* sem storage: segue sem salvar */
  }
}
export function deleteCharacter() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    /* ignora */
  }
}
