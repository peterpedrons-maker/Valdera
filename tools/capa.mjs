// Fotografa os oito personagens novos da tela de criação (homem e mulher), com a cara e a roupa com que cada classe começa e a luz do
// cenário dela: src/assets/menu/heroi-<classe>-<h|m>.webp (corpo inteiro, no mesmo lugar em que o boneco vivo aparece: serve enquanto ele
// carrega e no aparelho sem 3D) e rosto-<classe>-<h|m>.webp (o botão da classe).
// Uso: `npm run dev` em outro terminal, depois `node tools/capa.mjs [classe...]` (precisa do Playwright; URL e PW_HOME se preciso)
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage();
p.setDefaultTimeout(120000);
p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.goto(process.env.URL ?? "http://127.0.0.1:8085/");
const quer = process.argv.slice(2);
for (const c of ["guerreiro", "paladino", "cacador", "barbaro", "mago", "clerigo", "bardo", "ladino"]) for (const fem of [0, 1]) {
  if (quer.length && !quer.includes(c)) continue;
  const r = await p.evaluate(async ([c, fem]) => {
    const [{ Doll }, { trajeDe }, { newCharacter }, { PADRAO }, P, { LONGE }] = await Promise.all(["/src/game/doll.ts", "/src/game/aparencia.ts", "/src/sim/character.ts", "/src/sim/data/aparencia.ts", "/src/ui/Palco.tsx", "/src/ui/Criador.tsx"].map((m) => import(m)));
    const D = new Doll(), d = newCharacter("Novo", c, PADRAO[c][fem]), v = document.createElement("canvas");
    const veste = (eq) => new Promise((ok) => { const t = trajeDe({ ...d, equip: eq }); D.hero.setOutfit(t.w.type, t.app, t.look, t.w.variant, t.shield, 1, false, ok); });
    const passa = (n, o) => { for (let i = 0; i < n; i++) D.draw(v, 0.3, 0.05, o); };
    D.luz(P.CENA[c].luz);
    await veste(d.equip);
    passa(16, { w: 720, h: 900, ...LONGE });
    const corpo = v.toDataURL("image/webp", 0.88);
    const { head, ...resto } = d.equip;
    if (head) await veste(resto);
    D.hero.quieto = true;
    passa(16, { w: 176, h: 176, y: 1.6, alto: 0.66 });
    const o = document.createElement("canvas"), x = o.getContext("2d"), im = new Image();
    o.width = o.height = 128, im.src = P.cena(c, true), await im.decode();
    x.drawImage(im, 160, 20, 160, 160, 0, 0, 128, 128), x.drawImage(v, 0, 0, 128, 128);
    D.dispose();
    return [corpo, o.toDataURL("image/webp", 0.86)];
  }, [c, fem]);
  ["heroi", "rosto"].forEach((n, i) => fs.writeFileSync(path.resolve(import.meta.dirname, `../src/assets/menu/${n}-${c}-${fem ? "m" : "h"}.webp`), Buffer.from(r[i].split(",")[1], "base64")));
  console.log(c, fem);
}
await b.close();
