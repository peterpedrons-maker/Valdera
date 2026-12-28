import { alcanca, elo, lerp, sm, solta, sorte, tombo, type Elo } from "./gestos4";
import * as THREE from "three";
import { box, carve, cone, ell, paint, ring, type Prim } from "../sculpt";
import { DK, E, PI, abs, both, chain, cos, max, mistura, sin, type Bone, type Def, type V3 } from "./base";
import { base } from "./insetos";

// Corpos do Castelo dos Desertores: o ganso que guarda a despensa, a balista que ficou com um homem só, e os seis
// soldados do Quadrado, que são um corpo só porque ninguém mandou descansar.
const AZ = "#4a6498", AZD = "#2e4270", PT = "#c3ccd9", PTD = "#7f899a", VM = "#b03a34", VD = "#7a2422", MA = "#7e5a3a", MD = "#54392a", ML = "#a87c50", FE = "#565e6c";
const CHATO = { fac: 20, reto: true } as Partial<Prim>;
const R = (n: number, f: (a: number, i: number) => Prim | Prim[]): Prim[] => Array.from({ length: n }, (_, i) => f((i / n) * 2 * PI, i)).flat();
const eixo = new THREE.Vector3(), giro = new THREE.Quaternion();
// deita uma vara em pé no rumo `a` (0 = pra frente), `q` radianos
const deita = (o: THREE.Object3D, a: number, q: number) => void o.quaternion.copy(giro.setFromAxisAngle(eixo.set(cos(a), 0, -sin(a)), q));

// ================================================================= ganso de guarda: trapo vermelho no pescoço, bico serrilhado, asa que abre inteira
function ganso(): Def {
  const B = "#e9e4d8", BD = "#a9a496", BL = "#fffaf0", BI = "#e08a2e", BID = "#a85a1c", y = 0.52;
  const pena = (s: number, x: number, h: number, z: number, L: number, w: number, c: string): Prim => box([x * s, h, z - L / 2], [0.016, w, L / 2], c, 0.012, [0.12, -0.08 * s, 0.16 * s], 0.006);
  const b: Bone[] = [
    { at: [0, y, 0], parent: -1, prims: [ell([0, y, 0], [0.195, 0.185, 0.32], B, 0.05), ell([0, y - 0.04, 0.17], [0.165, 0.17, 0.2], BL, 0.05), ell([0, y - 0.13, -0.06], [0.14, 0.1, 0.22], BL, 0.05), cone([0, y + 0.02, -0.22], [0, y + 0.1, -0.46], 0.12, 0.03, B, 0.05), ...[-2, -1, 0, 1, 2].map((i) => box([i * 0.035, y + 0.08 - abs(i) * 0.012, -0.45], [0.026, 0.012, 0.11], i % 2 ? BD : BL, 0.01, [0.32, -i * 0.13, 0])),
      ...R(9, (a, i) => cone([sin(a) * 0.1, y - 0.06 + cos(a) * 0.09, 0.28], [sin(a) * 0.15, y - 0.1 + cos(a) * 0.11, 0.2], 0.05, 0.02, i % 2 ? BL : B, 0.03))] },
    // pescoço em dois ossos: baixo, e o alto que dá o bote
    { at: [0, y + 0.06, 0.24], parent: 0, prims: [...chain([[0, y - 0.02, 0.2], [0, y + 0.14, 0.32], [0, y + 0.32, 0.33]], 0.115, 0.064, B, 0.03), ring([0, y + 0.13, 0.31], 0.088, 0.024, VM, 0.006), cone([0.03, y + 0.1, 0.39], [0.08, y - 0.04, 0.42], 0.034, 0.008, VM, 0.008, { sz: 0.6 } as Partial<Prim>), cone([-0.02, y + 0.1, 0.4], [-0.05, y - 0.01, 0.43], 0.03, 0.006, VD, 0.008, { sz: 0.6 } as Partial<Prim>)] },
    { at: [0, y + 0.31, 0.33], parent: 1, prims: [...chain([[0, y + 0.3, 0.33], [0, y + 0.46, 0.31], [0, y + 0.58, 0.33]], 0.064, 0.062, B, 0.03), ell([0, y + 0.62, 0.36], [0.077, 0.078, 0.1], B, 0.03),
      // bico: raiz alta, dente de serra na beira, língua
      cone([0, y + 0.625, 0.43], [0, y + 0.585, 0.6], 0.056, 0.026, BI, 0.012), ell([0, y + 0.655, 0.45], [0.036, 0.034, 0.04], BI, 0.012), paint(ell([0, y + 0.575, 0.61], [0.03, 0.026, 0.02], BID)), ...both((s) => [ell([0.02 * s, y + 0.622, 0.52], [0.006, 0.006, 0.011], DK, 0), ell([0.062 * s, y + 0.65, 0.395], [0.02, 0.022, 0.022], DK, 0.003), ell([0.07 * s, y + 0.652, 0.402], [0.013, 0.015, 0.014], "#58a8e0", 0.001), ell([0.077 * s, y + 0.655, 0.408], [0.006, 0.008, 0.007], DK, 0), cone([0.04 * s, y + 0.69, 0.42], [0.078 * s, y + 0.675, 0.37], 0.015, 0.009, BD, 0.006)])] },
    // mandíbula
    { at: [0, y + 0.59, 0.42], parent: 2, prims: [cone([0, y + 0.575, 0.42], [0, y + 0.555, 0.57], 0.038, 0.018, BID, 0.008), ell([0, y + 0.575, 0.5], [0.014, 0.008, 0.05], "#d8586a", 0.002)] },
  ];
  for (const s of [1, -1]) b.push({ at: [0.15 * s, y + 0.1, 0.1], parent: 0, prims: [ell([0.175 * s, y + 0.05, 0.03], [0.045, 0.1, 0.17], B, 0.03), ...[0, 1, 2, 3, 4].map((i) => pena(s, 0.205 - i * 0.006, y + 0.07 - i * 0.026, -0.02 - i * 0.03, 0.3 - i * 0.015, 0.03, i % 2 ? BD : B)), ...[0, 1, 2, 3].map((i) => pena(s, 0.222, y + 0.1 - i * 0.032, 0.1 - i * 0.01, 0.16, 0.026, i % 2 ? BL : B)), paint(ell([0.21 * s, y - 0.03, -0.32], [0.08, 0.07, 0.1], "#5a5a60"))] });
  for (const s of [1, -1]) b.push({ at: [0.09 * s, 0.36, 0], parent: 0, prims: [cone([0.09 * s, 0.4, 0], [0.095 * s, 0.24, 0.01], 0.06, 0.028, B, 0.03), cone([0.095 * s, 0.25, 0.01], [0.1 * s, 0.04, 0.03], 0.022, 0.02, BI, 0.006), ...[-0.5, 0, 0.5].map((a) => cone([0.1 * s, 0.03, 0.03], [(0.1 + sin(a) * 0.13) * s, 0.016, 0.03 + cos(a) * 0.14], 0.019, 0.011, BI, 0.006)), box([0.1 * s, 0.014, 0.1], [0.05, 0.007, 0.05], BID, 0.012)] });
  const pl = [B, BD, BL];
  return base({ bones: b, voxel: 0.0135, blend: 0.03, top: 1.24, scale: 1.12, stride: 0.62, k: 0.012, pele: pl, dorso: 0.12, tex: (h) => (pl.includes(h) ? 12 : 0), pelo: [{ cols: [B, BL], n: 70, len: 0.07, r: 0.026, flow: [0, -0.4, -1], ossos: [0], sai: 0.12, alt: BD }],
    anat: { tipo: "livre", novos: [1, -1].flatMap((q, i) => [{ nome: "can" + i, at: [0.095 * q, 0.235, -0.005] as V3, pai: 6 + i }, { nome: "pe" + i, at: [0.1 * q, 0.05, 0.03] as V3, pai: "can" + i }]),
      pesos: (J) => (g, _x, y0) => { if (g < 6) return [[g, 1]]; const c = sm((0.255 - y0) / 0.04), f = sm((0.06 - y0) / 0.025); return [[g, 1 - c], [J["can" + (g - 6)], c * (1 - f)], [J["pe" + (g - 6)], c * f]]; } },
    // ganso bravo: anda requebrando com o pé que fica no chão, corre de pescoço rente e asa aberta, chia e bate
    anim: (p) => {
      const { t, phase, run, st, k, B: O, root } = p, J = p.J!, seg = p.s ?? 0, id = p.id ?? 0, l0 = id % 2 ? 1 : -1, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? solta(k * 1.2) : 0, rec = st === "recover" ? Math.exp(-seg * 5) : 0, dor = st === "hit" ? (1 - k) ** 1.4 : 0, mov = sm(run / 0.14), c = phase / (2 * PI), sw = sin(phase), F = t + id * 1.7, bravo = sm((run - 0.4) / 0.3), toa = (st === "idle" || st === "wander") && !mov ? 1 : 0, leg = 0.36;
      let y2 = mov * (0.025 * abs(sw) - 0.03) + 0.004 * sin(F * 2), z = -0.12 * w + (st === "strike" ? -0.12 * (1 - h) + 0.34 * h : 0) + 0.2 * rec - 0.2 * dor, rx = 0.12 * bravo - 0.2 * w + (st === "strike" ? 0.3 * h : 0) + 0.15 * rec - 0.25 * dor, rz = 0.15 * sw * mov + 0.25 * l0 * dor, n1 = 0.05 * sin(F * 1.3) + 0.85 * bravo - 0.6 * w + (st === "strike" ? -0.6 * (1 - h) + 0.95 * h : 0) + 0.6 * rec - 0.5 * dor, n2 = 0.05 * sin(F * 1.9) - 0.45 * bravo + 0.62 * w + (st === "strike" ? 0.62 * (1 - h) - 0.6 * h : 0) - 0.35 * rec - 0.3 * dor - 0.1 * mov * cos(2 * phase), ny = 0, bico = 0.1 + 0.35 * bravo * max(0, sin(t * 7)) + 0.6 * w + (st === "strike" ? 0.75 * (k < 0.45 ? 1 : 1 - sm((k - 0.45) / 0.15)) : 0) + 0.6 * dor;
      if (toa) { const T = 5.4, q = t + id * 1.3, u = q % T, s0 = sorte(Math.floor(q / T), id), e = sm(u / 0.5) * sm((3 - u) / 0.5), g = q / 1.7, n = Math.floor(g); ny = 0.7 * lerp(sorte(n - 1, id) - 0.5, sorte(n, id) - 0.5, sm((g - n) * 6)); if (s0 < 0.4) (n1 += 1.35 * e), (n2 += (0.5 + 0.12 * sin(t * 12)) * e), (rx += 0.25 * e), (bico += 0.3 * abs(sin(t * 12)) * e); else if (s0 < 0.6) (ny = lerp(ny, 1.5 * l0, e)), (n2 += 0.7 * e), (bico += 0.2 * e); }
      let asa = 0.12 * mov + 0.55 * bravo + 0.95 * w + (st === "strike" ? 0.95 * (1 - h) + 0.55 * h : 0) + 0.5 * dor, bate = sin(t * 15) * 0.26 * (w + (st === "strike" ? 1 : 0) + 0.5 * rec) + sin(t * 11) * 0.12 * bravo;
      if (st === "dead") { // corre um passo torto, tomba de lado, o pescoço cai por último e a asa dá a última batida
        const q = sm((seg - 0.08) / 0.34) ** 1.3, qu = seg > 0.42 ? abs(sin((seg - 0.42) * 11)) * Math.exp(-(seg - 0.42) * 7) : 0, f = sm((seg - 0.3) / 0.5), tr = seg > 0.7 && seg < 1.4 ? sin(seg * 46) * (1.4 - seg) * 0.4 : 0;
        root.position.set(0.1 * l0 * q, 0, 0.1 * q), root.rotation.set(0, 0, 0), O[0].rotation.set(0.1 * q, 0.2 * l0 * q, l0 * (1.42 * q - 0.12 * qu)), root.position.y = -0.33 * q + 0.05 * qu;
        E(O[1], -0.4 * q * (1 - f) + 0.75 * f, 0.3 * l0 * f), E(O[2], -0.3 * q * (1 - f) + 0.5 * f, 0.35 * l0 * f), E(O[3], 0.4 * q), E(O[4], 0, 0.5 * q, 0.75 * q * (1 - 0.6 * f) + tr), E(O[5], 0, -0.5 * q, -0.75 * q * (1 - 0.6 * f) - tr * 0.4);
        for (const i of [0, 1]) E(O[6 + i], (i ? 0.5 : -0.35) * q + tr * 0.3, 0), E(O[J["can" + i]], 0.5 * q), E(O[J["pe" + i]], 0.5 * q);
        return;
      }
      root.position.set(0.03 * sw * mov, y2, z), root.rotation.set(0, 0, 0), E(O[0], rx, 0.12 * cos(phase) * mov, rz);
      E(O[1], n1 - rx * 0.6, ny * 0.5 - 0.1 * cos(phase) * mov, -rz * 0.6), E(O[2], n2 - rx * 0.4, ny * 0.6, -rz * 0.5), E(O[3], Math.min(1, bico) * 0.7);
      E(O[4], 0, 0.7 * asa, 1.25 * asa + bate), E(O[5], 0, -0.7 * asa, -1.25 * asa - bate);
      const be = 0.58, S = 0.62 * be;
      for (const [i, q] of [[0, 1], [1, -1]] as const) { // joelho de ave dobra pra trás
        const f0 = c + i * 0.5, f = f0 - Math.floor(f0), dz = (f < be ? S * (0.5 - f / be) : S * (-0.5 + sm((f - be) / (1 - be)))) * mov, dy = (f < be ? 0 : 0.11 * sin(PI * ((f - be) / (1 - be)))) * mov, pt = (f < be ? 0.5 * sm((f / be - 0.7) / 0.3) : lerp(0.7, -0.25, sm((f - be) / (1 - be)))) * mov;
        const av = 0.16 * (st === "strike" ? h : rec) * (i ? -0.4 : 1), [au, al] = alcanca(PERNA, leg + q * 0.09 * sin(rz) + y2 - 0.012, z, 0.05 + dy + 0.03 * max(0, pt), 0.03 + dz + av, -1);
        E(O[6 + i], au - rx, 0, -rz), E(O[J["can" + i]], al - au), E(O[J["pe" + i]], pt - al);
      }
    } });
}
const PERNA: Elo = elo({ hip: [0.09, 0.36, 0], kn: [0.095, 0.235, -0.005], an: [0.1, 0.05, 0.03] } as never);

// ================================================================= escorpião de muralha: cavalete, calha, dois braços de arco com corda de tripa, e o homem que sobrou na manivela
function escorpiao(): Def {
  const y = 0.98, L = 0.62, al = 0.32, X0 = 0.17, Z0 = 0.44, S = "#cda182";
  // ponta do braço e porca em repouso, no plano da calha
  const T0: V3 = [X0 + L * cos(al), y, Z0 - L * sin(al)], N0 = 0.14, corda0 = Math.hypot(T0[0], T0[2] - N0);
  const b: Bone[] = [
    { at: [0, 0.6, 0], parent: -1, prims: [cone([0, 0.1, 0], [0, 0.84, 0], 0.075, 0.062, MA, 0.006), ...[0.5, 2.64, 4.71].flatMap((a) => [cone([sin(a) * 0.56, 0.05, cos(a) * 0.56], [sin(a) * 0.05, 0.56, cos(a) * 0.05], 0.05, 0.046, i3(a), 0.006), cone([sin(a) * 0.5, 0.05, cos(a) * 0.5], [0, 0.1, 0], 0.036, 0.036, MD, 0.006), box([sin(a) * 0.57, 0.04, cos(a) * 0.57], [0.07, 0.04, 0.07], FE, 0.01, [0, a, 0])]), ring([0, 0.8, 0], 0.08, 0.022, FE, 0.003), ring([0, 0.3, 0], 0.084, 0.018, FE, 0.003), box([0.0, 0.42, 0.06], [0.09, 0.12, 0.05], AZ, 0.012), box([0.0, 0.42, 0.112], [0.075, 0.012, 0.004], VM, 0.001, [0, 0, 0.7])] },
    { at: [0, 0.86, 0], parent: 0, prims: [
      box([0, y - 0.05, -0.02], [0.075, 0.045, 0.62], MA, 0.012), ...both((s) => [box([0.05 * s, y + 0.005, -0.02], [0.018, 0.022, 0.6], ML, 0.006), box([0.15 * s, y, Z0], [0.055, 0.16, 0.06], MA, 0.012), box([0.15 * s, y + 0.17, Z0], [0.07, 0.02, 0.075], FE, 0.006), box([0.15 * s, y - 0.17, Z0], [0.07, 0.02, 0.075], FE, 0.006), cone([X0 * s, y - 0.15, Z0], [X0 * s, y + 0.15, Z0], 0.036, 0.036, "#d8c69a", 0.004), ...[-0.1, -0.03, 0.04, 0.11].map((h) => ring([X0 * s, y + h, Z0], 0.036, 0.009, "#a8935e", 0.002)), cone([0.075 * s, y - 0.04, -0.56], [0.17 * s, y - 0.04, -0.56], 0.02, 0.02, FE, 0.004)]),
      box([0, y + 0.13, Z0], [0.2, 0.028, 0.05], MD, 0.008), box([0, y - 0.13, Z0], [0.2, 0.028, 0.05], MD, 0.008), box([0, y - 0.03, 0.6], [0.05, 0.05, 0.03], FE, 0.008), cone([-0.09, y - 0.04, -0.52], [0.09, y - 0.04, -0.52], 0.042, 0.042, ML, 0.004, CHATO), cone([0, y + 0.0, -0.5], [0, y + 0.01, -0.1], 0.009, 0.009, "#a8935e", 0.002)] },
  ];
  for (const s of [1, -1]) {
    const p = b.length;
    b.push({ at: [X0 * s, y, Z0], parent: 1, prims: [cone([X0 * s, y, Z0], [T0[0] * s, y, T0[2]], 0.045, 0.026, MD, 0.006), ring([(X0 + 0.16) * s, y, Z0 - 0.053], 0.001, 0.001, FE), ell([(X0 + 0.2 * cos(al)) * s, y, Z0 - 0.2 * sin(al)], [0.03, 0.048, 0.048], FE, 0.004), ell([(X0 + 0.42 * cos(al)) * s, y, Z0 - 0.42 * sin(al)], [0.026, 0.042, 0.042], FE, 0.004), ell([T0[0] * s, y, T0[2]], [0.034, 0.04, 0.034], FE, 0.004)] });
    b.push({ at: [T0[0] * s, y, T0[2]], parent: p, prims: [cone([T0[0] * s, y, T0[2]], [0.012 * s, y, N0], 0.011, 0.011, "#efe2c2", 0.002)] });
  }
  // 6: a lança na calha
  b.push({ at: [0, y + 0.03, N0], parent: 1, prims: [cone([0, y + 0.035, N0], [0, y + 0.035, N0 + 0.82], 0.02, 0.018, ML, 0.003), cone([0, y + 0.035, N0 + 0.8], [0, y + 0.035, N0 + 1.02], 0.05, 0.003, "#dfe8f2", 0.004, { fac: 4, reto: true } as Partial<Prim>), ...R(3, (a) => box([sin(a) * 0.035, y + 0.035 + cos(a) * 0.035, N0 + 0.1], [0.005, 0.035, 0.07], VM, 0.003, [0, 0, -a]))] });
  // 7: o homem que ficou; 8: a cabeça; 9 e 10: os braços na manivela; 11: a manivela
  b.push({ at: [0, 0.42, -0.92], parent: 0, prims: [ell([0, 0.86, -0.9], [0.19, 0.24, 0.14], "#6e7482", 0.05), ell([0, 1.04, -0.89], [0.215, 0.12, 0.14], AZ, 0.05), ell([0, 0.62, -0.92], [0.16, 0.12, 0.14], "#4a4a54", 0.05), ring([0, 0.7, -0.91], 0.165, 0.028, MD, 0.004), ...both((s) => [cone([0.1 * s, 0.6, -0.9], [0.17 * s, 0.32, -0.76], 0.085, 0.062, "#4a4a54", 0.03), cone([0.17 * s, 0.33, -0.76], [0.16 * s, 0.06, -0.94], 0.062, 0.05, MD, 0.02), ell([0.165 * s, 0.05, -0.87], [0.058, 0.05, 0.11], MD, 0.02), ell([0.2 * s, 1.1, -0.89], [0.09, 0.075, 0.09], PTD, 0.012)]), paint(cone([-0.16, 1.1, -0.8], [0.14, 0.72, -0.76], 0.04, 0.04, VM))] });
  b.push({ at: [0, 1.12, -0.89], parent: 7, prims: [cone([0, 1.08, -0.89], [0, 1.2, -0.88], 0.06, 0.055, S, 0.02), ell([0, 1.29, -0.87], [0.115, 0.135, 0.125], S, 0.03), ell([0, 1.21, -0.82], [0.085, 0.06, 0.085], "#6a5644", 0.02), ell([0, 1.29, -0.74], [0.022, 0.03, 0.028], S, 0.01), ...both((s) => [ell([0.045 * s, 1.315, -0.76], [0.019, 0.013, 0.012], "#fff8ea", 0.001), ell([0.043 * s, 1.314, -0.75], [0.009, 0.011, 0.008], DK, 0), cone([0.02 * s, 1.345, -0.75], [0.078 * s, 1.35, -0.765], 0.011, 0.007, "#5a4636", 0.004)]), ell([0, 1.375, -0.88], [0.13, 0.09, 0.14], PTD, 0.01), ell([0, 1.36, -0.88], [0.215, 0.022, 0.22], PT, 0.008), cone([0, 1.46, -0.78], [0, 1.46, -0.98], 0.011, 0.013, PT, 0.006)] });
  for (const s of [1, -1]) b.push({ at: [0.21 * s, 1.08, -0.88], parent: 7, prims: [cone([0.22 * s, 1.08, -0.88], [0.27 * s, 0.86, -0.78], 0.065, 0.052, "#6e7482", 0.03), cone([0.27 * s, 0.86, -0.78], [0.2 * s, 0.93, -0.6], 0.05, 0.042, MD, 0.02), ell([0.19 * s, 0.94, -0.57], [0.045, 0.045, 0.045], S, 0.012)] });
  b.push({ at: [0, y - 0.04, -0.56], parent: 1, prims: both((s) => [cone([0.17 * s, y - 0.04, -0.56], [0.17 * s, y + 0.1, -0.56], 0.016, 0.016, FE, 0.003), cone([0.17 * s, y + 0.1, -0.56], [0.25 * s, y + 0.1, -0.56], 0.02, 0.02, ML, 0.003)]) });
  const ang = (x: number, z: number) => Math.atan2(x, z), a0 = ang(-T0[0], N0 - T0[2]);
  return base({ bones: b, voxel: 0.0158, blend: 0.02, k: 0.006, top: 1.5, scale: 1.34, lean: 0.24, stride: 1, tex: () => 0,
    anim: ({ t, st, k, s: seg, B, root }) => {
      const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, solta = st === "strike" ? k : 1, puxa = w > 0 ? w : st === "strike" ? max(0, 1 - k * 6) : 0.06;
      // braço abre pra trás, a corda fecha o triângulo e a porca corre na calha
      const g = 0.62 * puxa, tx = X0 + L * cos(al + g), tz = Z0 - L * sin(al + g), nz = tz - Math.sqrt(max(0, corda0 ** 2 - tx ** 2)) , f = ang(-tx, nz - tz) - a0 - g;
      E(B[2], 0, g), E(B[4], 0, -g), E(B[3], 0, f), E(B[5], 0, -f);
      const voa = st === "strike" ? k : 0;
      B[6].position.set(0, 0.15, nz + voa * 7), B[6].visible = true, B[6].scale.setScalar(voa > 0.25 ? 0.001 : st === "recover" ? 0.001 : 1);
      E(B[1], -0.05 + sin(t * 0.8) * 0.012 - 0.1 * w + 0.14 * sin(solta * PI) * (st === "strike" ? 1 : 0), 0, 0.5 * dead);
      const roda = w > 0 ? w * 14 : 0;
      E(B[11], roda), E(B[7], 0.16 + 0.12 * sin(roda) + sin(t * 1.4) * 0.02 + 0.5 * dead, 0, 0.25 * dead), E(B[8], -0.12 + sin(t * 0.9) * 0.05 + 0.6 * dead, sin(t * 0.6) * 0.25 * (1 - w));
      E(B[9], 0.2 * sin(roda) - 0.05, 0, 0.0), E(B[10], 0.2 * sin(roda) - 0.05);
      root.position.set(0, -0.12 * dead, st === "strike" ? -0.09 * sin(k * PI) : 0), root.rotation.set(-0.1 * dead, 0, 0.3 * dead);
    } });
  function i3(a: number) { return a > 4 ? ML : MA; }
}

// ================================================================= O Quadrado: três na frente, três atrás; escudo encostado em escudo, passo igual, e nenhum rosto igual ao outro
const COL = [0.48, 0, -0.48], ROW = [0.24, -0.34];
const T = (i: number) => 1 + i * 4, ESC = 25, PIQ = 30, RUMO = [0.75, 0, -0.75, 2.35, PI, -2.35];
function quadrado(): Def {
  const AN = [["#d8a884", "#8a4a2a", 0.05], ["#a8765a", "#b8b2a6", 0.12], ["#c89478", "#2a2220", 0], ["#e0b898", "#c89a5a", 0], ["#8a5c40", "#1e1a1a", 0.09], ["#cc9c80", "#8a8278", 0.15]] as [string, string, number][];
  const pes: Bone[] = [], escudos: Bone[] = [], piques: Bone[] = [];
  AN.forEach(([pele, pelo, barba], i) => {
    const x = COL[i % 3], z = ROW[Math.floor(i / 3)], pano = i % 2 ? AZD : AZ, malha = i === 4 ? "#6a5a4e" : "#7b8290";
    pes.push({ at: [x, 0.86, z], parent: 0, prims: [
      ell([x, 0.9, z], [0.155, 0.12, 0.115], "#4c4e58", 0.05), ell([x, 1.08, z], [0.165, 0.18, 0.125], malha, 0.05), ell([x, 1.25, z], [0.205, 0.13, 0.135], malha, 0.05), paint(box([x, 1.05, z + 0.12], [0.085, 0.3, 0.09], pano)), paint(box([x, 1.05, z - 0.12], [0.085, 0.3, 0.09], pano)), paint(box([x + 0.01, 1.12, z + 0.13], [0.07, 0.012, 0.06], VM, 0, [0, 0, 0.75])), paint(box([x + 0.01, 1.12, z + 0.13], [0.07, 0.012, 0.06], VM, 0, [0, 0, -0.75])), ring([x, 0.93, z], 0.15, 0.026, MD, 0.004, { sz: 0.8 } as Partial<Prim>),
      ...R(7, (a, j) => cone([x + sin(a) * 0.13, 0.9, z + cos(a) * 0.11], [x + sin(a) * 0.19, 0.66 - (j % 3) * 0.03, z + cos(a) * 0.17], 0.05, 0.024, j % 2 ? pano : AZD, 0.016)),
      ...both((s) => [ell([x + 0.195 * s, 1.33, z], [0.09, 0.065, 0.095], PTD, 0.01), ell([x + 0.21 * s, 1.285, z], [0.085, 0.045, 0.09], PT, 0.006)]),
      // braço da lança (direito) dobrado no peito; o outro segura a alça do escudo
      cone([x - 0.21, 1.29, z], [x - 0.27, 1.1, z + 0.06], 0.062, 0.05, malha, 0.02), cone([x - 0.27, 1.1, z + 0.06], [x - 0.22, 1.2, z + 0.19], 0.05, 0.042, MD, 0.016), ell([x - 0.215, 1.22, z + 0.2], [0.046, 0.05, 0.046], pele, 0.01),
      cone([x + 0.21, 1.29, z], [x + 0.25, 1.05, z + 0.1], 0.062, 0.05, malha, 0.02), cone([x + 0.25, 1.05, z + 0.1], [x + 0.1, 0.98, z + 0.25], 0.05, 0.042, MD, 0.016), ell([x + 0.08, 0.98, z + 0.27], [0.045, 0.045, 0.045], pele, 0.01),
      ...(i === 5 ? [box([x, 1.1, z - 0.2], [0.17, 0.19, 0.07], MA, 0.03), cone([x - 0.2, 1.32, z - 0.2], [x + 0.2, 1.32, z - 0.2], 0.065, 0.065, "#b8a888", 0.01)] : i === 3 ? [cone([x + 0.1, 0.94, z - 0.17], [x + 0.13, 1.42, z - 0.2], 0.05, 0.05, MD, 0.01), ...[0, 1, 2, 3].map((j) => cone([x + 0.1 + j * 0.018, 1.42, z - 0.2], [x + 0.1 + j * 0.022, 1.56, z - 0.21], 0.01, 0.018, j % 2 ? VM : "#f0e8d8", 0.003))] : [])] });
    const h = 1.52;
    pes.push({ at: [x, 1.38, z], parent: T(i), prims: [cone([x, 1.34, z], [x, 1.46, z + 0.01], 0.062, 0.058, pele, 0.02), ell([x, h, z + 0.02], [0.108, 0.128, 0.12], pele, 0.03), ell([x, h - 0.06, z + 0.05], [0.08, 0.055, 0.082], barba ? pelo : pele, 0.02), ...(barba ? [cone([x, h - 0.08, z + 0.09], [x, h - 0.08 - barba, z + 0.12], 0.055, 0.018, pelo, 0.016)] : []), ell([x, h - 0.005, z + 0.142], [0.02, 0.028, 0.026], pele, 0.008), ...both((s) => [ell([x + 0.042 * s, h + 0.02, z + 0.126], [0.018, 0.014, 0.012], "#fff8ea", 0.001), ell([x + 0.041 * s, h + 0.02, z + 0.136], [0.009, 0.012, 0.007], DK, 0), cone([x + 0.018 * s, h + 0.048, z + 0.136], [x + 0.074 * s, h + 0.053, z + 0.118], 0.011, 0.007, pelo, 0.004), paint(ell([x + 0.045 * s, h - 0.006, z + 0.13], [0.024, 0.01, 0.02], mistura(pele, "#5a3a4a", 0.45)))]),
      // chapéu de ferro, menos o do meio de trás (faixa na testa) e o do canto (elmo com nasal)
      ...(i === 4 ? [ell([x, h + 0.08, z - 0.005], [0.116, 0.085, 0.125], pelo, 0.02), ring([x, h + 0.075, z + 0.01], 0.112, 0.022, "#e0d8c8", 0.004, { sz: 1.08 } as Partial<Prim>), ell([x + 0.06, h + 0.08, z + 0.115], [0.026, 0.02, 0.014], VM, 0.004)]
        : i === 2 ? [ell([x, h + 0.075, z], [0.126, 0.1, 0.136], PT, 0.008), box([x, h + 0.02, z + 0.142], [0.014, 0.055, 0.01], PT, 0.005), ring([x, h + 0.045, z], 0.122, 0.014, PTD, 0.003, { sz: 1.08 } as Partial<Prim>), ell([x, h - 0.05, z - 0.03], [0.12, 0.1, 0.1], "#7b8290", 0.02)]
        : [ell([x, h + 0.085, z], [0.122, 0.09, 0.132], i % 2 ? PTD : PT, 0.008), ell([x, h + 0.065, z], [0.205, 0.02, 0.21], i % 2 ? PT : PTD, 0.008), cone([x, h + 0.17, z + 0.08], [x, h + 0.165, z - 0.1], 0.01, 0.012, PTD, 0.005)])] });
    for (const s of [1, -1]) pes.push({ at: [x + 0.08 * s, 0.86, z], parent: 0, prims: [cone([x + 0.08 * s, 0.86, z], [x + 0.095 * s, 0.46, z + 0.02], 0.085, 0.06, "#4c4e58", 0.03), ell([x + 0.095 * s, 0.46, z + 0.04], [0.062, 0.062, 0.05], PTD, 0.006), cone([x + 0.095 * s, 0.45, z + 0.02], [x + 0.1 * s, 0.07, z], 0.06, 0.048, MD, 0.016), ell([x + 0.1 * s, 0.05, z + 0.05], [0.056, 0.05, 0.11], MD, 0.02)] });
    const px = x - 0.215, pz = z + 0.2;
    piques.push({ at: [px, 1.22, pz], parent: T(i), prims: [cone([px, 0.62, pz], [px, 2.42, pz], 0.022, 0.018, i % 2 ? ML : MA, 0.003), cone([px, 2.4, pz], [px, 2.7, pz], 0.05, 0.003, "#e6eef6", 0.004, { sz: 0.5 } as Partial<Prim>), ell([px, 2.4, pz], [0.032, 0.032, 0.032], FE, 0.004), ...(i === 1 ? [box([px + 0.17, 2.18, pz], [0.16, 0.15, 0.01], AZ, 0.012, [0, 0, 0.06]), box([px + 0.17, 2.18, pz + 0.008], [0.15, 0.014, 0.008], VM, 0.002, [0, 0, 0.75]), box([px + 0.17, 2.18, pz + 0.008], [0.15, 0.014, 0.008], VM, 0.002, [0, 0, -0.62])] : [cone([px, 2.34, pz], [px + 0.03, 2.12, pz + 0.03], 0.024, 0.008, i % 2 ? VM : PT, 0.008)])] });
  });
  // pavês: tábua coberta de pano pintado, nervura no meio, ferro na beira, brasão riscado
  const paves = (c: V3, deitado: boolean, i: number): Prim[] => { const d = (a: V3): V3 => (deitado ? [c[0] + Math.sign(c[0]) * a[2], c[1] + a[1], c[2] + a[0]] : [c[0] + a[0], c[1] + a[1], c[2] + a[2]]), q = (h: V3): V3 => (deitado ? [h[2], h[1], h[0]] : h), rz = (g: number): V3 => (deitado ? [-g, 0, 0] : [0, 0, g]), cor = i % 2 ? "#3d568a" : AZ;
    return [box(d([0, 0, 0]), q([0.255, 0.55, 0.035]), cor, 0.03), box(d([0, 0, 0.035]), q([0.05, 0.545, 0.034]), PT, 0.014), ...[0.5, -0.5].map((h) => box(d([0, h, 0.012]), q([0.258, 0.035, 0.036]), PTD, 0.008)), ell(d([0, 0.1, 0.075]), q([0.085, 0.085, 0.034]), PT, 0.008), ...[0.6, -0.6].map((g) => box(d([0, 0.1, 0.1]), q([0.15, 0.013, 0.012]), VM, 0.002, rz(g))), ...(i === 1 ? [carve(ell(d([0.17, 0.4, 0.03]), q([0.05, 0.06, 0.08]), MD), 0.006)] : []), ...(i === 2 ? [cone(d([-0.13, -0.2, 0.03]), d([-0.2, -0.12, 0.3]), 0.011, 0.011, ML, 0.003), box(d([-0.2, -0.12, 0.29]), q([0.03, 0.03, 0.04]), "#f0e8d8", 0.004)] : [])]; };
  COL.forEach((x, i) => { const c: V3 = [x * 1.08, 0.64, 0.66]; escudos.push({ at: c, parent: 0, prims: paves(c, false, i) }); });
  for (const s of [1, -1]) { const c: V3 = [0.86 * s, 0.64, 0.24], e: V3 = [0.87 * s, 0.64, -0.3]; escudos.push({ at: [0.86 * s, 0.64, 0], parent: 0, prims: [...paves(c, true, s > 0 ? 3 : 4), ...paves(e, true, s > 0 ? 4 : 3)] }); }
  const base0: V3[] = [...COL.map((x): V3 => [x * 1.08, -0.22, 0.66]), [0.86, -0.22, 0], [-0.86, -0.22, 0]];
  const bones: Bone[] = [{ at: [0, 0.86, 0], parent: -1, prims: [ell([0, 0.9, 0], [0.03, 0.03, 0.03], MD)] }, ...pes, ...escudos, ...piques];
  // move os escudos juntos: `f` pra fora, `y` pra cima, `g` deitados
  const muro = (B: THREE.Bone[], f: number, y: number, g: number) => { for (let i = 0; i < 5; i++) { const [x, h, z] = base0[i], lado = i > 2; B[ESC + i].position.set(x + (lado ? Math.sign(x) * f : 0), h + y, z + (lado ? 0 : f)); lado ? E(B[ESC + i], 0, 0, Math.sign(x) * -g) : E(B[ESC + i], g); } };
  const lancas = (B: THREE.Bone[], q: (i: number) => number, rumo: (i: number) => number = () => 0) => { for (let i = 0; i < 6; i++) deita(B[PIQ + i], rumo(i), q(i)); };
  const vai = (w: number, s: number, a: number, b: number) => (s <= 0 ? a * w : a + (b - a) * Math.min(1, s * 5)) * (s > 0.62 ? 1 - (s - 0.62) / 0.38 : 1);
  return base({ bones, voxel: 0.0182, blend: 0.02, k: 0.006, top: 1.9, scale: 1.3, lean: 0.24, stride: 1.05, tex: (h) => (h === AZ || h === AZD ? 5 : 0),
    anim: ({ t, phase, run, st, k, s: seg, B, root }) => {
      const dead = st === "dead" ? tombo(seg) : 0, w = st === "windup" ? sm(k * 1.12) : 0, h = st === "strike" ? sin(k * PI) : 0, p = sin(phase), bat = abs(p) * 0.035 * run;
      for (let i = 0; i < 6; i++) {
        B[T(i)].position.y = 0, B[PIQ + i].position.y = 0.36;
        const o = T(i), fr = i < 3 ? 1 : -1, at = sin(t * 1.5 + i * 1.7);
        E(B[o], 0.05 + 0.1 * run - 0.1 * w + 0.25 * h + at * 0.012 + 0.35 * dead * fr, 0, -0.18 * dead * (i % 3 - 1));
        // cada um olha pro seu lado, e volta pra frente quando anda
        E(B[o + 1], sin(t * 0.8 + i) * 0.05 + 0.55 * dead, (i > 2 ? [0.7, 0, -0.7][i - 3] : [0.3, 0, -0.3][i]) * (1 - run) + sin(t * 0.5 + i * 2.1) * 0.22 * (1 - run));
        E(B[o + 2], p * 0.52 * run - 1.45 * dead), E(B[o + 3], -p * 0.52 * run - 1.45 * dead);
      }
      muro(B, 0.03 * h + 0.25 * dead, bat * 0.6 - 0.35 * dead, 0.06 + 1.35 * dead);
      lancas(B, (i) => 0.1 + at2(t, i) + 0.12 * run - 0.12 * w + 0.5 * h + 1.3 * dead, (i) => (dead ? RUMO[i] : 0));
      root.position.set(0, bat - 0.42 * dead, h * 0.2), root.rotation.set(0, 0, 0);
    },
    acts: {
      // batem o conto da lança no chão, três vezes, e gritam juntos
      brado: { dur: 1.5, f: ({ B, root }, _w, s) => { const g = abs(sin(s * PI * 3)) * (s < 0.95 ? 1 : 0); for (let i = 0; i < 6; i++) B[PIQ + i].position.y += 0.34 * g, B[T(i) + 1].rotation.x -= 0.3; muro(B, 0.05 * (1 - g), 0.1 * g, 0.06); root.position.y += 0.03 * g; } },
      // recolhem e batem o muro pra fora
      fecha: { dur: 0.6, wob: 0.01, f: ({ B }, w, s) => { const f = vai(w, s, -0.16, 0.5); muro(B, f, 0.06 * w, 0.06 - f * 0.35); for (let i = 0; i < 6; i++) B[T(i)].rotation.x += s > 0 ? 0.3 * (1 - s) : -0.14 * w, B[PIQ + i].rotation.x -= 0.1; } },
      // um passo só, com o peso dos seis, lanças no rumo
      avanca: { dur: 0.8, fwd: [-0.35, 0.5, 0.15], tip: [-0.05, 0.12, 0.02], f: ({ B, t }, w, s) => { lancas(B, () => vai(w, s, 1.15, 1.5)); const g = s > 0 ? sin(t * 17) : 0; for (let i = 0; i < 6; i++) B[T(i) + 2].rotation.x = g * 0.7, B[T(i) + 3].rotation.x = -g * 0.7 - 0.25 * (s > 0 ? 0 : w), B[T(i)].rotation.x += 0.22 * w; muro(B, 0.1 * w, 0.02, -0.12 * w); } },
      // as seis lanças deitam cada uma num rumo
      piques: { dur: 1, f: ({ B }, w, s) => { const q = vai(w, s, -0.3, 1.52); lancas(B, () => q, (i) => RUMO[i]); for (let i = 0; i < 6; i++) B[T(i)].rotation.y = RUMO[i] * 0.45 * w, B[T(i) + 1].rotation.y = RUMO[i] * 0.4 * w; muro(B, 0.12 * w, -0.06 * w, 0.2 * w); } },
      // giram no próprio eixo, muro na frente, varrendo com o canto
      "meia-volta": { dur: 0.75, spin: [-0.08, 0.5, 1], up: [0.02, 0.05, 0], f: ({ B, t }, w) => { lancas(B, () => 0.55 * w); for (let i = 0; i < 6; i++) B[T(i) + 2].rotation.x = sin(t * 20) * 0.35 * w, B[T(i) + 3].rotation.x = -sin(t * 20) * 0.35 * w; muro(B, 0.1 * w, 0, -0.1 * w); } },
      // a frente ajoelha; os de trás atiram por cima
      porcima: { dur: 0.95, f: ({ B }, w, s) => { for (let i = 0; i < 3; i++) B[T(i)].position.y = -0.3 * w, B[T(i)].rotation.x += 0.3 * w, B[T(i) + 2].rotation.x = -1.1 * w, B[T(i) + 3].rotation.x = 0.5 * w; for (let i = 3; i < 6; i++) B[T(i)].rotation.x = vai(w, s, -0.32, 0.3), B[T(i) + 1].rotation.x = -0.4 * w; muro(B, 0.08 * w, 0, 0.06 - 0.22 * w); lancas(B, (i) => (i < 3 ? 1.0 * w : vai(w, s, -0.75, 1.1))); if (s > 0.9) for (let i = 0; i < 3; i++) B[T(i)].position.y = 0; } },
      // o muro vira telhado por cima da cabeça, e os escudos caem
      telhado: { dur: 1.05, f: ({ B }, w, s) => { const u = s > 0.62 ? 1 - (s - 0.62) / 0.38 : w; for (let i = 0; i < 5; i++) { const [x, h, z] = base0[i], o = B[ESC + i], lado = i > 2; o.position.set(x + (lado ? -Math.sign(x) * 0.42 : 0) * u, h + 1.28 * u, z - (lado ? 0.36 : 0.36) * u); lado ? E(o, 0, 0, Math.sign(x) * 1.25 * u) : E(o, -1.38 * u); } for (let i = 0; i < 6; i++) B[T(i)].rotation.x += 0.22 * u, B[T(i) + 1].rotation.x = -0.35 * u; lancas(B, () => 1.35 * u, (i) => RUMO[i]); } },
    } });
}
const at2 = (t: number, i: number) => sin(t * 1.1 + i * 2) * 0.018;

export const CASTELO_BICHOS: Record<string, () => Def> = { "ganso-guarda": ganso, "escorpiao-muralha": escorpiao, quadrado };
