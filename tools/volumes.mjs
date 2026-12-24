// Mede cada voz, som de ambiente, passo e pancada, e grava em src/game/acerto.json o quanto cada um tem que subir ou descer pra chegar no
// volume da sua categoria. Rodar ao criar ou mexer num deles: com o `npm run dev` ligado, PW_HOME=<node_modules com playwright> node tools/volumes.mjs
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
// alvo em dB (RMS dos 100 ms mais fortes)
const ALVO = { alerta: -21, ataque: -25, dor: -26, morte: -20, manso: -37, passo: -36, hit: -21 };
const AMB = { bigorna: -25, malho: -29, coruja: -30, galo: -28, vaca: -29, cao: -29, conversa: -35, passaro: -34, grilo: -38, goteira: -32, rato: -38, uivo: -32 }; // o resto: −33
const b = await chromium.launch({ args: ["--no-sandbox"] }), p = await b.newPage();
p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.route("**/vazio", (r) => r.fulfill({ contentType: "text/html", body: "<html></html>" }));
await p.goto((process.env.URL ?? "http://127.0.0.1:8085") + "/vazio");
const r = await p.evaluate(async ([ALVO, AMB]) => {
  const { Synth } = await import("/src/game/sons.ts"), A = await import("/src/game/audio.ts"), { VOZ } = await import("/src/game/vozes.ts"), { COISAS } = await import("/src/game/ambiente.ts");
  const mede = async (f, d) => {
    let soma = 0;
    for (let k = 0; k < 3; k++) { // cada uso sai um pouco diferente: vale a média
      const c = new OfflineAudioContext(1, 22050 * d, 22050);
      f(new Synth(c, c.destination).novo());
      const x = (await c.startRendering()).getChannelData(0), w = 2205;
      let top = 1e-9;
      for (let i = 0; i + w < x.length; i += w / 3 | 0) { let e = 0; for (let j = i; j < i + w; j++) e += x[j] * x[j]; top = Math.max(top, e / w); }
      soma += 10 * Math.log10(top);
    }
    return soma / 3;
  };
  const ganho = (db, alvo) => +Math.max(0.2, Math.min(6, 10 ** ((alvo - db) / 20))).toFixed(2);
  const out = { voz: {}, amb: {}, passo: {}, hit: {} };
  const faz = [];
  for (const [n, f] of Object.entries(VOZ)) for (const q of ["alerta", "ataque", "dor", "morte", "manso"]) faz.push(async () => ((out.voz[n] ??= {})[q] = ganho(await mede((s) => f(s, q, 1), 2), ALVO[q])));
  for (const [n, f] of Object.entries(COISAS)) faz.push(async () => (out.amb[n] = ganho(await mede((s) => f(s, 0.85), 4), AMB[n] ?? -33)));
  for (const [n, f] of Object.entries(A.PASSO)) faz.push(async () => (out.passo[n] = ganho(await mede((s) => f(s, 1), 0.6), ALVO.passo)));
  for (const [n, f] of Object.entries(A.PANCADA)) faz.push(async () => (out.hit[n] = ganho(await mede((s) => f(s, 0.9), 1), ALVO.hit)));
  for (const f of faz) await f();
  return out;
}, [ALVO, AMB]);
await b.close();
for (const n of Object.keys(r.voz)) r.voz[n] = Object.fromEntries(["alerta", "ataque", "dor", "morte", "manso"].map((q) => [q, r.voz[n][q]]));
fs.writeFileSync(path.resolve(import.meta.dirname, "../src/game/acerto.json"), JSON.stringify(r, null, 1).replace(/\{\n   ([^}]*?)\n  \}/g, (_, l) => `{ ${l.replace(/\n\s+/g, " ")} }`) + "\n");
console.log("acerto.json:", Object.keys(r.voz).length, "vozes,", Object.keys(r.amb).length, "do ambiente");
