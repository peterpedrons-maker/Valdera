// Fotografa o fundo da tela de início (src/assets/menu/tresvias.webp): a praça de Tresvias no fim da tarde, sem o jogador.
// Rodar de novo quando a cidade ou o estilo mudar. Uso: `npm run dev` em outro terminal, depois `node tools/fundo.mjs`.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
const [x = "5", z = "146", linhas = "21", hora = "17.4", saida = "src/assets/menu/tresvias.webp"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1920, height: 1080 } });
p.setDefaultTimeout(90000);
p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(process.env.URL ?? "http://127.0.0.1:8085/");
await p.evaluate(async () => { const { newCharacter, saveCharacter } = await import("/src/sim/character.ts"); saveCharacter(newCharacter("Foto", "guerreiro")); localStorage.setItem("valdera-graficos", '{"modo":0,"auto":0,"v":2}'); });
await p.reload();
await p.getByRole("button", { name: /^(Entrar|Continuar|Jogar)/ }).first().click();
await p.waitForFunction(() => window.__game?.world);
const url = await p.evaluate(async ([x, z, linhas, hora]) => {
  const G = window.__game, render = G.pr.render;
  cancelAnimationFrame(G.raf);
  let T = 1e6;
  G.watchFps = () => {}; // sem baixar a qualidade no meio da foto
  const fr = (dt, on = false) => { G.clock = hora / 24; G.last = T; T += dt * 1000; G.pr.render = on ? render : () => {}; G.frame(T); cancelAnimationFrame(G.raf); G.pr.render = render; };
  G.adianta = () => {}; G.world.mobs.length = 0; G.world.updateMob = () => {};
  G.world.moveTo(x, z);
  for (let k = 0; k < 500; k++) {
    G.camAt.set(x, 0, z), (G.rows = G.rowsT = linhas), fr(0.05);
    await new Promise((r) => setTimeout(r, 12));
    if (k > 40 && G.npcs.list.every((n) => n.pronto || Math.hypot(n.x - x, n.z - z) > 30) && !G.npcs.queue.some((n) => Math.hypot(n.x - x, n.z - z) < 30)) break;
  }
  for (let k = 0; k < 120; k++) G.land.update(0.001, G.camAt, G.camAt, G.pos);
  G.hero.rig.group.visible = false;
  G.hero.update = () => {};
  G.camAt.set(x, 0, z), (G.rows = G.rowsT = linhas);
  for (let k = 0; k < 3; k++) fr(0.01);
  fr(0.01, true);
  return G.canvas.toDataURL("image/webp", 0.86);
}, [+x, +z, +linhas, +hora]);
fs.writeFileSync(path.resolve(import.meta.dirname, "..", saida), Buffer.from(url.split(",")[1], "base64"));
await b.close();
