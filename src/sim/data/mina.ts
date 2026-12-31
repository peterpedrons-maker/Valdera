// MINA DO CORVO (masmorra 14–18, Estrada Velha). A planta é feita à mão, porque cada sala conta um pedaço da mesma
// história, na ordem em que se desce:
//
//   O império abriu a mina pra tirar ferro da serra. Caído o império, quatorze famílias de Tresvias continuaram. Todo
//   mineiro descia com um corvo na gaiola: se ele calasse, o ar estava ruim e era hora de subir. No fundo acharam âmbar,
//   e âmbar paga mais que ferro. Mestre Brandão mandou parar de escorar pra ir mais depressa. Um dia o corvo calou,
//   Brandão não deixou ninguém subir, e a galeria caiu. Quatorze lá dentro. O que havia no âmbar (uma lasca da
//   Pedra-Mãe) não deixou que morressem direito. As famílias lacraram a passagem.
//   Este ano a quadrilha de Varro achou a boca aberta e fez dela depósito. Pavio-Curto, o sapador, ouviu falar do âmbar
//   e estourou o lacre.
//
// 1º andar, em uso: trilho limpo, lampiões acesos, coisa roubada. 2º, o dia do desabamento: tudo parado no lugar.
// 3º, a pressa: quase sem escora, a galeria torta atrás do veio, e no fim o ninho do corvo.
import { MONSTERS } from "./monsters";
import { noMundo } from "./ilhas";
import type { SpawnZone } from "./spots";

export const FS = 48;
// as do Celeiro Abandonado (celeiro.ts, desenhadas em game/celeiro.ts)
export type ObraCeleiro =
  | "portao" | "barricada" | "esteio" | "fardos" | "fresta" | "grao" | "mangual" | "peneira" | "baia" | "cocho" | "arreio" | "meda" | "foices" | "arado" | "tonel" | "alcapao" | "saco-podre" | "balanca" | "carroca"
  | "escada-mao" | "prateleira" | "botas" | "derrame" | "tonel-deitado" | "queijos" | "buraco" | "esteira" | "caldeirao" | "olhos" | "ninho-rato" | "parede-rota" | "marretas"
  | "brasao" | "bigorna" | "bancada" | "lingotes" | "armeiro" | "pilastra" | "manequim" | "ordens" | "estandarte";
// as do Fortim Abandonado (fortim.ts, desenhadas em game/fortim.ts)
export type ObraFortim =
  | "vao-torre" | "cama-vigia" | "candeia" | "portao-entupido" | "estacas" | "sino-guarda" | "posto" | "conta-ano" | "poco" | "tugue" | "horta" | "espantalho-ogro" | "fogao" | "peixes" | "berco" | "tapete" | "mapa-mundo" | "banco-escola" | "ogro-pano"
  | "pontas" | "arcos" | "alvo" | "varal-tear" | "tina" | "baldes" | "fitas" | "canteiro-cogumelo" | "cisterna" | "pilastra-agua" | "rede-peixe" | "marca-agua" | "tear" | "novelos" | "manjedoura" | "selas" | "baias-vazias"
  | "cestos" | "marco" | "monte-terra" | "picaretas" | "picareta-quebrada" | "elmo-lanca" | "arca-soldo" | "livro-soldo" | "cadeira-sela" | "mapa-tunel" | "saida-lacrada";
// as da Cripta da Vila Velha (cripta.ts, desenhadas em game/cripta.ts)
export type ObraCripta =
  | "escada-sino" | "grade" | "cirio" | "pia" | "castical-gasto" | "banco-igreja" | "tacho" | "moldes" | "bancada-cera" | "aparas" | "catre" | "relogio-vela" | "habitos" | "velario" | "poca-cera" | "corda-sino" | "livro-velas"
  | "jazigo" | "tumulo" | "ossario" | "arca-pano" | "mortalhas" | "casulo" | "mesa-lavar" | "orgao" | "estante" | "cadeiral" | "partituras" | "foles" | "mesa-irmaos" | "pe-altar";
// as do Esconderijo dos Bandidos (esconderijo.ts, desenhadas em game/esconderijo.ts)
export type ObraEsconderijo =
  | "escada-casa" | "garrafeira" | "estante-falsa" | "argolas" | "caixas-etiqueta" | "cabides-guarda" | "espelho" | "banco-ogro" | "quadro-chaves" | "livro-ponto" | "grade-mestra" | "canil" | "rede"
  | "porta-cela" | "espolio" | "refem" | "cama-ogro" | "chicote" | "boi-riscado" | "forja-chumbo" | "prensa" | "mesa-moeda" | "monte-moeda" | "alvo-moeda" | "cobertura" | "painel-mira"
  | "cofres" | "balanca-ouro" | "mesa-chaveiro" | "mapa-ramais" | "malotes" | "escrivaninha-brites" | "estante-livros" | "candelabro" | "cama-brites" | "penteadeira" | "malas" | "parede-chaves" | "porta-quarenta" | "intendente";
// as do Moinho Submerso (moinho.ts, desenhadas em game/moinho.ts)
export type ObraMoinho =
  | "escada-dagua" | "corda-catador" | "achados" | "lamparina" | "botas-fila" | "balcao-maquia" | "saco-nome" | "medidas" | "banco-espera" | "coroa" | "trompa-ar" | "calco" | "dentes-troca" | "carrinho-saco" | "tulha" | "rodo-grao"
  | "pilha-saco" | "mesa-costura" | "peneirao" | "monte-farinha" | "botoes" | "marca-direita" | "casal-mo" | "base-vazia" | "picao" | "mesa-nove" | "cama-moleiro" | "rol-nove" | "varal-avental" | "forno-pao" | "masseira" | "pote-fermento" | "pas-forno" | "rastro-pedra"
  | "nao-abram" | "passarela" | "calha-farelo" | "comedouro" | "ossada-peixe" | "pilar-levada" | "fila-portas" | "coisas-coreto" | "canoas-vazias" | "sino-vila" | "sarilho" | "riscos-fechei" | "cama-damasia" | "retrato-moleiro";
// as da Serraria Velha (serraria.ts, desenhadas em game/serraria.ts)
export type ObraSerraria =
  | "bica" | "monte-serragem" | "porta-pregada" | "chao-serraria" | "resina" | "prego-chao" | "carro-tora" | "quadro-serra" | "tabuas-saindo" | "lampiao-breu" | "quadro-turma" | "ganchos-tora" | "pilha-ripa" | "caixao-pilha" | "fatia-mae" | "pilha-tora" | "machado-toco" | "pilha-tabua" | "giz-datas" | "laminas-parede" | "cavalete-afiar" | "caixa-aco"
  | "cangas" | "roda-pisar" | "trilha-casco" | "divisa" | "sinos-boi" | "tacho-breu" | "barrica-breu" | "caixao-vedar" | "poca-breu" | "capas-vigia" | "mesa-ronda" | "cano-escuta" | "escudos-vigia" | "conta-toque"
  | "prateleira-alca" | "bancada-caixao" | "rol-medidas" | "ripas-medida" | "ferramentas" | "enraizados" | "raizes" | "ultimo-caixao" | "tampas" | "cama-mestre" | "riscos-tampa";
// as do Castelo dos Desertores (castelo.ts, desenhadas em game/castelo.ts)
export type ObraCastelo =
  | "abrigo-ganso" | "altura-porta" | "arcas-soldo" | "armadura-vazia" | "armario-armas" | "balanca-grande" | "bancada-pao" | "banco-fresta" | "barril-seta" | "bau-menino" | "boneco-treino" | "bota-fila" | "caderno-racao" | "cama-menino" | "cama-palha" | "cama-vigia-tropa" | "carroca-parada" | "catre-tropa" | "cavalo-pau" | "cocho-tropa" | "corda-fila" | "corrente-ponte" | "escada-muralha" | "escudos-monte"
  | "escudos-parede" | "espadas-pau" | "estandarte-casa" | "estante-cheia" | "etiqueta-leilao" | "fogao-castelo" | "fogareiro" | "forja-escudo" | "fresta-portao" | "ganchos-caneca" | "giz-guarda" | "guincho-ponte" | "horta-elmo" | "janela-mato" | "lareira-castelo" | "lenha-contada" | "luneta" | "lustre-caido" | "marca-berco" | "marca-hora" | "mastro-casa" | "mesa-cerco" | "mesa-comprida" | "mesa-dado"
  | "muro-caido" | "ninho-ganso" | "pedra-catapulta" | "poco-castelo" | "portinha" | "presuntos" | "quadrado-chao" | "queijos-tropa" | "retrato" | "retrato-filhos" | "rol-companhia" | "rol-soldo" | "sacos-areia" | "sacos-carimbo" | "sino-alarme" | "tambor-grande" | "tanque-ganso" | "tapete-casa" | "tapume" | "tina-prato" | "tocha-azul" | "tochas-roda" | "tonel-tropa" | "varal-tropa";
// as dos Casulos do Breu (casulos.ts, desenhadas em game/casulos.ts)
export type ObraCasulos =
  | "cortina-rasgada" | "luvas-fila" | "vidro-lume" | "mesa-trato" | "casulo-pe" | "seda-chao" | "roda-torcer" | "corda-longa" | "carro-cordoeiro" | "trilha-costas" | "carreteis" | "manta-seda" | "amostras" | "caixas-corda" | "roca" | "meada-varal" | "tina-lavar" | "arcos-fila" | "bestas-fila" | "bancada-arco" | "prova-peso" | "barril-flecha" | "cervo-alvo"
  | "guizos" | "balde-sal" | "placa-nomes" | "dentada" | "bota-valente" | "fosso" | "bancada-quirino" | "rede-teto" | "lume-chao" | "renda" | "coluna-fio" | "ninho-rendeira" | "baia-aranha" | "fios-teto" | "ganchos-cervo" | "ossada-cervo" | "ultimo-cervo" | "ovos" | "corda-guia"
  | "quadro-turno" | "anos-parede" | "mesa-busca" | "pilha-mapa" | "leito" | "casulo-parede" | "casulo-valente" | "prateleira-remedio" | "bacia" | "cadeira-vela" | "lampioes-quarenta" | "leito-vazio" | "mesa-pano";
// as dos Poços de Ferrovale (pocos.ts, desenhadas em game/pocos.ts)
export type ObraPocos =
  | "banca-goblin" | "beliche-goblin" | "berco-pano" | "bigorna-goblin" | "bode-dona" | "botas-goblin" | "brasa-fundo" | "cadeira-fofoca" | "calha-metal" | "calor-chao" | "cama-troll" | "cano-cravado" | "cano-parede" | "carro-ovo" | "casa-goblin" | "casca-lacraia" | "catraca" | "cinza-chao" | "cocho-bode" | "coluna-basalto" | "cova-vazia" | "escala-troll" | "escala-turno" | "escama-solta" | "farelo-ferro" | "fole-gigante" | "fornalha-mestra" | "guiche-goblin" | "guincho-cesto" | "lingotes-pilha" | "livro-carvao" | "livro-ninhada" | "luz-brasa" | "luz-cogumelo" | "luz-fresta" | "mesa-goblin" | "minerio-roido" | "molde-ovo" | "monte-moeda-velha" | "monte-tributo" | "musgo-quente" | "ovo-dragao" | "panela-ferro" | "pano-porta" | "parede-roida" | "pas-prata" | "pegadas-goblin" | "picareta-roida" | "placa-nao-cavar" | "ponto-goblin" | "prateleira-goblin" | "prato-dois" | "quadro-multa" | "risca-meio" | "risco-conta" | "risco-fogo" | "rombo-broca" | "sino-turno" | "sopao" | "tapete-bode" | "tina-goblin" | "toca-lacraia" | "valvula-mestra" | "varal-goblin";
// as do Forte dos Saqueadores (forte.ts, desenhadas em game/forte.ts)
export type ObraForte =
  | "tranca-chao" | "balde-khaled" | "bandeira-coroa" | "brasa-forte" | "fila-risca" | "mesa-caneco" | "palanque" | "poco-seco" | "carroca-dagua" | "boneco-cobrador" | "lanceiro-parede"
  | "varal-seco" | "bota-sozinha" | "catre-sede" | "lingua-parede" | "candeia-forte" | "canecos-fila" | "formao-rancho" | "caldeirao-vazio" | "mesa-rancho" | "concha-cobre" | "sal-tina"
  | "balcao-medida" | "livro-caneco" | "prateleira-caneco" | "cano-escuta-agua" | "tapete-rei" | "baia-besta" | "cocho-seco" | "marca-roda" | "jarra-quebrada" | "jarrao" | "jarrao-parede"
  | "canga-jarra" | "pinga-teto" | "numero-chao" | "lugar-vazio" | "torno-oleiro" | "forno-jarra" | "barro-monte" | "mao-marcada" | "nora" | "bica-parede" | "tabua-canal"
  | "tina-verdete" | "cadeado-chao" | "corrente-nora" | "mesa-comandante" | "arca-relatorio" | "cama-comandante" | "mancebo-farda" | "jarra-prata" | "retrato-comandante" | "janela-fuga" | "botas-comandante"
  | "lencol-corda" | "porta-tranca" | "marca-dagua" | "coluna-cisterna" | "luz-agua" | "barca-cisterna" | "registro-poco" | "mao-pedra" | "caneco-cheio" | "ilha-lisa" | "sonho-chao";
// as da Pedreira de Salgema (pedreira.ts, desenhadas em game/pedreira.ts)
export type ObraPedreira =
  | "altar-sal" | "ancora-teto" | "baia-cavalo" | "balanca-sal" | "bancada-escultor" | "banco-capela" | "barco-sal" | "bloco-sal" | "cacamba-sal" | "candelabro-sal" | "carro-bloco"
  | "casco-teto" | "ceu-pintado" | "cinzeis-fila" | "coluna-sal" | "conchas-chao" | "corda-poco" | "escora-velha" | "espelho-agua" | "estalagem-sal" | "estatua-meia" | "estatua-saudade"
  | "ferraduras" | "guincho-sal" | "lamparina-sal" | "lustre-marca" | "luz-furo" | "luz-salmoura" | "mesa-soldo" | "molde-rosto" | "moldes-parede" | "nome-base" | "parede-corte"
  | "pes-esteio" | "picaretas-monte" | "placa-esteio" | "placa-fundo" | "po-sal" | "quadro-nomes" | "rede-pendurada" | "relevo-sal" | "riscos-meses" | "saquinhos-soldo" | "sino-mare"
  | "teto-caido" | "trilha-cavalo" | "vela-toco" | "vitral-sal";
// as do Aqueduto Afogado (aqueduto.ts, desenhadas em game/aqueduto.ts)
export type ObraAqueduto =
  | "piso-roda" | "lume-dagua" | "balde-fila" | "placa-canal" | "jarro-canal" | "pilar-limo" | "cano-bronze" | "nenufar" | "mesa-planta" | "corrente-teto" | "registro-roda" | "estatua-agua" | "barco-canal" | "cama-turno" | "comporta-mor";
// as da Fundição do Rei Morto (fundicao.ts, desenhadas em game/fundicao.ts)
export type ObraFundicao =
  | "rei-molde" | "molde-vazio" | "canal-fogo" | "forno-tijolo" | "estante-cabeca" | "sucata" | "fole-parede" | "cabeca-refugo" | "mesa-barro" | "mesa-cinzel" | "grade-poco" | "poca-metal" | "lume-forja" | "decreto" | "pilar-forja" | "panela-corrente" | "corrente-metal" | "beira-aldonca" | "monte-barro" | "piso-forja" | "meia-forma";
export type ObraK =
  | ObraFundicao
  | ObraAqueduto
  | ObraPedreira
  | ObraForte
  | "escora" | "vagonete" | "quadro" | "gaiola" | "lampiao" | "beliche" | "mesa-cartas" | "mesa-longa" | "escrivaninha" | "braseiro" | "varal" | "caixas" | "polvora" | "sacos" | "rolos" | "bau"
  | "rack" | "monte" | "calha" | "guincho" | "entulho" | "veio-ferro" | "veio-ambar" | "ambar" | "bomba" | "riscos" | "capacete" | "ninho-corvo" | "lasca" | "lacre" | "boca" | "carrinho" | "penas" | ObraCeleiro | ObraFortim | ObraCripta | ObraEsconderijo | ObraMoinho | ObraSerraria | ObraCasulos | ObraCastelo | ObraPocos;
// objeto da mina: `n` é o tamanho ou o estado de cada um (ver game/mina.ts)
export interface Obra { k: ObraK; x: number; z: number; ry?: number; n?: number; v?: string }
export interface Nota { x: number; z: number; titulo: string; texto: string; andar?: 0 | 1 } // coisa que se lê ao chegar perto (`andar`: em casa de dois andares)
// masmorra de grupo (sim/salas.ts): a sala, quem mora nela (a área diz) e o portão que sobe quando ela fica limpa. `fim`: onde o portal de volta se acende
export interface Sala { id: string; nome: string; area: [number, number, number, number]; portao?: [number, number, number, number]; fim?: [number, number]; livre?: true } // `livre`: já se chega nela sem limpar a anterior (alas em qualquer ordem, chefe fora do caminho)
// passagem que só abre com várias salas limpas: aqui, o corpo do rei, que só esfria quando as duas alas correram. `demora`: segundos entre a última sala e abrir
export interface Tranca { id: string; precisa: string[]; area: [number, number, number, number]; demora: number }
export interface AndarMina {
  salas?: Sala[];
  trancas?: Tranca[];
  sub: string;
  levels: [number, number];
  open: Uint8Array;
  up: [number, number];
  down: [number, number] | null;
  obras: Obra[];
  trilhos: [number, number][][];
  notas: Nota[];
  degraus?: ("sobe" | "desce" | "acima" | "abaixo")[]; // sobe/desce: masmorra que afunda. acima/abaixo: a que se sobe (o andar seguinte fica em cima)
  // // onde a passagem é a escada de pedra comum, e não um objeto da planta
  ceu?: [number, number, number, number][]; // partes a céu aberto: chão de terra e capim (x0, z0, x1, z1)
  agua?: [number, number, number, number][]; // onde há água (x0, z0, x1, z1). Não se entra nela: os quadrados vão fechados na planta
  fosso?: [number, number, number, number][]; // buraco fundo: não se desenha chão, e sim o fundo lá embaixo (quem anda por cima pisa numa obra)
  pisos?: { area: [number, number, number, number]; cor: string }[]; // sala com chão de outra cor
  vao?: [number, number, number, number][]; // muro caído: aqui não se desenha parede
  props: { k: "poca" | "estalagmite" | "cogumelo" | "teia" | "osso"; x: number; z: number }[];
  zones: { mix: [string, number][]; x: number; z: number; levels?: [number, number]; boss?: boolean }[];
}

export class Planta {
  open = new Uint8Array(FS * FS);
  // galeria ou sala cavada a picareta: cantos retos
  sala(x0: number, z0: number, x1: number, z1: number) {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.open[z * FS + x] = 1;
    return this;
  }
  // móvel comprido: ocupa os quadrados inteiros
  fecha(x0: number, z0: number, x1: number, z1: number) {
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (this.open[z * FS + x]) this.open[z * FS + x] = 2;
    return this;
  }
  // rocha natural: contorno irregular
  gruta(cx: number, cz: number, rx: number, rz: number, sem = 0) {
    for (let z = Math.floor(cz - rz - 1); z <= cz + rz + 1; z++)
      for (let x = Math.floor(cx - rx - 1); x <= cx + rx + 1; x++) {
        const a = Math.atan2(z - cz, x - cx);
        if (Math.hypot((x - cx) / rx, (z - cz) / rz) < 1 + 0.13 * Math.sin(a * 3 + sem) + 0.08 * Math.sin(a * 5 + sem * 2) && x > 2 && z > 2 && x < FS - 3 && z < FS - 3) this.open[z * FS + x] = 1;
      }
    return this;
  }
  // galeria que segue uma linha torta (o veio), com largura w
  veio(pts: [number, number][], w: number) {
    for (let k = 0; k + 1 < pts.length; k++) {
      const [ax, az] = pts[k], [bx, bz] = pts[k + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) * 2);
      for (let i = 0; i <= n; i++) {
        const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n;
        for (let q = Math.floor(z - w); q <= z + w; q++) for (let p = Math.floor(x - w); p <= x + w; p++) if (Math.hypot(p - x, q - z) <= w) this.open[q * FS + p] = 1;
      }
    }
    return this;
  }
}
// escoras a cada `passo` numa galeria reta de norte a sul (x do meio, largura) ou de oeste a leste
const escorasNS = (x: number, z0: number, z1: number, w: number, passo = 4): Obra[] => Array.from({ length: Math.floor((z1 - z0) / passo) + 1 }, (_, i) => ({ k: "escora", x, z: z0 + i * passo, n: w }));
const escorasLO = (z: number, x0: number, x1: number, w: number, passo = 4): Obra[] => Array.from({ length: Math.floor((x1 - x0) / passo) + 1 }, (_, i) => ({ k: "escora", x: x0 + i * passo, z, ry: Math.PI / 2, n: w }));

// ================================================================= 1º andar: o depósito da quadrilha
function deposito(): AndarMina {
  const P = new Planta()
    .sala(23, 13, 26, 44) // galeria mestra, da boca ao salão: reta, porque foi o império que cavou
    .sala(18, 36, 31, 41) // casa do ponto: onde se entrava e saía do turno
    .sala(8, 26, 41, 28) // primeira travessa
    .sala(6, 22, 15, 31) // dormitório
    .sala(34, 22, 43, 31) // depósito
    .sala(7, 15, 22, 17).sala(7, 14, 9, 14).sala(13, 14, 15, 14).sala(18, 14, 19, 14) // frente do ferro: nichos onde se seguiu o minério
    .sala(14, 5, 36, 12); // salão de triagem
  P.fecha(17, 7, 18, 10).fecha(24, 9, 24, 11).fecha(35, 27, 37, 27);
  for (let z = 45; z <= 47; z++) for (let x = 23; x <= 26; x++) P.open[z * FS + x] = 2; // a boca continua pra fora: vê-se, mas quem chega na soleira já saiu
  return {
    sub: "O depósito · 1º andar", levels: [14, 15], open: P.open, up: [24, 44], down: [25, 5],
    trilhos: [
      [[24, 45.4], [24, 9]], // tronco: do salão até a luz do dia
      [[24, 29], [25.2, 27], [36, 27]], // ramal do depósito
      [[24, 19], [22.6, 16.4], [9, 16.4]], // ramal da frente do ferro
    ],
    obras: [
      { k: "boca", x: 24.5, z: 44.5 },
      // casa do ponto: o quadro com as quatorze plaquinhas que ninguém voltou pra tirar
      { k: "quadro", x: 20, z: 36 }, { k: "gaiola", x: 29, z: 36, v: "vazia" }, { k: "rack", x: 30.6, z: 38.5, ry: -Math.PI / 2 }, { k: "lampiao", x: 21.9, z: 36 }, { k: "lampiao", x: 27.6, z: 36 }, { k: "carrinho", x: 19.4, z: 40.4, ry: 0.5 },
      ...escorasNS(24.5, 15, 33, 4), ...escorasLO(27, 18, 20, 3), ...escorasLO(27, 29, 32, 3, 3),
      { k: "lampiao", x: 22.7, z: 33 }, { k: "lampiao", x: 26.3, z: 21, v: "esq" }, { k: "lampiao", x: 18, z: 26 }, { k: "lampiao", x: 31, z: 26 },
      // dormitório: eram os beliches dos mineiros; agora dorme aqui quem guarda o saque
      { k: "beliche", x: 7, z: 22.6 }, { k: "beliche", x: 9.4, z: 22.6 }, { k: "beliche", x: 11.8, z: 22.6 }, { k: "mesa-cartas", x: 9.6, z: 28.4 }, { k: "braseiro", x: 13, z: 25.4 }, { k: "varal", x: 10, z: 30.8 }, { k: "sacos", x: 6.3, z: 30.4 }, { k: "bau", x: 14.4, z: 22.5 },
      // depósito: a carga das caravanas, empilhada por tipo junto do trilho
      { k: "caixas", x: 36, z: 22.8, n: 3 }, { k: "caixas", x: 39, z: 22.8, n: 4 }, { k: "caixas", x: 42.4, z: 23.6, n: 3 }, { k: "rolos", x: 42.3, z: 26.6 }, { k: "rolos", x: 42.3, z: 28.6 }, { k: "sacos", x: 41.6, z: 31 }, { k: "sacos", x: 38.8, z: 31 }, { k: "bau", x: 35, z: 30.8 }, { k: "vagonete", x: 36, z: 27, ry: Math.PI / 2, v: "saque" }, { k: "lampiao", x: 37.6, z: 22 },
      // frente do ferro: a quadrilha voltou a cavar, porque ferro vira ponta de flecha
      { k: "veio-ferro", x: 8, z: 14, n: 2.6 }, { k: "veio-ferro", x: 14, z: 14, n: 2.6 }, { k: "veio-ferro", x: 18.5, z: 14, n: 1.8 }, { k: "vagonete", x: 12, z: 16.4, ry: Math.PI / 2, v: "ferro" }, { k: "monte", x: 10.6, z: 15, v: "ferro", n: 0.8 }, { k: "monte", x: 16.4, z: 15, v: "ferro", n: 0.65 }, { k: "rack", x: 21.4, z: 15 }, { k: "lampiao", x: 11.6, z: 15 }, { k: "lampiao", x: 17.2, z: 15 },
      // salão de triagem: o minério era separado aqui; Pavio guarda a pólvora longe dos lampiões e estourou o lacre
      { k: "calha", x: 17.6, z: 8.6 }, { k: "monte", x: 15.4, z: 6.2, v: "ferro", n: 1.2 }, { k: "monte", x: 15.4, z: 11.2, v: "pedra", n: 1.1 }, { k: "polvora", x: 34.2, z: 6, n: 5 }, { k: "polvora", x: 35.2, z: 11, n: 3 }, { k: "vagonete", x: 24, z: 10, v: "vazio" },
      { k: "lacre", x: 25, z: 5 }, { k: "guincho", x: 25, z: 5 }, { k: "lampiao", x: 21, z: 5 }, { k: "lampiao", x: 29, z: 5 }, { k: "lampiao", x: 17.6, z: 5 },
    ],
    notas: [
      { x: 20, z: 37, titulo: "Quadro do ponto", texto: "Quatorze ganchos, quatorze plaquinhas de latão. Quem subia no fim do turno levava a sua. Ninguém veio buscar estas." },
      { x: 29, z: 37, titulo: "Gaiola vazia", texto: "“Se o corvo calar, larga tudo e sobe.” A letra é de criança." },
      { x: 9, z: 23, titulo: "Beliches", texto: "Nomes riscados na madeira: Amaro, Quim, Zeferino… Por cima, à faca: PERTENCE À QUADRILHA." },
      { x: 39, z: 24, titulo: "Carga roubada", texto: "O brasão raspado das caixas é o mesmo da caravana que queimou na estrada." },
      { x: 25, z: 6, titulo: "O lacre", texto: "Tábuas dobradas, corrente e um crucifixo de cada família. Tudo estourado de fora pra dentro, faz pouco tempo." },
    ],
    props: [],
    zones: [
      { mix: [["bandido", 1], ["batedor-bandido", 1]], x: 28, z: 39 }, { mix: [["bandido", 2]], x: 24, z: 31 }, { mix: [["bandido", 2], ["besteiro-bandido", 1]], x: 10, z: 26 }, { mix: [["batedor-bandido", 1], ["barrileiro", 1]], x: 18, z: 27 },
      { mix: [["bandido", 2], ["barrileiro", 1]], x: 38, z: 26 }, { mix: [["besteiro-bandido", 2]], x: 40, z: 29 }, { mix: [["bandido", 1], ["barrileiro", 1]], x: 25, z: 20 }, { mix: [["bandido", 2]], x: 14, z: 16 }, { mix: [["barrileiro", 2]], x: 9, z: 16 },
      { mix: [["pavio", 1]], x: 25, z: 9, levels: [16, 16], boss: true },
    ],
  };
}

// ================================================================= 2º andar: a galeria que caiu
function caida(): AndarMina {
  const P = new Planta()
    .sala(20, 5, 30, 10) // chegada do guincho
    .sala(23, 11, 26, 34) // a mesma galeria mestra, um lance abaixo
    .gruta(35, 14, 6, 4.4, 1).gruta(39, 23, 4.6, 5.6, 2).gruta(34, 30, 4.6, 3.4, 4).veio([[27, 13], [31, 13]], 1.2).veio([[36, 17], [38, 20]], 1.8).veio([[37, 27], [35, 29]], 1.6).veio([[31, 31], [26, 31]], 1.2) // a fenda: o tremor abriu uma gruta que já existia
    .sala(7, 24, 19, 31).sala(20, 27, 22, 28) // refeitório
    .sala(7, 35, 14, 40).sala(10, 32, 11, 34) // quarto do mestre
    .sala(16, 35, 35, 44); // casa da bomba
  P.fecha(10, 28, 16, 28).fecha(18, 36, 22, 37).fecha(8, 36, 9, 36);
  // o desabamento: a galeria mestra entupida de parede a parede
  for (let z = 17; z <= 21; z++) for (let x = 23; x <= 26; x++) P.open[z * FS + x] = 0;
  return {
    sub: "A galeria caída · 2º andar", levels: [15, 17], open: P.open, up: [25, 5], down: [33, 43],
    trilhos: [[[24, 8], [24, 17.4]], [[24, 21], [24, 38]], [[24, 36], [25, 40], [31, 42.6]]],
    obras: [
      { k: "guincho", x: 25, z: 5, v: "corda" }, { k: "lampiao", x: 22, z: 5, v: "apagado" }, { k: "lampiao", x: 28.4, z: 5 }, { k: "caixas", x: 29.4, z: 6, n: 2 }, { k: "rack", x: 20.6, z: 8, ry: Math.PI / 2 },
      { k: "escora", x: 24.5, z: 12, n: 4 }, { k: "escora", x: 24.5, z: 15, n: 4, v: "torta" }, { k: "escora", x: 24.5, z: 23, n: 4, v: "torta" }, { k: "escora", x: 24.5, z: 26, n: 4 }, { k: "escora", x: 24.5, z: 33, n: 4 },
      // o desabamento, dos dois lados: um vagonete esmagado, capacetes, e marcas de quem cavou com a mão
      { k: "entulho", x: 24.5, z: 16.9, n: 1 }, { k: "entulho", x: 24.5, z: 21.4, n: -1 }, { k: "vagonete", x: 24, z: 22.9, ry: 0.35, v: "tombado" }, { k: "capacete", x: 25.6, z: 22.4 }, { k: "capacete", x: 23.2, z: 24 }, { k: "capacete", x: 26, z: 15.8 }, { k: "carrinho", x: 25.8, z: 24.6, ry: 2.2 },
      { k: "lampiao", x: 22.7, z: 30, v: "apagado" },
      // refeitório: ficaram presos do lado de cá. A mesa posta, os dias riscados na parede
      { k: "mesa-longa", x: 13, z: 28 }, { k: "riscos", x: 11, z: 24 }, { k: "riscos", x: 15.6, z: 24, n: 2 }, { k: "sacos", x: 7.4, z: 24.6 }, { k: "polvora", x: 18.4, z: 24.6, n: 2, v: "agua" }, { k: "gaiola", x: 18.4, z: 30.6, v: "aberta" }, { k: "lampiao", x: 13.4, z: 24, v: "ambar" },
      // quarto do mestre: cama feita, contas em dia
      { k: "escrivaninha", x: 8.4, z: 36 }, { k: "beliche", x: 13, z: 35.6, v: "uma" }, { k: "bau", x: 7.6, z: 39.6 }, { k: "lampiao", x: 11, z: 35, v: "ambar" },
      // casa da bomba: a roda que tirava a água parou, e a água voltou
      { k: "bomba", x: 18.6, z: 36.8 }, { k: "escora", x: 29, z: 35.2, n: 4 }, { k: "monte", x: 34.2, z: 36.2, v: "pedra", n: 1.1 }, { k: "vagonete", x: 29.6, z: 41.8, ry: 1.0, v: "ambar" }, { k: "guincho", x: 33, z: 43, v: "poco" }, { k: "lampiao", x: 20.6, z: 35, v: "ambar" }, { k: "lampiao", x: 27.4, z: 35, v: "ambar" }, { k: "lampiao", x: 31.6, z: 35, v: "ambar" }, { k: "capacete", x: 21, z: 43.4 }, { k: "rack", x: 16.6, z: 42, ry: Math.PI / 2 },
    ],
    notas: [
      { x: 24, z: 15, titulo: "O desabamento", texto: "As escoras daqui são mais finas e mais espaçadas que as de cima. Alguém estava com pressa." },
      { x: 24, z: 23, titulo: "Do outro lado", texto: "Marcas de unha na pedra. Cavaram de dentro pra fora, até a mão não aguentar." },
      { x: 13, z: 25, titulo: "Riscos na parede", texto: "Um risco por dia. São vinte e três. Os últimos cinco são de outra mão." },
      { x: 13, z: 30, titulo: "Mesa posta", texto: "Quatorze tigelas. A comida acabou no nono dia, mas eles continuaram pondo a mesa." },
      { x: 9, z: 37, titulo: "Livro do Mestre Brandão", texto: "“O corvo calou às dez. Mandei continuar. Faltam dois palmos pro veio grande. Subimos amanhã.” É a última página." },
      { x: 19, z: 39, titulo: "Roda da bomba", texto: "Precisava de dois homens por turno. Parou, e a água voltou a subir." },
    ],
    props: [
      ...([[33, 11], [38, 12], [41, 20], [42, 25], [36, 32]] as const).map(([x, z]) => ({ k: "estalagmite" as const, x, z })), ...([[31, 12], [35, 24], [40, 27], [32, 32]] as const).map(([x, z]) => ({ k: "cogumelo" as const, x, z })),
      ...([[35, 15], [39, 23], [22, 40], [26, 42]] as const).map(([x, z]) => ({ k: "poca" as const, x, z })),
    ],
    zones: [
      { mix: [["mineiro-soterrado", 2]], x: 27, z: 8 }, { mix: [["morcego", 3]], x: 35, z: 13 }, { mix: [["aranha", 2]], x: 39, z: 23 }, { mix: [["morcego", 2], ["aranha", 1]], x: 34, z: 30 },
      { mix: [["mineiro-soterrado", 2], ["carregador-soterrado", 1]], x: 25, z: 28 }, { mix: [["mineiro-soterrado", 3]], x: 10, z: 26 }, { mix: [["mineiro-soterrado", 2], ["carregador-soterrado", 1]], x: 16, z: 30 }, { mix: [["carregador-soterrado", 2]], x: 11, z: 38 },
      { mix: [["brandao", 1]], x: 26, z: 40, levels: [17, 17], boss: true },
    ],
  };
}

// ================================================================= 3º andar: o veio de âmbar
function ambar(): AndarMina {
  const P = new Planta()
    .sala(29, 38, 35, 44) // pé do poço
    .veio([[31, 38], [30, 34], [27, 31], [28, 27], [25, 24]], 1.7) // a galeria torta: cada curva é o veio que virou
    .veio([[29, 33], [35, 31]], 1.3).gruta(38, 30, 4.4, 3.4, 3) // bolsão do leste
    .veio([[27, 29], [21, 31], [16, 33]], 1.4).gruta(12, 34, 5, 4, 5) // bolsão do oeste
    .gruta(23, 21, 9, 5, 2) // salão das asas
    .veio([[24, 17], [24, 13]], 2).gruta(24, 9, 12, 5.4, 1); // o geodo
  return {
    sub: "O veio de âmbar · 3º andar", levels: [16, 18], open: P.open, up: [33, 43], down: null,
    trilhos: [[[32, 42], [31, 38], [30, 34], [28.4, 32]]], // acabaram os trilhos: dali em diante foi no ombro
    obras: [
      { k: "guincho", x: 33, z: 43, v: "corda" }, { k: "escora", x: 31.5, z: 37.4, n: 5 }, { k: "vagonete", x: 30.6, z: 36, ry: 0.35, v: "ambar" }, { k: "lampiao", x: 33.4, z: 38, v: "ambar" }, { k: "rack", x: 35, z: 40.4, ry: -Math.PI / 2 }, { k: "carrinho", x: 27.2, z: 32.2, ry: 0.8 },
      // bolsões: quem cavava aqui ficou onde estava
      { k: "veio-ambar", x: 38, z: 27, n: 4 }, { k: "ambar", x: 41, z: 29, n: 1 }, { k: "ambar", x: 40.6, z: 32, n: 0.7 }, { k: "capacete", x: 37, z: 31.6 },
      { k: "veio-ambar", x: 12, z: 30.6, n: 5 }, { k: "ambar", x: 8, z: 33, n: 1.1 }, { k: "ambar", x: 9.4, z: 36.6, n: 0.8 }, { k: "ambar", x: 15.4, z: 36.4, n: 0.6 }, { k: "capacete", x: 13.6, z: 35.4 }, { k: "monte", x: 11, z: 32, v: "ambar", n: 0.8 },
      // salão das asas: as gaiolas que o corvo trouxe pra cá, uma por uma, e quebrou
      { k: "gaiola", x: 17, z: 20, v: "aberta" }, { k: "gaiola", x: 28.6, z: 18.6, v: "aberta" }, { k: "gaiola", x: 21, z: 24.4, v: "aberta" }, { k: "penas", x: 20, z: 21 }, { k: "penas", x: 26, z: 22 }, { k: "penas", x: 24, z: 14 }, { k: "ambar", x: 30.4, z: 22, n: 0.9 }, { k: "ambar", x: 15.6, z: 23, n: 0.8 }, { k: "veio-ambar", x: 20, z: 16.6, n: 3 },
      // geodo: a lasca da Pedra-Mãe no fundo, e na frente o ninho feito com as coisas dos quatorze
      { k: "lasca", x: 24, z: 4.6 }, { k: "ninho-corvo", x: 24, z: 7 }, { k: "ambar", x: 15, z: 6.4, n: 1.4 }, { k: "ambar", x: 33, z: 6.4, n: 1.4 }, { k: "ambar", x: 13.6, z: 10.6, n: 1 }, { k: "ambar", x: 34.6, z: 10.4, n: 1 }, { k: "ambar", x: 19, z: 4.8, n: 0.9 }, { k: "ambar", x: 29.2, z: 4.8, n: 0.9 }, { k: "penas", x: 21, z: 10 }, { k: "penas", x: 28, z: 11 },
    ],
    notas: [
      { x: 32, z: 39, titulo: "Últimas escoras", texto: "Daqui pra frente não há mais madeira segurando o teto. Só pressa." },
      { x: 38, z: 29, titulo: "Âmbar", texto: "Lá dentro, bem fundo, tem a sombra de uma mão." },
      { x: 23, z: 23, titulo: "Gaiolas quebradas", texto: "São quatorze. Foram abertas de fora pra dentro, a bicadas." },
      { x: 24, z: 8, titulo: "O ninho", texto: "Fivelas, botões, colheres… e plaquinhas de latão iguais às do quadro lá em cima. Ele guardou todos." },
    ],
    props: [{ k: "poca", x: 31, z: 41 }, { k: "osso", x: 20, z: 9 }, { k: "osso", x: 29, z: 9 }],
    zones: [
      { mix: [["mineiro-soterrado", 2]], x: 29, z: 33 }, { mix: [["preso-ambar", 1], ["mineiro-soterrado", 2]], x: 38, z: 30 }, { mix: [["preso-ambar", 2]], x: 11, z: 34 }, { mix: [["corvo-mina", 2]], x: 20, z: 31 },
      { mix: [["corvo-mina", 4]], x: 18, z: 21 }, { mix: [["corvo-mina", 3], ["preso-ambar", 1]], x: 28, z: 21 },
      { mix: [["cala-bico", 1]], x: 24, z: 10, levels: [18, 18], boss: true },
    ],
  };
}
export const MINA_ANDARES: (() => AndarMina)[] = [deposito, caida, ambar];
export const MINA_ENTRADA: [number, number] = noMundo("estrada", -108, 53);
export const zonaDaMina = (a: AndarMina, ox: number, oz: number): SpawnZone[] =>
  a.zones.map((z) => ({ monster: z.mix[0][0], mix: z.mix, x: ox + z.x, z: oz + z.z, radius: 0, groups: 1, groupSize: [1, 1], respawn: z.mix.some(([k]) => MONSTERS[k].boss) ? 600 : 0, levels: z.levels ?? a.levels }));
