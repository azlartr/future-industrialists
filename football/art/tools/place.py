# joins a painted top strip (surroundings, goal) to the relit grass: place.py harbour|clouds|roof -> out/place_<name>.png
import sys, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
import venues as V
from skin import fix
KNOT=dict(harbour=([1217,1420,1562],[1217,1436.5,1562]))
def warp(im,kn):
    a=np.asarray(im).astype(np.float32); H,W=a.shape[:2]; x=np.arange(W,dtype=np.float32); d,s=kn; sx=np.interp(x,[0]+d+[W],[0]+s+[W]); yy=np.repeat(np.arange(H,dtype=np.float32)[:,None],W,1); xx=np.repeat(sx[None],H,0).astype(np.float32); return Image.fromarray(np.stack([map_coordinates(a[...,c],[yy,xx],order=1,mode='nearest') for c in range(3)],-1).clip(0,255).astype('uint8'))
def join(k):
    top=Image.open(f'out/v_{k}.png').convert('RGB'); plan=Image.open(f'guide/vt_{k}.png'); top=fix(top,plan,(90,40,1792,336))
    if KNOT.get(k): top=warp(top,KNOT[k])
    t=np.asarray(top).astype(np.float32); b=np.asarray(V.plan(k)).astype(np.float32); o=b.copy(); band=(slice(378,440),slice(120,1180)); hs=lambda q:np.asarray(Image.fromarray(q.clip(0,255).astype('uint8')))
    for c in range(3): m1,m0=t[band][...,c],b[band][...,c]; g=np.clip(m1.std()/max(m0.std(),1),.75,1.0); o[...,c]=(b[...,c]-m0.mean())*g+m1.mean()
    y=np.arange(720)[:,None]; w=np.clip((432-y)/44.,0,1); w=w*w*(3-2*w); T=np.zeros_like(b); T[:448]=t; r=T*w[...,None]+o*(1-w[...,None]); Image.fromarray(r.clip(0,255).astype('uint8')).save(f'out/place_{k}.png')
if __name__=='__main__':
    for k in sys.argv[1:]: join(k)
