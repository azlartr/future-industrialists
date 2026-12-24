# the goalkeepers' running and kicking frames: the painted boy's body in keeper's clothes (long sleeves, gloves, black shorts), with the keeper's own painted head
import sys, math, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation, label
import build as B, pose as Q; from pose2 import M
from swap import load, isblue, hsv
yy,xx=np.mgrid[:640,:640]; P=dict([(f'run{i}',Q.RUN[i]) for i in range(8)]+[(f'kick{i}',Q.KICK[i]) for i in range(6)]+[('idle',M['idle']),('j1',dict(y=345,at=[(210,103),(376,106)])),('j2',dict(y=332,at=[(222,78),(374,88)]))])
def hands(p):
    if 'at' in p: return p['at']
    hip=(300,p['y']); sh=Q.pt(hip,180-p.get('lean',10),112); r=[]
    for far,a in((True,p['armF']),(False,p['armN'])):
        o=(sh[0]+(5 if far else -5),sh[1]+4); el=Q.pt(o,a[0],58); r.append(Q.pt(el,a[0]+a[1],58))
    return r
def dress(frame,skin=None):
    k=dict(sx=1,sy=1,shoe=(62,60,66)); o,c=B.body(frame,k); h=hsv(o); hh,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255; lum=o.mean(2); solid=~isblue(o)
    def put(m,col,ref,g=1.0):
        nonlocal o
        w=gaussian_filter(m.astype(np.float32),.7)[...,None]; o=o*(1-w)+np.clip(np.array(col)*((lum/ref)[...,None]**g),0,255)*w
    G=(66,150,78); top=yy<(P[frame]['y']+42); shirt=(((hh>29)&(hh<66)&(s>.4))|((hh>15)&(hh<=29)&(s>.6)))&(v>.3)&solid&top; trim=(hh>95)&(hh<170)&(s>.3)&(yy<430)&solid; short=(hh>=75)&(hh<212)&(s>.045)&(v>.2)&solid&(yy>P[frame]['y']-30)&(yy<P[frame]['y']+115)&~shirt
    pink=((hh<37)|(hh>345))&(s>.085)&(s<.68)&(v>.5)&((yy>c[1]-4)|(frame in B.FREE))&solid&~((hh>31)&(s>.5)); lab,n=label(pink); arm=np.zeros_like(pink); leg=np.zeros_like(pink)
    ha=hands(P[frame]); d=np.min([np.hypot(xx-x,yy-y) for x,y in ha],0)
    for i in range(1,n+1):
        m=lab==i
        if m.sum()<60: continue
        (arm if d[m].min()<16 else leg)[m]=True
    glove=arm&(d<27)
    put(shirt,G,150); put(trim,(48,112,60),80); put(arm&~glove,G,205); put(short,(58,56,62),128,.9); put(glove,(250,247,238),205,.5)
    if skin: put(leg,skin,220,1.35)
    return o,c
def build(who):
    k=B.KID[who]; H=B.head(k)
    for i,n in enumerate(('run0','run2','run4','run6','kick1','kick3','kick5')): o,c=dress(n,k.get('skin')); B.compose(o,c,k,H,0,0).save(f'out/{who}_{n}.png')
if __name__=='__main__':
    for w in sys.argv[1:]: build(w); print(w,'done')
