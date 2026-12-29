# a letra do ícone do aplicativo: LARG=900 ALT=900 TAM=3.1 python letreiro.py A ' '
# o letreiro do jogo: ouro lavrado sobre ferro, com o arco de pedra quebrado atrás. python letreiro.py [NOME] [LEMA]
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cenario import *
import cenario as K
from base import mat
from scipy.ndimage import gaussian_filter as g, binary_dilation
NOME=sys.argv[1] if len(sys.argv)>1 else 'AUREM'; LEMA=sys.argv[2] if len(sys.argv)>2 else 'O MUNDO PARTIDO'
limpa(); R=random.Random(5); fonte=bpy.data.fonts.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'fontes','CinzelDecorative-Black.ttf'))
def texto(t,tam,prof,bis,m,y=0,z=0,off=0,esp=1.):
    c=bpy.data.curves.new('t','FONT'); c.body=t; c.font=fonte; c.size=tam; c.extrude=prof; c.bevel_depth=bis; c.bevel_resolution=3; c.offset=off; c.align_x='CENTER'; c.align_y='CENTER'; c.space_character=esp; o=bpy.data.objects.new('t',c); o.location=(0,y,z); o.rotation_euler=(pi/2,0,0); c.materials.append(m); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.update(); return o
ouro=mat('#e8a83a',1,.30,.6,22,.35); ouro2=mat('#b87a24',1,.38,.6,22,.35); ferro=mat('#2a2430',.6,.5,.5,20,.3); pedra=materia('#8f8a92','#6a6472',2.2,relevo=.9,racha=1.6); azul=brilho('#7fd8ff',7)
TAM=float(os.environ.get('TAM','2.0'))
w=texto(NOME,TAM,.10,.035,ouro,0,0,0,1.04); L=w.dimensions.x
texto(NOME,TAM,.07,.05,ouro2,.13,0,.035,1.04); texto(NOME,TAM,.06,.05,ferro,.26,-.015,.085,1.04)
# o arco: aduelas de pedra atrás das letras, com um vão em cima à direita
ri=1.12; e=.34; n=22
for k in range(n):
    a=2*pi*(k+.5)/n; q=(a-1.0)%(2*pi)
    if q<.62 or q>2*pi-.05: # o pedaço que escapou
        d=.20+.34*R.random(); bloco((math.cos(a)*(ri+e/2+d*.8),.62+R.uniform(-.2,.2),.06+math.sin(a)*(ri+e/2+d)),(2*pi*(ri+e/2)/n*.9,.30,e*.9),pedra,R.uniform(-.5,.5),(R.uniform(-.5,.5),pi/2-a+R.uniform(-.6,.6)),R,.04,True,.12); continue
    bloco((math.cos(a)*(ri+e/2),.62,.06+math.sin(a)*(ri+e/2)),(2*pi*(ri+e/2)/n*.975,.34,e),pedra,0,(0,pi/2-a),R,.03,k%5==0,.12)
for k in range(12): a=R.uniform(.85,1.75); q=R.uniform(1.62,1.84); rocha((math.cos(a)*q,.6,.06+math.sin(a)*q),np.array([1,.8,1])*R.uniform(.05,.15),pedra,k,1,16)
# faixa do lema, com um losango em cada ponta
z=-1.06; b=texto(LEMA,.30,.03,.010,ouro,-.05,z,0,1.32); l=b.dimensions.x/2
for q in(-1,1) if LEMA.strip() else ():
    curva([(q*(l+.22),0,z+.0),(q*(L/2+.05),0,z+.0)],[.030,.006],ouro2,8); bloco((q*(l+.16),-.02,z),(.13,.10,.13),ouro,0,(0,pi/4),R,.01,False)
if os.environ.get('W'): pass
K.W,K.H=int(os.environ.get('LARG','1200')),int(os.environ.get('ALT','660')); alt_=L/2*1.12/(K.W/K.H)
D=22; cam=camera((0,-D,-.02),(0,0,.17),2*math.degrees(math.atan(max(alt_,1.72)/D)))
def ar(p,a,en,cor,t): area(p,a,en,cor,t)
ar((-4,-6,5),(0,0,0),900,'#fff0d0',2.2); ar((5,-5,1),(0,0,0),420,'#8fb4ff',2.5); ar((0,-3,-4),(0,0,0),260,'#ffb070',3); ar((2,4,4),(0,0,.4),700,'#ffd8a0',2)
sc=bpy.context.scene; C,A,Z=foto(('#6a4a30','#fff4dc','#30406a'),1.0)
I=tom(brilha(C/np.maximum(A,1e-3)[...,None]*(A>.02)[...,None],.05,1.3),.95,1.18,1.16); P=pincel(I,3,.6); P=np.clip(P+(P-g(P,(1.3,1.3,0)))*.9,0,1)
# contorno escuro e sombra, pra ler em cima de qualquer fundo
s_=g(A,2.2*K.H/660); cont=np.clip(s_*3.2,0,1); som=g(np.roll(A,int(7*K.H/660),0),9*K.H/660)*.62; a=np.clip(A+(1-A)*np.maximum(cont*.85,som),0,1); fundo=np.array([.07,.045,.05]); cor=(P*A[...,None]+fundo*(a-A).clip(0)[...,None])/np.maximum(a,1e-3)[...,None]
from PIL import Image; Image.fromarray((np.dstack([np.clip(cor,0,1),a])*255+.5).astype(np.uint8)).save(os.environ.get('SAIDA','.')+'/logo.png'); print('logo',K.W,K.H,flush=True)
