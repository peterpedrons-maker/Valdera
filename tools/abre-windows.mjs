// Abre o jogo num navegador de verdade e entra com um personagem: falha se a placa de vídeo cair, se der erro ou se a tela de
// carregar não acabar. Roda no Windows do GitHub (.github/workflows/publicar.yml), porque é lá que mora o compilador de programas de
// vídeo que já derrubou o jogo: no Linux tudo passava. Uso: node tools/abre-windows.mjs <endereço> <classe> <mapa>
import { build } from "esbuild";
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const [url, cls = "guerreiro", mapa = "vale"] = process.argv.slice(2);
mkdirSync("teste", { recursive: true });
await build({ stdin: { contents: `import { newCharacter, saveCharacter } from "./src/sim/character.ts"; export function salva(c, m) { const q = newCharacter("Teste", c); q.mapa = m; saveCharacter(q); }`, resolveDir: process.cwd(), loader: "ts" }, bundle: true, format: "esm", platform: "node", outfile: "teste/save.mjs", alias: { "@": resolve("src") }, loader: { ".webp": "empty", ".png": "empty" }, logLevel: "error" });
const guarda = {};
globalThis.localStorage = { getItem: (k) => guarda[k] ?? null, setItem: (k, v) => void (guarda[k] = String(v)), removeItem: (k) => void delete guarda[k] };
(await import(pathToFileURL(resolve("teste/save.mjs")).href)).salva(cls, mapa);
const windows = process.platform === "win32";
const b = await chromium.launch(windows ? { channel: "chrome", args: ["--use-gl=angle", "--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--mute-audio"] } : { args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"], executablePath: process.env.CHROMIUM });
const p = await b.newPage({ viewport: { width: 640, height: 360 } }), erros = [];
p.on("pageerror", (e) => erros.push(e.message));
await p.addInitScript((g) => { for (const [k, v] of Object.entries(g)) if (!localStorage.getItem(k)) localStorage.setItem(k, v); localStorage.setItem("valdera-graficos", JSON.stringify({ modo: 3, auto: 3, v: 2 })); }, guarda);
await p.goto(url);
console.log("placa:", await p.evaluate(() => { const g = document.createElement("canvas").getContext("webgl2"), x = g?.getExtension("WEBGL_debug_renderer_info"); return g ? g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) : "sem webgl2"; }));
await p.getByRole("button", { name: /^(Entrar|Continuar|Jogar)/ }).first().click({ timeout: 60000 });
const t0 = Date.now(), ve = () => p.evaluate(() => ({ caiu: !!document.querySelector(".sem-placa"), barra: document.querySelector(".loading-screen .load-bar i")?.style.width, fora: !document.querySelector(".loading-screen") }));
let q, ant = "";
for (;;) {
  q = await ve();
  if (q.barra !== ant) console.log(`${((Date.now() - t0) / 1000).toFixed(0)} s, barra ${q.barra ?? "-"}`), (ant = q.barra);
  if (q.caiu || q.fora || Date.now() - t0 > 420000) break;
  await new Promise((r) => setTimeout(r, 500));
}
if (q.fora) { await new Promise((r) => setTimeout(r, 12000)); q = await ve(); } // e joga um pouco
await p.screenshot({ path: `teste/${cls}-${mapa}.png`, timeout: 60000 }).catch(() => {});
const ok = q.fora && !q.caiu && !erros.length;
console.log(ok ? `ENTROU: ${cls}, ${mapa}` : `FALHOU: ${cls}, ${mapa}: ${q.caiu ? "a placa de vídeo caiu, barra em " + q.barra : q.fora ? "" : "não terminou de carregar, barra em " + q.barra} ${erros.slice(0, 3).join(" | ")}`);
writeFileSync(`teste/${cls}-${mapa}.txt`, ok ? "ok" : "falhou");
await b.close();
process.exit(ok ? 0 : 1);
