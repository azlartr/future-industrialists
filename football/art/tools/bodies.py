# headless bodies for the poses that need new art (goalkeepers and the celebration jump); any child's head is put on them later -> guide/b_*.png, jbody.json, rig_new.json
import json, numpy as np
from PIL import Image
import pose as Q, joy as Y
from pose2 import M
A=Q.A; KB=dict(kidle=(M['kidle'],1),kcatch=(M['kcatch'],1),
 kjump=(A(y=360,lean=4,legN=(20,50,-30),legF=(-20,46,-30),armN=(146,14),armF=(214,-12),al=1.15),1),
 kdive=(A(x=230,y=330,lean=78,legN=(-74,14,-40),legF=(-96,22,-40),armN=(92,6),armF=(112,2),al=1.2),1),
 joy1=(dict(Q.JOY[1],armN=(212,-14),armF=(150,14)),0),
 cheer=(A(y=384,lean=-4,legN=(16,10,0),legF=(-16,8,0),armN=(150,16),armF=(40,86)),0))
if __name__=='__main__':
    J=[]; R={}
    for n,(p,keep) in KB.items():
        sk=(250,208,176); skd=tuple(int(v*.78) for v in sk); col=(sk,skd,(70,150,84),(54,118,66),(44,44,50),(30,30,36),(52,50,56),(38,36,42),(70,150,84)) if keep else (sk,skd,(222,166,34),(178,128,26),(98,140,134),(66,100,98),(198,44,40),(146,30,32),None)
        b,neck,hd=Y.parts(p,sk,'back',col); f,_,_=Y.parts(p,sk,'front',col); o=Image.new('RGBA',(1280,1280),Q.BLUE+(255,)); o.alpha_composite(b); o.alpha_composite(f); o.convert('RGB').resize((640,640),Image.LANCZOS).save(f'guide/b_{n}.png'); R[n]=dict(neck=neck,hip=(p.get('x',300),p['y']),lean=p.get('lean',10))
        Image.open(f'guide/b_{n}.png').resize((512,512),Image.LANCZOS).save(f'guide/bs_{n}.png')
        cl="long-sleeved green goalkeeper shirt, black shorts, white goalkeeper gloves, white socks, black canvas shoes" if keep else "mustard yellow short-sleeved shirt with green sleeve trim and green collar, faded teal shorts, white socks, red canvas shoes, bare fair-skinned arms and hands"
        J.append(dict(name='b_'+n,w=512,h=512,seed=4,refs=[f'guide/bs_{n}.png','guide/ref_kclothes.png' if keep else 'guide/ref_clothes.png'],prompt=f"Image 1 is a rough colour-block plan of a paper puppet's body without a head: the head is a separate piece that is missing on purpose. Image 2 shows the clothes and the painting technique. Repaint image 1 as a finished headless puppet body in hand-painted ink and watercolor with an even dark ink outline and visible pigment texture. Clothes: {cl}. The shirt ends in an empty round collar with nothing above it. Keep exactly the pose, limb angles, size, position and side view of image 1. Exactly two arms and two legs. No head, no face, no ball, no ground, no shadow, no text. The background is one completely flat solid blue colour."))
    json.dump(J,open('jbody.json','w')); json.dump(R,open('rig_new.json','w')); print(R)
    o=Image.new('RGB',(320*6,320)); [o.paste(Image.open(f'guide/b_{n}.png').resize((320,320)),(320*i,0)) for i,n in enumerate(KB)]; o.save('out/k.png')
