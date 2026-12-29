// node tools/mede-criacao.mjs url : quanto a tela de criação segura a página (ms do maior engasgo) e quanto demora cada clique. Pra comparar no Windows, onde montar programa de vídeo é lento.
import { createRequire } from "node:module";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)(process.env.PW_HOME ? "playwright" : "playwright-core"), win = process.platform === "win32";
const b = await chromium.launch(win ? { channel: "chrome", args: ["--use-gl=angle", "--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--mute-audio"] } : { args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(150000); p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.addInitScript(() => { localStorage.setItem("valdera-graficos", JSON.stringify({ modo: 0, auto: 0, v: 3, ultra: true })); window.__g = 0; let u = performance.now(); setInterval(() => { const a = performance.now(); window.__g = Math.max(window.__g, a - u); u = a; }, 10); });
await p.goto(process.argv[2] + "#teste"); const L = [], passo = async (n, f) => { await p.evaluate(() => (window.__g = 0)); const t = Date.now(); await f(); const c = Date.now() - t; await p.waitForTimeout(2500); L.push(`${n}: clique ${c}, engasgo ${Math.round(await p.evaluate(() => window.__g))}`); };
await passo("abrir", async () => { await p.getByRole("button", { name: /Começar aventura/ }).click(); await p.waitForSelector(".boneco.pronto"); });
for (const n of ["Paladino", "Mago"]) await passo(n, () => p.getByRole("radio", { name: n }).click());
await p.waitForSelector(".boneco.pronto"); await passo("Aparência", () => p.getByRole("tab", { name: "Aparência" }).click());
for (const n of ["Mulher", "Homem", "Sortear uma cara"]) await passo(n, () => p.getByText(n, { exact: true }).click());
console.log(L.join(" | ")); await b.close();
