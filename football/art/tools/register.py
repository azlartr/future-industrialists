# the painter shifts and stretches a plan by a few pixels: finds the warp that lays the painted white lines exactly on the planned ones
import sys, math, numpy as np
from PIL import Image, ImageFilter
from scipy.optimize import minimize
from scipy.ndimage import map_coordinates, gaussian_filter, white_tophat
sys.path.insert(0,'/home/user/art'); import field as F
L,D=F.L,F.D; b,g=4.6,1.8
seg=[((.3,0),(L,0)),((.3,D),(L,D)),((L,0),(L,D)),((0,0),(0,D)),((L-b,b),(L-b,D-b)),((L-b,b),(L,b)),((L-b,D-b),(L,D-b)),((L-g,7.2),(L-g,14.8)),((L-g,7.2),(L,7.2)),((L-g,14.8),(L,14.8))]
pts=[]
for (xa,za),(xb,zb) in seg:
    n=60
    for i in range(n+1): t=i/n; pts.append(F.pr(xa+(xb-xa)*t,za+(zb-za)*t))
for t in range(61): X,Z=3*math.sin(t/60*math.pi),D/2+3*math.cos(t/60*math.pi); pts.append(F.pr(X,Z))
GP=[]                                    # the goal frame counts too: near post, far post, crossbar
for A,B in (((L,F.GZ[0],0),(L,F.GZ[0],F.GH)),((L,F.GZ[1],0),(L,F.GZ[1],F.GH)),((L,F.GZ[0],F.GH),(L,F.GZ[1],F.GH))):
    for i in range(41): t=i/40; GP.append(F.pr(*[A[j]+(B[j]-A[j])*t for j in range(3)]))
pts+=GP*2
P=np.array(pts); C=np.array([F.W/2,F.H/2]); Q=(P-C)/900
def warp(v,q):   # plan -> painted: a gentle second-order bend
    a=v/100; x,y=q[:,0],q[:,1]; B=np.stack([np.ones_like(x),x,y,x*y,x*x,y*y],1); return np.stack([x+B@a[:6],y+B@a[6:]],1)*900+C
def find(path,dark=False):
    im=Image.open(path).convert('RGB').resize((F.W,F.H),Image.LANCZOS); g=np.asarray(im).astype(float).min(2); m=white_tophat(g,size=(23,23)); v=np.zeros(12)
    for s in(12,6,3,1.5):
        G=gaussian_filter(m,s); f=lambda v:-map_coordinates(G,warp(v,Q)[:,::-1].T,order=1,mode='constant').mean(); best=None
        for k in range(2 if s==12 else 1):
            r=minimize(f,v+(0 if k==0 else np.random.default_rng(k).normal(0,.4,12)),method='Powell',options=dict(maxiter=12000,xtol=1e-3,ftol=1e-6)); best=r if best is None or r.fun<best.fun else best
        v=best.x
    return v,-best.fun,-f(np.zeros(12))
def apply(path,v):
    a=np.asarray(Image.open(path).convert('RGB').resize((F.W,F.H),Image.LANCZOS)).astype(float); yy,xx=np.mgrid[:F.H,:F.W]; q=(np.stack([xx.ravel(),yy.ravel()],1)-C)/900; w=warp(v,q)[:,::-1].T
    return Image.fromarray(np.stack([map_coordinates(a[...,c],w,order=3,mode='nearest').reshape(F.H,F.W) for c in range(3)],-1).clip(0,255).astype('uint8'))
if __name__=='__main__':
    for k in sys.argv[1:]:
        v,s,s0=find(f'out/f_{k}.png'); d=np.hypot(*(warp(v,Q)-P).T); print(k,'match before',round(s0,1),'after',round(s,1),'moved by up to',round(d.max(),1),'px'); apply(f'out/f_{k}.png',v).save(f'out/r_{k}.png')
