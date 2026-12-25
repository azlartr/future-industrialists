# the shape comes with cloth as a thin hollow wall full of holes: fill shirt and shorts, keep face, hair, hands and boots exactly.  solid.py in.ply out.ply
import sys,numpy as np,trimesh
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from skimage.measure import marching_cubes
sys.path.insert(0,'/home/user/art3d'); from parts import *
m=trimesh.load(sys.argv[1],process=False); V=np.asarray(m.vertices,float); F=np.asarray(m.faces); F=F[:,::-1] if m.volume<0 else F; m=trimesh.Trimesh(V,F,process=False); n=256; B=1.005; h=2*B/n; G=(V+B)/h
r=G.round(); on=np.abs(G-r)<2e-3; votes=np.zeros((n+1,)*3,np.int8)
for ax in range(3):   # walk along each axis and count the walls; two out of three decide
    u,w=[i for i in range(3) if i!=ax]; X=G[on[:,u]&on[:,w]]; c=np.zeros((n+1,)*3,np.int32); q=[None]*3; q[ax]=np.ceil(X[:,ax]-2e-3).astype(int); q[u]=r[on[:,u]&on[:,w],u].astype(int); q[w]=r[on[:,u]&on[:,w],w].astype(int); np.add.at(c,tuple(q),1); c=np.cumsum(c,ax)%2==1; bad=np.take(c,-1,ax); c&=~np.expand_dims(bad,ax); votes+=c
occ=votes>=2; print('solid part',occ.mean())
g=np.linspace(-B,B,n+1); lo,hi=V[:,1].min(),V[:,1].max(); H=(g-lo)/(hi-lo); mx=MID; cl=np.zeros_like(occ); 
for j in range(n+1):
    if not(CLOTH[0]-.02<H[j]<CLOTH[1]+.13): continue
    lim=np.abs(g-mx)<ARM(H[j]) if H[j]<CLOTH[1] else np.abs(g-mx)<.30
    gap=np.abs(g-mx)<np.clip((CROTCH-H[j])/(CROTCH-CLOTH[0]),0,1)*GAP
    s=occ[:,j]&~gap[:,None]; q=np.pad(s,6); q=nd.binary_closing(q,nd.generate_binary_structure(2,1),iterations=3)[6:-6,6:-6]; q=nd.binary_fill_holes(q); occ[:,j]=s|(q&(lim&~gap)[:,None]); cl[:,j]=lim[:,None]&(H[j]>CLOTH[0]-.01)&(H[j]<CLOTH[1])
GX,GY=np.meshgrid(g,g,indexing='ij'); sx,sy,dx,dy,ln=SLEEVE; t=(np.abs(GX-mx)-(sx-mx))*dx+(sy-GY)*dy; o=np.abs((np.abs(GX-mx)-(sx-mx))*dy-(sy-GY)*dx); sl=((t>-.03)&(t<ln)&(o<.2)&(np.abs(GX-mx)>.15))[:,:,None]&np.ones(n+1,bool)
for i in range(n+1):
    if sl[i].any(): s=occ[i]; q=nd.binary_fill_holes(nd.binary_closing(np.pad(s,6),nd.generate_binary_structure(2,1),iterations=3))[6:-6,6:-6]; occ[i]=s|(q&sl[i])
cl|=sl&((t<ln-.012)&(H[None,:]<.86))[:,:,None]
gp=(np.abs(GX-mx)<np.clip((CROTCH-(GY-lo)/(hi-lo))/(CROTCH-CLOTH[0]),0,1)*GAP)&(GY<lo+CROTCH*(hi-lo))
o2=nd.binary_closing(np.pad(occ,4),iterations=2)[4:-4,4:-4,4:-4]; occ=np.where(cl,o2,occ)&~gp[:,:,None]
d=nd.distance_transform_edt(occ)-nd.distance_transform_edt(~occ); d=np.where(occ,d-.5,d+.5); soft=nd.gaussian_filter(d,1.5); near=np.abs(d)<2.6; I=np.argwhere(near); P=g[I]; T=cKDTree(V); dist,k=T.query(P,k=3,workers=4); N=np.asarray(m.vertex_normals); w=1/(dist+1e-4)**2; sd=-(((P[:,None]-V[k])*N[k]).sum(2)*w).sum(1)/w.sum(1)/h
e=d.copy(); e[near]=np.where(np.sign(sd)==np.sign(d[near]),sd.clip(-3,3),d[near]*.3); a=nd.gaussian_filter(cl.astype(float),2.5); f=e*(1-a)+soft*a
v,fa,_,_=marching_cubes(f,0,spacing=(h,)*3); v-=B; q=trimesh.Trimesh(v,fa,process=False); ps=q.split(only_watertight=False); print('parts',len(ps)); q=max(ps,key=lambda z:len(z.faces)); q=trimesh.Trimesh(q.vertices,q.faces[:,::-1]) if q.volume<0 else q; q.export(sys.argv[2]); print('done',q.vertices.shape,q.is_watertight,q.volume)
