import * as THREE from "three";
import { CAMP, forest as mataVale, water } from "../sim/data/vale";
import { mata, naEstrada } from "../sim/data/estrada";
import { mata as mataBaixada, naBaixada } from "../sim/data/baixada";
import { mata as mataBreu, naBreu } from "../sim/data/breu";
import { mata as mataAltamonte, naAltamonte } from "../sim/data/altamonte";
import { mata as mataGarg, naGarganta } from "../sim/data/garganta";
import { NZ, mata as mataNeve, noPasso } from "../sim/data/passo";
import { mata as mataSal, naSalinas } from "../sim/data/salinas";
import { mata as mataFunda, naFloresta } from "../sim/data/floresta";
import { mata as mataFerro, naFerrovale } from "../sim/data/ferrovale";
import { mata as mataBrejo, naBrejo } from "../sim/data/brejo";
import { mata as mataMorro, naMorro } from "../sim/data/morro";

// Vida do ambiente (só enfeite, nada de regra de jogo): borboletas nos campos, bandos de pássaros
// no céu, folhas caindo perto das árvores e fumaça na chaminé do sítio e na fogueira.
// Tudo acompanha o jogador: o que fica longe é reposicionado perto dele.

const tmpM = new THREE.Matrix4();
const tmpQ = new THREE.Quaternion();
const tmpS = new THREE.Vector3();
const tmpP = new THREE.Vector3();
const forest = (x: number, z: number) => (naGarganta(z) ? mataGarg : noPasso(z) ? mataNeve : naSalinas(z) ? mataSal : naFloresta(z) ? mataFunda : naFerrovale(z) ? mataFerro : naAltamonte(z) ? mataAltamonte : naBrejo(z) ? mataBrejo : naBreu(z) ? mataBreu : naBaixada(z) ? mataBaixada : naMorro(z) ? mataMorro : naEstrada(z) ? mata : mataVale)(x, z);
const UP = new THREE.Vector3(0, 1, 0);

interface Fly {
  anchor: THREE.Vector3;
  t: number;
  speed: number;
  r: number;
  h: number;
}
interface Bird {
  pos: THREE.Vector3;
  dir: THREE.Vector3;
  t: number;
}
interface Leaf {
  pos: THREE.Vector3;
  vy: number;
  spin: number;
  t: number;
  alive: boolean;
}

// névoa e fumaça macias (bolinhas de borda suave que crescem e somem)
class Soft {
  // tudo nasce dentro do construtor: campo que lê parâmetro do construtor funciona no `npm run dev` e quebra na versão compilada
  private pos: Float32Array;
  private col: Float32Array;
  private size: Float32Array;
  private p: { t: number; life: number; v: THREE.Vector3; c: THREE.Color; s: number; a: number }[];
  private i = 0;
  private geo = new THREE.BufferGeometry();
  constructor(scene: THREE.Object3D, readonly n = 160, private cresce = 1.3) {
    (this.pos = new Float32Array(n * 3)), (this.col = new Float32Array(n * 4)), (this.size = new Float32Array(n));
    this.p = Array.from({ length: n }, () => ({ t: 1, life: 1, v: new THREE.Vector3(), c: new THREE.Color(), s: 1, a: 1 }));
    this.geo.setAttribute("position", new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute("col", new THREE.BufferAttribute(this.col, 4));
    this.geo.setAttribute("size", new THREE.BufferAttribute(this.size, 1));
    const m = new THREE.Points(this.geo, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { uH: { value: 700 } },
      vertexShader: /* glsl */ `
        #include <common>
        uniform float uH; attribute vec4 col; attribute float size; varying vec4 vC;
        void main() {
          vC = col;
          vec4 mv = viewMatrix * tW(vec4(position, 1.0));
          gl_Position = projectionMatrix * mv;
          gl_PointSize = min(size * uH / max(-mv.z, 0.5), 400.0);
        }`,
      fragmentShader: "varying vec4 vC; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = smoothstep(1.0, 0.1, d); gl_FragColor = vec4(vC.rgb, vC.a * a * a); }",
    }));
    m.frustumCulled = false;
    m.renderOrder = 4;
    m.onBeforeRender = (r, _s, cam) => {
      // altura do alvo ÷ (2·tan(fov/2)): tamanho em metros → pixels
      const h = r.getRenderTarget()?.height ?? 700;
      (m.material as THREE.ShaderMaterial).uniforms.uH.value = h * 0.5 * (cam as THREE.PerspectiveCamera).projectionMatrix.elements[5];
    };
    scene.add(m);
  }
  emit(x: number, y: number, z: number, v: THREE.Vector3, color: string, size: number, life: number, alpha: number) {
    const i = (this.i = (this.i + 1) % this.n), q = this.p[i];
    this.pos.set([x, y, z], i * 3);
    q.t = 0;
    q.life = life;
    q.v.copy(v);
    q.c.set(color);
    q.s = size;
    q.a = alpha;
  }
  update(dt: number) {
    for (let i = 0; i < this.n; i++) {
      const q = this.p[i];
      q.t += dt / q.life;
      const k = Math.min(1, q.t);
      this.pos[i * 3] += q.v.x * dt;
      this.pos[i * 3 + 1] += q.v.y * dt * (1 - k * 0.6);
      this.pos[i * 3 + 2] += q.v.z * dt;
      this.size[i] = q.s * (0.5 + k * this.cresce);
      this.col.set([q.c.r, q.c.g, q.c.b, q.a * Math.sin(Math.min(1, k * 1.0) * Math.PI)], i * 4);
    }
    for (const a of ["position", "col", "size"]) this.geo.attributes[a].needsUpdate = true;
  }
}

export class Ambient {
  private soft: Soft;
  private neve?: Soft; // só na serra
  private neveT = 0;
  private flies: Fly[] = [];
  private flyMesh: THREE.InstancedMesh;
  private birds: Bird[] = [];
  private birdMesh: THREE.InstancedMesh;
  private leaves: Leaf[] = [];
  private leafMesh: THREE.InstancedMesh;
  private smokeT = 0;
  private pollen: THREE.Points;

  constructor(private scene: THREE.Object3D, private mist: [number, number, number][], private smokes: [number, number, number][]) {
    this.soft = new Soft(scene);
    // borboleta: duas asas (triângulos) abrindo e fechando pela escala x
    const wing = new THREE.BufferGeometry();
    wing.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.06, 0.13, 0.02, 0.1, 0.12, 0, -0.06, 0, 0, 0.06, -0.13, 0.02, 0.1, -0.12, 0, -0.06], 3));
    wing.computeVertexNormals();
    this.flyMesh = new THREE.InstancedMesh(wing, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 28);
    const cols = ["#ffd84a", "#f4f2ee", "#ff9a3a", "#8ab4ff", "#f49ac2"];
    for (let i = 0; i < 28; i++) {
      this.flyMesh.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      this.flies.push({ anchor: new THREE.Vector3(1e9, 0, 1e9), t: Math.random() * 100, speed: 0.6 + Math.random() * 0.6, r: 1.5 + Math.random() * 3, h: 0.5 + Math.random() * 1.1 });
    }
    this.flyMesh.frustumCulled = false;
    scene.add(this.flyMesh);

    // pássaro: "V" escuro batendo as asas (escala y troca de sinal)
    const bird = new THREE.BufferGeometry();
    bird.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0.15, -0.6, 0.18, -0.05, 0, 0, -0.15, 0, 0, 0.15, 0.6, 0.18, -0.05, 0, 0, -0.15], 3));
    bird.computeVertexNormals();
    this.birdMesh = new THREE.InstancedMesh(bird, new THREE.MeshBasicMaterial({ color: "#2a2630", side: THREE.DoubleSide, fog: true }), 15);
    for (let f = 0; f < 3; f++) {
      const dir = new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
      const start = new THREE.Vector3((Math.random() - 0.5) * 200, 30 + Math.random() * 12, (Math.random() - 0.5) * 200);
      for (let k = 0; k < 5; k++) {
        const side = k % 2 ? 1 : -1, row = Math.ceil(k / 2);
        const off = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(side * row * 1.6).addScaledVector(dir, -row * 1.4);
        this.birds.push({ pos: start.clone().add(off), dir, t: Math.random() * 10 });
      }
    }
    this.birdMesh.frustumCulled = false;
    scene.add(this.birdMesh);

    // folha caindo: quadradinho girando
    const leaf = new THREE.PlaneGeometry(0.14, 0.09);
    this.leafMesh = new THREE.InstancedMesh(leaf, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }), 60);
    const lc = ["#d8a03a", "#c86a2a", "#9ab84a", "#e8c050", "#b84a2a"];
    for (let i = 0; i < 60; i++) {
      this.leafMesh.setColorAt(i, new THREE.Color(lc[i % lc.length]));
      this.leaves.push({ pos: new THREE.Vector3(), vy: 0, spin: 0, t: Math.random() * 10, alive: false });
    }
    this.leafMesh.frustumCulled = false;
    scene.add(this.leafMesh);

    // pólen: pontinhos claros boiando na luz em volta do jogador
    const pp = new Float32Array(150 * 3);
    for (let i = 0; i < pp.length; i++) pp[i] = Math.random() * 26;
    const pg = new THREE.BufferGeometry();
    pg.setAttribute("position", new THREE.BufferAttribute(pp, 3));
    this.pollen = new THREE.Points(pg, new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uC: { value: new THREE.Vector3() } },
      vertexShader: /* glsl */ `
        #include <common>
        uniform float uTime; uniform vec3 uC; varying float vA;
        void main() {
          vec3 p = position + vec3(uTime * 0.35 + sin(uTime * 0.7 + position.y * 3.0) * 0.5, sin(uTime * 0.5 + position.x * 2.0) * 0.5, sin(uTime * 0.6 + position.z) * 0.6);
          p.xz = uC.xz + mod(p.xz - uC.xz, 26.0) - 13.0;
          p.y = 0.3 + mod(p.y, 26.0) * 0.17;
          vec4 w = tW(vec4(p, 1.0));
          vec4 mv = viewMatrix * w;
          vA = (1.0 - smoothstep(8.0, 13.0, length(p.xz - uC.xz))) * (0.5 + 0.5 * sin(uTime * 2.0 + position.x * 9.0));
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(34.0 / -mv.z, 1.0, 7.0);
        }`,
      fragmentShader: "varying float vA; void main(){ float d = length(gl_PointCoord - 0.5); gl_FragColor = vec4(vec3(1.0, 0.92, 0.6) * smoothstep(0.5, 0.0, d) * vA * 0.75, 1.0); }",
    }));
    this.pollen.frustumCulled = false;
    this.pollen.renderOrder = 3;
    scene.add(this.pollen);
  }

  // chaminés e fornos de outro mapa
  junta(s: [number, number, number][]) {
    this.smokes.push(...s);
  }
  update(dt: number, t: number, focus: THREE.Vector3) {
    {
      const u = (this.pollen.material as THREE.ShaderMaterial).uniforms;
      u.uTime.value = t;
      u.uC.value.copy(focus);
    }
    // ---- borboletas: voam em laços em volta de um ponto do campo perto do jogador
    this.flies.forEach((f, i) => {
      if (Math.hypot(f.anchor.x - focus.x, f.anchor.z - focus.z) > 30) {
        for (let k = 0; k < 6; k++) {
          const ax = focus.x + (Math.random() - 0.5) * 50, az = focus.z + (Math.random() - 0.5) * 50;
          if (forest(ax, az) < 0.3 && water(ax, az).depth === 0) {
            f.anchor.set(ax, 0, az);
            break;
          }
        }
      }
      f.t += dt * f.speed;
      const x = f.anchor.x + Math.sin(f.t * 0.9) * f.r + Math.sin(f.t * 2.3) * 0.5;
      const z = f.anchor.z + Math.sin(f.t * 0.6 + 1.3) * f.r;
      const y = f.h + Math.sin(f.t * 3.1) * 0.25;
      const head = Math.atan2(Math.cos(f.t * 0.9) * 0.9, Math.cos(f.t * 0.6 + 1.3) * 0.6);
      tmpQ.setFromAxisAngle(UP, head);
      tmpS.set(0.25 + Math.abs(Math.sin(t * 18 + i)) * 0.85, 1, 1);
      tmpM.compose(tmpP.set(x, y, z), tmpQ, tmpS);
      this.flyMesh.setMatrixAt(i, tmpM);
    });
    this.flyMesh.instanceMatrix.needsUpdate = true;
    this.flyMesh.visible = !naBaixada(focus.z) && !naBreu(focus.z); // na Baixada e no Breu não tem borboleta

    // ---- pássaros: bandos em V atravessando o céu; quando somem longe, voltam do outro lado
    this.birds.forEach((b, i) => {
      b.pos.addScaledVector(b.dir, dt * 7);
      b.t += dt;
      if (i % 5 === 0 && Math.hypot(b.pos.x - focus.x, b.pos.z - focus.z) > 170) {
        // reposiciona o bando todo do outro lado, vindo na direção do jogador
        const ang = Math.random() * Math.PI * 2;
        const start = new THREE.Vector3(focus.x + Math.cos(ang) * 150, 30 + Math.random() * 12, focus.z + Math.sin(ang) * 150);
        const dir = new THREE.Vector3(focus.x - start.x + (Math.random() - 0.5) * 80, 0, focus.z - start.z + (Math.random() - 0.5) * 80).normalize();
        for (let k = 0; k < 5; k++) {
          const nb = this.birds[i + k];
          const side = k % 2 ? 1 : -1, row = Math.ceil(k / 2);
          nb.dir = dir;
          nb.pos.copy(start).add(new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(side * row * 1.6)).addScaledVector(dir, -row * 1.4);
        }
      }
      tmpQ.setFromAxisAngle(UP, Math.atan2(b.dir.x, b.dir.z));
      const flap = Math.sin(b.t * 7 + i * 0.7);
      tmpS.set(1, flap, 1);
      tmpM.compose(tmpP.copy(b.pos), tmpQ, tmpS);
      this.birdMesh.setMatrixAt(i, tmpM);
    });
    this.birdMesh.instanceMatrix.needsUpdate = true;

    // ---- folhas caindo onde tem árvore por perto
    this.leaves.forEach((l, i) => {
      if (!l.alive) {
        if (Math.random() < dt * 0.8) {
          const ax = focus.x + (Math.random() - 0.5) * 44, az = focus.z + (Math.random() - 0.5) * 44;
          if (forest(ax, az) > 0.25) {
            l.pos.set(ax, 5 + Math.random() * 6, az);
            l.vy = 0.5 + Math.random() * 0.5;
            l.spin = (Math.random() - 0.5) * 6;
            l.alive = true;
          }
        }
        if (!l.alive) {
          tmpM.makeScale(0, 0, 0);
          this.leafMesh.setMatrixAt(i, tmpM);
          return;
        }
      }
      l.t += dt;
      l.pos.y -= l.vy * dt;
      l.pos.x += Math.sin(l.t * 1.7 + i) * dt * 0.8 + dt * 0.3;
      l.pos.z += Math.cos(l.t * 1.3 + i) * dt * 0.6;
      if (l.pos.y < 0.02) l.alive = false;
      tmpQ.setFromEuler(new THREE.Euler(l.t * l.spin, l.t * 1.3, l.t * l.spin * 0.7));
      tmpM.compose(l.pos, tmpQ, tmpS.set(1, 1, 1));
      this.leafMesh.setMatrixAt(i, tmpM);
    });
    this.leafMesh.instanceMatrix.needsUpdate = true;

    // ---- fumaça: chaminé do sítio e fogueira do acampamento (só quando o jogador está perto)
    this.soft.update(dt);
    // Subida do Passo: neva o tempo todo, de lado, mais forte quanto mais alto. Borboleta e pólen ficam lá embaixo
    const frio = noPasso(focus.z);
    this.flyMesh.visible = this.pollen.visible = !frio;
    if (frio) {
      this.neve ??= new Soft(this.scene, 420, 0.5);
      const alto = Math.max(0, Math.min(1, (NZ + 200 - focus.z) / 460)), R = Math.random, v = tmpS;
      for (this.neveT += dt * (52 + 46 * alto); this.neveT > 1; this.neveT--) this.neve.emit(focus.x + (R() - 0.62) * 34, 5 + R() * 4.5, focus.z + (R() - 0.45) * 26, v.set(1.2 + 2.4 * alto + R(), -(1.9 + R() * 0.9), 0.5 + R() * 0.7), "#ffffff", 0.07 + R() * 0.09, 3.2 + R() * 1.2, 0.95);
      this.neve.update(dt);
    }
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      this.smokeT = 0.16;
      const R = () => Math.random() - 0.5;
      const v = new THREE.Vector3();
      for (const m of this.mist)
        if (Math.hypot(m[0] - focus.x, m[2] - focus.z) < 60)
          this.soft.emit(m[0] + R() * 1.6, m[1] + Math.random() * 0.8, m[2] + R() * 1.2, v.set(0.9 + Math.random() * 0.9, 0.7 + Math.random() * 0.8, R()), "#eaf4f8", 1.7, 1.9, 0.34);
      for (const [x, y, z, c, a] of [...this.smokes.map((q) => [...q, "#c8c6cc", 0.4] as const), [CAMP.x, 1.5, CAMP.z, "#a8a4a6", 0.34] as const])
        if (Math.hypot(x - focus.x, z - focus.z) < 24) this.soft.emit(x + R() * 0.2, y, z + R() * 0.2, v.set(0.45 + Math.random() * 0.2, 1.2 + Math.random() * 0.4, 0.1), c, 0.95, 4.2, a);
    }
  }
}
