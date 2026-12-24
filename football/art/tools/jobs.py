# frame jobs for one character: jobs.py girl|jad|keeper -> jc_NAME.json
import sys,json
from PIL import Image
import numpy as np
who=sys.argv[1]; L=dict(girl="the girl from image 2: long copper-red ponytail with a green hair band swinging behind her, freckles",jad="the boy from image 2: dark brown skin, very short black flat-top hair, white sweatband around his forehead",keeper="the goalkeeper boy from image 2: sandy blond hair, backwards brick-red cap, big white and orange goalkeeper gloves")[who]
U="long-sleeved soft green shirt with brick-red collar, black shorts, white socks, black shoes" if who=='keeper' else "mustard yellow shirt with green collar and green sleeve trim, faded teal shorts, white socks, red canvas shoes"
im=Image.open(f'out/r_{who}.png').convert('RGB'); a=np.asarray(im).astype(int); m=(a[...,2]-np.maximum(a[...,0],a[...,1]))<60; ys,xs=np.where(m); box=(max(0,xs.min()-14),max(0,ys.min()-14),min(640,xs.max()+15),min(640,ys.max()+15)); c=im.crop(box); w=round(c.width/16)*16; h=round(c.height/16)*16; c.resize((w,h)).save(f'guide/ref_{who}.png')
smile="big open happy smile"; M=dict(slide="determined face with clenched teeth",trip="surprised open mouth, falling forward off balance",sad="sad disappointed face, mouth turned down, looking down",idle="small confident smile",kdive="determined face, body stretched flat in the air, both arms reaching forward",kjump="determined face, jumping, both arms stretched straight up",kidle="focused face, crouching ready with both hands open in front",kstep="focused face, both hands open in front",kcatch="proud smile, both arms bent in front hugging something to his chest",kick3="determined open mouth",joy1="huge laughing smile, both arms raised high in the air",joy2="huge laughing smile, both arms raised high in the air")
F=['kidle','kstep','kjump','kdive','kcatch','run0','run2','run4','run6','kick1','kick3','kick5','joy1','sad'] if who=='keeper' else ['joy1','joy2','slide','trip','sad']
J=[]
for n in F:
    Image.open(f'guide/{n}.png').resize((512,512),Image.LANCZOS).save(f'guide/s_{n}.png')
    J.append(dict(name=f'{who}_{n}',w=512,h=512,seed=4,refs=[f'guide/s_{n}.png',f'guide/ref_{who}.png'],prompt=f"Image 1 is a rough colour-block pose guide. Image 2 is a character reference for looks only; ignore its pose. Repaint image 1 as {L}, in the same hand-painted ink and watercolor cartoon style with a dark ink outline, small dot eyes and rosy cheeks. Same clothes as image 2: {U}. Expression: {M.get(n,smile)}. Keep exactly the pose, limb angles, size, position and side view of image 1. Exactly two arms and two legs, as drawn in image 1. No ball, no ground, no shadow. The background is one completely flat solid blue colour."))
json.dump(J,open(f'jc_{who}.json','w')); print(who,len(J),(w,h))
