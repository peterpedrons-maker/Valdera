import { audio, daqui, volumes, type Lugar } from "./audio";
import { Amostras, aquece } from "./sons";

// O som do lugar: camas contínuas (vento, folhas, água, fogo, caverna, feira, grilos) que mudam de volume devagar, e o que acontece de vez
// em quando por cima (passarinho, coruja, goteira, madeira que range). Tudo gravação; quem decide o quanto é o sonoplasta.ts.
export type Cama = "vento" | "folhas" | "rio" | "lago" | "fogo" | "caverna" | "feira" | "grilos";
const CAMAS: Cama[] = ["vento", "folhas", "rio", "lago", "fogo", "caverna", "feira", "grilos"];

class Mesa {
  readonly fita: Amostras;
  private g = {} as Record<Cama, { g: GainNode; p: StereoPannerNode; on: boolean }>;
  constructor(private c: AudioContext, out: AudioNode) {
    this.fita = new Amostras(c, out);
    for (const n of CAMAS) {
      const g = c.createGain(), p = c.createStereoPanner();
      g.gain.value = 0;
      g.connect(p).connect(out);
      this.g[n] = { g, p, on: false };
    }
  }
  nivel(nome: Cama, v: number, pan = 0) {
    const q = this.g[nome], t = this.c.currentTime;
    // só abre a gravação quando ela faz falta pela primeira vez
    if (v > 0 && !q.on) (q.on = true), void this.fita.cama("cama-" + nome, q.g).then((s) => s || (q.on = false));
    q.g.gain.setTargetAtTime(v, t, 0.8), q.p.pan.setTargetAtTime(pan, t, 0.5);
  }
}
let mesa: Mesa | null = null;
export function mesaAmbiente() {
  const a = audio();
  if (!a) return null;
  return (mesa ??= new Mesa(a.ctx, a.canais.ambiente));
}
export function silencio() {
  if (mesa) for (const c of CAMAS) mesa.nivel(c, 0);
}

export type CoisaId = "tambor" | "corrente" | "corda" | "aranha" | "fio" | "respira" | "coracao" | "ronco" | "passaro" | "pomba" | "coruja" | "sapo" | "corvo" | "ave" | "cao-late" | "uivo" | "goteira" | "pedrinha" | "range" | "serrote" | "picareta" | "rato" | "malho" | "bigorna" | "galinha" | "galo" | "ovelha" | "boi" | "cavalo-bufa" | "pato" | "batida" | "tronco" | "trompa" | "morcego" | "talheres" | "metal-cai" | "vapor" | "bolha" | "vidro" | "papel" | "moedas" | "tesoura" | "madeira" | "pano" | "veste-ferro" | "palha" | "goblin" | "sino" | "fornalha" | "cabra" | "fogo-arde";
export function acontece(id: CoisaId, onde?: Lugar, vol = 1) {
  const m = mesaAmbiente(), a = audio();
  if (!m || a!.ctx.state !== "running" || volumes.mudo || !volumes.ambiente) return;
  const [pan, v] = onde ? daqui(onde, 15) : [Math.random() * 1.5 - 0.75, 1];
  if (v * vol > 0.03) m.fita.toca(id, { vol, varia: 0.07 }, pan, v);
}
export const esperado = (ids: CoisaId[]) => { const a = audio(); if (a) aquece(a.ctx, ids); };
