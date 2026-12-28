import * as THREE from "three";
import type { Juntas } from "./juntas";

type P3 = [number, number, number];
export interface Tufo { a: P3; b: P3; ra: number }
export interface BoneRest {
  at: P3;
  parent: number;
}

// Pesos: cada vértice segue o osso do seu grupo; perto de uma junta, divide o peso com o osso
// do outro lado (pai ou filho) — assim joelho, ombro, pescoço e base da cauda dobram como pele.
// `spread`: ossos esculpidos de braço aberto; o vértice volta pela inversa do próprio peso (como em rig.ts)
export function skinBones(geo: THREE.BufferGeometry, bones: BoneRest[], R: number, spread?: ({ x: number; y: number; ang: number } | null)[], jun?: Juntas, campos?: ((x: number, y: number, z: number) => number)[], tufos?: Tufo[][]) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, grp = geo.attributes.grp;
  const n = pos.count;
  const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4);
  const children = bones.map((_, i) => bones.map((b, j) => ((jun ? jun.dono[j] : b.parent) === i && j !== i ? j : -1)).filter((j) => j >= 0));
  const sm = (t: number) => t * t * (3 - 2 * t);
  for (let v = 0; v < n; v++) {
    let x = pos.getX(v), y = pos.getY(v);
    const z = pos.getZ(v);
    const b = Math.max(0, Math.min(bones.length - 1, Math.round(grp.getX(v)))), X = x, Y = y, sb = spread?.[b];
    if (sb) { const c = Math.cos(sb.ang), s = Math.sin(sb.ang), dx = X - sb.x, dy = Y - sb.y; x = sb.x + dx * c + dy * s, y = sb.y - dx * s + dy * c; }
    const dist = (j: number) => Math.hypot(x - bones[j].at[0], y - bones[j].at[1], z - bones[j].at[2]);
    let other = -1, w = 1;
    const solto = jun && jun.dono[b] === -2; // mandíbula: gira inteira, sem puxar a pele da cara
    if (solto) w = 1;
    else if (b !== 0 && dist(b) < R) {
      other = jun ? jun.dono[b] : bones[b].parent;
      w = 0.5 + 0.5 * sm(dist(b) / R);
    } else {
      let best = R;
      for (const c of children[b]) {
        const d = dist(c);
        if (d < best) {
          best = d;
          other = c;
        }
      }
      if (other >= 0) w = 0.5 + 0.5 * sm(best / R);
    }
    // mistura contínua (corpos com juntas): na divisa entre duas peças (coxa e tronco, canela e coxa) cada uma manda metade, e a parte da
    // vizinha vai sumindo conforme se entra na peça. Só pela distância até a junta, a axila e o quadril rasgavam quando a perna abria
    const mist: [number, number][] = [];
    let px = X, py = Y, pz = z;
    // ponto no lugar de descanso de um osso esculpido de braço aberto
    const desc = (n: number, x0: number, y0: number, volta = 1): [number, number] => { const s = spread?.[n]; if (!s) return [x0, y0]; const c = Math.cos(s.ang), q = Math.sin(s.ang) * volta, dx = x0 - s.x, dy = y0 - s.y; return [s.x + dx * c + dy * q, s.y - dx * q + dy * c]; };
    const no = (n: number) => { const [a, c] = desc(n, px, py); return campos![n](a, c, pz); };
    if (jun && campos && !solto) {
      let eu = no(b);
      // tufo de pelo anda inteiro com o lugar onde nasce: o peso é o da raiz, senão a cunha rasga em tiras quando a perna abre
      if (eu > 0.004 && tufos?.[b].length) {
        let m = 1e9, q: Tufo | undefined;
        for (const f of tufos[b]) {
          const ux = f.b[0] - f.a[0], uy = f.b[1] - f.a[1], uz = f.b[2] - f.a[2], k = Math.max(0, Math.min(1, ((x - f.a[0]) * ux + (y - f.a[1]) * uy + (z - f.a[2]) * uz) / (ux * ux + uy * uy + uz * uz)));
          const d = Math.hypot(x - f.a[0] - ux * k, y - f.a[1] - uy * k, z - f.a[2] - uz * k) - f.ra * (1 - k * 0.92);
          if (d < m) (m = d), (q = f);
        }
        if (q && m < 0.03) { const t = sm(Math.min(1, (eu - 0.004) / 0.018)); (x += (q.a[0] - x) * t), (y += (q.a[1] - y) * t), (pz += (q.a[2] - pz) * t), ([px, py] = desc(b, x, y, -1)), (eu = no(b)); }
      }
      let soma = 1;
      mist.push([b, 1]);
      for (const n of [jun.dono[b], ...children[b]]) {
        if (n < 0 || jun.dono[n] === -2) continue;
        const t = 1 - Math.max(0, no(n) - eu) / (R * 0.95);
        if (t > 0) mist.push([n, sm(t)]), (soma += sm(t));
      }
      for (const q of mist) q[1] /= soma;
    } else if (jun) { mist.push([b, w]); if (other >= 0 && w < 1) mist.push([other, 1 - w]); }
    if (spread) {
      const so = other >= 0 ? spread[other] : null, sm2 = mist.map(([n, t]) => [spread[n], t] as const).filter((q) => q[0]), q = jun ? sm2[0]?.[0] : (sb ?? so);
      if (q) {
        const wm = jun ? sm2.reduce((p, r) => p + r[1], 0) : (sb ? w : 0) + (so ? 1 - w : 0), a = 1 - wm + wm * Math.cos(q.ang), e = wm * Math.sin(q.ang), det = a * a + e * e, dx = X - q.x, dy = Y - q.y, l = Math.sqrt(det), nx = nor.getX(v), ny = nor.getY(v);
        pos.setXY(v, q.x + (a * dx + e * dy) / det, q.y + (-e * dx + a * dy) / det);
        nor.setXY(v, (a * nx + e * ny) / l, (-e * nx + a * ny) / l);
      }
    }
    if (jun) {
      // cada peça reparte o seu peso entre os ossos do pedaço; ficam os quatro que mais pesam
      const l = new Map<number, number>();
      for (const [n, t] of mist) { const [rx, ry] = desc(n, px, py); for (const [q, k] of jun.pesos(n, rx, ry, pz)) l.set(q, (l.get(q) ?? 0) + k * t); }
      const o = [...l].filter((e) => e[1] > 0.004).sort((p, q) => q[1] - p[1]).slice(0, 4), soma = o.reduce((p, q) => p + q[1], 0) || 1;
      o.forEach(([q, k], i) => ((idx[v * 4 + i] = q), (wt[v * 4 + i] = k / soma)));
      continue;
    }
    idx[v * 4] = b;
    wt[v * 4] = w;
    if (other >= 0) {
      idx[v * 4 + 1] = other;
      wt[v * 4 + 1] = 1 - w;
    }
  }
  geo.deleteAttribute("grp");
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(idx, 4));
  geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(wt, 4));
}
// malha vazia: o lugar da pele enquanto o Worker esculpe
export const VAZIA = new THREE.BufferGeometry();
VAZIA.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(9), 3));
VAZIA.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Uint16Array(12), 4));
VAZIA.setAttribute("skinWeight", new THREE.Float32BufferAttribute(new Float32Array(12), 4));
