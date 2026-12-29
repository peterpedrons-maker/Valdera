// O som de cada golpe de chefe. A chave é o `id` do golpe em src/sim/data/chefes.ts; com ">" no fim, é a sequência dele (`then`).
// Receita como em sons.ts ("som@quando*volume^tom"), no instante em que o golpe cai. Golpe que cai em série (`wave`):
// antes do "|" toca só na primeira queda, depois do "|" toca em todas; sem "|", toca inteiro em todas.
// Regras: sai do que se vê (sino é sino, bala é canhão), a batida vem primeiro, e dois golpes do mesmo chefe nunca soam igual.
// tools/confere-sons.mjs barra a publicação se faltar algum ou se houver repetido.
export const DE_CHEFE: Record<string, Record<string, string>> = {
  // ---- cavernas do Vale
  "aranha-mae": { teia: "sopro*.6 fio^1.3 fio@.09*.8^1.5", bote: "chao casca@.05*.8^.8", fios: "gosma*.9^1.2 pancada@.02*.4 fio@.05*.5^1.4", ninhada: "ovo ovo@.1^1.2 ovo@.19*.9^.9 aranha@.25*.8^1.3" },
  "lobo-alfa": { cacada: "passo-corre*1.4 corte@.05 cao-rosna@.05*.8^.8", rasgo: "corte-forte mordida@.08", uivo: "lobo-uivo^.9 | sopro*.4", luar: "sagrado*.6^.8 | cristal*.7 sopro*.3" },
  "rei-sepulto": { golpe: "corte-forte^.85 chao*.7", cortejo: "racha pedra@.06^.7 ossos@.12*.6", decreto: "ossos estalo-osso@.07*.8 passo-terra@.1*1.4^.7", coroa: "racha^.8 coro@.05*.7^.8", "golpe>": "sagrado^.75 sino-grande*.6^.9" },
  // ---- Estrada e Morro
  varro: { triplo: "corte corte@.12^1.08 corte-forte@.24", fumaca: "sopro corte-forte@.06", flechas: "flechada flecha-passa*.6 flechada@.07*.8^1.1 flechada@.13*.7^.93", adagas: "ar*1.2^1.15 lamina@.02*.7^1.2 flechada@.08*.6^1.2" },
  capataz: { chicote: "chicote couro@.06*.7", bola: "corrente*.7 | ferro-cai chao*.5", pedreira: "desaba", ordem: "chicote^.85 ogro@.05 pisada@.12*.8" },
  "coveiro-mor": { cova: "racha^.9 madeira-quebra@.08*.6^.7", "terra>": "metal*.5^1.3 passo-terra@.03*2^.6 pedrinha@.1", terra: "metal*.6^1.2 passo-terra@.03*2^.55 sopro@.05*.4 pedra@.12*.5", enterro: "chao^.85 passo-terra@.08*2^.5 porta@.16*.6^.8", corvos: "revoada asas@.05 corvo@.1" },
  uivo: { dilacerar: "corte-forte corte@.09^.9 mordida@.18*.7", salto: "chao corte@.05 cao-rosna@.1^.7", uivo: "lobo-uivo^.72 vulto@.1*.5 | rajada*.35^.8", nevoa: "sopro*.8^.7 corte-forte@.05 cao-rosna@.12*.8^.75" },
  "boca-larga": { bocarra: "mordida^.75 pancada-forte*.8 gosma-viva@.1^.8", rolamento: "onda lava@.05 chao@.08*.8", rabo: "pancada-forte^.8 onda@.04*.7", mare: "onda^.75 gosma-viva@.08*.7^.7" },
  // ---- Altamonte, floresta e sal
  conde: { duelo: "corte lamina-canta@.05*.5", carga: "galope pancada-forte lamina@.06*.7", contradanca: "corte lamina@.08*.7 passo-pedra@.14*1.4", arrasta: "ar-pesado*1.2^.9 lamina-canta@.03*.4^.8 desaba@.05*.6" },
  broca: { perfurar: "desaba picareta@.05 metal@.08^.7", subsolo: "chao desaba@.05^.8 racha@.12", desmoronar: "pedra^.7 desaba*.7^1.1", tremor: "tremor ferro-cai*.5^.6 | chao*.5^.8" },
  galhada: { tronco: "madeira*1.4^.6 chao@.04*1.1^.7 passo-folhas@.06*1.6", investida: "tremor*.7 madeira-quebra@.04*1.1^.7 passo-folhas@.08*2", raizes: "racha^.8 range@.05^.7 passo-terra@.05*1.5^.7", chicote: "ar-pesado*1.3^1.1 madeira-quebra@.05*.8^1.2 passo-folhas@.04*1.8", florada: "passo-folhas*2 harpa*.4^1.2", ciclo: "madeira*.9^.6 range@.06*1.2^.6 harpa@.08*.4^.9" },
  "rainha-sal": { ancora: "ar-pesado*1.2^.8 metal@.05*1.1^.6 onda@.08*.7", arrasta: "racha^.8 metal*.8^.55 gelo-lasca@.06*1.2 pedrinha@.12", leque: "vidro^.9 gelo-lasca@.04*1.2 sopro@.06*.6", mare: "onda*1.4^.8 rajada@.05*.7 | onda^.7", estatua: "chao*1.1^.8 cristal@.05*.9 gelo-lasca@.1*.7", cheia: "onda*1.4^.65 cristal@.08*.6 rajada@.1*.6" },
  // ---- neve, deserto e mar
  "olho-branco": { bolas: "neve pancada*.7^.8", pisada: "urso*.8^.8 | pisada*1.3 neve@.03*.8", urro: "rugido^1.05 rajada@.08", avalanche: "neve^.7 desaba@.04^.75 rajada*.7^.8 tremor*.7", abraca: "pisada*1.1^.8 neve@.05*.8^.8 pano@.08*.6", carroca: "ar-pesado*1.1^.75 madeira@.05*1.1^.7 neve@.08*.6" },
  khaled: { cortes: "corte^1.1 corte@.07^1.2 corte@.14^1.05 lamina@.2*.6", danca: "corte*.9 lamina-canta@.05*.4 pano@.08", lanca: "ar-pesado*1.2^.8 metal@.05*.6^.7 madeira@.1*.6", marreta: "chao^.75 pedra@.03^.7 metal*.6^.6 tremor*.5", miragem: "sopro*.8^1.2 corte-forte@.05 lamina-canta@.1*.5", areia: "rajada^.9 passo-terra@.1*1.4^1.3" },
  "velho-casco": { pinca: "estalo-osso^.65 chao*.7 casca@.06^.7", canhoes: "canhao*.8 desaba@.05*.5", mare: "onda onda@.15*.6^.8", tranca: "porta^.7 ferro-cai@.04*.6 onda@.08*.6", "canhoes>": "canhao^.85 canhao@.12*.7^1.1 fogo-sopra@.1*.6" },
  ferrugem: { salva: "canhao^1.1 vapor@.12*.6", abordagem: "corda*1.2 corte-forte madeira@.07^.8 passo-madeira@.14*1.6", barris: "madeira-quebra explosao@.04*.8 fogo-arde@.2*.5", punho: "ferro-cai chao@.02 metal@.05^.7" },
  "capitao-afogado": { ancora: "ferro-cai^.75 corrente@.05^.75 onda@.08*.6", redemoinho: "onda^.7 | bolha*1.2^.7 agua-jorra*.7^.8", tentaculos: "tentaculo onda@.04*.8 gosma-viva@.12*.8^.75", nevoa: "sopro^.6 bolha@.06^.6 vulto@.1*.6^.8" },
  // ---- gelo e serra
  "presa-longa": { presas: "pancada-forte^.75 estalo-osso@.04*.7^.7 boi@.1*.6^.7", deslize: "neve^.75 pisada*1.4 gelo@.06*.6^.7", quebra: "gelo^.75 gelo-lasca@.06 racha*.7", banho: "onda gelo-lasca@.1^.9" },
  "avo-trolls": { tronco: "tronco^.85 pancada-forte*.8^.8", montanha: "desaba^.8 pedra@.04*.8^.7", ronco: "ronco^.85 rajada@.1*.6^.8", tremor: "tremor^.85 ogro@.05*.7^.75 | chao^.8 pedra@.05*.6^.75" },
  "grifo-serra": { penas: "asas flecha-passa@.03 corte@.05*.7^1.2", mergulho: "chao asas@.03*1.2 ave@.1^.75", vendaval: "asas^.85 rajada", tormenta: "raio trovao@.1*.5" },
  // ---- cinzas, forja e vulcão
  "queimado-rei": { abraco: "fogo-sopra^.85 fogo-arde@.1 morto@.06*.7^.85", pira: "fogo-sopra*.9 madeira-quebra@.03*.5 fogo-arde@.1*.5", cinzas: "sopro^.75 fornalha@.03*.8", coroa: "coro*.7^.75 | fornalha*.8 fogo-arde@.1*.5" },
  "mestre-bigorna": { martelada: "bigorna^.7 chao*.8 vapor@.12*.6", bigornas: "bigorna*.9^.75 fogo-sopra@.03*.9 ferro-cai@.05*.6", fole: "fornalha couro*1.2^.7 rajada*.4", tempera: "vapor bigorna@.02*.8 fogo-sopra@.06*.6" },
  "colosso-basalto": { punho: "chao^.7 desaba@.03^.8 lava@.1*.7", colunas: "racha^.7 pedra^.6 tremor*.6", erupcao: "explosao*.7^1.1 lava@.1 pedra@.15*.5", magma: "lava^.8 fornalha@.04 vapor@.15*.7" },
  // ---- selva
  "rosa-brava": { cipo: "chicote^1.1 passo-folhas@.05*1.6", espinheiro: "range^.9 madeira-quebra@.04*.8^1.2 passo-folhas@.08*1.6", perfume: "sopro*.6^1.3 harpa@.05*.6^.8", petalas: "corte^1.25 passo-folhas@.03*1.6^1.3 rajada*.5^1.2" },
  "rei-gorila": { furia: "pancada-forte pancada@.1^.85 pancada-forte@.2^.9 macaco@.15*.7^.7", salto: "chao^.8 passo-folhas@.05*2 macaco@.12^.68", tambor: "rugido*.8^1.1 | tambor pancada*.7^.7", ruinas: "desaba^.9 racha@.04*.8 pedra@.1*.7" },
  // ---- império
  "porta-estandarte": { investida: "passo-corre*1.4^.9 pancada-forte veste-ferro@.05", avante: "trompa*.8 | flechada*.8^.75 metal@.05*.7 ossos@.1*.5", toque: "corte^.85 pano@.02*1.4 lamina@.08*.5", fincar: "trompa^.9 madeira*1.2^.65 | metal*.7 ossos@.05*.8" },
  "rei-ossudo": { maos: "ossos^.85 racha@.03*.8", costelas: "estalo-osso^.75 ossos@.06^.75", "maos>": "estalo-osso^.6 estalo-osso@.07^.7 osso@.12", ossada: "osso^.8 ossos@.04*.6^1.1", sopro: "vulto^.75 rajada@.05*.7^.7" },
  centuriao: { pilo: "flecha-passa*.8^.75 flechada@.03^.7 madeira@.05*.7", escudada: "escudo^.8 pancada-forte@.01", legiao: "metal^.85 veste-ferro@.05 metal@.1*.8^.95", testudo: "escudo escudo@.08^.9 escudo@.15^1.08 porta@.18*.5", "legiao>": "homem-ataca homem-ataca@.05^.9 metal@.02 flechada@.08^.8 metal@.13*.8" },
  morvan: { passo: "vulto*.8^1.2 corte-forte@.05^.9", maos: "vulto^.8 tentaculo@.05*.7^.75", veu: "sopro^.8 sagrado@.05*.6^.68", eclipse: "coro^.68 gongo*.8^.7 | raio*.7^.75 vulto@.1*.6^.7" },
  camareiro: { reverencia: "corte talheres@.05*.8 sagrado@.08*.4^1.2", etiqueta: "talheres talheres@.1*.7^1.15 pega-vidro@.05", "etiqueta>": "talheres^.85 vidro-quebra@.08*.7", sino: "sino^1.3 sino@.3^1.3 sino@.6*.8^1.3 | sopro*.2^1.3", talheres: "talheres*1.3^1.1 ar@.03*.7^1.3 lamina-canta@.06*.4^1.3" },
  "coracao-pedra": { batida: "coracao", estilhacos: "cristal^.8 vidro-quebra@.03*.7^.85 racha*.5", fenda: "racha^.75 desaba@.05*.8 cristal@.1^.7", fim: "raio^.85 desaba@.05^.7 cristal@.12*.8^.7 tremor*.6^.8" },
  // ---- Mina do Corvo
  pavio: { marreta: "pancada-forte malho@.01^.8 pedra@.06*.7", rola: "tronco*.9^1.3 explosao@.04 pavio*.5", pacote: "explosao*.8^1.15 madeira@.02^.8 pedrinha@.15", estopim: "pavio explosao@.02*.6^1.25" },
  brandao: { picareta: "picareta metal*.8 pedra@.05", apito: "assobio^1.25 sino@.05*.7^1.2 assobio@.35^1.25", desaba: "desaba^.85 pedra@.08^.8 range@.03*.6^.8", golpeia: "picareta*1.3^.9 pedra@.03*1.1^.85 pedrinha@.08*.8" },
  "cala-bico": { bicada: "corte^.9 pancada@.02 corvo@.06^.7", rasante: "asas corte-forte@.04 rajada*.5", "bicada>": "mordida^.9 corte@.03 asas@.08*.8", revoada: "revoada^.95 asas@.02^.8 asa@.2*1.2", silencio: "cristal^.75 gelo@.03*.6^.8 coro*.3^.7", bicadas: "mordida*.8^1.3 corvo@.03*.6^1.1 corte@.02*.6^1.2" },
  // ---- Celeiro
  "joao-palha": { ceifa: "corte-forte palha@.04 lamina-canta@.05*.4^.9", fardo: "palha*1.2^.8 pancada-forte*.8^.85", po: "sopro palha@.05*.6 respira@.1*.8^.7", roda: "lamina-canta*.8^.8 | corte^.85 palha@.05*.6", fogo: "fogo-sopra palha@.03*.8 fogo-arde@.12" },
  barriguda: { roer: "mordida porco-guincha@.08*.6^.75", rolo: "pisada*1.4^.8 pancada-forte@.02^.85 palha@.05*.8", rabo: "chicote*.7^.75 pancada@.01^.85", ninhada: "rato rato@.12^1.2 rato@.22^.9 rato@.34^1.3", vomito: "vomito^.9 gosma@.12 palha@.05*.6" },
  rangel: { alabarda: "corte metal@.03*.6^1.1", varre: "corte-forte^.92 madeira@.03*.6 passo-madeira@.1*1.4", fogo: "besta*.8 flechada@.03 flechada@.09^1.1 madeira@.05*.6", "alabarda>": "passo-corre*1.4^.95 corte-forte metal@.05*.7", gira: "ar-pesado*1.1^.95 lamina@.03*.6^.85 | ar-pesado*1.1^1.02 veste-ferro@.03*.7", cruzada: "corte-forte*1.1^.92 escudo@.04*.8^.9 pedra@.06*.5" },
  // ---- Esconderijo dos Bandidos
  trinco: { chave: "pancada-forte corrente@.03*.8^.8 metal@.02*.6^.7", porta: "portao^.9 pisada*.8 pancada@.05", "tranca>": "chao portao@.03^.75 ferro-cai@.08*.8", silencio: "portao^.65 | chao*.7 corrente@.04*.7^.7", portada: "porta*1.3^.85 pancada-forte@.02*.9^.85 metal@.06*.6^.7", giro: "ar-pesado*1.3^.8 corrente@.03*.6^.9" },
  cunha: { concha: "lava fogo-sopra@.03 vapor@.1*.8", carimbo: "chao*1.1^.85 bigorna*.8^.8 metal@.05*.5^.8", troco: "lava*1.1^1.15 fogo-sopra@.02*.7^1.2 pancada@.04*.6", martelo: "malho bigorna@.02^.85 | tremor*.4", forja: "fornalha fogo-sopra@.05^.8 lava@.12*.7" },
  nalva: { certeiro: "besta flechada@.05", dois: "besta^1.1 besta@.14^1.05 flecha-passa@.06*.8", recua: "pano*.9 passo-corre@.04 rajada@.02*.6^1.4", "costas>": "besta^.85 flecha-passa@.03", salva: "arco-puxa*.6 | besta*1.1^.95 flecha-passa@.04*.8", rajada: "besta*1.1^1.12 ar@.02*.7^1.3 flechada@.07*.6" },
  brites: { estocada: "lamina-canta*.6 lamina@.02 corte@.05*.7", saldo: "corte*.9^1.25 papel@.04*.9 lamina@.06*.5^1.2", "cobranca>": "corte-forte lamina-canta@.03*.7^1.2 rajada@.05*.5", juros: "moedas*.8 sino@.02*.35^1.4 | moeda*.8^1.1", tinta: "vidro-quebra*.6 gosma@.03 papel@.08*.6", rubrica: "corte^1.2 papel@.04 lamina-canta@.06*.6^1.3", liquida: "passo-corre*1.3^1.2 corte@.04^1.2 papel@.1*.6" },
  // ---- Cripta da Vila Velha
  elias: { vara: "madeira^1.25 corte*.7^1.2 fogo-sopra@.04*.4^1.5", acende: "fogo-sopra*.9^1.35 madeira@.02*.8^1.25", apaga: "sopro^.85 vapor@.03*.7 rajada*.4^1.2", cera: "lava^1.15 gosma@.03 vapor@.08*.6", noventa: "coro*.5 | fogo-sopra*.9^1.2 cristal@.04*.6" },
  mortalha: { rasante: "asas^.75 rajada*.8^1.1 pano@.04*1.2", po: "asas*.7^1.1 sopro@.03 pedrinha@.1*.7^1.4", enrola: "pano*1.3^.85 fio@.05*.6^.8 pano@.12*1.1", "mergulho>": "chao asas@.02^.85 pano@.05", larvas: "pano*1.2 gosma-viva@.05*.8^1.3 casca@.12*.8^1.2 casca@.2*.7^1.4", chama: "asas^.95 fogo-sopra@.03*.7^1.3 vapor@.08*.4" },
  celestino: { baixos: "orgao^.5 | tremor*.4 chao*.6^.85", tenores: "orgao rajada@.04*.5", sopranos: "orgao*.6^2 vidro@.02 cristal@.04*.7^1.2", pausa: "livro-fecha*1.6^.8 porta@.02*.7 respira@.1*.8", tutti: "orgao^.67 coro@.03*.8" },
  honorio: { cajado: "pancada-forte madeira@.01^.75 pedra@.04*.7", turibulo: "corrente*.8^1.2 fogo-sopra@.02^.9 vapor@.08*.7", "absolvicao>": "sagrado^.7 chao coro@.05*.7^.8", toques: "sino-grande", faltam: "coro*.7^.75 | fogo-sopra^1.05 cristal@.03*.7^.85 chao@.02*.4", sua: "corrente*.8^1.2 fogo-sopra@.03*1.1", corrente: "corrente*1.2^1.1 fogo-sopra@.04*.6^1.2 metal@.1*.6^.8" },
  // ---- Fortim
  boldo: { tranca: "pancada-forte*.8 madeira*.8^.7", empurra: "porta^.85 pancada-forte@.01*.8 grito-h@.06*.6^.8", rebate: "sino-grande gongo*.5 | sino*.7", escora: "tronco*1.1^.75 chao@.02 madeira@.06*.7^.7", "tranca>": "tronco^.8 chao*.8 corrente@.08*.7", rui: "desaba porta*.7^.75 madeira-quebra@.06*.7" },
  sarnai: { lancadeira: "fio madeira*.6^1.4 flecha-passa*.5^1.3", urdume: "fio^.85 fio@.05^1 fio@.1^1.15 madeira@.14*.6^1.2", lacada: "corda*1.3 fio@.04^.75", "corta>": "tesoura tesoura@.09^.85 fio@.12^1.5", fuso: "range*.8^1.3 corte*.7^1.2 fio@.06*.6^1.2", fitas: "fio*1.3^.9 ar@.03*.9 pano@.06*.6" },
  baio: { disparada: "galope chao*.6 cavalo-bufa@.1", coice: "coice coice@.08^.9 pancada-forte*.6", empina: "coice^.75 chao*.8 cavalo@.05*.8", escuta: "cavalo^.8 coice@.03^.8 chao@.05*.9", estouro: "galope^.9 galope@.09*.8^1.08 tremor*.5" },
  arslan: { sabre: "corte^1.08 lamina-canta@.03*.6^1.1", laco: "corda*1.4^.9 couro@.04 fio@.06*.7^.7", "degola>": "corte-forte^.95 lamina@.04*.7 galope*.6", arqueiros: "trompa*.7^1.1 | arco*.5 flechada@.03 flechada@.09*.8^1.1", "carga>": "galope^1.05 corte-forte@.02 cavalo@.08*.7", roda: "corte*.9^1.12 coice*.7", palmos: "passo-terra*2^.5 corte-forte@.02*.9^.85 desaba@.04*.6", cerca: "galope*.9^1.1 corte@.04*1.1^.92 | corte*1.1^.92 ar@.02*.8" },
  // ---- Moinho Submerso
  balbina: { sacode: "pano*1.3 madeira*.6^1.3 pano@.12^1.2 palha@.05*.7", rodopio: "madeira^1.25 corte@.02*.6^1.3 pano@.05*.6", nuvem: "palha*1.2^.8 sopro@.03*.7^.8 pano@.06*.6^.7", "faisca>": "explosao fogo-sopra@.03^.85 pedrinha@.14*.7", ensaca: "mulher-ataca*.7^1.05 | chao*.7^.9 palha@.02 pano@.05*.7", pa: "madeira*1.1^.9 palha@.02*1.1 metal@.03*.5^1.1" },
  casal: { rola: "racha^.6 tremor*.6 pedra@.08^.6 madeira-quebra@.15*.5^.7", mordida: "racha^.75 pedra*1.2^.55 ferro-cai@.05*.6^.7", puxa: "range*1.2^.6 pedra@.05*.8^.5 pedrinha@.12 sopro@.02*.5^.6", "moi>": "desaba*.8^.8 osso@.05 estalo-osso@.12*.8 racha@.18*.6^.6", dentes: "madeira*1.2^.6 madeira-quebra@.03*.8^.8 metal@.07*.5^.7", moega: "tronco*.9^.6 pedra@.03*1.1^.7 desaba@.06*.6^.8" },
  cevado: { chupa: "respira*1.4^.6 gosma-viva@.05^.7 bolha@.12^.7", barriga: "pancada-forte^.65 onda@.03 agua-jorra@.08*.7^.8", bigodes: "raio*.8^1.2 cristal@.04*.5^1.4 onda@.06*.5", arroto: "vomito^.6 bolha@.08^.8 bolha@.18*.7^.65", remexe: "onda^.75 gosma-viva@.07*.8^.6 tremor@.02*.4" },
  damasia: { manivela: "corte*.7^.85 pancada-forte@.03*.8 metal@.05*.7^.85", fecha: "onda*1.1^.8 agua-jorra@.05*.9", "desce>": "agua-jorra*1.2 onda@.04^.8 porta@.02*.7^.65", contra: "onda^1.05 agua-jorra@.05*.6 passo-agua@.14", lampiao: "fogo-sopra*.9^1.15 vidro@.04*.6 ferro-cai@.08*.4^1.4", coroa: "ar-pesado*1.2^.75 corrente@.03*.7 agua-jorra@.05*.7", ar: "respira*1.3^.8 | onda^.65 agua-jorra@.06^.75 bolha@.2*.8" },
  enfarinhado: { "": "madeira*.9^1.05 palha@.03*.8 sopro@.02*.4" },
  ensacadora: { "": "chao*.6^1.1 palha@.02^.95 pano@.05*.8" },
  "bagre-andejo": { "": "raio*.6^1.5 bolha@.04*.8 cristal@.03*.35^1.6" },
  // ---- Casulos do Breu: corda, fio e guizo
  gaspar: { estala: "chicote*1.2 couro@.03*.5", estica: "corda*1.3 fio@.03*.8^.7 chao@.05*.6", passo: "corda*1.1^.8 passo-madeira@.04*1.2 passo-madeira@.16*1.1^.9", "tranco>": "pancada-forte*1.1^.85 chicote@.02*.8^.8 chao@.05*.8", torce: "range*1.2^1.2 corda@.04*.6^1.3 | madeira*.8^1.1 corda@.03*.4^1.4", no: "corda*1.3^.65 fio@.03*.9 fio@.12*.7^1.3" },
  quirino: { dentada: "armadilha*1.2 corte@.03*.7", semeia: "armadilha*.9^1.15 passo-terra@.04*.8", rede: "pano*1.3^.8 corda@.04*.8^1.1 chao@.08*.4", "puas>": "madeira-quebra*1.2 passo-terra@.02*1.4^.7 corte@.05*.5^.8", pio: "assobio*1.1^1.2 coruja@.12*.7^1.3", todas: "armadilha*1.1^.85 corrente@.04*.5 | armadilha*.7^1.1" },
  rendeira: { apalpa: "pisada*.8^1.4 casca@.03*.8^.8 casca@.09*.6", bilros: "casca*1.2^.7 chao@.02*.6 fio@.05*.5", ponto: "fio*1.2^1.2 fio@.05*.9^1.5 fio@.1*.7^1.8", embala: "pano*1.1^.9 fio@.05*.8^.9 gosma@.08*.4", "cantiga>": "harpa*.8^.7 sopro@.02*.7^.8 vulto@.05*.3^1.3", guizo: "sino*.5^1.7 galope@.02*.8^1.3 casca@.06*.8^.7", enxoval: "fio*1.1^.7 pano@.04*1.0^.8 aranha@.08*.5^.7" },
  leocadia: { flecha: "arco*1.2 flecha-passa@.03 flechada@.08*.7", tres: "arco*1.2^.9 flecha-passa@.02^1.15 flecha-passa@.05^.95 flechada@.09*.7^1.1", apaga: "sopro*1.5^.8 fogo-sopra@.02*.6^.7", "escuro>": "arco*1.1^.8 flechada@.03*1.2^.85 lamina-canta@.05*.4", dorme: "pano*.9^1.1 fio@.04*.8 cura@.05*.3^.7", vez: "coracao*1.2^.8 pano@.06*.9^.7 respira@.1*.8^.8", quarenta: "arco-puxa*.9 | flechada*.9^1.05 flecha-passa@.03*.7 madeira@.05*.4" },
  cordoeira: { "": "fio*1.1 corda@.03*.6^1.3" },
  "cacador-dormindo": { "": "arco*1.1 flecha-passa@.03*.8 fio@.05*.5^1.2" },
  armadeiro: { "": "armadilha*1.1 passo-terra@.03*.6" },
  "carretel-solto": { "": "tronco*.8^1.3 corda@.03*.6^1.2" },
  // ---- Castelo dos Desertores: ferro de balança, comida seca, escudo com escudo, tambor de couro e a corrente da ponte
  fabricio: { romana: "corrente*.9^1.15 pancada-forte@.03^.9 metal@.05*.8^.75", gancho: "corrente*1.3 ar@.02 metal@.08*.7^1.2 corrente@.16*.9^.85", "facao>": "corte-forte*1.1^.95 mordida@.05*.5^.9", barriga: "passo-corre*1.6^.7 pancada-forte@.1*1.2^.7 veste-ferro@.12*.8", giro: "corrente*1.1^.9 | ar-pesado*1.2^.8 ferro-cai@.04*.5^.9", brasa: "metal*.7^.8 fogo-sopra@.04*1.1 fogo-arde@.15*.6", fatias: "corte*1.1^1.1 lamina@.05*.6^.9" },
  quadrado: { fecha: "escudo*1.3 escudo@.05*1.1^.9 passo-pedra@.02*1.6", avanca: "passo-pedra*2^.8 passo-pedra@.14*2^.75 escudo@.2*1.3^.8 pancada-forte@.22", piques: "madeira*1.2 lamina@.03 corte@.05*.7^1.1", "meia-volta": "veste-ferro*1.4 corte-forte@.05 escudo@.1*.6^1.15", porcima: "besta*1.1 | flecha-passa*.5 flechada@.03*.8", telhado: "escudo*1.4^.7 chao@.03*1.1^.85 passo-pedra@.05*1.4" },
  anselma: { rufo: "tambor*.8^1.35 tambor@.07*.6^1.45", batida: "tambor*1.5^.9 chao@.02*.4", marcha: "tambor*1.1^1.1 passo-pedra@.02*2 passo-pedra@.16*1.8^.9", turno: "tambor*1.2^.85 chao@.03*.5", alvorada: "trompa*.8^1.15 tambor@.02*1.3^.8 | tambor@.04*1.1^1.2", "recolher>": "tambor*1.2^.7 rajada@.05*.5^.9", sempausa: "tambor*1.1^1.1 tambor@.09*.9^1.2 rajada@.03*.4^1.1" },
  tomas: { estocada: "corte^1.12 lamina-canta@.04*.6", conhecemos: "sino*.35^.7 rajada*.9^.9 porta@.05*.8^.7", riscado: "ar-pesado*1.3 escudo@.05*1.2^1.15 metal@.08*.6", danca: "passo-madeira*1.3 corte@.04^1.2 pano@.09*.8 | passo-madeira*1.2^1.1 lamina@.04*.8^1.2", travessia: "passo-corre*1.5^1.1 corte@.06*1.1^1.05 lamina-canta@.12*.5^1.1", ponte: "ar-pesado*1.2^.85 corte-forte@.03*1.1^.85 chao@.07*.7", solta: "corrente*1.5^.8 | corrente*1.1^.9 ferro-cai@.03*.8" },
  "sentinela-cerco": { "": "escudo*1.3 veste-ferro@.03*.7" },
  piqueiro: { "": "corte*1.1^.95 madeira@.02*.7" },
  "besteiro-seteira": { "": "besta*1.3 flecha-passa@.03 flechada@.07*.7" },
  racionado: { "": "couro*1.1 pega-pano@.04*1.1" },
  caldeireiro: { "": "lava*1.1 fogo-sopra@.03*.9 metal@.02*.5^.8" },
  "ganso-guarda": { "": "pato*1.1^.62 asa@.03*.6" },
  "escorpiao-muralha": { "": "arco*1.4^.6 madeira@.02*1.2^.7 flechada@.06*1.1^.75" },
  // ---- Poços de Ferrovale: viga em pedra, fogo de fornalha, casca de ferro e a garganta dela
  "dois-turnos": { viga: "ar-pesado*1.3^.75 tronco@.03*1.2^.85 chao@.05*.8", pilao: "ferro-cai*1.1^.7 chao@.02*.9^.9 pedrinha@.1*.8", vizinho: "pisada*1.4^.75 tremor@.02*.5 | pisada*1.3^.85", mudanca: "tronco*1.2^.95 madeira-quebra@.08*.8 ogro@.02*.6^.8", discussao: "ogro*1.1^.75 ogro@.12*.9^.95 | rajada*.5^.9 ogro-dor@.03*.5^.8", "hora-extra": "sino-grande*.6^.8 tronco@.04*1.1^.7 | ar-pesado*1.2^.8 pedra@.05*.7^.8" },
  fornalho: { unhada: "corte-forte*1.1^.85 fogo-sopra@.02*.8^1.2", boca: "fornalha*1.3 fogo-sopra@.03*1.1^.75 fogo-arde@.2*.5", vem: "corrente*1.3^.8 fogo-sopra@.06*.7^.9 metal@.12*.6^.7", "abraco>": "fogo-sopra*1.2^.65 pancada-forte@.03*1.1^.7 vapor@.12*.7", salto: "chao*1.3^.75 explosao@.02*.6^.85 fogo-arde@.1*.6", linguas: "fogo-sopra*1.1^1.05 fornalha@.04*.5^1.2", escancara: "portao*1.1^.8 fornalha@.04*1.2^.8 | fogo-sopra*1.1^.85 lava@.05*.7" },
  "mil-rebites": { bote: "galope*1.2^1.4 metal@.05*.8^.8 casca@.09*1.1^.7", pinca: "tesoura*1.3^.6 metal@.03*.9^.9", mergulha: "desaba*1.1^.95 passo-terra@.05*1.8^.6 casca@.12*.8^.8", rebites: "besta*1.1^1.2 metal@.02*.8^1.3 metal-cai@.09*.6^1.3", "cem-pernas": "casca*1.3^.9 casca@.06*1.1^1.1 pedra@.03*.7", veio: "racha*1.1^.8 | ferro-cai*1.2^.9 pedrinha@.06*.8" },
  "dona-cinza": { mordida: "mordida*1.3^.6 dragao@.02*.6^1.1", sopro: "dragao*1.1 fogo-sopra@.05*1.3^.65 fornalha@.1*1.1^.8 lava@.25*.6", cauda: "ar-pesado*1.5^.6 chao@.05*1.2^.7 desaba@.08*.6", queixo: "pancada-forte*1.4^.55 pedra@.03*1.1^.6 tremor@.02*.5", voo: "asas*1.4^.55 chao@.03*1.4^.6 tremor@.05*.8", "vendaval>": "asas*1.3^.6 rajada@.03*1.1^.7", chove: "dragao*.9^.8 | fogo-sopra*.9^1.1 pedra@.03*.6^1.1", ponta: "fornalha*1.3^.7 fogo-sopra@.04*1.2^.8 | fogo-sopra*1.2^.72 fogo-arde@.1*.7" },
  foguista: { "": "metal*.7^1.1 fogo-sopra@.03*.8^1.1 pedrinha@.08*.7" },
  "goblin-porta": { "": "portao*.9^1.2 escudo@.02*1.1^.8" },
  "troll-carga": { "": "tronco*1.2^.8 chao@.04*.8 ogro@.02*.5^.85", entulho: "desaba*.9^1.1 pedra@.04*1.1^.8" },
  diabrete: { "": "fogo-sopra*.9^1.5 passo-corre@.02*1.2^1.3" },
  "salamandra-caldeira": { "": "vapor*1.1 fogo-sopra@.03*.7^1.25" },
  "lacraia-ferro": { "": "casca*1.2^1.1 metal@.03*.6^1.3" },
  "draco-cinza": { "": "fogo-sopra*1.2^.8 draco@.02*.7^.8 fogo-arde@.15*.5", rabada: "ar-pesado*1.3^.8 chao@.04*.9^.9" },
  // ---- Serraria Velha: a serra é serra de verdade
  tiburcio: { vaivem: "serra*1.3 corte@.02*.5", tora: "tronco*1.1^.85 chao@.05*.8 madeira-quebra@.1*.6", po: "palha*1.3 serra@.02*.5^1.2 sopro@.04*.4", cunha: "batida*1.2 madeira-quebra@.03 ferro-cai@.06*.4^1.2", puxa: "serra*1.2^.75 range@.06*.8 sopro@.02*.5", "racha>": "madeira-quebra*1.3^.8 serra@.03^.9 tronco@.06*.7" },
  barroso: { chifrada: "pancada-forte^.8 cavalo-bufa@.02^.7", volta: "galope^.72 chao@.04*.9^.75 boi@.08*.7^.8", roda: "tronco^.75 range@.04^.75 madeira@.09*.8^.7", lampiao: "fogo-sopra*1.2 vidro-quebra@.03*.7 lava@.06*.6", canga: "tremor*.8 corrente@.03*.7^.8 | chao*1.1^.7 madeira@.04*.7^.7" },
  dorvalina: { ronda: "corte*1.1^.94 lamina@.05*.6", facho: "fogo-sopra*.8^1.3 vidro@.03*.5 ferro-cai@.06*.35^1.5", toque: "trompa^.8 sopro@.02*.5", "curto>": "trompa^1.2 pancada-forte@.02*.7", apito: "trompa*.9^1.05 | fogo-sopra*.7^1.2 metal@.04*.4", varre: "ar-pesado*1.1^1.1 lamina-canta@.03*.4^.9 corte@.05*.8^.9" },
  olegario: { enxo: "corte*.9^1.1 madeira@.02*.8^1.15", medida: "lamina*.9^1.2 madeira@.03*.8^1.3 madeira@.09*.6^1.4", "tampa>": "chao*1.2^.9 madeira-quebra@.02*.9^.75", pregos: "ar*1.1^1.2 metal*.7^1.35 flechada@.06*.7^1.3", encomenda: "batida*1.1^.8 madeira-quebra@.03*1.1^.9 chao@.04*.6", mae: "range*1.4^.6 madeira-quebra@.03^.75 passo-terra@.05*1.6^.6", serra: "serra*1.4^.85 tronco@.05*.6" },
  serrador: { "": "serra corte@.02*.4" },
  breeiro: { "": "lava*1.1 fogo-sopra@.02*.7 gosma@.04*.6" },
  "vigia-dentro": { "": "corte*.9^1.05 lamina@.04*.5" },
  "serragem-viva": { "": "palha*1.2^1.1 sopro@.02*.6" },
  "lamina-solta": { "": "lamina-canta*.7 serra@.02*.7^1.25" },
  "caixao-raiz": { "": "range*1.2^.7 passo-terra@.03*1.5^.7", },
  // ---- gente comum com golpe de objeto (sem `id`)
  "carcereiro-falso": { "": "corrente^1.1 pancada@.02*.7^.9 metal-cai@.1*.4^1.2" },
  "goblin-neve": { "": "ar-pesado*.8^1.15 madeira@.1*.7^1.1" },
  "besteiro-tocaia": { "": "besta^.95 flecha-passa@.03*.8 flechada@.09*.6" },
  moedeiro: { "": "lava^1.1 fogo-sopra@.02*.7^1.1 vapor@.09*.6" },
  barrileiro: { "": "madeira-quebra^1.1 explosao@.03*.8^1.2" },
  "carregador-soterrado": { "": "pedra*1.3^.75 desaba@.02*.7^1.1" },
  "lacador-forasteiro": { "": "corda*1.3 fio@.03*.6^.8" },
  "tecela-forasteira": { "": "fio*.9^1.1 pano@.03" },
};
