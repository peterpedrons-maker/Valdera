import { CLASSES, POINTS_PER_LEVEL, PRIMARY_CAP } from "./data/classes";
import { tpl } from "./data/items";
import { INV_H, INV_W, addItem, canPlace, consume, countItem, findSpot, removeEntry } from "./inventory";
import { MAX_LEVEL, deathXpLossPct, xpToNext } from "./progression";
import { computeStats, emptyStats } from "./stats";
import type { ClassId, EquipSlot, InvEntry, ItemInstance, Primary, Stats } from "./types";

// Estado persistente do personagem (o que vai pro save — e, no online, pro banco de dados).
export interface CharacterData {
  version: 1;
  name: string;
  cls: ClassId;
  level: number;
  xp: number;
  points: number; // pontos de atributo livres
  alloc: Record<Primary, number>; // pontos distribuídos pelo jogador
  gold: number;
  hp: number;
  mp: number;
  inv: InvEntry[];
  equip: Partial<Record<EquipSlot, ItemInstance>>;
  hotbar: (string | null)[]; // atalhos 1–4 (ids de modelo de poção)
  uidSeq: number;
  quests?: Record<string, { n: number; done: boolean }>; // missões aceitas (abates contados)
}

export type CharEvent =
  | { type: "levelUp"; level: number }
  | { type: "xp"; amount: number }
  | { type: "gold"; amount: number }
  | { type: "loot"; name: string; qty: number }
  | { type: "invFull"; name: string }
  | { type: "msg"; text: string };

export function newCharacter(name: string, cls: ClassId): CharacterData {
  const c = CLASSES[cls];
  const d: CharacterData = {
    version: 1,
    name,
    cls,
    level: 1,
    xp: 0,
    points: 0,
    alloc: { vit: 0, int: 0, for: 0, des: 0 },
    gold: 0,
    hp: 1,
    mp: 1,
    inv: [],
    equip: {},
    hotbar: ["pocao-vida-p", "pocao-mana-p", null, null],
    uidSeq: 1,
  };
  const ch = new Character(d);
  for (const id of c.start.equip) {
    const t = tpl(id);
    d.equip[t.slot!] = { uid: ch.uid(), tpl: id, qty: 1, grade: "comum", mods: [], sockets: 0, refine: 0 };
  }
  for (const [id, n] of c.start.inv) addItem(d.inv, { uid: ch.uid(), tpl: id, qty: n });
  ch.recompute();
  d.hp = ch.stats.hpMax;
  d.mp = ch.stats.mpMax;
  return d;
}

export class Character {
  d: CharacterData;
  stats: Stats = emptyStats();
  inactive: EquipSlot[] = [];
  // eventos desde a última leitura (a interface mostra no registro de mensagens)
  events: CharEvent[] = [];

  constructor(d: CharacterData) {
    this.d = d;
    this.recompute();
  }

  uid() {
    return "i" + this.d.uidSeq++;
  }

  get prim(): Record<Primary, number> {
    const b = CLASSES[this.d.cls].base;
    const a = this.d.alloc;
    return { vit: b.vit + a.vit, int: b.int + a.int, for: b.for + a.for, des: b.des + a.des };
  }

  recompute() {
    const r = computeStats(this.d.cls, this.d.level, this.prim, this.d.equip);
    this.stats = r.stats;
    this.inactive = r.inactive;
    this.d.hp = Math.min(this.d.hp, this.stats.hpMax);
    this.d.mp = Math.min(this.d.mp, this.stats.mpMax);
  }

  get xpNeed() {
    return xpToNext(this.d.level);
  }

  gainXp(n: number) {
    if (this.d.level >= MAX_LEVEL || n <= 0) return;
    this.d.xp += Math.round(n);
    this.events.push({ type: "xp", amount: Math.round(n) });
    while (this.d.level < MAX_LEVEL && this.d.xp >= this.xpNeed) {
      this.d.xp -= this.xpNeed;
      this.d.level++;
      this.d.points += POINTS_PER_LEVEL;
      this.recompute();
      this.d.hp = this.stats.hpMax;
      this.d.mp = this.stats.mpMax;
      this.events.push({ type: "levelUp", level: this.d.level });
    }
  }

  allocate(p: Primary, n = 1): boolean {
    n = Math.min(n, this.d.points, PRIMARY_CAP - this.d.alloc[p]);
    if (n <= 0) return false;
    this.d.alloc[p] += n;
    this.d.points -= n;
    this.recompute();
    return true;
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
    if (got > 0) this.events.push({ type: "loot", name: t.name, qty: got });
    if (left > 0) this.events.push({ type: "invFull", name: t.name });
    return left;
  }

  // equipa um item da mochila; o que estava no espaço volta pra mochila (no mesmo lugar, se der)
  equip(uid: string): { ok: boolean; reason?: string } {
    const entry = this.d.inv.find((e) => e.item.uid === uid);
    if (!entry) return { ok: false };
    const t = tpl(entry.item.tpl);
    if (!t.slot) return { ok: false, reason: "Esse item não é equipável." };
    if (t.classes && !t.classes.includes(this.d.cls)) return { ok: false, reason: `Só ${t.classes.map((c) => CLASSES[c].name).join(" e ")} pode usar.` };
    if (t.level > this.d.level) return { ok: false, reason: `Precisa do nível ${t.level}.` };
    const prim = this.prim;
    for (const [k, v] of Object.entries(t.req ?? {}) as [Primary, number][]) {
      if (prim[k] < v) return { ok: false, reason: "Atributos insuficientes pra usar esse item." };
    }
    const old = this.d.equip[t.slot];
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
    this.d.equip[t.slot] = entry.item;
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
  usePotion(tplId: string): boolean {
    const t = tpl(tplId);
    if (!t.heal) return false;
    const needHp = (t.heal.hp ?? 0) > 0 && this.d.hp < this.stats.hpMax;
    const needMp = (t.heal.mp ?? 0) > 0 && this.d.mp < this.stats.mpMax;
    if (!needHp && !needMp) return false;
    if (!consume(this.d.inv, tplId, 1)) return false;
    this.d.hp = Math.min(this.stats.hpMax, this.d.hp + (t.heal.hp ?? 0));
    this.d.mp = Math.min(this.stats.mpMax, this.d.mp + (t.heal.mp ?? 0));
    return true;
  }

  spendMp(n: number): boolean {
    if (this.d.mp < n) return false;
    this.d.mp -= n;
    return true;
  }

  // regeneração por segundo (fora de combate é 4× maior)
  regen(dt: number, inCombat: boolean) {
    const k = inCombat ? 0.25 : 1;
    this.d.hp = Math.min(this.stats.hpMax, this.d.hp + this.stats.hpRegen * k * dt);
    this.d.mp = Math.min(this.stats.mpMax, this.d.mp + this.stats.mpRegen * k * dt);
  }

  takeDamage(n: number): boolean {
    this.d.hp = Math.max(0, this.d.hp - n);
    return this.d.hp <= 0;
  }

  // morte: perde 2% a 5% do XP do nível (nunca cai de nível) e renasce com metade do HP
  die(): number {
    const loss = Math.min(this.d.xp, Math.round((this.xpNeed * deathXpLossPct(this.d.level)) / 100));
    this.d.xp -= loss;
    return loss;
  }

  revive() {
    this.d.hp = Math.round(this.stats.hpMax * 0.5);
    this.d.mp = Math.round(this.stats.mpMax * 0.5);
  }

  takeEvents() {
    const e = this.events;
    this.events = [];
    return e;
  }
}

// ------------------------------------------------------------------ save no navegador
const SAVE_KEY = "valdera-classico:personagem:v1";
export function loadCharacter(): CharacterData | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw) as CharacterData;
    if (d.version !== 1 || !CLASSES[d.cls]) return null;
    // descarta itens de modelos que não existem mais
    d.inv = d.inv.filter((e) => {
      try {
        tpl(e.item.tpl);
        return true;
      } catch {
        return false;
      }
    });
    return d;
  } catch {
    return null;
  }
}
export function saveCharacter(d: CharacterData) {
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
