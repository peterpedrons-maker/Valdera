# Ícones dos graus de material que nasceram depois (cobre, ferro-frio, ferro-estrela) e das ferramentas deles: o desenho de um grau vizinho, com a cor
# trocada. Rode uma vez depois de mexer nos ícones de recurso:  python3 tools/icones-graus.py
import json, os, re, colorsys
from PIL import Image
import numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','src'); AT=os.path.join(R,'atlas.json'); IM=os.path.join(R,'assets/ui/itens.webp')
A=json.load(open(AT)); it=A['itens']; im=Image.open(IM).convert('RGBA'); T=im.width//it['cols']
KINDS=sorted({k[:-6] for k in it['map'] if k.endswith('-baixo') and k[:-6] in ('minerio lisa cristal cristal-raro lingote lenha madeira seiva cerne haste carvao folha raiz flor flor-rara tecido tinta couro garra tendao tendao-raro curtido peixe oleo concha perola').split()})
# grau novo: de qual sai, matiz (0 a 1), quanto da cor nova, quanto de luz
COR={'cru':('baixo',0.44,0.75,1.10),'frio':('medio',0.53,0.95,1.02),'topo':('alto',0.77,1.0,1.18)}
MADEIRA={'cru':('baixo',0.11,0.22,1.45),'frio':('medio',0.03,0.60,0.78),'topo':('alto',0.09,0.95,1.15)}
ERVA={'cru':('baixo',0.21,0.8,1.12),'frio':('medio',0.95,0.55,1.0),'topo':('alto',0.13,0.95,1.15)}
COURO={'cru':('baixo',0.10,0.35,1.25),'frio':('medio',0.02,0.7,0.95),'topo':('alto',0.12,1.0,1.12)}
MAR={'cru':('baixo',0.22,0.5,1.12),'frio':('medio',0.40,0.7,0.95),'topo':('alto',0.12,1.0,1.18)}
FAM={**{k:MADEIRA for k in 'lenha madeira seiva cerne haste carvao'.split()},**{k:ERVA for k in 'folha raiz flor flor-rara tecido tinta'.split()},**{k:COURO for k in 'couro garra tendao tendao-raro curtido'.split()},**{k:MAR for k in 'peixe oleo concha perola'.split()}}
def cel(i): x,y=(i%it['cols'])*T,(i//it['cols'])*T; return im.crop((x,y,x+T,y+T))
def pinta(q,h,sat,luz):
    a=np.asarray(q).astype(float)/255; rgb,al=a[...,:3],a[...,3:]; v=rgb.max(-1); mn=rgb.min(-1); s=np.where(v>0,(v-mn)/np.maximum(v,1e-6),0)
    s2=np.clip(np.maximum(s,0.35*(v>0.18))*sat,0,1); v2=np.clip(v*luz,0,1); r,g,b=colorsys.hsv_to_rgb(h,1,1); cor=np.array([r,g,b]); novo=v2[...,None]*(1-s2[...,None]*(1-cor))
    # o brilho branco continua branco
    k=np.clip((v-0.86)/0.14,0,1)[...,None]*(1-s[...,None]); return Image.fromarray((np.concatenate([novo*(1-k)+rgb*k,al],-1)*255).astype('uint8'))
novos=[]
for k in KINDS:
    for g,(de,h,sa,lu) in FAM.get(k,COR).items(): novos.append((f'{k}-{g}',f'{k}-{de}',h,sa,lu))
fer={n:it['map'][n] for n in it['map'] if n.startswith('ferr-')}
antigas=not any(n.endswith('-6') for n in fer)
FERR=[(1,1,0.07,0.8,1.05),(2,1,None,0,0),(3,2,None,0,0),(4,2,0.54,0.9,1.0),(5,3,None,0,0),(6,3,0.78,1.0,1.25)]
def limpa(k,q):
    # apaga os tracinhos dourados do canto e refaz o fundo com o que está em volta
    if not k.endswith(('-medio','-alto')) or k.startswith('ferr-'): return q
    import cv2
    a=np.asarray(q).copy(); m=np.zeros((T,T),np.uint8); w=30 if k.endswith('-medio') else 42; m[T-33:T-3,T-3-w:T-3]=255
    # o desenho do grau de baixo é o mesmo e não tem marca: dele vem o traço, daqui vem a cor
    pinta_=lambda q: cv2.inpaint(q[...,:3].copy(),m,5,cv2.INPAINT_TELEA).astype(float)
    b=np.asarray(cel(it['map'][k.rsplit('-',1)[0]+'-baixo'])); lum=lambda q: q[...,:3].astype(float).mean(-1,keepdims=True)
    novo=np.clip(pinta_(a)*np.clip((lum(b)+14)/(lum(pinta_(b))+14),0.25,2.4),0,255)
    a[...,:3]=(a[...,:3]*(1-(m[...,None]>0))+novo*(m[...,None]>0)).astype(np.uint8); return Image.fromarray(a)
tirado={k:limpa(k,cel(v)) for k,v in it['map'].items() if k.startswith('ferr-') or any(k==f'{q}-{g}' for q in KINDS for g in ('baixo','medio','alto'))}
n=max(it['map'].values())+1; pecas=[]
for nome,de,h,sa,lu in novos:
    if nome not in it['map']: it['map'][nome]=n; n+=1
    pecas.append((it['map'][nome],pinta(tirado[de],h,sa,lu)))
if antigas:
    for of in ('mineracao','lenhador','couro','pesca','ervas'):
        for g,de,h,sa,lu in FERR:
            nome=f'ferr-{of}-{g}'
            if g>3: it['map'][nome]=n; n+=1
            q=tirado[f'ferr-{of}-{de}']; pecas.append((it['map'][nome],q if h is None else pinta(q,h,sa,lu)))
# o número do grau (I a VI) no alto, à esquerda: embaixo à direita mora a quantidade. A marca antiga (II e III) sai antes
from PIL import ImageDraw
GR=['cru','baixo','medio','frio','alto','topo']; COR_N=['#d9c9a8','#e8b27a','#dfe6ee','#9fe6ff','#8fb0ff','#f2c4ff']
def marca(q,g):
    q=q.copy(); Z=4; o=Image.new('RGBA',(T*Z,T*Z),(0,0,0,0)); d=ImageDraw.Draw(o); n=['I','II','III','IV','V','VI'][g]; L={'I':5,'V':13}
    w=sum(L[c]+3 for c in n)-3; x0,y0=6,6; x1,y1=x0+w+10,30; d.rounded_rectangle([x0*Z,y0*Z,x1*Z,y1*Z],5*Z,fill=(22,15,10,255),outline=(120,88,48,255),width=Z+1)
    x=(x0+x1-w)/2; t,b=y0+5,y1-5
    for c in n:
        if c=='I': d.rectangle([(x+1)*Z,t*Z,(x+4)*Z,b*Z],fill=COR_N[g]); d.rectangle([x*Z,t*Z,(x+5)*Z,(t+1.6)*Z],fill=COR_N[g]); d.rectangle([x*Z,(b-1.6)*Z,(x+5)*Z,b*Z],fill=COR_N[g])
        else: d.polygon([(x*Z,t*Z),((x+4)*Z,t*Z),((x+6.7)*Z,(b-4)*Z),((x+9.6)*Z,t*Z),((x+13)*Z,t*Z),((x+8)*Z,b*Z),((x+5.2)*Z,b*Z)],fill=COR_N[g])
        x+=L[c]+3
    q.alpha_composite(o.resize((T,T),Image.LANCZOS)); return q
nome_de={v:k for k,v in it['map'].items()}
feitos={i for i,_ in pecas}
for k in KINDS:
    for g in ('baixo','medio','alto'): pecas.append((it['map'][f'{k}-{g}'],tirado[f'{k}-{g}']))
def grau(i):
    m=nome_de[i]; return int(m[-1])-1 if m.startswith('ferr-') else GR.index(m.rsplit('-',1)[1])
pecas=[(i,marca(q,grau(i))) for i,q in pecas]
rows=(n+it['cols']-1)//it['cols']; novo=Image.new('RGBA',(im.width,rows*T)); novo.paste(im,(0,0)); it['rows']=max(it['rows'],rows)
if novo.height<im.height: novo=im.copy()
for i,q in pecas: novo.paste(q,((i%it['cols'])*T,(i//it['cols'])*T))
novo.save(IM,quality=90,method=6); json.dump(A,open(AT,'w'),separators=(',',':'),ensure_ascii=False); print(len(pecas),'desenhos,',novo.size)
