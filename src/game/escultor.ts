import * as THREE from "three";
import { characterGeometry, charKey, keepGeometry, madeGeometry, type Appearance, type Equipment } from "./gear";
import { esculpeBicho } from "./bichos/esculpe";
import { enxuga, marca } from "./enxuga";
import { PEDE_PECA, fazPeca, guardaPeca, pecaPronta, pecasDe, type Geo, type TipoPeca, type WeaponId } from "./rig";

// Pede a malha de um personagem. Se já existe, sai na hora; senão é esculpida num Worker (o jogo não para) e
// chega quando ficar pronta. Onde o Worker não puder rodar, esculpe aqui mesmo.
export const ESCULTOR = { agora: false }; // ferramentas de foto: sempre na hora
type Job = { aqui: () => Geo; done: ((g: Geo) => void)[]; msg: object; peso: number; ordem: number; foi?: boolean };
const jobs = new Map<string, Job>();
let w: Worker | null | undefined, alive = false;
// Uma escultura por vez no Worker, pela pressa: o que já está em cena, depois o que o lugar atual adianta, depois o resto.
const JA = 1e9;
let leva = 0, ordem = 0, ocupado = false;
export const novaLeva = () => void leva++; // chegou a um lugar novo: o que ele pedir passa na frente do que os outros deixaram na fila
export const esculpindo = () => ocupado;
function proximo() {
  if (ocupado || (w === undefined && !jobs.size) || !worker()) return;
  let k = "", b: Job | undefined;
  for (const [key, j] of jobs) if (!j.foi && (!b || j.peso > b.peso || (j.peso === b.peso && j.ordem < b.ordem))) (k = key), (b = j);
  clearTimeout(folga);
  if (b) (ocupado = b.foi = true), w!.postMessage({ key: k, ...b.msg }), vigia(k);
  // sem serviço o Worker vai embora: parado, ele segurava uns 300 MB. Volta sozinho no próximo pedido
  else folga = window.setTimeout(() => {
    if (ocupado || jobs.size || !w || !alive) return;
    w.terminate();
    w = undefined;
    alive = false;
  }, 2500);
}
let folga = 0;
// escultura que não acaba não pode ficar comendo processador e memória: o Worker é trocado e o jogo segue sem aquele corpo
let relogio = 0;
function vigia(k: string) {
  clearTimeout(relogio);
  relogio = window.setTimeout(() => {
    if (!ocupado || !jobs.has(k)) return;
    console.error("escultura não terminou: " + k.slice(0, 80));
    jobs.delete(k);
    w?.terminate();
    w = undefined;
    ocupado = alive = false;
    proximo();
  }, 40000);
}
const faz = (j: Job): Geo | null => {
  try {
    return j.aqui();
  } catch (e) {
    return console.error(e), null;
  }
};
function pede(key: string, msg: object, aqui: () => Geo, done: (g: Geo) => void, peso: number) {
  const j = jobs.get(key);
  if (j) (j.peso = Math.max(j.peso, peso)), j.done.push(done);
  else jobs.set(key, { aqui, done: [done], msg, peso, ordem: ordem++ });
  proximo();
}
// o bicho entrou em cena e a malha dele ainda está na fila
export function apressa(body: string, id: string) {
  const j = jobs.get(`bicho:${body}:${id}`);
  if (j) j.peso = JA;
}

function give(key: string, g: Geo | null) {
  const j = jobs.get(key);
  jobs.delete(key);
  if (g) j?.done.forEach((f) => f(g));
}
// sem Worker: resolve o que ficou esperando
function fallback() {
  w?.terminate();
  w = null;
  // gente na hora; bicho, um por vez, com o jogo respirando entre eles
  for (const [key, j] of [...jobs]) if (!key.startsWith("bicho:")) give(key, faz(j));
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
    if (j) give(k, faz(j));
    aosPoucos();
  }, 180);
}
function worker() {
  if (w !== undefined) return w;
  try {
    w = new Worker(new URL("./escultor.worker.ts", import.meta.url), { type: "module" });
    w.onerror = fallback;
    w.onmessage = (e: MessageEvent<{ pronto?: true; erro?: true; key: string; attrs: { name: string; size: number; array: Float32Array | Uint16Array }[]; index: Uint32Array | null; faixa: [number, number] | null }>) => {
      alive = true;
      const { pronto, erro, key, attrs, index, faixa } = e.data;
      if (pronto) return;
      ocupado = false;
      const j = jobs.get(key);
      if (erro) return void (j && give(key, faz(j)), proximo());
      const g = new THREE.BufferGeometry();
      for (const q of attrs) g.setAttribute(q.name, new THREE.BufferAttribute(q.array, q.size));
      if (index) g.setIndex(new THREE.BufferAttribute(index, 1));
      if (faixa) marca(g, ...faixa);
      if (key.startsWith("peca:")) return give(key, g), proximo();
      if (!key.startsWith("bicho:")) keepGeometry(key, g);
      give(key, g);
      proximo();
    };
    // desiste do Worker mudo só depois de 6 segundos com a página livre: montando um mapa ela trava, e a resposta dele espera na porta
    let livre = 0;
    const este = w;
    const olha = () => void (w === este && !alive && (++livre > 12 ? fallback() : setTimeout(olha, 500)));
    setTimeout(olha, 500);
  } catch {
    w = null;
    setTimeout(fallback); // o que já estava na fila sai por aqui mesmo
  }
  return w;
}

if (import.meta.env.DEV) (window as unknown as { __escultor: object }).__escultor = { jobs, get estado() { return [jobs.size, ocupado, alive, !!w]; } };
export function esculpir(a: Appearance, eq: Equipment, lod: number, now: boolean, done: (g: Geo) => void, peso = JA) {
  const key = charKey(a, eq, lod), g = madeGeometry(key);
  if (g) return done(g);
  const aqui = () => { const q = enxuga(characterGeometry(a, eq, lod)); keepGeometry(key, q); return q; };
  if (now || ESCULTOR.agora || w === null) return done(aqui());
  pede(key, { a, eq, lod }, aqui, done, peso);
}

// adianta um corpo que vai aparecer logo (monstro de gente); sem Worker não adianta nada: travaria o jogo à toa
export const adiantarCorpo = (a: Appearance, eq: Equipment, lod: number) => void (!ESCULTOR.agora && w !== null && esculpir(a, eq, lod, false, () => {}, leva));

// arma, bainha e escudo: também fora da linha principal
function pedePeca(t: TipoPeca, id: WeaponId, v: number, done: (g: Geo) => void, cena: boolean) {
  const g = pecaPronta(t, id, v);
  if (g) return done(g);
  if (ESCULTOR.agora || w === null) return done(fazPeca(t, id, v));
  pede(`peca:${t}:${id}:${v}`, { peca: [t, id, v] }, () => fazPeca(t, id, v), (g) => done(guardaPeca(t, id, v, g)), cena ? JA : leva);
}
PEDE_PECA.f = pedePeca;
export const adiantarArma = (id: WeaponId, v: number, escudo: number | null) => { if (!ESCULTOR.agora && w !== null) for (const q of pecasDe(id, v, escudo)) pedePeca(...q, () => {}, false); };

// corpo de bicho: quem guarda a malha pronta é o creature.ts
export function esculpirBicho(body: string, id: string, done: (g: Geo) => void) {
  if (ESCULTOR.agora) return done(enxuga(esculpeBicho(body, id)));
  pede(`bicho:${body}:${id}`, { bicho: [body, id] }, () => enxuga(esculpeBicho(body, id)), done, leva);
  if (w === null) aosPoucos();
}
