# several pictures (white ground) -> meshes with the open TripoSG weights, the network loaded once.   shapes.py out_dir tokens steps a.png b.png ...
import sys,time,gc,json,os,torch,numpy as np
sys.path[:0]=['/home/user/art3d/shim','/home/user/art3d/pc']; from PIL import Image; torch.set_num_threads(4); T=time.time(); log=lambda *a:print(round(time.time()-T),*a,flush=True)
from src.models.transformers import PartCrafterDiTModel
from src.models.autoencoders import TripoSGVAEModel
from src.schedulers import RectifiedFlowScheduler
from transformers import Dinov2Model, BitImageProcessor
from safetensors.torch import load_file
from decode import surface
W='/home/user/art3d/tsg/'; out=sys.argv[1]; tok,steps=int(sys.argv[2]),int(sys.argv[3]); src=sys.argv[4:]; REUSE='exact' not in src; src=[q for q in src if q!='exact'];   # exact: the slow, faithful way, for heads with thin locks
dt=torch.float32   # this processor multiplies much faster in full precision
os.makedirs(out,exist_ok=True); name=lambda p:os.path.splitext(os.path.basename(p))[0]; src=[p for p in src if not os.path.exists(f'{out}/{name(p)}.ply')]
def square(p):
    im=Image.open(p).convert('RGB'); a=np.asarray(im).astype(int); m=(255-a.min(2))>14; ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); s=int(max(x1-x0,y1-y0)*1.12); sq=Image.new('RGB',(s,s),'white'); sq.paste(im.crop((x0,y0,x1+1,y1+1)),((s-(x1-x0))//2,(s-(y1-y0))//2)); return sq
with torch.inference_mode():
    fe=BitImageProcessor.from_pretrained(W+'feature_extractor_dinov2'); d=Dinov2Model.from_pretrained(W+'image_encoder_dinov2',torch_dtype=torch.float32); E=[d(fe(square(p),return_tensors='pt').pixel_values).last_hidden_state.to(dt) for p in src]; del d; gc.collect(); log('pictures read',len(E))
    cfg={k:v for k,v in json.load(open(W+'transformer/config.json')).items() if k[0]!='_'}; cfg.update(enable_part_embedding=False,enable_local_cross_attn=True,enable_global_cross_attn=True,global_attn_block_ids=[])
    with torch.device('meta'): net=PartCrafterDiTModel(**cfg)
    w=load_file(W+'transformer/diffusion_pytorch_model.safetensors'); w={k:w.pop(k).to(dt) for k in list(w)}; r=net.load_state_dict(w,strict=False,assign=True); del w; gc.collect(); net.eval(); vae=TripoSGVAEModel.from_pretrained(W+'vae',torch_dtype=torch.float32).eval(); log('net in',r.missing_keys[:5],r.unexpected_keys[:5])
    for p,e in zip(src,E):
        sc=RectifiedFlowScheduler.from_pretrained(W+'scheduler'); sc.set_timesteps(steps); x=torch.randn((1,tok,cfg['in_channels']),generator=torch.Generator().manual_seed(1)).to(dt); c=torch.cat([torch.zeros_like(e),e])
        for i,t in enumerate(sc.timesteps):
            if i<4 or i%2==0 or not REUSE: g=net(torch.cat([x,x]),t.expand(2),encoder_hidden_states=c,return_dict=False)[0]; u,v=g.float().chunk(2); push=v-u
            else: v=net(x,t.expand(1),encoder_hidden_states=e,return_dict=False)[0].float()   # the push away from 'no picture' changes slowly: kept from the step before
            x=sc.step(v+6.0*push,t,x.float(),return_dict=False)[0].to(dt); log(name(p),'step',i) if i%3==0 or i>=steps-1 else 0
        np.save(f'{out}/{name(p)}.npy',x.float().numpy()); me,k=surface(vae,x,lambda *a:log(name(p),*a)); me.export(f'{out}/{name(p)}.ply'); log('done',name(p),len(me.faces),'parts',k)
