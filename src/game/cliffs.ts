import * as THREE from "three";
import { boulder, placed } from "./flora";
import { merge, rng } from "./props";
import { SURF, SURF_M } from "./surface";
import { type Plateau, PLATEAUS } from "../sim/data/vale";
import { plateauAt, terrainH } from "../sim/terrain";

// Paredões dos barrancos (PLATEAUS em sim/data/vale.ts): uma parede de rocha facetada segue o
// contorno irregular do degrau, com beiral de grama em cima e pedras caídas no pé. A rampa fica
// aberta. O chão embaixo sobe pelo relevo (terrain.ts); aqui é só o acabamento e o bloqueio.

type V2 = [number, number];

// ponto do contorno (f = alvo) na direção `a`, por bissecção
function edge(p: Plateau, a: number, target = 0): V2 {
  const ca = Math.cos(a), sa = Math.sin(a);
  let lo = 0, hi = Math.max(p.rx, p.rz) * 1.35;
  for (let i = 0; i < 22; i++) {
    const m = (lo + hi) / 2;
    if (plateauAt(p, p.x + ca * m, p.z + sa * m).f > target) lo = m;
    else hi = m;
  }
  return [p.x + ca * lo, p.z + sa * lo];
}

export function buildCliffs(S: { g: THREE.Group; mat: THREE.Material; block(x: number, z: number, r: number): void; bare(x: number, z: number, r: number): void; shade(x: number, z: number, r: number, k: number): void }, lista: Plateau[] = PLATEAUS, relva = "#64843f", neve?: (x: number, z: number) => number, rochas?: string[], pe?: string) {
  const rubble: THREE.BufferGeometry[] = [];
  const pos: number[] = [], col: number[] = [], suv: number[] = [], tex: number[] = [];
  const c = new THREE.Color();
  lista.forEach((p, pi) => {
    const r = rng(pi * 77 + 5);
    // contorno em passos de ~0,45 m
    const pts: V2[] = [];
    let a = 0;
    while (a < Math.PI * 2) {
      const q = edge(p, a);
      pts.push(q);
      a += 0.45 / Math.max(1, Math.hypot(q[0] - p.x, q[1] - p.z));
    }
    const n = pts.length;
    // blocos de rocha: cada 2–4 passos avançam ou recuam juntos
    const out: number[] = [];
    while (out.length < n) {
      const k = 2 + Math.floor(r() * 3), v = r() * 0.34;
      for (let i = 0; i < k; i++) out.push(v + (r() - 0.5) * 0.05);
    }
    const ROWS: [number, number][] = [[0.42, -0.06], [0.36, 0.3], [0.2, 0.62], [0.13, 0.94], [0.0, 1.01], [-0.34, 1.0]]; // [pra fora, altura]
    const rowOff = ROWS.map(() => Array.from({ length: n }, () => (r() - 0.5) * 0.16));
    const at = (i: number, j: number) => {
      const k = ((i % n) + n) % n, A = pts[(k - 1 + n) % n], Bp = pts[(k + 1) % n], q = pts[k];
      let nx = Bp[1] - A[1], nz = -(Bp[0] - A[0]);
      const L = Math.hypot(nx, nz) || 1;
      (nx /= L), (nz /= L);
      if (nx * (q[0] - p.x) + nz * (q[1] - p.z) < 0) (nx = -nx), (nz = -nz);
      const w = plateauAt(p, q[0], q[1]).w, open = Math.max(0, Math.min(1, (w - 0.4) / 0.8)); // na rampa a parede afunda
      const low = terrainH(q[0] + nx * 1.1, q[1] + nz * 1.1), high = terrainH(q[0] - nx * 1.1, q[1] - nz * 1.1);
      const [o, f] = ROWS[j];
      const mid = j > 0 && j < 4 ? 1 : 0, nv = neve && j === 3 ? Math.min(1, neve(q[0], q[1]) * 1.6) : 0; // neve escorre da beirada, em língua
      const d = o + (j < 4 ? out[k] * (j === 3 ? 0.7 : 1) : j === 4 ? out[k] * 0.45 : 0) + mid * rowOff[j][k] + nv * 0.1;
      const x = q[0] + nx * d, z = q[1] + nz * d;
      const y = low + (high - low) * (f + mid * rowOff[j][(k + 3) % n] * 0.4 - nv * (0.13 + 0.09 * Math.sin(k * 0.8 + pi) + 0.06 * Math.sin(k * 0.31))) - open * 0.9;
      return { x, y: y - terrainH(x, z), z, open };
    };
    const M = SURF_M[SURF.rocha - 1], G = SURF_M[SURF.grama - 1];
    const tone = new THREE.Color((rochas ?? (neve ? ["#8b93a0", "#848d9b", "#939aa6"] : ["#9a8f82", "#94897e", "#a09482"]))[pi % 3]), foot = new THREE.Color(pe ?? (neve ? "#525a68" : "#5e564e")), branco = new THREE.Color("#bccfe2"), azul = new THREE.Color("#93abc4"), turf = new THREE.Color(relva);
    for (let i = 0; i < n; i++) {
      if (at(i, 0).open >= 1 && at(i + 1, 0).open >= 1) continue;
      for (let j = 0; j < ROWS.length - 1; j++) {
        const q = [at(i, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1)];
        const lip = j >= 3, alva = lip && !!neve && neve((q[0].x + q[1].x) / 2, (q[0].z + q[1].z) / 2) > 0.4;
        const v = 0.88 + r() * 0.2;
        const put = (k: number) => {
          const t = q[k], jj = j + (k > 1 ? 1 : 0);
          pos.push(t.x, t.y, t.z);
          if (alva) {
            c.copy(jj === 3 ? azul : branco), suv.push(0, 0);
          } else if (lip) {
            c.copy(turf).multiplyScalar((jj === 3 ? 0.62 : 0.96) * v);
            suv.push(t.x / G, t.z / G + ROWS[jj][1]);
          } else {
            c.copy(foot).lerp(tone, Math.min(1, ROWS[jj][1] * 1.25 + 0.15)).multiplyScalar(v);
            suv.push(((i + (k % 2)) * 0.45) / M, (-ROWS[jj][1] * p.h) / M + pi * 0.3);
          }
          col.push(c.r, c.g, c.b);
          tex.push(alva ? 0 : lip ? SURF.grama : SURF.rocha);
        };
        if ((i + j) % 2) [0, 2, 1, 1, 2, 3].forEach(put);
        else [0, 2, 3, 0, 3, 1].forEach(put);
      }
      // pedras caídas no pé
      if (r() < 0.16 && at(i, 0).open < 0.2) {
        const t = at(i, 0), s = 0.16 + r() * 0.3;
        const dx = t.x - p.x, dz = t.z - p.z, L = Math.hypot(dx, dz), k = 0.12 + r() * 0.35;
        rubble.push(placed(neve ? boulder(pi * 40 + i, 2, "#747d8b", "#b4bec9", neve(t.x, t.z) > 0.4 ? "#dce8f2" : null) : rochas ? boulder(pi * 40 + i, 2, pe ?? "#6a3020", rochas[i % rochas.length], null) : boulder(pi * 40 + i, 2, "#857b70", "#b8ada0", r() < 0.5 ? "#6a8a3c" : null), [t.x + (dx / L) * k, 0.04, t.z + (dz / L) * k], s, r() * 6));
      }
    }
    // bloqueio: todo quadrado que o degrau corta (fora da rampa)
    const R = Math.max(p.rx, p.rz) * 1.25 + 2;
    for (let z = Math.floor(p.z - R); z <= p.z + R; z++)
      for (let x = Math.floor(p.x - R); x <= p.x + R; x++) {
        const { f, w } = plateauAt(p, x, z);
        if (Math.abs(f) > 1.4 || w > 1.2) continue;
        let lo = 1e9, hi = -1e9;
        for (const [dx, dz] of [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45], [0, 0]]) {
          const h = terrainH(x + dx, z + dz);
          (lo = Math.min(lo, h)), (hi = Math.max(hi, h));
        }
        if (hi - lo > 0.68) S.block(x, z, 0.45);
      }
    for (const [x, z] of pts) if (plateauAt(p, x, z).w < 1) S.bare(x, z, 0.75), S.shade(x + (x - p.x) * 0.06, z + 0.5, 1.3, 0.45);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute("suv", new THREE.Float32BufferAttribute(suv, 2));
  g.setAttribute("tex", new THREE.Float32BufferAttribute(tex, 1));
  g.computeVertexNormals();
  // beiral: grama deitada, iluminada como o chão de cima
  const nr = g.attributes.normal as THREE.BufferAttribute;
  for (let i = 0; i < tex.length; i++) if (tex[i] === SURF.grama || !tex[i]) nr.setXYZ(i, nr.getX(i) * 0.25, 1, nr.getZ(i) * 0.25);
  for (const q of [g, merge(rubble)]) {
    const m = new THREE.Mesh(q, S.mat);
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    S.g.add(m);
  }
}
