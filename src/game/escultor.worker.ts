import { esculpeBicho } from "./bichos/esculpe";
import { characterGeometry, type Appearance, type Equipment } from "./gear";

// Escultura fora da linha principal: recebe a aparência (ou o nome do bicho), devolve os vetores da malha pronta.
self.postMessage({ pronto: true });
self.onmessage = (e: MessageEvent<{ key: string; a: Appearance; eq: Equipment; lod: number; bicho?: [string, string] }>) => {
  const { key, a, eq, lod, bicho } = e.data;
  try {
    const g = bicho ? esculpeBicho(...bicho) : characterGeometry(a, eq, lod);
    const attrs = Object.entries(g.attributes).map(([name, at]) => ({ name, size: at.itemSize, array: (at.array as Float32Array).slice() }));
    const index = g.index ? (g.index.array as Uint32Array).slice() : null;
    self.postMessage({ key, attrs, index }, { transfer: [...attrs.map((q) => q.array.buffer), ...(index ? [index.buffer] : [])] as Transferable[] });
  } catch {
    self.postMessage({ key, erro: true });
  }
};
