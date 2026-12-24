"""Monta os efeitos sonoros do jogo a partir de gravações de domínio público.

    python3 tools/sons.py [pasta do acervo]      (precisa de ffmpeg, fluidsynth, numpy e scipy)

A receita de cada som está em tools/sons.json: pacote, volume alvo (dB), duração máxima e versões. Cada versão soma camadas
no mesmo instante: [gravação, de, até, ganho em dB, tom]. Gravação é "oga:pagina/arquivo" (OpenGameArt) ou "fsd:id" (Freesound,
pelo acervo FSD50K); o que faltar na pasta do acervo é baixado sozinho. Quem gravou o quê: CREDITOS.md. Regras: SOM.md.
"""
import os,sys,re,json,glob,subprocess,tempfile,zipfile,urllib.parse,numpy as np
from concurrent.futures import ThreadPoolExecutor
from scipy.signal import butter,sosfilt
AQUI=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,AQUI)
import musica as MU
R=json.load(open(AQUI+"/sons.json")); SR=44100; D=sys.argv[1] if len(sys.argv)>1 else os.path.expanduser("~/.cache/valdera-sons")
SAI=os.path.join(AQUI,"../src/assets/sons"); os.makedirs(SAI,exist_ok=True)
AUDIO=(".wav",".ogg",".mp3",".flac")
def curl(u,f):
    os.makedirs(os.path.dirname(f),exist_ok=True); print("baixa",u,flush=True); subprocess.run(["curl","-sfL","-m","120","-o",f,u],check=True)
def pacote(s):
    d=f"{D}/oga/{s}"
    for u in R["paginas"][s]:
        n=re.sub(r"[^\w.-]","_",urllib.parse.unquote(u.split("/")[-1])); a=f"{d}/{n}"
        if not os.path.exists(a): curl(u,a)
        if n.lower().endswith(".zip"):
            with zipfile.ZipFile(a) as z:
                for i in z.infolist():
                    if i.filename.lower().endswith(AUDIO) and "__MACOSX" not in i.filename and i.file_size<60e6:
                        open(f"{d}/"+re.sub(r"[^\w.-]","_",i.filename.replace("/","__")),"wb").write(z.read(i))
def arquivo(g):
    k,_,v=g.partition(":")
    return f"{D}/fsd/{v.split('/')[-1]}.wav" if k=="fsd" else f"{D}/oga/{v}"
def acervo():
    fs={l[0] for v in R["sons"].values() for c in v[3] for l in c}|{v[0] for v in R["camas"].values()}
    fs=[g for g in sorted(fs) if not os.path.exists(arquivo(g))]
    for s in sorted({g[4:].split("/")[0] for g in fs if g.startswith("oga:")}): pacote(s)
    for g in fs:
        if g.startswith("fsd:"): curl(f"https://huggingface.co/datasets/Fhrozen/FSD50k/resolve/main/clips/{g[4:]}.wav",arquivo(g))
def le(f,a,b,tom=1):
    if f[:4] in("oga:","fsd:"): f=arquivo(f)
    r=subprocess.run(["ffmpeg","-v","error","-ss",str(a),"-t",str(b-a),"-i",f,"-af",f"asetrate={int(SR*tom)},aresample={SR}" if tom!=1 else "anull","-ac","1","-ar",str(SR),"-f","f32le","-"] if tom==1 else ["ffmpeg","-v","error","-ss",str(a),"-t",str(b-a),"-i",f,"-af",f"aresample={SR},asetrate={int(SR*tom)},aresample={SR}","-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True).stdout
    return np.frombuffer(r,np.float32).astype(np.float64).copy()
def topo(x,w=.1):
    n=int(w*SR)
    if len(x)<n: return 10*np.log10((x**2).sum()/n+1e-12)
    c=np.cumsum(np.r_[0,x**2]); return 10*np.log10((c[n:]-c[:-n]).max()/n+1e-12)
def ataque(x,lim=-26):
    """tira o silêncio e o chiado de antes: a batida começa na hora"""
    e=np.abs(x); m=e.max()
    if m<1e-5: return x
    i=int(np.argmax(e>m*10**(lim/20))); return x[max(0,i-int(.003*SR)):]
SECOS=set("corte corte-forte pancada pancada-forte flechada osso pedra metal madeira palha gelo gosma vidro escudo lamina chao arco besta quebra racha explosao canhao sino-grande chicote desaba coice talheres ferro-cai neve tesoura portao lustre tronco gongo estalo-osso porta fio tentaculo onda".split())
def seco(x,folga=.003):
    """pancada: joga fora tudo que vem antes do primeiro golpe de verdade (metade do pico). Nada de 'barulhinho antes'"""
    n=max(1,int(.0025*SR)); e=np.array([np.abs(x[i:i+n]).max() for i in range(0,max(1,len(x)-n),n)]); i=int(np.argmax(e>e.max()*.5))*n
    return x[max(0,i-int(folga*SR)):]
def limita(x):
    return np.where(np.abs(x)>.7,np.sign(x)*(.7+.27*np.tanh((np.abs(x)-.7)/.27)),x)
GRAVE=butter(2,55,"high",fs=SR,output="sos")
def faz(ident,db,mx,camadas,manso):
    y=np.zeros(int(mx*SR)+SR)
    for f,a,b,g,t in camadas:
        z=le(f,a,b,t)
        if len(z)<200: print("VAZIO",ident,f,a,b); z=np.random.randn(2000)*1e-4
        x=ataque(sosfilt(GRAVE,z),-30 if manso else -24)
        if ident in SECOS: x=seco(x)
        if len(camadas)>1: x=x/(10**(topo(x)/20)+1e-9)*.1  # camadas entram niveladas; o ganho manda
        x=x*10**(g/20); n=min(len(x),len(y)); y[:n]+=x[:n]
    if ident in SECOS: y=seco(y)
    k=np.nonzero(np.abs(y)>np.abs(y).max()*10**(-46/20))[0]; y=y[:min(len(y),(k[-1]+1) if len(k) else 1,int(mx*SR))]
    n=min(len(y)//3,int((.12 if manso else .05)*SR)); a=int((.012 if manso else .0012)*SR)
    y[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; y[:a]*=np.linspace(0,1,a)
    return limita(y*10**((db-topo(y))/20))
def sf(nome,prog,ns,dur,db):
    m=MU.Musica(nome,60,4,8,1); p=m.parte(prog,-20)
    for t,d,k,v in ns: p.ev.append((t,d,k,v))
    with tempfile.TemporaryDirectory() as t:
        MU.midi(p,t+"/a.mid"); subprocess.run(["fluidsynth","-ni","-q","-g","0.7","-R","0.4","-C","0","-r",str(SR),"-F",t+"/a.wav",MU.FONTE,t+"/a.mid"],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); x=le(t+"/a.wav",0,dur)
    n=int(min(.5,dur/3)*SR); x[-n:]*=np.cos(np.linspace(0,np.pi/2,n))**2; x=ataque(x,-34); return limita(x*10**((db-topo(x))/20))
def som(*xs):
    n=max(map(len,xs)); y=np.zeros(n)
    for x in xs: y[:len(x)]+=x
    return y
def instrumentos():
    har=lambda ks,p=.07,v=70:[(i*p,3,k,v) for i,k in enumerate(ks)]
    return {
    "tambor":[sf("t",116,[(0,1,k,112)],1.0,-17) for k in(40,41,39)],
    "aviso":[sf("t",116,[(0,1,k,100),(.17,1,k,118)],1.1,-19) for k in(43,42)],
    "sino":[sf("s",14,[(0,4,k,96)],3.0,-20) for k in(57,59)],
    "coro":[sf("c",52,[(0,1.3,k,84) for k in(50,57,62,66)],2.0,-22),sf("c",52,[(0,1.3,k,84) for k in(52,59,64,67)],2.0,-22)],
    "harpa":[sf("h",46,har((62,66,69,74,78)),1.8,-22),sf("h",46,har((62,67,71,74,79)),1.8,-22)],
    "cura":[sf("h",46,har((67,71,74,79,83,86),.055),1.9,-22),sf("h",46,har((66,69,74,78,81,86),.055),1.9,-22)],
    "sagrado":[som(sf("s",14,[(0,2,74,80)],2.0,-24),sf("c",52,[(0,1,k,80) for k in(62,66,69)],1.6,-24)),som(sf("s",14,[(0,2,76,80)],2.0,-24),sf("c",52,[(0,1,k,80) for k in(64,67,71)],1.6,-24))]}
def instrumentos_golpes(): # trompa de guerra, órgão, e coração (tímpano, dois toques)
    return {
    "trompa":[sf("p",60,[(0,1.2,38,112),(0,1.2,45,108),(0,1.2,50,100)],1.7,-18),sf("p",60,[(0,.3,38,108),(0,.3,45,104),(.3,1.1,43,114),(.3,1.1,50,108)],1.9,-18)],
    "orgao":[sf("o",19,[(0,1.0,k,112) for k in ks],1.6,-16) for ks in((50,57,62,65),(48,55,60,64),(53,57,60,65))],
    "coracao":[sf("b",47,[(0,.4,36,120),(.24,.4,33,96)],1.0,-14),sf("b",47,[(0,.4,35,120),(.24,.4,33,96)],1.0,-14)]}
def camas():
    out={}
    for k,(f,a,d,db,tons) in R["camas"].items():
        c=.9; n=int(c*SR); x=None; w=np.linspace(0,np.pi/2,n)
        for t in tons: # emenda uma fita na outra com passagem suave
            q=sosfilt(GRAVE,le(f,a,a+d,t))
            if x is None: x=q
            else: x=np.r_[x[:-n],x[-n:]*np.cos(w)+q[:n]*np.sin(w),q[n:]]
        L=len(x)-n
        if k=="cama-caverna": x=sosfilt(butter(2,900,"low",fs=SR,output="sos"),x)
        w=np.linspace(0,np.pi/2,n); y=x[:L].copy(); y[:n]=x[:n]*np.sin(w)+x[L:L+n]*np.cos(w) # a ponta do fim entra por cima do começo: emenda
        out[k]=[limita(y*10**((db-10*np.log10((y**2).mean()+1e-12))/20))]
    return out
def mp3(x,k):
    r=subprocess.run(["ffmpeg","-v","error","-f","f32le","-ar",str(SR),"-ac","1","-i","-","-c:a","libmp3lame","-b:a",k,"-f","mp3","-"],input=x.astype(np.float32).tobytes(),capture_output=True); assert r.stdout,r.stderr; return r.stdout
if __name__=="__main__":
    acervo(); T={}
    def um(kv): k,(p,db,m,v)=kv; return k,p,[faz(k,db,m,c,p in("bichos","lugar") or k.startswith(("passo","mulher","homem","grito","esforco")) or k in("tremor","galope","ronco","rajada","revoada","lava","pavio","asas")) for c in v]
    with ThreadPoolExecutor(4) as ex:
        for k,p,l in ex.map(um,R["sons"].items()): T[k]=(p,l)
    for k,l in instrumentos().items(): T[k]=("geral",l)
    for k,l in instrumentos_golpes().items(): T[k]=("golpes",l)
    for k,l in camas().items(): T[k]=("lugar",l)
    ind={}; pac={p:bytearray() for p in("geral","bichos","lugar","golpes")}
    for k,(p,l) in sorted(T.items()):
        v=[]
        for i,x in enumerate(l):
            b=mp3(x,"56k" if k.startswith("cama") else "72k"); v.append([len(pac[p]),len(b)]); pac[p]+=b
        ind[k]={"p":p,"v":v}
    for p,b in pac.items(): open(f"{SAI}/{p}.bin","wb").write(b); print(p,len(b)//1024,"KB")
    open(SAI+"/indice.json","w").write("{\n"+",\n".join(f' {json.dumps(k)}: {json.dumps(v,separators=(",",":"))}' for k,v in ind.items())+"\n}\n"); print(len(ind),"sons")
