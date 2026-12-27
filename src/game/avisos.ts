import * as THREE from "three";
import { ALTO, RECORTE_GLSL, dentes, type Forma } from "../sim/formas";
import { poeRelevo } from "./relevo";
import { casaDe, folhaDeEmblemas, tamanhoDaCasa } from "./emblemas";

// Aviso de golpe no chão: a forma inteira de uma vez (círculo, fatia, anel, faixa), com risco na beirada e o miolo enchendo
// de dentro pra fora até a pancada. A conta é a mesma de sim/formas.ts: o que está pintado é o que machuca.
// Golpe de chefe leva ainda a marca dele (sim/data/marcas.ts): beirada recortada, desenho no miolo e a cor do golpe no risco.
const FRAG = `${RECORTE_GLSL}
uniform vec4 uA; // arco: r0, r1, rumo, abertura · faixa: f0, f1, rumo, meia largura
uniform vec3 uT; // tipo (0 arco, 1 faixa), quanto já encheu, relógio
uniform vec4 uB; // beirada, dentes, tem desenho, fundo do recorte
uniform vec4 uD; // casa do desenho na folha: canto e tamanho
uniform vec3 uCor; // cor do golpe, no risco
uniform sampler2D uFolha;
varying vec2 vP;
vec2 avisoForma(vec2 p) { // distância até a beirada (negativa dentro) e quanto do caminho já andou
  vec2 z;
  if (uT.x > 0.5) {
    float u = p.x * sin(uA.z) + p.y * cos(uA.z), v = p.x * cos(uA.z) - p.y * sin(uA.z), m = 0.5 * (uA.x + uA.y), h = 0.5 * (uA.y - uA.x), c = min(0.3, uA.w * 0.6);
    vec2 q = abs(vec2(u - m, v)) - vec2(h, uA.w + uB.w * recorte(uB.x, u * uB.y)) + c;
    z = vec2(length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - c, (u - uA.x) / max(0.01, uA.y - uA.x));
  } else {
    float ang = atan(p.x, p.y), r = length(p), d = r - uA.y - uB.w * recorte(uB.x, (ang + 3.14159265) / 6.2831853 * uB.y);
    if (uA.x > 0.01) d = max(d, uA.x - r);
    if (uA.w < 3.14) {
      float t = ang - uA.z;
      t = abs(atan(sin(t), cos(t))) - uA.w;
      d = max(d, t < 1.57 ? r * sin(t) : r);
    }
    z = vec2(d, (r - uA.x) / max(0.01, uA.y - uA.x));
  }
  return z;
}
// o desenho do chefe: um no meio do círculo ou da fatia; em roda, no anel; em fila andando pra frente, na faixa
float desenho(vec2 p) {
  vec2 q;
  if (uT.x > 0.5) {
    float u = p.x * sin(uA.z) + p.y * cos(uA.z) - uA.x, v = p.x * cos(uA.z) - p.y * sin(uA.z), L = max(1.0, uA.w * 2.2);
    q = vec2(v, -(mod(u - uT.z * 0.55, L) - 0.5 * L)) / min(L * 0.47, uA.w * 0.86);
  } else {
    float r = length(p), t = atan(p.x, p.y), w = uA.y - uA.x;
    if (uA.x > 0.3) {
      float m = 0.5 * (uA.x + uA.y), n = max(3.0, floor(6.2831853 * m / max(1.0, w * 1.25))), c = 6.2831853 / n;
      q = vec2((mod(t - uA.z + 0.5 * c, c) - 0.5 * c) * m, m - r) / min(w * 0.46, m * c * 0.47);
    } else if (uA.w < 3.14) {
      float s = sin(uA.z), k = cos(uA.z), g = uA.y * (uA.w > 1.2 ? 0.5 : 0.66);
      q = vec2(p.x * k - p.y * s, g - (p.x * s + p.y * k)) / min(uA.y * 0.34, g * sin(min(uA.w, 1.5)) * 0.9);
    } else q = vec2(p.x, p.y) / (uA.y * 0.68);
  }
  // sem mipmap na leitura: a conta de vizinho dentro de um "se" é outra coisa que o compilador do Windows não gosta
  return textureLod(uFolha, uD.xy + (clamp(q, -1.0, 1.0) * 0.5 + 0.5) * uD.zw, 0.0).a * step(max(abs(q.x), abs(q.y)), 1.0);
}`;
const PINTA = `
  vec2 av = avisoForma(vP);
  float d = av.x, w = fwidth(d) + 0.012, dentroA = 1.0 - smoothstep(-w, w, d);
  float risco = 1.0 - smoothstep(0.045 - w, 0.045 + w, abs(d + 0.05)), sombraA = (1.0 - dentroA) * (1.0 - smoothstep(0.0, 0.13, d));
  float frente = uT.y - av.y, cheio = smoothstep(0.0, 0.05, frente), onda = cheio * (1.0 - smoothstep(0.0, 0.22, frente));
  float bate = smoothstep(0.86, 1.0, uT.y), fundo = smoothstep(-0.7, 0.0, d);
  vec3 cor = mix(vec3(0.80, 0.012, 0.006), vec3(0.95, 0.022, 0.008), cheio);
  cor = mix(cor, uCor, max(risco * 0.9, onda * 0.35) + bate * 0.12);
  float des = uB.z > 0.5 ? desenho(vP) * dentroA : 0.0;
  cor = mix(cor, mix(vec3(1.0, 0.42, 0.22), uCor, 0.4), des * (0.55 + 0.35 * cheio));
  float al = dentroA * (0.30 + 0.12 * fundo + 0.20 * cheio + 0.14 * onda + 0.14 * bate + 0.03 * sin(uT.z * 16.0) + des * (0.24 + 0.18 * cheio));
  al = max(al, risco * (0.72 + 0.2 * bate));
  cor = mix(cor, vec3(0.10, 0.02, 0.01), sombraA), al = max(al, sombraA * 0.34);
  if (al < 0.01) discard;
  diffuseColor = vec4(cor, al * opacity);`;

interface U { uA: { value: THREE.Vector4 }; uT: { value: THREE.Vector3 }; uB: { value: THREE.Vector4 }; uD: { value: THREE.Vector4 }; uCor: { value: THREE.Color }; uFolha: { value: THREE.Texture } }
const RISCO = new THREE.Color().setRGB(1, 0.3, 0.1), tom = new THREE.Color();
interface Aviso { m: THREE.Mesh<THREE.BufferGeometry, THREE.Material>; u: U; t: number; dur: number; id: number; some: number }
function tinta(): { mat: THREE.Material; u: U } {
  const u: U = { uA: { value: new THREE.Vector4() }, uT: { value: new THREE.Vector3() }, uB: { value: new THREE.Vector4() }, uD: { value: new THREE.Vector4() }, uCor: { value: RISCO.clone() }, uFolha: { value: folhaDeEmblemas() } }, mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -200 });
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
  if (f.k === "arco") (x0 = z0 = -f.r1 - 0.2 - ALTO), (x1 = z1 = f.r1 + 0.2 + ALTO);
  else {
    const s = Math.sin(f.a), c = Math.cos(f.a), px: number[] = [], pz: number[] = [];
    for (const u of [f.f0 - 0.2, f.f1 + 0.2]) for (const v of [-f.hw - 0.2 - ALTO, f.hw + 0.2 + ALTO]) px.push(u * s + v * c), pz.push(u * c - v * s);
    (x0 = Math.min(...px)), (x1 = Math.max(...px)), (z0 = Math.min(...pz)), (z1 = Math.max(...pz));
  }
  const w = x1 - x0, h = z1 - z0, g = new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w)), Math.max(1, Math.ceil(h))).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2), p = g.attributes.position, a = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) (a[i * 2] = p.getX(i)), (a[i * 2 + 1] = p.getZ(i));
  g.setAttribute("aP", new THREE.BufferAttribute(a, 2));
  g.deleteAttribute("uv"), g.deleteAttribute("normal");
  return g;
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
  // `desenho` e `cor`: só em golpe de chefe
  poe(formas: Forma[], dur: number, id: number, desenho?: string, cor?: string) {
    const casa = desenho ? casaDe(desenho) : null, lado = tamanhoDaCasa();
    // a cor do golpe entra no risco, mas o aviso continua lido como vermelho
    if (cor) tom.set(cor);
    for (const f of formas) {
      const q = this.livres.length > 1 ? this.livres.pop()! : tinta(), m = new THREE.Mesh(chapa(f), q.mat);
      if (f.k === "arco") q.u.uA.value.set(f.r0, f.r1, f.a, f.ha);
      else q.u.uA.value.set(f.f0, f.f1, f.a, f.hw);
      q.u.uT.value.set(f.k === "arco" ? 0 : 1, 0, this.t);
      q.u.uB.value.set(f.b ?? 0, dentes(f), casa ? 1 : 0, ALTO), q.u.uD.value.set(...(casa ?? [0, 0]), ...lado), q.u.uCor.value.copy(RISCO);
      if (cor && casa) q.u.uCor.value.lerp(tom, 0.5);
      (q.mat as THREE.MeshBasicMaterial).opacity = 1;
      m.position.set(f.x, 0.14, f.z), (m.renderOrder = 3), (m.frustumCulled = false), (m.userData.soft = true);
      this.cena.add(m);
      this.l.push({ m, u: q.u, t: 0, dur, id, some: 0 });
    }
  }
  tira = (id: number) => { for (const q of this.l) if (q.id === id) q.t = Math.max(q.t, q.dur); };
  limpa() { for (const q of this.l) this.solta(q); this.l = []; }
  private solta(q: Aviso) {
    this.cena.remove(q.m), q.m.geometry.dispose();
    this.livres.length < 40 ? this.livres.push({ mat: q.m.material, u: q.u }) : q.m.material.dispose();
  }
  update(dt: number) {
    this.t += dt;
    this.l = this.l.filter((q) => {
      q.t += dt;
      q.u.uT.value.set(q.u.uT.value.x, Math.min(1, q.t / q.dur), this.t);
      if (q.t < q.dur) return true;
      // cai a pancada: some depressa, em vez de sumir de um quadro pro outro
      q.some += dt / 0.14;
      (q.m.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - q.some);
      if (q.some < 1) return true;
      this.solta(q);
      return false;
    });
  }
}
