// Barra a publicação se um programa de vídeo tiver o jeito de escrever que derruba o compilador do Windows: função com mais de duas
// saídas (`return`). Uma saída cedo pode; escada de `return`, não: guarde num valor e devolva no fim (VISUAL.md, seção 13).
// E também potência de conta com subtração sem trava: de número negativo ela não existe, e no Windows vira borrão preto.
import { readdirSync, readFileSync } from "node:fs";
let ruim = 0, n = 0;
for (const f of readdirSync("src", { recursive: true })) {
  if (!/\.tsx?$/.test(f)) continue;
  const s = readFileSync(`src/${f}`, "utf8");
  for (const m of s.matchAll(/\b(?:float|vec[234]|int|bool|mat[234])\s+(\w+)\s*\([^)=;]*\)\s*\{/g)) {
    let i = m.index + m[0].length, d = 1;
    for (; d && i < s.length; i++) d += s[i] === "{" ? 1 : s[i] === "}" ? -1 : 0;
    const r = (s.slice(m.index, i).match(/\breturn\b/g) ?? []).length;
    n++;
    if (r > 2) ruim++, console.error(`src/${f}: ${m[1]} tem ${r} saídas. O compilador do Windows pode cair com isso.`);
  }
}
for (const f of readdirSync("src/game", { recursive: true })) {
  if (!/\.ts$/.test(f)) continue;
  const s = readFileSync(`src/game/${f}`, "utf8");
  for (const m of s.matchAll(/(?<![\w.])pow\(/g)) {
    let i = m.index + 4, d = 1;
    const a = i;
    for (; i < s.length && !(d === 1 && s[i] === ","); i++) if ((d += s[i] === "(" ? 1 : s[i] === ")" ? -1 : 0) < 1) break;
    const arg = s.slice(a, i);
    if (/\s-\s/.test(arg) && !/^\s*(max|clamp|abs)\(/.test(arg)) ruim++, console.error(`src/game/${f}: pow(${arg}, …) pode ficar negativo. Prenda com clamp ou max.`);
  }
  // o que chega do vértice passa um pouco do limite na beirada suavizada
  if (/(?<![\w.])pow\((vUv|u\.|v)\b/.test(s.replace(/#define UV clamp[\s\S]*?replace\(\/vUv\/g, "UV"\)/, "")) && f !== "fx-heroi.ts") ruim++, console.error(`src/game/${f}: potência direto do vUv. Prenda com clamp.`);
}
if (!n) ruim++, console.error("não achou nenhuma função de vídeo: a conferência quebrou");
if (ruim) process.exit(1);
console.log(`Programas de vídeo conferidos: ${n} funções, nenhuma com escada de saídas nem potência sem trava.`);
