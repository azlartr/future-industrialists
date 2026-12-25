# several pictures (white ground) -> meshes with the open TripoSG weights, the network loaded once.   shapes.py out_dir tokens steps a.png b.png ...
import sys,time,gc,json,os,torch,numpy as np
sys.path[:0]=['/home/user/art3d/shim','/home/user/art3d/pc']; from PIL import Image; torch.set_num_threads(4); T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
from src.models.transformers import PartCrafterDiTModel
from src.models.autoencoders import TripoSGVAEModel
from src.schedulers import RectifiedFlowScheduler
from transformers import Dinov2Model, BitImageProcessor
from safetensors.torch import load_file
from scipy import ndimage as nd; from skimage.measure import marching_cubes; import trimesh
W='/home/user/art3d/tsg/'; out=sys.argv[1]; tok,steps=int(sys.argv[2]),int(sys.argv[3]); src=sys.argv[4:]; dt=torch.float32   # this processor multiplies much faster in full precision
os.makedirs(out,exist_ok=True); name=lambda p:os.path.splitext(os.path.basename(p))[0]; src=[p for p in src if not os.path.exists(f'{out}/{name(p)}.ply')]
def square(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im).astype(int); m=(255-a.min(2))>14; ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); s=int(max(x1-x0,y1-y0)*1.12); sq=Image.new('RGB',(s,s),'white'); sq.paste(im.crop((x0,y0,x1+1,y1+1)),((s-(x1-x0))//2,(s-(y1-y0))//2)); return sq
with torch.inference_mode():
    fe=BitImageProcessor.from_pretrained(W+'feature_extractor_dinov2'); d=Dinov2Model.from_pretrained(W+'image_encoder_dinov2',torch_dtype=torch.float32); E=[d(fe(square(p),return_tensors='pt').pixel_values).last_hidden_state.to(dt) for p in src]; del d; gc.collect(); log('pictures read',len(E))
    cfg={k:v for k,v in json.load(open(W+'transformer/config.json')).items() if k[0]!='_'}; cfg.update(enable_part_embedding=False,enable_local_cross_attn=True,enable_global_cross_attn=True,global_attn_block_ids=[])
    with torch.device('meta'): net=PartCrafterDiTModel(**cfg)
    w=load_file(W+'transformer/diffusion_pytorch_model.safetensors'); w={k:w.pop(k).to(dt) for k in list(w)}; r=net.load_state_dict(w,strict=False,assign=True); del w; gc.collect(); net.eval(); vae=TripoSGVAEModel.from_pretrained(W+'vae',torch_dtype=torch.float32).eval(); D=vae.decoder; log('net in',r.missing_keys[:5],r.unexpected_keys[:5])
    for p,e in zip(src,E):
        sc=RectifiedFlowScheduler.from_pretrained(W+'scheduler'); sc.set_timesteps(steps); x=torch.randn((1,tok,cfg['in_channels']),generator=torch.Generator().manual_seed(1)).to(dt); c=torch.cat([torch.zeros_like(e),e])
        for i,t in enumerate(sc.timesteps):
            g=net(torch.cat([x,x]),t.expand(2),encoder_hidden_states=c,return_dict=False)[0]; u,v=g.float().chunk(2); x=sc.step(u+7.0*(v-u),t,x.float(),return_dict=False)[0].to(dt); log(name(p),'step',i) if i%5==0 or i<2 else 0
        z=vae.post_quant(x.float())
        for b in D.blocks[:-1]: z=b(z)
        def f(q_):
            o=[]
            for i in range(0,len(q_),60000): q=D.proj_query(vae.embedder(torch.from_numpy(q_[i:i+60000]).float()[None])); o.append(-D.proj_out(D.norm_out(D.blocks[-1](q,encoder_hidden_states=z)))[0,:,0].numpy())
            return np.concatenate(o)
        B=1.005; ax=lambda n:np.linspace(-B,B,n+1); n=64; g=ax(n); V=f(np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)).reshape(n+1,n+1,n+1)
        while n<256:   # only look closely near the surface
            near=nd.binary_dilation((V>0)!=nd.maximum_filter(V>0,3),iterations=1)|nd.binary_dilation((V>0)!=nd.minimum_filter(V>0,3),iterations=1); n*=2; g=ax(n); U=nd.zoom(V,(n+1)/V.shape[0],order=1); M=np.zeros((n+1,)*3,bool); I=np.argwhere(near)*2
            for dx in(-1,0,1):
                for dy in(-1,0,1):
                    for dz in(-1,0,1): J=(I+[dx,dy,dz]).clip(0,n); M[J[:,0],J[:,1],J[:,2]]=True
            I=np.argwhere(M); U[M]=f(np.stack([g[I[:,0]],g[I[:,1]],g[I[:,2]]],-1)); V=U
        v,fa,_,_=marching_cubes(V,0,spacing=(2*B/n,)*3); v-=B; me=trimesh.Trimesh(v,fa[:,::-1]); parts=me.split(only_watertight=False); big=max(len(q.faces) for q in parts); me=trimesh.util.concatenate([q for q in parts if len(q.faces)>big*.004]); me.export(f'{out}/{name(p)}.ply'); log('done',name(p),me.vertices.shape,me.bounds.round(2).tolist(),'parts',len(parts))
