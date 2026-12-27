// Grava public/icone-*.png, o ícone do jogo instalado: o V do letreiro na frente do sol do Valdera.
// Uso: node tools/icone-app.mjs (precisa do Playwright; PW_HOME se ele estiver em outro lugar)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const require = createRequire(process.env.PW_HOME ?? import.meta.url), { chromium } = require("playwright");
const root = path.resolve(import.meta.dirname, ".."), logo = "data:image/webp;base64," + fs.readFileSync(path.join(root, "src/assets/menu/logo.webp")).toString("base64");
const b = await chromium.launch(), p = await b.newPage();
for (const [nome, lado, cheio] of [["icone-512", 512, false], ["icone-192", 192, false], ["icone-cheio-512", 512, true], ["icone-apple", 180, true], ["icone-32", 32, false]]) {
  const u = await p.evaluate(async ([logo, lado, cheio]) => {
    const im = new Image(); im.src = logo; await im.decode();
    const G = 1024, v = document.createElement("canvas"), c = v.getContext("2d"); v.width = v.height = G;
    if (!cheio) c.beginPath(), c.roundRect(20, 20, G - 40, G - 40, 210), c.clip();
    let g = c.createRadialGradient(512, 420, 60, 512, 512, 760); g.addColorStop(0, "#b03a30"), g.addColorStop(0.5, "#6e1a1f"), g.addColorStop(1, "#26090f"); c.fillStyle = g, c.fillRect(0, 0, G, G);
    // sol: raios longos e curtos alternados
    c.save(), c.translate(512, 500); const k = cheio ? 0.8 : 1; c.scale(k, k); g = c.createRadialGradient(0, 0, 120, 0, 0, 470); g.addColorStop(0, "#ffd873"), g.addColorStop(1, "#c8641e"); c.fillStyle = g, c.globalAlpha = 0.5;
    for (let i = 0; i < 16; i++) { c.rotate(Math.PI / 8); const L = i % 2 ? 380 : 470; c.beginPath(), c.moveTo(-34, -262), c.lineTo(0, -L), c.lineTo(34, -262), c.fill(); }
    c.beginPath(), c.arc(0, 0, 236, 0, 7), c.fill(), c.restore();
    // o V do letreiro
    const w = cheio ? 500 : 620, h = (w * 214) / 206; c.shadowColor = "#1a0508", c.shadowBlur = 46, c.shadowOffsetY = 20, c.imageSmoothingQuality = "high"; c.drawImage(im, 0, 0, 206, 214, 512 - w / 2, 512 - h / 2 + 8, w, h); c.shadowColor = "transparent";
    if (!cheio) (c.strokeStyle = "#e4b95c"), (c.lineWidth = 30), c.beginPath(), c.roundRect(35, 35, G - 70, G - 70, 198), c.stroke(), (c.strokeStyle = "#5a1a14"), (c.lineWidth = 8), c.beginPath(), c.roundRect(56, 56, G - 112, G - 112, 180), c.stroke();
    const o = document.createElement("canvas"); o.width = o.height = lado; const x = o.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(v, 0, 0, lado, lado); return o.toDataURL("image/png");
  }, [logo, lado, cheio]);
  fs.writeFileSync(path.join(root, "public", nome + ".png"), Buffer.from(u.split(",")[1], "base64"));
}
await b.close();
