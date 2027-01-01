# python armas.py temas.json tipo:conjunto,tipo:conjunto... : armas e escudos dos 26 conjuntos.
# A silhueta e o enfeite de cada conjunto vêm do jogo (temas.mjs); aqui o enfeite vira uma escultura só (voxel + alisar) e
# lâmina, gume, cabo, arco, escudo e instrumento são modelados de novo, com sulco, gravação, rebite, trança e quina gasta.
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from base import *
import json, random, colorsys, zlib
from mathutils import Matrix, Euler
TEMAS=json.load(open(sys.argv[1])); G=lambda p:(p[0],-p[1],p[2]); ESC_G=lambda p:(-p[2],-p[0],p[1])
# gravação da lâmina por conjunto
GRAVA=dict(corvo='pena',quadrilha='',cripta='runa',coveiro='runa',cofre='vinha',ferrovale='rebite',cordoaria='corda',tecela='runa',castelo='vinha',galhada='vinha',mare='onda',guia='runa',irmaos='vinha',aprendiz='',oficial='linha',mestre='vinha',obraprima='vinha',turno='runa',calada='runa',trono='runa',enferrujado='',bronze='linha',ferro='linha',aco='onda',temperado='runa',damasco='vinha')
def hsv(h): return colorsys.rgb_to_hsv(*[int(h[i:i+2],16)/255 for i in (1,3,5)])
def cor(h,s,v): return '#%02x%02x%02x'%tuple(int(255*max(0,min(1,c))) for c in colorsys.hsv_to_rgb(h%1,min(1,s),min(1,v)))
class Peca:
    def __init__(s,nome): s.n=nome; s.t=dict(TEMAS[nome]); s.M={}; s.foco=[]; s.rnd=random.Random(zlib.crc32(nome.encode()))
    # material pela cor e pelo papel que ela tem no conjunto
    def mat(s,h,papel=None):
        t=s.t; k=(h,papel)
        if k in s.M: return s.M[k]
        H,S,V=hsv(h); velho=t['gasto']
        if not papel:
            if h in (t['x'],t['orbe']['core']): papel='gema'
            elif t['brilho'].get(h,0)>0 or h in (t['g'],t['gd']): papel='metal'
            elif h==t['w']: papel='madeira'
            elif V>.72 and S<.35: papel='osso'
            elif .02<H<.12 and .25<S<.75: papel='madeira'
            else: papel='pano'
        if papel=='metal':
            ouro=.07<H<.16 and S>.42
            if ouro: m=mat(cor(min(H,.115),min(.86,S*1.12),max(.78,V)),1,.27,.7,26,.12,escuro=.12)
            else: m=mat(cor(H,S*1.1,min(.92,max(.36,V*1.12))),1,.45 if velho else .31,.85,30 if not velho else 14,.45 if velho else .1,escuro=.16,martelo=.12)
        elif papel=='lamina': m=mat(cor(H,S*1.15,min(.95,max(.42,V*1.1))),1,.46 if velho else .27,.6,30 if not velho else 12,.5 if velho else .06,(1,1,.14) if not velho else (1,1,1),escuro=.3)
        elif papel=='gema' and S<.16: m=mat(cor(H,S*1.6+.03,V*.66),0,.09,.15,4,0,brilho=(cor(H,S*1.6+.03,.9),.10),coat=1,escuro=.4) # pedra clara: pérola, não lâmpada
        elif papel=='gema': m=mat(cor(H,min(1,S*1.12),V*.85),0,.07,.15,4,0,brilho=(cor(H,min(1,S*1.25),1),.42),coat=1,escuro=.4)
        elif papel=='luz': m=mat(cor(H,S*.7,1),0,.4,0,brilho=(cor(H,min(1,S*1.1),1),2.4))
        elif papel=='madeira': m=mat(cor(H,min(1,S*1.2),max(.3,V*.95)),0,.5,.55,34,.7,(1,1,.10),escuro=.1,coat=.15)
        elif papel=='osso': m=mat(cor(H,min(1,S*1.25+.03),V*.93),0,.5,.35,20,.35,(1,1,.4),escuro=.14)
        else: m=mat(cor(H,min(1,S*1.15),max(.2,V*.92)),0,.58,.45,75,.5,escuro=.12)
        s.M[k]=m; return m
    # primitivas do jogo viram uma escultura por cor
    def prims(s,L,mapa=G,vx=.0028,liso=2,k=1,centro=(0,0,0),foco=False,papel=None):
        gr={}
        for p in L:
            if p.get('sub') or p.get('paint'): continue
            gr.setdefault((p['color'],bool(p.get('fac'))),[]).append(p)
        out=[]
        for (h,fac),l in gr.items():
            bm=bmesh.new()
            for p in l: junta(bm,p)
            for v in bm.verts: q=[centro[i]+(v.co[i]-centro[i])*k for i in range(3)]; v.co=mapa(q)
            bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('q'); bm.to_mesh(me); bm.free()
            o=poe(me,s.mat(h,papel)); gema=h in (s.t['x'],s.t['orbe']['core'])
            if fac:
                for f in me.polygons: f.use_smooth=False
            elif not gema:
                r=o.modifiers.new('v','REMESH'); r.mode='VOXEL'; r.voxel_size=vx; r.use_smooth_shade=True; a=o.modifiers.new('a','SMOOTH'); a.factor=.5; a.iterations=liso
            out.append(o)
            if foco: s.foco.append(o)
        return out
    def fio(s,P,r,h,papel=None,mapa=G,**k): return fio([mapa(p) for p in P],r,s.mat(h,papel),**k)
    def bola(s,c,r,h,papel=None,mapa=G,e=(1,1,1)): return bola(mapa(c),r,s.mat(h,papel),e)
def junta(bm,p):
    k=p['kind']; T=lambda M,vs:[setattr(v,'co',M@v.co) for v in vs]
    if k=='ell': g=bmesh.ops.create_uvsphere(bm,u_segments=28,v_segments=18,radius=1); T(Matrix.Translation(p['c'])@Matrix.Diagonal((*p['r'],1)),g['verts'])
    elif k=='box':
        r=min(p.get('round',.01),min(p['h'])*.95); b=bmesh.new(); bmesh.ops.create_cube(b,size=2); 
        for v in b.verts: v.co=Vector([v.co[i]*p['h'][i] for i in range(3)])
        bmesh.ops.bevel(b,geom=list(b.edges),offset=r,segments=3,profile=.5,affect='EDGES',clamp_overlap=True); M=Matrix.Translation(p['c'])@Euler(p.get('rot') or (0,0,0),'XYZ').to_matrix().to_4x4()
        mp={v:bm.verts.new(M@v.co) for v in b.verts}; [bm.faces.new([mp[v] for v in f.verts]) for f in b.faces]; b.free()
    elif k=='cone':
        a,b=Vector(p['a']),Vector(p['b']); ra,rb=p['ra'],p['rb']; d=b-a; L=d.length or 1e-6; q=d.to_track_quat('Z','Y').to_matrix(); n=p.get('fac') or 20; pr=[]
        if p.get('fac') or p.get('reto'): pr=[(0,0),(ra,0),(rb,L),(0,L+(.35*rb if not p.get('reto') else 0))]
        else: pr=[(ra*math.sin(i*pi/12),-ra*math.cos(i*pi/12)) for i in range(7)]+[(rb*math.cos(i*pi/12),L+rb*math.sin(i*pi/12)) for i in range(7)]
        cz=(a.z+b.z)/2; sz=p.get('sz') or 1; R=[]
        for r,z in pr:
            l=[]
            for i in range(n): w=2*pi*i/n+pi/6; v=a+q@Vector((r*math.cos(w),r*math.sin(w),z)); v.z=cz+(v.z-cz)*sz; l.append(bm.verts.new(v))
            R.append(l)
        for x,y in zip(R,R[1:]):
            for i in range(n): bm.faces.new((x[i],x[(i+1)%n],y[(i+1)%n],y[i]))
        bm.faces.new(R[0][::-1]); bm.faces.new(R[-1])
    elif k=='ring':
        n,m=40,12; V=[[bm.verts.new((p['c'][0]+(p['R']+p['r']*math.cos(b))*math.cos(a),p['c'][1]+p['r']*math.sin(b),p['c'][2]+(p['R']+p['r']*math.cos(b))*math.sin(a)*(p.get('sz') or 1))) for b in [j*2*pi/m for j in range(m)]] for a in [i*2*pi/n for i in range(n)]]
        for i in range(n):
            for j in range(m): bm.faces.new((V[i][j],V[(i+1)%n][j],V[(i+1)%n][(j+1)%m],V[i][(j+1)%m]))
def grupo(objs,M):
    e=bpy.data.objects.new('g',None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.parent=e
    e.matrix_world=M; return e
def novos(f):
    a=set(bpy.context.scene.objects); f(); return [o for o in bpy.context.scene.objects if o not in a and o.parent is None]
# ---------------------------------------------------------------- lâmina: fio polido, chapa, canal e gravação
def lamina(s,L,z0,w,e=.026,curva=0,grava=True,forma=None):
    t=s.t; m=t['meia']; cl,es=t['lam']; W=(lambda q:m[min(200,int(q*200))]*w) if not forma else (lambda q:forma(q)*w)
    X=(lambda q:-curva*q*q) if not callable(curva) else curva
    N=161; U=[-1,-.86,-.70,-.60,-.57,-.40,-.27,-.23,-.12,0,.12,.23,.27,.40,.57,.60,.70,.86,1]
    def E(a,q): c=.72 if a<.13 else .74 if a<.24 else 1 if a<.58 else .97 if a<.61 else (1-a)/.4; return e*c if q<.80 or a>.58 else e*(c+(1-c)*min(1,(q-.80)/.05))
    for lado in (1,-1):
        V=[];F=[];K=[]
        for j in range(N):
            q=j/(N-1); wq=max(.0008,W(q)); f=min(1,wq/(w*.42)); 
            for u in U: V.append((X(q)+u*wq,-lado*(E(abs(u),q)*f+.0004),z0+q*L))
        n=len(U)
        for j in range(N-1):
            for i in range(n-1): a=j*n+i; F.append((a,a+1,a+1+n,a+n) if lado>0 else (a+n,a+1+n,a+1,a)); c=abs((U[i]+U[i+1])/2); K.append(0 if c>.6 else 1)
        me=bpy.data.meshes.new('l'); me.from_pydata(V,[],F); o=poe(me,s.mat(cl,'lamina')); me.materials.append(s.mat(es,'lamina'))
        for f,k in zip(me.polygons,K): f.material_index=k
        bpy.context.view_layer.objects.active=o; [x.select_set(x is o) for x in bpy.context.scene.objects]; bpy.ops.object.shade_smooth_by_angle(angle=math.radians(16)); s.foco.append(o)
    if not grava: return
    g=GRAVA[s.n]; P=lambda x,q,d=.0: (X(q)+x*W(q),e*(.74 if abs(x)<.24 else 1)+d,z0+q*L); r=w*.045; ac=t['x']; tr=t['g']
    if t['veio'] and g!='runa': c,lw,ate=t['veio']; s.fio([P(0,.03+i/40*(ate-.03)) for i in range(41)],w*max(.05,lw*.45),c,'metal' if g else None,R=lambda k:1-k*.6)
    if g=='runa':
        A=[[(-1,0),(-1,2),(1,1.2)],[(0,0),(0,2)],[(-1,2),(0,1),(1,2)],[(0,1),(0,0)],[(-1,0),(1,2)],[(1,0),(-1,2)],[(-1,0),(-1,2),(1,2),(1,0)],[(0,0),(0,2),(1,1)],[(-1,1),(0,2),(1,1)]]; n=7
        for i in range(n):
            for gl in s.rnd.sample(A,2): s.fio([P(x*.15,.08+.70*i/n+z*.030,.002) for x,z in gl],w*.05,ac,'luz')
    elif g=='vinha':
        s.fio([P(.13*math.sin(i/70*5*pi),.03+.72*i/70,.002) for i in range(71)],w*.05,tr,'metal',R=lambda k:1-.55*k)
        for i in range(6):
            q0=.07+i*.115; sg=1 if i%2 else -1; s.fio([P(sg*(.05+.30*(1-a/16)*math.sin(a*.42)+.10),q0+.045*(1-a/18)*(1-math.cos(a*.42)),.002+(.007 if a else 0)) for a in range(15)],w*.042,tr,'metal',R=lambda k:1.1-.6*k)
    elif g=='linha':
        for sg in (-1,1): s.fio([P(sg*.25,.03+.74*i/40,.001) for i in range(41)]+[P(0,.83,.004)],w*.05,tr,'metal')
    elif g=='pena':
        s.fio([P(0,.02+.8*i/30,.002) for i in range(31)],w*.055,t['x'],'metal',R=lambda k:1-.6*k)
        for i in range(8):
            for sg in (-1,1): s.fio([P(sg*.05,.05+i*.09,.002),P(sg*.32,.10+i*.09,.006),P(sg*.52,.17+i*.09,.004)],w*.035,cl,'metal',R=lambda k:1-.6*k)
    elif g=='rebite':
        for i in range(6): s.bola(P(0,.08+i*.12,.002),w*.13,tr,'metal')
    elif g=='corda':
        for f in (0,pi): s.fio([P(.11*math.sin(i/90*18*pi+f),.03+.72*i/90,.003+.003*math.cos(i/90*18*pi+f)) for i in range(91)],w*.06,t['r2'] if f else tr,R=lambda k:1-.4*k)
    elif g=='onda':
        s.fio([P(.15*math.sin(i/80*12*pi),.03+.74*i/80,.002) for i in range(81)],w*.055,tr if s.n!='aco' else t['x'],'metal' if s.n!='aco' else 'gema',R=lambda k:1-.5*k)
def cabo(s,a,b,r,voltas=6,mapa=G):
    t=s.t; lo,hi=min(a,b),max(a,b); L=hi-lo; torno([(r*.96,lo),(r*1.10,lo+L*.3),(r*1.02,lo+L*.7),(r*1.08,hi)],s.mat(t['r'],'pano'),mapa((0,0,0))); n=voltas*12
    for f in (0,pi): s.fio([(r*1.12*math.cos(i/12*2*pi+f),r*1.12*math.sin(i/12*2*pi+f),lo+L*i/n) for i in range(n+1)],r*(.34 if f else .2),t['r'] if f else t['r2'],'pano' if f else None,mapa)
    for z in (lo,hi): torno([(r*1.0,z-r*.4),(r*1.38,z-r*.25),(r*1.42,z),(r*1.38,z+r*.25),(r*1.0,z+r*.4)],s.mat(t['g'],'metal'),mapa((0,0,0)))
def haste(s,a,b,r,aneis=(),reta=True):
    t=s.t; N=40; rn=[1+.05*math.sin(i*1.7)+.04*math.sin(i*.61) for i in range(N)]
    torno([(r*rn[i],a+(b-a)*i/(N-1)) for i in range(N)],s.mat(t['w'],'madeira'))
    for z in aneis: torno([(r,z-r*.7),(r*1.34,z-r*.5),(r*1.42,z),(r*1.34,z+r*.5),(r,z+r*.7)],s.mat(t['g'],'metal'))
def espadao(s,tipo,forma=None):
    t=s.t; c=dict(gs=(.86,.15,.118,.030,0),sw=(.62,.115,.092,.026,0),ka=(.80,.11,.088,.026,.15))[tipo]; lamina(s,*c[:4],c[4]); 
    z=dict(gs=.13,sw=.1,ka=.095)[tipo]; k=dict(gs=1.22,sw=1.42,ka=1.35)[tipo]; s.prims(t['guarda'][tipo],k=k,centro=(0,0,z),foco=True)
    g=dict(gs=(.095,-.27,.036,6),sw=(.07,-.12,.034,3),ka=(.07,-.25,.037,6))[tipo]; cabo(s,*g); zp=dict(gs=-.33,sw=-.125,ka=-.315)[tipo]; s.prims([deslo(p,(0,0,g[1]-zp-.030)) for p in t['pomo'][tipo]],k=1.35,centro=(0,0,g[1]-.030),foco=True); s.joia_guarda(z,k)
def joia_guarda(s,z,k):
    r=.026*k*.8; s.bola((0,.040*k,z),r,s.t['x'],'gema',e=(1,1,1.2)); s.fio([(r*1.25*math.cos(i*pi/12),.036*k,z+r*1.45*math.sin(i*pi/12)) for i in range(24)],r*.28,s.t['g'],'metal',fecha=True)
Peca.joia_guarda=joia_guarda
# ---------------------------------------------------------------- machado: chapa com fio, friso e gravação
def contorno(P,curva=True,n=7):
    if not curva: return P
    out=[P[0]]
    q0=P[0]
    for i in range(1,len(P)-1):
        q,nx=P[i],P[i+1]
        if i==len(P)-2: out.append(q); break
        e=((q[0]+nx[0])/2+(q[0]-nx[0])*.18,(q[1]+nx[1])/2+(q[1]-nx[1])*.18)
        for a in range(1,n+1): u=a/n; out.append(((1-u)**2*q0[0]+2*u*(1-u)*q[0]+u*u*e[0],(1-u)**2*q0[1]+2*u*(1-u)*q[1]+u*u*e[1]))
        q0=e
    return out+[P[-1]]
def placa(P,m,ins,mapa,y0=.002):
    """chapa pelo contorno: ins=[(recuo,altura,material)], dos dois lados. O recuo é um contorno de verdade (não espirra em canto fechado)"""
    import shapely; from mathutils.geometry import delaunay_2d_cdt
    pol=shapely.Polygon(P).buffer(0); pol=max(pol.geoms,key=lambda g:g.area) if hasattr(pol,'geoms') else pol; pol=pol.segmentize(.03)
    niv=[(pol,y0)]; d=0; lim=[]
    for rec,alt,mi in ins: d+=rec; q=pol.buffer(-d,join_style='mitre',mitre_limit=2).simplify(.0008); lim.append((d,mi)); niv.append((q,alt))
    V=[];H=[];A=[]
    for q,h in niv:
        for g in (q.geoms if hasattr(q,'geoms') else [q]):
            if g.is_empty: continue
            c=list(g.exterior.coords)[:-1]; b=len(V); V+=[Vector(x) for x in c]; H+=[h]*len(c); A+=[(b+i,b+(i+1)%len(c)) for i in range(len(c))]
    vs,_,fs,ov,_,_=delaunay_2d_cdt(V,A,[],1,1e-6); h=[]
    def alt(p):
        D=pol.exterior.distance(shapely.Point(p)); a=0; ya=y0
        for (dd,_),(_,y,_) in zip(lim,ins):
            if D<dd: return ya+(y-ya)*(D-a)/(dd-a)
            a,ya=dd,y
        return ya
    h=[H[o[0]] if o else alt(v) for v,o in zip(vs,ov)]; out=[]
    for lado in (1,-1):
        me=bpy.data.meshes.new('c'); F=[]; K=[]
        for f in fs:
            c=shapely.Point(sum(vs[i].x for i in f)/3,sum(vs[i].y for i in f)/3)
            if not pol.contains(c): continue
            D=pol.exterior.distance(c); k=next((mi for dd,mi in lim if D<dd-1e-5),len(m)-1); F.append(tuple(f)); K.append(k)
        me.from_pydata([mapa((v.x,lado*y,v.y)) for v,y in zip(vs,h)],[],F); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces)
        ref=Vector(mapa((0,1,0)))-Vector(mapa((0,0,0)))
        if sum(f.normal.dot(ref)*f.calc_area() for f in bm.faces)*lado<0: bmesh.ops.reverse_faces(bm,faces=bm.faces)
        bm.to_mesh(me); bm.free(); o=poe(me,m[0]); [me.materials.append(q) for q in m[1:]]
        for q,k in zip(me.polygons,K): q.material_index=k; q.use_smooth=False
        out.append(o)
    if y0>.004: # parede de lado
        c=list(pol.exterior.coords)[:-1]; n=len(c); me=bpy.data.meshes.new('w'); me.from_pydata([mapa((x,l*y0,y)) for l in (1,-1) for x,y in c],[],[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)]); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); o=poe(me,m[0]); [setattr(q,'use_smooth',False) for q in me.polygons]; out.append(o)
    return out
def machado(s,k,z,r,costas,cent):
    t=s.t; gu=[(x*k,y*k) for x,y in t['gume']]; P=contorno(gu)
    for sx in ((1,-1) if t['duplo'] else (1,)):
        mapa=lambda p,sx=sx:(p[0]*sx+.01*sx,-p[1],p[2]+z)
        s.foco+=placa(P,[s.mat(t['fio'][0],'lamina'),s.mat(t['g'],'metal'),s.mat(t['fio'][1],'lamina')],[(.040*k,.017*k,0),(.013*k,.023*k,1),(.004*k,.017*k,1)],mapa)
        cx=sum(p[0] for p in P)/len(P)*.86; cz=sum(p[1] for p in P)/len(P)
        g=GRAVA[s.n]; hy=.021*k; ac=t['x']; tr=t['g']; Rg=.052*k; q=lambda x,z_,d=0:(cx+x*k,hy+d,cz+z_*k)
        if g=='runa':
            A=[[(-1,0),(-1,2),(1,1.2)],[(-1,2),(0,1),(1,2)],[(-1,0),(1,2)],[(0,0),(0,2),(1,1)],[(-1,1),(0,2),(1,1)],[(1,0),(-1,2)]]
            for n_,(x,z_) in enumerate(((-.045,.045),(.0,.02),(.045,-.005),(-.02,-.05),(.03,-.065))):
                for gl in s.rnd.sample(A,2): s.fio([q(x+a_*.015,z_+b_*.017) for a_,b_ in gl],.0058*k,ac,'luz',mapa)
        elif g=='vinha':
            for a0,sg in ((0,1),(pi,-1)): s.fio([(cx+sg*.030*k+.048*k*(1-i/30)*math.cos(a0+sg*i*.33),hy,cz+.02*k*sg+.052*k*(1-i/30)*math.sin(a0+sg*i*.33)) for i in range(27)],.0062*k,tr,'metal',mapa,R=lambda u:1.2-.6*u)
        elif g in('linha','onda'):
            for n_ in range(3): s.fio([(cx-.06*k+n_*.045*k+(.010*k*math.sin(i*.9) if g=='onda' else 0),hy,cz-.095*k*(.6+.2*n_)+(.19*k*(.6+.2*n_))*i/24) for i in range(25)],.0062*k,tr if g=='linha' else (ac if s.n=='aco' else tr),'metal' if s.n!='aco' else 'gema',mapa)
        elif g=='pena':
            s.fio([q(-.07+.15*i/12,-.02+.03*i/12) for i in range(13)],.007*k,ac,'metal',mapa,R=lambda u:1.2-.7*u)
            for n_ in range(5):
                for sg in (-1,1): s.fio([q(-.055+.026*n_,-.015+.006*n_),q(-.03+.026*n_,-.012+.006*n_+sg*.035)],.0048*k,t['fio'][0],'metal',mapa,R=lambda u:1.1-.7*u)
        elif g=='corda':
            for f_ in (0,pi): s.fio([(cx+(.062+.010*math.sin(i*.65+f_))*k*math.cos(i*2*pi/80),hy+.004*k*math.cos(i*.65+f_),cz+(.062+.010*math.sin(i*.65+f_))*k*math.sin(i*2*pi/80)) for i in range(80)],.0062*k,t['r2'] if f_ else tr,None,mapa,fecha=True)
        elif g=='rebite':
            for i in range(7): a_=i*2*pi/6; s.bola((cx+(0 if i==6 else .055*k*math.cos(a_)),hy-.003*k,cz+(0 if i==6 else .055*k*math.sin(a_))),.013*k if i<6 else .022*k,tr,'metal',mapa)
        else:
            for i in range(3): s.bola((cx-.03*k+i*.04*k,.018*k,cz+(i-1)*.03*k),.012*k,t['gd'],'metal',mapa)
    s.prims([dict(kind='box',c=[0,0,z],h=[.05*k,.046*k,.115*k],round=.014,color=t['gd']),dict(kind='box',c=[0,.0,z-.15*k],h=[.018*k,.047*k,.07*k],round=.008,color=t['gd'])],foco=True)
    for q in (-.07,.07,-.19): s.bola((0,.050*k,z+q*k),.012*k,t['g'],'metal')
    s.bola((0,.048*k,z),.024*k,t['x'],'gema'); s.fio([(.031*k*math.cos(i*pi/12),.046*k,z+.031*k*math.sin(i*pi/12)) for i in range(24)],.008*k,t['g'],'metal',fecha=True)
    s.prims(costas,k=1.12,centro=(0,0,z),foco=True)
def aletas(s,z):
    if not s.t['aletas']: return
    n,P,h=s.t['aletas']; P=[(x*1.12,y*1.12) for x,y in P]
    for i in range(int(n)): a=i/n*2*pi+.2; s.foco+=placa(P,[s.mat(h,'metal')]*2,[(.012,.014,0)],lambda p,a=a:(p[0]*math.cos(a)-p[1]*math.sin(a),-(p[0]*math.sin(a)+p[1]*math.cos(a)),p[2]+z),.003)
# ---------------------------------------------------------------- os tipos
def montante(s): espadao(s,'gs'); return dict(rot=45,giro=12,folga=1.05)
def espada(s): espadao(s,'sw'); return dict(rot=45,giro=12,folga=1.05)
def daikatana(s): espadao(s,'ka'); return dict(rot=51,giro=12,folga=1.05)
def t_machado(s): haste(s,-.2,.93,.031,(.36,.40)); machado(s,1.15,.82,.031,s.t['costas'],0); cabo(s,.10,.34,.034,4); return dict(rot=45,giro=10,folga=1.3,desvio=(-.10,-.12))
def par(s,f,ang,dx=0,dz=0,frente=.10):
    F=[]
    for sg in (1,-1): L=novos(f); grupo(L,Matrix.Translation((sg*dx,-frente*(sg>0),dz))@Matrix.Rotation(math.radians(sg*ang),4,'Y')@Matrix.Diagonal((sg,1,1,1)))
def machados(s):
    def um(): haste(s,-.14,.5,.026,(-.02,)); machado(s,.80,.43,.026,s.t['costas2'],0); cabo(s,-.02,.12,.029,3); s.prims(s.t['pomo']['ax2'],k=1.3,centro=(0,0,-.16),foco=True)
    par(s,um,40,-.17,0); s.foco=[]; return dict(folga=1.03)
def maca(s): t=s.t; haste(s,-.2,.5,.031,(.30,.36)); aletas(s,.56); s.prims(t['maca'],k=1.14,centro=(0,0,.56),foco=True); cabo(s,0,.26,.034,4); return dict(rot=45,giro=16,incl=6,folga=1.42,desvio=(-.13,-.13))
# a coroa do Mestre tem a ponta do meio solta no ar: uma travessa liga as duas garras e segura a ponta
def travessa(s,k,z):
    if s.n=='mestre': return [dict(kind='cone',a=[-.07*k,0,z+.25*k],b=[.07*k,0,z+.25*k],ra=.016*k,rb=.016*k,color=s.t['g'])]
    return []
def cajado(s):
    t=s.t; haste(s,-.3,.62,.032,(.30,.34)); s.prims(t['topo']+travessa(s,1,.6),k=1.12,centro=(0,0,.6),foco=True); s.prims(t['joia'],k=1.12,centro=(0,0,.6),foco=True,papel='gema'); cabo(s,.02,.28,.035,4)
    s.fio([(.036*math.cos(i*.5),.036*math.sin(i*.5),.36+i/60*.22) for i in range(61)],.008,t['g'],'metal'); torno([(.03,.565),(.046,.575),(.05,.595),(.044,.615),(.03,.625)],s.mat(t['g'],'metal')); return dict(rot=45,giro=10,folga=1.42,desvio=(-.13,-.13))
def esfera(s,c,r):
    t=s.t; o=t['orbe']; b=s.bola(c,r,o['core'],'gema'); T=s.mat(o['core'],'gema').node_tree
    for a,k in o['aros']: s.fio([(c[0]+r*k*math.cos(i*pi/24),c[1]+r*k*math.sin(i*pi/24)*math.sin(a+.35),c[2]+r*k*math.sin(i*pi/24)*math.cos(a+.35)*.5) for i in range(48)],r*.10,t['g'],'metal',fecha=True)
    for i in range(3): s.fio([(c[0]+r*.97*math.cos(q)*math.cos(p),c[1]+r*.99*math.cos(q)*abs(math.sin(p))+.002,c[2]+r*.97*math.sin(q)) for q,p in [((-.6+i*.5)+.35*math.sin(j*.35+i),.5+j*.09) for j in range(24)]],r*.022,o['lit'],'luz',R=lambda u:1.3*math.sin(u*pi)+.1)
def varinha(s):
    t=s.t; z=.32; haste(s,-.02,z+.02,.026,(.06,.30)); s.prims(t['topo2']+travessa(s,.56,z),k=1.35,centro=(0,0,z),vx=.002,foco=True); s.prims(t['joia2'],k=1.35,centro=(0,0,z),foco=True,papel='gema'); cabo(s,-.10,.05,.029,3); s.prims(t['pomo']['va'],k=1.35,centro=(0,0,-.12),vx=.002,foco=True)
    s.foco=[]; return dict(rot=42,giro=10,folga=1.05)
def deslo(p,d):
    p=dict(p)
    for k in 'abc':
        if k in p and isinstance(p[k],list): p[k]=[p[k][i]+d[i] for i in range(3)]
    return p
def baculo(s): # o CETRO: curto, de metal, com a cabeça do tema (o id da peça continua "baculo")
    t=s.t; z=.36; torno([(.022,-.20),(.024,0),(.022,.20),(.021,z)],s.mat(t['g'],'metal'),n=40); cabo(s,-.13,.10,.032,4); s.bola((0,0,-.225),.044,t['g'],'metal',e=(1,1,.9)); s.bola((0,0,-.275),.026,t['x'],'gema')
    for q,c,r in ((.185,'gd',.036),(.225,'r2',.031),(.30,'gd',.031)): torno([(.02,q-.014),(r,q-.008),(r*1.06,q),(r,q+.008),(.02,q+.014)],s.mat(t[c],'metal'),n=40)
    for f_ in (0,pi): s.fio([(.0235*math.cos(i*.32+f_),.0235*math.sin(i*.32+f_),.235+i/40*.06) for i in range(41)],.006,t['r2'],'metal')
    s.prims([desce(p,z) for p in t['cetro']],k=1.12,centro=(0,0,z),vx=.0022); s.foco=[]; return dict(rot=40,giro=10,folga=1.05)
def desce(p,z):
    p=dict(p)
    for k in 'abc':
        if isinstance(p.get(k),list): p[k]=[p[k][0],p[k][1],p[k][2]+z]
    return p
def arco(s):
    t=s.t; A=t['arco']; L=.94; D=A['d']*2.0; esc=lambda p:(-(p[1]*1.0),-p[0],p[2]); Y=lambda u:-D*(1-u*u)+A['r']*1.3*abs(u)**5
    def tira(a,b,r,h,papel=None,g=1):
        n=50; m=14; V=[(lambda u,v:((lambda uu:(esc(((g*r*1.45*(1-.55*abs(uu)**1.5))*math.cos(2*pi*u),Y(uu)+g*r*(1-.5*abs(uu)**1.5)*math.sin(2*pi*u),uu*L*.5))))(a+(b-a)*v)))]; o=pele(V[0],m,n,s.mat(h,papel),fecha=True); s.foco.append(o); return o
    tira(-1,1,.050,A['c'],'madeira' if .02<hsv(A['c'])[0]<.13 and hsv(A['c'])[1]>.25 else 'osso' if hsv(A['c'])[2]>.7 else 'pano')
    for sg in (-1,1):
        for u in (.24,.44,.64,.82): a,b=sorted((sg*(u-.022),sg*(u+.022))); tira(a,b,.050,A['seg'] or t['g'],None if A['seg'] else 'metal',1.18)
        if GRAVA[s.n]: s.fio([(.073*(1-.55*(.28+i/40*.5)**1.5),Y(.28+i/40*.5)+.012*math.sin(i*.8),sg*(.28+i/40*.5)*L*.5) for i in range(41)],.009,t['x'] if GRAVA[s.n]=='runa' else t['g'],'luz' if GRAVA[s.n]=='runa' else 'metal',esc)
    n=90
    tira(-.17,.17,.050,t['r'],'pano',1.16)
    for f in (0,pi): s.fio([(.087*math.cos(i*.45+f),Y((i/n-.5)*.34)+.062*math.sin(i*.45+f),(i/n-.5)*.34*L*.5) for i in range(n+1)],.008,t['r2'] if f else t['r'],None,esc)
    s.bola((.086,-D,0),.036,t['x'],'gema',esc); s.fio([(.084,-D+.046*math.cos(i*pi/12),.046*math.sin(i*pi/12)) for i in range(24)],.013,t['g'],'metal',esc,fecha=True)
    # o enfeite nasceu na curva do jogo; aqui o arco é mais fechado, então cada um desce junto com a madeira
    def segue(p):
        c=p.get('c') or p['a']; u=max(-1,min(1,c[2]/(L*.5))); return deslo(p,(0,Y(u)-(-A['d']*(1-u*u)+A['r']*abs(u)**5),0))
    s.prims([segue(p) for p in A['pontas']],esc,k=1.0,vx=.0024,foco=True); y1=Y(1); s.fio([(0,y1+.004,-L*.485),(0,y1+.012,0),(0,y1+.004,L*.485)],.009,'#f0e6cc','osso',esc)
    pt=-D-.30; s.fio([(.02,y1+.02,0),(.02,pt,0)],.018,'#b98a52','madeira',esc); s.foco+=placa([(0,.16),(.062,.015),(.018,.03),(.014,-.02),(-.014,-.02),(-.018,.03),(-.062,.015)],[s.mat(t['fio'][0],'lamina')]*2,[(.018,.014,0)],lambda p:(-(pt-p[2]),-.02-p[1],p[0]))
    for sg in (-1,1): s.foco+=placa([(sg*.008,.15),(sg*.055,.09),(sg*.055,-.02),(sg*.008,.03)],[s.mat(t['r2'] if hsv(t['r2'])[2]>.5 else t['r'],'pano')]*2,[(.004,.005,0)],lambda p:(-(y1+.02-p[2]),-.02-p[1],p[0]))
    return dict(rot=-45,folga=1.04)
def besta(s):
    t=s.t; B=t['besta']; w,zf,nut=.4,.38,.06; at=lambda u:(u*w,.022,zf-B['sweep']*abs(u)**1.6+.05*abs(u)**6)
    f=lambda u,v:G((lambda uu,p:(p[0],p[1]+.026*(1-.4*abs(uu))*math.cos(2*pi*u),p[2]+.034*(1-.5*abs(uu))*math.sin(2*pi*u)))(v*2-1,at(v*2-1))); c=t['arco']['c']; s.foco.append(pele(f,14,50,s.mat(c,'madeira' if .02<hsv(c)[0]<.13 and hsv(c)[1]>.25 else 'osso' if hsv(c)[2]>.7 else 'metal'),fecha=True))
    for u in (-.75,-.5,-.25,.25,.5,.75):
        p=at(u); r=.034*(1-.5*abs(u))*1.12; s.fio([(p[0],p[1]+r*.82*math.cos(i*pi/12),p[2]+r*math.sin(i*pi/12)) for i in range(24)],.0085,t['g'],'metal',fecha=True)
    for sg in (1,-1): s.fio([at(sg*.97),(sg*.03,.05,nut)],.0055,'#f0e6cc','osso')
    # coronha torneada com placa de metal gravada
    P=[(-.036,.44),(.036,.44),(.042,.12),(.036,-.06),(.05,-.22),(.078,-.36),(.06,-.41),(-.06,-.41),(-.078,-.36),(-.05,-.22),(-.036,-.06),(-.042,.12)]; s.foco+=placa(P,[s.mat(t['w'],'madeira')]*2,[(.014,.045,0)],G,.02)
    s.prims([dict(kind='box',c=[0,.045,.0],h=[.030,.014,.10],round=.008,color=t['gd']),dict(kind='box',c=[0,.047,-.37],h=[.066,.014,.024],round=.008,color=t['g']),dict(kind='ell',c=[0,.062,nut],r=[.028,.02,.028],color=t['g']),dict(kind='box',c=[0,.046,.20],h=[.043,.012,.018],round=.006,color=t['g']),dict(kind='box',c=[0,.046,-.16],h=[.046,.012,.03],round=.008,color=t['r'])])
    s.bola((0,.058,-.03),.017,t['x'],'gema'); s.prims([dict(kind='cone',a=[0,.066,nut+.02],b=[0,.066,zf+.07],ra=.011,rb=.011,color='#c79a5e'),dict(kind='cone',a=[0,.066,zf+.06],b=[0,.066,zf+.17],ra=.026,rb=.003,color=t['fio'][0])],liso=1)
    s.fio([(.036*math.cos(i*pi/12),0+.03,zf+.09+.036*math.sin(i*pi/12)) for i in range(24)],.011,t['gd'],'metal',fecha=True); s.prims(B['pontas'],k=1.0,vx=.0026,foco=True); s.prims(B['frente'],k=1.1,centro=(0,.02,zf),vx=.0026,foco=True); return dict(rot=45,incl=12,folga=1.03)
def adaga(s):
    t=s.t; f=int(t['garra'][0]); L=.37 if f!=3 else .34; w=.056 if f!=3 else .078; cv=dict([(0,0),(1,lambda q:-.085*q*q),(2,lambda q:math.sin(q*pi*3.2)*.015*min(1,q*4)),(3,0),(4,lambda q:.07*max(0,(q-.62)/.38)**2)])[f]
    lamina(s,L,.085,w,.019,cv,GRAVA[s.n] in('runa','vinha','linha','onda'),(lambda q:(.62+.62*math.sin(min(1,q*1.25)*pi*.72))*(1 if q<.7 else max(0,(1-q)/.3))) if f==3 else None)
    s.prims(t['guarda']['ad'],k=1.35,centro=(0,0,.075),vx=.002,foco=True); cabo(s,.055,-.08,.024,3); s.prims(t['pomo']['ad'],k=1.35,centro=(0,0,-.092),vx=.002,foco=True); s.joia_guarda(.075,.72)
def adagas(s): par(s,lambda:adaga(s),36,-.105,0,.07); s.foco=[]; return dict(folga=1.03)
def garras(s):
    t=s.t; _,n,c=t['garra']; n=int(n)
    for i in range(n):
        u=i/(n-1)*2-1 if n>1 else 0; x0=u*(.045 if n==2 else .078); L=.40-abs(u)*.05; g=lambda q,u=u,x0=x0:x0+u*.05*q+.05*c*q*q
        lamina(s,L,.075,.036,.016,g,False,lambda q:min(1.15,t['meia'][min(200,int(q*200))])); s.prims([dict(kind='cone',a=[x0,.012,.04],b=[x0+u*.006,.016,.125],ra=.027,rb=.019,color=t['g'])],vx=.002,foco=True); s.bola((x0,.038,.085),.0095,t['r2'],'metal')
    # escamas do punho ao pulso
    for i,(z,w,h) in enumerate(((.03,.112,.05),(-.035,.104,.048),(-.095,.094,.046),(-.15,.084,.042))):
        P=[(-w,h*.5),(-w*.55,h*.95),(0,h*.75),(w*.55,h*.95),(w,h*.5),(w*.92,-h*.6),(w*.4,-h),(0,-h*1.25),(-w*.4,-h),(-w*.92,-h*.6)]
        s.foco+=placa(P,[s.mat(t['g'],'metal'),s.mat(t['gd'],'metal'),s.mat(t['g'] if i%2==0 else t['gd'],'metal')],[(.007,.016,0),(.006,.013,1)],lambda p,z=z,i=i:(p[0],-(p[1]+.028-.006*i-.9*p[0]*p[0]),p[2]+z),.004)
        for sg in (-1,1): s.bola((sg*w*.72,.046-.006*i-.9*(w*.72)**2,z),.008,t['r2'],'metal')
    s.bola((0,.055,.02),.024,t['x'],'gema'); s.fio([(.031*math.cos(i*pi/12),.050,.02+.031*math.sin(i*pi/12)) for i in range(24)],.008,t['g'],'metal',fecha=True)
    s.prims([dict(kind='box',c=[0,0,-.2],h=[.082,.03,.022],round=.01,color=t['r']),dict(kind='box',c=[0,.03,-.2],h=[.024,.01,.028],round=.006,color=t['g'])],foco=True); return dict(rot=32,incl=8,giro=-8,folga=1.05)
def livro(s):
    t=s.t
    def capa():
        c=s.mat(t['r'],'pano'); s.foco+=placa([(-.17,.23),(.17,.23),(.17,-.23),(-.17,-.23)],[c]*2,[(.008,.050,0)],G,.042); s.prims([dict(kind='box',c=[.006,0,0],h=[.166,.038,.222],round=.006,color='#efe2c0')],liso=2); s.prims([dict(kind='cone',a=[-.166,.0,-.226],b=[-.166,.0,.226],ra=.05,rb=.05,reto=1,color=t['r'])],liso=2)
        for z in (-.15,0,.15): s.fio([(-.166+.054*math.cos(a),.054*math.sin(a),z) for a in [pi*.05+i*pi/14 for i in range(14)]],.012,t['g'],'metal')
        K=t['capa']
        if K==0:
            for sx in (-1,1):
                for sz in (-1,1): s.foco+=placa([(sx*.172,sz*.232),(sx*.172,sz*.150),(sx*.135,sz*.165),(sx*.105,sz*.198),(sx*.09,sz*.232)],[s.mat(t['g'],'metal')]*2,[(.006,.066,0)],G,.055); s.bola((sx*.150,.066,sz*.21),.011,t['gd'],'metal')
            s.fio([(x,.053,z) for x,z in ((-.118,.185),(.128,.185),(.128,-.185),(-.118,-.185))],.006,t['g'],'metal',fecha=True)
        elif K==1: # duas tiras de metal de fora a fora, com cravos
            for z in (-.168,.168): s.foco+=placa([(-.172,z+.026),(.172,z+.026),(.172,z-.026),(-.172,z-.026)],[s.mat(t['g'],'metal')]*2,[(.006,.064,0)],G,.050); [s.bola((x,.068,z),.0125,t['x'] if i%2 else t['gd'],'gema' if i%2 else 'metal') for i,x in enumerate((-.135,-.068,0,.068,.135))]
        else: # moldura inteira trabalhada, com pedra nos quatro cantos
            for w,d in ((.017,.0),(.008,.030)): s.fio([(x,.058,z) for x,z in ((-.155+d,.215-d),(.155-d,.215-d),(.155-d,-.215+d),(-.155+d,-.215+d))],w,t['g'] if d==0 else t['r2'],'metal',fecha=True)
            for sx in (-1,1):
                for sz in (-1,1): s.bola((sx*.150,.064,sz*.21),.024,t['x'],'gema')
        s.prims([ergue(p,.060,1.06) for p in t['sinal']],vx=.0022)
        s.prims([dict(kind='box',c=[.172,0,0],h=[.012,.054,.03],round=.006,color=t['g'])])
    grupo(novos(capa),Matrix.Rotation(math.radians(-9),4,'Y')@Matrix.Rotation(math.radians(-24),4,'Z')); s.foco=[]; return dict(incl=8,folga=1.06)
def sineta(s): # corpo, faces e ponta do cabo são do conjunto (src/game/armas-sinos.ts)
    t=s.t; nl=t['lados']; liso=nl>8
    def sino():
        P=t['sino']; h=P[-1][1]; pr=[(r,-z) for r,z in suave([tuple(p) for p in P],26)]; o=torno(pr+[(pr[-1][0]*.94,pr[-1][1]-.004),(pr[-1][0]*.8,pr[-1][1]+.02)],s.mat(t['g'],'metal'),n=64 if liso else nl)
        if not liso:
            for f in o.data.polygons: f.use_smooth=False
        N=48 if liso else nl
        for d,w,c in ((1,.012,t['gd']),(.42,.007,t['r2']),(.74,.008,t['x'])): r=min(pr,key=lambda q:abs(q[1]+h*d))[0]; s.fio([(r*1.03*math.cos(i*2*pi/N),r*1.03*math.sin(i*2*pi/N),-h*d) for i in range(N)],w,c,'metal',fecha=True)
        s.bola((0,0,-h-.012),.026,t['gd'],'metal'); cabo(s,.02,.15,.024,3); s.prims([desce(p,.168) for p in t['ponta']],vx=.0022)
    grupo(novos(sino),Matrix.Rotation(math.radians(22),4,'Y')@Matrix.Rotation(math.radians(16),4,'X')); s.foco=[]; return dict(folga=1.08)
CX=[[(0,.31),(.045,.24),(.09,.13),(.135,.02),(.152,-.07),(.125,-.16),(.06,-.205),(0,-.215)],[(0,.19),(.09,.17),(.155,.09),(.175,0),(.155,-.09),(.09,-.155),(0,-.18)],[(0,.21),(.07,.20),(.115,.14),(.10,.055),(.085,.02),(.12,-.03),(.155,-.10),(.13,-.175),(.06,-.21),(0,-.212)],[(0,.28),(.03,.2),(.075,.10),(.14,0),(.165,-.09),(.12,-.165),(.045,-.18),(0,-.165)],[(0,.13),(.07,.125),(.12,.06),(.145,-.04),(.125,-.14),(.06,-.19),(0,-.2)]]
def alaude(s):
    t=s.t; f=t['bardo'][0]; M=suave(CX[f],34); P=[(x,z) for x,z in M]+[(-x,z) for x,z in M[-2:0:-1]]; tp=t['tampo']; H,S,V=hsv(tp); mt=mat(cor(H,min(1,S*1.35+.05),V*.92),0,.4,.4,26,.5,(1,1,.07),escuro=.2,coat=.5)
    s.foco+=placa(P,[s.mat(t['w'],'madeira'),s.mat(t['gd'],'metal'),mt],[(.004,.052,0),(.012,.062,1),(.002,.056,2)],G,.0)
    zb=.03 if f!=4 else -.01; s.prims([dict(kind='ell',c=[0,.05,zb],r=[.046,.010,.046],color='#1e1612')],liso=1); s.fio([(.05*math.cos(i*pi/16),.060,zb+.05*math.sin(i*pi/16)) for i in range(32)],.009,t['g'],'metal',fecha=True)
    for i in range(12): s.bola((.067*math.cos(i*pi/6),.058,zb+.067*math.sin(i*pi/6)),.0075,t['x'] if i%2 else t['g'],'gema' if i%2 else 'metal',e=(1,1,1))
    s.prims([dict(kind='box',c=[0,.062,-.115],h=[.062,.011,.014],round=.005,color=t['r'])]+[dict(kind='ell',c=[q*.066,.062,-.115],r=[.016,.012,.016],color=t['g']) for q in (-1,1)],vx=.002)
    for sg in (-1,1): s.fio([(sg*(.095-.03*(1-i/18)*math.sin(i*.4)),.058,-.045-.055*(1-i/20)*math.cos(i*.4)) for i in range(16)],.0055,t['r'],None,R=lambda u:1.2-.7*u)
    zt=M[0][1]-.02; zc=.60; s.foco+=placa([(-.030,zt-.06),(.030,zt-.06),(.026,zc),(-.026,zc)],[s.mat(t['w'],'madeira'),s.mat(t['r'],'madeira')],[(.006,.074,0)],G,.05)
    for i in range(8): z=zc-.03-i*.036*(1+.0*i)
    for i in range(int((zc-zt)/.045)): z=zc-.04-i*.045; s.fio([(-.026,.077,z),(.026,.077,z)],.0035,t['g'],'metal')
    if f==4:
        for sg in (-1,1): s.fio(suave([(sg*.08,.03,.10),(sg*.15,.03,.22),(sg*.13,.03,.36),(sg*.03,.03,.43)],30),.024,t['g'],'metal',R=lambda u:1.1-.5*u)
    s.prims([dict(kind='box',c=[0,.045,zc+.075],h=[.036,.022,.08],round=.012,color=t['w']),dict(kind='box',c=[0,.066,zc],h=[.032,.014,.009],round=.004,color=t['g'])]+[dict(kind='cone',a=[q*.03,.045,zc+.03+i*.045],b=[q*.075,.045,zc+.03+i*.045],ra=.009,rb=.009,color=t['gd']) for i in range(3) for q in (-1,1)]+[dict(kind='ell',c=[q*.088,.045,zc+.03+i*.045],r=[.017,.013,.019],color=t['g'] if i%2 else t['r2']) for i in range(3) for q in (-1,1)]+[dict(kind='ell',c=[0,.045,zc+.165],r=[.034,.026,.028],color=t['g'])],vx=.0024,foco=True); s.bola((0,.062,zc+.165),.018,t['x'],'gema')
    for i in range(5): x=(i-2)*.0088; s.fio([(x*1.6,.076,-.115),(x,.084,zc)],.0022,'#fff2d0','osso')
    s.foco=[]; return dict(rot=42,giro=-14,incl=6,folga=1.03)
def flauta(s):
    t=s.t; f=t['bardo'][1]; a,b=-.24,.30
    def tubo(r,sino=False,boca=True):
        torno([(r*.62,a),(r*.95,a+.03),(r*1.0,a+.06),(r*1.12,b)],s.mat(t['w'],'madeira')); torno([(r*.5,a-.012),(r*.8,a-.008),(r*1.08,a+.035),(r*1.12,a+.06),(r*1.0,a+.066)],s.mat(t['gd'],'metal'))
        for i,z in enumerate((-.12,.0,.11,.21)): q=r*(1+.12*(z-a)/(b-a)); torno([(q,z-.017),(q*1.24,z-.012),(q*1.32,z),(q*1.24,z+.012),(q,z+.017)],s.mat(t['r2'] if i%2 else t['g'],'metal'))
        s.prims([dict(kind='ell',c=[0,r*1.02,z],r=[.0115,.007,.0135],color='#1a1210') for z in (-.085,-.045,.035,.075,.145,.18)]+[dict(kind='box',c=[0,r*1.0,-.155],h=[.012,.007,.017],round=.003,color='#1a1210')],liso=1,vx=.0018)
    if f==1:
        for sg in (-1,1): grupo(novos(lambda:(tubo(.031),torno([(.03,b-.01),(.045,b),(.05,b+.012),(.042,b+.022),(.026,b+.02)],s.mat(t['g'],'metal')))),Matrix.Translation((sg*.047,0,0))@Matrix.Rotation(math.radians(sg*7),4,'Y'))
        s.prims([dict(kind='ell',c=[0,0,a+.04],r=[.075,.046,.045],color=t['g']),dict(kind='box',c=[0,.01,.10],h=[.085,.03,.014],round=.008,color=t['gd'])],foco=True); s.bola((0,.045,.10),.024,t['x'],'gema'); s.bola((0,.045,a+.04),.02,t['x'],'gema')
    elif f==3:
        C=suave([(0,0,a),(0,0,-.1),(.004,0,.04),(.04,0,.17),(.13,0,.27)],50); R0=lambda u:.020+.030*u**1.4; s.fio(C,.01,t['w'],'madeira',R=lambda u:R0(u)/.01*1.1)
        for u in (.0,.22,.45,.68,.88): p=C[int(u*49)]; q=C[min(49,int(u*49)+1)]; d=(Vector(q)-Vector(p)).normalized(); s.fio([Vector(p)-d*.013,Vector(p)+d*.013],R0(u)*1.28,t['g'] if u in(.0,.45,.88) else t['r2'],'metal')
        d=(Vector(C[-1])-Vector(C[-4])).normalized(); L=novos(lambda:torno([(.048,-.01),(.056,.03),(.085,.075),(.10,.09),(.094,.094),(.05,.05),(.02,.04)],s.mat(t['g'],'metal'))); grupo(L,Matrix.Translation(G(C[-1]))@Vector(G(d)).to_track_quat('Z','Y').to_matrix().to_4x4())
        for u in (.3,.36,.42,.52,.58): p=C[int(u*49)]; s.prims([dict(kind='ell',c=[p[0],p[1]+R0(u)*1.05,p[2]],r=[.011,.006,.0125],color='#1a1210')],liso=1,vx=.0018)
        s.bola((C[40][0],C[40][1]+.052,C[40][2]),.02,t['x'],'gema')
    else:
        tubo(.040)
        if f==2: torno([(.043,.27),(.052,.29),(.056,.33),(.080,.385),(.105,.41),(.112,.418),(.106,.424),(.06,.38),(.02,.36)],s.mat(t['g'],'metal'),n=64); s.fio([(.108*math.cos(i*pi/24),.108*math.sin(i*pi/24),.417) for i in range(48)],.009,t['gd'],'metal',fecha=True)
        else: torno([(.043,.27),(.060,.285),(.062,.31),(.048,.33),(.052,.355),(.060,.375),(.054,.385),(.03,.38)],s.mat(t['g'],'metal'))
        s.bola((0,.058,.298),.021,t['x'],'gema'); s.fio([(.027*math.cos(i*pi/12),.056,.298+.027*math.sin(i*pi/12)) for i in range(24)],.0065,t['gd'],'metal',fecha=True)
        if GRAVA[s.n]: s.fio([(.047*math.cos(i*.42),.047*math.sin(i*.42),-.10+i/70*.08) for i in range(0)] or [(.02*math.sin(i*.5)+.028,.036,.01+i/40*.0) for i in range(2)],.001,t['g'])
    # cordão e pluma
    s.fio(suave([(.03,.03,.22),(.09,.05,.17),(.10,.05,.10),(.095,.05,.05)],24),.0075,t['r2'],None); s.prims([dict(kind='ell',c=[.095,.05,.045],r=[.016,.016,.016],color=t['g']),dict(kind='cone',a=[.095,.05,.03],b=[.10,.05,-.06],ra=.014,rb=.028,color=t['r'])]); s.foco=[]; return dict(rot=45,giro=14,incl=0,folga=1.04)
def escudo(s):
    t=s.t; q=t['escudo']; F=[tuple(p) for p in q['forma']]
    if q.get('curva'):
        n=len(F); out=[]
        for i in range(n):
            a=[(F[i-1][k]+F[i][k])/2 for k in (0,1)]; b=[(F[(i+1)%n][k]+F[i][k])/2 for k in (0,1)]
            for j in range(9): u=j/9; out.append(tuple((1-u)**2*a[k]+2*u*(1-u)*F[i][k]+u*u*b[k] for k in (0,1)))
        F=out
    mx=max(max(abs(x),abs(y)) for x,y in F); bo,ca=q['borda'],q['campo']; H,S,V=hsv(ca); tab=q.get('tabuas') or (.03<H<.11 and S>.35 and V<.75)
    dom=lambda x,z:.055*(1-(x*x+z*z)/(mx*mx*1.9)); mapa=lambda p:(-p[0],-(p[1]+dom(p[0],p[2])),p[2])
    # campo: malha fina abaulada, com tábuas ou martelado
    bm=bmesh.new(); f=bm.faces.new([bm.verts.new((x*.93,z*.93,0)) for x,z in F]); N=26
    for k in range(1,2*N): 
        for co,no in (((-mx+k*mx/N,0,0),(1,0,0)),((0,-mx+k*mx/N,0),(0,1,0))): bmesh.ops.bisect_plane(bm,geom=bm.verts[:]+bm.edges[:]+bm.faces[:],plane_co=co,plane_no=no)
    for v in bm.verts:
        x,z=v.co.x,v.co.y; h=.022
        if tab: d=abs(((x/.098)+.5)%1-.5); h-=0
        v.co=mapa((x,h,z))
    bmesh.ops.recalc_face_normals(bm,faces=bm.faces); me=bpy.data.meshes.new('e'); bm.to_mesh(me); bm.free(); o=poe(me,s.mat(ca,'madeira' if tab else 'esmalte' if 0 else None) if tab else mat(cor(H,min(1,S*1.12),max(.2,V*.95)),.35,.36,.4,22,.12,escuro=.2,coat=.4,martelo=.1)); s.foco.append(o)
    if tab:
        for i in range(-3,4):
            x=i*.098+.049; zs=[p[1]*.93 for p in F if abs(p[0]*.93-x)<.03]
            if abs(x)<mx*.9 and len(zs)>1: s.fio([(x,.0195,min(zs)+(max(zs)-min(zs))*j/14) for j in range(15)],.0055,'#24160c','pano',mapa)
    # aro grosso com friso e rebites
    s.foco.append(s.fio([(x*.955,.018,z*.955) for x,z in F],.030,bo,'metal',mapa,fecha=True)); s.fio([(x*.86,.024,z*.86) for x,z in F],.0075,bo,'metal',mapa,fecha=True); C=[0]
    for a,b in zip(F,F[1:]+F[:1]): C.append(C[-1]+math.dist(a,b))
    n=16
    for i in range(n):
        d=C[-1]*(i+.5)/n; j=max(k for k in range(len(C)) if C[k]<=d); a,b=F[j%len(F)],F[(j+1)%len(F)]; u=(d-C[j])/max(1e-6,math.dist(a,b)); s.bola(((a[0]+(b[0]-a[0])*u)*.955,.050,(a[1]+(b[1]-a[1])*u)*.955),.0125,t['g'] if t['g']!=bo else t['r2'],'metal',mapa)
    # emblema do conjunto, em relevo, seguindo a curva do campo
    s.prims(q['p'],lambda p:mapa((p[2],(p[0]-.03)*1.5+.018,p[1])),vx=.0028); return dict(incl=6,giro=16,folga=1.06)
# ---------------------------------------------------------------- uma mão, martelo de guerra e mão esquerda
def longa(s):
    t=s.t; lamina(s,.80,.115,.080,.026); s.prims(t['guarda']['sw'],k=1.5,centro=(0,0,.1),foco=True); cabo(s,.07,-.17,.032,4); s.prims([deslo(p,(0,0,-.07)) for p in t['pomo']['sw']],k=1.35,centro=(0,0,-.20),foco=True); s.joia_guarda(.1,1.5); return dict(rot=45,giro=12,folga=1.04)
def curta(s):
    t=s.t; lamina(s,.46,.1,.092,.026,0,True,lambda q:(.86+.3*math.sin(min(1,q*1.3)*pi*.7))*(1 if q<.72 else max(0,(1-q)/.28))); s.prims(t['guarda']['ad'],k=1.95,centro=(0,0,.085),vx=.0024,foco=True); cabo(s,.06,-.11,.032,3); s.prims([deslo(p,(0,0,-.045)) for p in t['pomo']['ad']],k=1.6,centro=(0,0,-.135),vx=.0024,foco=True); s.joia_guarda(.085,1.05); return dict(rot=45,giro=12,folga=1.05)
def aparo(s):
    t=s.t; lamina(s,.42,.085,.040,.019,0,GRAVA[s.n] in('runa','linha','onda'),lambda q:(1-.35*q)*(1 if q<.8 else (1-q)/.2)); cabo(s,.055,-.09,.024,3); s.prims([deslo(p,(0,0,-.012)) for p in t['pomo']['ad']],k=1.35,centro=(0,0,-.104),vx=.002,foco=True)
    for sg in (-1,1): s.foco.append(s.fio(suave([(0,0,.07),(sg*.06,0,.068),(sg*.112,0,.10),(sg*.122,0,.17),(sg*.10,0,.245),(sg*.118,0,.30)],36),.0165,t['g'],'metal',R=lambda u:1.15-.85*u**2)); s.bola((sg*.122,0,.17),.019,t['r2'],'metal',e=(1,1,.7))
    s.foco.append(s.fio([(.044*math.cos(i*pi/16),.030,.03+.050*math.sin(i*pi/16)) for i in range(32)],.009,t['gd'],'metal',fecha=True)); s.joia_guarda(.075,.85); return dict(rot=-45,giro=-12,folga=1.05)
def marreta(s):
    t=s.t; z=.74; k={48:0,49:1,50:2}.get(t['v'],(t['v']-30)%3); haste(s,-.24,.70,.031,(.44,.52)); cabo(s,.0,.30,.034,5); f=t['fio'][0]; gd,g=t['gd'],t['g']; L=[dict(kind='box',c=[0,0,z],h=[.085,.082,.09],round=.018,color=g)]
    if k==0:
        for q in (1,-1): L+=[dict(kind='box',c=[q*.14,0,z],h=[.055,.10,.105],round=.018,color=g),dict(kind='box',c=[q*.205,0,z],h=[.018,.106,.111],round=.010,color=f)]
    for q in ((1,-1) if k else ()):
        if k==1 and q<0: s.foco+=[s.fio([(q*(.07+.24*i/20),0,z-.075*(i/20)**2) for i in range(21)],.078,f,'lamina',R=lambda u:max(.03,1-u)**.8),s.fio([(q*.105,.078*math.cos(i*pi/16),z+.078*math.sin(i*pi/16)) for i in range(32)],.013,t['r2'],'metal',fecha=True)]
        else:
            def boca(): torno([(.070,.05),(.082,.09),(.098,.16),(.108,.165),(.112,.18),(.108,.205),(.098,.212),(.05,.216),(.0,.218)],s.mat(f,'metal'))
            grupo(novos(boca),Matrix.Translation((0,0,z))@Matrix.Rotation(q*pi/2,4,'Y'))
    s.prims(L+[dict(kind='ell',c=[0,0,z+.105],r=[.045,.045,.034],color=gd),dict(kind='cone',a=[0,0,z+.11],b=[0,0,z+.19],ra=.030,rb=.004,color=f),dict(kind='box',c=[0,0,z-.13],h=[.042,.042,.05],round=.010,color=gd)],foco=True)
    s.bola((0,.088,z),.034,t['x'],'gema'); s.fio([(.045*math.cos(i*pi/14),.086,z+.045*math.sin(i*pi/14)) for i in range(28)],.011,t['r2'],'metal',fecha=True)
    for q in (-1,1):
        for w in (-1,1): s.bola((q*.062,.080,z+w*.066),.012,gd,'metal')
    return dict(rot=42,giro=16,incl=6,folga=1.62,desvio=(-.10,-.13))
def bestinha(s):
    t=s.t; B=t['besta']; w,zf,nut=.27,.24,.02; at=lambda u:(u*w,.022,zf-B['sweep']*.75*abs(u)**1.6+.04*abs(u)**6)
    f=lambda u,v:G((lambda uu,p:(p[0],p[1]+.025*(1-.4*abs(uu))*math.cos(2*pi*u),p[2]+.032*(1-.5*abs(uu))*math.sin(2*pi*u)))(v*2-1,at(v*2-1))); c=t['arco']['c']; s.foco.append(pele(f,14,50,s.mat(c,'madeira' if .02<hsv(c)[0]<.13 and hsv(c)[1]>.25 else 'osso' if hsv(c)[2]>.7 else 'metal'),fecha=True))
    for u in (-.97,-.6,-.28,.28,.6,.97):
        p=at(u); r=.032*(1-.5*abs(u))*1.14; s.fio([(p[0],p[1]+r*.82*math.cos(i*pi/12),p[2]+r*math.sin(i*pi/12)) for i in range(24)],.0085,t['g'],'metal',fecha=True)
    for sg in (1,-1): s.fio([at(sg*.96),(sg*.026,.05,nut)],.0055,'#f0e6cc','osso')
    s.foco+=placa([(-.036,.30),(.036,.30),(.042,.05),(.040,-.10),(-.040,-.10),(-.042,.05)],[s.mat(t['w'],'madeira')]*2,[(.014,.045,0)],G,.02)
    # cabo de pistola, dobrado pra direita
    s.foco.append(s.fio(suave([(0,-.0,-.07),(.02,0,-.15),(.075,0,-.235),(.14,0,-.29)],30),.040,t['w'],'madeira',R=lambda u:1.0+.12*u))
    for f_ in (0,pi): s.fio([(lambda P,a:(P[0]+.043*math.cos(a)*.86,.043*math.sin(a),P[2]-.043*math.cos(a)*.4))(suave([(.022,0,-.155),(.075,0,-.235),(.12,0,-.275)],41)[i],i*.62+f_) for i in range(41)],.0075,t['r2'] if f_ else t['r'],None)
    s.prims([dict(kind='ell',c=[.148,0,-.297],r=[.050,.046,.040],color=t['g']),dict(kind='box',c=[0,.047,-.02],h=[.030,.014,.07],round=.008,color=t['gd']),dict(kind='ell',c=[0,.062,nut],r=[.028,.02,.028],color=t['g']),dict(kind='box',c=[0,.046,.13],h=[.043,.012,.016],round=.006,color=t['g'])],vx=.0024); s.bola((0,.060,-.06),.018,t['x'],'gema')
    s.prims([dict(kind='cone',a=[0,.066,nut+.02],b=[0,.066,zf+.06],ra=.011,rb=.011,color='#c79a5e'),dict(kind='cone',a=[0,.066,zf+.05],b=[0,.066,zf+.16],ra=.027,rb=.003,color=t['fio'][0])],liso=1); s.foco=[]; return dict(rot=40,incl=12,folga=1.05)
def broquel(s):
    t=s.t; q=t['escudo']; r=.30; k=t['v']%3; ca=q['campo']; H,S,V=hsv(ca)
    def corpo():
        campo=mat(cor(H,min(1,S*1.12),max(.2,V*.95)),.35,.36,.4,22,.12,escuro=.2,coat=.4,martelo=.12); al=lambda a:-.055*(1-(a/r)**2); torno([(0,-.055),*[(r*i/14,al(r*i/14)) for i in range(1,15)]],campo,n=72); torno([(r*.93,.012),(r*.93,-.018),(r*.97,-.032),(r*1.03,-.026),(r*1.05,0),(r*1.02,.018)],s.mat(q['borda'],'metal'),n=72)
        torno([(r*.40,al(r*.4)-.004),(r*.40,al(r*.4)-.022),(r*.35,al(r*.4)-.030),(r*.27,-.075),(r*.22,-.115),(r*.12,-.145),(0,-.152)],s.mat(t['g'],'metal'),n=64); s.bola((0,0,-.150),.034,t['x'],'gema',lambda p:p); s.fio([(.043*math.cos(i*pi/14),.043*math.sin(i*pi/14),-.142) for i in range(28)],.010,t['gd'],'metal',lambda p:p,fecha=True)
        n={0:10,1:4,2:8}[k]
        for i in range(n):
            a=i/n*2*pi+(pi/4 if k==1 else 0); P=lambda d,h=.0:(d*math.cos(a),d*math.sin(a),al(d)-h)
            if k==0: s.bola(P(r*.70,.004),.024,t['g'],'metal',lambda p:p)
            elif k==1: s.fio([P(r*(.38+.55*j/12),.006) for j in range(13)],.026,t['g'],'metal',lambda p:p,R=lambda u:1.15-.5*u); s.bola(P(r*.68,.026),.016,t['r2'],'metal',lambda p:p)
            else: s.fio([P(r*(.42+.46*j/12),.006) for j in range(13)],.020,t['g'],'metal',lambda p:p,R=lambda u:1.2-.95*u)
        s.fio([(r*.84*math.cos(i*pi/36),r*.84*math.sin(i*pi/36),al(r*.84)-.004) for i in range(72)],.0085,t['g'],'metal',lambda p:p,fecha=True)
        for i in range(12): a=i/12*2*pi; s.bola((r*.985*math.cos(a),r*.985*math.sin(a),-.030),.014,t['g'] if t['g']!=q['borda'] else t['r2'],'metal',lambda p:p)
    grupo(novos(corpo),Matrix.Rotation(math.radians(-90),4,'X')); s.foco=[]; return dict(incl=10,giro=20,folga=1.07)
def orbe(s): t=s.t; esfera(s,(0,0,0),.105); s.prims(t['orbe']['mais'],lambda p:(p[0]*1.12,-p[2]*1.12,p[1]*1.12),vx=.0016); s.foco=[]; return dict(incl=8,folga=1.10)
# ---------------------------------------------------------------- cada arma é um item só: as novas, e os conjuntos montados com as peças de cima
def peca(s,f,x,z,ang=0,k=1,frente=0): return grupo(novos(f),Matrix.Translation((x,-frente,z))@Matrix.Rotation(math.radians(ang),4,'Y')@Matrix.Scale(k,4))
def conj(**r): return dict(folga=1.05,**r)
def alabarda(s):
    t=s.t; z=.62; haste(s,-.62,.60,.027,(-.05,.34)); grupo(novos(lambda:machado(s,.92,0,.027,[],0)),Matrix.Translation((0,0,z)))
    s.fio(suave([(-.02,0,z+.02),(-.11,0,z+.03),(-.185,0,z-.01),(-.225,0,z-.075)],30),.034,t['fio'][0],'metal',R=lambda u:1.05-.95*u); lamina(s,.36,z+.10,.062,.022,0,True,lambda q:.55+q*2.8 if q<.16 else max(0,(1-q)/.84))
    torno([(.028,z-.13),(.040,z-.11),(.042,z-.02),(.040,z+.10),(.030,z+.14)],s.mat(t['g'],'metal')); s.bola((0,.040,z),.022,t['x'],'gema'); cabo(s,-.30,.06,.031,6); s.bola((0,0,-.63),.036,t['g'],'metal',e=(1,1,1.3))
    for q in (-1,1): s.fio(suave([(q*.02,.03,z-.14),(q*.065,.035,z-.21),(q*.05,.035,z-.31)],20),.011,t['r'] if q>0 else t['r2'],'pano',R=lambda u:1.1-.6*u)
    s.foco=[]; return dict(rot=45,giro=10,folga=1.03)
def gemeas(s): par(s,lambda:longa(s),40,-.24,-.04,.07); s.foco=[]; return conj()
def t_longa(s): peca(s,lambda:longa(s),.02,.02,-42); peca(s,lambda:broquel(s),.20,-.10,0,.92,.26); s.foco=[]; return conj()
def t_maca(s): peca(s,lambda:maca(s),.10,-.02,-40,.98); peca(s,lambda:escudo(s),.20,-.09,0,1.12,.28); s.foco=[]; return conj()
def lampada(s,n=4):
    t=s.t; torno([(0,-.20),(.095,-.20),(.112,-.185),(.112,-.165),(.088,-.15),(.080,-.14),(0,-.14)],s.mat(t['g'],'metal'),n=48); torno([(0,-.135),(.050,-.13),(.066,-.07),(.060,.01),(.034,.075),(0,.10)],s.mat(t['x'],'luz'),n=40)
    for i in range(6): a=i*pi/3+.5; s.fio([(.090*math.cos(a),.090*math.sin(a),-.15),(.096*math.cos(a),.096*math.sin(a),-.02),(.088*math.cos(a),.088*math.sin(a),.11)],.0105,t['g'],'metal')
    s.fio([(.096*math.cos(i*pi/24),.096*math.sin(i*pi/24),-.02) for i in range(48)],.008,t['gd'],'metal',fecha=True)
    torno([(.118,.105),(.122,.120),(.100,.140),(.062,.185),(.032,.205),(.026,.225),(0,.235)],s.mat(t['g'],'metal'),n=48); s.fio([(.118*math.cos(i*pi/24),.118*math.sin(i*pi/24),.112) for i in range(48)],.009,t['r2'],'metal',fecha=True)
    s.fio([(.034*math.cos(i*pi/14),0,.262+.034*math.sin(i*pi/14)) for i in range(28)],.0085,t['g'],'metal',fecha=True); s.bola((0,.118,.118),.016,t['x'],'gema')
def lume(s): peca(s,lambda:maca(s),.12,-.02,-40,.98); peca(s,lambda:lampada(s),.24,-.16,8,1.22,.28); s.foco=[]; return conj()
def mangual(s):
    t=s.t; n=GRAVA[s.n]; k=t['v']%3; f=t['fio'][0]
    def pau(): haste(s,-.34,.40,.030,(.10,.30)); cabo(s,-.30,.06,.034,6); s.bola((0,0,-.37),.044,t['g'],'metal'); torno([(.031,.34),(.044,.355),(.046,.42),(.034,.45),(.0,.455)],s.mat(t['g'],'metal')); s.bola((0,.045,.39),.020,t['x'],'gema'); s.fio([(.034*math.cos(i*pi/12),0,.478+.034*math.sin(i*pi/12)) for i in range(24)],.011,t['gd'],'metal',fecha=True)
    peca(s,pau,-.17,-.06,24); C=suave([(.032,0,.385),(.12,0,.43),(.215,0,.36),(.25,0,.21)],60); N=7
    for i in range(N):
        p=C[int((i+.5)/N*59)]; q=C[min(59,int((i+.5)/N*59)+2)]; a=math.atan2(q[2]-p[2],q[0]-p[0]); rr=.034
        s.fio([(p[0]+rr*math.cos(w)*math.cos(a)-(rr*.55*math.sin(w) if i%2 else 0)*math.sin(a),(0 if i%2 else rr*.55*math.sin(w)),p[2]+rr*math.cos(w)*math.sin(a)+(rr*.55*math.sin(w) if i%2 else 0)*math.cos(a)) for w in [j*pi/12 for j in range(24)]],.0105,t['gd'] if i%2 else t['g'],'metal',fecha=True)
    c=(.262,0,.055); R=.118; s.bola(c,R,t['g'],'metal'); s.fio([(c[0]+R*1.03*math.cos(i*pi/24),R*1.03*math.sin(i*pi/24),c[2]+.0) for i in range(48)],.015,t['gd'],'metal',fecha=True); L=[]
    for i in range(18):
        y=1-(i+.5)/9; r=math.sqrt(max(0,1-y*y)); a=i*2.39996+.4; d=(math.cos(a)*r,math.sin(a)*r,y); e=lambda q:[c[0]+d[0]*q,c[1]+d[1]*q,c[2]+d[2]*q]
        if k==1: s.bola(tuple(e(R*.97)),.031,t['gd'] if i%2 else f,'metal')
        else: L.append(dict(kind='cone',a=e(R*.86),b=e(R*(1.72 if k==2 else 1.48)),ra=.027,rb=.002,color=f))
    if L: s.prims(L,vx=.0022)
    s.foco=[]; return conj()
def leves(s):
    def uma(): bestinha(s)
    par(s,uma,34,-.17,.0,.12); s.foco=[]; return conj()
def clava(s):
    t=s.t; k=t['v']%3; P=[(0,-.34),(.030,-.335),(.034,-.10),(.042,.10),(.066,.30),(.098,.50),(.112,.62),(.104,.72),(.072,.785),(0,.80)]; torno([tuple(p) for p in suave(P,50)],s.mat(t['w'],'madeira'),n=64); cabo(s,-.28,.02,.039,5); s.bola((0,0,-.345),.050,t['g'],'metal',e=(1,1,.8))
    R=lambda z:[a[0]+(b[0]-a[0])*(z-a[1])/(b[1]-a[1]) for a,b in zip(P,P[1:]) if a[1]<=z<=b[1]][0]
    for z in (.20,.44,.66): r=R(z); torno([(r*.96,z-.026),(r*1.09,z-.021),(r*1.13,z),(r*1.11,z+.021),(r*.98,z+.026)],s.mat(t['g'] if z!=.44 or k else t['r2'],'metal'),n=56)
    L=[]
    for j,z in enumerate((.33,.44,.55,.66)):
        for i in range(8):
            a=i*pi/4+j*pi/8; r=R(z); d=(math.cos(a),math.sin(a)); h=(.085,.055,.105)[k]; L.append(dict(kind='cone',a=[d[0]*r*.9,d[1]*r*.9,z],b=[d[0]*(r+h),d[1]*(r+h),z+(.02 if k==2 else 0)],ra=.024,rb=.002 if k!=1 else .012,color=t['fio'][0]))
    s.prims(L,vx=.0024); torno([(.100,.73),(.086,.775),(.03,.815),(0,.82)],s.mat(t['g'],'metal'),n=48); s.bola((0,0,.825),.028,t['x'],'gema'); s.foco=[]; return dict(rot=43,giro=10,folga=1.06)
def foice(s):
    t=s.t; z=.66; haste(s,-.62,z,.027,(.02,.40)); cabo(s,-.30,.0,.031,5); cl=s.t['fio']
    grupo(novos(lambda:lamina(s,.72,0,.088,.022,.30,True,lambda q:(.7+.5*q*2 if q<.3 else 1.0)*(1 if q<.45 else max(0,(1-q)/.55)**.7))),Matrix.Translation((.02,0,z))@Matrix.Rotation(math.radians(-78),4,'Y'))
    torno([(.028,z-.12),(.042,z-.10),(.046,z),(.040,z+.06),(.0,z+.075)],s.mat(t['g'],'metal')); esfera(s,(.0,0,z+.125),.050); s.bola((0,0,-.63),.034,t['g'],'metal',e=(1,1,1.4)); s.fio(suave([(.03,0,z-.02),(.10,0,z+.03),(.14,0,z+.11)],24),.019,t['g'],'metal',R=lambda u:1.1-.8*u)
    s.foco=[]; return dict(rot=38,giro=8,folga=1.05)
def t_varinha(s): peca(s,lambda:varinha(s),-.10,.04,-34); peca(s,lambda:orbe(s),.17,-.13,0,1.30,.22); s.foco=[]; return conj()
def aberto(s):
    t=s.t; c=s.mat(t['r'],'pano'); pg=mat('#efe4c6',0,.5,.35,24,.3,escuro=.12)
    for q in (-1,1):
        def lado(q=q):
            s.foco+=placa([(0,.185),(q*.235,.185),(q*.235,-.185),(0,-.185)][::q],[c]*2,[(.008,.016,0)],G,.0); placa([(0,.168),(q*.215,.168),(q*.215,-.168),(0,-.168)][::q],[pg]*2,[(.012,.040,0)],G,.016)
            for i in range(7): z=.12-i*.04; a,b=(.035,.19-.03*((i*3)%4==1)); s.fio([(q*(a+(b-a)*u/14),.0575,z+.004*math.sin(u*2.1+i)) for u in range(15)],.0045,t['gd'] if i%3 else t['x'],'metal')
            for sz in (-1,1): s.foco+=placa([(q*.240,sz*.19),(q*.240,sz*.12),(q*.19,sz*.135),(q*.165,sz*.19)],[s.mat(t['g'],'metal')]*2,[(.005,.024,0)],G,.01)
        grupo(novos(lado),Matrix.Rotation(math.radians(q*17),4,'Z'))
    s.prims([dict(kind='cone',a=[0,-.012,-.19],b=[0,-.012,.19],ra=.030,rb=.030,reto=1,color=t['g'])],liso=2); s.fio(suave([(.0,.045,.16),(.012,.060,-.05),(.0,.055,-.20),(.03,.05,-.28)],30),.011,t['r2'],'pano'); s.fio([(.060*math.cos(i*pi/18),.085,.060*math.sin(i*pi/18)) for i in range(36)],.0075,t['x'],'luz',fecha=True)
    for i in range(3): a=i*2*pi/3+pi/2; b=a+2*pi/3; s.fio([(.058*math.cos(a),.085,.058*math.sin(a)),(.058*math.cos(b),.085,.058*math.sin(b))],.0065,t['x'],'luz')
def tomo(s): peca(s,lambda:varinha(s),.06,.10,-44,1.05); peca(s,lambda:grupo(novos(lambda:aberto(s)),Matrix.Rotation(math.radians(-22),4,'X')),.13,-.12,8,1.10,.25); s.foco=[]; return conj()
def t_sineta(s): peca(s,lambda:sineta(s),-.17,.08,-6,1.28,.16); peca(s,lambda:livro(s),.14,-.03,10,.95,.0); s.foco=[]; return conj()
def ergue(p,y,k):
    p=dict(p)
    for q in 'abc':
        if isinstance(p.get(q),list): p[q]=[p[q][0]*k,p[q][1]*k+y,p[q][2]*k]
    for q in 'rh':
        if isinstance(p.get(q),list): p[q]=[v*k for v in p[q]]
    for q in ('ra','rb'):
        if q in p: p[q]=p[q]*k
    return p
def depe(p,k=1.35): # a peça do jogo fica de pé no y; aqui o alto é o z e a frente é o y
    p=dict(p)
    for q in 'abcrh':
        if isinstance(p.get(q),list): v=p[q]; p[q]=[v[0]*k,v[2]*k,v[1]*k]
    if p.get('rot'): r=p['rot']; p['rot']=[-r[0],-r[2],-r[1]]
    for q in ('ra','rb','round'):
        if p.get(q): p[q]=p[q]*k
    return p
def caixa(s): # o relicário do conjunto: casa, ostensório, cálice, cruz, torre ou arca
    t=s.t; L=[depe(p) for p in t['rel']]; s.prims([p for p in L if p['color']!=t['x']],vx=.0024); s.prims([p for p in L if p['color']==t['x']],papel='luz')
def relicario(s): peca(s,lambda:sineta(s),-.17,.10,-6,1.28,.15); peca(s,lambda:caixa(s),.13,-.04,5,1.12,.0); s.foco=[]; return conj()
def estandarte(s):
    t=s.t; zt=.70; haste(s,-.24,zt,.024,(.13,)); cabo(s,-.17,.09,.028,4); lamina(s,.20,zt+.03,.055,.018,0,False,lambda q:.6+q*1.6 if q<.25 else max(0,(1-q)/.75)); torno([(.025,zt-.06),(.040,zt-.04),(.042,zt+.03),(.03,zt+.05)],s.mat(t['g'],'metal'))
    s.fio([(-.235,0.03,zt-.03),(.235,.03,zt-.03)],.017,t['w'],'madeira'); [s.bola((q*.245,.03,zt-.03),.028,t['g'],'metal') for q in (-1,1)]; F=[(-.205,zt-.05),(.205,zt-.05),(.205,.16),(.0,.27),(-.205,.16)]
    s.foco+=placa(F,[s.mat(t['r'],'pano')]*2,[(.006,.014,0)],G,.030); s.fio([(x,.046,z) for x,z in [(-.180,zt-.075),(.180,zt-.075),(.180,.205),(.0,.302),(-.180,.205)]],.0085,t['r2'],'metal',fecha=True)
    for x in (-.15,-.05,.05,.15): s.fio([(x+.026*math.cos(a),.032+.026*math.sin(a)*.3,zt-.035+.030*math.sin(a)) for a in [i*pi/10 for i in range(20)]],.007,t['g'],'metal',fecha=True)
    c=(0,.050,.475); s.bola(c,.046,t['x'],'gema',e=(1,.5,1)); s.fio([(.062*math.cos(i*pi/18),.050,c[2]+.062*math.sin(i*pi/18)) for i in range(36)],.0095,t['g'],'metal',fecha=True)
    for i in range(8): a=i*pi/4; s.fio([(.082*math.cos(a),.050,c[2]+.082*math.sin(a)),(.125*math.cos(a),.050,c[2]+.125*math.sin(a))],.0115,t['g'],'metal',R=lambda u:1.2-.9*u)
    s.bola((0,0,-.25),.030,t['g'],'metal',e=(1,1,1.4)); s.foco=[]; return dict(rot=24,giro=8,folga=1.05)
def maracas(s):
    t=s.t; k=t['v']%3
    def uma():
        haste(s,-.40,.02,.022,(-.03,)); cabo(s,-.36,-.10,.026,5); s.bola((0,0,-.42),.032,t['g'],'metal'); E=[(0,.0),(.040,.004),(.085,.045),(.122,.12),(.130,.19),(.112,.27),(.065,.325),(0,.34)]; C=suave(E,60); torno([tuple(p) for p in C],s.mat(t['r'],'madeira'),n=64); R=lambda z:min(C,key=lambda q:abs(q[1]-z)+(9 if q[0]<.03 else 0))[0]
        for z,w,c in ((.075,.012,'g'),(.265,.011,'g')): r=R(z); s.fio([(r*1.02*math.cos(i*pi/24),r*1.02*math.sin(i*pi/24),z) for i in range(48)],w,t[c],'metal',fecha=True)
        n=10; s.fio([((R(z)*1.01)*math.cos(a),(R(z)*1.01)*math.sin(a),z) for a,z in [(i*pi/n,.20 if i%2 else .135) for i in range(2*n)]],.0095,t['r2'],None,fecha=True)
        for i in range(n): a=(2*i+(.0 if k else .5))*pi/n; z=.168; r=R(z); s.bola((r*1.01*math.cos(a),r*1.01*math.sin(a),z+(.06 if k==2 else 0)),.0165,t['x'] if i%2 else t['g'],'gema' if i%2 else 'metal')
        torno([(.024,-.03),(.044,-.018),(.050,.004),(.046,.022),(.03,.03)],s.mat(t['g'],'metal')); s.bola((0,0,.345),.020,t['g'],'metal')
        for q in (-1,1): s.fio(suave([(q*.02,.028,-.03),(q*.055,.035,-.09),(q*.04,.035,-.17)],18),.009,t['r2'] if q>0 else t['r'],'pano',R=lambda u:1.1-.6*u)
    par(s,uma,31,.045,.0,.14); s.foco=[]; return conj()
def t_aparo(s): peca(s,lambda:curta(s),-.08,-.02,38,1.0); peca(s,lambda:aparo(s),.11,-.05,-40,.92,.16); s.foco=[]; return dict(folga=1.14)
TIPOS=dict(montante=montante,alabarda=alabarda,gemeas=gemeas,longa=t_longa,marreta=marreta,mangual=mangual,maca=t_maca,lume=lume,arco=arco,besta=besta,leves=leves,machado=t_machado,machados=machados,clava=clava,cajado=cajado,foice=foice,varinha=t_varinha,tomo=tomo,baculo=baculo,estandarte=estandarte,sineta=t_sineta,relicario=relicario,alaude=alaude,flauta=flauta,maracas=maracas,garras=garras,adagas=adagas,aparo=t_aparo,
    espada=espada,daikatana=daikatana) # as duas últimas esperam o Samurai
if __name__=='__main__':
    for par_ in sys.argv[2].split(','):
        tp,cj=par_.split(':'); t0=time.time(); novo(); s=Peca(cj)
        try: a=TIPOS[tp](s); foto(f'{tp}-{cj}',foco=s.foco or None,**a); print(par_,round(time.time()-t0,1),'s',flush=True)
        except Exception as e: import traceback; print('ERRO',par_,traceback.format_exc()[-700:],flush=True)
