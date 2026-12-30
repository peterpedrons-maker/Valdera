// Gera src/assets/ui/{golpes,retratos,bichos,montarias}.webp, os cursores e src/atlas.json.
// Uso: `npm run dev` em outro terminal, depois `node tools/icones.mjs [grupo…]` (precisa do Playwright).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(process.env.PW_HOME ?? import.meta.url);
const { chromium } = require("playwright");
const root = path.resolve(import.meta.dirname, "..");
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1500, height: 1000 } });
p.setDefaultTimeout(1500000);
await p.routeWebSocket(/.*/, () => {}); // sem o aviso do vite: mexer num arquivo enquanto isto roda não recarrega a página
p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(process.env.URL ?? "http://127.0.0.1:8085/tools/icones.html");
await p.waitForFunction(() => window.icones);
const want = process.argv.slice(2), file = path.join(root, "src/atlas.json");
const atlas = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
// os ícones de item (itens e corte-<classe>) são feitos no Blender: ver tools/blender/ e VISUAL.md
if (want.some((g) => g === "itens" || g.startsWith("corte-"))) console.log("itens e cortes: use tools/blender (VISUAL.md)");
if (want.includes("menu")) console.log("menu: use tools/blender/menu.py (VISUAL.md)");
for (const g of ["golpes", "retratos", "bichos", "montarias", "classes", "cursores"]) {
  if (want.length && !want.includes(g)) continue;
  const t = Date.now(), r = await p.evaluate((q) => window.icones.build(q), g);
  for (const [name, url] of Object.entries(r.files)) fs.writeFileSync(path.join(root, "src/assets/ui", name), Buffer.from(url.split(",")[1], "base64"));
  if (r.index) atlas[g] = r.index;
  console.log(g, Date.now() - t, "ms", Object.keys(r.files).join(" "));
}
fs.writeFileSync(file, JSON.stringify(atlas) + "\n");
await b.close();
