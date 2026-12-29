# RETOQUE POR CIMA e moldura do ícone. O Blender entrega cor, normal e profundidade; aqui a foto vira pintura:
# quina clara e vão escuro (pela curvatura), tons em degrau como pincelada, sombra fria e luz quente, traço fino onde uma peça passa na frente da outra.
import numpy as np, zlib
from PIL import Image, ImageFilter
from scipy import ndimage as nd
def le(arq):
    import OpenEXR
    P={k.split('.',1)[1]:v.pixels.astype(np.float64) for p in OpenEXR.File(arq,separate_channels=True).parts for k,v in p.channels.items()}
    return np.stack([P['Combined.'+k] for k in 'RGBA'],-1),np.stack([P['Normal.'+k] for k in 'XYZ'],-1),P['Depth.Z']
G=lambda a,s:nd.gaussian_filter(a,s if a.ndim==2 else (s,s,0))
lum=lambda c:c@np.array((.30,.59,.11))
def kuwahara(c,r,q=8,m=None):
    """pincelada: cada ponto pega a média do setor mais calmo em volta dele"""
    h,w,_=c.shape; y,x=np.mgrid[-r:r+1,-r:r+1]; ang=np.arctan2(y,x); d=np.hypot(x,y); num=np.zeros_like(c); den=np.zeros((h,w,1)); L_=lum(c)
    for k in range(q):
        a=(ang-k*2*np.pi/q+np.pi)%(2*np.pi)-np.pi; K=np.exp(-(d/(r*.6))**2)*np.clip(1-np.abs(a)/(np.pi/q*1.7),0,1)*(d<=r+.3); K/=K.sum(); mw=nd.convolve(m,K)+1e-4
        med=np.stack([nd.convolve(c[...,i]*m,K)/mw for i in range(3)],-1); v=np.maximum(0,nd.convolve(L_*L_*m,K)/mw-(nd.convolve(L_*m,K)/mw)**2); p=(1/(1e-3+np.sqrt(v)*3))**6; num+=med*p[...,None]; den+=p[...,None]
    return num/den
def pinta(arq,forca=1.0):
    C,n,z=le(arq); E=2; a=np.clip(C[...,3],0,1); rgb=np.maximum(0,C[...,:3])/np.maximum(a,1e-3)[...,None]; mx=rgb.max(-1); cro=(mx-rgb.min(-1))/np.maximum(mx,1e-3); acesa=np.clip((cro-.45)/.25,0,1)*np.clip((mx-.75)/.5,0,1); rgb=rgb/np.where(mx>1,mx**(.96*np.clip((cro-.30)/.25,0,1)),1)[...,None]; rgb=np.where(rgb<=.0031308,rgb*12.92,1.055*np.clip(rgb,1e-6,None)**(1/2.4)-.055); rgb=np.clip(rgb,0,1.25)
    up=lambda v,o=1:nd.zoom(v,(E,E) if v.ndim==2 else (E,E,1),order=o); acesa=up(acesa); rgb,n,a,z=up(rgb),up(n),np.clip(up(a),0,1),up(np.where(z>1e4,60,z),0); m=(a>.5).astype(float); p=a.shape[0]; u=p/512
    # curvatura pela normal: + quina pra fora, - dobra pra dentro
    N=G(n*m[...,None],1.1*u)/np.maximum(G(m,1.1*u),.05)[...,None]; dx=nd.sobel(N[...,0],1)/8; dy=-nd.sobel(N[...,2],0)/8; cur=(dx+dy)*m; larga=G(n*m[...,None],4.5*u)/np.maximum(G(m,4.5*u),.05)[...,None]; cl=(nd.sobel(larga[...,0],1)-nd.sobel(larga[...,2],0))/8*m
    dentro=nd.binary_erosion(m>.5,iterations=int(3*u)).astype(float); quina=np.clip(cur*13,0,1)*dentro; vao=np.clip(-cur*13,0,1)*dentro; vaol=np.clip(-cl*34,0,1); quil=np.clip(cl*26,0,1)
    # tom em degrau, macio na borda do degrau
    c=kuwahara(rgb,int(round(4*u)),8,m); L_=lum(c); r=np.random.default_rng(zlib.crc32(arq.split('/')[-1].encode()))
    # cerda: ruído esticado na direção em que a superfície corre
    t=np.arctan2(larga[...,2],larga[...,0])+np.pi/2; rz=G(r.standard_normal((p,p)),1.0*u); yy,xx=np.mgrid[0:p,0:p].astype(float); cer=np.zeros((p,p))
    for k in np.linspace(-9*u,9*u,13): cer+=nd.map_coordinates(rz,(yy-np.sin(t)*k,xx+np.cos(t)*k),order=1,mode='reflect')
    cer/=cer.std()+1e-6; L2=np.clip(L_+cer*.022*(.4+L_),0,1.2); passo=7.0; d=L2*passo; f=np.floor(d); g_=d-f; deg=(f+np.clip((g_-.5)*2.6+.5,0,1))/passo; alvo=L2+(deg-L2)*.72
    # contraste de pintura: sombra funda, meio-tom cheio, luz que acende
    alvo=np.clip(alvo,0,1.1); S=alvo*alvo*(3-2*np.clip(alvo,0,1)); alvo=alvo+(S-alvo)*.50
    alvo=alvo*(1-.62*vao)*(1-.36*vaol)+(.40*quina*(.35+alvo)+.10*quil*alvo)
    c=c*(alvo/np.maximum(L_,.02))[...,None]; L3=lum(c)[...,None]
    # cor: sombra puxa pro frio, luz pro quente, e a cor pura fica no meio-tom
    sm=np.clip(1-L3/.36,0,1); lz=np.clip((L3-.55)/.45,0,1); sat=1.10-.34*lz*(1-acesa[...,None])+.02*sm+.12*acesa[...,None]; c=L3+(c-L3)*sat; c=c*(1+sm*np.array((-.10,-.05,.20)))+sm*np.array((.012,.008,.030)); c=c*(1+lz*(1-acesa[...,None])*np.array((.05,.02,-.07)))
    # traço: onde a profundidade salta, linha escura do lado de trás
    zf=np.where(m>.5,z,z[m>.5].max() if m.any() else 0); salto=nd.grey_dilation(zf,size=(3,3))-zf; frente=nd.minimum_filter(zf,size=int(5*u)|1); esc=(zf[m>.5].max()-zf[m>.5].min()+1e-3); atras=np.clip((zf-frente)/(esc*.045)-.35,0,1)*dentro; c=c*(1-.66*G(atras,.8*u))[...,None]
    # brilho seco: ponto de luz de verdade fica nítido por cima da tinta
    esp=np.clip((lum(rgb)-.86)/.25,0,1)*m*(1-.8*acesa); esp=np.clip(G(esp,.7*u)*1.3,0,1); c=c+(np.array((1.0,.985,.93))-c)*(esp*.72)[...,None]
    # peça escura ganha luz pra ler na mochila; a clara fica como está
    c=np.clip(c,0,1); media=(lum(c)*a).sum()/max(1,a.sum()); g=np.clip(1-(.37-media)*1.35,.70,1); return c**g,a
def pronto(arq,t=104,semente='',quente=None,solto=False):
    c,a=pinta(arq); p=a.shape[0]; n=Image.fromarray((np.dstack([c,a])*255).astype('uint8'),'RGBA')
    if solto: return n.resize((t,t),Image.LANCZOS)
    if quente is None: q=(c*a[...,None]).sum((0,1))/max(1,a.sum()); quente=q[2]>q[0]*.92
    g=np.random.default_rng(zlib.crc32(semente.encode())); R=lambda h,w:np.asarray(Image.fromarray((g.random((h,w))*255).astype('uint8')).resize((p*2,p*2),Image.BICUBIC).rotate(35,Image.BICUBIC).crop((p//2,p//2,p//2+p,p//2+p)))/255.
    y,x=np.mgrid[0:p,0:p]/p; r=np.hypot(x-.5,y-.46)/.70; v=np.clip(1-r,0,1)**1.25*(.50+.55*R(12,12)+.50*R(70,15)); v=v+(np.floor(v*7+.5)/7-v)*.55; b=np.array((176,126,80) if quente else (74,116,164))
    f=Image.fromarray(np.clip(11+v[...,None]*b*1.0,0,255).astype('uint8')); A=n.split()[3]
    s=A.filter(ImageFilter.GaussianBlur(p*.020)).point(lambda q:int(q*.88)); f.paste(Image.new('RGB',(p,p),(3,2,4)),(int(p*.024),int(p*.034)),s)
    k=max(3,int(p*.016)|1); f.paste(Image.new('RGB',(p,p),(12,7,8)),(0,0),A.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(p*.0018)))
    f.paste(n,(0,0),n); return f.resize((t,t),Image.LANCZOS).filter(ImageFilter.UnsharpMask(.7,70,1))
