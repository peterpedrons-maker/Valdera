import * as THREE from "three";
import { CASAS } from "@/sim/data/casas";
import type { Torch } from "./world";

// RUA LIVRE. Entre as casas de cidade e vilarejo não fica nada solto no caminho: poste, vaso, barril, caixa, banco. Quem desenha a cidade não precisa se
// lembrar disso: toda peça pequena que nasce de pé no chão da rua é deixada de fora aqui, junto com a sombra, a luz e o bloqueio dela. Ficam a feira, a fonte,
// o muro, o que está pendurado na parede, e o que encosta numa parede de lado sem estreitar beco nem porta.
type G = THREE.BufferGeometry;
const PERTO = 15, MIUDO = 2.3; // até onde vai a rua, contando da casa (a praça inteira cabe); daqui pra cima não é miudeza
const longe = (c: (typeof CASAS)[number], x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.W / 2), Math.max(0, Math.abs(z - c.z) - c.D / 2));
// casa sozinha no campo não faz rua
const DE_CIDADE = CASAS.filter((c) => CASAS.some((o) => o !== c && Math.hypot(o.x - c.x, o.z - c.z) < 36));
export function naRua(x: number, z: number): boolean {
  let a = 1e9, b = 1e9, casa: (typeof CASAS)[number] | null = null;
  for (const c of DE_CIDADE) {
    if (Math.abs(c.z - z) > 30 || Math.abs(c.x - x) > 30) continue;
    const d = longe(c, x, z);
    if (d < a) (b = a), (a = d), (casa = c);
    else if (d < b) b = d;
  }
  if (!casa || a > PERTO || a <= 0) return false;
  const naPorta = z > casa.z + casa.D / 2 - 0.2 && Math.abs(x - casa.porta) < 3.2;
  return !(a < 1.9 && b > 7 && !naPorta);
}

const fora: [number, number][] = []; // o que ficou de fora neste mapa: a luz e a chama do mesmo lugar também saem
const caixa = new THREE.Box3(), v = new THREE.Vector3();
/** Tira das peças de um desenho as que atrapalham a rua. `base`: onde o desenho vai ser posto. */
export function ruaLivre(parts: G[], base: THREE.Matrix4, folha: boolean): G[] {
  v.setFromMatrixPosition(base);
  const l = parts.map((g) => { g.computeBoundingBox(); return caixa.copy(g.boundingBox!).applyMatrix4(base).clone(); });
  if (!l.some((q) => q.max.x - q.min.x <= MIUDO && q.max.z - q.min.z <= MIUDO && naRua((q.min.x + q.max.x) / 2, (q.min.z + q.max.z) / 2))) return parts;
  if (folha) return parts.filter((_, i) => !fora.some(([x, z]) => Math.hypot(x - (l[i].min.x + l[i].max.x) / 2, z - (l[i].min.z + l[i].max.z) / 2) < 0.7));
  // peças que se tocam são uma coisa só (o poste é base, haste e lanterna)
  const de = l.map((_, i) => i), raiz = (i: number): number => (de[i] === i ? i : (de[i] = raiz(de[i])));
  const soltas = l.map((q) => q.clone().expandByScalar(0.05)), ordem = de.slice().sort((a, b) => soltas[a].min.x - soltas[b].min.x);
  for (let a = 0; a < ordem.length; a++) for (let b = a + 1; b < ordem.length && soltas[ordem[b]].min.x <= soltas[ordem[a]].max.x; b++) if (soltas[ordem[a]].intersectsBox(soltas[ordem[b]])) de[raiz(ordem[b])] = raiz(ordem[a]);
  const tudo = new Map<number, THREE.Box3>();
  l.forEach((q, i) => { const r = raiz(i), t = tudo.get(r); t ? t.union(q) : tudo.set(r, q.clone()); });
  const sai = new Set<number>();
  for (const [r, q] of tudo) {
    const x = (q.min.x + q.max.x) / 2, z = (q.min.z + q.max.z) / 2;
    if (q.max.x - q.min.x > MIUDO || q.max.z - q.min.z > MIUDO || q.min.y > 0.45 || q.max.y < 0.3 || !naRua(x, z)) continue;
    sai.add(r), fora.push([x, z]);
  }
  return sai.size ? parts.filter((_, i) => !sai.has(raiz(i))) : parts;
}
/** Depois de montar tudo e antes de medir o que é sólido: apaga a luz e a chama do que saiu. */
export function varreLuzes(lamps: [number, number, number][], torches: Torch[]) {
  const saiu = (x: number, z: number) => fora.some(([a, b]) => Math.hypot(a - x, b - z) < 0.9);
  for (let i = lamps.length - 1; i >= 0; i--) if (saiu(lamps[i][0], lamps[i][2])) lamps.splice(i, 1);
  for (let i = torches.length - 1; i >= 0; i--) { const t = torches[i]; if (saiu(t.pos.x, t.pos.z)) t.flame.removeFromParent(), t.light.removeFromParent(), torches.splice(i, 1); }
  fora.length = 0;
}
