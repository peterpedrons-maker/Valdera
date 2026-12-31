// FUNDIÇÃO DO REI MORTO (masmorra de grupo, nível 22). Planta feita à mão; o desenho inteiro está em desenhos/fundicao/.
//
//   O Rei Teodorico, doente, quis uma estátua tão grande que ninguém esquecesse a cara dele, e mandou recolher o metal de cada casa.
//   Morreu antes do molde secar. Mestra Aldonça mandou continuar: “Se parar agora, foi roubo. Se terminar, foi estátua.”
//   Fundiram três vezes, e nas três saiu o rosto de outra pessoa. O bronze lembrava de quem era.
//
// 1º andar, a oficina: o poço com o molde no meio, uma ala de cada lado, e a porta do outro lado do rei. 2º, o fundo do poço, com o molde vazio.
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = Math.PI / 2;
export const FUNDICAO = "Fundição do Rei Morto";
const BARRO = "#a06a4a", FULIGEM = "#5e5450", AREIA = "#8e7658";

// ================================================================= 1º andar: a oficina
function oficina(): AndarMina {
  const P = new Planta()
    .sala(16, 41, 32, 46).sala(22, 39, 26, 40) // o pátio da sucata, e a boca
    .sala(33, 43, 34, 44).sala(35, 41, 39, 46) // atrás do monte
    .sala(13, 22, 34, 38) // o poço do molde
    .sala(2, 23, 10, 37).sala(11, 33, 12, 36).sala(4, 21, 8, 22).sala(2, 6, 15, 20).sala(13, 21, 15, 21) // a ala do barro, e a volta
    .sala(37, 23, 45, 37).sala(35, 33, 36, 36).sala(39, 21, 43, 22).sala(32, 6, 45, 20).sala(32, 21, 34, 21) // a ala do fogo, e a volta
    .sala(22, 20, 26, 21).sala(18, 7, 29, 19).sala(22, 2, 26, 6); // a casa da corrida, e a escada
  P.fecha(17, 22, 21, 33).fecha(27, 22, 30, 33) // o poço, dos dois lados do corpo
    .fecha(4, 30, 5, 31).fecha(7, 27, 8, 28).fecha(2, 26, 3, 26) // estantes
    .fecha(45, 25, 45, 27).fecha(45, 30, 45, 32) // foles
    .fecha(7, 6, 9, 7).fecha(36, 6, 38, 7).fecha(40, 6, 42, 7) // fornos
    .fecha(16, 41, 18, 43).fecha(30, 45, 32, 46).fecha(33, 45, 34, 46); // sucata
  return {
    sub: "A oficina · 1º nível", levels: [22, 23], open: P.open, up: [24, 46], down: [24, 3], degraus: ["desce"],
    trilhos: [[[6, 13], [6, 29], [6.4, 34.6], [14, 35], [24, 35.4], [34, 35], [40.6, 34.6], [41, 29], [41, 13]]], // leva o molde de uma ala pra outra, e quem chega pras duas portas
    fosso: [[17, 22, 30, 33]],
    pisos: [{ area: [2, 6, 12, 37], cor: BARRO }, { area: [13, 6, 15, 21], cor: BARRO }, { area: [32, 6, 34, 21], cor: FULIGEM }, { area: [35, 6, 45, 37], cor: FULIGEM }],
    obras: [
      // o pátio: o que veio de cada casa
      { k: "sucata", x: 17, z: 42, n: 1.5 }, { k: "sucata", x: 32, z: 45.6, n: 1.5, ry: 1 }, { k: "sucata", x: 37.4, z: 45, n: 0.7, ry: 2 }, { k: "decreto", x: 28.6, z: 41 }, ...varios("lume-forja", [[20.4, 41], [30.6, 41], [37, 41]]),
      // o poço, com ele deitado
      { k: "rei-molde", x: 24, z: 27.8, v: "meio" },
      { k: "canal-fogo", x: 17.1, z: 26.8, n: 9.4, ry: W }, { k: "canal-fogo", x: 19, z: 31.2, n: 3.6 }, { k: "canal-fogo", x: 30.9, z: 24, n: 4, ry: W }, { k: "canal-fogo", x: 29, z: 25.8, n: 3.6 },
      ...varios("pilar-forja", [[16, 37], [31, 37]]), ...varios("lume-forja", [[18.6, 22], [29.4, 22]]), { k: "panela-corrente", x: 19, z: 25.4 }, { k: "panela-corrente", x: 28.9, z: 30.6 },
      // a ala do barro
      { k: "estante-cabeca", x: 4.5, z: 30.5, n: 0 }, { k: "estante-cabeca", x: 7.5, z: 27.5, n: 1 }, { k: "estante-cabeca", x: 2.5, z: 26, n: 2 }, { k: "mesa-barro", x: 9.4, z: 31.4, ry: -W }, { k: "monte-barro", x: 3, z: 36 }, ...varios("lume-forja", [[2.6, 23], [9.6, 23], [3, 6], [13, 6]]),
      { k: "forno-tijolo", x: 8, z: 6.4 }, { k: "piso-forja", x: 8, z: 12, n: 3.6 }, { k: "meia-forma", x: 4.8, z: 6, n: 1 }, { k: "meia-forma", x: 11.2, z: 6, n: 1 }, { k: "mesa-barro", x: 14.6, z: 12, ry: -W }, { k: "vagonete", x: 6, z: 18, v: "vazio" }, { k: "sacos", x: 3, z: 19.4 }, { k: "estante-cabeca", x: 2.5, z: 15, n: 1, ry: W }, { k: "monte-barro", x: 13.6, z: 7.6 }, { k: "canal-fogo", x: 14, z: 17.4, n: 3 },
      // a ala do fogo
      { k: "fole-parede", x: 44.8, z: 26 }, { k: "fole-parede", x: 44.8, z: 31, n: 1 }, { k: "sucata", x: 38, z: 36.6, n: 0.7 }, ...varios("lume-forja", [[37.6, 23], [44.6, 23]]),
      { k: "forno-tijolo", x: 37, z: 6.4 }, { k: "bigorna", x: 33.2, z: 9 }, { k: "marretas", x: 44.6, z: 12, ry: -W }, { k: "vagonete", x: 41, z: 18.6, v: "ferro" }, { k: "panela-corrente", x: 33.6, z: 12.6 }, { k: "forno-tijolo", x: 41, z: 6.4, n: 1 }, ...varios("canal-fogo", [[39, 15, 11], [35, 14, 9, W], [43, 14, 9, W]]), { k: "canal-fogo", x: 33, z: 18, n: 3 }, { k: "lume-forja", x: 33, z: 6 },
      // a casa da corrida: os que deram errado
      ...varios("cabeca-refugo", [[19.2, 8.6, 1.1, 0.5], [28, 9, 0.9, -0.5], [28.2, 17.4, 1.2, -2.4], [19.4, 17, 0.8, 2.2]]), { k: "piso-forja", x: 24, z: 13, n: 2.8 }, { k: "panela-corrente", x: 20, z: 13 }, { k: "meia-forma", x: 22, z: 7, n: 0.9 }, { k: "meia-forma", x: 26, z: 7, n: 0.9 }, ...varios("lume-forja", [[20, 7], [28, 7], [22.6, 2], [25.4, 2]]),
    ],
    notas: [
      { x: 28, z: 42, titulo: "Decreto", texto: "“De cada casa, o metal que houver.” Embaixo, com outra letra: “A panela também?”" },
      { x: 24, z: 35, titulo: "O molde", texto: "Do tamanho de uma casa. O rosto está virado pra cima, e o barro ainda guarda a marca dos dedos de quem alisou." },
      { x: 6, z: 32, titulo: "Estante", texto: "O mesmo rosto, sessenta vezes. A partir da terceira fila, os olhos já são de outra pessoa." },
      { x: 24, z: 16, titulo: "Risco no chão", texto: "“1ª: saiu a cozinheira. 2ª: saiu o ferreiro. 3ª: não sei quem é.”" },
    ],
    props: [], zones: [],
  };
}

// ================================================================= 2º andar: o fundo do poço
function poco(): AndarMina {
  const P = new Planta()
    .sala(20, 2, 28, 8).sala(29, 3, 46, 7) // o patamar, e o corredor do rescaldo
    .sala(41, 8, 44, 9).sala(35, 10, 46, 24) // as cabeças
    .sala(39, 25, 43, 26).sala(36, 27, 46, 38) // os cinzéis
    .sala(38, 39, 42, 40).sala(16, 40, 42, 46) // a mesa do acabamento
    .sala(14, 42, 15, 44).sala(1, 40, 13, 46).sala(5, 38, 9, 39).sala(1, 23, 13, 37) // a primeira prova
    .sala(23, 36, 26, 39).sala(16, 16, 33, 35); // o fundo do poço
  P.fecha(22, 20, 27, 28).fecha(46, 12, 46, 22).fecha(35, 13, 35, 15).fecha(35, 20, 35, 22).fecha(38, 32, 39, 33).fecha(20, 43, 21, 43).fecha(31, 43, 32, 43).fecha(44, 10, 46, 11);
  return {
    sub: "O fundo do poço · 2º nível", levels: [23, 24], open: P.open, up: [24, 3], down: null, trilhos: [], degraus: ["sobe"],
    pisos: [{ area: [16, 16, 33, 35], cor: FULIGEM }, { area: [35, 10, 46, 38], cor: AREIA }, { area: [16, 39, 42, 46], cor: AREIA }],
    obras: [
      ...varios("corrente-metal", [[32.5, 5, 5], [37.5, 5, 5, 0, "forte"], [42.5, 5, 5]]), ...varios("lume-forja", [[21, 2], [27, 2], [35, 3], [40, 3]]),
      { k: "estante-cabeca", x: 46, z: 14.4, n: 3, ry: -W }, { k: "estante-cabeca", x: 46, z: 19.4, n: 4, ry: -W }, { k: "estante-cabeca", x: 35, z: 14, n: 5, ry: W }, { k: "estante-cabeca", x: 35, z: 21, n: 3, ry: W }, ...varios("cabeca-refugo", [[44.4, 10.8, 1.1, -0.4], [45.7, 11, 0.8, 0.3], [36.4, 11.2, 0.8, 0.8]]), { k: "grade-poco", x: 35, z: 17.5, ry: W }, { k: "lume-forja", x: 38, z: 10 },
      { k: "mesa-cinzel", x: 38.5, z: 32.5 }, { k: "meia-forma", x: 38.4, z: 27, n: 0.8 }, { k: "grade-poco", x: 36, z: 29.4, ry: W }, { k: "lume-forja", x: 37, z: 27 }, { k: "lume-forja", x: 45, z: 27 }, { k: "cabeca-refugo", x: 45.2, z: 37, n: 0.9, ry: -0.8 },
      { k: "mesa-barro", x: 20.5, z: 43 }, { k: "mesa-barro", x: 31.5, z: 43 }, ...varios("lume-forja", [[18.6, 40], [31, 40], [36, 40]]), { k: "sucata", x: 41, z: 45.4, n: 0.7 },
      ...varios("lume-forja", [[3, 23], [11, 23], [3, 40], [11.6, 40]]), { k: "forno-tijolo", x: 7, z: 23.4, n: 1 }, { k: "piso-forja", x: 7, z: 30, n: 3.4 }, { k: "meia-forma", x: 4.2, z: 23, n: 0.9 }, { k: "sucata", x: 2.4, z: 36, n: 0.7 },
      // onde ele devia estar
      { k: "piso-forja", x: 24.5, z: 24, n: 7.4 }, { k: "molde-vazio", x: 24.5, z: 24 }, { k: "beira-aldonca", x: 24.5, z: 16 }, ...varios("pilar-forja", [[17, 17], [32, 17], [17, 34], [32, 34]]), ...varios("poca-metal", [[19, 22.6, 0.9], [18.6, 27.6, 1.1], [30.6, 25, 1], [29.6, 31, 1.15], [20.4, 32, 0.85]]), { k: "panela-corrente", x: 30.4, z: 18.6 }, ...varios("lume-forja", [[19.4, 16], [29.6, 16]]),
    ],
    notas: [{ x: 24, z: 30, titulo: "O molde", texto: "Aberto pelo lado de dentro." }, { x: 41, z: 13, titulo: "As cabeças", texto: "Nenhuma se parece com o rei. Todas se parecem com alguém." }],
    props: [], zones: [],
  };
}
// móvel que fecha a passagem de verdade
const SOLIDO = ["pilar-forja", "cabeca-refugo", "monte-barro", "mesa-barro", "decreto"];
const trava = (a: AndarMina) => { for (const o of a.obras) if (SOLIDO.includes(o.k)) { const i = Math.round(o.z) * FS + Math.round(o.x); if (a.open[i] === 1) a.open[i] = 2; } return a; };
export const FUNDICAO_ANDARES: (() => AndarMina)[] = [() => trava(oficina()), () => trava(poco())];
