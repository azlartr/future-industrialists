# builds every running, kicking, falling frame of a child from the painted bodies and that child's own painted head: build.py NAME...
# each child has a build (sx wide, sy tall), a skin and shoes of their own; the join is the green collar
import sys, math, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter, binary_dilation, label
from swap import load, isblue, hsv, find, tail, BL, COL
# ref picture, collar middle in it, sx, sy, skin tone (None = as painted), shoe colour (None = red), head size
KID=dict(boy=dict(ref='run0',col=(320,258),sx=1,sy=1),
 jad2=dict(ref='r_jad2',col=(320,272),lim=[(0,262.5),(291,262.5),(294,262),(299,271),(308,277),(320,281),(331,283),(335,278),(337,268),(352,267.5),(364,262),(640,262)],sx=.95,sy=1.1,skin=(184,132,106),shoe=(66,62,66)),
 girl2=dict(ref='r_girl2',col=(320,272),lim=[(0,262),(292,262),(294,261),(299,270),(308,277),(320,281),(331,283),(336.5,277),(338,268),(355,266.5),(640,264)],sx=.95,sy=.95,shoe=(236,232,222),tail2=(258,75,11)),
 girl=dict(ref='r_girl',col=(320,266),sx=.96,sy=.94,shoe=(236,232,222),tail=1),
 jad=dict(ref='r_jad',col=(312,264),sx=.97,sy=1.09,skin=(128,79,55),shoe=(66,62,66)),
 big=dict(ref='r_big',col=(322,266),lim=[(0,250),(270,250),(288,256),(300,266),(320,276),(336,277.5),(352,275.5),(372,268.5),(386,257),(393,245),(640,240)],sx=1.26,sy=.97,skin=(246,206,162),shoe=(150,92,46)),
 bob=dict(ref='r_bob',col=(320,272),lim=[(0,269),(301,269),(304,273),(311,279),(322,282),(331,284),(335.5,279),(338,269),(640,269)],sx=.86,sy=.84,shoe=(150,72,160)),
 puffs=dict(ref='r_puffs',col=(318,270),lim=[(0,250),(298,250),(301,261),(308,269),(318,276),(328,281),(334,279.5),(338,272),(339,267.5),(352,267),(370,262),(640,262)],sx=1.03,sy=1,skin=(150,96,70)),
 keeper=dict(ref='r_keeper',col=(316,266),lim=[(0,262),(289,262),(292,259),(300,267),(312,273),(325,277),(334,276),(338,268),(340,256),(640,256)],sx=1,sy=1),
 spike=dict(ref='r_spike',col=(320,262),sx=.88,sy=1.14,skin=(196,138,98),shoe=(226,120,40)))
yy,xx=np.mgrid[:640,:640]; GX,GY=300,583
im8=lambda a:Image.fromarray(a.round().clip(0,255).astype('uint8'))
def head(k):
    a=load(k['ref']); cx,cy=k['col']
    if k.get('lim'): lim=np.interp(xx[0],*zip(*k['lim']))            # a chin that hides the collar: cut along the chin itself
    else: lim=np.interp(xx[0],[0]+[cx+v for v in(-34,-25,-8,4,16,24,30)]+[640],[330 if k.get('tail') else cy-10]*2+[cy-7,cy+7,cy+10,cy+5,cy-4,cy-2,cy-2])
    m=(yy<lim[None,:])&~isblue(a)
    if k.get('tail'): m&=~((xx>286)&(xx<cx-24)&(yy>cy-7))
    lab,n=label(m); return a,lab==np.bincount(lab.ravel())[1:].argmax()+1,(cx,cy)
def swing(a,m,ph,X0,ln,amp):                                     # the short ponytail bounces with the steps
    b=a.copy(); q=m.copy()
    for x in range(120,X0):
        u=(X0-x)/ln; dy=amp*u*math.sin(ph-u*1.6); i=int(math.floor(dy)); f=dy-i; mf=m[:,x].astype(float); b[:,x]=np.roll(a[:,x],i,0)*(1-f)+np.roll(a[:,x],i+1,0)*f; q[:,x]=(np.roll(mf,i)*(1-f)+np.roll(mf,i+1)*f)>.5
    return b,q
FREE=dict(j1=(303,214),j2=(303,214))        # leaps: the head is gone already, the arms are above the collar
def body(frame,k):
    a=load(frame); o=a.copy(); free=frame in FREE
    if free: bx,by=FREE[frame]
    else: dx,dy,sc=find(a); bx,by=COL['boy'][0]+dx,COL['boy'][1]+dy
    cut=np.interp(xx[0],[0,bx-40,bx-27,bx-20,bx,bx+14,bx+20,bx+44,640],[by-14,by-10,by-10,by-6,by,by-2,by+1,by+1,by-8]); o[(yy<cut[None,:])&(not free)]=BL
    h=hsv(o); hh,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255; red=((hh<14)|(hh>344))&(s>.5)&(v>.4)&(yy>(440 if frame=='joy0' else 300)); lab,n=label(red); sz=np.bincount(lab.ravel()); sz[0]=0; core=sz[lab]>260; near=binary_dilation(core,iterations=9)
    if k.get('skin'):
        pink=(hh<37)|(hh>345); sk=pink&(s>.085)&(s<.68)&(v>.5)&((yy>by-4)|free)&~near&~((hh>31)&(s>.5)); lab,n=label(sk); sz=np.bincount(lab.ravel()); sz[0]=0; w=gaussian_filter((sz[lab]>60).astype(np.float32),.8)[...,None]
        o=o*(1-w)+np.clip(np.array(k['skin'])*(o.mean(2)/220)[...,None]**1.35,0,255)*w
    if k.get('shoe'):
        q=near&((hh<24)|(hh>338))&(s>.2)&(v>.32); w=gaussian_filter(q.astype(np.float32),.7)[...,None]; o=o*(1-w)+np.clip(np.array(k['shoe'])*((o*[.5,.3,.2]).sum(2)/134)[...,None],0,255)*w
    return o,(bx,by)
def tint(o,k,c,goalie=False):
    h=hsv(o); hh,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255
    red=((hh<14)|(hh>344))&(s>.5)&(v>.4)&(yy>200)&~goalie; lab,n=label(red); sz=np.bincount(lab.ravel()); sz[0]=0; near=binary_dilation(sz[lab]>260,iterations=9)
    if k.get('skin'):
        sk=((hh<37)|(hh>345))&(s>.085)&(s<.68)&(v>.5)&~near&~((hh>31)&(s>.5)); lab,n=label(sk); sz=np.bincount(lab.ravel()); sz[0]=0; w=gaussian_filter((sz[lab]>60).astype(np.float32),.8)[...,None]; o=o*(1-w)+np.clip(np.array(k['skin'])*(o.mean(2)/220)[...,None]**1.35,0,255)*w
    if k.get('shoe') and not goalie:
        q=near&((hh<24)|(hh>338))&(s>.2)&(v>.32); w=gaussian_filter(q.astype(np.float32),.7)[...,None]; o=o*(1-w)+np.clip(np.array(k['shoe'])*((o*[.5,.3,.2]).sum(2)/134)[...,None],0,255)*w
    return o
def compose(o,c,k,H,rot=0,nod=0,ph=0,amp=0,stretch=True,want=False):
    """body o with collar c, tipped by rot degrees (positive = backwards), head tipped by rot-nod"""
    ha,hm,(cx,cy)=H
    if k.get('tail') and amp: ha,hm=tail(ha,hm,ph,amp)
    if k.get('tail2') and amp: ha,hm=swing(ha,hm,ph,*k['tail2'])
    sx,sy=(k['sx'],k['sy']); N=1100; ox,oy=230,300; big=Image.new('RGB',(N,N),BL); b=im8(o)
    if stretch and (sx,sy)!=(1,1): b=b.transform((640,640),Image.AFFINE,(1/sx,0,GX-GX/sx,0,1/sy,GY-GY/sy),Image.BICUBIC,fillcolor=BL)
    bx,by=GX+(c[0]-GX)*sx,GY+(c[1]-GY)*sy; big.paste(b,(ox,oy)); hx,hy=ox+GX,oy+GY+(380-GY)*sy; big=big.rotate(rot,Image.BICUBIC,center=(hx,hy),fillcolor=BL); t=math.radians(rot); dx,dy=bx+ox-hx,by+oy-hy; nx=hx+dx*math.cos(t)+dy*math.sin(t); ny=hy-dx*math.sin(t)+dy*math.cos(t)
    L=Image.new('RGB',(N,N),BL); L.paste(im8(ha),(ox,oy)); m=Image.new('L',(N,N),0); m.paste(Image.fromarray((hm*255).astype('uint8')).filter(ImageFilter.GaussianBlur(.6)),(ox,oy)); p=(cx+ox,cy+oy); mv=(1,0,p[0]-nx,0,1,p[1]-ny); r=rot-nod
    L=L.rotate(r,Image.BICUBIC,center=p,fillcolor=BL).transform((N,N),Image.AFFINE,mv,Image.BICUBIC,fillcolor=BL); m=m.rotate(r,Image.BICUBIC,center=p).transform((N,N),Image.AFFINE,mv,Image.BICUBIC); out=Image.composite(L,big,m)
    if rot: q=np.asarray(out).astype(float); ys,xs=np.where(~isblue(q)); x0=int((xs.min()+xs.max())/2)-320; y0=ys.max()-590
    else: x0,y0=ox,oy
    q=out.crop((x0,y0,x0+640,y0+640)); return (q,(x0-ox,y0-oy)) if want else q
def build(who):
    k=KID[who]; H=head(k); pre='' if who=='boy' else who+'_'; F={}
    fr=[] if who=='boy' else [(f'run{i}',f'run{i}',0,0,i/4*6.283+.6) for i in range(8)]+[('kick1','kick1',0,0,0),('kick3','kick3',0,-3,1.2),('kick4','kick4',0,-3,2.4),('kick5','kick5',0,0,3.6),('joy0','joy0',0,0,1),('idle','idle',0,0,2)]
    fr+=[('slide','kick5',66,24,.6),('trip','run4',-44,-26,2)]
    for name,src,rot,nod,ph in fr: o,c=body(src,k); compose(o,c,k,H,rot,nod,ph,13).save(f'out/{pre}{name}.png')
    print(who,len(fr))
if __name__=='__main__':
    for w in sys.argv[1:]: build(w)
