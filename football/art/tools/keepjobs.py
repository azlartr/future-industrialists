# dives, jumps and catches of the two goalkeepers, each after its own reference picture -> jc_keep.json, and the refs of all children -> guide/ref_NAME.png
import json, os, sys, numpy as np
from PIL import Image
import cast as C, joy as Y, pose as Q
from pose2 import M
def ref(n,src):
    if not os.path.exists(src): return False
    im=Image.open(src).convert('RGB'); a=np.asarray(im).astype(int); m=(a[...,2]-np.maximum(a[...,0],a[...,1]))<60; ys,xs=np.where(m); c=im.crop((max(0,xs.min()-14),max(0,ys.min()-14),min(640,xs.max()+15),min(640,ys.max()+15))); c.resize((round(c.width/16)*16,round(c.height/16)*16)).save(f'guide/ref_{n}.png'); return True
if __name__=='__main__':
    print({w:ref(w,'out/puffs_run0.png' if w=='puffs' else f'out/r_{w}.png') for w in('big','bob','spike2','puffs','jad2','girl2')}); 
    if os.path.exists('guide/ref_spike2.png'): Image.open('guide/ref_spike2.png').save('guide/ref_spike.png')
    T=dict(keeper=("the goalkeeper boy from image 2: sandy blond hair, backwards brick-red cap, big white and orange goalkeeper gloves","small dot eyes and rosy cheeks"),puffs=("the goalkeeper girl from image 2: deep dark brown skin, two big round black afro puffs on top of her head, pink-purple hair band, big bright eyes, big white and orange goalkeeper gloves","the same face as image 2"))
    X=dict(kdive="determined face, body stretched flat in the air, both arms reaching forward",kjump="determined face, jumping, both arms stretched straight up",kidle="focused face, crouching ready with both hands open in front",kstep="focused face, both hands open in front",kcatch="proud smile, both arms bent in front of the chest",joy1="huge laughing smile, both arms raised high in the air",sad="sad disappointed face, mouth turned down, looking down, both feet on the ground")
    J=[]
    for f in ('kidle','kdive','kjump','kcatch','sad','joy1','kstep'):
        for w in ('puffs','keeper'):
            g=f'guide/ks_{w}_{f}.png'; p=Q.JOY[1] if f=='joy1' else M[f]
            if w=='puffs': Y.guide(g,p,(116,70,48),1.0,1.0,C.puffs,True); Image.open(g).resize((512,512),Image.LANCZOS).save(g)
            else: Image.open(f'guide/{f}.png').resize((512,512),Image.LANCZOS).save(g)
            J.append(dict(name=f'{w}_{f}',w=512,h=512,seed=4,refs=[g,f'guide/ref_{w}.png'],prompt=f"Image 1 is a rough colour-block pose guide. Image 2 is a character reference for looks only; ignore its pose. Repaint image 1 as {T[w][0]}, in the same hand-painted ink and watercolor cartoon style with a dark ink outline, {T[w][1]}. Same clothes as image 2: long-sleeved soft green shirt with brick-red collar, black shorts, white socks, black shoes. Expression: {X[f]}. Keep exactly the pose, limb angles, size, position and side view of image 1. Exactly two arms and two legs, as drawn in image 1. No ball, no ground, no shadow. The background is one completely flat solid blue colour."))
    json.dump(J,open('jc_keep.json','w')); print([j['name'] for j in J])
    o=Image.new('RGB',(320*7,320))
    for i,f in enumerate(('kidle','kdive','kjump','kcatch','sad','joy1','kstep')): o.paste(Image.open(f'guide/ks_puffs_{f}.png').resize((320,320)),(320*i,0))
    o.save('out/k.png')
