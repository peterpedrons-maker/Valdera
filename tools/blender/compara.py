# antes e depois, no mesmo fundo pintado do jogo e no tamanho em que se vê
from PIL import Image, ImageFilter
import json,sys,numpy as np
R='/home/user/valdera/src/'; a=Image.open(R+'assets/ui/itens.webp').convert('RGBA'); A=json.load(open(R+'atlas.json'))['itens']; c=A['cols']; w=a.width//c; ids=sys.argv[1].split(',')

def peca(k): j=A['map'][k]; return a.crop(((j%c)*w,(j//c)*w,(j%c+1)*w,(j//c+1)*w))
def novo(k,px=512):
  n=Image.open(k+'.png').convert('RGBA'); n=n.resize((470,470),Image.LANCZOS); t=Image.new('RGBA',(512,512),(0,0,0,0)); t.paste(n,(21,21)); n=t; d=np.zeros((512,512,3)); y,x=np.mgrid[0:512,0:512]; rr=np.hypot(x-250,y-225)/350
  g=np.random.default_rng(4); nz=np.asarray(Image.fromarray((g.random((14,14))*255).astype('uint8')).resize((512,512),Image.BICUBIC))/255.; nz2=np.asarray(Image.fromarray((g.random((60,22))*255).astype('uint8')).resize((512,512),Image.BICUBIC).rotate(35))/255.
  v=np.clip(1-rr,0,1)**1.3*(.65+.5*nz+.25*nz2); b=np.array((205,150,92) if 'espada' in k else (92,140,190)); f=Image.fromarray(np.clip(16+v[...,None]*b*.95,0,255).astype('uint8'))
  al=n.split()[3]; som=Image.new('RGBA',(512,512),(0,0,0,0)); s=al.filter(ImageFilter.GaussianBlur(12)).point(lambda v:int(v*.75)); som.putalpha(s); f.paste(som,(12,16),som)
  bor=al.filter(ImageFilter.MaxFilter(9)); pre=Image.new('RGBA',(512,512),(18,10,8,255)); f.paste(pre,(0,0),bor); f.paste(n,(0,0),n); return f.resize((px,px),Image.LANCZOS)

from PIL import ImageDraw,ImageFont
F=lambda t:ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',t)
par=[p.split(':') for p in ids]; o=Image.new('RGB',(130+len(par)*430,2*430+150),(34,27,22)); d=ImageDraw.Draw(o)
def mold(im,x,y,t): q=im.convert('RGB').resize((t,t),Image.LANCZOS); m=max(2,t//90); d.rectangle((x-m-1,y-m-1,x+t+m,y+t+m),fill=(12,8,6)); d.rectangle((x-m,y-m,x+t+m-1,y+t+m-1),fill=(150,112,58)); o.paste(q,(x,y))
for l,y in (('Hoje',210),('Blender',640),('Na mochila',945)):
  im=Image.new('RGB',(300,40),(34,27,22)); dd=ImageDraw.Draw(im); lg=dd.textlength(l,font=F(28 if y<900 else 18)); dd.text((150-lg/2,2),l,font=F(28 if y<900 else 18),fill=(232,206,150))
  if y<900: im=im.rotate(90,expand=True); o.paste(im,(45,y-150))
  else: o.paste(im.crop((85,0,215,40)),(0,y-16))
for i,(a0,b0) in enumerate(par):
  x=130+i*430; v=peca(a0); n=novo(b0,512); mold(v,x,15,400); mold(n,x,445,400); mold(v,x+110,905,64); mold(n,x+226,905,64)
o.save('/tmp/claude-0/s/131695924789/scratchpad/icones-hoje-e-blender.png')
