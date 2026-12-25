# picture (white ground) -> mesh, with the open TripoSG weights, on the processor.  shape.py in.png out.ply [seed] [steps]
import sys,time,gc,json,torch,numpy as np
sys.path[:0]=['/home/user/art3d/shim','/home/user/art3d/pc']; from PIL import Image; torch.set_num_threads(4); T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
from src.models.transformers import PartCrafterDiTModel
from src.models.autoencoders import TripoSGVAEModel
from src.schedulers import RectifiedFlowScheduler
from transformers import Dinov2Model, BitImageProcessor
W='/home/user/art3d/tsg/'; src,out=sys.argv[1:3]; seed=int(sys.argv[3]) if len(sys.argv)>3 else 1; steps=int(sys.argv[4]) if len(sys.argv)>4 else 25; dt=torch.bfloat16
im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(int); m=(255-a.min(2))>14; ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); s=int(max(x1-x0,y1-y0)*1.12); sq=Image.new('RGB',(s,s),'white'); sq.paste(im.crop((x0,y0,x1+1,y1+1)),((s-(x1-x0))//2,(s-(y1-y0))//2)); sq.save(out[:-4]+'_in.png')
with torch.inference_mode():
    fe=BitImageProcessor.from_pretrained(W+'feature_extractor_dinov2'); d=Dinov2Model.from_pretrained(W+'image_encoder_dinov2',torch_dtype=torch.float32); e=d(fe(sq,return_tensors='pt').pixel_values).last_hidden_state.to(dt); del d; gc.collect(); log('picture read',e.shape)
    cfg={k:v for k,v in json.load(open(W+'transformer/config.json')).items() if k[0]!='_'}; cfg.update(enable_part_embedding=False,enable_local_cross_attn=True,enable_global_cross_attn=True,global_attn_block_ids=[])
    from safetensors.torch import load_file
    with torch.device('meta'): net=PartCrafterDiTModel(**cfg)
    w=load_file(W+'transformer/diffusion_pytorch_model.safetensors'); w={k:v.to(dt) for k,v in w.items()}; r=net.load_state_dict(w,strict=False,assign=True); log('net in',r.missing_keys[:5],r.unexpected_keys[:5]); del w; gc.collect(); net.eval()
    sc=RectifiedFlowScheduler.from_pretrained(W+'scheduler'); sc.set_timesteps(steps); x=torch.randn((1,2048,cfg['in_channels']),generator=torch.Generator().manual_seed(seed)).to(dt); c=torch.cat([torch.zeros_like(e),e])
    for i,t in enumerate(sc.timesteps):
        g=net(torch.cat([x,x]),t.expand(2),encoder_hidden_states=c,return_dict=False)[0]; u,v=g.float().chunk(2); x=sc.step(u+7.0*(v-u),t,x.float(),return_dict=False)[0].to(dt); log('step',i) if i%5==0 or i<2 else 0
    del net; gc.collect(); torch.save(x,out[:-4]+'.pt')
    vae=TripoSGVAEModel.from_pretrained(W+'vae',torch_dtype=torch.float32).eval(); z=vae.post_quant(x.float())
    for b in vae.decoder.blocks[:-1]: z=b(z)
    D=vae.decoder
    def f(p):
        o=[]; 
        for i in range(0,len(p),60000): q=D.proj_query(vae.embedder(torch.from_numpy(p[i:i+60000]).float()[None])); o.append(-D.proj_out(D.norm_out(D.blocks[-1](q,encoder_hidden_states=z)))[0,:,0].numpy())
        return np.concatenate(o)
    from scipy import ndimage as nd; from skimage.measure import marching_cubes
    B=1.005; ax=lambda n:np.linspace(-B,B,n+1); n=64; g=ax(n); V=f(np.stack(np.meshgrid(g,g,g,indexing='ij'),-1).reshape(-1,3)).reshape(n+1,n+1,n+1); log('coarse',V.min(),V.max())
    while n<256:   # only look closely near the surface
        near=nd.binary_dilation((V>0)!=nd.maximum_filter(V>0,3),iterations=1)|nd.binary_dilation((V>0)!=nd.minimum_filter(V>0,3),iterations=1); n*=2; g=ax(n); U=nd.zoom(V,(n+1)/V.shape[0],order=1); M=np.zeros((n+1,)*3,bool); I=np.argwhere(near)*2
        for dx in(-1,0,1):
            for dy in(-1,0,1):
                for dz in(-1,0,1): J=(I+[dx,dy,dz]).clip(0,n); M[J[:,0],J[:,1],J[:,2]]=True
        I=np.argwhere(M); U[M]=f(np.stack([g[I[:,0]],g[I[:,1]],g[I[:,2]]],-1)); V=U; log('level',n,len(I))
v,fa,_,_=marching_cubes(V,0,spacing=(2*B/n,)*3); v-=B
import trimesh; me=trimesh.Trimesh(v,fa[:,::-1]); parts=me.split(only_watertight=False); me=max(parts,key=lambda q:len(q.faces)) if len(parts)>1 else me; me.export(out); log('done',me.vertices.shape,me.bounds.tolist(),me.is_watertight,'volume',me.volume)
