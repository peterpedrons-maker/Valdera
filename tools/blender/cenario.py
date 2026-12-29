# estúdio dos cenários da tela de início e da criação de personagem: terreno, rocha, pedra cortada, árvore, capim, céu e o acabamento pintado.
# A cena vira EXR (cor, profundidade); céu, neblina, luz no ar e pincel entram no fim, em numpy. Uso: cenas.py <nome>
import bpy, math, os, sys, random; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from mathutils import Vector, Matrix
from base import lin
pi=math.pi; W,H=int(os.environ.get('LARG','1920')),int(os.environ.get('ALT','1080')); AM=int(os.environ.get('AM','48'))
# ---------------------------------------------------------------- ruído
def _g(ix,iy,s): h=(ix*374761393+iy*668265263+s*1442695041)&0xffffffff; h=((h^(h>>13))*1274126177)&0xffffffff; return ((h^(h>>16))&0xffff)/65535.
def ruido(x,y,s=0):
    x,y=np.asarray(x,float),np.asarray(y,float); ix,iy=np.floor(x).astype(np.int64),np.floor(y).astype(np.int64); u,v=x-ix,y-iy; u=u*u*u*(u*(u*6-15)+10); v=v*v*v*(v*(v*6-15)+10)
    return (_g(ix,iy,s)*(1-u)+_g(ix+1,iy,s)*u)*(1-v)+(_g(ix,iy+1,s)*(1-u)+_g(ix+1,iy+1,s)*u)*v
def fbm(x,y,o=5,s=0,crista=False):
    t=0; a=.5; n=0
    for i in range(o): r=ruido(np.asarray(x)*2**i+i*17.3,np.asarray(y)*2**i-i*9.1,s+i); t=t+a*((1-np.abs(2*r-1))**2 if crista else r); n+=a; a*=.5
    return t/n
def suave(a,b,x): t=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return t*t*(3-2*t)
# ---------------------------------------------------------------- matéria
def materia(cor,cor2=None,esc=2.,rug=.85,metal=0,relevo=.5,racha=0,topo=None,luz=None,musgo=None,fino=18,altz=None):
    """cor com mancha, vão escuro, topo de outra cor (neve, grama) e musgo. Coordenada do mundo: nada escorrega entre blocos"""
    m=bpy.data.materials.new('m'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']
    def nd(t,**k):
        x=N.new('ShaderNode'+t); [setattr(x,a,v) for a,v in k.items()]; return x
    ge=nd('NewGeometry'); P=ge.outputs['Position']
    def rampa(e,a,b_): r=nd('MapRange',interpolation_type='SMOOTHSTEP'); r.inputs[1].default_value=a; r.inputs[2].default_value=b_; L.new(e,r.inputs[0]); return r.outputs[0]
    def mix(a,c,f):
        x=nd('Mix',data_type='RGBA')
        for e,i in((a,6),(c,7),(f,0)):
            if hasattr(e,'is_linked'): L.new(e,x.inputs[i])
            else: x.inputs[i].default_value=(*e[:3],1) if i else e
        return x.outputs[2]
    def rd(s,d=6): n=nd('TexNoise'); n.inputs['Scale'].default_value=s; n.inputs['Detail'].default_value=d; L.new(P,n.inputs['Vector']); return n.outputs['Fac']
    def ml(a,k): x=nd('Math',operation='MULTIPLY'); L.new(a,x.inputs[0]); (L.new(k,x.inputs[1]) if hasattr(k,'is_linked') else setattr(x.inputs[1],'default_value',k)); return x.outputs[0]
    A=lin(cor)[:3]; B=lin(cor2 or cor)[:3]; x=mix(tuple(v*.62 for v in A),A,rampa(rd(esc),.35,.62)); x=mix(x,B,rampa(rd(esc*.43+.1),.48,.66))
    ao=nd('AmbientOcclusion',samples=6); ao.inputs['Distance'].default_value=.45; x=mix(tuple(v*.22 for v in A),x,rampa(ao.outputs['AO'],.35,.95))
    alt=rd(esc*fino/6,8)
    if racha:
        v=nd('TexVoronoi',feature='DISTANCE_TO_EDGE'); v.inputs['Scale'].default_value=racha; L.new(P,v.inputs['Vector']); f=rampa(v.outputs[0],0,.018); x=mix(x,mix(tuple(q*.30 for q in A),x,f),rampa(rd(.9),.42,.60)); alt=ml(alt,f)
    bv=nd('Bevel',samples=6); bv.inputs[0].default_value=.03; dt=nd('VectorMath',operation='DOT_PRODUCT'); L.new(bv.outputs[0],dt.inputs[0]); L.new(ge.outputs['Normal'],dt.inputs[1]); q=rampa(dt.outputs['Value'],.985,.86); x=mix(x,tuple(min(1,k*1.7+.05) for k in A),ml(q,.55))
    sx=nd('SeparateXYZ'); L.new(ge.outputs['Normal'],sx.inputs[0])
    for cor_t,lo,hi,q in ([(topo,.45,.80,.35)] if topo else [])+([(musgo,.2,.9,.8)] if musgo else []):
        n=nd('Math',operation='ADD'); L.new(sx.outputs[2],n.inputs[0]); r=nd('Math',operation='MULTIPLY_ADD'); L.new(rd(1.7),r.inputs[0]); r.inputs[1].default_value=q; r.inputs[2].default_value=-q*.5; L.new(r.outputs[0],n.inputs[1]); C=lin(cor_t)[:3]; x=mix(x,mix(tuple(v*.7 for v in C),C,rampa(rd(5),.3,.7)),rampa(n.outputs[0],lo,hi))
    L.new(x,b.inputs['Base Color']); b.inputs['Roughness'].default_value=rug; b.inputs['Metallic'].default_value=metal; b.inputs['Specular IOR Level'].default_value=.25
    bp=nd('Bump'); bp.inputs['Strength'].default_value=relevo; bp.inputs['Distance'].default_value=.05; L.new(alt,bp.inputs['Height']); L.new(bv.outputs[0],bp.inputs['Normal']); L.new(bp.outputs[0],b.inputs['Normal'])
    if luz: b.inputs['Emission Color'].default_value=lin(luz[0]); b.inputs['Emission Strength'].default_value=luz[1]
    return m
def folha(cor,cor2,trans=.45):
    m=bpy.data.materials.new('f'); m.use_nodes=True; N=m.node_tree.nodes; L=m.node_tree.links; b=N['Principled BSDF']; at=N.new('ShaderNodeAttribute'); at.attribute_name='tom'; x=N.new('ShaderNodeMix'); x.data_type='RGBA'; x.inputs[6].default_value=lin(cor); x.inputs[7].default_value=lin(cor2); L.new(at.outputs['Fac'],x.inputs[0]); L.new(x.outputs[2],b.inputs['Base Color']); b.inputs['Roughness'].default_value=.7; b.inputs['Specular IOR Level'].default_value=.15
    t=N.new('ShaderNodeBsdfTranslucent'); L.new(x.outputs[2],t.inputs[0]); s=N.new('ShaderNodeMixShader'); s.inputs[0].default_value=trans; L.new(b.outputs[0],s.inputs[1]); L.new(t.outputs[0],s.inputs[2]); L.new(s.outputs[0],N['Material Output'].inputs[0]); return m
def brilho(cor,forca):
    m=bpy.data.materials.new('b'); m.use_nodes=True; N=m.node_tree.nodes; e=N.new('ShaderNodeEmission'); e.inputs[0].default_value=lin(cor); e.inputs[1].default_value=forca; m.node_tree.links.new(e.outputs[0],N['Material Output'].inputs[0]); return m
# ---------------------------------------------------------------- forma
def malha(V,F,m,liso=False,tom=None):
    me=bpy.data.meshes.new('m'); V=np.asarray(V,dtype=np.float32); F=np.asarray(F,dtype=np.int32); k=F.shape[1]
    me.vertices.add(len(V)); me.vertices.foreach_set('co',V.ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index',F.ravel()); me.polygons.add(len(F)); me.polygons.foreach_set('loop_start',np.arange(0,F.size,k)); me.polygons.foreach_set('loop_total',np.full(len(F),k))
    if liso: me.polygons.foreach_set('use_smooth',np.ones(len(F),bool))
    if tom is not None: a=me.attributes.new('tom','FLOAT','POINT'); a.data.foreach_set('value',np.asarray(tom,dtype=np.float32))
    me.update(calc_edges=True); me.materials.append(m); o=bpy.data.objects.new('o',me); bpy.context.scene.collection.objects.link(o); return o
def terreno(x0,x1,y0,y1,nx,ny,alt,m,perto=1.):
    """grade mais fina perto da câmera (perto>1)"""
    u=np.linspace(0,1,nx); v=np.linspace(0,1,ny)**perto; X,Y=np.meshgrid(x0+(x1-x0)*u,y0+(y1-y0)*v); Z=alt(X,Y); i=np.arange(nx*ny).reshape(ny,nx); F=np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4)
    return malha(np.stack([X,Y,Z],-1).reshape(-1,3),F,m,True)
_cubo=[None]
def bloco(c,t,m,gira=0,tomba=(0,0),r=random,gasto=.03,lasca=True,cunha=0):
    """pedra cortada: caixa subdividida, com quina comida e face que não é reta"""
    n=5; g=np.linspace(-1,1,n); V=[];F=[]
    for ax in range(3):
        for s in(-1,1):
            A,B=np.meshgrid(g,g); q=np.zeros((n*n,3)); q[:,ax]=s; q[:,(ax+1)%3]=A.ravel()*s; q[:,(ax+2)%3]=B.ravel(); k=sum(len(v) for v in V); V.append(q); i=np.arange(n*n).reshape(n,n)+k; F.append(np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4))
    V=np.concatenate(V); t=np.array(t,float); P=V*t/2; s=r.random()*99; e=np.sort(np.abs(V),1)[:,1]; P*=1-(gasto*e**6)[:,None]/np.maximum(t/2,.05)*.9
    P+=np.stack([ruido(P[:,1]*2+s,P[:,2]*2+P[:,0],i)-.5 for i in range(3)],1)*gasto*1.6
    if lasca and r.random()<.35: k=np.array([r.choice((-1,1)) for _ in range(3)]); d=(V*k).sum(1); P-=k*(np.clip(d-1.9,0,2)[:,None])*t*.10
    P[:,0]*=1+cunha*V[:,2]
    M=Matrix.Rotation(gira,3,'Z')@Matrix.Rotation(tomba[0],3,'X')@Matrix.Rotation(tomba[1],3,'Y'); P=P@np.array(M).T+np.array(c); return malha(P,np.concatenate(F),m)
def rocha(c,t,m,s=0,fac=1.6,det=40):
    u,v=np.meshgrid(np.linspace(0,2*pi,det,endpoint=False),np.linspace(0,pi,det//2)); D=np.stack([np.cos(u)*np.sin(v),np.sin(u)*np.sin(v),np.cos(v)],-1).reshape(-1,3); r=np.random.RandomState(s); R=np.full(len(D),9.)
    for _ in range(int(16*fac)): n=r.normal(size=3); n/=np.linalg.norm(n); d=D@n; R=np.minimum(R,np.where(d>.05,(r.uniform(.72,1.05))/np.maximum(d,.05),9))
    R=np.minimum(R,1.25)+(fbm(D[:,0]*3+s,D[:,1]*3+D[:,2]*2,4,s)-.5)*.16; P=D*R[:,None]*np.array(t)/2+np.array(c); n,k=det,det//2; i=np.arange(n*k).reshape(k,n); F=np.stack([i[:-1],i[1:],np.roll(i[1:],-1,1),np.roll(i[:-1],-1,1)],-1).reshape(-1,4); return malha(P,F,m)
def lancas(P,alt,larg,m,curva=.35,tom=None,seg=3,vento=(.5,.2),s=0):
    """capim, folha comprida, agulha: P (n,3) pontos de saída, alt (n,) altura"""
    r=np.random.RandomState(s); n=len(P); a=r.uniform(0,2*pi,n); d=np.stack([np.cos(a),np.sin(a),0*a],1); lado=np.stack([-np.sin(a),np.cos(a),0*a],1); q=(r.uniform(.3,1,n)*curva)[:,None]*d+np.array([*vento,0])*curva*.6; V=[]
    for k in range(seg+1): t=k/seg; c=P+np.stack([0*a,0*a,alt*(t-.18*t*t)],1)+q*alt[:,None]*t*t; w=(larg*(1-t)**.7*.5+1e-4)[:,None] if hasattr(larg,'__len__') else larg*(1-t)**.7*.5+1e-4; V+=[c-lado*w,c+lado*w]
    V=np.stack(V,1); i=np.arange(n)[:,None,None]*(2*seg+2); b=np.array([[2*k,2*k+1,2*k+3,2*k+2] for k in range(seg)])[None]; tm=np.repeat((r.uniform(0,1,n) if tom is None else tom)[:,None],2*seg+2,1); tm=tm*np.repeat(np.linspace(.35,1,seg+1),2)[None]
    return malha(V.reshape(-1,3),(i+b).reshape(-1,4),m,False,tm.ravel())
def curva(P,R,m,n=9):
    """tronco, galho, corda, mastro: tubo que segue os pontos"""
    P=np.array(P,float); k=len(P); T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; up=np.where(np.abs(T[:,2:3])>.9,[[1.,0,0]],[[0,0,1.]]); A=np.cross(T,up); A/=np.linalg.norm(A,axis=1)[:,None]; B=np.cross(T,A); a=np.linspace(0,2*pi,n,endpoint=False)
    R=np.broadcast_to(np.asarray(R,float),(k,)); V=P[:,None]+R[:,None,None]*(np.cos(a)[None,:,None]*A[:,None]+np.sin(a)[None,:,None]*B[:,None]); i=np.arange(k*n).reshape(k,n); return malha(V.reshape(-1,3),np.stack([i[:-1],i[1:],np.roll(i[1:],-1,1),np.roll(i[:-1],-1,1)],-1).reshape(-1,4),m,True)
def torno(c,perfil,m,n=40,canelura=0):
    a=np.linspace(0,2*pi,n,endpoint=False); pf=np.array(perfil,float); r=pf[:,0:1]*(1-canelura*(.5+.5*np.cos(a*20))[None]); V=np.stack([c[0]+r*np.cos(a),c[1]+r*np.sin(a),c[2]+np.repeat(pf[:,1:2],n,1)],-1); k=len(pf); i=np.arange(k*n).reshape(k,n); return malha(V.reshape(-1,3),np.stack([i[:-1],np.roll(i[:-1],-1,1),np.roll(i[1:],-1,1),i[1:]],-1).reshape(-1,4),m,True)
def pano(f,nu,nv,m):
    u,v=np.meshgrid(np.linspace(0,1,nu),np.linspace(0,1,nv)); P=np.stack(f(u,v),-1).reshape(-1,3); i=np.arange(nu*nv).reshape(nv,nu); return malha(P,np.stack([i[:-1,:-1],i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,4),m,True)
def lampada(p,en,cor,raio=.15):
    l=bpy.data.lights.new('l','POINT'); l.energy=en; l.color=lin(cor)[:3]; l.shadow_soft_size=raio; o=bpy.data.objects.new('l',l); o.location=p; bpy.context.scene.collection.objects.link(o)
def sol(de,en,cor,ang=1.5):
    l=bpy.data.lights.new('s','SUN'); l.energy=en; l.color=lin(cor)[:3]; l.angle=math.radians(ang); o=bpy.data.objects.new('s',l); o.rotation_euler=Vector(de).to_track_quat('Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
def area(p,alvo,en,cor,t=3):
    l=bpy.data.lights.new('a','AREA'); l.energy=en; l.color=lin(cor)[:3]; l.size=t; o=bpy.data.objects.new('a',l); o.location=p; o.rotation_euler=(Vector(p)-Vector(alvo)).to_track_quat('Z','Y').to_euler(); bpy.context.scene.collection.objects.link(o)
# ---------------------------------------------------------------- foto
CAM=dict(pos=(0,-7.2,1.55),alvo=(0,0,1.28),fov=30) # a mesma nas oito classes: é o que deixa o personagem com o pé no chão
def limpa(): FOGO.clear(); bpy.ops.wm.read_factory_settings(use_empty=True); random.seed(7); np.random.seed(7)
def camera(pos,alvo,fov):
    sc=bpy.context.scene; c=bpy.data.cameras.new('c'); c.sensor_fit='VERTICAL'; c.angle_y=math.radians(fov); c.clip_end=5000; o=bpy.data.objects.new('c',c); o.location=pos; o.rotation_euler=(Vector(pos)-Vector(alvo)).to_track_quat('Z','Y').to_euler(); sc.collection.objects.link(o); sc.camera=o; bpy.context.view_layer.update()
    R=np.array(o.matrix_world.to_3x3()); return dict(pos=np.array(pos,float),R=R,t=math.tan(math.radians(fov)/2))
def raios(cam):
    """direção de cada ponto da foto, pro céu e pra neblina"""
    x,y=np.meshgrid((np.arange(W)+.5)/W*2-1,1-(np.arange(H)+.5)/H*2); d=np.stack([x*cam['t']*W/H,y*cam['t'],-np.ones_like(x)],-1); d/=np.linalg.norm(d,axis=-1,keepdims=True); return d@cam['R'].T
def ponto(cam,p):
    q=cam['R'].T@(np.array(p,float)-cam['pos']); return ((q[0]/-q[2])/(cam['t']*W/H)*.5+.5)*W,(.5-(q[1]/-q[2])/cam['t']*.5)*H
def foto(ambiente,forca=1.):
    """devolve cor linear, cobertura e distância"""
    sc=bpy.context.scene; w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; N=w.node_tree.nodes; L=w.node_tree.links; bg=N['Background']; tc=N.new('ShaderNodeTexCoord'); s=N.new('ShaderNodeSeparateXYZ'); r=N.new('ShaderNodeValToRGB'); L.new(tc.outputs['Generated'],s.inputs[0]); m=N.new('ShaderNodeMapRange'); m.inputs[1].default_value=-.3; L.new(s.outputs[2],m.inputs[0]); L.new(m.outputs[0],r.inputs[0]); L.new(r.outputs[0],bg.inputs[0]); e=r.color_ramp.elements
    e[0].color=lin(ambiente[0]); e[1].color=lin(ambiente[2]); q=e.new(.3); q.color=lin(ambiente[1]); bg.inputs[1].default_value=forca
    c=sc.cycles; sc.render.engine='CYCLES'; c.samples=AM; c.use_denoising=True; c.denoiser='OPENIMAGEDENOISE'; c.max_bounces=5; c.sample_clamp_indirect=6; c.use_adaptive_sampling=True; c.adaptive_threshold=.03; sc.render.resolution_x,sc.render.resolution_y=W,H; sc.render.film_transparent=True; sc.view_settings.view_transform='Raw'; vl=sc.view_layers[0]; vl.use_pass_z=True
    im=sc.render.image_settings; im.media_type='MULTI_LAYER_IMAGE'; im.file_format='OPEN_EXR_MULTILAYER'; im.color_depth='16'; f=os.path.abspath(os.environ.get('TMPDIR','/tmp')+f'/cena-{os.getpid()}.exr'); sc.render.filepath=f; bpy.ops.render.render(write_still=True)
    import OpenEXR; P={k.split('.',1)[1]:np.asarray(v.pixels,dtype=np.float32) for q in OpenEXR.File(f,separate_channels=True).parts for k,v in q.channels.items()}; os.remove(f)
    return np.stack([P['Combined.'+k] for k in 'RGB'],-1),P['Combined.A'],P['Depth.Z']
# ---------------------------------------------------------------- céu, ar e pincel
L3=lambda h:np.array(lin(h)[:3])
def ceu(d,cores,sol=None,nuvem=None,estrela=0,s=3):
    """cores: horizonte, meio, alto · sol: (direção, cor, força) · nuvem: (cor da luz, cor da sombra, quanto, altura)"""
    z=np.clip(d[...,2],-.05,1)[...,None]; a,b,c=map(L3,cores); C=a+(b-a)*suave(0,.20,z)+(c-b)*suave(.14,.62,z)
    sd=None
    if sol: sd=np.array(sol[0],float); sd/=np.linalg.norm(sd); k=np.clip(d@sd,0,1); C=C+L3(sol[1])*sol[2]*(k**14*.35+k**90*.7+k**1400*6)[...,None]
    if estrela:
        r=np.random.RandomState(s); E=np.zeros(d.shape[:2]); n=int(estrela*W*H/2200); E[r.randint(0,H,n),r.randint(0,W,n)]=r.uniform(.2,1,n)**4*3
        from scipy.ndimage import gaussian_filter as g; C=C+(g(E,.7)*3+g(E,2.2)*3)[...,None]*np.array([.8,.9,1])*suave(.02,.3,z)
    if nuvem:
        u=d[...,0]/(np.maximum(d[...,2],.0)+.16); v=d[...,1]/(np.maximum(d[...,2],.0)+.16); q=nuvem[3]; w=fbm(u*q*.6+4,v*q*.6,3,s+9)*1.6; f=lambda dx,dy:fbm(u*q+w+dx,v*q*1.5+w+dy,6,s)
        n=f(0,0); m=suave(.62-nuvem[2]*.30,.80-nuvem[2]*.18,n)*suave(.0,.10,d[...,2]); lado=np.clip((n-f(.10*(sd[0] if sol else .5),.12))*5+.45,0,1); col=L3(nuvem[1])*(1-lado[...,None])+L3(nuvem[0])*lado[...,None]
        if sol: col=col+L3(sol[1])*sol[2]*(np.clip(d@sd,0,1)**7*(1-m*.7)*.8)[...,None]
        C=C*(1-m[...,None]*.93)+col*m[...,None]*.93
    return C
def neblina(C,A,Z,S,cor,dens,alto=None,d=None,cam=None,perto=6):
    """o ar entre a câmera e as coisas: engrossa com a distância, e mais embaixo"""
    z=np.where(A>.02,np.minimum(Z,4000),4000); k=1-np.exp(-np.maximum(z-perto,0)*dens)
    if alto is not None: hz=cam['pos'][2]+d[...,2]*z; k=1-(1-k)*(1-np.clip(alto[1]*(1-np.exp(-np.maximum(z-perto,0)*dens*6)),0,1)*suave(alto[0],alto[0]-abs(alto[2]),hz))
    c=(L3(cor) if isinstance(cor,str) else cor)
    if d is not None: c=c*(1-suave(.02,.30,d[...,2]))[...,None]+(c*.45+S*.55)*suave(.02,.30,d[...,2])[...,None]
    O=C+(1-A[...,None])*0; O=O*(1-k[...,None])+A[...,None]*c*k[...,None]; return O+S*(1-A[...,None])
def feixe(I,centro,forca,cor,lim=.8,comp=.55):
    """raios de luz saindo de onde está claro"""
    from scipy.ndimage import map_coordinates, zoom; f=4; q=np.maximum(I[::f,::f].mean(-1)-lim,0); q=np.minimum(q,2); h,w=q.shape; y,x=np.mgrid[0:h,0:w]; cx,cy=centro[0]/f,centro[1]/f; T=0
    for i in range(48): s=1-comp*i/48; T=T+map_coordinates(q,[cy+(y-cy)*s,cx+(x-cx)*s],order=1,mode='constant')*(1-i/48)
    T=zoom(T/24,f,order=1)[:H,:W]; T=np.pad(T,((0,H-T.shape[0]),(0,W-T.shape[1])),'edge'); return I+T[...,None]*L3(cor)*forca
FOGO=[]
def fogueira(I,Z,cam):
    """labareda pintada: gota que o ruído puxa pra cima, do branco no miolo ao vermelho na ponta"""
    for n,(p,e,cor) in enumerate(FOGO):
        x,y=ponto(cam,p); dist=float(-(cam['R'].T@(np.array(p)-cam['pos']))[2]); u=H/(2*cam['t']*dist); h=e*.95*u; w=e*.34*u; x0,x1,y0,y1=[int(v) for v in(max(0,x-w*2),min(W,x+w*2),max(0,y-h*1.25),min(H,y+h*.12))]
        if x1-x0<3 or y1-y0<3: continue
        X,Y=np.meshgrid((np.arange(x0,x1)-x)/w,(y-np.arange(y0,y1))/h); t=np.clip(Y,0,1.2); X=X+(fbm(X*1.3+n*7,Y*2.6-n*3,4,n+3)-.5)*1.5*t; q=np.sqrt(np.clip(t,0,1))*np.clip(1-t,0,1)**.8*1.75+.02
        lingua=fbm(X*2.6+n*5,Y*1.7-n*2,4,n+11,True); d=1-np.abs(X)/np.maximum(q,.02); m=suave(-.05,.55,d-(lingua*.75)*t*.9)*suave(-.10,.02,Y); k=np.clip(d*1.2*(1-t*.75),0,1)*m
        c=L3('#c8200a')*1.6+(L3(cor)*3.4-L3('#c8200a')*1.6)*suave(.08,.45,k)[...,None]+(L3('#fff2c0')*6-L3(cor)*3.4)*suave(.42,.95,k)[...,None]; v=(m*(Z[y0:y1,x0:x1]>dist-.35))[...,None]; I[y0:y1,x0:x1]=I[y0:y1,x0:x1]*(1-v*.92)+c*v
        for j in range(int(9*e+3)): r=np.random.RandomState(n*50+j); a,b=x+r.normal()*w*1.1,y-h*r.uniform(.5,2.1); z=max(1.,H/900)*r.uniform(.7,1.6); a0,b0=int(a),int(b); (3<a0<W-4 and 3<b0<H-4) and I.__setitem__((slice(int(b0-z),int(b0+z+1)),slice(int(a0-z),int(a0+z+1))),L3('#ffb050')*4)
    return I
def brilha(I,k=.25,lim=1.):
    from scipy.ndimage import gaussian_filter as g; q=np.minimum(np.maximum(I-lim,0),4); return I+sum(g(q,(s*H/1080,s*H/1080,0)) for s in(6,22,60))*k
def tom(I,exp=1.,sat=1.12,contraste=1.08,sombra='#241a3a',luz='#ffe9c8',forca=.10):
    x=np.maximum(I*exp,0); x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); x=np.clip(x,0,1)**(1/2.2); g=x@np.array([.3,.59,.11]); x=g[...,None]+(x-g[...,None])*sat; x=np.clip((x-.5)*contraste+.5,0,1); a,b=[np.array([int(h[i:i+2],16)/255 for i in(1,3,5)]) for h in(sombra,luz)]; q=g[...,None]
    return np.clip(x+(a-.2)*forca*(1-q)**2+(b-.8)*forca*q**2,0,1)
def pincel(I,r=5,forca=.85):
    """Kuwahara de oito setores: junta a cor em manchas com direção, como tinta, sem borrar o contorno"""
    from scipy.ndimage import convolve; r=max(2,round(r*H/1080)); y,x=np.mgrid[-r:r+1,-r:r+1]; a=np.arctan2(y,x); d=np.hypot(x,y); G=np.exp(-(d/r)**2*1.6)*(d<=r+.3); N=0; O=0
    for i in range(8):
        da=np.abs((a-i*pi/4+pi)%(2*pi)-pi); k=G*np.clip(1-da/(pi/4)*.9,0,1); k[r,r]=G[r,r]*.4; k/=k.sum(); m=np.stack([convolve(I[...,c],k,mode='nearest') for c in range(3)],-1); q=np.stack([convolve(I[...,c]**2,k,mode='nearest') for c in range(3)],-1); v=np.maximum(q-m*m,0).sum(-1); w=1/(1e-5+v)**2.2; w=np.minimum(w,1e18); O=O+m*w[...,None]; N=N+w
    P=O/N[...,None]; return I*(1-forca)+P*forca
def acaba(I,nome,r=4,vinheta=.30,forca=.85):
    from scipy.ndimage import gaussian_filter as g; from PIL import Image
    P=pincel(I,r,forca); P=np.clip(P+(P-g(P,(1.6*H/1080,1.6*H/1080,0)))*.8,0,1); y,x=np.mgrid[0:H,0:W]; q=np.hypot((x/W-.5)*1.5,(y/H-.48)*1.7); P=P*(1-vinheta*suave(.45,1.15,q))[...,None]
    t=fbm(x/W*W/70.,y/H*H/9.,2,5)*.5+fbm(x/3.,y/3.,1,8)*.5; P=np.clip(P*(1+(t-.5)*.05)[...,None],0,1); s=os.environ.get('SAIDA','.'); f=f'{s}/{nome}.png'; Image.fromarray((P*255+.5).astype(np.uint8)).save(f); print(nome,W,H,flush=True)
