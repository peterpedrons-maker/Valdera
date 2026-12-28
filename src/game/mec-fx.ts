import * as THREE from "three";
import type { MecDef } from "../sim/data/mec-chefes";
import type { Move } from "../sim/data/monsters";
import { GOLPE, JANELA, mira } from "../sim/mec-acao";
import type { MecViva } from "../sim/mec-chefe";
import { disco, type Forma } from "../sim/formas";
import { Area } from "./avisos";
import type { GolpesFx } from "./golpes-fx";
import type { VFX } from "./vfx";

// O que se vê de uma mecânica de chefe (sim/mec-chefe.ts). Duas cores e nada mais: VERMELHO é saia, AZUL é entre.
// Tudo o que está no chão nasce da conta da regra: o desenho nunca diz uma coisa e a regra outra.
const { sin, cos, PI, max, min, abs, atan2, random: rnd } = Math;
type P3 = THREE.Vector3;
const SALA = 13; // até onde a onda do vermelho corre
const TUDO = 26; // o vermelho cobre TODO o chão que o golpe pega: canto limpo que machuca é mentira
// quando a sala explode, explode com a cara do dono
const ESTOURO: Record<string, string> = {
  "rei-sepulto": "sobe:mao", brandao: "terra", honorio: "chama", nalva: "tiro terra", arslan: "terra", olegario: "terra serragem", leocadia: "vento", casal: "terra", cevado: "raio onda", tomas: "terra",
  rangel: "terra", boldo: "terra", tiburcio: "corte terra", quadrado: "terra vento", "boca-larga": "onda", pavio: "fogo terra", balbina: "fogo terra", varro: "fogo terra",
  "dois-turnos": "uivo terra", fornalho: "fogo brasas", "mil-rebites": "terra garras", "dona-cinza": "fogo brasas",
  trinco: "corte", sarnai: "fio", gaspar: "fio terra", capataz: "terra", celestino: "uivo", rendeira: "terra", anselma: "uivo terra", "cala-bico": "garras", "lobo-alfa": "garras", uivo: "garras",
};
// tipos que remontam o chão a cada rodada; os outros só mudam o que já está lá
const REFAZ = new Set(["abrigo", "isca"]);
const AZUL = "#5ad8ff";
interface Peca { m: THREE.Mesh; x: number; z: number; y: number; s: number; some: number }
export class MecFx {
  private v: MecViva | null = null;
  private vez = 0;
  private sala: Area | null = null; // o vermelho
  private bons: (Area | null)[] = []; // os azuis
  private pecas: (Peca | null)[] = [];
  private nums: (THREE.Sprite | null)[] = [];
  private elos: THREE.Mesh[] = [];
  private linhas: THREE.Mesh[] = []; // corta: os fios
  private bolha: THREE.Mesh | null = null;
  private sinal: THREE.Sprite | null = null; // quieto: o olho ou o ouvido dele, em cima da cabeça
  private quarto = 4; // escudo: a cada quarto que cai, ele trinca
  private t = 0;
  private chama = 0;
  constructor(private cena: THREE.Scene, private vfx: VFX, private golpes: GolpesFx) {}

  limpa() {
    this.sala?.tira(), (this.sala = null);
    for (const a of this.bons) a?.tira();
    for (const p of this.pecas) p && this.cena.remove(p.m);
    for (const n of this.nums) n && (this.cena.remove(n), n.material.map?.dispose(), n.material.dispose());
    for (const m of this.elos) this.cena.remove(m);
    if (this.bolha) this.cena.remove(this.bolha), this.bolha.geometry.dispose(), (this.bolha.material as THREE.Material).dispose(), (this.bolha = null);
    if (this.sinal) this.cena.remove(this.sinal), this.sinal.material.map?.dispose(), this.sinal.material.dispose(), (this.sinal = null);
    for (const l of this.linhas) this.cena.remove(l), l.geometry.dispose(), (l.material as THREE.Material).dispose();
    (this.linhas = []), (this.bons = []), (this.pecas = []), (this.nums = []), (this.elos = []), (this.v = null);
  }
  private poeca(id: string, x: number, z: number, alto: number, y = 0): Peca {
    const m = this.golpes.peca(id), g = m.geometry;
    if (!g.boundingBox) g.computeBoundingBox();
    const b = g.boundingBox!, s = alto / max(0.1, b.max.y, (b.max.x - b.min.x) * 0.9);
    m.position.set(x, y, z), m.scale.setScalar(s), (m.rotation.y = rnd() * 6);
    return { m, x, z, y, s, some: 0 };
  }
  private numero(n: number, x: number, z: number, c: string) {
    const k = document.createElement("canvas"); k.width = k.height = 96;
    const q = k.getContext("2d")!; (q.font = "900 74px Alegreya, serif"), (q.textAlign = "center"), (q.textBaseline = "middle"), (q.lineWidth = 14), (q.lineJoin = "round"), (q.strokeStyle = "#0c0a10"), q.strokeText(String(n), 48, 52), (q.fillStyle = c), q.fillText(String(n), 48, 52);
    const map = new THREE.CanvasTexture(k); map.colorSpace = THREE.SRGBColorSpace;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
    s.position.set(x, 1.5, z), s.scale.setScalar(1.15), (s.renderOrder = 9), this.cena.add(s);
    return s;
  }
  // duas figuras lado a lado: fechado (descansa) e aberto (está valendo)
  private sentido(ouve: boolean) {
    const k = document.createElement("canvas"); (k.width = 256), (k.height = 128);
    const q = k.getContext("2d")!; (q.lineCap = "round"), (q.lineJoin = "round");
    const traço = (f: () => void, cor: string) => { for (const [w, c] of [[20, "#0c0a10"], [9, cor]] as const) (q.lineWidth = w), (q.strokeStyle = c), q.beginPath(), f(), q.stroke(); };
    for (const [x, aberto, cor] of [[64, false, "#a8d8ff"], [192, true, "#ff4a34"]] as const) {
      if (ouve) {
        traço(() => { q.arc(x - 6, 52, 27, Math.PI * 0.95, Math.PI * 2.1), q.bezierCurveTo(x + 20, 82, x, 78, x - 4, 100), q.arc(x - 14, 98, 10, 0.2, Math.PI * 0.9); }, cor);
        traço(() => q.arc(x - 6, 54, 11, Math.PI, Math.PI * 2.3), cor);
        if (aberto) for (const r of [26, 42]) traço(() => q.arc(x + 14, 54, r, -0.6, 0.6), cor);
      } else if (aberto) {
        traço(() => { q.moveTo(x - 50, 64), q.quadraticCurveTo(x, 8, x + 50, 64), q.quadraticCurveTo(x, 120, x - 50, 64); }, cor);
        (q.fillStyle = "#0c0a10"), q.beginPath(), q.arc(x, 64, 21, 0, 7), q.fill(), (q.fillStyle = cor), q.beginPath(), q.arc(x, 64, 15, 0, 7), q.fill();
      } else traço(() => { q.moveTo(x - 46, 58), q.quadraticCurveTo(x, 96, x + 46, 58); for (const d of [-26, 0, 26]) q.moveTo(x + d, 82 - Math.abs(d) * 0.3), q.lineTo(x + d * 1.2, 98 - Math.abs(d) * 0.3); }, cor);
    }
    const map = new THREE.CanvasTexture(k); (map.colorSpace = THREE.SRGBColorSpace), map.repeat.set(0.5, 1);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthTest: false, depthWrite: false }));
    (s.renderOrder = 9), this.cena.add(s);
    return s;
  }
  // monta (ou remonta) o que a rodada tem no chão
  private arma(v: MecViva) {
    this.limpa(), (this.v = v), (this.vez = v.vez);
    const { d, m } = v, grande = (x: number, z: number): Forma => disco(x, z, TUDO), obj = d.obj;
    if (d.k === "abrigo" || d.k === "acompanha") {
      this.sala = new Area(this.cena, grande(m.x, m.z), false);
      this.bons = v.l.map((q) => new Area(this.cena, disco(q.x, q.z, q.r), true));
      if (d.k === "abrigo" && obj && !d.cola) this.pecas = v.l.map((q) => this.poeca(obj, q.x, q.z - (d.n === 1 && obj === "barril" ? -1.15 : 0.95), obj === "estaca" ? 1.9 : obj === "vela" ? 1.15 : 1.5));
    } else if (d.k === "bomba") {
      this.sala = new Area(this.cena, disco(m.x, m.z, v.raio), false);
      this.pecas = [obj ? this.poeca(obj, m.x, m.z, 0.78, 2.3) : null];
    } else if (d.k === "quieto") (this.sala = new Area(this.cena, grande(m.x, m.z), false)), (this.sinal = this.sentido(!!d.ouve));
    else if (d.k === "pisa") {
      this.bons = v.l.map((q) => new Area(this.cena, disco(q.x, q.z, q.r + 0.15), true));
      this.pecas = v.l.map((q) => (obj ? this.poeca(obj, q.x, q.z - 0.25, obj === "vela" ? 0.9 : obj === "labareda" ? 1.3 : 0.75) : null));
      if (d.ordem) this.nums = v.l.map((q) => this.numero(q.n, q.x, q.z, "#ffffff"));
    } else if (d.k === "foge") this.bons = [new Area(this.cena, { k: "arco", x: v.x, z: v.z, r0: v.raio, r1: v.raio + 1.1, a: 0, ha: PI }, true)];
    else if (this.armaAcao(v)) return;
    else if (d.k === "isca") {
      this.sala = new Area(this.cena, { k: "faixa", x: m.x, z: m.z, a: v.a, f0: 0.4, f1: 9.5, hw: v.raio }, false, 10);
      this.pecas = v.l.map((q) => this.poeca(obj ?? "estaca", q.x, q.z, 1.9));
      this.bons = v.l.map((q) => new Area(this.cena, disco(q.x, q.z, 0.8), true));
    } else if (d.k === "escudo") {
      this.bolha = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), new THREE.MeshBasicMaterial({ color: d.c, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, forceSinglePass: true }));
      this.cena.add(this.bolha), (this.quarto = 4);
    }
  }
  // ------------------------------------------------------------ mecânicas de ação (sim/mec-acao.ts)
  private brilho(p: P3, cor: string, n = 14, alto = 3) {
    for (let k = 0; k < n; k++) this.vfx.spark({ pos: new THREE.Vector3(p.x + (rnd() - 0.5) * 0.8, 0.2 + rnd() * 0.5, p.z + (rnd() - 0.5) * 0.8), vel: new THREE.Vector3((rnd() - 0.5) * 2, 1.4 + rnd() * alto, (rnd() - 0.5) * 2), color: "#ffffff", color2: cor, life: 0.55, size: 6, drag: 1.2 });
  }
  private armaAcao(v: MecViva): boolean {
    const { d, m } = v, obj = d.obj, bom = (x: number, z: number, r: number) => new Area(this.cena, disco(x, z, r), true);
    if (d.k === "intercepta") {
      this.bons = v.p.map((q) => bom(q.x, q.z, 0.8));
      this.pecas = v.p.map((q) => (obj ? this.poeca(obj, q.x, q.z, 1.4) : null));
    } else if (d.k === "memoria") {
      this.bons = v.l.map((q) => bom(q.x, q.z, q.r + 0.1));
      this.pecas = v.l.map((q) => this.poeca(obj ?? "vela", q.x, q.z - 0.75, obj === "estandarte" ? 1.9 : 1.1));
    } else if (d.k === "carrega") {
      // a última peça é o fogo que sobrou; a de antes dela, o que vai na mão
      this.bons = [...v.l.map((q) => bom(q.x, q.z, q.r)), bom(v.x, v.z, 1.1)];
      this.pecas = [...v.l.map((q) => this.poeca(obj ?? "vela", q.x, q.z - 0.5, 1.15)), this.poeca("labareda", v.x, v.z, 0.8, 2.3), this.poeca("labareda", v.x, v.z - 0.3, 1.5)];
    } else if (d.k === "esconde") {
      this.bons = v.l.map((q) => bom(q.x, q.z, 1.15));
      this.pecas = v.l.map((q) => this.poeca(obj ?? "barril", q.x, q.z, 1.5));
      this.pecas.forEach((o) => o && (o.m.rotation.y = 0));
    } else if (d.k === "costas") {
      this.bons = [new Area(this.cena, { k: "arco", x: m.x, z: m.z, r0: 0.5, r1: 2.3, a: 0, ha: 1.44 }, true)];
      this.pecas = [-0.62, 0, 0.62].map(() => this.poeca(obj ?? "grade", m.x, m.z, 1.9));
    } else if (d.k === "corta") {
      this.pecas = v.l.map((q) => this.poeca(obj ?? "novelo", q.x, q.z, 0.9, 0.5));
      this.linhas = v.l.map(() => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1, 6).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: d.c, transparent: true })); return this.cena.add(l), l; });
    } else if (d.k === "duelo") {
      this.sala = new Area(this.cena, disco(v.x, v.z, 4, 3.8), false, 4.2), (this.bons = [new Area(this.cena, disco(v.x, v.z, 1.05, 0.9), true)]);
    } else if (d.k === "empurra") {
      this.bons = [bom(v.p[0].x, v.p[0].z, 1), new Area(this.cena, { k: "faixa", x: v.p[0].x, z: v.p[0].z, a: 0, f0: 0.9, f1: 6, hw: 0.55 }, true, 9)];
      this.pecas = [this.poeca(obj ?? "tronco", v.p[0].x, v.p[0].z, 1.7)];
    } else if (d.k === "puxa") {
      this.sala = new Area(this.cena, disco(m.x, m.z, v.raio), false);
      this.pecas = v.p.map((q) => { const o = this.poeca(obj ?? "tronco", q.x, q.z, 1.5); return (o.m.visible = false), o; });
    } else if (d.k === "gira") {
      this.bons = [0, 1].map(() => new Area(this.cena, { k: "faixa", x: m.x, z: m.z, a: 0, f0: 0.7, f1: 9, hw: v.raio }, false, 9.2));
    } else if (d.k === "persegue") {
      (this.bons = [bom(m.x, m.z, 1.3)]), (this.pecas = [this.poeca(obj ?? "saco", m.x, m.z, 0.8, 2.6)]);
    } else return false;
    return true;
  }
  private moveAcao(v: MecViva, me: P3, chefe: P3, dt: number, surge: number, solta: boolean): boolean {
    const { d } = v, V = this.vfx, B = this.bons, P = this.pecas, t = this.t;
    const leva = (a: Area | null | undefined, x: number, z: number, op: number, k = 0.4) => { if (a) (a.f.x = x), (a.f.z = z), a.poe(k, t, op); };
    const fica = (o: Peca | null | undefined, x: number, z: number, y = 0) => { if (o && !o.some) (o.x = x), (o.z = z), (o.y = y), o.m.position.set(x, y, z); };
    if (d.k === "intercepta")
      v.p.forEach((q, i) => {
        const vai = v.t >= q.cai, o = P[i];
        if (q.ok) return void (B[i]?.tira(), (B[i] = null), o && !o.some && (o.some = 0.01));
        leva(B[i], q.x, q.z, vai ? 1 : 0.35 * surge * (v.t > q.cai - 1.2 ? 1 : 0));
        fica(o, q.x, q.z, abs(sin(t * 6 + i)) * (vai ? 0.12 : 0)), o && !o.some && ((o.m.visible = v.t > q.cai - 1.2), (o.m.rotation.x = vai ? t * 4 : 0));
        // alma: um vulto de luz com rastro
        if (!d.obj && (vai || v.t > q.cai - 1.2) && rnd() < dt * 70) V.spark({ pos: new THREE.Vector3(q.x + (rnd() - 0.5) * 0.5, 0.2 + rnd() * 1.3, q.z + (rnd() - 0.5) * 0.4), vel: new THREE.Vector3(-q.vx * 0.3, 0.5 + rnd() * 0.6, -q.vz * 0.3), color: "#ffffff", color2: d.c, life: 0.6, size: 11 - rnd() * 4, drag: 0.8 });
      });
    else if (d.k === "memoria")
      v.l.forEach((q, i) => {
        const mostra = v.t < v.sob, aceso = mostra ? v.em === i : q.ok, o = P[i];
        leva(B[i], q.x, q.z, surge * (aceso ? 1 : mostra ? 0.12 : 0.55), aceso ? 1 : 0.2);
        if (o && !o.some) o.m.scale.setScalar(o.s * (aceso ? 1.25 + sin(t * 18) * 0.04 : 1));
        if (aceso && solta) V.spark({ pos: new THREE.Vector3(q.x + (rnd() - 0.5) * 0.3, 1.1, q.z - 0.75), vel: new THREE.Vector3((rnd() - 0.5) * 0.6, 1.6 + rnd(), 0), color: "#fff6d0", color2: d.c, life: 0.6, size: 9, drag: 0.8 });
      });
    else if (d.k === "carrega") {
      const n = v.l.length, tem = v.leva > 0, k = v.leva / v.raio, mao = P[n], fonte = P[n + 1];
      v.l.forEach((q, i) => { leva(B[i], q.x, q.z, surge * (q.ok ? 0.12 : tem ? 0.85 + 0.15 * sin(t * 9) : 0.2)); if (q.ok && solta) V.spark({ pos: new THREE.Vector3(q.x + (rnd() - 0.5) * 0.2, 1.1, q.z - 0.5), vel: new THREE.Vector3(0, 1.4 + rnd(), 0), color: "#ffffff", color2: d.c, life: 0.6, size: 9, drag: 0.7 }); });
      leva(B[n], v.x, v.z, surge * (tem && k > 0.45 ? 0.2 : 0.85 + 0.15 * sin(t * 9)));
      if (fonte) fonte.m.scale.setScalar(fonte.s * (1 + sin(t * 11) * 0.07)), (fonte.m.rotation.y = t);
      if (mao) (mao.m.visible = tem), fica(mao, me.x, me.z - 0.4, 2.15), mao.m.scale.setScalar(mao.s * (0.35 + 0.85 * k) * (1 + sin(t * 17) * 0.1)), (mao.m.rotation.y = t * 2);
      if (tem && solta) V.spark({ pos: new THREE.Vector3(me.x, 2.4, me.z - 0.4), vel: new THREE.Vector3((rnd() - 0.5) * 0.8, 1.5, (rnd() - 0.5) * 0.5), color: "#fff0b0", color2: k < 0.35 ? "#ff5a2a" : d.c, life: 0.4, size: 7 * k + 3, drag: 1 });
    } else if (d.k === "esconde")
      v.l.forEach((q, i) => {
        const o = P[i], entra = i === v.passo && v.t < 1.5, parou = v.t >= v.sob;
        if (q.ok) return void (B[i]?.tira(), (B[i] = null), o && !o.some && (o.some = 0.01));
        leva(B[i], q.x, q.z, parou ? 0.9 : entra ? 0.9 * surge : 0.15 * surge);
        fica(o, q.x, q.z, entra ? abs(sin(v.t * 9)) * 0.35 * (1.5 - v.t) : parou && i === v.passo && t % 1.7 < 0.16 ? 0.05 : 0); // o certo dá um tremidinho de vez em quando
        if (o && !o.some) o.m.rotation.z = entra ? sin(v.t * 22) * 0.14 : 0;
        if (!parou && v.t > 1.7 && rnd() < dt * 5) this.golpes.poeira(new THREE.Vector3(q.x, 0, q.z), 0.5);
      });
    else if (d.k === "costas") {
      const a = B[0]!.f; if (a.k === "arco") a.a = v.a + PI;
      leva(B[0], chefe.x, chefe.z, surge * (0.7 + 0.2 * sin(t * 5)));
      P.forEach((o, i) => { const g = v.a + (i - 1) * 0.62; fica(o, chefe.x + sin(g) * 1.15, chefe.z + cos(g) * 1.15), o && !o.some && (o.m.rotation.y = g); });
    } else if (d.k === "corta")
      v.l.forEach((q, i) => {
        const l = this.linhas[i], o = P[i], r = Math.hypot(q.x - chefe.x, q.z - chefe.z);
        (l.visible = !q.ok), o && (o.m.visible = !q.ok), fica(o, q.x, q.z, 0.7), o && (o.m.rotation.y = t * 3);
        l.position.set((q.x + chefe.x) / 2, 0.85, (q.z + chefe.z) / 2), (l.rotation.y = atan2(q.x - chefe.x, q.z - chefe.z)), l.scale.set(1.2 + sin(t * 20 + i) * 0.25, 1.2 + sin(t * 20 + i) * 0.25, max(0.1, r * surge));
        if (!q.ok && solta) { const u = (t * 1.6 + i * 0.3) % 1; V.spark({ pos: new THREE.Vector3(q.x + (chefe.x - q.x) * u, 0.9, q.z + (chefe.z - q.z) * u), vel: new THREE.Vector3(0, 0.3, 0), color: "#ffffff", color2: d.c, life: 0.35, size: 8, drag: 0 }); }
      });
    else if (d.k === "duelo") {
      const u = v.t - 1.6, w = u - Math.floor(u / GOLPE) * GOLPE, vale = u > 0 && w > JANELA[0] && w < JANELA[1], R = u < 0 ? 4 : 4 - 3.03 * min(1, w / ((JANELA[0] + JANELA[1]) / 2)), S = this.sala!.f;
      if (S.k === "arco") (S.r0 = max(0.55, R - 0.2)), (S.r1 = max(0.95, R + 0.2));
      this.sala!.bom(vale), leva(this.sala, me.x, me.z, u < 0 || v.usou || w > JANELA[1] ? 0 : v.travou ? 0.25 : 1, 1), leva(B[0], me.x, me.z, surge * (vale ? 1 : 0.55), vale ? 1 : 0.2);
    } else if (d.k === "empurra") {
      const q = v.p[0], rola = v.leva > 0, perto = Math.hypot(me.x - q.x, me.z - q.z), a = rola ? atan2(q.vx, q.vz) : mira(me, v), o = P[0], L = B[1]!.f;
      if (L.k === "faixa") (L.a = a), (L.f1 = min(9, Math.hypot(chefe.x - q.x, chefe.z - q.z) + 0.6));
      leva(B[0], q.x, q.z, rola ? 0 : surge * 0.9), leva(B[1], q.x, q.z, rola || perto > 3.6 ? 0 : 0.6 * surge); // já mostra pra onde ele iria
      if (o && !o.some) fica(o, q.x, q.z, 0.1), (o.m.rotation.y = a + PI / 2), (o.m.rotation.x = rola ? t * 14 : 0), rola && rnd() < dt * 26 && this.golpes.poeira(new THREE.Vector3(q.x, 0, q.z), 0.6);
    } else if (d.k === "puxa") {
      leva(this.sala, chefe.x, chefe.z, surge, 0.5 + 0.5 * sin(t * 8));
      if (rnd() < dt * 7) V.ring(new THREE.Vector3(me.x + (rnd() - 0.5) * 2, 0, me.z + (rnd() - 0.5) * 2), 0.9, 0.3, d.c, 0.3); // o chão corre debaixo do pé
      for (let i = 0; i < 9; i++) { const g = rnd() * 6.28, R = 3 + rnd() * 7, x = sin(g), z = cos(g); V.spark({ pos: new THREE.Vector3(chefe.x + x * R, 0.2 + rnd() * 0.8, chefe.z + z * R), vel: new THREE.Vector3(-x * 7 + z * 2.4, 0.2, -z * 7 - x * 2.4), color: "#ffffff", color2: d.c, life: 0.5, size: 9, drag: 0.1 }); }
      v.p.forEach((q, i) => { const o = P[i]; if (!o) return; if (q.ok) return void (o.some ||= 0.01); (o.m.visible = q.vx + q.vz !== 0), fica(o, q.x, q.z, 0.25), o.some || ((o.m.rotation.y = t * 5), (o.m.rotation.z = sin(t * 4) * 0.4)); });
    } else if (d.k === "gira") {
      B.forEach((a, i) => { if (a && a.f.k === "faixa") (a.f.a = v.a + i * PI), leva(a, chefe.x, chefe.z, v.t < 1.8 ? 0.45 * surge : 1, v.t < 1.8 ? v.t / 1.8 : 1); });
      if (v.t > 1.8 && solta) for (let i = 0; i < 2; i++) { const g = v.a + i * PI, R = 1 + rnd() * 7; V.spark({ pos: new THREE.Vector3(chefe.x + sin(g) * R, 0.15, chefe.z + cos(g) * R), vel: new THREE.Vector3(-cos(g) * v.em * 2, 1.4, sin(g) * v.em * 2), color: "#ffffff", color2: d.c, life: 0.45, size: 6, drag: 1 }); }
    } else if (d.k === "persegue") {
      leva(B[0], chefe.x, chefe.z, surge * (v.sob > 0 ? 0.2 : 0.8 + 0.2 * sin(t * 9))), fica(P[0], chefe.x, chefe.z - 0.4, 2.5 + sin(t * 9) * 0.1);
      if (solta && rnd() < 0.5) V.spark({ pos: new THREE.Vector3(chefe.x, 2.4, chefe.z - 0.4), vel: new THREE.Vector3((rnd() - 0.5) * 2, 1, (rnd() - 0.5) * 2), color: "#fff6c0", color2: d.c, life: 0.6, size: 6, drag: 0.6 });
    } else return false;
    return true;
  }
  private eventoAcao(fase: string, d: MecDef, p: P3, chefe: P3): boolean {
    const V = this.vfx;
    if (fase === "acende") V.ring(p, 2, 0.4, d.c, 0.4), V.light(p.clone().setY(1.4), d.c, 7, 0.45, 5);
    else if (fase === "pegou") d.k === "empurra" ? this.golpes.poeira(p, 1.4) : (V.ring(p, 1.8, 0.35, d.c, 0.4), this.brilho(p, d.c));
    else if (fase === "apagou") this.brilho(p, "#8a94a8", 10, 1.5);
    else if (fase === "aparou") V.impact(p.clone().setY(1.2), true, "#ffffff"), V.ring(p, 2.6, 0.35, AZUL, 0.5), this.brilho(p, "#ffe8a0", 20, 4);
    else if (fase === "bloqueia") V.impact(chefe.clone().setY(1.3), false, "#dfe6f4"), V.ring(chefe, 1.5, 0.2, "#dfe6f4", 0.3);
    else if (fase === "engoliu") V.ring(chefe, 1.6, 0.35, "#ff8a5a", 0.5), this.brilho(chefe, "#ff8a5a", 10);
    else if (fase === "vira") V.ring(chefe, 2.8, 0.4, d.c, 0.35);
    else if (fase === "pisou" && ["intercepta", "corta", "persegue", "carrega"].includes(d.k)) V.ring(p, 1.8, 0.35, d.c, 0.4), this.brilho(p, d.c);
    else if (fase === "quebra" && ["puxa", "gira", "empurra"].includes(d.k)) V.impact(p.clone().setY(0.9), true, d.c), this.golpes.poeira(p, 1.3);
    else if (fase === "quebra" && d.k === "esconde") this.golpes.rompe(disco(p.x, p.z, 1.3), { alto: 0.8, dur: 0.9, pedras: 6 }), this.golpes.poeira(p, 1.5), V.impact(p.clone().setY(0.9), true, "#ffb060");
    else if (fase === "bateu" && d.k === "duelo") V.impact(p.clone().setY(1.2), true, "#ff6a4a");
    else return false;
    return true;
  }
  evento(fase: string, d: MecDef, id: string, x: number, z: number, chefe: THREE.Vector3) {
    const p = new THREE.Vector3(x, 0, z), V = this.vfx, i = this.v ? this.v.l.findIndex((q) => q.x === x && q.z === z) : -1;
    if (fase === "comeca" || fase === "outra") return void (this.vez = -1);
    if (this.eventoAcao(fase, d, p, chefe)) return;
    if (fase === "quebra" && i >= 0) {
      this.bons[i]?.tira(), (this.bons[i] = null);
      this.golpes.rompe(disco(x, z, 1.5), { alto: 0.8, dur: 0.9, pedras: 7 }), this.golpes.poeira(p, 1.5);
      const o = this.pecas[i]; if (o) o.some = 0.01;
    } else if (fase === "pisou" && i >= 0) {
      this.bons[i]?.tira(), (this.bons[i] = null);
      const o = this.pecas[i]; if (o) o.some = 0.01;
      if (this.nums[i]) this.cena.remove(this.nums[i]!), (this.nums[i] = null);
      V.ring(p, 2, 0.4, d.c, 0.3), V.ring(p, 1.4, 0.3, "#ffffff", 0.2);
      for (let k = 0; k < 16; k++) V.spark({ pos: new THREE.Vector3(x + (rnd() - 0.5), 0.2, z + (rnd() - 0.5)), vel: new THREE.Vector3((rnd() - 0.5) * 2, 2 + rnd() * 3, (rnd() - 0.5) * 2), color: "#ffffff", color2: d.c, life: 0.5, size: 5, drag: 1.4 });
    } else if (fase === "errado") V.ring(p, 1.4, 0.3, "#ff3a2a", 0.9);
    else if (fase === "bateu") this.golpes.rompe(disco(x, z, 1.9), { alto: 1.2, dur: 1.2, pedras: 14 }), this.golpes.poeira(p, 2), V.impact(p.clone().setY(1.1), true, "#ffffff"), V.ring(p, 3.4, 0.45, "#ffffff", 0.3), i >= 0 && this.pecas[i] && (this.pecas[i]!.some = 0.01);
    else if (fase === "passou") this.golpes.poeira(p, 1.6);
    else if (fase === "estoura") {
      const sala = ["abrigo", "escudo", "carrega", "costas", "corta", "empurra"].includes(d.k), R = sala ? 5.5 : d.k === "bomba" ? 3 : 1.6, o = sala ? chefe : p, v = ESTOURO[id] ?? "terra", tiles: [number, number][] = [];
      for (let a = -Math.ceil(R); a <= R; a++) for (let b = -Math.ceil(R); b <= R; b++) if (Math.hypot(a, b) <= R) tiles.push([Math.round(o.x) + a, Math.round(o.z) + b]);
      this.golpes.hit({ s: "volta", w: 1, p: 1.6, every: [0, 0], v, c: d.c, r: R } as Move, tiles, o.clone(), 0, [disco(o.x, o.z, R + 0.5)]);
      // e o clarão passa pela sala toda, por fora
      for (let k = 0; k < (sala ? 4 : 2); k++) V.ring(o, (sala ? SALA : R * 1.6) * (0.5 + k * 0.18), 0.5 + k * 0.08, k % 2 ? "#ffffff" : d.c, 0.4, 0.2 + k * 0.2);
      if (d.cola && id === "arslan") for (let k = 0; k < 34; k++) { const a = rnd() * 6.28, r = 2.8 + rnd() * 6; this.golpes.put("flecha", "cai", new THREE.Vector3(chefe.x + sin(a) * r, 0, chefe.z + cos(a) * r), d.c, rnd() * 0.25, { s: 1.3 }); }
      V.light(o.clone().setY(2), d.c, 14, 0.5, 14);
    } else if (fase === "certo") V.ring(chefe, 4.4, 0.6, "#8ae8ff", 0.4), V.ring(chefe, 3, 0.5, "#ffffff", 0.3), this.golpes.poeira(chefe, 2), this.limpa();
    else if (fase === "errou" || fase === "acaba") this.limpa();
  }
  update(dt: number, v: MecViva | null, me: THREE.Vector3, chefe: THREE.Vector3 | null) {
    this.t += dt;
    if (!v || !chefe) return void (this.v && this.limpa());
    if (this.v !== v || (this.vez !== v.vez && REFAZ.has(v.d.k))) this.arma(v);
    const { d } = v, k = min(1, v.t / max(0.1, v.dur)), V = this.vfx, surge = min(1, v.t * 4), solta = (this.chama += dt * 30) > 1 ? ((this.chama = 0), true) : false;
    if (d.k === "abrigo") {
      if (d.cola) (v.l[0].x = chefe.x), (v.l[0].z = chefe.z), (this.bons[0]!.f.x = chefe.x), (this.bons[0]!.f.z = chefe.z);
      const vivos = v.l.filter((q) => !q.ok);
      this.sala!.poe((k * SALA) / TUDO, this.t, surge, vivos);
      v.l.forEach((q, i) => { const a = this.bons[i]; if (!a) return; const treme = q.cai - v.t < 0.7 ? 0.55 + 0.45 * sin(this.t * 34) : 1; a.poe(0.4, this.t, surge * treme); const o = this.pecas[i]; if (o && q.cai - v.t < 0.7) o.m.rotation.z = sin(this.t * 40) * 0.12; });
      if (solta) for (const q of vivos) { const a = rnd() * 6.28; V.spark({ pos: new THREE.Vector3(q.x + sin(a) * q.r, 0.1, q.z + cos(a) * q.r), vel: new THREE.Vector3(0, 1.4, 0), color: "#ffffff", color2: "#5ad8ff", life: 0.7, size: 5, drag: 0.6 }); }
    } else if (d.k === "acompanha") {
      const q = v.l[0], a = this.bons[0]!;
      (a.f.x = q.x), (a.f.z = q.z), a.poe(0.4, this.t, surge), this.sala!.poe((k * SALA) / TUDO, this.t, surge, [q]);
      for (let i = 0; i < (solta ? 3 : 0); i++) { const g = rnd() * 6.28; V.spark({ pos: new THREE.Vector3(q.x + sin(g) * q.r, 0.1, q.z + cos(g) * q.r), vel: new THREE.Vector3(0, 1.8 + rnd(), 0), color: "#ffffff", color2: d.c, life: 0.8, size: 6, drag: 0.5 }); }
      // pra onde ela vai agora: um rastro de ponto na frente
      const u = max(0, (v.t - 1.8) * 2.1), f = v.rota[min(v.rota.length - 1, Math.floor(u) + 2 + (Math.floor(this.t * 6) % 3))];
      if (solta && f) V.spark({ pos: new THREE.Vector3(f[0], 0.15, f[1]), vel: new THREE.Vector3(0, 0.3, 0), color: "#ffffff", color2: "#5ad8ff", life: 0.35, size: 9, drag: 0 });
    } else if (d.k === "bomba") {
      (this.sala!.f.x = me.x), (this.sala!.f.z = me.z), this.sala!.poe(k, this.t, surge * (Math.hypot(me.x - chefe.x, me.z - chefe.z) <= v.raio + 0.5 ? 0.85 + 0.15 * sin(this.t * 12) : 0.38)); // com ele dentro, o círculo queima; longe dele, empalidece
      const o = this.pecas[0], pisca = sin(this.t * (6 + k * 26));
      if (o) o.m.position.set(me.x, 2.15 + sin(this.t * 5) * 0.08, me.z - 0.5), (o.m.rotation.y = this.t * 2), o.m.scale.setScalar(o.s * (1 + max(0, pisca) * 0.18 * (0.4 + k)));
      if (solta) V.spark({ pos: new THREE.Vector3(me.x + (rnd() - 0.5) * 0.5, o ? 2.9 : 0.6 + rnd() * 1.2, me.z - 0.5 + (rnd() - 0.5) * 0.4), vel: new THREE.Vector3((rnd() - 0.5) * 2, 1.5 + rnd() * 2, (rnd() - 0.5) * 2), color: "#fff0b0", color2: "#ff7a1a", life: 0.4, size: 6, drag: 1.5 });
    } else if (d.k === "quieto") {
      (this.sala!.f.x = me.x), (this.sala!.f.z = me.z);
      const u = v.t - 2.6, resta = u < 0 ? -u : 3.2 - (u % 3.2); // tempo até acender
      this.sala!.bom(!v.olho), this.sala!.poe(v.olho ? 1 : 1 - min(1, resta / (u < 0 ? 2.6 : 1.5)), this.t, v.olho ? 0.85 : 0.4 * surge);
      if (this.sinal) this.sinal.material.map!.offset.set(v.olho ? 0.5 : 0, 0), this.sinal.position.set(chefe.x, 3.9, chefe.z - 0.6), this.sinal.scale.setScalar(v.olho ? 1.9 + 0.12 * sin(this.t * 16) : resta < 0.7 ? 1.35 + 0.15 * sin(this.t * 30) : 1.35), (this.sinal.material.opacity = surge);
    } else if (d.k === "pisa") {
      const vez = v.l.find((q) => !q.ok);
      v.l.forEach((q, i) => { const a = this.bons[i], agora = !d.ordem || q === vez; a?.poe(k, this.t, surge * (agora ? 1 : 0.45)); const n = this.nums[i]; if (n) (n.material.opacity = agora ? 1 : 0.6), n.scale.setScalar(agora ? 1.35 + sin(this.t * 7) * 0.12 : 0.95); const o = this.pecas[i]; if (o && !o.some) o.m.scale.setScalar(o.s * (1 + sin(this.t * (3 + k * 14) + i) * 0.05 * (1 + k))); });
      if (solta) for (const q of v.l) if (!q.ok && k > 0.6) V.spark({ pos: new THREE.Vector3(q.x + (rnd() - 0.5), 0.2, q.z + (rnd() - 0.5)), vel: new THREE.Vector3(0, 1.6, 0), color: "#ffffff", color2: "#ff5a3a", life: 0.4, size: 5, drag: 1 });
    } else if (d.k === "foge") {
      this.bons[0]!.poe(0.4, this.t, surge);
      const r = Math.hypot(me.x - v.x, me.z - v.z) / v.raio, treme = r > 0.5 ? sin(this.t * 60) * 0.05 * r : 0;
      this.golpes.corrente(this.elos, new THREE.Vector3(chefe.x, 1.35, chefe.z), new THREE.Vector3(me.x + treme, 0.85 + treme, me.z), "elo", 1.6);
      if (r > 0.6 && solta) { const u = rnd(); V.spark({ pos: new THREE.Vector3(v.x + (me.x - v.x) * u, 1, v.z + (me.z - v.z) * u), vel: new THREE.Vector3((rnd() - 0.5) * 2, rnd() * 2, (rnd() - 0.5) * 2), color: "#ffffff", color2: d.c, life: 0.3, size: 6, drag: 1 }); }
    } else if (this.moveAcao(v, me, chefe, dt, surge, solta)) {
      // desenhada em moveAcao
    } else if (d.k === "isca") {
      const f = this.sala!.f; if (f.k === "faixa") (f.x = chefe.x), (f.z = chefe.z), (f.a = v.a);
      const poste = v.l.map((q) => ({ q, u: (q.x - chefe.x) * sin(v.a) + (q.z - chefe.z) * cos(v.a), l: Math.abs((q.x - chefe.x) * cos(v.a) - (q.z - chefe.z) * sin(v.a)) })).filter((p) => p.l <= 1 && p.u > 0.5).sort((a, b) => a.u - b.u)[0];
      if (f.k === "faixa") f.f1 = poste ? max(1, poste.u) : 9.5; // já mostra onde ele vai parar
      this.sala!.poe(k, this.t, v.travou ? 0 : surge), v.l.forEach((q, i) => this.bons[i]?.poe(0.4, this.t, poste?.q === q ? 1 : 0.6));
    } else if (d.k === "escudo" && this.bolha) {
      const e = max(0, v.esc / max(1, v.escMax));
      if (Math.ceil(e * 4) < this.quarto) (this.quarto = Math.ceil(e * 4)), V.ring(chefe, 2.6, 0.3, "#ffffff", 0.5, 1.2), V.impact(chefe.clone().setY(1.4), true, d.c);
      this.bolha.position.set(chefe.x, 1.3, chefe.z - 0.4), this.bolha.scale.setScalar(2.1 + sin(this.t * 5) * 0.05 + k * 0.25), ((this.bolha.material as THREE.MeshBasicMaterial).opacity = 0.05 + 0.08 * e + 0.05 * max(0, sin(this.t * (4 + k * 16))));
      if (solta) { const a = rnd() * 6.28, R = 4.5 * (1 - rnd() * 0.3); V.spark({ pos: new THREE.Vector3(chefe.x + sin(a) * R, 0.3 + rnd() * 2, chefe.z + cos(a) * R), vel: new THREE.Vector3(-sin(a) * 6, 0.4, -cos(a) * 6), color: "#ffffff", color2: d.c, life: 0.6, size: 6, drag: 0.4 }); }
    }
    this.pecas.forEach((o, i) => { if (!o || !o.some) return; o.some += dt * 3; o.m.scale.setScalar(o.s * max(0.01, 1 - o.some)), (o.m.position.y = o.y - o.some * 0.6); if (o.some >= 1) this.cena.remove(o.m), (this.pecas[i] = null); });
  }
}
