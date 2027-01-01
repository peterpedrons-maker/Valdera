import type { MonsterTpl, Move } from "../sim/data/monsters";
import type { WeaponId } from "./rig";
import { DE_CHEFE } from "./sons-chefes";
import { Amostras, SONS, type Toque, aquece, le } from "./sons";

// A mesa de som: três canais com volume próprio (música, ambiente, efeitos), guardados no navegador.
// Tudo é gravação: efeitos em sons.ts, vozes em vozes.ts, ambiente em ambiente.ts, música em musica.ts.
export type Canal = "musica" | "ambiente" | "efeitos";
export interface Volumes extends Record<Canal, number> {
  mudo: boolean;
}
const SALVO = "valdera-classico:som:v1";
const FORCA: Record<Canal, number> = { musica: 0.85, ambiente: 0.85, efeitos: 0.62 }; // com o botão no máximo
export const volumes: Volumes = { mudo: false, musica: 0.8, ambiente: 0.8, efeitos: 0.8 };
try {
  Object.assign(volumes, JSON.parse(localStorage.getItem(SALVO) ?? "{}"));
} catch { /* sem armazenamento: vale o padrão */ }

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let fita: Amostras | null = null;
const canais = {} as Record<Canal, GainNode>;
const prontos: (() => void)[] = [];

const curva = (v: number) => v * v; // o ouvido é logarítmico: meio botão soa metade
function aplica() {
  if (!ctx || !master) return;
  const t = ctx.currentTime;
  master.gain.setTargetAtTime(volumes.mudo ? 0 : 1, t, 0.04);
  for (const c of Object.keys(canais) as Canal[]) canais[c].gain.setTargetAtTime(curva(volumes[c]) * FORCA[c], t, 0.05);
}
export function setVolume(c: Canal, v: number) {
  volumes[c] = v;
  guarda();
}
export function setMuted(m: boolean) {
  volumes.mudo = m;
  guarda();
}
export const isMuted = () => volumes.mudo;
function guarda() {
  try {
    localStorage.setItem(SALVO, JSON.stringify(volumes));
  } catch { /* segue só nesta visita */ }
  aplica();
}

// o navegador só deixa tocar depois de um toque ou tecla
export function unlockAudio() {
  if (ctx) {
    if (ctx.state === "suspended" && !document.hidden) void ctx.resume();
    return;
  }
  try {
    ctx = new AudioContext();
  } catch {
    return;
  }
  master = ctx.createGain();
  master.gain.value = volumes.mudo ? 0 : 1;
  const teto = ctx.createDynamicsCompressor(); // segura a soma de tudo antes de estourar
  teto.threshold.value = -4, (teto.ratio.value = 12), (teto.knee.value = 4), (teto.attack.value = 0.002), (teto.release.value = 0.12);
  master.connect(teto).connect(ctx.destination);
  for (const c of ["musica", "ambiente", "efeitos"] as Canal[]) {
    canais[c] = ctx.createGain();
    canais[c].gain.value = curva(volumes[c]) * FORCA[c];
    canais[c].connect(master);
  }
  fita = new Amostras(ctx, canais.efeitos);
  aquece(ctx, SEMPRE);
  document.addEventListener("visibilitychange", () => void (document.hidden ? ctx!.suspend() : ctx!.resume()));
  prontos.splice(0).forEach((f) => f());
}
export const audio = () => (ctx ? { ctx, canais, fita: fita! } : null);
export const quandoTocar = (f: () => void) => (ctx ? f() : void prontos.push(f));

// ---------------------------------------------------------------- de onde vem o som
export const ouvinte = { x: 0, z: 0 };
export type Lugar = { x: number; z: number } | null | undefined;
const ALCANCE = 17;
export function daqui(p: Lugar, alcance = ALCANCE): [number, number] {
  if (!p) return [0, 1];
  const dx = p.x - ouvinte.x, dz = p.z - ouvinte.z, d = Math.hypot(dx, dz);
  return [Math.max(-0.8, Math.min(0.8, dx / 11)), Math.max(0, 1 - Math.max(0, d - 1.5) / alcance) ** 1.6];
}
// não deixa o mesmo som se empilhar (dez corvos batendo juntos)
const ultimo = new Map<string, number>();
export function cedo(chave: string, espera: number) {
  const t = performance.now() / 1000;
  if (t - (ultimo.get(chave) ?? -9) < espera) return true;
  ultimo.set(chave, t);
  return false;
}
// o que soa enquanto `f` corre é de outro jogador: vem de onde ele está, e mais baixo
let deOutro: { p: { x: number; z: number }; flauta: boolean } | null = null;
export function abafa(p: { x: number; z: number }, flauta: boolean, f: () => void) {
  const antes = deOutro;
  deOutro = { p, flauta };
  try { f(); } finally { deOutro = antes; }
}
const CORTA = 0.02;
export function toca(receita: string | [string, Toque][], onde?: Lugar, vol = 1, tom = 1) {
  if (!fita || volumes.mudo || !volumes.efeitos || ctx!.state !== "running") return;
  if (deOutro) (onde ??= deOutro.p), (vol *= 0.5);
  const [pan, v] = daqui(onde);
  if (v * vol <= CORTA) return;
  for (const [id, o] of typeof receita === "string" ? le(receita) : receita) fita.toca(id, { ...o, tom: (o.tom ?? 1) * tom }, pan, v * vol);
}
// deixa abertos os sons que vão fazer falta logo (os golpes da classe, as vozes do mapa)
export const prepara = (ids: string[]) => quandoTocar(() => aquece(ctx!, ids));

// som próprio de cada habilidade (receitas em sons.ts)
let ultima = 0, golpeEm = -1e4; // quando soou a última pancada e a última habilidade
let sopro = false; // o Bardo está de flauta: as frases de alaúde (al-…) saem na flauta (fl-…)
export function som(id: string, vol = 1) {
  if (!deOutro && !id.startsWith("auto-") && vol === 1) golpeEm = performance.now();
  if (SONS[id]) toca((deOutro ? deOutro.flauta : sopro) ? SONS[id].map(([k, o]) => [k.replace(/^al-/, "fl-"), o] as [string, Toque]) : SONS[id], undefined, vol);
}
export function daClasse(ids: string[], arma?: WeaponId) {
  sopro = arma === "flute";
  deixaPronto(ids, sopro);
}
// os sons de uma classe, abertos antes da hora: a sua, ou a de quem chegou perto
export function deixaPronto(ids: string[], sopro: boolean) {
  prepara([...new Set(ids.flatMap((id) => [...(SONS[id] ?? []), ...(SONS[id + "!"] ?? []), ...(SONS[id + "~"] ?? [])].map((q) => (sopro ? q[0].replace(/^al-/, "fl-") : q[0]))))]);
}

// golpe de chefe (receitas em sons-chefes.ts): `primeira` = a primeira queda de um golpe em série
const partes = (r: string) => { const [abre, cada] = r.includes("|") ? r.split("|").map((q) => q.trim()) : ["", r]; return { abre, cada }; };
export function receitaDeChefe(t: MonsterTpl, q: Move) {
  const l = DE_CHEFE[t.id] ?? DE_CHEFE[t.body ?? ""], topo = t.moves?.some((o) => o.name === q.name && o.id === q.id);
  return l?.[(q.id ?? "") + (topo ? "" : ">")] ?? l?.[q.id ?? ""] ?? l?.[""];
}
export function golpeDeChefe(t: MonsterTpl, q: Move, primeira: boolean, onde: Lugar) {
  const r = receitaDeChefe(t, q);
  if (!r) return q.p >= 1.2 ? sfx.slam(onde) : sfx.release(onde);
  const { abre, cada } = partes(r);
  if (primeira && abre) toca(abre, onde);
  toca(cada, onde, primeira || abre ? 1 : 0.85);
}
export const sonsDeChefe = (id: string) => [...new Set(Object.values(DE_CHEFE[id] ?? {}).flatMap((r) => r.split(/[ |]+/).map((q) => q.replace(/[@*^].*/, ""))))];
export const aqueceChefe = (t: MonsterTpl) => prepara(sonsDeChefe(t.id));

// de que o alvo é feito, pra pancada soar certa
export type Material = "carne" | "osso" | "pedra" | "metal" | "madeira" | "palha" | "gelo" | "gosma" | "cristal" | "nada";
export type Golpe = "corte" | "pancada" | "flecha" | "magia"; // com o que se bate
// com o que cada arma bate. Arma nova só compila com a linha dela aqui; a que atira precisa também de "auto-<arma>" em sons.ts
export const GOLPE: Record<WeaponId, Golpe> = { greatsword: "corte", katana: "corte", sword: "corte", axe: "corte", axes: "corte", mace: "pancada", bow: "flecha", crossbow: "flecha", staff: "magia", wand: "magia", crozier: "magia", bell: "magia", lute: "magia", flute: "magia", daggers: "corte", claws: "corte", longsword: "corte", warhammer: "pancada", shortsword: "corte", halberd: "corte", twinswords: "corte", flail: "pancada", handbows: "flecha", club: "pancada", scythe: "magia", banner: "magia", scepter: "magia", maracas: "pancada" };
const BATE: Record<Material, string> = { carne: "", osso: "osso", pedra: "pedra", metal: "metal", madeira: "madeira", palha: "palha", gelo: "gelo", gosma: "gosma", cristal: "vidro", nada: "sopro*.6" };
const NA_CARNE: Record<Golpe, [string, string]> = { corte: ["corte", "corte-forte"], pancada: ["pancada", "pancada-forte"], flecha: ["flechada", "flechada^.85"], magia: ["pancada*.6^1.1", "pancada*.9"] };
export type Piso = "capim" | "terra" | "pedra" | "madeira" | "agua" | "folhas" | "palha";
const SEMPRE = ["passo-capim", "passo-terra", "passo-pedra", "passo-madeira", "passo-folhas", "corte", "corte-forte", "pancada", "pancada-forte", "flechada", "escudo", "lamina", "ar", "botao", "livro-abre", "livro-fecha", "moeda", "pega-pano", "pega-ferro", "bebe", "aviso", "chao"];

// Efeitos gerais
export const MEC_SOM: Record<string, string> = {
  comeca: "trompa*.9^.8 tambor*1.2^.7 sino*.4^.6", conta: "madeira*.9^1.3", estoura: "explosao*1.1^.8 chao@.02*1 tremor@.05*.7",
  pisou: "cristal*.8^1.2 sino@.03*.3^1.6", puxou: "corrente*1^.9 ar@.03*.7^.7", certo: "sagrado*.8^1.15 cristal@.06*.7 harpa@.1*.6", errou: "sino-grande*.8^.7",
};
export const sfx = {
  click: () => toca("botao"),
  open: () => toca("livro-abre"),
  close: () => toca("livro-fecha"),
  coin: () => !cedo("moeda", 0.08) && toca("moeda"),
  // pegou alguma coisa do chão
  pega: (de: "pano" | "ferro" | "vidro" | "pedra") => !cedo("pega", 0.06) && toca("pega-" + de),
  veste: (ferro: boolean) => toca(ferro ? "veste-ferro" : "veste-couro"),
  bebe: () => toca("bebe"),
  errou: (onde?: Lugar) => !cedo("errou", 0.06) && toca("ar", onde),
  // a pancada, seca: o que bate e em quê. Crítico pesa mais
  hit(crit = false, mat: Material = "carne", onde?: Lugar, com: Golpe = "corte") {
    if (cedo("hit", 0.035)) return;
    ultima = performance.now();
    const c = NA_CARNE[com][crit ? 1 : 0], v = ultima - golpeEm < 900 ? 0.6 : 1; // a habilidade já soou o corte dela: o alvo só completa
    if (mat === "carne") toca(c, onde, v);
    else toca(BATE[mat], onde, crit ? 1.25 * v : v, crit ? 0.92 : 1), crit && toca("pancada-forte", onde, 0.5 * v);
  },
  // o escudo ou a lâmina segurou
  apara: (escudo: boolean) => ((ultima = performance.now()), toca(escudo ? "escudo" : "lamina")),
  forge: () => toca("bigorna bigorna@.5 bigorna@1"),
  // Gaspar trabalhando: a tesoura corta, o pano assenta, o fio puxa
  costura: () => toca("tesoura tesoura@.28^.94 pano@.6 fio@.95*.7 fio@1.2*.6^1.08"),
  // arma lendária desperta: o sino da pedreira que dobra o golpe, ou a mata que respira de volta
  poder: (id: string, onde?: Lugar) => (id === "turno" ? toca("sino*.55^.62 pancada-forte*.6", onde) : toca("respira*.5^.9 sopro*.35", onde)),
  crack: () => toca("quebra"),
  desmancha: () => toca("bigorna quebra@.28 bigorna@.55"),
  slam: (onde?: Lugar) => !cedo("slam", 0.05) && toca("chao", onde),
  dash: (onde?: Lugar) => !cedo("dash", 0.05) && toca("passo-corre", onde),
  // golpe leve do inimigo: se acertou alguém, quem soa é a pancada, sozinha. O ar só aparece quando o golpe passou em branco
  release: (onde?: Lugar) => !cedo("release", 0.05) && setTimeout(() => performance.now() - ultima > 90 && toca("ar-pesado", onde, 0.6), 45),
  // vem golpe forte: um toque de tambor
  aviso: (onde?: Lugar) => !cedo("aviso", 0.25) && toca("aviso", onde),
  // fúria de chefe (mec-fx.ts): cada momento tem um som só dele, que se reconhece de ouvido
  mec: (q: string, tom = 1) => !cedo("mec-" + q, 0.07) && toca(MEC_SOM[q] ?? "", null, 1, tom),
  magic: (k = 1) => toca("magia-leve", null, 0.8, k),
  cura: () => toca("cura"),
  renasce: () => toca("coro*.8 harpa@.2*.6"),
  treino: () => toca("harpa*.7"),
  // coleta: a ferramenta batendo, o ponto que se esgota e o achado raro
  colhe: (of: string, onde?: Lugar) => toca({ mineracao: "picareta", lenhador: "madeira*1.1^.8 malho*.35^.8", ervas: "tesoura*.5^.9 passo-folhas@.03*1.2", couro: "couro*1.3 corte@.04*.22^1.25", pesca: "passo-agua*.8^1.1" }[of]!, onde),
  esgota: (of: string, onde?: Lugar) => toca({ mineracao: "racha pedrinha@.1 pedra@.16*.6", lenhador: "madeira-quebra tronco@.35", ervas: "passo-folhas*1.4 pega-pano@.08", couro: "veste-couro*1.2 pega-pano@.1", pesca: "passo-agua*.7^.8" }[of]!, onde),
  lanca: (onde?: Lugar) => toca("ar*.8^1.25", onde),
  boia: (onde?: Lugar) => toca("passo-agua*.9^1.15", onde),
  fisga: (onde?: Lugar) => toca("agua-jorra*.8^1.15 arco-puxa*.35^1.3", onde),
  tonico: (id: string) => toca({ limpeza: "vapor@.2*.6", regen: "harpa@.2*.5", pele: "pedra@.2*.5", vento: "sopro@.15*.8", furia: "fogo@.15*.6", sombra: "sopro@.1*.5^.7 pano@.25*.5", olho: "brilho@.2*.5", carrasco: "lamina@.15*.5", pressa: "sopro@.1*.6^1.4", fura: "lamina@.15*.4^1.3", gigante: "pedra@.15*.6^.7", veu: "harpa@.15*.5^1.2", espelho: "brilho@.15*.5^.8", sanguessuga: "vapor@.1*.5^.7", mente: "harpa@.15*.5^.8", foco: "brilho@.1*.5^1.3" }[id] ?? ""),
  come: () => toca("mordida*.35^1.2 talheres@.12*.7 mordida@.5*.25^1.3"),
  achado: () => toca("cristal harpa@.08*.7"),
  viagem: () => toca("carroca"),
  // voo de grifo: sobe na sela, cada batida de asa, o vento da subida, as garras no estrado, o pio
  monta: (onde?: Lugar) => (toca("couro pano@.12*.7", onde), toca("ave*.7^.72 felino@.2*.4^.75", onde)),
  asa: (v = 1) => toca("asas*.8^.72", null, v),
  asas: (onde?: Lugar) => toca("rajada*.55^.85 asas@.05^.7", onde),
  pousa: (onde?: Lugar) => (toca("passo-madeira*2^.7 passo-madeira@.09*1.8^.66 asas@.02*.7^.75", onde), toca("couro@.35*.8", onde)),
  // montaria: chama e ele vem, sobe na sela, desce, é derrubado; e o casco no chão, em par
  montaria: (fase: "chama" | "sobe" | "desce" | "cai", onde?: Lugar) => toca({ chama: "cavalo*.8 galope@.22*.7", sobe: "couro pano@.1*.7 cavalo-bufa@.24*.6", desce: "couro*.8 passo-terra@.2*1.2 galope@.24*.5", cai: "cavalo^1.06 pano@.1 chao@.2*.6 galope@.3*.6" }[fase], onde),
  casco: (piso: Piso, v = 1, onde?: Lugar) => toca(`passo-${piso}*1.5^.7 passo-${piso}@.1*1.1^.78`, onde, v),
  grifo: (onde?: Lugar, v = 1) => toca("ave^.72", onde, v),
  porta: (abre: boolean, onde?: Lugar) => toca(abre ? "range*.7^1.15 porta@.04*.35^1.2" : "porta*.5^1.05", onde),
  escada: () => toca("passo-pedra passo-pedra@.24 passo-pedra@.48 passo-pedra@.72", null, 1.8),
  // veneno, sangue ou fogo comendo a vida; efeito ruim que pega
  mal: () => !cedo("mal", 0.5) && toca("mal"),
  passo: (piso: Piso, v = 1, onde?: Lugar) => toca("passo-" + piso, onde, v),
  baque: (tam: number, v: number, onde?: Lugar) => toca("pisada", onde, v, tam > 1 ? 1 : 1.3),
  papel: () => toca("papel"),
  // gente: convite que chega, alguém que entra ou sai, ouro que muda de mão, barraca que fecha, o dado e o recado no ouvido
  social: (q: "convite" | "entrou" | "saiu" | "moeda" | "fecha" | "dado" | "carta") => !cedo("social-" + q, 0.2) && toca({ convite: "papel sino@.05*.25^.8", entrou: "tambor*.5^1.1 tambor@.16*.6^1.25", saiu: "tambor*.4^.8", moeda: "moeda moeda@.09*.7", fecha: "madeira*.6 pano@.08", dado: "madeira*.4^1.5 madeira@.09*.35^1.7 madeira@.2*.3^1.6", carta: "papel*.8^1.2" }[q]),
};
