# python armaduras.py pecas.json id,id... : elmo, peito, ombreira, luva, calça e bota nos quatro materiais.
# Só a peça, vazia por dentro, nunca um corpo. a = cor do corpo da peça, b = segunda cor, c = metal do acabamento, g = pedra.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
_av=sys.argv; TJ=os.path.join(os.path.dirname(os.path.abspath(_av[1])),'temas.json'); sys.argv=[_av[0],TJ,'']
import armas; from armas import *
sys.argv=_av
import numpy as np
DADOS=json.load(open(_av[1])); OSSO='#e6d8b4'
rgb=lambda h:[int(h[i:i+2],16) for i in (1,3,5)]
def mix(a,b,k): p,q=rgb(a),rgb(b); return '#%02x%02x%02x'%tuple(int(max(0,min(255,round(x+(y-x)*k)))) for x,y in zip(p,q))
esc=lambda h,k:mix(h,'#0f0b1c',k); cla=lambda h,k:mix(h,'#fff3d6',k); V=Vector
class Arm(Peca):
    def __init__(s,id):
        d=DADOS[id]; s.n=id; s.d=d; s.a,s.b,s.c,s.g=d['a'],d['b'],d['c'],d['g']; s.v=d['v']; s.tr=d['t']; s.o=d['o'].split(); s.M={}; s.foco=[]; s.rnd=random.Random(zlib.crc32(id.encode()))
        s.t=dict(x=s.g,orbe=dict(core='-'),brilho={s.c:1},g=s.c,gd=s.b,w='-',r=s.b,r2=s.c,gasto='ferrugem' in s.o)
        s.tira=mix('#5a341c',s.b,.2); s.k0=mix(s.b,'#5a3a22',.5)
    def mat(s,h,papel=None):
        if papel=='pano' and (h,papel) not in s.M: # pano e couro foscos, sem brilho de plástico
            H,S,V_=hsv(h); m=mat(cor(H,min(1,S*1.18),max(.12,V_*.90)),0,.80,.45,60,.55,escuro=.12); m.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value=.16; s.M[(h,papel)]=m
        return s.M.get((h,papel)) or Peca.mat(s,h,papel)
    def tem(s,*q): return any(x in s.o for x in q)
    def sup(s,f,nu,nv,h,papel,esp=0,sub=1,fecha=False,mapa=None): return pele(f,nu,nv,h if not isinstance(h,str) else s.mat(h,papel),fecha=fecha,esp=esp,sub=sub)
    def tubo(s,P,r,h,papel=None,**k): return s.fio(P,r,h,papel,lambda p:p,**k)
    def ponto(s,c,r,h=None,papel='metal'): return bola(c,r,s.mat(h or cla(s.c,.1),papel))
    # pedra engastada, virada pra direção n
    def gema(s,c,r,n=(0,-1,0)):
        c=V(c); n=V(n).normalized(); M=n.to_track_quat('Z','Y').to_matrix().to_4x4()
        L=[torno([(0,-r*.3),(r*1.45,-r*.3),(r*1.55,0),(r*1.42,r*.28),(r*1.08,r*.36),(r*.95,r*.1)],s.mat(s.c,'metal')),torno([(r*1.02*math.cos(i*pi/16),r*.75*math.sin(i*pi/16)+r*.12) for i in range(9)],s.mat(s.g,'gema'))]
        L+=[bola((r*1.32*math.cos(a),r*1.32*math.sin(a),r*.25),r*.2,s.mat(s.c,'metal')) for a in [i*pi/3 for i in range(6)]]
        for o in L: o.matrix_world=Matrix.Translation(c)@M
    def botao(s,c,r,n=(0,-1,0)):
        c=V(c); M=V(n).normalized().to_track_quat('Z','Y').to_matrix().to_4x4()
        for o in [torno([(0,r*.5),(r*.35,r*.48),(r*.55,r*.3),(r*.62,r*.18),(r*.9,r*.22),(r*1.05,r*.05),(r*1.05,-r*.3)],s.mat(s.c,'metal'))]: o.matrix_world=Matrix.Translation(c)@M
    def joia(s,c,r,n=(0,-1,0)): s.gema(c,r,n) if s.tem('gema','coroa') else s.botao(c,r*.95,n)
    def fivela(s,c,w,h,n=(0,-1,0),giro=0):
        M=Matrix.Translation(V(c))@V(n).normalized().to_track_quat('Z','Y').to_matrix().to_4x4()@Matrix.Rotation(giro,4,'Z')
        P=[(-w,-h),(w,-h),(w,h),(-w,h)]; Q=[]
        for i in range(4):
            a,b=V(P[i]),V(P[(i+1)%4]); d=(b-a).normalized()*min(w,h)*.35; Q+=[a+d,b-d]
        for o in [fio([(p.x,p.y,0) for p in Q],min(w,h)*.24,s.mat(s.c,'metal'),fecha=True),fio([(0,-h,0.01),(0,h*.9,h*.18)],min(w,h)*.15,s.mat(s.c,'metal'))]: o.matrix_world=M
    # cinta: tira grossa seguindo pontos (com normal pra fora), costurada
    def cinta(s,P,N,w,h=None,costura=True,papel='pano',e=.022):
        n=len(P); P=[V(p) for p in P]; N=[V(q).normalized() for q in N]; T=[(P[min(i+1,n-1)]-P[max(i-1,0)]).normalized() for i in range(n)]; B=[T[i].cross(N[i]).normalized() for i in range(n)]
        prof=[(-1,-.2),(-1,.7),(-.82,1),(.82,1),(1,.7),(1,-.2)]
        def f(u,v): i=round(v*(n-1)); x,y=prof[round(u*5)]; return tuple(P[i]+B[i]*x*w+N[i]*y*e)
        pele(f,6,n,s.mat(h or s.tira,papel))
        if costura:
            for sg in (-1,1):
                for i in range(1,n-1,2): fio([P[i]+B[i]*sg*w*.68+N[i]*e*1.05-T[i]*.012,P[i]+B[i]*sg*w*.68+N[i]*e*1.25,P[i]+B[i]*sg*w*.68+N[i]*e*1.05+T[i]*.012],.0045,s.mat('#dcc898','osso'))
    def costura(s,P,r=.0055,h='#e2cfa0'):
        for i in range(0,len(P)-2,3): fio([P[i],V(P[i+1]),P[i+2]],r,s.mat(h,'osso'))
    # pelo: fio por fio, da raiz escura pra ponta clara. pts=[(ponto,normal)]
    def pelo(s,pts,L,h,n=26,cai=(0,0,-1),forca=.9,esp=.012,abre=.35):
        r=np.random.default_rng(zlib.crc32((s.n+str(len(pts))+str(L)).encode())); VV=[];FF=[];CC=[]; c0=np.array(lin(esc(h,.72))[:3]); c1=np.array(lin(h)[:3]); c2=np.array(lin(cla(h,.5))[:3]); cai=np.array(cai,float); b=0
        for p,nn in pts:
            p=np.array(p,float); nn=np.array(nn,float); nn/=max(1e-6,np.linalg.norm(nn))
            for _ in range(n):
                q=p+r.normal(0,1,3)*L*.17; d=nn+r.normal(0,abre,3)+cai*.25; d/=np.linalg.norm(d); l=L*r.uniform(.7,1.25); w=esp*r.uniform(.7,1.4); m=r.random(); k=5; lado=np.cross(d,cai+r.normal(0,.3,3)); lado/=max(1e-6,np.linalg.norm(lado)); x=q.copy(); dd=d.copy()
                for j in range(k):
                    t=j/(k-1); a=w*(1-t)**.75+.0006; up=np.cross(lado,dd); up/=max(1e-6,np.linalg.norm(up))
                    VV+=[tuple(x+lado*a),tuple(x+up*a*.8),tuple(x-lado*a)]; c=c0+(c1-c0)*min(1,t*1.7)*(.7+.5*m)+(c2-c1)*max(0,t-.35)*(1.1*m); CC+=[(*c,1)]*3
                    if j: o=b+(j-1)*3; FF+=[(o,o+1,o+4,o+3),(o+1,o+2,o+5,o+4),(o+2,o,o+3,o+5)]
                    dd=dd+cai*forca*t*.9+r.normal(0,.05,3); dd/=np.linalg.norm(dd); x=x+dd*l/(k-1)
                b+=k*3
        me=bpy.data.meshes.new('pelo'); me.from_pydata(VV,[],FF); a=me.color_attributes.new('cor','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.clip(np.array(CC),0,1).ravel().astype('f'))
        if 'pelo' not in s.M:
            m=bpy.data.materials.new('pelo'); m.use_nodes=True; N=m.node_tree; q=N.nodes.new('ShaderNodeVertexColor'); q.layer_name='cor'; B=N.nodes['Principled BSDF']; N.links.new(q.outputs[0],B.inputs['Base Color']); B.inputs['Roughness'].default_value=.55; B.inputs['Specular IOR Level'].default_value=.35; s.M['pelo']=m
        return poe(me,s.M['pelo'])
    def ponta(s,p,d,L,r,h=OSSO,curva=0,lado=(0,0,1),papel='osso'):
        p=V(p); d=V(d).normalized(); l=V(lado); P=[p+d*L*u+l*curva*L*u*u for u in [i/16 for i in range(17)]]; o=fio(P,r,s.mat(h,papel),R=lambda u:max(.03,(1-u)**.8))
        if papel=='osso': fio([p-d*r*.3,p+d*r*.5],r*1.18,s.mat(s.c,'metal'))
        return o
    # pena de verdade: raque e barbas, com talhos na beira
    def pena(s,p,d,n,L,w,h,curva=.25,papel='pano',cai=(0,0,-1)):
        p=V(p); d=V(d).normalized(); n=V(n).normalized(); b=d.cross(n).normalized(); n=b.cross(d).normalized(); cai=V(cai); N=30; ce=[p+d*L*u+cai*curva*L*u*u+n*.10*L*math.sin(u*pi) for u in [i/(N-1) for i in range(N)]]
        W=lambda u:w*(.25+.75*min(1,u*4))*math.sqrt(max(0,1-u**3.2)) if u>.12 else 0
        def f(u,v): i=round(v*(N-1)); x=u*2-1; q=W(v)*(1-(.18 if (i*7)%11 in(3,4) and abs(x)>.9 else 0)); j=min(N-1,i+int(abs(x)*2.4)); return tuple(ce[j]+b*x*q+n*(.16*q*(1-x*x)))
        pele(f,9,N,s.mat(h,papel),esp=.004); fio(ce[:-2],.0085*(L/.6),s.mat(cla(h,.45),papel if papel=='metal' else 'osso'),R=lambda u:1.2-.95*u)
        for i in range(5,N-4,2):
            for sg in (-1,1): u=i/(N-1); fio([ce[i]+n*.004,ce[min(N-1,i+3)]+b*sg*W(u)*.9+n*.012],.0022*(L/.6),s.mat(esc(h,.35),papel))
    def folha(s,p,d,n,L,h='#7fae52'):
        p=V(p); d=V(d).normalized(); n=V(n).normalized(); b=d.cross(n).normalized(); f=lambda u,v:tuple(p+d*L*v+b*(u*2-1)*L*.34*math.sin(pi*v**.75)*(1+.10*math.sin(v*34))+n*(L*.10*abs(u*2-1)**1.4+.10*L*math.sin(v*pi)))
        pele(f,11,26,s.mat(h,'pano'),esp=.006); fio([p+n*.004,p+d*L*.5+n*.105*L,p+d*L*.94+n*.03*L],L*.018,s.mat(cla(h,.35),'pano'))
    def asa(s,p,sg,k,n=(0,-1,0),h=None,ang=.2):
        h=h or cla(s.c,.25)
        for i in range(5): a=ang+1.18-i*.30; s.pena(V(p)+V((0,-.006*i,-.05*k*i)),(sg*math.cos(a),.12,math.sin(a)),n,k*(1.0-.12*i),k*.13,h,curva=-.10,papel='metal')
        s.botao(p,k*.12,n)
    def corrente(s,P,r=.03,h='#9aa2ac'):
        for i,p in enumerate(P):
            q=V(P[min(i+1,len(P)-1)])-V(P[max(0,i-1)]); q.normalize(); M=Matrix.Translation(V(p))@q.to_track_quat('X','Y').to_matrix().to_4x4()@Matrix.Rotation(pi/2*(i%2)*.85+.35,4,'X'); o=fio([(r*1.25*math.cos(a),r*.8*math.sin(a),0) for a in [j*pi/9 for j in range(18)]],r*.27,s.mat(h,'metal'),fecha=True); o.matrix_world=M
    def barba(s,Pf,u0,v0,k,sg=1,r=.012):  # arabesco sobre uma superfície Pf(u,v,altura)
        for i in range(1): s.tubo([Pf(u0+sg*k*(1-i/44)*math.cos(i*.27),v0+k*1.1*(1-i/44)*math.sin(i*.27),.012) for i in range(36)],r,s.c,'metal',R=lambda u:1.25-.7*u)
    def prims2(s,L,papel,vx=.012,liso=6): return s.prims(L,lambda p:p,vx=vx,liso=liso,papel=papel)
def E(c,r,h): return dict(kind='ell',c=list(c),r=list(r) if not isinstance(r,(int,float)) else [r]*3,color=h)
def C(a,b,ra,rb,h): return dict(kind='cone',a=list(a),b=list(b),ra=ra,rb=rb,color=h)
def B(c,h,cor_,rd=.02,rot=None): return dict(kind='box',c=list(c),h=list(h),round=rd,rot=rot,color=cor_)
def cat(P,x): # interpolação lisa de [(x,y)]
    if x<=P[0][0]: return P[0][1]
    for (a,p),(b,q) in zip(P,P[1:]):
        if x<=b: u=(x-a)/(b-a); u=u*u*(3-2*u); return p+(q-p)*u
    return P[-1][1]
GI=lambda s,a:(math.cos(a),math.sin(a))
# ================================================================ CABEÇA
def cabeca_placas(s):
    import shapely
    pr=[(0,.60),(.12,.56),(.30,.60),(.55,.645),(.72,.60),(.86,.46),(.95,.27),(1,.0)]; Rz=lambda z:cat(pr,z) if z<.72 else .60*math.sqrt(max(0,1-((z-.72)/.285)**2))
    def P(da,z,f=0): r=Rz(z)+f; a=da-pi/2; q=.10*max(0,1-abs(da)/.55)*max(0,1-abs(z-.38)/.42); return ((r)*math.cos(a),(r*1.12+q)*math.sin(a),z*1.42)
    base=lambda da:.0 if abs(da)>1.0 else -.06*(1-abs(da)/1.0)
    if s.v==1: ab=[]
    elif s.v==0: ab=[[(-.86,.55),(-.62,.475),(-.24,.46),(-.17,.40),(-.13,.2),(-.11,-.1),(.11,-.1),(.13,.2),(.17,.40),(.24,.46),(.62,.475),(.86,.55),(.66,.60),(.3,.61),(.085,.575),(0,.43),(-.085,.575),(-.3,.61),(-.66,.60)]]
    else: ab=[[(-.90,.63),(-.72,.505),(-.42,.44),(-.30,.33),(-.22,.12),(-.18,-.1),(.18,-.1),(.22,.12),(.30,.33),(.42,.44),(.72,.505),(.90,.63),(.55,.60),(.26,.575),(.09,.545),(0,.40),(-.09,.545),(-.26,.575),(-.55,.60)]]
    pol=[shapely.Polygon(q) for q in ab]; nu,nv=150,110; F=[];K=[];VV=[]
    for j in range(nv):
        for i in range(nu): da=(i/nu*2-1)*pi; t=j/(nv-1); z=base(da)+(1-base(da))*t; ins=any(q.contains(shapely.Point(da,z)) for q in pol); VV.append(P(da,z,-.10 if ins else 0)); 
    for j in range(nv-1):
        for i in range(nu):
            q=j*nu+i; w=j*nu+(i+1)%nu; F.append((q,w,w+nu,q+nu)); da=((i+.5)/nu*2-1)*pi; t=(j+.5)/(nv-1); z=base(da)+(1-base(da))*t; K.append(1 if any(p.contains(shapely.Point(da,z)) for p in pol) else 0)
    me=bpy.data.meshes.new('h'); me.from_pydata(VV,[],F); o=poe(me,s.mat(s.a,'metal')); me.materials.append(mat('#050406',0,.9,0)); [setattr(f,'material_index',k) for f,k in zip(me.polygons,K)]
    orla=lambda q,r,h,f=.012:s.tubo([P(da,z,f) for da,z in [tuple(shapely.LineString(q+[q[0]]).interpolate(i/140,normalized=True).coords[0]) for i in range(140)] if z>-.055],r,h,'metal')
    for q in ab: orla(q,.030,s.c if s.tr>1 else cla(s.a,.12))
    # testeira e quilha
    if s.tr: 
        s.tubo([P(da,.665+.03*math.cos(da),.012) for da in [(i/90*2-1)*pi for i in range(90)]],.034 if s.tr>1 else .026,s.c,'metal',fecha=True)
        if s.tr>1: s.tubo([P(da,.725+.03*math.cos(da),.010) for da in [(i/90*2-1)*pi for i in range(90)]],.014,s.c,'metal',fecha=True)
    s.tubo([P(0,.69+.30*i/20,.02) for i in range(20)]+[P(pi,1-.62*i/30,.02) for i in range(1,30)],.034,s.c if s.tr>2 else cla(s.a,.12),'metal')
    s.tubo([P((i/80*2-1)*pi,.02+base((i/80*2-1)*pi),.02) for i in range(80) if s.v==1 or abs((i/80*2-1)*pi)>(.2 if s.v==0 else .3)],.030,s.c if s.tr else esc(s.a,.2),'metal')
    for da in (-1.15,-.9,-.35,.35,.9,1.15): s.ponto(P(da,.60 if abs(da)>1 else .665+.03*math.cos(da),.035),.024)
    for sg in (-1,1):
        for z in (.12,.28): s.ponto(P(sg*.82,z,.01),.022)
    if s.v==1: # viseira de bico, com fendas e respiros
        vis=lambda da,z,f=0:P(da,z,.055+f+.20*max(0,1-abs(da)/1.25)**1.3*math.sin(pi*min(1,max(0,(z-.10)/.54)))**.8)
        o=pele(lambda u,v:vis((u*2-1)*1.28,.12+.50*v),70,40,s.mat(mix(s.a,s.c,.12),'metal'),esp=.03)
        s.tubo([vis((i/50*2-1)*1.28,.62,.0) for i in range(51)],.026,s.c,'metal'); s.tubo([vis((i/50*2-1)*1.28,.12,.0) for i in range(51)],.026,s.c,'metal'); s.tubo([vis(0,.12+.5*i/20,.004) for i in range(21)],.020,s.c if s.tr>1 else s.a,'metal')
        for sg in (-1,1):
            s.tubo([vis(sg*(.08+.80*i/20),.485+.03*math.sin(i/20*pi),.004) for i in range(21)],.030,'#050406','pano'); s.tubo([vis(sg*(.05+.86*i/20),.535+.03*math.sin(i/20*pi),.006) for i in range(21)],.012,s.c,'metal')
            for i in range(4):
                for k in range(2): s.tubo([vis(sg*(.20+i*.17),.23+.11*k,.002),vis(sg*(.20+i*.17),.28+.11*k,.002)],.019,'#050406','pano')
            s.botao(P(sg*1.36,.40,.075),.085,(sg*.98,-.2,0))
    elif s.tr>1:
        for sg in (-1,1): s.barba(P,sg*.86,.33,.17,sg,.013)
    if s.tem('gema'): s.gema(P(0,.70,.06),.085,(0,-1,.12))
    if s.tem('pluma'): s.pelo([(P(0 if u<.32 else pi,(.70+.30*u/.32) if u<.32 else 1-.42*(u-.32)/.68,.02),(0,-.9+2.2*u,1.25-.9*max(0,u-.4))) for u in [i/26 for i in range(27)]],.52,s.b,60,(0,.55,-.55),.55,.013,.14)
    if s.tem('chifre'):
        for sg in (-1,1): s.ponta(P(sg*1.45,.66,-.02),(sg,-.1,.10),.62,.115,OSSO,.75)
    if s.tem('asa'):
        for sg in (-1,1): s.asa(P(sg*1.40,.60,.07),sg,.62)
    if s.tem('coroa'):
        for i in range(-3,4): s.ponta(P(i*.36,.74,.01),(math.sin(i*.36)*.45,-math.cos(i*.36)*.3,1),.34-.035*abs(i),.05,s.c,0,papel='metal')
    if s.tem('espinho'):
        for i in range(-1,2): s.ponta(P(i*.62,.86,-.02),(math.sin(i*.62)*.9,-.35,1),.34,.062,cla(s.a,.2),papel='metal')
    if s.tem('dente'):
        for i in range(-3,4): s.ponta(P(i*.22,.635,.02),(0,-.25,-1),.15,.026)
    if s.tem('pena'): s.pena(P(1.2,.68,.05),(.55,.3,1),(.4,-1,0),.75,.11,s.b)
    if s.tem('folha'): s.folha(P(1.0,.66,.05),(.8,-.2,.8),(.3,-1,.2),.36), s.folha(P(1.0,.66,.05),(1,-.2,.1),(.3,-1,.2),.30,'#6f9a48')
    if s.tem('corrente'): s.corrente([P(-1.2+2.4*i/20,.30-.16*math.sin(pi*i/20)+.0,.10) for i in range(21)],.05)
    return dict(giro=-24,incl=7,folga=1.05)
def cabeca_couro(s):
    if s.v==2: # chapéu de aba larga
        a=s.mat(s.a,'pano'); aba=lambda u,v:((.42+.62*v)*math.cos(2*pi*u)*1.08,(.42+.62*v)*math.sin(2*pi*u),.17*v*v*abs(math.cos(2*pi*u))**1.5-.05*v+.02*math.sin(6*pi*u)*v)
        pele(aba,72,12,a,fecha=True,esp=.035,sub=1); s.tubo([aba(i/80,1) for i in range(80)],.024,esc(s.a,.25),'pano',fecha=True); s.costura([V(aba(i/120,.88))+V((0,0,.024)) for i in range(120)])
        def copa(u,v): r=.44*(1-.16*v)*(1 if v<.82 else math.sqrt(max(0,1-((v-.82)/.18)**2))); x,y=r*math.cos(2*pi*u),r*math.sin(2*pi*u); z=.70*v; k=max(0,v-.6)/.4; return (x*(1-.12*k),y,z-.15*k*math.exp(-(x/.12)**2)+.05*k*(y/.4))
        pele(copa,64,34,s.mat(mix(s.a,'#ffffff',.05),'pano'),fecha=True,sub=1); s.cinta([(.452*math.cos(q),.452*math.sin(q),.09) for q in [i*2*pi/60 for i in range(61)]],[(math.cos(q),math.sin(q),.05) for q in [i*2*pi/60 for i in range(61)]],.062,s.b)
        s.fivela((-.16,-.455,.09),.055,.062,(-.35,-1,0))
        if s.tem('pena'): s.pena((.30,-.36,.10),(.75,.15,.85),(.3,-1,.2),.95,.13,s.b,.18); s.pena((.30,-.36,.08),(1,.1,.45),(.3,-1,.2),.62,.10,cla(s.b,.35),.18)
        if s.tem('gema'): s.gema((.16,-.45,.10),.06,(.3,-1,0))
        if s.tem('espinho','dente'): [s.ponta((.46*math.cos(q),.46*math.sin(q),.16),(math.cos(q)*.6,math.sin(q)*.6,1),.13,.026) for q in [-2.5+i*.36 for i in range(6)]]
        return dict(incl=-16,giro=-14,rot=-6,folga=1.05) if 0 else dict(incl=20,giro=-14,rot=-5,folga=1.05)
    ow=lambda v:cat([(0,.55),(.22,.62),(.5,.80),(.75,.66),(.9,.30),(1,.0)],v); rr=lambda v:cat([(0,.92),(.10,.86),(.24,.60),(.42,.60),(.66,.62),(.84,.44),(.95,.20),(1,.03)],v)
    def P(u,v,f=0): # u: de uma beira da abertura até a outra, por trás
        w=ow(v) if v<1 else 0; a=-pi/2+w+u*(2*pi-2*w); r=rr(v)+f; k=.032*math.sin(9*a+v*3)*(1-v)*(1.3 if v<.25 else .5)+.018*math.sin(5*a-v*11); r+=k; return (r*math.cos(a),r*1.05*math.sin(a)+.16*max(0,v-.55)*2,v*1.45+(.10*max(0,v-.8)/.2))
    pele(P,110,80,s.mat(s.a,'pano'),esp=.05,sub=1); pele(lambda u,v:P(u,.08+v*.86,-.075),60,40,mat('#070509',0,.95,0)); pele(lambda u,v:((u*2-1)*(.44-.30*v*v),.10,.16+v*.95),4,4,mat('#050406',0,1,0))
    bx=[P(0,.10+.88*i/40,.01) for i in range(41)]+[P(1,.98-.88*i/40,.01) for i in range(41)]
    s.tubo(bx,.040 if s.tr>1 else .034,s.c if s.tr>1 else esc(s.a,.35),'metal' if s.tr>1 else 'pano'); s.costura([P(.045,.10+.85*i/60,.030) for i in range(60)]); s.costura([P(.955,.10+.85*i/60,.030) for i in range(60)])
    # pala de couro nos ombros
    m=mix(s.a,s.b,.42); o=pele(lambda u,v:P(.0+u,.02+.26*v,.055-.02*v),110,14,s.mat(m,'pano'),esp=.04,sub=1); s.tubo([P(i/100,.02,.065) for i in range(101)],.026,s.c if s.tr>1 else s.b,'metal' if s.tr>1 else 'pano'); s.costura([P(i/150,.245,.065) for i in range(150)])
    for u in (.06,.94): s.botao(P(u,.17,.075),.06,V(P(u,.17,1))-V(P(u,.17,0)))
    cx=(0,-.86,.20); s.gema(cx,.085) if s.tem('gema') else s.fivela(cx,.075,.07); s.cinta([V(P(.0,.17,.05)).lerp(V(P(1,.17,.05)),i/12)+V((0,-.10*math.sin(pi*i/12),0)) for i in range(13)],[(0,-1,0)]*13,.045)
    if s.tem('pena'): s.pena(P(.12,.62,.02),(.55,.35,.85),(.4,-1,.1),.72,.10,s.b)
    if s.tem('folha'): s.folha(P(.10,.70,.03),(.8,-.1,.7),(.2,-1,.2),.36), s.folha(P(.10,.70,.03),(1,-.1,-.05),(.2,-1,.2),.30,'#6f9a48'), s.folha(P(.10,.72,.03),(.2,-.1,1),(.2,-1,.2),.28,'#90ba62')
    if s.tem('espinho'): [s.ponta(P(u,.86-.0*abs(u-.5),.0),(V(P(u,.86,1))-V(P(u,.86,0)))+V((0,0,.8)),.30,.055) for u in (.10,.30,.70,.90)]
    if s.tem('chifre'): [s.ponta(P(u,.74,-.02),(sg,-.15,.25),.55,.085,OSSO,.7) for u,sg in ((.17,1),(.83,-1))]
    if s.tem('dente'): [s.ponta(V(P(0,.17,.05)).lerp(V(P(1,.17,.05)),i/6)+V((0,-.10*math.sin(pi*i/6)-.02,-.05)),(0,-.2,-1),.16,.026) for i in range(1,6)]
    if s.tem('corrente'): s.corrente([V(P(0,.13,.09)).lerp(V(P(1,.13,.09)),i/14)+V((0,-.13*math.sin(pi*i/14),-.10*math.sin(pi*i/14))) for i in range(15)],.05)
    if s.tem('asa','coroa'): [s.asa(P(u,.62,.05),sg,.42) for u,sg in ((.13,1),(.87,-1))]
    return dict(giro=-14,incl=8,folga=1.05)
def cabeca_pele(s):
    R=.60; P=lambda a,z,f=0:((R+f)*math.cos(a)*math.sqrt(max(0,1-z*z)),(R+f)*1.08*math.sin(a)*math.sqrt(max(0,1-z*z)),(R+f)*1.05*z); m=s.mat(mix(s.b,'#8a8f98',.6),'metal')
    pele(lambda u,v:P(u*2*pi,v*.998),80,40,m,fecha=True); pele(lambda u,v:(.56*(1-v)*math.cos(2*pi*u),.6*(1-v)*math.sin(2*pi*u),-.12),30,3,mat('#060407',0,1,0),fecha=True)
    # nervuras e testeira de metal
    for a in (-pi/2,0,pi/2,pi): s.tubo([P(a,i/20*.995,.012) for i in range(21)],.042,s.c,'metal')
    s.cinta([P(i*2*pi/70,.10,.012) for i in range(71)],[P(i*2*pi/70,0,0) for i in range(71)],.085,s.c,False,'metal',.03); 
    for i in range(14): s.ponto(P(i*pi/7+.2,.10,.05),.026,esc(s.c,.3))
    for a in (-pi/2-.02,): [s.ponto(P(a,z,.05),.026,esc(s.c,.3)) for z in (.42,.62,.80)]
    # franja e barba de pele
    an=[-pi/2+(i/23*2-1)*2.5 for i in range(24)]; s.pelo([(P(a,-.02,.03),(math.cos(a),math.sin(a),-.25)) for a in an],.34,s.a,60,(0,0,-1),.8)
    for sg in (-1,1): s.pelo([(P(-pi/2+sg*(1.15+.25*k),-.10-.13*j,.02),(sg*.5,-.7,-.8)) for j in range(4) for k in range(3)],.40,mix(s.a,'#fff2dc',.1),34,(0,0,-1),.9)
    if s.v!=1 or s.tem('chifre'):
        for sg in (-1,1): s.ponta(P(-pi/2+sg*1.25,.38,-.03),(sg,-.10,.05),.78,.135,OSSO,.78); 
    else:
        for sg in (-1,1): # orelhas de bicho
            c=V(P(-pi/2+sg*.95,.74,-.02)); s.prims2([E(c+V((sg*.03,.02,.10)),(.13,.06,.16),esc(s.a,.45))],'pano'); s.pelo([(c+V((sg*.13*math.cos(q)+sg*.03,.02,.10+.16*math.sin(q))),(sg*math.cos(q),-.3,math.sin(q)+.2)) for q in [i*.38-.4 for i in range(11)]],.17,s.a,26,(0,0,.2),.2)
    if s.tem('dente') or s.v==1: [s.ponta(P(-pi/2+i*.22,.02,.09),(0,-.35,-1),.26-.03*abs(i),.036) for i in range(-3,4)]
    if s.tem('espinho'): [s.ponta(P(-pi/2+i*.7,.72,.0),(math.sin(i*.7)*.9,-.45,1),.34,.066) for i in (-1,0,1)]
    if s.tem('gema'): s.gema(P(-pi/2,.14,.09),.10)
    if s.tem('pena'): s.pena(P(-pi/2+1.25,.02,.08),(.35,-.15,-1),(.5,-1,0),.70,.10,s.b,.05), s.pena(P(-pi/2+1.38,.02,.08),(.65,-.1,-1),(.5,-1,0),.58,.09,cla(s.b,.3),.05)
    if s.tem('folha'): s.folha(P(-pi/2+1.1,.08,.08),(.9,-.3,-.3),(.3,-1,.2),.36), s.folha(P(-pi/2+1.1,.08,.08),(.6,-.3,.5),(.3,-1,.2),.30,'#6f9a48')
    if s.tem('corrente'): s.corrente([P(-pi/2+(i/18*2-1)*1.0,-.02-.12*math.sin(pi*i/18),.16) for i in range(19)],.05)
    if s.tem('asa','coroa'): [s.asa(P(-pi/2+sg*1.2,.30,.08),sg,.5) for sg in (-1,1)]
    return dict(giro=-10,incl=9,folga=1.04)
def cabeca_tecido(s):
    a=s.mat(s.a,'pano')
    if s.v==1: # mitra
        P=lambda u,v,f=0:(lambda q,w,h:((w+f)*math.cos(q),(.40*(1-.62*v)+f)*math.sin(q)-(.0),v*1.45*(.80+.20*(1-abs(math.cos(q)))**.9)))(2*pi*u,.58*(1+.12*math.sin(v*pi*.9))*(1-max(0,v-.45)**1.7*2.55 if v>.45 else 1),0)
        pele(P,90,60,a,fecha=True,esp=.03); pele(lambda u,v:(.5*(1-v)*math.cos(2*pi*u),.34*(1-v)*math.sin(2*pi*u),.03),30,3,mat('#060407',0,1,0),fecha=True)
        fr=lambda v,f=.012:P(.75,v,f); s.cinta([fr(.02+i/30*.95,.016) for i in range(31)],[(0,-1,.25)]*31,.075,s.b,False); 
        for sg in (-1,1): s.tubo([V(fr(.02+i/30*.95,.03))+V((sg*.08,0,0)) for i in range(31)],.018,s.c,'metal')
        s.cinta([P(i/70,.065,.014) for i in range(71)],[(math.cos(2*pi*i/70),math.sin(2*pi*i/70),0) for i in range(71)],.095,s.c if s.tr>1 else s.b,False,'metal' if s.tr>1 else 'pano',.03); [s.tubo([P(i/70,z,.034) for i in range(70)],.018,s.c,'metal',fecha=True) for z in (.0,.13)]
        for i in range(9): s.ponto(P(.5+(i+.5)/18,.065,.055),.03,s.g if i%2 else s.c,'gema' if i%2 else 'metal')
        for sg in (-1,1): s.tubo([P(.75+sg*(.02+.17*math.sin(i/30*pi*.55)),.17+.66*i/30,.016) for i in range(31)],.016,s.c,'metal'); s.barba(P,.75+sg*.105,.33,.045,sg,.014)
        s.joia(P(.75,.52,.06),.11)
        for sg in (-1,1): f=lambda u,v:(sg*(.36+(u-.5)*.20+.05*v),.10-.42*v*0-.12+.05*math.sin(v*5),-.02-.52*v); pele(f,8,16,s.mat(s.b,'pano'),esp=.025,sub=1); s.tubo([f(i/8,1) for i in range(9)],.022,s.c,'metal'); [s.tubo([f((i+.5)/6,1),V(f((i+.5)/6,1))-V((0,0,.09))],.014,s.c,'pano') for i in range(6)]
    else: # chapéu de ponta caída
        aba=lambda u,v:((.40+.60*v)*math.cos(2*pi*u)*1.05,(.40+.60*v)*math.sin(2*pi*u),.05*math.sin(4*pi*u+.6)*v+.035*math.sin(10*pi*u)*v*v-.05*v)
        pele(aba,90,12,a,fecha=True,esp=.035,sub=1); s.tubo([aba(i/90,1) for i in range(90)],.030 if s.tr>1 else .022,s.c if s.tr else esc(s.a,.3),'metal' if s.tr else 'pano',fecha=True)
        eixo=suave([(0,0,0),(-.01,0,.28),(-.02,.02,.56),(.05,.04,.82),(.22,.04,1.02),(.42,0,1.02),(.55,-.03,.88)],60)
        def cone(u,v):
            k_=min(58.999,v*59); i=int(k_); p=V(eixo[i]).lerp(V(eixo[i+1]),k_-i); tg=lambda j:(V(eixo[min(59,j+1)])-V(eixo[max(0,j-1)])).normalized(); t=tg(i).lerp(tg(i+1),k_-i).normalized(); x=t.cross(V((0,1,0))).normalized()*-1; y=t.cross(x); r=.45*(1-v)**.82+.022; q=2*pi*u; r*=1+.075*math.sin(v*11+math.cos(q)*2.4+math.sin(v*5)*1.7)*min(1,v*4)*(1-v*.4)+.035*math.sin(v*23+math.sin(q*2)*2.2)*min(1,max(0,v-.25)*3)+.06*math.sin(3*q+v*9)*min(1,v*3); return tuple(p+x*r*math.cos(q)+y*r*math.sin(q))
        pele(cone,72,90,a,fecha=True); s.ponto(eixo[-1],.062,s.c)
        s.cinta([(.455*math.cos(q),.455*math.sin(q),.085) for q in [i*2*pi/60 for i in range(61)]],[(math.cos(q),math.sin(q),.1) for q in [i*2*pi/60 for i in range(61)]],.075,s.b,False); [s.tubo([(.465*math.cos(q),.465*math.sin(q),z) for q in [i*2*pi/60 for i in range(60)]],.015,s.c,'metal',fecha=True) for z in (.012,.16)]
        s.gema((-.04,-.49,.085),.085) if s.tem('gema') else s.fivela((-.04,-.485,.085),.07,.075)
        if s.tr>1:
            for i,(q,z,k) in enumerate(((-2.1,.34,.05),(-1.2,.42,.065),(-1.75,.60,.045),(-1.0,.25,.04))): # estrelas bordadas
                r=.45*(1-z)**.82+.03; c=V((r*math.cos(q),r*math.sin(q),z)); n=V((math.cos(q),math.sin(q),.35)).normalized(); x=n.cross(V((0,0,1))).normalized(); y=x.cross(n); [s.tubo([c+(x*math.cos(w)+y*math.sin(w))*k,c-(x*math.cos(w)+y*math.sin(w))*k],.011,cla(s.c,.2),'metal',R=lambda u:.35+1.3*math.sin(u*pi)) for w in (pi/2,pi/2+pi/3,pi/2-pi/3)]
        if s.tem('pena'): s.pena((.34,-.34,.12),(.75,.1,.8),(.3,-1,.2),.70,.11,cla(s.b,.3),.15)
        if s.tem('folha'): s.folha((.30,-.36,.12),(.9,-.1,.6),(.3,-1,.3),.34), s.folha((.30,-.36,.12),(.4,-.1,1),(.3,-1,.3),.28,'#6f9a48')
    if s.tem('asa','coroa'): [s.asa((sg*.44,-.18,.14),sg,.48) for sg in (-1,1)]
    if s.tem('espinho','chifre'): [s.ponta((sg*.42,-.10,.18),(sg,-.1,.35),.42,.07,OSSO,.5) for sg in (-1,1)]
    if s.tem('dente'): [s.ponta((.47*math.cos(q),.47*math.sin(q),.03),(math.cos(q)*.3,math.sin(q)*.3,-1),.14,.026) for q in [-pi/2+i*.26 for i in range(-4,5)]]
    if s.tem('corrente'): s.corrente([(.52*math.cos(q),.52*math.sin(q),.0-.05*abs(math.sin(q*3))) for q in [-pi/2+(i/20*2-1)*1.2 for i in range(21)]],.045)
    return dict(incl=(8 if s.v==1 else 17),giro=-12,folga=1.05)
# ================================================================ PEITO
TOPO=[(0,1.30),(.16,1.33),(.36,1.52),(.52,1.73),(.70,1.76),(.84,1.56),(1.0,1.02)]
LARG=[(0,.70),(.16,.69),(.35,.77),(.55,.90),(.72,.97),(.88,.94),(1,.88)]
def peito_placas(s):
    t2=mix(s.a,'#ffffff',.05); base=lambda x:-.02+.20*x*x; c=s.c; decote=[1.30,1.36,1.24][s.v]
    T=[(0,decote),(.16,decote+.03)]+TOPO[2:]
    def P(x,v,f=0):
        x=max(-1,min(1,x)); z=base(x)+(cat(T,abs(x))-base(x))*v; w=cat(LARG,v); D=.50+.16*math.sin(pi*min(1,v*1.05)); y=-D*math.sqrt(max(0,1-(x*.97)**2)); y-=.13*math.exp(-((abs(x)-.40)/.27)**2-((z-1.0)/.30)**2)+.05*math.exp(-(x/.05)**2)*(1-v*.5)-.05*math.exp(-((z-.62-.12*abs(x))/.05)**2); n=V((x*.9,-1,.1)).normalized(); return (x*w+n.x*f,y+n.y*f,z+n.z*f)
    pele(lambda u,v:P(u*2-1,v),81,61,s.mat(s.a,'metal'),esp=.06,sub=1); aro=[P(-1+2*i/120,1,.012) for i in range(121)]
    # interior escuro e costas
    pele(lambda u,v:(.66*math.cos(pi*u)*(1-.1*v),.42*math.sin(pi*u)-.05,.95+v*.73),40,12,mat('#0c090b',0,.95,0)); s.tubo([(.60*math.cos(pi*i/40),.42*math.sin(pi*i/40)-.05,1.68) for i in range(41)],.034,c,'metal')
    s.tubo(aro,.042 if s.tr>1 else .032,c,'metal'); s.tubo([P(-1+2*i/90,0,.012) for i in range(91)],.034,c if s.tr else esc(s.a,.2),'metal')
    s.tubo([P(-1+2*i/90,.385+.05*abs(-1+2*i/90),.016) for i in range(91)],.026,c if s.tr else esc(s.a,.15),'metal')
    for q in (.12,.215,.30): s.tubo([P(-.66+1.32*i/50,q+.05*abs(-.66+1.32*i/50)) for i in range(51)],.018,s.a,'metal')
    if s.v and s.tr: # segunda chapa colorida no peito
        for l in (-1,1):
            Q=lambda u,v,f=0,l=l:P(l*(.10+u*(.68 if s.v==2 else .60)),.60+.05*math.sin(pi*u)*(v-.5)*2+v*(.27-.05*u),.034+f); pele(Q,24,16,s.mat(s.b if s.tr>1 else mix(s.a,s.b,.4),'metal'),esp=.03,sub=1)
            s.tubo([Q(i/23,0) for i in range(24)]+[Q(1,i/15) for i in range(16)]+[Q(1-i/23,1) for i in range(24)]+[Q(0,1-i/15) for i in range(16)],.020,c,'metal',fecha=True)
            if s.tr>1:
                for sg in (1,-1): s.tubo([Q(min(.96,max(.04,.46+.15*sg+.24*(1-i/62)*math.cos(i/59*3.4*pi*sg+(.4 if sg>0 else 2.7)))),min(.94,max(.06,.5+.32*(1-i/62)*math.sin(i/59*3.4*pi*sg+(.4 if sg>0 else 2.7)))),.012) for i in range(58)],.019,c,'metal',R=lambda u:1.25-.7*u)
    elif s.tr:
        for l in (-1,1): s.tubo([P(l*(.10+.66*i/30),.66-.10*math.sin(pi*i/30),.012) for i in range(31)],.018,c,'metal'); s.barba(P,l*.42,.76,.11,l,.016)
    for x in (-.86,-.6,-.3,.3,.6,.86): s.ponto(P(x,.435+.05*abs(x),.03),.028)
    for x in (-.86,.86): [s.ponto(P(x,q,.02),.026) for q in (.55,.68,.80)]
    # cinto e escarcela
    s.cinta([P(-1+2*i/40,.055,.03) for i in range(41)],[(x*.8,-1,0) for x in [-1+2*i/40 for i in range(41)]],.075); s.fivela(P(0,.055,.07),.10,.085)
    for k in range(3):
        for l in (-1,1):
            f=lambda u,v,k=k,l=l:(l*(.04+u*(.66+.05*k)),-.54*math.sqrt(max(0,1-(u*.9)**2))-.05-.035*k-.05*v,-.06-.15*k-.2*v+.2*u*u-.06*math.sin(pi*u)); pele(f,20,7,s.mat(s.b if k==1 and s.tr>1 else mix(s.a,'#000000',.08*(2-k)),'metal'),esp=.03,sub=1); s.tubo([f(i/19,1) for i in range(20)],.018,c if s.tr or k==2 else esc(s.a,.2),'metal')
    # ombreira curta
    for l in (-1,1):
        for k in range(3 if s.tr>1 else 2):
            f=lambda u,v,k=k,l=l:(l*(.60+.10*k+(.20+.04*k)*math.sin(v*pi/2)),-.36+u*.62,1.64-.10*k-.30*(1-math.cos(v*pi/2))+.10*math.sin(pi*u)); pele(f,16,9,s.mat(s.b if k==1 and s.tr>1 else s.a,'metal'),esp=.035,sub=1); s.tubo([V(f(i/20,1))+V((l*.012,-.004,-.012)) for i in range(21)],.024,c if s.tr else esc(s.a,.2),'metal')
    if s.tem('gema') or s.tr: s.joia(P(0,.52,.06),.105)
    if s.tem('asa','coroa'): [s.asa(P(l*.16,.70,.08),l,.42) for l in (-1,1)]
    if s.tem('espinho'): [s.ponta((l*.72,-.18+.0,1.66-.0*k),(l*.8,-.1,.9-.5*k),.30,.06,cla(s.a,.2),papel='metal') for l in (-1,1) for k in (0,1)]
    if s.tem('chifre'): [s.ponta((l*.70,-.15,1.66),(l,-.1,.5),.50,.085,OSSO,.5) for l in (-1,1)]
    if s.tem('corrente'): s.corrente([P(-.80+1.6*i/26,.80-.26*math.sin(pi*i/26),.09) for i in range(27)],.05)
    if s.tem('pluma'): f=lambda u,v:(-.62+u*.30+.03*math.sin(v*5),-.52-.05*math.sin(u*pi)-.06*v,-.02-.72*v); pele(f,10,20,s.mat(s.b,'pano'),esp=.03,sub=1); s.tubo([f(i/10,1) for i in range(11)],.022,c,'metal')
    if s.tem('dente'): [s.ponta(P(x,1,.02),(0,-.4,-1),.20,.032) for x in (-.34,-.22,-.11,0,.11,.22,.34)]
    if s.tem('pena'): s.pena(P(.70,.92,.08),(.35,-.2,-1),(.3,-1,0),.60,.09,s.b,.05)
    if s.tem('folha'): [s.folha(P(l*.62,.90,.05),(l*.6,-.2,-.6),(l*.2,-1,.2),.34) for l in (-1,1)]
    return dict(incl=9,giro=-17,folga=1.06)
def tronco(T,W=.80,D=.46,barra=0,saia=0,na=0,cint=.86,dz=0):
    def P(a,v,f=0,ruga=1):
        x=math.cos(a); fr=math.sin(a)<0; tp=cat(T,abs(x)) if fr else cat([(0,1.62),(.3,1.66),(.52,1.75),(.70,1.76),(.84,1.56),(1,1.02)],abs(x))-dz; z=barra+(tp-barra)*v; q=max(0,min(1,z/1.7)); w=cat([(0,.92),(.14,cint),(.22,cint),(.5,1.0),(.75,1.08),(1,1.0)],q); k=saia*max(0,1-z/.30) if z<.30 else 0; w+=k*.32; r=ruga*(.016*math.sin(7*a+z*8)+.012*math.sin(13*a-z*5)+(k*.10*math.cos(na*a) if na else 0)); return ((W*w+f+r)*x,(D*w+f+r)*math.sin(a)*(1 if fr else .9),z)
    return P
def peito_couro(s):
    T=[(0,.98),(.10,1.10),(.24,1.32),(.38,1.58),(.54,1.74),(.70,1.76),(.84,1.56),(1.0,1.02)]; P=tronco(T); m=s.mat(s.a,'pano')
    pele(lambda u,v:P(u*2*pi,v),120,60,m,fecha=True,esp=.06,sub=1); pele(lambda u,v:P(.02+u*(pi-.04),.25+v*.735,-.125,0),50,20,mat('#0b0809',0,.95,0))
    F=lambda x,v,f=0:P(-math.acos(max(-1,min(1,x))),v,f)
    bd=[F(-1+2*i/120,1,.006) for i in range(121)]; s.tubo(bd,.036,s.c if s.tr>1 else esc(s.a,.35),'metal' if s.tr>1 else 'pano')
    # abas de baixo
    for x0,x1 in ((-.96,-.50),(-.47,-.03),(.03,.47),(.50,.96)):
        f=lambda u,v:(lambda p:(p[0]*(1+.10*v),p[1]*(1+.10*v)-.02,-.0-.42*v+.05*math.sin(pi*u)*(-1)*v))(F(x0+(x1-x0)*u,.02,.03)); pele(f,14,12,s.mat(mix(s.a,s.b,.35) if s.v else esc(s.a,.18),'pano'),esp=.04,sub=1); s.costura([V(f(.10+.8*i/16,.9))+V((0,-.03,0)) for i in range(17)]); s.tubo([f(i/14,1) for i in range(15)],.018,s.c if s.tr>1 else esc(s.a,.4),'metal' if s.tr>1 else 'pano')
    # placas de couro do peito, costuradas
    for l in (-1,1):
        Q=lambda u,v,f=0:F(l*(.13+.62*u-.0*v),.46+.42*v*(1-.12*u)+.05*u,.030+f); pele(Q,22,18,s.mat(mix(s.a,s.b,.45) if s.v else cla(s.a,.08),'pano'),esp=.035,sub=1); L=[Q(.06+.88*i/24,.07,.022) for i in range(25)]+[Q(.94,.07+.86*i/18,.022) for i in range(19)]+[Q(.94-.88*i/24,.93,.022) for i in range(25)]+[Q(.06,.93-.86*i/18,.022) for i in range(19)]; s.costura(L)
        for u,v in ((.07,.08),(.93,.08),(.93,.92)): s.ponto(Q(u,v,.03),.024)
    # amarração
    for i in range(6):
        v=.20+i*.075; [s.tubo([F(-.09*g,v,.045),F(0,v+.035,.07),F(.09*g,v+.07,.045)],.013,'#d8c090','pano') for g in (-1,1)]; [s.ponto(F(g*.10,v,.04),.022) for g in (-1,1)]
    s.tubo([F(0,.16+.42*i/20,.02) for i in range(21)],.012,'#1a1010','pano')
    ang=[2*pi*i/70 for i in range(71)]; s.cinta([P(q,.085,.035) for q in ang],[(math.cos(q),math.sin(q),0) for q in ang],.085); s.fivela(F(0,.085,.075),.105,.10); s.prims2([B(V(F(.62,.03,.09))+V((0,0,-.05)),(.12,.06,.13),esc(s.a,.2),.035)],'pano',.012,3); s.ponto(V(F(.62,.03,.17))+V((0,0,-.05)),.03)
    if s.v>=1: s.cinta([F(-.80+1.78*i/30,.90-.66*i/30,.085) for i in range(31)],[(x*(.8 if x<.6 else 1.6),-1 if x<.8 else -.3,.1) for x in [-.80+1.78*i/30 for i in range(31)]],.062); s.fivela(F(-.42,.72,.12),.07,.075,(-.4,-1,0),.75)
    if s.tem('gema'): s.gema(F(0,.70,.05) if s.v<1 else F(.30,.72,.10),.09)
    if s.tem('espinho'): [s.botao(F(l*(.22+.17*i),.86-.02*i,.08),.05,(l*.3,-1,.2)) for l in (-1,1) for i in range(4)]
    if s.tem('dente','chifre'): [s.ponta(F(x,1,.03),(0,-.45,-1),.22,.034) for x in (-.36,-.26,-.17,-.08,.08,.17,.26,.36)]
    if s.tem('folha'): [s.folha(F(l*.60,.92,.06),(l*.7,-.2,-.35),(l*.2,-1,.3),.36) or s.folha(F(l*.60,.92,.06),(l*.15,-.2,-1),(l*.2,-1,.3),.32,'#6f9a48') for l in (-1,1)]
    if s.tem('pena'): s.pena(F(.62,.90,.08),(.40,-.15,-1),(.3,-1,0),.66,.10,cla(s.b,.35),.05), s.pena(F(.66,.90,.09),(.75,-.1,-1),(.3,-1,0),.52,.09,s.b,.05)
    if s.tem('corrente'): s.corrente([V(F(-.70+.60*i/14,.03,.10))+V((0,-.02,-.16*math.sin(pi*i/14))) for i in range(15)],.045)
    if s.tem('asa','coroa'): [s.asa(F(l*.30,.80,.09),l,.40) for l in (-1,1)]
    return dict(incl=8,giro=-16,folga=1.06)
def peito_pele(s):
    T=[(0,.92),(.10,1.04),(.24,1.28),(.38,1.56),(.54,1.74),(.70,1.76),(.84,1.56),(1.0,1.02)]; P=tronco(T,saia=.15); F=lambda x,v,f=0:P(-math.acos(max(-1,min(1,x))),v,f); ny=lambda x:(x*.9,-1,.0)
    pele(lambda u,v:P(u*2*pi,v),110,56,s.mat(mix(s.b,'#6a4428',.55),'pano'),fecha=True,esp=.06,sub=1); pele(lambda u,v:P(.02+u*(pi-.04),.25+v*.735,-.125,0),50,20,mat('#0b0809',0,.95,0))
    s.tubo([F(0,.02+.95*i/20,.012) for i in range(21)],.014,'#1a1010','pano'); [s.tubo([F(-.10*g,.30+i*.10,.045),F(.10*g,.36+i*.10,.045)],.014,'#d8c090','pano') for i in range(5) for g in (-1,1)]
    for g in (-1,1): s.cinta([F(g*(-.74+1.48*i/30),.86-.62*i/30,.055+.01*g) for i in range(31)],[ny(g*(-.74+1.48*i/30)) for i in range(31)],.068,mix(s.b,'#4a2c18',.5))
    # pele: gola larga, cavas e barra
    s.pelo([(F(-1+2*i/34,1,.02),(x*.7,-1,.25)) for i in range(35) for x in [-1+2*i/34]],.34,mix(s.a,'#fff2dc',.12),60,(0,-.1,-1),.75); s.pelo([(P(q,.985,.0),(math.cos(q)*.8,.6,.8)) for q in [.25+i*.2 for i in range(14)]],.24,s.a,34,(0,0,-1),.5)
    for g in (-1,1): s.pelo([(F(g*(.985-.03*j),.35+.085*i,.02),(g,-.55,-.2)) for i in range(8) for j in range(2)],.24,s.a,36,(0,0,-1),.7)
    s.pelo([(F(-1+2*i/30,.0,.02),(x*.7,-1,-.5)) for i in range(31) for x in [-1+2*i/30]],.36,s.a,64,(0,0,-1),.9)
    ang=[2*pi*i/70 for i in range(71)]; s.cinta([P(q,.115,.06) for q in ang],[(math.cos(q),math.sin(q),0) for q in ang],.085,mix('#4a2c18',s.b,.2)); s.fivela(F(0,.115,.10),.105,.10) if s.tr<2 else s.botao(F(0,.115,.10),.12)
    c=F(0,.52,.12); s.gema(c,.105) if s.tem('gema') else s.botao(c,.12 if s.tr else .095)
    if s.tem('dente','chifre'): [s.ponta(F(x,.93-.06*(1-abs(x)*2),.10),(0,-.4,-1),.30-.10*abs(x),.042) for x in (-.42,-.29,-.17,-.06,.06,.17,.29,.42)]
    if s.tem('espinho'): [s.ponta(F(l*.74,.95,.05),(l*.8,-.3,1),.42,.075) for l in (-1,1)]
    if s.tem('pena'): [s.pena(F(l*.72,.14,.10),(l*.25,-.15,-1),(l*.3,-1,0),.62,.09,cla(s.b,.3),.05) for l in (-1,1)]
    if s.tem('folha'): [s.folha(F(-.60,.13,.12),d,(0,-1,.2),.34,h) for d,h in (((-.5,-.1,-1),'#7fae52'),((.2,-.1,-1),'#6f9a48'))]
    if s.tem('corrente'): s.corrente([F(-.62+1.24*i/24,.44-.12*math.sin(pi*i/24),.12) for i in range(25)],.05)
    if s.tem('asa','coroa'): [s.asa(F(l*.22,.52,.12),l,.42) for l in (-1,1)]
    return dict(incl=8,giro=-14,folga=1.04)
def peito_tecido(s):
    T=[(0,1.38),(.12,1.40),(.26,1.50),(.40,1.56),(.55,1.57),(.72,1.50),(.86,1.34),(1.0,.96)]; P=tronco(T,W=.66,D=.40,barra=-.95,saia=.62,na=9,cint=.92,dz=.19); F=lambda x,v,f=0:P(-math.acos(max(-1,min(1,x))),v,f); m=s.mat(s.a,'pano'); L=2.7
    pele(lambda u,v:P(u*2*pi,v),130,90,m,fecha=True,esp=.05,sub=1); pele(lambda u,v:P(.02+u*(pi-.04),.55+v*.435,-.10,0),50,14,mat('#0b0809',0,.95,0)); s.tubo([P(2*pi*i/120,.0,.012) for i in range(120)],.040 if s.tr>1 else .030,s.c,'metal',fecha=True)
    if s.tr>1: s.tubo([P(2*pi*i/120,.045,.012) for i in range(120)],.014,s.c,'metal',fecha=True)
    # mangas em sino
    for l in (-1,1):
        ex=suave([(l*.62,0,1.46),(l*.86,-.04,1.20),(l*1.06,-.12,.86),(l*1.22,-.20,.50)],30); rs=lambda v:cat([(0,.26),(.35,.24),(.7,.30),(1,.44)],v)
        def mg(u,v,f=0): k_=min(28.999,max(0,v)*29); i=int(k_); p=V(ex[i]).lerp(V(ex[i+1]),k_-i); tg=lambda j:(V(ex[min(29,j+1)])-V(ex[max(0,j-1)])).normalized(); t=tg(i).lerp(tg(i+1),k_-i).normalized(); x=t.cross(V((0,1,0))).normalized(); y=x.cross(t); q=2*pi*u; r=rs(v)+f+.022*math.sin(5*q+v*9)*v+.014*math.sin(v*30)*(1-v); return tuple(p+x*r*math.cos(q)+y*r*.8*math.sin(q))
        pele(mg,50,34,m,fecha=True,esp=.04,sub=1); s.tubo([mg(i/50,1,.01) for i in range(50)],.040,s.c,'metal',fecha=True); s.tubo([mg(i/50,.88,.012) for i in range(50)],.016,s.c,'metal',fecha=True); q=ex[-1]; pele(lambda u,v:mg(u,.93,-.03-.36*v),30,6,mat('#120c12',0,.95,0),fecha=True)
    # painel da frente
    w0=(.20 if s.v!=1 else .30); W=lambda v:w0*(1.25-.45*min(1,v*1.4)); Q=lambda u,v,f=0:(lambda p:((u*2-1)*W(v)*(1+.35*(1-v)),p[1]-.05-f,p[2]))(F((u*2-1)*W(v)*.9,.015+.90*v,0,0) if 0 else P(-math.acos((u*2-1)*W(v)*.9),.015+.90*v,0,0)); pele(Q,12,50,s.mat(s.b,'pano'),esp=.03,sub=1)
    for u in (0,1): s.tubo([Q(u,i/50,.01) for i in range(51)],.024,s.c,'metal')
    if s.tr:
        for i in range(5): z=.08+i*.085; s.tubo([Q(.5,z,.025),Q(.72,z+.03,.025),Q(.5,z+.06,.025),Q(.28,z+.03,.025)],.013,s.c,'metal',fecha=True); s.ponto(Q(.5,z+.03,.03),.018,s.g if s.tr>1 else s.c,'gema' if s.tr>1 else 'metal')
    # murça (gola larga) e faixa
    G2=lambda u,v,f=0:(lambda a:((.34+.52*v+f)*math.cos(a),(.24+.33*v+f)*math.sin(a),1.70-.10*v-.40*v**2.2*(1 if 1 else 0)+.0-.16*v*max(0,-math.sin(a))))(2*pi*u); pele(G2,90,16,s.mat(s.b if s.v else mix(s.a,'#ffffff',.1),'pano'),fecha=True,esp=.04,sub=1); s.tubo([G2(i/90,1,.01) for i in range(90)],.034,s.c,'metal',fecha=True); s.tubo([G2(i/90,0,.01) for i in range(90)],.036,s.c,'metal',fecha=True)
    ang=[2*pi*i/70 for i in range(71)]; vf=(.42+.95)/L; s.cinta([P(q,vf,.035,0) for q in ang],[(math.cos(q),math.sin(q),0) for q in ang],.095,s.c if s.v==2 else mix(s.b,'#2a1420',.35),False,'metal' if s.v==2 else 'pano',.03); s.botao(V(F(0,vf,.09))+V((0,-.03,0)),.12)
    for k,x in ((0,.16),(1,.26)): p=V(F(x,vf,.10)); s.tubo([p,p+V((.03,-.04,-.25)),p+V((.05+.03*k,-.03,-.52-.10*k))],.020,s.c,'pano'); s.ponto(p+V((.05+.03*k,-.03,-.55-.10*k)),.045); s.tubo([p+V((.05+.03*k,-.03,-.57-.10*k)),p+V((.05+.03*k,-.03,-.72-.10*k))],.040,s.c,'pano',R=lambda u:.6+.7*u)
    s.joia((0,-.66,1.20),.11,(0,-1,.4))
    if s.tem('folha'): [s.folha((l*.40,-.55,1.32),d,(l*.2,-1,.5),.32,h) for l in (-1,1) for d,h in (((l*1,-.1,.1),'#7fae52'),((l*.6,-.1,-.7),'#6f9a48'))]
    if s.tem('pena'): [s.pena((l*.55,-.42,1.42),(l*.9,-.1,-.25),(l*.1,-1,.4),.60,.09,cla(s.b,.35),.2) for l in (-1,1)]
    if s.tem('asa','coroa'): [s.asa((l*.56,-.36,1.50),l,.42) for l in (-1,1)]
    if s.tem('espinho','chifre'): [s.ponta((l*.60,-.25,1.52),(l,-.1,.7),.40,.07,OSSO if s.tem('chifre') else s.c,.4,papel='osso' if s.tem('chifre') else 'metal') for l in (-1,1)]
    if s.tem('dente'): [s.ponta(G2(.75+i*.035,1,.02),(0,-.3,-1),.18,.030) for i in range(-5,6)]
    if s.tem('corrente'): s.corrente([G2(.75-.17+.34*i/26,.72+.25*math.sin(pi*i/26),.06) for i in range(27)],.05)
    return dict(incl=8,giro=-12,folga=1.04)
# ================================================================ OMBRO (par: uma na frente, outra atrás)
def ombro(s):
    mt=s.d['m']; A,Bc,C_=s.a,s.b,s.c
    def um():
        pl='metal' if mt=='placas' else 'pano'; eixo=suave([(.50,0,-.06),(.18,0,.04),(-.16,0,-.02),(-.44,0,-.26),(-.60,0,-.66)],80)
        RR=lambda q:cat([(0,.60),(.10,.56),(.28,.62),(.50,.58),(.75,.52),(1,.50)],q)
        def sup(q,fi,f=0): # q: do pescoço (0) ao braço (1) · fi: 0 no alto, + pra frente
            k=max(0,min(79,q*79)); i=min(78,int(k)); c0=V(eixo[i]).lerp(V(eixo[i+1]),k-i); t=(V(eixo[min(79,i+2)])-V(eixo[max(0,i-1)])).normalized(); n=V((t.z,0,-t.x)); r=RR(q)+f; return tuple(c0+n*r*math.cos(fi)+V((0,-1,0))*r*.96*math.sin(fi))
        cup=lambda u,v,f=0:sup(.50-.44*(u-.5)/.5,math.radians(88-100*v),f)
        corpo={'placas':A,'couro':cla(A,.05),'pele':mix(A,'#000000',.25),'tecido':A}[mt]; ab=1.72
        n=dict(placas=3,couro=3,pele=2,tecido=2)[mt]; cortes=[.50+.50*(i+1)/n for i in range(n)]
        for i in range(n-1,-1,-1):
            q0=(cortes[i-1] if i else .50)-.09; q1=cortes[i]; la=lambda u,v,f=0,q0=q0,q1=q1,i=i:sup(q0+(q1-q0)*v,-ab+2*ab*u,.012-.018*i+.055*v+f)
            h={'placas':Bc if (i==1 and s.tr>1) else mix(A,'#000000',.06*i),'couro':mix(A,Bc,.45) if i%2 and s.v else esc(A,.08*i),'pele':mix(Bc,'#5a3a22',.55),'tecido':A if i else (Bc if s.v else esc(A,.14))}[mt]
            pele(la,50,9,s.mat(h,pl),esp=.045,sub=1)
            if mt in('placas','tecido'): s.tubo([la(j/60,1,.012) for j in range(61)],.028,C_ if s.tr>1 or i==n-1 or mt=='tecido' else cla(A,.1),'metal')
            else: s.costura([la(j/90,.74,.035) for j in range(91)]); s.tubo([la(j/60,1,.01) for j in range(61)],.022,esc(h,.3),'pano')
            if mt!='tecido': [s.ponto(la(q,.55,.03),.028) for q in (.58,.90)]
            if mt=='tecido' and i==n-1: [s.tubo([la(j/22,1,.0),V(la(j/22,1,.03))-V((.03,0,.20))],.019,C_ if j%2 else esc(C_,.2),'pano',R=lambda u:.7+.6*u) for j in range(23)]
        cap=lambda u,v,f=0:sup(.50*v,-1.62+3.24*u,.055+.045*max(0,v-.8)/.2+(.10*max(0,1-v/.14)**1.5 if mt!='pele' else 0)+f)
        pele(cap,64,28,s.mat(corpo,pl),esp=.05,sub=1); M_='metal' if s.tr>1 or mt in('placas','tecido') else 'pano'; hb=C_ if M_=='metal' else s.tira
        if mt!='pele': s.tubo([cap(j/60,1,.012) for j in range(61)],.036 if s.tr else .028,hb,M_); s.tubo([cap(j/60,0,.012) for j in range(61)],.034,hb,M_)
        s.tubo([cap(1,j/20,.008) for j in range(21)],.026,hb,M_)
        if mt=='placas':
            if s.tr>1: s.tubo([cap(j/60,.72,.012) for j in range(61)],.017,C_,'metal')
            s.tubo([cap(j/60,.24,.012) for j in range(61)],.020,C_ if s.tr else cla(A,.15),'metal'); s.tubo([cap(.5,.24+.74*j/20,.012) for j in range(21)],.024,C_ if s.tr>1 else cla(A,.12),'metal'); [s.ponto(cap(q,.86,.02),.030) for q in (.58,.68,.80,.90)]
            if s.v==2 or s.tr>1: s.tubo([cap(.88-.05*math.sin(i*.33)*(1-i/40)-.0,.50+.17*(1-i/40)*math.cos(i*.33),.014) for i in range(32)],.018,C_,'metal',R=lambda u:1.2-.7*u)
        elif mt=='couro':
            s.costura([cap(j/80,.90,.02) for j in range(81)]); s.costura([cap(j/80,.22,.02) for j in range(81)]); s.cinta([cap(.42+.54*j/26,.62,.018) for j in range(27)],[V(cap(.42+.54*j/26,.62,1))-V(cap(.42+.54*j/26,.62,0)) for j in range(27)],.080,mix(A,Bc,.4) if s.v else esc(A,.3)); s.fivela(cap(.60,.62,.07),.085,.095,V(cap(.60,.62,1))-V(cap(.60,.62,0)),.2); [s.botao(cap(q,.36,.03),.040,V(cap(q,.36,1))-V(cap(q,.36,0))) for q in (.60,.70,.80,.90)]
        elif mt=='pele':
            for v,k in ((1.0,.32),(.74,.30),(.48,.28),(.24,.28),(.02,.28)): s.pelo([(cap(.30+.70*j/22,v,.01),V(cap(.30+.70*j/22,v,1))-V(cap(.30+.70*j/22,v,0))) for j in range(23)],k,mix(A,'#fff2dc',.30*(1-v)),44,(-.45,-.1,-1),.8)
            s.cinta([cap(.34+.64*j/40,.60,.17) for j in range(41)],[V(cap(.34+.64*j/40,.60,1))-V(cap(.34+.64*j/40,.60,0)) for j in range(41)],.070,mix('#4a2c18',Bc,.25)); [s.ponto(cap(q,.60,.21),.034) for q in (.50,.60,.82,.92)]
        else:
            s.tubo([cap(j/60,.80,.014) for j in range(61)],.018,C_,'metal'); s.tubo([cap(j/60,.20,.014) for j in range(61)],.018,C_,'metal'); [s.tubo([cap(q,.22+.56*j/16,.006) for j in range(17)],.012,esc(A,.35),'pano') for q in (.36,.48,.60,.84,.94)]
            if s.tr: [s.ponto(cap(.50+.46*j/6,.89,.03),.030) for j in range(7)]
        of=.21 if mt=='pele' else .05; gx=(.665,.52 if mt!='pele' else .60); gn=V(cap(*gx,1))-V(cap(*gx,0))
        s.joia(cap(*gx,of),.14 if s.tem('gema','coroa') else .11,gn) if s.tr or s.tem('gema','coroa') or mt!='placas' else None
        if s.tem('pluma'): [s.pena(sup(.12,.18,.0),(-.55+.42*i,.0,1),(0,-1,.2),.86-.08*i,.10,Bc if i%2 else esc(Bc,.15),.15) for i in range(3)]
        if s.tem('asa') or (s.tem('coroa') and mt!='placas'): s.asa(sup(.10,.42,.10),1,.74)
        if s.tem('espinho'): [s.ponta(sup(q,.25,-.0),V(sup(q,.25,1))-V(sup(q,.25,0)),L_,.085,cla(A,.15) if mt=='placas' else OSSO,0,papel='metal' if mt=='placas' else 'osso') for q,L_ in ((.14,.40),(.32,.48),(.47,.40))]
        if s.tem('chifre'): s.ponta(sup(.34,.15,-.02),(-.7,-.1,.75),.72,.13,OSSO,.45)
        if s.tem('dente') or (mt=='pele' and s.v==1): [s.ponta(sup(.97,.15+1.6*j/6,.05),(-.35,-.25,-1),.26,.046) for j in range(7)]
        if s.tem('pena'): s.pena(cap(.74,.44,.10),(.30,-.25,-1),(.2,-1,.1),.74,.12,cla(Bc,.32),.05), s.pena(cap(.72,.42,.09),(.75,-.2,-.9),(.4,-1,.1),.62,.10,Bc,.05)
        if s.tem('folha'): [s.folha(cap(.72,.42,.08),d,(.3,-1,.3),.40,h) for d,h in (((1,-.2,.2),'#7fae52'),((.5,-.3,-.8),'#6f9a48'),((.6,-.1,.9),'#90ba62'))]
        if s.tem('corrente'): s.corrente([cap(.74+.10*math.sin(pi*j/18),.10+.86*j/18,.10 if mt!='pele' else .26) for j in range(19)],.055)
        if s.tem('coroa') and mt=='placas': [s.ponta(sup(.08+.09*j,.10,.03),V(sup(.08+.09*j,.1,1))-V(sup(.08+.09*j,.1,0)),.30-.02*abs(j-2),.048,C_,papel='metal') for j in range(5)]
        if s.tem('asa') and s.tem('coroa'): pass
    a=novos(um); A0,B0,C0=A,Bc,C_; grupo(a,Matrix.Translation((-.36,-1.0,-.34))@Matrix.Rotation(math.radians(12),4,'X')@Matrix.Rotation(math.radians(14),4,'Z')); A,Bc,C_=esc(A,.16),esc(Bc,.16),esc(C_,.12)
    a=novos(um); grupo(a,Matrix.Translation((.50,.7,.46))@Matrix.Rotation(math.radians(12),4,'X')@Matrix.Rotation(math.radians(-14),4,'Z')@Matrix.Diagonal((-.86,.86,.86,1))); return dict(folga=1.04)
# ================================================================ MÃO
def mao(s):
    mt=s.d['m']; a,b,c=s.a,s.b,s.c; k0=s.k0; pano_={'placas':esc(b,.45),'couro':a,'pele':k0,'tecido':b if s.v else a}[mt]
    D=[(-.275,.44,.60),(-.095,.50,.68),(.09,.48,.66),(.265,.40,.53)]; L=[E((0,0,.14),(.37,.17,.34),pano_),E((0,.02,-.14),(.30,.17,.22),pano_),C((-.30,-.02,-.05),(-.50,-.10,.20),.135,.115,pano_),C((-.50,-.10,.20),(-.51,-.16,.42),.115,.092,pano_)]; J=[]
    for x,z0,z1 in D: p=V((x,0,z0-.10)); q=V((x*1.08,-.05,z0+.16)); r=V((x*1.12,-.14,z1+.22)); L+=[C(p,q,.098,.092,pano_),C(q,r,.092,.076,pano_)]; J.append((p,q,r))
    s.prims2(L,'pano',.016,5); tr=lambda p,q,u:V(p).lerp(V(q),u)
    if mt=='placas':
        for p,q,r in J+[(V((-.36,-.05,.0)),V((-.505,-.11,.22)),V((-.51,-.16,.44)))]:
            for (u,w),R1 in zip((((p,q),.115),((q,r),.105),((r,r+(r-q)*.12),.095)),(1,1,1)):
                A,Bb=u; d=(V(Bb)-V(A)); n=max(1,3 if d.length>.2 else 2 if d.length>.1 else 1)
                for i in range(n): x0=V(A)+d*(i/n)*.96; x1=V(A)+d*((i+1)/n); f=lambda t,v,x0=x0,x1=x1,w=w:tuple(x0.lerp(x1,v)+V((math.cos(pi+t*pi)*(w+.012*(1-v)),math.sin(pi+t*pi)*(w+.012*(1-v))-.004,.0))+V((0,0,.035*math.sin(t*pi)*(1 if v>.5 else 0)))); pele(f,14,4,s.mat(mix(a,'#ffffff',.05 if i%2 else 0),'metal'),esp=.016,sub=1)
        # costas da mão em chapa
        f=lambda u,v,e=0:((u*2-1)*(.36+.04*math.sin(v*pi)),-.17-.075*math.sin(pi*u)-e,-.20+.60*v+.05*math.sin(pi*u)); pele(f,24,16,s.mat(a,'metal'),esp=.03,sub=1); s.tubo([f(i/30,1) for i in range(31)],.026,c if s.tr else cla(a,.15),'metal'); [s.tubo([f(i/30,v,.006) for i in range(31)],.013,c if s.tr>1 else cla(a,.12),'metal') for v in (.22,.44)]
        for x,z0,_ in D: s.botao((x,-.20,z0-.03),.062) if s.tr<2 else s.ponto((x,-.19,z0-.03),.068,c); s.tem('espinho') and s.ponta((x,-.24,z0-.03),(0,-1,.5),.18,.040,cla(a,.3),papel='metal')
    elif mt=='couro':
        f=lambda u,v,e=0:((u*2-1)*(.29+.03*math.sin(v*pi)),-.175-.05*math.sin(pi*u)-e,-.10+.46*v); pele(f,20,14,s.mat(mix(a,b,.45),'pano'),esp=.03,sub=1); s.costura([f(.07+.86*i/20,.08,.01) for i in range(21)]+[f(.93,.08+.84*i/14,.01) for i in range(15)]+[f(.93-.86*i/20,.92,.01) for i in range(21)]+[f(.07,.92-.84*i/14,.01) for i in range(15)])
        for p,q,r in J: s.costura([tr(p,q,.55+.4*0)+V((-.07+.14*i/6,-.095-.02*math.sin(pi*i/6),0)) for i in range(7)]); s.tem('espinho') and s.botao(p+V((0,-.17,.09)),.050)
        if not s.tem('espinho'): [s.botao((x,-.215,.33),.036) for x in (-.2,-.07,.07,.2)]
    elif mt=='pele':
        for q in (.02,.22): s.cinta([((u*2-1)*.40,-.17-.09*math.sin(pi*u),q-.06+.02*math.sin(pi*u)) for u in [i/20 for i in range(21)]],[((u*2-1)*.8,-1,0) for u in [i/20 for i in range(21)]],.052,mix('#3a2214',b,.25))
        if s.tem('dente','espinho') or s.v==1: [s.ponta((x,-.15,z0-.0),(0,-.55,1),.28,.045) for x,z0,_ in D]
    else:
        s.tubo([(-.20,-.20,-.10),(-.13,-.235,.10),(0,-.25,.24),(.13,-.235,.10),(.20,-.20,-.10)],.020,c,'metal'); s.tubo([(-.10,-.215,-.10),(-.05,-.235,.06),(0,-.245,.13),(.05,-.235,.06),(.10,-.215,-.10)],.014,c,'metal')
    # punho em sino
    pf=[(-.16,.285),(-.30,.33),(-.52,.42),(-.74,.50),(-.90,.545)] if mt!='tecido' else [(-.16,.27),(-.30,.32),(-.52,.45),(-.74,.60),(-.92,.70)]; pf=pf[::-1]
    R0=lambda z:cat(pf,z); n=11; am=.035 if mt=='tecido' else 0; pu=lambda u,v,e=0:(lambda z,q:((R0(z)+e+am*(1-v)*math.sin(n*q))*math.cos(q),(R0(z)*.72+e+am*(1-v)*math.sin(n*q))*math.sin(q),z))(-.92+.76*v,2*pi*u)
    pele(pu,90,26,s.mat({'placas':cla(a,.03),'couro':cla(a,.05),'pele':k0,'tecido':a}[mt],'metal' if mt=='placas' else 'pano'),fecha=True,esp=.045,sub=1); pele(lambda u,v:pu(u,.04+.3*v,-.06),40,6,mat('#0a0708',0,.95,0),fecha=True)
    fz=lambda v,r,h,p='metal',e=.012:s.tubo([pu(i/70,v,e) for i in range(70)],r,h,p,fecha=True)
    fz(.99,.032,c if mt in('placas','tecido') else s.tira,'metal' if mt in('placas','tecido') else 'pano')
    if mt=='placas': fz(.02,.036,c if s.tr else cla(a,.12)); s.tr>1 and fz(.14,.016,c); s.tubo([pu(.75,.04+.92*i/20,.012) for i in range(21)],.022,c if s.tr>1 else cla(a,.1),'metal'); [s.ponto(pu(q,.10,.02),.028) for q in (.56,.66,.84,.94)]; s.tr>1 and [s.barba(pu,.75+l*.10,.52,.055,l,.014) for l in (-1,1)]
    elif mt=='couro':
        pele(lambda u,v:pu(u,.0+.20*v,.028),80,8,s.mat(b if s.v else esc(a,.25),'pano'),fecha=True,esp=.03,sub=1); s.costura([pu(i/110,.10,.055) for i in range(110)])
        for v in ((.45,.78) if s.tr else (.62,)): s.cinta([pu(i/60,v,.012) for i in range(61)],[(math.cos(2*pi*i/60),math.sin(2*pi*i/60),0) for i in range(61)],.062); s.fivela(pu(.80,v,.055),.065,.075,(.3,-1,0))
    elif mt=='pele':
        for v,k in ((.10,.30),(.42,.28),(.74,.24)): s.pelo([(pu(.48+.54*i/20,v,.02),(math.cos(2*pi*(.48+.54*i/20)),math.sin(2*pi*(.48+.54*i/20)),.0)) for i in range(21)],k,mix(a,'#fff2dc',.05+.2*v),44,(0,0,-1),.75)
        s.ponto((0,0,0),.001)
    else: fz(.02,.040 if s.tr else .030,c); s.tr>1 and fz(.17,.016,c); s.cinta([pu(i/60,.90,.012) for i in range(61)],[(math.cos(2*pi*i/60),math.sin(2*pi*i/60),0) for i in range(61)],.060,b if not s.v else a,False); [s.tubo([pu(q+.015*math.sin(i),.05+.75*i/12,.01) for i in range(13)],.010,esc(a,.35),'pano') for q in (.58,.68,.82,.92)]
    y=-.275 if mt=='placas' else -.25
    if s.tem('gema'): s.gema((0,y,.10),.095)
    elif mt=='pele': s.botao((0,-.29,.10),.085)
    elif s.tr and mt!='couro': s.botao((0,y,.08),.07)
    if s.tem('asa','coroa'): [s.asa(pu(.75+l*.17,.45,.05),l,.36) for l in (-1,1)]
    if s.tem('chifre') : [s.ponta(pu(.75+l*.20,.40,.0),(l,-.3,.5),.34,.058,OSSO,.4) for l in (-1,1)]
    if s.tem('espinho') and mt in('tecido','pele'): [s.ponta(pu(.75+l*.20,.40,.0),(l,-.3,.4),.26,.05,OSSO if mt=='pele' else c,0,papel='osso' if mt=='pele' else 'metal') for l in (-1,1)]
    if s.tem('dente') and mt!='pele': [s.ponta(pu(.60+.05*i,.0,.03),(0,-.3,-1),.17,.030) for i in range(7)]
    if s.tem('pena'): s.pena(pu(.93,.80,.05),(.45,-.15,-1),(.3,-1,0),.58,.09,cla(b,.33),.05)
    if s.tem('folha'): s.folha(pu(.92,.86,.05),(1,-.2,-.25),(.3,-1,.2),.34), s.folha(pu(.92,.86,.05),(.5,-.2,-.9),(.3,-1,.2),.30,'#6f9a48')
    if s.tem('corrente'): s.corrente([pu(.56+.38*i/18,.62-.14*math.sin(pi*i/18),.10 if mt!='pele' else .2) for i in range(19)],.045)
    if s.tem('pluma'): s.pena(pu(.93,.78,.05),(.6,-.1,-1),(.3,-1,0),.50,.085,b,.05)
    return dict(rot=20,giro=-14,incl=4,folga=1.05)
# ================================================================ PERNA
def perna(s):
    mt=s.d['m']; a,b,c=s.a,s.b,s.c; cor_={'placas':mix(b,'#2a2028',.25),'couro':a,'pele':s.k0,'tecido':a}[mt]; fim=-1.05 if mt!='tecido' else -.95
    if mt=='tecido':
        sa=lambda u,v,e=0:(lambda q,z:(lambda r:((r+e)*math.cos(q),(r*.66+e)*math.sin(q),z))(.46+.42*(1-v)**1.15+.045*(1-v)*math.sin(10*q+.5)+.02*(1-v)*math.sin(17*q)))(2*pi*u,-1.05+1.55*v); pele(sa,140,50,s.mat(a,'pano'),fecha=True,esp=.045,sub=1); s.tubo([sa(i/120,.0,.012) for i in range(120)],.040 if s.tr else .028,c,'metal',fecha=True); s.tr>1 and s.tubo([sa(i/120,.07,.012) for i in range(120)],.015,c,'metal',fecha=True)
        Q=lambda u,v,e=0:((u*2-1)*(.26 if v>.22 else .26*max(.02,v/.22)),-(.46+.42*(1-v*.86-.13)**1.15)*.66-.075-e,-.88+1.36*v); pele(Q,14,40,s.mat(b,'pano'),esp=.03,sub=1); s.tubo([Q(0,1-i/40,.01) for i in range(41)]+[Q(1,i/40,.01) for i in range(41)],.026,c,'metal')
        if s.tr: 
            for i in range(4): z=.24+i*.155; s.tubo([Q(.5,z,.025),Q(.74,z+.05,.025),Q(.5,z+.10,.025),Q(.26,z+.05,.025)],.017,c,'metal',fecha=True); s.ponto(Q(.5,z+.05,.03),.026,s.g if s.tr>1 else c,'gema' if s.tr>1 else 'metal')
        cz=lambda q,e=0:((.47+e)*math.cos(q),(.31+e)*math.sin(q),.45); W=.47
        if s.v!=1: s.tubo([sa(.75+l*.115+0*i,.95*i/20,.004) for l in (1,) for i in range(20)],.010,esc(a,.4),'pano')
    else:
        L=[E((0,0,.20),(.47,.30,.28),cor_)]
        for l in (-1,1): L+=[C((l*.225,0,.10),(l*.30,-.02,-.45),.255,.205,cor_),C((l*.30,-.02,-.45),(l*.333,.02,fim+.17),.205,.185 if mt!='couro' else .235,cor_)]
        o=s.prims2(L+[E((0,0,.40),(.455,.30,.13),cor_)],'pano',.018,6); cz=lambda q,e=0:((.46+e)*math.cos(q),(.305+e)*math.sin(q),.40)
        for l in (-1,1): r=.19 if mt!='couro' else .24; s.tubo([(l*.336+r*math.cos(q),.02+r*math.sin(q),fim-.02) for q in [i*pi/16 for i in range(32)]],.032,c if mt=='placas' or s.tr>1 else esc(cor_,.35),'metal' if mt=='placas' or s.tr>1 else 'pano',fecha=True)
    CI=[2*pi*i/60 for i in range(61)]; s.cinta([cz(q,.02) for q in CI],[(math.cos(q),math.sin(q),0) for q in CI],.090,(c if s.v==2 else mix(b,'#20101c',.35)) if mt=='tecido' else s.tira,mt!='tecido','metal' if mt=='tecido' and s.v==2 else 'pano')
    f0=V(cz(-pi/2,.08)); s.gema(f0,.11) if s.tem('gema') and mt in('pele','tecido') else (s.botao(f0,.12) if mt in('pele','tecido') else s.fivela(f0,.105,.10))
    for q in (-2.35,-2.0,-1.14,-.8): s.ponto(cz(q,.055),.028)
    leg=lambda l,z:(l*(.225+(.10-z)*.135 if z>-.45 else .30+(-.45-z)*.058),0)
    if mt=='placas':
        for l in (-1,1):
            def T(u,v,e=0,l=l): z=-.36+.52*v; x,_=leg(l,z); r=.235+.05*v+e; q=pi*1.02+u*pi*.96; return (x+l*.02+r*math.cos(q),r*1.0*math.sin(q)-.02,z+.07*math.sin(pi*u)*(1 if v>.5 else -1)*abs(v*2-1))
            def Cn(u,v,e=0,l=l): z=-1.06+.50*v; x,_=leg(l,z); r=.205+.035*v+e; q=pi*1.02+u*pi*.96; return (x+r*math.cos(q),r*1.05*math.sin(q)-.02-.03*math.exp(-((u-.5)/.08)**2),z)
            for f in (T,Cn): pele(f,30,16,s.mat(a,'metal'),esp=.035,sub=1); [s.tubo([f(i/30,v,.008) for i in range(31)],.026,c if s.tr else cla(a,.12),'metal') for v in (0,1)]; s.tubo([f(.5,i/12,.012) for i in range(13)],.018,c if s.tr>1 else cla(a,.12),'metal'); [s.ponto(f(u,.12,.02),.024) for u in (.12,.88)]
            s.tr>1 and [s.barba(T,.5+g*.20,.50,.10,g,.013) for g in (-1,1)]
            # joelheira
            x,_=leg(l,-.47); K=lambda u,v,e=0:(lambda az,el:(x+l*.01+(.225+e)*math.cos(el)*math.cos(az),-.10-(.20+e)*math.cos(el)*abs(math.sin(az))**.9,-.46+(.19+e)*math.sin(el)))(pi+u*pi,-pi/2+pi*v); pele(K,30,20,s.mat(mix(a,c,.45) if s.tr>1 else cla(a,.10),'metal'),esp=.03,sub=1)
            if s.v: s.prims2([E((x+l*.24,-.10,-.46),(.05,.13,.16),c)],'metal',.012,3)
            p=(x+l*.01,-.31,-.46); s.ponta(p,(l*.1,-1,.3),.26,.065,cla(a,.3),papel='metal') if s.tem('espinho') else s.gema(p,.075) if s.tem('gema') else s.botao(p,.07)
        if s.tem('pluma','asa'): f=lambda u,v:((u*2-1)*.19*(1-.15*v),-.36-.05*v-.02*math.sin(u*9),.32-.78*v-.10*(1-abs(u*2-1))*v); pele(f,12,20,s.mat(b,'pano'),esp=.03,sub=1); s.tubo([f(0,i/20) for i in range(21)]+[f(i/12,1) for i in range(13)]+[f(1,1-i/20) for i in range(21)],.020,c,'metal')
    elif mt=='couro':
        for l in (-1,1):
            x,_=leg(l,-.47); f=lambda u,v,e=0:(x+(u*2-1)*.20,-.225-.035*math.sin(pi*u)-e,-.66+.36*v); pele(f,16,14,s.mat(mix(a,b,.45) if s.v else esc(a,.22),'pano'),esp=.04,sub=1); s.costura([f(.08+.84*i/16,.07,.012) for i in range(17)]+[f(.92,.07+.86*i/14,.012) for i in range(15)]+[f(.92-.84*i/16,.93,.012) for i in range(17)]+[f(.08,.93-.86*i/14,.012) for i in range(15)]); [s.ponto(f(u,v,.02),.024) for u in (.09,.91) for v in (.10,.90)]
            for z in ((-.18,-.86) if s.tr else (-.86,)): x2,_=leg(l,z); r=.262 if z>-.4 else .228; CC=[2*pi*i/40 for i in range(41)]; s.cinta([(x2+r*math.cos(q),r*math.sin(q),z) for q in CC],[(math.cos(q),math.sin(q),0) for q in CC],.050); s.fivela((x2+.04,-r-.04,z),.055,.062)
            s.costura([(l*(.44+.02*0)+0*i,-.05,.0) for i in range(3)])
        s.prims2([B((.36,-.27,.17),(.115,.07,.13),esc(a,.25),.035),B((.36,-.285,.255),(.125,.075,.055),esc(a,.38),.03)],'pano',.012,3); s.ponto((.36,-.37,.22),.030); s.tubo([(0,-.31,.28-.35*i/10) for i in range(11)],.012,esc(a,.5),'pano')
        if s.tem('gema'): s.gema((-.30,-.36,.40),.075)
        if s.tem('dente','chifre','espinho'): [s.ponta((-.36+.12*i,-.33,.30),(0,-.3,-1),.17,.028) for i in range(4)]
    elif mt=='pele':
        for l in (-1,1):
            for z in (-.62,-.74,-.86,-.98): x2,_=leg(l,z); CC=[2*pi*i/40 for i in range(41)]; s.cinta([(x2+.205*math.cos(q),.02+.205*math.sin(q),z+.04*math.cos(q*1)*l) for q in CC],[(math.cos(q),math.sin(q),0) for q in CC],.035,mix('#3a2214',b,.25),False)
        for z,k,r in ((-.22,.42,.43),(-.02,.38,.44),(.16,.32,.45)): s.pelo([(((r)*math.cos(q),.31*math.sin(q)-.01,z),(math.cos(q),math.sin(q),-.2)) for q in [pi*1.0+pi*i/24 for i in range(25)]],k,mix(a,'#fff2dc',.10*(z+.2)*3),58,(0,0,-1),.9)
        if s.tem('dente','espinho','chifre') or s.v==1: [s.ponta((.40*math.cos(q),.31*math.sin(q)-.07,.30),(0,-.35,-1),.26,.042) for q in [-pi/2+i*.42 for i in (-2.4,-1.2,1.2,2.4)]]
    if s.tem('pena'): s.pena((-.34,-.36,.36),(-.25,-.15,-1),(-.3,-1,0),.64,.095,cla(b,.33),.05); mt!='placas' and s.pena((-.28,-.37,.36),(.10,-.15,-1),(-.3,-1,0),.52,.085,b,.05)
    if s.tem('folha'): s.folha((-.32,-.36,.36),(-.55,-.2,-.9),(-.2,-1,.2),.36), s.folha((-.32,-.36,.36),(.25,-.2,-1),(-.2,-1,.2),.32,'#6f9a48')
    if s.tem('corrente'): s.corrente([(-.40+.44*i/16+ (0 if mt!='placas' else .36),-.36-.03*math.sin(pi*i/16),.33-.22*math.sin(pi*i/16)) for i in range(17)],.042)
    if s.tem('asa','coroa') and mt!='placas': [s.asa((l*.22,-.36,.42),l,.32) for l in (-1,1)]
    if mt=='tecido':
        for k,x in ((0,.24),(1,.32)): p=V((x,-.33,.42)); s.tubo([p,p+V((.03,-.10,-.25)),p+V((.05+.03*k,-.16,-.50-.10*k))],.020,c,'pano'); s.ponto(p+V((.05+.03*k,-.16,-.53-.10*k)),.045); s.tubo([p+V((.05+.03*k,-.16,-.55-.10*k)),p+V((.05+.03*k,-.17,-.70-.10*k))],.038,c,'pano',R=lambda u:.6+.7*u)
        if s.tem('espinho','dente','chifre'): [s.ponta((.44*math.cos(q),.33*math.sin(q)-.02,.36),(0,-.3,-1),.18,.030) for q in [-pi/2+i*.30 for i in (-4,-3,3,4)]]
    return dict(incl=6,giro=-14,folga=1.05)
# ================================================================ PÉ (par, a de trás mais escura)
def pe(s):
    mt=s.d['m']; A,Bc,C_=s.a,s.b,s.c
    def um():
        a,b,c=A,Bc,C_; k0=mix(b,'#5a3a22',.5); cor_=k0 if mt=='pele' else a; pl='metal' if mt=='placas' else 'pano'; bico=(mt=='tecido' and s.v==1)
        L=[C((0,0,.78),(-.01,0,.42),.250,.215,cor_),C((-.01,0,.42),(.0,0,.16),.215,.225,cor_),E((-.02,0,.13),(.235,.20,.17),cor_),C((.05,0,.22),(.42,0,.12),.215,.185,cor_),E((.52,0,.105),(.23,.205,.13),cor_)]
        if bico: L+=[C((.60,0,.12),(.86,0,.20),.13,.075,cor_),C((.86,0,.20),(.90,0,.40),.075,.03,cor_)]
        s.prims2(L,pl,.016,6); sl='#4a3a34' if mt=='placas' else '#3a241a'; so=[(-.27,-.11),(-.27,.11),(-.15,.20),(.10,.18),(.32,.215),(.56,.225),(.72,.15),(.78,0),(.72,-.15),(.56,-.225),(.32,-.215),(.10,-.18),(-.15,-.20)]
        placa([(x,y) for x,y in contorno_f(so)],[s.mat(sl,'pano')]*2,[(.012,.035,0)],lambda p:(p[0],p[2],p[1]-.015),.030); placa([(x*.42-.10,y*.95) for x,y in contorno_f(so)],[s.mat(sl,'pano')]*2,[(.01,.045,0)],lambda p:(p[0],p[2],p[1]-.075),.040)
        Rc=lambda z:cat([(.10,.235),(.30,.222),(.42,.222),(.70,.248),(.95,.275)],z); an=lambda z,e=0,n=48:[((Rc(z)+e)*math.cos(q),(Rc(z)+e)*math.sin(q),z) for q in [2*pi*i/n for i in range(n)]]; nn=lambda n=48:[(math.cos(2*pi*i/n),math.sin(2*pi*i/n),0) for i in range(n)]
        pele(lambda u,v:((.262*(1-v))*math.cos(2*pi*u),(.262*(1-v))*math.sin(2*pi*u),1.075-.10*v),30,4,mat('#0a0708',0,.95,0),fecha=True)
        cano=lambda u,v,e=0:(lambda q:((.285+.055*v+e+(.02*math.sin(8*q) if mt=='tecido' else 0))*math.cos(q),(.285+.055*v+e+(.02*math.sin(8*q) if mt=='tecido' else 0))*math.sin(q),1.08-.24*v+(.07*math.cos(5*q)*v if mt=='tecido' else 0)))(2*pi*u)
        pe_=lambda x,q,e=0:(x,(.215+e)*math.sin(q)*(1 if x<.45 else math.sqrt(max(.02,1-((x-.45)/.36)**2))),.12+(cat([(0,.27),(.2,.20),(.45,.135),(.7,.09),(.78,.02)],x)+e)*math.cos(q))
        if mt=='placas':
            pele(cano,60,10,s.mat(mix(a,c,.35) if s.tr>1 else cla(a,.06),'metal'),fecha=True,esp=.03,sub=1); [s.tubo([cano(i/50,v,.01) for i in range(50)],.024,c if s.tr else cla(a,.12),'metal',fecha=True) for v in (0,1)]
            for i in range(4): x0=.16+i*.14; f=lambda u,v,x0=x0:pe_(x0+.17*v,(u*2-1)*1.75,.030-.018*v); pele(f,24,5,s.mat(mix(a,'#ffffff',.05*(i%2)),'metal'),esp=.02,sub=1); s.tubo([f(j/24,1) for j in range(25)],.014,c if s.tr>1 else cla(a,.1),'metal')
            f=lambda u,v,e=0:(lambda q,z:((Rc(z)+.03+e)*math.cos(q),(Rc(z)+.03+e)*math.sin(q)-.035*math.exp(-((u-.5)/.1)**2)*0,z))(-pi*1.0+u*pi*1.12,.36+.44*v); pele(f,30,16,s.mat(a,'metal'),esp=.03,sub=1); [s.tubo([f(i/30,v,.008) for i in range(31)],.022,c if s.tr else cla(a,.12),'metal') for v in (0,1)]; [s.ponto(f(u,v,.02),.022) for u in (.12,.88) for v in (.14,.86)]; s.tr>1 and s.barba(f,.68,.5,.12,1,.013); jc=f(.44,.5,.03); jn=(-.25,-1,0)
        elif mt=='couro':
            pele(cano,60,10,s.mat(b if s.v else cla(a,.08),'pano'),fecha=True,esp=.04,sub=1); s.costura([cano(i/90,.80,.028) for i in range(90)])
            for z in ((.30,.50,.70) if s.tr else (.48,)): s.cinta(an(z,.02,49)+[an(z,.02,49)[0]],nn(49)+[nn(49)[0]],.045); s.fivela(((Rc(z)+.055)*math.cos(-1.35),(Rc(z)+.055)*math.sin(-1.35),z),.052,.058,(math.cos(-1.35),math.sin(-1.35),0))
            f=lambda u,v,e=0:pe_(.44+.33*v,(u*2-1)*1.6,.016+e); pele(f,20,12,s.mat(esc(a,.25),'pano'),esp=.02,sub=1); s.costura([f(i/30,.06,.022) for i in range(31)]); s.tem('espinho') and [s.botao(pe_(.52+.09*i,-.9,.05),.030,(0,-1,.6)) for i in range(3)]; jc=(-.03,-.33,.97); jn=(0,-1,0)
        elif mt=='pele':
            for z in (.26,.40,.54,.68): L2=[((Rc(z)+.02)*math.cos(q),(Rc(z)+.02)*math.sin(q),z+.045*math.cos(q)) for q in [2*pi*i/48 for i in range(49)]]; s.cinta(L2,nn(49),.036,mix('#40240f',b,.2),False)
            for z,k in ((.86,.34),(1.0,.30)): s.pelo([(((.27)*math.cos(q),.27*math.sin(q),z),(math.cos(q),math.sin(q),.1)) for q in [2*pi*i/22 for i in range(22)]],k,mix(a,'#fff2dc',(z-.8)*.6),46,(0,0,-1),.85)
            if s.tem('dente','espinho') or s.v==1: [s.ponta((.70,-.11+.11*i,.09),(1,0,-.1),.17,.034) for i in range(3)]
            jc=(-.05,-.30,.52); jn=(-.2,-1,0)
        else:
            pele(cano,70,10,s.mat(b,'pano'),fecha=True,esp=.035,sub=1); s.tubo([cano(i/80,1,.01) for i in range(80)],.022,c,'metal',fecha=True); s.tubo([cano(i/50,0,.01) for i in range(50)],.026,c,'metal',fecha=True)
            s.tubo([((Rc(z)+.018)*math.cos(q),(Rc(z)+.018)*math.sin(q),z) for q,z in [(-2.9+2.6*i/30,.52-.26*(i/30)**1.6) for i in range(31)]],.020,c,'metal'); s.tr>1 and s.tubo([pe_(.12+.60*i/24,-1.35,.012) for i in range(25)],.015,c,'metal'); bico and s.ponto((.90,0,.43),.055,c); jc=(-.05,-.255,.46); jn=(-.2,-1,0)
            [s.tubo([((Rc(z)+.004)*math.cos(q),(Rc(z)+.004)*math.sin(q),z) for z in [.40+.42*i/10 for i in range(11)]],.010,esc(a,.4),'pano') for q in (-2.2,-1.3,-.6)]
        s.gema(jc,.075,jn) if s.tem('gema','coroa') else (s.tr or mt=='pele') and mt!='couro' and s.botao(jc,.07,jn)
        if s.tem('asa') or (s.tem('coroa') and mt=='tecido'): s.asa((-.16,-.26,.52),-1,.48)
        if s.tem('chifre') or (s.tem('espinho') and mt in('placas','tecido')): s.ponta((-.22,-.06,.42),(-1,-.1,.35),.34,.055,OSSO if s.tem('chifre') else c,.35,papel='osso' if s.tem('chifre') else 'metal')
        if s.tem('pena'): s.pena((-.20,-.24,.92),(-.55,-.1,-.55),(-.3,-1,0),.52,.085,cla(b,.33),.15)
        if s.tem('folha'): s.folha((-.16,-.28,.92),(-1,-.1,-.05),(-.2,-1,.2),.30), s.folha((-.16,-.28,.92),(-.5,-.1,-.9),(-.2,-1,.2),.27,'#6f9a48')
        if s.tem('dente') and mt!='pele': [s.ponta(((.335)*math.cos(q),.335*math.sin(q),.86),(0,0,-1),.13,.024) for q in [-2.9+i*.38 for i in range(8)]]
        if s.tem('corrente'): s.corrente([((Rc(.74)+.07)*math.cos(q),(Rc(.74)+.07)*math.sin(q),.74-.07*math.sin((q+pi)*1.0)) for q in [-pi+i*pi/14 for i in range(15)]],.036)
        if s.tem('pluma') and mt=='placas': s.pena((-.20,-.24,.98),(-.6,-.1,.4),(-.3,-1,0),.42,.075,b,.2)
    a=novos(um); grupo(a,Matrix.Translation((.20,-1.2,-.16))@Matrix.Rotation(math.radians(-20),4,'Z')); A,Bc,C_=esc(A,.20),esc(Bc,.20),esc(C_,.15)
    a=novos(um); grupo(a,Matrix.Translation((-.30,.6,.12))@Matrix.Rotation(math.radians(-20),4,'Z')); return dict(incl=10,folga=1.05)
def contorno_f(F):
    n=len(F); out=[]
    for i in range(n):
        a=[(F[i-1][k]+F[i][k])/2 for k in (0,1)]; b=[(F[(i+1)%n][k]+F[i][k])/2 for k in (0,1)]
        for j in range(4): u=j/4; out.append(tuple((1-u)**2*a[k]+2*u*(1-u)*F[i][k]+u*u*b[k] for k in (0,1)))
    return out
def faz(id):
    s=Arm(id); sl=id.split('-')[0]; m=s.d['m']
    r={'head':dict(placas=cabeca_placas,couro=cabeca_couro,pele=cabeca_pele,tecido=cabeca_tecido)[m],'chest':dict(placas=peito_placas,couro=peito_couro,pele=peito_pele,tecido=peito_tecido)[m],'shoulders':ombro,'hands':mao,'legs':perna,'feet':pe}[sl](s); foto(id,**r)
if __name__=='__main__':
    for id in _av[2].split(','):
        t0=time.time(); novo()
        try: faz(id); print(id,round(time.time()-t0,1),'s',flush=True)
        except Exception as e: import traceback; print('ERRO',id,traceback.format_exc()[-600:],flush=True)
