# base dos ícones feitos no Blender: materiais, formas, luz e foto. A peça é modelada SÓ pro ícone, com detalhe que o jogo em 3D não aguentaria
import bpy, bmesh, sys, math, time, os
from mathutils import Vector
sin,cos,pi=math.sin,math.cos,math.pi
def lin(h): return tuple(((int(h[i:i+2],16)/255)**2.2) for i in (1,3,5))+(1,)
def novo(): bpy.ops.wm.read_factory_settings(use_empty=True)
def mat(cor,metal=0,rug=.5,gasto=.5,grao=30,relevo=.2,estica=(1,1,1),escuro=.12,brilho=None,coat=0,martelo=0,tipo=None):
    """matéria com uso: mancha grande, risco, sujeira no vão e quina lascada. É o que separa metal, couro e madeira de massinha"""
    m=bpy.data.materials.new('m'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; tipo=tipo or ('metal' if metal>.5 else 'liso' if (brilho or coat>=.8) else 'madeira' if estica[2]<.2 or estica[1]<.2 else 'pano')
    def nd(t,**k):
        x=N.new('ShaderNode'+t)
        for a,v in k.items(): setattr(x,a,v)
        return x
    def rampa(ent,*P):
        r=nd('ValToRGB'); e=r.color_ramp.elements; e[0].position,e[0].color=P[0][0],(*P[0][1],1); e[1].position,e[1].color=P[-1][0],(*P[-1][1],1)
        for a,c in P[1:-1]: q=e.new(a); q.color=(*c,1)
        L.new(ent,r.inputs[0]); return r.outputs[0]
    g=lambda v:(v,v,v)
    def mix(a,bb,f,modo='MIX'):
        x=nd('Mix',data_type='RGBA',blend_type=modo)
        for e,i in ((a,6),(bb,7),(f,0)):
            if hasattr(e,'links') or hasattr(e,'is_linked'): L.new(e,x.inputs[i])
            else: x.inputs[i].default_value=(*e[:3],1) if i else e
        return x.outputs[2]
    def conta(op,a,bb):
        x=nd('Math',operation=op)
        for e,i in ((a,0),(bb,1)):
            if hasattr(e,'is_linked'): L.new(e,x.inputs[i])
            else: x.inputs[i].default_value=e
        return x.outputs[0]
    tc=nd('TexCoord').outputs['Object']
    def ruido(esc,det=6,est=(1,1,1),gira=(0,0,0),dist=0):
        mp=nd('Mapping'); mp.inputs['Scale'].default_value=est; mp.inputs['Rotation'].default_value=gira; L.new(tc,mp.inputs[0]); n=nd('TexNoise'); n.inputs['Scale'].default_value=esc; n.inputs['Detail'].default_value=det; n.inputs['Distortion'].default_value=dist; L.new(mp.outputs[0],n.inputs['Vector']); return n.outputs[0]
    base=lin(cor)[:3]; lum=sum(base)/3; frio=tuple(v*k for v,k in zip(base,(.42,.40,.52))); quente=tuple(min(1,v*k+.02) for v,k in zip(base,(1.42,1.36,1.24)))
    fino=ruido(grao,8,estica); mancha=ruido(4.2,7,dist=.8); x=rampa(mancha,(.34,frio if tipo!='liso' else tuple(v*.8 for v in base)),(.50,base),(.68,quente))
    ao=nd('AmbientOcclusion',samples=8); ao.inputs['Distance'].default_value=.20
    altura=fino; riscos=None
    if tipo=='metal':
        # riscos cruzados, poucos e visíveis, e mancha de oxidação mais áspera
        r1=rampa(ruido(7,2,(1,1,.05),(0,.7,0)),(.615,g(0)),(.635,g(1))); r2=rampa(ruido(6,2,(1,1,.05),(0,-.45,.3)),(.63,g(0)),(.65,g(1))); riscos=conta('MAXIMUM',r1,r2); x=mix(x,tuple(min(1,v*1.8+.10) for v in base),conta('MULTIPLY',riscos,.55))
        ox=rampa(ruido(6.5,8,dist=1.5),(.52,g(0)),(.64,g(1))); x=mix(x,tuple(v*k for v,k in zip(base,(.34,.27,.24))),conta('MULTIPLY',ox,.62)); rg=conta('ADD',conta('ADD',max(.06,rug-.10),conta('MULTIPLY',fino,.16)),conta('MULTIPLY',ox,.30))
    elif tipo=='madeira':
        veio=ruido(9,5,estica if min(estica)<.5 else (1,1,.1),dist=1.2); x=mix(x,tuple(v*.30 for v in base),rampa(veio,(.40,g(.85)),(.54,g(0)))); x=mix(x,tuple(min(1,v*1.7+.03) for v in base),rampa(veio,(.60,g(0)),(.70,g(.6)))); altura=veio; rg=conta('ADD',rug-.08,conta('MULTIPLY',fino,.25))
    elif tipo=='pano':
        # pano e couro: prega larga pintada, puído claro e poeira; sem craquelado
        prega=ruido(5.5,4,(1,1,.45),dist=1.4); x=mix(x,tuple(v*.46 for v in base),rampa(prega,(.36,g(.62)),(.50,g(0)))); puido=rampa(ruido(9,7,dist=.8),(.57,g(0)),(.68,g(1))); x=mix(x,tuple(min(1,v*1.55+.035) for v in base),conta('MULTIPLY',puido,.50)); altura=conta('ADD',conta('MULTIPLY',prega,1.6),conta('MULTIPLY',ruido(24,4),.35)); rg=conta('ADD',rug,conta('MULTIPLY',fino,.12))
    elif tipo=='pedra':
        vo=nd('TexVoronoi',feature='DISTANCE_TO_EDGE'); vo.inputs['Scale'].default_value=3.2; mp=nd('Mapping'); L.new(tc,mp.inputs[0]); L.new(mp.outputs[0],vo.inputs['Vector']); racha=conta('MULTIPLY',rampa(vo.outputs[0],(.0,g(1)),(.035,g(0))),rampa(ruido(3,3),(.48,g(0)),(.56,g(1)))); x=mix(x,tuple(v*.28 for v in base),racha); lasca=ruido(8,6); x=mix(x,tuple(min(1,v*1.5+.04) for v in base),rampa(lasca,(.56,g(0)),(.66,g(.7)))); altura=conta('SUBTRACT',lasca,conta('MULTIPLY',racha,.8)); rg=conta('ADD',rug-.05,conta('MULTIPLY',fino,.12))
    else: rg=conta('ADD',max(.04,rug-.04),conta('MULTIPLY',fino,.08))
    # sujeira marrom no vão
    suj=rampa(ao.outputs['AO'],(.30,g(1)),(.86,g(0))); x=mix(x,tuple(v*max(.10,escuro)*k for v,k in zip(base,(1.0,.72,.62))),conta('MULTIPLY',suj,.92 if tipo!='liso' else .5))
    # quina viva: a normal arredondada menos a crua, comida pelo ruído (lasca), clara
    bv=nd('Bevel',samples=8); bv.inputs[0].default_value=.017; ge=nd('NewGeometry'); dt=nd('VectorMath',operation='DOT_PRODUCT'); L.new(bv.outputs[0],dt.inputs[0]); L.new(ge.outputs['Normal'],dt.inputs[1])
    q=rampa(dt.outputs['Value'],(.90,g(1)),(.992,g(0))); q=conta('MULTIPLY',q,rampa(ruido(13,6),(.36,g(.15)),(.50,g(1)))); x=mix(x,tuple(min(1,v*(2.3 if metal else 1.9)+(.16 if metal else .07)) for v in base),conta('MULTIPLY',q,min(1,gasto*1.25)))
    L.new(x,b.inputs['Base Color']); b.inputs['Metallic'].default_value=metal*.94; L.new(rg,b.inputs['Roughness']); b.inputs['Specular IOR Level'].default_value=.3 if tipo!='pano' else .16; b.inputs['Coat Weight'].default_value=coat
    fina=nd('Bevel',samples=4); fina.inputs[0].default_value=.006
    bp=nd('Bump'); bp.inputs['Strength'].default_value=relevo if tipo=='liso' else .38 if tipo=='pano' else min(1,relevo*1.5+.12); bp.inputs['Distance'].default_value=.014; L.new(altura,bp.inputs['Height']); L.new(fina.outputs[0],bp.inputs['Normal']); fim=bp
    if riscos: b3=nd('Bump',invert=True); b3.inputs['Strength'].default_value=.55; b3.inputs['Distance'].default_value=.010; L.new(riscos,b3.inputs['Height']); L.new(fim.outputs[0],b3.inputs['Normal']); fim=b3
    if metal>.5: # batida de martelo: planos largos, que quebram o reflexo liso
        v=nd('TexVoronoi',feature='SMOOTH_F1'); v.inputs['Scale'].default_value=6.5; v.inputs['Smoothness'].default_value=.55; L.new(tc,v.inputs['Vector']); b2=nd('Bump'); b2.inputs['Strength'].default_value=max(.12,martelo*.9); b2.inputs['Distance'].default_value=.03; L.new(v.outputs[0],b2.inputs['Height']); L.new(fim.outputs[0],b2.inputs['Normal']); fim=b2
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
    luz((-2.4,-2.9,3.4),430,.75,(1,.93,.80)); luz((3.0,-.4,-.2),170,.7,(.42,.62,1)); luz((1.2,2.2,3.0),420,.9,(1,.84,.55)); luz((-3.2,.8,-1.2),90,.8,(.65,.5,1))
    w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; T=w.node_tree; bg=T.nodes['Background']; tc=T.nodes.new('ShaderNodeTexCoord'); sx=T.nodes.new('ShaderNodeSeparateXYZ'); r=T.nodes.new('ShaderNodeValToRGB'); mr=T.nodes.new('ShaderNodeMapRange'); mr.inputs[1].default_value=-1
    T.links.new(tc.outputs['Generated'],sx.inputs[0]); T.links.new(sx.outputs[2],mr.inputs[0]); T.links.new(mr.outputs[0],r.inputs[0]); T.links.new(r.outputs[0],bg.inputs[0]); el=r.color_ramp.elements; el[0].color=(.16,.12,.10,1); el[1].color=(.95,.98,1,1)
    for p,c in ((.40,(.10,.09,.12,1)),(.54,(.22,.23,.30,1)),(.64,(.75,.75,.74,1)),(.76,(.26,.28,.38,1))): q=el.new(p); q.color=c
    bg.inputs[1].default_value=.50*claro
    sc.render.engine='CYCLES'; cy=sc.cycles; cy.samples=AM; cy.use_denoising=True; cy.max_bounces=4; cy.use_adaptive_sampling=True; sc.render.threads_mode='FIXED'; sc.render.threads=int(os.environ.get('FIOS','4')); sc.render.film_transparent=True; sc.render.resolution_x=sc.render.resolution_y=PX; sc.view_settings.view_transform='Standard'; sc.render.image_settings.file_format='PNG'; sc.render.image_settings.color_mode='RGBA'; arq=os.path.join(os.path.abspath(SAIDA),nome); vl=bpy.context.view_layer; vl.use_pass_normal=True; vl.use_pass_z=True; vl.use_pass_combined=True
    try: sc.render.image_settings.media_type='MULTI_LAYER_IMAGE'
    except Exception: pass
    sc.render.image_settings.file_format='OPEN_EXR_MULTILAYER'; sc.render.image_settings.color_depth='16'; sc.render.image_settings.exr_codec='ZIP'; sc.render.filepath=arq+'.exr'; bpy.ops.render.render(write_still=True)
