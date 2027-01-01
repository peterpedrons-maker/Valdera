// Precisa do `npm run dev` no ar. Serve pra comparar o desenho do Linux com o do Windows (.github/workflows/fotos.yml).
// node tools/fotos-habilidades.mjs saida classe segunda(0|1) "id,id" [linhas] [tempos] : cada habilidade no jogo, em quadros
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(import.meta.url)("playwright");
const [out, cls, seg, ids, rows = "6", ts = "0.14,0.22,0.32,0.46,0.8"] = process.argv.slice(2);
const win = process.platform === "win32", b = await chromium.launch(win ? { channel: "chrome", args: ["--use-gl=angle", "--use-angle=d3d11-warp", "--ignore-gpu-blocklist", "--mute-audio"] } : { executablePath: process.env.CHROMIUM, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
const p = await b.newPage({ viewport: { width: 640, height: 600 } }); p.setDefaultTimeout(300000); p.on("pageerror", (e) => console.log("ERRO", e.message)); p.on("console", (m) => m.type() === "error" && console.log("c:", m.text().slice(0, 300)));
await p.addInitScript((q) => localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3 })), +(process.env.QUALIDADE ?? 3)); // 0 = Alto
await p.goto("http://127.0.0.1:8085/"); await p.getByRole("button", { name: /Campo de Prova/ }).click(); await p.waitForFunction(() => window.__game?.world);
const im = await p.evaluate(async ([cls, seg, ids, rows, ts]) => {
  const G = window.__game, W = G.world, { fighter } = await import("/src/sim/prova.ts"); cancelAnimationFrame(G.raf); G.watchFps = () => {};
  let T = 1e6; const render = G.pr.render, fr = (dt, on) => { G.last = T; T += dt * 1000; G.pr.render = on ? render : () => {}; G.frame(T); cancelAnimationFrame(G.raf); G.pr.render = render; };
  const hv = G.ch.d; Object.assign(hv, fighter(cls, 40, seg === "1")); G.ch.recompute(); G.applyLook(); for (let i = 0; i < 300; i++) { fr(0.02); await new Promise((r) => setTimeout(r, 20)); if (i > 60 && G.hero.ready) break; }
  G.ch.skillLv = () => 5; const L = ids.split(","), TS = ts.split(",").map(Number), w = 210, h = 231, v = document.createElement("canvas"); v.width = w * TS.length; v.height = h * L.length; const x = v.getContext("2d"); x.font = "bold 16px sans-serif"; W.updateMob = () => {}; const log = [];
  for (const [r, id] of L.entries()) {
    G.release("lobo", 20, 2, false); W.moveTo(1424, 229); const me = W.me; W.gcd = 0; W.mobs.forEach((m, i) => { m.sim.hp = m.sim.hpMax = 1e7; m.sim.stats = { ...m.sim.stats, hpMax: 1e8 }; const D = /gancho|frasco|passo/.test(id) ? 3 : 1; W.slide(m, me.x + D, me.z + (i ? -1 : 0), 0.01); m.brecha = 5; m.brechaT = 99; m.sim.pos.set(m.x, 0, m.z); m.angry = true; if (id === "colheita") m.dots = [{ t: 6, tick: 1, power: 0.5, tint: "#e03a2a" }, { t: 5, tick: 1, power: 0.2, tint: "#8ad04a", fio: 5 }]; m.sim.hide = false; });
    for (let i = 0; i < 25; i++) fr(0.03); W.target = W.mobs[0]; W.auto = false; G.world.me.atk = 99; me.facing = 0.5; W.cds = {}; W.gcd = 0; W.cast2 = 0; hv.mp = 999; hv.hp = G.ch.stats.hpMax * 0.5; W.combatT = 9; if (W.buffs) W.buffs.length = 0;
    const mp = hv.mp, hp = hv.hp; W.cast(id); let t = 0; for (const [c, k] of TS.entries()) { while (t < k - 0.001) { fr(0.02); t += 0.02; } G.rows = G.rowsT = +rows; G.camAt.set(me.x + 0.1, 0, me.z - 0.2); fr(0.0005, true); { const K = G.canvas.width / 640; x.drawImage(G.canvas, 190 * K, 130 * K, 260 * K, 286 * K, c * w, r * h, w, h); } }
    x.fillStyle = "#fff"; x.fillText(id, 8, r * h + 20); log.push(`${id} mana ${Math.round(mp - hv.mp)} vida ${Math.round(hv.hp - hp)}`); for (let i = 0; i < 30; i++) fr(0.05); for (const o of [...W.mobs]) W.remove(o);
  }
  return [v.toDataURL("image/jpeg", 0.8), log.join(" · ")];
}, [cls, seg, ids, rows, ts]);
console.log(im[1]); fs.writeFileSync(out, Buffer.from(im[0].split(",")[1], "base64")); await b.close();
