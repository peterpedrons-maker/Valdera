# fundo pintado, sombra e contorno do ícone (o mesmo clima dos ícones do jogo). fundo quente se a peça é fria, e vice-versa
from PIL import Image, ImageFilter, ImageEnhance
import numpy as np, zlib
def pronto(arq,t=104,semente='',quente=None):
    n=Image.open(arq).convert('RGBA'); p=n.width; a=np.asarray(n).astype(float); al=a[...,3:]/255
    if quente is None: m=(a[...,:3]*al).sum((0,1))/max(1,al.sum()); quente=m[2]>m[0]*.92
    g=np.random.default_rng(zlib.crc32(semente.encode())); R=lambda h,w:np.asarray(Image.fromarray((g.random((h,w))*255).astype('uint8')).resize((p*2,p*2),Image.BICUBIC).rotate(35,Image.BICUBIC).crop((p//2,p//2,p//2+p,p//2+p)))/255.
    y,x=np.mgrid[0:p,0:p]/p; r=np.hypot(x-.5,y-.46)/.70; v=np.clip(1-r,0,1)**1.25*(.62+.45*R(12,12)+.30*R(56,17)); b=np.array((196,142,88) if quente else (84,132,186))
    f=Image.fromarray(np.clip(13+v[...,None]*b*.92,0,255).astype('uint8')); A=n.split()[3]
    s=A.filter(ImageFilter.GaussianBlur(p*.022)).point(lambda q:int(q*.8)); f.paste(Image.new('RGB',(p,p),(4,3,4)),(int(p*.022),int(p*.03)),s)
    k=max(3,int(p*.018)|1); f.paste(Image.new('RGB',(p,p),(16,9,8)),(0,0),A.filter(ImageFilter.MaxFilter(k)).filter(ImageFilter.GaussianBlur(p*.002)))
    f.paste(n,(0,0),n); f=f.resize((t,t),Image.LANCZOS); f=ImageEnhance.Contrast(ImageEnhance.Color(f).enhance(1.08)).enhance(1.06); return f.filter(ImageFilter.UnsharpMask(.8,55,1))
