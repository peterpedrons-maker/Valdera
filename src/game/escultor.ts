import * as THREE from "three";
import { characterGeometry, charKey, keepGeometry, madeGeometry, type Appearance, type Equipment } from "./gear";
import { esculpeBicho } from "./bichos/esculpe";
import type { Geo } from "./rig";

// Pede a malha de um personagem. Se já existe, sai na hora; senão é esculpida num Worker (o jogo não para) e
// chega quando ficar pronta. Onde o Worker não puder rodar, esculpe aqui mesmo.
export const ESCULTOR = { agora: false }; // ferramentas de foto: sempre na hora
type Job = { aqui: () => Geo; done: ((g: Geo) => void)[] };
const jobs = new Map<string, Job>();
let w: Worker | null | undefined, alive = false;

function give(key: string, g: Geo) {
  const j = jobs.get(key);
  jobs.delete(key);
  j?.done.forEach((f) => f(g));
}
// sem Worker: resolve o que ficou esperando
function fallback() {
  w?.terminate();
  w = null;
  // gente na hora; bicho, um por vez, com o jogo respirando entre eles
  for (const [key, j] of [...jobs]) if (!key.startsWith("bicho:")) give(key, j.aqui());
  aosPoucos();
}
let andando = false;
function aosPoucos() {
  if (andando) return;
  const k = [...jobs.keys()].find((q) => q.startsWith("bicho:"));
  if (!k) return;
  andando = true;
  setTimeout(() => {
    andando = false;
    const j = jobs.get(k);
    if (j) give(k, j.aqui());
    aosPoucos();
  }, 180);
}
function worker() {
  if (w !== undefined) return w;
  try {
    w = new Worker(new URL("./escultor.worker.ts", import.meta.url), { type: "module" });
    w.onerror = fallback;
    w.onmessage = (e: MessageEvent<{ pronto?: true; erro?: true; key: string; attrs: { name: string; size: number; array: Float32Array | Uint16Array }[]; index: Uint32Array | null }>) => {
      alive = true;
      const { pronto, erro, key, attrs, index } = e.data;
      if (pronto) return;
      const j = jobs.get(key);
      if (erro) return void (j && give(key, j.aqui()));
      const g = new THREE.BufferGeometry();
      for (const q of attrs) g.setAttribute(q.name, new THREE.BufferAttribute(q.array, q.size));
      if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
      if (!key.startsWith("bicho:")) keepGeometry(key, g);
      give(key, g);
    };
    setTimeout(() => !alive && fallback(), 6000);
  } catch {
    w = null;
  }
  return w;
}

export function esculpir(a: Appearance, eq: Equipment, lod: number, now: boolean, done: (g: Geo) => void) {
  const key = charKey(a, eq, lod), g = madeGeometry(key);
  if (g) return done(g);
  if (now || ESCULTOR.agora || !worker()) return done(characterGeometry(a, eq, lod));
  const j = jobs.get(key);
  if (j) return void j.done.push(done);
  jobs.set(key, { aqui: () => characterGeometry(a, eq, lod), done: [done] });
  w!.postMessage({ key, a, eq, lod });
}

// corpo de bicho: quem guarda a malha pronta é o creature.ts
export function esculpirBicho(body: string, id: string, done: (g: Geo) => void) {
  if (ESCULTOR.agora) return done(esculpeBicho(body, id));
  const key = `bicho:${body}:${id}`, j = jobs.get(key);
  if (j) return void j.done.push(done);
  jobs.set(key, { aqui: () => esculpeBicho(body, id), done: [done] });
  if (worker()) w!.postMessage({ key, bicho: [body, id] });
  else aosPoucos();
}
