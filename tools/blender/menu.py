# python menu.py pecas.json id,id... : os botões do menu e os quatro atributos. Um objeto só, forte e simples: aparece com 28 a 40 pixels.
# Mesma luz, mesma tinta e mesma moldura solta do troféu de Conquistas (outros.py). Depois: monta.py pasta menu
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import outros; from outros import *
import armaduras,armas
LATAO='#e2ad3c'; ACO='#c3cedb'; COURO='#8a4f28'; CARMIM='#b3202a'
circulo=lambda r,n=48,y=0,cx=0,cz=0:[(cx+r*math.cos(2*pi*i/n),y,cz+r*math.sin(2*pi*i/n)) for i in range(n)]
def no(f,M): L=novos(f); grupo(L,M); return L
T_=Matrix.Translation; Rx=lambda g,e:Matrix.Rotation(math.radians(g),4,e)
def personagem(id):
    s=armaduras.Arm('head-milicia-placas'); s.b='#c4202c'; s.t['r']=s.t['gd']=s.b; s.c=LATAO; s.t['g']=s.t['r2']=LATAO; s.t['brilho'][LATAO]=1; r=armaduras.cabeca_placas(s); return r
def batalha(id):
    s=armas.Peca('ferro'); [grupo(novos(lambda:armas.espadao(s,'sw')),T_((0,-.10*(sg>0),0))@Rx(sg*42,'Y')@Matrix.Diagonal((sg*1.35,1.35,1,1))@T_((0,0,-.34))) for sg in (1,-1)]; s.foco=[]; return dict(folga=1.02)
def mochila(id):
    s=O(id,LATAO); c=s.mat(COURO,'pano'); esc_=esc(COURO,.35)
    pele(lambda u,v:(lambda a,z,k:(.62*k*math.copysign(abs(math.cos(a))**.45,math.cos(a)),.36*k*math.copysign(abs(math.sin(a))**.5,math.sin(a))-.03*math.sin(pi*v),z))(2*pi*u,-.72+1.22*v,.86+.16*math.sin(pi*min(1,v*1.15))),72,34,c,fecha=True,esp=.02,sub=1)
    pele(lambda u,v:(.56*(u*2-1)*(1-.0*v),(-.40-.05*math.sin(pi*u))*1.0 if v<0 else 0,0),2,2,c) if 0 else None
    # tampa que cai por cima, com a beira costurada
    f=lambda u,v:((u*2-1)*(.63-.05*v*v),(.34-.86*min(1,v*1.9) if v<.53 else -.47-.035*math.sin(pi*u)),(.50+.13*math.sin(pi*min(1,v*1.9)) if v<.53 else .50-(v-.53)*1.25-.10*math.sin(pi*u)*(v-.53)*2))
    pele(f,30,40,s.mat(cla(COURO,.10),'pano'),esp=.045,sub=1); s.tubo([Vector(f(i/40,1))+Vector((0,-.015,.03)) for i in range(41)],.017,'#e8d2a0','osso'); [s.tubo([Vector(f(u,.55+.45*i/16))+Vector((.03*sg,-.012,0)) for i in range(17)],.014,'#e8d2a0','osso') for u,sg in ((0,1),(1,-1))]
    for sg in (-1,1):
        x=sg*.30; P=[(x,-.525,.42),(x,-.54,.2),(x,-.56,.0),(x,-.55,-.2),(x,-.50,-.38)]; s.cinta(suave(P,20),[(0,-1,0)]*20,.075,esc_,True); s.fivela((x,-.60,-.06),.105,.095)
    s.prims2([B((0,-.41,-.42),(.36,.10,.17),cla(COURO,.05),.05)],'pano',.02,2); s.tubo([(-.34,-.52,-.31),(0,-.535,-.33),(.34,-.52,-.31)],.013,'#e8d2a0','osso'); s.ponto((0,-.53,-.42),.05,LATAO)
    # manta enrolada em cima
    no(lambda:(torno([(0,-.66),(.13,-.665),(.19,-.64),(.20,-.58),(.20,.58),(.19,.64),(.13,.665),(0,.66)],s.mat(CARMIM,'pano'),n=40),[s.tubo([(.03+.0*i+(.15-.0016*i)*math.cos(i*.35)*(1-i/60),(.15)*math.sin(i*.35)*(1-i/60),sg*.668) for i in range(55)],.012,esc(CARMIM,.45),'pano') for sg in (-1,1)]),T_((0,-.02,.80))@Rx(90,'Y'))
    [s.cinta([(x,-.02+.215*math.cos(a),.80+.215*math.sin(a)) for a in [2*pi*i/30 for i in range(31)]],[(0,math.cos(a),math.sin(a)) for a in [2*pi*i/30 for i in range(31)]],.055,esc_,False) for x in (-.32,.32)]; [s.fivela((x,-.255,.80),.075,.075) for x in (-.32,.32)]
    return dict(giro=-20,incl=12,folga=1.05)
def oficios(id):
    s=O(id,LATAO); s.t['w']='#8a5a34'; s.t['g']=LATAO; s.t['r']='#5a2f1a'; s.t['r2']=LATAO
    def martelo():
        armas.haste(s,-.95,.62,.075,(.36,)); armas.cabo(s,-.92,-.50,.082,4); s.prims2([B((0,0,.66),(.27,.19,.19),'#9aa8b8',.03),B((.33,0,.66),(.08,.22,.22),'#b8c4d2',.03),B((-.33,0,.66),(.08,.22,.22),'#b8c4d2',.03)],'metal',.016,2); s.prims2([B((0,0,.66),(.10,.205,.205),LATAO,.02)],'metal',.014,2)
    def picareta():
        armas.haste(s,-.95,.70,.070,(.44,)); armas.cabo(s,-.92,-.50,.078,4); [s.tubo(suave([(0,0,.76),(sg*.30,0,.74),(sg*.58,0,.62),(sg*.80,0,.42)],30),.115,ACO,'lamina',R=lambda u:max(.08,1-u**1.7*.93)) for sg in (-1,1)]; s.prims2([B((0,0,.76),(.13,.145,.14),LATAO,.03)],'metal',.014,2)
    no(martelo,T_((0,-.16,0))@Rx(40,'Y')); no(picareta,T_((0,.10,0))@Rx(-40,'Y')); return dict(incl=4,folga=1.03)
def montarias(id):
    s=O(id,LATAO); k='#9a5a2c'; e='#7a4420'; f='#2a1a14'; m='#c98a54'
    s.prims2([C((.42,0,-.95),(.12,0,.30),.40,.25,k),C((.12,0,.30),(-.06,0,.62),.26,.22,k),E((-.06,0,.60),(.27,.20,.25),k),C((-.10,0,.56),(-.62,0,.04),.205,.135,k),E((-.66,0,-.01),(.17,.145,.15),m),E((-.18,-.02,.36),(.20,.19,.20),k),C((-.22,0,.32),(-.58,0,-.06),.14,.09,e)],'pano',.022,3)
    [s.prims2([C((.06,sg*.11,.80),(.12,sg*.14,1.06),.085,.018,k)],'pano',.012,2) for sg in (-1,1)]
    # crina em mechas
    P=suave([(-.10,0,.92),(.14,0,.90),(.34,0,.62),(.46,0,.26),(.62,0,-.18),(.80,0,-.62)],26)
    for i,p in enumerate(P[1:-1]): t=(Vector(P[i+2])-Vector(P[i])).normalized(); lado=1 if i%2 else -1; s.ponta(Vector(p)+Vector((-.05,-.10+.03*lado,0)),(-.20+.10*lado,-.55,-.8),.36+.06*(i%3),.075,f,.25,(.4,0,-.5),'pano'); s.ponta(p,(.7,.1*lado,.35),.20,.07,f,.5,(0,0,-1),'pano')
    [s.ponta((-.10+.03*i,-.03*i,.90),(-.75,-.35,-.25-.1*i),.38,.06,f,.35,(0,0,-1),'pano') for i in range(4)]
    bola((-.20,-.185,.60),.052,mat('#120a06',0,.08,0,coat=1)); bola((-.218,-.226,.622),.014,mat('#ffffff',0,.2,0,brilho=('#ffffff',.7))); s.tubo([(-.29,-.165,.585),(-.20,-.215,.665),(-.12,-.19,.63)],.022,e,'pano'); s.ponto((-.735,-.105,.015),.026,'#3a1c10','pano')
    s.tubo([(-.79,-.05,-.07),(-.70,-.13,-.09),(-.58,-.135,-.085)],.012,'#4a2412','pano')
    c='#6a1a20'; anel=lambda c0,ex,ez,r,ry:[tuple(Vector(c0)+Vector(ex)*r*math.cos(a)+Vector((0,ry*math.sin(a),0))) for a in [2*pi*i/36 for i in range(37)]]
    d=Vector((-.52,0,-.52)).normalized(); q=Vector((-d.z,0,d.x))
    for cc,r,ry in (((-.46,0,.20),.185,.185),((-.12,0,.60),.285,.225)): A=anel(cc,q,0,r,ry); s.cinta(A,[Vector(p)-Vector(cc) for p in A],.042,c,False)
    L=suave([(-.36,-.215,.28),(-.24,-.235,.42),(-.06,-.245,.55)],14); s.cinta(L,[(0,-1,0)]*14,.040,c,False); [s.ponto(p,.045,LATAO) for p in ((-.38,-.205,.27),(-.07,-.245,.53))]; s.tubo(circulo(.075,24,-.20,-.52,.10),.018,LATAO,'metal',fecha=True); s.cinta(suave([(-.50,-.20,.06),(-.20,-.34,-.10),(.20,-.42,-.22),(.52,-.38,-.40)],24),[(0,-1,.3)]*24,.036,c,False)
    return dict(giro=10,incl=4,folga=1.03)
def social(id):
    s=O(id,LATAO); g=lambda u,v:((u*2-1)*.60,-.10-.055*math.sin(u*9+v*2)*(.25+v),.62-1.22*v-(.0 if v<.8 else (v-.8)*1.7*(1-abs(u*2-1))*-1.0)-(.10*(1-abs(u*2-1)) if v>.99 else 0)); armas.haste(O(id,LATAO),0,.01,.01) if 0 else None
    # estandarte pendurado numa vara, com ponta em V e leão... um sol de ouro no meio
    pano=lambda u,v:((u*2-1)*.60,-.10-.05*math.sin(u*8+v*2.5)*(.2+v),.62-v*(1.02+.36*(1-abs(u*2-1)))); pele(pano,46,40,s.mat(CARMIM,'pano'),esp=.022,sub=1); beira=[pano(0,i/24) for i in range(25)]+[pano(i/40,1) for i in range(1,41)]+[pano(1,1-i/24) for i in range(1,25)]; s.tubo([Vector(p)+Vector((0,-.012,0)) for p in beira],.034,LATAO,'metal')
    torno([(0,-.80),(.075,-.79),(.10,-.72),(.055,-.66),(.052,.66),(.10,.72),(.075,.79),(0,.80)],s.mat('#7a4a28','madeira')).matrix_world=T_((0,-.06,.68))@Rx(90,'Y'); [s.ponto((sg*.80,-.06,.68),.095,LATAO) for sg in (-1,1)]; [s.cinta([(x,-.06+.085*math.cos(a),.68+.085*math.sin(a)) for a in [2*pi*i/20 for i in range(21)]],[(0,math.cos(a),math.sin(a)) for a in [2*pi*i/20 for i in range(21)]],.055,CARMIM,False) for x in (-.45,-.15,.15,.45)]
    s.tubo(suave([(-.62,-.06,.74),(-.30,-.08,.98),(0,-.09,1.08),(.30,-.08,.98),(.62,-.06,.74)],40),.022,'#e8c878','pano'); s.ponto((0,-.09,1.09),.065,LATAO)
    o=lambda P,y,h,k=(.02,.03,0):placa(P,[s.mat(cla(h,.35),'metal'),s.mat(h,'metal')],[k],lambda q:(q[0],y-q[1],q[2]-.02),.004); o(estrela(8,.36,.20),-.165,LATAO); torno([(0,.05),(.10,.045),(.145,.015),(.15,0)],s.mat('#fff0b8','metal'),n=36).matrix_world=T_((0,-.19,-.02))@Rx(90,'X'); return dict(giro=-14,incl=4,folga=1.04)
def missoes(id):
    s=O(id,LATAO); pg='#f2dfb0'; f=lambda u,v:((u*2-1)*.56,-.05-.05*math.sin(pi*v)-.025*math.sin(v*6+u),-.66+1.32*v); pele(f,14,34,mat(pg,0,.75,.35,10,.35,escuro=.22),esp=.02,sub=1); tin='#5a3418'
    def rolo(z):
        torno([(.02,-.60),(.145,-.60),(.15,.60),(.02,.60)],mat(cla(pg,.1),0,.7,.3,10,.3,escuro=.2),n=40); [torno([(0,sg*.58),(.17,sg*.59),(.185,sg*.63),(.15,sg*.67),(.07,sg*.69),(.075,sg*.76),(.115,sg*.81),(.09,sg*.87),(0,sg*.885)][::sg],s.mat(LATAO,'metal'),n=32) for sg in (-1,1)]
    for z in (-.70,.72): no(lambda:rolo(z),T_((0,-.02,z))@Rx(90,'Y'))
    [s.tubo([(-.40+.8*k*i/20,-.13-.0*i,z+.012*math.sin(i*1.7)) for i in range(21)],.024,tin,'pano') for z,k in ((.26,.92),(.10,1),(-.06,.86),(-.22,.55))]; s.tubo([(-.26,-.12,.44),(.26,-.12,.44)],.042,CARMIM,'pano')
    n=26; placa([(.30+(.215+.022*math.sin(i*2.9))*math.cos(2*pi*i/n),-.40+(.215+.022*math.cos(i*2.3))*math.sin(2*pi*i/n)) for i in range(n)],[s.mat('#c8202a','pano'),s.mat('#e03038','pano')],[(.035,.055,0),(.04,.035,1)],lambda q:(q[0],-.12-q[1],q[2]),.004); placa(estrela(5,.12,.05),[mat('#ff6a5a',0,.35,.2,20,.1,coat=.5)]*2,[(.015,.02,0)],lambda q:(q[0]+.30,-.16-q[1],q[2]-.40),.004); [s.cinta(suave([(.24+.12*k,-.10,-.52),(.18+.22*k,-.11,-.72),(.16+.26*k,-.12,-.90)],10),[(0,-1,0)]*10,.055,CARMIM,False) for k in (0,1)]
    return dict(giro=-14,rot=7,incl=6,folga=1.04)
def mapa(id):
    s=O(id,LATAO); pg='#ecd59c'; Z=lambda x:-.10*abs(((x+.9)/.45)%2-1)*1.7; f=lambda u,v:((u*2-1)*.90,Z((u*2-1)*.90),(v*2-1)*.64+.05*math.sin(u*3)); pele(f,61,14,mat(pg,0,.75,.35,10,.35,escuro=.22),esp=.022); s.tubo([f(i/80,0) for i in range(81)]+[f(1,1)]+[f(1-i/80,1) for i in range(81)],.018,'#a8783c','pano',fecha=True)
    em=lambda x,z,d=.02:(x,Z(x)-d,z); def_=lambda c,rx,rz,h:pele(lambda u,v:em(c[0]+rx*v*math.cos(2*pi*u)*(1+.14*math.sin(u*19)),c[1]+rz*v*math.sin(2*pi*u)*(1+.14*math.sin(u*19)),.018+.03*(1-v*v)),40,7,s.mat(h,'pano'),fecha=True)
    def_((-.60,.30),.22,.20,'#5f9a3c'); def_((.12,-.33),.28,.17,'#5f9a3c'); def_((.62,.34),.19,.17,'#c89048'); s.tubo([em(x,z) for x,z in suave([(-.86,-.12),(-.50,-.06),(-.22,.18),(.10,.12),(.34,.40),(.36,.62)],60)],.040,'#3a86d8','pano')
    [s.tubo([em(x+.02*i/4,z+dz*i/4) for i in range(5)],.026,CARMIM,'pano') for x,z,dz in ((-.70,-.44,.04),(-.50,-.40,.07),(-.30,-.28,.06),(-.08,-.10,.05),(.16,-.02,.0),(.40,-.06,-.05))]; [s.tubo([em(.62-.13*sg,-.12-.13,.03),em(.62+.13*sg,-.12+.13,.03)],.042,'#d8202a','pano') for sg in (-1,1)]
    # alfinete com cabeça, no X
    return dict(giro=-10,incl=18,folga=1.03)
def conversa(id):
    s=O(id,LATAO); n=60; P=[] # balão de fala de pergaminho, com aro de latão e três pontos
    for i in range(n):
        a=2*pi*i/n-pi/2+.42; x,z=.92*math.copysign(abs(math.cos(a))**.72,math.cos(a)),.62*math.copysign(abs(math.sin(a))**.72,math.sin(a))+.16; P.append((x,z))
    k=min(range(n),key=lambda i:abs(P[i][0]+.52)+(9 if P[i][1]>0 else 0)); m=min(range(n),key=lambda i:abs(P[i][0]+.12)+(9 if P[i][1]>0 else 0)); a,b=sorted((k,m)); P=P[:a+1]+[(-.66,-.92)]+P[b:]
    placa(P,[mat('#e8cf94',0,.7,.35,10,.3,escuro=.2),mat('#f7e8c0',0,.7,.3,10,.25,escuro=.12)],[(.07,.10,0),(.10,.15,1)],G,.05); s.tubo([(x,-.03,z) for x,z in P],.075,LATAO,'metal',fecha=True); [bola((x,-.19,.17),.135,s.mat(CARMIM,'gema')) for x in (-.44,0,.44)]; [s.tubo([(x+.165*math.cos(q),-.155,.17+.165*math.sin(q)) for q in [2*pi*i/26 for i in range(26)]],.026,LATAO,'metal',fecha=True) for x in (-.44,0,.44)]
    return dict(giro=-12,incl=4,folga=1.04)
def opcoes(id):
    s=O(id,LATAO); n=8; P=[]
    for i in range(n):
        a=2*pi*i/n; P+=[(r*math.cos(a+d*2*pi/n),r*math.sin(a+d*2*pi/n)) for r,d in ((.66,-.27),(.92,-.17),(.95,-.06),(.95,.06),(.92,.17),(.66,.27),(.655,.38))]
    placa(P,[s.mat(cla(ACO,.15),'metal'),s.mat('#94a2b4','metal'),s.mat('#7a889a','metal')],[(.045,.135,0),(.13,.150,1),(.02,.105,2)],G,.10)
    torno([(.30,-.17),(.42,-.17),(.445,-.14),(.42,-.11),(.30,-.11)],s.mat(LATAO,'metal'),n=60).matrix_world=Rx(-90,'X') if 0 else Rx(90,'X')@T_((0,0,.28)); torno([(.27,.10),(.40,.15),(.43,.19),(.38,.24),(.24,.23)],s.mat(LATAO,'metal'),n=60).matrix_world=Rx(90,'X'); torno([(0,.20),(.12,.20),(.24,.15),(.25,.0)],s.mat('#3a2418','madeira'),n=40).matrix_world=Rx(90,'X'); s.gema((0,-.24,0),.13); [s.ponto((.54*math.cos(q),-.125,.54*math.sin(q)),.055,LATAO) for q in [pi/8+i*pi/4 for i in range(8)]]
    return dict(giro=-22,incl=14,rot=10,folga=1.04)
def faccao(id):
    # o escudo partido: metade em brasa, metade em mar, com a rachadura no meio e duas lanças cruzadas atrás
    s=O(id,LATAO); racha=[(.0,.86),(.10,.60),(-.07,.36),(.09,.10),(-.08,-.18),(.07,-.46),(-.02,-.70),(0,-.98)]; lado=suave([(.42,.80),(.74,.74),(.76,.30),(.70,-.16),(.46,-.60),(.12,-.94)],26)
    lanca=lambda:(torno([(0,-1.05),(.05,-1.04),(.05,.80),(0,.80)],s.mat('#7a4a28','madeira')),s.ponta((0,0,.76),(0,0,1),.42,.13,ACO,.0,None,'metal') if 0 else None,placa([(0,1.22),(.13,.90),(.07,.78),(-.07,.78),(-.13,.90)],[s.mat(cla(ACO,.2),'metal'),s.mat(ACO,'metal')],[(.02,.05,0)],G,.006))
    [no(lanca,T_((0,.22,-.02))@Rx(sg*38,'Y')) for sg in (1,-1)]
    for sg,h,k in ((-1,'#c4281c','#e8573a'),(1,'#1f6fa8','#49a6dc')):
        d=.055; P=[(x+sg*d,z) for x,z in racha]+[(sg*x+sg*d*.4,z) for x,z in reversed([tuple(q)[:2] for q in lado])]; P=P[::-1] if sg>0 else P
        placa(P,[s.mat(h,'metal'),s.mat(k,'metal')],[(.05,.10,0),(.10,.17,1)],G,.02); s.tubo([(x,-.05,z) for x,z in P],.058,LATAO,'metal',fecha=True)
    o=lambda P,h,y=-.20:placa(P,[s.mat(cla(h,.3),'metal')]*2,[(.02,.03,0)],lambda q:(q[0],y-q[1],q[2]),.004)
    chama=[(-.36,.44),(-.27,.24),(-.17,.12),(-.20,-.06),(-.36,-.16),(-.52,-.04),(-.52,.14),(-.44,.24)]; o(chama[::-1],'#ffc04a'); o([(x+.38,z+.10) for x,z in estrela(4,.27,.09)],'#f2f8ff')
    return dict(giro=-12,incl=6,folga=1.03)
def masmorras(id):
    # arco de pedra com o portal aceso dentro: aduelas separadas, pedra-chave de latão, dois degraus
    s=O(id,LATAO); PD='#9a93a0'; pe=lambda c,t,k=0:B(c,t,cla(PD,k),.045); s.t['w']=PD
    s.prims2([pe((sg*.62,0,-.62+i*.36),(.20 if i%2 else .185,.21,.165),(.0,.10,-.06)[i%3]) for sg in (-1,1) for i in range(3)]+[pe((0,-.04,-.90),(.98,.34,.10),.04),pe((0,-.16,-.80),(.80,.26,.07),.12)],'pedra',.03,2)
    n=9
    for i in range(n):
        if i==n//2: continue
        a=pi*(i+.5)/n; no(lambda:s.prims2([pe((0,0,0),(.125,.21,.185),(.06,-.05,.12)[i%3])],'pedra',.03,2),T_((.62*math.cos(a),0,.28+.62*math.sin(a)))@Rx(90-math.degrees(a),'Y'))
    no(lambda:s.prims2([B((0,0,0),(.15,.27,.23),LATAO,.05)],'metal',.03,2),T_((0,-.02,.94))); s.gema((0,-.31,.94),.095)
    P=[(-.45,-.74),(.45,-.74)]+[(.45*math.cos(pi*i/24),.28+.45*math.sin(pi*i/24)) for i in range(25)]; placa(P,[s.mat('#1a6f9a','luz')]*2,[(.01,.02,0)],lambda q:(q[0],.06-q[1],q[2]),.004)
    for k,h,r in ((0,'#49c8f0',.050),(pi,'#8ee8ff',.042),(pi/2,'#2f9fd0',.046),(3*pi/2,'#d8fbff',.030)): s.tubo([((.06+.30*t)*math.cos(k+t*5.4)*.98,-.01,-.10+(.08+.52*t)*math.sin(k+t*5.4)) for t in [i/34 for i in range(35)]],r,h,'luz')
    s.ponto((0,-.04,-.10),.11,'#f0ffff')
    return dict(giro=-20,incl=8,folga=1.03)
def forca(id):
    s=armaduras.Arm('hands-ferro'); s.b='#8e1f27'; s.c=LATAO; s.t['g']=s.t['r2']=LATAO; s.t['brilho'][LATAO]=1; return armaduras.mao(s)
def destreza(id):
    s=armaduras.Arm('feet-couro10' if 'feet-couro10' in DADOS else 'feet-batedor-couro'); s.a='#a86a34'; s.b='#3f7a4e'; s.c=LATAO; s.t['g']=s.t['r2']=LATAO; s.t['brilho'][LATAO]=1; return armaduras.pe(s)
def vit(id):
    s=O(id,LATAO,'#ffb0a0'); h=[(16*math.sin(t)**3/17,(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))/17) for t in [2*pi*i/72 for i in range(72)]]; m=mat('#d8182a',0,.12,.2,3,.05,coat=1,brilho=('#d8182a',.22))
    pele(lambda u,v:(lambda p,k:(p[0]*k,-.46*math.sqrt(max(0,1-k*k)),p[1]*k-.02*(1-k)))(h[round(u*71)%72],math.sin(v*pi/2)),72,22,m,fecha=True); s.tubo([(x*1.02,0,z*1.02) for x,z in h],.075,LATAO,'metal',fecha=True); s.tubo(suave([(-.62,-.30,.28),(-.60,-.33,.46),(-.42,-.36,.58)],12),.045,'#ffd8d0','osso',R=lambda u:math.sin(pi*(.12+.76*u))); s.ponto((0,-.02,-1.03),.09,LATAO); return dict(giro=-12,folga=1.05)
def intel(id):
    s=O(id,LATAO,'#4ac0ff'); w='#2f3f94'; c=s.mat(w,'pano')
    s.prims2([B((0,-.17,0),(.66,.045,.86),w,.03),B((0,.17,0),(.66,.045,.86),w,.03),B((-.64,0,0),(.06,.20,.86),esc(w,.15),.05)],'pano',.022,2); s.prims2([B((.02,0,0),(.60,.125,.80),'#f0e2bc',.01)],'osso',.022,2); [s.tubo([(.625,-.12+.04*i,-.79),(.625,-.12+.04*i,.79)],.007,'#b8a070','osso') for i in range(7)]
    for sx in (-1,1):
        for sz in (-1,1): placa([(sx*.70,sz*.90),(sx*.36,sz*.90),(sx*.44,sz*.74),(sx*.55,sz*.60),(sx*.70,sz*.50)][::1 if sx*sz>0 else -1],[s.mat(LATAO,'metal')]*2,[(.02,.03,0)],lambda q:(q[0],-.215-q[1],q[2]),.004)
    s.tubo(circulo(.30,50,-.225),.032,LATAO,'metal',fecha=True); placa(estrela(8,.27,.12),[s.mat(cla(LATAO,.3),'metal')]*2,[(.02,.03,0)],lambda q:(q[0],-.22-q[1],q[2]),.004); s.gema((0,-.27,0),.115); [s.cinta([(-.705,-.21+.42*i/8,z) for i in range(9)],[(-1,0,0)]*9,.05,LATAO,False,'metal') for z in (-.5,0,.5)]; s.prims2([B((.62,-.05,.0),(.07,.19,.09),LATAO,.02)],'metal',.014,2)
    return dict(giro=26,incl=8,rot=-8,folga=1.04)
# as três posturas do Guerreiro. Cada uma tem silhueta e cor próprias: a espada no meio do corte, o escudo de frente, a adaga e a gota
def p_ofensiva(id):
    s=armas.Peca('ferro'); s.foco=[]; q=O(id,LATAO)
    # o rastro do corte: três luas em brasa, uma dentro da outra
    def lua(R,r,dx,a0,a1,h,y,e):
        f=[(R*math.cos(math.radians(a0+(a1-a0)*i/40)),R*math.sin(math.radians(a0+(a1-a0)*i/40))) for i in range(41)]; d=[(dx+r*math.cos(math.radians(a1-(a1-a0)*i/40)),dx*.35+r*math.sin(math.radians(a1-(a1-a0)*i/40))) for i in range(1,40)]
        placa(f+d,[q.mat(h,'pano'),q.mat(cla(h,.22),'pano')],[(.03,.05,0)],lambda p:(p[0],y-p[1],p[2]),.01)
    lua(1.06,.84,-.20,-74,164,'#c4201a',.30,.05); lua(.97,.83,-.13,-58,148,'#f2701c',.22,.05); lua(.89,.82,-.065,-36,126,'#ffcf5a',.15,.05)
    grupo(novos(lambda:armas.espadao(s,'sw')),T_((-.02,-.12,-.04))@Rx(42,'Y')@Matrix.Diagonal((2.9,2.4,2.45,1))@T_((0,0,-.36))); return dict(giro=-6,incl=4,folga=1.02)
def p_defensiva(id):
    s=O(id,LATAO); az='#2c6cc0'; lado=suave([(0,.92),(.36,.84),(.74,.86),(.80,.40),(.70,-.14),(.44,-.62),(0,-1.0)],30); P=[(x,z) for x,z in [tuple(p)[:2] for p in lado]]; P=P+[(-x,z) for x,z in reversed(P[1:-1])]
    placa(P[::-1],[s.mat(az,'metal'),s.mat(cla(az,.14),'metal')],[(.05,.12,0),(.16,.20,1),(.40,.26,1)],G,.02); s.tubo([(x,-.06,z) for x,z in P],.085,ACO,'metal',fecha=True); s.tubo([(x*.80,-.185,z*.80-.01) for x,z in P],.022,LATAO,'metal',fecha=True)
    # nervura em cruz e o umbo de latão no meio
    s.cinta(suave([(0,-.15,.86),(0,-.29,.42),(0,-.32,.0),(0,-.28,-.46),(0,-.15,-.92)],24),[(0,-1,0)]*24,.15,ACO,True,'metal'); s.cinta(suave([(-.74,-.13,.24),(-.38,-.27,.22),(0,-.32,.21),(.38,-.27,.22),(.74,-.13,.24)],24),[(0,-1,0)]*24,.15,ACO,True,'metal')
    torno([(0,.24),(.11,.225),(.20,.16),(.255,.07),(.29,.03),(.30,0)],s.mat(LATAO,'metal'),n=44).matrix_world=T_((0,-.32,.21))@Rx(90,'X'); [s.ponto((x,-.15,z),.052,LATAO) for x,z in ((-.62,.66),(.62,.66),(-.58,-.20),(.58,-.20),(0,-.80))]
    return dict(giro=-16,incl=5,folga=1.03)
def p_oportunista(id):
    s=armas.Peca('ferro'); s.foco=[]; q=O(id,LATAO,'#ff9aa0'); grupo(novos(lambda:armas.adaga(s)),T_((-.06,-.30,-.08))@Rx(-138,'Y')@Matrix.Diagonal((4.7,3.3,4.2,1))@T_((0,0,-.25)))
    m=mat('#d01226',0,.10,.2,3,.05,coat=1,brilho=('#e0182c',.26))
    def gota(c,k):
        f=lambda u,v:(lambda t,a:(c[0]+k*.40*math.sin(t)*(math.sin(t/2)**1.5)*math.cos(a),c[1]+k*.34*math.sin(t)*(math.sin(t/2)**1.5)*math.sin(a),c[2]+k*(.62*math.cos(t)+.0)))(pi*v,2*pi*u); pele(f,48,34,m,fecha=True); bola((c[0]-.14*k,c[1]-.27*k,c[2]-.22*k),.055*k,mat('#ffffff',0,.1,0,brilho=('#ffffff',.8)))
    gota((.02,.62,-.10),1.62); return dict(giro=-8,incl=4,folga=1.03)
def fantasias(id):
    # gorro de Natal: a ponta caída pro lado, a barra de pelo e o pompom
    s=O(id,LATAO); P=suave([(0,0,-.42),(0,0,-.10),(.03,0,.24),(.16,0,.52),(.42,0,.60),(.66,0,.36),(.76,0,.02)],44)
    s.tubo(P,.60,CARMIM,'pano',R=lambda u:max(.16,1-.98*u**.86+.03*math.sin(u*17)))
    for i in range(20):
        a=2*pi*i/20; bola((.62*math.cos(a),.56*math.sin(a),-.46+.025*(i%2)),.165,mat('#f6f1e8',0,.85,.5,26,.5))
    for i in range(16):
        a=i*2.4; z=1-2*(i+.5)/16; r=math.sqrt(1-z*z); bola((.78+.085*r*math.cos(a),.085*r*math.sin(a)-.02,-.14+.085*z),.135,mat('#fbf7f0',0,.85,.5,26,.5))
    return dict(giro=12,incl=8,folga=1.04)
def arena(id):
    # escudo vermelho de borda dourada, a espada de pé na frente e os louros em volta
    s=O(id,LATAO); R=.66; placa([(x,z) for x,y,z in circulo(R)],[s.mat(CARMIM,'metal'),s.mat(cla(CARMIM,.12),'metal')],[(.05,.02,0),(.20,.12,1),(.44,.18,1)],G,.02); s.tubo(circulo(R,48,-.03),.075,LATAO,'metal',fecha=True)
    for k in (-1,1):
        for i in range(9):
            a=math.radians(-78+i*20); cx,cz=k*math.cos(a)*.93,math.sin(a)*.93; t=suave([(0,0),(.085,.10),(.10,.22),(0,.40)],14); P=[tuple(q)[:2] for q in t]; P=P+[(-x,z) for x,z in reversed(P[1:-1])]
            for e in (-1,1): grupo(novos(lambda:placa(P[::-1],[s.mat('#d8a83a' if e>0 else '#b9851f','metal'),s.mat('#f2cf6a','metal')],[(.02,.03,0),(.06,.05,1)],G,.0)),T_((cx,-.10-.03*e,cz))@Rx(-(math.degrees(a)*k+(0 if k>0 else 180))+90-90*0-k*(22+e*26)+ (0 if k>0 else 0),'Y'))
        s.tubo([(k*math.cos(math.radians(-88+j*9))*.93,-.06,math.sin(math.radians(-88+j*9))*.93) for j in range(20)],.026,'#a8761c','metal')
    q=armas.Peca('ferro'); grupo(novos(lambda:armas.espadao(q,'sw')),T_((0,-.34,-.16))@Matrix.Diagonal((2.5,2.2,2.25,1))@T_((0,0,-.34))); return dict(giro=-8,incl=5,folga=1.03)
ICONES=dict(fantasias=fantasias,arena=arena,personagem=personagem,batalha=batalha,mochila=mochila,oficios=oficios,montarias=montarias,social=social,faccao=faccao,missoes=missoes,mapa=mapa,conversa=conversa,masmorras=masmorras,opcoes=opcoes,vit=vit,des=destreza,int=intel); ICONES['for']=forca; ICONES.update({'postura-ofensiva':p_ofensiva,'postura-defensiva':p_defensiva,'postura-oportunista':p_oportunista})
if __name__=='__main__':
    for id in _av2[2].split(',') if (_av2:=sys.argv) else []:
        t0=time.time(); novo()
        try: r=ICONES[id](id); foto(id,**r); print(id,round(time.time()-t0,1),'s',flush=True)
        except Exception as e: import traceback; print('ERRO',id,traceback.format_exc()[-600:],flush=True)
