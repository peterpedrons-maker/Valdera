import * as THREE from "three";

// Luzes pontuais em número FIXO. A placa de vídeo compila um programa pra cada quantidade de luzes: quando um golpe
// acendia uma luz a mais, todos os materiais eram refeitos no meio da luta e a tela congelava. Agora a cena tem sempre
// as mesmas `N` luzes, e a cada quadro elas vão pra onde fazem falta (fogueira, lampião, clarão de golpe).
const N = 6;
const p = new THREE.Vector3();

export class Luzes {
  private pool: THREE.PointLight[] = [];
  private fixas = new Map<THREE.Object3D, THREE.PointLight[]>();
  private perto: { l: THREE.PointLight; d: number }[] = [];

  constructor(scene: THREE.Scene) {
    for (let i = 0; i < N; i++) {
      const l = new THREE.PointLight("#ffffff", 0, 1, 1.6);
      this.pool.push(l);
      scene.add(l);
    }
  }
  // tira as luzes de um mapa da cena e passa a cuidar delas (quem as faz tremular continua mexendo na intensidade)
  adota(root: THREE.Object3D) {
    const l: THREE.PointLight[] = [];
    root.traverse((o) => (o as THREE.PointLight).isPointLight && l.push(o as THREE.PointLight));
    for (const q of l) {
      q.getWorldPosition(p);
      q.removeFromParent();
      q.position.copy(p);
    }
    this.fixas.set(root, l);
  }
  // Nenhuma luz pode ficar solta na cena: uma a mais muda a conta, e a placa refaz os programas de tudo que aparece. Nos golpes era pior: o programa
  // guardado no aquecimento não servia mais, e cada golpe de chefe montava o dele do zero (a travada do Varro). Roda a cada troca de lugar.
  varre(scene: THREE.Scene) {
    const l: THREE.PointLight[] = [];
    scene.traverse((o) => (o as THREE.PointLight).isPointLight && !this.pool.includes(o as THREE.PointLight) && l.push(o as THREE.PointLight));
    for (const q of l) console.warn("luz solta na cena, recolhida", q.position.toArray()), q.removeFromParent();
    return l.length;
  }
  larga(root: THREE.Object3D) {
    this.fixas.delete(root);
  }
  // as que mais importam em volta da câmera; clarão de golpe vem de `soltas`
  update(at: THREE.Vector3, root: THREE.Object3D | null, soltas: THREE.PointLight[]) {
    const v = this.perto;
    v.length = 0;
    const junta = (l: THREE.PointLight) => {
      if (l.intensity <= 0) return;
      const d = Math.hypot(l.position.x - at.x, l.position.z - at.z) - l.distance;
      if (d < 20) v.push({ l, d });
    };
    if (root) this.fixas.get(root)?.forEach(junta);
    soltas.forEach(junta);
    v.sort((a, b) => a.d - b.d);
    this.pool.forEach((q, i) => {
      const s = v[i]?.l;
      if (!s) return void ((q.intensity = 0), (q.distance = 0.001)); // apagada: alcance zero, conta nenhuma
      q.position.copy(s.position);
      q.color.copy(s.color);
      q.intensity = s.intensity;
      q.distance = s.distance;
      q.decay = s.decay;
    });
  }
}
