// Luta de verdade contra um chefe, em foto ou em vídeo com som: o herói sai do vermelho, bate e usa habilidade. É assim que se julga o RITMO
// de um chefe (BESTIARIO.md, "Ritmo de chefe"); golpe solto engana. Precisa do `npm run dev` no ar e do Playwright (e do ffmpeg, pro vídeo).
//   node tools/filma-chefe.mjs foto  saida.jpg classe andar x,z chefe segundos "golpe;golpe"      uma folha, um quadro a cada PASSO (0,12 s)
//   node tools/filma-chefe.mjs video saida.mp4 classe andar x,z chefe segundos "golpe;golpe"
// A lista é a ordem dos golpes fortes (vazia = ele escolhe). VIDA = quanto de vida ele tem, de 0 a 1 (muda a fase). LINHAS = altura da cena.
// MEC="0.6,0.3": baixa a vida dele até ali, pra mecânica acontecer. IGNORA=1: o herói não obedece.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const require = createRequire(process.env.PW_HOME ?? import.meta.url), { chromium } = require("playwright");
const [modo, saida, cls, andar, at, chefe, seg, lista = ""] = process.argv.slice(2), FPS = 30, video = modo === "video";
const b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: video ? { width: 1280, height: 720 } : { width: 640, height: 480 } });
p.setDefaultTimeout(110000), p.on("pageerror", (e) => console.log("ERRO", e.message)), process.env.FALA && p.on("console", (m) => console.log(m.text().slice(0, 200)));
await p.addInitScript((q) => {
  localStorage.setItem("valdera-graficos", JSON.stringify({ modo: q, auto: q, v: 3 }));
  // som: o relógio passa a ser o do vídeo, e cada gravação tocada fica anotada pra ser mixada no fim
  const V = (window.__v = { t: 0, on: false, log: [] }), A = window.AudioContext;
  window.AudioContext = class extends A { get currentTime() { return V.t; } };
  const st = (window.__toca = AudioBufferSourceNode.prototype.start), co = AudioNode.prototype.connect;
  AudioNode.prototype.connect = function (n, ...r) { if (this instanceof AudioBufferSourceNode) this.__g = n; return co.call(this, n, ...r); };
  AudioBufferSourceNode.prototype.start = function (w = 0, o = 0) { if (V.on && this.buffer.duration < 20) V.log.push([this.buffer, w, o, this.playbackRate.value, this.__g?.gain?.value ?? 1]); st.call(this, 0, o); };
}, +(process.env.QUALIDADE ?? 1));
// arquivo salvo no meio da gravação faz o servidor de desenvolvimento recarregar a página (o herói aparece na cidade): corta esse canal
await p.routeWebSocket(/.*/, () => {});
await p.goto(`http://127.0.0.1:${process.env.PORTA ?? 8085}/`);
await p.getByRole("button", { name: /Campo de Prova/ }).click();
await p.waitForFunction(() => window.__game?.world && !document.querySelector(".loading-screen"));
await p.evaluate(async ([cls, andar, at, chefe, lista, linhas, vida, video, mecanicas, ignora]) => {
  const G = window.__game, W = G.world, V = window.__v, A = await import("/src/game/audio.ts"), { FLOORS } = await import("/src/sim/data/caves.ts"), { SKILL } = await import("/src/sim/data/skills.ts"), { MONSTERS } = await import("/src/sim/data/monsters.ts"), { dica } = await import("/src/sim/mec-chefe.ts");
  cancelAnimationFrame(G.raf), (G.watchFps = G.save = () => {});
  let T = 1e6; const render = G.pr.render, dorme = (ms) => new Promise((r) => setTimeout(r, ms));
  const fr = (dt, on) => { (G.last = T), (T += dt * 1000), V.on && (V.t += dt), (G.pr.render = on ? render : () => {}), G.frame(T), cancelAnimationFrame(G.raf), (G.pr.render = render); };
  A.unlockAudio(), G.become(cls, MONSTERS[chefe].levels[0]);
  const i = FLOORS.findIndex((f) => f.id === andar), f = FLOORS[i], [X, Z] = at.split(",").map(Number), bx = f.ox + X, bz = f.oz + Z;
  W.moveTo(bx, bz + 4), G.setFloor(i), (G.fade = 0), [...W.mobs].forEach((m) => W.remove(m)), W.place(chefe, MONSTERS[chefe].levels[0], bx, bz, 1);
  const m = W.mobs[0]; (m.home = [bx, bz]), (m.wait = 99);
  for (let q = 0; q < 400 && (q < 70 || !G.hero.ready || G.views.get(m.id)?.corpo?.ready === false); q++) (m.angry = false), (m.born = 1e9), fr(0.02), await dorme(30);
  const st = document.createElement("style"); st.textContent = `.play>*:not(.canvas):not(.hud){display:none!important}.hud>*:not(.topo){display:none!important}.npc-tag{display:none!important}`; document.head.append(st);
  m.born = 0; const sk = Object.keys(G.ch.d.skills).filter((id) => SKILL[id] && ["melee", "arc", "cone", "ring", "line", "bolt", "blast"].includes(SKILL[id].kind)), ordem = lista ? lista.split(";") : [], mv = m.sim.tpl.moves;
  const V8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]; let prox = 2.2, vez = 0, esp = 0, espera = 1.2, vida2 = vida; const mecs = [...mecanicas];
  const max = () => m.sim.stats.hpMax; let foi = false;
  window.__luta = (dt, on = true) => {
    (G.ch.d.hp = Math.max(G.ch.d.hp, G.ch.stats.hpMax * 0.45)), (G.ch.d.mp = 9999), (m.sim.hp = Math.max(m.sim.hp, max() * (mecs.length || W.mecBoss ? Math.min(vida, vida2) : vida2) * 0.985)), foi || ((m.sim.hp = max() * Math.min(1, vida + 0.03)), (foi = true));
    if (ordem.length) { mv.forEach((q, j) => (m.mv[j] = 99)); if (vez < ordem.length) { const j = mv.findIndex((q) => q.id === ordem[vez]); if (m.busy <= 0 && !(m.hold > 0) && !m.next && (m.calm ?? 0) <= 0) (m.mv[j] = 0), (m.seq = j), (esp += dt); if (m.sim.act === ordem[vez] || esp > 2.5) vez++, (esp = 0); } }
    // mecânica: obedece (ou, com IGNORA=1, faz de conta que não viu)
    const q = ignora ? null : dica(W);
    if (q === "ajuda") { const a = W.mobs.filter((o) => W.mecBoss.ids.includes(o.id) && o.sim.hp > 0).sort((p, o) => Math.hypot(p.x - W.me.x, p.z - W.me.z) - Math.hypot(o.x - W.me.x, o.z - W.me.z))[0]; if (a && W.target !== a) W.attack(a); if ((prox -= dt) <= 0) (prox = 1.2), W.cast(sk[Math.floor(Math.random() * sk.length)]); return linhas && (G.rows = G.rowsT = linhas), fr(dt, on); }
    if (W.mecBoss && q && typeof q === "object") { W.target = null; if (q.x !== W.me.x || q.z !== W.me.z) { const c = W.path(W.me.x, W.me.z, q.x, q.z, W.mecBoss.d.k === "persegue" ? 1 : 0, 900)[0]; if (c && W.me.t >= 1 && !W.me.path.length) W.me.path = [c]; } return linhas && (G.rows = G.rowsT = linhas), fr(dt, on); }
    if (!W.mecBoss && mecs.length && m.busy <= 0 && !m.rush && (m.mecT = 0, espera -= dt) <= 0) { const f = mecs.shift(); (m.sim.hp = max() * f), (vida2 = f), (espera = 1.6); }
    const mk = W.marks.filter((q) => q.t < 0.75 && q.tiles.some(([x, z]) => x === W.me.x && z === W.me.z));
    if (mk.length && W.me.t >= 1) { const ruim = (x, z) => W.marks.reduce((n, q) => n + (q.t < 0.9 && q.tiles.some((a) => a[0] === x && a[1] === z) ? 1 : 0), 0), l = V8.map(([a, b]) => [a, b, ruim(W.me.x + a, W.me.z + b) * 10 + ruim(W.me.x + a * 2, W.me.z + b * 2) + Math.hypot(W.me.x + a - m.x, W.me.z + b - m.z) * 0.05]).filter(([a, b]) => W.free(W.me.x + a, W.me.z + b)).sort((a, b) => a[2] - b[2])[0]; if (l) W.step(W.me, l[0], l[1], 4.5); }
    else if (!mk.length) { if (W.target !== m) W.attack(m); if ((prox -= dt) <= 0 && Math.max(Math.abs(m.x - W.me.x), Math.abs(m.z - W.me.z)) <= 2) (prox = 1.9), W.cast(sk[Math.floor(Math.random() * sk.length)]); }
    linhas && (G.rows = G.rowsT = linhas), fr(dt, on);
  };
  W.attack(m), (window.__m = m);
}, [cls, andar, at, chefe, lista, +(process.env.LINHAS ?? 11), +(process.env.VIDA ?? 0.95), video, (process.env.MEC ?? "").split(",").filter(Boolean).map(Number), process.env.IGNORA === "1"]);
if (!video) {
  const P = +(process.env.PASSO ?? 0.12), im = await p.evaluate(async ([seg, P]) => {
    const G = window.__game, n = Math.round(seg / P), C = 8, w = 320, h = 240, v = document.createElement("canvas"), x = v.getContext("2d"); (v.width = w * C), (v.height = h * Math.ceil(n / C)), (x.font = "bold 14px sans-serif");
    for (let i = 0; i < n; i++) { for (let k = 0; k < 4; k++) window.__luta(P / 4, k === 3); x.drawImage(G.canvas, (i % C) * w, Math.floor(i / C) * h, w, h), (x.fillStyle = "#fff"), x.fillText(`${(i * P).toFixed(1)} ${window.__m.sim.act ?? ""} ${window.__m.sim.state}`, (i % C) * w + 6, Math.floor(i / C) * h + 16); if (i % 6 === 0) await new Promise((r) => setTimeout(r, 30)); }
    return v.toDataURL("image/jpeg", 0.85);
  }, [+seg, P]);
  writeFileSync(saida, Buffer.from(im.split(",")[1], "base64"));
} else {
  const dir = mkdtempSync(join(tmpdir(), "filma-")); let n = 0;
  await p.evaluate(() => { (window.__v.log.length = 0), (window.__v.t = 0), (window.__v.on = true); });
  for (let i = 0; i < +seg * FPS; i++) { await p.evaluate((q) => { window.__luta(q, false), window.__luta(q); }, 0.5 / FPS); await p.screenshot({ path: join(dir, `${String(n++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 }); }
  const pcm = await p.evaluate(async (dur) => {
    const c = new OfflineAudioContext(2, Math.ceil(48000 * dur), 48000);
    for (const [bf, w, o, r, g] of window.__v.log) { const s = c.createBufferSource(), k = c.createGain(); (s.buffer = bf), (s.playbackRate.value = r), (k.gain.value = g * 0.8), s.connect(k), k.connect(c.destination), window.__toca.call(s, w, o); }
    const q = await c.startRendering(), L = q.getChannelData(0), R = q.getChannelData(1), u = new Uint8Array(L.length * 4), dv = new DataView(u.buffer);
    for (let i = 0; i < L.length; i++) dv.setInt16(i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true), dv.setInt16(i * 4 + 2, Math.max(-1, Math.min(1, R[i])) * 32767, true);
    let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(t);
  }, n / FPS);
  writeFileSync(join(dir, "som.pcm"), Buffer.from(pcm, "base64"));
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", join(dir, "%05d.jpg"), "-f", "s16le", "-ar", "48000", "-ac", "2", "-i", join(dir, "som.pcm"), "-af", "loudnorm=I=-17:TP=-1.5", "-ar", "48000", "-c:v", "libx264", "-preset", "veryfast", "-crf", "21", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", saida]);
  console.log(n, "quadros,", await p.evaluate(() => window.__v.log.length), "sons");
  rmSync(dir, { recursive: true });
}
await b.close();
