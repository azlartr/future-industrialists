# builds a child: make.py NAME... -> sheets/<name>.webp (all frames, cut out, side by side) and sheets/<name>.json (place of each frame, line of the shirt)
import sys, os, json, math, numpy as np
from PIL import Image, ImageFilter
from scipy.ndimage import gaussian_filter
import build as B, keep as K, prep as PR
from swap import load, isblue, hsv, find, tail, BL
from key import cut
from kids import KID, GOALIE
SIZE=400; SOCK=np.array([236,72,222.]); GX,GY=B.GX,B.GY; NEW=json.load(open('rig_new.json')) if os.path.exists('rig_new.json') else {}
FIELD=[(f'run{i}',f'run{i}',0,0,i/4*6.283+.6) for i in range(8)]+[('kick1','kick1',0,0,0),('kick3','kick3',0,-3,1.2),('kick4','kick4',0,-3,2.4),('kick5','kick5',0,0,3.6),('joy0','joy0',0,0,1),('joy1','j1',0,-4,2),('cheer','j2',0,-3,3),('idle','idle',0,0,2),('sad','idle',0,15,0),('slide','kick5',66,24,.6),('trip','run4',-44,-26,2)]
KEEP=[(f'run{i}',f'run{i}',0,0,i/4*6.283+.6) for i in(0,2,4,6)]+[('kick1','kick1',0,0,0),('kick3','kick3',0,-3,1.2),('kick5','kick5',0,0,3.6),('kidle','b_kidle',0,0,1),('kjump','j2',0,-6,2),('kdive','j1',-68,-30,3),('kcatch','b_kidle',0,6,0),('sad','b_kidle',0,17,0)]
# the painter stood some bodies up differently from their plan: size, the point that is put on the ground (or in the air), the collar and the hip, as they are in the finished painting
FIT=dict(kidle=dict(s=.655,at=(300,587),to=(300,583),neck=(332,112),hip=(300,315)))
def head(n):
    k=KID[n]
    if 'sheet' in k: import heads; return heads.head(n)
    a,m,c=B.head(k); return a,m,c
def calm(a,m,cy,keep_green=False):                       # hair and eyes must not be mistaken for cloth: move them out of the cloth colours
    h=hsv(a); hh=h[...,0]*360/255; s=h[...,1]/255; q=np.zeros_like(s); o=a.copy(); lum=a.mean(2)
    def fade(sel,top): 
        k=np.where(sel&m,np.minimum(1,top/np.maximum(s,.01)),1); k=gaussian_filter(k,.6)[...,None]; mx=o.max(2,keepdims=True); return mx-(mx-o)*k
    o=fade((hh>27)&(hh<64)&(s>.43),.43)
    if not keep_green: o=fade((hh>90)&(hh<172)&(s>.24)&(B.yy<cy-15),.24)
    o=fade((hh>=150)&(hh<219)&(s>.11),.11); o=fade((hh>=288)&(hh<322)&(s>.34),.34); return np.clip(o,0,255)
def plain(o,lum,shirt,trim,short):                    # every piece of cloth in one clear hue, light and shade kept, so the game can dye all of it
    for m,c,ref in((shirt,(236,182,44),168),(trim,(40,122,66),92),(short,(84,150,150),132)):
        w=gaussian_filter(m.astype(np.float32),.7)[...,None]; t=np.array(c)*(lum/ref)[...,None]; t=np.where(t>250,250,t); q=np.array(c)*1.0; hi=np.clip(lum/ref-1.05,0,1)[...,None]; t=t+(np.array([252,226,120] if ref==168 else [150,205,205] if ref==132 else [90,170,110])-t)*hi*.8; o=o*(1-w)+t*w
    return np.clip(o,0,255)
def body(src,k,goalie):
    if src.startswith('b_'):
        if not os.path.exists(f'out/{src}.png'): return None
        r=FIT[src[2:]]; q,(ax,ay),(tx,ty)=r['s'],r['at'],r['to']; im=Image.open(f'out/{src}.png').convert('RGB').resize((640,640),Image.LANCZOS); f=lambda p:((p[0]-ax)*q+tx,(p[1]-ay)*q+ty)
        a=np.asarray(im.filter(ImageFilter.GaussianBlur(.3)).resize((round(640*q),)*2,Image.LANCZOS)).astype(np.float32); bg=np.median(a[:10].reshape(-1,3),0); w=np.clip((a[...,2]-np.maximum(a[...,0],a[...,1]))/(bg[2]-max(bg[0],bg[1])),0,1)[...,None]; a=a+(np.array(BL)-bg)*w; a=np.where(w>.8,np.array(BL,np.float32),a); G=np.empty((640,640,3),np.float32); G[:]=BL; x0,y0=round(tx-ax*q),round(ty-ay*q); n=a.shape[0]; X0,Y0,X1,Y1=max(0,x0),max(0,y0),min(640,x0+n),min(640,y0+n); G[Y0:Y1,X0:X1]=a[Y0-y0:Y1-y0,X0-x0:X1-x0]; a=G; r=dict(neck=f(r['neck']),hip=f(r['hip']))
        c=tuple(r['neck']); o,rig,sock,cl=a.copy(),PR.torso(a,c,goalie),PR.socks(a,goalie),None if goalie else PR.cloths(a,r['hip'][1],c); o=B.tint(o,k,c,goalie)
    else:
        z=np.load(f'body/{src}.npz'); a=load(src); rig,sock,cl=z['rig'],z['socks'],(z['shirt'],z['trim'],z['short']); o,c=K.dress(src,k.get('skin')) if goalie else B.body(src,k)
    if not goalie: up=(B.yy>c[1]-8); o=plain(o,a@np.array([.3,.59,.11],np.float32),cl[0]&up,cl[1]&up,cl[2]&~sock)
    w=gaussian_filter(sock.astype(np.float32),.8)[...,None]; o=o*(1-w)+np.clip(SOCK*(o.mean(2)/236)[...,None],0,255)*w; return o,c,rig
def move(p,c,k,rot):                                      # where a point of the body lands in the finished frame (before the crop)
    sx,sy=k['sx'],k['sy']; x,y=GX+(p[0]-GX)*sx,GY+(p[1]-GY)*sy; hx,hy=GX,GY+(380-GY)*sy; t=math.radians(rot); dx,dy=x-hx,y-hy; return hx+dx*math.cos(t)+dy*math.sin(t),hy-dx*math.sin(t)+dy*math.cos(t)
def make(n,only=None):
    k=dict(KID[n]); g=n in GOALIE; H=head(n)
    if 'sheet' in k: import heads; k['skin']=heads.skin(n)
    H=(calm(H[0],H[1],H[2][1],k.get('green')),H[1],H[2]); F=[]; cache={}
    for name,src,rot,nod,ph in (KEEP if g else FIELD):
        if only and name not in only: continue
        if src not in cache: cache[src]=body(src,k,g)
        if cache[src] is None: continue
        o,c,rig=cache[src]; im,off=B.compose(o,c,k,H,rot,nod,ph,13,want=True); a=move(rig[:2],c,k,rot); b=move(rig[2:4],c,k,rot); im.save('/tmp/mk_%s.png'%n); cut('/tmp/mk_%s.png'%n,'/tmp/mc_%s.png'%n,SIZE); q=Image.open('/tmp/mc_%s.png'%n).convert('RGBA'); bb=q.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); F.append((name,q.crop(bb),bb,[(a[0]-off[0])/640,(a[1]-off[1])/640,(b[0]-off[0])/640,(b[1]-off[1])/640,rig[4]*k['sx']/640]))
    W=1600; x=y=rh=0; P={}; L=[]
    for name,q,bb,r in sorted(F,key=lambda f:-f[1].height):
        if x+q.width+2>W: x=0; y+=rh+2; rh=0
        L.append((q,x,y)); P[name]=[x,y,q.width,q.height,bb[0],bb[1]]+[round(v,4) for v in r]; x+=q.width+2; rh=max(rh,q.height)
    S=Image.new('RGBA',(W,y+rh),(0,0,0,0)); [S.paste(q,(a,b)) for q,a,b in L]; os.makedirs('sheets',exist_ok=True); S.save(f'sheets/{n}.webp',quality=82,method=4); json.dump(P,open(f'sheets/{n}.json','w')); print(n,len(F),S.size,os.path.getsize(f'sheets/{n}.webp')//1024,'KB')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(int(os.environ.get('N','2'))) as e: list(e.map(make,sys.argv[1:]))
