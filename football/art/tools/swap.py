# Puts another painted child's head on the boy's painted body, frame by frame: swap.py girl|jad
# The bodies wear the same clothes, so the join is the green collar. Writes out/<who>_<frame>.png on the same blue ground.
import sys, numpy as np, math
from PIL import Image, ImageDraw, ImageFilter
from scipy.signal import fftconvolve
from scipy.ndimage import gaussian_filter, binary_dilation, label
BL=(6,102,255); load=lambda n:np.asarray(Image.open(f'out/{n}.png').convert('RGB')).astype(np.float32)
def isblue(a): return (a[...,2]-np.maximum(a[...,0],a[...,1]))>60
def hsv(a): return np.asarray(Image.fromarray(a.round().clip(0,255).astype('uint8')).convert('HSV')).astype(np.float32)
R0=load('run0'); FACE=(300,165,372,246)                         # the boy's face in run0, used to find him in the other frames
COL=dict(boy=(320,258),girl=(320,266),jad=(312,264))            # middle of the collar in run0, r_girl, r_jad
def find(a):
    x0,y0,x1,y1=FACE; t=R0[y0:y1,x0:x1].mean(2); t=t-t.mean(); g=a.mean(2)[60:330,200:460]; n=t.size
    c=fftconvolve(g,t[::-1,::-1],'valid'); k=np.ones_like(t); m=fftconvolve(g,k,'valid')/n; v=fftconvolve(g*g,k,'valid')/n-m*m; s=c/np.sqrt(np.maximum(v,1)*n*(t*t).sum()); i=np.unravel_index(s.argmax(),s.shape); return i[1]+200-x0,i[0]+60-y0,s.max()
def head(who):
    a=load('r_'+who); cx,cy=COL[who]; yy,xx=np.mgrid[:640,:640]; solid=~isblue(a)
    lim=np.interp(xx[0],[0,cx-34,cx-25,cx-8,cx+4,cx+16,cx+24,cx+30,640],[330,330,cy-7,cy+7,cy+10,cy+5,cy-4,cy-2,cy-2])   # just under the collar
    m=(yy<lim[None,:])&solid
    if who=='girl': m&=~((xx>286)&(xx<cx-24)&(yy>cy-7))
    lab,n=label(m); big=np.bincount(lab.ravel())[1:].argmax()+1; m=lab==big; return a,m,(cx,cy)
def tail(a,m,ph,amp):                                            # the ponytail swings: columns behind the band slide up and down
    if amp==0: return a,m
    b=a.copy(); q=m.copy(); X0=232
    for x in range(40,X0):
        u=(X0-x)/170; dy=amp*u*math.sin(ph-u*2.2); k=int(math.floor(dy)); f=dy-k; col=a[:,x]; s=np.roll(col,k,0)*(1-f)+np.roll(col,k+1,0)*f; mm=np.roll(m[:,x].astype(float),k)*(1-f)+np.roll(m[:,x].astype(float),k+1)*f; b[:,x]=s; q[:,x]=mm>.5
    return b,q
def make(who,name,H,ph=0,amp=0,rot=0):
    a=load(name); dx,dy,sc=find(a); bx,by=COL['boy'][0]+dx,COL['boy'][1]+dy; yy,xx=np.mgrid[:640,:640]
    cut=np.interp(xx[0],[0,bx-40,bx-27,bx-20,bx,bx+14,bx+20,bx+44,640],[by-14,by-10,by-10,by-6,by,by-2,by+1,by+1,by-8]); o=a.copy(); o[yy<cut[None,:]]=BL
    if who=='jad':                                               # his skin: same shading, darker pigment
        h=hsv(o); hh,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255; pink=(hh<37)|(hh>345); red=((hh<13)|(hh>345))&(s>.6)&(v>.45)&(yy>300); lab,n=label(red); sz=np.bincount(lab.ravel()); sz[0]=0; shoe=binary_dilation(sz[lab]>260,iterations=9)
        sk=pink&(s>.085)&(s<.68)&(v>.5)&(yy>by-4)&~shoe&~((hh>31)&(s>.5)); lab,n=label(sk); sz=np.bincount(lab.ravel()); sz[0]=0; w=gaussian_filter((sz[lab]>60).astype(np.float32),.8)[...,None]; lum=(o.mean(2)/220)[...,None]; tone=np.clip(np.array([128,79,55])*lum**1.35,0,255); o=o*(1-w)+tone*w
    ha,hm,(cx,cy)=H; ha,hm=tail(ha,hm,ph,amp); L=Image.fromarray(ha.round().clip(0,255).astype('uint8')); M=Image.fromarray((hm*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)); mv=(1,0,cx-bx,0,1,cy-by)
    L=L.rotate(rot,Image.BICUBIC,center=(cx,cy),fillcolor=BL).transform((640,640),Image.AFFINE,mv,Image.BICUBIC,fillcolor=BL); M=M.rotate(rot,Image.BICUBIC,center=(cx,cy)).transform((640,640),Image.AFFINE,mv,Image.BICUBIC)
    r=Image.composite(L,Image.fromarray(o.round().clip(0,255).astype('uint8')),M); r.save(f'out/{who}_{name}.png'); return sc
if __name__=='__main__':
    who=sys.argv[1]; H=head(who); g=who=='girl'
    for i in range(8): s=make(who,f'run{i}',H,ph=i/4*math.pi*2+.6,amp=13 if g else 0); print(f'run{i} {s:.2f}',end=' ')
    for i,k in enumerate(('kick1','kick3','kick4','kick5','joy0')): s=make(who,k,H,ph=1.2*i,amp=11 if g else 0,rot=(0,3,3,0,0)[i]); print(k,f'{s:.2f}',end=' ')
