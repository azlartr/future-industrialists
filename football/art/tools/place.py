# joins a painted top strip (surroundings, goal) to the relit grass: place.py harbour|clouds|roof -> out/place_<name>.png
import sys, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
import venues as V
from skin import fix
KNOT=dict(harbour=([1217,1420,1562],[1217,1436.5,1562]),clouds=([1217,1420,1562],[1217,1438.5,1562]),roof=([1217,1420,1562],[1217,1438.5,1562]))
MUL={'clouds','roof'}
def warp(im,kn):
    a=np.asarray(im).astype(np.float32); H,W=a.shape[:2]; x=np.arange(W,dtype=np.float32); d,s=kn; sx=np.interp(x,[0]+d+[W],[0]+s+[W]); yy=np.repeat(np.arange(H,dtype=np.float32)[:,None],W,1); xx=np.repeat(sx[None],H,0).astype(np.float32); return Image.fromarray(np.stack([map_coordinates(a[...,c],[yy,xx],order=1,mode='nearest') for c in range(3)],-1).clip(0,255).astype('uint8'))
def night(a,w):     # evening grass: every tone goes to a deep green; the lines, posts, net and flag come from the day picture and stay light
    L=a@np.array([.3,.59,.11],np.float32); R=np.stack([np.interp(L,[15,60,110,160,200,235],q) for q in([10,20,36,60,92,138],[26,46,84,122,152,176],[40,56,78,92,100,108])],-1)
    ref=np.asarray(V.A).astype(np.float32); lo=ref.min(-1); far=gaussian_filter(lo,9); wh=np.clip((lo-far-14)/40,0,1)*np.clip((lo-120)/40,0,1); wh=np.maximum(wh,V.goal()); own=a.min(-1); of=gaussian_filter(own,6); y=np.arange(720)[:,None]; wh=np.maximum(wh,np.clip((own-of-12)/36,0,1)*np.clip((own-150)/30,0,1)*(y<440)); flag=np.clip((ref[...,0]-1.35*ref[...,1]-10)/30,0,1)*(np.arange(1792)>1600)[None]*(y>500)
    m=(w*.92)[...,None]; o=a*(1-m)+R*m; k=(wh*w)[...,None]; o=o*(1-k)+np.array([240,238,228],np.float32)*k; f=(flag*w)[...,None]; return o*(1-f)+ref*.9*f
def join(k):
    top=Image.open(f'out/v_{k}.png').convert('RGB'); plan=Image.open(f'guide/vt_{k}.png'); top=fix(top,plan,(90,40,1792,336))
    if KNOT.get(k): top=warp(top,KNOT[k])
    t=np.asarray(top).astype(np.float32); b=np.asarray(V.plan(k)).astype(np.float32); o=b.copy(); band=(slice(378,440),slice(120,1180)); hs=lambda q:np.asarray(Image.fromarray(q.clip(0,255).astype('uint8')))
    if k in MUL:
        for c in range(3): m1,m0=t[band][...,c],b[band][...,c]; o[...,c]=255*(b[...,c]/255)**(np.log(m1.mean()/255)/np.log(m0.mean()/255))
        if k=='clouds': L=o@np.array([.3,.59,.11],np.float32); ramp=np.stack([np.interp(L,[20,70,125,200,238],q) for q in([14,28,72,160,252],[52,92,146,222,246],[56,86,112,178,232])],-1); m=(.62*np.clip((225-L)/40,0,1))[...,None]; o=o*(1-m)+ramp*m     # the shaded stripes stay sea green, not grey
    else:
      for c in range(3): m1,m0=t[band][...,c],b[band][...,c]; g=np.clip(m1.std()/max(m0.std(),1),.75,1.0); o[...,c]=(b[...,c]-m0.mean())*g+m1.mean()
    y=np.arange(720)[:,None]; w=np.clip((432-y)/44.,0,1); w=w*w*(3-2*w); T=np.zeros_like(b); T[:448]=t; r=T*w[...,None]+o*(1-w[...,None])
    if k=='roof': yy=np.repeat(np.arange(720)[:,None],1792,1); r=night(r,np.clip((yy-363)/3.,0,1))
    Image.fromarray(r.clip(0,255).astype('uint8')).save(f'out/place_{k}.png')
if __name__=='__main__':
    for k in sys.argv[1:]: join(k)
