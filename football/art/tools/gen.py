# usage: gen.py jobs.json   jobs: [{name,prompt,w,h,seed,steps,refs:[paths]}]; stage 1 encodes the text, stage 2 paints
import sys,json,torch,time,gc,os
from PIL import Image
from diffusers import Flux2KleinPipeline
torch.set_num_threads(4); P='/home/user/art/models/k'; jobs=json.load(open(sys.argv[1])); T=time.time()
def log(*a): print(round(time.time()-T),*a,flush=True)
with torch.inference_mode():
    pipe=Flux2KleinPipeline.from_pretrained(P,transformer=None,vae=None,torch_dtype=torch.bfloat16); log('text encoder in')
    em=[pipe.encode_prompt(prompt=j['prompt'],device='cpu')[0].clone() for j in jobs]; log('encoded',em[0].shape)
    del pipe; gc.collect()
    pipe=Flux2KleinPipeline.from_pretrained(P,text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16); log('painter in')
    pipe.vae.to(torch.float32) if os.environ.get('VAE32') else None
    for j,e in zip(jobs,em):
        kw={}
        if j.get('refs'): kw['image']=[Image.open(r).convert('RGB') for r in j['refs']]
        im=pipe(prompt_embeds=e,width=j['w'],height=j['h'],num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator('cpu').manual_seed(j.get('seed',1)),callback_on_step_end=lambda p,i,t,k:(log('  step',i),k)[1],**kw).images[0]
        im.save(f"out/{j['name']}.png"); log('done',j['name'])
