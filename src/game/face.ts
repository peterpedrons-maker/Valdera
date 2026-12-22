import * as THREE from "three";
import { LAYER_FX } from "./render";
import { field } from "./sculpt";
import type { FaceLook } from "./gear";

// =============================================================================
// Rosto pintado: um atlas de expressões desenhado em alta resolução (olho com íris, pálpebra
// e brilho, sobrancelha em fios, sombra da órbita, corado), aplicado numa malha fina que é
// projetada na superfície esculpida da cabeça — a pintura acompanha nariz, órbita e barba.
// Trocar de expressão = trocar a célula do atlas (piscar, raiva, dor, grito, alegria).
// =============================================================================

export type Expr = "neutral" | "blink" | "angry" | "hurt" | "shout" | "happy";
const ORDER: Expr[] = ["neutral", "blink", "angry", "hurt", "shout", "happy"];

const PX = 320; // pixels por célula
const X0 = -0.088, X1 = 0.088, Y0 = 0.02, Y1 = 0.196; // janela do rosto no osso da cabeça (m)
const K = PX / (X1 - X0);
const EX = 0.0385, EY = 0.1255; // centro do olho

// abertura (0–1), inclinação da sobrancelha, altura da sobrancelha, boca aberta
const POSE: Record<Expr, { open: number; tilt: number; lift: number; mouth: number; smile: number }> = {
  neutral: { open: 1, tilt: 0, lift: 0, mouth: 0, smile: 0.15 },
  blink: { open: 0, tilt: 0, lift: -0.001, mouth: 0, smile: 0.15 },
  angry: { open: 0.78, tilt: 0.0058, lift: -0.0045, mouth: 0.18, smile: -0.5 },
  hurt: { open: 0.12, tilt: -0.005, lift: -0.002, mouth: 0.45, smile: -0.7 },
  shout: { open: 1, tilt: 0.005, lift: -0.001, mouth: 1, smile: 0 },
  happy: { open: 0.45, tilt: -0.001, lift: 0.003, mouth: 0.3, smile: 1 },
};

function paintFace(g: CanvasRenderingContext2D, e: Expr, L: FaceLook) {
  const p = POSE[e];
  const X = (x: number) => (x - X0) * K, Y = (y: number) => (Y1 - y) * K;
  const soft = (x: number, y: number, rx: number, ry: number, col: string, a: number) => {
    g.save();
    g.translate(X(x), Y(y));
    g.scale(rx * K, ry * K);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1);
    const c = new THREE.Color(col);
    const rgb = `${Math.round(c.clone().convertLinearToSRGB().r * 255)},${Math.round(c.clone().convertLinearToSRGB().g * 255)},${Math.round(c.clone().convertLinearToSRGB().b * 255)}`;
    gr.addColorStop(0, `rgba(${rgb},${a})`);
    gr.addColorStop(0.5, `rgba(${rgb},${a * 0.55})`);
    gr.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = gr;
    g.fillRect(-1, -1, 2, 2);
    g.restore();
  };
  const dark = "#6a3420";
  for (const q of [1, -1]) {
    soft(q * EX, EY + 0.004, 0.027, 0.017, dark, 0.42); // órbita
    soft(q * 0.017, 0.134, 0.011, 0.02, dark, 0.3); // lado da ponte do nariz
    soft(q * 0.054, 0.093, 0.024, 0.016, L.female ? "#e8604a" : "#c85a3a", L.female ? 0.4 : 0.24);
    soft(q * 0.014, 0.081, 0.009, 0.006, "#5a2416", 0.6); // narina
    soft(q * 0.026, 0.075, 0.008, 0.017, dark, 0.2); // sulco da bochecha
  }
  soft(0, 0.0765, 0.02, 0.006, dark, 0.35);
  soft(0, 0.0415, 0.02, 0.005, dark, 0.35);

  for (const q of [1, -1]) {
    // coordenadas do olho: u pra fora do rosto, v pra cima
    const ux = (u: number) => X(q * (EX + u)), vy = (v: number) => Y(EY + v);
    const w = 0.0185, up = 0.0088 * p.open, dn = 0.0056 * (0.35 + 0.65 * p.open);
    const inn = -0.0165, innV = -0.0022, outV = L.female ? 0.0022 : 0.0008;
    const almond = () => {
      g.beginPath();
      g.moveTo(ux(inn), vy(innV));
      g.bezierCurveTo(ux(-0.008), vy(up * 1.25), ux(0.009), vy(up * 1.2), ux(w), vy(outV));
      g.bezierCurveTo(ux(0.01), vy(-dn * 1.2), ux(-0.007), vy(-dn * 1.2), ux(inn), vy(innV));
      g.closePath();
    };
    if (p.open > 0.05) {
      g.save();
      almond();
      g.fillStyle = "#f0e8e0";
      g.fill();
      g.clip();
      const ix = ux(-0.0006), iy = vy(0.0012), ir = 0.0082 * K;
      const gr = g.createRadialGradient(ix, iy + ir * 0.3, ir * 0.1, ix, iy, ir);
      const c = new THREE.Color(L.eye);
      gr.addColorStop(0, "#" + c.clone().lerp(new THREE.Color("#ffffff"), 0.35).getHexString());
      gr.addColorStop(0.7, L.eye);
      gr.addColorStop(1, "#1c1614");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(ix, iy, ir, 0, 7);
      g.fill();
      g.fillStyle = "#0c0808";
      g.beginPath();
      g.arc(ix, iy, ir * 0.45, 0, 7);
      g.fill();
      // sombra da pálpebra sobre o globo
      const sg = g.createLinearGradient(0, vy(up), 0, vy(-dn));
      sg.addColorStop(0, "rgba(60,30,30,0.62)");
      sg.addColorStop(0.45, "rgba(60,30,30,0)");
      g.fillStyle = sg;
      g.fillRect(0, 0, PX, PX);
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.beginPath();
      g.arc(ix + ir * 0.36, iy - ir * 0.38, ir * 0.24, 0, 7);
      g.fill();
      g.restore();
    }
    // pálpebra de cima (traço grosso que afina pra dentro), cílios no feminino, linha de baixo
    g.lineCap = "round";
    g.lineJoin = "round";
    const lid = (dy: number, lw: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = lw * K;
      g.beginPath();
      g.moveTo(ux(inn), vy(innV + dy));
      g.bezierCurveTo(ux(-0.008), vy(up * 1.25 + dy - (p.open < 0.05 ? 0.003 : 0)), ux(0.009), vy(up * 1.2 + dy - (p.open < 0.05 ? 0.003 : 0)), ux(w + 0.001), vy(outV + dy));
      g.stroke();
    };
    lid(0.004, 0.0014, "rgba(110,55,35,0.55)");
    lid(0.0003, L.female ? 0.0026 : 0.0021, "#24130e");
    if (L.female) {
      g.strokeStyle = "#24130e";
      g.lineWidth = 0.0016 * K;
      for (const [u, v, l] of [[w, outV, 0.006], [w - 0.004, up * 0.55, 0.005], [w - 0.008, up * 0.85, 0.004]]) {
        g.beginPath();
        g.moveTo(ux(u), vy(v));
        g.lineTo(ux(u + l * 0.9), vy(v + l * 0.75));
        g.stroke();
      }
    }
    g.strokeStyle = "rgba(90,40,28,0.6)";
    g.lineWidth = 0.001 * K;
    g.beginPath();
    g.moveTo(ux(inn), vy(innV));
    g.bezierCurveTo(ux(-0.007), vy(-dn * 1.2), ux(0.01), vy(-dn * 1.2), ux(w), vy(outV));
    g.stroke();
    // sobrancelha: base cheia + fios
    const by = 0.0185 + p.lift, th = L.female ? 0.0024 : 0.0042;
    const bv = (t: number) => by - p.tilt * (1 - t) * 1.3 + p.tilt * t * 0.7 + Math.sin(t * Math.PI * 0.85) * (L.female ? 0.0045 : 0.003);
    const bu = (t: number) => -0.021 + t * 0.045;
    g.fillStyle = L.brow;
    g.beginPath();
    for (let i = 0; i <= 12; i++) g.lineTo(ux(bu(i / 12)), vy(bv(i / 12) + th * (0.75 - 0.55 * (i / 12) ** 2)));
    for (let i = 12; i >= 0; i--) g.lineTo(ux(bu(i / 12)), vy(bv(i / 12) - th * (0.75 - 0.65 * (i / 12) ** 2)));
    g.closePath();
    g.fill();
    g.strokeStyle = L.brow;
    g.lineWidth = 0.0009 * K;
    for (let i = 0; i < 16; i++) {
      const t = i / 16;
      g.beginPath();
      g.moveTo(ux(bu(t)), vy(bv(t) - th * 0.5));
      g.lineTo(ux(bu(t) + 0.0045), vy(bv(t) + th * (1.15 - 0.6 * t)));
      g.stroke();
    }
  }
  // lábios pintados: cheios no feminino, discretos no masculino
  {
    const c = new THREE.Color(L.lip), rgb = "#" + c.getHexString(), mw = L.female ? 0.0205 : 0.024, my = 0.0555, o = 0.0165 * p.mouth;
    g.globalAlpha = L.female ? 0.85 : 0.5;
    g.fillStyle = rgb;
    g.beginPath();
    g.moveTo(X(-mw), Y(my));
    g.quadraticCurveTo(X(-mw * 0.4), Y(my + 0.0068), X(0), Y(my + 0.0044));
    g.quadraticCurveTo(X(mw * 0.4), Y(my + 0.0068), X(mw), Y(my));
    g.quadraticCurveTo(X(mw * 0.45), Y(my - 0.0125 - o * 1.4), X(0), Y(my - 0.012 - o * 1.4));
    g.quadraticCurveTo(X(-mw * 0.45), Y(my - 0.0125 - o * 1.4), X(-mw), Y(my));
    g.fill();
    g.globalAlpha = 1;
    soft(0, my - 0.0065 - o, 0.009, 0.003, "#ffe8dc", 0.35);
  }
  // boca: linha entre os lábios que sobe/desce nos cantos; aberta mostra dentes e língua
  const mw = 0.021 + p.mouth * 0.002, my = 0.0555;
  if (p.mouth > 0.1) {
    const o = 0.0165 * p.mouth;
    g.save();
    g.beginPath();
    g.moveTo(X(-mw), Y(my + p.smile * 0.004));
    g.quadraticCurveTo(X(0), Y(my + 0.004), X(mw), Y(my + p.smile * 0.004));
    g.quadraticCurveTo(X(mw * 0.7), Y(my - o * 1.5), X(0), Y(my - o * 1.5));
    g.quadraticCurveTo(X(-mw * 0.7), Y(my - o * 1.5), X(-mw), Y(my + p.smile * 0.004));
    g.closePath();
    g.fillStyle = "#3a0f10";
    g.fill();
    g.clip();
    g.fillStyle = "#f4ece2";
    g.fillRect(X(-mw), Y(my + 0.005), 2 * mw * K, 0.0062 * K);
    soft(0, my - o * 1.3, 0.015, 0.006, "#c0524c", 0.9);
    g.restore();
    g.strokeStyle = "rgba(70,24,20,0.8)";
    g.lineWidth = 0.0012 * K;
    g.stroke();
  } else {
    g.strokeStyle = "rgba(70,26,20,0.75)";
    g.lineWidth = 0.0014 * K;
    g.beginPath();
    g.moveTo(X(-mw), Y(my + p.smile * 0.004));
    g.quadraticCurveTo(X(0), Y(my - p.smile * 0.002), X(mw), Y(my + p.smile * 0.004));
    g.stroke();
  }
}

const cache = new Map<string, { tex: THREE.CanvasTexture; geo: THREE.BufferGeometry }>();
function faceAssets(L: FaceLook) {
  let r = cache.get(L.key);
  if (r) return r;
  const cv = document.createElement("canvas");
  cv.width = PX * ORDER.length;
  cv.height = PX;
  const g = cv.getContext("2d")!;
  ORDER.forEach((e, i) => {
    g.save();
    g.translate(i * PX, 0);
    g.beginPath();
    g.rect(0, 0, PX, PX);
    g.clip();
    paintFace(g, e, L);
    g.restore();
  });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  // malha: cada ponto da grade desce em -Z até encostar na superfície esculpida
  const N = 40;
  const geo = new THREE.PlaneGeometry(X1 - X0, Y1 - Y0, N, N);
  const pos = geo.attributes.position;
  const o = L.origin;
  const front = L.prims.filter((p) => !p.paint);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (X0 + X1) / 2, y = pos.getY(i) + (Y0 + Y1) / 2;
    let z = 0.17;
    for (let k = 0; k < 40; k++) {
      const d = field(front, o.x + x, o.y + y, o.z + z);
      if (d < 0.0006 || z < 0) break;
      z -= Math.max(0.0008, d * 0.8);
    }
    pos.setXYZ(i, x, y, Math.max(z, 0.01) + 0.0014);
  }
  geo.computeVertexNormals();
  r = { tex, geo };
  cache.set(L.key, r);
  return r;
}

export class Face {
  mesh: THREE.Mesh;
  expr: Expr = "neutral";
  private tex: THREE.Texture | null = null;
  private mat: THREE.MeshLambertMaterial;
  private key = "";
  private blinkT = 2 + Math.random() * 2;
  private blinking = 0;
  private hold = 0;
  private held: Expr = "neutral";

  constructor(headBone: THREE.Bone) {
    // polygonOffset: a pintura sempre ganha da pele logo atrás dela
    this.mat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false, emissive: "#ffffff", emissiveIntensity: 0.22, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    this.mat.defines = { CHAR: "" }; // mesma profundidade do corpo inclinado (materials.ts)
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat);
    this.mesh.layers.set(LAYER_FX);
    this.mesh.renderOrder = 1;
    this.mesh.visible = false;
    headBone.add(this.mesh);
  }

  setLook(L: FaceLook) {
    if (L.key === this.key) return;
    this.key = L.key;
    const a = faceAssets(L);
    this.mesh.geometry = a.geo;
    this.tex = a.tex.clone();
    this.tex.repeat.set(1 / ORDER.length, 1);
    this.tex.needsUpdate = true;
    this.mat.map = this.mat.emissiveMap = this.tex;
    this.mat.needsUpdate = true;
    this.mesh.visible = true;
    this.set(this.expr);
  }

  private set(e: Expr) {
    this.expr = e;
    this.tex?.offset.set(ORDER.indexOf(e) / ORDER.length, 0);
  }

  // expressão momentânea (ex.: grito numa skill) que dura `t` segundos
  flash(e: Expr, t: number) {
    this.held = e;
    this.hold = t;
  }

  // `mood` = expressão do estado atual; o rosto pisca sozinho por cima dela
  update(dt: number, mood: Expr) {
    this.hold = Math.max(0, this.hold - dt);
    this.blinkT -= dt;
    if (this.blinkT <= 0) {
      this.blinking = 0.12;
      this.blinkT = 2.2 + Math.random() * 3;
    }
    this.blinking = Math.max(0, this.blinking - dt);
    let e = this.hold > 0 ? this.held : mood;
    if (this.blinking > 0 && (e === "neutral" || e === "angry")) e = "blink";
    if (e !== this.expr) this.set(e);
  }
}
