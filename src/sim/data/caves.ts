// Cavernas com andares (TypeScript puro). Cada andar é um tabuleiro de 48 × 48 quadrados que mora
// longe do vale, na mesma malha de coordenadas (x ≥ 1400): a regra não sabe a diferença, só troca o
// que é parede. Pisar numa escada leva pro andar ligado a ela. Tudo é sorteado de uma semente
// fixa: o mapa é sempre o mesmo, pra todo mundo.
import { CAVERNA_X } from "./faixas";
import { Rng } from "../rng";
import { LANDMARKS, type SpawnZone } from "./vale";
import { PEDREIRA_ANDARES, PEDREIRA_ENTRADA } from "./pedreira";
import { FORTE_ANDARES, FORTE_ENTRADA } from "./forte";
import { POCOS_ANDARES, POCOS_ENTRADA } from "./pocos";
import { CASTELO_ANDARES, CASTELO_ENTRADA } from "./castelo";
import { CASULOS_ANDARES, CASULOS_ENTRADA } from "./casulos";
import { CELEIRO_ANDARES, CELEIRO_ENTRADA } from "./celeiro";
import { CRIPTA_ANDARES, CRIPTA_ENTRADA } from "./cripta";
import { ESCONDERIJO_ANDARES, ESCONDERIJO_ENTRADA } from "./esconderijo";
import { FORTIM_ANDARES, FORTIM_ENTRADA, FORTIM_SAIDA } from "./fortim";
import { PORAO_ANDARES, PORAO_ENTRADA } from "./porao";
import { AQUEDUTO, AQUEDUTO_ANDARES } from "./aqueduto";
import { PATIO, PATIO_ANDARES } from "./patio";
import { TERRENO, TERRENO_ANDARES } from "./terreno";
import { MOINHO_ANDARES, MOINHO_ENTRADA } from "./moinho";
import { SERRARIA_ANDARES, SERRARIA_ENTRADA } from "./serraria";
import { MINA_ANDARES, MINA_ENTRADA, zonaDaMina, type AndarMina, type Sala, type Nota, type Obra } from "./mina";

export const FS = 48; // lado do tabuleiro
export const CAVE_X = 1400;
export const inCave = (x: number) => x > CAVERNA_X;

export type Style = "terreno" | "lar" | "terra" | "rocha" | "cripta" | "mina" | "porao" | "celeiro" | "patio" | "cava" | "capela" | "carcere" | "moinho" | "mos" | "levada" | "serraria" | "casa-roda" | "sob-medida" | "cordoaria" | "viveiro" | "dormitorio" | "despensa" | "armas" | "solar" | "rua-goblin" | "fornalha" | "cinzas" | "forte" | "jarras" | "cisterna" | "sal-corte" | "sal-capela" | "sal-fundo" | "aqueduto";
export interface Prop {
  k: "tocha" | "estalagmite" | "cogumelo" | "osso" | "teia" | "caixote" | "barril" | "pilar" | "sarcofago" | "vela" | "cristal" | "trono" | "ninho" | "poca";
  x: number;
  z: number;
  s: number; // sorteio 0..1 (tamanho, giro)
}
export interface Floor {
  id: string;
  name: string; // aparece ao entrar
  sub: string;
  depth: number; // −1, −2…
  levels: [number, number];
  style: Style;
  ox: number; // canto do tabuleiro no mundo
  oz: number;
  open: Uint8Array; // 1 = chão
  up: [number, number]; // escada que sobe (mundo)
  down: [number, number] | null;
  props: Prop[];
  zones: SpawnZone[];
  mapa?: "vale" | "estrada" | "morro" | "baixada" | "breu" | "brejo" | "altamonte" | "ferrovale" | "floresta" | "salinas" | "passo" | "garganta"; // em que mapa fica a entrada (Vale, se não disser)
  obras?: Obra[]; // o que foi construído ou largado aqui, em coordenadas do tabuleiro (mina.ts)
  trilhos?: [number, number][][];
  notas?: Nota[];
  degraus?: AndarMina["degraus"];
  ceu?: [number, number, number, number][];
  vao?: [number, number, number, number][];
  agua?: [number, number, number, number][]; // canal, tanque, poço: água em que não se entra
  claro?: number; // luz que entra de fora, de 0 (breu) a 1
  salas?: Sala[]; // masmorra de grupo: só existe em cópia (servidor/luta.ts), e no mundo comum ninguém nasce aqui
  povo?: SpawnZone[]; // quem mora nela
}
export interface Portal {
  x: number;
  z: number;
  to: [number, number]; // quadrado ao lado da escada do outro lado
  dir: "up" | "down";
  floor: number; // andar de destino (−1 = vale)
}

interface Plan {
  id: string;
  name: string;
  entrance: [number, number];
  floors: { sub: string; style: Style; levels: [number, number]; rooms: number; mobs: [string, number, [number, number]][]; boss?: string }[];
}
const L = LANDMARKS;
const PLANS: Plan[] = [
  {
    id: "carvalho", name: "Gruta do Carvalho", entrance: [L.oak[0] + 9, L.oak[1] + 9],
    floors: [
      { sub: "Raízes · 1º andar", style: "terra", levels: [2, 4], rooms: 8, mobs: [["ratazana", 5, [2, 3]], ["morcego", 3, [1, 2]]] },
      { sub: "O ninho · 2º andar", style: "terra", levels: [4, 7], rooms: 8, mobs: [["aranha", 5, [1, 2]], ["morcego", 3, [2, 3]]], boss: "aranha-mae" },
    ],
  },
  {
    id: "alcateia", name: "Toca da Alcateia", entrance: [L.wolfDen[0] - 3, L.wolfDen[1] + 3],
    floors: [
      { sub: "A garganta · 1º andar", style: "rocha", levels: [9, 11], rooms: 9, mobs: [["lobo", 5, [2, 3]], ["morcego", 3, [2, 3]]] },
      { sub: "O covil · 2º andar", style: "rocha", levels: [11, 13], rooms: 9, mobs: [["lobo", 5, [2, 4]], ["aranha", 3, [2, 2]]], boss: "lobo-alfa" },
    ],
  },
  {
    id: "urso-rei", name: "Gruta do Urso-Rei", entrance: [L.bearCave[0], L.bearCave[1] + 5],
    floors: [
      { sub: "A toca · 1º andar", style: "rocha", levels: [12, 14], rooms: 9, mobs: [["urso", 4, [1, 1]], ["aranha", 4, [2, 2]]] },
      { sub: "Porta esquecida · 2º andar", style: "cripta", levels: [14, 16], rooms: 9, mobs: [["esqueleto", 7, [1, 3]], ["morcego", 2, [2, 3]]] },
      { sub: "Cripta do rei · 3º andar", style: "cripta", levels: [16, 18], rooms: 9, mobs: [["esqueleto", 8, [2, 3]]], boss: "rei-sepulto" },
    ],
  },
];
export const CAVE_ENTRANCES = PLANS.map((p) => ({ id: p.id, name: p.name, x: Math.round(p.entrance[0]), z: Math.round(p.entrance[1]) }));

export const FLOORS: Floor[] = [];
export const PORTALS: Portal[] = [];
const at = (x: number, z: number) => z * FS + x;

interface Room {
  x: number;
  z: number;
  rx: number;
  rz: number;
}
function carve(seed: number, style: Style, want: number) {
  const r = new Rng(seed), open = new Uint8Array(FS * FS), rooms: Room[] = [];
  for (let k = 0; k < 400 && rooms.length < want; k++) {
    const q = style === "cripta" ? { rx: r.int(3, 5), rz: r.int(3, 4) } : { rx: r.range(2.8, 5), rz: r.range(2.6, 4.2) };
    const x = r.int(8, FS - 9), z = r.int(8, FS - 9);
    if (rooms.some((o) => Math.abs(o.x - x) < o.rx + q.rx + 3 && Math.abs(o.z - z) < o.rz + q.rz + 3)) continue;
    rooms.push({ x, z, ...q });
  }
  const dig = (x: number, z: number) => {
    if (x > 2 && z > 3 && x < FS - 3 && z < FS - 3) open[at(x, z)] = 1;
  };
  for (const o of rooms)
    for (let z = Math.floor(o.z - o.rz - 1); z <= o.z + o.rz + 1; z++)
      for (let x = Math.floor(o.x - o.rx - 1); x <= o.x + o.rx + 1; x++) {
        if (style === "cripta") {
          if (Math.abs(x - o.x) <= o.rx && Math.abs(z - o.z) <= o.rz) dig(x, z);
        } else {
          const a = Math.atan2(z - o.z, x - o.x), w = 1 + 0.16 * Math.sin(a * 3 + seed + o.x) + 0.1 * Math.sin(a * 5 + o.z);
          if (Math.hypot((x - o.x) / o.rx, (z - o.z) / o.rz) < w) dig(x, z);
        }
      }
  // corredores: liga cada sala à mais perto das já ligadas, e mais dois atalhos (dá volta)
  const done = [rooms[0]], rest = rooms.slice(1), links: [Room, Room][] = [];
  const dist = (a: Room, b: Room) => Math.hypot(a.x - b.x, a.z - b.z);
  while (rest.length) {
    let best: [Room, Room] | null = null;
    for (const a of done) for (const b of rest) if (!best || dist(a, b) < dist(...best)) best = [a, b];
    links.push(best!);
    done.push(best![1]);
    rest.splice(rest.indexOf(best![1]), 1);
  }
  for (let k = 0; k < 2; k++) {
    const a = r.pick(rooms), b = rooms.filter((q) => q !== a && !links.some(([m, n]) => (m === a && n === q) || (m === q && n === a))).sort((p, q) => dist(a, p) - dist(a, q))[0];
    if (b) links.push([a, b]);
  }
  for (const [a, b] of links) {
    let x = a.x, z = a.z;
    const first = r.chance(0.5);
    for (let k = 0; k < 160 && (x !== b.x || z !== b.z); k++) {
      const dx = Math.sign(b.x - x), dz = Math.sign(b.z - z);
      if (style === "cripta") {
        if (first ? dx : !dz) x += dx;
        else z += dz;
      } else if (dx && (r.chance(Math.abs(b.x - x) / (Math.abs(b.x - x) + Math.abs(b.z - z))) || !dz)) x += dx;
      else z += dz;
      // corredor de 2 a 3 quadrados: dá pra cercar e pra fugir
      for (let i = 0; i <= 1; i++) for (let j = 0; j <= 1; j++) dig(x + i, z + j);
      if (style !== "cripta" && r.chance(0.3)) dig(x - 1, z), dig(x, z - 1);
      if (style === "cripta") dig(x - 1, z), dig(x, z - 1), dig(x - 1, z - 1), dig(x + 1, z - 1), dig(x - 1, z + 1);
    }
  }
  if (style !== "cripta")
    // alisa: tira dente solto de parede e buraco de 1 quadrado
    for (let pass = 0; pass < 2; pass++) {
      const c = open.slice();
      for (let z = 3; z < FS - 3; z++)
        for (let x = 3; x < FS - 3; x++) {
          let n = 0;
          for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (i || j) n += c[at(x + i, z + j)];
          if (!c[at(x, z)] && n >= 5) open[at(x, z)] = 1;
        }
    }
  return { open, rooms, r };
}
// distância andando a partir de um ponto (pra escada de descer ficar longe da de subir)
function flood(open: Uint8Array, x: number, z: number) {
  const d = new Int16Array(FS * FS).fill(-1), q = [at(x, z)];
  d[q[0]] = 0;
  for (let i = 0; i < q.length; i++) for (const s of [1, -1, FS, -FS]) if (open[q[i] + s] && d[q[i] + s] < 0) (d[q[i] + s] = d[q[i]] + 1), q.push(q[i] + s);
  return d;
}

PLANS.forEach((p, pi) => {
  p.floors.forEach((f, fi) => {
    const id = FLOORS.length, ox = CAVE_X + pi * 70, oz = -100 + fi * 70;
    const { open, rooms, r } = carve(901 + pi * 37 + fi * 11, f.style, f.rooms);
    const W = (q: { x: number; z: number }): [number, number] => [ox + q.x, oz + q.z];
    // entra pela sala mais ao sul e desce (ou enfrenta o chefe) na mais longe
    const start = [...rooms].sort((a, b) => b.z - a.z)[0];
    const d = flood(open, start.x, start.z);
    const far = [...rooms].sort((a, b) => d[at(b.x, b.z)] - d[at(a.x, a.z)])[0];
    const last = fi === p.floors.length - 1;
    const props: Prop[] = [], used = new Set<number>([at(start.x, start.z), at(far.x, far.z)]);
    const put = (k: Prop["k"], x: number, z: number, solid = false) => {
      if (used.has(at(x, z)) || (!open[at(x, z)] && k !== "tocha")) return;
      if (k === "teia" && open[at(x, z - 1)]) k = "osso"; // teia só encostada na parede do norte
      used.add(at(x, z));
      props.push({ k, x: ox + x, z: oz + z, s: r.next() });
      if (solid) open[at(x, z)] = 2; // chão com um objeto em cima: bloqueia, mas não é parede
    };
    const wall = (x: number, z: number) => !open[at(x, z)];
    // tochas na parede do norte de cada sala (a face que a câmera vê)
    // na cripta elas nunca se apagaram; na gruta, quem caça aqui deixou acesas só as do caminho até o fundo
    const back = flood(open, far.x, far.z), way = d[at(far.x, far.z)] + 8;
    for (const o of rooms)
      for (const dx of f.style === "cripta" ? [-2, 2] : d[at(o.x, o.z)] + back[at(o.x, o.z)] <= way ? [r.int(-1, 1)] : []) {
        const x = Math.round(o.x + dx);
        for (let z = o.z; z > 2; z--) if (wall(x, z)) { put("tocha", x, z); break; }
      }
    // objetos: encostados na parede, nunca no meio do caminho
    const free: [number, number][] = [];
    for (let z = 4; z < FS - 4; z++)
      for (let x = 4; x < FS - 4; x++) {
        if (open[at(x, z)] !== 1 || Math.hypot(x - start.x, z - start.z) < 3 || Math.hypot(x - far.x, z - far.z) < 3) continue;
        let n = 0;
        for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) n += wall(x + i, z + j) ? 1 : 0;
        // só canto de sala: 3 a 5 paredes de um lado e sala aberta do outro (não fecha corredor)
        if (n >= 3 && n <= 5 && rooms.some((o) => Math.abs(o.x - x) <= o.rx + 0.5 && Math.abs(o.z - z) <= o.rz + 0.5)) free.push([x, z]);
      }
    const bag: Prop["k"][] = f.style === "cripta" ? ["osso", "vela", "sarcofago", "teia", "sarcofago", "osso"] : f.style === "terra" ? ["cogumelo", "cogumelo", "teia", "cogumelo", "osso", "teia"] : ["estalagmite", "osso", "estalagmite", "cogumelo", "estalagmite", "osso"];
    for (const [x, z] of free) {
      if (r.chance(0.42)) continue;
      const k = r.pick(bag);
      put(k, x, z, k === "estalagmite" || k === "caixote" || k === "barril" || k === "cristal" || k === "sarcofago");
    }
    if (f.style === "cripta") for (const o of rooms) if (o.rx >= 4 && o !== start && o !== far) for (const [i, j] of [[-2, -1], [2, -1], [-2, 2], [2, 2]]) put("pilar", o.x + i, o.z + j, true);
    if (f.style !== "cripta") for (const o of rooms) if (r.chance(0.6)) put("poca", o.x + r.int(-1, 1), o.z + r.int(-1, 1));
    if (last) {
      put(f.boss === "rei-sepulto" ? "trono" : f.boss === "aranha-mae" ? "ninho" : "osso", far.x, far.z - Math.floor(far.rz) + 1);
      for (const [i, j] of [[-2, 0], [2, 1], [1, -1], [-1, 2]]) put(f.boss === "aranha-mae" ? "teia" : "osso", far.x + i, far.z + j);
    }
    const zones: SpawnZone[] = [];
    const spots = rooms.filter((o) => o !== start && !(last && o === far));
    for (const [monster, groups, size] of f.mobs)
      for (let g = 0; g < groups; g++) {
        const o = spots[(g + zones.length) % spots.length], [x, z] = W(o);
        zones.push({ monster, x, z, radius: 1.5, groups: 1, groupSize: size, respawn: 0, levels: f.levels });
      }
    if (f.boss) {
      const [x, z] = W(far);
      zones.push({ monster: f.boss, x, z, radius: 0, groups: 1, groupSize: [1, 1], respawn: 300, levels: [f.levels[1] + 1, f.levels[1] + 1] });
    }
    FLOORS.push({ id: `${p.id}-${fi + 1}`, name: p.name, sub: f.sub, depth: -(fi + 1), levels: f.levels, style: f.style, ox, oz, open, up: W(start), down: last ? null : W(far), props, zones });
    // liga com o andar de cima (ou com o vale)
    const above = fi ? FLOORS[id - 1] : null;
    const top: [number, number] = above ? above.down! : [CAVE_ENTRANCES[pi].x, CAVE_ENTRANCES[pi].z];
    const beside = (q: [number, number], o: Floor | null): [number, number] => {
      for (const [i, j] of [[0, 1], [1, 0], [-1, 0], [1, 1], [-1, 1], [0, -1]]) if (!o || o.open[at(q[0] + i - o.ox, q[1] + j - o.oz)] === 1) return [q[0] + i, q[1] + j];
      return q;
    };
    const me = FLOORS[id];
    PORTALS.push({ x: top[0], z: top[1], to: beside(me.up, me), dir: "down", floor: id }, { x: me.up[0], z: me.up[1], to: beside(top, above), dir: "up", floor: fi ? id - 1 : -1 });
  });
});

// Masmorras de planta feita à mão, uma sala de cada vez (data/mina.ts, data/celeiro.ts). A entrada é larga: entra-se e
// sai-se por qualquer quadrado dela (`dentro` e `fora`: quantos pra cada lado do quadrado da planta).
function feitaAMao(id0: string, name: string, col: number, andares: (() => AndarMina)[], styles: Style[], entrada: [number, number], fora: number[], dentro: number[], claro: number | number[] = 0, mapa: Floor["mapa"] = "estrada") {
  andares.forEach((mk, fi) => {
    const a = mk(), id = FLOORS.length, ox = CAVE_X + col, oz = -100 + fi * 70, W = (q: [number, number]): [number, number] => [ox + q[0], oz + q[1]];
    const props: Prop[] = a.props.map((p, i) => ({ k: p.k, x: ox + p.x, z: oz + p.z, s: (i * 0.37 + 0.21) % 1 }));
    for (const p of a.props) if (p.k === "estalagmite") a.open[at(p.x, p.z)] = 2;
    FLOORS.push({ id: `${id0}-${fi + 1}`, name, sub: a.sub, depth: -(fi + 1), levels: a.levels, style: styles[fi], ox, oz, open: a.open, up: W(a.up), down: a.down && W(a.down), props, zones: zonaDaMina(a, ox, oz), mapa, obras: a.obras, trilhos: a.trilhos, notas: a.notas, degraus: a.degraus, ceu: a.ceu, vao: a.vao, agua: a.agua, claro: Array.isArray(claro) ? claro[fi] : fi ? 0 : claro });
    const me = FLOORS[id], above = fi ? FLOORS[id - 1] : null, top = above ? above.down! : entrada;
    // na boca se sai andando pro sul; nas outras passagens, sempre pro lado do salão
    const perto = (q: [number, number], f: Floor | null): [number, number] => (!f ? [q[0], q[1] + 2] : [q[0], q[1] + (q[1] - f.oz > 24 ? -1 : 1)]);
    for (const dx of fi ? [0] : fora) PORTALS.push({ x: top[0] + dx, z: top[1], to: perto(me.up, me), dir: "down", floor: id });
    for (const dx of fi ? [0] : dentro) PORTALS.push({ x: me.up[0] + dx, z: me.up[1], to: perto(top, above), dir: "up", floor: fi ? id - 1 : -1 });
  });
}
feitaAMao("mina", "Mina do Corvo", 210, MINA_ANDARES, ["mina", "mina", "mina"], MINA_ENTRADA, [-1, 0, 1], [-1, 0, 1, 2]);
feitaAMao("celeiro", "Celeiro Abandonado", 280, CELEIRO_ANDARES, ["celeiro", "porao", "cripta"], CELEIRO_ENTRADA, [-1, 0, 1], [-1, 0, 1, 2], 0.62);
feitaAMao("fortim", "Fortim Abandonado", 350, FORTIM_ANDARES, ["patio", "cripta", "cava"], FORTIM_ENTRADA, [-1, 0, 1], [-1, 0, 1, 2], 0.94, "morro");
{
  // a saída do fundo do Fortim: sai no capim, atrás do fortim, e não volta
  const f = FLOORS[FLOORS.length - 1];
  for (const [x, z] of FORTIM_SAIDA.de) PORTALS.push({ x: f.ox + x, z: f.oz + z, to: FORTIM_SAIDA.para, dir: "up", floor: -1 });
}

feitaAMao("cripta", "Cripta da Vila Velha", 420, CRIPTA_ANDARES, ["capela", "capela", "capela"], CRIPTA_ENTRADA, [-1, 0, 1], [-1, 0, 1, 2], 0, "baixada");

feitaAMao("esconderijo", "Esconderijo dos Bandidos", 490, ESCONDERIJO_ANDARES, ["carcere", "carcere", "carcere"], ESCONDERIJO_ENTRADA, [0, 1], [-1, 0, 1, 2], 0, "morro");

feitaAMao("moinho", "Moinho Submerso", 560, MOINHO_ANDARES, ["moinho", "mos", "levada"], MOINHO_ENTRADA, [0, 1], [-1, 0, 1, 2], 0.3, "brejo");

feitaAMao("serraria", "Serraria Velha", 630, SERRARIA_ANDARES, ["serraria", "casa-roda", "sob-medida"], SERRARIA_ENTRADA, [0, 1], [-1, 0, 1, 2], 0.3, "breu");

feitaAMao("castelo", "Castelo dos Desertores", 770, CASTELO_ANDARES, ["despensa", "armas", "solar"], CASTELO_ENTRADA, [-1, 0, 1], [-1, 0, 1], [0.32, 0.92, 0.42], "altamonte");

feitaAMao("casulos", "Casulos do Breu", 700, CASULOS_ANDARES, ["cordoaria", "viveiro", "dormitorio"], CASULOS_ENTRADA, [-1, 0, 1], [-1, 0, 1, 2], 0.24, "breu");

feitaAMao("porao", "Porão dos Palheiros", 840, PORAO_ANDARES, ["porao", "terra"], PORAO_ENTRADA, [0], [-1, 0, 1], [0.3, 0.2], "vale");

feitaAMao("pocos", "Poços de Ferrovale", 910, POCOS_ANDARES, ["rua-goblin", "fornalha", "cinzas"], POCOS_ENTRADA, [-2, -1, 0, 1, 2], [-1, 0, 1], [0.3, 0.2, 0.26], "ferrovale");

feitaAMao("forte", "Forte dos Saqueadores", 980, FORTE_ANDARES, ["forte", "jarras", "cisterna"], FORTE_ENTRADA, [-1, 0, 1], [-1, 0, 1], [0.96, 0.34, 0.3], "garganta");

feitaAMao("pedreira", "Pedreira de Salgema", 1050, PEDREIRA_ANDARES, ["sal-corte", "sal-capela", "sal-fundo"], PEDREIRA_ENTRADA, [-1, 0, 1], [-1, 0, 1], [0.34, 0.42, 0.3], "salinas");

// Masmorra de grupo: não tem boca no mapa. Chega-se por portal (servidor/luta.ts) e cada grupo tem a sua cópia; por isso `zones` fica vazio e quem mora nela vai em `povo`.
function deGrupo(id0: string, name: string, col: number, andares: (() => AndarMina)[], styles: Style[], claro: number[]) {
  andares.forEach((mk, fi) => {
    const a = mk(), id = FLOORS.length, ox = CAVE_X + col, oz = -100 + fi * 70, W = (q: [number, number]): [number, number] => [ox + q[0], oz + q[1]];
    const props: Prop[] = a.props.map((p, i) => ({ k: p.k, x: ox + p.x, z: oz + p.z, s: (i * 0.37 + 0.21) % 1 }));
    FLOORS.push({ id: `${id0}-${fi + 1}`, name, sub: a.sub, depth: -(fi + 1), levels: a.levels, style: styles[fi], ox, oz, open: a.open, up: W(a.up), down: a.down && W(a.down), props, zones: [], povo: zonaDaMina(a, ox, oz), salas: a.salas, obras: a.obras, trilhos: a.trilhos, notas: a.notas, degraus: a.degraus, agua: a.agua, ceu: a.ceu, vao: a.vao, claro: claro[fi] });
    if (!fi) return;
    const me = FLOORS[id], cima = FLOORS[id - 1], lado = (q: [number, number], f: Floor): [number, number] => { for (const [i, j] of [[0, 1], [0, 2], [1, 1], [-1, 1], [1, 0], [-1, 0], [0, -1]]) if (f.open[at(q[0] + i - f.ox, q[1] + j - f.oz)] === 1) return [q[0] + i, q[1] + j]; return q; };
    PORTALS.push({ x: cima.down![0], z: cima.down![1], to: lado(me.up, me), dir: "down", floor: id }, { x: me.up[0], z: me.up[1], to: lado(cima.down!, cima), dir: "up", floor: id - 1 });
  });
}
deGrupo("aqueduto", AQUEDUTO, 1120, AQUEDUTO_ANDARES, ["aqueduto", "aqueduto"], [0.3, 0.26]);

// Campo de Prova: um gramado aberto e cercado, de dia, pra ver bem o que cada golpe faz (dono, 01/01/2027: no chão de pedra não dava pra entender). Chega-se pela tela de início, e no mundo de teste é onde todo mundo começa.
export const PROVA = FLOORS.length, CAMPO = { x0: 4, z0: 6, x1: 43, z1: 41 };
{
  const ox = CAVE_X, oz = 200, open = new Uint8Array(FS * FS), props: Prop[] = [];
  for (let z = CAMPO.z0; z <= CAMPO.z1; z++) for (let x = CAMPO.x0; x <= CAMPO.x1; x++) open[at(x, z)] = 1;
  FLOORS.push({ id: "prova", name: "Campo de Prova", sub: "Aqui ninguém perde nada", depth: 0, levels: [1, 100], style: "terreno", ox, oz, open, up: [ox + 2, oz + 2], down: null, props, zones: [], obras: [{ k: "cerca-campo", x: 24, z: 24 }], ceu: [[0, 0, 47, 47]], vao: [[0, 0, 47, 47]], claro: 1 });
}
export const PROVA_AT: [number, number] = [CAVE_X + 24, 200 + 29];
// a arena de PvP: um chão só de luta entre gente, sempre em cópia (servidor/luta.ts). Por último, pra não mudar o número dos outros andares
deGrupo("patio", PATIO, 1190, PATIO_ANDARES, ["forte"], [1]);
// o terreno próprio: o quintal e a casa por dentro, também só em cópia
deGrupo("terreno", TERRENO, 1260, TERRENO_ANDARES, ["terreno", "lar"], [1, 0.72]);
// o que foi limpo continua limpo: enquanto o jogador está na masmorra, em qualquer andar, nenhum bando nem chefe volta
for (const f of FLOORS) for (const z of f.zones) z.dentro = f.name;
export function floorAt(x: number, z: number): number {
  if (!inCave(x)) return -1;
  return FLOORS.findIndex((f) => x >= f.ox && z >= f.oz && x < f.ox + FS && z < f.oz + FS);
}
// fechado por um objeto (mesa, barril, pilar), não por parede
export function caveMovel(x: number, z: number): boolean {
  const f = FLOORS[floorAt(x, z)];
  return !!f && f.open[at(x - f.ox, z - f.oz)] === 2;
}
export function caveBlocked(x: number, z: number): boolean {
  const f = FLOORS[floorAt(x, z)];
  return !f || f.open[at(x - f.ox, z - f.oz)] !== 1;
}
// Marca como ocupado (2) o quadrado que o desenho mostrou sólido (game/solid.ts), desde que isso não
// feche passagem: os vizinhos livres continuam ligados entre si sem passar por ele.
const RING: [number, number][] = [[-1, -1], [0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0]];
export function solidify(i: number, tiles: [number, number][]) {
  const f = FLOORS[i], gates = [f.up, f.down, ...PORTALS.map((p) => p.to), ...PORTALS.map((p): [number, number] => [p.x, p.z])];
  for (const [wx, wz] of tiles) {
    const x = wx - f.ox, z = wz - f.oz;
    if (x < 1 || z < 1 || x >= FS - 1 || z >= FS - 1 || f.open[at(x, z)] !== 1) continue;
    if (gates.some((g) => g && Math.max(Math.abs(g[0] - wx), Math.abs(g[1] - wz)) < 2)) continue;
    const o = RING.map(([a, b]) => f.open[at(x + a, z + b)] === 1);
    // quantos trechos livres separados existem em volta (canto só conta se encosta num lado livre)
    let runs = 0;
    for (let k = 0; k < 8; k++) if (o[k] && !o[(k + 7) % 8]) runs++;
    if (runs <= 1) f.open[at(x, z)] = 2;
  }
}
