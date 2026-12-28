import * as THREE from "three";
import type { Forma } from "../sim/formas";
import { poeRelevo } from "./relevo";

// Aviso de golpe no chão: a forma inteira de uma vez (círculo, fatia, anel, faixa), com risco na beirada e o miolo enchendo
// de dentro pra fora até a pancada. A conta é a mesma de sim/formas.ts: o que está pintado é o que machuca.
// Lisa, sempre: nem desenho no miolo, nem beirada enfeitada. Quem diz de quem é o golpe é o que cai em cima dela (golpes-fx.ts).
const FRAG = `
uniform vec4 uA; // arco: r0, r1, rumo, abertura · faixa: f0, f1, rumo, meia largura
uniform vec3 uT; // tipo (0 arco, 1 faixa), quanto já encheu, relógio
uniform vec3 uF[4]; // mecânica de chefe: até quatro buracos no vermelho (x, z, raio) onde se está a salvo
uniform float uS; // 0 vermelho: saia · 1 azul: entre
varying vec2 vP;
vec2 avisoForma(vec2 p) { // distância até a beirada (negativa dentro) e quanto do caminho já andou
  vec2 z;
  if (uT.x > 0.5) {
    float u = p.x * sin(uA.z) + p.y * cos(uA.z), v = p.x * cos(uA.z) - p.y * sin(uA.z), m = 0.5 * (uA.x + uA.y), h = 0.5 * (uA.y - uA.x), c = min(0.3, uA.w * 0.6);
    vec2 q = abs(vec2(u - m, v)) - vec2(h, uA.w) + c;
    z = vec2(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - c, (u - uA.x) / max(0.01, uA.y - uA.x));
  } else {
    float ang = atan(p.x, p.y), r = length(p), d = r - uA.y;
    if (uA.x > 0.01) d = max(d, uA.x - r);
    if (uA.w < 3.14) {
      float t = ang - uA.z;
      t = abs(atan(sin(t), cos(t))) - uA.w;
      d = max(d, t < 1.57 ? r * sin(t) : r);
    }
    z = vec2(d, (r - uA.x) / max(0.01, uA.y - uA.x));
  }
  float furo = max(max(uF[0].z - length(p - uF[0].xy), uF[1].z - length(p - uF[1].xy)), max(uF[2].z - length(p - uF[2].xy), uF[3].z - length(p - uF[3].xy)));
  z.x = max(z.x, furo);
  return z;
}
`;
const PINTA = `
  vec2 av = avisoForma(vP);
  float d = av.x, w = fwidth(d) + 0.012, dentroA = 1.0 - smoothstep(-w, w, d);
  float risco = 1.0 - smoothstep(0.045 - w, 0.045 + w, abs(d + 0.05)), sombraA = (1.0 - dentroA) * (1.0 - smoothstep(0.0, 0.13, d));
  float frente = uT.y - av.y, cheio = smoothstep(0.0, 0.05, frente), onda = cheio * (1.0 - smoothstep(0.0, 0.22, frente));
  float bate = smoothstep(0.86, 1.0, uT.y), fundo = smoothstep(-0.7, 0.0, d);
  vec3 cor = mix(vec3(0.80, 0.012, 0.006), vec3(0.95, 0.022, 0.008), cheio);
  cor = mix(cor, vec3(1.0, 0.3, 0.1), max(risco * 0.9, onda * 0.35) + bate * 0.12);
  cor = mix(cor, mix(vec3(0.01, 0.30, 0.55), vec3(0.45, 0.95, 1.0), max(risco, onda * 0.6)), uS);
  float al = dentroA * (0.30 + 0.12 * fundo + 0.20 * cheio + 0.14 * onda + 0.14 * bate + 0.03 * sin(uT.z * 16.0));
  al = max(al, risco * (0.72 + 0.2 * bate));
  cor = mix(cor, vec3(0.10, 0.02, 0.01), sombraA), al = max(al, sombraA * 0.34);
  if (al < 0.01) discard;
  diffuseColor = vec4(cor, al * opacity);`;

interface U { uA: { value: THREE.Vector4 }; uT: { value: THREE.Vector3 }; uF: { value: THREE.Vector3[] }; uS: { value: number } }
interface Aviso { m: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; u: U; t: number; dur: number; id: number; some: number }
function tinta(): { mat: THREE.Material; u: U } {
  const u: U = { uA: { value: new THREE.Vector4() }, uT: { value: new THREE.Vector3() }, uF: { value: [0, 1, 2, 3].map(() => new THREE.Vector3(0, 0, -99)) }, uS: { value: 0 } }, mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -200 });
  mat.onBeforeCompile = (s) => {
    poeRelevo(s), Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec2 aP;\nvarying vec2 vP;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvP = aP;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\n" + FRAG).replace("#include <color_fragment>", "#include <color_fragment>\n" + PINTA);
  };
  mat.customProgramCacheKey = () => "aviso";
  return { mat, u };
}
// malha de metro em metro, pra acompanhar o relevo
function chapa(f: Forma): THREE.BufferGeometry {
  let x0: number, x1: number, z0: number, z1: number;
  if (f.k === "arco") (x0 = z0 = -f.r1 - 0.2), (x1 = z1 = f.r1 + 0.2);
  else {
    const s = Math.sin(f.a), c = Math.cos(f.a), px: number[] = [], pz: number[] = [];
    for (const u of [f.f0 - 0.2, f.f1 + 0.2]) for (const v of [-f.hw - 0.2, f.hw + 0.2]) px.push(u * s + v * c), pz.push(u * c - v * s);
    (x0 = Math.min(...px)), (x1 = Math.max(...px)), (z0 = Math.min(...pz)), (z1 = Math.max(...pz));
  }
  const w = x1 - x0, h = z1 - z0, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position, a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) (a[i * 2] = p.getX(i)), (a[i * 2 + 1] = p.getZ(i));
  g.setAttribute("aP", new THREE.BufferAttribute(a, 2));
  g.deleteAttribute("uv"), g.deleteAttribute("normal");
  return g;
}

// área de mecânica de chefe: fica enquanto a mecânica durar, anda, muda de cor e tem buraco a salvo (mec-fx.ts)
export class Area {
  private q = tinta();
  private m: THREE.Mesh;
  constructor(private cena: THREE.Scene, public f: Forma, bom: boolean, alcance = 0) {
    // `alcance`: chapa grande e quadrada, pra forma que gira ou cresce
    this.m = new THREE.Mesh(chapa(alcance ? { k: "arco", x: f.x, z: f.z, r0: 0, r1: alcance, a: 0, ha: Math.PI } : f), this.q.mat);
    this.q.u.uS.value = bom ? 1 : 0;
    (this.m.renderOrder = bom ? 4 : 3), (this.m.frustumCulled = false), (this.m.userData.soft = true);
    cena.add(this.m), this.poe(0, 0);
  }
  poe(k: number, t: number, op = 1, furos: { x: number; z: number; r: number }[] = []) {
    const f = this.f, u = this.q.u;
    if (f.k === "arco") u.uA.value.set(f.r0, f.r1, f.a, f.ha);
    else u.uA.value.set(f.f0, f.f1, f.a, f.hw);
    u.uT.value.set(f.k === "arco" ? 0 : 1, k, t), this.m.position.set(f.x, 0.14 + u.uS.value * 0.01, f.z);
    u.uF.value.forEach((v, i) => (furos[i] ? v.set(furos[i].x - f.x, furos[i].z - f.z, furos[i].r) : v.set(0, 0, -99)));
    (this.q.mat as THREE.MeshBasicMaterial).opacity = op;
  }
  bom(sim: boolean) { this.q.u.uS.value = sim ? 1 : 0; }
  tira() { this.cena.remove(this.m), this.m.geometry.dispose(), this.q.mat.dispose(); }
}
export class Avisos {
  private l: Aviso[] = [];
  private livres: { mat: THREE.Material; u: U }[] = [];
  private t = 0;
  constructor(private cena: THREE.Scene) {
    this.livres.push(tinta()); // nunca é jogada fora: enquanto ela existe, o programa de vídeo continua montado
  }
  // uma de cada pra preparar o programa de vídeo antes da primeira luta (aquecimento.ts)
  molde(): THREE.Mesh {
    return new THREE.Mesh(chapa({ k: "arco", x: 0, z: 0, r0: 0, r1: 0.5, a: 0, ha: Math.PI }), this.livres[0].mat);
  }
  // `vista`: quanto tempo antes da pancada ele aparece. Golpe em série não mostra tudo de uma vez: cada queda surge na vez dela, com o mesmo
  // tempo de reação da primeira. Vermelho demais ao mesmo tempo ninguém entende
  poe(formas: Forma[], dur: number, id: number, vista = dur) {
    const espera = Math.max(0, dur - vista);
    for (const f of formas) {
      const q = this.livres.length > 1 ? this.livres.pop()! : tinta(), m = new THREE.Mesh(chapa(f), q.mat);
      if (f.k === "arco") q.u.uA.value.set(f.r0, f.r1, f.a, f.ha);
      else q.u.uA.value.set(f.f0, f.f1, f.a, f.hw);
      q.u.uT.value.set(f.k === "arco" ? 0 : 1, 0, this.t);
      (q.mat as THREE.MeshBasicMaterial).opacity = 1;
      m.position.set(f.x, 0.14, f.z), (m.renderOrder = 3), (m.frustumCulled = false), (m.userData.soft = true);
      this.cena.add(m);
      m.visible = !espera;
      this.l.push({ m, u: q.u, t: -espera, dur: dur - espera, id, some: 0 });
    }
  }
  get tem() { return this.l.some((q) => q.t >= 0 && q.t < q.dur); }
  tira = (id: number) => { for (const q of this.l) if (q.id === id) q.t = Math.max(q.t, q.dur); };
  limpa() { for (const q of this.l) this.solta(q); this.l = []; }
  private solta(q: Aviso) {
    this.cena.remove(q.m), q.m.geometry.dispose();
    this.livres.length < 40 ? this.livres.push({ mat: q.m.material, u: q.u }) : q.m.material.dispose();
  }
  update(dt: number) {
    this.t += dt;
    this.l = this.l.filter((q) => {
      const antes = q.t;
      q.t += dt;
      if (q.t < 0) return true;
      if (antes < 0) q.m.visible = true;
      q.u.uT.value.set(q.u.uT.value.x, Math.min(1, q.t / q.dur), this.t);
      if (q.t < q.dur) return true;
      // cai a pancada: some depressa, em vez de sumir de um quadro pro outro
      q.some += dt / 0.06;
      (q.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - q.some);
      if (q.some < 1) return true;
      this.solta(q);
      return false;
    });
  }
}
