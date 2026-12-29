import { MONSTERS, type MonsterTpl } from "../sim/data/monsters";

import { cedo, prepara, toca, type Lugar, type Material } from "./audio";
import { PESSOAS, isPessoa } from "./pessoas";

// A voz de cada monstro: uma família (lobo, urso, gente, pedra...) com cinco falas, afinada pelo tamanho do bicho.
// Corpo novo: acrescente o nome dele em FAMILIA; gente e morto de forma humana se resolvem sozinhos.
export type Fala = "alerta" | "ataque" | "dor" | "morte" | "manso";
// Cinco falas de cada família, nesta ordem: alerta, ataque, dor, morte, manso. "som*volume^tom"; "-" não fala.
const FALAS: Fala[] = ["alerta", "ataque", "dor", "morte", "manso"];
export const VOZ = {
  cao: "cao-rosna cao-late*.8 cao-dor cao-dor^.72 cao-rosna*.6^1.1",
  lobo: "cao-rosna^.9 cao-rosna*.9^1.15 cao-dor^.9 cao-dor^.68 lobo-uivo*.6",
  porco: "porco-grunhe porco-grunhe*.9^1.15 porco-guincha*.8 porco-guincha^.8 porco-grunhe*.6",
  urso: "urso urso*.8^1.15 urso-dor urso^.78 urso-dor*.5^.85",
  felino: "felino felino*.8^1.15 felino*.7^1.35 felino^.78 -",
  corvo: "corvo asa corvo*.7^1.2 corvo^.75 corvo*.6",
  ave: "ave asa ave*.7^1.2 ave^.78 ave*.5",
  ganso: "pato*1.2^.6 pato*1.1^.68 pato^.78 pato^.5 pato*.5^.66",
  morcego: "morcego morcego*.8^1.1 morcego*.7^1.2 morcego^.8 -",
  inseto: "inseto inseto*.9^1.15 casca*.5^1.2 casca^1.1 inseto*.5",
  aranha: "aranha aranha*.8^1.15 casca*.6^1.1 casca -",
  reptil: "cobra cobra*.8^1.15 cobra*.6^1.3 cobra^.75 -",
  sapo: "sapo sapo*.8^1.1 sapo*.7^1.25 sapo^.75 sapo*.6",
  cabra: "cabra pancada*.6 cabra*.8^1.15 cabra^.8 cabra*.6",
  cavalo: "cavalo cavalo-bufa cavalo-bufa*.8^1.1 cavalo^.82 cavalo-bufa*.6",
  boi: "boi cavalo-bufa*.9^.75 boi*.7^1.25 boi^.75 boi*.5",
  rato: "rato rato*.8^1.1 rato*.7^1.2 rato^.8 rato*.5",
  foca: "foca foca*.8^1.1 foca*.7^1.2 foca^.8 foca*.5",
  macaco: "macaco macaco*.8^1.1 macaco*.7^1.2 macaco^.8 macaco*.5",
  ogro: "ogro ogro-dor^.9 ogro-dor ogro^.78 ogro-dor*.5^.85",
  goblin: "goblin goblin*.8^1.08 goblin-dor goblin-dor^.82 goblin*.5^1.12",
  draco: "draco draco*.8^1.12 draco-dor draco-dor^.75 draco*.45^1.15",
  dragao: "dragao dragao*.8^1.12 dragao-dor dragao-dor^.7 respira*1.3^.6",
  demonio: "rugido^.85 fogo-sopra*.8^.8 rugido*.7^1.15 rugido^.6 fornalha*.4",
  lacraia: "casca*1.1^.8 inseto*.9^.7 casca*.8^1.1 casca*1.2^.6 inseto*.4^.8",
  homem: "homem-ataca homem-ataca*.8 homem-dor homem-morte -",
  mulher: "mulher-ataca mulher-ataca*.8 mulher-dor mulher-morte -",
  morto: "morto morto*.8^1.15 morto*.6^1.25 morto^.8 morto*.5^.95",
  osso: "ossos ossos*.8^1.1 osso*.6 ossos^.85 ossos*.4",
  vulto: "vulto vulto*.8^1.15 vulto*.6^1.3 vulto^.8 vulto*.5",
  pedra: "racha*.8 racha*.5^1.15 - racha^.8 pedrinha*.6",
  metal: "corrente corrente*.7^1.1 - metal-cai corrente*.4",
  planta: "range*.9 madeira*.7^.9 - madeira-quebra passo-folhas*.8",
  palha: "palha palha*.8^1.1 - palha^.8 palha*.4",
  gosma: "gosma-viva gosma-viva*.8^1.1 - gosma-viva^.8 gosma-viva*.4",
  peixe: "bolha*1.2^.75 gosma-viva*.9^1.1 gosma-viva*.7^1.25 agua-jorra*.7^.9 bolha*.5",
  serragem: "palha*1.1^1.1 sopro*.7^1.2 palha*.8^1.3 palha^.75 sopro*.35",
  lamina: "lamina-canta*.6 serra*.6^1.2 - ferro-cai^1.1 lamina-canta*.3^.8",
  caixao: "range*1.2^.75 madeira*.8^.7 madeira*.6^.85 madeira-quebra^.75 range*.6^.6",
  carretel: "madeira*.9^1.2 corda*.7^1.3 madeira*.6^1.4 madeira-quebra^1.1 range*.4^1.4",
  sono: "ronco*.9 respira*1.3^.85 ronco*.7^1.25 respira*1.2^.65 ronco*.5",
  farinha: "respira*1.2^.8 homem-ataca*.8^.85 homem-dor*.7^.85 morto*.8^.85 respira*.5^.75",
  mar: "gosma-viva casca*.6 casca*.5 casca^.85 gosma-viva*.4",
  gelo: "gelo-lasca gelo-lasca*.7^1.15 - gelo gelo-lasca*.3",
  fogo: "fogo-sopra*.8 fogo-sopra*.6^1.2 - fogo-sopra^.75 fogo-arde*.3",
  sal: "racha*.7^.9 pedra*.6^1.1 pedrinha*.9^.8 racha*1^.7 pedrinha*.6",
  velas: "lustre*.5 fogo-sopra*.6^1.3 vidro*.4^.9 lustre*.9^.8 vidro*.3^.8",
  cordame: "corda*1^.8 range*1.1^.7 madeira*.8^.7 madeira-quebra*1.2^.7 range*.6^.7",
  salobra: "gosma*.9^.8 bolha*1^.8 gosma*.7^1 gosma*1.1^.6 bolha*.6^.8",
  barro: "vidro-quebra*.8^0.52 vidro-quebra*.6^0.63 vidro-quebra*.5^0.77 vidro-quebra*1.3^0.49 range*.5^.7",
  caneco: "metal-cai*.6^1.5 metal-cai*.4^1.7 metal-cai*.5^1.3 metal-cai*.9^1.2 metal-cai*.2^1.6",
  farda: "homem-ataca*.8^.9 homem-ataca*.6^1.1 agua-jorra*.6^1.1 homem-morte*.8^.85 pano*.7^.8",
  seco: "respira*1.2 respira*1^1.2 morto*.6^1.2 respira*1.4^.75 respira*.7^.9",
  jorro: "agua-jorra*.8 bolha*.9 agua-jorra*.6^1.3 agua-jorra^.75 bolha*.5",
  portao: "portao*1.1 corrente*.9^.8 metal*.8^.7 portao*1.3^.65 corrente*.5^.7",
  traca: "asas^1.5 asas*.8^1.7 casca*.6^1.3 casca^1.1 asas*.4^1.5",
  cera: "lava^1.1 lava*.8^1.25 gosma*.6 lava^.85 lava*.3",
  irmao: "coro*.6^.75 coro*.45^.85 morto*.7^1.2 morto^.9 coro*.25^.7",
  cristal: "vidro^.8 vidro*.6 - vidro-quebra vidro*.3^.8",
};
export type Familia = keyof typeof VOZ;

// corpo → família e, se for fora do comum, afinação (menor que 1: mais grave)
const FAMILIA: Record<string, string> = {
  lobo: "lobo:1 lobo-negro:.92 lobo-branco:.95 lobo-montado:.88 lobo-alfa:.8 uivo:.72",
  cao: "cao-selvagem:1.05 raposa:1.4 mastim:.85 mastim-cela:.9 cao-morto:.88 cao-fuligem:.85 mastim-imperial:.75 lebreu:1.15 cadela-do-imperador:.7 perdigueiro:1.05",
  porco: "javali:1 texugo:1.5 javali-cinzas:.8 toupeira:1.6 tatu:1.7 barriguda:.55",
  urso: "urso:1 urso-negro:.95 urso-branco:.85",
  felino: "lince:1.2 pantera:.75 doninha:2 grifo-jovem:.9 grifo-serra:.6",
  corvo: "corvo:1 corvo-mina:1.1 urubu-cinza:.7 papagaio:1.5 cala-bico:.7",
  ave: "gaviao-estrada:1 falcao-caca:1.1 aguia-serra:.8 gaivota:1.1 aguia-gigante:.65 harpia:.8 gaivota-morta:.9 ave-fogo:.75 pinguim:.55",
  morcego: "morcego:1 morcego-tronco:.9 morcego-cego:.8",
  inseto: "vespa-trigal:1.2 mosquito:1.9 vespa-gigante:.8 besouro-brasa:.6 cupim-soldado:1.1",
  aranha: "aranha:1 aranha-gigante:.8 viuva-cinza:.9 aranha-papagaio:.8 aranha-mae:.6 aranhico:1.5 cordoeira:.75 rendeira:.5",
  sal: "copia-mineiro:1 saudade-sal:1.3 rascunho:.72 mestre-cinzel:.86 esteio:.5",
  velas: "arandela:1.3 lustre-mor:.7",
  cordame: "cabrestante:.85",
  salobra: "salmoura-viva:.8",
  barro: "guarda-barro:1 carregador-barro:.72 mae-jarras:.6",
  caneco: "canequinho:1",
  farda: "farda:.9",
  seco: "sedento:1.1 a-sede:.62",
  jorro: "agua-presa:1",
  portao: "rastrilho:.8",
  dragao: "serpe-areia:1.55 serpe-do-poco:1.1 dona-cinza:.9",
  demonio: "garra-branca:1.35 fornalho:1",
  lacraia: "lacraia-ferro:1.25 mil-rebites:.62",
  reptil: "salamandra-caldeira:.95 boca-larga:.5 lagarto-brejo:.8 serpente-mare:.7 salamandra:.9 lagarto-lava:.7 jiboia:.8 serpente-emplumada:.9",
  sapo: "sapo-boi:1 sanguessuga:1.5",
  cabra: "bode:1 carneiro:.85 cabra-abismo:1 cabra-cega:.95 cervo:.8",
  cavalo: "mula:.9 cavalo-ossos:.7 baio:.75",
  boi: "besta-carga:.7 touro:1 mamute:.6 morsa:.75 presa-longa:.45 barroso:.62",
  rato: "ratazana:.8 rato:1.1 marmota:1.3 ratazana-inchada:.55 homunculo:.7",
  foca: "foca:1",
  macaco: "macaco:1.4 gorila:.6 rei-gorila:.45",
  ogro: "ogro-serra:.86 barba-de-gelo:.7 olho-branco:.5 ogro:1 ogro-atirador:1.1 ogro-filhote:1.7 capataz:.8 troll-gelo:.8 troll-arremessador:.85 xama-troll:1 avo-trolls:.62 brutamontes:1.35 cobaia:1.1 troll-carga:.85 troll-raiz:.9 dois-turnos:.62",
  goblin: "goblin-neve:1.12 goblin:1.05 goblin-estopim:1.18 goblin-feitor:.88 foguista:1.1 goblin-porta:.86 diabrete:1.5 diabrete-seco:1.75",
  draco: "escoriano:1 draco-cinza:.8",
  osso: "encrostado:.85 esqueleto:1 cao-ossos:1.4 rei-ossudo:.7",
  vulto: "sineiro-gelo:.85 vulto-nevasca:1 sombra-mato:1.1 vulto-partido:.8 devorador:.5 vela:1.5 lampiao:1.3 morvan:.7 viuva-cais:1.35 rainha-sal:.8",
  pedra: "gargula-passo:1.05 jacente:.95 rocha-rolante:1.2 golem-sal:.9 golem-sal-menor:1.4 bloco-vivo:1.1 golem-pedra:.8 guardiao-pedra:.75 anjo-pedra:.9 estatua-viva:.9 colosso-basalto:.5 coracao-pedra:.55 broca:.7 rebolo:1.25 casal:.65 escorpiao-muralha:.9 vigia-pedra:1.05",
  metal: "golem-ferro:.8 carrinho:1.3 ancora:.7 corrente:1.4 tenaz:1.2 automato:1 armadura-vazia:1 carroca-guerra:.7 fole:1.1",
  planta: "espinheiro:1 tronco-vivo:.7 galhudo:1.1 galhada:.5 cogumelo:1.4 planta-boca:.9 arbusto-chamas:1.1 rosa-brava:.7",
  palha: "espantalho:1 boneco-treino:1.1 abobora:1.2 joao-palha:.8",
  gosma: "gosma:1 lodo-musgo:.75 gosma-menor:1.4 agua-viva:1 bolha-enxofre:1 frasco:1.2 massa-azeda:1.1",
  mar: "velho-casco:.55 caranguejo:1 caranguejo-carniceiro:.8 polvo:.7 peixe-lanterna:1.2 estrela-espinho:1.3 pitu-loca:1.05",
  gelo: "gelo-vivo:1",
  fogo: "golem-brasa:.7 queimado:1 queimado-rei:.7 pavio:1",
  cristal: "ferrao-sal:1.1 olho-vidro:.9 estilhaco:1.2 raiz-cristal:.8 rasgo:.6",
  // chefe de carne e osso não fala como gente comum: tem o seu tom
  traca: "traca-mortalha:1.1 mortalha:.62",
  cera: "cera-viva:1",
  peixe: "bagre-andejo:1.15 cevado:.55",
  farinha: "enfarinhado:1",
  serragem: "serragem-viva:1",
  lamina: "lamina-solta:1",
  caixao: "caixao-raiz:1",
  carretel: "carretel-solto:1",
  sono: "mal-acordado:.95 cacador-dormindo:1.05 armadeiro:1.12",
  irmao: "irmao-vela:1 coralista:1.18",
  ganso: "ganso-guarda:1",
  homem: "trinco:.74 cunha:.9 homem-bau:1.18 elias:1.06 celestino:1.14 honorio:.84 varro:1.04 conde:.98 khaled:.93 mestre-bigorna:.8 centuriao:.86 camareiro:1.12 rangel:.9 boldo:.76 arslan:.95 tiburcio:.82 olegario:.9 serrador:.88 breeiro:1.05 vigia-dentro:1 gaspar:.86 quirino:1.04 sentinela-cerco:.9 piqueiro:1 besteiro-seteira:1.05 racionado:1.16 caldeireiro:.84 fabricio:.82 quadrado:.9 tomas:1.06",
  mulher: "ferrugem:.9 sarnai:.96 nalva:1.08 brites:.9 balbina:1.02 damasia:.84 ensacadora:.95 dorvalina:.98 leocadia:.8 anselma:.92",
};
const DE: Record<string, [Familia, number]> = {};
for (const [f, l] of Object.entries(FAMILIA) as [Familia, string][]) for (const q of l.split(" ")) { const [id, k] = q.split(":"); DE[id] = [f, +k]; }

export function familia(t: MonsterTpl): [Familia, number] {
  const corpo = t.body ?? t.id, d = DE[t.id] ?? DE[corpo];
  const tam = 1 / Math.max(0.6, Math.min(2.2, t.scale || 1)) ** 0.35; // grande fala grosso
  if (d) return [d[0], d[1] * (t.rare || t.boss ? 0.92 : 1)];
  if (/osso/.test(corpo)) return ["osso", tam];
  if (t.undead) return ["morto", tam];
  const p = isPessoa(corpo) ? PESSOAS[t.id] ?? PESSOAS[corpo] : null;
  return [p?.app.female || /dama|curandeira|ferrugem|sarnai|tecela|duquesa|queimada|viuva|contramestra/.test(t.id) ? "mulher" : "homem", tam];
}
// quem ficou sem voz própria (gente e morto falam sozinhos): usado por tools/confere-sons.mjs, que barra a publicação
export const semVoz = () => Object.values(MONSTERS).filter((t) => !DE[t.id] && !DE[t.body ?? t.id] && !isPessoa(t.body ?? t.id) && !t.undead).map((t) => t.id);

const FEITO: Partial<Record<Familia, Material>> = { osso: "osso", pedra: "pedra", metal: "metal", planta: "madeira", palha: "palha", gosma: "gosma", gelo: "gelo", cristal: "cristal", vulto: "nada", mar: "gosma", aranha: "osso", cera: "gosma", traca: "palha" };
export const material = (t: MonsterTpl): Material => FEITO[familia(t)[0]] ?? "carne";

const ESPERA: Record<Fala, number> = { alerta: 0.35, ataque: 0.5, dor: 0.45, morte: 0.12, manso: 1.2 };
const VOLUME: Record<Fala, number> = { alerta: 1, ataque: 0.7, dor: 0.75, morte: 1, manso: 0.35 };
const diz = (fam: Familia, f: Fala) => VOZ[fam].split(" ")[FALAS.indexOf(f)];
export function fala(t: MonsterTpl, f: Fala, onde: Lugar) {
  const [fam, k] = familia(t), q = diz(fam, f);
  if (q === "-" || cedo(fam + f, ESPERA[f])) return;
  // a fita não aguenta esticar demais: o bicho vira desenho animado
  toca(q, onde, VOLUME[f] * (t.boss ? 1.25 : 1), Math.max(0.68, Math.min(1.4, k)));
}
export const vozesDe = (ts: MonsterTpl[]) => prepara([...new Set(ts.flatMap((t) => VOZ[familia(t)[0]].split(" ").filter((q) => q !== "-").map((q) => q.replace(/[@*^].*/, ""))))]);
// o herói: grita pouco, só no que dói
const HEROI: Record<string, [Familia, number]> = { guerreiro: ["homem", 0.97], paladino: ["homem", 1.03], cacador: ["mulher", 1], barbaro: ["homem", 0.86], mago: ["homem", 1.08], clerigo: ["homem", 0.93], bardo: ["homem", 1.12], ladino: ["homem", 1.05] };
export function falaHeroi(cls: string, f: "dor" | "morte", fem?: boolean) {
  if (cedo("heroi" + f, f === "dor" ? 1.4 : 0)) return;
  const [dela, k] = HEROI[cls] ?? HEROI.guerreiro, fam: Familia = fem === undefined ? dela : fem ? "mulher" : "homem";
  toca(diz(fam, f), null, 0.7, k);
}
