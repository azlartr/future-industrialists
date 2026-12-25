# grey clay views of a mesh, for checking.  look.py mesh out.png
import sys,numpy as np,trimesh,fast_simplification as fs
from PIL import Image
m=trimesh.load(sys.argv[1],process=False); V,F=fs.simplify(np.asarray(m.vertices,np.float32),np.asarray(m.faces,np.int32),target_count=120000); F=F[:,::-1] if trimesh.Trimesh(V,F,process=False).volume<0 else F; V=V-(V.max(0)+V.min(0))/2; V=V[:]*1.0; B=sys.argv[3:]; V=(V-np.array([0,float(B[0]),0]))*float(B[1]) if B else V; s=560/1.91; S=640; out=[]
def view(R):
    P=V@R.T; xy=np.stack([S/2+P[:,0]*s,S/2-P[:,1]*s],1); T=P[F]; n=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]); n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9; o=np.argsort(T[:,:,2].mean(1)); im=np.full((S,S),235.); zb=np.full((S,S),-9.)
    # points on every face, dense enough at this size
    r=np.random.default_rng(0); k=26; a=r.random((k,2)); a[a.sum(1)>1]=1-a[a.sum(1)>1]; sh=np.clip(n@np.array([-.35,.55,.76])/1.0,0,1)*190+40; sh[n[:,2]<0]=20
    for u,v in a: p=T[:,0]+(T[:,1]-T[:,0])*u+(T[:,2]-T[:,0])*v; X=(S/2+p[:,0]*s).astype(int); Y=(S/2-p[:,1]*s).astype(int); z=p[:,2]; q=np.argsort(z); q=q[(X[q]>=0)&(X[q]<S)&(Y[q]>=0)&(Y[q]<S)]; X,Y,z,c=X[q],Y[q],z[q],sh[q]; b=np.full((S,S),-9.); im2=np.zeros((S,S)); b[Y,X]=z; im2[Y,X]=c; w=b>zb; im[w]=im2[w]; zb[w]=b[w]
    return im
def ry(a): a=np.radians(a); return np.array([[np.cos(a),0,np.sin(a)],[0,1,0],[-np.sin(a),0,np.cos(a)]])
o=np.concatenate([view(ry(a)) for a in(0,-45,-90,180)],1); Image.fromarray(o.astype('uint8')).save(sys.argv[2]); print(o.shape)
