import * as THREE from "three";
import { LAYER_FX } from "./render";
import { field } from "./sculpt";
import type { FaceLook } from "./gear";

// =============================================================================
// Rosto pintado: um atlas de expressões desenhado em alta resolução (olho com íris, pálpebra
// e brilho, sobrancelha cheia, corado), aplicado numa malha fina que é
// projetada na superfície esculpida da cabeça — a pintura acompanha nariz, órbita e barba.
// Trocar de expressão = trocar a célula do atlas (piscar, raiva, dor, grito, alegria).
// =============================================================================

export type Expr = "neutral" | "blink" | "angry" | "hurt" | "shout" | "happy";
const ORDER: Expr[] = ["neutral", "blink", "angry", "hurt", "shout", "happy"];

const PX = 320; // pixels por célula
const X0 = -0.088, X1 = 0.088, Y0 = 0.02, Y1 = 0.196; // janela do rosto no osso da cabeça (m)
const K = PX / (X1 - X0);
const EX = 0.0415, EY = 0.127; // centro do olho

// abertura (0–1), inclinação da sobrancelha, altura da sobrancelha, boca aberta
const POSE: Record<Expr, { open: number; tilt: number; lift: number; mouth: number; smile: number }> = {
  neutral: { open: 1, tilt: -0.0022, lift: 0, mouth: 0, smile: 0.35 },
  blink: { open: 0, tilt: -0.0022, lift: -0.001, mouth: 0, smile: 0.35 },
  angry: { open: 0.78, tilt: 0.0058, lift: -0.0045, mouth: 0.18, smile: -0.5 },
  hurt: { open: 0.12, tilt: -0.005, lift: -0.002, mouth: 0.45, smile: -0.7 },
  shout: { open: 1, tilt: 0.005, lift: -0.001, mouth: 1, smile: 0 },
  happy: { open: 0.82, tilt: -0.001, lift: 0.003, mouth: 0.3, smile: 1 },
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
    soft(q * EX, EY + 0.006, 0.032, 0.02, dark, 0.2); // órbita
    soft(q * 0.058, 0.09, 0.027, 0.018, "#f0604a", (L.female ? 0.5 : 0.3) * L.claro); // bochecha corada
    soft(q * 0.013, 0.0775, 0.008, 0.005, "#7a3420", 0.5); // narina
  }
  soft(0, 0.0765, 0.02, 0.006, dark, 0.35);

  for (const q of [1, -1]) {
    // coordenadas do olho: u pra fora do rosto, v pra cima
    const E = L.female ? 1.2 : 1.07;
    const ux = (u: number) => X(q * (EX + u * E)), vy = (v: number) => Y(EY + v * E);
    // olho grande e limpo, de desenho animado: uma forma, uma íris, um brilho
    const w = 0.0225, up = 0.0145 * p.open, dn = 0.0088 * (0.35 + 0.65 * p.open);
    const inn = -0.0195, innV = -0.0028, outV = L.female ? 0.0042 : 0.0012;
    const almond = () => {
      g.beginPath();
      g.moveTo(ux(inn), vy(innV));
      g.bezierCurveTo(ux(-0.012), vy(up * 1.3), ux(0.012), vy(up * 1.3), ux(w), vy(outV));
      g.bezierCurveTo(ux(0.012), vy(-dn * 1.3), ux(-0.01), vy(-dn * 1.3), ux(inn), vy(innV));
      g.closePath();
    };
    if (p.open > 0.05) {
      g.save();
      almond();
      g.fillStyle = "#fffaf2";
      g.fill();
      g.clip();
      const ix = ux(-0.0022), iy = vy(0.001), ir = 0.0121 * E * K;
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
      g.arc(ix, iy, ir * 0.5, 0, 7);
      g.fill();
      // sombra da pálpebra sobre o globo
      const sg = g.createLinearGradient(0, vy(up), 0, vy(-dn));
      sg.addColorStop(0, "rgba(60,30,30,0.4)");
      sg.addColorStop(0.34, "rgba(60,30,30,0)");
      g.fillStyle = sg;
      g.fillRect(0, 0, PX, PX);
      g.fillStyle = "rgba(255,255,255,0.95)";
      g.beginPath();
      g.arc(ix + ir * 0.36, iy - ir * 0.36, ir * 0.3, 0, 7);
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
      g.bezierCurveTo(ux(-0.012), vy(up * 1.3 + dy - (p.open < 0.05 ? 0.005 : 0)), ux(0.012), vy(up * 1.3 + dy - (p.open < 0.05 ? 0.005 : 0)), ux(w + 0.001), vy(outV + dy));
      g.stroke();
    };
    lid(0.0003, L.female ? 0.0042 : 0.0034, "#24130e");
    if (L.female) {
      g.strokeStyle = "#24130e";
      g.lineWidth = 0.0026 * K;
      for (const [u, v, l] of [[w, outV, 0.0075], [w - 0.005, up * 0.62, 0.006]]) {
        g.beginPath();
        g.moveTo(ux(u), vy(v));
        g.lineTo(ux(u + l * 0.9), vy(v + l * 0.75));
        g.stroke();
      }
    }
    g.strokeStyle = "rgba(90,40,28,0.45)";
    g.lineWidth = 0.0012 * K;
    g.beginPath();
    g.moveTo(ux(inn), vy(innV));
    g.bezierCurveTo(ux(-0.01), vy(-dn * 1.3), ux(0.012), vy(-dn * 1.3), ux(w), vy(outV));
    g.stroke();
    // sobrancelha: base cheia + fios
    const by = (L.female ? 0.0262 : 0.0258) + p.lift * (L.female ? 0.8 : 1.6), th = L.female ? 0.0027 : 0.0062, tl = p.tilt * (L.female ? 0.5 : 1);
    const bv = (t: number) => by - tl * (1 - t) * 1.3 + tl * t * 0.7 + Math.sin(t * Math.PI * 0.85) * (L.female ? 0.0045 : 0.003);
    const bu = (t: number) => -0.024 + t * 0.049;
    g.fillStyle = L.brow;
    g.beginPath();
    for (let i = 0; i <= 12; i++) g.lineTo(ux(bu(i / 12)), vy(bv(i / 12) + th * (0.75 - 0.55 * (i / 12) ** 2)));
    for (let i = 12; i >= 0; i--) g.lineTo(ux(bu(i / 12)), vy(bv(i / 12) - th * (0.75 - 0.65 * (i / 12) ** 2)));
    g.closePath();
    g.fill();
  }
  if (L.marca && L.marca !== "nenhuma") {
    g.lineCap = "round";
    const traco = (l: [number, number][], w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w * K; g.beginPath(); l.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
    if (L.marca === "cicatriz") {
      // corta a sobrancelha e desce pela bochecha: vinco escuro com a beira clara
      const l: [number, number][] = [[0.03, 0.17], [0.034, 0.156], [0.0385, 0.146]], b: [number, number][] = [[0.045, 0.113], [0.05, 0.098], [0.051, 0.082]];
      for (const q of [l, b]) traco(q, 0.0042, "rgba(214,140,120,0.75)"), traco(q, 0.0018, "rgba(120,48,40,0.8)");
    } else if (L.marca === "sardas") {
      for (let i = 0; i < 34; i++) { const u = ((i * 0.618) % 1) * 2 - 1, v = (i * 0.754) % 1; soft(u * 0.062, 0.088 + v * 0.026 - Math.abs(u) * 0.006, 0.0022, 0.0022, "#8a4a2a", 0.75); }
    } else if (L.marca === "pintura") {
      const t = "rgba(46,92,140,0.82)";
      for (const q of [1, -1]) for (const [k, w] of [[0, 0.0062], [1, 0.0046]] as [number, number][]) traco([[q * 0.03, 0.102 - k * 0.0125], [q * 0.052, 0.098 - k * 0.0125], [q * (0.071 - k * 0.004), 0.09 - k * 0.0125]], w, t);
      traco([[0, 0.187], [0, 0.166]], 0.006, t);
    } else {
      const t = "rgba(110,60,42,0.42)";
      for (const q of [1, -1]) traco([[q * 0.02, 0.082], [q * 0.032, 0.073], [q * 0.0355, 0.063]], 0.0016, t), traco([[q * 0.0655, 0.129], [q * 0.074, 0.134]], 0.0013, t), traco([[q * 0.0655, 0.1245], [q * 0.074, 0.121]], 0.0013, t), traco([[q * 0.027, 0.108], [q * 0.042, 0.1035], [q * 0.056, 0.108]], 0.0014, t);
      for (const y of [0.171, 0.179]) traco([[-0.034, y], [0, y + 0.002], [0.034, y]], 0.0014, t);
    }
  }
  // lábios: o de cima em arco, mais escuro; o de baixo cheio, com brilho; e a sombra dele no queixo
  const my = 0.0605;
  {
    const rgb = "#" + new THREE.Color(L.lip).getHexString(), mw = L.female ? 0.0195 : 0.0235, o = 0.0165 * p.mouth, a1 = L.female ? 0.0066 : 0.0046, a2 = L.female ? 0.0088 : 0.0068, dc = p.smile * 0.0022;
    const labio = (cor: string, alfa: number, f: () => void) => { g.globalAlpha = alfa; g.fillStyle = cor; g.beginPath(); f(); g.closePath(); g.fill(); g.globalAlpha = 1; };
    labio(rgb, L.female ? 0.95 : 0.62, () => { g.moveTo(X(-mw), Y(my + dc)); g.quadraticCurveTo(X(-mw * 0.5), Y(my + a1 * 1.15), X(-mw * 0.17), Y(my + a1)); g.quadraticCurveTo(X(0), Y(my + a1 * 0.55), X(mw * 0.17), Y(my + a1)); g.quadraticCurveTo(X(mw * 0.5), Y(my + a1 * 1.15), X(mw), Y(my + dc)); g.quadraticCurveTo(X(0), Y(my - 0.0016), X(-mw), Y(my + dc)); });
    labio(rgb, L.female ? 0.8 : 0.5, () => { g.moveTo(X(-mw * 0.94), Y(my + dc * 0.8)); g.quadraticCurveTo(X(0), Y(my - 0.001), X(mw * 0.94), Y(my + dc * 0.8)); g.quadraticCurveTo(X(mw * 0.5), Y(my - a2 * 1.25 - o * 1.4), X(0), Y(my - a2 * 1.2 - o * 1.4)); g.quadraticCurveTo(X(-mw * 0.5), Y(my - a2 * 1.25 - o * 1.4), X(-mw * 0.94), Y(my + dc * 0.8)); });
    soft(0, my - a2 * 0.55 - o, 0.0095, 0.0028, "#ffece2", L.female ? 0.5 : 0.28);
    soft(0, my - a2 * 1.9 - o * 1.3, 0.017, 0.0042, dark, 0.34);
    for (const q of [1, -1]) soft(q * (mw + 0.001), my + dc, 0.0045, 0.0045, dark, 0.45);
  }
  // boca: linha entre os lábios que sobe/desce nos cantos; aberta mostra dentes e língua
  const mw = (L.female ? 0.0185 : 0.0225) + p.mouth * 0.002;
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
    g.lineWidth = (L.female ? 0.0015 : 0.002) * K;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(X(-mw), Y(my + p.smile * 0.0058));
    g.bezierCurveTo(X(-mw * 0.4), Y(my - 0.0008 - p.smile * 0.004), X(-mw * 0.2), Y(my + 0.0006 - p.smile * 0.002), X(0), Y(my - 0.0006 - p.smile * 0.002));
    g.bezierCurveTo(X(mw * 0.2), Y(my + 0.0006 - p.smile * 0.002), X(mw * 0.4), Y(my - 0.0008 - p.smile * 0.004), X(mw), Y(my + p.smile * 0.0058));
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
  const N = 60;
  const geo = new THREE.PlaneGeometry(X1 - X0, Y1 - Y0, N, N);
  const pos = geo.attributes.position;
  const o = L.origin;
  const front = L.prims.filter((p) => !p.paint);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + (X0 + X1) / 2, y = pos.getY(i) + (Y0 + Y1) / 2;
    // desce até encostar DE VERDADE. Rente ao nariz a distância é pequena e o passo também: parar por número de passos deixava a boca no ar
    let z = 0.17;
    while (z > 0) {
      const d = field(front, o.x + x, o.y + y, o.z + z);
      if (d < 0.0005) break;
      z -= Math.max(0.0012, d * 0.85);
    }
    pos.setXYZ(i, x, y, Math.max(z, 0.01) + 0.0017);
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
    this.tex?.dispose();
    this.tex = a.tex.clone();
    this.tex.repeat.set(1 / ORDER.length, 1);
    this.tex.version = 1; // mesma imagem: aproveita a que já está na placa, sem mandar 2,5 MB de novo a cada pessoa que aparece
    this.mat.map = this.mat.emissiveMap = this.tex;
    this.mat.needsUpdate = true;
    this.mesh.visible = true;
    this.set(this.expr);
  }

  // quem saiu de vista devolve o rosto pra placa
  dispose() {
    this.tex?.dispose();
    this.mat.dispose();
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
