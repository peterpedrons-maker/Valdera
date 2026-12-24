import * as THREE from "three";

type P3 = [number, number, number];
export interface BoneRest {
  at: P3;
  parent: number;
}

// Pesos: cada vértice segue o osso do seu grupo; perto de uma junta, divide o peso com o osso
// do outro lado (pai ou filho) — assim joelho, ombro, pescoço e base da cauda dobram como pele.
// `spread`: ossos esculpidos de braço aberto; o vértice volta pela inversa do próprio peso (como em rig.ts)
export function skinBones(geo: THREE.BufferGeometry, bones: BoneRest[], R: number, spread?: ({ x: number; y: number; ang: number } | null)[]) {
  const pos = geo.attributes.position, nor = geo.attributes.normal, grp = geo.attributes.grp;
  const n = pos.count;
  const idx = new Uint16Array(n * 4), wt = new Float32Array(n * 4);
  const children = bones.map((_, i) => bones.map((b, j) => (b.parent === i && j !== i ? j : -1)).filter((j) => j >= 0));
  const sm = (t: number) => t * t * (3 - 2 * t);
  for (let v = 0; v < n; v++) {
    let x = pos.getX(v), y = pos.getY(v);
    const z = pos.getZ(v);
    const b = Math.max(0, Math.min(bones.length - 1, Math.round(grp.getX(v)))), X = x, Y = y, sb = spread?.[b];
    if (sb) { const c = Math.cos(sb.ang), s = Math.sin(sb.ang), dx = X - sb.x, dy = Y - sb.y; x = sb.x + dx * c + dy * s, y = sb.y - dx * s + dy * c; }
    const dist = (j: number) => Math.hypot(x - bones[j].at[0], y - bones[j].at[1], z - bones[j].at[2]);
    let other = -1, w = 1;
    if (b !== 0 && dist(b) < R) {
      other = bones[b].parent;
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
    if (spread) {
      const so = other >= 0 ? spread[other] : null, q = sb ?? so;
      if (q) {
        const wm = (sb ? w : 0) + (so ? 1 - w : 0), a = 1 - wm + wm * Math.cos(q.ang), e = wm * Math.sin(q.ang), det = a * a + e * e, dx = X - q.x, dy = Y - q.y, l = Math.sqrt(det), nx = nor.getX(v), ny = nor.getY(v);
        pos.setXY(v, q.x + (a * dx + e * dy) / det, q.y + (-e * dx + a * dy) / det);
        nor.setXY(v, (a * nx + e * ny) / l, (-e * nx + a * ny) / l);
      }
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
