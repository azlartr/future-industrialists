# celebration guide and job for every child, in that child's own build, painted after that child's own reference picture
import json, math, sys, numpy as np
from PIL import Image, ImageDraw
import pose as Q, cast as C
from pose2 import M
S=2
def parts(p,skin,which,colors):
    """draws only some parts of the pose guide on transparent"""
    im=Image.new('RGBA',(1280,1280),(0,0,0,0)); d=ImageDraw.Draw(im); sk,skd,Y,Yd,T,Td,R,Rd,sl=colors
    def limb(a,b,w1,w2,c):
        for i in range(25): t=i/24; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t; r=(w1+(w2-w1)*t)/2; d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=c)
    hip=(p.get('x',300),p.get('y',372)); lean=p.get('lean',10); sh=Q.pt(hip,180-lean,112); pt=Q.pt
    def leg(th,kn,ft,far):
        c=(skd,Td,Q.WHd,Rd) if far else (sk,T,Q.WH,R); h=(hip[0]+(6 if far else -4),hip[1]); k=pt(h,th,92); a=pt(k,th-kn,92); m=pt(k,th-kn,34); limb(h,k,36,27,c[0]); limb(k,a,27,20,c[0]); limb(m,a,27,23,c[2]); limb(h,pt(h,th,66),66,62,c[1]); t=th-kn+90+ft; limb(pt(a,t,-10),pt(a,t,38),30,25,c[3])
    def arm(u,e,far):
        q=p.get('al',1); c=(sl or skd,Yd) if far else (sl or sk,Y); o=(sh[0]+(5 if far else -5),sh[1]+4); el=pt(o,u,58*q); w=pt(el,u+e,52*q); limb(o,el,24,20,c[0]); limb(el,w,20,16,c[0]); limb(w,pt(w,u+e,9),26,24,(250,250,246) if sl else (skd if far else sk)); limb(o,pt(o,u,38),36,40,c[1])
    if 'back' in which: arm(*p['armF'],True); leg(*p['legF'],True); limb(pt(hip,180-lean,4),sh,74,70,Y); leg(*p['legN'],False); limb(pt(hip,180-lean,14),pt(hip,180-lean,30),78,76,Y)
    if 'front' in which: arm(*p['armN'],False)
    neck=pt(hip,180-lean,128); return im,neck,pt(neck,180-lean*.4+p.get('head',0),44)
def guide(path,p,skin,sx,sy,head,keeper=False):
    skd=tuple(int(v*.78) for v in skin); col=(skin,skd,(70,150,84),(54,118,66),(44,44,50),(30,30,36),(52,50,56),(38,36,42),(70,150,84)) if keeper else (skin,skd,(222,166,34),(178,128,26),(98,140,134),(66,100,98),(198,44,40),(146,30,32),None)
    b,neck,hd=parts(p,skin,'back',col); f,_,_=parts(p,skin,'front',col); X0,Y0=300,p.get('y',372)+190; t=lambda im:im.transform((1280,1280),Image.AFFINE,(1/sx,0,X0*S*(1-1/sx),0,1/sy,Y0*S*(1-1/sy)),Image.BICUBIC); nx,ny=X0+(neck[0]-X0)*sx,Y0+(neck[1]-Y0)*sy; hx,hy=hd[0]+nx-neck[0],hd[1]+ny-neck[1]
    o=Image.new('RGBA',(1280,1280),Q.BLUE+(255,)); o.alpha_composite(t(b)); d=ImageDraw.Draw(o)
    E=lambda x,y,a,b_,c:d.ellipse([(hx+x-a)*S,(hy+y-b_)*S,(hx+x+a)*S,(hy+y+b_)*S],fill=c); P=lambda pts,c:d.polygon([((hx+x)*S,(hy+y)*S) for x,y in pts],fill=c); d.line([(hx*S,(hy+22)*S if abs(p.get('lean',10))<60 else hy*S),(nx*S,ny*S)],fill=skin,width=30*S); head(E,P,skin); o.alpha_composite(t(f)); o.convert('RGB').resize((640,640),Image.LANCZOS).save(path)
WHO=dict(girl2=((250,208,176),.96,.94,C.pony),jad2=((128,79,55),.97,1.09,C.locks),big=((222,168,120),1.26,.97,C.big),bob=((248,212,178),.88,.86,C.bob),spike=((200,142,100),.9,1.12,C.spike))
if __name__=='__main__':
    J=[]
    for w,(sk,sx,sy,h) in WHO.items():
        guide(f'guide/j_{w}.png',Q.JOY[1],sk,sx,sy,h); Image.open(f'guide/j_{w}.png').resize((512,512),Image.LANCZOS).save(f'guide/js_{w}.png')
        J.append(dict(name=f'{w}_joy1',w=512,h=512,seed=4,refs=[f'guide/js_{w}.png',f'guide/ref_{w}.png'],prompt=f"Image 1 is a rough colour-block pose guide. Image 2 is the character reference; ignore its pose. Repaint image 1 as exactly the child from image 2, the same face shape, hair, nose, skin and body build, in the same hand-painted ink and watercolor cartoon style with a dark ink outline. The child is jumping for joy, overjoyed laughing face, both arms raised high in the air. Clothes: mustard yellow shirt with green collar and green sleeve trim, faded teal shorts, white socks, red canvas shoes. Keep exactly the pose, limb angles, size, position and side view of image 1. Exactly two arms and two legs. No ball, no ground, no shadow. The background is one completely flat solid blue colour."))
    for w,(sk,sx,sy,h) in WHO.items():
        guide(f'guide/d_{w}.png',M['sad'],sk,sx,sy,h); Image.open(f'guide/d_{w}.png').resize((512,512),Image.LANCZOS).save(f'guide/ds_{w}.png')
        J.append(dict(name=f'{w}_sad',w=512,h=512,seed=4,refs=[f'guide/ds_{w}.png',f'guide/ref_{w}.png'],prompt=f"Image 1 is a rough colour-block pose guide. Image 2 is the character reference; ignore its pose. Repaint image 1 as exactly the child from image 2, the same face shape, hair, nose, skin and body build, in the same hand-painted ink and watercolor cartoon style with a dark ink outline. The child stands with drooping shoulders and hanging arms, head bowed, sad disappointed face with a small downturned mouth and worried eyebrows. Clothes: mustard yellow shirt with green collar and green sleeve trim, faded teal shorts, white socks, red canvas shoes. Keep exactly the pose, limb angles, size, position and side view of image 1. Exactly two arms and two legs, both feet on the ground. No ball, no ground, no shadow. The background is one completely flat solid blue colour."))
    json.dump(J,open('jc_joy2.json','w')); k=[j for j in json.load(open('jc_keeper.json')) if j['name'].split('_')[1] in('kidle','kstep','kjump','kdive','kcatch','joy1')]; json.dump(k,open('jc_keeper.json','w')); print(len(J),len(k))
    o=Image.new('RGB',(1600,320))
    for i,w in enumerate(WHO): o.paste(Image.open(f'guide/d_{w}.png').resize((320,320)),(320*i,0))
    o.save('out/k.png')
