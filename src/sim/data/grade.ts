// Conta cara e lisa (mata, bioma) guardada numa grade: cada ponto é calculado uma vez, quando alguém passa perto, e o resto é interpolado.
export function naGrade(half: number, passo: number, canais: number, f: (x: number, z: number, out: Float32Array, o: number) => void) {
  const N = Math.ceil((half * 2) / passo) + 2, g = new Float32Array(N * N * canais).fill(NaN);
  const no = (i: number, j: number) => { const o = (j * N + i) * canais; if (g[o] !== g[o]) f(i * passo - half, j * passo - half, g, o); return o; };
  return (x: number, z: number, c: number) => {
    const fx = Math.max(0, Math.min(N - 1.001, (x + half) / passo)), fz = Math.max(0, Math.min(N - 1.001, (z + half) / passo)), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = no(i, j) + c, b = no(i + 1, j) + c, d = no(i, j + 1) + c, e = no(i + 1, j + 1) + c;
    return (g[a] * (1 - u) + g[b] * u) * (1 - v) + (g[d] * (1 - u) + g[e] * u) * v;
  };
}
// Linha cara (estrada, canal): um ponto a cada meio metro, calculado na primeira vez
export function tabela(f: (t: number) => number, meia = 460): (t: number) => number {
  const N = meia * 4 + 2, g = new Float32Array(N).fill(NaN);
  const no = (i: number) => (g[i] === g[i] ? g[i] : (g[i] = f(i / 2 - meia)));
  return (t) => {
    if (t <= -meia || t >= meia) return f(t);
    const q = (t + meia) * 2, i = Math.floor(q), a = no(i);
    return a + (no(i + 1) - a) * (q - i);
  };
}
