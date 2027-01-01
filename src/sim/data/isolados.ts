import { doNivel } from "./versoes";
import type { Mapa } from "./passagens";
import type { SpawnZone } from "./spots";

// FEROZES (REGRAS.md, "Ferozes"): pra quem prefere lutar um contra um. Um bicho sozinho em cada lugar, que cai e volta ali mesmo. O próximo fica a mais de 55 passos:
// como ele larga a 26 da casa, não dá pra juntar dois (foi o pedido do dono, 31/12: com seis por lugar, dava). Os lugares foram achados no chão de verdade (a pé desde a
// cidade, com folga em volta, longe de spot, gente, gruta e passagem) e tools/confere-spots.ts confere tudo de novo a cada mudança. Ficam fora das listas de spot de cada
// mapa de propósito: o cenário se monta por elas, e aqui nada muda de lugar
const f = (monster: string, levels: [number, number], ...onde: [number, number][]): SpawnZone[] => onde.map(([x, z]) => ({
  monster, x, z, radius: 9, groups: 1, groupSize: [1, 1], respawn: 12, levels, feroz: true,
  spot: { id: `f-${monster}-${Math.abs(x)}-${Math.abs(z)}`, name: `${doNivel(monster, (levels[0] + levels[1]) / 2).name} Feroz`, lider: "", renda: "equip", modo: "cuidado", dica: "Fica sempre sozinho, bate forte e aguenta muito. Volta no mesmo lugar logo depois de cair." },
}));
export const ISOLADOS: Record<Mapa, SpawnZone[]> = {
  vale: [
    ...f("raposa", [3, 4], [-210, 418], [-254, 378]),
    ...f("vespa-trigal", [4, 6], [22, 314], [-18, 358]),
    ...f("lobo", [5, 7], [-50, 138], [-54, 78]),
    ...f("javali", [8, 10], [-386, -34], [-330, -18]),
    ...f("aranha", [10, 12], [-334, -302], [-298, -354]),
    ...f("urso", [12, 14], [-142, -314], [-82, -342]),
  ],
  estrada: [
    ...f("cao-selvagem", [12, 13], [-152, -952], [-148, -1012]),
    ...f("gaviao-estrada", [13, 15], [296, -1040], [348, -1012]),
    ...f("esqueleto", [14, 16], [-148, -1084], [-100, -1048]),
    ...f("bode", [16, 17], [-292, -1140], [-276, -1196]),
    ...f("mula", [17, 19], [-164, -1436], [-180, -1492]),
  ],
  morro: [
    ...f("bode", [16, 17], [-208, -2144], [-156, -2172]),
    ...f("rocha-rolante", [18, 19], [-212, -2236], [-156, -2252]),
    ...f("ogro", [19, 21], [104, -2416], [132, -2364]),
    ...f("ogro-atirador", [20, 22], [-292, -2456], [-236, -2440]),
    ...f("mastim-cela", [23, 24], [-144, -2656], [-200, -2672]),
  ],
  baixada: [
    ...f("cera-viva", [20, 21], [4, -3436], [-52, -3420]),
    ...f("abobora", [21, 22], [-72, -3356], [-88, -3300]),
    ...f("aldeao-corrompido", [22, 23], [104, -3484], [160, -3468]),
    ...f("corvo", [22, 24], [260, -3368], [316, -3352]),
    ...f("lobo-negro", [25, 27], [332, -3736], [276, -3720]),
  ],
  breu: [
    ...f("morcego-tronco", [25, 27], [-108, -4520], [-44, -4516]),
    ...f("lenhador-perdido", [26, 28], [108, -4500], [72, -4548]),
    ...f("cogumelo", [28, 29], [-140, -4820], [-148, -4760]),
    ...f("viuva-cinza", [30, 31], [-160, -5044], [-116, -5084]),
    ...f("lobo-negro", [31, 32], [20, -4856], [64, -4896]),
  ],
  brejo: [
    ...f("mosquito", [28, 29], [-260, -6168], [-204, -6152]),
    ...f("sanguessuga", [29, 30], [-196, -6312], [-180, -6256]),
    ...f("lagarto-brejo", [30, 31], [136, -6120], [96, -6164]),
    ...f("bagre-andejo", [32, 34], [28, -5832], [-16, -5872]),
    ...f("sapo-boi", [34, 35], [148, -5752], [132, -5696]),
  ],
  altamonte: [
    ...f("desertor", [30, 32], [88, -6976], [104, -6920]),
    ...f("mastim", [32, 33], [24, -6952], [-32, -6968]),
    ...f("arqueiro-desertor", [33, 34], [296, -7156], [312, -7100]),
    ...f("falcao-caca", [35, 36], [-104, -7288], [-120, -7232]),
    ...f("touro", [36, 37], [-304, -7352], [-248, -7368]),
  ],
  ferrovale: [
    ...f("goblin", [40, 41], [292, -8204], [236, -8220]),
    ...f("morcego-cego", [41, 42], [-68, -8100], [-52, -8156]),
    ...f("toupeira", [43, 44], [-264, -8100], [-248, -8156]),
    ...f("lampiao", [44, 46], [-276, -8284], [-292, -8228]),
    ...f("escoriano", [45, 47], [188, -8556], [244, -8540]),
  ],
  floresta: [
    ...f("galhudo", [32, 33], [80, -9320], [136, -9304]),
    ...f("lodo-musgo", [33, 34], [104, -9424], [132, -9372]),
    ...f("tronco-vivo", [34, 35], [196, -9432], [180, -9488]),
    ...f("troll-raiz", [34, 35], [-300, -9384], [-316, -9328]),
    ...f("vigia-pedra", [37, 38], [-92, -9660], [-40, -9688]),
  ],
  salinas: [
    ...f("encrostado", [36, 37], [320, -10664], [280, -10708]),
    ...f("olho-vidro", [37, 38], [80, -10592], [136, -10576]),
    ...f("diabrete-seco", [38, 39], [-52, -10712], [4, -10728]),
    ...f("viuva-cais", [39, 40], [200, -10912], [256, -10896]),
    ...f("ferrao-sal", [40, 41], [296, -10948], [316, -10892]),
  ],
  passo: [
    ...f("gargula-passo", [40, 41], [124, -11776], [140, -11832]),
    ...f("bloco-vivo", [41, 42], [-56, -11848], [-112, -11832]),
    ...f("goblin-neve", [42, 42], [296, -11836], [240, -11852]),
    ...f("garra-branca", [44, 44], [308, -11944], [348, -11900]),
    ...f("sineiro-gelo", [44, 45], [56, -12008], [72, -12064]),
  ],
  garganta: [
    ...f("saqueador", [42, 43], [228, -13484], [244, -13540]),
    ...f("lanceiro-saqueador", [43, 44], [300, -13392], [284, -13448]),
    ...f("serpe-areia", [44, 45], [324, -13332], [268, -13316]),
    ...f("besta-carga", [45, 45], [-180, -13352], [-196, -13296]),
    ...f("atirador-funda", [47, 47], [-300, -13252], [-272, -13200]),
  ],
};
