# base dos ícones feitos no Blender: materiais, formas, luz e foto. A peça é modelada SÓ pro ícone, com detalhe que o jogo em 3D não aguentaria
import bpy, bmesh, sys, math, time, os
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

SAIDA=os.environ.get('SAIDA','.'); PX=int(os.environ.get('PX','256')); AM=int(os.environ.get('AM','36'))
def foto(nome,rot=0,incl=0,giro=0,folga=1.1,foco=None,claro=1.0,desvio=(0,0)):
    from mathutils import Matrix
    sc=bpy.context.scene; e=bpy.data.objects.new('e',None); sc.collection.objects.link(e); alvo=foco or [o for o in sc.objects if o.type in('MESH','CURVE')]
    for o in list(sc.objects):
        if o is not e and o.parent is None: o.parent=e
    e.matrix_world=Matrix.Rotation(math.radians(rot),4,'Y')@Matrix.Rotation(math.radians(incl),4,'X')@Matrix.Rotation(math.radians(giro),4,'Z'); bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get(); X=[];Z=[]
    for o in alvo:
        ev=o.evaluated_get(dg); me=ev.to_mesh(); mw=ev.matrix_world
        for v in me.vertices: q=mw@v.co; X.append(q.x); Z.append(q.z)
        ev.to_mesh_clear()
    esc=max(max(X)-min(X),max(Z)-min(Z)); cx,cz=(max(X)+min(X))/2+desvio[0]*esc,(max(Z)+min(Z))/2+desvio[1]*esc; k=esc/2
    cam=bpy.data.cameras.new('c'); cam.type='ORTHO'; cam.ortho_scale=esc*folga; co=bpy.data.objects.new('c',cam); co.location=(cx,-9,cz); co.rotation_euler=(pi/2,0,0); sc.collection.objects.link(co); sc.camera=co
    def luz(p,en,t,cor):
        l=bpy.data.lights.new('l','AREA'); l.energy=en*k*k*claro; l.size=t*k; l.color=cor; q=bpy.data.objects.new('l',l); q.location=(cx+p[0]*k,p[1]*k,cz+p[2]*k); q.rotation_euler=(-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.collection.objects.link(q)
    luz((-2.6,-3.2,3.2),330,1.7,(1,.94,.84)); luz((3.0,-1.0,.2),190,.9,(.45,.65,1)); luz((1.0,2.2,3.0),330,1.2,(1,.84,.55)); luz((-3.2,.6,-1.0),110,1,(.7,.55,1))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; T=w.node_tree; bg=T.nodes['Background']; tc=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); r=T.nodes.new('ShaderNodeValToRGB'); mr=T.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1
    T.links.new(tc.outputs['Generated'],sx.inputs[0]); T.links.new(sx.outputs[2],mr.inputs[0]); T.links.new(mr.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); el=r.color_ramp.elements; el[0].color=(.16,.12,.10,1); el[1].color=(.95,.98,1,1)
    for p,c in ((.40,(.10,.09,.12,1)),(.54,(.22,.23,.30,1)),(.64,(.75,.75,.74,1)),(.76,(.26,.28,.38,1))): q=el.new(p); q.color=c
    bg.inputs[1].default_value=.95*claro
    sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=AM; cy.use_denoising=True; cy.max_bounces=4; cy.use_adaptive_sampling=True; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('FIOS','4')); sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=PX; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; sc.render.filepath=os.path.join(os.path.abspath(SAIDA),nome+'.png'); bpy.ops.render.render(write_still=True)
