import * as THREE from "three";

// COLISÃO TIRADA DO DESENHO. Mede a geometria já montada e devolve todo quadrado que tem algo
// sólido na altura do corpo (canela até o peito) perto do centro. É o que garante que coisa em 3D
// nunca fica atravessável, mesmo que quem desenhou esqueça de marcar o bloqueio.
// Ficam de fora: folha (cartão com recorte), água, vidro e o que é instanciado (árvore, pedra e
// arbusto já nascem no centro de um quadrado e marcam o próprio bloqueio).
const LOW = 0.35, HIGH = 1.5; // faixa de altura que conta
const REACH = 0.34; // distância do centro do quadrado
const N = 5; // subdivisão do quadrado, pra ignorar lasca que só roça

export function solidTiles(root: THREE.Object3D): [number, number][] {
  const hits = new Map<number, number>();
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], K = 16384;
  root.updateMatrixWorld(true);
  root.traverse((o) => {
    const m = o as THREE.Mesh, mt = m.material as THREE.MeshToonMaterial;
    if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !m.geometry.attributes.color) return;
    if (mt.transparent || mt.alphaTest > 0 || m.userData.soft) return;
    const ps = m.geometry.attributes.position, ix = m.geometry.index, n = ix ? ix.count : ps.count;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(ps, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld);
      const [a, b, c] = v;
      if (Math.max(a.y, b.y, c.y) < LOW || Math.min(a.y, b.y, c.y) > HIGH) continue;
      const q = Math.min(80, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / 0.16)));
      for (let s = 0; s <= q; s++)
        for (let t = 0; s + t <= q; t++) {
          const A = s / q, B = t / q, C = 1 - A - B, y = A * a.y + B * b.y + C * c.y;
          if (y < LOW || y > HIGH) continue;
          const x = A * a.x + B * b.x + C * c.x, z = A * a.z + B * b.z + C * c.z, X = Math.round(x), Z = Math.round(z);
          const dx = x - X + REACH, dz = z - Z + REACH;
          if (dx < 0 || dz < 0 || dx >= REACH * 2 || dz >= REACH * 2) continue;
          const key = (X + K / 2) * K + Z + K / 2, bit = Math.floor((dx / (REACH * 2)) * N) + N * Math.floor((dz / (REACH * 2)) * N);
          hits.set(key, (hits.get(key) ?? 0) | (1 << bit));
        }
    }
  });
  const out: [number, number][] = [];
  for (const [k, bits] of hits) if (bits & (bits - 1)) out.push([Math.floor(k / K) - K / 2, (k % K) - K / 2]); // pelo menos 2 pedacinhos
  return out;
}
