# python servicos.py pecas.json id,id... : quem faz o quê na cidade, no mapa e nas listas (src/ui/sinais.tsx). Aparecem com 26 a 34 pixels:
# um objeto só, gordo, com silhueta que se reconhece de longe. Mesma luz e mesma tinta do menu (menu.py). Depois: monta.py pasta menu
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from menu import *
def sv_pedra(id): # a Pedra de Retorno: um dente de pedra de pé, com runas acesas
    s=O(id,LATAO); PD='#8d95a0'; P=contorno_f([(-.46,-.80),(-.44,.10),(-.34,.66),(-.05,1.02),(.24,.78),(.42,.20),(.48,-.80)]); m=mpedra(s,PD); placa(P,[m,m,mpedra(s,cla(PD,.12))],[(.08,.22,0),(.07,.27,0),(.05,.29,1)],lambda p:(p[0],-p[1],p[2]),.10)
    h='#38f0d8'; L=lambda Q,r=.062:aceso(s,Q,r,h,-.33); L([(0,.70),(0,-.42)]); L([(-.22,.34),(0,.62),(.22,.34)]); L([(-.22,-.02),(0,.22),(.22,-.02)]); s.tubo(circulo(.13,24,-.33,0,-.40),.05,h,'luz',fecha=True)
    s.prims2([B((0,0,-.90),(.74,.44,.13),cla(PD,-.02) if 0 else PD,.05),B((0,-.02,-.72),(.60,.36,.10),cla(PD,.08),.05)],'pedra',.03,2); return dict(giro=-14,incl=7,folga=1.03)
def sv_leilao(id): # o martelo do leiloeiro em cima da base
    s=O(id,LATAO); w='#8a4a26'
    def mar():
        s.prims2([C((0,0,-1.10),(0,0,.30),.095,.085,cla(w,.10))],'madeira',.016,2); s.ponto((0,0,-1.14),.15,LATAO)
        torno([(0,-.62),(.25,-.62),(.30,-.57),(.30,-.40),(.24,-.34),(.24,.34),(.30,.40),(.30,.57),(.25,.62),(0,.62)],s.mat(w,'madeira'),n=44).matrix_world=T_((0,0,.42))@Rx(90,'Y')
        for x in (-.37,.37): torno([(.24,-.055),(.325,-.045),(.325,.045),(.24,.055)],s.mat(LATAO,'metal'),n=44).matrix_world=T_((x,0,.42))@Rx(90,'Y')
    no(mar,T_((.16,-.08,.20))@Rx(-48,'Y')@Matrix.Diagonal((1.12,1.12,1.12,1))); torno([(0,-.16),(.60,-.16),(.64,-.10),(.60,-.02),(.50,.04),(.46,.10),(0,.10)],s.mat(cla(w,.05),'madeira'),(-.28,0,-.76),n=50); s.tubo(circulo(.585,50,0,0,0),.01,LATAO) if 0 else None
    s.tubo([(-.28+.60*math.cos(2*pi*i/50),.60*math.sin(2*pi*i/50),-.79) for i in range(50)],.045,LATAO,'metal',fecha=True); return dict(giro=-10,incl=14,folga=1.03)
def sv_forja(id): # a bigorna, com a peça em brasa em cima
    s=O(id,LATAO); f='#8895a6'; P=[(-1.10,.36),(-.62,.14),(-.34,.08),(-.24,-.16),(-.30,-.36),(-.56,-.48),(-.56,-.72),(.60,-.72),(.60,-.48),(.36,-.36),(.28,-.16),(.40,.06),(.78,.10),(.78,.44),(-.56,.44)]
    placa(P,[s.mat(f,'metal'),s.mat(cla(f,.22),'metal')],[(.05,.26,0),(.03,.30,0),(.02,.31,1)],G,.05); s.prims2([B((.10,0,.44),(.66,.30,.055),cla(f,.30),.03)],'metal',.016,2)
    s.prims2([B((.10,-.02,.60),(.60,.13,.085),'#ff7a1c',.04)],'luz',.016,2); s.prims2([B((0,.02,-.86),(.72,.44,.15),'#6e4526',.05)],'madeira',.02,2); [s.ponto((x,-.43,-.86),.055,LATAO) for x in (-.5,.5)]
    for x,z,h in ((-.30,.98,.055),(.12,1.10,.07),(.48,.92,.05),(-.02,.84,.04)): bola((x,-.06,z),h,s.mat('#ffb63a','luz'))
    return dict(giro=-14,incl=8,folga=1.03)
def sv_pocao(id):
    s=O(id,LATAO); return {**frasco(s,'#e8222c',1),'folga':1.02}
def sv_joia(id): # anel grosso com a pedra enorme
    s=O(id,LATAO,'#ff3f9c'); R=.60; s.tubo(circulo(R,80,0,0,-.30),.155,LATAO,'metal',fecha=True); s.tubo(circulo(R+.04,80,-.15,0,-.30),.035,cla(LATAO,.25),'metal',fecha=True)
    torno([(.12,-.24),(.32,-.10),(.40,.04),(.36,.08),(.2,.02)],s.mat(LATAO,'metal'),(0,0,.36)); no(lambda:lapidada(s,(0,0,0),.50,'#ff3f9c',(0,-.75,.75)),T_((0,-.06,.66)))
    for a in range(6): q=a*pi/3+.3; s.ponta((.32*math.cos(q),.32*math.sin(q)-.04,.36),(.32*math.cos(q),.32*math.sin(q),1),.42,.062,LATAO,-.0,papel='metal')
    return dict(giro=-14,incl=8,folga=1.02)
def sv_arma(id): # espada larga por cima do escudo redondo
    q=O(id,LATAO); az='#a5242c'; torno([(0,.20),(.30,.17),(.62,.07),(.80,-.02),(.80,-.08)],q.mat(az,'madeira'),n=60).matrix_world=T_((.0,.20,.0))@Rx(90,'X'); q.tubo(circulo(.80,64,.18),.095,ACO,'metal',fecha=True); [q.ponto((.80*math.cos(a),.09,.80*math.sin(a)),.05,LATAO) for a in [pi/8+i*pi/4 for i in range(8)]]
    s=armas.Peca('ferro'); s.foco=[]; grupo(novos(lambda:armas.espadao(s,'sw')),T_((-.02,-.16,-.02))@Rx(42,'Y')@Matrix.Diagonal((3.1,2.6,2.5,1))@T_((0,0,-.36))); return dict(giro=-6,incl=4,folga=1.02)
def sv_loja(id): # a bolsa de moedas, cheia, com ouro na boca
    s=O(id,LATAO); w='#a9763c'; pr=suave([(.0,-.80),(.46,-.78),(.82,-.50),(.86,-.10),(.66,.28),(.36,.50),(.25,.58),(.30,.70),(.46,.86)],64); N=len(pr)-1
    pele(lambda u,v:(lambda r,z:((r+.030*math.sin(u*2*pi*9)*max(0,(z+.1))*1.5)*math.cos(2*pi*u),(r+.03*math.sin(u*2*pi*9)*max(0,(z+.1))*1.5)*.86*math.sin(2*pi*u),z))(*pr[round(v*N)]),108,len(pr),s.mat(w,'pano'),fecha=True,esp=.03,sub=1)
    [s.tubo([(.315*math.cos(2*pi*i/40),.28*math.sin(2*pi*i/40),z) for i in range(40)],.05,'#b3202a','pano',fecha=True) for z in (.55,.62)]
    moeda=lambda c,a,b,r=.25:no(lambda:(torno([(0,.05),(r*.78,.05),(r*.84,.07),(r,.06),(r,-.05),(0,-.05)],s.mat('#ffc93c','metal'),n=36)),T_(c)@Rx(a,'X')@Rx(b,'Y'))
    moeda((0,-.80,-.12),90,0,.34); placa(estrela(5,.17,.075,0,-.12),[s.mat('#fff0a8','metal')]*2,[(.02,.03,0)],lambda q:(q[0],-.85-q[1],q[2]),.004)
    [moeda(c,a,b,.22) for c,a,b in (((-.14,-.10,.92),62,18),((.16,-.04,.94),70,-24),((.0,.10,1.0),80,4))]; [moeda(c,a,b,.24) for c,a,b in (((.74,-.52,-.74),14,-8),((.50,-.76,-.80),4,6))]; return dict(giro=-6,incl=8,folga=1.02)
def sv_bau(id): # o baú do armazém: tampa curva, cinta de ferro e fecho de latão
    s=O(id,LATAO); w='#9a5e2c'; f='#93a0b0'; L=.92; Pf=.52; tam=lambda x0,x1,e,m:pele(lambda u,v:(x0+(x1-x0)*u,-(Pf+e)*math.cos(pi*v),.10+(.56+e)*math.sin(pi*v)),12,30,m,esp=.05)
    s.prims2([B((0,0,-.62+.235*i),(L,Pf,.108),cla(w,(.0,.07,.02)[i]),.03) for i in range(3)],'madeira',.02,2); tam(-L,L,0,s.mat(cla(w,.06),'madeira'))
    for sg in (-1,1): placa([(-Pf,.08)]+[(-Pf*math.cos(pi*i/20),.10+.56*math.sin(pi*i/20)) for i in range(21)]+[(Pf,.08)],[s.mat(w,'madeira')]*2,[(.01,.03,0)],lambda q,sg=sg:(sg*(L-.02)+q[1]*sg,q[0],q[2]),.01)
    for x in (-.62,.62): tam(x-.12,x+.12,.05,s.mat(f,'metal')); s.prims2([B((x,-Pf-.03,-.36),(.12,.04,.40),f,.02)],'metal',.014,2); [s.ponto((x,-Pf-.09,z),.045,LATAO) for z in (-.62,-.12)]
    s.prims2([B((0,-Pf-.02,.08),(L+.03,.05,.065),f,.02),B((0,-Pf-.02,-.74),(L+.03,.05,.055),f,.02)],'metal',.014,2); s.prims2([B((0,-Pf-.09,.0),(.20,.06,.23),LATAO,.05)],'metal',.014,2); s.ponto((0,-Pf-.16,.05),.062,'#1a0f0a','pano'); s.prims2([B((0,-Pf-.15,-.07),(.028,.02,.09),'#1a0f0a',.01)],'pano',.01,1)
    return dict(giro=-22,incl=16,folga=1.02)
def sv_runa(id): # a laje do gravador: pedra escura e um sinal só, aceso em roxo
    s=O(id,LATAO); PD='#6b6488'; P=contorno_f([(-.60,.74),(-.2,.86),(.26,.84),(.62,.70),(.66,.1),(.60,-.64),(.20,-.84),(-.28,-.86),(-.62,-.68),(-.67,.05)]); m=mpedra(s,PD); placa(P,[m,m,mpedra(s,esc(PD,.25))],[(.08,.19,0),(.06,.22,0),(.05,.17,1)],lambda p:(p[0],-p[1],p[2]),.06)
    h='#c86bff'; L=lambda Q:aceso(s,Q,.075,h,-.20); L([(-.16,-.54),(-.16,.56)]); L([(-.16,.54),(.28,.26)]); L([(-.16,.18),(.28,-.10)]); [s.ponto((x,-.22,z),.06,LATAO) for x,z in ((-.47,.60),(.50,.58),(.48,-.56),(-.48,-.56))]; return dict(giro=-14,incl=6,folga=1.03)
def sv_grifo(id): # a asa aberta do grifo: três fileiras de pena
    s=O(id,LATAO); H=('#c98a3a','#e6b45c','#f6e2b0')
    def pena(a,b,l,h,y):
        a,b=Vector((a[0],y,a[1])),Vector((b[0],y,b[1])); d=(b-a); q=Vector((-d.z,0,d.x)).normalized(); pele(lambda u,v:tuple(a+d*v+q*((u*2-1)*l*math.sin(pi*min(1,.16+v*.86))**.6)+Vector((0,-.05*(1-(u*2-1)**2),0))),9,22,s.mat(h,'pano'),esp=.03,sub=1); s.tubo([tuple(a+d*t+Vector((0,-.075,0))) for t in (0,.3,.6,.92)],.016,esc(h,.3),'osso')
    osso=suave([(-.86,-.34),(-.74,.20),(-.40,.60),(.10,.78),(.62,.80)],24); em=lambda t:osso[min(23,int(t*23))]
    for i in range(8): t=i/7; o=em(.22+.78*t); ang=math.radians(-96+74*t); L=.92+.42*math.sin(pi*(.25+.6*t)); pena(o,(o[0]+L*math.cos(ang),o[1]+L*math.sin(ang)),.125,H[0],.10-.012*i)
    for i in range(7): t=i/6; o=em(.14+.80*t); ang=math.radians(-98+70*t); pena(o,(o[0]+.74*math.cos(ang),o[1]+.74*math.sin(ang)),.12,H[1],-.02-.012*i)
    for i in range(7): t=i/6; o=em(.08+.82*t); ang=math.radians(-100+66*t); pena(o,(o[0]+.42*math.cos(ang),o[1]+.42*math.sin(ang)),.12,H[2],-.14-.012*i)
    s.tubo([(x,-.22,z) for x,z in osso],.115,H[2],'pano',R=lambda u:1.15-.55*u); s.ponto((-.86,-.24,-.36),.15,LATAO); return dict(incl=4,giro=-8,folga=1.03)
def sv_carroca(id): # a roda da carroça
    s=O(id,LATAO); w='#a8683a'; R=.80; torno([(R-.13,-.12),(R+.02,-.12),(R+.02,.12),(R-.13,.12),(R-.13,-.12)],s.mat(w,'madeira'),n=72).matrix_world=Rx(90,'X'); s.cinta([((R+.06)*math.cos(2*pi*i/72),0,(R+.06)*math.sin(2*pi*i/72)) for i in range(73)],[(math.cos(2*pi*i/72),0,math.sin(2*pi*i/72)) for i in range(73)],.16,'#93a0b0',False)
    s.prims2([C((.16*math.cos(a),0,.16*math.sin(a)),((R-.08)*math.cos(a),0,(R-.08)*math.sin(a)),.092,.075,cla(w,.10)) for a in [pi/8+i*pi/4 for i in range(8)]],'madeira',.016,2)
    torno([(0,.30),(.14,.30),(.20,.24),(.26,.14),(.28,-.14),(0,-.14)],s.mat(esc(w,.10),'madeira'),n=40).matrix_world=Rx(90,'X'); torno([(.215,.20),(.265,.17),(.275,.10),(.24,.08)],s.mat(LATAO,'metal'),n=40).matrix_world=Rx(90,'X'); s.ponto((0,-.31,0),.10,LATAO); [s.ponto((R*.95*math.cos(a),-.13,R*.95*math.sin(a)),.05,'#93a0b0') for a in [i*pi/4 for i in range(8)]]; return dict(giro=-20,incl=8,folga=1.03)
def sv_terreno(id): # o terreno próprio: casinha de telha vermelha, com a chaminé, a porta e dois pés de colheita na frente
    s=O(id); cal=mat('#f0e2bc',0,.7,.5,16,.4); md=s.mat('#7a4a28','madeira'); te='#c8402c'
    placa([(-.56,-.52),(.56,-.52),(.56,.10),(0,.62),(-.56,.10)],[cal,cal],[(.03,.44,0)],lambda p:(p[0],-p[1]+.0,p[2]),.004)
    for sg in (-1,1):
        for j in range(5):
            t=j/4; x,z=sg*(.74-.70*t),-.02+.66*t; [torno([(0,-.10),(.105,-.10),(.105,.10),(0,.10)],mat(te if (i+j)%3 else '#dc5a3c',0,.5,.5,14,.5,coat=.15),n=14).__setattr__('matrix_world',Matrix.Translation((x,-.50+.20*i,z+.06))@Matrix.Rotation(sg*.76,4,'Y')@Matrix.Rotation(pi/2,4,'X')@Matrix.Diagonal((1,.5,1,1))) for i in range(6)]
    s.prims2([B((.34,.10,.52),(.10,.10,.24),'#a8583a',.02),B((.34,.10,.78),(.13,.13,.04),'#d8ccb0',.02)],'pedra' if 0 else 'pano',.016,2)
    s.prims2([B((0,-.50,-.24),(.17,.03,.28),'#7a3a24',.03),B((0,-.48,.06),(.21,.03,.035),'#4e3020',.01),B((-.20,-.48,-.22),(.03,.03,.30),'#4e3020',.01),B((.20,-.48,-.22),(.03,.03,.30),'#4e3020',.01)],'madeira',.014,2); s.ponto((.10,-.56,-.24),.035,OURO_)
    aceso(s,[(.0,.20),(.0,.34)],.075,'#ffd05a',-.48)
    for x in (-.44,.44): [s.folha((x,-.60,-.50),(d,-.2,.9),(0,-1,.2),.36,'#6ab83c') for d in (-.8,-.25,.3,.85)]; bola((x,-.66,-.40),.10,mat('#f08a28',0,.4,.4,12,.3,coat=.5))
    return dict(giro=-20,incl=14,folga=1.05)
SERV={k.replace('_','-'):v for k,v in list(globals().items()) if k.startswith('sv_')}
if __name__=='__main__':
    for id in sys.argv[2].split(',') if len(sys.argv)>2 else SERV:
        t0=time.time(); novo()
        try: r=SERV[id](id); foto(id,**r); print(id,round(time.time()-t0,1),'s',flush=True)
        except Exception as e: import traceback; print('ERRO',id,traceback.format_exc()[-500:],flush=True)
