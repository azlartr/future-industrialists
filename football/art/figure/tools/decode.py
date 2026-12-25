# saved thoughts of the shape network (.npy) -> mesh. Looks at a grid of 64 everywhere, then only near the surface.   decode.py out_dir name [fine]
import sys,time,json,os,torch,numpy as np
sys.path[:0]=['/home/user/art3d/shim','/home/user/art3d/pc']; torch.set_num_threads(4); T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
from scipy import ndimage as nd; from skimage.measure import marching_cubes; import trimesh
def surface(vae,x,log=log,start=64,fine=256,keep=.004):
    D=vae.decoder; z=vae.post_quant(x.float())
    for b in D.blocks[:-1]: z=b(z)
    def f(q_):
        o=[]
        for i in range(0,len(q_),60000): q=D.proj_query(vae.embedder(torch.from_numpy(q_[i:i+60000]).float()[None])); o.append(-D.proj_out(D.norm_out(D.blocks[-1](q,encoder_hidden_states=z)))[0,:,0].numpy())
        return np.concatenate(o)
    B=1.005; ax=lambda n:np.linspace(-B,B,n+1); n=start; g=ax(n); V=f(np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)).reshape(n+1,n+1,n+1); log('all',n,'values',np.percentile(V,[0,5,50,90,95,99,100]).round(3))
    while n<fine:
        # a thin lock of hair may slip between two points: any place where the value is about to change sides counts as near
        G=np.sqrt(sum(np.gradient(V,axis=i)**2 for i in range(3))); hit=((V>0)!=nd.maximum_filter(V>0,3))|((V>0)!=nd.minimum_filter(V>0,3)); near=hit|(np.abs(V)<1.6*G) if n<100 else hit; n*=2; g=ax(n); U=nd.zoom(V,(n+1)/V.shape[0],order=1); M=np.zeros((n+1,)*3,bool); I=np.argwhere(near)*2
        for d in np.ndindex(3,3,3): J=(I+np.array(d)-1).clip(0,n); M[J[:,0],J[:,1],J[:,2]]=True
        I=np.argwhere(M); U[M]=f(np.stack([g[I[:,0]],g[I[:,1]],g[I[:,2]]],-1)); V=U; log('looked at',n,len(I))
    v,fa,_,_=marching_cubes(V,0,spacing=(2*B/n,)*3); v-=B; me=trimesh.Trimesh(v,fa[:,::-1]); parts=me.split(only_watertight=False); big=max(len(q.faces) for q in parts); me=trimesh.util.concatenate([q for q in parts if len(q.faces)>big*keep]); return me,len(parts)
if __name__=='__main__':
    from src.models.autoencoders import TripoSGVAEModel; out,name=sys.argv[1:3]; fine=int(sys.argv[3]) if len(sys.argv)>3 else 256
    with torch.inference_mode(): vae=TripoSGVAEModel.from_pretrained('/home/user/art3d/tsg/vae',torch_dtype=torch.float32).eval(); me,k=surface(vae,torch.from_numpy(np.load(f'{out}/{name}.npy')),fine=fine); me.export(f'{out}/{name}.ply'); log('done',name,len(me.faces),'parts',k)
