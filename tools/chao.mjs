// Grava servidor/chao.gz: em que quadrado dá pra pisar, em cada mapa e em cada andar de masmorra. O jogo tira isso do desenho 3D; o servidor não tem
// desenho, então lê daqui. MUDOU cenário, casa, morador ou masmorra: rode de novo (ONLINE.md). Uso: `npm run dev` em outro terminal e `node tools/chao.mjs`
// (precisa do Playwright; URL e PW_HOME se preciso). Monta em partes: `node tools/chao.mjs vale estrada` refaz só esses; `masmorras` refaz os andares.
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
const raiz = path.resolve(import.meta.dirname, ".."), saida = process.env.SAIDA ?? path.join(raiz, "servidor/chao.gz"), TODOS = ["vale", "estrada", "morro", "baixada", "breu", "brejo", "altamonte", "ferrovale", "floresta", "salinas", "passo", "garganta", "masmorras"];
const quer = process.argv.slice(2).length ? process.argv.slice(2) : TODOS, velho = fs.existsSync(saida) ? JSON.parse(gunzipSync(fs.readFileSync(saida)).toString()) : { mapas: {}, andares: {}, gente: [] };
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--mute-audio"] }), p = await b.newPage({ viewport: { width: 240, height: 160 } });
await p.routeWebSocket(/.*/, () => {}); // mexer num arquivo enquanto isto roda não recarrega a página
p.setDefaultTimeout(240000), p.on("pageerror", (e) => console.log("ERRO", e.message));
await p.addInitScript(() => localStorage.setItem("valdera-graficos", JSON.stringify({ modo: 3, auto: 3, v: 3 })));
await p.goto(process.env.URL ?? "http://127.0.0.1:8085/");
await p.evaluate(async () => { const { newCharacter, saveCharacter } = await import("/src/sim/character.ts"); saveCharacter(newCharacter("Chao", "guerreiro")); });
await p.reload(), await p.click("text=Continuar"), await p.waitForFunction(() => window.__game?.pronto);
// parado: daqui pra frente só interessa montar mapa
await p.evaluate(() => { const g = window.__game; cancelAnimationFrame(g.raf), (g.raf = 0), (g.fim = true); window.bits = (n, f) => { const u = new Uint8Array(Math.ceil(n / 8)); for (let i = 0; i < n; i++) if (f(i)) u[i >> 3] |= 1 << (i & 7); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }; });
// lugares bons de coleta, tirados da mesma regra do jogo: sorteia muitas vezes em cada região que acabou de abrir
velho.coleta ??= {};
// o vite que ficou aberto enquanto se editava entrega dois exemplares do mesmo arquivo: o da página e o deste `import`. Aí sairia só a planta, sem barril nem cama (01/01/2027)
if (!(await p.evaluate(async () => { const g = window.__game, { FLOORS } = await import("/src/sim/data/caves.ts"), { REGIOES } = await import("/src/sim/data/oficios.ts"), n = () => FLOORS[0].open.reduce((q, v) => q + (v === 1), 0), era = n(); g.setFloor(0), g.setFloor(-1); return n() < era && g.world.jaz.regs.every(({ r }) => REGIOES.includes(r)); }))) { console.log("PAROU: feche o `npm run dev`, abra de novo e rode outra vez. Nada foi gravado."); await b.close(); process.exit(1); }
const coleta = async () => { const r = await p.evaluate(async () => { const { REGIOES } = await import("/src/sim/data/oficios.ts"), J = window.__game.world.jaz, o = {}, era = J.pontos; for (const { r, lugar } of J.regs) { const i = REGIOES.indexOf(r); if (window.ja?.has(i)) continue; (window.ja ??= new Set()).add(i); const l = new Map(), fim = performance.now() + 2500; for (let k = 0; k < 400 && l.size < Math.max(40, r.n * 8) && performance.now() < fim; k++) { J.pontos = []; const q = lugar(); if (q) l.set(q.join(), q); } o[i] = [...l.values()]; } J.pontos = era; return o; }); for (const [i, l] of Object.entries(r)) velho.coleta[i] = [...new Map([...(velho.coleta[i] ?? []), ...l].map((q) => [q.join(), q])).values()]; /* junta com os de antes: medir de novo nunca diminui */ console.log("  coleta:", Object.values(r).map((l) => l.length).join(" ")); };
for (const m of quer) {
  const t = Date.now();
  if (m === "masmorras") {
    velho.andares = await p.evaluate(async () => { const g = window.__game, { FLOORS } = await import("/src/sim/data/caves.ts"), o = {}; for (let i = 0; i < FLOORS.length; i++) { g.setFloor(i); o[FLOORS[i].id] = window.bits(FLOORS[i].open.length, (k) => FLOORS[i].open[k] === 1); } g.setFloor(-1); return o; });
    await coleta();
    console.log(m, Object.keys(velho.andares).length, "andares", Math.round((Date.now() - t) / 1000) + " s");
    continue;
  }
  const r = await p.evaluate(async (m) => {
    const g = window.__game;
    if (m === "vale") { const { MAP_HALF: H } = await import("/src/sim/data/vale.ts"), S = H * 2 + 1; return { half: H, cz: 0, livres: window.bits(S * S, (k) => !g.noTerreo((k % S) - H, ((k / S) | 0) - H)) }; }
    const { TERRAS } = await import("/src/game/terras.ts"), T = TERRAS[m], S = T.half * 2 + 1;
    for (const _ of g.monta(m)) void _;
    const a = g.chaos[m].abertos, o = { half: T.half, cz: T.cz, livres: window.bits(S * S, (k) => !!a[k]) };
    const { land, g: grupo } = g.montadas[m]; delete g.montadas[m], land.larga(), land.solta(), grupo.removeFromParent(); // um de cada vez: doze mapas de pé não cabem
    return o;
  }, m);
  velho.mapas[m] = r;
  await coleta();
  console.log(m, (r.livres.length / 1366).toFixed(0) + " KB", Math.round((Date.now() - t) / 1000) + " s");
}
velho.gente = await p.evaluate(() => { const n = window.__game.npcs, l = new Map(); for (const d of [...n.list.map((q) => ({ id: q.d.id, x: q.x, z: q.z, andar: q.d.andar, path: q.d.path })), ...n.queue]) l.set(d.id, [d.id, Math.round(d.x), Math.round(d.z), d.andar ?? 0, Math.ceil(Math.max(0, ...(d.path ?? []).map(([a, b]) => Math.max(Math.abs(a - d.x), Math.abs(b - d.z)))))]); return [...l.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)); });
const pesca = new Set(await p.evaluate(async () => (await import("/src/sim/data/oficios.ts")).REGIOES.flatMap((r, i) => (r.of === "pesca" ? [i] : []))));
await b.close();
// lugar de coleta que fechou no desenho novo sai da lista
const pisa = (x, z) => { for (const { half: h, cz, livres } of soltos) { const i = x + h, j = z - cz + h, S = h * 2 + 1; if (i >= 0 && j >= 0 && i < S && j < S) { const k = j * S + i; return (livres[k >> 3] >> (k & 7)) & 1; } } return 1; }, soltos = Object.values(velho.mapas).map((q) => ({ ...q, livres: Buffer.from(q.livres, "base64") }));
// (o de pesca fica: cardume mora na água, onde não se pisa. Entre 30/12/2026 e 01/01/2027 este filtro deixou o jogo inteiro sem peixe)
for (const i in velho.coleta) if (!pesca.has(+i)) velho.coleta[i] = velho.coleta[i].filter(([x, z]) => pisa(x, z));
const z = gzipSync(JSON.stringify(velho), { level: 9 });
fs.writeFileSync(saida, z), console.log(path.relative(raiz, saida), (z.length / 1024).toFixed(0) + " KB,", Object.keys(velho.mapas).length, "mapas,", velho.gente.length, "moradores");
