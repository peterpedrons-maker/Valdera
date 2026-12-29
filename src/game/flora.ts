import * as THREE from "three";
import { DETAIL } from "./detail";
import { merge, rng, surfOf } from "./props";
import { SURF, SURF_M, TRI } from "./surface";

// Vegetação feita de "cartões": quadrados com folhas recortadas (alpha test), como nos MMOs 3D.
// Um atlas só (4 × 4 células de 512 px, pintado por código) serve pra tudo: copa, ramo de
// pinheiro, samambaia, capim, trigo, flores, hera... As células de folha são cinza (a cor vem do
// vértice, então cada árvore tem a própria paleta); as de flor já vêm coloridas.

type V3 = [number, number, number];

export const CELL = {
  oak: 0,
  spray: 1,
  needle: 2,
  birch: 3,
  fern: 4,
  grass: 5,
  tall: 6,
  wheat: 7,
  daisy: 8,
  poppy: 9,
  lavender: 10,
  mixed: 11,
  ivy: 12,
  cattail: 13,
  broad: 14,
  willow: 15,
} as const;

const C = 512;
const N = C * 4;

// ------------------------------------------------------------------ pintura das células
type Ctx = CanvasRenderingContext2D;
const g8 = (v: number, a = 1) => {
  const q = Math.max(0, Math.min(255, Math.round(v)));
  return `rgba(${q},${q},${q},${a})`;
};

// folha com ponta: base em (x, y), comprimento l, largura w, direção `rot` (0 = pra cima)
function leaf(ctx: Ctx, x: number, y: number, l: number, w: number, rot: number, fill: string, rib = "rgba(255,255,255,0.28)") {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-w * 0.7, -l * 0.25, -w * 0.5, -l * 0.75, 0, -l);
  ctx.bezierCurveTo(w * 0.5, -l * 0.75, w * 0.7, -l * 0.25, 0, 0);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = "rgba(20,20,20,0.35)";
  ctx.lineWidth = l < 44 ? 1 : 1.8;
  ctx.stroke();
  // pintura: metade no sol, metade na sombra
  if (l > 30) {
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(w * 0.7, -l * 0.25, w * 0.5, -l * 0.75, 0, -l);
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fill();
  }
  ctx.strokeStyle = rib;
  ctx.lineWidth = l < 44 ? 1 : 1.6;
  ctx.beginPath();
  ctx.moveTo(0, -l * 0.05);
  ctx.lineTo(0, -l * 0.88);
  ctx.stroke();
  ctx.restore();
}

// lâmina de capim: polígono que afina e curva, com degradê da base pra ponta
function blade(ctx: Ctx, x: number, h: number, w: number, bend: number, lo: string, hi: string) {
  const g = ctx.createLinearGradient(0, C, 0, C - h);
  g.addColorStop(0, lo);
  g.addColorStop(1, hi);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.moveTo(x - w / 2, C);
  ctx.quadraticCurveTo(x - w / 2 + bend * 0.15, C - h * 0.6, x + bend, C - h);
  ctx.quadraticCurveTo(x + w / 2 + bend * 0.25, C - h * 0.55, x + w / 2, C);
  ctx.fill();
  return [x + bend, C - h] as const;
}

type Painter = (ctx: Ctx, r: () => number) => void;

function clump(count: number, len: [number, number], rad: number): Painter {
  return (ctx, r) => {
    ctx.strokeStyle = g8(70);
    ctx.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 6.28 + r() * 0.4;
      ctx.beginPath();
      ctx.moveTo(C / 2, C / 2);
      ctx.lineTo(C / 2 + Math.cos(a) * rad * 0.8, C / 2 + Math.sin(a) * rad * 0.8);
      ctx.stroke();
    }
    // do fundo (escuro, na borda) pra frente (claro)
    for (let i = 0; i < count; i++) {
      const k = i / count;
      const a = r() * 6.28, d = Math.sqrt(r()) * rad * (1 - k * 0.25);
      const x = C / 2 + Math.cos(a) * d, y = C / 2 + Math.sin(a) * d;
      const l = len[0] + r() * (len[1] - len[0]);
      // as folhas apontam pra fora do cacho, com um pouco de desordem
      const rot = Math.atan2(Math.cos(a), -Math.sin(a)) + (r() - 0.5) * 1.8;
      leaf(ctx, x, y, l, l * (0.66 + r() * 0.16), rot, g8(150 + k * 70 + r() * 14), "rgba(255,255,255,0.12)");
    }
  };
}

const PAINT: Painter[] = [
  // 0 oak: cacho de folha graúda (a mesma escala de folha em toda copa do jogo)
  clump(135, [62, 98], 196),
  // 1 spray: ramo com folhas dos dois lados, subindo
  (ctx, r) => {
    for (let b = 0; b < 7; b++) {
      const x0 = C / 2 + (r() - 0.5) * 60, x1 = 70 + (b / 6) * (C - 140), top = 40 + r() * 90 + Math.abs(b - 3) * 26;
      ctx.strokeStyle = g8(80);
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x0, C);
      ctx.quadraticCurveTo((x0 + x1) / 2, C * 0.55, x1, top);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const t = 0.12 + (i / 9) * 0.88;
        const mx = (x0 + x1) / 2, my = C * 0.55;
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * mx + t * t * x1;
        const y = (1 - t) ** 2 * C + 2 * (1 - t) * t * my + t * t * top;
        const side = i % 2 ? 1 : -1;
        leaf(ctx, x, y, 78 + r() * 34, 40 + r() * 12, side * (0.75 + r() * 0.5) + (x1 - x0) / 420, g8(140 + t * 70 + r() * 40));
      }
      leaf(ctx, x1, top + 24, 80, 40, (x1 - x0) / 420, g8(240));
    }
  },
  // 2 needle: ramo de pinheiro visto de cima (base embaixo, ponta em cima)
  (ctx, r) => {
    const twig = (x0: number, y0: number, x1: number, y1: number, nl: number, v: number) => {
      const len = Math.hypot(x1 - x0, y1 - y0), dx = (x1 - x0) / len, dy = (y1 - y0) / len;
      ctx.lineCap = "round";
      for (let s = 0; s < len; s += 8.5) {
        const t = s / len;
        for (const side of [-1, 1]) {
          const a = 0.75 + r() * 0.35;
          const nx = dx * Math.cos(a) - dy * side * Math.sin(a), ny = dy * Math.cos(a) + dx * side * Math.sin(a);
          const l = nl * (0.75 + r() * 0.5) * (1 - t * 0.35);
          ctx.strokeStyle = g8(v - 30 + t * 60 + r() * 36);
          ctx.lineWidth = 7.5 + r() * 3;
          ctx.beginPath();
          ctx.moveTo(x0 + dx * s, y0 + dy * s);
          ctx.lineTo(x0 + dx * s + nx * l, y0 + dy * s + ny * l);
          ctx.stroke();
        }
      }
      ctx.strokeStyle = g8(95);
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.lineTo(x1, y1);
      ctx.stroke();
    };
    const cx = C / 2;
    for (let i = 0; i < 11; i++) {
      const t = i / 11;
      const y = C - 26 - t * (C - 90);
      const l = (1 - t * 0.72) * 215 * (0.86 + r() * 0.2);
      for (const side of [-1, 1]) twig(cx, y, cx + side * l * 0.93, y - l * 0.52, 27, 160 + r() * 30);
    }
    twig(cx, C, cx, 34, 30, 190);
  },
  // 3 birch: raminhos pendurados com folha pequena
  (ctx, r) => {
    for (let b = 0; b < 15; b++) {
      const x0 = C / 2 + (r() - 0.5) * 260, x1 = x0 + (r() - 0.5) * 190, y0 = 40 + r() * 130, y1 = Math.min(C - 24, y0 + 190 + r() * 210);
      ctx.strokeStyle = g8(95);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(x1, (y0 + y1) / 2 - 40, x1, y1);
      ctx.stroke();
      for (let i = 0; i < 9; i++) {
        const t = i / 8;
        const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * x1 + t * t * x1 + (r() - 0.5) * 30;
        const y = y0 + (y1 - y0) * t + (r() - 0.5) * 14;
        const l = 46 + r() * 20;
        leaf(ctx, x, y, l, l * 0.8, Math.PI + (r() - 0.5) * 2, g8(170 + r() * 55), "rgba(255,255,255,0.12)");
      }
    }
  },
  // 4 fern: fronde
  (ctx, r) => {
    const cx = C / 2;
    for (let i = 0; i < 17; i++) {
      const t = i / 17;
      const y = C - 24 - t * (C - 60);
      const l = Math.sin(Math.min(1, t * 1.7 + 0.18) * Math.PI * 0.5) * (1 - t) ** 0.72 * 235 + 10;
      for (const side of [-1, 1]) leaf(ctx, cx, y, l, 24 + l * 0.13, side * (1.12 + t * 0.1), g8(145 + t * 75 + r() * 30), "rgba(255,255,255,0.18)");
    }
    ctx.strokeStyle = g8(215);
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, C);
    ctx.lineTo(cx, 34);
    ctx.stroke();
  },
  // 5 grass: touceira
  (ctx, r) => {
    // poucas folhas, largas: pincelada, e não fio
    for (let i = 0; i < 17; i++) {
      const k = i / 17;
      const x = 96 + (((i * 7) % 17) / 16) * (C - 192) + (r() - 0.5) * 20;
      const h = (210 + r() * 260) * (1 - Math.abs(x - C / 2) / C * 1.1);
      blade(ctx, x, h, 34 + r() * 14, (r() - 0.5) * 170 + (x - C / 2) * 0.35, g8(165 + k * 40), g8(195 + k * 35 + r() * 25));
    }
  },
  // 6 tall: capim alto com espiguetas
  (ctx, r) => {
    for (let i = 0; i < 12; i++) {
      const x = 100 + r() * (C - 200), h = 190 + r() * 180;
      blade(ctx, x, h, 28 + r() * 10, (r() - 0.5) * 170, g8(165), g8(205 + r() * 40));
    }
    for (let i = 0; i < 7; i++) {
      const x = 110 + (i / 6) * (C - 220), h = 330 + r() * 150;
      const [tx, ty] = blade(ctx, x, h, 11, (r() - 0.5) * 150, g8(130), g8(225));
      for (let k = 0; k < 9; k++) leaf(ctx, tx + (r() - 0.5) * 12, ty + k * 11, 28, 16, (k % 2 ? 1 : -1) * 0.5, g8(225 + r() * 30));
    }
  },
  // 7 wheat: espigas
  (ctx, r) => {
    for (let i = 0; i < 15; i++) {
      const x = 70 + (i / 14) * (C - 140) + (r() - 0.5) * 24, h = 300 + r() * 120;
      const bend = (r() - 0.5) * 110;
      if (r() < 0.6) blade(ctx, x + 8, h * 0.55, 13, (r() - 0.5) * 190, g8(120), g8(190));
      const [tx, ty] = blade(ctx, x, h, 9, bend, g8(130), g8(215));
      const a = Math.atan2(bend, h) * 1.6;
      ctx.save();
      ctx.translate(tx, ty + 10);
      ctx.rotate(a);
      ctx.strokeStyle = g8(235, 0.9);
      ctx.lineWidth = 2;
      for (let k = 0; k < 8; k++) {
        for (const s of [-1, 1]) {
          leaf(ctx, s * 3, -k * 10, 23, 13, s * 0.42, g8(205 + r() * 50), "rgba(90,90,90,0.35)");
          ctx.beginPath();
          ctx.moveTo(s * 5, -k * 10 - 12);
          ctx.lineTo(s * 15, -k * 10 - 48);
          ctx.stroke();
        }
      }
      leaf(ctx, 0, -78, 23, 13, 0, g8(250));
      ctx.restore();
    }
  },
  // 8 daisy: margaridas
  flowers((ctx, x, y, r) => {
    const R = 42 + r() * 12;
    for (let k = 0; k < 8; k++) leaf(ctx, x, y, R, 25, (k / 8) * 6.28, r() < 0.5 ? "#ffffff" : "#eef0fa", "rgba(120,130,170,0.25)");
    ctx.fillStyle = "#ffc832";
    ctx.beginPath();
    ctx.arc(x, y, 14, 0, 7);
    ctx.fill();
  }, 6),
  // 9 poppy: papoulas
  flowers((ctx, x, y, r) => {
    const R = 42 + r() * 12;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.28 + 0.3;
      ctx.fillStyle = k % 2 ? "#e8321e" : "#ff5230";
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * R * 0.45, y + Math.sin(a) * R * 0.36, R * 0.62, R * 0.52, a, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = "#2a1420";
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, 7);
    ctx.fill();
  }, 6),
  // 10 lavender
  (ctx, r) => {
    for (let i = 0; i < 11; i++) blade(ctx, 90 + r() * (C - 180), 130 + r() * 120, 26, (r() - 0.5) * 100, "#4a6a48", "#8aa886");
    for (let i = 0; i < 9; i++) {
      const x = 80 + (i / 8) * (C - 160), h = 270 + r() * 180;
      const [tx, ty] = blade(ctx, x, h, 12, (r() - 0.5) * 90, "#5a7a50", "#7a9a70");
      for (let k = 0; k < 17; k++) {
        const s = k % 2 ? 1 : -1;
        ctx.fillStyle = ["#7f69b0", "#9682c4", "#6c579c", "#ab9ad2"][Math.floor(r() * 4)];
        ctx.beginPath();
        ctx.ellipse(tx + s * (7 + r() * 6) * (0.5 + k / 17), ty + k * 9, 14, 10, 0, 0, 7);
        ctx.fill();
      }
    }
  },
  // 11 mixed: botões amarelos e campânulas azuis
  flowers((ctx, x, y, r) => {
    const blue = r() < 0.45;
    const R = blue ? 32 : 36;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * 6.28 + r() * 0.2;
      ctx.fillStyle = blue ? (k % 2 ? "#5a82f0" : "#7aa2ff") : k % 2 ? "#ffd028" : "#ffe468";
      ctx.beginPath();
      ctx.ellipse(x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, R * 0.55, R * 0.42, a, 0, 7);
      ctx.fill();
    }
    ctx.fillStyle = blue ? "#f4f6ff" : "#e08a18";
    ctx.beginPath();
    ctx.arc(x, y, 10, 0, 7);
    ctx.fill();
  }, 8),
  // 12 ivy: hera caindo (densa em cima, rala embaixo)
  (ctx, r) => {
    for (let b = 0; b < 15; b++) {
      const x0 = 24 + (b / 14) * (C - 48), len = 150 + r() * 330;
      let x = x0;
      for (let y = -8; y < len; y += 34) {
        x += (r() - 0.5) * 16;
        const l = 60 + r() * 24;
        leaf(ctx, x + (r() - 0.5) * 34, y, l, l * 0.85, Math.PI + (r() - 0.5) * 1.7, g8(130 + r() * 110));
      }
    }
  },
  // 13 cattail: taboas
  (ctx, r) => {
    for (let i = 0; i < 12; i++) blade(ctx, 110 + r() * (C - 220), 240 + r() * 230, 28 + r() * 9, (r() - 0.5) * 210, "#38561f", r() < 0.5 ? "#8fb050" : "#a8c462");
    for (let i = 0; i < 5; i++) {
      const [tx, ty] = blade(ctx, 150 + r() * (C - 300), 390 + r() * 80, 7, (r() - 0.5) * 80, "#4a6a2a", "#7a8a44");
      ctx.fillStyle = "#6a3e20";
      ctx.beginPath();
      ctx.roundRect(tx - 9, ty + 12, 18, 78, 9);
      ctx.fill();
      ctx.fillStyle = "#8a5630";
      ctx.fillRect(tx - 5, ty + 18, 5, 62);
    }
  },
  // 14 broad: folhas largas de mata rasteira
  (ctx, r) => {
    for (let i = 0; i < 17; i++) {
      const a = -1.25 + (i / 16) * 2.5 + (r() - 0.5) * 0.2;
      const l = 230 + r() * 190 - Math.abs(a) * 60;
      leaf(ctx, C / 2 + a * 24, C - 6, l, 74 + r() * 28, a, g8(130 + (i % 3) * 32 + r() * 30));
    }
  },
  // 15 willow: cortina de ramos
  (ctx, r) => {
    for (let b = 0; b < 21; b++) {
      const x0 = 24 + (b / 20) * (C - 48);
      const len = C * (0.62 + r() * 0.36);
      ctx.strokeStyle = g8(120);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x0, 0);
      ctx.lineTo(x0 + 8, len);
      ctx.stroke();
      for (let y = 0; y < len; y += 24) {
        const s = r() < 0.5 ? 1 : -1;
        leaf(ctx, x0 + (y / len) * 8, y, 62 + r() * 18, 22, Math.PI + s * (0.3 + r() * 0.35), g8(150 + r() * 95));
      }
    }
  },
];

function flowers(head: (ctx: Ctx, x: number, y: number, r: () => number) => void, n: number): Painter {
  return (ctx, r) => {
    for (let i = 0; i < 11; i++) blade(ctx, 90 + r() * (C - 180), 140 + r() * 150, 30 + r() * 10, (r() - 0.5) * 150, "#3a5a26", r() < 0.5 ? "#7aa04a" : "#90b45a");
    const heads: (readonly [number, number])[] = [];
    for (let i = 0; i < n; i++) heads.push(blade(ctx, 90 + r() * (C - 180), 200 + r() * 220, 12, (r() - 0.5) * 140, "#446a30", "#7a9a50"));
    for (const [x, y] of heads) head(ctx, Math.max(66, Math.min(C - 66, x)), Math.max(66, y), r);
  };
}

let atlas: THREE.DataTexture | null = null;
export function floraAtlas(): THREE.DataTexture {
  if (atlas) return atlas;
  const cv = document.createElement("canvas");
  cv.width = cv.height = C;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  const out = new Uint8Array(N * N * 4);
  PAINT.forEach((paint, i) => {
    ctx.clearRect(0, 0, C, C);
    paint(ctx, rng(i * 131 + 17));
    const px = ctx.getImageData(0, 0, C, C).data;
    // cor média da célula: preenche o transparente (senão a borda da folha fica preta nos mipmaps)
    let r = 0, g = 0, b = 0, n = 0;
    for (let k = 0; k < px.length; k += 16)
      if (px[k + 3] > 200) {
        r += px[k];
        g += px[k + 1];
        b += px[k + 2];
        n++;
      }
    r /= n || 1;
    g /= n || 1;
    b /= n || 1;
    const ox = (i % 4) * C, oy = Math.floor(i / 4) * C;
    for (let y = 0; y < C; y++) {
      let s = y * C * 4, d = ((oy + y) * N + ox) * 4;
      for (let x = 0; x < C; x++, s += 4, d += 4) {
        const a = px[s + 3];
        // borda da célula sempre transparente (não vaza pra vizinha)
        const edge = x < 3 || x > C - 4 || (y < 3 && i !== CELL.ivy && i !== CELL.willow);
        if (a < 8 || edge) {
          out[d] = r;
          out[d + 1] = g;
          out[d + 2] = b;
          out[d + 3] = 0;
        } else {
          out[d] = px[s];
          out[d + 1] = px[s + 1];
          out[d + 2] = px[s + 2];
          out[d + 3] = a;
        }
      }
    }
  });
  atlas = new THREE.DataTexture(out, N, N);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.magFilter = THREE.LinearFilter;
  atlas.minFilter = THREE.LinearMipmapLinearFilter;
  atlas.generateMipmaps = true;
  atlas.anisotropy = 4;
  atlas.needsUpdate = true;
  return atlas;
}

// ------------------------------------------------------------------ acumulador de cartões
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
export class Cards {
  pos: number[] = [];
  nor: number[] = [];
  col: number[] = [];
  uv: number[] = [];
  tex: number[] = []; // peso do balanço do vento (0 = preso, 1 = solto)

  private vert(p: THREE.Vector3, n: THREE.Vector3, c: THREE.Color, k: number, cell: number, u: number, v: number, w: number) {
    this.pos.push(p.x, p.y, p.z);
    this.nor.push(n.x, n.y, n.z);
    this.col.push(c.r * k, c.g * k, c.b * k);
    this.uv.push(((cell % 4) + 0.006 + u * 0.988) / 4, (Math.floor(cell / 4) + 0.994 - v * 0.988) / 4);
    this.tex.push(w);
  }

  // faixa de `path` (pontos do meio, da base pra ponta) com largura w(t) na direção `side`
  strip(path: THREE.Vector3[], side: THREE.Vector3, w: (t: number) => number, cell: number, color: (t: number) => THREE.Color, normal: (p: THREE.Vector3) => THREE.Vector3, sway: (t: number) => number, u0 = 0, u1 = 1) {
    const n = path.length - 1;
    const rows = path.map((p, i) => {
      const t = i / n, hw = w(t) / 2;
      const l = p.clone().addScaledVector(side, -hw * (u0 === 0.5 ? 0 : 1)), r = p.clone().addScaledVector(side, hw * (u1 === 0.5 ? 0 : 1));
      return { t, l, r, c: color(t).clone(), nl: normal(l).clone(), nr: normal(r).clone(), s: sway(t) };
    });
    for (let i = 0; i < n; i++) {
      const a = rows[i], b = rows[i + 1];
      this.vert(a.l, a.nl, a.c, 1, cell, u0, a.t, a.s);
      this.vert(a.r, a.nr, a.c, 1, cell, u1, a.t, a.s);
      this.vert(b.r, b.nr, b.c, 1, cell, u1, b.t, b.s);
      this.vert(a.l, a.nl, a.c, 1, cell, u0, a.t, a.s);
      this.vert(b.r, b.nr, b.c, 1, cell, u1, b.t, b.s);
      this.vert(b.l, b.nl, b.c, 1, cell, u0, b.t, b.s);
    }
  }

  // cartão solto centrado em `at`, com os eixos direita/cima dados
  quad(at: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3, w: number, h: number, cell: number, color: (p: THREE.Vector3) => THREE.Color, normal: (p: THREE.Vector3) => THREE.Vector3, sway = 1) {
    this.strip([at.clone().addScaledVector(up, -h / 2), at.clone().addScaledVector(up, h / 2)], right, () => w, cell, () => WHITE, normal, () => sway);
    // cor por vértice (depende da posição): reescreve os 6 últimos
    const n = this.pos.length / 3;
    for (let i = n - 6; i < n; i++) {
      const c = color(_a.set(this.pos[i * 3], this.pos[i * 3 + 1], this.pos[i * 3 + 2]));
      this.col[i * 3] = c.r;
      this.col[i * 3 + 1] = c.g;
      this.col[i * 3 + 2] = c.b;
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.nor, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(this.col, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute("tex", new THREE.Float32BufferAttribute(this.tex, 1));
    return g;
  }
}
const WHITE = new THREE.Color(1, 1, 1);
const UP = new THREE.Vector3(0, 1, 0);

// ------------------------------------------------------------------ tronco e galhos (tubo liso)
// Tubo que segue os pontos, com raio por ponto e normais suaves. `flare` abre a base em raízes.
export function tube(points: V3[], radii: number[], color: string, top: string, seg = 8, flare = 0, tex: number = DETAIL.bark, seed = 1): THREE.BufferGeometry {
  const r = rng(seed * 31 + 7);
  const lobes = Array.from({ length: seg }, () => 0.86 + r() * 0.28);
  const P = points.map((p) => new THREE.Vector3(...p));
  const rings: { p: THREE.Vector3; n: THREE.Vector3 }[][] = [];
  let ref = new THREE.Vector3(1, 0, 0);
  P.forEach((p, i) => {
    const d = _c.copy(P[Math.min(P.length - 1, i + 1)]).sub(P[Math.max(0, i - 1)]).normalize().clone();
    if (Math.abs(d.dot(ref)) > 0.9) ref = new THREE.Vector3(0, 0, 1);
    const u = new THREE.Vector3().crossVectors(d, ref).normalize();
    const v = new THREE.Vector3().crossVectors(d, u).normalize();
    const ring: { p: THREE.Vector3; n: THREE.Vector3 }[] = [];
    for (let k = 0; k < seg; k++) {
      const a = (k / seg) * Math.PI * 2;
      const n = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(v, Math.sin(a));
      let rad = radii[i] * lobes[k];
      if (flare && i === 0) rad *= 1 + flare * (k % 2 ? 1 : 0.35);
      ring.push({ p: p.clone().addScaledVector(n, rad), n });
    }
    rings.push(ring);
  });
  // casca/madeira correm no comprimento; em volta, número inteiro de repetições (sem emenda)
  const code = surfOf(tex), M = code ? SURF_M[code - 1] : 1, suv: number[] = [];
  const around = Math.max(1, Math.round((Math.max(...radii) * 6.28) / M)), u0 = r(), along = [u0];
  for (let i = 1; i < P.length; i++) along.push(along[i - 1] + P[i].distanceTo(P[i - 1]) / M);
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const cb = new THREE.Color(color), ct = new THREE.Color(top), c = new THREE.Color();
  const push = (q: { p: THREE.Vector3; n: THREE.Vector3 }, t: number) => {
    pos.push(q.p.x, q.p.y, q.p.z);
    nor.push(q.n.x, q.n.y, q.n.z);
    c.copy(cb).lerp(ct, t);
    col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < rings.length - 1; i++) {
    const ta = i / (rings.length - 1), tb = (i + 1) / (rings.length - 1);
    for (let k = 0; k < seg; k++) {
      const a = rings[i][k], b = rings[i][(k + 1) % seg], d = rings[i + 1][k], e = rings[i + 1][(k + 1) % seg];
      push(a, ta), push(d, tb), push(b, ta);
      push(b, ta), push(d, tb), push(e, tb);
      const v0 = (k / seg) * around, v1 = ((k + 1) / seg) * around, ua = along[i], ub = along[i + 1];
      suv.push(ua, v0, ub, v0, ua, v1, ua, v1, ub, v0, ub, v1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("suv", new THREE.Float32BufferAttribute(suv, 2));
  g.setAttribute("tex", new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3).fill(code), 1));
  return g;
}

// ------------------------------------------------------------------ copas
export interface Plant {
  wood: THREE.BufferGeometry | null;
  leaves: THREE.BufferGeometry;
}
interface Pal {
  dark: string;
  mid: string;
  light: string;
}
export const PALETTES: Record<string, Pal> = {
  green: { dark: "#21401f", mid: "#4f8038", light: "#93b956" },
  deep: { dark: "#1a3a24", mid: "#3a6e3a", light: "#74a250" },
  lime: { dark: "#3c541e", mid: "#7f9a3a", light: "#c2cf6c" },
  gold: { dark: "#7a5420", mid: "#d09f40", light: "#f4d888" },
  orange: { dark: "#743816", mid: "#d07434", light: "#f4b468" },
  red: { dark: "#5a1c18", mid: "#a8412f", light: "#dc7d50" },
  willow: { dark: "#40602f", mid: "#7ba04e", light: "#bfd482" },
  pine: { dark: "#16372f", mid: "#2f6249", light: "#6f9c64" },
  breu: { dark: "#0f2a26", mid: "#275044", light: "#5c8a62" },
  brejo: { dark: "#26401f", mid: "#567238", light: "#a4b45c" },
  brejoSeco: { dark: "#3a4422", mid: "#75793a", light: "#bcb866" },
  breuAzul: { dark: "#112c33", mid: "#2b5358", light: "#6a968c" },
  pineBlue: { dark: "#173539", mid: "#356163", light: "#77a497" },
  funda: { dark: "#1c3f22", mid: "#3f7c36", light: "#8ec058" }, // Floresta Funda: verde de folha larga, com sol por trás
  fundaClara: { dark: "#33591f", mid: "#6a9c3a", light: "#c2dc72" },
  acacia: { dark: "#4a5224", mid: "#7f8a3c", light: "#c8c86a" }, // Garganta: copa chata, verde de quem economiza água
  acaciaSeca: { dark: "#6a5228", mid: "#a8863e", light: "#e2c474" },
  pinhoNeve: { dark: "#16343c", mid: "#56848e", light: "#e2eef8" }, // Subida do Passo: verde só por dentro, branco na ponta
  pinho: { dark: "#17363a", mid: "#37686a", light: "#a8ccc8" },
  tamarga: { dark: "#5a6444", mid: "#8e9a66", light: "#ccd29a" }, // Salinas: árvore de praia, cinza de sal
  rosa: { dark: "#8a3a5e", mid: "#e488b0", light: "#ffd6e6" }, // só em volta do Galhada
  ferro: { dark: "#2c3626", mid: "#5c6438", light: "#a09a5c" }, // pinho e samambaia de Ferrovale: verde com pó de ferro por cima
  rubro: { dark: "#5a2e1c", mid: "#a86438", light: "#e0a468" },
  dry: { dark: "#5e5030", mid: "#978550", light: "#c9b87c" },
};

const dirRand = (r: () => number) => {
  const a = r() * Math.PI * 2, y = r() * 2 - 1, s = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
};

// cacho de folhas: cartões encostados numa bola, virados pra fora como escamas. A normal é a da
// bola (cada cacho vira um volume arredondado, com lado de sol e lado de sombra) e a cor já vem
// pintada: funda embaixo e nas fendas entre cachos, clara no alto virado pro sol.
const SUNWARD = new THREE.Vector3(0.45, 0.82, 0.32).normalize();
function puff(cards: Cards, c: THREE.Vector3, rad: number, n: number, cell: number, pal: Pal, r: () => number, crown: THREE.Vector3, crownR: number, size = 1.45) {
  const dk = new THREE.Color(pal.dark), md = new THREE.Color(pal.mid), lt = new THREE.Color(pal.light);
  const tint = 0.9 + r() * 0.2, out = new THREE.Color();
  const color = (p: THREE.Vector3) => {
    const own = _b.copy(p).sub(c).divideScalar(rad).dot(SUNWARD), all = _c.copy(p).sub(crown).divideScalar(crownR).dot(SUNWARD);
    const t = Math.max(0, Math.min(1, 0.4 + own * 0.36 + all * 0.26));
    if (t < 0.5) out.copy(dk).lerp(md, t * 2);
    else out.copy(md).lerp(lt, (t - 0.5) * 2);
    return out.multiplyScalar(tint);
  };
  const normal = (p: THREE.Vector3) => _b.copy(p).sub(c).divideScalar(rad).addScaledVector(_c.copy(p).sub(crown).divideScalar(crownR), 0.55).add(new THREE.Vector3(0, 0.25, 0)).normalize().clone();
  const m = Math.round(n * 1.7), golden = 2.39996, a0 = r() * 6.28;
  for (let i = 0; i < m; i++) {
    // direções bem distribuídas; quase nada por baixo (a câmera não vê)
    const y = 1 - (i + 0.5) / m * 1.55, q = Math.sqrt(Math.max(0, 1 - y * y)), a = a0 + i * golden;
    const d = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q);
    const at = c.clone().addScaledVector(d, rad * (0.62 + r() * 0.16));
    const f = dirRand(r).multiplyScalar(0.58).add(d).normalize();
    const right = new THREE.Vector3().crossVectors(UP, f);
    if (right.lengthSq() < 0.01) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(f, right).normalize();
    // gira o cartão no próprio plano: nenhum cacho repete o desenho do vizinho
    const g = r() * 6.28, r2 = right.clone().multiplyScalar(Math.cos(g)).addScaledVector(up, Math.sin(g)), u2 = up.clone().multiplyScalar(Math.cos(g)).addScaledVector(right, -Math.sin(g));
    const s = rad * (size * 0.84 + r() * 0.34);
    cards.quad(at, r2, u2, s, s, cell, color, normal);
  }
}

// carvalho: tronco curvo com raízes, galhos que se dividem e copa larga de cachos soltos
export function oak(seed: number, palName: string, big = false): Plant {
  const r = rng(seed * 977 + 5);
  const pal = PALETTES[palName];
  const cards = new Cards();
  const bark = "#5c4632", barkT = "#8a6c4c";
  const H = 1.35 + r() * 0.35;
  const lean = (r() - 0.5) * 0.3;
  const parts = [tube([[0, -0.12, 0], [lean * 0.1, 0.22, 0], [lean * 0.5, H * 0.6, lean * 0.2], [lean, H, lean * 0.4]], [0.3, 0.2, 0.155, 0.15], bark, barkT, 9, 0.9, DETAIL.bark, seed)];
  const crown = new THREE.Vector3(lean, H + 0.95, lean * 0.4);
  const crownR = 1.45;
  const nb = big ? 7 : 5;
  const ends: { p: THREE.Vector3; s: number }[] = [];
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.28 + r() * 0.6;
    const out = 0.75 + r() * 0.4, rise = 0.35 + r() * 0.55;
    const y0 = H * (0.72 + r() * 0.25);
    const mid: V3 = [lean + Math.cos(a) * out * 0.5, y0 + rise * 0.35, lean * 0.4 + Math.sin(a) * out * 0.5];
    const end: V3 = [lean + Math.cos(a) * out, y0 + rise + 0.25, lean * 0.4 + Math.sin(a) * out];
    parts.push(tube([[lean * 0.8, y0 - 0.08, lean * 0.3], mid, end], [0.1, 0.065, 0.03], bark, barkT, 6, 0, DETAIL.bark, seed + i));
    ends.push({ p: new THREE.Vector3(...end), s: 0.5 + r() * 0.12 });
    // ramo secundário
    const a2 = a + (r() < 0.5 ? 0.7 : -0.7);
    const e2: V3 = [mid[0] + Math.cos(a2) * 0.55, mid[1] + 0.35 + r() * 0.2, mid[2] + Math.sin(a2) * 0.55];
    parts.push(tube([mid, e2], [0.05, 0.02], bark, barkT, 5, 0, DETAIL.bark, seed + i + 20));
    ends.push({ p: new THREE.Vector3(...e2), s: 0.38 + r() * 0.12 });
  }
  parts.push(tube([[lean, H - 0.05, lean * 0.4], [lean * 0.8, H + 0.7, lean * 0.2]], [0.13, 0.04], bark, barkT, 6, 0, DETAIL.bark, seed + 50));
  // copa em cachos redondos de tamanhos diferentes: miolo alto, anel do meio e saia mais baixa
  const cl = (x: number, y: number, z: number, q: number) => puff(cards, new THREE.Vector3(lean + x, H + y, lean * 0.4 + z), q, big ? 9 : Math.round(5 + q * 13), CELL.oak, pal, r, crown, crownR);
  const ring = (k: number, rad: number, y: number, q: number, off: number) => {
    for (let i = 0; i < k; i++) {
      const a = off + (i / k) * 6.283 + (r() - 0.5) * 0.45, d = rad * (0.86 + r() * 0.28);
      cl(Math.cos(a) * d, y + (r() - 0.5) * 0.28, Math.sin(a) * d, q * (0.82 + r() * 0.36));
    }
  };
  if (big) {
    // carvalho gigante: muitos cachos pequenos, pra folha ficar no tamanho das outras árvores
    ring(26, 1.32, 0.42, 0.21, 0.3);
    ring(24, 1.1, 0.66, 0.23, 1.1);
    ring(18, 0.86, 0.9, 0.24, 2.0);
    ring(13, 0.58, 1.1, 0.25, 0.7);
    ring(7, 0.3, 1.24, 0.26, 1.6);
    cl(0, 1.32, 0, 0.26);
  } else {
    ring(8, 1.2, 0.48, 0.46, r() * 6);
    ring(5, 0.7, 1.02, 0.56, r() * 6);
    cl((r() - 0.5) * 0.3, 1.42, (r() - 0.5) * 0.3, 0.62);
  }
  void ends;
  return { wood: merge(parts), leaves: cards.build() };
}

// bétula: tronco fino e claro, folhagem leve pendurada
export function birch(seed: number, palName: string): Plant {
  const r = rng(seed * 613 + 9);
  const pal = PALETTES[palName];
  const cards = new Cards();
  const bark = "#cfc8ba", barkT = "#f2eee2";
  const lean = (r() - 0.5) * 0.35;
  const at = (y: number): V3 => [lean * (y / 3.2) ** 1.6, y, lean * 0.4 * (y / 3.2)];
  const parts = [tube([[0, -0.1, 0], at(0.5), at(1.5), at(2.5), at(3.5)], [0.14, 0.1, 0.082, 0.055, 0.02], bark, barkT, 7, 0.4, DETAIL.plaster, seed)];
  // manchas escuras da casca
  for (let i = 0; i < 9; i++) {
    const y = 0.2 + i * 0.27 + r() * 0.1, p = at(y), a = r() * 6.28, rr = 0.1 - y * 0.018;
    parts.push(tube([[p[0] + Math.cos(a) * rr * 0.55, y - 0.012, p[2] + Math.sin(a) * rr * 0.55], [p[0] + Math.cos(a) * rr * 0.6, y + 0.02, p[2] + Math.sin(a) * rr * 0.6]], [0.055, 0.05], "#3a342e", "#4a423a", 5, 0, DETAIL.none, seed + i));
  }
  const crown = new THREE.Vector3(at(2.5)[0], 2.55, at(2.5)[2]);
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4 + r() * 0.5, y0 = 1.35 + i * 0.24;
    const out = 0.62 - i * 0.045 + r() * 0.15;
    const p0 = at(y0), e: V3 = [p0[0] + Math.cos(a) * out, y0 + 0.42, p0[2] + Math.sin(a) * out];
    parts.push(tube([p0, e], [0.03, 0.01], bark, "#8a7a6a", 5, 0, DETAIL.none, seed + 30 + i));
    puff(cards, new THREE.Vector3(e[0], e[1] - 0.05, e[2]), 0.38 - i * 0.012, 7, CELL.oak, pal, r, crown, 1.25);
    if (i % 3 === 0) puff(cards, new THREE.Vector3(e[0] * 1.12, e[1] - 0.22, e[2] * 1.12), 0.24, 3, CELL.birch, pal, r, crown, 1.25, 1.6);
  }
  puff(cards, new THREE.Vector3(at(3.4)[0], 3.35, at(3.4)[2]), 0.36, 7, CELL.oak, pal, r, crown, 1.25);
  return { wood: merge(parts), leaves: cards.build() };
}

// pinheiro: ramos dobrados em "telhadinho" em andares, caindo na ponta
export function pine(seed: number, palName = "pine"): Plant {
  const r = rng(seed * 389 + 3);
  const pal = PALETTES[palName];
  const cards = new Cards();
  const H = 4.3 + r() * 0.4;
  const wood = tube([[0, -0.12, 0], [0, 0.4, 0], [0.02, H * 0.5, 0.01], [0, H, 0]], [0.2, 0.135, 0.08, 0.012], "#4c3626", "#6e5238", 7, 0.6, DETAIL.bark, seed);
  const dk = new THREE.Color(pal.dark), md = new THREE.Color(pal.mid), lt = new THREE.Color(pal.light), c = new THREE.Color();
  const tiers = 13;
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    const y = 0.72 + t * (H - 0.95);
    const len = (1 - t) ** 0.85 * 1.32 + 0.2;
    const n = Math.round(7 - t * 3);
    const off = r() * 6.28;
    for (let k = 0; k < n; k++) {
      const a = off + (k / n) * 6.28 + (r() - 0.5) * 0.35;
      const L = len * (0.82 + r() * 0.32);
      const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
      const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
      // sobe um pouco no topo, cai embaixo; a ponta levanta
      const droop = 0.42 - t * 0.75;
      const path = [0, 0.5, 1].map((s) => dir.clone().multiplyScalar(0.03 + s * L).setY(y - droop * L * s * (1.25 - 0.4 * s) + r() * 0.02));
      const bright = 0.86 + r() * 0.28;
      const color = (s: number) => {
        const q = s * 0.62 + t * 0.3;
        if (q < 0.5) c.copy(dk).lerp(md, q * 2);
        else c.copy(md).lerp(lt, Math.min(1, (q - 0.5) * 2));
        return c.multiplyScalar(bright);
      };
      const normal = (p: THREE.Vector3) => _b.set(p.x, 0, p.z).normalize().multiplyScalar(0.75).add(new THREE.Vector3(0, 0.75, 0)).normalize();
      const W = L * 0.98 + 0.1;
      // duas metades caindo dos lados do galho
      const sl = side.clone().multiplyScalar(0.86).add(new THREE.Vector3(0, 0.5, 0)).normalize();
      const sr = side.clone().multiplyScalar(0.86).add(new THREE.Vector3(0, -0.5, 0)).normalize();
      cards.strip(path, sl, () => W, CELL.needle, color, normal, (s) => 0.25 + s * 0.6, 0, 0.5);
      cards.strip(path, sr, () => W, CELL.needle, color, normal, (s) => 0.25 + s * 0.6, 0.5, 1);
    }
  }
  // ponteira
  for (let k = 0; k < 2; k++) {
    const s = new THREE.Vector3(k ? 1 : 0, 0, k ? 0 : 1);
    cards.strip([new THREE.Vector3(0, H - 0.5, 0), new THREE.Vector3(0, H + 0.32, 0)], s, () => 0.42, CELL.needle, () => lt, () => UP, () => 0.8);
  }
  return { wood, leaves: cards.build() };
}

// salgueiro da beira do lago: copa baixa e cortinas de ramos até quase a água
export function willow(seed: number): Plant {
  const r = rng(seed * 211 + 1);
  const pal = PALETTES.willow;
  const cards = new Cards();
  const parts = [tube([[0, -0.12, 0], [0.08, 0.3, 0], [0.2, 1.0, 0.1], [0.05, 1.7, 0]], [0.36, 0.25, 0.2, 0.14], "#5a4a36", "#8a7656", 9, 0.8, DETAIL.bark, seed)];
  const crown = new THREE.Vector3(0.05, 2.0, 0);
  const lt = new THREE.Color(pal.light), md = new THREE.Color(pal.mid), dk = new THREE.Color(pal.dark), c = new THREE.Color();
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * 6.28 + r() * 0.3, out = 0.95 + r() * 0.35;
    const e = new THREE.Vector3(Math.cos(a) * out, 2.25 + r() * 0.3, Math.sin(a) * out);
    parts.push(tube([[0.05, 1.55, 0], [e.x * 0.5, 2.3, e.z * 0.5], [e.x, e.y, e.z]], [0.09, 0.05, 0.015], "#5a4a36", "#8a7656", 5, 0, DETAIL.bark, seed + i));
    puff(cards, e.clone().multiplyScalar(0.92).setY(e.y + 0.02), 0.44, 9, CELL.oak, pal, r, crown, 1.5);
    // franjas: tiras estreitas que caem por fora da copa e afinam
    for (let k = 0; k < 4; k++) {
      const a2 = a + (k - 1.5) * 0.19 + (r() - 0.5) * 0.1, o2 = out * (1.05 + r() * 0.22);
      const top = new THREE.Vector3(Math.cos(a2) * o2, e.y + 0.05 - r() * 0.15, Math.sin(a2) * o2);
      const len = 0.8 + r() * 0.65;
      const side = new THREE.Vector3(-Math.sin(a2 + (r() - 0.5) * 0.9), 0, Math.cos(a2)).normalize();
      const path = [0, 0.5, 1].map((q) => top.clone().add(new THREE.Vector3(Math.cos(a2) * 0.2 * Math.sin(q * 2), -len * (1 - q), Math.sin(a2) * 0.2 * Math.sin(q * 2))));
      cards.strip(path, side, () => 0.4, CELL.willow, (q) => c.copy(q > 0.5 ? md : dk).lerp(q > 0.5 ? lt : md, q > 0.5 ? (q - 0.5) * 1.4 : q * 2), (p2) => _b.set(p2.x, 0.6, p2.z).normalize(), (q) => 1.6 - q);
    }
  }
  for (let i = 0; i < 5; i++) puff(cards, new THREE.Vector3(Math.cos(i * 1.257) * 0.55, 2.62 + r() * 0.15, Math.sin(i * 1.257) * 0.55), 0.5, 10, CELL.oak, pal, r, crown, 1.5);
  puff(cards, new THREE.Vector3(0.05, 2.95, 0), 0.5, 10, CELL.oak, pal, r, crown, 1.5);
  return { wood: merge(parts), leaves: cards.build() };
}

// árvore de brejo: em pé sobre as raízes, copa baixa e espalhada, barba-de-velho pendurada
export function mangue(seed: number, palName: string): Plant {
  const r = rng(seed * 317 + 9), pal = PALETTES[palName], cards = new Cards(), bark = "#54483a", barkT = "#8c7e66", H = 1.7 + r() * 0.4, lean = (r() - 0.5) * 0.5;
  const parts = [tube([[0, 0.42, 0], [lean * 0.3, 1.0, 0.03], [lean, H, lean * 0.3]], [0.24, 0.17, 0.12], bark, barkT, 8, 0, DETAIL.bark, seed)];
  const nr = 6 + Math.floor(r() * 2);
  for (let i = 0; i < nr; i++) { const a = (i / nr) * 6.283 + r() * 0.5, d = 0.62 + r() * 0.4; parts.push(tube([[0, 0.62 + r() * 0.14, 0], [Math.cos(a) * d * 0.62, 0.42, Math.sin(a) * d * 0.62], [Math.cos(a) * d, -0.4, Math.sin(a) * d]], [0.1, 0.075, 0.045], bark, barkT, 5, 0, DETAIL.bark, seed + i)); }
  const crown = new THREE.Vector3(lean, H + 0.5, lean * 0.3), md = new THREE.Color("#7c8462"), lt = new THREE.Color("#b2b48c"), c = new THREE.Color(), nb = 6;
  for (let i = 0; i < nb; i++) {
    const a = (i / nb) * 6.283 + r() * 0.5, out = 1.05 + r() * 0.5, e = new THREE.Vector3(lean + Math.cos(a) * out, H + 0.35 + r() * 0.35, lean * 0.3 + Math.sin(a) * out);
    parts.push(tube([[lean, H - 0.15, lean * 0.3], [(lean + e.x) / 2, H + 0.25, e.z / 2], [e.x, e.y, e.z]], [0.09, 0.055, 0.02], bark, barkT, 5, 0, DETAIL.bark, seed + i + 9));
    puff(cards, e, 0.5 + r() * 0.12, 9, CELL.oak, pal, r, crown, 1.7);
    // barba-de-velho: fita estreita que cai da ponta do galho
    for (let k = 0; k < 2; k++) {
      const a2 = a + (k - 0.5) * 0.4, top = new THREE.Vector3(lean + Math.cos(a2) * out * 1.08, e.y - 0.05, lean * 0.3 + Math.sin(a2) * out * 1.08), len = 0.55 + r() * 0.5, side = new THREE.Vector3(-Math.sin(a2), 0, Math.cos(a2));
      cards.strip([0, 0.5, 1].map((q) => top.clone().add(new THREE.Vector3(0, -len * (1 - q), 0))), side, () => 0.3, CELL.willow, (q) => c.copy(md).lerp(lt, q), (p2) => _b.set(p2.x, 0.6, p2.z).normalize(), (q) => 1.6 - q);
    }
  }
  for (let i = 0; i < 3; i++) puff(cards, new THREE.Vector3(lean + Math.cos(i * 2.1) * 0.5, H + 0.85, lean * 0.3 + Math.sin(i * 2.1) * 0.5), 0.55, 10, CELL.oak, pal, r, crown, 1.7);
  return { wood: merge(parts), leaves: cards.build() };
}

// árvore seca (Toca da Alcateia)
export function deadTree(seed: number): THREE.BufferGeometry {
  const r = rng(seed * 71 + 2);
  const col = "#6a6058", top = "#a89c8c";
  const parts = [tube([[0, -0.1, 0], [0.05, 0.6, 0.02], [0.2, 1.5, 0.1], [0.1, 2.4, 0.2]], [0.26, 0.15, 0.1, 0.03], col, top, 7, 1, DETAIL.bark, seed)];
  for (let i = 0; i < 7; i++) {
    const a = i * 2.2 + r(), y = 1.0 + i * 0.2, o = 0.7 - i * 0.05;
    const m: V3 = [0.15 + Math.cos(a) * o * 0.5, y + 0.25, 0.1 + Math.sin(a) * o * 0.5];
    const e: V3 = [0.15 + Math.cos(a) * o, y + 0.35 + r() * 0.4, 0.1 + Math.sin(a) * o];
    parts.push(tube([[0.15, y, 0.08], m, e], [0.06, 0.035, 0.008], col, top, 5, 0, DETAIL.bark, seed + i));
    parts.push(tube([m, [m[0] + Math.cos(a + 1) * 0.3, m[1] + 0.3, m[2] + Math.sin(a + 1) * 0.3]], [0.025, 0.006], col, top, 4, 0, DETAIL.bark, seed + i + 9));
  }
  return merge(parts);
}

// ------------------------------------------------------------------ plantas baixas
// arbusto: meia-bola de cartões, com flores ou frutinhas nos cartões de fora
export function bush(seed: number, palName: string, accent: string | null): THREE.BufferGeometry {
  const r = rng(seed * 53 + 4);
  const pal = PALETTES[palName];
  const cards = new Cards();
  const crown = new THREE.Vector3(0, 0.25, 0);
  const lobes: [number, number, number, number][] = [[0, 0.38, 0, 0.46], [0.42, 0.28, 0.1, 0.34], [-0.34, 0.27, 0.24, 0.33], [0.05, 0.25, -0.4, 0.33]];
  for (const [x, y, z, s] of lobes) puff(cards, new THREE.Vector3(x, y, z), s, 10, CELL.oak, pal, r, crown, 0.85, 1.25);
  puff(cards, new THREE.Vector3(0, 0.52, 0), 0.38, 8, CELL.oak, pal, r, crown, 0.85, 1.25);
  if (accent) {
    const c = new THREE.Color(accent);
    for (let i = 0; i < 26; i++) {
      const a = r() * 6.28, el = r() * 1.3;
      const p = new THREE.Vector3(Math.cos(a) * Math.cos(el) * 0.72, 0.28 + Math.sin(el) * 0.52, Math.sin(a) * Math.cos(el) * 0.72);
      const n = p.clone().sub(crown).normalize();
      const right = new THREE.Vector3().crossVectors(UP, n).normalize(), up = new THREE.Vector3().crossVectors(n, right);
      const s = 0.06 + r() * 0.03;
      // losango pequeno: usa o meio opaco do cacho de folhas
      const q = cards.pos.length / 3;
      cards.quad(p, right, up, s, s, CELL.oak, () => c, () => n);
      for (let k = q; k < cards.pos.length / 3; k++) {
        cards.uv[k * 2] = 0.125 + (cards.uv[k * 2] - 0.125) * 0.04;
        cards.uv[k * 2 + 1] = 0.125 + (cards.uv[k * 2 + 1] - 0.125) * 0.04;
      }
    }
  }
  return cards.build();
}

// roseta de folhas arqueadas (samambaia, folha larga)
export function rosette(seed: number, cell: number, palName: string, n: number, len: number, wid: number, arch: number): THREE.BufferGeometry {
  const r = rng(seed * 47 + 8);
  const pal = PALETTES[palName];
  const cards = new Cards();
  const dk = new THREE.Color(pal.dark), md = new THREE.Color(pal.mid), lt = new THREE.Color(pal.light), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.28 + r() * 0.5, L = len * (0.75 + r() * 0.45);
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const el = 0.75 + r() * 0.35;
    const path: THREE.Vector3[] = [];
    for (let k = 0; k <= 3; k++) {
      const s = k / 3, e = el - arch * s;
      path.push(k ? path[k - 1].clone().addScaledVector(dir, (Math.cos(e) * L) / 3).add(new THREE.Vector3(0, (Math.sin(e) * L) / 3, 0)) : new THREE.Vector3(0, -0.02, 0));
    }
    cards.strip(path, side, () => wid * L, cell, (s) => (s < 0.4 ? c.copy(dk).lerp(md, s * 2.5) : c.copy(md).lerp(lt, (s - 0.4) * 1.4)), () => _b.set(dir.x * 0.4, 1, dir.z * 0.4).normalize(), (s) => s);
  }
  return cards.build();
}

// touceira: cartões em pé cruzados (trigo, taboa, moita de flores, capim alto)
export function standing(cell: number, w: number, h: number, n: number, lo: string, hi: string, seed = 1): THREE.BufferGeometry {
  const r = rng(seed * 19 + 6);
  const cards = new Cards();
  const a0 = new THREE.Color(lo), a1 = new THREE.Color(hi), c = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI + r() * 0.3;
    const side = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const ox = (r() - 0.5) * w * 0.3, oz = (r() - 0.5) * w * 0.3;
    const lx = (r() - 0.5) * 0.25 * h, lz = (r() - 0.5) * 0.25 * h;
    cards.strip([0, 0.5, 1].map((s) => new THREE.Vector3(ox + lx * s * s, -0.03 + h * s, oz + lz * s * s)), side, () => w, cell, (s) => c.copy(a0).lerp(a1, s), () => UP, (s) => s * s);
  }
  return cards.build();
}

// hera pendurada numa parede: cortina ondulada (virada pra −z), `w` de largura e `h` de queda
export function ivyPatch(seed: number, w: number, h: number): THREE.BufferGeometry {
  const r = rng(seed * 29 + 3);
  const pal = PALETTES[seed % 3 ? "deep" : "green"];
  const cards = new Cards();
  const dk = new THREE.Color(pal.dark), md = new THREE.Color(pal.mid), lt = new THREE.Color(pal.light), c = new THREE.Color();
  const n = Math.max(1, Math.round(w / 1.1));
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + (i + 0.5) * (w / n) + (r() - 0.5) * 0.4, len = h * (0.55 + r() * 0.5) * (layer ? 0.7 : 1);
      const z = -0.06 - layer * 0.1;
      const path = [0, 0.5, 1].map((s) => new THREE.Vector3(x, -len * (1 - s), z - Math.sin(s * 3) * 0.05));
      cards.strip(path, new THREE.Vector3(1, 0, 0), () => 1.7, CELL.ivy, (s) => (layer ? c.copy(md).lerp(lt, s * 0.7) : c.copy(dk).lerp(md, s)), (p) => _b.set(Math.sin(p.x * 4) * 0.35, 0.35, -1).normalize(), () => 0.12);
    }
  return cards.build();
}

// ------------------------------------------------------------------ pedra lascada
// Poliedro convexo irregular (cortes planos) sobre uma esfera subdividida + ruído: fica com
// faces largas e arestas gastas, em vez de um dodecaedro. Musgo por cima.
export function boulder(seed: number, sub = 3, base = "#77757a", top = "#b0adae", moss: string | null = "#6a8a3c", sy = 0.8, boxy = 0): THREE.BufferGeometry {
  const r = rng(seed * 101 + 13);
  const planes = Array.from({ length: 15 }, () => {
    const n = dirRand(r);
    return { n, h: 0.62 + r() * 0.3 };
  });
  const g = new THREE.IcosahedronGeometry(1, sub);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const key = new Map<string, THREE.Vector3>();
  const v = new THREE.Vector3();
  const sx = 0.9 + r() * 0.35, sz = 0.85 + r() * 0.3;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const k = `${Math.round(v.x * 500)},${Math.round(v.y * 500)},${Math.round(v.z * 500)}`;
    let q = key.get(k);
    if (!q) {
      // `boxy` > 0: parte de um bloco de cantos arredondados (menir, laje) em vez de uma esfera
      let rad = boxy ? 1.05 / Math.pow(Math.abs(v.x) ** boxy + Math.abs(v.y) ** boxy + Math.abs(v.z) ** boxy, 1 / boxy) : 1.15;
      for (const p of planes) {
        const d = p.n.dot(v);
        if (d > 0.05) rad = Math.min(rad, (p.h * (boxy ? 1.35 : 1)) / d);
      }
      rad += Math.sin(v.x * 9 + seed) * Math.sin(v.y * 11 + 1) * Math.sin(v.z * 10 + 2) * 0.05 + (r() - 0.5) * 0.02;
      q = v.clone().multiplyScalar(rad);
      q.set(q.x * sx, q.y * sy, q.z * sz);
      key.set(k, q);
    }
    pos.setXYZ(i, q.x, q.y, q.z);
  }
  g.deleteAttribute("uv");
  g.computeVertexNormals(); // chapada por triângulo…
  // …e suavizada só entre faces parecidas (aresta viva continua viva)
  const nrm = g.attributes.normal as THREE.BufferAttribute;
  const groups = new Map<string, number[]>();
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e3)},${Math.round(pos.getY(i) * 1e3)},${Math.round(pos.getZ(i) * 1e3)}`;
    (groups.get(k) ?? groups.set(k, []).get(k)!).push(i);
  }
  const flat = Array.from({ length: pos.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(nrm, i));
  const s = new THREE.Vector3();
  for (const list of groups.values())
    for (const i of list) {
      s.set(0, 0, 0);
      for (const j of list) if (flat[i].dot(flat[j]) > 0.8) s.add(flat[j]);
      s.normalize();
      nrm.setXYZ(i, s.x, s.y, s.z);
    }
  const col = new Float32Array(pos.count * 3);
  const cb = new THREE.Color(base), ct = new THREE.Color(top), cm = new THREE.Color(moss ?? top), c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), ny = nrm.getY(i);
    c.copy(cb).lerp(ct, Math.max(0, Math.min(1, y * 0.55 + 0.5)));
    c.multiplyScalar(0.72 + Math.min(1, Math.max(0, y + 0.55)) * 0.32); // escurece junto do chão
    if (moss) {
      const m = Math.max(0, Math.min(1, (ny - 0.5) * 2.6 + Math.sin(pos.getX(i) * 7 + seed) * Math.sin(pos.getZ(i) * 6) * 0.6));
      c.lerp(cm, m * 0.5);
    }
    col.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.setAttribute("tex", new THREE.BufferAttribute(new Float32Array(pos.count).fill(TRI + SURF.pedra), 1));
  g.setAttribute("suv", new THREE.BufferAttribute(new Float32Array(pos.count * 2), 2));
  return g;
}

export const placed = (g: THREE.BufferGeometry, p: V3, s: V3 | number = 1, ry = 0, rx = 0, rz = 0) =>
  g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s)));

// conjunto de pedras: uma grande, uma ou duas encostadas e seixos
export function rockCluster(seed: number): THREE.BufferGeometry {
  const r = rng(seed * 83 + 1);
  const tone = [["#77706a", "#a89f95"], ["#7c7368", "#ada190"], ["#716d6a", "#a09a94"]][seed % 3];
  const mk = (s: number, sub: number) => boulder(seed * 7 + s, sub, tone[0], tone[1], "#6a8a3c", 0.7 + r() * 0.35);
  const parts = [placed(mk(1, 3), [0, 0.28, 0], [0.72, 0.72, 0.72], r() * 6)];
  parts.push(placed(mk(2, 2), [0.72, 0.1, 0.25], 0.36, r() * 6));
  if (r() < 0.6) parts.push(placed(mk(3, 2), [-0.55, 0.08, 0.5], 0.28, r() * 6));
  for (let i = 0; i < 4; i++) {
    const a = r() * 6.28, d = 0.85 + r() * 0.35;
    parts.push(placed(boulder(seed + i * 9, 1, tone[0], tone[1], null), [Math.cos(a) * d, 0.02, Math.sin(a) * d], 0.07 + r() * 0.07, r() * 6));
  }
  return merge(parts);
}

// choupo: tronco reto e copa em coluna, fina e alta (é a árvore de beira de estrada real)
export function choupo(seed: number, palName: string): Plant {
  const r = rng(seed * 733 + 11), pal = PALETTES[palName], cards = new Cards(), H = 5.3 + r() * 0.7, lean = (r() - 0.5) * 0.12;
  const wood = tube([[0, -0.12, 0], [0, 0.5, 0], [lean, H * 0.55, 0], [lean * 1.6, H, 0]], [0.24, 0.15, 0.09, 0.015], "#6a5c48", "#9a8a6c", 8, 0.6, DETAIL.bark, seed);
  const crown = new THREE.Vector3(lean, H * 0.56, 0);
  for (let i = 0; i < 11; i++) {
    const t = i / 10, y = 0.95 + t * (H - 0.9), g = 0.56 * Math.sin(Math.min(1, 0.22 + t * 0.95) * Math.PI) ** 0.6 + 0.1, n = t > 0.86 ? 1 : 2;
    for (let k = 0; k < n; k++) { const a = i * 2.4 + k * 3.14 + r() * 0.5, d = n > 1 ? g * 0.52 : 0; puff(cards, new THREE.Vector3(lean * (0.4 + t) + Math.cos(a) * d, y + (r() - 0.5) * 0.12, Math.sin(a) * d), 0.24 + g * 0.42, 8, CELL.oak, pal, r, crown, H * 0.5, 1.3); }
  }
  return { wood, leaves: cards.build() };
}
