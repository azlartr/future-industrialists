# makes the four pitches longer without changing how they look: W0 px of new ground go in past the centre circle, along the slant
# of the pitch lines, and as many px of new stand, boats, balloons or houses go in behind. wide.py grass roof | plan | harbour clouds
import sys, json, numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, gaussian_filter
X0,HZ,HC=83,-161.5,5.04; W0=448; XA=2.0; S0=131.5; DX=W0/S0; GY=364; BY=328
SRC=dict(grass='out/stadium.png',harbour='out/place_harbour.png',clouds='out/place_clouds.png',roof='out/place_roof.png')
load=lambda p:np.asarray(Image.open(p).convert('RGB')).astype(np.float32); save=lambda a,p:Image.fromarray(a.clip(0,255).astype('uint8')).save(p)
def sample(a,sx,y0):          # sx: source column of every pixel, rows from y0
    h,w=sx.shape; yy=np.repeat(np.arange(y0,y0+h,dtype=np.float32)[:,None],w,1); return np.stack([map_coordinates(a[...,c],[yy,sx],order=3,mode='nearest') for c in range(3)],-1)
def ground(a):
    y=np.arange(GY,720,dtype=np.float32)[:,None]; s=(y-HZ)/HC; xa=X0+XA*s; x=np.arange(1792+W0,dtype=np.float32)[None]; u=(x-xa)/W0*DX; X=XA+np.where(u<DX/2,u,DX-u); return sample(a,np.where(x<xa,x,np.where(x<xa+W0,X0+X*s,x-W0)).astype(np.float32),GY)
def band(a,y0,y1,cut,segs,fade=0):   # rows y0..y1: the picture up to cut, then the pieces (from, to) fitted to W0 px, then the rest
    n=sum(abs(q-p) for p,q in segs); k=W0/n; w0=a.shape[1]; parts=[(0.,cut,cut)]+[(p,q,abs(q-p)*k) for p,q in segs]+[(cut,float(w0),w0-cut)]; W=w0+W0; o=np.zeros((y1-y0,W,3),np.float32); w=np.zeros((1,W,1),np.float32); at=0; x=np.arange(W,dtype=np.float32)
    for p,q,l in parts:
        f=(q-p)/l; m=np.clip((x-at)/max(fade,1e-3)+.5,0,1)*np.clip((at+l-x)/max(fade,1e-3)+.5,0,1) if fade else ((x>=round(at))&(x<round(at+l))).astype(np.float32); i=np.where(m>0)[0]; sx=np.repeat((p+(x[i]-at)*f)[None],y1-y0,0).astype(np.float32); m=m[None,i,None]; o[:,i]+=sample(a,sx,y0)*m; w[:,i]+=m; at+=l
    return o/np.maximum(w,1e-3)
BOARDS=(450,[(450,622),(622,798),(798,970)])
def grow(a,top): b=band(a,BY,GY,*BOARDS); return np.concatenate([top,b,ground(a)],0)
def grass():
    a=load(SRC['grass']); sg=(531,[(771,1000),(50,293)]); sky=band(a,0,60,*sg,fade=46); low=band(a,60,BY,*sg); return grow(a,np.concatenate([sky,low],0))
def roof(): a=load(SRC['roof']); return grow(a,band(a,0,BY,588,[(802,1015),(162,375)]))
def fold(a,y0,y1,stops):      # the picture folded back and forth at places where it is its own mirror image: a mast, a gap, the middle of a boat
    segs=list(zip(stops[:-1],stops[1:])); return band(a,y0,y1,stops[0],segs)
def twice(a,y0,y1,one,two,share):   # two folds in one picture, the first takes `share` of the W0 px
    global W0
    w=W0; k=round(w*share); W0=k; b=fold(a,y0,y1,one); W0=w-k; c=np.zeros((720,b.shape[1],3),np.float32); c[y0:y1]=b; b=fold(c,y0,y1,[v+k for v in two]); W0=w; return b
def harbour():
    a=load(SRC['harbour']); M=960; one=(1095,M,1095); sh=.55
    return grow(a,np.concatenate([twice(a,0,178,one,(1176,1100,1176),sh),twice(a,178,BY,one,(1208,1096,1208),sh)],0))
def clouds(): a=load(SRC['clouds']); return grow(a,fold(a,0,BY,(722,464,722)))
if __name__=='__main__':
    for k in sys.argv[1:]:
        r=dict(grass=grass,roof=roof,harbour=harbour,clouds=clouds)[k](); save(r,f'out/wide_{k}.png'); print(k,r.shape)
