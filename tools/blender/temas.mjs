// node tools/blender/temas.mjs saida.json : os 26 conjuntos (cor, perfil e enfeites) do jogo, prontos pro Blender
import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path"; import { pathToFileURL } from "node:url";
const R = path.resolve(import.meta.dirname, "../.."), saida = path.resolve(process.argv[2] ?? "temas.json");
const MAIS = { "oficina-armas.ts": "\nexport { T as TODOS };", "armas-suporte.ts": "\nexport { cabeca, FORMA as FORMA_S, BASE };", "armas-ladino.ts": "\nexport { FORMA as FORMA_L };", "armas-bardo.ts": "\nexport { FORMA as FORMA_B, TAMPO };" };
const src = `
import { TODOS, TEMA } from "${R}/src/game/oficina-armas"; import { cabeca, cabecaCetro, FORMA_S, BASE, temaS } from "${R}/src/game/armas-suporte"; import { formaS, pontaCabo, relicario, sinal, SINOS } from "${R}/src/game/armas-sinos"; import { FORMA_L } from "${R}/src/game/armas-ladino"; import { FORMA_B, TAMPO } from "${R}/src/game/armas-bardo";
import { shineOf, box, cone, ell, ring } from "${R}/src/game/sculpt";
const Q=[1,-1], PI=Math.PI, volta=(n,f)=>Array.from({length:n},(_,i)=>f(Math.cos(i/n*PI*2),Math.sin(i/n*PI*2),i)).flat();
const reta=(t)=>(1-0.2*t)*(t<0.8?1:Math.max(0,(1-t)/0.2));
// as três faixas de baixo não têm tema próprio no jogo: aqui ganham um, com as mesmas cores
const comum=(c)=>({ costas:c.costas, ...c });
const B={
 48: { fio:["#a8988a","#6e5e50"], g:"#8a6a50", gd:"#5a4636", w:"#7a5a3a", r:"#6a4c38", r2:"#a08a68", x:"#48b06c", gasto:1, meia:(t)=>Math.max(0,reta(t)*0.95-(Math.abs(t-0.34)<0.016?0.2:0)-(Math.abs(t-0.61)<0.022?0.26:0)-0.05*Math.abs(Math.sin(t*31))),
  guarda:(W,z,s)=>[box([0,0,z],[W,0.026*s,0.022*s],"#8a6a50",0.008),...Q.map(q=>box([q*W*0.94,0,z],[0.022*s,0.032*s,0.034*s],"#5a4636",0.008))], pomo:(z,s)=>[ell([0,0,z],[0.046*s,0.04*s,0.04*s],"#8a6a50",0.01)],
  gume:[[0,0.09],[0.12,0.12],[0.28,0.17],[0.3,0],[0.27,-0.19],[0.12,-0.1],[0,-0.08]], costas:(k,z)=>[box([-0.06*k,0,z],[0.05*k,0.034*k,0.055*k],"#5a4636",0.01)],
  maca:(z)=>[ell([0,0,z],[0.1,0.1,0.1],"#8a6a50",0.01),...volta(6,(c,s)=>cone([c*0.08,s*0.08,z],[c*0.17,s*0.17,z],0.026,0.004,"#a8988a",0.003)),cone([0,0,z+0.08],[0,0,z+0.18],0.026,0.004,"#a8988a",0.003)],
  topo:(z,s)=>[cone([0,0,z-0.03*s],[0.03*s,0,z+0.12*s],0.034*s,0.03*s,"#7a5a3a",0.01),cone([0.03*s,0,z+0.12*s],[-0.03*s,0,z+0.26*s],0.03*s,0.022*s,"#7a5a3a",0.01),cone([0.03*s,0,z+0.12*s],[0.12*s,0,z+0.22*s],0.022*s,0.01*s,"#7a5a3a",0.01),cone([-0.03*s,0,z+0.26*s],[0.05*s,0,z+0.31*s],0.022*s,0.012*s,"#7a5a3a",0.01)], joia:(z,s)=>[ell([0.05*s,0,z+0.235*s],[0.036*s,0.036*s,0.044*s],"#48b06c",0)],
  arco:{r:0,d:0.09,c:"#7a5a3a",pontas:(z,y,q)=>[ell([0,y,z],[0.02,0.02,0.03],"#5a4636",0.006)],meio:[cone([0,-0.09,-0.07],[0,-0.09,0.07],0.027,0.027,"#6a4c38")]}, besta:{sweep:0.1,pontas:(p,q)=>[ell(p,[0.026,0.026,0.026],"#5a4636",0.004)],frente:(z)=>[ell([0,0,z],[0.04,0.034,0.04],"#8a6a50",0.01)]},
  orbe:{core:"#5a9a78",lit:"#d8f0d8",aros:[]}, escudo:{forma:volta(16,(c,s)=>[[c*0.29,s*0.29]]),borda:"#6e5e50",campo:"#8a6440",k:0.9,tabuas:1,p:[ell([0.05,0,0],[0.035,0.07,0.07],"#8a7a6a",0.01),...volta(8,(c,s)=>ell([0.045,c*0.262,s*0.262],[0.012,0.014,0.014],"#8a7a6a",0))]} },
 49: { fio:["#f0b860","#a8682c"], g:"#d8983c", gd:"#8a5424", w:"#6a4028", r:"#a02c24", r2:"#e8bc6a", x:"#ffd24a", meia:(t)=>(0.72+0.42*Math.sin(Math.min(1,t*1.12)*PI*0.8))*(t<0.7?1:Math.max(0,(1-t)/0.3)**0.8), veio:["#ffe0a0",0.16,0.8],
  guarda:(W,z,s)=>[...Q.flatMap(q=>[cone([0,0,z],[q*W*0.62,0,z-0.01*s],0.03*s,0.028*s,"#d8983c",0.008),cone([q*W*0.62,0,z-0.01*s],[q*W*0.98,0,z+0.09*s],0.028*s,0.01*s,"#d8983c",0.008)]),ell([0,0,z],[0.045*s,0.04*s,0.045*s],"#8a5424",0.008),ell([0,0.02,z],[0.024*s,0.034*s,0.024*s],"#ffd24a",0)], pomo:(z,s)=>[ell([0,0,z],[0.05*s,0.04*s,0.044*s],"#d8983c",0.01),ell([0,0.012,z],[0.022*s,0.036*s,0.022*s],"#a02c24",0)],
  gume:[[0,0.07],[0.1,0.1],[0.27,0.28],[0.36,0.08],[0.33,-0.16],[0.18,-0.27],[0.1,-0.1],[0,-0.08]], costas:(k,z)=>[cone([0,0,z],[-0.17*k,0,z+0.05*k],0.036*k,0.006,"#d8983c",0.008)],
  maca:(z)=>[ell([0,0,z],[0.075,0.075,0.09],"#8a5424",0.01),...volta(8,(c,s)=>ell([c*0.062,s*0.062,z],[0.036,0.036,0.1],"#d8983c",0.004)),ell([0,0,z+0.11],[0.034,0.034,0.034],"#ffd24a",0.004)],
  topo:(z,s)=>[ell([0,0,z],[0.045*s,0.045*s,0.03*s],"#d8983c",0.01),...Q.flatMap(q=>[cone([0,0,z],[q*0.095*s,0,z+0.09*s],0.026*s,0.024*s,"#d8983c",0.01),cone([q*0.095*s,0,z+0.09*s],[q*0.085*s,0,z+0.2*s],0.024*s,0.018*s,"#d8983c",0.01),cone([q*0.085*s,0,z+0.2*s],[q*0.03*s,0,z+0.27*s],0.018*s,0.006*s,"#d8983c",0.01)])], joia:(z,s)=>[ell([0,0,z+0.125*s],[0.05*s,0.05*s,0.055*s],"#ffb02e",0)],
  arco:{r:0.05,d:0.09,c:"#7a3a20",pontas:(z,y,q)=>[ell([0,y,z],[0.024,0.024,0.036],"#d8983c",0.006)],meio:[cone([0,-0.09,-0.07],[0,-0.09,0.07],0.028,0.028,"#a02c24")]}, besta:{sweep:0.12,pontas:(p,q)=>[ell(p,[0.028,0.028,0.028],"#d8983c",0.004)],frente:(z)=>[ell([0,0.01,z],[0.044,0.036,0.05],"#d8983c",0.01)]},
  orbe:{core:"#d87a14",lit:"#ffe6a0",aros:[[0.3,1.24]]}, escudo:{forma:volta(16,(c,s)=>[[c*0.3,s*0.3]]),borda:"#d8983c",campo:"#a8241c",k:0.88,p:[ell([0.05,0,0],[0.03,0.07,0.07],"#d8983c",0.01),...volta(8,(c,s,i)=>cone([0.045,c*0.07,s*0.07],[0.045,c*(i%2?0.17:0.225),s*(i%2?0.17:0.225)],0.03,0.004,"#f0b860",0.003))]} },
 50: { fio:["#e4eaf2","#94a2b4"], g:"#d8a840", gd:"#6a7684", w:"#4e3a2c", r:"#2850b0", r2:"#dfe7ef", x:"#5ac0ff", meia:reta, veio:["#5a7ac0",0.2,0.72],
  guarda:(W,z,s)=>[...Q.flatMap(q=>[cone([0,0,z],[q*W*0.8,0,z+0.035*s],0.03*s,0.022*s,"#d8a840",0.008),cone([q*W*0.8,0,z+0.035*s],[q*W*0.95,0,z-0.04*s],0.022*s,0.008*s,"#d8a840",0.008),cone([q*W*0.3,0,z+0.02*s],[q*W*0.62,0,z+0.1*s],0.018*s,0.005*s,"#d8a840",0.006)]),ell([0,0.02,z],[0.03*s,0.036*s,0.036*s],"#5ac0ff",0)], pomo:(z,s)=>[ell([0,0,z],[0.048*s,0.04*s,0.044*s],"#d8a840",0.01),ell([0,0.012,z],[0.02*s,0.036*s,0.02*s],"#5ac0ff",0)],
  gume:[[0,0.08],[0.1,0.1],[0.26,0.24],[0.34,0.04],[0.27,-0.22],[0.12,-0.1],[0,-0.09]], costas:(k,z)=>[cone([0,0,z+0.02*k],[-0.19*k,0,z+0.04*k],0.04*k,0.006,"#94a2b4",0.008)],
  aletas:[6,[[0.02,-0.1],[0.075,-0.08],[0.115,0],[0.075,0.09],[0.02,0.11]],"#c4ced8"], maca:(z)=>[cone([0,0,z-0.12],[0,0,z+0.12],0.036,0.03,"#6a7684",0.006),cone([0,0,z+0.11],[0,0,z+0.19],0.034,0.004,"#d8a840",0.004),ell([0,0,z-0.12],[0.05,0.05,0.016],"#d8a840",0.004)],
  topo:(z,s)=>[ell([0,0,z],[0.045*s,0.045*s,0.03*s],"#d8a840",0.01),...volta(4,(c,q)=>cone([c*0.03*s,q*0.03*s,z],[c*0.055*s,q*0.055*s,z+0.15*s],0.018*s,0.006*s,"#d8a840",0.006))], joia:(z,s)=>[cone([0,0,z+0.04*s],[0,0,z+0.15*s],0.02*s,0.058*s,"#5ac0ff",0,{fac:6}),cone([0,0,z+0.15*s],[0,0,z+0.27*s],0.058*s,0.004*s,"#5ac0ff",0,{fac:6})],
  arco:{r:0.03,d:0.095,c:"#8a5a34",seg:"#2850b0",pontas:(z,y,q)=>[ell([0,y,z],[0.024,0.024,0.034],"#d8a840",0.006)],meio:[cone([0,-0.095,-0.07],[0,-0.095,0.07],0.028,0.028,"#2850b0")]}, besta:{sweep:0.1,pontas:(p,q)=>[ell(p,[0.027,0.027,0.027],"#d8a840",0.004)],frente:(z)=>[ell([0,0.01,z],[0.044,0.036,0.05],"#94a2b4",0.01),ell([0,0.04,z],[0.018,0.014,0.018],"#5ac0ff",0)]},
  orbe:{core:"#1c6ae0",lit:"#d0ecff",aros:[[0.4,1.24]]}, escudo:{forma:[[-0.25,0.3],[0,0.34],[0.25,0.3],[0.26,0.02],[0.16,-0.22],[0,-0.38],[-0.16,-0.22],[-0.26,0.02]],curva:true,borda:"#c4ced8",campo:"#2048b0",k:0.86,p:volta(8,(c,s,i)=>cone([0.05,0.03,0],[0.05,0.03+c*(i%2?0.07:0.14),s*(i%2?0.07:0.14)],0.024,0.003,"#e8b848",0.002))} },
};
const ORDEM={ enferrujado:48, bronze:49, ferro:50, ...TEMA }, saida={};
const seg=(f)=>{ try { return f(); } catch (e) { return []; } };
for (const [nome,v] of Object.entries(ORDEM)) {
  const t=TODOS[v]??B[v]; if (!t) { console.log("sem tema", nome, v); continue; }
  const s=v>=48&&v<=50?{...BASE[v],g:t.g,gd:t.gd,w:t.w,r:t.r,r2:t.r2,x:t.x}:temaS(v,t), k={ gs:[0.2,0.13,1.1], sw:[0.125,0.1,0.78], ka:[0.085,0.095,0.66], ad:[0.074,0.075,0.52] };
  const at=(u)=>[u*0.4,0.022,0.38-t.besta.sweep*Math.abs(u)**1.6+0.05*Math.abs(u)**6];
  saida[nome]={ v, fio:t.fio, lam:t.lam??t.fio, g:t.g, gd:t.gd, w:t.w, r:t.r, r2:t.r2, x:t.x, gasto:t.gasto??0, veio:t.veio??null, meia:Array.from({length:201},(_,i)=>t.meia(i/200)), gume:t.gume, duplo:!!t.duplo,
    mais: { gs:t.mais?t.mais(1.1,0.16,0.084):[], sw:t.mais?t.mais(0.78,0.12,0.055):[] }, guarda:Object.fromEntries(Object.entries(k).map(([a,b])=>[a,t.guarda(...b)])),
    pomo:{ gs:t.pomo(-0.33,1.1), sw:t.pomo(-0.125,0.9), ka:t.pomo(-0.315,0.78), ax:t.pomo(-0.37,0.8), ax2:t.pomo(-0.18,0.66), ma:t.pomo(-0.145,0.85), va:t.pomo(-0.12,0.62), ad:t.pomo(-0.092,0.68) },
    costas:t.costas(1,0.82), costas2:t.costas(0.66,0.43), aletas:t.aletas??null, maca:t.maca(0.56), topo:t.topo(0.6,1), joia:t.joia(0.6,1), topo2:t.topo(0.32,0.56), joia2:t.joia(0.32,0.56),
    arco:{ r:t.arco.r, d:t.arco.d, c:t.arco.c, seg:t.arco.seg??null, pontas:Q.flatMap(q=>t.arco.pontas(q*0.47,t.arco.r,q)), meio:t.arco.meio }, besta:{ sweep:t.besta.sweep, pontas:[...t.besta.pontas(at(1),1),...t.besta.pontas(at(-1),-1)], frente:t.besta.frente(0.38) },
    orbe:{ core:t.orbe.core, lit:t.orbe.lit, aros:t.orbe.aros, mais:t.orbe.mais?t.orbe.mais(0.094):[] }, escudo:{ ...t.escudo }, baculo:cabeca(s,0.58), cetro:cabecaCetro(s), sino:SINOS[formaS(v)[0]].p, lados:SINOS[formaS(v)[0]].lados, ponta:pontaCabo(formaS(v)[0],s), sinal:sinal(formaS(v)[1],s.g,s.x), capa:formaS(v)[1]%3, rel:relicario(formaS(v)[2],s), crista:s.crista(0.2,0), emblema:s.emblema.length?s.emblema:t.escudo.p, garra:FORMA_L[v]??[0,3,0.5], bardo:FORMA_B[v]??[0,0], tampo:TAMPO[v]??"#e4bf84" };
  const cores=new Set(); JSON.stringify(saida[nome],(a,b)=>{ if (typeof b==="string"&&b[0]==="#") cores.add(b); return b; }); saida[nome].brilho=Object.fromEntries([...cores].map(c=>[c,shineOf(c)]));
}
export default saida;`;
const f = path.join(path.dirname(saida), "temas.tmp.mjs");
await build({ stdin: { contents: src, resolveDir: R, loader: "ts" }, bundle: true, platform: "node", format: "esm", outfile: f, logLevel: "error", loader: { ".webp": "empty", ".png": "empty" }, define: { "import.meta.glob": "__glob" }, banner: { js: "const __glob = () => ({});" }, plugins: [{ name: "abre", setup(b) { b.onLoad({ filter: /src\/game\/(oficina-armas|armas-suporte|armas-ladino|armas-bardo)\.ts$/ }, (a) => ({ contents: fs.readFileSync(a.path, "utf8") + MAIS[path.basename(a.path)], loader: "ts" })); } }] });
const d = (await import(pathToFileURL(f).href)).default; fs.writeFileSync(saida, JSON.stringify(d)); console.log(Object.keys(d).length, "temas", Object.keys(d).join(" "));
process.exit(0);
