# peça modelada SÓ pro ícone: detalhe que o jogo em 3D não aguentaria
import bpy, sys, math, time
from mathutils import Vector
sin,cos,pi=math.sin,math.cos,math.pi
def lin(h): return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5))+(1,)
def novo(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(cor,metal=0,rug=.5,gasto=.5,grao=30,relevo=.2,estica=(1,1,1),escuro=.12,brilho=None,coat=0,martelo=0):
    m=bpy.data.materials.new('m'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']
    def nd(t,**k):
        x=N.new('ShaderNode'+t)
        for a,v in k.items(): setattr(x,a,v)
        return x
    def rampa(a,ca,z,cz):
        r=nd('ValToRGB'); e=r.color_ramp.elements; e[0].position=a; e[0].color=ca; e[1].position=z; e[1].color=cz; return r
    def vezes(a,bb,f=1):
        x=nd('Mix',data_type='RGBA',blend_type='MULTIPLY'); x.inputs[0].default_value=f; L.new(a,x.inputs[6]); L.new(bb,x.inputs[7]); return x.outputs[2]
    tc=nd('TexCoord'); mp=nd('Mapping'); mp.inputs['Scale'].default_value=estica; L.new(tc.outputs['Object'],mp.inputs[0])
    n=nd('TexNoise'); n.inputs['Scale'].default_value=grao; n.inputs['Detail'].default_value=8; L.new(mp.outputs[0],n.inputs['Vector'])
    man=nd('TexNoise'); man.inputs['Scale'].default_value=3.2; man.inputs['Detail'].default_value=5; L.new(tc.outputs['Object'],man.inputs['Vector'])
    c=nd('RGB'); c.outputs[0].default_value=lin(cor)
    ao=nd('AmbientOcclusion',samples=8); ao.inputs['Distance'].default_value=.22
    x=vezes(c.outputs[0],rampa(.3,(.55,.55,.6,1),.7,(1.2,1.18,1.12,1)).outputs[0]); L.new(man.outputs[0],N[-2].inputs[0]) if 0 else None
    rm=[q for q in N if q.type=='VALTORGB'][-1]; L.new(man.outputs[0],rm.inputs[0])
    ra=rampa(.2,(escuro,escuro*.8,escuro,1),.9,(1,1,1,1)); L.new(ao.outputs['AO'],ra.inputs[0]); x=vezes(x,ra.outputs[0])
    # quina gasta: diferença entre a normal arredondada e a crua
    bv=nd('Bevel',samples=6); bv.inputs[0].default_value=.02; ge=nd('NewGeometry'); dt=nd('VectorMath',operation='DOT_PRODUCT'); L.new(bv.outputs[0],dt.inputs[0]); L.new(ge.outputs['Normal'],dt.inputs[1])
    rq=rampa(.86,(1,1,1,1),.995,(0,0,0,1)); L.new(dt.outputs['Value'],rq.inputs[0]); mq=nd('Math',operation='MULTIPLY'); L.new(rq.outputs[0],mq.inputs[0]); mq.inputs[1].default_value=gasto
    cl=nd('Mix',data_type='RGBA'); L.new(mq.outputs[0],cl.inputs[0]); L.new(x,cl.inputs[6]); cc=lin(cor); cl.inputs[7].default_value=tuple(min(1,v*1.7+.12) for v in cc[:3])+(1,); L.new(cl.outputs[2],b.inputs['Base Color'])
    b.inputs['Metallic'].default_value=metal; mr=nd('MapRange'); L.new(n.outputs[0],mr.inputs[0]); mr.inputs[3].default_value=max(.05,rug-.14); mr.inputs[4].default_value=rug+.14; L.new(mr.outputs[0],b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value=.3; b.inputs['Coat Weight'].default_value=coat
    bp=nd('Bump'); bp.inputs['Strength'].default_value=relevo; bp.inputs['Distance'].default_value=.012; L.new(n.outputs[0],bp.inputs['Height']); L.new(bv.outputs[0],bp.inputs['Normal']); fim=bp
    if martelo:
        v=nd('TexVoronoi',feature='SMOOTH_F1'); v.inputs['Scale'].default_value=9; L.new(tc.outputs['Object'],v.inputs['Vector']); b2=nd('Bump'); b2.inputs['Strength'].default_value=martelo; b2.inputs['Distance'].default_value=.03; L.new(v.outputs[0],b2.inputs['Height']); L.new(bp.outputs[0],b2.inputs['Normal']); fim=b2
    L.new(fim.outputs[0],b.inputs['Normal'])
    if brilho: b.inputs['Emission Color'].default_value=lin(brilho[0]); b.inputs['Emission Strength'].default_value=brilho[1]
    return m
def poe(me,m,sub=0,esp=0,liso=60):
    o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    if esp: q=o.modifiers.new('s','SOLIDIFY'); q.thickness=esp; q.offset=-1
    if sub: q=o.modifiers.new('b','SUBSURF'); q.levels=q.render_levels=sub
    return o
def pele(f,nu,nv,m,fecha=False,**k):
    V=[f(i/nu if fecha else i/(nu-1),j/(nv-1)) for j in range(nv) for i in range(nu)]; F=[]
    for j in range(nv-1):
        for i in range(nu if fecha else nu-1): a=j*nu+i; b=j*nu+(i+1)%nu; F.append((a,b,b+nu,a+nu))
    me=bpy.data.meshes.new('p'); me.from_pydata(V,[],F); return poe(me,m,**k)
def fio(P,r,m,fecha=False,R=None):
    c=bpy.data.curves.new('f','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=5; c.use_fill_caps=True; s=c.splines.new('POLY'); s.points.add(len(P)-1); s.use_cyclic_u=fecha; s.use_smooth=True
    for i,p in enumerate(P): s.points[i].co=(*p,1); s.points[i].radius=R(i/(len(P)-1)) if R else 1
    o=bpy.data.objects.new('f',c); c.materials.append(m); bpy.context.scene.collection.objects.link(o); return o
def torno(perfil,m,c=(0,0,0),n=48,**k): # perfil [(raio,z)]
    return pele(lambda u,v:(c[0]+perfil[round(v*(len(perfil)-1))][0]*cos(u*2*pi),c[1]+perfil[round(v*(len(perfil)-1))][0]*sin(u*2*pi),c[2]+perfil[round(v*(len(perfil)-1))][1]),n,len(perfil),m,fecha=True,**k)
def bola(c,r,m,e=(1,1,1)):
    n=14; return torno([(r*sin(pi*i/n)*1,-r*cos(pi*i/n)*e[2]) for i in range(n+1)],m,c,24)
def suave(P,n):
    out=[]; K=len(P)-1
    for i in range(n):
        t=i/(n-1)*K; k=min(int(t),K-1); u=t-k; a,b,c,d=(P[max(0,k-1)],P[k],P[k+1],P[min(K,k+2)])
        out.append(tuple(.5*(2*b[q]+(c[q]-a[q])*u+(2*a[q]-5*b[q]+4*c[q]-d[q])*u*u+(3*b[q]-a[q]-3*c[q]+d[q])*u**3) for q in range(len(a))))
    return out
def foto(nome,rot=0,incl=0,giro=0,folga=1.12,PX=512):
    sc=bpy.context.scene; e=bpy.data.objects.new('e',None); sc.collection.objects.link(e)
    for o in list(sc.objects):
        if o is not e: o.parent=e
    from mathutils import Matrix
    e.matrix_world=Matrix.Rotation(math.radians(rot),4,'Y')@Matrix.Rotation(math.radians(incl),4,'X')@Matrix.Rotation(math.radians(giro),4,'Z'); bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); X=[];Z=[]
    for o in sc.objects:
        if o.type in('MESH','CURVE'):
            ev=o.evaluated_get(dg); me=ev.to_mesh(); mw=o.matrix_world
            for v in me.vertices: q=mw@v.co; X.append(q.x); Z.append(q.z)
            ev.to_mesh_clear()
    esc=max(max(X)-min(X),max(Z)-min(Z)); cx,cz=(max(X)+min(X))/2,(max(Z)+min(Z))/2; k=esc/2
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=esc*folga; co=bpy.data.objects.new('c',cam); co.location=(cx,-9,cz); co.rotation_euler=(pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
    def luz(p,en,t,cor):
        l=bpy.data.lights.new('l','AREA'); l.energy=en*k*k; l.size=t*k; l.color=cor; q=bpy.data.objects.new('l',l); q.location=(cx+p[0]*k,p[1]*k,cz+p[2]*k); q.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(q)
    luz((-2.6,-3.2,3.2),270,1.5,(1,.93,.8)); luz((3.0,-1.0,.2),190,.9,(.4,.6,1)); luz((1.0,2.2,3.0),330,1.2,(1,.82,.5)); luz((-3.2,.6,-1.0),110,1,(.7,.5,1))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; T=w.node_tree; bg=T.nodes['Background']; tc=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); r=T.nodes.new('ShaderNodeValToRGB'); mr=T.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1
    T.links.new(tc.outputs['Generated'],sx.inputs[0]); T.links.new(sx.outputs[2],mr.inputs[0]); T.links.new(mr.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); el=r.color_ramp.elements; el[0].color=(.10,.07,.06,1); el[1].color=(.75,.82,.95,1)
    for p,c in ((.42,(.05,.05,.07,1)),(.56,(.10,.11,.16,1)),(.66,(.55,.55,.55,1)),(.74,(.12,.13,.2,1))): q=el.new(p); q.color=c
    bg.inputs[1].default_value=.8
    sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=40; cy.use_denoising=True; cy.max_bounces=5; sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=PX; sc.view_settings.view_transform='Standard'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=f'/tmp/claude-0/s/131695924789/scratchpad/ico/{nome}.png'; bpy.ops.render.render(write_still=True)
OURO=dict(cor='#d9a03a',metal=1,rug=.26,gasto=.7,grao=26,relevo=.12,escuro=.1)
def peitoral():
    aco=mat('#7f8da3',1,.3,.8,40,.1,martelo=.22); azul=mat('#34466e',1,.34,.7,40,.1,martelo=.18); ouro=mat(**OURO); couro=mat('#6b3a20',0,.55,.5,60,.5); escuro=mat('#1a1416',0,.9,0); gema=mat('#e0204a',0,.08,.2,4,0,brilho=('#ff1030',.35),coat=1)
    def topo(s): a=abs(s); return suave([(1.36,),(1.39,),(1.56,),(1.76,),(1.80,),(1.58,),(1.08,)],61)[round(a*60)][0]
    def base(s): return -.12+.26*s*s-.1*max(0,1-abs(s)*5)
    def larg(v): return suave([(.70,),(.70,),(.79,),(.93,),(1.0,),(.97,),(.92,)],61)[round(max(0,min(1,v))*60)][0]
    def P(s,v,f=0):
        z=base(s)+(topo(s)-base(s))*v; w=larg(v); D=.50+.16*sin(pi*min(1,v*1.05)); y=-D*math.sqrt(max(0,1-(s*.97)**2)); x=s*w
        pe=math.exp(-((abs(s)-.40)/.27)**2-((z-.98)/.30)**2); y-=.13*pe; y-=.05*math.exp(-(s/.05)**2)*(1-v*.5); y+=.05*math.exp(-((z-.62-.12*abs(s))/.05)**2)
        n=Vector((s*.9,-1,.1)).normalized(); return (x+n.x*f,y+n.y*f,z+n.z*f)
    pele(lambda u,v:P(u*2-1,v),81,61,aco,esp=.06,sub=1)
    # placa azul por cima, no peito, com moldura de ouro
    def placa(lado):
        def Q(u,v): s=lado*(.10+u*.66); t=.60+v*(.26-.05*u)-.10*(1-u)*(1-v)*0; return P(s,t+.05*sin(pi*u)*(v-.5)*2,.034)
        pele(Q,24,16,azul,esp=.03,sub=1); fio([Q(i/23,0) for i in range(24)]+[Q(1,i/15) for i in range(16)]+[Q(1-i/23,1) for i in range(24)]+[Q(0,1-i/15) for i in range(16)],.02,ouro,True)
        # arabesco: espiral dupla
        for sg in (1,-1):
            pts=[]
            for i in range(60):
                a=i/59*3.4*pi; r=.24*(1-i/62); pts.append(Q(min(.97,max(.03,.46+r*cos(a*sg+(.4 if sg>0 else 2.7))*1.0+.16*sg)),min(.95,max(.05,.5+r*1.35*sin(a*sg+(.4 if sg>0 else 2.7))))))
            fio([(p[0],p[1]-.012,p[2]) for p in pts],.02,ouro,R=lambda t:1.25-t*.7)
    placa(1); placa(-1)
    # bordas: gola, cava, barra
    fio([P(-1+2*i/120,1,.012) for i in range(121)],.042,ouro); fio([P(-1+2*i/90,0.0,.012) for i in range(91)],.036,ouro)
    fio([P(-1+2*i/90,.385+.05*abs(-1+2*i/90),.016) for i in range(91)],.026,ouro)
    # abdome em gomos + rebites
    for t in (.12,.215,.30): fio([P(-.62+1.24*i/50,t+.05*abs(-.62+1.24*i/50),.0) for i in range(51)],.017,aco)
    for s in (-.86,-.6,-.3,.3,.6,.86): bola(P(s,.435+.05*abs(s),.03),.03,ouro)
    for s in (-.80,.80):
        for t in (.55,.68,.8): bola(P(s,t,.02),.026,ouro)
    # pedra no meio, engastada
    c=P(0,.52,.06); torno([(.0,0),(.13,0),(.16,.02),(.155,.05),(.12,.06)],ouro,(0,0,0)).rotation_euler=(pi/2,0,0); q=bpy.context.scene.objects[-1] if 0 else list(bpy.context.scene.objects)[-1]; q.location=c
    g=bola((0,0,0),.115,gema); g.location=(c[0],c[1]-.05,c[2]); g.scale=(1,.6,1.1)
    for a in range(8): bola((c[0]+.185*cos(a*pi/4),c[1]-.0,c[2]+.185*sin(a*pi/4)),.024,ouro)
    # costas por dentro da gola e alças
    pele(lambda u,v:(.62*cos(pi*u)*(1-.1*v),.42*sin(pi*u)-.05,.95+v*.71-.0*u),40,12,escuro); fio([(.56*cos(pi*i/40),.42*sin(pi*i/40)-.05,1.66) for i in range(41)],.035,ouro)
    # ombreira curta: três escamas de aço saindo do ombro
    for l in (-1,1):
        for k in range(3):
            f=lambda u,v,k=k,l=l:(l*(.56+.10*k+(.20+.04*k)*sin(v*pi/2)),-.36+u*.62,1.70-.10*k-.30*(1-cos(v*pi/2))+.10*sin(pi*u))
            pele(f,16,9,azul if k==1 else aco,esp=.035,sub=1); fio([tuple(Vector(f(i/20,1))+Vector((l*.012,-.004,-.012))) for i in range(21)],.024,ouro)
    # saia de lâminas
    for k in range(3):
        for l in (-1,1): 
            f=lambda u,v,k=k,l=l:(l*(.05+u*(.62+.05*k)),-.52*math.sqrt(max(0,1-(u*.9)**2))-.05-.035*k-.05*v,-.02-.15*k-.2*v+.2*u*u-.06*sin(pi*u))
            pele(f,20,7,azul if k==1 else aco,esp=.03,sub=1); fio([f(i/19,1) for i in range(20)],.017,ouro)
    foto('n-peitoral',0,9,-17)
def espada():
    aco=mat('#dbe4f0',1,.3,.5,30,.05,(1,1,.12),escuro=.3); fundo=mat('#1c2740',0,.45,.2,30,.2,(1,1,.15)); ouro=mat(**OURO); couro=mat('#5a1f2c',0,.5,.6,70,.6); gema=mat('#1f8fe8',0,.06,.2,4,0,brilho=('#1080ff',.6),coat=1); runa=mat('#9fe8ff',0,.4,0,brilho=('#4fc8ff',3.2))
    H=2.75
    def w(t): return suave([(.21,),(.185,),(.17,),(.18,),(.205,),(.20,),(.0,)],121)[round(t*120)][0] if t<1 else 0
    def lam(u,v):
        s=u*2-1; a=abs(s); e=.10*(1-a) if a>.36 else .064; e*=max(.0,1-v**10); return (s*w(v),-e,v*H+.16)
    for sg in (1,-1): pele(lambda u,v:(lam(u,v)[0],sg*lam(u,v)[1],lam(u,v)[2]),41,121,aco)
    pele(lambda u,v:((u*2-1)*.05*math.sqrt(max(0,1-max(0,v*1.12-.12)**4)),-.0665,.3+v*1.72),6,40,fundo)
    R=[[(-1,0),(-1,2),(1,1.2)],[(0,0),(0,2)],[(-1,2),(0,1),(1,2)],[(0,1),(0,0)],[(-1,0),(1,2)],[(1,0),(-1,2)],[(-1,0),(-1,2),(1,2),(1,0)],[(0,0),(0,2),(1,1)],[(-1,1),(0,2),(1,1)]]
    for i,r in enumerate(R): fio([(x*.028,-.072,.45+i*.17+z*.05) for x,z in r],.009,runa)
    # guarda: asas de ouro curvas, com cova e volutas
    for l in (-1,1):
        p=suave([(l*.02,0,.06),(l*.25,0,.08),(l*.48,0,.20),(l*.62,0,.42),(l*.56,0,.60),(l*.44,0,.56),(l*.45,0,.45)],60); fio(p,.075,ouro,R=lambda t:1.15-.85*t)
        p=suave([(l*.05,-.03,-.02),(l*.24,-.03,-.06),(l*.38,-.02,.0),(l*.40,-.02,.11),(l*.31,-.02,.12)],40); fio(p,.045,ouro,R=lambda t:1.1-.7*t)
        fio([(q[0],q[1]-.075*(1.15-.85*i/59),q[2]) for i,q in enumerate(suave([(l*.12,0,.06),(l*.25,0,.08),(l*.48,0,.20),(l*.6,0,.40)],60))],.012,aco)
        bola((l*.45,0,.45),.035,ouro)
    pele(lambda u,v:((u*2-1)*(.15-.03*abs(v-.5)*2),-.10*math.sqrt(max(0,1-(u*2-1)**2*.9)),-.1+v*.42),20,16,ouro,esp=.05,sub=1); pele(lambda u,v:((u*2-1)*.14,.08,-.1+v*.42),6,6,ouro)
    g=bola((0,0,0),.085,gema); g.location=(0,-.115,.10); g.scale=(1,.6,1.35); fio([(.095*cos(a*pi/16),-.115,.10+.125*sin(a*pi/16)) for a in range(32)],.016,ouro,True)
    # punho trançado
    torno([(.068,-.98),(.075,-.8),(.082,-.55),(.075,-.3),(.07,-.1)],couro)
    for f in (0,pi):
        for sg in (1,-1): fio([(.083*cos(i/160*14*pi*sg+f),.083*sin(i/160*14*pi*sg+f),-.95+i/160*.84) for i in range(161)],.017,couro if sg>0 else ouro,R=(None if sg>0 else (lambda t:.5)))
    torno([(.0,-1.32),(.05,-1.30),(.075,-1.25),(.13,-1.19),(.15,-1.12),(.13,-1.05),(.085,-1.0),(.095,-.97),(.08,-.95)],ouro,sub=1); g=bola((0,0,0),.07,gema); g.location=(0,-.115,-1.12); g.scale=(1,.6,1)
    torno([(.09,-.13),(.105,-.1),(.09,-.07)],ouro)
    foto('n-espada',45,0,20,1.05)
def pocao():
    ouro=mat(**OURO); rolha=mat('#b07a48',0,.8,.4,18,.8); liq=mat('#8c0a1c',0,.12,.1,3,0,brilho=('#ff1018',1),coat=.6); corda=mat('#c9a870',0,.8,.5,50,.8); rot=mat('#e2cf9f',0,.8,.4,20,.4); tinta=mat('#8a1420',0,.7,.1)
    T=liq.node_tree; g=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); T.links.new(g.outputs['Object'],sx.inputs[0]); n=T.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value=2.4; n.inputs['Distortion'].default_value=2.2; T.links.new(g.outputs['Object'],n.inputs['Vector']); a=T.nodes.new('ShaderNodeMath'); a.operation='MULTIPLY_ADD'; T.links.new(n.outputs[0],a.inputs[0]); a.inputs[1].default_value=.55; T.links.new(sx.outputs[2],a.inputs[2]); q=T.nodes.new('ShaderNodeValToRGB'); T.links.new(a.outputs[0],q.inputs[0]); q.color_ramp.elements[0].position=.35; q.color_ramp.elements[0].color=(.03,0,.012,1); q.color_ramp.elements[1].position=1.0; q.color_ramp.elements[1].color=(.85,.012,.02,1); e=q.color_ramp.elements.new(.72); e.color=(.24,.0,.012,1); b=T.nodes['Principled BSDF']; T.links.new(q.outputs[0],b.inputs['Emission Color'])
    vid=bpy.data.materials.new('v'); vid.use_nodes=True; T=vid.node_tree; N=T.nodes; L=T.links; out=N['Material Output']; gl=N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value=.04; tr=N.new('ShaderNodeBsdfTransparent'); tr.inputs[0].default_value=(.86,.95,.96,1); fr=N.new('ShaderNodeLayerWeight'); fr.inputs[0].default_value=.32; mr=N.new('ShaderNodeMapRange'); L.new(fr.outputs['Facing'],mr.inputs[0]); mr.inputs[3].default_value=.07; mr.inputs[4].default_value=.75; mx=N.new('ShaderNodeMixShader'); L.new(mr.outputs[0],mx.inputs[0]); L.new(tr.outputs[0],mx.inputs[1]); L.new(gl.outputs[0],mx.inputs[2]); L.new(mx.outputs[0],out.inputs[0])
    per=suave([(.0,-.02),(.42,.0),(.66,.18),(.74,.5),(.62,.84),(.34,1.06),(.2,1.2),(.19,1.5),(.27,1.56),(.27,1.64),(.2,1.66)],70); torno(per,vid,n=72)
    dn=[(r*.93,z+.03) for r,z in suave([(.0,-.02),(.42,.0),(.66,.18),(.74,.5),(.66,.78)],40)]; torno(dn+[(dn[-1][0]*.6,dn[-1][1]+.004),(0,dn[-1][1]+.004)],liq,n=72)
    borb=mat('#ff8a90',0,.1,0,brilho=('#ff6a70',.9),coat=1)
    for x,z,r in ((-.3,.62,.045),(-.12,.7,.03),(.28,.66,.05),(.38,.45,.03),(-.42,.4,.035),(.1,.73,.04),(.2,.3,.028)): bola((x,-.69*math.sqrt(max(.05,1-(x/.72)**2-((z-.5)/.6)**2)),z),r,borb)
    torno([(.0,1.42),(.185,1.42),(.2,1.7),(.215,1.86),(.19,1.92),(.0,1.93)],rolha,sub=1)
    for z in (1.24,1.28,1.32): fio([(.225*cos(i*pi/20),.225*sin(i*pi/20),z+.008*sin(i)) for i in range(40)],.026,corda,True)
    fio(suave([(.05,-.23,1.26),(.12,-.33,1.12),(.10,-.50,.98),(.16,-.62,.86)],24),.018,corda); fio(suave([(.0,-.23,1.26),(-.06,-.35,1.1),(-.10,-.47,1.0)],24),.018,corda)
    # cinta de ouro com garras
    fio([(.745*cos(i*pi/40),.745*sin(i*pi/40),.5) for i in range(80)],.03,ouro,True)
    for a in range(8):
        b=a*pi/4-pi/2+.39; fio([(r*1.015*cos(b),r*1.015*sin(b),z) for r,z in suave([(.42,.0),(.66,.18),(.742,.5)],20)],.024,ouro)
    fio([(.44*cos(i*pi/40),.44*sin(i*pi/40),.0) for i in range(80)],.05,ouro,True)
    foto('n-pocao',9,14,0,1.14)
for n in sys.argv[1].split(","): t=time.time(); novo(); globals()[n](); print(n,round(time.time()-t,1),"s",flush=True)
