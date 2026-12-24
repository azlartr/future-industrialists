# lifts one head with its collar off a painted sheet of five and lays it into a 640 frame, ready for build.compose: heads.py (prints and shows a sheet)
import sys, os, numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import label, binary_dilation, binary_opening, binary_closing, gaussian_filter
from swap import isblue, hsv, BL
from kids import KID
Z=1.12; cache={}
def lift(n):
    if n in cache: return cache[n]
    k=KID[n]; s=Image.open(f"out/h_{k['sheet']}.png").convert('RGB'); W=s.width/5; i=k['at']; x0=int(W*i)-24; pad=Image.new('RGB',(304,288),tuple(int(v) for v in np.median(np.asarray(s)[:12].reshape(-1,3),0))); pad.paste(s,(-x0,0)); g=Image.new('L',(304,288),0); g.paste(255,(24,0,280,288)); bg=np.median(np.asarray(s)[:12].reshape(-1,3),0)
    a=np.asarray(pad.resize((round(304/Z),round(288/Z)),Image.LANCZOS)).astype(np.float32); ink=~isblue(a); lab,m=label(ink); cx=int((24+138)/Z); keep=np.zeros_like(ink); c0=np.bincount(lab[int(120/Z):int(230/Z),cx-20:cx+20].ravel(),minlength=m+1); c0[0]=0; keep=lab==c0.argmax()   # only this child, not a neighbour's braid
    h=hsv(a); hh,sa,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255; yy,xx=np.mgrid[:a.shape[0],:a.shape[1]]
    G=(hh>95)&(hh<176)&(sa>.28)&(v>.18)&(yy>168/Z)&(yy<228/Z)&(xx>cx-44)&(xx<cx+40)&keep; lab,m=label(binary_closing(G,iterations=2)); G=lab==np.bincount(lab.ravel())[1:].argmax()+1; xs=np.where(G.any(0))[0]; xs=xs[(G[:,xs].sum(0)>2)]; l,r=xs.min(),xs.max(); bot=np.array([np.where(G[:,x])[0].max() for x in range(l,r+1)]).astype(float); bot=gaussian_filter(bot,1.2)+2.6; low=bot.max()
    Y=(hh>28)&(hh<58)&(sa>.48)&(v>.35)&(yy>176/Z)&keep&~G; lab,m=label(Y); z=np.bincount(lab.ravel()); z[0]=0; Y=z[lab]>180; lim=np.interp(xx[0],np.r_[0,l-3,np.arange(l,r+1),r+3,999],np.r_[bot[0]-5,bot[0]-5,bot,bot[-1]-5,bot[-1]-5])
    top=yy<lim[None,:]; hair=keep&~top&~binary_dilation(Y,iterations=5)&((xx<l-4)|(v>.0)&(xx<l-4)); M=keep&(top|hair); lab,m=label(M); M=lab==np.bincount(lab.ravel())[1:].argmax()+1
    if k.get('cut'): c=Image.new('L',(M.shape[1],M.shape[0]),0); ImageDraw.Draw(c).polygon([((x+24)/Z,y/Z) for x,y in k['cut']],fill=255); M&=np.asarray(c)<128
    if k.get('wisps'): O=binary_opening(M,np.ones((4,4))); M&=binary_dilation(O,iterations=2); lab,m=label(M); M=lab==np.bincount(lab.ravel())[1:].argmax()+1
    face=keep&(yy<lim[None,:]-14)&((hh<38)|(hh>348))&(sa>.1)&(sa<.72)&(v>.22)&(xx>cx-22); p=a[face]; L=p.mean(1); tone=np.median(p[(L>np.percentile(L,52))&(L<np.percentile(L,90))],0)
    if k.get('tint'): q=np.array(k['tint'],np.float32); w=((hh<62)|(hh>340))&keep&(yy<lim[None,:]-4)&(v>k.get('tintv',0)); w=gaussian_filter(w.astype(np.float32),.7)[...,None]; a=(a*(1-w)+a*q*w).clip(0,255); tone=np.array(k.get('tone',tone))*q   # skin that came out too yellow
    if k.get('wrap'):   # the scarf goes round the neck too
        c=Image.new('L',(a.shape[1],a.shape[0]),0); ImageDraw.Draw(c).polygon([((x+24)/Z,y/Z) for x,y in k['wrap']],fill=255); L=a.mean(2); w=gaussian_filter(((np.asarray(c)>128)&(L>88)&~G).astype(np.float32),.6)[...,None]; a=a*(1-w)+np.clip(np.array([246,238,216])*np.clip(L/np.median(L[w[...,0]>.9]),.6,1.05)[...,None]*.9,0,255)*w
    A=np.empty((640,640,3),np.float32); A[:]=BL; Q=np.zeros((640,640),bool); ox,oy=320-(l+r)//2,266-int(round(low-10)); hgt,w=a.shape[:2]; A[oy:oy+hgt,ox:ox+w]=np.where(keep[...,None],a,np.array(BL)); Q[oy:oy+hgt,ox:ox+w]=M; cache[n]=(A,Q,(320,266),tuple(float(t) for t in tone)); return cache[n]
head=lambda n:lift(n)[:3]
def skin(n): return KID[n].get('skin') or lift(n)[3]
if __name__=='__main__':
    N=sys.argv[1:]; o=Image.new('RGB',(280*5,300*((len(N)+4)//5)),(120,170,90))
    for j,n in enumerate(N):
        A,Q,c,t=lift(n); im=Image.fromarray(A.astype('uint8')); o.paste(im.crop((180,30,460,330)),(280*(j%5),300*(j//5)),Image.fromarray((Q*255).astype('uint8')).crop((180,30,460,330))); print(n,[round(v) for v in t])
        o.paste(tuple(int(v) for v in t),(280*(j%5)+5,300*(j//5)+5,280*(j%5)+45,300*(j//5)+45))
    o.save('out/k.png')
