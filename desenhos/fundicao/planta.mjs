// FUNDIÇÃO DO REI MORTO (masmorra de grupo, nível 22): só o DESENHO. Não está ligada ao jogo.
// Mesmos nomes de campo de src/sim/data/aqueduto.ts, pra virar AndarMina sem retrabalho. Norte é z pequeno.
export const FS = 48;
const vao = () => { const o = new Uint8Array(FS * FS); const pinta = (v) => (...l) => l.forEach(([a, b, c, d]) => { for (let z = b; z <= d; z++) for (let x = a; x <= c; x++) o[z * FS + x] = v; }); return { o, sala: pinta(1), fecha: pinta(2) }; };

function oficina() {
  const { o, sala, fecha } = vao();
  sala([16, 41, 32, 46], [22, 39, 26, 40]); // 1 pátio da sucata, e a boca
  sala([33, 43, 34, 44], [35, 41, 39, 46]); // segredo do pátio
  sala([13, 22, 34, 38]); // 2 o poço do molde
  sala([2, 23, 10, 37], [11, 33, 12, 36], [4, 21, 8, 22], [2, 6, 15, 20], [13, 21, 15, 21]); // 3 e 4: ala do barro, e a volta pro poço
  sala([37, 23, 45, 37], [35, 33, 36, 36], [39, 21, 43, 22], [32, 6, 45, 20], [32, 21, 34, 21]); // 5 e 6: ala do fogo, e a volta
  sala([22, 20, 26, 21], [18, 7, 29, 19], [22, 2, 26, 6]); // 7 casa da corrida, e a escada
  fecha([17, 22, 21, 33], [27, 22, 30, 33]); // o poço, dos dois lados do corpo
  fecha([4, 30, 5, 31], [7, 27, 8, 28], [2, 26, 3, 26]); // estantes de moldes: tapam a vista de quem atira
  fecha([45, 25, 45, 27], [45, 30, 45, 32]); // os foles, na parede
  fecha([8, 6, 9, 6], [36, 6, 38, 6], [40, 6, 42, 6]); // fornos
  fecha([16, 41, 18, 42], [30, 45, 32, 46]); // montes de sucata
  return {
    id: "oficina", sub: "A oficina · 1º nível", levels: [22, 23], open: o, up: [24, 46], down: [24, 3],
    salas: [
      { id: "boca", nome: "O poço do molde", n: 2, area: [13, 34, 34, 38] },
      { id: "formas", nome: "Sala das formas", n: 3, area: [2, 23, 10, 37], portao: [4, 21, 8, 21] },
      { id: "metades", nome: "Casa do barro", n: 4, area: [2, 6, 15, 20], portao: [13, 21, 15, 21], corre: "as pernas" },
      { id: "foles", nome: "Sala dos foles", n: 5, area: [37, 23, 45, 37], portao: [39, 21, 43, 21] },
      { id: "forno", nome: "Casa do fogo", n: 6, area: [32, 6, 45, 20], portao: [32, 21, 34, 21], corre: "o peito e o rosto" },
      { id: "corrida", nome: "Casa da corrida", n: 7, area: [18, 7, 29, 19], portao: [22, 6, 26, 6] },
    ],
    trancas: [{ id: "corpo", precisa: ["metades", "forno"], area: [22, 22, 26, 33] }], // só dá pra pisar quando as duas alas correram e o bronze esfriou
    zones: [
      { sala: "boca", mix: [["concheiro", 3], ["foleiro", 1]], x: 24, z: 35 },
      { sala: "formas", mix: [["oleiro", 2], ["atira-barro", 2]], x: 6, z: 24 },
      { sala: "metades", mix: [["metade-esquerda", 1], ["metade-direita", 1]], x: 8, z: 11, boss: true, levels: [23, 23] },
      { sala: "foles", mix: [["concheiro", 2], ["foleiro", 2]], x: 41, z: 24 },
      { sala: "forno", mix: [["dona-malho", 1]], x: 39, z: 11, boss: true, levels: [23, 23] },
      { sala: "corrida", mix: [["refugo", 2], ["concheiro", 1], ["foleiro", 1]], x: 24, z: 10 },
    ],
    segredos: [{ o: "a panela", x: 38, z: 43 }, { o: "o chocalho", x: 2, z: 23 }, { o: "a chave", x: 44, z: 36 }],
  };
}

function poco() {
  const { o, sala, fecha } = vao();
  sala([20, 2, 28, 8]); // 8 patamar
  sala([29, 3, 46, 7]); // 9 corredor do rescaldo
  sala([41, 8, 44, 9], [35, 10, 46, 24]); // 10 sala das cabeças
  sala([39, 25, 43, 26], [36, 27, 46, 38]); // 11 casa dos cinzéis
  sala([38, 39, 42, 40], [16, 40, 42, 46]); // 12 mesa do acabamento
  sala([14, 42, 15, 44], [1, 40, 13, 46], [5, 38, 9, 39], [1, 23, 13, 37]); // 13 a primeira prova (fora do caminho)
  sala([23, 36, 26, 39], [16, 16, 33, 35]); // 14 o fundo do poço
  fecha([22, 20, 27, 28]); // o molde aberto, vazio, no meio da arena
  fecha([46, 12, 46, 22], [35, 13, 35, 15], [35, 20, 35, 22]); // prateleiras de cabeças
  fecha([39, 32, 40, 33], [20, 43, 21, 43], [31, 43, 32, 43]); // bancadas
  return {
    id: "poco", sub: "O fundo do poço · 2º nível", levels: [23, 24], open: o, up: [24, 3], down: null,
    salas: [
      { id: "cabecas", nome: "Sala das cabeças", n: 10, area: [35, 10, 46, 24], portao: [39, 25, 43, 25] },
      { id: "cinzeis", nome: "Casa dos cinzéis", n: 11, area: [36, 27, 46, 38], portao: [38, 39, 42, 39] },
      { id: "acabamento", nome: "Mesa do acabamento", n: 12, area: [16, 40, 42, 46], portao: [23, 37, 26, 37] },
      { id: "prova", nome: "A primeira prova", n: 13, area: [1, 23, 13, 37], opcional: true },
      { id: "rei", nome: "O fundo do poço", n: 14, area: [16, 16, 33, 35], fim: [24, 33] },
    ],
    trancas: [],
    correntes: [[32, 3, 33, 7], [37, 3, 38, 7], [42, 3, 43, 7]], // 9: metal que atravessa o corredor, uma de cada vez
    zones: [
      { sala: "cabecas", mix: [["refugo", 2], ["cinzeladora", 2]], x: 41, z: 19 },
      { sala: "cinzeis", mix: [["cinzeladora", 3], ["concheiro", 1]], x: 42, z: 36 },
      { sala: "acabamento", mix: [["refugo", 1], ["cinzeladora", 1], ["foleiro", 2]], x: 28, z: 44 },
      { sala: "prova", mix: [["primeira-prova", 1]], x: 7, z: 28, boss: true, opcional: true, levels: [24, 24] },
      { sala: "rei", mix: [["rei-de-bronze", 1]], x: 24, z: 18, boss: true, levels: [25, 25] },
    ],
    segredos: [{ o: "a ferradura", x: 45, z: 28 }, { o: "o dedal", x: 2, z: 45 }],
  };
}
export const ANDARES = [oficina(), poco()];
