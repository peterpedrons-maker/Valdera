// Grava src/assets/mapa/*.webp: o mundo, cada terra e cada região pronta (foto de cima do jogo recortada no contorno).
// Uso: `npm run dev` em outro terminal, depois `node tools/mundo.mjs [mundo|terras|fotos|regioes|cidades] [mapa…]`. Mudou um mapa? `fotos` e `regioes`.
// Editou o código com o `npm run dev` no ar? Reinicie ele antes: com cópia dupla dos módulos o chão sai sem estrada.
// As fotos ficam em FOTOS (padrão: uma pasta temporária) e levam cerca de um minuto por mapa.
import { createRequire } from "node:module";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
const require = createRequire(process.env.PW_HOME ?? import.meta.url), { chromium } = require("playwright");
const root = path.resolve(import.meta.dirname, ".."), out = path.join(root, "src/assets/mapa"), URL0 = process.env.URL ?? "http://127.0.0.1:8085", FOTOS = process.env.FOTOS ?? path.join(os.tmpdir(), "valdera-fotos");
fs.mkdirSync(out, { recursive: true }), fs.mkdirSync(FOTOS, { recursive: true });
const MAPAS = { vale: [0, 480], estrada: [-1200, 390], morro: [-2400, 390], baixada: [-3600, 390], breu: [-4800, 390], brejo: [-6000, 390], altamonte: [-7200, 390], ferrovale: [-8400, 390], floresta: [-9600, 390], salinas: [-10800, 390], passo: [-12000, 390], garganta: [-13200, 390] };
const [que = "", ...quais] = process.argv.slice(2), quer = (q) => !que || que === q, lista = quais.length ? quais : Object.keys(MAPAS), grava = (f, u) => (fs.writeFileSync(f, Buffer.from(u.split(",")[1], "base64")), console.log(path.basename(f), Math.round(fs.statSync(f).size / 1024), "KB"));
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
const abre = async (u, v) => { const p = await b.newPage({ viewport: v ?? { width: 800, height: 600 } }); p.setDefaultTimeout(900000); await p.routeWebSocket(/.*/, () => {}); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.goto(URL0 + u); return p; };

// ---- fotos: a câmera olha reto pra baixo e varre o mapa em ladrilhos
if (quer("fotos")) for (const mapa of lista) {
  const [cz, half] = MAPAS[mapa], p = await abre("/", { width: 420, height: 420 });
  await p.evaluate(async (m) => { const { newCharacter, saveCharacter } = await import("/src/sim/character.ts"); const d = newCharacter("Foto", "guerreiro"); d.mapa = m; saveCharacter(d); }, mapa);
  await p.reload(); await p.getByRole("button", { name: /^(Entrar|Continuar|Jogar)/ }).first().click(); await p.waitForFunction((m) => window.__game?.region === m, mapa);
  grava(path.join(FOTOS, mapa + ".png"), await p.evaluate(async ([cz, half, faixa]) => {
    const G = window.__game; cancelAnimationFrame(G.raf); let T = 1e6; const render = G.pr.render.bind(G.pr); const { PINCEL } = await import("/src/game/mapa.ts");
    G.scene.traverse((q) => q.isMesh && q.renderOrder === 6 && (q.visible = false)); // sem névoa: no mapa é pra ver o caminho
    G.pr.render = () => {}; G.watchFps = () => {}; G.adianta = () => {}; G.world.mobs.length = 0; G.world.updateMob = () => {};
    const fr = (dt) => { G.clock = 11 / 24; G.last = T; T += dt * 1000; G.frame(T); cancelAnimationFrame(G.raf); };
    const grande = half > 200, n = Math.round((half * 2) / (grande ? 60 : 42)), lado = (half * 2) / n, q = Math.round(lado * (grande ? 2.5 : 6)), v = document.createElement("canvas"), cam = G.camera.clone(); v.width = v.height = n * q; const x = v.getContext("2d"); x.imageSmoothingQuality = "high";
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (faixa && (i < faixa[0] || i > faixa[1] || j < faixa[2] || j > faixa[3])) continue;
      const X = -half + (i + 0.5) * lado, Z = cz - half + (j + 0.5) * lado, mira = () => (G.camAt.copy(G.pos), (G.camAt.x = X), (G.camAt.z = Z)), h = lado / 2;
      G.world.moveTo(Math.round(X), Math.round(Z)); mira(); fr(0.03); fr(0.03); mira(); fr(0.001);
      PINCEL.ms = 1e9, PINCEL.voo = true; for (let c = 0; c < 6; c++) G.land.update(0.001, G.camAt, G.camAt, G.pos); // pinta o chão inteiro do ladrilho e acende o que está perto, antes da foto
      if (G.hero.root) G.hero.root.visible = false;
      cam.position.set(X, 90, Z); cam.up.set(0, 0, -1); cam.lookAt(X, 0, Z); cam.near = 20; cam.far = 120; cam.updateMatrixWorld(true);
      cam.projectionMatrix.makeOrthographic(-h, h, h, -h, 20, 120); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateProjectionMatrix = () => {};
      render(G.scene, cam); x.drawImage(G.canvas, i * q, j * q, q, q); await new Promise((r) => setTimeout(r, 1));
    }
    return v.toDataURL("image/png");
  }, [cz, half, process.env.SO?.split(",").map(Number)]));
  await p.close();
}
// ---- cidades: a mesma foto, bem mais de perto, em volta de cada Pedra de Retorno (c-<mapa>-<n>.webp)
const PERTO = 72, folha = async () => { const p = await abre("/tools/mundo.html"); await p.waitForFunction(() => window.mundo); return p; };
if (que === "cidades") { const m0 = await folha(), P = await m0.evaluate(() => window.mundo.PEDRAS.map((q) => ({ id: q.id, mapa: q.mapa, x: q.x, z: q.z })));
  for (const mapa of lista) { const p = await abre("/", { width: 420, height: 420 }), l = P.filter((q) => q.mapa === mapa);
    await p.evaluate(async (m) => { const { newCharacter, saveCharacter } = await import("/src/sim/character.ts"); const d = newCharacter("Foto", "guerreiro"); d.mapa = m; saveCharacter(d); }, mapa);
    await p.reload(); await p.getByRole("button", { name: /^(Entrar|Continuar|Jogar)/ }).first().click(); await p.waitForFunction((m) => window.__game?.region === m, mapa);
    for (const c of l) { const foto = await p.evaluate(async ([cx, cz, half]) => {
      const G = window.__game; cancelAnimationFrame(G.raf); let T = (window.__t ??= 1e6); const render = (window.__r ??= G.pr.render.bind(G.pr)); const { PINCEL } = await import("/src/game/mapa.ts");
      G.scene.traverse((q) => q.isMesh && q.renderOrder === 6 && (q.visible = false)); G.pr.render = () => {}; G.watchFps = () => {}; G.adianta = () => {}; G.world.mobs.length = 0; G.world.updateMob = () => {};
      const fr = (dt) => { G.clock = 11 / 24; G.last = T; T += dt * 1000; G.frame(T); cancelAnimationFrame(G.raf); }, n = 3, lado = (half * 2) / n, q = 352, v = document.createElement("canvas"), cam = G.camera.clone(); v.width = v.height = n * q; const x = v.getContext("2d"); x.imageSmoothingQuality = "high";
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const X = cx - half + (i + 0.5) * lado, Z = cz - half + (j + 0.5) * lado, h = lado / 2, mira = () => (G.camAt.copy(G.pos), (G.camAt.x = X), (G.camAt.z = Z));
        G.world.moveTo(Math.round(X), Math.round(Z)); mira(); fr(0.03); fr(0.03); mira(); fr(0.001); PINCEL.ms = 1e9, PINCEL.voo = true; for (let c = 0; c < 6; c++) G.land.update(0.001, G.camAt, G.camAt, G.pos);
        if (G.hero.root) G.hero.root.visible = false;
        cam.position.set(X, 90, Z); cam.up.set(0, 0, -1); cam.lookAt(X, 0, Z); cam.near = 20; cam.far = 120; cam.updateMatrixWorld(true); cam.projectionMatrix.makeOrthographic(-h, h, h, -h, 20, 120); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateProjectionMatrix = () => {};
        render(G.scene, cam); x.drawImage(G.canvas, i * q, j * q, q, q); await new Promise((r) => setTimeout(r, 1));
      }
      window.__t = T; return v.toDataURL("image/png"); }, [c.x, c.z, PERTO]);
      grava(path.join(out, `c-${c.id}.webp`), await m0.evaluate(async ([m, f, x, z, h]) => (await window.mundo.cidade(m, f, x, z, h, 1056)).toDataURL("image/webp", 0.8), [mapa, foto, c.x, c.z - MAPAS[mapa][0], PERTO])); }
    await p.close(); }
  await b.close(); process.exit(0); }
const p = await abre("/tools/mundo.html"); await p.waitForFunction(() => window.mundo);
if (quer("mundo")) grava(path.join(out, "mundo.webp"), await p.evaluate(() => window.mundo.pinta(window.mundo.VISTA_MUNDO, 1400, 0.62).toDataURL("image/webp", 0.86)));
if (quer("terras")) for (const id of await p.evaluate(() => Object.keys(window.mundo.TERRAS_M))) grava(path.join(out, id + ".webp"), await p.evaluate(([id]) => { const v = window.mundo.TERRAS_M[id].vista; return window.mundo.pinta(v, 1300, 1300 / v[2] * 1.05).toDataURL("image/webp", 0.86); }, [id]));
if (quer("regioes")) for (const m of lista) {
  const foto = "data:image/png;base64," + fs.readFileSync(path.join(FOTOS, m + ".png")).toString("base64");
  grava(path.join(out, `r-${m}.webp`), await p.evaluate(async ([m, foto, meia]) => (await window.mundo.regiao(m, foto, meia, 1300)).toDataURL("image/webp", 0.8), [m, foto, MAPAS[m][1]]));
}
await b.close();
