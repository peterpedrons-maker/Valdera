import { esculpeBicho } from "./bichos/esculpe";
import { enxuga, enxugador } from "./enxuga";
import { fazPeca, type TipoPeca, type WeaponId } from "./rig";
import { characterGeometry, esqueceCorpos, type Appearance, type Equipment } from "./gear";

// Escultura fora da linha principal: recebe a aparência (ou o nome do bicho), devolve os vetores da malha pronta.
self.postMessage({ pronto: true });
self.onmessage = async (e: MessageEvent<{ key: string; a: Appearance; eq: Equipment; lod: number; bicho?: [string, string]; peca?: [TipoPeca, WeaponId, number] }>) => {
  const { key, a, eq, lod, bicho, peca } = e.data;
  try {
    await enxugador;
    const g = peca ? fazPeca(...peca) : enxuga(bicho ? esculpeBicho(...bicho) : characterGeometry(a, eq, lod));
    const attrs = Object.entries(g.attributes).map(([name, at]) => ({ name, size: at.itemSize, array: (at.array as Float32Array).slice() }));
    const index = g.index ? (g.index.array as Uint32Array).slice() : null, faixa = g.userData.sombra ? [g.userData.ver, g.userData.sombra] : null;
    self.postMessage({ key, attrs, index, faixa }, { transfer: [...attrs.map((q) => q.array.buffer), ...(index ? [index.buffer] : [])] as Transferable[] });
  } catch {
    self.postMessage({ key, erro: true });
  }
  esqueceCorpos();
};
