import VOLTA from "../assets/musica/tabela.json";
import { audio, quandoTocar } from "./audio";

// Música gravada (partituras em tools/partituras.py, estúdio em tools/musica.py). Cada faixa emenda nela mesma: a volta seguinte
// entra no segundo VOLTA[nome], por cima da cauda da anterior. Lugar toca duas voltas e descansa, e sobra o som do ambiente.
export type Faixa = "menu" | "tresvias" | "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo" | "altamonte" | "ferrovale" | "floresta" | "salinas" | "passo" | "garganta" | "acampamento" | "fortim" | "mina" | "cripta" | "esconderijo" | "moinho" | "serraria" | "casulos" | "castelo" | "pocos" | "forte" | "pedreira" | "chefe";
export type Vinheta = "nivel" | "missao" | "aceita" | "morte" | "vitoria" | "raro" | "lugar";
const ARQ = import.meta.glob("../assets/musica/*.mp3", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
const url = (n: string) => ARQ[`../assets/musica/${n}.mp3`];
const SEMPRE: Faixa[] = ["menu", "chefe"]; // estas não descansam
const VOLTAS = 2, DESCANSO: [number, number] = [35, 60];

const bufs = new Map<string, Promise<AudioBuffer>>();
function pega(n: string, ctx: AudioContext) {
  let b = bufs.get(n);
  if (!b) {
    b = fetch(url(n)).then((r) => { if (!r.ok) throw new Error(n); return r.arrayBuffer(); }).then((a) => ctx.decodeAudioData(a));
    b.catch(() => bufs.delete(n)); // sem rede agora: tenta de novo na próxima
  } else bufs.delete(n); // volta pro fim da fila
  bufs.set(n, b);
  // música aberta ocupa memória: ficam as duas últimas (vinheta é pequena e fica)
  const longas = [...bufs.keys()].filter((k) => !k.startsWith("v-"));
  for (const k of longas.slice(0, -2)) bufs.delete(k);
  return b;
}

interface Tocando {
  nome: Faixa;
  g: GainNode;
  buf: AudioBuffer | null;
  prox: number; // quando entra a próxima volta
  n: number; // voltas já marcadas
  folga: boolean; // descansando entre uma dupla de voltas e outra
  fontes: AudioBufferSourceNode[];
}
let quer: Faixa | null = null;
let agora: Tocando | null = null;
let mesa: GainNode | null = null; // abaixa quando toca uma vinheta
let humor: GainNode | null = null; // de noite, e com a luta por perto, o volume muda devagar

function solta(f: Tocando, corta: number) {
  const a = audio()!, t = a.ctx.currentTime;
  f.g.gain.cancelScheduledValues(t);
  f.g.gain.setTargetAtTime(0, t, corta / 3);
  for (const s of f.fontes) { try { s.stop(t + corta * 2); } catch { /* ainda nem começou */ } }
  setTimeout(() => f.g.disconnect(), corta * 2000 + 500);
}
function marca(f: Tocando) {
  const a = audio()!, s = a.ctx.createBufferSource();
  s.buffer = f.buf;
  s.connect(f.g);
  s.start(f.prox);
  s.onended = () => void (f.fontes = f.fontes.filter((q) => q !== s));
  f.fontes.push(s), f.n++, (f.prox += VOLTA[f.nome]), (f.folga = false);
}
function vigia() {
  const a = audio(), f = agora;
  if (!a || !f?.buf) return;
  const t = a.ctx.currentTime;
  if (f.prox - t > 4) return;
  if (!SEMPRE.includes(f.nome) && f.n % VOLTAS === 0 && !f.folga) return void ((f.folga = true), (f.prox += DESCANSO[0] + Math.random() * (DESCANSO[1] - DESCANSO[0])));
  f.prox = Math.max(f.prox, t + 0.1); // a página dormiu: segue daqui
  marca(f);
}

// pede a música de um lugar; null é silêncio (sobra o ambiente)
export function musica(nome: Faixa | null, corta = 2.6) {
  if (nome === quer) return;
  quer = nome;
  quandoTocar(() => {
    const a = audio()!;
    if (quer !== nome) return;
    if (!mesa) {
      mesa = a.ctx.createGain(), (humor = a.ctx.createGain());
      mesa.connect(humor).connect(a.canais.musica);
      window.setInterval(vigia, 1000);
    }
    if (agora) solta(agora, corta), (agora = null);
    if (!nome) return;
    const f: Tocando = (agora = { nome, g: a.ctx.createGain(), buf: null, prox: 0, n: 0, folga: false, fontes: [] });
    f.g.connect(mesa);
    pega(nome, a.ctx).then((b) => {
      if (agora !== f) return;
      const t = a.ctx.currentTime;
      f.buf = b, (f.prox = t + (nome === "chefe" ? 0.05 : 0.6));
      f.g.gain.setValueAtTime(nome === "chefe" ? 1 : 0.0001, t);
      if (nome !== "chefe") f.g.gain.exponentialRampToValueAtTime(1, t + 2.2);
      marca(f);
    }).catch(() => { if (agora === f) (agora = null), (quer = null); });
  });
}
export const tocando = () => quer;
export const clima = (v: number) => humor && humor.gain.setTargetAtTime(v, audio()!.ctx.currentTime, 2.5);

// vinheta: toca uma vez, e a música abaixa pra ela passar
export function vinheta(nome: Vinheta) {
  const a = audio();
  if (!a || a.ctx.state !== "running") return;
  void pega("v-" + nome, a.ctx).then((b) => {
    const s = a.ctx.createBufferSource(), t = a.ctx.currentTime, d = VOLTA[`v-${nome}`], g = a.ctx.createGain();
    s.buffer = b;
    // sai pelo canal da música; se ele estiver zerado, pelo dos efeitos: subir de nível nunca fica mudo
    g.gain.value = nome === "lugar" ? 0.8 : 1;
    s.connect(g).connect(a.canais.musica.gain.value > 0.02 ? a.canais.musica : a.canais.efeitos);
    s.start(t);
    if (mesa) mesa.gain.cancelScheduledValues(t), mesa.gain.setTargetAtTime(nome === "lugar" || nome === "aceita" ? 0.55 : 0.22, t, 0.12), mesa.gain.setTargetAtTime(1, t + d * 0.85, 0.9);
  }).catch(() => {});
}
// deixa as vinhetas prontas: elas têm que sair na hora
export const aqueceVinhetas = () => quandoTocar(() => (["nivel", "missao", "aceita", "morte", "vitoria", "raro", "lugar"] as Vinheta[]).forEach((v) => void pega("v-" + v, audio()!.ctx).catch(() => {})));
