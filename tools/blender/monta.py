# python tools/blender/monta.py pasta_dos_exr [itens|corte-...] : põe fundo e moldura e monta as folhas de ícones do jogo.
# Peça sem foto nova fica como está na folha; id novo entra no fim. As marcas II e III são do nível do material.
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from moldura import pronto
from PIL import Image, ImageDraw
from multiprocessing import Pool
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','src'); P=sys.argv[1]; T=104; AT=os.path.join(R,'atlas.json'); A=json.load(open(AT)); SUF={'corte-paladino':'~p','corte-clerigo':'~l','corte-bardo':'~d','corte-ladino':'~a'}
def marca(im,n):
    k=4; g=im.resize((T*k,T*k),Image.LANCZOS); d=ImageDraw.Draw(g)
    for w,c in ((9.6,(18,10,6)),(5.2,(255,211,106))):
        for i in range(n): x=(T-11-(n-1-i)*11.5)*k; y0,y1=(T-27)*k,(T-11)*k; r=w*k/2; d.rounded_rectangle((x-r,y0-r,x+r,y1+r),r,fill=c)
    return g.resize((T,T),Image.LANCZOS)
def ladrilho(id,arq):
    if id=='ouro': return pronto(arq,T,id,solto=True) # moeda solta: aparece no meio do texto, sem fundo
    im=pronto(arq,T,id.split('~')[0]); im=marca(im,3) if id.endswith('-alto') else marca(im,2) if id.endswith('-medio') else im; d=ImageDraw.Draw(im,'RGBA'); d.rectangle((0,0,T-1,T-1),outline=(0,0,0,200)); d.line((1,1,T-2,1),fill=(255,230,180,46)); d.line((1,1,1,T-2),fill=(255,230,180,34)); return im.convert('RGBA')
if __name__=='__main__':
    if sys.argv[2:]==['menu']: # botões do menu e atributos (menu.py, e conquistas em outros.py): objeto solto, sem fundo
        q=A['menu']; m=q['map']; arq=os.path.join(R,'assets/ui/menu.webp'); v=Image.open(arq).convert('RGBA'); c=q['cols']; fs=[f[:-4] for f in sorted(os.listdir(P)) if f.endswith('.exr')]
        for i in fs: m.setdefault(i,len(m))
        q['rows']=-(-len(m)//c); o=Image.new('RGBA',(c*T,q['rows']*T)); o.paste(v,(0,0))
        for i in fs: o.paste(pronto(os.path.join(P,i+'.exr'),T,i,solto=True),(m[i]%c*T,m[i]//c*T))
        o.save(arq,quality=90,method=6); open(AT,'w').write(json.dumps(A,separators=(',',':'),ensure_ascii=False)+'\n'); print('menu',len(fs)); sys.exit()
    for g in sys.argv[2:] or ['itens',*SUF]:
        q=A[g]; m=q['map']; suf=SUF.get(g,''); c=q['cols']; arq=os.path.join(R,'assets/ui',g+'.webp'); v=Image.open(arq).convert('RGBA'); falta=[]; fila=[]
        if g=='itens':
            for f in sorted(os.listdir(P)):
                i=f[:-4]
                if f.endswith('.exr') and '~' not in i and i not in m: m[i]=len(m)
        lin=-(-len(m)//c); o=Image.new('RGBA',(c*T,lin*T)); o.paste(v,(0,0))
        for i,j in m.items():
            f=os.path.join(P,i+suf+'.exr')
            if not os.path.exists(f): falta.append(i); continue
            fila.append((i+suf,f,j))
        with Pool(4) as pool:
            for im,(_,_,j) in zip(pool.starmap(ladrilho,[(a,b) for a,b,_ in fila],chunksize=4),fila): o.paste(im,(j%c*T,j//c*T))
        q['rows']=lin; o.save(arq,quality=82,method=6); print(g,len(fila),'novos',len(falta),'como estavam',falta[:6],os.path.getsize(arq)//1024,'KB')
    open(AT,'w').write(json.dumps(A,separators=(',',':'),ensure_ascii=False)+'\n')
