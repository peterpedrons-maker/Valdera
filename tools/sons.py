"""Monta os efeitos sonoros do jogo a partir de gravações de domínio público.

    python3 tools/sons.py [pasta do acervo | bardo | so nome nome…]     (precisa de ffmpeg, fluidsynth, numpy e scipy)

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
SO=sys.argv[2:] if D=="so" else []
if SO: D=os.path.expanduser("~/.cache/valdera-sons")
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
def acervo(so=None):
    fs={l[0] for k,v in R["sons"].items() if not so or k in so for c in v[3] for l in c}|({v[0] for v in R["camas"].values()} if not so else set())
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
# Som de habilidade repete centenas de vezes por hora: nada estridente (SOM.md). Corte de agudo (Hz), entrada macia (ms) e volume final (dB)
MACIO={"arco":(1500,4,-22),"besta":(1700,4,-20),"arco-puxa":(1500,20,-28),"flecha-passa":(1400,12,-31),"armadilha":(2200,2,-21),
 "magia-leve":(950,40,-28),"magia":(1100,45,-25),"magia-grave":(700,30,-22),"raio":(1500,3,-19),"gelo":(2200,3,-22),"gelo-lasca":(2600,8,-29),
 "fogo-sopra":(1200,35,-22),"vidro-quebra":(2600,3,-22),"lamina-canta":(3000,15,-28),"explosao":(1400,2,-15),"asas":(1300,20,-24)}
def amacia(k,x):
    if k not in MACIO: return x
    hz,ms,db=MACIO[k]; x=sosfilt(butter(2,hz,"low",fs=SR,output="sos"),x); a=min(len(x)//4,int(ms*SR/1000)); x[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2
    if k in("arco","besta"): # o corpo do arco: a corda bate e a madeira responde, grave e curto
        t=np.arange(len(x))/SR; f=92 if k=="arco" else 74; x=x/(10**(topo(x)/20)+1e-9)+0.9*np.sin(2*np.pi*f*t*(1+0.25*np.exp(-t*60)))*np.exp(-t*22)*np.minimum(1,t*400)
    return limita(x*10**((db-topo(x))/20))
def velado(x,hz,ms=18): # instrumento tocado de longe: sem a ponta do ataque
    x=sosfilt(butter(1,hz,"low",fs=SR,output="sos"),x); a=int(ms*SR/1000); x[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2; return x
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
    return amacia(ident,limita(y*10**((db-topo(y))/20)))
def sf(nome,prog,ns,dur,db):
    m=MU.Musica(nome,60,4,8,1,tom=None); p=m.parte(prog,-20)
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
    # igreja, mas de dentro da nave e não debaixo do campanário: sino grave e velado, coro baixo, harpa no registro médio
    "sino":[velado(som(sf("s",14,[(0,4,k,58)],3.0,-25),sf("c",52,[(.05,1.6,k,56),(.05,1.6,k+7,50)],2.2,-28)),1100,25) for k in(45,47)],
    "coro":[velado(sf("c",52,[(0,1.4,k,66) for k in ks],2.2,-25),1500,90) for ks in((43,50,55,59),(45,52,57,60))],
    "harpa":[velado(sf("h",46,har(ks,.085,58),1.9,-25),1900,10) for ks in((50,57,62,66),(50,55,62,67))],
    "cura":[velado(som(sf("h",46,har(ks,.08,56),2.1,-26),sf("c",53,[(.1,1.3,ks[0],54),(.1,1.3,ks[2],50)],2.1,-30)),2000,12) for ks in((55,59,62,67,71),(54,57,62,66,69))],
    "sagrado":[velado(som(sf("c",52,[(0,1.2,k,64) for k in ks],1.9,-26),sf("h",46,har(ks,.03,50),1.6,-31)),1300,45) for ks in((50,57,62),(48,55,60))]}
def instrumentos_golpes(): # trompa de guerra, órgão, e coração (tímpano, dois toques)
    return {
    # apito de feitor: dois silvos, o segundo mais comprido
    "apito":[sf("w",72,[(i*.028,.03,98+(i%2)*2,118) for i in range(6)]+[(.25+i*.028,.03,98+(i%2)*2,124) for i in range(14)],.8,-21),sf("w",72,[(i*.026,.03,99+(i%2)*2,120) for i in range(18)],.6,-21)],
    "trompa":[sf("p",60,[(0,1.2,38,112),(0,1.2,45,108),(0,1.2,50,100)],1.7,-18),sf("p",60,[(0,.3,38,108),(0,.3,45,104),(.3,1.1,43,114),(.3,1.1,50,108)],1.9,-18)],
    "orgao":[sf("o",19,[(0,1.0,k,112) for k in ks],1.6,-16) for ks in((50,57,62,65),(48,55,60,64),(53,57,60,65))],
    "coracao":[sf("b",47,[(0,.4,36,120),(.24,.4,33,96)],1.0,-14),sf("b",47,[(0,.4,35,120),(.24,.4,33,96)],1.0,-14)]}
# O Bardo: frases curtas no compasso dos gestos (o tempo 0 é a primeira batida). Alaúde = violão de náilon; flauta = flauta doce
def bardo():
    def bate(ks,t=0,v=112,p=.011,d=1.6): return [(t+i*p,d,k,max(40,v-i*3)) for i,k in enumerate(ks)]
    def linha(l,v=104,d=None): return [(t,(d or x),k,v) for t,x,k in l]
    Dm,Am,C,G,F,D5=(50,57,62,65,69,74),(45,52,57,60,64,69),(48,55,60,64,67,72),(43,50,55,59,62,67),(41,48,53,57,60,65),(38,45,50,57,62)
    A=lambda n,ns,dur,db:sf("a",24,ns,dur,db)
    FL=lambda n,ns,dur,db:sf("f",74,ns,dur,db)
    corre=lambda ks:[(i*.1,.4,k,116-(i%2)*14) for i,k in enumerate(ks)]
    al={
    "leve":[[(0,.8,69,104),(.02,.8,74,96)],[(0,.8,65,104),(.02,.8,72,96)],[(0,.8,67,104),(.02,.8,74,96)]],
    "nota":[[(0,.9,k,122),(.004,.9,k+12,90)] for k in(74,77,81)],
    "acorde":[bate(Dm),bate(Am),bate(G)],
    "errado":[bate((64,65,71,72,78),0,118,.006,.7)+bate((63,64,70),.2,106,.006,.5),bate((61,62,68,69,75),0,118,.006,.7)+bate((66,67,73),.2,106,.006,.5)],
    "solo":[corre((74,77,81,79,77,81,84,86)),corre((69,74,77,76,74,79,81,86))],
    "satira":[linha([(0,.12,67),(.1,.12,64),(.2,.14,69),(.32,.12,67),(.42,.4,64)],110)],
    "ciranda":[bate(D5,0,100)+linha([(.12,.2,69),(.24,.2,74),(.36,.2,77),(.48,.2,76),(.6,.2,74),(.72,.6,81)],108)],
    "avancar":[bate(D5,0,96,.008,.3)+bate(F,.12,104,.008,.3)+bate(G,.2,110,.008,.3)+bate((50,57,62,69,74,81),.34,122,.009,1.8)],
    "refrao":[linha([(0,.5,62),(.1,.5,65),(.19,.5,69),(.38,.5,60),(.48,.5,64),(.57,.5,67),(.76,.5,58),(.86,.5,62),(.95,.5,65),(1.14,1.2,57),(1.2,1.2,62),(1.26,1.2,69)],92)],
    "bis":[linha([(0,.3,62),(.05,.3,65),(.1,.3,69),(.15,.3,74),(.2,.3,77),(.25,.8,81)],108)],
    "pausa":[bate(Dm,0,86,.004,.035)],
    "marcha":[bate(D5,0,116)+bate(D5,.28,96,.008,.2)+bate(F,.56,112)+bate(C,.84,116)+bate(Dm,1.12,120,.012,2)],
    "lamina":[bate(Dm,0,120,.009,.6)+[(.03,.5,81,112)]+bate(C,.32,118,.009,.6)+[(.35,.5,79,112)]+bate(Dm,.64,124,.01,2)+[(.67,1.6,86,118)]],
    "tempestade":[[(i*.07,.12,50 if i%2 else 57,84+i*4) for i in range(11)]+bate((38,45,50,57,62,65,69,74),.86,126,.01,2)],
    "eco":[bate(Am,0,104)+[(.3,.8,76,70),(.5,.8,76,50)]+bate((52,57,60,64,69,76),.84,104,.012,2)]}
    fl={
    "leve":[[(0,.16,81,100)],[(0,.16,77,100)],[(0,.08,79,96),(.07,.14,81,104)]],
    "nota":[[(0,.05,86,112),(.04,.3,89,120)],[(0,.05,84,112),(.04,.3,86,120)],[(0,.05,89,112),(.04,.3,93,120)]],
    "acorde":[[(i*.035,.12,k,112) for i,k in enumerate((74,76,77,79,81,83,84))]+[(.25,.45,86,120)]],
    "errado":[[(0,.24,85,118),(0,.24,86,118),(.2,.4,82,120),(.2,.4,83,120)]],
    "solo":[[(i*.1,.11,k,114) for i,k in enumerate((86,89,93,91,89,93,96,98))],[(i*.1,.11,k,114) for i,k in enumerate((81,86,89,88,86,91,93,98))]],
    "satira":[linha([(0,.09,79),(.1,.09,76),(.2,.11,81),(.32,.09,79),(.42,.35,76)],112)],
    "ciranda":[linha([(0,.1,74),(.12,.11,81),(.24,.11,86),(.36,.11,89),(.48,.11,88),(.6,.11,86),(.72,.5,93)],112)],
    "avancar":[linha([(0,.09,74),(.1,.09,74),(.2,.12,79),(.34,.9,86)],122)],
    "refrao":[linha([(0,.36,74),(.38,.18,77),(.57,.18,76),(.76,.36,74),(1.14,1.0,69)],92)],
    "bis":[linha([(0,.06,74),(.05,.06,77),(.1,.06,81),(.15,.06,86),(.2,.4,89)],112)],
    "pausa":[[(0,.05,70,60)]],
    "marcha":[linha([(0,.2,74),(.28,.12,74),(.42,.12,76),(.56,.26,77),(.84,.12,76),(.98,.12,74),(1.12,.9,81)],112)],
    "lamina":[linha([(0,.28,86),(.32,.28,84),(.64,.08,86),(.72,1.0,89)],120)],
    "tempestade":[[(i*.07,.075,81 if i%2 else 82,84+i*3) for i in range(12)]+[(.86,1.1,93,124)]],
    "eco":[[(0,.22,81,108),(.3,.2,81,62),(.52,.2,81,42),(.84,.9,88,106)]]}
    dur=dict(leve=.6,nota=.8,acorde=1.4,errado=.8,solo=1.3,satira=1.0,ciranda=1.5,avancar=1.8,refrao=2.4,bis=.9,pausa=.35,marcha=2.6,lamina=2.2,tempestade=2.4,eco=2.4)
    db=dict(leve=-24,nota=-20,acorde=-18,errado=-19,solo=-19,satira=-21,ciranda=-20,avancar=-18,refrao=-23,bis=-22,pausa=-24,marcha=-20,lamina=-19,tempestade=-19,eco=-21)
    return {**{"al-"+k:[A(k,x,dur[k],db[k]) for x in v] for k,v in al.items()},**{"fl-"+k:[FL(k,x,min(dur[k],2.0),db[k]-2) for x in v] for k,v in fl.items()}}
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
def grava_so(pac,sons): # refaz um pacote sem mexer nos outros
    ind={k:v for k,v in json.load(open(SAI+"/indice.json")).items() if v["p"]!=pac}; b=bytearray()
    for k,l in sorted(sons.items()):
        v=[]
        for x in l: m=mp3(x,"72k"); v.append([len(b),len(m)]); b+=m
        ind[k]={"p":pac,"v":v}
    open(f"{SAI}/{pac}.bin","wb").write(b); print(pac,len(b)//1024,"KB"); escreve(ind)
def escreve(ind):
    open(SAI+"/indice.json","w").write("{\n"+",\n".join(f' {json.dumps(k)}: {json.dumps(v,separators=(",",":"))}' for k,v in sorted(ind.items()))+"\n}\n"); print(len(ind),"sons")
MANSO=lambda k,p: p in("bichos","lugar") or k.startswith(("passo","mulher","homem","grito","esforco")) or k in("tremor","galope","ronco","rajada","revoada","lava","pavio","asas")
def mais(nomes): # som novo sem baixar o acervo inteiro: acrescenta (ou troca) só estes, e deixa os outros byte a byte
    acervo(set(nomes)); ind=json.load(open(SAI+"/indice.json")); inst={**{k:("geral",l) for k,l in instrumentos().items()},**{k:("golpes",l) for k,l in instrumentos_golpes().items()}}; bins={}
    for k in nomes:
        p,l=inst[k] if k in inst else (R["sons"][k][0],[faz(k,R["sons"][k][1],R["sons"][k][2],c,MANSO(k,R["sons"][k][0])) for c in R["sons"][k][3]])
        ind[k]={"p":p,"v":None}; bins.setdefault(p,{})[k]=[mp3(x,"72k") for x in l]
    for p,novos in bins.items():
        velho=open(f"{SAI}/{p}.bin","rb").read(); b=bytearray()
        for k in sorted(q for q,v in ind.items() if v["p"]==p):
            l=novos.get(k) or [velho[a:a+n] for a,n in ind[k]["v"]]; v=[]
            for m in l: v.append([len(b),len(m)]); b+=m
            ind[k]={"p":p,"v":v}
        open(f"{SAI}/{p}.bin","wb").write(b); print(p,len(b)//1024,"KB")
    escreve(ind)
if __name__=="__main__" and SO: mais(SO)
elif __name__=="__main__" and D=="bardo": grava_so("bardo",bardo())
elif __name__=="__main__":
    acervo(); T={}
    def um(kv): k,(p,db,m,v)=kv; return k,p,[faz(k,db,m,c,MANSO(k,p)) for c in v]
    with ThreadPoolExecutor(4) as ex:
        for k,p,l in ex.map(um,R["sons"].items()): T[k]=(p,l)
    for k,l in instrumentos().items(): T[k]=("geral",l)
    for k,l in instrumentos_golpes().items(): T[k]=("golpes",l)
    for k,l in camas().items(): T[k]=("lugar",l)
    for k,l in bardo().items(): T[k]=("bardo",l)
    ind={}; pac={p:bytearray() for p in("geral","bichos","lugar","golpes","bardo")}
    for k,(p,l) in sorted(T.items()):
        v=[]
        for i,x in enumerate(l):
            b=mp3(x,"56k" if k.startswith("cama") else "72k"); v.append([len(pac[p]),len(b)]); pac[p]+=b
        ind[k]={"p":p,"v":v}
    for p,b in pac.items(): open(f"{SAI}/{p}.bin","wb").write(b); print(p,len(b)//1024,"KB")
    escreve(ind)
