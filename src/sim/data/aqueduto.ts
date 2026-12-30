// AQUEDUTO AFOGADO (masmorra de grupo, nível 15). Planta feita à mão, uma história só, de cima pra baixo:
//
//   Antes do império ter pressa, teve sede. Mestre Severino fez o canal que trazia a água da serra até Tresvias por baixo da terra, pra que
//   ninguém a roubasse no caminho. Vinte aguadeiros moravam ali embaixo, em turnos, com balde, lanterna e um registro pra cada bairro.
//   Num verão de seca veio a ordem de mandar a água toda pro quartel. Severino não fechou o registro da cidade: fechou o do quartel. Quando os
//   soldados desceram a escada, ele abriu a comporta grande. Achou que dava tempo de subir. Achou que os vinte tinham ouvido o aviso.
//   A água levou a noite toda pra subir, e ninguém contou aos aguadeiros que o turno acabou. Eles continuam levando balde de um lado pro outro.
//   O que veio com a água ficou: a luz de peixe onde havia lanterna, o bicho de oito braços no lugar de quem girava o registro.
//
// 1º andar, o turno: baldes, registros, gente trabalhando. 2º, a comporta: a barca do conserto, que alguém está morando, e o mestre, embaixo.
// Regra dos bandos: MASMORRAS-GRUPO.md, "Como se arruma o bando".
import { FS, Planta, type AndarMina, type Obra } from "./mina";

const varios = (k: Obra["k"], l: [number, number, number?, number?, string?][]): Obra[] => l.map(([x, z, n, ry, v]) => ({ k, x, z, n, ry, v }));
const W = Math.PI / 2;
export const AQUEDUTO = "Aqueduto Afogado";

// ================================================================= 1º andar: o turno
function turno(): AndarMina {
  const P = new Planta()
    .sala(18, 38, 30, 44).sala(22, 35, 26, 37) // a chegada, e o corredor
    .sala(10, 24, 38, 34) // a galeria dos baldes
    .sala(22, 19, 26, 23) // o primeiro portão
    .sala(8, 6, 40, 18) // a casa dos registros
    .sala(41, 10, 45, 14); // a escada
  // o canal corre rente à parede do fundo da galeria, e no meio da casa dos registros há dois tanques
  P.fecha(10, 24, 20, 25).fecha(28, 24, 38, 25).fecha(18, 11, 21, 12).fecha(27, 11, 30, 12);
  return {
    sub: "O turno · 1º nível", levels: [15, 16], open: P.open, up: [24, 44], down: [44, 10], trilhos: [], degraus: ["desce"], agua: [[10, 24, 20, 25], [28, 24, 38, 25], [18, 11, 21, 12], [27, 11, 30, 12]],
    obras: [
      { k: "piso-roda", x: 24, z: 41 }, { k: "piso-roda", x: 24, z: 31, n: 1.8 }, { k: "piso-roda", x: 24, z: 15.6, n: 1.8 }, { k: "lume-dagua", x: 20, z: 38 }, { k: "lume-dagua", x: 28, z: 38 }, { k: "balde-fila", x: 19.4, z: 41, n: 4, ry: W }, { k: "placa-canal", x: 24.9, z: 38 }, { k: "jarro-canal", x: 29, z: 43 }, { k: "jarro-canal", x: 29.4, z: 39.4, n: 1 },
      ...varios("pilar-limo", [[14, 29], [24, 28], [34, 29]]), ...varios("lume-dagua", [[13, 26], [35, 26], [21, 24], [27, 24]]), ...varios("cano-bronze", [[15, 24], [33, 24]]), ...varios("nenufar", [[12, 24.6, 3], [18, 24.4, 2], [30, 24.5, 2], [36.6, 24.6, 3]]),
      { k: "balde-fila", x: 11.6, z: 32.2, n: 5 }, { k: "balde-fila", x: 36, z: 32.2, n: 3 }, { k: "mesa-planta", x: 37, z: 30.4, ry: -W }, { k: "corrente-teto", x: 17, z: 27 }, { k: "corrente-teto", x: 31, z: 27 },
      ...varios("registro-roda", [[13, 6, 0], [24, 6, 1], [35, 6, 2]]), ...varios("pilar-limo", [[12, 14], [36, 14]]), { k: "estatua-agua", x: 24, z: 11.4 }, ...varios("lume-dagua", [[10, 6], [18, 6], [30, 6], [38, 6]]), ...varios("nenufar", [[19.5, 11.5, 2], [28.5, 11.5, 3]]),
      { k: "balde-fila", x: 9.4, z: 16.2, n: 3 }, { k: "jarro-canal", x: 39, z: 17 }, { k: "jarro-canal", x: 38, z: 17.4, n: 1 }, { k: "lume-dagua", x: 42, z: 10 },
    ],
    notas: [
      { x: 24, z: 40, titulo: "Placa de bronze", texto: "“Vinte homens, vinte baldes, três registros. A água não espera.” Alguém raspou a palavra “homens” e não pôs nada no lugar." },
      { x: 36, z: 30, titulo: "Planta do canal", texto: "Um traço azul desce até Tresvias. Outro, em vermelho e com outra letra, vai pro quartel. Foi riscado com tanta força que furou o papel." },
      { x: 14, z: 32, titulo: "Fila de baldes", texto: "Cheios até a borda. Nenhum transborda. Quem carrega aprendeu a não derramar." },
      { x: 24, z: 14, titulo: "A que derrama", texto: "Foi feita pra dar água à cidade. Continua dando." },
      { x: 24, z: 8, titulo: "Registro do meio", texto: "“Quartel”. Fechado até o fim, e a roda entortada pra não abrir mais." },
    ],
    props: [{ k: "poca", x: 23, z: 36 }, { k: "poca", x: 16, z: 32 }, { k: "poca", x: 31, z: 31 }, { k: "poca", x: 24, z: 21 }, { k: "poca", x: 14, z: 17 }, { k: "poca", x: 33, z: 9 }],
    salas: [
      { id: "baldes", nome: "Galeria dos baldes", area: [10, 24, 38, 34], portao: [22, 21, 26, 21] },
      { id: "registros", nome: "Casa dos registros", area: [8, 6, 40, 18], portao: [41, 10, 41, 14] },
    ],
    zones: [
      { mix: [["aguadeiro", 3], ["lanterna-funda", 1]], x: 16, z: 29 },
      { mix: [["aguadeiro", 2], ["jorro-vivo", 1], ["medusa-tanque", 1]], x: 32, z: 29 },
      // o bando segura a porta; os dois registros, nos cantos, soltam mais gente enquanto estiverem agarrados
      { mix: [["aguadeiro", 2], ["medusa-tanque", 1], ["lanterna-funda", 1]], x: 24, z: 15 },
      { mix: [["polvo-registro", 1]], x: 12, z: 8 }, { mix: [["polvo-registro", 1]], x: 36, z: 8 },
    ],
  };
}

// ================================================================= 2º andar: a comporta
function comporta(): AndarMina {
  const P = new Planta()
    .sala(3, 37, 12, 44) // o pé da escada
    .sala(13, 39, 33, 43) // o corredor dos drenos
    .sala(34, 35, 45, 44) // onde a água dobra
    .sala(38, 32, 42, 34) // o portão da barca
    .sala(27, 16, 45, 31) // a doca de conserto
    .sala(24, 22, 26, 26).sala(12, 20, 23, 32) // o alojamento dos aguadeiros
    .sala(16, 17, 20, 19) // o último portão
    .sala(5, 3, 25, 16); // a comporta grande
  P.fecha(42, 16, 45, 19).fecha(12, 20, 14, 21).fecha(5, 3, 8, 5).fecha(22, 3, 25, 5);
  return {
    sub: "A comporta · 2º nível", levels: [16, 17], open: P.open, up: [6, 37], down: null, trilhos: [], degraus: ["sobe"], agua: [[42, 16, 45, 19], [12, 20, 14, 21], [5, 3, 8, 5], [22, 3, 25, 5]],
    obras: [
      ...varios("lume-dagua", [[4, 37], [10, 37]]), { k: "jarro-canal", x: 4, z: 43 }, { k: "balde-fila", x: 10, z: 42.4, n: 3 },
      ...varios("cano-bronze", [[17, 39], [24, 39], [31, 39]]), ...varios("lume-dagua", [[20.5, 39], [27.5, 39]]), { k: "corrente-teto", x: 14.4, z: 40 },
      ...varios("lume-dagua", [[36, 35], [44, 35]]), { k: "pilar-limo", x: 36, z: 37 }, { k: "pilar-limo", x: 44, z: 42 }, { k: "jarro-canal", x: 35, z: 43.4, n: 1 },
      // a doca: ferramenta de quem consertava barca, e nenhuma barca
      { k: "piso-roda", x: 36, z: 24, n: 3.2 }, { k: "barco-canal", x: 30, z: 18, ry: 0.5 }, { k: "corrente-teto", x: 36, z: 18 }, { k: "corrente-teto", x: 40, z: 17 }, ...varios("lume-dagua", [[29, 16], [34, 16], [39, 16]]), { k: "nenufar", x: 43.6, z: 17.6, n: 3 }, { k: "balde-fila", x: 29, z: 29.4, n: 4 }, { k: "mesa-planta", x: 44, z: 29, ry: -W },
      { k: "piso-roda", x: 18, z: 26 }, ...varios("cama-turno", [[13, 24], [13, 27], [13, 30]]), { k: "lume-dagua", x: 17, z: 20 }, { k: "lume-dagua", x: 22, z: 20 }, { k: "nenufar", x: 13, z: 20.6, n: 2 }, { k: "balde-fila", x: 21, z: 30.4, n: 3 }, { k: "placa-canal", x: 15.6, z: 20, v: "turno" },
      // o fundo: a comporta grande, com o mestre na frente dela
      { k: "comporta-mor", x: 15, z: 3 }, { k: "piso-roda", x: 15, z: 9.5, n: 3.6 }, ...varios("lume-dagua", [[10, 3], [20, 3]]), ...varios("pilar-limo", [[8, 9], [22, 9]]), ...varios("estatua-agua", [[7, 14, 0.8], [23, 14, 0.8]]), ...varios("nenufar", [[6.4, 4.2, 3], [23.6, 4.2, 3]]), ...varios("corrente-teto", [[11, 6], [19, 6]]),
    ],
    notas: [
      { x: 8, z: 40, titulo: "Marca na parede", texto: "Um risco na altura do joelho, com a hora. Outro na cintura. Outro no peito. O último está perto do teto, e não tem hora." },
      { x: 42, z: 29, titulo: "Conta do conserto", texto: "“Barca 1: pronta. Barca 2: pronta. Barca 3: tem bicho morando. Deixar pra amanhã.”" },
      { x: 16, z: 23, titulo: "Escala do turno", texto: "Vinte nomes em duas colunas, “desce” e “sobe”. Na última linha todos estão na primeira." },
      { x: 13, z: 28, titulo: "Cama feita", texto: "O lençol está molhado e bem esticado. Quem dorme aqui se levanta na hora certa." },
      { x: 15, z: 14, titulo: "A comporta grande", texto: "A alavanca está para baixo. Há marca de mão nela, das duas mãos, de quem empurrou e depois tentou puxar." },
    ],
    props: [{ k: "poca", x: 16, z: 41 }, { k: "poca", x: 26, z: 42 }, { k: "poca", x: 40, z: 33 }, { k: "poca", x: 33, z: 27 }, { k: "poca", x: 25, z: 24 }, { k: "poca", x: 18, z: 18 }, { k: "poca", x: 12, z: 12 }, { k: "poca", x: 19, z: 13 }],
    salas: [
      { id: "drenos", nome: "Corredor dos drenos", area: [13, 35, 45, 44], portao: [38, 33, 42, 33] },
      { id: "doca", nome: "Doca de conserto", area: [27, 16, 45, 31], portao: [25, 22, 25, 26] },
      { id: "alojamento", nome: "Alojamento dos aguadeiros", area: [12, 20, 23, 32], portao: [16, 18, 20, 18] },
      { id: "comporta", nome: "Comporta grande", area: [5, 3, 25, 16], fim: [15, 6] },
    ],
    zones: [
      // três drenos vivos no caminho: os jatos cruzam o corredor, e dá pra passar entre um e outro ou parar pra derrubar
      { mix: [["estrela-dreno", 1]], x: 18, z: 41 }, { mix: [["estrela-dreno", 1]], x: 28, z: 41 },
      { mix: [["aguadeiro", 2], ["jorro-vivo", 2]], x: 41, z: 40 },
      { mix: [["barca-viva", 1]], x: 36, z: 22, levels: [17, 17], boss: true },
      { mix: [["aguadeiro", 3], ["lanterna-funda", 1], ["medusa-tanque", 1]], x: 18, z: 29 },
      { mix: [["severino", 1]], x: 15, z: 8, levels: [18, 18], boss: true },
    ],
  };
}
// móvel que fecha a passagem de verdade
const SOLIDO = ["pilar-limo", "estatua-agua", "mesa-planta", "jarro-canal", "cama-turno"];
const trava = (a: AndarMina) => { for (const o of a.obras) if (SOLIDO.includes(o.k)) { const i = Math.round(o.z) * FS + Math.round(o.x); if (a.open[i] === 1) a.open[i] = 2; } return a; };
export const AQUEDUTO_ANDARES: (() => AndarMina)[] = [() => trava(turno()), () => trava(comporta())];
