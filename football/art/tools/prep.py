# measures the painted bodies once: where the socks are, and the line from collar to hem that a shirt pattern hangs on -> body/<frame>.npz
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import label, binary_dilation, binary_erosion, binary_closing, gaussian_filter
from swap import load, isblue, hsv, find
os.makedirs('body',exist_ok=True)
FR=['run%d'%i for i in range(8)]+['kick1','kick3','kick4','kick5','joy0','idle','j1','j2']
yy,xx=np.mgrid[:640,:640]
def hs(a): h=hsv(a); return h[...,0]*360/255,h[...,1]/255,h[...,2]/255
def torso(a,c,green=False):                       # c = middle of the collar; gives collar, middle of the hem, half width
    hh,s,v=hs(a); m=((hh>95)&(hh<168)&(s>.3) if green else (hh>28)&(hh<62)&(s>.42))&(v>.3)&~isblue(a); m=binary_erosion(m,iterations=2); lab,n=label(binary_erosion(m,iterations=9)); e=lab==np.bincount(lab.ravel())[1:].argmax()+1
    e=binary_dilation(e,iterations=9)&m; y,x=np.where(e); c=np.array(c,float); q=np.stack([x,y])-c[:,None]; ax=q.mean(1); ax/=np.hypot(*ax)
    for _ in range(3): u=ax@q; h=q[:,u>np.percentile(u,86)]; p=np.array([-ax[1],ax[0]])@h; mid=ax*(ax@h).mean()+np.array([-ax[1],ax[0]])*(p.min()+p.max())/2; L=np.percentile(u,99.5); ax=mid/np.hypot(*mid)
    p=np.abs(np.array([-ax[1],ax[0]])@q); return np.r_[c,c+ax*L,np.percentile(p,90)]
def socks(a,goalie=False):
    hh,s,v=hs(a); blue=isblue(a); white=(s<.17)&(v>.66)&~blue&(yy>330)&~((hh>120)&(hh<205)&(s>.035)); lab,n=label(white); skin=((hh<37)|(hh>345))&(s>.1)&(s<.6)&(v>.55)&~blue&(yy>300); lab2,n2=label(skin); z=np.bincount(lab2.ravel()); z[0]=0; skin=binary_dilation(z[lab2]>70,iterations=7); red=((hh<14)|(hh>344))&(s>.5)&(v>.4)&(yy>300); l3,_=label(red); z3=np.bincount(l3.ravel()); z3[0]=0; red=z3[l3]>200; o=np.zeros_like(white)
    for i in range(1,n+1):
        m=lab==i; A=m.sum()
        if A<160: continue
        k=binary_erosion(m,iterations=5)
        if (m&skin).sum()>12 and k.sum()>45: o|=binary_dilation(k,iterations=7)&m
    return o
def cloths(a,hip,c,goalie=False):                  # shirt, trim and shorts as whole pieces, pale highlights and orange shadows included
    hh,s,v=hs(a); solid=~isblue(a)&(a.max(2)>50); up=yy<hip+46; nb=yy>c[1]-16
    shirt=(((hh>31)&(hh<68)&(s>.22))|((hh>14)&(hh<=31)&(s>.6)))&solid&up&nb; core=binary_erosion(shirt,iterations=2); lab,n=label(shirt); z=np.bincount(lab.ravel()); z[0]=0; ms=np.bincount(lab.ravel(),s.ravel())/np.maximum(z,1); shirt=(z[lab]>(420 if c[1]>230 else 150))&(lab>0)&(ms[lab]>.45)      # a sunlit arm is as yellow as a pale shirt, but never as strong
    shirt|=binary_closing(shirt,iterations=3)&solid&(hh>24)&(hh<80)&up&nb; trim=(hh>95)&(hh<172)&(s>.27)&solid&(yy<hip+20)&nb&~shirt
    short=(hh>=70)&(hh<214)&(s>.03)&(v>.2)&solid&(yy>hip-34)&(yy<hip+118)&~shirt; lab,n=label(short); z=np.bincount(lab.ravel()); z[0]=0; short=(z[lab]>150)&(lab>0); short|=binary_closing(short,iterations=4)&solid&~shirt&~((hh<37)|(hh>345))&(yy>hip-24); return shirt,trim,short&~trim
if __name__=='__main__':
    import leaps; from build import FREE; from keep import P; S=[]
    for f in FR:
        a=load(f); c=FREE[f] if f in FREE else (320+find(a)[0],258+find(a)[1]); m=socks(a) if f not in FREE else leaps.socks(f,~isblue(a)&(a.max(2)>90)&(hs(a)[1]<.3)); r=torso(a,c); hip=P[f]['y'] if f in P else r[3]; A,T,H=cloths(a,hip,c); np.savez('body/'+f,socks=m,rig=r,shirt=A,trim=T,short=H&~m); b=a.copy(); b[A]=[255,220,0]; b[T]=[0,160,40]; b[H&~m]=[0,220,220]; b[m]=[255,0,200]; b=b*(a.mean(2)/200)[...,None].clip(.2,1.1); S.append(Image.fromarray(b.clip(0,255).astype('uint8')).crop((130,200,510,620)).resize((285,315)))
    o=Image.new('RGB',(285*5,315*4)); [o.paste(s,(285*(i%5),315*(i//5))) for i,s in enumerate(S)]; o.save('out/k.png')
