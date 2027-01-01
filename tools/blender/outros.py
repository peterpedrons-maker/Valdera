# python outros.py pecas.json id,id... : tudo que não é arma nem armadura (runas, frascos, joias, comida, materiais dos ofícios e ferramentas)
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import armaduras; from armaduras import *
import shapely
OURO_='#e0ac3e'; PRATA='#c2ccd8'
class O(Arm):
    def __init__(s,id,c=OURO_,g='#e0304a'):
        s.n=id; s.a=s.b=s.c=c; s.g=g; s.o=[]; s.M={}; s.foco=[]; s.tr=2; s.v=0; s.rnd=random.Random(zlib.crc32(id.encode())); s.t=dict(x=g,orbe=dict(core='-'),brilho={c:1},g=c,gd=c,w='-',r=c,r2=c,gasto=0); s.tira='#5a341c'; s.k0='#5a3a22'; s.d=dict(m='')
    def mat(s,h,papel=None):
        if papel=='luz' and (h,papel) not in s.M: H,S,V_=hsv(h); s.M[(h,papel)]=mat(cor(H,S,V_*.8),0,.4,0,brilho=(cor(H,min(1,S*1.12),1),.95),escuro=.8) # a cor do símbolo diz o que ele faz: não pode estourar pra outra
        return Arm.mat(s,h,papel)
    def ouro(s,c): s.c=c; s.t['brilho'][c]=1
def circ(r,n=32,a0=0,k=1): return [(r*math.cos(a0+2*pi*i/n),k*r*math.sin(a0+2*pi*i/n)) for i in range(n)]
def rocha(s,c,r,h,papel='pedra',cortes=16,k=(1,1,1),dentro=(.70,.95)):
    bm=bmesh.new(); bmesh.ops.create_icosphere(bm,subdivisions=3,radius=1)
    for _ in range(cortes):
        d=V((s.rnd.gauss(0,1),s.rnd.gauss(0,1),s.rnd.gauss(0,1))).normalized(); q=bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=d*s.rnd.uniform(*dentro),plane_no=d,clear_outer=True); bmesh.ops.holes_fill(bm,edges=[e for e in q['geom_cut'] if isinstance(e,bmesh.types.BMEdge)])
    for v in bm.verts: v.co=V((c[0]+v.co.x*r*k[0],c[1]+v.co.y*r*k[1],c[2]+v.co.z*r*k[2]))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('r'); bm.to_mesh(me); bm.free(); o=poe(me,papel if not isinstance(papel,str) else mpedra(s,h) if papel=='pedra' else s.mat(h,papel)); [setattr(f,'use_smooth',False) for f in me.polygons]; return o
def mpedra(s,h,rug=.72):
    k=('pedra',h)
    if k not in s.M: H,S,V_=hsv(h); s.M[k]=mat(cor(H,min(1,S*1.2),V_*.95),0,rug,.8,14,.6,escuro=.12,tipo='pedra')
    return s.M[k]
def cristal(s,p,d,L,r,h,n=6,ponta=.35):
    p=V(p); d=V(d).normalized(); q=d.to_track_quat('Z','Y').to_matrix(); a0=s.rnd.random(); R=[(r*.72,0),(r,L*(1-ponta)),(0.001,L)]; VV=[tuple(p+q@V((a*math.cos(a0+2*pi*i/n)*(1+.12*(i%2)),a*math.sin(a0+2*pi*i/n),z+(r*.5*((i*7)%3-1)*.3 if a==r else 0)))) for a,z in R for i in range(n)]
    me=bpy.data.meshes.new('x'); me.from_pydata(VV,[],[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(2) for i in range(n)]+[tuple(range(n))[::-1]]); me.validate(); o=poe(me,s.mat(h,'gema')); [setattr(f,'use_smooth',False) for f in me.polygons]; return o
def lapidada(s,c,r,h,n=(0,-1,0)): # pedra facetada: mesa, coroa e pavilhão
    R=[(.0,.42),(.56,.42),(.86,.26),(1.0,.02),(.55,-.45),(.0,-.72)]; N=8; q=V(n).normalized().to_track_quat('Z','Y').to_matrix(); VV=[tuple(V(c)+q@V((a*r*math.cos(2*pi*(i+.5*(j%2))/N),a*r*math.sin(2*pi*(i+.5*(j%2))/N),z*r))) for j,(a,z) in enumerate(R) for i in range(N)]; F=[]
    for j in range(5):
        for i in range(N):
            a,b,c1,d=j*N+i,j*N+(i+1)%N,(j+1)*N+(i+1)%N,(j+1)*N+i
            F+=[(a,b,d),(b,c1,d)] if j%2==0 else [(a,b,c1),(a,c1,d)]
    me=bpy.data.meshes.new('g'); me.from_pydata(VV,[],F); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=poe(me,s.mat(h,'gema')); [setattr(f,'use_smooth',False) for f in me.polygons]; return o
def aceso(s,P,r,h,y,fecha=False): s.tubo([(x,y,z) for x,z in P],r,h,'luz',fecha=fecha)
def cheio(s,P,h,y,e=.03): placa(P,[s.mat(h,'luz')]*2,[(.004,e,0)],lambda p:(p[0],y-p[1],p[2]),.002)
ESCUDO=[(-.26,.30),(0,.35),(.26,.30),(.26,.02),(.17,-.20),(0,-.34),(-.17,-.20),(-.26,.02)]; CORACAO=[(.30*math.sin(q)**3*1.0,.02+.019*(13*math.cos(q)-5*math.cos(2*q)-2*math.cos(3*q)-math.cos(4*q))) for q in [2*pi*i/40 for i in range(40)]]
OLHO=[(-.34+.68*i/16,.20*math.sin(pi*i/16)) for i in range(17)]+[(.34-.68*i/16,-.20*math.sin(pi*i/16)) for i in range(1,16)]; ESPADA=[(0,.40),(.055,.30),(.055,-.10),(.17,-.10),(.17,-.17),(.055,-.17),(.055,-.33),(-.055,-.33),(-.055,-.17),(-.17,-.17),(-.17,-.10),(-.055,-.10),(-.055,.30)]
estrela=lambda n,a,b,x=0,z=0:[(x+(a if i%2==0 else b)*math.sin(i*pi/n),z+(a if i%2==0 else b)*math.cos(i*pi/n)) for i in range(2*n)]; desl=lambda P,x,z,k=1:[(a*k+x,b*k+z) for a,b in P]
def simbolo(s,k,y):
    c={'atk':'#a8f060','hpMax':'#a8f060','def':'#a8f060','acc':'#6ac8ff','mres':'#6ac8ff','hpRegen':'#6ac8ff','moveSpd':'#6ac8ff','block':'#6ac8ff','eva':'#c880ff','atkSpd':'#c880ff','pen':'#c880ff','atkPct':'#ffa030','critDmg':'#ffa030','skillDmg':'#ffa030','critRate':'#ff5a48','critCap':'#ff5a48','sol':'#ffcf50','mira':'#6ac8ff'}[k]; r=.030; L=lambda P,f=False,w=r:aceso(s,P,w,c,y,f)
    if k=='atk': cheio(s,ESPADA,c,y)
    elif k=='hpMax': cheio(s,CORACAO,c,y)
    elif k=='def': cheio(s,ESCUDO,c,y)
    elif k in('acc','mira'): L(circ(.25),True); L(circ(.07,12),True); [L([(math.cos(q)*.17,math.sin(q)*.17),(math.cos(q)*.37,math.sin(q)*.37)]) for q in (0,pi/2,pi,3*pi/2)]
    elif k=='mres': L(ESCUDO,True); cheio(s,estrela(5,.15,.065,0,.03),c,y)
    elif k=='hpRegen': L(CORACAO,True); cheio(s,[(-.04,.16),(.04,.16),(.04,.06),(.14,.06),(.14,-.02),(.04,-.02),(.04,-.12),(-.04,-.12),(-.04,-.02),(-.14,-.02),(-.14,.06),(-.04,.06)],c,y)
    elif k=='moveSpd': [L([(-.30+.06*i,z)]+[(.12+.10*math.sin(q)+.05*i,z+.07-.07*math.cos(q)) for q in [j*.42 for j in range(10)]]) for i,z in enumerate((.12,-.04,-.20))]
    elif k=='block': L(ESCUDO,True); cheio(s,[(-.04,.22),(.04,.22),(.04,.09),(.15,.09),(.15,.01),(.04,.01),(.04,-.18),(-.04,-.18),(-.04,.01),(-.15,.01),(-.15,.09),(-.04,.09)],c,y)
    elif k=='eva': P=[(-.24+.50*u,-.30+.62*u) for u in [i/14 for i in range(15)]]; w=lambda u:.13*math.sin(pi*min(1,u*1.05))**.7 if u>0 else 0; cheio(s,[(a-.78*w(i/14),b+.62*w(i/14)) for i,(a,b) in enumerate(P)]+[(a+.78*w(i/14),b-.62*w(i/14)) for i,(a,b) in list(enumerate(P))[::-1][1:-1]],c,y,.02); s.tubo([(a,y-.03,b) for a,b in P],.014,'#5a3a78','pano')
    elif k=='atkSpd': cheio(s,[(.10,.38),(-.18,-.02),(-.03,-.02),(-.10,-.36),(.20,.08),(.04,.08)],c,y)
    elif k=='pen': L(ESCUDO,True); cheio(s,[(.30,.38),(.33,.33),(-.16,-.22),(-.26,-.30),(-.21,-.18)],c,y,.04); 
    elif k=='atkPct': cheio(s,desl(ESPADA,-.13,0,.92),c,y); cheio(s,[(.17,.32),(.31,.12),(.22,.12),(.22,-.28),(.12,-.28),(.12,.12),(.03,.12)],c,y)
    elif k=='critDmg': cheio(s,estrela(8,.36,.16),c,y)
    elif k=='skillDmg': cheio(s,[tuple(p) for p in suave([(0,.40),(.10,.22),(.22,.06),(.23,-.14),(.10,-.30),(-.08,-.31),(-.22,-.18),(-.22,.0),(-.13,.12),(-.09,.02),(-.05,.20),(0,.40)],44)][:-1],c,y)
    elif k in('critRate','critCap'):
        z=0 if k=='critRate' else -.08; L([(a,b+z) for a,b in OLHO],True); cheio(s,desl(circ(.095,18),0,z),c,y); k=='critCap' and cheio(s,[(0,.40),(.15,.22),(.06,.22),(.0,.29),(-.06,.22),(-.15,.22)],c,y)
    elif k=='sol': cheio(s,circ(.13,20),c,y); [cheio(s,[(math.cos(q-.13)*.18,math.sin(q-.13)*.18),(math.cos(q+.13)*.18,math.sin(q+.13)*.18),(math.cos(q)*.36,math.sin(q)*.36)],c,y) for q in [i*pi/4 for i in range(8)]]
def T3(nv,a,b,c): return {'baixo':a,'medio':b,'alto':c}[nv]
def runa(s,k,nv):
    h=T3(nv,'#8a867a','#4a72b8','#b0583c'); F=[(-.50,.60),(-.2,.70),(.22,.68),(.52,.56),(.56,.1),(.50,-.50),(.18,-.68),(-.24,-.70),(-.52,-.54),(-.57,.05)]; P=contorno_f(F); m=mpedra(s,h); m2=mpedra(s,esc(h,.35))
    placa(P,[m,m,m2],[(.07,.17,0),(.055,.19,0),(.035,.135,1)],lambda p:(p[0],-p[1],p[2]),.05); simbolo(s,k,-.145)
    for sg in (-1,1): s.tubo([(sg*(.30+.0*i),-.186,.52-.04*i) for i in range(3)],.012,esc(h,.6),'pano')
    if nv!='baixo': [s.ponto((x,-.175,z),.045,PRATA if nv=='medio' else OURO_) for x,z in ((-.40,.50),(.42,.48),(.40,-.47),(-.41,-.46))]
    return dict(giro=-16,incl=8,folga=1.14)
def vidro():
    vid=bpy.data.materials.new('v'); vid.use_nodes=True; T=vid.node_tree; N=T.nodes; L=T.links; out=N['Material Output']; gl=N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.04; tr=N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.88,.96,.97,1); fr=N.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value=.32; mr=N.new('ShaderNodeMapRange'); L.new(fr.outputs['Facing'],mr.inputs[0]); mr.inputs[3].default_value=.07; mr.inputs[4].default_value=.75; mx=N.new('ShaderNodeMixShader'); L.new(mr.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0]); return vid
def liquido(h,zt):
    H,S,V_=hsv(h); m=mat(cor(H,min(1,S*1.1),V_*.55),0,.12,.1,3,0,brilho=(h,1.15),coat=.6); T=m.node_tree; g=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); T.links.new(g.outputs['Object'],sx.inputs[0]); n=T.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.6; n.inputs['Distortion'].default_value=2.2; T.links.new(g.outputs['Object'],n.inputs['Vector']); a=T.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; T.links.new(n.outputs[0],a.inputs[0]); a.inputs[1].default_value=.55; T.links.new(sx.outputs[2],a.inputs[2]); q=T.nodes.new('ShaderNodeValToRGB'); T.links.new(a.outputs[0],q.inputs[0]); e=q.color_ramp.elements; e[0].position=.25*zt; e[0].color=lin(cor(H,min(1,S*1.1),.30)); e[1].position=min(1,1.25*zt); e[1].color=lin(cor(H+.015,S*.95,1)); w=e.new(.75*zt); w.color=lin(cor(H,min(1,S*1.1),.72)); T.links.new(q.outputs[0],T.nodes['Principled BSDF'].inputs['Emission Color']); return m
def frasco(s,h,nivel,reto=False,metal=OURO_,estrela_=None):
    s.ouro(metal); rolha=mat('#b07a48',0,.8,.4,18,.8); corda='#c9a870'
    if reto:
        q=lambda r,n=64:lambda u:(lambda a:(lambda c,s_:(math.copysign(abs(c)**.42,c)*r,math.copysign(abs(s_)**.42,s_)*r*.72))(math.cos(a),math.sin(a)))(2*pi*u)
        pr=[(.0,-.02),(.44,-.02),(.50,.05),(.50,.86),(.44,.98),(.20,1.06),(.19,1.36),(.27,1.41),(.27,1.48),(.2,1.50)]; f=lambda u,v,P=pr,k=1:(lambda i:(lambda r,z:(q(r)(u)[0]*k,q(r)(u)[1]*k,z))(*P[i]))(min(len(P)-1,round(v*(len(P)-1)))); pele(f,64,len(pr),vidro(),fecha=True)
        zt=.74; lp=[(.0,.03),(.42,.03),(.465,.09),(.465,zt),(.0,zt+.002)]; pele(lambda u,v:f(u,v,lp),64,5,liquido(h,zt),fecha=True); raio=lambda z:.50; nz=.0; topo=1.50; yb=-.36
    else:
        per=suave([(.0,-.02),(.42,.0),(.66,.18),(.74,.5),(.62,.84),(.34,1.06),(.2,1.2),(.19,1.5),(.27,1.56),(.27,1.64),(.2,1.66)],70); torno(per,vidro(),n=72); dn=[(r*.93,z+.03) for r,z in suave([(.0,-.02),(.42,.0),(.66,.18),(.74,.5),(.66,.78)],40)]; torno(dn+[(dn[-1][0]*.6,dn[-1][1]+.004),(0,dn[-1][1]+.004)],liquido(h,.8),n=72); topo=1.66; yb=-.70
    dz=topo-1.66; bo=mat(cla(h,.55),0,.1,0,brilho=(cla(h,.35),1.0),coat=1)
    for x,z,r in ((-.3,.56,.045),(-.12,.64,.03),(.26,.60,.05),(.36,.40,.03),(-.36,.32,.035),(.1,.66,.04),(.2,.24,.028)):
        k=.42 if reto else .72; bola((x*(.9 if reto else 1),-(.345 if reto else .69*math.sqrt(max(.05,1-(x/.72)**2-((z-.5)/.6)**2))),z),r,bo)
    torno([(.0,1.42+dz),(.185,1.42+dz),(.2,1.7+dz),(.215,1.86+dz),(.19,1.92+dz),(.0,1.93+dz)],rolha,sub=1)
    if nivel==0:
        for z in (1.24,1.28,1.32): s.tubo([(.225*math.cos(i*pi/20),.225*math.sin(i*pi/20),z+dz+.008*math.sin(i)) for i in range(40)],.026,corda,'pano',fecha=True)
        s.tubo(suave([(.05,-.23,1.26+dz),(.12,-.33,1.12+dz),(.10,yb*.72,.98+dz),(.16,yb*.89,.86+dz)],24),.018,corda,'pano')
    else:
        torno([(.20,1.20+dz),(.25,1.22+dz),(.265,1.27+dz),(.25,1.32+dz),(.20,1.34+dz)],s.mat(metal,'metal'))
        if reto:
            Q=lambda z,e:[(lambda c,q_:(math.copysign(abs(c)**.42,c)*(.50+e),math.copysign(abs(q_)**.42,q_)*(.36+e),z))(math.cos(2*pi*i/60),math.sin(2*pi*i/60)) for i in range(60)]
            for z in (.10,.80): s.tubo(Q(z,.012),.034,metal,'metal',fecha=True)
            for x in (-.42,.42): s.tubo([(x,-.355,.10+.70*i/10) for i in range(11)],.024,metal,'metal')
        else:
            s.tubo([(.745*math.cos(i*pi/40),.745*math.sin(i*pi/40),.5) for i in range(80)],.034,metal,'metal',fecha=True); s.tubo([(.44*math.cos(i*pi/40),.44*math.sin(i*pi/40),0) for i in range(80)],.05,metal,'metal',fecha=True)
            for a in range(8): b=a*pi/4-pi/2+.39; s.tubo([(r*1.015*math.cos(b),r*1.015*math.sin(b),z) for r,z in suave([(.42,.0),(.66,.18),(.742,.5)],20)],.026,metal,'metal')
            if nivel>1: [s.tubo([(r*1.02*math.cos(a*pi/4-pi/2+.39*(1-u)*(1)),r*1.02*math.sin(a*pi/4-pi/2+.39*(1-u)),z) for u,(r,z) in [(i/19,p) for i,p in enumerate(suave([(.745,.5),(.62,.84),(.36,1.05),(.25,1.2)],20))]],.020,metal,'metal') for a in range(8)]
        if nivel>1: s.g=estrela_ or cla(h,.2); s.gema((0,yb-.06,.5) if not reto else (0,-.40,.80),.115)
    if nivel>2 and estrela_: cheio(s,estrela(5,.0+.17,.07,0,.17),'#ffd040',yb-.02 if not reto else -.37)
    return dict(rot=9,incl=13,folga=1.10)
def anel_(s,metal,g,k):
    s.ouro(metal); s.g=g; R=.52; s.tubo([(R*math.cos(q),0,R*math.sin(q)) for q in [2*pi*i/80 for i in range(80)]],.10,metal,'metal',fecha=True)
    for e in (-.062,.062): s.tubo([(R*1.0*math.cos(q),e*1.35,R*math.sin(q)) for q in [2*pi*i/80 for i in range(80)]],.034,cla(metal,.18),'metal',fecha=True)
    for sg in (-1,1): s.tubo([(sg*(R+.10)*math.cos(q),-.03,(R+.10)*math.sin(q)) for q in [.35+.9*i/20 for i in range(21)]],.030,metal,'metal',R=lambda u:.4+1.2*u); [s.barba(lambda u,v,h:(sg*u,-.10-h*.4,v),.40,.30,.085,1,.015)]
    cz=.80; torno([(.10,-.22),(.22,-.10),(.27,.02),(.24,.05),(.18,.0)],s.mat(metal,'metal'),(0,0,cz-.05)); L=novos(lambda:lapidada(s,(0,0,0),.30,g,(0,-.55,1))); grupo(L,Matrix.Translation((0,-.02,cz+.10)))
    for a in range(6): q=a*pi/3+.3; s.ponta((.20*math.cos(q),.20*math.sin(q),cz-.06),(.35*math.cos(q),.35*math.sin(q),1),.32,.038,metal,-.0,papel='metal')
    if k=='critico': [s.ponta((sg*(.27+.10*i),0,.55-.16*i),(sg*(.8+.3*i),0,.8-.35*i),.32-.05*i,.05,metal,papel='metal') for sg in (-1,1) for i in range(3)]
    if k=='mira': s.tubo([(.44*math.cos(q),-.02,cz+.10+.44*math.sin(q)) for q in [2*pi*i/50 for i in range(50)]],.034,metal,'metal',fecha=True); [s.tubo([(.37*math.cos(q),-.02,cz+.10+.37*math.sin(q)),(.54*math.cos(q),-.02,cz+.10+.54*math.sin(q))],.034,metal,'metal') for q in (0,pi/2,pi)]
    if k=='combatente': placa([(-.36,.70),(.36,.70),(.28,.46),(.0,.36),(-.28,.46)],[s.mat('#8b95a4','metal')]*2,[(.03,.13,0)],lambda p:(p[0],-p[1],p[2]),.09); [s.ponto((x,-.14,.60),.036) for x in (-.24,.24)]
    if k=='arcano': [lapidada(s,(sg*.42,-.10,.56),.11,'#48d0f4') and s.tubo([(sg*.42+.12*math.cos(q),-.10,.56+.12*math.sin(q)) for q in [2*pi*i/24 for i in range(24)]],.026,metal,'metal',fecha=True) for sg in (-1,1)]
    if k=='muralha': placa([(-.36,.98),(-.36,.52),(.36,.52),(.36,.98),(.20,.98),(.20,.84),(.10,.84),(.10,.98),(-.10,.98),(-.10,.84),(-.20,.84),(-.20,.98)],[mpedra(s,'#9aa0aa')]*2,[(.02,.17,0)],lambda p:(p[0],-p[1]+.05,p[2]-.04),.12)
    return dict(giro=-26,incl=16,folga=1.10)
def colar_(s,k):
    m=OURO_ if k=='vida' else PRATA; s.ouro(m); g='#d8203a' if k=='vida' else '#2f7cf0'; s.g=g; P=[(.62*math.sin(u),-.02-.10*math.cos(u*.5),.42-.56*math.cos(u)*1.0) for u in [-3.14+6.28*i/42 for i in range(43)]]; P=[(x,y,.42+(.66 if z>.42 else .60)*(z-.42)/.56) for x,y,z in P]
    [s.ponto(p,.050 if i%2 else .036,m) for i,p in enumerate(P)]
    if k=='vida': F=[(x*1.45,z*1.45) for x,z in CORACAO]; z0=-.62
    else: F=[tuple(p) for p in suave([(0,.52),(.12,.24),(.30,-.02),(.30,-.28),(.14,-.44),(0,-.48),(-.14,-.44),(-.30,-.28),(-.30,-.02),(-.12,.24),(0,.52)],44)][:-1]; z0=-.62
    placa(F,[s.mat(g,'gema')]*2,[(.05,.10,0),(.06,.15,0),(.06,.17,0)],lambda p:(p[0],-.08-p[1],p[2]+z0),.01); [setattr(q,'use_smooth',True) for o in bpy.context.scene.objects if o.type=='MESH' and o.name.startswith('o') and len(o.data.polygons)>0 and 0 for q in o.data.polygons]
    s.tubo([(x*1.05,-.09,z*1.05+z0) for x,z in F],.055,m,'metal',fecha=True); s.tubo([(x*1.18,-.07,z*1.18+z0) for x,z in F],.022,m,'metal',fecha=True); s.botao((0,-.14,-.12),.085); s.tubo([(.05*math.cos(q),-.10,-.20+.07*math.sin(q)) for q in [2*pi*i/20 for i in range(20)]],.022,m,'metal',fecha=True)
    [s.ponto((x*1.18,-.10,z*1.18+z0),.036,m) for x,z in F[::5]]; return dict(incl=6,giro=-10,folga=1.08)
def brinco_(s,k):
    m=PRATA if k=='sabio' else OURO_; s.ouro(m)
    def um():
        s.tubo([(.15*math.cos(q),0,.72+.17*math.sin(q)) for q in [-1.2+5.3*i/30 for i in range(31)]],.030,m,'metal'); s.ponto((0,0,.50),.055,m)
        if k=='sabio':
            s.g='#3486f0'; F=[tuple(p) for p in suave([(0,.44),(.10,.24),(.23,.02),(.22,-.20),(.10,-.34),(0,-.36),(-.10,-.34),(-.22,-.20),(-.23,.02),(-.10,.24),(0,.44)],40)][:-1]; placa(F,[s.mat('#2f78f0','gema')]*2,[(.04,.09,0),(.05,.13,0)],lambda p:(p[0],-p[1],p[2]),.01); s.tubo([(x*1.06,-.01,z*1.06) for x,z in F],.036,m,'metal',fecha=True); s.tubo([(-.16+.32*i/12,-.13,.10-.07*math.sin(pi*i/12)) for i in range(13)],.026,m,'metal'); s.ponto((0,0,-.44),.05,m); lapidada(s,(0,-.02,-.62),.13,'#9ad8ff'); [s.ponta((.06*math.cos(q),.06*math.sin(q),-.48),(math.cos(q)*.5,math.sin(q)*.5,-1),.16,.018,m,papel='metal') for q in (0,2.1,4.2)]
        else:
            s.g='#38c070'; F=[(-.26,.36),(-.15,.22),(.15,.22),(.26,.36),(.29,.05),(.17,-.24),(0,-.46),(-.17,-.24),(-.29,.05)]; placa(F,[s.mat('#e8782a','metal')]*2,[(.05,.10,0),(.05,.13,0)],lambda p:(p[0],-p[1],p[2]),.02); placa([(0,-.44),(-.13,-.20),(0,-.10),(.13,-.20)],[s.mat('#f6ead8','osso')]*2,[(.03,.045,0)],lambda p:(p[0],-.11-p[1],p[2]),.01); s.tubo([(x*1.03,-.02,z*1.03) for x,z in F],.030,m,'metal',fecha=True); [s.ponto((sg*.11,-.145,.06),.034,'#1a1010','pano') for sg in (-1,1)]; s.gema((0,-.13,.20),.065); s.ponto((0,-.15,-.40),.035,'#1a1010','pano')
    grupo(novos(um),Matrix.Translation((-.32,-.2,-.08))@Matrix.Rotation(math.radians(7),4,'Y')); grupo(novos(um),Matrix.Translation((.32,.1,.12))@Matrix.Rotation(math.radians(-7),4,'Y')); return dict(incl=4,giro=-10,folga=1.08)
def bracelete_(s,k):
    m=OURO_ if k=='furia' else PRATA; s.ouro(m); s.g='#ff5230' if k=='furia' else '#7fa8e0'; h='#8c2a24' if k=='furia' else '#83868a'; f=lambda u,v,e=0:((.72+e)*math.cos(2*pi*u),(.60+e)*math.sin(2*pi*u),-.20+.40*v); pele(f,90,8,s.mat(h,'metal') if k=='furia' else mpedra(s,h),fecha=True,esp=.06,sub=1)
    for v in (0,1): s.tubo([f(i/90,v,.012) for i in range(90)],.052,m,'metal',fecha=True)
    for v in (.17,.83): s.tubo([f(i/90,v,.012) for i in range(90)],.016,m,'metal',fecha=True)
    for i in range(-2,3): q=.75+i*.105; s.gema(f(q,.5,.035),.088,V(f(q,.5,1))-V(f(q,.5,0)))
    for i in range(-2,2): q=.75+(i+.5)*.105; (s.ponta(f(q,.5,.03),V(f(q,.5,1))-V(f(q,.5,0))+V((0,0,.2)),.17,.04,m,papel='metal') if k=='furia' else s.botao(f(q,.5,.03),.045,V(f(q,.5,1))-V(f(q,.5,0))))
    return dict(incl=22,giro=-8,folga=1.08)
def capa_(s,k):
    a,b,c,g=dict(guardiao=('#2f57a8','#22386e',PRATA,'#38a0f0'),andarilho=('#5f7a3a','#6a4a2c','#c8955c','#e0a030'),arcanista=('#5a2f9a','#382060',OURO_,'#5ae0ff'))[k]; s.a,s.b,s.g=a,b,g; s.ouro(c)
    P=lambda u,v,f=0:(lambda q,r:(math.sin(q)*(r+f)*1.08,-math.cos(q)*(r+f)*.52+.18,.90-1.85*v-.05*math.cos(q*2)*v))((u*2-1)*2.0,.30+.62*v**.85+.10*v*math.cos((u*2-1)*15)); pele(P,120,50,s.mat(a,'pano'),esp=.035,sub=1); s.tubo([P(i/120,1,.012) for i in range(121)],.036,c,'metal'); s.tubo([P(i/120,.94,.012) for i in range(121)],.015,c,'metal'); [s.tubo([P(u,i/40,.01) for i in range(41)],.026,c,'metal') for u in (0,1)]
    G2=lambda u,v,f=0:(lambda q:((.27+.36*v+f)*math.cos(q)*1.05,(.20+.24*v+f)*math.sin(q)+.05,.98-.34*v**1.6-.10*v*max(0,-math.sin(q))))(2*pi*u); pele(G2,80,14,s.mat(b,'pano'),fecha=True,esp=.04,sub=1); s.tubo([G2(i/80,1,.01) for i in range(80)],.032,c,'metal',fecha=True); torno([(.245,.96),(.27,1.0),(.30,1.14),(.33,1.18)],s.mat(b,'pano'),(0,.05,0),k_:=48) if 0 else None; s.tubo([G2(i/80,0,.01) for i in range(80)],.040,c,'metal',fecha=True)
    if k=='andarilho': s.pelo([(G2(.5+.5*i/22,.0,.02),(math.cos(pi+pi*i/22),math.sin(pi+pi*i/22),.6)) for i in range(23)],.22,'#a87a4a',40,(0,0,-1),.7)
    if k=='guardiao': [s.barba(lambda u,v,h:P(u,v,h),.5+sg*.10,.55,.05,sg,.016) for sg in (-1,1)]
    if k=='arcanista': [s.tubo([V(P(u,v,.02))+V((.055*math.cos(w),0,.075*math.sin(w))),V(P(u,v,.02))-V((.055*math.cos(w),0,.075*math.sin(w)))],.013,c,'metal',R=lambda t:.3+1.3*math.sin(t*pi)) for u,v in ((.36,.45),(.62,.55),(.48,.72),(.30,.80),(.70,.82)) for w in (pi/2,pi/6,-pi/6)]
    s.gema((0,-.52,.62),.10); s.corrente([(-.36+.72*i/10,-.44-.06*math.sin(pi*i/10),.70-.10*math.sin(pi*i/10)) for i in range(11) if i not in(4,5,6)],.04,c); return dict(incl=6,giro=-12,folga=1.06)
def tigela(s,h,sopa,nv,pote=False):
    if pote:
        torno(suave([(0,-.42),(.34,-.40),(.62,-.18),(.68,.10),(.58,.28)],30)+[(.62,.31),(.62,.36),(.53,.36),(.52,.28),(.56,.10)],s.mat(h,'metal') if nv!='x' else None,n=64); s.tubo([(.60*math.cos(q),.60*math.sin(q),.34) for q in [2*pi*i/50 for i in range(50)]],.035,cla(h,.1),'metal',fecha=True)
        for sg in (-1,1): s.tubo([(sg*(.62+.16*math.sin(q)),0,.16+.13*math.cos(q)) for q in [pi*i/14 for i in range(15)]],.040,'#3a3438','metal')
        [s.ponto((.66*math.cos(q),.66*math.sin(q),.18),.030,'#c8a060') for q in [-pi/2+i*.42 for i in range(-3,4)]]; r,z=.55,.25
    else:
        torno(suave([(0,-.36),(.26,-.35),(.30,-.28),(.56,-.10),(.74,.16)],30)+[(.77,.20),(.75,.23),(.70,.21),(.66,.14)],s.mat(h,'pano') if 0 else mat(h,0,.35,.4,20,.15,coat=.4),n=64); s.tubo([(.75*math.cos(q),.75*math.sin(q),.21) for q in [2*pi*i/60 for i in range(60)]],.030,T3(nv,'#b88a5a',PRATA,OURO_),'metal' if nv!='baixo' else 'madeira',fecha=True); s.tubo([(.60*math.cos(q),.60*math.sin(q),-.05) for q in [2*pi*i/60 for i in range(60)]],.018,cla(h,.4),'pano',fecha=True); r,z=.69,.14
    H,S,V_=hsv(sopa); cal=mat(sopa,0,.22,.1,6,.5,brilho=(sopa,.22),coat=.8,escuro=.5); pele(lambda u,v:(r*v*math.cos(2*pi*u),r*v*math.sin(2*pi*u),z+.012*math.sin(9*v+4*pi*u)),40,12,cal,fecha=True); R=s.rnd
    for i in range(9): q=i*2.4; d=r*.75*math.sqrt((i+.6)/9.5); c=(d*math.cos(q),d*math.sin(q),z+.02); h2=['#f0dcb0','#e87a2a','#c84030','#f0dcb0','#d8a050'][i%5]; rocha(s,c,.085+.03*R.random(),h2,'pano',9,(1.1,1.1,.75))
    for i in range(7): q=i*2.1+1; d=r*.65*math.sqrt((i+.4)/7.5); s.folha((d*math.cos(q),d*math.sin(q),z+.07),(math.cos(q+1),math.sin(q+1),.15),(0,0,1),.16,'#5aa03a')
    for i in range(3): s.tubo([(-.22+.22*i+.05*math.sin(k*.6+i*2),.05,z+.22+.045*k) for k in range(13)],.020,'#ffffff','fumo' if 0 else 'osso',R=lambda u:math.sin(u*pi)*.9+.05) if 0 else None
    return dict(incl=34,giro=-10,folga=1.08)
def peixe_(s,a,b,assado=False):
    pf=suave([(0,.0),(.10,.12),(.30,.24),(.55,.25),(.80,.15),(1.0,.055)],41); w=lambda v:(lambda k:(lambda i:pf[i][1]+(pf[min(40,i+1)][1]-pf[i][1])*(k-i))(min(40,int(k))))(v*40)*1.22; X=lambda v:.70-1.30*v; yy=.40
    f=lambda u,v,e=0:(X(v),(w(v)*yy+e)*math.cos(2*pi*u),(w(v)+e)*math.sin(2*pi*u)*(1.08 if math.sin(2*pi*u)<0 else 1)+.03*math.sin(v*3)); m=s.mat(a,'metal') if not assado else mat(a,0,.4,.6,16,.8,coat=.4); H,S,V_=hsv(a)
    if not assado: m=mat(cor(H,S*1.1,min(1,V_*1.05)),.55,.28,.4,20,.15,escuro=.2,coat=.5)
    me=pele(f,48,60,m,fecha=True); mb=mat(b,.3 if not assado else 0,.35,.3,20,.15,coat=.4); me.data.materials.append(mb)
    for p in me.data.polygons:
        z=p.center.z; x=(.70-p.center.x)/1.30; p.material_index=1 if z<-.35*w(max(0,min(1,x))) else 0
    if not assado: # escamas
        for i in range(11):
            for j in range(6):
                v=.30+.058*i; q=.25+(-.20+.062*j+(.037 if i%2 else 0)); c=f(.5-(-.07+.042*j+(.021 if i%2 else 0)),v,.004); c=(c[0],-abs(c[1]),c[2]); s.tubo([(c[0]+.030*math.cos(t),c[1]-.004,c[2]+.034*math.sin(t)) for t in [-1.5+3.0*k/6 for k in range(7)]],.0045,esc(a,.35),'pano')
    def nada(P,h): placa(P,[mat(h,.2 if not assado else 0,.45,.3,30,.4,coat=.3)]*2,[(.02,.022,0)],lambda p:(p[0],-p[1],p[2]),.006)
    fc=esc(a,.15); nada([tuple(p) for p in [(-.54,.05),(-.80,.32),(-.90,.34),(-.78,.0),(-.90,-.30),(-.80,-.28),(-.54,-.04)]],fc); nada([(.28,.22),(.10,.42),(-.12,.40),(-.24,.20)],fc); nada([(.02,-.24),(-.14,-.40),(-.24,-.36),(-.20,-.20)],fc)
    [s.tubo([(-.58,-.02,sg*.03),(-.84,-.025,sg*.28*k)],.007,esc(a,.45),'pano') for sg in (-1,1) for k in (.4,.7,1)]; [s.tubo([(.20-.09*i,-.02,.22),(.08-.08*i,-.025,.38)],.007,esc(a,.45),'pano') for i in range(4)]
    L=novos(lambda:placa([(0,.02),(-.20,.10),(-.26,.0),(-.20,-.10),(0,-.04)],[mat(fc,.2,.45,.3)]*2,[(.02,.02,0)],lambda p:(p[0],-p[1],p[2]),.005)); grupo(L,Matrix.Translation((.24,-.115,-.04))@Matrix.Rotation(math.radians(-20),4,'Z')@Matrix.Rotation(math.radians(25),4,'Y'))
    s.tubo([(.40-.05*math.sin(t),-.085-.02*math.cos(t),.16*math.cos(t)*1.0) for t in [pi*i/14 for i in range(15)]],.012,esc(a,.4),'pano'); bola((.55,-.068,.055),.040,mat('#f4ecc8',0,.15,0,coat=1)); bola((.558,-.098,.055),.022,mat('#0a0808',0,.1,0,coat=1)); s.tubo([(.70,-.01,-.015),(.62,-.05,-.035),(.57,-.065,-.02)],.009,esc(a,.6),'pano')
def disco_corda(s,h,g,nv,raro):
    for i,(R,z) in enumerate(((.52,-.10),(.55,.0),(.50,.10),(.46,.03),(.58,-.05))):
        for f in (0,pi): s.tubo([(R*math.cos(q)+.020*math.cos(q*26+f)*math.cos(q),-.06*(i-2)+.022*math.sin(q*26+f),R*math.sin(q)+z*.3+.020*math.cos(q*26+f)*math.sin(q)) for q in [2*pi*j/260 for j in range(260)]],.034,h if f else cla(h,.25),'metal' if raro else 'pano',fecha=True)
    s.cinta([(.52+.12*math.cos(q)*1.0,.16*math.sin(q)-.02,.12-.0*q) for q in [2*pi*i/24 for i in range(25)]],[(math.cos(q),math.sin(q),0) for q in [2*pi*i/24 for i in range(25)]],.11,'#7a4a2a'); s.ponto((.55,-.20,.12),.04,OURO_); s.tubo(suave([(.42,-.12,-.38),(.30,-.16,-.62),(.44,-.18,-.80),(.62,-.16,-.84)],24),.034,h,'pano',R=lambda u:1-.6*u)
    if raro: s.ouro(OURO_); s.g=g; s.tubo([(.36*math.cos(q),-.02,.36*math.sin(q)) for q in [2*pi*i/40 for i in range(40)]],.02,OURO_,'metal',fecha=True); bola((0,-.05,0),.22,s.mat(g,'gema')); [s.tubo([(.20*math.cos(q),-.03,.20*math.sin(q)),(.44*math.cos(q),-.03,.44*math.sin(q))],.022,OURO_,'metal') for q in [pi/4+i*pi/2 for i in range(4)]]
    return dict(incl=10,giro=-16,folga=1.08)
# espécie: {grau: (dorso, barriga, comprimento, altura, o que só ela tem)}
PEIXES=dict(
 peixeb=dict(cru=('#8ab0a0','#f0ead0',.72,1.25,''),baixo=('#6a7a3a','#d8d0a0',1.12,.86,'dente risca'),medio=('#b07a4a','#f4e4c0',1.0,.92,'risca'),frio=('#e0b020','#fff0b0',1.06,1.04,'risca'),alto=('#3a4a44','#c8b878',.92,1.38,''),topo=('#7a8a9a','#f0f0ec',1.22,.84,'bigode longo')),
 peixec=dict(cru=('#5a4a3a','#b8a078',.94,.92,'bigode pinta'),baixo=('#a89a78','#f0e8d0',1.06,.80,'bigode'),medio=('#a8b4c0','#f4f6f8',1.0,1.12,''),frio=('#b85a3a','#ffd8a0',.84,1.44,''),alto=('#3a3e44','#f0c040',1.10,1.0,'bigode pinta'),topo=('#4a5a3a','#a8a860',1.34,.56,'longo')),
 peixer=dict(cru=('#f0c030','#fff4c0',.94,1.06,''),baixo=('#2a2a34','#8a7a9a',1.14,.90,'dente'),medio=('#ffa010','#fff0a0',1.10,1.10,'risca'),frio=('#2a7ae0','#c0e8ff',1.08,1.06,'risca'),alto=('#e02a2a','#ffc8a8',1.20,.96,''),topo=('#e8eef4','#ffffff',1.18,1.04,'bigode')),
 lenda=dict(cru=('#9ac8e8','#fff0d0',1.18,1.12,'coroa'),baixo=('#4a5a2a','#c0b070',1.18,1.12,'coroa dente risca'),medio=('#ffc020','#fff8c0',1.18,1.12,'coroa risca'),frio=('#5a6a7a','#d0d8e0',1.18,1.12,'coroa bigode pinta'),alto=('#8a1a2a','#f0b090',1.18,1.12,'coroa'),topo=('#2a2a5a','#a090e0',1.18,1.12,'coroa bigode longo')))
def horta(s,k): # o que se planta no terreno próprio, a farinha do moinho e os pratos da horta
    R=s.rnd; Mt=lambda p,rx=0,ry=0,rz=0,e=1:Matrix.Translation(p)@Matrix.Rotation(rz,4,'Z')@Matrix.Rotation(ry,4,'Y')@Matrix.Rotation(rx,4,'X')@Matrix.Scale(e,4)
    if k=='trigo-cru': # feixe amarrado: hastes, espigas de grão e as barbas
        def pe(a,h,y):
            s.tubo(suave([(a*.25,y,-.95),(a*.10,y,-.25),(a*.62,y,h*.55),(a*1.05,y-.02,h)],20),.022,'#d8a83c','osso')
            d=V((a*.55,0,1)).normalized(); b=V((a*.92,y-.02,h-.24))
            for i in range(6):
                for sg in (-1,1): c=b+d*(.095*i); rocha(s,(c.x+sg*.055,c.y,c.z),.075,'#e8b43c',mat('#e6ac34' if i%2 else '#f2c658',0,.45,.4,12,.3,coat=.3),8,(.8,.8,1.35),(.86,1)); s.tubo([tuple(c+V((sg*.05,0,.03))),tuple(c+V((sg*.16,-.02,.24)))],.008,'#f6dc8a','osso')
        for i,(a,h,y) in enumerate([(-.62,.52,.10),(-.34,.74,.04),(-.02,.86,.10),(.30,.76,.02),(.60,.54,.10),(-.18,.60,-.10),(.16,.62,-.12),(.44,.44,-.06),(-.48,.38,-.06)]): pe(a,h,y)
        s.tubo([(.17*math.cos(q),.14*math.sin(q),-.30) for q in [2*pi*i/30 for i in range(30)]],.050,'#b3202a','pano',fecha=True); s.tubo(suave([(.02,-.17,-.30),(.18,-.20,-.44),(.14,-.18,-.62)],12),.030,'#b3202a','pano'); return dict(incl=8,giro=0,rot=8,folga=1.05)
    if k=='milho-baixo': # espiga com a palha aberta
        torno(suave([(0,-.80),(.24,-.72),(.30,-.30),(.27,.25),(.16,.68),(0,.82)],40),mat('#d89a20',0,.5,.3,12,.3),n=32)
        for j in range(15):
            z=-.62+.092*j; r=.285 if z<-.1 else .285-.17*((z+.1)/.9)**1.6; n=12
            for i in range(n): q=2*pi*(i+.5*(j%2))/n; bola((r*math.cos(q),r*math.sin(q),z),.068*(1 if z<.2 else .82),mat('#f6c030' if (i+j)%5 else '#ffdc6a',0,.25,.2,10,.15,coat=.8))
        for q,a,t in ((-2.5,.30,'#7cae3e'),(-.6,.34,'#8cbc48'),(1.4,.30,'#6a9c34'),(-1.55,.16,'#a4cc5c')): pele(lambda u,v:(lambda g,r,z:(r*math.cos(g),r*math.sin(g),z))(q+(u*2-1)*(.62*math.sin(pi*(.18+.82*(1-v)))),.30+a*v**2.2,-.92+1.30*v-.22*v**3),14,24,mat(t,0,.5,.4,12,.5),esp=.02)
        torno([(0,-1.02),(.09,-1.0),(.11,-.84),(.20,-.74),(0,-.70)],mat('#7a9a3a',0,.6,.4,12,.4)); return dict(incl=10,giro=0,rot=24,folga=1.05)
    if k=='batata-medio':
        for c,r,e,h in (((-.36,.06,-.12),.46,(1.18,.92,.86),'#c8934e'),((.38,-.06,-.16),.42,(1.05,.95,.92),'#d6a460'),((.02,-.20,.34),.40,(1.20,.9,.86),'#dcae6a')):
            pele(lambda u,v:(lambda q,f:(c[0]+r*e[0]*(1+.07*math.sin(3*q+c[0]*9)+.05*math.sin(5*f))*math.sin(f)*math.cos(q),c[1]+r*e[1]*math.sin(f)*math.sin(q),c[2]+r*e[2]*(1+.05*math.sin(2*q+c[2]*7))*math.cos(f)))(2*pi*u,.001+pi*.998*v),44,26,mat(h,0,.62,.6,20,.5,coat=.12),fecha=True)
            for i in range(7): q=i*2.4; u=(math.cos(q)*.75,-.62,math.sin(q)*.6); bola((c[0]+u[0]*r*e[0]*.92,c[1]+u[1]*r*e[1]*1.05,c[2]+u[2]*r*e[2]*.95),.026,mat('#7a4e22',0,.8,.3,10,.3))
        [s.folha((.10+.06*d,-.10,.66),(d,-.1,.8),(0,-1,.2),.34,'#5aa03a') for d in (-.9,0,.9)]; return dict(incl=14,giro=-8,folga=1.06)
    if k=='cenoura-frio':
        def um(h):
            torno(suave([(0,-.98),(.05,-.86),(.15,-.40),(.24,.10),(.27,.34),(.20,.46),(0,.47)],44),mat(h,0,.42,.5,14,.4,coat=.35),n=36); [s.tubo([((.07+.19*((z+.9)/1.2))*math.cos(q),(.07+.19*((z+.9)/1.2))*math.sin(q),z) for q in [a0+.18*i for i in range(7)]],.010,esc(h,.3),'pano') for z,a0 in ((-.6,-2.2),(-.34,-1.2),(-.12,-2.6),(.10,-1.7),(.26,-2.4))]
            for i in range(7): q=i*.9; P=suave([(.04*math.cos(q),.04*math.sin(q),.44),(.14*math.cos(q),.14*math.sin(q),.72),(.34*math.cos(q),.30*math.sin(q),.98)],12); s.tubo(P,.020,'#5a9a34','osso'); [s.folha(P[j],(math.cos(q+sg),math.sin(q+sg)*.6,.6),(0,-1,.3),.20,'#58a838') for j in (6,8,11) for sg in (-.8,.8)]
        L=novos(lambda:um('#ec7a22')); grupo(L,Mt((.16,.10,0),ry=math.radians(-20))); L=novos(lambda:um('#f58c30')); grupo(L,Mt((-.14,-.20,-.06),ry=math.radians(22),e=.96)); return dict(incl=8,giro=0,folga=1.03)
    if k=='repolho-alto':
        bola((0,0,0),.52,mat('#b8e088',0,.5,.4,12,.4,coat=.2))
        for n_,r,el,t,q0 in ((5,.56,.55,'#b0dc80',.3),(6,.66,.12,'#8cc862',0),(7,.76,-.32,'#5ea04a',.5)):
            for i in range(n_):
                q=q0+2*pi*i/n_; L=novos(lambda:(pele(lambda u,v:(lambda a,b:(r*math.sin(a)*math.cos(b),-r*math.cos(a)*math.cos(b)-(.10*v**3 if n_==7 else .03*v**3),r*math.sin(b)+.025*math.sin(u*22)*v))((u*2-1)*(.72*math.sin(pi*(.22+.70*v))**.7),-.62+1.50*v),22,20,mat(t,0,.5,.4,12,.5,coat=.15),esp=.02),[s.tubo([(r*1.01*math.sin(a*(.2+.8*w_)*1.0),-r*1.02*math.cos(a*(.2+.8*w_))*math.cos(-.5+1.2*w_),r*1.02*math.sin(-.5+1.2*w_)) for w_ in [j/8 for j in range(9)]],.014,cla(t,.45),'osso') for a in (-.42,-.2,0,.2,.42)])); grupo(L,Matrix.Rotation(q,4,'Z')@Matrix.Rotation(-el*.5,4,'X'))
        return dict(incl=26,giro=-10,folga=1.05)
    if k=='abobora-topo':
        for i in range(10): q=2*pi*i/10; L=novos(lambda:bola((0,0,0),.40,mat('#e87a1c' if i%2 else '#f08a28',0,.38,.5,14,.35,coat=.45))); grupo(L,Matrix.Translation((.40*math.cos(q),.40*math.sin(q),0))@Matrix.Diagonal((1.0,1.0,1.32,1)))
        s.tubo(suave([(0,0,.42),(.02,0,.62),(.10,-.02,.80),(.24,-.04,.88)],18),.095,'#6a7a30','madeira',R=lambda u:1.25-.5*u); s.tubo([(.05+.34*u+.07*math.sin(u*22),-.18-.10*u,.56-.16*u+.07*math.cos(u*22)) for u in [i/50 for i in range(51)]],.018,'#6aa83a','osso'); s.folha((-.05,-.10,.54),(-1,-.5,.15),(0,-.5,1),.56,'#5a9a34'); s.folha((.02,-.02,.56),(-.3,-1,.0),(0,-.6,1),.36,'#78b848'); return dict(incl=22,giro=-12,folga=1.05)
    if k=='farinha-cru': # saco aberto, a farinha em monte e uma espiga
        pr=suave([(0,-.78),(.44,-.76),(.60,-.50),(.58,-.05),(.50,.22)],40); N=len(pr)-1; pele(lambda u,v:(lambda rz,q:(rz[0]*(1+.035*math.sin(q*7)*v)*math.cos(q),rz[0]*(1+.035*math.sin(q*7)*v)*.86*math.sin(q),rz[1]))(pr[min(N,round(v*N))],2*pi*u),90,40,mat('#c8a870',0,.85,.7,26,.7),fecha=True,esp=.03)
        s.tubo([(.53*math.cos(q)*(1+.04*math.sin(q*7)),.46*math.sin(q)*(1+.04*math.sin(q*7)),.24+.02*math.sin(q*5)) for q in [2*pi*i/60 for i in range(60)]],.070,'#dcc08a','pano',fecha=True); pele(lambda u,v:(.50*v*math.cos(2*pi*u),.43*v*math.sin(2*pi*u),.52-.34*v**1.5+.02*math.sin(v*9+u*19)),50,16,mat('#fbf6ea',0,.9,.3,30,.35),fecha=True)
        [bola((x,y,-.76),r,mat('#fbf6ea',0,.9,.3,30,.35)) for x,y,r in ((.62,-.42,.13),(.44,-.58,.09),(.78,-.22,.07))]; b=V((-.16,-.53,-.52)); s.tubo([(-.16,-.54,-.60),(-.10,-.56,-.10)],.020,'#b8862c','osso'); [rocha(s,(-.14+.01*i+sg*.06,-.57,-.38+.085*i),.065,'#e8b43c',mat('#e0a428',0,.45,.4,12,.3,coat=.3),8,(.8,.6,1.3),(.86,1)) for i in range(6) for sg in (-1,1)]; return dict(incl=20,giro=-12,folga=1.06)
    if k=='cebola-cru': # três cebolas com a casca riscada, a da frente cortada no meio
        def ceb(h,t=1):
            torno(suave([(0,-.56),(.20,-.54),(.48,-.34),(.56,-.02),(.42,.30),(.16,.50),(.07,.66),(.05,.84),(0,.85)],50),mat(h,0,.34,.6,10,.4,coat=.5),n=56); [s.tubo([((r_*1.005)*math.cos(q),(r_*1.005)*math.sin(q),z) for r_,z in suave([(.20,-.53),(.48,-.34),(.56,-.02),(.42,.30),(.16,.50),(.07,.66)],26)],.007,esc(h,.30),'pano') for q in [2*pi*i/16 for i in range(16)]]
            [s.tubo([(.02*math.cos(q),.02*math.sin(q),-.55),(.12*math.cos(q),.12*math.sin(q),-.66)],.010,'#d8c8a0','osso') for q in [i*.9 for i in range(7)]]
        for c,ry,e,h in (((-.36,.20,.02),-.30,.94,'#b8622a'),((.42,.16,-.04),.34,.90,'#8a2c50')): L=novos(lambda:ceb(h)); grupo(L,Mt(c,ry=ry,e=e))
        L=novos(lambda:(torno([(0,0),(.50,0),(.56,-.06),(.44,-.34),(.18,-.50),(0,-.52)],mat('#c87434',0,.4,.5,10,.3,coat=.4),n=56),[torno([(r_-.030,.006),(r_,.016),(r_+.012,.004)],mat('#c890b0' if i%2 else '#e8d0dc',0,.4,.3,10,.2,coat=.5),n=50) for i,r_ in enumerate((.10,.20,.30,.40,.49))],torno([(0,.004),(.50,.004),(.50,-.02)],mat('#fbf4ec',0,.35,.3,10,.2,coat=.6),n=50))); grupo(L,Mt((.04,-.50,-.30),rx=math.radians(62),e=.86)); return dict(incl=10,giro=0,folga=1.05)
    if k=='tomate-baixo':
        def tom(h):
            pele(lambda u,v:(lambda q,f:((.56*(1+.045*math.cos(5*q)*math.sin(f)))*math.sin(f)*math.cos(q),(.56*(1+.045*math.cos(5*q)*math.sin(f)))*math.sin(f)*math.sin(q),.46*math.cos(f)-.13*math.exp(-(f/.34)**2)))(2*pi*u,.001+pi*.998*v),60,36,mat(h,0,.16,.5,10,.25,coat=1),fecha=True); [s.folha((0,0,.36),(math.cos(q),math.sin(q),.16),(0,0,1),.40,'#4a8a2c') for q in [i*2*pi/5+.3 for i in range(5)]]; s.tubo(suave([(0,0,.34),(.02,0,.48),(.09,0,.58)],10),.035,'#5a8a34','osso')
        for c,rx,ry,e,h in (((-.34,.16,-.02),.34,-.16,1,'#d8261a'),((.44,.10,-.10),.44,.28,.86,'#e23c22'),((.04,-.40,-.26),.62,.05,.80,'#d02016')): L=novos(lambda:tom(h)); grupo(L,Mt(c,rx=rx,ry=ry,e=e))
        return dict(incl=14,giro=-6,folga=1.05)
    if k=='feijao-medio': # punhado de grão e duas vagens, uma aberta
        for i in range(64):
            q=i*2.4; d=.085*math.sqrt(i); z=-.50+.40*max(0,1-(d/.66)**2)+.03*(i%3); h=['#7a2420','#8a3028','#5a1a1c','#9a4434'][i%4]; L=novos(lambda:(pele(lambda u,v:(lambda g,f:(.135*math.cos(f),.070*math.sin(f)*math.cos(g)+.030*math.cos(f)**2,.066*math.sin(f)*math.sin(g)))(2*pi*u,.001+pi*.998*v),18,14,mat(h,0,.22,.5,20,.3,coat=.9),fecha=True),bola((0,-.045,.0),.024,mat('#f4e4d0',0,.5,.2,10,.1)))); grupo(L,Mt((d*math.cos(q),d*.8*math.sin(q)-.08,z),rz=i*1.7,rx=.3*math.sin(i)))
        def vagem(ab):
            E=suave([(-.72,0,-.10),(-.36,0,.06),(0,0,.10),(.36,0,.04),(.74,0,-.14)],30); s.tubo(E,.105,'#a8b85a' if ab else '#8aa84a','pano',R=lambda u:.25+.80*math.sin(pi*min(1,max(0,u)))**.45); s.tubo(suave([(.74,0,-.14),(.84,0,-.20),(.90,0,-.14)],8),.022,'#7a8a3a','osso')
            [bola((-.44+.175*i,-.085,.055+.035*math.sin(pi*i/5)),.078,mat('#7a2420' if ab else '#9ab858',0,.3,.4,14,.3,coat=.7),(1,.7,1)) for i in range(6)]
        L=novos(lambda:vagem(True)); grupo(L,Mt((-.10,-.20,.16),ry=math.radians(-24),rz=.1)); L=novos(lambda:vagem(False)); grupo(L,Mt((.10,.20,.50),ry=math.radians(18),e=.96)); [s.folha((.62,.10,.40),(d,-.2,.7),(0,-1,.2),.34,'#5aa03a') for d in (.2,.9)]; return dict(incl=18,giro=-8,folga=1.05)
    if k=='pimenta-frio':
        def pim(h,cur):
            P=suave([(0,0,.52),(.02,0,.20),(.08*cur,0,-.24),(.26*cur,0,-.62),(.44*cur,0,-.80)],40); s.tubo(P,.165,h,'pano',R=lambda u:(1.0-.1*u) if u<.35 else max(.08,.965*(1-((u-.35)/.68)**1.7))); s.M[('pano',h)]=s.M.get(('pano',h)) or mat(h,0,.14,.5,10,.2,coat=1)
            torno([(0,.60),(.07,.60),(.175,.52),(.185,.46),(.10,.50),(0,.52)],mat('#4a8a2c',0,.5,.4,12,.3),n=30); s.tubo(suave([(0,0,.58),(.02,0,.74),(.10,0,.86)],12),.036,'#5a9a34','osso')
        s.M[('pano','#d01a14')]=mat('#d01a14',0,.14,.5,10,.25,coat=1); s.M[('pano','#e0381a')]=mat('#e0381a',0,.14,.5,10,.25,coat=1); s.M[('pano','#b01018')]=mat('#b01018',0,.14,.5,10,.25,coat=1)
        for c,ry,h,cu,e in (((-.36,.14,.06),.42,'#b01018',-1,1),((.34,.06,.04),-.40,'#e0381a',1,1),((-.02,-.24,-.02),.04,'#d01a14',1,1.04)): L=novos(lambda:pim(h,cu)); grupo(L,Mt(c,ry=ry,e=e))
        return dict(incl=6,giro=0,folga=1.05)
    if k=='uva-alto':
        mu=[mat(h,0,.16,.5,10,.2,coat=1) for h in ('#5a2a80','#6c3692','#4a2070')]; n_=0
        for z,r_,m_ in ((.42,.36,8),(.24,.44,10),(.05,.40,9),(-.14,.34,8),(-.32,.26,6),(-.50,.17,4),(-.66,.05,1),(.34,.18,5),(.12,.20,5),(-.08,.16,4)):
            for i in range(m_): q=2*pi*i/m_+z*7; n_+=1; bola((r_*math.cos(q)+.02*math.sin(n_*3),r_*.85*math.sin(q),z+.03*math.sin(n_*5)),.148,mu[n_%3])
        s.tubo(suave([(0,0,.46),(.02,0,.70),(.10,-.02,.94)],14),.042,'#7a5a34','madeira'); s.tubo(suave([(-.34,0,.84),(.06,-.01,.80),(.52,0,.90)],16),.048,'#7a5a34','madeira'); s.tubo([(.44+.10*math.cos(u*16)*(1-u*.5),-.06,.86-.34*u+.02*math.sin(u*16)) for u in [i/40 for i in range(41)]],.013,'#7aa83a','osso')
        [s.folha((-.10,-.14,.70),(d,-.32,e),(0,-1,.30),.50,c) for d,e,c in ((-1,.20,'#4f9a34'),(-.7,-.55,'#5aa83c'),(-.35,.75,'#468a2e'))]; [s.folha((.22,-.10,.78),(d,-.3,e),(0,-1,.3),.34,'#5aa83c') for d,e in ((1,-.3),(.7,.6))]; return dict(incl=4,giro=0,folga=1.04)
    if k=='melancia-topo': # inteira atrás, fatia na frente
        mc,me_=mat('#5aa044',0,.28,.5,10,.3,coat=.7),mat('#1f5226',0,.28,.5,10,.3,coat=.7); L=novos(lambda:[pele(lambda u,v:(lambda x,q:(.80*x,.66*math.sqrt(max(0,1-x*x))*math.cos(q),.66*math.sqrt(max(0,1-x*x))*math.sin(q)))(-math.cos(pi*(.004+.992*v)),pi*i/9+pi/9*u+.06*math.sin(v*26+(i+(u>.5))*2.1)),8,60,me_ if i%2 else mc) for i in range(18)]); grupo(L,Mt((-.14,.34,.14),ry=-.18,rz=.3))
        def fat(rr,y0,y1,h,**kw): P=[(rr*math.cos(pi+pi*i/36),rr*math.sin(pi+pi*i/36)) for i in range(37)]; placa(P,[mat(h,0,.4,.4,14,.3,**kw)]*3,[(.01,(y1-y0)/2,0)],lambda p:(p[0],(y0+y1)/2-p[1],p[2]),.004)
        L=novos(lambda:(fat(.80,-.10,.10,'#2c6a2e',coat=.5),fat(.755,-.108,.108,'#d8f0b8'),fat(.70,-.116,.116,'#e8303a',coat=.7),[bola((r_*math.cos(q),-.120,r_*math.sin(q)),.030,mat('#2a1410',0,.3,.3,10,.2,coat=.7),(.8,.6,1.3)) for r_,l in ((.52,(.35,.75,1.15,1.57,2.0,2.4,2.8)),(.28,(.6,1.3,1.9,2.6))) for q in [pi+a for a in l]])); grupo(L,Mt((.18,-.46,.14),rx=math.radians(-10),ry=-.16)); return dict(incl=10,giro=-6,folga=1.04)
    if k in('pomo-baixo','laranja-frio'):
        lar=k[0]=='l'; h=('#e88a1c','#f09a28','#e07a14') if lar else ('#c0202a','#d83428','#b01a28')
        def fru(h):
            pele(lambda u,v:(lambda q,f:((.52*(1+(0 if lar else .05*math.cos(5*q)*math.cos(f)**2)))*math.sin(f)*math.cos(q),.52*math.sin(f)*math.sin(q),(.50 if lar else .49)*math.cos(f)-(.05 if lar else .20)*math.exp(-(f/.36)**2)+(0 if lar else .09)*math.exp(-((pi-f)/.34)**2)))(2*pi*u,.001+pi*.998*v),56,36,mat(h,0,.42 if lar else .15,.5,60 if lar else 10,.7 if lar else .2,coat=.4 if lar else 1),fecha=True)
            if lar: bola((0,0,.455),.050,mat('#5a8a34',0,.6,.4,10,.3),(1,1,.5))
            else: s.tubo(suave([(0,0,.26),(.01,0,.48),(.08,0,.66)],10),.030,'#6a4226','madeira')
        for c,rx,ry,e,hh in (((-.34,.18,.0),.30,-.14,1,h[0]),((.46,.14,-.06),.36,.22,.90,h[1])): L=novos(lambda:fru(hh)); grupo(L,Mt(c,rx=rx,ry=ry,e=e))
        ca='#f0a038' if lar else '#c0202a'; po='#f8b040' if lar else '#faf0cc' # a da frente, aberta no meio
        L=novos(lambda:(torno([(0,0),(.50,0),(.52,-.05),(.44,-.30),(.20,-.47),(0,-.50)],mat(ca,0,.3,.5,20,.3,coat=.6),n=56),torno([(0,.006),(.47,.006),(.47,-.02)],mat('#fdf0d4' if lar else po,0,.5,.3,12,.2,coat=.3),n=50),
            [pele(lambda u,v:(lambda a,r_:(r_*math.cos(a),r_*math.sin(a),.012+.020*math.sin(pi*v)*math.sin(pi*u)))(q+(u*2-1)*.30,.07+.35*v),8,10,mat(po,0,.2,.5,30,.4,coat=1)) for q in [2*pi*i/9 for i in range(9)]] if lar else [(s.folha((0,0,.012),(math.cos(q),math.sin(q),.0),(0,0,1),.20,'#e8d8a0'),bola((.10*math.cos(q),.10*math.sin(q),.030),.034,mat('#5a2c16',0,.3,.3,10,.2,coat=.7),(1,.7,.5))) for q in [2*pi*i/5 for i in range(5)]])); grupo(L,Mt((.04,-.50,-.18),rx=math.radians(66),e=.86))
        [s.folha((-.26,.02,.52),(d,-.2,e),(0,-1,.3),.44,c) for d,e,c in ((1,.5,'#4f9a34'),(-.8,.7,'#5aa83c'))]; return dict(incl=12,giro=-4,folga=1.05)
    if k=='cozido': # travessa de barro com carne, cebola e tomate
        torno(suave([(0,-.32),(.52,-.32),(.74,-.16),(.88,.06)],26)+[(.93,.09),(.90,.14),(.80,.10)],mat('#7a3a28',0,.35,.5,16,.3,coat=.6),n=72); torno([(0,.06),(.81,.06),(.81,-.1)],mat('#7a2c10',0,.18,.5,12,.5,coat=.9),n=60); [s.tubo([(sg*(.90+.14*math.sin(q)),.22*math.cos(q),.04) for q in [pi*i/14 for i in range(15)]],.050,'#7a3a28','pano') for sg in (-1,1)]
        for c,r_,z in (((-.30,.22),.27,.20),((.26,.30),.25,.20),((.02,-.06),.28,.26),((-.44,-.22),.20,.16),((.48,-.10),.21,.17)): rocha(s,(c[0],c[1],z),r_,'#8a4824',mat('#8a4824',0,.35,.7,16,.9,coat=.5),14,(1.15,1,.75),(.82,1))
        for x,y,rr in ((.24,-.40,.17),(-.14,-.48,.15)): L=novos(lambda:[torno([(r_*rr-.02,0),(r_*rr,.03),(r_*rr+.02,0)],mat('#f4e0e4' if i%2 else '#c05a80',0,.3,.3,10,.2,coat=.6),n=36) for i,r_ in enumerate((.25,.5,.75,1))]); grupo(L,Mt((x,y,.19),rx=.35))
        [bola((x,y,.20),.105,mat('#d8301c',0,.18,.4,10,.2,coat=1),(1,1,.85)) for x,y in ((-.60,.06),(.60,.20),(-.02,.52),(.46,-.36))]; [s.folha((.02,-.06,.44),(math.cos(q),math.sin(q),.15),(0,0,1),.24,'#4f9a34') for q in (.3,2.4,4.5)]; return dict(incl=38,giro=-10,folga=1.05)
    if k=='salada':
        torno(suave([(0,-.46),(.30,-.46),(.66,-.22),(.84,.12)],28)+[(.88,.14),(.85,.18),(.77,.10)],mat('#a8703c',0,.5,.7,18,.5,coat=.3,estica=(1,1,4)),n=72)
        for i in range(30): q=i*2.4; d=.12+.52*math.sqrt(i/30); s.folha((d*.55*math.cos(q),d*.55*math.sin(q),.06+.16*(1-d)),(math.cos(q),math.sin(q),.55-.2*(i%3)),(0,0,1),.44,['#5aa83c','#7cc44e','#3f8a34','#98d868'][i%4])
        for x,y,z in ((-.30,-.30,.34),(.34,-.22,.34),(.06,.24,.40),(-.46,.12,.30),(.50,.18,.28)): L=novos(lambda:(torno([(0,-.03),(.15,-.03),(.17,0),(.15,.03),(0,.03)],mat('#d8301c',0,.2,.4,10,.2,coat=.9),n=32),[bola((.085*math.cos(q),.085*math.sin(q),.030),.034,mat('#f8c060',0,.3,.3,10,.2,coat=.7),(1,1,.4)) for q in (0,2.1,4.2)])); grupo(L,Mt((x,y,z),rx=.5+x,ry=y))
        for x,y,z in ((.04,-.44,.34),(-.10,.02,.44),(.30,.42,.34)): L=novos(lambda:[torno([(r_-.014,0),(r_,.022),(r_+.014,0)],mat('#f4e4ec' if i%2 else '#b85a90',0,.3,.3,10,.2,coat=.6),n=34) for i,r_ in enumerate((.06,.11,.16))]); grupo(L,Mt((x,y,z),rx=.6,ry=.2))
        return dict(incl=34,giro=-10,folga=1.05)
    if k=='suco': # jarra de vidro com suco, fatia de laranja na borda e a caneca
        torno(suave([(0,-.70),(.40,-.68),(.52,-.34),(.46,.18),(.36,.48)],34)+[(.41,.66),(.38,.67),(.33,.48)],mat('#f4dcc0',0,.06,.2,0,0,coat=1,tipo=None),n=64) if False else torno(suave([(0,-.70),(.40,-.68),(.52,-.34),(.46,.18),(.37,.46)],34)+[(.0,.46)],mat('#f0821c',0,.08,.2,8,.1,coat=1,brilho=('#f08a20',.16)),n=64)
        s.ouro(OURO_); [s.tubo([(r_*math.cos(q),r_*math.sin(q),z) for q in [2*pi*i/50 for i in range(50)]],w,'#d8e8f0','metal',fecha=True) for r_,z,w in ((.40,-.70,.045),(.375,.50,.030),(.42,.66,.036))]; torno([(.375,.48),(.42,.66)],mat('#e0f0f8',0,.05,.1,0,0,coat=1),n=60); s.tubo(suave([(.44,0,.50),(.78,0,.42),(.80,0,-.04),(.50,0,-.26)],26),.055,'#d8e8f0','metal')
        L=novos(lambda:(torno([(0,-.03),(.27,-.03),(.29,0),(.27,.03),(0,.03)],mat('#e88a1c',0,.4,.4,40,.4,coat=.4),n=44),torno([(0,-.036),(.25,-.036)],mat('#fdf0d4',0,.5,.3,10,.2),n=44),[pele(lambda u,v:(lambda a,r_:(r_*math.cos(a),r_*math.sin(a),-.044))(q+(u*2-1)*.32,.04+.19*v),6,6,mat('#f8a830',0,.2,.4,20,.3,coat=1)) for q in [2*pi*i/8 for i in range(8)]])); grupo(L,Mt((-.34,-.16,.70),rx=math.radians(74),ry=.1))
        [s.folha((-.05,-.02,.62),(d,-.1,.8),(0,-1,.2),.32,'#5aa83c') for d in (-.3,.5)]; [bola((x,-.50,-.52+.0*x),.15,mat('#c8242a',0,.16,.4,10,.2,coat=1)) for x in (-.58,)]; L=novos(lambda:[bola((.10*math.cos(q),.10*math.sin(q)*.5,z),.082,mat('#6a3490',0,.16,.4,10,.2,coat=1)) for q,z in ((0,0),(2.1,0),(4.2,0),(1,-.13),(3.6,-.13))]); grupo(L,Mt((.50,-.46,-.52))); return dict(incl=10,giro=-6,folga=1.04)
    if k=='doce': # torta de treliça, com o recheio à mostra
        ma='#d89038'; torno(suave([(0,-.30),(.62,-.30),(.76,-.10),(.86,.08)],22)+[(.90,.11),(.87,.14),(.78,.08)],mat('#b8c0c8',.9,.3,.5,16,.2),n=72); torno([(0,.10),(.78,.10),(.78,-.1)],mat('#c8521c',0,.14,.6,12,.7,coat=1),n=60); [rocha(s,(.20*((i*7)%7-3),.19*((i*5)%7-3),.13),.10,'#e8a83c',mat('#eaa83a',0,.2,.4,12,.3,coat=1),9,(1.2,1,.6),(.82,1)) for i in range(24) if (.20*((i*7)%7-3))**2+(.19*((i*5)%7-3))**2<.42]
        for j in range(5):
            x=-.52+.26*j; L_=math.sqrt(.80**2-x*x)
            for g in (0,1): s.cinta([((x,-L_+2*L_*i/16) if g==0 else (-L_+2*L_*i/16,x))+(.20+.045*math.cos(pi*(i*5/16+j+g))-.05*((i-8)/8)**4,) for i in range(17)],[(0,0,1)]*17,.13,ma if g else cla(ma,.10),False,'pano',.045)
        [bola((.82*math.cos(q),.82*math.sin(q),.15),.088,mat(cla(ma,.10),0,.55,.6,16,.5,coat=.3)) for q in [2*pi*i/30 for i in range(30)]]; [s.folha((.0,.0,.30),(math.cos(q),math.sin(q),.12),(0,0,1),.28,'#4f9a34') for q in (.4,2.5)]; bola((.0,-.02,.34),.13,mat('#c8242a',0,.14,.4,10,.2,coat=1)); return dict(incl=40,giro=-10,folga=1.05)
    if k=='sopao': s.d=dict(m=''); r=tigela(s,'#b0643a','#f0b04a','medio'); [rocha(s,(.40*math.cos(q),.40*math.sin(q),.28),.13,'#f0d890',mat('#f4dc94',0,.5,.5,12,.4,coat=.4),10,(1,1,.8),(.8,1)) for q in (.4,2.3,4.4)]; [torno([(0,0),(.10,0),(.10,.06),(0,.06)],mat('#f08a2a',0,.4,.4,12,.3,coat=.4)).__setattr__('matrix_world',Mt((.26*math.cos(q),.26*math.sin(q),.30),rx=.5)) for q in (1.3,3.4,5.6)]; [s.folha((0,0,.34),(math.cos(q),math.sin(q),.2),(0,0,1),.22,'#4f9a34') for q in (.2,2.3,4.3)]; return r
    if k=='empadao': # forma de barro, tampa de massa com folha em relevo, e uma fatia tirada
        ma='#e0a044'; torno(suave([(0,-.34),(.58,-.34),(.70,-.20),(.80,.12)],24)+[(.86,.16),(.84,.20),(.77,.18)],mat('#a8583a',0,.4,.5,16,.3,coat=.4),n=72); torno([(0,.14),(.74,.14),(.74,-.1)],mat('#d8702c',0,.3,.4,10,.5,coat=.6),n=60); L=novos(lambda:pele(lambda u,v:(.78*v*math.cos(.62+u*(2*pi-.95)),.78*v*math.sin(.62+u*(2*pi-.95)),.32-.09*v**3+.012*math.sin(v*13+u*30)),80,16,mat(ma,0,.6,.6,16,.5,coat=.3),esp=.08)); grupo(L,Matrix.Rotation(-pi/2-.14,4,'Z'))
        for i in range(24): q=-pi/2-.14+.62+(2*pi-.95)*(i+.5)/24; bola((.78*math.cos(q),.78*math.sin(q),.25),.082,mat(cla(ma,.14),0,.6,.5,16,.4,coat=.2))
        [s.folha((.02,.16,.36),(math.cos(q),math.sin(q),.03),(0,0,1),.34,'#c8822c') for q in (.9,2.2,3.5,5.9)]; bola((.02,.16,.38),.07,mat('#c8822c',0,.5,.5,16,.3)); [rocha(s,(x,y,.18),.085,c,mat(c,0,.4,.4,12,.3,coat=.5),9,(1,1,.8),(.8,1)) for x,y,c in ((.06,-.42,'#f0c040'),(.20,-.54,'#5aa03a'),(-.02,-.60,'#f08a2a'),(.14,-.30,'#f0d890'))]; return dict(incl=36,giro=-8,folga=1.05)
    if k=='massa': # prato fundo de macarrão, molho, folha e queijo
        torno(suave([(0,-.22),(.40,-.22),(.66,-.06),(.92,.06)],26)+[(.95,.09),(.91,.11),(.62,.0)],mat('#3a62a8',0,.3,.3,16,.15,coat=.6),n=72); s.tubo([(.93*math.cos(q),.93*math.sin(q),.095) for q in [2*pi*i/70 for i in range(70)]],.026,OURO_,'metal',fecha=True)
        for i in range(34): a0=R.random()*6.28; r0=.16+.40*R.random(); z0=.06+.34*(1-r0/.6)*R.random(); cx,cy=.10*math.cos(i),.10*math.sin(i*1.7); s.tubo([(cx+(r0+.03*math.sin(j*.8+i))*math.cos(a0+j*.24),cy+(r0+.03*math.sin(j*.8+i))*.95*math.sin(a0+j*.24),z0+.05*math.sin(j*.5+i)) for j in range(16)],.036,['#f2d484','#ecc66c','#f8e0a0'][i%3],'pano')
        rocha(s,(0,0,.38),.30,'#c8341c',mat('#c8341c',0,.25,.6,12,.8,coat=.8),16,(1.15,1.05,.45),(.8,1)); [rocha(s,(.17*math.cos(q),.17*math.sin(q),.47),.075,'#e85a2c',mat('#e0502a',0,.3,.5,12,.5,coat=.7),9) for q in (.5,2.4,4.2)]; [s.folha((0,0,.52),(math.cos(q),math.sin(q),.25),(0,0,1),.26,'#4f9a34') for q in (.2,2.2,4.4)]; [rocha(s,(.42*R.random()-.21,.42*R.random()-.21,.55),.030,'#fff4d0','osso',6) for _ in range(9)]; return dict(incl=36,giro=-10,folga=1.05)
    if k=='pao': # pão redondo com o talho, uma fatia, e o pano xadrez
        cr='#c07a30'; rocha(s,(-.08,.06,.02),.66,cr,mat(cr,0,.6,.7,18,.6,coat=.15),34,(1.18,.96,.70),(.92,1.04)); [pele(lambda u,v:(x+(u*2-1)*(.055*math.sin(pi*v)+.01),.06-.42+.84*v,.02+.66*.70*math.sqrt(max(0,1-((x+.08)/.80)**2-((-.42+.84*v)/.66)**2))+.016),5,22,mat('#f6dca4',0,.8,.5,18,.5)) for x in (-.42,-.08,.26)]
        L=novos(lambda:(torno([(0,-.05),(.34,-.05),(.38,0),(.34,.05),(0,.05)],mat(cr,0,.6,.6,18,.4),n=40),torno([(0,-.058),(.325,-.058)],mat('#f8e6bc',0,.8,.6,24,.7),n=40))); grupo(L,Mt((.52,-.58,-.02),rx=math.radians(66),rz=.3)); [s.tubo([(-1.0,-.50+.0*i,-.44),(1.0,-.50,-.44)],.001,'#ffffff') for i in range(0)]
        pele(lambda u,v:(-1.02+2.04*u,-.80+1.30*v,-.44+.03*math.sin(u*14)*math.sin(v*11)),40,26,mat('#c8404a',0,.85,.5,26,.4),esp=.02); [s.tubo([(-1.0,y,-.395),(1.0,y,-.395)],.030,'#f4ead8','pano') for y in (-.68,-.44)]; [s.tubo([(x,-.79,-.395),(x,-.30,-.395)],.030,'#f4ead8','pano') for x in (-.8,-.45,-.1,.25,.6,.92)]; return dict(incl=26,giro=-10,folga=1.05)
    return None
def outro(s,id):
    r_=horta(s,id)
    if r_: return r_
    p=id.split('-'); nv=p[-1] if p[-1] in('baixo','medio','alto') else ''; k='-'.join(p[:-1]) if nv else id; M=lambda a,b,c:T3(nv,a,b,c)
    if k.startswith('gravacao'): return runa(s,p[1],nv)
    if k=='essencia':
        h=M('#28408e','#28408e','#9a4a20'); g=M('#6ae0ff','#6ae0ff','#ff6a48'); s.ouro(M(PRATA,OURO_,OURO_)); torno([(0,-.22),(.42,-.19),(.60,-.06),(.62,0),(.60,.06),(.42,.19),(0,.22)],mat(h,0,.16,.3,3,.1,coat=1,brilho=(h,.18)),n=64).matrix_world=Matrix.Rotation(pi/2,4,'X')@Matrix.Diagonal((.86,1.12,1,1)); s.tubo([(.545*math.cos(q),0,.71*math.sin(q)) for q in [2*pi*i/60 for i in range(60)]],.055,s.c,'metal',fecha=True)
        [aceso(s,P,.034,g,-.215) for P in ([(.02,.42),(.02,-.42)],[(-.18,-.22),(.02,-.02),(.22,.24)],[(.02,.16),(-.18,.32)],[(.02,-.16),(.20,-.32)])]; [s.ponto((.545*math.cos(q),-.05,.71*math.sin(q)),.05) for q in [i*pi/4 for i in range(8)]]; return dict(giro=-18,incl=8,folga=1.12)
    if k=='essencia-pura':
        h=M('#ffc83a','#ffc83a','#38c8f0'); s.ouro(M(OURO_,OURO_,PRATA)); [cristal(s,(0,0,-.02*sg),(0,0,sg),.72,.30,h,6,.62) for sg in (1,-1)]; s.tubo([(.31*math.cos(q),.31*math.sin(q),0) for q in [2*pi*i/40 for i in range(40)]],.032,s.c,'metal',fecha=True)
        L=novos(lambda:(s.tubo([(.62*math.cos(q),.62*math.sin(q),0) for q in [2*pi*i/70 for i in range(70)]],.022,s.c,'metal',fecha=True),[bola((.62*math.cos(q),.62*math.sin(q),0),.055,mat(cla(h,.5),0,.2,0,brilho=(cla(h,.4),1.6))) for q in [i*2*pi/5+.3 for i in range(5)]])); grupo(L,Matrix.Rotation(math.radians(24),4,'Y')@Matrix.Rotation(math.radians(-8),4,'X')); return dict(incl=14,folga=1.10)
    if k=='reliquia': # um pedaço de disco antigo, quebrado: a lasca solta ao lado diz que é resto de coisa maior. Já foi um baú, e quem jogava achava que era pra abrir
        c,e,g=M(('#c07a3e','#7a4424','#3ae0c8'),('#ecb83c','#a06a1c','#4ab8ff'),('#d4dce8','#7484a0','#ff5068')); s.ouro(c); s.g=g; md,mc,mf=s.mat(c,'metal'),s.mat(cla(c,.25),'metal'),mpedra(s,e); gr=math.radians
        arc=lambda r,a,b,n:[(r*math.cos(gr(a+(b-a)*t/n)),r*math.sin(gr(a+(b-a)*t/n))) for t in range(n+1)]; racha=[(.56,-.50),(.44,-.24),(.52,-.06),(.30,.02),(.42,.18),(.66,.20)]
        corpo=arc(.86,18,312,60)+racha; lasca=[(x+.0,z) for x,z in arc(.86,-44,14,14)]+[(.70,.14),(.48,.12),(.40,.0),(.62,-.08),(.54,-.26),(.62,-.46)]
        def peca(P,arcos,riscos):
            placa(P,[mc,md,mf],[(.045,.10,0),(.012,.075,1)],lambda p:(p[0],-p[1],p[2]),.006)
            for r,a,b,w in arcos: s.tubo([(x,-.105,z) for x,z in arc(r,a,b,40)],w,e if r<.7 else cla(c,.3),'metal')
            for a in riscos: q=gr(a); s.tubo([(.54*math.cos(q),-.108,.54*math.sin(q)),(.66*math.cos(q+.05),-.108,.66*math.sin(q+.05)),(.60*math.cos(q+.13),-.108,.60*math.sin(q+.13))],.026,g,'luz')
        peca(corpo,[(.77,22,308,.030),(.46,34,300,.030)],[40,68,96,124,152,180,208,236,264,290]); s.tubo([(.29*math.cos(q),-.11,.29*math.sin(q)) for q in [2*pi*i/40 for i in range(40)]],.045,cla(c,.2),'metal',fecha=True); lapidada(s,(0,-.12,0),.25,g)
        L=novos(lambda:peca(lasca,[(.77,-40,8,.030)],[-32,-14])); grupo(L,Matrix.Translation((.20,-.05,-.12))@Matrix.Rotation(math.radians(16),4,'Y')); [rocha(s,(x,-.06,z),r,e,'pedra',9) for x,z,r in ((.70,.34,.055),(.40,-.72,.045),(.86,-.66,.04))]
        return dict(incl=10,giro=-20,folga=1.08)
    if k=='nucleo': # miolo em brasa preso numa casca de metal partida: o que dá força à peça, e não uma gema solta
        c,h,g=M(('#a8643a','#ff9a2a','#ffd070'),('#aab8c8','#2a90ff','#a8e0ff'),('#3a3442','#ff3a2a','#ffc060')); md=s.mat(c,'metal'); s.ouro(M('#c8884a','#e8eef4',OURO_))
        bola((0,0,0),.56,mat(h,0,.16,.5,5,.5,coat=1,brilho=(h,1.1))); [s.tubo([(.57*math.cos(a+t*.8)*math.cos(e+.35*math.sin(t*3)),.57*math.sin(a+t*.8)*math.cos(e+.35*math.sin(t*3)),.57*math.sin(e+.35*math.sin(t*3))) for t in [i/14 for i in range(15)]],.016,g,'luz') for a,e in ((-2.2,.35),(-1.35,-.45),(-1.3,.55),(-2.1,-.35))]
        C=lambda f:[f(2*pi*i/60) for i in range(61)] # gaiola: quatro arcos de alto a baixo e um cinto
        for a in (-pi/2-.62,-pi/2+.62,-pi/2+1.9,-pi/2-1.9): P=[(.66*math.cos(t)*math.cos(a),.66*math.cos(t)*math.sin(a),.66*math.sin(t)) for t in [-1.35+2.7*i/40 for i in range(41)]]; s.cinta(P,[tuple(V(q).normalized()) for q in P],.17,c,False,'metal',.06)
        P=C(lambda q:(.70*math.cos(q),.70*math.sin(q),0)); s.cinta(P,[tuple(V(q).normalized()) for q in P],.20,cla(c,.12),False,'metal',.07); [s.ponto((.76*math.cos(a),.76*math.sin(a),0),.085) for a in (-pi/2-.62,-pi/2+.62,-pi/2)]
        for sg in (1,-1): torno([(0,sg*.58),(.30,sg*.58),(.32,sg*.66),(.20,sg*.74),(.10,sg*.78),(0,sg*.78)],md,n=40); cristal(s,(0,0,sg*.74),(0,0,sg),.34,.12,h,6,.6)
        return dict(incl=10,giro=-10,rot=10,folga=1.04)
    if k=='cinzel':
        w,f=M(('#8a5a34','#b8c4d0'),('#8a5a34','#dfe8f0'),('#1f7a70','#f0d080')); s.ouro(OURO_); torno([(0,.98),(.13,.97),(.15,.90),(.115,.82),(.10,.60),(.125,.35),(.10,.14),(.09,.10)],s.mat(w,'madeira')); torno([(.09,.02),(.13,.03),(.14,.08),(.13,.13),(.10,.14)],s.mat(OURO_,'metal')); torno([(.14,.91),(.17,.93),(.17,.98),(.13,1.0),(0,1.0)],s.mat(OURO_,'metal'))
        placa([(-.055,.06),(.055,.06),(.055,-.35),(.13,-.62),(.13,-.92),(.0,-.96),(-.13,-.92),(-.13,-.62),(-.055,-.35)],[s.mat(cla(f,.2),'lamina'),s.mat(f,'lamina')],[(.05,.055,0)],G,.006); [s.tubo([(.102*math.cos(q),.102*math.sin(q),z) for q in [2*pi*i/20 for i in range(20)]],.012,cla(w,.2),'pano',fecha=True) for z in (.62,.55,.48)]; s.tubo([(0,-.058,-.05-.2*i/6) for i in range(7)],.012,OURO_,'metal'); return dict(rot=42,giro=18,folga=1.06)
    if k=='conquistas': # troféu do botão de Conquistas: taça de ouro com duas asas, em pé de madeira
        s.ouro(OURO_); o=s.mat('#f0b830','metal'); torno(suave([(.0,-.10),(.16,-.08),(.36,.06),(.50,.32),(.55,.62),(.57,.88)],40)+[(.61,.90),(.61,.96),(.54,.97),(.51,.90),(.44,.40),(.0,.12)],o,n=64); torno(suave([(.30,-.60),(.26,-.54),(.10,-.44),(.075,-.28),(.14,-.18),(.10,-.12),(.17,-.06)],40),o,n=48)
        [s.tubo(suave([(sg*.55,0,.80),(sg*.80,0,.84),(sg*.92,0,.62),(sg*.80,0,.34),(sg*.44,0,.16)],40),.055,'#e8a828','metal') for sg in (-1,1)]; s.prims2([B((0,0,-.74),(.40,.30,.13),'#6a3a20',.03)],'madeira',.02,2); s.prims2([B((0,-.31,-.74),(.20,.02,.06),'#f0c850',.01)],'metal',.01,2); placa(estrela(5,.24,.11),[s.mat('#fff0b0','metal'),s.mat('#e09a20','metal')],[(.02,.03,0)],lambda q:(q[0],-.545-q[1],q[2]+.52),.004); s.tubo([(.565*math.cos(q),.565*math.sin(q),.74) for q in [2*pi*i/60 for i in range(60)]],.022,'#ffe08a','metal',fecha=True); return dict(giro=-12,incl=10,folga=1.05)
    if p[0] in PEIXES and p[1] in PEIXES[p[0]]: # as espécies novas: cor, corpo mais alto ou mais comprido, e o que só ela tem
        a_,b_,L_,H_,ex=PEIXES[p[0]][p[1]]; L=novos(lambda:peixe_(s,a_,b_))
        if 'bigode' in ex:
            L+=novos(lambda:[s.tubo(suave([(.66,-.06*sg,-.03),(.84,-.14*sg,-.10+.10*sg*(j-.5)),(.98,-.20*sg,-.34+.16*j)],16),.014,esc(a_,.45),'pano',R=lambda u:1.15-.9*u) for sg in (-1,1) for j in (0,1)])
        if 'risca' in ex: L+=novos(lambda:[s.tubo([(x+.05*math.sin(t*2),-.125-.02*math.cos(t),.25*math.cos(t)*.95) for t in [.35+1.7*i/12 for i in range(13)]],.024,esc(a_,.55),'pano',R=lambda u:.4+math.sin(u*pi)) for x in (.22,.04,-.14,-.32)])
        if 'pinta' in ex: L+=novos(lambda:[s.ponto((.34-.13*(i%7)+.05*(i//7),-.125-.012*(i%2),.17-.13*(i//7)+.03*(i%2)),.026+.008*(i%3),esc(a_,.55),'pano') for i in range(20)])
        if 'dente' in ex: L+=novos(lambda:[s.ponta((.64-.035*i,-.075,-.03),(.1,-.3,-1),.07,.012,'#f8f0dc',papel='osso') for i in range(4)])
        if 'longo' in ex: L+=novos(lambda:s.tubo([(.50-.085*i,-.02,.22+.03*math.sin(i*1.3)) for i in range(13)],.030,esc(a_,.25),'pano',R=lambda u:1.2-.8*u))
        if 'coroa' in ex: # o lendário: brilho em volta e marcas de quem já escapou
            L+=novos(lambda:([s.tubo([(.70*math.cos(q)-.06,.30,.70*math.sin(q)),(.84*math.cos(q)-.06,.30,.84*math.sin(q))],.030,'#ffe28a','luz') for q in [2*pi*i/14 for i in range(14)]],s.tubo([(.62*math.cos(q)-.06,.30,.62*math.sin(q)) for q in [2*pi*i/60 for i in range(60)]],.026,'#ffd05a','luz',fecha=True)))
            L+=novos(lambda:[s.tubo([(.10-.22*i,-.15,.14),(-.02-.22*i,-.16,-.05)],.011,cla(a_,.55),'pano') for i in range(3)])
        grupo(L,Matrix.Diagonal((L_,1.1,H_,1))); return dict(rot=-14,giro=-10,incl=6,folga=1.08)
    if p[0]=='carne': # naco com osso, gordura na borda; a cor da carne e da gordura muda com a fera
        c_,g_=dict(cru=('#c86a5a','#f4dcc8'),baixo=('#b8443a','#f2d8b8'),medio=('#a83028','#f0e0c0'),frio=('#8a2432','#e8e0d8'),alto=('#9a2a4a','#dce4ee'),topo=('#7a1a5a','#ffe0a0'))[p[1]]
        m=mat(c_,0,.34,.6,12,.6,coat=.6); mg=mat(g_,0,.45,.5,14,.4,coat=.3); os_=mat('#f6eed8',0,.5,.4,12,.3)
        def pernil():
            torno(suave([(.47,-.60),(.52,-.40),(.47,-.02),(.32,.30),(.17,.50),(.12,.60),(0,.61)],44),m,n=56); torno([(.0,-.615),(.37,-.615),(.385,-.60)],m,n=56); torno([(.385,-.61),(.47,-.60),(.475,-.57)],mg,n=56); torno([(0,-.66),(.10,-.66),(.12,-.63),(.12,-.60)],os_,n=28); torno([(0,-.665),(.055,-.665)],mat('#b8584a',0,.5,.4,12,.3),n=20)
            torno([(.10,.54),(.078,.60),(.068,.86),(.13,.92),(.12,1.0),(0,1.03)],os_,n=28); [s.tubo([((.16+.15*((i*7)%3)/2)*math.cos(q+.25*t),(.16+.15*((i*7)%3)/2)*math.sin(q+.25*t),-.625) for t in range(4)],.014,g_,'osso') for i,q in enumerate([2*pi*i/7 for i in range(7)])]
            [pele(lambda u,v:(lambda r,q:(r*math.cos(q),r*math.sin(q),-.50+.86*v))((.522 if v<.25 else .522-.05*((v-.25)/.75)-.20*max(0,(v-.45)/.55)**1.5)+.004,-2.6+.52*i+.10*math.sin(v*7+i*2)+(u*2-1)*(.055+.03*math.sin(v*9+i*3))*(math.sin(pi*min(1,v*1.02+.02))**.5)),6,26,mg) for i in range(6)]
        grupo(novos(pernil),Matrix.Translation((.10,0,.06))@Matrix.Rotation(math.radians(-38),4,'Z')@Matrix.Rotation(math.radians(52),4,'Y')); return dict(incl=10,giro=0,rot=0,folga=1.06)
    if p[0]=='caldeirada': # panela de ferro com posta de peixe, camarão e pimenta, fervendo
        n='pmg'.index(p[1]); s.d=dict(m=''); r=tigela(s,['#4a4a52','#38404c','#5a3a2a'][n],['#f0803a','#e85a2a','#d83a2a'][n],['baixo','medio','alto'][n],True); pe=['#6a9ac0','#e08a20','#d8382a'][n]
        L=novos(lambda:peixe_(s,pe,'#ffe8c8')); grupo(L,Matrix.Translation((-.06,-.04,.52))@Matrix.Rotation(math.radians(-58),4,'Y')@Matrix.Rotation(math.radians(10),4,'Z')@Matrix.Scale(.56,4)); [s.tubo([(x+.13*math.cos(t),y+.03,.36+.13*math.sin(t)) for t in [-.4+3.6*i/16 for i in range(17)]],.050,'#ff8a5a','pano',R=lambda u:1.2-.7*u) for x,y in ((.30,-.10),(-.32,-.20),(.10,-.30))]; return r
    if p[0]=='sopa': n='pmg'.index(p[1]); s.d=dict(m=''); r=tigela(s,['#e8dcc0','#4a78a8','#f0ead8'][n],['#9ac85a','#7ad08a','#a8f0b0'][n],['baixo','medio','alto'][n]); [s.folha((0,0,.30),(math.cos(q),math.sin(q),.25),(0,0,1),.26,['#ff9ac0','#ffd06a','#c8a0ff'][n]) for q in [2*pi*i/6 for i in range(6)]]; s.ponto((0,0,.36),.07,'#ffe06a','osso'); return r
    if p[0]=='guisado': # travessa funda com nacos de carne, cenoura e raiz
        n='pmg'.index(p[1]); s.d=dict(m=''); r=tigela(s,['#8a5234','#6a3a2a','#3a4a6a'][n],['#8a4a24','#7a3018','#6a1a1a'][n],['baixo','medio','alto'][n]); cn=['#a8603a','#8a3a24','#702030'][n]
        for i in range(8): q=i*2.4; d=.44*math.sqrt((i+.5)/8); rocha(s,(d*math.cos(q),d*math.sin(q),.30),.15,cn,mat(cn,0,.4,.6,12,.6,coat=.5),12,(1.1,1,.8),(.75,1.0))
        for x,y in ((.30,-.26),(-.34,-.10),(.02,.30)): torno([(0,0),(.09,0),(.09,.07),(0,.07)],mat('#f08a2a',0,.4,.4,12,.3,coat=.4)).matrix_world=Matrix.Translation((x,y,.34))@Matrix.Rotation(.6,4,'X')
        return r
    if k=='carneseca': # três tiras amarradas com barbante
        for i,(x,g_) in enumerate(((-.34,8),(.0,-4),(.34,6))):
            cn=['#7a2c1c','#8a3420','#6a2418'][i]; L=novos(lambda:(pele(lambda u,v:((u*2-1)*(.17+.03*math.sin(v*9+i)),-.05*math.cos((u*2-1)*1.4)-.03*math.sin(v*7+i*2),.86-1.66*v),14,40,mat(cn,0,.55,.8,10,.9,coat=.25),esp=.07,sub=1),[s.tubo([(-.10+.20*j/8,-.10,.5-.35*q_+.05*math.sin(j)) for j in range(9)],.012,'#e8c8a8','osso') for q_ in range(4)])); grupo(L,Matrix.Translation((x,.05*abs(i-1),0))@Matrix.Rotation(math.radians(g_),4,'Y'))
        for z in (.34,.28): s.tubo([(.62*math.cos(q),.20*math.sin(q)-.02,z+.02*math.sin(q*3)) for q in [2*pi*i/50 for i in range(50)]],.030,'#d8b878','pano',fecha=True)
        return dict(incl=8,giro=-12,rot=10,folga=1.06)
    if k=='geleia': # pote de vidro com tampa de pano e uma flor
        s.ouro(OURO_); torno(suave([(0,-.62),(.44,-.60),(.54,-.46),(.54,.16),(.44,.32)],30)+[(.44,.42)],vidro(),n=56); torno([(0,-.56),(.42,-.55),(.49,-.44),(.49,.12),(.40,.22),(0,.22)],liquido('#e04a8a',.55),n=56); pn=mat('#f0e0b8',0,.8,.5,16,.4); pele(lambda u,v:((.0+.56*v+.05*v*math.cos(2*pi*u*9))*math.cos(2*pi*u),(.56*v+.05*v*math.cos(2*pi*u*9))*math.sin(2*pi*u),.50-.0*v if v<.8 else .50-(v-.8)*1.1),90,14,pn,fecha=True,esp=.02); s.tubo([(.465*math.cos(q),.465*math.sin(q),.40) for q in [2*pi*i/50 for i in range(50)]],.030,'#b3202a','pano',fecha=True)
        [s.folha((0,-.56,-.14),(math.cos(q),-.1,math.sin(q)),(0,-1,0),.27,'#ffd0e4') for q in [2*pi*i/6 for i in range(6)]]; s.ponto((0,-.60,-.14),.07,'#ffd84a','osso'); return dict(incl=10,giro=-10,folga=1.08)
    if p[0]=='tonico': # frasco facetado de tampa de metal, com o sinal do efeito aceso na frente
        h,m,sb=dict(limpeza=('#bfe6f4',PRATA,'gota'),regen=('#3cc85a',OURO_,'folha'),pele=('#b08a58','#8a96a4','escudo'),vento=('#6fd8f4',PRATA,'vento'),furia=('#f0561c',OURO_,'chama'),sombra=('#5a34b8','#4a4460','olho'),olho=('#f2c81e',OURO_,'mira'),carrasco=('#8a1420','#4a3a3a','machado'),pressa=('#ff9a1e',PRATA,'setas'),fura=('#8fa4bc','#5a6478','broca'),gigante=('#c8683a',OURO_,'coracao'),veu=('#ffe6a0',OURO_,'domo'),espelho=('#4a8cf0',PRATA,'losango'),sanguessuga=('#c01c48','#4a3038','presas'),mente=('#2c56d8',PRATA,'espiral'),foco=('#3ad0b8',OURO_,'ampulheta'))[p[1]]; r=frasco(s,h,1,True,m)
        P=dict(mira=[[(.16*math.cos(q),.02+.16*math.sin(q)) for q in [2*pi*i/24 for i in range(25)]],[(0,.27),(0,.10)],[(0,-.06),(0,-.23)],[(-.25,.02),(-.08,.02)],[(.08,.02),(.25,.02)]],machado=[[(0,-.27),(0,.25)],[(0,.14),(.12,.22),(.20,.07),(.12,-.08),(0,-.0)],[(0,.14),(-.12,.22),(-.20,.07),(-.12,-.08),(0,-.0)]],setas=[[(-.18,.18),(-.02,.01),(-.18,-.16)],[(.02,.18),(.18,.01),(.02,-.16)]],broca=[[(0,-.28),(0,.24)],[(-.13,.08),(0,.25)],[(.13,.08),(0,.25)],[(-.17,-.08),(.17,-.02)],[(-.13,-.18),(.13,-.12)]],coracao=[[(0,-.22),(-.20,.02),(-.17,.18),(-.07,.20),(0,.10),(.07,.20),(.17,.18),(.20,.02),(0,-.22)]],domo=[[(-.20,-.16),(-.19,.04),(-.10,.19),(0,.23),(.10,.19),(.19,.04),(.20,-.16)],[(-.24,-.17),(.24,-.17)],[(0,-.03),(0,-.02)]],losango=[[(0,.26),(.17,.02),(0,-.24),(-.17,.02),(0,.26)],[(-.05,.10),(.05,.0)]],presas=[[(-.20,.16),(0,.20),(.20,.16)],[(-.14,.15),(-.10,-.02),(-.05,.14)],[(.05,.14),(.10,-.02),(.14,.15)],[(0,-.06),(-.06,-.17),(0,-.24),(.06,-.17),(0,-.06)]],espiral=[[(.018*i*math.cos(i*.55),.018*i*math.sin(i*.55)) for i in range(1,13)]],ampulheta=[[(-.15,.22),(.15,.22)],[(-.15,-.22),(.15,-.22)],[(-.13,.20),(0,0),(.13,-.20)],[(.13,.20),(0,0),(-.13,-.20)]],gota=[[(0,.24),(-.13,.02),(-.12,-.10),(0,-.18),(.12,-.10),(.13,.02),(0,.24)]],folha=[[(-.14,-.18),(-.13,.06),(.14,.24),(.12,-.06),(-.14,-.18)],[(-.12,-.16),(.08,.16)]],escudo=[[(-.16,.20),(.16,.20),(.15,-.02),(0,-.20),(-.15,-.02),(-.16,.20)],[(0,.18),(0,-.16)]],vento=[[(-.20,.10),(.06,.10),(.14,.18),(.06,.24),(.0,.18)],[(-.20,-.01),(.18,-.01)],[(-.16,-.12),(.06,-.12),(.13,-.20),(.05,-.25)]],chama=[[(0,.26),(-.05,.10),(-.15,-.02),(-.11,-.16),(0,-.20),(.11,-.16),(.15,-.02),(.07,.06),(.05,.16),(0,.26)]],olho=[[(-.22,0),(-.10,.12),(.10,.12),(.22,0),(.10,-.12),(-.10,-.12),(-.22,0)],[(-.03,.05),(.03,.05),(.03,-.05),(-.03,-.05),(-.03,.05)],[(-.20,.20),(.20,-.20)]])[sb]
        for q in P: s.tubo([(x*1.15,-.415,.44+z*1.15) for x,z in suave(q,40)] if len(q)>3 and sb not in ('escudo','losango','machado') else [(x*1.15,-.415,.44+z*1.15) for x,z in q],.036,cla(h,.72),'luz')
        return r
    prato_=lambda cor_,r=.98:(torno([(0,-.10),(r*.55,-.10),(r*.92,.02),(r,.06),(r,.10),(r*.90,.07),(r*.55,-.03),(0,-.03)],mat(cor_,0,.35,.4,20,.15,coat=.4),n=72),s.tubo([(r*math.cos(q),r*math.sin(q),.085) for q in [2*pi*i/70 for i in range(70)]],.026,OURO_ if p[-1]=='g' else PRATA if p[-1]=='m' else '#b88a5a','metal',fecha=True))
    limao=lambda x,y,z:(torno([(0,0),(.14,0),(.14,.03),(0,.03)],mat('#f4e060',0,.4,.3,20,.2,coat=.3)).__setattr__('matrix_world',Matrix.Translation((x,y,z))@Matrix.Rotation(.35,4,'X')),s.tubo([(x+.14*math.cos(q),y+.14*math.sin(q)*.94,z+.02+.14*math.sin(q)*.34) for q in [2*pi*i/20 for i in range(20)]],.016,'#e8b820','pano',fecha=True))
    if p[0]=='assado': # pernil dourado na travessa, com o osso de fora
        n='pmg'.index(p[1]); prato_(['#8a5c38','#3a62a8','#7a1f34'][n]); cr=['#b8682c','#c8742a','#a84a1e'][n]; m=mat(cr,0,.3,.7,12,.7,coat=.7)
        o=novos(lambda:(torno(suave([(0,-.62),(.24,-.58),(.44,-.30),(.48,.02),(.34,.34),(.16,.54),(.10,.62),(0,.62)],40),m,n=48),torno([(0,.56),(.075,.58),(.065,.86),(.12,.92),(.11,1.0),(0,1.02)],mat('#f4ead0',0,.5,.4,12,.3),n=24),[s.tubo([(.47*math.cos(q)*(1-.12*abs(k)),.47*math.sin(q)*(1-.12*abs(k)),-.12+.20*k) for q in [-2.6+2.1*i/14 for i in range(15)]],.020,esc(cr,.45),'pano') for k in (-1,0,1)]))
        grupo(o,Matrix.Translation((-.12,-.02,.42))@Matrix.Rotation(math.radians(62),4,'Y')@Matrix.Diagonal((.92,.86,.98,1))); limao(.58,-.50,.10); [s.folha((x,y,.10),(d,-.2,.2),(0,0,1),.30,'#4f9a34') for x,y,d in ((-.62,-.42,-.8),(-.50,-.56,-.1),(.10,-.72,.5))]; [rocha(s,(x,y,.17),.13,'#e0b860',mat('#e0b050',0,.5,.6,14,.5,coat=.3),12,(1.1,1,.85),(.85,1)) for x,y in ((-.20,-.62),(.34,-.66),(.70,.02))]; return dict(incl=34,giro=-16,folga=1.06)
    if p[0]=='crosta': # o peixe inteiro na casca de sal, rachada em cima
        n='pmg'.index(p[1]); prato_(['#8a5c38','#3a62a8','#7a1f34'][n]); L=novos(lambda:peixe_(s,['#9a7a50','#d8901c','#c8401c'][n],'#f0d8a0',True)); grupo(L,Matrix.Translation((0,0,.16))@Matrix.Rotation(math.radians(-72),4,'X')@Matrix.Scale(1.05,4))
        for i in range(26): q=s.rnd.random()*2*pi; d=math.sqrt(s.rnd.random()); rocha(s,(-.02+.42*d*math.cos(q),.02+.22*d*math.sin(q),.36+.05*s.rnd.random()),.075+.05*s.rnd.random(),'#f6f2ea','pano',7,(1.1,1.1,.6))
        limao(.62,-.45,.10); [s.folha((-.58,-.46,.10),(d,-.3,.3),(0,-.2,1),.24,'#5aa03a') for d in (-.8,.3)]; return dict(incl=36,giro=-14,folga=1.06)
    if p[0]=='moqueca': n='pmg'.index(p[1]); s.d=dict(m=''); return tigela(s,['#6a4030','#8a3a24','#a86a20'][n],['#f0a040','#f58a28','#ff6a2a'][n],['baixo','medio','alto'][n],True)
    if p[0]=='torta': # torta redonda, massa trançada e o recheio aparecendo
        n='pmg'.index(p[1]); ma=['#d8a050','#e0a040','#e89a30'][n]; prato_(['#8a5c38','#3a62a8','#7a1f34'][n]); rec=mat(['#b86a34','#d8642c','#c83a24'][n],0,.25,.4,9,.6,coat=.7); torno([(0,.20),(.60,.20),(.60,.05)],rec); torno(suave([(.50,-.04),(.64,.02),(.70,.22),(.74,.28),(.66,.32),(.58,.25)],30),mat(ma,0,.7,.6,16,.5,coat=.15),n=72)
        [bola((.70*math.cos(q),.70*math.sin(q),.30),.070,mat(cla(ma,.12),0,.65,.5,16,.4)) for q in [2*pi*i/26 for i in range(26)]]; w=lambda c:.60*math.sqrt(max(0,1-(c/.62)**2)); [s.tubo([(c,w(c)*t,.25+.05*(1-t*t)+.018*math.cos(t*9+c*8)) for t in [i/10-1 for i in range(21)]],.050,ma,'pano') for c in (-.40,-.14,.14,.40)]; [s.tubo([(w(c)*t,c,.25+.05*(1-t*t)-.018*math.cos(t*9+c*8)) for t in [i/10-1 for i in range(21)]],.050,cla(ma,.12),'pano') for c in (-.40,-.14,.14,.40)]
        return dict(incl=40,giro=-12,folga=1.06)
    if p[0]=='espeto': # dois espetos: peixe em cubos, pimenta e cebola
        n='pmg'.index(p[1]); pe=['#c88a4a','#e09a3a','#e8702a'][n]
        def um():
            torno([(0,-1.10),(.022,-1.02),(.030,.95),(0,1.0)],s.mat('#c8a064','madeira') if n<2 else s.mat(PRATA,'metal'))
            for i in range(7):
                z=-.62+i*.225
                if i%3==0: rocha(s,(0,0,z),.17,pe,mat(pe,0,.45,.6,14,.6,coat=.4),12,(1.05,1.05,.85),(.72,.95))
                elif i%3==1: torno([(0,z-.06),(.17,z-.055),(.19,z),(.17,z+.055),(0,z+.06)],mat('#d8281c' if i<4 else '#3f9a34',0,.18,.3,8,.2,coat=.9),n=24)
                else: rocha(s,(0,0,z),.16,cla(pe,.15),mat(cla(pe,.12),0,.45,.6,14,.6,coat=.4),12,(1.05,1.05,.85),(.72,.95)); s.tubo([(.165*math.cos(q),.165*math.sin(q),z+.02) for q in [i2*.5 for i2 in range(8)]],.016,'#3a1a0c','pano')
        L=novos(um); grupo(L,Matrix.Translation((-.10,.10,0))@Matrix.Rotation(math.radians(-38),4,'Y')); L=novos(um); grupo(L,Matrix.Translation((.12,-.18,0))@Matrix.Rotation(math.radians(32),4,'Y')); return dict(incl=8,folga=1.04)
    if k=='bolinho': # bolinhos dourados numa folha
        s.folha((-.95,0,-.32),(1,-.1,.05),(0,-.35,1),1.9,'#4f8a34'); [rocha(s,c,.34,'#e0982e',mat('#dc8f2a',0,.7,.8,22,.9,coat=.2),22,(1,1,.86),(.86,1.0)) for c in ((-.34,-.06,-.02),(.34,-.02,-.02),(.02,-.34,-.04),(.0,.05,.36))]; [s.folha((x,-.42,.30),(d,-.1,.5),(0,-1,.4),.16,'#7ac04a') for x,d in ((-.02,.6),(.05,-.5))]; return dict(incl=26,giro=-8,folga=1.06)
    if k=='iscas': # tiras fritas no cone de papel
        pele(lambda u,v:((.10+.50*v)*math.cos(2*pi*u),(.10+.42*v)*math.sin(2*pi*u),-.95+1.05*v-.10*v*math.sin(2*pi*u)),48,14,mat('#ead8ac',0,.8,.4,14,.5,escuro=.2),fecha=True,esp=.02); [s.tubo([(.60*math.cos(q),.52*math.sin(q),.10-.10*math.sin(q)) for q in [2*pi*i/50 for i in range(50)]],.020,'#c8a868','pano',fecha=True)]
        for i in range(15): q=i*2.4; d=.40*math.sqrt((i+.5)/15); s.tubo(suave([(d*.5*math.cos(q),d*.5*math.sin(q),-.30),(d*math.cos(q),d*math.sin(q),.25),(d*1.5*math.cos(q),d*1.3*math.sin(q)-.02,.56+.22*s.rnd.random())],14),.075,['#e8a23a','#dc8c28','#f0b850'][i%3],'pano',R=lambda u:.85+.15*math.sin(u*9))
        s.cinta([(.40*math.cos(q),.335*math.sin(q)-.004,-.40) for q in [2*pi*i/30 for i in range(31)]],[(math.cos(q),math.sin(q),0) for q in [2*pi*i/30 for i in range(31)]],.075,'#b3202a',False); return dict(incl=14,rot=8,folga=1.05)
    if k=='cha': # xícara com pires, e uma flor boiando
        torno([(0,-.46),(.50,-.46),(.86,-.36),(.92,-.33),(.90,-.29),(.52,-.38),(0,-.38)],mat('#f0ead8',0,.25,.2,10,.1,coat=.7),n=64); torno(suave([(.22,-.38),(.34,-.34),(.56,-.10),(.62,.26)],30)+[(.65,.29),(.62,.31),(.58,.27),(.52,-.06)],mat('#f4eedc',0,.22,.2,10,.1,coat=.8),n=64); [s.tubo([(r_*math.cos(q),r_*math.sin(q),z) for q in [2*pi*i/60 for i in range(60)]],.022,OURO_,'metal',fecha=True) for r_,z in ((.64,.295),(.915,-.31))]
        s.tubo([(.60+.24*math.sin(q),0,.06+.19*math.cos(q)) for q in [pi*i/16 for i in range(17)]],.050,'#f0ead8','osso'); torno([(0,.20),(.59,.20)],mat('#c87a24',0,.1,.1,5,.1,coat=1,brilho=('#c87a24',.25)),n=48); [s.folha((0,0,.22),(math.cos(q),math.sin(q),.12),(0,0,1),.26,'#ff9ac0') for q in [2*pi*i/6 for i in range(6)]]; s.ponto((0,0,.26),.07,'#ffd84a','osso'); [s.ponto((.61*math.cos(q),.61*math.sin(q),.10),.045,'#3a62a8','pano') for q in [-pi/2+i*.55 for i in (-2,-1,0,1,2)]]; return dict(incl=30,giro=-16,folga=1.06)
    if k=='biscoito': # pilha de biscoitos com o talho em cruz
        def b(x,y,z,g,c): L=novos(lambda:(torno(suave([(0,-.09),(.42,-.09),(.52,-.02),(.50,.07),(.38,.11),(0,.12)],30),mat(c,0,.75,.7,18,.7,coat=.12),n=48),[rocha(s,(.34*math.sqrt(s.rnd.random())*math.cos(q),.34*math.sqrt(s.rnd.random())*math.sin(q),.12),.045,'#6a3a1c','pano',7) for q in [i*.9 for i in range(7)]])); grupo(L,Matrix.Translation((x,y,z))@Matrix.Rotation(g,4,'X')@Matrix.Rotation(g*.6,4,'Y'))
        b(-.04,.05,-.42,.02,'#c8853a'); b(.05,.02,-.21,-.05,'#d4933f'); b(-.03,.04,.0,.05,'#cc8a3a'); b(.03,.0,.21,-.04,'#d8984a'); b(.52,-.50,-.22,1.05,'#d08c3c'); return dict(incl=20,giro=-10,folga=1.08)
    if k=='banquete': # travessa de prata com o peixe grande, taça, vela e frutas
        pele(lambda u,v:(1.18*v*math.cos(2*pi*u),.62*v*math.sin(2*pi*u),-.12+.12*v**6),72,14,s.mat(PRATA,'metal'),fecha=True,esp=.03); s.tubo([(1.18*math.cos(q),.62*math.sin(q),0) for q in [2*pi*i/80 for i in range(80)]],.045,OURO_,'metal',fecha=True); L=novos(lambda:peixe_(s,'#e0882c','#ffd890',True)); grupo(L,Matrix.Translation((.04,-.04,.18))@Matrix.Rotation(math.radians(-60),4,'X')@Matrix.Scale(1.12,4))
        [s.folha((x,-.44,.02),(d,-.3,.3),(0,-.3,1),.26,'#4f9a34') for x,d in ((-.7,-.6),(-.5,.4),(.5,-.4),(.72,.6))]; [limao(x,-.42,.04) for x in (-.18,.20)]; [bola((x,y,.12),.13,mat(c,0,.2,.2,8,.1,coat=.9)) for x,y,c in ((-.88,-.06,'#c8202a'),(-.80,.22,'#7a2a8a'),(.90,.0,'#c8202a'),(.84,.26,'#f0a020'))]
        torno([(0,.02),(.16,.02),(.17,.05),(.04,.09),(.035,.34),(.10,.42),(.19,.56),(.20,.80),(.17,.80),(.15,.58)],s.mat(OURO_,'metal'),(-.52,.46,0)); torno([(0,.70),(.17,.70)],mat('#8a1024',0,.1,0,coat=1),(-.52,.46,0)); torno([(0,0),(.10,0),(.10,.62),(.07,.66),(0,.66)],mat('#f8f0dc',0,.5,.2,10,.2),(.50,.48,0)); s.tubo([(.50,.48,.64),(.50,.47,.76),(.51,.48,.90)],.055,'#ffb030','luz',R=lambda u:max(.05,math.sin(pi*(.25+.75*u)))); return dict(incl=26,giro=-8,folga=1.04)
    if k=='martelo-desmanche': # cabeça de ferro com a unha atrás, cabo gasto e a tira de couro pra prender no cinto
        s.ouro(OURO_); fe=s.mat('#8d9aa8','lamina'); cl=s.mat('#c6d0da','lamina'); torno(suave([(.0,-1.02),(.085,-1.0),(.105,-.90),(.085,-.60),(.075,-.20),(.085,.30),(.095,.62),(.0,.64)],40),s.mat('#8a5a34','madeira'))
        s.prims2([B((-.04,0,.42),(.24,.155,.155),'#8d9aa8',.03),B((-.36,0,.42),(.10,.115,.115),'#7d8896',.02)],'metal',.014,2); torno([(0,0),(.20,0),(.215,.03),(.215,.14),(.19,.18),(0,.18)],cl,n=48).matrix_world=Matrix.Translation((-.44,0,.42))@Matrix.Rotation(-pi/2,4,'Y')
        placa(contorno_f([(.18,.57),(.44,.55),(.70,.38),(.82,.16),(.70,.24),(.46,.32),(.18,.28)]),[cl,fe],[(.05,.13,0)],G,.01); s.cinta([(.105*math.cos(q),.105*math.sin(q),.24) for q in [2*pi*i/24 for i in range(25)]],[(math.cos(q),math.sin(q),0) for q in [2*pi*i/24 for i in range(25)]],.06,OURO_,False,'metal')
        [s.tubo([(.094*math.cos(q),.094*math.sin(q),z+.012*math.sin(q)) for q in [2*pi*i/22 for i in range(22)]],.022,'#5a341c','pano',fecha=True) for z in [-.90+.052*i for i in range(9)]]; s.tubo([(.05,-.08,-.92),(.20,-.12,-1.06),(.30,-.10,-.92),(.24,-.06,-.74),(.08,-.09,-.70)],.018,'#6e4224','pano'); return dict(rot=-34,giro=14,incl=6,folga=1.08)
    if k.startswith('bolsa-'): # saquinho de couro das conquistas: quanto melhor, mais nobre o pano, o cordão e o sinete
        n=('bronze','prata','ouro').index(p[1]); w,m,g=[('#7a4a28','#c07a3a','#e08030'),('#2f4f86','#c2ccd8','#58b8ff'),('#7a1f34','#e8b63e','#ffd040')][n]; s.ouro(m); s.g=g; pr=suave([(.0,-.62),(.34,-.60),(.60,-.40),(.68,-.10),(.58,.22),(.36,.42),(.19,.50),(.20,.56),(.34,.70),(.40,.78)],60); N=len(pr)-1
        def saco(u,v): r,z=pr[min(N,round(v*N))]; q=2*pi*u; d=1+.045*math.sin(q*9)*max(0,min(1,(z+.15)/.6))+.02*math.sin(q*3+z*4); return (r*d*math.cos(q),r*d*.86*math.sin(q),z)
        pele(saco,96,60,s.mat(w,'pano'),esp=.02); s.tubo([(.225*math.cos(q),.20*math.sin(q),.52) for q in [2*pi*i/40 for i in range(40)]],.036,m,'metal',fecha=True)
        [s.tubo([(.05*sg,-.21,.52),(.17*sg,-.32,.40),(.24*sg,-.47,.22),(.22*sg,-.58,.06)],.020,cla(w,.45),'pano') for sg in (-1,1)]; [bola((.22*sg,-.60,.03),.055,s.mat(m,'metal')) for sg in (-1,1)]
        torno([(0,0),(.20,0),(.215,.02),(.215,.05),(.17,.065),(.165,.045),(0,.045)],s.mat(m,'metal'),n=48).matrix_world=Matrix.Translation((0,-.565,-.16))@Matrix.Rotation(pi/2,4,'X'); s.gema((0,-.64,-.16),.085 if n else .06) if n else placa(estrela(5,.12,.055),[s.mat(cla(m,.35),'metal')]*2,[(.012,.02,0)],lambda q:(q[0],-.60-q[1],q[2]-.16),.004); return dict(giro=-10,incl=12,folga=1.08)
    if k=='solvente': return frasco(s,M('#3cc85a','#28b8a0','#ff60b0'),M(0,1,2),True,M(PRATA,PRATA,OURO_))
    if k.startswith('elixir'): n='pmg'.index(p[1]); return frasco(s,['#9040d8','#b450ff','#28b8f4'][n],n,True,[PRATA,OURO_,OURO_][n])
    if k.startswith('pocao'): n='pmrgf'.index(p[2]); return frasco(s,dict(vida=['#d8202e','#e6263a','#d61c4e','#f02c40','#ff3a4a'],mana=['#2a58e0','#3a6cf6','#3158e8','#3f78ff','#4a90ff'])[p[1]][n],min(n,1) if n<3 else n-1,n==2,OURO_,'#ffd040' if n>3 else None)
    if k in('bencao','precisao'):
        pg,m=(M('#f6e8c8','#f6e8c8','#d8f0dc'),M(OURO_,OURO_,'#38b8c0')) if k=='bencao' else (M('#dfe8f4','#dfe8f4','#f4dcc0'),M('#3a78d8','#3a78d8','#e05a2a')); s.ouro(m); mp=mat(pg,0,.75,.4,10,.4,escuro=.25); f=lambda u,v:((u*2-1)*.52+.0,-.05*math.sin(pi*v)-.03*math.sin(v*7+u),-.62+1.24*v); pele(f,14,30,mp,esp=.02,sub=1)
        for sg in (-1,1): z=sg*.64; pele(lambda u,v:((u*2-1)*.55,.04+.115*math.cos(2*pi*v),z+.115*math.sin(2*pi*v)),4,24,mp); [torno([(0,0),(.09,0),(.13,.03),(.125,.09),(.08,.12),(.10,.17),(.06,.22),(0,.23)],s.mat(m,'metal')).__setattr__('matrix_world',Matrix.Translation((x*.55,.04,z))@Matrix.Rotation(x*pi/2,4,'Y')) for x in (-1,1)]
        s.tubo([(-.42,-.075,-.44),(.42,-.075,-.44),(.42,-.09,.44),(-.42,-.09,.44)],.012,esc(pg,.45),'pano',fecha=True); L=novos(lambda:simbolo(s,'sol' if k=='bencao' else 'mira',-.10)); [setattr(o,'data',o.data) for o in L]; bpy.context.view_layer.update()
        for o in L:
            for i in range(len(o.data.materials)): o.data.materials[i]=s.mat('#8a3a18' if k=='bencao' else '#1f4a9a','pano')
        s.prims2([E((.30,-.12,-.50),(.12,.04,.12),'#b0241c')],'pano',.012,2); s.tubo([(.30+.07*math.cos(q),-.165,-.50+.07*math.sin(q)) for q in [2*pi*i/20 for i in range(20)]],.012,'#7a1410','pano',fecha=True); return dict(giro=-14,rot=6,incl=6,folga=1.10)
    if k=='oleo-tempera':
        h,r_=M(('#8a9a20','#e8d8b0'),('#1f8a70','#e8d8b0'),('#8a2a5a','#58c8c0')); s.ouro(M('#8a96a4',PRATA,OURO_)); torno(suave([(0,-.02),(.40,0),(.50,.12),(.50,.62),(.40,.82),(.18,.96),(.15,1.20)],40)+[(.22,1.22),(.22,1.30),(.14,1.31)],mat(h,0,.14,.2,3,.05,coat=1,brilho=(h,.25)),n=64); torno([(0,1.30),(.15,1.30),(.17,1.42),(.20,1.52),(.15,1.60),(0,1.62)],mat('#a8241c' if nv!='alto' else '#d8a030',0,.35,.4,12,.4,coat=.5)); s.tubo([(.18+.0*i,-.10,1.36-.09*i) for i in range(3)],.045,'#a8241c' if nv!='alto' else '#d8a030','pano',R=lambda u:1-.5*u)
        L_=lambda u,v:(.530*math.sin((u*2-1)*.75),-.530*math.cos((u*2-1)*.75),.16+.44*v); pele(L_,20,8,mat(r_,0,.8,.4,14,.4),esp=.01); s.tubo([L_(0,0),L_(.5,0),L_(1,0),L_(1,1),L_(.5,1),L_(0,1)],.014,esc(r_,.4),'pano',fecha=True); s.tubo([(.0,-.545,.50),(-.10,-.535,.34),(-.07,-.54,.25),(.0,-.545,.22),(.07,-.54,.25),(.10,-.535,.34)],.020,'#3a2418','pano',fecha=True); [s.tubo([(.505*math.cos(q),.505*math.sin(q),z) for q in [2*pi*i/50 for i in range(50)]],.024,s.c,'metal',fecha=True) for z in (.10,.66)]; s.tubo([(.17*math.cos(q),.17*math.sin(q),1.08) for q in [2*pi*i/30 for i in range(30)]],.035,s.c,'metal',fecha=True); return dict(rot=8,incl=12,folga=1.10)
    if k.startswith('anel'): a=dict(critico=(OURO_,'#e0243a'),mira=(PRATA,'#f0b428'),combatente=('#7d8796','#f07a22'),arcano=('#8a78c0','#a44cf4'),muralha=('#b07f48','#3d72d8'))[p[1]]; return anel_(s,*a,p[1])
    if k.startswith('colar'): return colar_(s,p[1])
    if k.startswith('brinco'): return brinco_(s,p[1])
    if k.startswith('bracelete'): return bracelete_(s,p[1])
    if k.startswith('capa'): return capa_(s,p[1])
    if p[0] in('caldo','ensopado'): n='pmg'.index(p[1]); s.d=dict(m=''); return tigela(s,['#9a6a44','#3a62a8','#2f7ab8'][n] if p[0]=='caldo' else ['#5a5664','#a04a28','#4a7a2a'][n],['#e8c878','#f0a828','#f07a3a'][n] if p[0]=='caldo' else ['#a86a34','#d84a1c','#8aa82a'][n],['baixo','medio','alto'][n],p[0]=='ensopado')
    if p[0]=='brasa':
        n='pmg'.index(p[1]); L=novos(lambda:peixe_(s,['#7a5a3c','#e09a1c','#d8381c'][n],['#c8b090','#ffe07a','#ff9a70'][n],True)); grupo(L,Matrix.Translation((0,-.05,.10))@Matrix.Rotation(math.radians(-52),4,'X')); L=novos(lambda:[s.tubo([(x-.05,-.125,.17),(x+.0,-.135,.02),(x+.05,-.12,-.14)],.018,'#3a1a0c','pano',R=lambda u:.4+math.sin(u*pi)) for x in (.24,.08,-.08,-.24)]); grupo(L,Matrix.Translation((0,-.05,.10))@Matrix.Rotation(math.radians(-52),4,'X'))
        placa(contorno_f([(-.98,.42),(0,.50),(.92,.42),(.96,0),(.92,-.42),(0,-.50),(-.98,-.42),(-1.0,0)]),[s.mat('#8a5c38','madeira')]*2,[(.03,.06,0)],lambda p:(p[0],p[2],p[1]-.10),.04); [s.folha((x,-.36,-.02),(d,-.2,.25),(0,-.3,1),.26,'#5aa03a') for x,d in ((.62,.9),(.55,.2),(-.30,-.8))]; [ (torno([(0,.0),(.13,.0),(.13,.03),(0,.03)],mat('#f4d840',0,.4,.3,20,.2,coat=.3)).__setattr__('matrix_world',Matrix.Translation((x,-.33,-.02))@Matrix.Rotation(.25,4,'X'))) for x in (.12,.32)]
        [s.tubo([(x+.13*math.cos(q),-.33+.13*math.sin(q),.0) for q in [2*pi*i/20 for i in range(20)]],.014,'#e8b820','pano',fecha=True) for x in (.12,.32)]; return dict(incl=38,giro=-12,folga=1.06)
    if k=='pedra-refino':
        h=M('#5a78d0','#4a88f0','#e07a30'); rocha(s,(0,.1,.12),.58,h,mat(h,.25,.22,.9,6,.25,coat=.6,brilho=(h,.16)),20,(.8,.7,1.12),(.58,.90)); rocha(s,(.42,-.18,-.24),.36,'',mat(cla(h,.15),.25,.22,.9,6,.25,coat=.6,brilho=(h,.16)),20,(.85,.8,1.1),(.58,.90)); rocha(s,(-.42,-.16,-.30),.32,'',mat(h,.25,.22,.9,6,.25,coat=.6,brilho=(h,.16)),20,(1,1,1),(.58,.90))
        return dict(incl=14,folga=1.10)
    if k=='ouro':
        m=mat('#f0b830',1,.25,.6,30,.12,escuro=.2)
        def moeda(c,rx,ry,rz=0): L=novos(lambda:(torno([(0,.035),(.20,.035),(.215,.05),(.25,.05),(.265,.03),(.265,-.03),(.25,-.05),(0,-.05)],m,n=40),placa(estrela(5,.13,.055),[m]*2,[(.01,.02,0)],lambda p:(p[0],p[2],.035+max(0,p[1])),.002))); grupo(L,Matrix.Translation(c)@Euler((rx,ry,rz)).to_matrix().to_4x4())
        for i in range(5): moeda((-.36,.1,-.28+.10*i),.03*(i%3-1),.05*(i%2),i)
        for i in range(8): moeda((.06+.015*(i%2),.22,-.28+.10*i),.03*(i%3-1),.04*(i%2),i)
        for i in range(3): moeda((.44,.08,-.28+.10*i),.03,.05*(i%2),i)
        for c,a,b in (((-.12,-.34,-.24),.25,.1),((.28,-.36,-.26),.1,-.2),((-.52,-.30,-.27),.1,.1),((.62,-.22,-.27),0,.2),((.10,-.52,-.29),.05,.0),((-.02,-.26,.0),1.25,.25)): moeda(c,a,b,a*7)
        return dict(incl=30,folga=1.06)
    if k=='minerio':
        b,g,gl=M(('#5e5650','#e8601c',.0),('#6a6a70','#dfe8f4',1),('#2c2838','#3a5ae0',.0)); 
        for c,r in (((-.18,.10,.06),.52),((.40,-.04,-.16),.36),((-.40,-.24,-.28),.30),((.16,-.30,-.32),.26)): rocha(s,c,r,b,'pedra',15)
        mg=mat(g,1 if nv!='alto' else .4,.25,.8,20,.2,coat=.4,brilho=(g,.10 if nv!='alto' else .5))
        for c,r in (((-.30,-.32,.30),.13),((-.02,-.36,.12),.15),((-.40,-.40,.02),.10),((.42,-.36,-.02),.11),((.10,-.20,.42),.11),((.54,-.24,.06),.08),((-.36,-.50,-.22),.09),((.20,-.52,-.22),.09)): rocha(s,c,r,'',mg,9)
        return dict(incl=14,folga=1.08)
    if k=='lisa':
        h=M('#a8a49a','#6a90d0','#2c3c6a'); m=mat(h,0,.12,.1,2.2,.06,coat=1,escuro=.4); T=m.node_tree; o=torno([(.62*math.sin(q),-.30*math.cos(q)) for q in [pi*i/30 for i in range(31)]],m,n=64); o.matrix_world=Matrix.Diagonal((1.12,.85,1,1)); o2=torno([(.32*math.sin(q),-.17*math.cos(q)) for q in [pi*i/20 for i in range(21)]],mat(esc(h,.18),0,.14,.1,2.2,.06,coat=1),(-.42,-.52,-.16),40); o3=torno([(.22*math.sin(q),-.12*math.cos(q)) for q in [pi*i/20 for i in range(21)]],mat(cla(h,.25),0,.14,.1,2.2,.06,coat=1),(.40,-.56,-.20),40)
        return dict(incl=20,folga=1.12)
    if k=='cristal':
        h=M('#a070e8','#58b8f4','#f0e4c0'); [cristal(s,c,d,L,r,h if i%2==0 else cla(h,.2)) for i,(c,d,L,r) in enumerate((((0,.05,-.45),(.04,0,1),1.25,.20),((.20,0,-.45),(.45,-.1,1),.92,.15),((-.20,0,-.45),(-.42,-.1,1),.98,.16),((.05,-.22,-.45),(.12,-.45,1),.66,.13),((-.12,-.18,-.45),(-.75,-.3,.8),.62,.11),((.28,-.12,-.45),(.95,-.3,.7),.56,.10)))]
        for c,r in (((0,0,-.52),.36),((.36,-.12,-.55),.22),((-.36,-.10,-.55),.24),((.05,-.34,-.58),.20)): rocha(s,c,r,'#4e4658','pedra',13,(1.1,1,.65))
        return dict(incl=8,folga=1.08)
    if k=='cristal-raro':
        h,g=M(('#f03a98','#ffc0e0'),('#7ab0ff','#1838a0'),('#b04af0','#3a0a6a')); s.ouro(M(OURO_,PRATA,OURO_)); [cristal(s,(0,0,0),(0,0,sg),.82,.44,h,8,.80) for sg in (1,-1)]; s.tubo([(.46*math.cos(q),.46*math.sin(q),0) for q in [2*pi*i/50 for i in range(50)]],.045,s.c,'metal',fecha=True); [s.tubo([(.47*math.cos(q)*(1-abs(v)*.92),.47*math.sin(q)*(1-abs(v)*.92),v*.80) for v in [-.9+1.8*i/20 for i in range(21)]],.016,s.c,'metal') for q in [i*pi/2+.4 for i in range(4)]]; s.g=g; s.gema((0,-.47,0),.13); return dict(incl=12,giro=-14,folga=1.10)
    if k=='lingote':
        h=M('#9a8e88','#dfe6f0','#3c54b8'); m=mat(h,1,.28,.8,24,.12,escuro=.14)
        for c,a in (((-.32,0,-.20),.08),((.34,.03,-.20),-.06),((0,.0,.13),.16)):
            L=novos(lambda:(pele(lambda u,v:(lambda q:(q[0]*(.29-.075*v),q[1]*(.62-.075*v),-.15+.30*v))([(-1,-1),(1,-1),(1,1),(-1,1)][round(u*4)%4]),4,2,m,fecha=True),pele(lambda u,v:((u*2-1)*.215,(v*2-1)*.545,.15),2,2,m),pele(lambda u,v:((u*2-1)*.14,(v*2-1)*.42,.151),2,2,m))); [setattr(f,'use_smooth',False) for o in L for f in o.data.polygons]; s.ouro(h); L+=novos(lambda:(s.tubo([(-.14,-.42,.152),(.14,-.42,.152),(.14,.42,.152),(-.14,.42,.152)],.016,cla(h,.2),'metal',fecha=True),placa(estrela(4,.11,.045),[m]*2,[(.01,.025,0)],lambda p:(p[0],p[2],.15+max(0,p[1])),.002))); grupo(L,Matrix.Translation(c)@Matrix.Rotation(a,4,'Z'))
        return dict(incl=30,giro=-32,folga=1.08)
    if k=='lenha':
        b,c=M(('#6a4428','#ecc890'),('#6a2c1c','#e09a5c'),('#8a8478','#f4ecd8'))
        def tora(cc,r,a):
            L=novos(lambda:(pele(lambda u,v:(r*(1+.045*math.sin(11*2*pi*u+v*4)+.03*math.sin(23*2*pi*u))*math.cos(2*pi*u),-.60+1.2*v,r*(1+.045*math.sin(11*2*pi*u+v*4)+.03*math.sin(23*2*pi*u))*math.sin(2*pi*u)),70,14,mat(b,0,.85,.7,9,1.0,(1,.15,1),escuro=.1),fecha=True),[pele(lambda u,v:(r*.96*v*math.cos(2*pi*u),y,r*.96*v*math.sin(2*pi*u)),40,3,mat(c,0,.7,.2,20,.3),fecha=True) for y in (-.602,.602)],[s.tubo([(r*q_*(1+.04*math.sin(3*t))*math.cos(t),-.606,r*q_*(1+.04*math.sin(3*t))*math.sin(t)) for t in [2*pi*i/40 for i in range(40)]],.007,esc(c,.4),'pano',fecha=True) for q_ in (.22,.42,.62,.80)],s.tubo([(0,-.608,0),(r*.7,-.608,r*.35)],.010,esc(c,.55),'pano',R=lambda u:1.2-u))); grupo(L,Matrix.Translation(cc)@Matrix.Rotation(a,4,'Z'))
        tora((-.31,0,-.24),.30,.05); tora((.32,.02,-.24),.29,-.04); tora((0,.02,.28),.31,.02); nv!='baixo' and s.cinta([(1.0*math.cos(q)*.70,-.12,.02+.62*math.sin(q)) for q in [2*pi*i/40 for i in range(41)]] if 0 else [],[],.05) if 0 else None; return dict(incl=18,giro=-34,folga=1.08)
    if k=='madeira':
        h=M('#d8a060','#8a4e2a','#cdb8a0')
        for i,(z,a,x) in enumerate(((-.34,.05,0),(-.17,-.10,.04),(.0,.08,-.03),(.17,-.05,.03))): L=novos(lambda:(s.prims2([B((0,0,0),(.82,.24,.075),[h,cla(h,.12),esc(h,.10),cla(h,.2)][i],.015)],'madeira',.02,1),[s.tubo([(-.78+1.56*j/20,-.242,q_+.012*math.sin(j*.5+q_*40)) for j in range(21)],.006,esc(h,.45),'pano') for q_ in (-.035,.02)],[s.tubo([(-.76+1.52*j/20,q_+.02*math.sin(j*.4+i+q_*20),.077) for j in range(21)],.006,esc(h,.4),'pano') for q_ in (-.15,-.03,.09)])); grupo(L,Matrix.Translation((x,0,z))@Matrix.Rotation(a,4,'Z'))
        [s.cinta([(x,-.29,-.44+.72*i/8) for i in range(9)]+[(x,-.27+.54*i/6,.275) for i in range(7)],[(0,-1,0)]*9+[(0,0,1)]*7,.035,'#d8c8a0' if nv!='medio' else '#a83226',False) for x in (-.45,.45)]; return dict(incl=28,giro=-28,folga=1.08)
    if k=='seiva':
        h=M('#ffae20','#ff6a18','#20c8a8'); m=mat(h,0,.05,.05,3,.02,coat=1,brilho=(h,.45)); torno([(0,-.62)]+[(.50*math.sin(q)*(1 if q<1.7 else 1),-.12-.50*math.cos(q)) for q in [.15+1.75*i/18 for i in range(19)]]+[(.40,.18),(.26,.42),(.13,.62),(.05,.78),(0,.86)],m,n=56,sub=1); torno([(0,-.25),(.13,-.22),(.17,-.13),(.12,.0),(.03,.14),(0,.16)],m,(.50,-.22,-.36),32,sub=1); [bola(c,r,mat(cla(h,.7),0,.1,0,brilho=(cla(h,.6),1.2))) for c,r in (((-.18,-.40,.08),.05),((-.10,-.44,-.04),.03),((.20,-.42,-.30),.035))]; return dict(incl=6,folga=1.14)
    if k=='cerne':
        w,g=M(('#7a3a24','#ff5a38'),('#3a2848','#b060ff'),('#1c4a70','#38c8ff')); torno([(0,-.16),(.60,-.16),(.66,-.10),(.68,.0),(.66,.10),(.58,.14),(0,.14)],mat(w,0,.8,.8,12,1.0,escuro=.12),n=64).matrix_world=Matrix.Rotation(pi/2,4,'X'); [s.tubo([(r*(1+.025*math.sin(5*q+r*9))*math.cos(q),-.165,r*(1+.025*math.sin(5*q+r*9))*math.sin(q)) for q in [2*pi*i/60 for i in range(60)]],.020 if j%2 else .032,g,'luz',fecha=True) if j%2==0 else s.tubo([(r*math.cos(q),-.16,r*math.sin(q)) for q in [2*pi*i/60 for i in range(60)]],.022,cla(w,.25),'madeira',fecha=True) for j,r in enumerate((.20,.29,.38,.46,.54))]; bola((0,-.13,0),.12,mat(cla(g,.3),0,.1,0,brilho=(g,1.5),coat=1)); [s.tubo([(r*math.cos(a),-.17,r*math.sin(a)) for r in (.14,.30,.56)],.014,g,'luz',R=lambda u:1.2-.9*u) for a in (.5,2.2,3.9,5.3)]
        rn=[.66+.03*math.sin(i*1.9) for i in range(60)]; s.tubo([(rn[i]*math.cos(2*pi*i/60),0,rn[i]*math.sin(2*pi*i/60)) for i in range(60)],.085,esc(w,.25),'madeira',fecha=True); return dict(giro=-20,incl=10,folga=1.08)
    if k=='haste':
        w,f=M(('#d8a868','#e8e0d0'),('#8a5230','#c03a28'),('#d8c8b8','#d05858')); 
        for i,(x,y) in enumerate(((-.17,0),(.17,.02),(0,-.16),(0,.17),(-.02,.0))): torno([(0,-1.0+.03*i),(.10,-1.0+.03*i),(.105,-.5),(.10,.4),(.105,.95-.04*i),(0,.95-.04*i)],s.mat([w,cla(w,.15),esc(w,.12)][i%3],'madeira'),(x,y,0),28); s.tubo([(x+.055*math.cos(q),y-.0+.055*math.sin(q),.955-.04*i) for q in [2*pi*j/20 for j in range(20)]],.008,esc(w,.5),'pano',fecha=True)
        for z in (-.52,.48): [s.tubo([(.30*math.cos(q),.27*math.sin(q),z+d) for q in [2*pi*i/40 for i in range(40)]],.034,f,'pano',fecha=True) for d in (-.05,0,.05)]
        s.tubo(suave([(.0,-.29,.48),(.12,-.36,.40),(.05,-.36,.28)],14),.026,f,'pano'); s.tubo(suave([(.0,-.29,.48),(-.12,-.36,.38),(-.10,-.36,.24)],14),.026,f,'pano'); return dict(rot=40,incl=8,giro=10,folga=1.05)
    if k=='carvao':
        h=M('#241f1e','#2a3048','#1c50c8'); m=mat(h,.15,.28,1.0,10,.5,escuro=.2,coat=.35); [rocha(s,c,r,'',m,17) for c,r in (((-.22,.05,.18),.46),((.32,.0,-.08),.42),((-.38,-.16,-.30),.32),((.08,-.30,-.32),.32))]; return dict(incl=14,folga=1.08)
    if k=='folha':
        h=M('#4a9a34','#1f8a78','#4a78d8'); h2=M('#7ac048','#3ab89a','#8ab4f8'); [s.folha((0,.04*abs(i),-.62),(math.sin(a),-.10,math.cos(a)),(math.sin(a)*.2,-1,.15),L,[h,h2][j%2]) for j,(i,a,L) in enumerate(((2,-.95,1.0),(2,.95,1.0),(1,-.48,1.25),(1,.48,1.25),(0,.0,1.42)))]; [s.tubo([(.13*math.cos(q),-.02+.10*math.sin(q),-.60+d) for q in [2*pi*i/30 for i in range(30)]],.032,'#b88a4a','pano',fecha=True) for d in (0,.055,.11)]; s.tubo(suave([(.05,-.14,-.55),(.20,-.18,-.62),(.16,-.18,-.78)],14),.024,'#b88a4a','pano'); return dict(incl=4,folga=1.08)
    if k=='raiz':
        h=M('#e0a850','#8a3a62','#3a5a90'); v=M('#6ab83a','#4a9a34','#9ac83a'); F=lambda P,r0:s.tubo(suave(P,40),r0,h,'pano',R=lambda u:max(.06,(1-u)**.75*(1+.05*math.sin(u*40)))); F([(0,0,.32),(.02,-.02,.0),(-.03,-.02,-.36),(.06,0,-.80)],.27); F([(-.12,-.04,.12),(-.28,-.08,-.12),(-.36,-.06,-.52)],.13); F([(.12,-.04,.10),(.32,-.08,-.10),(.34,-.06,-.48),(.44,-.06,-.62)],.13); F([(.02,-.16,-.05),(-.10,-.26,-.30),(-.08,-.24,-.56)],.08)
        o=torno([(0,.52),(.14,.50),(.25,.40),(.275,.28),(.24,.14),(.18,.0)],s.mat(h,'pano'),n=36,sub=1); [s.tubo([(.272*math.cos(q),.272*math.sin(q),z+.02*math.sin(3*q)) for q in [-2.6+2.0*i/14 for i in range(15)]],.010,esc(h,.45),'pano') for z in (.36,.24,.10)]; [s.folha((0,0,.48),(math.sin(a),-.12,math.cos(a)),(math.sin(a)*.2,-1,.2),L,c) for a,L,c in ((-.6,.52,v),(.6,.52,v),(-.18,.66,cla(v,.15)),(.25,.60,cla(v,.1)))]; return dict(rot=8,incl=4,folga=1.08)
    if k in('flor','flor-rara'):
        rara=k=='flor-rara'; h=M('#e070d8','#ff9a28','#48b8f0') if not rara else M('#f4f0ff','#3a80ff','#d070ff'); mi=M('#ffc838','#ffe08a','#ff7a9a') if not rara else '#ffc030'; s.tubo(suave([(0,.05,.18),(.04,.06,-.30),(-.02,.05,-.92)],24),.040,'#4a8a34','pano'); [s.folha((.02,.03,z),(d,-.3,.45),(0,-1,.6),.46,'#5aa03a') for z,d in ((-.62,.9),(-.46,-.9))]
        n=(6 if not rara else 9)
        for cam in ((0,),(0,1))[rara]:
            for i in range(n):
                a=2*pi*(i+.5*cam)/n; d=V((math.sin(a),-.18-.35*cam,math.cos(a))).normalized(); b=V((math.cos(a),0,-math.sin(a))); L=(.56 if not rara else .60)*(1-.28*cam); w=(.25 if not rara else .155)*(1-.1*cam); nn=d.cross(b).normalized(); nn=nn if nn.y<0 else -nn; hh=h if (i+cam)%2==0 else cla(h,.18)
                f=lambda u,v:tuple(V((0,-.03-.05*cam,.22))+d*L*v+b*(u*2-1)*w*math.sin(pi*min(1,v*.86+.06))**.7*(1.12 if v>.6 else 1)+nn*(-.10*(u*2-1)**2*0+.10*math.sin(v*pi)-.12*v*v+.03*math.cos((u*2-1)*4))); pele(f,11,16,s.mat(hh,'pano'),esp=.012,sub=1); s.tubo([V(f(.5,j/12))+nn*.014 for j in range(1,11)],.008,esc(h,.25),'pano')
        bola((0,-.13-.06*rara,.22),.15,mat(mi,0,.7,.5,40,1.0)); [s.ponto((.12*math.cos(q)*r,-.27-.04*rara+.06*r,.22+.12*math.sin(q)*r),.026,cla(mi,.4),'pano') for i,(q,r) in enumerate([(j*2.4,math.sqrt(j/13)) for j in range(13)])]
        if rara: [bola(c,.022,mat('#ffffff',0,.2,0,brilho=(cla(h,.5),2.2))) for c in ((-.52,-.3,.62),(.56,-.3,.50),(.30,-.4,-.30),(-.40,-.4,-.22))]
        return dict(rot=6,incl=2,giro=-10,folga=1.08)
    if k=='tecido':
        h,f=M(('#e8dcc4','#c03a28'),('#2f6ab0','#e0b040'),('#a8d4ec','#f4f4f4')); 
        for i,z in enumerate((-.30,-.02,.26)): hh=[h,cla(h,.10),h][i]; pele(lambda u,v:(lambda c,q_:(math.copysign(abs(c)**.35,c)*.72,(-.46+.92*v),z+math.copysign(abs(q_)**.7,q_)*.135+.012*math.sin(v*16+i)))(math.cos(2*pi*u),math.sin(2*pi*u)),50,14,s.mat(hh,'pano'),fecha=True,sub=1); [pele(lambda u,v:((lambda c,q_:(math.copysign(abs(c)**.35,c)*.72*v,-.46-.02*(1-v),z+math.copysign(abs(q_)**.7,q_)*.135*v))(math.cos(2*pi*u),math.sin(2*pi*u))),50,6,s.mat(esc(hh,.08),'pano'),fecha=True)]; [s.tubo([(-.66*q_+1.32*q_*j/16,-.485,z+.05*w) for j in range(17)],.010,esc(h,.35),'pano') for q_,w in ((1,.0),(.98,1),(.98,-1))]
        for x in (.22,): s.cinta([(x,-.52,-.46+.90*i/8) for i in range(9)]+[(x,-.50+1.0*i/6,.425) for i in range(7)],[(0,-1,0)]*9+[(0,0,1)]*7,.10,f,False,'pano',.02)
        [s.prims2([E((.22+sg*.14,-.10,.47),(.13,.10,.055),f)],'pano',.014,3) for sg in (-1,1)]; s.prims2([E((.22,-.10,.48),(.05,.06,.05),esc(f,.2))],'pano',.012,2); return dict(incl=26,giro=-26,folga=1.08)
    if k=='tinta':
        h=M('#2a68d8','#4a2a9a','#0c5a8a'); m=M(OURO_,OURO_,'#e06a6a'); s.ouro(m); per=suave([(0,-.02),(.36,0),(.52,.14),(.50,.34),(.30,.50),(.17,.56)],36)+[(.17,.66),(.24,.68),(.24,.76),(.16,.77)]; torno(per,vidro(),n=60); torno([(r*.93,z+.02) for r,z in suave([(0,.0),(.36,.02),(.52,.15),(.49,.36)],24)]+[(0,.38)],liquido(h,.42),n=60); torno([(.17,.55),(.22,.57),(.23,.61),(.22,.65),(.17,.67)],s.mat(m,'metal')); s.pena((.04,.0,.42),(.42,.05,1),(-.2,-1,0),1.35,.17,M('#f4f0e8','#a060e8','#58c8f8'),-.12); s.tubo([(.04,0,.42),(.18,.02,.76)],.026,'#e8dcc0','osso'); s.prims2([E((-.46,-.30,-.02),(.14,.12,.012),h)],'pano',.01,1) ; return dict(incl=10,folga=1.06)
    if k=='couro':
        h=M('#c08850','#8a5430','#5a5048'); F=[(-.22,.62),(-.08,.72),(.08,.72),(.22,.62),(.42,.66),(.62,.80),(.72,.62),(.52,.42),(.42,.10),(.46,-.22),(.66,-.44),(.60,-.64),(.40,-.58),(.18,-.56),(.0,-.78),(-.18,-.56),(-.40,-.58),(-.60,-.64),(-.66,-.44),(-.46,-.22),(-.42,.10),(-.52,.42),(-.72,.62),(-.62,.80),(-.42,.66)]; P=contorno_f(F); o=placa(P,[s.mat(esc(h,.2),'pano'),mat(h,0,.72,.5,14,.7,escuro=.2)],[(.05,.045,0)],lambda p:(p[0],-p[1]-.05*math.sin(p[0]*5)*math.cos(p[2]*4),p[2]),.012); placa(contorno_f([(x*.62,z*.60) for x,z in F]),[mat(cla(h,.35),0,.8,.4,12,.6)]*2,[(.05,.02,0)],lambda p:(p[0],-.045-p[1]-.05*math.sin(p[0]*5)*math.cos(p[2]*4),p[2]),.002); s.pelo([((x*.97,-.0,z*.97),(x,-.25,z)) for x,z in P[::3]],.10,esc(h,.15),14,(0,0,-.4),.3,.008); return dict(incl=6,giro=-12,folga=1.08)
    if k=='garra':
        h=M('#efe4c8','#3a3048','#6a5e58'); 
        for i in range(3):
            x=(i-1)*.44; p=V((x-.06,.04*abs(i-1),.48+.06*(i==1))); s.tubo([p+V((.04*math.sin(t*2.6)+.30*t*t,-.26*math.sin(t*2.2),-1.12*t)) for t in [j/30 for j in range(31)]],.17,h,'osso',R=lambda u:max(.02,(1-u)**.72)); s.pelo([(p+V((.17*math.cos(q),.17*math.sin(q),.02)),(math.cos(q),math.sin(q),.2)) for q in [2*pi*j/12 for j in range(12)]],.20,M('#8a6242','#6a4a78','#8a7a68'),26,(0,0,.6),.4); s.prims2([E(p+V((0,0,.05)),(.17,.17,.11),M('#8a6242','#5a3a5a','#6a5a48'))],'pano',.018,3); [s.tubo([p+V((.166*math.cos(q),.166*math.sin(q),-.16-.10*j)) for q in [-2.6+2.0*w/10 for w in range(11)]],.007,esc(h,.4),'pano') for j in range(2)]
        return dict(incl=4,giro=-8,folga=1.08)
    if k in('tendao','tendao-raro'): r_=k!='tendao'; return disco_corda(s,M('#ead0a8','#b8745a','#5a9a78') if not r_ else M('#c8d8f0','#6a3ab0','#1c70e0'),M('#48b8f0','#a060ff','#38e0e8'),nv,r_)
    if k=='curtido':
        h,h2=M(('#a85c30','#6a3420'),('#8a5636','#d8b060'),('#7a7468','#4a4640')); 
        esp_=lambda q:.09+.030*q; pele(lambda u,v:((u*2-1)*.82,-esp_(v*13)*math.cos(v*13),esp_(v*13)*math.sin(v*13)),10,110,mat(h,0,.6,.6,20,.5,escuro=.12),esp=.035); r=esp_(13); y0,z0=-r*math.cos(13),r*math.sin(13); pele(lambda u,v:((u*2-1)*.82,y0-.02-.55*v,z0-.0-.55*v**.7*(0)-(.48+z0)*min(1,v*1.6)**1.3),10,16,mat(h,0,.6,.6,20,.5),esp=.035,sub=1)
        for x in (-.42,.42): s.cinta([(x,-.50*math.cos(q),.50*math.sin(q)) for q in [2*pi*i/40 for i in range(41)]],[(0,-math.cos(q),math.sin(q)) for q in [2*pi*i/40 for i in range(41)]],.085,h2); s.fivela((x,-.54,.05),.09,.085)
        return dict(incl=24,giro=-34,folga=1.08)
    if k=='peixe': peixe_(s,M('#6a9ac0','#e08a20','#d8382a'),M('#e4f0f2','#ffd870','#ffb090')); return dict(rot=-14,giro=-10,incl=6,folga=1.08)
    if k=='oleo':
        h=M('#f0c030','#d07818','#a8281c'); s.ouro(M(PRATA,OURO_,OURO_)); torno(suave([(0,-.02),(.40,0),(.56,.20),(.54,.46),(.30,.70),(.15,.82),(.14,1.10)],40)+[(.20,1.12),(.20,1.19),(.13,1.20)],vidro(),n=60); torno([(r*.93,z+.02) for r,z in suave([(0,0),(.40,.02),(.56,.20),(.53,.50)],28)]+[(0,.52)],liquido(h,.55),n=60); torno([(0,1.12),(.125,1.12),(.15,1.34),(.13,1.40),(0,1.41)],mat('#a8703c',0,.8,.4,18,.8)); [s.tubo([(.165*math.cos(q),.165*math.sin(q),z) for q in [2*pi*i/30 for i in range(30)]],.026,'#c9a870','pano',fecha=True) for z in (.92,.97,1.02)]
        L=novos(lambda:peixe_(s,'#c8a860','#f0e0b0')); grupo(L,Matrix.Translation((.05,-.58,.30))@Matrix.Rotation(-.35,4,'Y')@Matrix.Scale(.30,4)); s.tubo([(.57*math.cos(q),.57*math.sin(q),.26) for q in [2*pi*i/50 for i in range(50)]],.020,s.c,'metal',fecha=True) if nv!='baixo' else None; [bola((x,-.50,z),r,mat(cla(h,.6),0,.1,0,brilho=(cla(h,.5),.8))) for x,z,r in ((-.26,.44,.03),(-.14,.50,.022),(-.30,.16,.026))]; return dict(rot=8,incl=11,folga=1.10)
    if k=='concha':
        h,h2=M(('#f0a890','#fce4d0'),('#3a78e0','#a8d4ff'),('#2c3a5c','#7a94c8')); n=9
        f=lambda u,v,e=0:(lambda a,r:(math.sin(a)*r,-(.26*math.sin(v*pi*.62)+.045*abs(math.cos((u*2-1)*n*pi/2))*v+e),-.62+math.cos(a)*r))((u*2-1)*1.12,1.30*v*(1+.035*abs(math.cos((u*2-1)*n*pi/2)))); m=mat(h,0,.28,.4,10,.15,coat=.7,escuro=.15); o=pele(f,120,34,m,esp=.04); o.data.materials.append(mat(h2,0,.28,.4,10,.15,coat=.7))
        for p_ in o.data.polygons:
            i=p_.index//119; p_.material_index=1 if (i%7 in(5,6)) else 0
        for sg in (-1,1): placa([(0,-.62),(sg*.34,-.60),(sg*.30,-.46),(sg*.10,-.40)],[m]*2,[(.02,.06,0)],lambda p:(p[0],-p[1],p[2]),.03)
        s.tubo([f(i/119,1,.0) for i in range(120)],.022,h2,'osso'); return dict(incl=8,giro=-8,folga=1.10)
    if k=='perola':
        h,g=M(('#b88a70','#efe0d8'),('#3a5a88','#3a2a70'),('#6a2a90','#ff50d0')); n=9
        def val(sg): f=lambda u,v:(lambda a,r:(math.sin(a)*r,-math.cos(a)*r*.0+(.0),0))(0,0); fz=lambda u,v:(lambda a,r:(math.sin(a)*r*.80,.52-math.cos(a)*r*.92,(-.24*math.sin(v*pi*.62)-.03*abs(math.cos((u*2-1)*n*pi/2))*v)))((u*2-1)*1.25,1.12*v*(1+.03*abs(math.cos((u*2-1)*n*pi/2)))); o=pele(fz,100,24,mat(h,0,.4,.4,10,.3,coat=.4),esp=.03); s.tubo([fz(i/99,1) for i in range(100)],.024,cla(h,.3),'osso'); pele(lambda u,v:tuple(V(fz(u,v*.95))+V((0,0,.035))),70,16,mat(M('#e0b8a8','#7ab0d8','#d090e8'),.1,.16,0,6,.02,coat=1)); return o
        grupo(novos(lambda:val(1)),Matrix.Translation((0,0,-.12))); grupo(novos(lambda:val(1)),Matrix.Translation((0,.52,-.08))@Matrix.Rotation(math.radians(-68),4,'X')@Matrix.Diagonal((1,1,-1,1))@Matrix.Translation((0,-.52,0))); m=mat(g,.15,.08,0,3,0,coat=1,brilho=(g,.02 if nv=='baixo' else .4)); bola((0,-.05,.02),.24,m); return dict(incl=24,giro=-14,folga=1.08)
    if p[0]=='ferr':
        n=int(p[2]); mt_=['#8a8c94','#dce6f0','#4a62b0'][n-1]; w=['#8a5a34','#a0643a','#5a3a2a'][n-1]; s.ouro([ '#8a7a68',PRATA,OURO_][n-1]); s.t['g']=s.c; s.t['w']=w; s.t['r']=['#6a4a30','#8a3a2a','#2f3a7a'][n-1]; s.t['r2']=s.c; s.t['brilho'][s.c]=1; q=p[1]; s.t['gd']=s.c
        if q!='couro': 
            if q!='pesca' and q!='ervas': haste(s,-.75,.82,.055,(-.50,.46)); cabo(s,-.72,-.42,.060,4)
        if q=='mineracao':
            L=[(.0,.0),(.32,-.04),(.62,-.18),(.84,-.40)]; [s.tubo(suave([(sg*x,0,.74+z) for x,z in L],30),.095,mt_,'lamina',R=lambda u:max(.06,1-u**1.6*.96)) for sg in (-1,1)]; s.prims2([B((0,0,.74),(.11,.11,.12),s.c,.02),B((0,0,.58),(.075,.075,.08),s.c,.02)],'metal',.014,2); [s.ponto((0,-.115,z),.030) for z in (.70,.80)]; s.tubo([(-.45+.9*i/20,-.085+.02*abs(i-10)/10,.735-.10*((i-10)/10)**2) for i in range(21)],.014,s.c,'metal'); return dict(rot=40,giro=14,folga=1.04)
        if q=='lenhador':
            s.t['gume']=[[0,.10],[.10,.12],[.30,.24],[.36,.02],[.30,-.22],[.10,-.10],[0,-.09]]; P=[(x*1.55,z*1.55) for x,z in contorno(s.t['gume'])]; placa(P,[s.mat(cla(mt_,.25),'lamina'),s.mat(s.c,'metal'),s.mat(mt_,'lamina')],[(.085,.040,0),(.022,.052,1),(.008,.042,1)],lambda p:(p[0]+.02,-p[1],p[2]+.62),.004); s.prims2([B((0,0,.62),(.085,.085,.19),mt_,.02),B((-.12,0,.62),(.08,.065,.12),mt_,.02)],'metal',.014,2); [s.ponto((0,-.09,z),.026) for z in (.50,.62,.74)]; return dict(rot=40,giro=14,folga=1.04)
        if q=='couro':
            P=[(-.10,.0),(.10,.0),(.15,.18),(.20,.50),(.13,.82),(-.06,1.05),(-.10,.70),(-.09,.30)]; placa(contorno(P[::1]) if 0 else P,[s.mat(cla(mt_,.25),'lamina'),s.mat(mt_,'lamina')],[(.06,.036,0)],lambda p:(p[0],-p[1],p[2]),.003); torno([(.05,-.06),(.13,-.05),(.14,0),(.13,.05),(.06,.06)],s.mat(s.c,'metal')); torno([(0,-.78),(.09,-.77),(.115,-.66),(.085,-.45),(.10,-.22),(.08,-.05)],s.mat(w,'madeira')); [s.ponto((0,-.095,z),.028) for z in (-.20,-.40,-.60)]; torno([(0,-.86),(.09,-.85),(.12,-.79),(.09,-.74)],s.mat(s.c,'metal')); [s.tubo([(.092*math.cos(t),.092*math.sin(t),z) for t in [2*pi*i/24 for i in range(24)]],.014,s.t['r'],'pano',fecha=True) for z in (-.30,-.34,-.50,-.54)]; return dict(rot=42,giro=16,folga=1.05)
        if q=='pesca':
            C_=suave([(0,0,-.95),(0,0,-.2),(.02,0,.5),(.14,0,1.05)],50); s.tubo(C_,.060,w,'madeira',R=lambda u:1.1-.75*u); [s.tubo([V(C_[i])-V((0,0,.02)),V(C_[i])+V((0,0,.02))],.060*(1.1-.75*i/49)*1.35,s.c,'metal') for i in (14,24,34,44)]; cabo(s,-.92,-.52,.066,5); torno([(0,-.10),(.15,-.10),(.17,-.07),(.08,-.05),(.08,.05),(.17,.07),(.15,.10),(0,.10)],s.mat(s.c,'metal')).matrix_world=Matrix.Translation((.17,-.04,-.36))@Matrix.Rotation(pi/2,4,'X'); s.tubo([(.17,-.16,-.36),(.28,-.18,-.30)],.022,s.c,'metal'); s.ponto((.30,-.20,-.29),.045,'#c03a28','pano')
            s.tubo(suave([(.17,-.05,-.22),(.13,-.06,.4),(.16,-.02,1.05),(.42,-.04,.70),(.50,-.05,.20)],50),.008,'#f4ecd8','osso'); torno([(0,-.11),(.06,-.08),(.09,0),(.06,.08),(0,.11)],s.mat('#d83a28','pano'),(.50,-.05,.10)); torno([(0,.0),(.075,.02),(.06,.08),(0,.115)],s.mat('#f4f0e8','osso'),(.50,-.05,.105)); s.tubo([(.50,-.05,-.02),(.50,-.05,-.16)]+[(.50-.06+.06*math.cos(t),-.05,-.18-.07*math.sin(t)) for t in [pi*i/10 for i in range(11)]],.014,PRATA,'metal'); return dict(rot=30,folga=1.05)
        if q=='ervas':
            torno([(0,-.98),(.09,-.97),(.12,-.86),(.085,-.62),(.105,-.34),(.085,-.14)],s.mat(w,'madeira')); torno([(.06,-.16),(.12,-.15),(.13,-.09),(.12,-.03),(.06,-.02)],s.mat(s.c,'metal')); [s.tubo([(.095*math.cos(t),.095*math.sin(t),z) for t in [2*pi*i/24 for i in range(24)]],.014,s.t['r'],'pano',fecha=True) for z in (-.46,-.50,-.54)]
            ext=[(.46+.0+ -.56*math.cos(a),.34+.56*math.sin(a)) for a in [-.62+3.35*i/40 for i in range(41)]]; inn=[(.50-.44*math.cos(a)*(1),.30+.44*math.sin(a)) for a in [2.60-3.05*i/40 for i in range(41)]]; P=[(.0,-.08)]+ext+inn[2:]+[(.09,-.06)]; placa(P,[s.mat(cla(mt_,.25),'lamina'),s.mat(mt_,'lamina')],[(.035,.032,0)],lambda p:(p[0],-p[1],p[2]),.004); return dict(rot=26,giro=10,folga=1.05)
    raise KeyError(id)
def dcolor(id): return None
if __name__=='__main__':
    for id in _av2[2].split(',') if (_av2:=sys.argv) else []:
        t0=time.time(); novo()
        try: r=outro(O(id),id); foto(id,**r); print(id,round(time.time()-t0,1),'s',flush=True)
        except Exception as e: import traceback; print('ERRO',id,traceback.format_exc()[-500:],flush=True)
