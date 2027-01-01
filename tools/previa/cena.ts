// PRÉVIA das classes no estilo novo: cenas ENCENADAS dentro do jogo, só pra filmar. Nada aqui é regra de luta, e nada disto vai pro jogo.
import * as THREE from "three";
import { toca, som } from "../../src/game/audio";
import { PROVA_AT } from "../../src/sim/data/caves";
import { SKILL } from "../../src/sim/data/skills";
import { Hero, HERO_SCALE } from "../../src/game/hero";
export { THREE, toca, som, SKILL };
export const G = (window as any).__game, W = G.world, V = (window as any).__v;
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const { sin, cos, PI, max, min, random: rnd, atan2, hypot } = Math;
const [OX, OZ] = PROVA_AT;
export const P = (x: number, z: number, y = 0) => v(OX + x, y, OZ + z); // do meio da cena pro mundo
export const S = { T: 0, ritmo: 1, escuro: 0, rows: 7.4, cx: 2.6, cz: 0, combo: 0, comboT: 0, cls: "" };
export const H = { x: 0, z: 0, y: 0, yaw: PI / 2, gx: 0, gy: 0, k: 1, vis: true, sumido: false, corre: false, brilho: null as string | null, forca: 0, tinta: null as string | null };
type Ev = [number, () => void];
let evs: Ev[] = [], tws: { t: number; d: number; f: (k: number, dt: number) => void; fim?: () => void }[] = [];
export const em = (t: number, f: () => void) => void evs.push([t, f]);
export const daqui = (d: number, f: () => void) => void evs.push([S.T + d, f]);
export const tw = (d: number, f: (k: number, dt: number) => void, fim?: () => void) => void tws.push({ t: 0, d, f, fim });
export const sai = (k: number) => 1 - (1 - k) ** 3, entra = (k: number) => k * k * k, mole = (k: number) => k * k * (3 - 2 * k);
// ------------------------------------------------------------------ inimigos
export interface Ini { m: any; x: number; z: number; y: number; yaw: number; cai: number; dir: number; gira: number; k: number; vis: boolean; chao: boolean }
export const I: Ini[] = [];
export function poe(id: string, lugares: [number, number][], nv = 45) {
  for (const [x, z] of lugares) {
    const antes = new Set(W.mobs); W.place(id, nv, Math.round(OX + x), Math.round(OZ + z), 1);
    const m = W.mobs.find((q: any) => !antes.has(q)); if (!m) { console.log("não nasceu", id); continue; }
    m.sim.state = "idle"; I.push({ m, x, z, y: 0, yaw: atan2(-x, -z), cai: 0, dir: 0, gira: 0, k: 1, vis: true, chao: false });
  }
}
export const em3 = (e: Ini, y = 0) => P(e.x, e.z, y + e.y);
export const eu = (y = 0) => P(H.x, H.z, y + H.y);
export const olha = (x: number, z: number) => { H.yaw = atan2(x - H.x, z - H.z); };
export const vira = (e: Ini) => { e.yaw = atan2(H.x - e.x, H.z - e.z); };
// voa pra trás e cai de costas: `dir` é pra onde a pancada leva
export function derruba(e: Ini, dist = 1.4, alt = 1, dir = atan2(e.x - H.x, e.z - H.z), dur = 0.55) {
  const [x, z, y0] = [e.x, e.z, e.y], c0 = e.cai; e.dir = dir; e.chao = true;
  tw(dur, (k) => { const q = sai(k); e.x = x + sin(dir) * dist * q; e.z = z + cos(dir) * dist * q; e.y = y0 * (1 - k) + alt * 4 * k * (1 - k); e.cai = c0 + (1 - c0) * min(1, k * 1.5); },
    () => { e.y = 0; G.vfx.dustBurst(em3(e), 9, 2.4); toca("pancada*.5^.8"); tw(0.2, (k) => (e.y = 0.16 * 4 * k * (1 - k))); });
}
export const levanta = (e: Ini, d = 0.4) => { const c = e.cai; e.chao = false; tw(d, (k) => (e.cai = c * (1 - mole(k)))); };
export const puxa = (e: Ini, x: number, z: number, d = 0.35) => { const [a, b] = [e.x, e.z]; tw(d, (k) => { const q = sai(k); e.x = a + (x - a) * q; e.z = b + (z - b) * q; }); };
export function some(e: Ini, cor = "#ffd890") { if (!e.vis) return; e.vis = false; e.m.sim.hp = 0; e.m.sim.state = "dead"; e.m.sim.deadT = 9; G.cena.fx.jorro(em3(e, 0.6), cor, 22, 4, undefined, { size: 9, life: 0.6 }), G.cena.fx.sobe(em3(e, 0.3), cor, 14, 0.5, 2.4), G.vfx.light(em3(e, 1), cor, 6, 0.4, 5); }
// acerta: clarão, número, som e a contagem dos golpes
const SECO = ["corte", "corte-forte"]; let vez = 0;
export function bate(e: Ini, n: number, o: { crit?: boolean; cor?: string; som?: string; forte?: boolean; treme?: number; mudo?: boolean } = {}) {
  if (!e.vis) return;
  const a = atan2(e.x - H.x, e.z - H.z), p = em3(e, e.cai > 0.5 ? 0.4 : 1);
  G.vfx.hitBurst(p, v(sin(a), 0.2, cos(a)), !!(o.forte || o.crit), o.cor ?? "#fff2b0"); G.views.get(e.m.id)?.flash();
  G.overlay.damage(G.head(em3(e, 0), 1.7 + (vez++ % 3) * 0.22), Math.round(n * (0.94 + rnd() * 0.12)).toLocaleString("pt-BR"), o.crit ? "crithab" : "hab");
  e.m.sim.hp = max(1, e.m.sim.hp - e.m.sim.stats.hpMax * (o.crit ? 0.13 : 0.055)); if (!o.mudo) toca(o.som ?? SECO[+!!(o.crit || o.forte)], undefined, 0.8, 0.92 + rnd() * 0.16);
  treme(o.treme ?? (o.crit ? 0.42 : o.forte ? 0.32 : 0.16)); S.combo++, (S.comboT = S.T); if (!e.chao) { const x = e.x; tw(0.14, (k) => (e.x = x + sin(a) * 0.12 * sin(k * PI))); }
}
export const treme = (k: number) => { G.shake = max(G.shake, k); };
// ------------------------------------------------------------------ herói
export const gesto = (id: string, vel = 1) => G.hero.swing(id, vel);
export function hab(id: string, alvos: Ini[] = [], vel = 1, mostra?: string) { const q = alvos.filter((e) => e.vis).map((e) => em3(e)); gesto(id, vel), G.cena.usa(id, q, eu(), H.yaw, q[0] ?? null, () => q[0] ?? eu()); if (mostra) nome(mostra); }
export function vai(x: number, z: number, d: number, o: { corre?: boolean; alt?: number; ease?: (k: number) => number; olha?: boolean; rastro?: string } = {}) {
  const [a, b] = [H.x, H.z]; if (o.olha !== false && hypot(x - a, z - b) > 0.05) olha(x, z); if (o.corre) H.corre = true; let n = 0;
  tw(d, (k) => { const q = (o.ease ?? ((u) => u))(k); H.x = a + (x - a) * q; H.z = b + (z - b) * q; if (o.alt) H.y = o.alt * 4 * k * (1 - k); if (o.rastro && k * 7 > n) n++, G.vfx.afterimage(G.hero.rig, o.rastro, 0.34, 0.6); }, () => { H.corre = false; if (o.alt) H.y = 0; });
}
export function rola(x: number, z: number, cor: string, perfeita = true) { const y = H.yaw; olha(x, z), gesto("rola"); toca("pano*1.2 passo-corre@.05*1.4 sopro@.02*.5"); vai(x, z, 0.46, { ease: sai, rastro: cor, olha: false }); G.vfx.dustBurst(eu(), 8, 2); if (perfeita) { aviso("Esquiva perfeita!", cor), (S.ritmo = 0.34), daqui(0.3, () => (S.ritmo = 1)); } daqui(0.5, () => (H.yaw = y)); }
export const pisca = (x: number, z: number, cor: string, ol?: Ini) => { G.cena.fx.fumaca(eu(0.8), cor, 9, 1.4, 9), G.vfx.afterimage(G.hero.rig, cor, 0.5, 0.7); (H.x = x), (H.z = z); if (ol) olha(ol.x, ol.z); G.cena.fx.jorro(eu(0.8), cor, 10, 3), toca("vulto*.9^1.15"); };
export const ataca = (e: Ini, d = 0.6) => { vira(e); e.m.sim.state = "windup"; e.m.sim.t = 0; G.golpes?.aviso?.(em3(e)); daqui(d, () => (e.m.sim.state = "idle")); };
// ------------------------------------------------------------------ câmera
export const cam = (rows: number, d = 0.5, x = S.cx, z = S.cz) => { const [a, b, c] = [S.rows, S.cx, S.cz]; tw(d, (k) => { const q = mole(k); S.rows = a + (rows - a) * q; S.cx = b + (x - b) * q; S.cz = c + (z - c) * q; }); };
export const apaga = (k: number, d = 0.25) => { const a = S.escuro; tw(d, (q) => (S.escuro = a + (k - a) * q)); };
// ------------------------------------------------------------------ letreiros
const st = document.createElement("style"); st.textContent = `.play>*:not(.canvas):not(#pv):not(#kl){display:none!important}.npc-tag,.me-tag,.nota-tag,.mlabel{display:none!important}
#pv{position:absolute;inset:0;z-index:60;pointer-events:none;font-family:var(--serif);color:#ffeccc;text-shadow:0 0 6px #000,0 2px 4px #000}
#pv i{position:absolute;left:0;right:0;height:0;background:#000}#pv i.a{top:0}#pv i.b{bottom:0}
#pv .cls{position:absolute;left:44px;top:34px;font:800 52px/1 var(--serif)}#pv .cls small{display:block;margin-top:8px;font:700 22px/1 var(--sans);color:#ffc864}
#pv .hab{position:absolute;left:50%;bottom:64px;translate:-50% 0;padding:10px 30px;font:800 31px/1.1 var(--serif);white-space:nowrap;background:linear-gradient(90deg,#0000,#120a06d8 18%,#120a06d8 82%,#0000)}
#pv .sup{position:absolute;left:50%;top:50%;translate:-50% -50%;font:900 min(84px,6.1vw)/1 var(--serif);letter-spacing:.03em;white-space:nowrap;text-shadow:0 0 18px currentColor,0 0 4px #000,0 4px 10px #000}
#pv .av{position:absolute;left:50%;top:20%;translate:-50% 0;font:800 36px/1 var(--serif);white-space:nowrap}
#pv .co{position:absolute;right:46px;top:38%;text-align:right;font:900 66px/0.9 var(--serif);color:#ffd866}#pv .co small{display:block;font:800 20px/1.4 var(--sans);color:#fff}#pv .cl{position:absolute;inset:0;background:#fff;opacity:0}`;
document.head.append(st);
const pv = document.createElement("div"); pv.id = "pv"; pv.innerHTML = `<div class="cl"></div><i class="a"></i><i class="b"></i><div class="cls"></div><div class="hab"></div><div class="sup"></div><div class="av"></div><div class="co"></div>`; document.querySelector(".play")!.append(pv);
const $ = (q: string) => pv.querySelector(q) as HTMLElement, L = { hab: -9, sup: -9, av: -9, cls: 0, cl: -9, clD: 0.3, faixa: 0, faixaQ: 0 };
let real = 0; // os letreiros andam no tempo do vídeo, não no da cena
export const nome = (t: string) => { ($(".hab").textContent = t), (L.hab = real); };
export const aviso = (t: string, cor = "#fff") => { ($(".av").textContent = t), ($(".av").style.color = cor), (L.av = real); };
export const titulo = (t: string, s: string, cor: string) => { ($(".cls").innerHTML = `${t}<small>${s}</small>`), ($(".cls").style.color = cor), (L.cls = real); };
export const suprema = (t: string, cor: string) => { ($(".sup").textContent = t), ($(".sup").style.color = cor), (L.sup = real), (L.faixaQ = 1), apaga(0.86), toca("gongo*.55^.7 sopro*.7^.6 trovao*.25^.6"); };
export const fimSuprema = () => { (L.faixaQ = 0), apaga(0, 0.5); };
export const clarao = (d = 0.3, cor = "#fff") => { (L.cl = real), (L.clD = d), ($(".cl").style.background = cor); };
const op = (q: string, t0: number, dur: number, sobe = 0.12, desce = 0.3) => { const t = real - t0, e = $(q); e.style.opacity = String(t < 0 || t > dur ? 0 : min(1, t / sobe, (dur - t) / desce)); return t; };
function letreiros(dt: number) {
  real += dt; op(".hab", L.hab, 1.5), op(".cls", L.cls, 3, 0.3, 0.6); const a = op(".av", L.av, 1.0, 0.08); $(".av").style.transform = `scale(${1 + 0.5 * max(0, 1 - a * 7)})`;
  const s = op(".sup", L.sup, 1.15, 0.08, 0.3); $(".sup").style.transform = `scale(${1 + 1.4 * max(0, 1 - s * 7) + s * 0.05})`; L.faixa += (L.faixaQ - L.faixa) * min(1, dt * 9); for (const q of ["i.a", "i.b"]) $(q).style.height = `${L.faixa * 10}%`;
  const c = real - L.cl; $(".cl").style.opacity = String(c < 0 || c > L.clD ? 0 : (1 - c / L.clD) * 0.9); const q = $(".co"), vivo = S.combo > 2 && S.T - S.comboT < 1.2; q.style.opacity = vivo ? "1" : "0"; if (!vivo && S.T - S.comboT > 1.4) S.combo = 0; if (vivo) (q.innerHTML = `${S.combo}<small>GOLPES</small>`), (q.style.transform = `scale(${1 + 0.35 * max(0, 1 - (S.T - S.comboT) * 9)})`);
}
// ------------------------------------------------------------------ o quadro
const veu = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshBasicMaterial({ color: "#05030c", transparent: true, opacity: 0, depthTest: false, depthWrite: false })); veu.renderOrder = -50; veu.frustumCulled = false; G.scene.add(veu);
let relogio = 1e6; const pinta = G.pr.render.bind(G.pr), UP = v(0, 1, 0), q0 = new THREE.Quaternion();
export const depois: ((dt: number) => void)[] = []; // o que cada cena ajeita depois de o jogo posar todo mundo
function posa(dt: number) {
  for (const e of I) {
    const g = G.views.get(e.m.id)?.group as THREE.Object3D | undefined; if (!g) continue; if (!e.vis) { g.visible = false; continue; }
    if (e.gira) g.quaternion.premultiply(q0.setFromAxisAngle(UP, e.gira)); if (e.cai) g.quaternion.premultiply(q0.setFromAxisAngle(v(cos(e.dir), 0, -sin(e.dir)), e.cai * PI * 0.49));
    g.position.y += e.y + e.cai * 0.16; if (e.k !== 1) g.scale.setScalar((g.userData.b0 ??= g.scale.x) * e.k);
  }
  const r = G.hero.rig, g = r.group as THREE.Object3D; g.position.y += H.y; if (H.gx) g.rotateX(H.gx); if (H.gy) g.rotateY(H.gy); g.scale.setScalar(HERO_SCALE * H.k); g.visible = H.vis;
  if (H.brilho) for (const m of [r.material, r.weaponMaterial] as any[]) m.emissive.set(H.brilho).multiplyScalar(H.forca);
  if (H.tinta) for (const m of [r.material, r.weaponMaterial] as any[]) m.color.set("#ffffff").lerp(TINTA.set(H.tinta), min(1, H.forca * 5));
  depois.forEach((f) => f(dt)); G.sun.intensity *= 1 - S.escuro * 0.88; G.hemi.intensity *= 1 - S.escuro * 0.86; veu.visible = S.escuro > 0.01; (veu.material as any).opacity = S.escuro * 0.66; veu.quaternion.copy(G.camera.quaternion); veu.position.copy(G.camera.position).add(v(0, 0, -6).applyQuaternion(G.camera.quaternion).multiplyScalar((G.camera.near + 2) / 6)); G.scene.updateMatrixWorld(true);
}
let dtQ = 0; const TINTA = new THREE.Color();
function quadro(dt: number, on: boolean) {
  G.last = relogio; relogio += dt * 1000; dtQ = dt; G.rows = G.rowsT = S.rows; G.clock = 11 / 24;
  G.pr.render = (...a: any[]) => { posa(dtQ); if (on) return pinta(...(a as [any, any])); }; G.frame(relogio); cancelAnimationFrame(G.raf);
}
W.update = (dt: number) => { // o mundo não decide nada: cada um está onde a cena mandou
  const me = W.me; W.A.time += dt; (me.pos.x = OX + H.x), (me.pos.z = OZ + H.z), (me.x = Math.round(me.pos.x)), (me.z = Math.round(me.pos.z)); me.facing = H.yaw; me.t = H.corre ? 0 : 1; W.combatT = 5; W.target = null; G.ch.d.hp = G.ch.stats.hpMax;
  for (const e of I) { e.m.pos.set(OX + e.x, 0, OZ + e.z); e.m.sim.pos.set?.(OX + e.x, 0, OZ + e.z); (e.m.x = Math.round(OX + e.x)), (e.m.z = Math.round(OZ + e.z)); e.m.sim.facing = e.yaw; e.m.facing = e.yaw; e.m.sim.t += dt; }
  for (const m of W.mobs) if (!I.some((e) => e.m === m)) m.sim.hp = 0;
};
Object.defineProperty(W, "escondido", { configurable: true, get: () => H.sumido, set() {} });
G.camAt.lerp = function () { return this.set(OX + S.cx, 0, OZ + S.cz); }; G.watchFps = G.save = () => {};
export function passo(dt: number, pinte = true) {
  V.t += dt; const n = 2, d = (dt * S.ritmo) / n;
  for (let i = 0; i < n; i++) {
    S.T += d; evs.sort((a, b) => a[0] - b[0]); while (evs.length && evs[0][0] <= S.T) evs.shift()![1]();
    for (const q of [...tws]) { q.t += d; q.f(min(1, q.t / q.d), d); if (q.t >= q.d) tws.splice(tws.indexOf(q), 1), q.fim?.(); }
    quadro(d, pinte && i === n - 1);
  }
  letreiros(dt);
}
// outro corpo, igual ao do personagem, feito de luz: sombra, espírito, anjo
export let roupa: any[] = []; export const guardaRoupa = (a: any[]) => (roupa = a);
export function vulto(cor: string, escala = 1, alfa = 0.5) {
  const h = new Hero(G.scene) as any; h.setOutfit(roupa[0], roupa[1], roupa[2], roupa[3], roupa[4], roupa[5] ?? 1); const o = { h, x: 0, y: 0, z: 0, yaw: 0, a: 0, k: escala, corre: false, cor, alfa };
  for (const m of [h.rig.material, h.rig.weaponMaterial]) (m.transparent = true), (m.depthWrite = false), (m.blending = THREE.AdditiveBlending), (m.needsUpdate = true);
  depois.push((dt) => { h.update(dt, P(o.x, o.z), o.yaw, o.corre, true); const g = h.rig.group; g.position.y += o.y; g.scale.setScalar(HERO_SCALE * o.k); g.visible = o.a > 0.01; for (const m of [h.rig.material, h.rig.weaponMaterial]) (m.opacity = o.a * o.alfa), m.color.set(o.cor), m.emissive.set(o.cor).multiplyScalar(0.6); });
  return o;
}
// ------------------------------------------------------------------ peças de luz
const luz = (cor: THREE.ColorRepresentation, op = 1, map?: THREE.Texture) => new THREE.MeshBasicMaterial({ color: cor, map, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
export { luz };
const tela = (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => { const k = document.createElement("canvas"); (k.width = w), (k.height = h), f(k.getContext("2d")!); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
const RISCO = tela(256, 32, (c) => { const g = c.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, "#fff0"), g.addColorStop(0.5, "#fff"), g.addColorStop(1, "#fff0"); c.fillStyle = g; c.beginPath(), c.moveTo(0, 16), c.quadraticCurveTo(128, 2, 256, 16), c.quadraticCurveTo(128, 30, 0, 16), c.fill(); });
// risco de lâmina no ar, virado pra câmera
export function risco(p: THREE.Vector3, ang: number, comp: number, cor: string, dur = 0.3, larg = 0.34) { const g = new THREE.Group(); for (const [c, l, o] of [[cor, larg, 0.9], ["#ffffff", larg * 0.4, 1]] as [string, number, number][]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(comp, l), luz(c, o, RISCO)); m.renderOrder = 20; (m.material as any).depthTest = false; g.add(m); } g.position.copy(p); G.vfx.addTimed(g, dur, (o: any, k: number) => { o.quaternion.copy(G.camera.quaternion).multiply(q0.setFromAxisAngle(v(0, 0, 1), ang)); o.scale.set(0.3 + 0.7 * min(1, k * 5), 1 - entra(k), 1); }); }
// asa de penas de luz; `lado` 1 ou -1
export const texAsa = (a: string, b: string) => tela(512, 512, (c) => { for (let f = 0; f < 3; f++) for (let i = 0; i < 11; i++) { const t = i / 10, an = -0.15 - t * 1.5, len = (f === 0 ? 430 : f === 1 ? 300 : 180) * (1 - t * 0.42), g = c.createLinearGradient(0, 0, len, 0); g.addColorStop(0, b + "cc"), g.addColorStop(0.6, a + "aa"), g.addColorStop(1, a + "00"); c.save(), c.translate(30 + t * 60, 470 - t * 120), c.rotate(an), (c.fillStyle = g), c.beginPath(), c.ellipse(len / 2, 0, len / 2, 19 - f * 3, 0, 0, 7), c.fill(), (c.strokeStyle = "#ffffff55"), (c.lineWidth = 2), c.beginPath(), c.moveTo(10, 0), c.lineTo(len * 0.9, 0), c.stroke(), c.restore(); } });
export function asas(a: string, b: string, tam = 2) { const t = texAsa(a, b), g = new THREE.Group() as THREE.Group & { bate: (k: number) => void; op: (o: number) => void }, l: THREE.Group[] = []; for (const s of [1, -1]) { const q = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), luz("#ffffff", 0.9, t)); m.position.set((tam / 2) * 0.94, tam * 0.42, 0); q.add(m), (q.scale.x = s), q.rotation.set(0, 0, 0), g.add(q), l.push(q); } g.bate = (k) => l.forEach((q, i) => (q.rotation.y = (i ? -1 : 1) * k)); g.op = (o) => l.forEach((q) => (((q.children[0] as THREE.Mesh).material as any).opacity = o)); return g; }
const RACHA = tela(512, 512, (c) => { c.translate(256, 256); for (let i = 0; i < 13; i++) { const a0 = (i / 13) * 6.283 + rnd() * 0.3; let x = 0, y = 0, a = a0, w = 15; c.lineCap = "round"; for (let k = 0; k < 9; k++) { const nx = x + cos(a) * 27, ny = y + sin(a) * 27; (c.strokeStyle = "#fff"), (c.lineWidth = w), c.beginPath(), c.moveTo(x, y), c.lineTo(nx, ny), c.stroke(); if (rnd() < 0.45) c.beginPath(), (c.lineWidth = w * 0.5), c.moveTo(nx, ny), c.lineTo(nx + cos(a + 0.8) * 30, ny + sin(a + 0.8) * 30), c.stroke(); (x = nx), (y = ny), (a = a0 + (rnd() - 0.5) * 1.1), (w *= 0.8); } } });
// chão que racha e fica em brasa
export function racha(p: THREE.Vector3, r: number, cor: string, dur = 2.5) { const g = new THREE.Group(), e = new THREE.Mesh(new THREE.PlaneGeometry(r * 2.1, r * 2.1), new THREE.MeshBasicMaterial({ map: RACHA, color: "#120804", transparent: true, depthWrite: false })), b = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), luz(cor, 1, RACHA)); for (const m of [e, b]) (m.rotation.x = -PI / 2), g.add(m); b.position.y = 0.01; g.rotation.y = rnd() * 6; g.position.set(p.x, 0.05, p.z); G.vfx.addTimed(g, dur, (o: any, k: number) => { o.scale.setScalar(0.4 + 0.6 * sai(min(1, k * 9))); (e.material as any).opacity = min(1, (1 - k) * 3) * 0.9; (b.material as any).opacity = (1 - k) * (0.75 + 0.25 * sin(k * 60)); }); }
export function estouro(p: THREE.Vector3, r: number, cor: string, cor2 = "#ffffff") { const V3 = G.vfx; V3.ring(p, r, 0.55, cor, 0.3), V3.ring(p, r * 0.7, 0.4, cor2, 0.2), V3.light(p.clone().setY(1.2), cor, 14, 0.6, r * 2.6), V3.impact(p.clone().setY(0.9), true, cor), V3.dustBurst(p, 24, r * 1.5), V3.torroes(p, r * 0.5, 18, "#6a5a48", "#3a3028"), G.cena.fx.jorro(p.clone().setY(0.6), cor, 40, r * 2.2, undefined, { size: 11, life: 0.7 }); }
// objeto solto na cena, com vida contada: `f(obj, k, t)` a cada quadro
export const solta = <T extends THREE.Object3D>(o: T, dur: number, f: (o: T, k: number, t: number) => void): T => G.vfx.addTimed(o, dur, f);
export const arma = (cor: string, op = 1, forte = 0.5) => { const g = G.hero.rig.weapon.geometry as THREE.BufferGeometry, m = new THREE.MeshToonMaterial({ vertexColors: true, emissive: cor, emissiveIntensity: forte, transparent: op < 1, opacity: op }); return new THREE.Mesh(g, m); };

// bicho de luz atrás de alguém (o espírito da fera): o corpo de verdade, pintado de luz
import { CreatureView } from "../../src/game/creature"; import { spawnMonster } from "../../src/sim/monsterAI"; import { Rng } from "../../src/sim/rng";
export function bichoDeLuz(id: string, cor: string, k: number) {
  const m = spawnMonster(id, 20, 0, 0, 0, v() as any, v() as any, new Rng(3)), c = new CreatureView(m, G.scene) as any, o = { x: 0, z: 0, y: 0, yaw: 0, a: 0, k, m };
  depois.push((dt) => { m.pos.set?.(OX + o.x, 0, OZ + o.z); m.facing = o.yaw; m.t += dt; c.update(dt); const g = c.group; g.position.set(OX + o.x, o.y, OZ + o.z); g.scale.setScalar((g.userData.b0 ??= g.scale.x) * o.k); g.visible = o.a > 0.01; const q = c.mat; (q.transparent = true), (q.depthWrite = false), (q.blending = THREE.AdditiveBlending), (q.opacity = o.a), q.color.set(cor), q.emissive.set(cor).multiplyScalar(0.5); });
  return o;
}
export const clara = (cor: string, op = 1) => { const m = arma(cor, op, 1.2); (m.material as any).blending = THREE.AdditiveBlending; (m.material as any).transparent = true; (m.material as any).depthWrite = false; (m.material as any).color.set(cor); return m; };
