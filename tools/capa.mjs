// Fotografa os heróis da tela de início (src/assets/menu/{guerreiro,paladino,cacador,barbaro,mago,clerigo,bardo,ladino}.webp) com fundo
// transparente: a mesma pose em fundo preto e em fundo branco dá o recorte exato.
// Uso: `npm run dev` em outro terminal, depois `node tools/capa.mjs` (precisa do Playwright).
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 900, height: 1200 } });
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(process.env.URL ?? "http://127.0.0.1:8085/tools/estudio.html");
await p.waitForFunction(() => window.estudio);
const want = process.argv.slice(2);
for (const who of ["guerreiro", "paladino", "cacador", "barbaro", "mago", "clerigo", "bardo", "ladino"]) {
  if (want.length && !want.includes(who)) continue;
  const r = await p.evaluate(async (who) => {
    const e = window.estudio, aco = { chest: "couraca-cavaleiro", shoulders: "ombreiras-aco", hands: "manoplas-aco", legs: "grevas-aco", feet: "botas-aco", back: "capa-carmesim" };
    await e.ready;
    window.__h?.h.rig.group.removeFromParent();
    const roupa = (k) => Object.fromEntries(["head", "chest", "shoulders", "hands", "legs", "feet"].map((q) => [q, `${q}-${k}`]));
    const mk = {
      guerreiro: () => e.hero(0, 0, 0.42, "greatsword", aco, 1, null, { combat: true }),
      paladino: () => e.hero(0, 0, -0.38, "sword", { ...aco, back: "capa-sagrada" }, 1, 1, { combat: true }),
      cacador: () => e.hero(0, 0, 0.5, "bow", roupa("couro20"), 1, null, { combat: true }),
      barbaro: () => e.hero(0, 0, -0.3, "axe", roupa("pele20"), 1, null, { combat: true }),
      mago: () => e.hero(0, 0, -0.5, "staff", roupa("tecido20"), 1, null, { combat: true }),
      bardo: () => e.hero(0, 0, 0.38, "lute", roupa("couro20"), 44, null, { combat: true }),
      ladino: () => e.hero(0, 0, 0.36, "daggers", roupa("couro20"), 34, null, { combat: true }),
      clerigo: () => e.hero(0, 0, 0.45, "crozier", roupa("tecido20"), 50, null, { combat: true }),
    };
    window.__h = mk[who]();
    e.step(24);
    e.floor.visible = false;
    const alto = who === "mago" || who === "clerigo" || who === "bardo";
    if (who === "bardo") window.__h.h.rig.face?.flash("happy", 9), e.step(2);
    Object.assign(e.look, { rows: alto ? 2.9 : 2.5, y: (alto ? 1.08 : 0.92) + 1.66, pitch: 30 }); // de frente pro corpo inclinado
    const W = innerWidth, H = innerHeight, shot = (c) => {
      e.scene.background.set(c);
      e.render();
      const v = document.createElement("canvas");
      v.width = W; v.height = H;
      const x = v.getContext("2d");
      x.drawImage(e.pr.renderer.domElement, 0, 0, W, H);
      return x.getImageData(0, 0, W, H);
    };
    const k = shot("#000000"), w = shot("#ffffff"), o = new ImageData(W, H);
    let x0 = W, x1 = 0, y0 = H, y1 = 0;
    for (let i = 0; i < k.data.length; i += 4) {
      const a = 1 - Math.max(0, Math.min(1, (w.data[i + 1] - k.data[i + 1]) / Math.max(1, w.data[1] - k.data[1])));
      if (a < 0.03) continue;
      for (let c = 0; c < 3; c++) o.data[i + c] = Math.min(255, k.data[i + c] / a);
      o.data[i + 3] = a * 255;
      if (a > 0.2) { const x = (i / 4) % W, y = Math.floor(i / 4 / W); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    }
    const v = document.createElement("canvas"), z = document.createElement("canvas");
    v.width = W; v.height = H;
    v.getContext("2d").putImageData(o, 0, 0);
    z.width = x1 - x0 + 8; z.height = y1 - y0 + 8;
    z.getContext("2d").drawImage(v, 4 - x0, 4 - y0);
    return { url: z.toDataURL("image/webp", 0.9), size: [z.width, z.height], fundo: [k.data[1], w.data[1]] };
  }, who);
  fs.writeFileSync(path.resolve(import.meta.dirname, `../src/assets/menu/${who}.webp`), Buffer.from(r.url.split(",")[1], "base64"));
  console.log(who, r.size, r.fundo);
}
await b.close();
