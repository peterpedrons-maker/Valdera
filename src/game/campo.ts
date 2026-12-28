// Desenho do campo: 0 = gramado baixo, 1 = mancha de capim alto. A mesma conta pinta o chão por baixo (props.ts) e dá a altura da
// touceira (grass.ts), então a mancha se lê de longe: escura e cheia em cima de chão escuro, rente em cima de chão claro.
// São ondas em direções diferentes, somadas. (Multiplicar seno por seno, como era antes, faz canto reto.)
const ONDAS: [number, number, number, number][] = [[0.21, 0.09, 0.4, 1], [-0.12, 0.25, 2.1, 1], [0.17, -0.2, 4.4, 0.9], [0.05, 0.31, 1.3, 0.7], [0.61, 0.24, 3.2, 0.34], [-0.37, 0.58, 5.1, 0.34], [0.23, -0.79, 0.9, 0.22]];
export const campoAlto = (x: number, z: number) => {
  let v = 0;
  for (const [a, b, c, k] of ONDAS) v += Math.sin(x * a + z * b + c) * k;
  const t = Math.max(0, Math.min(1, (v - 0.75) / 0.6));
  return t * t * (3 - 2 * t);
};
