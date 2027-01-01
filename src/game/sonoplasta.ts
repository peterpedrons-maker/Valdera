import * as B from "../sim/data/baixada";
import * as D from "../sim/data/breu";
import * as A from "../sim/data/altamonte";
import * as K0 from "../sim/data/garganta";
import * as N0 from "../sim/data/passo";
import * as S0 from "../sim/data/salinas";
import * as H from "../sim/data/floresta";
import * as G from "../sim/data/ferrovale";
import * as F from "../sim/data/brejo";
import type { Floor, Style } from "../sim/data/caves";
import * as E from "../sim/data/estrada";
import * as M from "../sim/data/morro";
import { type Casa, type TipoCasa, casaEm } from "../sim/data/casas";
import type { Mapa } from "../sim/data/passagens";
import * as V from "../sim/data/vale";
import type { Mob } from "../sim/tiles";
import { type CoisaId, acontece, mesaAmbiente, silencio } from "./ambiente";
import { type Piso, audio, cedo, daqui, ouvinte, sfx } from "./audio";
import { type Faixa, aqueceVinhetas, clima, musica } from "./musica";
import { fala } from "./vozes";

// Quem escolhe o que se ouve: a música do lugar, o ambiente em volta, os passos e a voz dos bichos por perto.
// Mapa novo: uma linha em MAPA (música e o que se ouve nele) e o piso em `piso`. Masmorra nova: uma linha em CAVERNA.
export interface Cena {
  pos: { x: number; z: number };
  mapa: Mapa;
  andar: Floor | null;
  prova: boolean;
  casa: Casa | null; // dentro de casa
  area: string;
  hora: number; // 0 a 24
  andando: boolean;
  montado?: boolean;
  morto: boolean;
  alto: number; // 0 no chão, 1 lá em cima, no grifo: o vento toma conta e o resto some
  mobs: Mob[];
  fogos: { x: number; z: number }[];
  ferreiros: { x: number; z: number }[];
  bichos: { kind: string; x: number; z: number }[]; // os mansos, já só os que aparecem
}
type Vez = [CoisaId, number]; // o que, e quantas vezes por minuto
interface Som {
  musica: Faixa;
  pouso?: string; // o acampamento seguro: lá toca a música de acampamento
  vento: number;
  grilos: number; // de noite
  dia: Vez[];
  noite: Vez[];
}
export const MAPA: Record<Mapa, Som> = {
  vale: { musica: "vale", pouso: "Acampamento do Caçador", vento: 0.3, grilos: 1, dia: [["passaro", 9], ["pomba", 1.4]], noite: [["coruja", 1.8]] },
  estrada: { musica: "estrada", pouso: "Posto da Estrada", vento: 0.5, grilos: 0.7, dia: [["passaro", 4], ["ave", 1.4], ["corvo", 0.8]], noite: [["coruja", 1.4], ["cao-late", 0.7], ["uivo", 0.6]] },
  morro: { musica: "morro", pouso: "Pouso dos Canteiros", vento: 0.8, grilos: 0.35, dia: [["ave", 1.8], ["passaro", 2], ["malho", 2.2], ["pedrinha", 1.6]], noite: [["malho", 2.6], ["uivo", 1]] },
  // passarinho não canta na Baixada
  baixada: { musica: "baixada", pouso: "Porteira da Baixada", vento: 0.7, grilos: 0, dia: [["corvo", 7], ["range", 0.8]], noite: [["corvo", 2], ["cao-late", 1.6], ["coruja", 1], ["uivo", 0.8]] },
  // na mata fechada: madeira que range, machado longe, e de noite a corneta do vigia (dois longos e um curto)
  breu: { musica: "breu", pouso: "Pouso da Lanterna", vento: 0.55, grilos: 0.5, dia: [["coruja", 1.4], ["range", 3], ["tronco", 1.6], ["corvo", 0.7], ["morcego", 0.8]], noite: [["coruja", 2.4], ["uivo", 2.2], ["range", 3], ["trompa", 0.6], ["morcego", 1.6]] },
  // no brejo quem manda é o sapo: um responde o outro, e quando para é que tem coisa passando por baixo
  brejo: { musica: "brejo", pouso: "Porto das Estacas", vento: 0.3, grilos: 1.2, dia: [["sapo", 5], ["pato", 1.6], ["ave", 1.6], ["bolha", 3], ["range", 0.8]], noite: [["sapo", 14], ["coruja", 1], ["bolha", 4], ["tronco", 0.6]] },
  // campo aberto: vento, falcão alto e, de noite, a trompa que toca o recolher pra ninguém
  altamonte: { musica: "altamonte", pouso: "Vila da Penhora", vento: 0.65, grilos: 0.9, dia: [["passaro", 5], ["ave", 2.6], ["pomba", 1.2], ["range", 0.8]], noite: [["coruja", 1.6], ["cao-late", 1], ["trompa", 0.35], ["uivo", 0.5]] },
  // a mina não para: marreta no ferro, bigorna, correia rangendo, pedrinha que rola. De noite é o outro turno, e trabalha mais
  ferrovale: { musica: "ferrovale", pouso: "Bocaferro", vento: 0.7, grilos: 0.15, dia: [["malho", 5], ["bigorna", 1.6], ["range", 2.2], ["pedrinha", 2.6], ["corvo", 0.5]], noite: [["malho", 6], ["bigorna", 2], ["range", 2.4], ["morcego", 2], ["pedrinha", 2]] },
  // na Floresta não canta passarinho: canta madeira. Range uma, responde outra, e de vez em quando uma passa longe, andando
  floresta: { musica: "floresta", pouso: "Marco Zero", vento: 0.4, grilos: 1.1, dia: [["range", 5], ["tronco", 2.4], ["bolha", 0.7], ["pedrinha", 0.7]], noite: [["range", 5], ["tronco", 3.4], ["sapo", 0.8], ["trompa", 0.2]] },
  // nas Salinas o vento não para. Range casco, estala a crosta, e o sino toca na hora da maré
  salinas: { musica: "salinas", pouso: "Maré Baixa", vento: 1.25, grilos: 0.15, dia: [["range", 3.4], ["pedrinha", 2], ["vidro", 0.6], ["pano", 1.4]], noite: [["range", 3.8], ["vidro", 1], ["sino", 0.35], ["pedrinha", 1.4]] },
  // no Passo a neve abafa tudo: sobra o vento, a corda, o galho que solta o peso, e de vez em quando um sino que ninguém tocou
  passo: { musica: "passo", pouso: "Trinta e Uma", vento: 1.45, grilos: 0, dia: [["corda", 1.5], ["pano", 2.2], ["madeira", 0.7], ["pedrinha", 0.9], ["sino", 0.3]], noite: [["sino", 0.7], ["pano", 1.8], ["corda", 1.2], ["coruja", 0.7]] },
  // na Garganta o vento entra por cima e canta no arco; embaixo é pano batendo, corda, e pedrinha que rola sem ninguém ter pisado
  garganta: { musica: "garganta", pouso: "Sombra Grande", vento: 1.2, grilos: 0.35, dia: [["pano", 2.4], ["pedrinha", 1.4], ["corda", 1.2], ["madeira", 0.5]], noite: [["pano", 1.6], ["pedrinha", 1], ["coruja", 0.5]] },
};
interface Gruta {
  musica: Faixa | null;
  cama: number;
  vento?: number;
  eco: number;
  vez: Vez[];
}
const GRUTA: Gruta = { musica: null, cama: 0.9, eco: 1, vez: [["goteira", 17], ["pedrinha", 2.4]] };
// estilo de masmorra novo só compila com a linha dele aqui
export const CAVERNA: Record<Style, Gruta> = {
  terra: GRUTA,
  terreno: { musica: "vale", cama: 0, vento: 0.5, eco: 0, vez: [["passaro", 6], ["ave", 2], ["galinha", 1.4], ["range", 0.8]] },
  lar: { musica: "vale", cama: 0, eco: 0.1, vez: [["fogo-arde", 6], ["range", 2], ["madeira", 1]] },
  rocha: GRUTA,
  cripta: GRUTA,
  mina: { musica: "mina", cama: 0.6, eco: 1, vez: [["goteira", 8], ["range", 4], ["picareta", 1.6], ["pedrinha", 2.4]] },
  celeiro: { musica: null, cama: 0.2, vento: 0.7, eco: 0.35, vez: [["range", 6], ["rato", 4], ["corvo", 0.8]] },
  porao: { musica: null, cama: 0.6, eco: 0.7, vez: [["range", 4], ["rato", 6], ["goteira", 7]] },
  patio: { musica: "fortim", cama: 0, vento: 0.7, eco: 0.4, vez: [["ave", 1.2], ["pedrinha", 1.4], ["range", 1]] },
  capela: { musica: "cripta", cama: 0.45, eco: 1.25, vez: [["goteira", 3], ["range", 2.4], ["batida", 0.8]] },
  carcere: { musica: "esconderijo", cama: 0.35, eco: 0.8, vez: [["range", 3], ["goteira", 4], ["rato", 2.4], ["cao-late", 0.7]] },
  moinho: { musica: "moinho", cama: 0.35, eco: 0.6, vez: [["range", 7], ["madeira", 9], ["goteira", 5]] },
  mos: { musica: "moinho", cama: 0.3, eco: 0.7, vez: [["range", 5], ["pedrinha", 6], ["madeira", 8]] },
  levada: { musica: "moinho", cama: 0.8, eco: 1.2, vez: [["goteira", 16], ["bolha", 4], ["range", 2]] },
  serraria: { musica: "serraria", cama: 0.25, vento: 0.2, eco: 0.45, vez: [["serrote", 15], ["range", 5], ["madeira", 3]] },
  "casa-roda": { musica: "serraria", cama: 0.5, eco: 0.8, vez: [["range", 14], ["bolha", 3], ["boi", 0.7], ["pedrinha", 2]] },
  "sob-medida": { musica: "serraria", cama: 0.35, eco: 0.7, vez: [["serrote", 7], ["malho", 5], ["range", 5], ["goteira", 2]] },
  cordoaria: { musica: "casulos", cama: 0.3, vento: 0.3, eco: 0.55, vez: [["range", 6], ["corda", 5], ["madeira", 3]] },
  viveiro: { musica: "casulos", cama: 0.7, eco: 1, vez: [["goteira", 6], ["aranha", 2.4], ["fio", 4], ["pedrinha", 2]] },
  dormitorio: { musica: "casulos", cama: 0.4, eco: 0.8, vez: [["respira", 6], ["coracao", 4], ["ronco", 2], ["fio", 2.4]] },
  despensa: { musica: "castelo", cama: 0.35, eco: 0.75, vez: [["rato", 4], ["range", 4], ["goteira", 3], ["tambor", 5]] },
  armas: { musica: "castelo", cama: 0, vento: 0.7, eco: 0.45, vez: [["tambor", 10], ["veste-ferro", 4], ["corvo", 1], ["pato", 1.4]] },
  solar: { musica: "castelo", cama: 0.15, vento: 0.45, eco: 0.5, vez: [["range", 7], ["tambor", 5], ["corrente", 2.4], ["pomba", 1.2]] },
  "rua-goblin": { musica: "pocos", cama: 0.3, eco: 0.7, vez: [["goblin", 5], ["talheres", 4], ["malho", 3], ["range", 3], ["sino", 0.5]] },
  fornalha: { musica: "pocos", cama: 0.2, eco: 0.9, vez: [["fornalha", 6], ["vapor", 5], ["malho", 4], ["corrente", 2]] },
  cinzas: { musica: "pocos", cama: 0.45, vento: 0.35, eco: 1.35, vez: [["respira", 6], ["cabra", 1.6], ["pedrinha", 3], ["fogo-arde", 4]] },
  "sal-corte": { musica: "pedreira", cama: 0.35, eco: 1, vez: [["picareta", 5], ["pedrinha", 5], ["corda", 4], ["range", 4]] },
  "sal-capela": { musica: "pedreira", cama: 0.25, eco: 1.6, vez: [["picareta", 2.4], ["pedrinha", 4], ["goteira", 3], ["respira", 1]] },
  "sal-fundo": { musica: "pedreira", cama: 0.7, eco: 1.8, vez: [["goteira", 9], ["pedrinha", 5], ["range", 5], ["bolha", 3]] },
  forte: { musica: "forte", cama: 0, vento: 0.8, eco: 0.4, vez: [["pedrinha", 3], ["corrente", 3], ["range", 3], ["corvo", 0.8]] },
  jarras: { musica: "forte", cama: 0.4, eco: 0.95, vez: [["pedrinha", 5], ["goteira", 6], ["range", 3], ["respira", 1.4]] },
  aqueduto: { musica: "forte", cama: 0.8, eco: 1.6, vez: [["goteira", 14], ["bolha", 6], ["range", 3]] },
  cisterna: { musica: "forte", cama: 0.8, eco: 1.5, vez: [["goteira", 12], ["bolha", 4], ["respira", 4]] },
  cava: { musica: "fortim", cama: 0.6, eco: 0.9, vez: [["goteira", 5], ["pedrinha", 3]] },
};
// dentro de casa: a rua fica abafada e o ofício do dono aparece. Tipo de casa novo só compila com a linha dele aqui
interface Lar { eco: number; gente?: number; musica?: Faixa; vez: Vez[] }
export const DENTRO: Record<TipoCasa, Lar> = {
  taverna: { eco: 0.16, gente: 0.55, musica: "acampamento", vez: [["talheres", 9], ["range", 2.4]] },
  ferraria: { eco: 0.3, vez: [["metal-cai", 1.6], ["vapor", 1.8]] },
  botica: { eco: 0.14, vez: [["bolha", 7], ["vidro", 1.6]] },
  armazem: { eco: 0.2, vez: [["range", 2.6], ["rato", 1]] },
  gravador: { eco: 0.18, vez: [["pedrinha", 3], ["papel", 2.4]] },
  capela: { eco: 0.85, vez: [["range", 1.4], ["pomba", 1.2]] },
  lar: { eco: 0.12, vez: [["range", 3]] },
  joalheria: { eco: 0.14, vez: [["moedas", 1.6], ["tesoura", 1.2]] },
  padaria: { eco: 0.16, vez: [["madeira", 2], ["pano", 2]] },
  guarda: { eco: 0.22, vez: [["veste-ferro", 1.6], ["range", 2]] },
  cabana: { eco: 0.12, vez: [["range", 4]] },
  sitio: { eco: 0.14, vez: [["range", 2.6]] },
  estalagem: { eco: 0.14, gente: 0.35, vez: [["talheres", 6], ["range", 2.4]] },
  forja: { eco: 0.26, vez: [["metal-cai", 1.4], ["vapor", 1.8]] },
  mezinha: { eco: 0.13, vez: [["bolha", 6], ["vidro", 1.6]] },
  deposito: { eco: 0.18, vez: [["range", 2.4], ["rato", 1.4]] },
  canteiro: { eco: 0.3, vez: [["malho", 7], ["pedrinha", 5]] },
  marcenaria: { eco: 0.18, vez: [["madeira", 6], ["range", 3]] },
  ervanario: { eco: 0.12, vez: [["bolha", 8], ["vidro", 1.4], ["palha", 2]] },
  peixaria: { eco: 0.14, vez: [["bolha", 6], ["talheres", 2.4], ["pano", 2]] },
};
const gruta = (f: Floor): Gruta => (f.id.startsWith("fortim") ? { ...(f.style === "patio" ? CAVERNA.patio : CAVERNA.cava) } : CAVERNA[f.style]);

const perto = <T extends { x: number; z: number }>(l: T[], x: number, z: number, r: number) => {
  let b: T | null = null, bd = r;
  for (const q of l) { const d = Math.hypot(q.x - x, q.z - z); if (d < bd) (bd = d), (b = q); }
  return b;
};
// a feira e as casas na frente do portão de Tresvias
const cidade = (c: Cena) => c.mapa === "vale" && !c.andar && c.pos.z > 116 + V.CIDADE_Z && Math.abs(c.pos.x) < 52;
// o que se pisa em cada quadrado
export function piso(x: number, z: number, mapa: Mapa, f: Floor | null): Piso {
  if (f) return f.agua?.some(([a, b, c, d]) => x - f.ox >= a && x - f.ox <= c && z - f.oz >= b && z - f.oz <= d) ? "agua" : f.style === "celeiro" ? "palha" : f.style === "moinho" || f.style === "serraria" || f.style === "sob-medida" || f.style === "cordoaria" || f.style === "solar" ? "madeira" : f.style === "mina" || f.style === "rua-goblin" || f.style === "cinzas" || f.style === "casa-roda" || f.style === "terra" || ((f.style === "patio" || f.style === "armas") && f.ceu?.some(([a, b, c, d]) => x - f.ox >= a && x - f.ox <= c && z - f.oz >= b && z - f.oz <= d)) || f.style === "cava" || f.style === "viveiro" ? "terra" : "pedra";
  const c = casaEm(Math.round(x), Math.round(z));
  if (c) return c.piso;
  if (mapa === "vale") {
    if (V.onPier(x, z)) return "madeira";
    if (V.waterAt(x, z).inside > 0) return V.onBridge(x, z) ? "madeira" : "agua";
    if (V.plaza(x, z) > 0.3) return "pedra";
    const r = V.nearestRoad(x, z);
    if (r.d < r.w) return V.paved(x, z) > 0.5 ? "pedra" : "terra";
    return V.yard(x, z) > 0.25 ? "terra" : V.inWheat(x, z) ? "palha" : V.forest(x, z) > 0.45 ? "folhas" : "capim";
  }
  const m = { estrada: { cam: E.noCaminho, ter: E.terreiro, mata: E.mata, laje: null }, morro: { cam: M.noCaminho, ter: M.terreiro, mata: M.mata, laje: M.lajes }, baixada: { cam: B.noCaminho, ter: B.terreiro, mata: B.mata, laje: B.lajes }, breu: { cam: D.noCaminho, ter: D.terreiro, mata: D.mata, laje: null }, brejo: { cam: F.noCaminho, ter: F.terreiro, mata: F.mata, laje: null }, altamonte: { cam: A.noCaminho, ter: A.terreiro, mata: A.mata, laje: A.lajes }, ferrovale: { cam: G.noCaminho, ter: G.terreiro, mata: G.mata, laje: null }, floresta: { cam: H.noCaminho, ter: H.terreiro, mata: H.mata, laje: null }, salinas: { cam: S0.noCaminho, ter: S0.terreiro, mata: S0.mata, laje: null }, passo: { cam: N0.noCaminho, ter: N0.terreiro, mata: N0.mata, laje: null }, garganta: { cam: K0.noCaminho, ter: K0.terreiro, mata: K0.mata, laje: null } }[mapa];
  if (mapa === "brejo") {
    if (F.tabua(x, z)) return "madeira";
    if (F.agua(x, z) > 0.05) return "agua";
    if (Math.hypot(x - 132, z - F.FZ + 90) < 8) return "pedra";
  }
  if (m.laje && m.laje(x, z) > 0.5) return "pedra";
  if (m.cam(x, z, 0)) return mapa === "estrada" || (mapa === "ferrovale" && G.caminho(x, z).kind === "road") ? "pedra" : "terra";
  if (m.ter(x, z) > 0.2) return "terra";
  return m.mata(x, z) > 0.45 ? "folhas" : mapa === "baixada" || (mapa === "altamonte" && A.naRoca(x, z)) ? "palha" : "capim";
}

export class Sonoplasta {
  private t = 0;
  private quer: Faixa | null = null;
  private querT = 0;
  private luta = 0;
  private ant = { x: 0, z: 0 };
  private andou = 0;
  private bravos = new Map<number, boolean>();
  private agua: { x: number; z: number } | null = null;
  private buscaT = 0;
  private bicadaT: Record<string, number> = {};
  private passoBicho = new Map<number, [number, number, number]>();
  constructor() {
    aqueceVinhetas();
  }

  update(dt: number, c: Cena) {
    const { x, z } = c.pos;
    ouvinte.x = x, (ouvinte.z = z);
    // passos: um a cada meio quadrado e pouco
    const d = Math.hypot(x - this.ant.x, z - this.ant.z);
    this.ant = { x, z };
    if (d < 1.2 && c.andando && (this.andou += d) > (c.montado ? 1.5 : 0.72)) (this.andou = 0), (c.montado ? sfx.casco : sfx.passo)(piso(x, z, c.mapa, c.andar), 0.85 + Math.random() * 0.3);
    if (!c.andando) this.andou = 0.5;
    this.vozes(c);
    if ((this.t += dt) < 0.25) return;
    const passou = this.t;
    this.t = 0;
    this.trilha(passou, c);
    if (audio()) this.lugar(passou, c);
  }

  // ---------------------------------------------------------------- música
  private trilha(dt: number, c: Cena) {
    // chefe acordado por perto: a luta tem música própria, e ela segura uns segundos depois
    if (!c.morto && c.mobs.some((m) => m.sim.tpl.boss && m.angry && m.sim.state !== "dead" && Math.hypot(m.x - c.pos.x, m.z - c.pos.z) < 20)) this.luta = 3.5;
    else this.luta = Math.max(0, this.luta - dt);
    const m = MAPA[c.mapa];
    const q: Faixa | null = c.morto ? null : this.luta ? "chefe" : c.prova ? null : c.andar ? gruta(c.andar).musica : c.casa && DENTRO[c.casa.tipo].musica ? DENTRO[c.casa.tipo].musica! : cidade(c) ? "tresvias" : m.pouso && (c.area === m.pouso || c.area === "Pouso dos Barqueiros" || (c.casa && (c.mapa !== "vale" || c.casa.id.startsWith("barqueiros")))) ? "acampamento" : m.musica;
    if (q !== this.quer) (this.quer = q), (this.querT = 0);
    // atravessar a divisa e voltar não troca a música
    if ((this.querT += dt) > (q === "chefe" || c.morto ? 0 : 2.2)) musica(q, q === "chefe" || c.morto ? 0.8 : 3);
    const noite = c.hora < 5.5 || c.hora > 19.5;
    clima(q === "chefe" ? 1 : (c.casa && !DENTRO[c.casa.tipo].musica ? 0.6 : 1) * (noite && !c.andar ? 0.72 : 1) * (c.mobs.some((m) => m.angry && Math.abs(m.x - c.pos.x) < 8 && Math.abs(m.z - c.pos.z) < 8) ? 0.75 : 1));
  }

  // ---------------------------------------------------------------- o que se ouve em volta
  private lugar(dt: number, c: Cena) {
    const a = mesaAmbiente(), { x, z } = c.pos;
    if (!a) return;
    const g = c.andar ? gruta(c.andar) : c.prova ? GRUTA : null, dentro = !!g, noite = c.hora < 5.6 || c.hora > 19.2, m = MAPA[c.mapa];
    const naRua = !dentro && cidade(c), lar = c.casa && DENTRO[c.casa.tipo], fora = lar ? 0.22 : 1; // `fora`: quanto da rua passa pela parede
    audio()!.fita.local(lar ? lar.eco * 0.55 : g ? g.eco * 0.55 : naRua ? 0.14 : 0.07), a.fita.local(lar ? lar.eco * 0.7 : g ? g.eco * 0.7 : 0.16);
    a.nivel("caverna", g?.cama ?? 0);
    a.nivel("vento", Math.max(c.alto * 1.1, g ? g.vento ?? 0 : m.vento * (naRua ? 0.5 : 1) * (noite ? 1.2 : 1) * fora));
    const mata = dentro ? 0 : c.mapa === "vale" ? V.forest(x, z) : c.mapa === "estrada" ? E.mata(x, z) : c.mapa === "morro" ? M.mata(x, z) : c.mapa === "breu" ? D.mata(x, z) : c.mapa === "brejo" ? F.mata(x, z) : c.mapa === "altamonte" ? A.mata(x, z) : c.mapa === "ferrovale" ? G.mata(x, z) * 0.7 : c.mapa === "floresta" ? Math.max(0.3, H.mata(x, z)) : B.mata(x, z) * 0.6;
    a.nivel("folhas", dentro || lar ? 0 : (0.12 + Math.min(1, mata) * 0.6) * (1 - c.alto));
    // água: o rio e o lago do Vale, e o Brejo inteiro; procura a beira mais perto de vez em quando
    if ((this.buscaT -= dt) <= 0) {
      (this.buscaT = 0.75), (this.agua = null);
      if (!dentro && c.mapa === "vale") {
        let bd = 14;
        for (let i = 0; i < 20; i++) for (const r of [0, 2, 4, 6.5, 9, 12]) {
          const ax = x + Math.cos(i * 0.314) * r, az = z + Math.sin(i * 0.314) * r;
          if (r < bd && V.waterAt(ax, az).inside > 0.4) (bd = r), (this.agua = { x: ax, z: az });
        }
        const [qx, qz] = V.LANDMARKS.fall; // a queda se ouve de longe
        if (Math.hypot(qx - x, qz - z) < 24 && bd > 6) this.agua = { x: qx, z: qz };
      } else if (!dentro && c.mapa === "brejo") {
        let bd = 14;
        for (let i = 0; i < 12; i++) for (const r of [0, 3, 6, 10]) if (r < bd && F.agua(x + Math.cos(i * 0.524) * r, z + Math.sin(i * 0.524) * r) > 0.8) (bd = r), (this.agua = { x: x + Math.cos(i * 0.524) * r, z: z + Math.sin(i * 0.524) * r });
      }
    }
    if (this.agua) {
      const [pan, v0] = daqui(this.agua, 13), v = v0 * fora, queda = c.mapa !== "vale" ? 0 : fora * Math.max(0, 1 - Math.hypot(V.LANDMARKS.fall[0] - x, V.LANDMARKS.fall[1] - z) / 24);
      const lago = c.mapa === "brejo" || V.waterAt(this.agua.x, this.agua.z).kind === "lake";
      a.nivel("lago", lago ? v * 0.7 : 0, pan * 0.7), a.nivel("rio", (lago ? 0 : v * 0.75) + queda * 0.9, pan * 0.7);
    } else a.nivel("rio", 0), a.nivel("lago", 0);
    a.nivel("grilos", dentro || !noite ? 0 : m.grilos * (naRua ? 0.3 : 0.6) * fora);
    a.nivel("feira", lar?.gente ?? (naRua && !noite ? 0.5 * fora * Math.max(0, 1 - Math.hypot(x, z - 146) / 30) : 0));
    const fogo = perto(c.fogos, x, z, 11);
    if (fogo) {
      const [pan, v] = daqui(fogo, 9);
      a.nivel("fogo", v * 0.9, pan);
    } else a.nivel("fogo", 0);
    // de vez em quando
    const sorteia = (l: Vez[], k = 1) => { for (const [id, n] of l) if (Math.random() < (n / 60) * dt * k) acontece(id, null, 0.55 + Math.random() * 0.6); };
    if (lar) {
      sorteia(lar.vez);
      if ((c.casa!.tipo === "ferraria" || c.casa!.tipo === "forja") && Math.random() < dt * 0.35) acontece("bigorna", perto(c.ferreiros, x, z, 17) ?? undefined);
    } else if (g) sorteia(g.vez);
    else {
      sorteia(noite ? m.noite : m.dia, naRua ? 0.5 : 0.6 + mata * 0.9);
      if (naRua && !noite) sorteia([["pomba", 3]]);
      if (c.mapa === "vale" && noite && this.agua) sorteia([["sapo", 9]]);
      const f = c.hora > 7 && c.hora < 19 ? perto(c.ferreiros, x, z, 17) : null;
      if (f && Math.random() < dt * 0.2) acontece("bigorna", f);
      if (c.hora > 5.4 && c.hora < 7.4 && Math.random() < dt * 0.05) { const q = perto(c.bichos.filter((b) => b.kind === "galinha"), x, z, 30); q && acontece("galo", q); }
      for (const [kind, id, n] of [["galinha", "galinha", 7], ["ovelha", "ovelha", 6], ["vaca", "boi", 3], ["cao", "cao-late", 2], ["cavalo", "cavalo-bufa", 4], ["pato", "pato", 5]] as [string, CoisaId, number][]) {
        if ((this.bicadaT[kind] = (this.bicadaT[kind] ?? 0) - dt) > 0) continue;
        const q = c.bichos.filter((b) => b.kind === kind && Math.hypot(b.x - x, b.z - z) < 13);
        this.bicadaT[kind] = (60 / n) * (0.4 + Math.random() * 1.2);
        if (q.length && !(noite && kind !== "cao" && kind !== "cavalo")) acontece(id, q[Math.floor(Math.random() * q.length)]);
      }
    }
  }

  // ---------------------------------------------------------------- bichos por perto
  private vozes(c: Cena) {
    for (const m of c.mobs) {
      const dx = Math.abs(m.x - c.pos.x), dz = Math.abs(m.z - c.pos.z);
      if (dx > 15 || dz > 12) { this.bravos.delete(m.id), this.passoBicho.delete(m.id); continue; }
      if (m.sim.state === "dead" || m.sim.hide) continue;
      const era = this.bravos.get(m.id), t = m.sim.tpl;
      if (era !== m.angry) this.bravos.set(m.id, m.angry);
      if (era === false && m.angry) fala(t, "alerta", m);
      else if (!m.angry && !cedo("manso?", 0.9) && Math.random() < 0.22) fala(t, "manso", m);
      // bicho grande faz o chão tremer
      if ((t.scale ?? 1) >= 1.35 || t.boss) {
        const p = this.passoBicho.get(m.id), { x, z } = m.pos;
        if (!p) this.passoBicho.set(m.id, [x, z, 0]);
        else { const d = Math.hypot(x - p[0], z - p[1]); (p[0] = x), (p[1] = z); if (d < 1.5 && (p[2] += d) > 1) (p[2] = 0), sfx.baque(1.6, 0.3, m); }
      }
    }
  }

  para() {
    silencio();
  }
}
