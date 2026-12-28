// node tools/painel-bichos.mjs saida "id,id,…" [lado=150] : uma linha por bicho, 12 momentos; e mede quem afunda ou estica
import { createRequire } from "node:module"; import fs from "node:fs"; const { chromium } = createRequire(process.env.PW_HOME ?? import.meta.url)("playwright");
const [out, ids, LX = "150"] = process.argv.slice(2), b = await chromium.launch({ args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 600, height: 400 } }); p.setDefaultTimeout(100000); p.on("pageerror", (e) => console.log("ERRO", e.message)); await p.routeWebSocket(/.*/, () => {});
await p.goto("http://127.0.0.1:" + (process.env.PORTA ?? "8085") + "/");
const [u, log] = await p.evaluate(async ([ids, L]) => {
  const T = await import("/node_modules/.vite/deps/three.js"), { CreatureView } = await import("/src/game/creature.ts"), { MONSTERS } = await import("/src/sim/data/monsters.ts");
  const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(L, L); R.outputColorSpace = T.SRGBColorSpace; const l = ids.split(","), C = document.createElement("canvas"); C.width = 12 * L; C.height = l.length * L; const x = C.getContext("2d"), log = [];
  const S = new T.Scene(); S.position.x = 4000; S.background = new T.Color("#8f8a80"); S.add(new T.HemisphereLight("#dfe8ff", "#8a7458", 1.9)); const s = new T.DirectionalLight("#fff0d8", 2.5); s.position.set(4, 6, 3); S.add(s);
  const ch = new T.Mesh(new T.PlaneGeometry(60, 60), new T.MeshLambertMaterial({ color: "#7d766a" })); ch.rotation.x = -Math.PI / 2; S.add(ch);
  const vs = l.map((id, i) => { const tpl = MONSTERS[id] ?? { id, levels: [1, 1], speed: 2, windup: 0.6, scale: 1 }, sim = { id: i + 3, tpl, level: tpl.levels[1], facing: 0, pos: { x: 0, z: 0 }, state: "idle", t: 0, deadT: 0, stats: { hpMax: 1 }, hp: 1 }; const v = new CreatureView(sim, S); v.group.visible = false; return [id, tpl, sim, v]; });
  for (let li = 0; li < vs.length; li++) {
    const [id, tpl, sim, v] = vs[li]; for (let k = 0; k < 2000 && v.falta; k++) { v.update(0.0001); await new Promise((r) => setTimeout(r, 20)); }
    const sz = v.size, top = v.def.top * sz, larg = Math.max(top * 1.5, (v.def.anat?.L ?? 0.3) * 4.6 * sz, 1.5), cam = new T.PerspectiveCamera(20, 1, 0.1, 80), d = larg / 2 / Math.tan((10 * Math.PI) / 180), an = 1.0, W = tpl.windup || 0.6;
    const anda = (st, seg, vel = 0, t0 = 0) => { const n = Math.round(seg * 60); for (let k = 0; k < n; k++) { t0 += 1 / 60; sim.state = st; st === "dead" ? (sim.deadT = t0) : (sim.t = t0); sim.pos.z += vel / 60; v.update(1 / 60); } return t0; };
    const mesh = v.root.children.find((o) => o.isSkinnedMesh), q = new T.Vector3(), rep = {};
    let base = 0;
    const foto = (i, nome) => {
      v.group.rotation.x = 0; for (const o of vs) o[3].group.visible = o[3] === v; S.updateMatrixWorld(true); const cx = sim.pos.x, cz = sim.pos.z; cam.position.set(4000 + cx + Math.sin(an) * d, top * 0.5 + d * 0.2, cz + Math.cos(an) * d); cam.lookAt(4000 + cx, top * 0.42, cz); ch.position.set(cx, 0, cz); s.position.set(cx + 4, 6, cz + 3); s.target.position.set(cx, 0, cz); s.target.updateMatrixWorld(); R.render(S, cam); x.drawImage(R.domElement, i * L, li * L);
      if (!mesh) return; let mi = 9, ma = -9, raio = 0; const ys = []; const g = mesh.geometry.attributes.position, P = Math.max(1, Math.floor(g.count / 700)); for (let k = 0; k < g.count; k += P) { mesh.getVertexPosition(k, q); q.applyMatrix4(mesh.matrixWorld); if (Number.isNaN(q.x)) { log.push(id + " NaN " + nome); break; } ys.push(q.y); ma = Math.max(ma, q.y); raio = Math.max(raio, Math.hypot(q.x - 4000 - cx, q.z - cz)); }
      ys.sort((a, b) => a - b); mi = ys[Math.floor(ys.length * 0.04)];
      if (i === 0) (base = mi), (rep.raio = raio); const lim = -0.09 * top; if (mi < lim && mi < base - 0.04) log.push(`${id} ${nome} afunda ${(-mi).toFixed(2)} de ${top.toFixed(1)}`); if (nome.startsWith("dead") && nome !== "dead.3" && mi > 0.1 * top) log.push(`${id} ${nome} flutua ${mi.toFixed(2)}`); if (raio > rep.raio * 2.3 + 0.7) log.push(`${id} ${nome} estica ${raio.toFixed(1)} (era ${rep.raio.toFixed(1)})`); };
    v.t = 3; anda("idle", 0.6); foto(0, "idle"); const vw = tpl.speed * 0.42; anda("wander", 0.9, vw); foto(1, "anda"); anda("wander", 0.33, vw); foto(2, "anda"); anda("chase", 0.8, tpl.speed); foto(3, "corre"); anda("chase", 0.17, tpl.speed); foto(4, "corre"); anda("chase", 0.12, 0);
    anda("windup", W - 0.02); foto(5, "arma"); let t = anda("strike", 0.09); foto(6, "bate"); anda("strike", 0.12, 0, t); foto(7, "bate"); anda("recover", 0.6); anda("hit", 0.08); foto(8, "hit"); t = anda("dead", 0.3); foto(9, "dead.3"); t = anda("dead", 0.4, 0, t); foto(10, "dead.7"); anda("dead", 0.8, 0, t); foto(11, "dead1.5");
    x.fillStyle = "#fff"; x.font = "13px sans-serif"; x.fillText(id + (mesh ? " " + Math.round(mesh.geometry.attributes.position.count / 1000) + "k" : ""), 4, li * L + 13); v.dispose();
  }
  return [C.toDataURL("image/jpeg", 0.88), log.join("\n")];
}, [ids, +LX]);
fs.writeFileSync((process.env.PASTA ?? ".") + "/" + out + ".jpg", Buffer.from(u.split(",")[1], "base64")); console.log(log || "limpo"); await b.close();
