// Desenho do campo: 0 = gramado baixo, 1 = mancha de capim alto. A mesma conta pinta o chão por baixo (props.ts) e dá a altura da
// touceira, então a mancha se lê de longe: escura e cheia em cima de chão escuro, rente em cima de chão claro.
const onda = (x: number, z: number) => Math.sin(x + Math.sin(z * 0.73) * 1.7) * Math.sin(z * 0.9 + Math.sin(x * 0.61) * 1.9);
export const campoAlto = (x: number, z: number) => { const v = onda(x * 0.155 + 3, z * 0.17) * 0.62 + onda(x * 0.43, z * 0.47 + 9) * 0.38; const t = Math.max(0, Math.min(1, (v - 0.02) / 0.34)); return t * t * (3 - 2 * t); };
