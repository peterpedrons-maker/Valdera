// PORÃO DOS PALHEIROS (gruta de iniciante, 1 a 5, Vale do Trigal). A casa de quem guardava a palha da cidade.
//
//   Seu Abílio tomava conta dos palheiros de Tresvias. Começou com um rato na despensa. Ele comprou um queijo pra pegar o rato, e no
//   outro dia eram dois. Contratou um gato. O gato pediu as contas. Numa noite de chuva o assoalho mexeu, e Seu Abílio foi morar com a
//   irmã, deixando o jantar na mesa. O que sobrou da casa são três paredes. O porão ficou com quem já morava lá.
//
// 1º andar, a adega: as coisas dele, roídas de baixo pra cima. 2º, o roído: já não é obra de gente; no fundo, Rói-Corda, a mãe de todos.
import { FS, Planta, type AndarMina } from "./mina";
import { NOVOS } from "./vale";

const E = Math.PI / 2;
export const PORAO_CASA: [number, number] = [NOVOS.palheiros[0] - 18, NOVOS.palheiros[1] + 6];
export const PORAO_ENTRADA: [number, number] = [PORAO_CASA[0] + 1, PORAO_CASA[1] - 1];

function adega(): AndarMina {
  const P = new Planta()
    .sala(19, 33, 28, 40) // pé da escada
    .sala(22, 28, 24, 32).sala(17, 19, 31, 27) // despensa
    .sala(12, 22, 16, 24).sala(5, 17, 11, 28) // onde ele guardava semente
    .sala(32, 21, 36, 23).gruta(40, 23, 4.6, 5, 2) // o buraco que deu na terra
    .veio([[24, 18], [25, 13]], 1.5).gruta(26, 10, 5.4, 3.8, 4); // a passagem que não é dele
  P.fecha(19, 21, 21, 21).fecha(26, 25, 28, 25).fecha(6, 19, 9, 19);
  return {
    sub: "A adega · 1º andar", levels: [1, 3], open: P.open, up: [23, 38], down: [26, 9], trilhos: [], degraus: ["desce"],
    obras: [
      { k: "escada-mao", x: 23, z: 38 }, { k: "lampiao", x: 21, z: 33 }, { k: "botas", x: 26, z: 38.6 }, { k: "sacos", x: 27.4, z: 34.4 }, { k: "caixas", x: 20, z: 34.4, n: 2 }, { k: "saco-podre", x: 20, z: 39.6 },
      { k: "prateleira", x: 19, z: 19 }, { k: "prateleira", x: 28.6, z: 19, v: "queijo" }, { k: "tonel-deitado", x: 20, z: 21 }, { k: "queijos", x: 24.4, z: 22 }, { k: "lampiao", x: 24, z: 19 }, { k: "tonel", x: 30.4, z: 26 }, { k: "caixas", x: 27, z: 25, n: 2 }, { k: "buraco", x: 31.2, z: 20 }, { k: "saco-podre", x: 18, z: 26.4 },
      { k: "grao", x: 7.6, z: 20, n: 1.2 }, { k: "sacos", x: 6, z: 24 }, { k: "peneira", x: 10.4, z: 27 }, { k: "lampiao", x: 8, z: 17, v: "apagado" }, { k: "saco-podre", x: 10, z: 22 }, { k: "foices", x: 5.4, z: 27, ry: E },
      { k: "escora", x: 34, z: 21.4, n: 3 }, { k: "ninho-rato", x: 41, z: 22 }, { k: "botas", x: 39, z: 25.4 }, { k: "queijos", x: 42.4, z: 25 }, { k: "ninho-rato", x: 28.6, z: 11.6 },
    ],
    notas: [
      { x: 24, z: 36, titulo: "Lista de Seu Abílio", texto: "“Comprar queijo pra pegar o rato.” Riscado. “Comprar mais queijo.” Riscado. “Comprar gato.”" },
      { x: 25, z: 22, titulo: "Ratoeira", texto: "Armada, com o queijo inteiro. Do lado, um pedaço de queijo mordido, posto ali de propósito." },
      { x: 8, z: 22, titulo: "Carta do gato", texto: "Na letra de Seu Abílio: “O gato voltou pra porta da antiga dona. Não aceitou nem o leite do aviso prévio.”" },
      { x: 26, z: 13, titulo: "Passagem", texto: "Não tem marca de picareta. Tem marca de dente." },
    ],
    props: [{ k: "teia", x: 17, z: 19 }, { k: "teia", x: 5, z: 17 }, { k: "osso", x: 38, z: 21 }],
    zones: [
      ...[[21, 30], [29, 23], [20, 24], [25, 27], [14, 23], [8, 22], [9, 26], [34, 22], [39, 21], [41, 26], [24, 15]].map(([x, z]) => ({ mix: [["ratazana", 1]] as [string, number][], x, z })),
    ],
  };
}
function roido(): AndarMina {
  const P = new Planta()
    .gruta(24, 39, 5, 3.6, 1).veio([[24, 35], [23, 31]], 1.6)
    .gruta(22, 27, 7, 4.8, 3) // a encruzilhada
    .veio([[15, 27], [12, 24]], 1.4).gruta(9, 20, 4.8, 5, 5) // o quarto dos filhotes
    .veio([[29, 26], [34, 24]], 1.4).gruta(38.5, 22, 5, 5.6, 2) // onde guardam o que é de comer
    .veio([[22, 22], [23, 17]], 1.6).gruta(24, 11.5, 8.6, 5.6, 4); // Rói-Corda
  return {
    sub: "O roído · 2º andar", levels: [3, 5], open: P.open, up: [24, 39], down: null, trilhos: [], degraus: ["desce"],
    obras: [
      { k: "botas", x: 26.4, z: 39.6 }, { k: "ninho-rato", x: 18, z: 25.4 }, { k: "saco-podre", x: 26, z: 29 }, { k: "queijos", x: 20.4, z: 29.6 },
      { k: "ninho-rato", x: 7.4, z: 18.6 }, { k: "ninho-rato", x: 11, z: 21.6 }, { k: "ninho-rato", x: 7.6, z: 22.6 },
      { k: "grao", x: 39, z: 20, n: 1.5 }, { k: "queijos", x: 36.4, z: 24 }, { k: "queijos", x: 41, z: 24.6 }, { k: "sacos", x: 41.4, z: 19 },
      { k: "ninho-rato", x: 24, z: 8.4, n: 2 }, { k: "ninho-rato", x: 18.6, z: 11 }, { k: "ninho-rato", x: 29.4, z: 10.6 }, { k: "caixas", x: 29.6, z: 14, n: 1 }, { k: "queijos", x: 20, z: 14.6 },
    ],
    notas: [
      { x: 22, z: 29, titulo: "Encruzilhada", texto: "Uma colher, um botão, a chave da porta da frente. Tudo que Seu Abílio perdeu nesta casa está aqui, em fila." },
      { x: 38, z: 23, titulo: "Despensa", texto: "Mais arrumada que a de cima." },
      { x: 24, z: 14, titulo: "Rói-Corda", texto: "O nome vem do sino da cidade. Três cordas novas em um ano, e o padre jurando que era o vento." },
    ],
    props: [{ k: "osso", x: 21, z: 40 }, { k: "osso", x: 27, z: 12 }, { k: "cogumelo", x: 16, z: 29 }, { k: "cogumelo", x: 36, z: 19 }, { k: "teia", x: 35, z: 18 }],
    zones: [
      ...[[23, 33], [18, 27], [26, 26], [10, 18], [8, 21], [37, 20], [40, 23], [23, 19]].map(([x, z], i) => ({ mix: [["ratazana", i % 2 ? 2 : 1]] as [string, number][], x, z })),
      { mix: [["roi-corda", 1]], x: 24, z: 11, levels: [5, 5] },
    ],
  };
}
// móvel que fecha a passagem de verdade
const SOLIDO = ["tonel", "caixas", "sacos", "grao", "prateleira"];
const trava = (a: AndarMina) => { for (const o of a.obras) if (SOLIDO.includes(o.k)) { const i = Math.round(o.z) * FS + Math.round(o.x); if (a.open[i] === 1) a.open[i] = 2; } return a; };
export const PORAO_ANDARES: (() => AndarMina)[] = [() => trava(adega()), () => trava(roido())];
