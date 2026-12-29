# os cenários da tela de início e da criação de personagem. python cenas.py inicio,guerreiro,... (LARG, ALT, AM, SAIDA no ambiente)
import sys, os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from cenario import *
import cenario as K
R=random.Random(11)
def placas(X,Y,esc,n=400,s=3,lim=40):
    """terra rachada: distância até a fenda mais próxima (0 na fenda), e um número por placa"""
    r=np.random.RandomState(s); P=r.uniform(-lim,lim,(n,2)); from scipy.spatial import cKDTree; q=np.stack([X/esc+(fbm(X/esc*1.3,Y/esc*1.3,3,s)-.5)*1.1,Y/esc+(fbm(X/esc*1.3+9,Y/esc*1.3,3,s)-.5)*1.1],-1); d,i=cKDTree(P).query(q.reshape(-1,2),k=2); return (d[:,1]-d[:,0]).reshape(X.shape),r.uniform(0,1,n)[i[:,0]].reshape(X.shape)
def capim(m,f,n,x,y,alt,larg=.018,s=1,curva_=.45,fora=None):
    r=np.random.RandomState(s); X=r.uniform(*x,n); Y=r.uniform(*y,n); k=fbm(X*.8,Y*.8,3,s)>.47
    if fora is not None: k&=~fora(X,Y)
    X,Y=X[k],Y[k]; h=r.uniform(.45,1,len(X))*alt; return lancas(np.stack([X,Y,f(X,Y)-.02],1),h,larg,m,curva_,s=s)
def ilha(c,r,prof,m,s=0,n=90):
    """pedaço de terra no ar: chato em cima, raiz de pedra embaixo"""
    a,q=np.meshgrid(np.linspace(0,2*pi,n,endpoint=False),np.linspace(0,1,34)); ca,sa=np.cos(a),np.sin(a); b=r*(.72+.55*(fbm(ca*1.6+s,sa*1.6+s,4,s)))
    t=np.minimum(q*2,1); u=np.clip(q*2-1,0,1); raio=np.where(q<=.5,t,1-u**1.15); X=ca*raio*b; Y=sa*raio*b; cr=fbm(X/r*2.6+s,Y/r*2.6,5,s,True); Z=np.where(q<=.5,(fbm(X/r*2+9,Y/r*2,4,s)-.5)*r*.22*(1-t**4),-prof*(u**.8)*(.45+.95*cr)-(1-np.abs(2*u-1))*r*.05)
    P=np.stack([X*(1+.18*(cr-.5)*(q>.5)),Y*(1+.18*(cr-.5)*(q>.5)),Z],-1).reshape(-1,3)+np.array(c); k=34; i=np.arange(n*k).reshape(k,n); return malha(P,np.stack([i[:-1],i[1:],np.roll(i[1:],-1,1),np.roll(i[:-1],-1,1)],-1).reshape(-1,4)[:,::-1],m)
def cidade(cx,cy,cz,esc,m,ouro,jan,n=46,s=4):
    """Aurem ao longe: torres, cúpulas e muralha"""
    r=random.Random(s)
    for i in range(n):
        u=r.gauss(0,.42); h=(1.15-abs(u)*.95)*r.uniform(.35,1)*esc*.5+esc*.05; w=esc*r.uniform(.018,.045)*(1.5 if h<esc*.2 else 1); x=cx+u*esc*.75; y=cy+r.uniform(-.25,.25)*esc; torno((x,y,cz),[(w*1.25,-esc*.05),(w*1.1,0),(w,h*.55),(w*1.22,h*.56),(w*1.22,h*.60),(w*.88,h*.61),(w*.84,h*.92),(w*1.12,h*.93),(w*1.12,h)],m,12)
        if r.random()<.45: torno((x,y,cz+h),[(w*1.05*math.cos(a),w*1.25*math.sin(a)) for a in np.linspace(0,1.5,7)]+[(w*.07,w*1.3),(w*.05,w*2.1),(0,w*2.3)],ouro,12)
        else: torno((x,y,cz+h),[(w*1.28,0),(w*.62,w*1.7),(w*.10,w*4.4),(0,w*5)],ouro if r.random()<.5 else m,12)
        for _ in range(3): a=r.uniform(-2.3,-.8); z=r.uniform(.15,.85)*h; bloco((x+w*1.02*math.cos(a),y+w*1.02*math.sin(a),cz+z),(w*.26,w*.26,w*.6),jan,0,(0,0),r,0,False)
    for i in range(26): x=cx+(i/25-.5)*esc*1.75; bloco((x,cy-esc*.32+abs(i/25-.5)*esc*.3,cz+esc*.02),(esc*.075,esc*.03,esc*.11*r.uniform(.85,1.1)),m,0,(0,0),r,.0,False)
def inicio():
    global W,H; pos=(-.5,-11.5,2.7); cam=camera(pos,(1.5,10,3.75),42)
    pedra=materia('#8d8478','#6f6d70',1.3,relevo=.7,racha=1.1,musgo='#6a6a3a'); chao=materia('#6b5a45','#7d7360',.9,relevo=.8); verde=folha('#2e4420','#8fa04a'); longe=materia('#7a6250','#8f7d66',.02,relevo=.0,topo='#6e7a45'); flut=materia('#8d7a78','#6a5d6a',.05,relevo=.0,topo='#7c8a48'); ouro=materia('#e0a24a','#f0c878',.05,.35,.6); marmore=materia('#d8c8b0','#c2ad98',.05,.7); jan=brilho('#ffc868',9)
    # beira do penhasco
    borda=lambda x:7.6+1.9*(ruido(x*.35,1.3,2)-.5)*2+.6*(ruido(x*1.3,4,5)-.5)-abs(x-2.4)*.10
    def alt(X,Y): e=borda(X); h=(fbm(X*.35,Y*.35,5,1)-.5)*.9*suave(1.2,5,np.abs(X-1.6+(Y+2)*.06)+suave(4,8,Y)*0)+(fbm(X*2.1,Y*2.1,3,4)-.5)*.10; return h-suave(e-.6,e+1.1,Y)*34-suave(e+.4,e+7,Y)*30
    terreno(-26,30,-11,16,420,360,alt,chao); g=lambda X,Y:alt(X,Y)
    trilha=lambda X,Y:(np.abs(X-1.55-(Y+3)*.09)<1.15+.35*ruido(Y*1.7,X,3))|(Y>borda(X)-.7)
    for j in range(26): # laje do caminho, falhada
        for i in range(-2,3):
            y=-9.5+j*.66; x=1.55+(y+3)*.09+i*.62+(j%2)*.3+R.uniform(-.05,.05)
            if y>borda(x)-.9 or R.random()<.20+.12*abs(i): continue
            bloco((x,y,float(alt(np.array(x),np.array(y)))+R.uniform(-.03,.02)),(.58,.62,.22),pedra,R.uniform(-.06,.06),(R.uniform(-.04,.04),R.uniform(-.04,.04)),R)
    capim(verde,g,90000,(-14,15),(-10,8.5),.34,.016,1,.5,trilha); capim(folha('#4a5226','#c2b262'),g,16000,(-12,13),(-9.5,8),.62,.014,3,.6,trilha)
    # o arco: dois pés e as aduelas; falta um pedaço em cima, e o pedaço ficou no ar
    ax,ay,az,ri=2.55,3.6,3.7,2.75; e=1.15
    for lado in(-1,1):
        z=-.3
        for k,h in enumerate((.95,.62,.70,.66,.64,.62,.28)): w=e*(1.45 if k==0 else 1.22 if k==6 else 1.02); bloco((ax+lado*(ri+e/2)+R.uniform(-.03,.03),ay+R.uniform(-.03,.03),z+h/2),(w,w*1.12,h-.025),pedra,R.uniform(-.03,.03),(0,0),R,.05); z+=h
        z0=z
    n=13
    for k in range(n):
        a=pi*(k+.5)/n; r0=ri+e/2; p=np.array([ax+math.cos(a)*r0,ay,z0+math.sin(a)*r0]); gira=(0,pi/2-a)
        if k in(4,5): d=np.array([[.45,-.25,.75],[.10,.2,1.25]][k-4]); bloco(p+d,(pi*r0/n*.93,1.05,e),pedra,R.uniform(-.4,.4),(R.uniform(-.4,.4),gira[1]+R.uniform(-.5,.5)),R,.07,True,.17); continue
        bloco(p,(pi*r0/n*.985,1.2,e*(1.16 if k==6 else 1)),pedra,0,gira,R,.03,k in(3,6),.172)
    for k in range(26): # lascas que não caíram
        a=R.uniform(.9,1.9); r0=R.uniform(3.2,6.2); rocha((ax+math.cos(a)*r0*.9+.2,ay+R.uniform(-1,1.2),z0+math.sin(a)*r0),np.array([1,.8,1.1])*R.uniform(.08,.34),pedra,k,1.2,18)
    # ruína em volta
    for x,y,h,t in((-3.3,2.4,2.6,0),(-5.6,4.6,4.2,0),(7.9,1.6,1.9,0),(9.0,4.4,3.6,0)):
        z=float(alt(np.array(x),np.array(y))); bloco((x,y,z+.12),(1.25,1.25,.5),pedra,.1,(0,0),R,.05); torno((x,y,z+.36),[(.50,0),(.50,.10),(.42,.16),(.41,h*.5),(.38,h),(.30,h+.06),(.1,h-.05)],pedra,44,.07)
    for k,(x,y,s) in enumerate(((-2.0,-.6,.9),(-4.4,-2.6,1.5),(5.9,.2,1.1),(7.0,-3.2,1.7),(-7.6,.6,2.3),(10.5,.4,2.4),(4.7,2.4,.6),(.3,4.6,.5),(-1.1,3.6,.8))): rocha((x,y,float(alt(np.array(x),np.array(y)))+s*.16),(s,s*.85,s*.72),pedra,k+40,1.5,44)
    for x,y,g_,l in((-2.6,-3.6,.5,1.7),(6.0,-1.6,-.7,1.3)): bloco((x,y,float(alt(np.array(x),np.array(y)))+.28),(l,.75,.62),pedra,g_,(.12,.10),R,.06)
    # o mar partido: placas de terra com água nas fendas
    def terra(X,Y): d,k=placas(X,Y,105,1600,5,42); perto=suave(40,190,Y); f=suave(.34,.42,d); return -44+f*(9+k*9+fbm(X/60,Y/60,5,3)*6)+suave(900,2600,Y)*f*90*fbm(X/420,Y/420,4,8)
    terreno(-1500,1900,20,3400,760,720,terra,longe,2.0); mar=brilho('#ffb873',.62); terreno(-3000,3600,10,6000,2,2,lambda X,Y:X*0-37,mar)
    cidade(236,1000,-12,250,marmore,ouro,jan); bloco((236,1010,-42),(560,300,60),longe,0,(0,0),R,4)
    for k,(x,y,z,q) in enumerate(((-235,760,128,88),(-90,1150,236,70),(70,980,300,44),(440,900,150,70),(560,1250,290,110),(-430,1050,215,120),(168,640,176,20),(-128,560,92,26),(318,600,112,20),(-20,720,86,17),(-300,520,60,20))):
        ilha((x,y,z),q,q*1.25,flut,k+3)
        for w in range(R.randint(2,5)): a=R.uniform(0,6.3); r_=R.uniform(0,.45)*q; h=q*R.uniform(.12,.42); torno((x+r_*math.cos(a),y+r_*math.sin(a),z+q*.02),[(q*.055,0),(q*.05,h),(q*.066,h*1.02),(q*.066,h*1.1),(q*.01,h*1.1+q*.12*R.random())],marmore,10)
    sd=np.array([.262,1,.075]); sol(sd,3.6,'#ffb870',2.5); area((-9,-9,9),(1,2,1),2300,'#8fb0ff',7); area((9,-7,5),(3,3,2),900,'#ffcf9a',4); area((-10,9,6),(0,2,2),1500,'#ffb27a',3)
    C,A,Z=foto(('#3b3340','#c98a68','#5d78b8'),.75); d=raios(cam); S=ceu(d,('#ffc27a','#e08a78','#3f5a9c'),(sd,'#ffc070',.9),('#ffd9a8','#7a5a80',.55,1.5),.0,3)
    I=neblina(C,A,Z,S,'#e8a07c',.00060,(-22,.45,30),d,cam,14); p=ponto(cam,np.array(pos)+sd*1000); I=feixe(I,p,.34,'#ffc080',.75); I=brilha(I,.10,1.1); acaba(tom(I,.80,1.14,1.10),'inicio',4)
# ================================================================ peças dos cenários de classe
Z0=lambda X,Y:np.zeros_like(np.asarray(X,float))
def piso(m,x=(-7,7),y=(-6.5,6),t=(.9,.9),alt_=.0,s=2,falha=0,var=.02):
    r=random.Random(s); j=0; yy=y[0]
    while yy<y[1]:
        xx=x[0]+(j%2)*t[0]*.5
        while xx<x[1]:
            if r.random()>=falha: bloco((xx,yy,alt_-.12+r.uniform(-var,var)),(t[0]-.03,t[1]-.03,.24),m,r.uniform(-.01,.01),(r.uniform(-.012,.012),r.uniform(-.012,.012)),r,.025)
            xx+=t[0]
        yy+=t[1]; j+=1
def muro(x0,x1,y,z0,h,m,esp=.6,t=(.85,.42),s=1,fora=None):
    r=random.Random(s); k=0; z=z0
    while z<z0+h-.05:
        x=x0+(k%2)*t[0]*.5
        while x<x1:
            w=t[0]*r.uniform(.82,1.15)
            if not(fora and fora(x+w/2,z+t[1]/2)): bloco((x+w/2,y+r.uniform(-.03,.03),z+t[1]/2),(w-.025,esp,t[1]-.025),m,0,(0,0),r,.03)
            x+=w
        z+=t[1]; k+=1
def coluna(x,y,h,m,r=.36,z=0,can=.06): bloco((x,y,z+.15),(r*3,r*3,.3),m,0,(0,0),R,.03); torno((x,y,z+.3),[(r*1.35,0),(r*1.35,.10),(r*1.08,.18),(r,.3),(r*.90,h-.75),(r*1.02,h-.68),(r*1.02,h-.62),(r*1.32,h-.42),(r*1.32,h-.35)],m,48,can); bloco((x,y,z+h+.08),(r*3,r*3,.28),m,0,(0,0),R,.02)
def arco(x,y,z,ri,e,esp,m,n=11,de=0,ate=pi):
    for k in range(n): a=de+(ate-de)*(k+.5)/n; r0=ri+e/2; bloco((x+math.cos(a)*r0,y,z+math.sin(a)*r0),((ate-de)*r0/n*.985,esp,e*(1.12 if k==n//2 else 1)),m,0,(0,pi/2-a),R,.02,False,e/2/r0*.98)
def bandeira(x,y,z,w,h,m,m2=None,s=0,ponta=True,giro=0):
    def f(u,v): X=(u-.5)*w; b=v*h*(1+(.14*(1-np.abs(2*u-1)) if ponta else 0)*v); d=.10*np.sin(u*9+v*2.5+s)*(.3+v)+.05*np.sin(u*17-v*4+s*2)*v; c,q=math.cos(giro),math.sin(giro); return x+X*c-d*q,y+X*q+d*c,z-b
    pano(f,60,70,m)
    if m2: pano(lambda u,v:(f(.5+(u-.5)*.5,.25+v*.32)[0],f(.5+(u-.5)*.5,.25+v*.32)[1]-.012,f(.5+(u-.5)*.5,.25+v*.32)[2]),24,24,m2)
    curva([(x-w*.6*math.cos(giro),y-w*.6*math.sin(giro),z+.02),(x+w*.6*math.cos(giro),y+w*.6*math.sin(giro),z+.02)],.035,K_mad())
_m={}
def K_mad(): return materia('#5a3d26','#3e2a1a',3,relevo=.6)
def chama(x,y,z,e=1.,cor='#ff9a2e',luz=60,s=0): K.FOGO.append(((x,y,z),e,cor)); luz and lampada((x,y,z+.45*e),luz,'#ffb050',.18*e)
def emblema(x,y,z,t,m,q='sol'):
    """figura chapada na frente do pano: sol, espada ou estrela"""
    P=lambda a,b:(x+a*t,y,z+b*t)
    def tri(*v): malha([P(*k) for k in v],[tuple(range(len(v)))],m)
    if q in('sol','estrela'):
        n=12 if q=='sol' else 8; malha([P(.30*math.cos(k*pi/16),.30*math.sin(k*pi/16)) for k in range(32)],[tuple(range(32))],m)
        for k in range(n): a=k*2*pi/n; L_=.72 if k%2==0 else .54; b=.10 if q=='sol' else .16; tri((math.cos(a-b)*.36,math.sin(a-b)*.36),(math.cos(a+b)*.36,math.sin(a+b)*.36),(math.cos(a)*L_,math.sin(a)*L_))
    else: tri((-.07,.30),(-.075,-.62),(0,-.85),(.075,-.62),(.07,.30)); tri((-.36,.30),(.36,.30),(.30,.42),(-.30,.42)); tri((-.045,.42),(.045,.42),(.045,.70),(-.045,.70)); malha([P(.09*math.cos(k*pi/8),.78+.09*math.sin(k*pi/8)) for k in range(16)],[tuple(range(16))],m)
def braseiro(x,y,m,e=1.,luz=90,z=0):
    for a in(.5,2.6,4.7): curva([(x+.26*e*math.cos(a),y+.26*e*math.sin(a),z),(x+.10*e*math.cos(a),y+.10*e*math.sin(a),z+.55*e),(x+.30*e*math.cos(a),y+.30*e*math.sin(a),z+1.0*e)],.028*e,m)
    torno((x,y,z+.82*e),[(.02,0),(.20*e,.03*e),(.33*e,.17*e),(.36*e,.27*e),(.32*e,.27*e),(.28*e,.18*e)],m,28); r=random.Random(3)
    for k in range(9): rocha((x+r.uniform(-.2,.2)*e,y+r.uniform(-.2,.2)*e,z+1.04*e),(.16*e,.14*e,.12*e),brilho('#ff6a1a',3.5) if k%2 else materia('#2a211d'),k,1,14)
    chama(x,y,z+1.05*e,e,luz=luz,s=int(x*7))
def vela(x,y,z,h,m=None,luz=0): torno((x,y,z),[(.001,0),(.035,0),(.034,h*.9),(.028,h),(.001,h-.01)],m or materia('#efe2c4',None,3,.6),12); torno((x,y,z+h),[(.001,0),(.011,.02),(.008,.045),(.0005,.08)],brilho('#ffd27a',38),8); luz and lampada((x,y,z+h+.10),luz,'#ffb45a',.04)
def barril(x,y,m,f,e=1.,z=0): torno((x,y,z),[(.001,0),(.27*e,0),(.33*e,.25*e),(.35*e,.42*e),(.33*e,.6*e),(.27*e,.85*e),(.25*e,.85*e),(.25*e,.81*e),(.001,.81*e)],m,22); [torno((x,y,z+h*e),[(q*e,-.025),(q*e+.012,-.025),(q*e+.012,.025),(q*e,.025)],f,22) for h,q in((.12,.305),(.42,.352),(.72,.308))]
def caixa(x,y,t,m,g=0,z=0):
    for k in range(4): bloco((x,y,z+t*(k+.5)/4),(t,t,t/4-.012),m,g,(0,0),R,.012,False)
def arvore(x,y,h,m,r=.5,s=0,galho=True):
    q=random.Random(s); P=[(x+math.sin(k*.9+s)*.10*k*r,y+math.cos(k*.7+s)*.06*k*r,h*k/9) for k in range(10)]; Rr=[r*(1.55 if k==0 else 1.12 if k==1 else 1-.055*k) for k in range(10)]; o=curva(P,Rr,m,22)
    for k in range(6): a=k*pi/3+q.uniform(-.3,.3); curva([(x+r*.6*math.cos(a),y+r*.6*math.sin(a),r*.9),(x+r*1.5*math.cos(a),y+r*1.5*math.sin(a),r*.28),(x+r*2.5*math.cos(a+.2),y+r*2.5*math.sin(a+.2),-.08)],[r*.42,r*.27,r*.07],m,10)
    if galho:
        for k in range(5): a=q.uniform(0,6.3); z=h*q.uniform(.45,.95); L_=q.uniform(1.4,3)*(1+r); curva([(x,y,z),(x+L_*.45*math.cos(a),y+L_*.45*math.sin(a),z+L_*.16),(x+L_*math.cos(a),y+L_*math.sin(a),z+L_*.42)],[r*.42,r*.24,r*.05],m,9)
def copa(c,t,n,m,larg=.12,s=0):
    r=np.random.RandomState(s); D=r.normal(size=(n,3)); D/=np.linalg.norm(D,axis=1)[:,None]; P=np.array(c)+D*np.array(t)/2*r.uniform(.55,1,(n,1)); k=fbm(P[:,0]*1.3+s,P[:,2]*1.3+P[:,1],3,s)>.42; P=P[k]; n=len(P); a=r.normal(size=(n,3)); a/=np.linalg.norm(a,axis=1)[:,None]; b=np.cross(a,r.normal(size=(n,3))); b/=np.linalg.norm(b,axis=1)[:,None]; l=r.uniform(.6,1.2,(n,1))*larg; V=np.stack([P-a*l,P+b*l*.42,P+a*l,P-b*l*.42],1).reshape(-1,3); tm=np.repeat(np.clip((P[:,2]-c[2])/t[2]+.5+r.uniform(-.25,.25,n),0,1),4); return malha(V,np.arange(4*n).reshape(-1,4),m,False,tm)
def pinheiro(x,y,z,h,m,tr,s=0,neve=None):
    r=np.random.RandomState(s); curva([(x,y,z),(x,y,z+h*.95)],[h*.028,h*.004],tr,8); P=[];A=[]
    for k in range(13):
        q=k/12; zz=z+h*(.16+.82*q); L_=h*.24*(1-q)**.85+.03*h; n=int(46*(1-q*.6))
        a=r.uniform(0,2*pi,n); t=r.uniform(.15,1,n); P.append(np.stack([x+np.cos(a)*L_*t,y+np.sin(a)*L_*t,zz-L_*t*.42+r.uniform(-.02,.02,n)*h],1)); A.append(np.stack([np.cos(a),np.sin(a),-.62+0*a],1))
    P=np.concatenate(P); A=np.concatenate(A); n=len(P); l=h*.055*r.uniform(.7,1.3,(n,1)); b=np.cross(A,[0,0,1.]); b/=np.linalg.norm(b,axis=1)[:,None]; V=np.stack([P-A*l*.4,P+b*l*.5-np.array([0,0,.2])*l,P+A*l,P-b*l*.5-np.array([0,0,.2])*l],1).reshape(-1,3); return malha(V,np.arange(4*n).reshape(-1,4),m,False,np.repeat(r.uniform(0,1,n),4))
def serra(y0,y1,h,m,s=0,x=1.4,esc=1.,base_=-10,meio=0):
    """montanhas ao longe; `meio` abre o vale no centro"""
    X=y1*x; terreno(-X,X,y0,y1,420,220,lambda A,B:base_+h*suave(0,.35,(B-y0)/(y1-y0))*(fbm(A/(y1-y0)*2.6*esc+s,B/(y1-y0)*2.6*esc,7,s,True)**1.35*1.35)*(1-meio*np.exp(-(A/(y1*.22))**2)),m,1.3)
def fecha(nome,amb,forca,cores,sol_=None,nuvem=None,estrela=0,ar=('#8fa6c8',.004),alto=None,exp=1.,feixe_=None,sat=1.14,con=1.10,bri=.12,perto=9,s=3,extra=None):
    C,A,Z=foto(amb,forca); d=raios(cam_[0]); S=ceu(d,cores,sol_,nuvem,estrela,s); S=extra(S,d) if extra else S
    I=neblina(C,A,Z,S,ar[0],ar[1],alto,d,cam_[0],perto); I=fogueira(I,np.where(A>.5,Z,9e9),cam_[0])
    if feixe_: p=ponto(cam_[0],np.array(cam_[0]['pos'])+np.array(feixe_[0],float)*1000) if len(feixe_[0])==3 else feixe_[0]; I=feixe(I,p,feixe_[1],feixe_[2],feixe_[3] if len(feixe_)>3 else .7)
    acaba(tom(brilha(I,bri,1.1),exp,sat,con),nome,4)
cam_=[None]
def abre(): cam_[0]=camera(**CAM); x,y=ponto(cam_[0],(0,0,0)); a,b=ponto(cam_[0],(0,0,1.8)); print('pe',round(y/K.H,4),'cabeca',round(b/K.H,4),flush=True)
# ================================================================ as oito classes: o personagem fica em (0,0,0), olhando pra câmera
def guerreiro():
    """muralha no fim da tarde: a laje, as ameias, bandeira vermelha e o vale lá embaixo"""
    abre(); pd=materia('#8f8272','#74695f',1.5,relevo=.7,racha=.7,musgo='#6f6b3c'); lj=materia('#85796a','#6a6058',1.2,relevo=.6,racha=.5); fe=materia('#3a3634','#57493c',4,.5,.7); vm=folha('#5e1210','#c23a24',.35); ou=materia('#d8a24a','#f0c878',4,.4,.6); md=materia('#6a472c','#4a301c',3,relevo=.6)
    piso(lj,(-8,8),(-6.6,4.4),(1.15,.95)); muro(-9,9,4.9,-.1,.95,pd,.9,(1.0,.46),2)
    for k in range(-5,6): x=k*1.72+.3; bloco((x,4.9,1.26),(1.0,.92,1.0),pd,0,(0,0),R,.05); bloco((x,4.9,1.86),(1.12,1.06,.16),pd,0,(0,0),R,.03)
    for x in(-2.75,2.75): curva([(x,3.7,0),(x,3.7,4.6)],.055,md); bandeira(x,3.45,4.2,1.15,2.6,vm,None,x); emblema(x,3.24,3.05,.62,ou,'espada'); torno((x,3.7,4.6),[(.001,-.02),(.09,.02),(.06,.10),(.02,.20),(.001,.38)],ou,14)
    braseiro(3.55,1.3,fe,1.0,150); braseiro(-3.7,1.9,fe,1.0,120)
    # suporte de lanças e escudo
    for k in range(4): x=-3.1+k*.26; curva([(x-.15,2.9,0),(x+.10,3.6,2.35)],.022,md); torno((x+.10,3.6,2.35),[(.03,0),(.055,.10),(.001,.36)],fe,8)
    curva([(-3.5,3.25,1.1),(-2.0,3.25,1.1)],.04,md); o=torno((0,0,0),[(.001,.13),(.10,.12),(.12,.07),(.40,.045),(.41,.07),(.47,.05),(.47,0),(.001,-.02)],ou,40); o.matrix_world=Matrix.Translation((2.02,3.05,.50))@Matrix.Rotation(pi/2-.28,4,'X'); o=torno((0,0,0),[(.13,.075),(.39,.052)],vm,40); o.matrix_world=Matrix.Translation((2.02,3.035,.50))@Matrix.Rotation(pi/2-.28,4,'X'); caixa(2.9,2.6,.55,md,.3); barril(3.6,3.2,md,fe)
    # torre à esquerda, ao longe, e as montanhas
    for x,y,h,r_ in((-13,20,11,2.7),(15.5,30,14,3.2)): torno((x,y,-6),[(r_*1.08,0),(r_,1),(r_*.96,h),(r_*1.22,h+.5),(r_*1.22,h+1.7),(r_*1.05,h+1.7)],pd,34); [bloco((x+r_*1.15*math.cos(a),y+r_*1.15*math.sin(a),-6+h+2.1),(.7,.7,.8),pd,a,(0,0),R,.03) for a in np.linspace(0,6.28,11)[:-1]]; torno((x,y,-6+h+1.6),[(r_*.9,0),(r_*.45,2.2),(.02,4.6)],materia('#6a2a22','#4a1d1a',2),24)
    muro(-13,-7,20,-6,6,pd,1.2,(1.4,.7),4)
    serra(60,900,230,materia('#5f5a68','#7a6a66',.01,topo='#8a7f6a'),4,1.5,1.2,-30,.55); terreno(-300,300,12,320,160,120,lambda X,Y:-16+fbm(X/40,Y/40,5,2)*9,materia('#6b6a3a','#8a7a48',.05))
    sd=(-.62,1,.24); sol(sd,4.2,'#ffb066',2); area((2,-7,5),(0,1,1),650,'#a8c0ff',5); area((-5,-4,4),(0,0,1),260,'#ffd9a8',3)
    fecha('guerreiro',('#3a3236','#d09068','#6f86c0'),.8,('#ffc786','#e8957a','#4f6aa8'),(sd,'#ffc27a',.9),('#ffe0b8','#8a627a',.60,1.3),ar=('#eaa884',.0016),alto=(-2,.5,20),exp=.85,feixe_=(sd,.30,'#ffc890'))
def paladino():
    """capela do Sol: coluna branca, luz entrando de lado, o sol de ouro no fundo"""
    abre(); mb=materia('#ddd2bf','#c6b8a4',1.2,.55,relevo=.35,racha=.45); m2=materia('#b9a98e','#d8c8a8',1.4,.45,relevo=.3); ou=materia('#e6ac48','#ffd888',3,.3,.85); az=folha('#16306a','#3f6cc0',.3); fe=materia('#b08a44',None,4,.4,.8)
    piso(mb,(-7,7),(-6.6,9),(1.1,1.1),var=.006); [bloco((0,y,.005),(1.9,1.07,.03),m2,0,(0,0),R,.01,False) for y in np.arange(-6.5,9,1.1)]
    for y in(1.6,4.6,7.6):
        for x in(-3.1,3.1): coluna(x,y,4.6,mb,.34)
        arco(0,y,4.75,2.9,.5,.7,mb,17)
        for q in(-1,1): muro(q*5.2-1.5,q*5.2+1.5,y+1.5,0,6,mb,.4,(1.1,.6),int(y*3),lambda x,z,q=q:abs(x-q*4.9)<.62 and 1.0<z<4.2)
    muro(-6,6,11,0,9,mb,.6,(1.2,.62),8,lambda x,z:(x*x+(z-4.7)**2)<1.6**2 or (abs(x)<.0))
    for k in range(3): bloco((0,9.2+k*.35,.12+k*.22),(5.4-k*.9,1.6,.24),mb,0,(0,0),R,.02)
    torno((0,10.55,0),[(.001,0)],ou,4) if 0 else None
    # sol de ouro: disco e raios, na abertura redonda
    M=Matrix.Rotation(pi/2,4,'X'); o=torno((0,0,0),[(.001,.10),(.45,.10),(.62,.05),(.66,0),(.60,-.05),(.001,-.05)],ou,40); o.matrix_world=Matrix.Translation((0,10.3,4.7))@M
    for k in range(16): a=k*pi/8; L_=1.42 if k%2==0 else 1.12; q=malha([(math.cos(a-.09)*.68,-.03,math.sin(a-.09)*.68),(math.cos(a)*L_,0,math.sin(a)*L_),(math.cos(a+.09)*.68,-.03,math.sin(a+.09)*.68),(math.cos(a)*.7,-.10,math.sin(a)*.7)],[(0,1,3,3),(3,1,2,2)],ou); q.location=(0,10.3,4.7)
    for x in(-2.35,2.35): bandeira(x,2.9,4.3,.85,2.9,az,None,x); emblema(x,2.72,3.2,.46,ou,'sol'); [vela(x+R.uniform(-.35,.35),6.2+R.uniform(-.4,.4),0,R.uniform(.2,.55)) for _ in range(9)]
    for x in(-1.9,1.9): torno((x,3.4,0),[(.24,0),(.24,.05),(.07,.12),(.045,.6),(.06,1.1),(.045,1.25),(.22,1.36),(.24,1.42),(.001,1.40)],fe,22); [vela(x+.15*math.cos(a),3.4+.15*math.sin(a),1.40,.22) for a in(0,1.57,3.14,4.7)]; lampada((x,3.4,1.95),26,'#ffc070',.1)
    sd=(-.85,.45,.62); sol(sd,7.5,'#ffe2a8',.7); area((0,13.5,5),(0,4,2),2600,'#fff0c8',3); area((1,-7,4),(0,1,1.2),420,'#c8d8ff',5); area((-4,-3,4),(0,0,1.2),180,'#ffe8c0',2)
    fecha('paladino',('#5a5048','#b8b0a8','#8fa8d8'),.55,('#fff0c4','#cfe0f8','#7fa8e0'),((0,1,.27),'#fff2c8',1.2),('#ffffff','#a8bcd8',.4,1.6),ar=('#ffe6b0',.045),exp=.78,feixe_=((K.W*.36,-K.H*.25),.34,'#ffe6a8',.85),perto=8)
def cacador():
    """clareira na Floresta Funda: tronco velho, samambaia, e a luz descendo entre as folhas"""
    abre(); tr=materia('#5a4632','#6f5a40',2.2,relevo=1,musgo='#5a7a30',fino=26); ch=materia('#4a3a26','#5c5230',1.4,relevo=.8); v1=folha('#1f3a14','#8fb040',.5); v2=folha('#28481a','#a8c850',.55); pd=materia('#6f6c62','#585648',1.6,relevo=.8,musgo='#5f8034'); fl=folha('#2a4a18','#b8c84a',.6)
    alt=lambda X,Y:(fbm(np.asarray(X)*.28,np.asarray(Y)*.28,5,3)-.5)*1.5*suave(1.6,6,np.hypot(X,np.asarray(Y)*.8))+(fbm(np.asarray(X)*2.4,np.asarray(Y)*2.4,3,5)-.5)*.07
    terreno(-22,22,-8,45,300,320,alt,ch,1.6); fora=lambda X,Y:np.hypot(X,Y*.7+.3)<1.15+.5*ruido(X*2,Y*2,7)
    capim(v1,alt,120000,(-9,9),(-6.8,16),.30,.017,1,.55,fora); capim(v2,alt,30000,(-9,9),(-6,14),.46,.013,2,.7,fora)
    r=np.random.RandomState(5) # samambaia: folha comprida em roda
    for k in range(70):
        x,y=r.uniform(-8,8),r.uniform(-3,14)
        if math.hypot(x,y*.8)<2.0 or (abs(x)<3.4 and y<-.5): continue
        n=16; P=np.tile([[x,y,float(alt(x,y))]],(n,1)); lancas(P,r.uniform(.5,1.05,n),.16,v2,1.5,seg=6,vento=(0,0),s=k)
    for k,(x,y,q) in enumerate(((-4.5,2.8,.62),(4.7,3.6,.75),(-6.2,6.5,.9),(1.9,9.5,.8),(-2.3,11.5,.7),(6.6,8.5,.9),(-9.5,11,1.0),(9.8,13,1.1),(3.9,16,.8),(-5.4,17,.9),(-1.2,21,.9),(7.2,21,1.),(-9,23,1.),(12,22,1.))): arvore(x,y,14,tr,q,k)
    for k in range(30): x,y,z=r.uniform(-11,11),r.uniform(3,24),r.uniform(4.6,9.5); copa((x,y,z),(5,5,2.6),2600,fl,.17,k)
    for k,(x,y,z,q) in enumerate(((-3.0,-1.2,2.9,1.2),(3.4,-.8,3.2,1.5))): copa((x,y,z),(2.6,1.6,1.1),900,fl,.13,k+60)
    for x,y,q in((-2.3,1.0,.8),(2.6,1.2,1.1),(1.7,4,.7),(-4.9,-.6,1.2),(5.2,-.4,.9)): rocha((x,y,float(alt(x,y))+q*.15),(q*1.2,q,q*.7),pd,int(q*50),1.5,40)
    curva([(2.0,2.6,.32),(4.5,1.7,.42),(7,1.0,.5)],[.30,.34,.38],tr,20)
    for k in range(16): x,y=r.uniform(-4,4),r.uniform(1,6); h=r.uniform(.08,.2); torno((x,y,float(alt(x,y))),[(.02,0),(.018,h),(.075,h),(.055,h+.045),(.001,h+.065)],materia('#c8553a','#e8b890',9) if k%2 else materia('#d8c8a0'),10)
    sd=(.45,.8,1.15); sol(sd,7,'#fff0b0',1.0); area((-2,-7,4),(0,0,1),240,'#b8d8c0',5); area((3,-3,5),(0,0,1.2),170,'#fff0b8',2)
    fecha('cacador',('#26321c','#6a8a50','#a8c890'),.55,('#e8f0b0','#a8c878','#6a9868'),(( .45,.8,.6),'#fff6c0',.7),ar=('#b8cc80',.030),exp=.95,feixe_=((K.W*.66,-K.H*.35),.42,'#f4f0a8',.55),sat=1.18,perto=7)
def barbaro():
    """acampamento na neve: fogueira, totem de galhada, e a serra gelada com aurora"""
    abre(); nv=materia('#dfe8f4','#c4d4ea',1.1,.7,relevo=.35); pd=materia('#5c6070','#4a4c5c',1.1,relevo=.9,topo='#e4ecf6'); md=materia('#5a4230','#3e2c20',3,relevo=.8); pl=materia('#8a6a4a','#5c4430',5,.95,relevo=1,fino=40); os_=materia('#e0d4b8','#c0ae8c',4,.6); tr=materia('#3e3430'); pn=folha('#22384a','#dfe8f2',.2); vm=folha('#6a1c14','#a8382a',.2)
    alt=lambda X,Y:(fbm(np.asarray(X)*.22,np.asarray(Y)*.22,5,6)-.45)*1.6*suave(1.8,7,np.hypot(X,np.asarray(Y)*.8))+(fbm(np.asarray(X)*1.6,np.asarray(Y)*1.6,3,5)-.5)*.10+suave(14,46,Y)*3
    terreno(-34,34,-8,70,320,320,alt,nv,1.5)
    x0,y0=2.35,.9; r=random.Random(2) # fogueira
    for k in range(11): a=k*.571; rocha((x0+.62*math.cos(a),y0+.55*math.sin(a),.08),(.30,.26,.24),pd,k,1,18)
    for k in range(7): a=k*.9; curva([(x0+.42*math.cos(a),y0+.38*math.sin(a),.06),(x0-.06*math.cos(a),y0-.06*math.sin(a),.62)],[.06,.045],md)
    chama(x0,y0,.10,1.75,'#ff8a24',420,1); chama(x0-.16,y0-.05,.10,1.1,'#ff9a2e',0,2); chama(x0+.18,y0-.05,.10,1.0,'#ff9a2e',0,2)
    for x,y,h,q in((-2.75,1.3,2.9,1),(4.3,3.6,3.3,1.1)): # totem
        z=float(alt(x,y)); curva([(x,y,z-.2),(x+.03,y,z+h)],[.15,.12],md,12)
        for k in range(3): torno((x,y,z+.7+k*.62),[(.155,-.05),(.18,0),(.155,.05)],materia(('#a8382a','#d8b070','#2f5a7a')[k],None,5),18)
        rocha((x,y-.05,z+h+.12),(.36,.42,.40),os_,3,1,24); [curva([(x+s_*.12,y,z+h+.22),(x+s_*.42,y,z+h+.40),(x+s_*.60,y,z+h+.78),(x+s_*.52,y,z+h+1.12)],[.045,.04,.03,.008],os_) for s_ in(-1,1)]; [curva([(x+s_*.45,y,z+h+.45),(x+s_*.78,y,z+h+.66)],[.028,.006],os_) for s_ in(-1,1)]; bandeira(x,y-.24,z+h-.35,.5,1.15,vm,None,x)
    # tenda de pele
    tx,ty=-5.2,4.6; pano(lambda u,v:(tx+(1-v)*2.1*np.cos(u*5.3+1.95)*(1+.05*np.sin(u*40)),ty+(1-v)*1.9*np.sin(u*5.3+1.95),-.1+3.1*v+.10*np.sin(u*26)*(1-v)),90,26,pl); [curva([(tx+2.2*math.cos(a),ty+2*math.sin(a),0),(tx-.3*math.cos(a),ty-.3*math.sin(a),3.7)],.045,md) for a in np.linspace(0,6.28,8)[:-1]]
    for k,(x,y,q) in enumerate(((-4.0,-.6,1.1),(3.9,-.8,.8),(5.6,1.2,1.6),(-1.9,4.6,1.2),(1.0,6.6,1.0))): rocha((x,y,float(alt(x,y))+q*.18),(q*1.25,q,q*.85),pd,k+7,1.5,44)
    for k in range(26): a=random.Random(k); x=a.uniform(-24,24); y=a.uniform(13,46); pinheiro(x,y,float(alt(x,y))-.3,a.uniform(5,10),pn,tr,k)
    pinheiro(-7.6,8.5,-.2,8,pn,tr,91); pinheiro(7.4,9.5,-.2,9,pn,tr,92)
    serra(90,900,420,materia('#4e5a78','#6a7490',.01,topo='#dce8f8',relevo=.2),9,1.5,1.5,-20,.30)
    sol((-.5,.4,.8),1.5,'#9fc0ff',3); area((-3,-7,5),(0,0,1),420,'#8fb0f0',5); area((3.4,-2.2,1.4),(0,0,1),130,'#ff9a4a',.9)
    def aurora(S,d):
        u=np.arctan2(d[...,0],d[...,1]); z=d[...,2]; o=0
        for k,(h,c,f_) in enumerate(((.20,'#3affb0',1.),(.29,'#40c8ff',.7),(.38,'#a070ff',.5))): w=h+.05*np.sin(u*5+k*2)+.03*np.sin(u*13+k); q=np.clip((z-w)/.20,0,1); i=np.where(z>w,np.exp(-q*3.2),np.exp(-((w-z)/.012)**2)); o=o+(i*f_*(.45+.75*fbm(u*26+k*7,z*2,3,k)))[...,None]*L3(c)
        return S+o*.62
    fecha('barbaro',('#2a3650','#4a6090','#1c2c50'),.8,('#5a78b0','#2c4478','#0e1a3a'),None,('#7088b8','#1c2c50',.30,1.4),1.2,ar=('#5a78b0',.0035),exp=1.15,feixe_=((K.W*.70,K.H*.62),.10,'#ff9a4a',1.2),extra=aurora,bri=.16)
def mago():
    """torre do mago à noite: arcada aberta pras estrelas, círculo aceso no chão, livro e cristal no ar"""
    abre(); pd=materia('#6a6480','#544e6a',1.4,.6,relevo=.6,racha=.6); lj=materia('#5c587a','#4a4666',1.2,.42,relevo=.4,racha=.4); md=materia('#4a2e2a','#33201e',3,.6,relevo=.6); ou=materia('#d8a24a','#f0c878',4,.35,.8); rx=folha('#2a1450','#6a3ab8',.3); az=brilho('#66c8ff',5.5); vi=brilho('#b08aff',7); r=random.Random(4)
    piso(lj,(-7,7),(-6.6,5.2),(1.0,1.0),var=.004)
    for q,l in((1.05,.020),(1.62,.034),(1.78,.016)): torno((0,.1,.012),[(q-l,0),(q-l,.012),(q+l,.012),(q+l,0)],az,96)
    for k in range(6): a=k*pi/3+pi/6; b=a+2*pi/3; curva([(1.62*math.cos(a),.1+1.62*math.sin(a),.02),(1.62*math.cos(b),.1+1.62*math.sin(b),.02)],.013,az,6)
    for k in range(24): a=k*pi/12; q=1.70; L_=.045; curva([((q-L_)*math.cos(a),.1+(q-L_)*math.sin(a),.02),((q+L_)*math.cos(a+.05*(k%3-1)),.1+(q+L_)*math.sin(a+.05*(k%3-1)),.02)],.011,az,5)
    lampada((0,.5,.35),30,'#66c8ff',.8)
    for x in(-5.1,-1.72,1.72,5.1): coluna(x,5.4,3.4,pd,.24,0,.0)
    for x in(-3.41,0,3.41): arco(x,5.4,3.62,1.42,.42,.55,pd,13)
    muro(-7,7,5.4,5.35,2.0,pd,.6,(1.1,.5),3); muro(-7,-1.8,5.5,0,.8,pd,.4,(.9,.4),5); muro(1.8,7,5.5,0,.8,pd,.4,(.9,.4),6); muro(-1.8,1.8,5.5,0,.8,pd,.4,(.9,.4),7)
    cores=['#7a2a2a','#2a4a7a','#3a6a3a','#8a6a2a','#5a2a6a','#6a4a3a','#2a6a6a']; ml=[materia(c,None,5,.7) for c in cores]
    for q in(-1,1): # estante
        x=q*3.75; y=1.9; g=q*-.55; ca,sa=math.cos(g),math.sin(g); T=lambda a,b,z:(x+a*ca-b*sa,y+a*sa+b*ca,z)
        for a in(-.95,.95): bloco(T(a,0,1.6),(.09,.45,3.2),md,g,(0,0),r,.01,False)
        for z in(.05,.75,1.42,2.08,2.72,3.2): bloco(T(0,0,z),(1.95,.45,.07),md,g,(0,0),r,.01,False)
        for z in(.09,.79,1.46,2.12,2.76):
            a=-.86
            while a<.84:
                w=r.uniform(.05,.12); h=r.uniform(.32,.54) if z<2.7 else r.uniform(.25,.36)
                if r.random()<.88: bloco(T(a+w/2,-.03,z+h/2),(w*.93,.30,h),r.choice(ml),g,(0,r.uniform(-.03,.08)),r,.008,False)
                a+=w
    for k,(x,y,z,g,t) in enumerate(((-1.75,1.4,2.35,.4,.5),(1.95,1.7,2.65,-.5,-.4),(-2.35,.4,1.35,.9,.3),(1.55,2.6,1.75,-.2,.6))): # livro aberto no ar
        c=r.choice(ml); [bloco((x+s_*.115*math.cos(g),y+s_*.115*math.sin(g),z),(.24,.30,.03),c,g,(t,s_*-.35),r,.004,False) or bloco((x+s_*.11*math.cos(g),y+s_*.11*math.sin(g),z+.028),(.21,.27,.035),materia('#efe4c8'),g,(t,s_*-.35),r,.004,False) for s_ in(-1,1)]
    for k,(x,y,z,h) in enumerate(((-2.7,3.4,2.9,.55),(2.7,3.0,3.15,.62),(0,4.4,3.7,.7),(-1.0,3.6,3.3,.34),(1.3,3.9,3.1,.36))): torno((x,y,z),[(.001,-h*.55),(h*.26,-h*.08),(h*.26,h*.10),(.001,h*.55)],vi if k%2 else az,6); lampada((x,y-.3,z),22,'#b08aff' if k%2 else '#66c8ff',.15)
    for x,y in((-2.9,-.7),(2.95,-.5),(-1.95,4.3),(2.0,4.4)): [vela(x+r.uniform(-.2,.2),y+r.uniform(-.2,.2),0,r.uniform(.10,.42)) for _ in range(7)]; lampada((x,y,.6),16,'#ffb45a',.08)
    for x in(-1.72,1.72): bandeira(x,5.0,5.2,.8,1.9,rx,None,x); emblema(x,4.8,4.45,.36,ou,'estrela')
    serra(150,1400,430,materia('#2c3050','#3c4068',.008,relevo=0,topo='#7a88b8'),14,1.5,1.4,-90,.4)
    lua=np.array((.10,1,.30)); sol((.1,.8,.42),2.2,'#a8b8ff',1.5); area((-3,-6.5,4.5),(0,0,1),330,'#9a90e8',4); area((3,-3.5,3),(0,0,1.2),110,'#ffc890',1.5)
    fecha('mago',('#1c1838','#4a4080','#2a2860'),.6,('#5a4a98','#2a2868','#0c0c2c'),(lua,'#c8d0ff',.55),('#7a6ab8','#241c50',.34,1.2),2.2,ar=('#4a4488',.0016),exp=1.2,bri=.22,sat=1.2)
def clerigo():
    """claustro ao anoitecer: degraus de vela, arcos com hera e o sino"""
    abre(); pd=materia('#a08e78','#84745f',1.4,relevo=.6,racha=.6,musgo='#6f7a40'); lj=materia('#8f7e68','#74664f',1.1,relevo=.5,racha=.5); ou=materia('#c8924a','#e8bc70',4,.4,.8); vd=folha('#2a4420','#7a9a48',.4); md=materia('#5a3f2a','#3e2a1a',3); r=random.Random(6)
    piso(lj,(-7,7),(-6.6,4.2),(1.05,1.05),var=.012,falha=.03)
    for k in range(4): bloco((0,4.6+k*.42,.12+k*.2),(7.6-k*1.0,.95,.22),pd,0,(0,0),R,.025)
    for q in(-1,1):
        for y in(1.4,3.9,6.4): coluna(q*3.55,y,2.7,pd,.24,0,.0); coluna(q*6.6,y,2.7,pd,.24)
        for y in(2.65,5.15): # arcos de lado, vistos de perfil
            for k in range(9): a=pi*(k+.5)/9; bloco((q*3.55,y+math.cos(a)*1.18,2.9+math.sin(a)*1.18),(.5,.44,.40),pd,0,(a-pi/2,0),R,.02,False)
        muro(q*3.55-.3,q*3.55+.3,3.9,4.3,.9,pd,6.2,(.6,.45),4)
    # portal do sino, no fundo
    for q in(-1,1): muro(q*1.75-.5,q*1.75+.5,7.4,.8,3.6,pd,.9,(.55,.42),9+q)
    arco(0,7.4,4.4,1.26,.55,.95,pd,13); torno((0,7.4,3.35),[(.62,0),(.60,.06),(.46,.32),(.38,.70),(.30,.92),(.12,1.02),(.05,1.12),(.05,1.3)],ou,36); torno((0,7.4,3.18),[(.001,0),(.09,.05),(.09,.14),(.02,.22),(.02,.5)],ou,12); curva([(-1.4,7.4,4.66),(1.4,7.4,4.66)],.09,md)
    n=0
    for k in range(4): # velas nos degraus
        for _ in range(30): x=r.uniform(-3.1+k*.45,3.1-k*.45); y=4.32+k*.42+r.uniform(-.02,.2); abs(x)<.34 and k<3 or vela(x,y,.23+k*.2,r.uniform(.08,.36))
        for x in(-2.0,-.9,.9,2.0): lampada((x*(1-k*.12),4.2+k*.42,.62+k*.2),17,'#ffae52',.12)
    for q in(-1,1):
        for _ in range(26): a=r.uniform(0,6.3); d_=r.uniform(.0,.62); vela(q*2.35+d_*math.cos(a),1.5+d_*.8*math.sin(a),0,r.uniform(.08,.46)*(1.1-d_*.6))
        lampada((q*2.35,1.3,.75),52,'#ffae52',.2); torno((q*2.9,-.9,0),[(.26,0),(.20,.05),(.05,.10),(.04,1.15),(.19,1.25),(.001,1.24)],ou,20); [vela(q*2.9+.11*math.cos(a),-.9+.11*math.sin(a),1.24,.20) for a in(.5,2.6,4.7)]; lampada((q*2.9,-.9,1.75),22,'#ffae52',.1)
    for k,(x,y,z) in enumerate(((-3.6,1.2,2.7),(3.6,1.2,2.9),(-3.5,3.9,3.6),(3.5,3.9,3.4),(-1.9,7.0,3.9),(1.9,7.0,3.6),(-3.4,1.3,1.5),(3.5,3.8,1.6))): copa((x,y,z),(1.0,.8,1.9),1500,vd,.075,k)
    for k in range(9): a=random.Random(k+3); arvore(a.uniform(-13,13),a.uniform(15,24),9,materia('#3a3028'),.4,k); copa((a.uniform(-13,13),a.uniform(15,25),a.uniform(6,9)),(6,5,4),3200,vd,.2,k+20)
    sol((.3,.9,.5),1.6,'#a8a0e0',2); area((-2,-7,5),(0,0,1),330,'#a8a8e8',5); area((2,-3,3),(0,0,1.2),150,'#ffca8a',1.6)
    fecha('clerigo',('#3a3040','#8a6a80','#4a5090'),.55,('#f0a078','#8a6a98','#2c3468'),((.25,1,.06),'#ffb080',.5),('#e8a890','#4a3c6a',.45,1.3),.7,ar=('#a87a80',.018),alto=(1.5,.35,2),exp=1.1,bri=.24)
def bardo():
    """noite de festa na estrada: fio de lanterna, carroção, fogueira e a vila acesa lá atrás"""
    abre(); ch=materia('#6a5238','#7d6544',1.2,relevo=.7); v1=folha('#2a3a1a','#7a8a3a',.45); md=materia('#7a5230','#54381f',3,relevo=.7); m2=materia('#8a3a28','#a8552f',3,relevo=.6); fe=materia('#3a3430',None,4,.5,.6); ou=materia('#d8a24a',None,4,.4,.6); lo=folha('#a88a5a','#f0dcae',.55); tr=materia('#4a3a2c'); fl=folha('#2a3c1c','#8a9440',.5); r=random.Random(8)
    alt=lambda X,Y:(fbm(np.asarray(X)*.3,np.asarray(Y)*.3,5,8)-.5)*1.0*suave(1.8,6,np.hypot(X,np.asarray(Y)*.8))+(fbm(np.asarray(X)*2.2,np.asarray(Y)*2.2,3,5)-.5)*.06
    terreno(-30,30,-8,60,300,300,alt,ch,1.5); fora=lambda X,Y:(np.hypot(X,Y*.8)<2.0+.8*ruido(X*1.5,Y*1.5,7))|(np.abs(X-.3-Y*.05)<1.3+.4*ruido(Y,X,2)); capim(v1,alt,80000,(-11,11),(-6.8,20),.26,.016,1,.5,fora)
    # carroção pintado, com porta e janela acesa
    cx,cy,g=-4.0,3.3,.42; ca,sa=math.cos(g),math.sin(g); T=lambda a,b,z:(cx+a*ca-b*sa,cy+a*sa+b*ca,z)
    for k in range(9): bloco(T(-1.55+k*.39,0,1.75),(.375,1.7,1.75),m2 if k%2 else materia('#a8442c'),g,(0,0),r,.01,False)
    pano(lambda u,v:(cx+(-1.95+3.9*v)*ca-(np.cos(u*pi)*1.02)*sa,cy+(-1.95+3.9*v)*sa+(np.cos(u*pi)*1.02)*ca,2.58+np.sin(u*pi)*.72),30,20,materia('#3f6a5a','#2f5448',3)); bloco(T(0,0,.82),(3.7,1.8,.16),md,g,(0,0),r,.01,False)
    for a in(-1.1,1.1):
        curva([T(a+.5*math.cos(k*pi/20),-1.0,.55+.5*math.sin(k*pi/20)) for k in range(41)],.062,md,8); curva([T(a+.5*math.cos(k*pi/20),-1.05,.55+.5*math.sin(k*pi/20)) for k in range(41)],.030,ou,6); curva([T(a,-1.10,.55),T(a,-.90,.55)],.11,md,12)
        for k in range(8): t=k*pi/4; curva([T(a,-1.0,.55),T(a+.5*math.cos(t),-1.0,.55+.5*math.sin(t))],.026,ou)
    for a in(-.85,.55): bloco(T(a,-.87,1.92),(.56,.05,.62),brilho('#ffc060',5),g,(0,0),r,.0,False); [bloco(T(a+d_,-.91,1.92),(.05 if e else .66,.06,.72 if e else .05),ou,g,(0,0),r,0,False) for d_,e in((-.31,1),(.31,1),(0,1))]
    lampada(T(-.2,-1.5,2.0),70,'#ffc070',.3)
    P1=[(-3.4,1.4,3.1),(-1.6,2.4,2.62),(.2,2.9,2.55),(2.2,2.7,2.75),(4.0,1.8,3.25)]; P2=[(-3.2,5.2,3.6),(-.8,5.0,2.95),(1.8,5.2,2.95),(4.6,5.4,3.6)]; from base import suave as spl
    for x,y in((4.0,1.8),(4.6,5.4)): curva([(x,y,-.1),(x+.03,y,3.5)],.07,md)
    for P in(P1,P2): # fio e lanternas de papel
        Q=spl(P,60); curva(Q,.010,fe,5)
        for k in range(4,58,6): x,y,z=Q[k]; c=r.choice(('#ffb050','#ff7a4a','#ffd070')); torno((x,y,z-.34),[(.04,0),(.11,.05),(.135,.14),(.11,.23),(.04,.28)],brilho(c,4.2),14); torno((x,y,z-.075),[(.045,0),(.045,.03)],md,10); lampada((x,y-.05,z-.2),7,c,.12)
    x0,y0=2.75,1.3; [rocha((x0+.5*math.cos(k*.63),y0+.45*math.sin(k*.63),.07),(.24,.2,.2),materia('#6f665c'),k,1,16) for k in range(10)]; [curva([(x0+.32*math.cos(k),y0+.3*math.sin(k),.05),(x0,y0,.42)],.045,md) for k in range(6)]; chama(x0,y0,.10,1.3,'#ff8a24',200,3); chama(x0+.13,y0-.04,.10,.8,'#ff9a2e',0,3)
    barril(-2.35,1.3,md,fe); barril(-2.95,.75,md,fe,.85); caixa(-2.35,2.2,.5,md,.4); torno((-2.35,1.3,.85),[(.05,0),(.055,.14),(.03,.15)],ou,10); caixa(3.7,.2,.42,md,.2); caixa(3.9,2.9,.6,md,-.3)
    curva([(1.35,2.5,.22),(3.1,3.2,.24)],.20,tr,16)
    for k,(x,y) in enumerate(((-7.4,6),(7.2,5.6),(-9,12),(10,11),(5.5,14))): arvore(x,y,7,tr,.42,k); [copa((x+r.uniform(-1.6,1.6),y+r.uniform(-1.2,1.2),r.uniform(5.2,8)),(4.4,3.6,2.6),2600,fl,.15,k*5+j) for j in range(4)]
    for k in range(13): # a vila
        x=r.uniform(-16,16); y=r.uniform(21,38); z=float(alt(x,y)); w=r.uniform(2.4,3.6); bloco((x,y,z+1.2),(w,2.6,2.5),materia('#8a745a'),0,(0,0),r,.02,False); malha([(x-w*.6,y-1.6,z+2.35),(x+w*.6,y-1.6,z+2.35),(x+w*.6,y+1.6,z+2.35),(x-w*.6,y+1.6,z+2.35),(x-w*.5,y,z+4.2),(x+w*.5,y,z+4.2)],[(0,1,5,4),(2,3,4,5),(1,2,5,5),(3,0,4,4)],materia('#5a3a34','#6f4a3c',2)); [bloco((x+d_,y-1.33,z+1.3),(.45,.06,.6),brilho('#ffc060',7),0,(0,0),r,0,False) for d_ in(-.7,.6)]
    serra(90,900,150,materia('#3a3c5a','#4c4a66',.01,relevo=0),5,1.5,1.,-10,.2)
    sol((-.6,.8,.35),1.3,'#c890c8',3); area((1,-7,4.5),(0,0,1),330,'#a898e0',5); area((3,-2.6,1.8),(0,0,1.1),140,'#ffb060',1)
    fecha('bardo',('#2c2438','#8a5a78','#3c4488'),.6,('#f09a6a','#8a5a90','#1e2658'),((-.35,1,.02),'#ff9a60',.5),('#e89a88','#3c3060',.42,1.3),1.4,ar=('#8a6080',.0065),exp=1.05,bri=.26,sat=1.18)
def ladino():
    """telhado à meia-noite: lua cheia, chaminé, e a cidade dormindo na neblina"""
    abre(); th=materia('#4a5068','#3a3f56',2.2,.6,relevo=.6); t2=materia('#5a4452','#46364a',2.2,.65,relevo=.5); pd=materia('#6a6678','#545064',1.6,relevo=.7,racha=.8); md=materia('#3e3038','#2c2228',3,relevo=.7); jn=brilho('#ffb850',6.5); fe=materia('#2c2c38',None,4,.4,.7); r=random.Random(12)
    piso(pd,(-2.6,2.6),(-6.6,2.6),(.86,.8),var=.014) # laje do alto da casa
    for q in(-1,1):
        for j in range(30): # telha escorrendo pros lados
            for i in range(9): u=i*.36; bloco((q*(2.75+u*.90),-6.4+j*.32+(i%2)*.16,-.02-u*.52),(.44,.30,.05),th,0,(r.uniform(-.03,.03),q*.52),r,.012)
        muro(q*2.62-.2,q*2.62+.2,-2,-.1,.32,pd,9.4,(.42,.36),3+q)
    def cham(x,y,z,h,w=.7): muro(x-w/2,x+w/2,y,z,h,pd,w,(w*.52,.24),int(x*9)); bloco((x,y,z+h+.06),(w*1.25,w*1.25,.14),pd,0,(0,0),r,.02); [torno((x+d_,y,z+h+.1),[(.10,0),(.085,.32),(.11,.34),(.11,.38),(.07,.38)],t2,12) for d_ in(-.15,.15)]
    cham(-3.35,1.1,-.6,2.7,.85); cham(3.7,2.4,-.9,2.5,.8)
    curva([(2.35,1.6,0),(2.35,1.6,1.9),(2.2,1.6,2.05)],.03,fe); torno((2.05,1.6,1.62),[(.001,0),(.11,.03),(.13,.12),(.13,.30),(.05,.42),(.001,.45)],brilho('#ffc060',4.5),6); lampada((2.05,1.45,1.8),46,'#ffb850',.12)
    bloco((-1.95,1.7,.35),(.8,.55,.7),md,.2,(0,0),r,.02,False); curva([(-1.4,1.2,.03),(-1.1,1.35,.05),(-1.35,1.6,.06),(-1.6,1.3,.08),(-1.2,1.15,.10)],.03,materia('#a8906a',None,8))
    muro(-3.2,3.2,2.75,-.2,.52,pd,.35,(.6,.3),11)
    for k in range(120): # a cidade
        y=r.uniform(9,150); x=r.uniform(-1,1)*(6+y*.75); x+=(7 if x>=0 else -7)*(y<24 and abs(x)<7); z=-13+r.uniform(-1.5,1.5)+y*.035; h=r.uniform(6,10.5) if y>14 else r.uniform(4,7); w=r.uniform(3.4,5.5); d_=r.uniform(4,6); bloco((x,y,z+h/2),(w,d_,h),r.choice((pd,md)),0,(0,0),r,.0,False); e=w*.58; c=r.uniform(1.8,3.6); malha([(x-e,y-d_*.56,z+h),(x+e,y-d_*.56,z+h),(x+e,y+d_*.56,z+h),(x-e,y+d_*.56,z+h),(x,y-d_*.56,z+h+c),(x,y+d_*.56,z+h+c)],[(0,4,5,3),(4,1,2,5),(0,1,4,4),(2,3,5,5)],r.choice((th,t2)))
        for _ in range(4):
            if r.random()<.62: bloco((x+r.uniform(-.36,.36)*w,y-d_/2-.02,z+h*r.uniform(.55,.95)),(.34,.06,.5),jn,0,(0,0),r,0,False)
    for x,y,h in((-12,52,19),(16,74,25),(3,105,24)): torno((x,y,-10),[(2.2,0),(2.1,h),(2.7,h+.4),(2.7,h+1.4),(2.1,h+1.4),(1.9,h+4),(2.3,h+4.2),(.05,h+11)],pd,20); [bloco((x+d_,y-2.15,-10+h*.8),(.5,.1,1.0),jn,0,(0,0),r,0,False) for d_ in(-.5,.5)]
    lua=np.array((-.115,1,.165)); lua/=np.linalg.norm(lua); sol((.22,.9,.55),3.0,'#a8c4ff',.8); area((-3,-6.5,4),(0,0,1),360,'#7f98e0',4); area((2.6,-2.5,2.6),(0,0,1.2),70,'#ffc070',.8)
    def disco(S,d):
        k=d@lua; q=np.arccos(np.clip(k,-1,1)); m=suave(.066,.063,q)[...,None]; f=fbm((d[...,0]-lua[0])*42,(d[...,2]-lua[2])*42,4,2)[...,None]; return S*(1-m)+m*(L3('#fff6dc')*(.75+.5*f))*1.7+L3('#9ab4f0')*(np.exp(-(q/.10))*.50+np.exp(-q/.34)*.22)[...,None]
    fecha('ladino',('#141a34','#34488a','#1c2858'),.7,('#4a64a8','#22346e','#0a1030'),None,('#8aa0d8','#18224a',.50,1.4),1.6,ar=('#4a66ac',.012),alto=(-3,.75,8),exp=1.2,extra=disco,bri=.18,sat=1.15,perto=7)
if __name__=='__main__':
    for n in sys.argv[1].split(','): limpa(); globals()[n]()
