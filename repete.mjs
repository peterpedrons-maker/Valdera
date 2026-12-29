// o mesmo roteiro da tela de criação de tools/abre-windows.mjs, várias vezes, com relógio em cada passo
import { chromium } from "playwright-core";
const url = process.argv[2], ultra = process.argv[3] === "1";
for (let v = 0; v < 6; v++) {
  const b = await chromium.launch({ channel: "chrome", args: ["--use-gl=angle", "--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--mute-audio"] }), p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.setDefaultTimeout(100000); const L = [], T0 = Date.now(); p.on("pageerror", (e) => L.push("ERRO " + e.message)); p.on("console", (m) => ["error", "warning"].includes(m.type()) && L.push("[" + m.text().slice(0, 90) + "]"));
  await p.addInitScript((u) => { localStorage.setItem("valdera-graficos", JSON.stringify({ modo: u ? 0 : 3, auto: u ? 0 : 3, v: 3, ultra: u })); window.__g = []; let u0 = performance.now(), r0 = u0; setInterval(() => { const a = performance.now(); if (a - u0 > 1500) window.__g.push("js " + Math.round(a - u0)); u0 = a; }, 20); const f = (t) => { const a = performance.now(); if (a - r0 > 2500) window.__g.push("quadro " + Math.round(a - r0)); r0 = a; requestAnimationFrame(f); }; requestAnimationFrame(f); }, ultra);
  const passo = async (n, f) => { const t = Date.now(); try { await f(); } catch (e) { L.push(n + " FALHOU " + e.message.split("\n")[0]); } const d = Date.now() - t; if (d > 1500) L.push(`${n} ${d}`); }, espera = (ms) => new Promise((r) => setTimeout(r, ms));
  await p.goto(url); await passo("começar", () => p.getByRole("button", { name: /Começar aventura/ }).click()); await passo("pronto", () => p.waitForSelector(".boneco.pronto"));
  for (const n of ["Paladino", "Mago", "Bardo"]) await passo(n, () => p.getByRole("radio", { name: n }).click()), await espera(1200);
  await passo("pronto2", () => p.waitForSelector(".boneco.pronto")); await passo("foto", () => p.screenshot({ path: "x.jpg", type: "jpeg" })); await passo("aba", () => p.getByRole("tab", { name: "Aparência" }).click()); await passo("pronto3", () => p.waitForSelector(".boneco.pronto"));
  for (const n of ["Mulher", "Homem", "Sortear uma cara"]) await passo(n, () => p.getByText(n, { exact: true }).click()), await espera(1500);
  console.log(`volta ${v}: ${Math.round((Date.now() - T0) / 1000)} s`, L.join(" · "), "| página:", (await p.evaluate(() => window.__g)).join(", ")); await b.close();
}
