# does the model code fit the weights and this version of the libraries? names, shapes, and one pass of a tiny random copy. Makes nothing
import sys,json,torch,time; sys.path[:0]=['/home/user/art3d/shim','/home/user/art3d/pc']; torch.set_num_threads(2)
from src.models.transformers import PartCrafterDiTModel
from src.models.autoencoders import TripoSGVAEModel
from src.schedulers import RectifiedFlowScheduler
from transformers import Dinov2Model, BitImageProcessor
from safetensors import safe_open
W='/home/user/art3d/tsg/'; ex=dict(enable_part_embedding=False,enable_local_cross_attn=True,enable_global_cross_attn=True,global_attn_block_ids=[])
def cfg(p): return {k:v for k,v in json.load(open(W+p+'/config.json')).items() if k[0]!='_'}
for n,C,p,e in(('net',PartCrafterDiTModel,'transformer',ex),('vae',TripoSGVAEModel,'vae',{})):
    c={**cfg(p),**e}
    with torch.device('meta'): m=C(**c)
    a={k:tuple(v.shape) for k,v in m.state_dict().items()}; f=safe_open(W+p+'/diffusion_pytorch_model.safetensors','pt'); b={k:tuple(f.get_slice(k).get_shape()) for k in f.keys()}
    print(n,len(a),len(b),'missing',[k for k in a if k not in b][:6],'extra',[k for k in b if k not in a][:6],'shape',[(k,a[k],b[k]) for k in a if k in b and a[k]!=b[k]][:4])
c={**cfg('transformer'),**ex}; print(c); t={**c,'num_layers':3,'width':128,'num_attention_heads':2,'cross_attention_dim':32}
net=PartCrafterDiTModel(**{k:v for k,v in t.items()}).to(torch.bfloat16).eval()
with torch.inference_mode():
    x=torch.randn(1,64,c['in_channels']).to(torch.bfloat16); e=torch.randn(2,9,32).to(torch.bfloat16); s=RectifiedFlowScheduler.from_pretrained(W+'scheduler'); s.set_timesteps(3)
    for q in s.timesteps: g=net(torch.cat([x,x]),q.expand(2),encoder_hidden_states=e,return_dict=False)[0]; u,v=g.float().chunk(2); x=s.step(u+7*(v-u),q,x.float(),return_dict=False)[0].to(torch.bfloat16)
    print('net pass',x.shape,bool(x.isfinite().all()),s.timesteps.tolist())
    v=cfg('vae'); print(v); small={**v}; small.update({k:w for k,w in dict(width_encoder=64,width_decoder=128,num_layers_encoder=1,num_layers_decoder=3,num_attention_heads=2).items() if k in v}); vae=TripoSGVAEModel(**small).eval(); z=vae.post_quant(torch.randn(1,64,v['latent_channels']))
    for b in vae.decoder.blocks[:-1]: z=b(z)
    D=vae.decoder; p=torch.rand(500,3)*2-1; q=D.proj_query(vae.embedder(p[None])); o=-D.proj_out(D.norm_out(D.blocks[-1](q,encoder_hidden_states=z)))[0,:,0]; r=vae.decode(torch.randn(1,64,v['latent_channels']),sampled_points=p[None]) if False else None; print('vae pass',o.shape,bool(o.isfinite().all()))
