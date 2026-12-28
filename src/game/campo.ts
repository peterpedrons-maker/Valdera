// Desenho do campo: 0 = gramado baixo, 1 = mancha de capim alto. A mesma conta pinta o chão por baixo (props.ts) e dá a altura da
// touceira, então a mancha se lê de longe: escura e cheia em cima de chão escuro, rente em cima de chão claro.
const onda = (x: number, z: number) => Math.sin(x + Math.sin(z * 0.73) * 1.7) * Math.sin(z * 0.9 + Math.sin(x * 0.61) * 1.9);
// girado e torcido em duas escalas: sem isso a mancha acompanha os eixos do mapa e fica com borda reta
export const campoAlto = (x0: number, z0: number) => {
  const x = x0 * 0.82 + z0 * 0.57 + Math.sin(z0 * 0.21 + 1) * 2.6 + Math.sin(x0 * 0.53 + z0 * 0.31) * 1.1, z = z0 * 0.82 - x0 * 0.57 + Math.sin(x0 * 0.19) * 2.8 + Math.sin(z0 * 0.57 - x0 * 0.27 + 2) * 1.1;
  const v = onda(x * 0.15 + 3, z * 0.165) * 0.6 + onda(x * 0.41, z * 0.45 + 9) * 0.4, t = Math.max(0, Math.min(1, (v - 0.13) / 0.2));
  return t * t * (3 - 2 * t);
};
