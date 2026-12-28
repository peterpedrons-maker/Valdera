// A MARCA DO CHEFE: o que só ele pinta no chão. Cada golpe tem um desenho (src/game/emblemas.ts) e uma beirada (../formas.ts).
// Chave: `id` do golpe em chefes.ts. Escreve-se "golpe:desenho" ou "golpe:desenho/beirada".
// Regra: o desenho sai do que se vê o chefe fazer, e dois golpes do mesmo chefe nunca têm o mesmo desenho com a mesma forma.
// tools/confere-sons.mjs barra a publicação se faltar algum. Bicho comum não tem marca: forma lisa é dele.
import { BORDA, type Borda } from "../formas";

const M: Record<string, string> = {
  // ---- cavernas do Vale
  "aranha-mae": "teia:fio/teia bote:pata8 fios:teia/teia ninhada:ovo/petala",
  "lobo-alfa": "cacada:pata rasgo:garra uivo:uivo/onda luar:lua",
  "rei-sepulto": "golpe:espada cortejo:lapide decreto:mao coroa:coroa/dente",
  // ---- Estrada e Morro
  varro: "triplo:sabre moedas:moeda/dente fumaca:fumaca/petala flechas:flecha",
  capataz: "chicote:chicote bola:grilhao pedreira:pedra/racha ordem:uivo",
  "coveiro-mor": "cova:lapide terra:pa/racha enterro:mao/racha corvos:corvo",
  uivo: "dilacerar:garra salto:pata/espinho uivo:uivo/onda nevoa:lua/petala",
  "boca-larga": "bocarra:boca rolamento:espiral/onda rabo:rabo/onda mare:onda/onda",
  // ---- mundo afora
  conde: "duelo:espada carga:ferradura estandartes:bandeira contradanca:sabre",
  broca: "perfurar:espiral/dente subsolo:pata/racha desmoronar:pedra/espinho tremor:fenda/racha",
  galhada: "investida:galho raizes:raiz/espinho florada:flor/petala ciclo:folha/petala",
  "rainha-sal": "ferrao:ferrao cristal:cristal/cristal pincas:pinca tempestade:vento/onda",
  "olho-branco": "bolas:floco/petala pisada:pata/cristal urro:uivo avalanche:floco/onda",
  khaled: "cortes:sabre danca:vento/onda miragem:lua/onda areia:vento",
  "velho-casco": "pinca:pinca canhoes:bala mare:onda/onda tranca:casco/petala",
  ferrugem: "salva:bala abordagem:gancho barris:barril/chama punho:punho/dente",
  "capitao-afogado": "ancora:ancora redemoinho:espiral/onda tentaculos:tentaculo/onda nevoa:cranio/petala",
  "presa-longa": "presas:presa deslize:floco quebra:cristal/cristal banho:onda/onda",
  "avo-trolls": "tronco:tronco montanha:pedra/racha ronco:vento/petala tremor:punho/racha",
  "grifo-serra": "penas:pena mergulho:garra/espinho vendaval:vento/onda tormenta:raio/cristal",
  "queimado-rei": "abraco:chama/chama pira:cranio/chama cinzas:fumaca/petala coroa:coroa/chama",
  "mestre-bigorna": "martelada:martelo/dente bigornas:bigorna fole:chama/chama tempera:martelo",
  "colosso-basalto": "punho:punho/racha colunas:coluna/cristal erupcao:chama/chama magma:fenda/chama",
  "rosa-brava": "cipo:raiz/espinho espinheiro:espinho/espinho perfume:fumaca/petala petalas:flor",
  "rei-gorila": "furia:punho salto:mao/racha tambor:tambor/onda ruinas:coluna",
  "porta-estandarte": "investida:lanca avante:escudo toque:bandeira fincar:bandeira/dente",
  "rei-ossudo": "maos:mao costelas:costela/espinho ossada:cranio sopro:vento/petala",
  centuriao: "pilo:lanca escudada:escudo legiao:espada testudo:escudo/dente",
  morvan: "passo:olho/petala maos:mao/chama veu:lua eclipse:lua/chama",
  camareiro: "reverencia:espada etiqueta:olho lustres:lustre/dente sino:sino/onda",
  "coracao-pedra": "batida:coracao/onda estilhacos:cristal/cristal fenda:fenda/racha fim:raio",
  // ---- Mina e Celeiro
  pavio: "marreta:martelo rola:barril pacote:barril/chama estopim:chama/chama",
  brandao: "picareta:picareta escora:tronco apito:uivo/onda desaba:pedra/racha",
  "cala-bico": "bicada:bico/espinho rasante:pena gaiola:gaiola revoada:corvo silencio:pena",
  "joao-palha": "ceifa:foice fardo:palha/espinho po:fumaca/petala roda:foice/dente fogo:chama/chama",
  barriguda: "roer:boca/espinho rolo:espiral rabo:rabo ninhada:pata/petala vomito:gota/petala",
  rangel: "alabarda:alabarda varre:alabarda fogo:flecha muralha:escudo/dente porta:tranca",
  // ---- Cripta
  elias: "vara:vela acende:vela/chama apaga:vento/petala cera:gota/petala noventa:vela",
  mortalha: "rasante:mariposa po:fumaca/petala enrola:casulo/teia mergulho:mariposa/petala larvas:ovo/petala chama:chama/chama",
  celestino: "baixos:nota/onda tenores:nota sopranos:raio pausa:pausa tutti:nota",
  honorio: "cajado:cajado turibulo:fumaca/onda penitencia:vela/chama absolvicao:mao/petala toques:sino/onda faltam:vela sua:vela/chama",
  // ---- Esconderijo
  trinco: "chave:chave porta:tranca cadeado:cadeado/dente tranca:cadeado molho:chave/dente silencio:grilhao",
  cunha: "concha:gota/chama carimbo:cunho troco:moeda/dente martelo:cunho forja:chama/chama",
  nalva: "certeiro:mira dois:flecha recua:pata costas:faca moeda:moeda/dente salva:flecha",
  brites: "estocada:pena-tinta saldo:livro cobranca:chave juros:moeda/dente tinta:gota/petala rubrica:pena-tinta liquida:livro",
  // ---- Fortim
  boldo: "tranca:tranca empurra:punho rebate:sino/onda escora:estaca/espinho rui:pedra/dente",
  sarnai: "lancadeira:losango urdume:losango lacada:laco/teia corta:tesoura fuso:espiral/teia fitas:losango/petala",
  baio: "disparada:ferradura coice:ferradura empina:ferradura/racha escuta:ouvido/onda estouro:ferradura",
  arslan: "sabre:sabre laco:laco degola:sabre arqueiros:flecha/espinho cerco:estaca/espinho carga:ferradura roda:sabre/onda palmos:pa",
  // ---- Moinho
  balbina: "sacode:peneira/petala rodopio:peneira nuvem:fumaca/petala faisca:chama/chama malha:peneira ensaca:saco/petala",
  casal: "rola:mo mordida:mo/dente puxa:espiral moi:boca/dente dentes:engrenagem moega:mo",
  cevado: "chupa:bagre barriga:bagre/onda bigodes:raio arroto:gota/petala remexe:onda/onda",
  // ---- Castelo dos Desertores
  fabricio: "romana:balanca/dente fatia:faca prateleira:queijo/racha conta:balanca/onda falta:prumo/racha racao:saco/petala tranca:cadeado/espinho",
  quadrado: "fecha:paves/dente avanca:paves/racha piques:alabarda/espinho meia-volta:paves/onda porcima:flecha/dente telhado:coluna/racha",
  anselma: "rufo:baquetas/onda batida:tambor/onda marcha:bota/dente turno:baquetas/racha alvorada:troma/chama recolher:lua/onda sempausa:tambor/dente",
  tomas: "estocada:espada conhecemos:olho/onda riscado:escudo/racha danca:espada/espiral alfinetes:alfinete/dente ponte:ponte/racha solta:grilhao/espinho",
  // ---- Casulos
  gaspar: "estala:chicote estica:fio/dente passo:laco/onda tranco:laco/racha torce:roda/onda no:no/espinho",
  quirino: "dentada:dentada semeia:dentada/dente rede:rede puas:estaca/espinho pio:uivo/onda todas:dentada/racha",
  rendeira: "apalpa:pata8 bilros:bilro ponto:teia/petala embala:casulo/petala cantiga:nota/onda guizo:sino/onda enxoval:teia/teia",
  leocadia: "flecha:flecha tres:flecha/dente apaga:lampiao/onda escuro:olho/racha dorme:casulo/teia vez:casulo/espinho quarenta:lampiao/chama",
  // ---- Serraria
  tiburcio: "vaivem:serra/dente tora:tronco po:fumaca/petala cunha:cunha/dente puxa:serra/onda racha:serra/racha",
  barroso: "chifrada:chifre volta:cascoboi/racha roda:roda/dente lampiao:chama/chama canga:canga/onda",
  dorvalina: "ronda:alabarda facho:lampiao/petala toque:trompa/onda curto:trompa/petala cerco:lanca/espinho apito:lampiao/dente",
  olegario: "enxo:enxo medida:compasso tampa:caixao/racha pregos:prego/espinho encomenda:caixao mae:raiz/espinho serra:serra/dente",
  damasia: "manivela:manivela fecha:tranca/dente desce:gota/onda contra:onda/onda lampiao:lampiao coroa:engrenagem/dente ar:onda/onda",
};
export interface Marca { d: string; b: Borda }
export const MARCAS: Record<string, Record<string, Marca>> = Object.fromEntries(
  Object.entries(M).map(([id, l]) => [id, Object.fromEntries(l.split(" ").map((q) => { const [g, r] = q.split(":"), [d, b] = r.split("/"); return [g, { d, b: b ? BORDA[b as keyof typeof BORDA] : 0 }]; }))]),
);
export const marcaDe = (chefe: string, golpe?: string): Marca | null => (golpe ? MARCAS[chefe]?.[golpe] ?? null : null);
