import * as THREE from "three";

// Texturas de detalhe pintadas por código (cinza em volta de 50%: multiplicam a cor do modelo).
// Ficam numa textura-array (uma camada por material), com mipmaps e repetição, e são aplicadas
// nos modelos por projeção triplanar (sem precisar de UV) — é o que dá a "cara de textura
// pintada" dos MMOs de 2009–2010: casca na árvore, rachadura na pedra, veio na madeira...

export const DETAIL = {
  none: 0,
  bark: 1,
  stone: 2,
  wood: 3,
  grass: 4,
  cloth: 5,
  leather: 6,
  metal: 7,
  shingle: 8,
  plaster: 9,
  dirt: 10,
  foliage: 11,
  fur: 12,
  fold: 13,
  hide: 14, // couro de bicho: gomos com vinco entre eles
  scale: 15, // escama em fiadas
} as const;
const LAYERS = 16;
const S = 256;

// escala (repetições por unidade do modelo) e força de cada camada
export const DETAIL_SCALE = [1, 1.3, 0.9, 1.1, 2.2, 3.5, 2.5, 1.6, 1.4, 0.8, 1.6, 1.8, 3.0, 1.5, 1.6, 2.2];
export const DETAIL_AMOUNT = [0, 0.95, 0.9, 0.8, 0.7, 0.45, 0.55, 0.6, 0.9, 0.55, 0.8, 0.85, 0.75, 0.5, 0.6, 0.7];

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// desenha repetindo nas bordas (textura sem emenda)
function wrap(ctx: CanvasRenderingContext2D, draw: () => void) {
  for (const ox of [-S, 0, S])
    for (const oy of [-S, 0, S]) {
      ctx.save();
      ctx.translate(ox, oy);
      draw();
      ctx.restore();
    }
}
const gray = (v: number, a = 1) => `rgba(${v},${v},${v},${a})`;

type Painter = (ctx: CanvasRenderingContext2D, r: () => number) => void;

const blobs = (ctx: CanvasRenderingContext2D, r: () => number, n: number, rad: [number, number], lo: number, hi: number, a: number) => {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, rr = rad[0] + r() * (rad[1] - rad[0]);
    const v = Math.round(lo + r() * (hi - lo));
    wrap(ctx, () => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, rr);
      g.addColorStop(0, gray(v, a));
      g.addColorStop(1, gray(v, 0));
      ctx.fillStyle = g;
      ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    });
  }
};
const specks = (ctx: CanvasRenderingContext2D, r: () => number, n: number, lo: number, hi: number, size = 1.5) => {
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, v = Math.round(lo + r() * (hi - lo)), s = 0.6 + r() * size;
    ctx.fillStyle = gray(v, 0.7);
    wrap(ctx, () => ctx.fillRect(x, y, s, s));
  }
};
const crack = (ctx: CanvasRenderingContext2D, r: () => number, len: number, w: number, v: number, a: number, dirY = 0) => {
  let x = r() * S, y = r() * S;
  let ang = dirY ? Math.PI / 2 + (r() - 0.5) * 0.6 : r() * Math.PI * 2;
  const pts: [number, number][] = [[x, y]];
  for (let k = 0; k < len; k++) {
    ang += (r() - 0.5) * (dirY ? 0.5 : 1.1);
    x += Math.cos(ang) * 6;
    y += Math.sin(ang) * 6;
    pts.push([x, y]);
  }
  wrap(ctx, () => {
    ctx.strokeStyle = gray(v, a);
    ctx.lineWidth = w;
    ctx.beginPath();
    pts.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.stroke();
  });
};

const PAINT: Painter[] = [
  // 0 nada
  () => {},
  // 1 casca: fibras verticais e sulcos escuros
  (ctx, r) => {
    blobs(ctx, r, 40, [10, 30], 90, 170, 0.35);
    for (let i = 0; i < 90; i++) crack(ctx, r, 8 + Math.floor(r() * 30), 1 + r() * 3.5, r() < 0.6 ? 40 : 190, 0.45, 1);
    specks(ctx, r, 300, 50, 200);
  },
  // 2 pedra: manchas, rachaduras e pintinhas
  (ctx, r) => {
    blobs(ctx, r, 120, [8, 40], 80, 180, 0.3);
    for (let i = 0; i < 14; i++) crack(ctx, r, 6 + Math.floor(r() * 14), 1.2 + r() * 1.5, 45, 0.55);
    for (let i = 0; i < 10; i++) crack(ctx, r, 6 + Math.floor(r() * 10), 1, 200, 0.35);
    specks(ctx, r, 1400, 60, 210);
  },
  // 3 madeira: veio ondulado ao longo de tábuas
  (ctx, r) => {
    for (let k = 0; k < 4; k++) {
      ctx.fillStyle = gray(118 + Math.round(r() * 24), 1);
      ctx.fillRect(0, k * 64, S, 64);
      ctx.fillStyle = gray(50, 0.7);
      ctx.fillRect(0, k * 64, S, 2);
    }
    for (let i = 0; i < 70; i++) {
      const y0 = r() * S, amp = 1 + r() * 3, f = 0.02 + r() * 0.03, v = r() < 0.6 ? 80 : 175, lw = 0.8 + r() * 1.4;
      wrap(ctx, () => {
        ctx.strokeStyle = gray(v, 0.4);
        ctx.lineWidth = lw;
        ctx.beginPath();
        for (let x = 0; x <= S; x += 4) {
          const y = y0 + Math.sin(x * f + i) * amp;
          x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      });
    }
    for (let i = 0; i < 8; i++) {
      const x = r() * S, y = r() * S, rx = 6 + r() * 5;
      wrap(ctx, () => {
        ctx.strokeStyle = gray(60, 0.6);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, 2.5, 0, 0, Math.PI * 2);
        ctx.stroke();
      });
    }
  },
  // 4 grama: muitas folhinhas curtas e inclinadas
  (ctx, r) => {
    blobs(ctx, r, 60, [10, 34], 90, 165, 0.3);
    for (let i = 0; i < 3800; i++) {
      const x = r() * S, y = r() * S, l = 4 + r() * 9, a = -Math.PI / 2 + (r() - 0.5) * 0.9, v = r() < 0.5 ? 70 + r() * 40 : 165 + r() * 60, lw = 1 + r() * 0.8;
      wrap(ctx, () => {
        ctx.strokeStyle = gray(Math.round(v), 0.55);
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        ctx.stroke();
      });
    }
  },
  // 5 pano: trama fina
  (ctx, r) => {
    for (let y = 0; y < S; y += 3) {
      ctx.fillStyle = gray(y % 6 ? 112 : 150, 0.6);
      ctx.fillRect(0, y, S, 1);
    }
    for (let x = 0; x < S; x += 3) {
      ctx.fillStyle = gray(x % 6 ? 110 : 148, 0.45);
      ctx.fillRect(x, 0, 1, S);
    }
    blobs(ctx, r, 50, [12, 40], 95, 160, 0.25);
  },
  // 6 couro: granulado e vincos
  (ctx, r) => {
    blobs(ctx, r, 90, [6, 26], 85, 175, 0.3);
    specks(ctx, r, 2200, 70, 190, 2);
    for (let i = 0; i < 18; i++) crack(ctx, r, 3 + Math.floor(r() * 6), 1.2, 60, 0.45);
  },
  // 7 metal: escovado + arranhões
  (ctx, r) => {
    for (let i = 0; i < 260; i++) {
      const y = r() * S, v = 105 + r() * 50;
      ctx.fillStyle = gray(Math.round(v), 0.5);
      wrap(ctx, () => ctx.fillRect(0, y, S, 1));
    }
    for (let i = 0; i < 40; i++) crack(ctx, r, 2 + Math.floor(r() * 4), 0.8, r() < 0.5 ? 210 : 60, 0.5);
    blobs(ctx, r, 30, [14, 40], 90, 150, 0.25);
  },
  // 8 telhas: fileiras de telhas arredondadas, borda de baixo escura
  (ctx, r) => {
    const rowH = 32, w = 32;
    for (let row = 0; row < S / rowH; row++) {
      const off = row % 2 ? w / 2 : 0;
      for (let k = -1; k <= S / w; k++) {
        const x = k * w + off, y = row * rowH, v = 120 + Math.round(r() * 40);
        ctx.fillStyle = gray(v, 1);
        ctx.beginPath();
        ctx.moveTo(x + 1, y);
        ctx.lineTo(x + w - 1, y);
        ctx.lineTo(x + w - 1, y + rowH - 8);
        ctx.quadraticCurveTo(x + w / 2, y + rowH + 4, x + 1, y + rowH - 8);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = gray(45, 0.8);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w - 1, y + rowH - 8);
        ctx.quadraticCurveTo(x + w / 2, y + rowH + 4, x + 1, y + rowH - 8);
        ctx.stroke();
      }
    }
    specks(ctx, r, 500, 70, 190);
  },
  // 9 reboco: manchas suaves e trincas finas
  (ctx, r) => {
    blobs(ctx, r, 90, [14, 50], 100, 165, 0.25);
    for (let i = 0; i < 8; i++) crack(ctx, r, 4 + Math.floor(r() * 8), 0.9, 70, 0.45);
    specks(ctx, r, 900, 95, 170, 1.2);
  },
  // 10 terra: torrões e pedrinhas
  (ctx, r) => {
    blobs(ctx, r, 140, [5, 22], 80, 175, 0.35);
    for (let i = 0; i < 160; i++) {
      const x = r() * S, y = r() * S, rr = 1.5 + r() * 3.5, v = 150 + r() * 70, rot = r() * 3;
      wrap(ctx, () => {
        ctx.fillStyle = gray(Math.round(v), 0.75);
        ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * 0.75, rot, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = gray(50, 0.5);
        ctx.fillRect(x - rr * 0.6, y + rr * 0.5, rr * 1.2, 1.2);
      });
    }
    specks(ctx, r, 1200, 60, 200);
  },
  // 11 folhagem: muitas folhinhas claras e escuras
  (ctx, r) => {
    blobs(ctx, r, 50, [10, 30], 80, 160, 0.35);
    for (let i = 0; i < 1500; i++) {
      const x = r() * S, y = r() * S, l = 4 + r() * 5, a = r() * Math.PI, v = r() < 0.55 ? 60 + r() * 45 : 165 + r() * 65;
      wrap(ctx, () => {
        ctx.fillStyle = gray(Math.round(v), 0.7);
        ctx.beginPath();
        ctx.ellipse(x, y, l, l * 0.45, a, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  },
  // 12 pelo: tufos de fios curtos, mais ou menos na mesma direção
  (ctx, r) => {
    blobs(ctx, r, 70, [8, 26], 85, 165, 0.3);
    for (let i = 0; i < 4200; i++) {
      const x = r() * S, y = r() * S, l = 3 + r() * 7, a = Math.PI / 2 + (r() - 0.5) * 0.7, v = r() < 0.5 ? 60 + r() * 45 : 165 + r() * 70, lw = 0.8 + r() * 0.8;
      wrap(ctx, () => {
        ctx.strokeStyle = gray(Math.round(v), 0.5);
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
        ctx.stroke();
      });
    }
  },
  // 13 dobras de roupa: vincos longos e macios (crista clara, vale escuro), quase verticais
  (ctx, r) => {
    blobs(ctx, r, 26, [26, 60], 96, 160, 0.4);
    ctx.lineCap = "round";
    for (let i = 0; i < 26; i++) {
      const x = r() * S, y = r() * S, l = 50 + r() * 110, a = Math.PI / 2 + (r() - 0.5) * 1.1, bend = (r() - 0.5) * 50;
      const w = 7 + r() * 11, up = r() < 0.5;
      const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l, mx = (x + x2) / 2 + bend, my = (y + y2) / 2;
      wrap(ctx, () => {
        for (let k = 0; k < 6; k++) {
          ctx.strokeStyle = gray(up ? 215 : 34, 0.075);
          ctx.lineWidth = w * (1 - k / 7);
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.quadraticCurveTo(mx, my, x2, y2);
          ctx.stroke();
          ctx.strokeStyle = gray(up ? 34 : 215, 0.05);
          ctx.beginPath();
          ctx.moveTo(x + w * 0.9, y);
          ctx.quadraticCurveTo(mx + w * 0.9, my, x2 + w * 0.9, y2);
          ctx.stroke();
        }
      });
    }
  },
  // 14 couro de bicho: gomos irregulares e fofos (célula mais próxima), com vinco escuro entre eles
  (ctx, r) => {
    const N = 13, C = S / N, pt = Array.from({ length: N * N }, (_, i): [number, number] => [((i % N) + 0.15 + r() * 0.7) * C, (Math.floor(i / N) + 0.15 + r() * 0.7) * C]);
    const im = ctx.getImageData(0, 0, S, S), tom = pt.map(() => 0.88 + r() * 0.24);
    for (let y = 0; y < S; y++)
      for (let x = 0; x < S; x++) {
        let a = 1e9, b = 1e9, ia = 0;
        const cx = Math.floor(x / C), cy = Math.floor(y / C);
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++) {
            const gx = cx + i, gy = cy + j, k = ((gx + N) % N) + ((gy + N) % N) * N, px = pt[k][0] + (gx < 0 ? -S : gx >= N ? S : 0), py = pt[k][1] + (gy < 0 ? -S : gy >= N ? S : 0), d = Math.hypot((x - px) * 1.0, (y - py) * 1.25);
            if (d < a) (b = a), (a = d), (ia = k);
            else if (d < b) b = d;
          }
        const e = Math.min(1, (b - a) / (C * 0.34)), v = (46 + 110 * (e * e * (3 - 2 * e)) + 26 * (1 - Math.min(1, a / (C * 0.7)))) * tom[ia], o = (y * S + x) * 4;
        im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.min(255, v);
      }
    ctx.putImageData(im, 0, 0);
    // rugas compridas por cima
    for (let i = 0; i < 9; i++) crack(ctx, r, 5 + Math.floor(r() * 5), 1.8, 60, 0.3);
  },
  // 15 escama: fiadas desencontradas, cada uma com a ponta clara e a sombra da de cima
  (ctx, r) => {
    const n = 10, w = S / n, h = w * 0.72, rows = Math.round(S / h), H = S / rows;
    for (let j = rows; j >= -1; j--)
      for (let i = -1; i <= n; i++) {
        const x = i * w + (((j % 2) + 2) % 2) * w * 0.5, y = j * H, v = 118 + r() * 40, g = ctx.createLinearGradient(0, y, 0, y + H * 1.55);
        g.addColorStop(0, gray(Math.round(v * 0.45)));
        g.addColorStop(0.55, gray(Math.round(v)));
        g.addColorStop(1, gray(Math.round(Math.min(255, v * 1.45))));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + w, y);
        ctx.quadraticCurveTo(x + w * 1.02, y + H * 1.1, x + w / 2, y + H * 1.55);
        ctx.quadraticCurveTo(x - w * 0.02, y + H * 1.1, x, y);
        ctx.fill();
        ctx.strokeStyle = gray(38, 0.75);
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
  },
];

let tex: THREE.DataArrayTexture | null = null;
export function detailTexture(): THREE.DataArrayTexture {
  if (tex) return tex;
  const data = new Uint8Array(S * S * 4 * LAYERS);
  const cv = document.createElement("canvas");
  cv.width = cv.height = S;
  const ctx = cv.getContext("2d", { willReadFrequently: true })!;
  for (let l = 0; l < LAYERS; l++) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = gray(128);
    ctx.fillRect(0, 0, S, S);
    PAINT[l](ctx, rng(l * 97 + 13));
    data.set(ctx.getImageData(0, 0, S, S).data, l * S * S * 4);
  }
  tex = new THREE.DataArrayTexture(data, S, S, LAYERS);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

// Muralha de pedra em fiadas (512 px, sem emenda): blocos de tamanhos variados, argamassa
// escura, cada pedra com degradê (luz em cima), lascas e musgo na junta de baixo.
let blockTex: THREE.CanvasTexture | null = null;
export function stoneBlockTexture(): THREE.CanvasTexture {
  if (blockTex) return blockTex;
  const N = 512;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const ctx = cv.getContext("2d")!;
  const r = rng(909);
  ctx.fillStyle = "#4a4650";
  ctx.fillRect(0, 0, N, N);
  const rows = 8, rh = N / rows;
  for (let row = 0; row < rows; row++) {
    let x = -r() * 60;
    while (x < N) {
      const w = 50 + r() * 70;
      const y = row * rh;
      const base = 120 + Math.round(r() * 45), warm = Math.round(r() * 14);
      for (const ox of [-N, 0, N]) {
        const bx = x + ox + 3, by = y + 3, bw = w - 6, bh = rh - 6;
        const g = ctx.createLinearGradient(0, by, 0, by + bh);
        g.addColorStop(0, `rgb(${base + 28 + warm},${base + 26},${base + 30})`);
        g.addColorStop(1, `rgb(${base - 22 + warm},${base - 24},${base - 16})`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 7);
        ctx.fill();
        // lascas e manchas
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = `rgba(${r() < 0.5 ? "40,38,44" : "220,216,224"},${0.12 + r() * 0.15})`;
          ctx.beginPath();
          ctx.ellipse(bx + r() * bw, by + r() * bh, 2 + r() * 8, 1.5 + r() * 5, r() * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        // musgo na junta de baixo
        if (r() < 0.35) {
          ctx.fillStyle = `rgba(86,120,60,${0.35 + r() * 0.3})`;
          ctx.beginPath();
          ctx.ellipse(bx + r() * bw, by + bh - 2, 8 + r() * 18, 3 + r() * 3, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      x += w;
    }
  }
  blockTex = new THREE.CanvasTexture(cv);
  blockTex.wrapS = blockTex.wrapT = THREE.RepeatWrapping;
  blockTex.colorSpace = THREE.SRGBColorSpace;
  blockTex.anisotropy = 4;
  return blockTex;
}
