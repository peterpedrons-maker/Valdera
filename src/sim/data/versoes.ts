import { MONSTERS, type MonsterTpl } from "./monsters";

// VERSÕES (REGRAS.md, "Versões dos inimigos"): a espécie que aparece em muitos níveis tem duas ou três versões, cada uma com nome, cor, tamanho e um
// detalhe no corpo. Luta, saque, som e conquista continuam sendo os da espécie (`id`); o que muda é `ver`, e a missão conta só a versão do nível dela.
// Cada linha vale até aquele nível (o do meio do acampamento): [até, nome, cor por cima, detalhe, tamanho]
type Linha = [ate: number, nome: string, tint?: string, det?: string, k?: number];
export const VERSOES: Record<string, Linha[]> = {
  // ---- Vale
  "vespa-trigal": [[3.5, "Vespa do Trigal"], [99, "Vespa de Ferrão Longo", "#ffb27a", "ferrao", 1.1]],
  lobo: [[4.2, "Lobo Jovem", "#ffe8c8", , 0.86], [8.5, "Lobo Cinzento"], [99, "Lobo Alfa", "#8d8796", "crista", 1.12]],
  raposa: [[5, "Raposa Jovem", "#ffe6c4", , 0.86], [99, "Raposa Ladra", , "lenco"]],
  javali: [[7, "Javali Jovem", "#ffdcc0", , 0.86], [11.5, "Javali Selvagem"], [99, "Javali de Cerdas Negras", "#867c86", "crista", 1.1]],
  aranha: [[7, "Aranha Jovem", "#ffe2cc", , 0.84], [12, "Aranha das Fendas"], [99, "Aranha Peçonhenta", "#a9dc7c", "crista", 1.08]],
  espinheiro: [[7.7, "Espinheiro"], [99, "Espinheiro Florido", "#d4f0b0", "flores", 1.1]],
  urso: [[11.5, "Urso Pardo"], [99, "Urso Velho", "#a9a3a8", "flechas", 1.1]],
  // ---- Estrada e Morro
  "cao-selvagem": [[14.5, "Cão Selvagem"], [99, "Cão Raivoso", "#d08c78", "crista", 1.08]],
  mula: [[14.5, "Mula Endoidada"], [99, "Mula Coiceira", "#a08c80", "coleira", 1.08]],
  "gaviao-estrada": [[15.5, "Gavião da Estrada"], [99, "Gavião Real", "#ffd890", "penacho", 1.1]],
  bandido: [[16, "Bandido"], [99, "Bandido Veterano", , "@"]],
  "besteiro-bandido": [[16, "Besteiro Bandido"], [99, "Besteiro Veterano", , "@"]],
  barrileiro: [[16, "Barrileiro da Quadrilha"], [99, "Barrileiro Incendiário", , "@"]],
  "batedor-bandido": [[17, "Batedor Bandido"], [99, "Batedor Veterano", , "@"]],
  texugo: [[20, "Texugo Bravo"], [99, "Texugo Prateado", "#dfe6f4", "crista", 1.12]],
  "ogro-filhote": [[18.7, "Filhote de Ogro"], [99, "Ogro Jovem", "#e8d0a8", "ombreira", 1.12]],
  "rocha-rolante": [[21, "Rocha Rolante"], [99, "Rocha de Cristal", "#c8d4f0", "cristais", 1.08]],
  ogro: [[19.5, "Ogro"], [22.5, "Ogro Brutamontes", "#e8c8a0", "ombreira", 1.06], [99, "Ogro Veterano", "#a8a090", "couraca", 1.12]],
  "ogro-atirador": [[22, "Ogro Atirador"], [99, "Ogro Bombardeiro", "#d8a088", "ombreira", 1.08]],
  corvo: [[21.5, "Corvo Gigante"], [99, "Corvo Agourento", "#a688c8", "penacho", 1.08]],
  // ---- Baixada e Breu
  espantalho: [[26, "Espantalho Vivo"], [99, "Espantalho Maldito", "#a4c084", "flechas", 1.08]],
  "cao-morto": [[23.5, "Cão de Curral Morto"], [99, "Cão Morto Voraz", "#a8c8a0", "crista", 1.1]],
  "aldeao-corrompido": [[25, "Aldeão Corrompido"], [99, "Aldeão Tomado", , "@"]],
  "coveiro-corrompido": [[25, "Coveiro Corrompido"], [99, "Coveiro Maldito", , "@"]],
  "lobo-negro": [[27.5, "Lobo Negro"], [99, "Lobo Negro Alfa", "#a87888", "crista", 1.12]],
  cogumelo: [[27, "Cogumelo Andante"], [99, "Cogumelo Venenoso", "#a8e078", "flores", 1.12]],
  "morcego-tronco": [[26.5, "Morcego de Tronco"], [99, "Morcego Sanguinário", "#e88880", "penacho", 1.1]],
  jacente: [[30, "Jacente"], [99, "Jacente de Bronze", , "@"]],
  "lenhador-perdido": [[27.7, "Lenhador Perdido"], [99, "Lenhador Enlouquecido", , "@"]],
  "aranha-gigante": [[30, "Aranha Gigante"], [99, "Aranha Escarlate", "#f09078", "crista", 1.1]],
  // ---- Brejo
  sanguessuga: [[31, "Sanguessuga"], [99, "Sanguessuga Inchada", "#f08078", , 1.18]],
  mosquito: [[30, "Mosquito Gigante"], [99, "Mosquito Sanguinário", "#f09080", "ferrao", 1.1]],
  "catador-brejo": [[30.8, "Catador do Brejo"], [99, "Catador Armado", , "@"]],
  "viuva-cinza": [[31.2, "Viúva-Cinza"], [99, "Viúva-Cinza Matriarca", "#c890a8", "crista", 1.14]],
  "urso-negro": [[31, "Urso Negro"], [99, "Urso Negro Velho", "#b0a8b0", "flechas", 1.08]],
  "sapo-boi": [[31, "Sapo-Boi"], [99, "Sapo-Boi Dourado", "#ffd470", "musgo", 1.12]],
  "lagarto-brejo": [[31.7, "Lagarto do Brejo"], [99, "Lagarto de Crista", "#e0a070", "crista", 1.1]],
  // ---- Altamonte
  desertor: [[33.5, "Desertor"], [99, "Desertor Veterano", , "@"]],
  "cavaleiro-desertor": [[33.5, "Cavaleiro Desertor"], [99, "Cavaleiro Desertor de Elite", , "@"]],
  "arqueiro-desertor": [[35.5, "Arqueiro Desertor"], [99, "Arqueiro Desertor de Elite", , "@"]],
  mastim: [[34, "Mastim de Guerra"], [99, "Mastim Negro", "#6c6678", "crista", 1.08]],
  "falcao-caca": [[34.5, "Falcão de Caça"], [99, "Falcão de Guerra", "#d8a080", "penacho", 1.1]],
  touro: [[34.5, "Touro Bravo"], [99, "Touro de Guerra", "#a07870", "coleira", 1.1]],
  // ---- Floresta Funda
  "tronco-vivo": [[32, "Tronco Vivo"], [37.2, "Tronco Musgoso", "#b8e098", "musgo", 1.05], [99, "Tronco Ancião", "#a89890", "cogumelos", 1.12]],
  galhudo: [[34.5, "Galhudo"], [99, "Galhudo Ancião", "#b0a8a0", "musgo", 1.1]],
  "lodo-musgo": [[34.5, "Lodo de Musgo"], [99, "Lodo Espinhento", "#c8a878", "crista", 1.1]],
  "vigia-pedra": [[36, "Vigia de Pedra"], [99, "Vigia Musgoso", "#b0d0a0", "musgo", 1.08]],
  "sombra-mato": [[36, "Sombra do Mato"], [99, "Sombra Profunda", "#9078c0", "crista", 1.1]],
  "troll-raiz": [[36.5, "Troll da Raiz"], [99, "Troll Ancião", "#a8a090", "cogumelos", 1.08]],
  // ---- Salinas
  "diabrete-seco": [[39, "Diabrete Seco"], [99, "Diabrete de Sal", "#f0e0e8", "cristais", 1.1]],
  encrostado: [[39, "Encrostado"], [99, "Encrostado Antigo", "#b0a8c0", "cristais", 1.08]],
  "ferrao-sal": [[39, "Ferrão de Sal"], [99, "Ferrão Cristalino", "#a8d0f0", "cristais", 1.08]],
  "viuva-cais": [[41, "Viúva do Cais"], [99, "Viúva do Naufrágio", "#8890b0", , 1.1]],
  "golem-sal": [[39, "Golem de Sal"], [99, "Golem de Sal Rosa", "#ffc4c8", "cristais", 1.08]],
  "olho-vidro": [[40, "Olho de Vidro"], [99, "Olho de Vidro Negro", "#8078a0", , 1.12]],
  // ---- Ferrovale
  goblin: [[41.5, "Goblin de Turno"], [99, "Goblin Couraçado", "#d0c8b0", "ombreira", 1.1]],
  toupeira: [[42, "Toupeira de Rocha"], [99, "Toupeira Couraçada", "#a8a0b0", "chapas", 1.1]],
  "goblin-estopim": [[44, "Goblin do Estopim"], [99, "Goblin Dinamitador", "#f0a080", "ombreira", 1.1]],
  carrinho: [[44, "Carrinho Desgovernado"], [99, "Carrinho Blindado", "#a8b0c0", "chapas", 1.1]],
  "morcego-cego": [[42.7, "Morcego Cego"], [99, "Morcego das Profundezas", "#8890c8", "penacho", 1.12]],
  "golem-ferro": [[43, "Golem de Ferro"], [99, "Golem de Aço", "#b8d8ff", "ombreira", 1.08]],
  lampiao: [[44, "Lampião Vivo"], [99, "Lampião Sombrio", "#8c8aa4", , 1.14]],
  "goblin-feitor": [[45, "Goblin Feitor"], [99, "Goblin Capataz", "#c0b0c8", "ombreira", 1.1]],
  // ---- Passo
  "goblin-neve": [[41, "Goblin da Neve"], [99, "Goblin da Nevasca", "#a8c8f0", "ombreira", 1.1]],
  "ogro-serra": [[43.5, "Ogro da Serra"], [99, "Ogro da Geada", "#a0c0e8", "ombreira", 1.1]],
  "gargula-passo": [[43.5, "Gárgula do Passo"], [99, "Gárgula Chifruda", "#a098a8", "chifres", 1.08]],
  "garra-branca": [[44.5, "Garra-Branca"], [99, "Garra-Branca Alfa", "#a8b0c8", "crista", 1.1]],
  "sineiro-gelo": [[44, "Sineiro de Gelo"], [99, "Sineiro da Nevasca", "#88a8f0", "cristais", 1.1]],
  "bloco-vivo": [[44, "Bloco Vivo"], [99, "Bloco Congelado", "#a0d0ff", "cristais", 1.1]],
  // ---- Garganta
  saqueador: [[43.2, "Saqueador"], [46, "Saqueador Experiente", , "@"], [99, "Saqueador de Elite", , "@"]],
  "lanceiro-saqueador": [[46.5, "Lanceiro Saqueador"], [99, "Lanceiro Saqueador de Elite", , "@"]],
  "atirador-funda": [[45.2, "Atirador de Funda"], [99, "Atirador de Funda de Elite", , "@"]],
  curandeira: [[47, "Curandeira Saqueadora"], [99, "Curandeira-Mor", , "@"]],
  "besta-carga": [[45.5, "Besta de Carga"], [99, "Besta de Guerra", "#b0a8b0", "chapas", 1.08]],
  "serpe-areia": [[44.2, "Serpe de Areia"], [46, "Serpe de Crista", "#f0b080", "crista", 1.05], [99, "Serpe Anciã", "#a08890", "chapas", 1.14]],
};
// que versão da espécie vive neste nível (0 pra quem só tem uma)
export const verDe = (id: string, nv: number): number => { const l = VERSOES[id]; return l ? Math.max(0, l.findIndex((v) => nv <= v[0])) : 0; };
const feitas = new Map<string, MonsterTpl>();
// o modelo da espécie com a versão por cima. É sempre o mesmo objeto: quem compara com ele (rede/foto.ts) não manda nada pela rede além do número
export function comVer(id: string, ver = 0): MonsterTpl {
  const b = MONSTERS[id], l = VERSOES[id]?.[ver];
  if (!b || !l) return b;
  const ch = id + ver, ja = feitas.get(ch);
  if (ja) return ja;
  const [, name, tint, det, k = 1] = l, t: MonsterTpl = { ...b, name, scale: b.scale * k, ...(tint && { tint }), ...(det && { det }), ver, vk: k };
  return feitas.set(ch, t), t;
}
// o dono mudou a espécie ou o nome de uma versão (modo admin): os modelos já prontos acompanham, sem trocar de objeto
export function refazVersoes(id: string) {
  (VERSOES[id] ?? []).forEach(([, name, tint, det, k = 1], ver) => { const t = feitas.get(id + ver), b = MONSTERS[id]; if (t && b) Object.assign(t, { ...b, name, scale: b.scale * k, ...(tint && { tint }), ...(det && { det }), ver, vk: k }); });
}
export const doNivel = (id: string, nv: number): MonsterTpl => comVer(id, verDe(id, nv));
export const meio = (z: { levels: [number, number] | number[] }): number => (z.levels[0] + z.levels[1]) / 2;
