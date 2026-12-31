// Fotos de um andar dentro do jogo, com gente e inimigos de enfeite. Precisa do `npm run dev` no ar.
//   node tools/fotos-andar.mjs pasta andar '[{"n":"nome","at":[x,z],"l":linhas,"rei":"meio","gente":[["guerreiro",dx,dz]],"bichos":[["corpo",x,z,escala,"#cor","base"]],"capa":true}]'  (LARG, ALT)
import { createRequire } from "node:module"; const { chromium } = createRequire(import.meta.url)("playwright");
const [pasta, andar, lista] = process.argv.slice(2), b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--mute-audio"] });
const p = await b.newPage({ viewport: { width: +(process.env.LARG ?? 960), height: +(process.env.ALT ?? 540) } }); p.setDefaultTimeout(100000), p.on("pageerror", (e) => console.log("ERRO", e.message.slice(0, 300)));
await p.addInitScript((q) => localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3 })), +(process.env.QUALIDADE ?? 1)); await p.routeWebSocket(/.*/, () => {});
await p.goto(`http://127.0.0.1:${process.env.PORTA ?? 8085}/`); await p.getByRole("button", { name: /Campo de Prova/ }).click(); await p.waitForFunction(() => window.__game?.world && !document.querySelector(".loading-screen"));
for (const f of JSON.parse(lista)) {
  const r = await p.evaluate(async ([andar, f]) => {
    const G = window.__game, W = G.world, { FLOORS } = await import("/src/sim/data/caves.ts"), { MONSTERS } = await import("/src/sim/data/monsters.ts"), { forgetCaves } = await import("/src/game/cave.ts"), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
    cancelAnimationFrame(G.raf), (G.watchFps = G.save = () => {}); let T = (window.__T ??= 1e6); const render = (window.__R ??= G.pr.render), fr = (dt, on) => { (G.last = T), (T += dt * 1000), (G.pr.render = on ? render : () => {}), G.frame(T), cancelAnimationFrame(G.raf), (G.pr.render = render); };
    const i = FLOORS.findIndex((q) => q.id === andar), F = FLOORS[i]; for (const o of F.obras) if (o.k === "rei-molde" && f.rei) o.v = f.rei; if (f.rei) forgetCaves();
    G.become(f.cls ?? "guerreiro", 22); [...W.mobs].forEach((m) => W.remove(m)); W.moveTo(F.ox + f.at[0], F.oz + f.at[1]); G.setFloor(i), (G.fade = 0);
    const ms = (f.bichos ?? []).map(([corpo, x, z, esc = 1, tint, base = "golem-ferro", nome]) => { const id = "enfeite-" + corpo + x + "-" + z; MONSTERS[id] = { ...MONSTERS[base], id, body: MONSTERS[corpo]?.body ?? corpo, scale: (MONSTERS[corpo]?.scale ?? 1) * esc, tint: tint ?? MONSTERS[corpo]?.tint, moves: [], aggro: 0, still: true, wander: 0, name: nome ?? MONSTERS[base].name, levels: [22, 22] }; const antes = new Set(W.mobs); W.place(id, 22, F.ox + x, F.oz + z, 1); const m = [...W.mobs].find((q) => !antes.has(q)); if (!m) throw new Error("não coube: " + id); (m.wait = 99), (m.home = [F.ox + x, F.oz + z]); return m; });
    const st = document.createElement("style"); st.textContent = f.hud ? ".topo{display:none!important}" : ".play>*:not(.canvas):not(.hud){display:none!important}.hud>*{display:none!important}.npc-tag{display:none!important}"; document.head.append(st);
    for (let q = 0; q < 900 && (q < (ms.length ? 230 : 130) || !G.hero.ready || ms.some((m) => !G.views.has(m.id) || G.views.get(m.id).corpo?.ready === false)); q++) { W.target = null, (W.me.dead = false), (G.ch.d.hp = G.ch.stats.hpMax); if (q > 130) await dorme(40); for (const m of ms) (m.angry = false), (m.wait = 99), (m.born = 0), (m.busy = 0), (m.target = null), (m.x = m.fx = m.home[0]), (m.z = m.fz = m.home[1]), (m.path = []), (m.t = 1), (m.hold = 9), (m.facing = Math.atan2(W.me.x - m.x, W.me.z - m.z)); (G.rows = G.rowsT = f.l ?? 11), fr(0.03), q % 3 || (await dorme(20)); }
    if (f.capa) { st.textContent += ".nameplates,.tags,.overlay,[class*=plate],[class*=tag]{visibility:hidden!important}"; G.scene.traverse((o) => { if (o === G.hero.rig.group) o.visible = false; }); }
    for (let q = 0; q < 3; q++) (G.rows = G.rowsT = f.l ?? 11), fr(0.03, true); window.__T = T; st.disabled = false; return [F.obras.length, ms.map((m) => [m.x - F.ox, m.z - F.oz, G.views.get(m.id)?.corpo?.ready]), W.me.x - F.ox, W.me.z - F.oz];
  }, [andar, f]);
  console.log(f.n, JSON.stringify(r)); await p.screenshot({ path: `${pasta}/${f.n}.png` });
}
await b.close();
