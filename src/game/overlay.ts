import { estiloIcone } from "../ui/kit";
import { ehGM } from "../sim/social/regras";
import { COR_ELEMENTO, DESENHO, type Elemento } from "../sim/data/mecanicas";
import type { Brasao } from "@/sim/social/tipos";
import { brasaoUrl } from "./brasao";
import { faccaoUrl } from "./brasao-faccao";
import { LADOS, PATENTES, REPUTACAO, type Lado } from "@/sim/faccoes";
import * as THREE from "three";
import { terrainH } from "../sim/terrain";
import { headAt } from "./stance";

interface Num {
  el: HTMLDivElement;
  pos: THREE.Vector3;
  t: number;
  dur: number;
  alive: boolean;
  dx: number;
}

export type NumKind = "normal" | "hab" | "raspa" | "dot" | "big" | "crit" | "crithab" | "miss" | "player" | "heal" | "xp" | "block" | "cry" | "ill" | "reage";

interface Tag {
  el: HTMLDivElement;
  pos: THREE.Vector3;
  shown: boolean;
}

// Textos em DOM por cima do canvas: números de dano, barras de vida com nome e nível dos
// monstros e etiquetas dos itens no chão.
// a guilda em cima da cabeça: o brasão e o nome dela, em letra e cor próprias
// a facção, acima de tudo: o brasão, o nome dela e a patente; e o nome sujo, na cor dele
export type PlacaFaccao = { lado: Lado | null; pat: number; rep: number } | null;
const chaveF = (f: PlacaFaccao) => (f ? `${f.lado}${f.pat},${f.rep}` : "");
function poeFaccao(el: HTMLElement, f: PlacaFaccao) {
  el.replaceChildren();
  if (f?.lado) {
    const im = new Image(), t = document.createElement("span"), p = document.createElement("small");
    (im.src = faccaoUrl(f.lado)), (im.alt = ""), (t.textContent = LADOS[f.lado].nome), (t.style.color = LADOS[f.lado].claro), (p.textContent = PATENTES[f.pat]?.[1] ?? ""), el.append(im, t, p);
  }
  if (f && f.rep > 0) { const r = document.createElement("strong"), q = REPUTACAO[f.rep]; (r.textContent = q.nome), (r.style.color = q.cor), el.append(r); }
}
export type PlacaGuilda = { nome: string; brasao: Brasao } | null;
const chaveG = (g: PlacaGuilda) => (g ? g.nome + brasaoUrl(g.brasao).length + Object.values(g.brasao).join() : "");
function poeGuilda(el: HTMLElement, g: PlacaGuilda) {
  if (!g) return el.replaceChildren();
  const im = new Image(), t = document.createElement("span");
  (im.src = brasaoUrl(g.brasao)), (im.alt = ""), (t.textContent = g.nome);
  el.replaceChildren(im, t);
}

// o que a classe junta na luta, mostrado no próprio personagem: uma barra (`k`, de 0 a 1) ou pontos (`n`, até 5)
export type Junto = { cls: string; cheia: boolean } & ({ k: number } | { n: number; });
// o nome, e o título de conquista na mesma linha, em dourado
const poeNome = (el: Element, nome: string, titulo: string | null) => {
  const gm = ehGM(nome); el.classList.toggle("gm", gm), (el.textContent = gm ? nome.slice(2) : nome);
  if (gm) { const s = document.createElement("kbd"); (s.className = "gm-selo"), (s.textContent = "GM"), el.prepend(s); }
  if (titulo) { const t = document.createElement("small"); (t.textContent = titulo), el.append(" ", t); } };
export class Overlay {
  root: HTMLDivElement;
  private nums: Num[] = [];
  // as letras já ficam prontas: a primeira pancada crítica não aparece na letra errada
  letras = ["40px Critico", "27px Habilidade", "italic 19px Raspao", "21px Veneno"].map((f) => void document.fonts?.load(f, "0123456789"));
  private bars = new Map<number, { el: HTMLDivElement; fill: HTMLDivElement; ghost: HTMLDivElement; lbl: HTMLDivElement; ghostFrac: number; pos: THREE.Vector3; shown: boolean }>();
  private tags = new Map<string, Tag>();
  private v = new THREE.Vector3();

  constructor(container: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "overlay";
    container.appendChild(this.root);
  }

  damage(pos: THREE.Vector3, text: string | number, kind: NumKind = "normal") {
    let n = this.nums.find((x) => !x.alive);
    if (!n) {
      const el = document.createElement("div");
      this.root.appendChild(el);
      n = { el, pos: new THREE.Vector3(), t: 0, dur: 0.8, alive: false, dx: 0 };
      this.nums.push(n);
    }
    n.alive = true;
    n.t = 0;
    n.dur = kind === "big" || kind === "crit" || kind === "crithab" || kind === "xp" || kind === "cry" || kind === "ill" ? 1.1 : 0.8;
    n.pos.copy(pos).add(new THREE.Vector3(0, 0.4, 0));
    n.dx = (Math.random() - 0.5) * (kind === "raspa" || kind === "dot" ? 64 : 30);
    n.el.textContent = typeof text === "number" ? String(Math.round(text)) : text;
    n.el.className = `dmg ${kind}`;
    n.el.style.display = "block";
  }

  bar(id: number, pos: THREE.Vector3, frac: number, visible: boolean, label?: string, labelColor?: string) {
    let b = this.bars.get(id);
    if (!b) {
      const el = document.createElement("div");
      el.className = "hpbar";
      const lbl = document.createElement("div");
      lbl.className = "mlabel";
      const ghost = document.createElement("div");
      ghost.className = "hpghost";
      const fill = document.createElement("div");
      fill.className = "hpfill";
      el.append(lbl, ghost, fill);
      this.root.appendChild(el);
      b = { el, fill, ghost, lbl, ghostFrac: 1, pos: new THREE.Vector3(), shown: true };
      this.bars.set(id, b);
    }
    if (b.shown !== visible) {
      b.el.style.display = visible ? "block" : "none";
      b.shown = visible;
    }
    if (!visible) return;
    b.ghostFrac = frac > b.ghostFrac ? frac : b.ghostFrac + (frac - b.ghostFrac) * 0.06;
    b.fill.style.width = `${frac * 100}%`;
    b.ghost.style.width = `${b.ghostFrac * 100}%`;
    if (label !== undefined && b.lbl.textContent !== label) b.lbl.textContent = label;
    if (labelColor && b.lbl.style.color !== labelColor) b.fill.style.background = b.lbl.style.color = labelColor;
    b.pos.copy(pos);
  }

  // Ladino: brechas abertas no alvo, em losangos embaixo da vida
  private br = new Map<number, HTMLDivElement>();
  // só o lugar das marcas da classe, sem barra: a vida de outro jogador já está na placa dele (`pessoa`)
  ancora(id: number, pos: THREE.Vector3, visible: boolean) { this.bar(id, pos, 1, visible), this.bars.get(id)!.el.classList.add("so-marca"); }
  brechas(id: number, n: number) {
    let e = this.br.get(id);
    if (!e && !n) return;
    const b = this.bars.get(id);
    if (!b) return;
    if (!e) (e = document.createElement("div")), (e.className = "brechas"), (e.innerHTML = "<i></i>".repeat(5)), b.el.appendChild(e), this.br.set(id, e);
    if (e.dataset.n !== String(n)) (e.dataset.n = String(n)), [...e.children].forEach((c, i) => c.classList.toggle("on", i < n)), (e.style.display = n ? "" : "none"), e.classList.toggle("cheia", n === 5);
  }

  // Mago: a marca do elemento no alvo
  private el = new Map<number, HTMLDivElement>();
  elemento(id: number, e: Elemento | null) {
    let d = this.el.get(id);
    const b = this.bars.get(id);
    if (!b || (!d && !e)) return;
    if (!d) (d = document.createElement("div")), (d.className = "marca-elem"), b.el.appendChild(d), this.el.set(id, d);
    if (d.dataset.e !== (e ?? "")) (d.dataset.e = e ?? ""), (d.style.display = e ? "" : "none"), e && ((d.style.color = COR_ELEMENTO[e]), (d.innerHTML = `<svg viewBox="0 0 24 24">${DESENHO[e]}</svg>`));
  }

  // o que as habilidades deixaram preso nele (selo, flecha, ferida, armadura furada): todo mundo vê, com o ícone de quem pôs
  private sn = new Map<number, HTMLDivElement>();
  sinais(id: number, l: { id: string; n?: number }[]) {
    let d = this.sn.get(id); const b = this.bars.get(id);
    if (!b || (!d && !l.length)) return;
    if (!d) (d = document.createElement("div")), (d.className = "presos"), b.el.appendChild(d), this.sn.set(id, d);
    const k = l.map((q) => q.id + (q.n ?? "")).join();
    if (d.dataset.k !== k) (d.dataset.k = k), (d.innerHTML = l.map((q) => `<i style="${estiloIcone("golpes", q.id)}">${q.n ? `<b>${q.n}</b>` : ""}</i>`).join(""));
  }

  removeBar(id: number) {
    this.sn.delete(id);
    this.br.delete(id);
    this.el.delete(id);
    const b = this.bars.get(id);
    if (!b) return;
    b.el.remove();
    this.bars.delete(id);
  }

  // etiqueta de texto presa a um ponto do mundo (itens no chão)
  tag(id: string, pos: THREE.Vector3, text: string, color: string, visible = true, cls = "loot-tag") {
    let t = this.tags.get(id);
    if (!t) {
      const el = document.createElement("div");
      el.className = cls;
      el.textContent = text;
      el.style.color = color;
      this.root.appendChild(el);
      t = { el, pos: new THREE.Vector3(), shown: true };
      this.tags.set(id, t);
    }
    t.pos.copy(pos);
    if (t.shown !== visible) {
      t.el.style.display = visible ? "block" : "none";
      t.shown = visible;
    }
  }

  setText(id: string, text: string, cor?: string) {
    const t = this.tags.get(id);
    if (t && t.el.textContent !== text) t.el.textContent = text;
    if (t && cor && t.el.dataset.cor !== cor) (t.el.dataset.cor = cor), (t.el.style.color = cor);
  }

  // outro jogador: nome, guilda, vida, o que ele diz e a placa da barraca
  private gente = new Map<string, { el: HTMLDivElement; pos: THREE.Vector3; chave: string; hp: HTMLElement; vis: boolean }>();
  pessoa(id: string, p: THREE.Vector3, top: number, vis: boolean, q: { nome: string; titulo: string | null; faccao: PlacaFaccao; guilda: PlacaGuilda; fala: string; banca: string; hp: number; tom: string }) {
    let g = this.gente.get(id);
    if (!g) {
      const el = document.createElement("div");
      el.innerHTML = '<p></p><b></b><h6></h6><em></em><span></span><i><u></u></i>';
      this.root.appendChild(el);
      this.gente.set(id, (g = { el, pos: new THREE.Vector3(), chave: "", hp: el.querySelector("u")!, vis: true }));
    }
    const [hy, hz] = headAt(p.z, top);
    g.pos.set(p.x, hy + p.y, hz);
    const k = [q.nome, q.titulo, chaveF(q.faccao), chaveG(q.guilda), q.fala, q.banca, q.tom].join("|");
    if (g.chave !== k) {
      const f = (s: string, t: string) => (g!.el.querySelector(":scope > " + s)!.textContent = t);
      (g.chave = k), (g.el.className = `outro-tag ${q.tom}`), f("p", q.fala), f("b", q.banca), poeNome(g.el.querySelector(":scope > span")!, q.nome, q.titulo), poeGuilda(g.el.querySelector("em")!, q.guilda), poeFaccao(g.el.querySelector("h6")!, q.faccao);
    }
    g.hp.style.width = `${q.hp * 100}%`;
    if (g.vis !== vis) (g.vis = vis), (g.el.style.display = vis ? "" : "none");
  }
  tiraPessoa(id: string) {
    this.gente.get(id)?.el.remove();
    this.gente.delete(id);
  }

  // nome, vida e mana do jogador, com a fala por cima
  private minha = "";
  private meuLado = "";
  private meuNome = "";
  private junto = "";
  private me: { el: HTMLDivElement; hp: HTMLElement; mp: HTMLElement; cl: HTMLElement; pips: HTMLElement; say: HTMLElement; name: HTMLElement; pos: THREE.Vector3 } | null = null;
  hero(p: THREE.Vector3, name: string, hp: number, mp: number, top: number, say: string, some = false, imp = false, guilda: PlacaGuilda = null, classe: Junto | null = null, titulo: string | null = null, faccao: PlacaFaccao = null) {
    if (!this.me) {
      const el = document.createElement("div");
      el.className = "me-tag";
      el.innerHTML = '<p></p><h6></h6><em></em><span></span><div class="placa"><i class="vida"><u class="h"></u></i><i class="fonte"><u class="m"></u></i><i class="classe"><u class="c"></u></i></div><div class="brechas">' + "<s></s>".repeat(5) + "</div>";
      this.root.appendChild(el);
      this.me = { el, say: el.querySelector("p")!, name: el.querySelector(":scope > span")!, hp: el.querySelector(".h")!, mp: el.querySelector(".m")!, cl: el.querySelector(".c")!, pips: el.querySelector(".brechas")!, pos: new THREE.Vector3() };
    }
    this.me.el.style.visibility = some ? "hidden" : ""; // voando, o nome não fica pra trás no chão
    const m = this.me;
    const [hy, hz] = headAt(p.z, top);
    m.pos.set(p.x, hy + p.y, hz);
    if (this.meuNome !== `${name}|${titulo}`) (this.meuNome = `${name}|${titulo}`), poeNome(m.name, name, titulo);
    if (this.meuLado !== chaveF(faccao)) (this.meuLado = chaveF(faccao)), poeFaccao(m.el.querySelector("h6")!, faccao);
    if (this.minha !== chaveG(guilda)) (this.minha = chaveG(guilda)), poeGuilda(m.el.querySelector("em")!, guilda);
    if (m.say.textContent !== say) m.say.textContent = say;
    m.hp.style.width = `${hp * 100}%`;
    m.hp.style.background = m.name.style.color = hp > 0.6 ? "#3fdc4a" : hp > 0.3 ? "#f0c832" : "#ff4a2e";
    m.mp.style.width = `${mp * 100}%`;
    m.el.classList.toggle("imp", imp);
    // a mecânica da classe, logo abaixo da vida e da mana: barra (Fúria) ou cinco losangos (o que se junta pra gastar de uma vez)
    const t = classe?.cls === "impeto" ? "" : classe && "k" in classe ? "barra" : classe ? "losangos" : "", chave = classe ? `${t}|${classe.cls}|${"n" in classe ? `${classe.n}` : ""}|${classe.cheia}|${imp}` : `|${imp}`;
    if (classe && "k" in classe) m.cl.style.width = `${Math.min(1, classe.k) * 100}%`;
    if (this.junto === chave) return;
    this.junto = chave, m.el.classList.toggle("com-barra", t === "barra"), m.el.classList.toggle("cheio", !!classe?.cheia);
    m.pips.className = `brechas${t === "losangos" ? ` de-${classe!.cls}${classe!.cheia ? " cheia" : ""}` : " fora"}`;
    if (classe && "n" in classe) [...m.pips.children].forEach((e, i) => (e.className = i < classe.n ? "on" : ""));
  }

  removeTag(id: string) {
    const t = this.tags.get(id);
    if (!t) return;
    t.el.remove();
    this.tags.delete(id);
  }

  private place(el: HTMLElement, p: THREE.Vector3, camera: THREE.Camera, w: number, h: number) {
    this.v.copy(p);
    this.v.y += terrainH(p.x, p.z); // relevo (a lógica do jogo é plana)
    this.v.project(camera);
    el.style.transform = `translate(${((this.v.x + 1) / 2) * w}px, ${((1 - this.v.y) / 2) * h}px) translate(-50%, -100%)`;
  }

  update(dt: number, camera: THREE.Camera, w: number, h: number) {
    for (const b of this.bars.values()) if (b.shown) this.place(b.el, b.pos, camera, w, h);
    if (this.me) this.place(this.me.el, this.me.pos, camera, w, h);
    for (const g of this.gente.values()) if (g.vis) this.place(g.el, g.pos, camera, w, h);
    for (const t of this.tags.values()) if (t.shown) this.place(t.el, t.pos, camera, w, h);
    for (const n of this.nums) {
      if (!n.alive) continue;
      n.t += dt;
      const f = n.t / n.dur;
      if (f >= 1) {
        n.alive = false;
        n.el.style.display = "none";
        continue;
      }
      this.v.copy(n.pos);
      this.v.y += terrainH(n.pos.x, n.pos.z);
      this.v.project(camera);
      const x = ((this.v.x + 1) / 2) * w + n.dx * f;
      const y = ((1 - this.v.y) / 2) * h - 46 * (1 - Math.pow(1 - f, 2));
      const s = f < 0.12 ? 1.6 - f * 5 : 1;
      n.el.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${s})`;
      n.el.style.opacity = String(f > 0.7 ? 1 - (f - 0.7) / 0.3 : 1);
    }
  }

  dispose() {
    this.root.remove();
  }
}
