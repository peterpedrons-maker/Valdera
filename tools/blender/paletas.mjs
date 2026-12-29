// node tools/blender/paletas.mjs saida.json [url] : paleta, material e enfeites de cada peça de armadura (e dos cortes de classe), tirados do jogo
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire((process.env.PW_HOME ?? "/opt/node22/lib/node_modules/"))("playwright");
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage(); p.setDefaultTimeout(50000); await p.routeWebSocket(/.*/, () => {}); p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(process.argv[3] ?? "http://127.0.0.1:8085/tools/icones.html"); await p.waitForFunction(() => window.icones);
const r = await p.evaluate(async () => {
  const { paletaDe, CORTE_DE } = await import("/tools/fotos.ts"), { materialDe, jeitoDe, gemaDe } = await import("/tools/armaduras.ts"), A = await (await fetch("/src/atlas.json")).json(), o = {};
  const M = typeof A.default === "object" ? A.default : A; for (const [g, q] of Object.entries(M)) if (g === "itens" || g.startsWith("corte-")) for (const id0 of Object.keys(q.map)) { const id = id0 + ({ "corte-paladino": "~p", "corte-clerigo": "~l", "corte-bardo": "~d", "corte-ladino": "~a" }[g] ?? ""); if (/^(head|chest|shoulders|hands|legs|feet)-/.test(id)) { const base = id.replace(/~.$/, ""), pal = paletaDe(id); o[id] = { ...pal, g: gemaDe(base, pal), m: materialDe(base), ...jeitoDe(base), grupo: g }; } }
  return [o, Object.keys(CORTE_DE)];
});
fs.writeFileSync(process.argv[2], JSON.stringify(r[0])); console.log(Object.keys(r[0]).length, "peças", r[1].join(" ")); await b.close();
