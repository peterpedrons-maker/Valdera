import INDICE from "../assets/sons/indice.json";

// Os efeitos são gravações de verdade, em domínio público (origem de cada uma em CREDITOS.md; cortadas e niveladas por tools/sons.py).
// Cada som tem várias versões: nunca sai a mesma duas vezes seguidas. Vêm em pacotes: `geral` logo no começo, os outros quando fazem falta.
type Pacote = "geral" | "bichos" | "lugar" | "golpes" | "bardo";
const DADOS = INDICE as unknown as Record<string, { p: Pacote; v: [number, number][] }>;
const URLS = import.meta.glob("../assets/sons/*.bin", { eager: true, query: "?url", import: "default" }) as Record<string, string>;
export type Som = string;
export const temSom = (id: Som) => id in DADOS;

const pacotes = new Map<Pacote, Promise<ArrayBuffer>>();
function pacote(p: Pacote) {
  let q = pacotes.get(p);
  if (!q) {
    q = fetch(URLS[`../assets/sons/${p}.bin`]).then((r) => { if (!r.ok) throw new Error(p); return r.arrayBuffer(); });
    q.catch(() => pacotes.delete(p)); // sem rede agora: tenta de novo na próxima
    pacotes.set(p, q);
  }
  return q;
}
// gravação aberta, e onde ela começa de fato (o formato põe um silêncio na frente, que muda de navegador pra navegador)
interface Aberta { b: AudioBuffer; ini: number }
const abertas = new Map<string, Aberta | Promise<Aberta | null>>();
function abre(c: BaseAudioContext, id: Som, i: number): Aberta | Promise<Aberta | null> {
  const k = id + i, q = abertas.get(k);
  if (q) return q;
  const d = DADOS[id], [de, n] = d.v[i];
  const w = pacote(d.p).then((a) => c.decodeAudioData(a.slice(de, de + n))).then((b) => {
    const x = b.getChannelData(0);
    let j = 0;
    while (j < x.length && Math.abs(x[j]) < 0.004) j++;
    const o = { b, ini: Math.max(0, j / b.sampleRate - 0.002) };
    abertas.set(k, o);
    return o;
  }).catch(() => (abertas.delete(k), null));
  abertas.set(k, w);
  return w;
}
export function aquece(c: BaseAudioContext, ids: Som[]) {
  for (const id of ids) DADOS[id]?.v.forEach((_, i) => void abre(c, id, i));
}

export interface Toque {
  em?: number; // segundos daqui
  vol?: number;
  tom?: number; // velocidade da fita: menor que 1, mais grave
  varia?: number; // quanto o tom pode fugir
}
const ultima = new Map<Som, number>();

// Uma saída (efeitos ou ambiente), com o eco do lugar
export class Amostras {
  private seco: GainNode;
  private sala: GainNode;
  private molhado: GainNode;
  constructor(readonly c: BaseAudioContext, out: AudioNode) {
    this.seco = c.createGain();
    this.seco.connect(out);
    const n = Math.floor(c.sampleRate * 1.6), ir = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0, lp = 0; i < n; i++) { const u = i / n; lp += (Math.random() * 2 - 1 - lp) * (0.5 - u * 0.4); q[i] = i < c.sampleRate * 0.012 ? 0 : lp * (1 - u) ** 3.4; } }
    const conv = c.createConvolver();
    conv.buffer = ir;
    this.sala = c.createGain();
    this.molhado = c.createGain();
    this.molhado.gain.value = 0.1;
    this.sala.connect(conv).connect(this.molhado).connect(out);
  }
  // quanto o lugar responde: campo aberto quase nada, pedra em volta bastante
  local(eco: number) {
    this.molhado.gain.setTargetAtTime(eco, this.c.currentTime, 0.4);
  }
  toca(id: Som, o: Toque = {}, pan = 0, perto = 1) {
    const d = DADOS[id];
    if (!d) return;
    let i = Math.floor(Math.random() * d.v.length);
    if (d.v.length > 1 && i === ultima.get(id)) i = (i + 1) % d.v.length;
    ultima.set(id, i);
    const quando = this.c.currentTime + (o.em ?? 0), q = abre(this.c, id, i);
    if ("b" in q) this.solta(q, quando, o, pan, perto);
    else void q.then((a) => a && this.c.currentTime - quando < 0.14 && this.solta(a, quando, o, pan, perto)); // chegou tarde demais: melhor calado que fora de hora
  }
  private solta(a: Aberta, t: number, o: Toque, pan: number, perto: number) {
    const c = this.c, s = c.createBufferSource(), g = c.createGain(), v = o.varia ?? 0.05;
    s.buffer = a.b;
    s.playbackRate.value = (o.tom ?? 1) * (1 + (Math.random() * 2 - 1) * v);
    g.gain.value = (o.vol ?? 1) * perto * (0.9 + Math.random() * 0.2);
    let fim: AudioNode = g;
    if (pan) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p), (fim = p); }
    s.connect(g), fim.connect(this.seco);
    // de longe chega menos agudo e, em proporção, mais eco
    const w = c.createGain();
    w.gain.value = Math.min(1, 0.6 + 0.5 * (1 - perto));
    fim.connect(w).connect(this.sala);
    s.start(Math.max(t, c.currentTime), a.ini);
    s.onended = () => { g.disconnect(), w.disconnect(), fim !== g && fim.disconnect(); };
  }
  // cama contínua (vento, rio...): a gravação já emenda nela mesma
  async cama(id: Som, para: AudioNode) {
    const a = await abre(this.c, id, 0);
    if (!a) return null;
    const s = this.c.createBufferSource(), f = 0.06;
    s.buffer = a.b, (s.loop = true), (s.loopStart = a.ini + f), (s.loopEnd = Math.max(a.ini + f + 0.5, a.b.duration - f));
    s.connect(para);
    s.start(0, a.ini + f + Math.random() * 3);
    return s;
  }
}

// ---------------------------------------------------------------- receitas
// "som@quando*volume^tom": tempos do gesto (a pancada cai em 0,2 s de perto, 0,16 s pra soltar flecha ou magia; ver VISUAL.md, seção 12).
// Regra: a pancada é seca. Nada de ar assobiando antes dela; vento de arma só quando erra. Grito e corrida, só se o golpe é isso.
export function le(receita: string): [Som, Toque][] {
  return receita.split(" ").map((q) => {
    const m = /^([a-z-]+)(?:@([\d.]+))?(?:\*([\d.]+))?(?:\^([\d.]+))?$/.exec(q);
    if (!m) throw new Error("receita de som: " + q);
    return [m[1], { em: +(m[2] ?? 0), vol: +(m[3] ?? 1), tom: +(m[4] ?? 1) }];
  });
}
const RECEITAS: Record<string, string> = {
  // golpe automático: de perto não faz som nenhum ao armar; quem soa é a pancada no alvo (ou o ar, se errar). De longe, o disparo
  "auto-bow": "arco@.15*.7",
  "auto-crossbow": "besta@.15*.8",
  "auto-handbows": "besta@.13*.7^1.18",
  "auto-staff": "magia-leve@.14*.6^.9",
  "auto-wand": "magia-leve@.12*.55^1.02",
  "auto-lute": "al-leve@.15*.7",
  "auto-flute": "fl-leve@.14*.7",
  // ---- Bardo: só instrumento. al- é alaúde; de flauta na mão, a mesma frase sai em fl- (audio.ts)
  // área: o ataque do 4 e o enfraquecimento do 12
  "meia-lua": "corte-forte@.22*.9 corte@.28*.5^.85",
  // leva 2
  // ---- leva 3
  "chao-espadas": "lamina-canta@.12*.5 metal@.24*.7 metal@.34*.6^1.1 metal@.44*.5^.9 chao@.36*.6",
  "salto-cortante": "passo-corre@.02*.5 corte-forte@.38 chao@.4*.8 racha@.42*.5",
  "lamina-cravada": "metal@.33*.8^.8 chao@.34 racha@.36*.8 grito-h@.62*.4",
  "tres-abalos": "chao@.3*.6^1.1 pancada-forte@.3*.5",
  "tres-abalos~": "chao@.01 racha@.02*.8 pancada-forte@.01*.7^.85",
  furacao: "passo-corre*.5 corte-forte@.1*.7^.9 grito-h@.1*.4",
  "furacao~": "corte-forte@.02*.5^.85 corte@.12*.3^.9",
  raizes: "racha@.4*.7^.8 estalo-osso@.46*.5^.7 estalo-osso@.54*.4^.8 chao@.5*.5",
  "martelo-luz": "sagrado@.06*.4^1.2 pancada-forte@.55 escudo@.55*.8^.7 chao@.56*.8",
  "martelo-orbital": "sagrado@.2*.6 lamina-canta@.28*.6^.8",
  "martelo-orbital~": "escudo@.03*.4^1.1 sagrado@.03*.2^1.3",
  "lume-chao": "cura@.24*.7 coro@.3*.5",
  ricochete: "besta@.14*.6^1.1 metal@.24*.5^1.3 metal@.34*.45^1.45 metal@.44*.4^1.6",
  barragem: "besta@.08*.4",
  "barragem~": "besta@.01*.4^1.1 besta@.1*.34^1.2 besta@.2*.34^1.05",
  praga: "corte-forte@.16*.8^1.05 gosma@.24*.9 veneno@.28*.7^.85 vapor@.34*.45",
  "praga~": "gosma*.4^1.3 veneno*.25^1.2",
  mirado: "arco@.02*1.2^.82 flecha-passa@.1*.8 lamina-canta@.12*.25^1.4",
  lobo: "assobio@.14*.8^1.1 cao-rosna@.55*.5 passo-corre@.6*.4",
  "lobo~": "cao-rosna*.3^1.1 mordida@.24*.55",
  uivo: "lobo-uivo@.1*1.1",
  bote: "cao-rosna*.8^.9 mordida@.36*.9^.85 pancada@.38*.7",
  matilha: "lobo-uivo@.05*.8^1.12 lobo-uivo@.3*.6^.9 passo-corre@.3*.5",
  "matilha~": "mordida@.22*.6^.95 cao-rosna@.05*.35^.95 corte@.28*.3",
  falcao: "passo-corre@.1*.3^1.5 corte@.4*.2^1.7",
  "falcao~": "passo-corre@.01*.35^1.4 corte@.26*.5^1.3 estalo-osso@.28*.3",
  "onda-gelo": "magia@.12*.5^.9 gelo@.2*.8 gelo@.32*.5^1.2",
  "redemoinho-fogo": "fogo-sopra@.12*.8 fogo-sopra@.6*.6^.85 fogo-sopra@1.1*.5^.8",
  "dreno-arcano": "magia@.2*.6^.8 magia-leve@.3*.5^1.2",
  "dreno-arcano~": "magia-leve@.04*.4^1.4",
  "anel-sol": "sagrado@.3*.9 coro@.34*.7 cura@.4*.5",
  "sino-vigilia": "sagrado@.2*.6 coro@.24*.3",
  "sino-vigilia~": "sagrado@.01*.5^1.1 cura@.1*.3",
  "cruz-fogo": "fogo-sopra@.24*.6 sagrado@.24*.8 coro@.3*.4",
  "onda-som": "fl-leve@.14*.6 magia-leve@.2*.4^.8",
  chacoalhada: "pancada@.2*.6^1.3 pancada@.32*.6^1.4 pancada@.44*.6^1.3 pancada@.56*.6^1.4 pancada@.68*.6^1.3 pancada-forte@.8*.7",
  ninar: "fl-leve@.28*.5^.8 coro@.5*.3^1.1",
  estrepes: "metal@.16*.35^1.6 metal@.22*.3^1.8 metal@.28*.3^1.7 metal@.34*.25^1.9",
  "bomba-veneno": "quebra@.28*.5^1.3 magia-leve@.3*.3^.6 fogo-sopra@.34*.25^.7",
  "passo-sombras": "passo-corre@.02*.4^1.3 corte@.12*.6^1.2 corte@.22*.6^1.3 corte-forte@.32*.7^1.1",
  "fura-couraca": "metal@.17*.7^1.2 corte@.2*.7^.9 estalo-osso@.36*.35",
  "laminas-inquietas": "lamina-canta@.12*.7^1.1 corte@.28*.4^1.4",
  "laminas-inquietas~": "corte@.02*.6^1.3 corte@.09*.5^1.4 metal@.14*.4^1.3",
  "peso-ferro": "corte-forte@.17*.9^.8 malho@.21*.9 chao@.22*.6^.85",
  "golpe-armado": "grito-h@.04*.5^.9 corte-forte@.16^.72 malho@.2 racha@.24*.5",
  "arma-golpe": "pega-ferro*.6^.8 esforco-h@.1*.4",
  "estouro-furia": "rugido@.2*.8^1.1 chao@.32*.9 fogo-sopra@.32*.6",
  "nao-acabou": "pancada@.2*.6 pancada@.4*.7^.9 grito-h@.6*.5",
  "selo-luz": "sagrado@.18*.7^1.15 sino@.22*.35^1.3",
  "selo-luz~": "sagrado*.9^.85 sino*.5",
  "luz-purificada": "corte@.17*.8^1.05 sagrado@.2*.8 vidro@.24*.3^1.3",
  "flecha-cravada": "arco-puxa@.05*.5 arco@.19 madeira@.42*.5^1.2",
  "flecha-cravada~": "madeira*.7^.8 pancada-forte@.02*.8 fogo-sopra@.04*.35",
  "passo-caca": "passo-folhas@.1*.8 sopro@.28*.6^1.2 passo-corre@.32*.5",
  "contagio": "magia-leve@.12*.7 magia@.24*.7^1.1",
  "contagio~": "magia-leve*.35^1.3",
  "prisma": "vidro@.14*.6^1.2 magia-leve@.28*.7^1.35",
  "prisma~": "vidro-quebra*.45^1.3",
  "ferida-luz": "corte@.16*.4^1.2 sagrado@.2*.7^1.05 cura@.34*.3",
  "luz-severa": "sino-grande@.36*.6^1.1 sagrado@.4*.7^.8 fogo-arde@.44*.3",
  "acorde-final": "al-acorde@.32^.75 tambor@.32*.9 pancada-forte@.34*.4",
  "coro-povo": "coro@.12*.6 coro@.4*.6^1.12 al-acorde@.66*.7",
  "queda-luz": "chao@.36*.7 sagrado@.36*.7^.95",
  pisao: "chao@.36 racha@.38*.6",
  "queda-luz~": "sagrado*.32^1.1",
  "pisao~": "racha*.4^.85 pedrinha@.04*.4",
  "danca-laminas~": "corte*.45^1.25 corte@.09*.35^1.35",
  "badalada~": "sino*.85^.72",
  "todos-juntos~": "tambor*.45 al-acorde@.02*.4^1.1",
  "danca-laminas": "corte@.14*.6^1.15 corte@.22*.6^1.25 corte@.3*.7^1.1",
  "tiro-leque": "arco@.17*.9^.94 flecha-passa@.2*.6^1.1 flecha-passa@.24*.5^.95",
  badalada: "sino@.36^.72 coro@.4*.35^.9",
  "todos-juntos": "al-acorde@.36 tambor@.36*.4",
  "abrir-guarda": "metal@.14*.6^1.05 metal@.34*.8^.95 escudo@.54*.4",
  "peso-lei": "respira@.16*.4 sagrado@.5*.5^.75 chao@.52*.3",
  "rede-cipo": "passo-terra@.22*.9 passo-folhas@.42*.9 armadilha@.52*.35^.8",
  "peso-ar": "magia-grave@.3*.7^.85 chao@.52*.35",
  "po-vidro": "pano@.12*.6 sopro@.26*.7^1.3",
  quietude: "respira@.12*.6 coro@.3*.3^1.15",
  "olho-pesado": "al-leve@.16*.7^.8 al-leve@.46*.6^.9 al-leve@.76*.6^.75",
  nota: "al-nota@.15",
  acorde: "al-acorde@.17",
  desafino: "al-errado@.16",
  refrao: "al-refrao@.12",
  "passo-danca": "al-bis@.05*.7 pano@.08*.5 passo-pedra@.34*.5",
  bis: "al-bis@.1 al-acorde@.4*.5",
  pausa: "al-pausa@.08 respira@.3*.4",
  rufo: "tambor@.19 madeira@.19*.5 tambor@.35*.75^1.12 tambor@.51*.7^1.05",
  avancar: "al-avancar@.18 tambor@.52*.7",
  satira: "al-satira@.15",
  solo: "al-solo@.16",
  ciranda: "al-ciranda@.1",
  "ciranda!": "pisada*.6 pano*.5 harpa*.35^1.3",
  marcha: "al-marcha@.19 tambor@.19*.45 tambor@.75*.45",
  "hino-lamina": "al-lamina@.23 lamina-canta@.88*.4",
  "hino-tempestade": "al-tempestade@.19 trovao@1.04*.45",
  "cantiga-eco": "al-eco@.19",
  "cantiga~": "al-leve*.45^1.5",
  "auto-scythe": "magia-leve@.13*.6^.82",
  "auto-scepter": "sagrado@.14*.42^1.08",
  "auto-banner": "sagrado@.14*.4^.9",
  "auto-crozier": "sagrado@.14*.4",
  "auto-bell": "sino@.13*.45^1.12",

  // ---- Guerreiro
  brutal: "corte-forte@.2 chao@.2*.6",
  giro: "corte@.2*.8 corte@.36*.8^.95",
  "giro~": "corte*.55^.92 ar-pesado@.06*.35^1.2",
  rasteira: "corte@.2 passo-terra@.24^.7",
  quebra: "metal@.2 quebra@.22*.6",
  investida: "passo-corre*.7 escudo@.2*.7^1.1 pancada-forte@.2",
  grito: "grito-h@.24",
  triplo: "corte@.2*.8 corte@.4*.9^.95 corte-forte@.6",
  fio: "afia@.22 lamina-canta@.55*.4",
  linha: "corte-forte@.18 racha@.2*.7",
  ombro: "pancada-forte@.2 veste-ferro@.21*.7",
  pele: "chao@.26*.5 veste-ferro@.3",
  abalo: "chao@.32 racha@.34*.9",
  // ---- Paladino
  sagrado: "corte-forte@.2*.8 sagrado@.2*.6",
  consagrar: "escudo@.24*.6 sagrado@.26 coro@.26*.5",
  pancada: "escudo@.2 pancada-forte@.2*.8",
  arremesso: "escudo@.42*.9",
  cura: "cura@.1",
  escudo: "escudo@.27*.5^.85 sagrado@.27*.7",
  julgamento: "pancada-forte@.2 sino@.2*.7 coro@.24*.5",
  fulgor: "fogo-sopra@.17*.8 sagrado@.32*.5",
  aurora: "corte@.2*.8 harpa@.16*.6",
  graca: "corte@.2*.9 cura@.3*.6",
  bencao: "sino@.3*.8^.9 coro@.34*.6",
  clarao: "sino@.2*.8 sagrado@.2",
  // ---- Caçadora
  certeiro: "arco@.15^.9 flecha-passa@.2*.5",
  chuva: "arco@.2*.9 arco@.26*.6^.94 flecha-passa@.52*.7^.9",
  perna: "arco@.15*.9",
  perfurante: "arco@.16^.8 flecha-passa@.2*.8^.85",
  recuo: "couro@.05 passo-terra@.36*1.6",
  "recuo-leque": "couro@.05 arco@.2*1.1^.9 flecha-passa@.23*.7^1.1 flecha-passa@.27*.6^.95 passo-terra@.37*1.5",
  marca: "aviso@.55*.4",
  trio: "arco@.16*.8 arco@.36*.8^1.03 arco@.56*.9^.96",
  aguia: "aguia@.18",
  explosiva: "arco@.16 fogo-sopra@.18*.35",
  "explosiva!": "explosao",
  veneno: "arco@.16*.9 veneno@.36*.7",
  espinhos: "armadilha@.45",
  sumico: "sopro@.05 passo-folhas@.2",
  // ---- Bárbaro
  machadada: "corte-forte@.2^.85 chao@.2*.8 esforco-h@.2*.5^.85",
  ceifada: "corte-forte@.18*.9^.92 corte@.26*.8^.85",
  berro: "grito-h@.16^.82",
  "machado-voa": "ar-pesado@.17*.6 ar-pesado@.45*.5^.92",
  salto: "esforco-h@.05*.8^.85 passo-terra@.07*1.6",
  "salto!": "chao racha@.02",
  furia: "pancada@.22*.7^.8 pancada@.42*.7^.8 grito-h@.56^.8",
  dilacerar: "corte-forte@.2^.9 corte@.28*.8^.9",
  "sede-guerra": "tambor@.3*.7 tambor@.44*.5 esforco-h@.52*.7^.8",
  frenesi: "corte@.2^.9 corte@.4*1^.86 corte-forte@.6*.9^.9 corte-forte@.8^.85",
  "totem-brasa": "madeira@.21^.7 fogo-sopra@.24*.8 tambor@.5*.6 tambor@.66*.6",
  "pele-urso": "urso@.2^.9 chao@.6*.5",
  rugido: "rugido@.19",
  // ---- a mecânica de cada classe (golpes-mecanica.ts): quando enche, e quando age
  "mec-cheia-guerreiro": "fogo-sopra*.5^1.2 lamina-canta@.08*.6",
  "mec-cheia-cacador": "arco-puxa*.8",
  "mec-cheia-clerigo": "coro@.05*.5",
  "mec-impeto": "chao@.24^.85 fogo-sopra@.26*.7 tronco@.27*.5",
  "mec-juramento": "sagrado*.8 pega-ferro@.02*.4",
  "mec-mira": "flecha-passa@.2*.8 flechada@.24*.4^.85",
  "mec-postura": "lamina@.02*.45^.8 pano*.6 chao@.1*.3",
  "mec-graca": "sagrado*.8^.9 harpa@.06*.6 coro@.1*.4",
  "mec-bencao": "fogo-sopra@.05*.4 sagrado@.2*.7^1.06",
  "mec-vapor": "vapor*.9 fogo-arde@.02*.5^1.4",
  "mec-estouro": "explosao*.8^1.25 raio@.03*.5^1.2",
  "mec-conducao": "raio*.7 gelo@.05*.6",
  "mec-ruptura": "magia-grave*.8 vidro-quebra@.1*.35^.9",
  // ---- Ladino: lâmina fina, pano e vidro. Tudo curto e baixo
  talho: "corte@.18*.8^1.18 corte@.38*.85^1.1",
  "sangue-por-sangue": "lamina@.04*.5^1.1 corte-forte@.17^1.02 corte@.25*.9^1.15 gosma@.34*.5^1.2 coracao@.62*.8",
  arremate: "lamina@.06*.5^1.2 corte-forte@.2^1.08 corte@.24*.7^1.2",
  "leque-facas": "pano@.05*.6 flecha-passa@.17*.8^1.2 flecha-passa@.2*.7^1.35 flecha-passa@.23*.7^1.1 lamina@.18*.4^1.4",
  areia: "passo-terra@.07*1.5^.8 sopro@.17*.8^1.2 pedrinha@.22*.7",
  "passo-costas": "sopro@.02*.9^1.25 pano@.05*.7^1.2 passo-terra@.13*.7^1.2",
  cortina: "couro@.04*.5 vidro-quebra@.2*.35^.8 vapor@.2*.8^.9 sopro@.24*.8^.8 pano@.34*.5",
  "corpo-mole": "pano@.1*.8 pano@.34*.7^1.1 couro@.55*.5",
  gancho: "ar-pesado@.08*.5^1.3 corda@.12*.9 corrente@.2*.5^1.2 couro@.3*.7",
  "por-um-triz": "lamina@.14*.5^1.3 lamina@.32*.5^1.45 pega-ferro@.54*.6^1.2",
  // ================ nível 50. Com ~ no fim: cada vez que a habilidade faz efeito de novo
  "golpe-misericordia": "esforco-h@.05*.5 ar-pesado@.13^.8 corte-forte@.2^.75 chao@.22*.8",
  redemoinho: "esforco-h@.05*.4 ar-pesado@.1*.7",
  "redemoinho~": "ar-pesado*.55^1.05 corte@.08*.5^.9",
  sede: "afia@.16*.6^.9 coracao@.5*.8 lamina-canta@.58*.4^.8",
  chamado: "grito-h@.26^.85 tambor@.28*.8^.8 pancada@.62*.6",
  muralha: "metal-cai@.22*.7^.7 pedra@.24*.8^.8 chao@.24*.5",
  veredito: "sagrado@.08*.5^.85 corte-forte@.2^.85 coro@.2*.5^.8 pancada-forte@.21*.6",
  fervor: "pega-ferro@.16*.6 pega-ferro@.33*.7^1.05 pega-ferro@.47*.8^1.1 sagrado@.6*.5^.9",
  brasa: "afia@.12*.4^.7 fogo-sopra@.22*.8^.85 fogo-arde@.36*.6",
  "brasa~": "fogo-sopra*.35^.8",
  "muralha-fe": "escudo@.21^.8 coro@.24*.5^.85 sagrado@.3*.4^.8",
  "bencao-coragem": "lamina-canta@.2*.4^.8 trompa@.5*.5^.9 coro@.5*.4",
  abate: "arco-puxa@.02^.85 arco@.16^.8 flecha-passa@.18*.8 flechada@.3^.85",
  rajada: "arco-puxa@.02*.6",
  vento: "sopro@.08*.8 pano@.12*.6 ar@.28*.6^.8 sopro@.36*.5^1.2",
  nevoa: "couro@.08*.4 sopro@.32*.9^.7 vapor@.36*.6^.8",
  peconha: "vidro@.14*.35 bolha@.26*.6 veneno@.5*.6",
  "peconha~": "gosma*.4^1.2",
  decapitar: "esforco-h@.06*.6 ar-pesado@.14^.75 corte-forte@.2^.8 osso@.21*.6",
  "sangue-ferve": "coracao@.1*.8 coracao@.34*.9 rugido@.56*.8^.9 vapor@.58*.4",
  "dois-gumes": "afia@.16*.7^.8 corte@.36*.4 respira@.4*.5^.8 lamina-canta@.52*.4^.75",
  "totem-pedra": "esforco-h@.06*.5 pedra@.21^.6 chao@.22*.9 pedrinha@.3*.7",
  "totem-pedra~": "chao*.7^.8 pedra*.5^.7",
  espiritos: "sopro@.1*.6^.6 madeira@.34*.5^.8 vulto@.4*.6 tambor@.52*.5^.7",
  "espiritos~": "vulto*.45^1.1 madeira@.2*.5^1.1",
  cinzas: "magia-grave@.08*.5 fogo-sopra@.38^.8 fogo-arde@.44*.7^.8",
  "tempestade-raios": "trovao@.42*.7^.8 raio@.5*.5 raio@1.2*.5^.9 raio@2.1*.5^1.05 trovao@2.6*.5^.9 raio@3.3*.5 raio@4.2*.5^.92 trovao@5*.45^.85",
  "brasa-viva": "pavio@.12*.6 fogo-sopra@.38*.7 fogo-arde@.5*.6",
  "linha-frente": "metal@.16*.6^.9 pancada-forte@.6*.6^.8 couro@.62*.5",
  "pao-repartido": "couro@.12*.5 sino@.56*.6^.9 coro@.6*.4^.9",
  faro: "couro@.1*.6 pisada@.2*.5 respira@.42*.7^.8",
  batuque: "tambor@.18*.8^.8 tambor@.46*.8^.8 tambor@.74^.7",
  "runa-partilhada": "magia-leve@.14*.5^.9 magia-leve@.34*.5^1.1 magia-grave@.58*.5",
  "prece-manha": "respira@.1*.5 coro@.5*.5^.9 sino@.62*.5^1.1",
  "cantiga-estrada": "al-leve@.14*.8 al-leve@.4*.7^1.12 al-leve@.66*.8^.9",
  sinal: "pano@.1*.6 estalo-osso@.3*.3^1.5 estalo-osso@.46*.3^1.7",
  clareza: "goteira@.16*.6 goteira@.32*.6^.9 magia-leve@.5*.4^.8 respira@.58*.4",
  eco: "magia-leve@.08*.4^.8 magia-leve@.28*.3^.7",
  "eco~": "magia-grave@.4*.4",
  "ultima-palavra": "respira@.05*.4 sagrado@.34*.6^.7 pancada-forte@.38*.6^.8 coro@.36*.4^.7",
  "chuva-mansa": "agua-jorra@.4*.35^1.2 goteira@.6*.5 goteira@1.1*.4^1.1 goteira@1.8*.4 goteira@2.6*.4^.95 cura@.5*.35^.8",
  "mao-estendida": "sopro@.02*.7 cura@.1*.4^.85 pano@.14*.5",
  "sol-a-pino": "sagrado@.12*.4^.8 coro@.38*.45^.85",
  "sol-a-pino~": "sagrado*.8^.75 fogo-sopra@.04*.6 pancada-forte@.05*.4",
  confissao: "respira@.04*.5^.8 magia-grave@.3*.4^.9 sagrado@.34*.4^.7",
  "ultima-nota": "al-acorde@.17^.7 pancada-forte@.36*.6^.8",
  "hino-muralha": "al-marcha@.2^.8 tambor@.24*.5^.7 tambor@.54*.5^.7 tambor@.84*.6^.7",
  compasso: "madeira@.12*.5^1.3 madeira@.26*.5^1.3 madeira@.4*.5^1.3 al-leve@.54*.8",
  "compasso~": "madeira*.5^1.5",
  "corda-solta": "corda@.16*.8^1.2 al-leve@.2*.6^1.2",
  "corda-solta~": "al-leve*.4^1.4",
  "historia-pescador": "al-satira@.1*.7 agua-jorra@.2*.3^1.2 pano@.5*.5",
  misericordia: "lamina@.04*.4^1.1 corte@.19^1.25 lamina-canta@.22*.35^1.2",
  "mare-verde": "bolha@.2*.7^.8 veneno@.28*.6 onda@.26*.3^1.2",
  "mare-verde~": "gosma*.6 bolha@.1*.5",
  "dose-certa": "goteira@.12*.7^1.2 vidro@.2*.3 lamina@.36*.4^1.2",
  "dose-certa~": "goteira*.6^1.4",
  "sombra-dupla": "lamina@.12*.5 vulto@.36*.7 pano@.42*.6",
  "sombra-dupla~": "corte*.35^1.35",
  "ponto-vital": "lamina-canta@.12*.35^1.1 respira@.2*.4 lamina@.48*.5^1.2",
  "ponto-vital~": "coracao*.8 lamina*.5^1.3",
  triz: "ar@.0*.9^1.3 lamina-canta*.6^1.2 pano@.05*.6",
  rasgo: "corte@.18*.7^.9 corte-forte@.27*.9^1.05 pano@.3*.5^.8",
  "lamina-verde": "afia@.2*.7^1.2 bolha@.5*.6 gosma@.56*.4^1.3",
  "frasco-verde": "vidro@.1*.35 ar@.18*.6 vidro-quebra@.42*.8 vapor@.46*.8 veneno@.5*.6",
  colheita: "corte-forte@.19*.9^.95 gosma@.3*.8 vapor@.34*.4^1.3 lamina-canta@.42*.4",
  punhalada: "couro@.05*.4 corte-forte@.2^1.15 lamina@.2*.5^1.1",
  "sangue-frio": "respira@.14*.7 lamina-canta@.58*.6^1.15",
  adaga: "couro@.04*.4^1.2 flecha-passa@.18*.9^1.45 lamina@.17*.35^1.5 couro@.44*.35",
  "hora-certa": "respira@.12*.5^1.1 lamina-canta@.5*.5^.9 coracao@.5*.6",
  // ---- Clérigo: sino, harpa, coro e água. Nada de fogo
  centelha: "sagrado@.16*.7^1.08",
  alento: "respira@.26*.7 cura@.5*.8",
  "agua-benta": "vidro@.12*.35 pano@.3*.4",
  "agua-benta!": "vidro-quebra*.7 agua-jorra@.03*.7 cura@.2*.5",
  "peso-culpa": "sino-grande@.18*.4^.92 pedra@.52*.7^.8",
  veu: "pano@.14*.8 harpa@.3*.5^.9",
  afastar: "malho@.19*.6 sagrado@.2*.8",
  reviver: "sino-grande*.6^.9 coro@.3 harpa@.9*.7 asas@1.1*.7",
  lavar: "agua-jorra@.08*.8^1.2 passo-agua@.36*.8",
  poco: "chao@.18*.35 agua-jorra@.24*.7^.85 coro@.4*.5",
  vela: "pavio@.18*.8 harpa@.6*.6",
  clamor: "coro@.36 cura@.6*.5^.9",
  anjo: "coro@.18*.6 asas@.6*.8",
  "anjo!": "asas coro@.05*.8 cura@.15",
  "raio-sol": "sagrado@.17 fogo-sopra@.18*.4^.85",
  zelo: "sino@.58*.8 coro@.62*.5",
  colunas: "coro@.1*.7^.94",
  "colunas!": "pancada-forte explosao*.45 sagrado@.04 sino-grande@.06*.4^.9",
  expiacao: "pancada@.22*.5 pancada@.44*.6 sagrado@.64*.6^.85",
  // ---- Mago
  dardo: "magia-leve@.14*.8^1.05",
  nova: "gelo@.32^.85 gelo-lasca@.36*.7^.85 sopro@.3*.5",
  raios: "raio@.1*.8 trovao@.2*.45",
  estaca: "gelo@.38 gelo-lasca@.42*.5",
  "passo-arcano": "magia-leve*.8",
  "escudo-magico": "magia@.1*.8",
  bola: "fogo-sopra@.13",
  "bola!": "explosao fogo-arde@.1*.6",
  foco: "magia@.1*.7^.85",
  meteoro: "magia-grave@.1*.7 fogo-sopra@.55*.8^.75",
  "meteoro!": "explosao^.75 racha@.05 fogo-arde@.2*.7",
  orbe: "magia-grave*.8",
  familiar: "magia-leve@.12*.8 magia@.4*.4",
  prisao: "magia@.02*.6 corrente@.12",
  "prisao!": "corrente escudo@.1*.6^.8",
  // ---- nível 30 e 40
  provocar: "grito-h@.24*.8^1.05 escudo@.63*.6",
  folego: "veste-ferro@.16*.7 respira@.2 esforco-h@.84*.5",
  sangria: "corte-forte@.2 gosma@.3*.5",
  contra: "lamina@.27",
  revide: "lamina*.6 corte-forte@.16",
  avanco: "passo-corre*.9 escudo@.2 pancada-forte@.2",
  "palavra-dura": "respira@.12*.5 grito-h@.32*.7^.9 sagrado@.54*.6^.9 escudo@.36*.4",
  voto: "sino@.58*.8 coro@.6*.7",
  "lanca-luz": "sagrado@.16 corte@.2*.7",
  manto: "sagrado@.38 coro@.4*.6",
  assobio: "assobio@.22",
  ervas: "passo-folhas@.14 passo-folhas@.4*.8 cura@.7*.5",
  "folego-arq": "arco-puxa@.06 respira@.1*.7",
  rede: "pano@.05 sopro@.1*.4",
  "rede!": "couro corda@.05 pancada@.02*.7",
  "chamar-briga": "grito-h@.24^.85 pancada@.7*.7^.85",
  teimosia: "chao@.24*.6 chao@.46*.9 esforco-h@.44^.75",
  "teimosia!": "chao grito-h@.05^.75 tambor@.3*.8 tambor@.6*.8",
  arranque: "esforco-h*.8^.85 passo-corre pancada-forte@.35 racha@.36*.7",
  "totem-guerra": "madeira@.21^.65 tambor@.4 tambor@.54*.8 tambor@.74 tambor@.88*.8",
  "contra-magia": "vidro-quebra@.1*.8 magia-grave@.12*.6",
  "fonte-mana": "agua-jorra@.2 bolha@.7*.7 bolha@1.6*.6 harpa@.5*.4",
  "nova~": "gelo-lasca*.7",
  geada: "sopro@.1*.8 gelo@.38*.9 gelo-lasca@.66",
  silencio: "magia-grave@.45^.8 armadilha@.6*.5",
  // ---- gerais
  socorros: "pano@.1 pano@.42*.8",
  conjura: "magia-leve*.45^.8",
  descansar: "couro@.05 respira@.2*.6",
  retorno: "coro*.7 harpa@.2*.6 sagrado@.6*.5",
  corrida: "passo-corre@.1 couro@.1*.6",
};
export const SONS: Record<string, [Som, Toque][]> = Object.fromEntries(Object.entries(RECEITAS).map(([k, r]) => [k, le(r)]));
