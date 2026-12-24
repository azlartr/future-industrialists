# a real football pattern (truncated icosahedron) seen from the side, as a plan for the painter
import numpy as np, itertools, math
from PIL import Image, ImageDraw
g=(1+5**.5)/2; V=np.array([p for a in(-1,1) for b in(-g,g) for p in((0,a,b),(a,b,0),(b,0,a))],float); V/=np.linalg.norm(V[0])
ed=[(i,j) for i,j in itertools.combinations(range(12),2) if np.linalg.norm(V[i]-V[j])<1.1]
nb={i:[j for e in ed for j in e if i in e and j!=i] for i in range(12)}
def rot(ax,t):
    ax=np.array(ax,float);ax/=np.linalg.norm(ax);K=np.array([[0,-ax[2],ax[1]],[ax[2],0,-ax[0]],[-ax[1],ax[0],0]]);return np.eye(3)+math.sin(t)*K+(1-math.cos(t))*K@K
z=V[0]; M=rot(np.cross(z,[0,0,1]),math.acos(z[2])); M=rot([1,.45,0],.33)@rot([0,0,1],.3)@M
S=4;n=320;c=n*S/2;r=122*S; im=Image.new('RGB',(n*S,n*S),'#0a5cff'); d=ImageDraw.Draw(im); d.ellipse((c-r,c-r,c+r,c+r),fill='#f7f1e4')
def arc(a,b,k=14): 
    t=np.linspace(0,1,k)[:,None]; p=a*(1-t)+b*t; p/=np.linalg.norm(p,axis=1)[:,None]; return p@M.T
def scr(p): return [(c+x*r,c-y*r) for x,y,_ in p]
cut=lambda i,j:V[i]*2/3+V[j]/3
for i,j in ed:
    p=arc(cut(i,j),cut(j,i)); q=[s for s,w in zip(scr(p),p) if w[2]>-.02]
    if len(q)>1: d.line(q,fill='#2b2628',width=5*S,joint='curve')
for i in range(12):
    f=(V[i]@M.T); ns=sorted(nb[i],key=lambda j:math.atan2(*((V[j]@M.T-f)@np.stack([np.cross(f,[.3,.9,.1]),np.cross(f,np.cross(f,[.3,.9,.1]))]).T)))
    pts=np.concatenate([arc(cut(i,ns[k]),cut(i,ns[(k+1)%5])) for k in range(5)])
    if f[2]>-.35:
        P=pts.copy(); b=P[:,2]<0; P[b,:2]/=np.linalg.norm(P[b,:2],axis=1)[:,None]
        d.polygon([(c+x*r,c-y*r) for x,y,_ in P],fill='#2b2628')
o=Image.new('RGB',im.size,'#0a5cff'); m=Image.new('L',im.size,0); ImageDraw.Draw(m).ellipse((c-r,c-r,c+r,c+r),fill=255); o.paste(im,(0,0),m); ImageDraw.Draw(o).ellipse((c-r,c-r,c+r,c+r),outline='#2b2323',width=6*S)
o.resize((n,n),Image.LANCZOS).save('guide/ball.png')
