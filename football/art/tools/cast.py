# guides and jobs for children who must not look alike: each has a head shape, hair, skin and build of their own
import math, json, numpy as np
from PIL import Image, ImageDraw
import pose as Q
from pose2 import M
S=2
def guide(path,skin,build,head,keeper=False):
    Q.SK=skin; Q.SKd=tuple(int(v*.78) for v in skin); p=dict(M['idle']); y=(222,166,34); tr=(40,110,64)
    Q.Y,Q.Yd,Q.T,Q.Td,Q.R,Q.Rd=(222,166,34),(178,128,26),(98,140,134),(66,100,98),(198,44,40),(146,30,32)
    if keeper: Q.Y=(70,150,84); Q.Yd=(54,118,66); Q.T=(44,44,50); Q.Td=(30,30,36); Q.R=(52,50,56); Q.Rd=(38,36,42)
    Q.draw(p,path); im=Image.open(path).convert('RGB').resize((1280,1280),Image.LANCZOS); d=ImageDraw.Draw(im)
    hip=(300,p['y']); lean=p['lean']; neck=Q.pt(hip,180-lean,128); hd=Q.pt(neck,180-lean*.4,44)
    d.rectangle([0,0,1280,(neck[1]-1)*S],fill=Q.BLUE)
    if build!=1:                                                      # a broader child: the whole body stretched sideways around the hip
        b=im.crop((0,int((neck[1]-1)*S),1280,1280)); w=int(1280*build); b=b.resize((w,b.height),Image.LANCZOS); o=Image.new('RGB',(1280,1280),Q.BLUE); o.paste(b,(int(300*S-300*S*build),int((neck[1]-1)*S))); im=o; d=ImageDraw.Draw(im)
    E=lambda x,y,a,b,c:d.ellipse([(hd[0]+x-a)*S,(hd[1]+y-b)*S,(hd[0]+x+a)*S,(hd[1]+y+b)*S],fill=c); P=lambda pts,c:d.polygon([((hd[0]+x)*S,(hd[1]+y)*S) for x,y in pts],fill=c)
    P([(-16,30),(14,30),(12,60),(-20,60)],skin); head(E,P,skin); im.resize((640,640),Image.LANCZOS).save(path)
INK=(24,16,16); RED=(120,24,28)
def big(E,P,k):
    h=(62,38,26); E(-6,-14,62,54,h); E(8,6,58,50,k); E(16,34,42,24,k); P([(-46,-48),(-20,-66),(30,-64),(58,-38),(62,-20),(-50,-18)],h); E(-40,8,12,15,k); P([(16,-14),(34,-17),(34,-10),(16,-7)],INK); P([(46,-17),(60,-14),(60,-8),(46,-10)],INK); E(26,2,4,5,INK); E(52,2,4,5,INK); E(60,14,10,8,(214,140,96)); P([(26,28),(56,26),(50,40),(32,40)],RED); E(8,22,14,11,(226,124,92))
def bob(E,P,k):
    h=(26,24,34); E(-6,-8,58,54,h); P([(-64,-10),(-20,-30),(2,-10),(0,52),(-58,50)],h); E(14,4,42,42,k); P([(-34,-50),(10,-62),(48,-44),(58,-10),(-20,-10)],h); 
    for x in(18,46): E(x,6,14,14,(196,52,60)); E(x,6,10.5,10.5,(252,236,214)); E(x+2,7,3.4,4.6,INK)
    P([(26,28),(44,28),(38,33),(30,33)],RED); E(6,26,8,6,(240,150,130))
def spike(E,P,k):
    h=(236,188,84); E(-4,-14,50,48,h); E(10,2,43,46,k); P([(-22,16),(50,10),(38,50),(14,52)],k); E(-28,8,11,14,k)
    P([(-54,16),(-64,-8),(-52,-12),(-64,-36),(-44,-38),(-46,-64),(-22,-56),(-12,-82),(10,-62),(30,-80),(38,-56),(60,-62),(54,-36),(64,-26),(46,-18),(30,-30),(22,-14),(4,-30),(-8,-10),(-26,-20),(-34,10)],h)
    P([(12,-12),(30,-13),(30,-8),(12,-8)],(120,80,30)); P([(42,-12),(53,-10),(53,-6),(42,-8)],(120,80,30)); E(22,3,5,8,INK); E(46,3,4.5,8,INK); P([(52,8),(64,18),(52,20)],tuple(int(v*.94) for v in k)); P([(22,28),(48,22),(44,34),(30,38)],RED); E(4,20,10,7,(226,130,98))
def puffs(E,P,k):
    h=(34,24,26); E(-50,-52,32,32,h); E(30,-66,28,28,h); E(-4,-12,52,50,h); E(12,4,44,46,k); E(-32,10,11,13,k); P([(-46,-34),(-20,-54),(36,-52),(54,-28),(50,-20),(-44,-18)],h); P([(-52,-26),(-46,-38),(56,-34),(56,-24)],(176,74,150)); P([(16,-12),(30,-14),(30,-10),(16,-8)],INK); P([(42,-14),(52,-12),(52,-8),(42,-10)],INK); E(24,3,5,6,INK); E(47,3,5,6,INK); P([(20,26),(50,24),(40,42),(26,42)],(250,248,240)); E(6,22,10,8,(150,70,56))
def braids(E,P,k):
    h=(52,32,28); 
    for x,y,r in((-56,-34,17),(-72,-26,17),(-90,-22,16),(-107,-24,15),(-122,-30,13)): E(x,y,r,r,h)
    for x,y,r in((-52,2,17),(-66,14,17),(-82,22,16),(-98,26,15),(-112,26,12)): E(x,y,r,r,h)
    E(-122,-30,7,14,(228,120,40)); E(-112,26,7,13,(228,120,40)); E(-4,-12,53,50,h); E(10,4,43,44,k); E(-30,10,11,14,k); P([(-46,-30),(0,-58),(8,-58),(-30,-10)],h); P([(8,-58),(48,-44),(56,-16),(46,-26),(20,-40)],h)
    P([(12,-16),(32,-19),(33,-11),(12,-9)],INK); P([(43,-18),(56,-14),(55,-8),(43,-11)],INK); E(23,3,6,8,INK); E(48,3,5.5,8,INK); P([(50,2),(66,14),(50,18)],tuple(int(v*.93) for v in k)); P([(22,29),(46,27),(42,37),(28,38)],(250,248,240)); E(4,20,11,8,(214,116,88))
def ears(E,P,k):
    h=(96,58,36); E(-2,-14,47,45,h); E(8,0,42,46,k); E(6,-26,40,18,h); P([(-44,-24),(48,-30),(52,-14),(-10,-16),(-28,6)],h); E(-36,4,21,25,k); E(-36,4,11,15,(214,136,104)); E(18,32,24,16,k)
    P([(14,-8),(28,-12),(28,-8),(14,-4)],h); P([(44,-12),(54,-9),(54,-5),(44,-8)],h); E(22,4,4,5,INK); E(48,4,4,5,INK); E(56,12,9,8,(238,170,136)); P([(46,4),(66,8),(65,14),(45,10)],(248,226,196)); P([(20,24),(52,22),(46,38),(28,40)],RED); P([(30,24),(36,24),(36,30),(30,30)],(250,248,240)); E(4,20,10,8,(240,150,120))
# the first two children again, with faces of their own
def locks(E,P,k):
    h=(34,24,26); E(-6,-16,50,46,h); P([(-32,-46),(42,-46),(48,-4),(44,26),(26,52),(2,50),(-18,28)],k); E(8,-4,40,46,k); E(-30,8,12,15,k)
    for i,(x,y,a) in enumerate(((-54,-6,-24),(-46,18,-14),(-58,-32,-44),(-38,-60,-70),(-14,-72,-88),(12,-74,-100),(36,-62,-124),(-30,-34,-50),(50,-44,-136))):
        c,s_=math.cos(math.radians(a)),math.sin(math.radians(a)); P([(x-c*16-s_*7,y-s_*-16-c*7),(x-c*16+s_*7,y-s_*-16+c*7),(x+c*18+s_*7,y+s_*-18+c*7),(x+c*18-s_*7,y+s_*-18-c*7)],h)
    P([(-48,-30),(46,-40),(52,-22),(-20,-14)],h); P([(10,-10),(28,-12),(28,-8),(10,-6)],INK); P([(42,-12),(52,-10),(52,-6),(42,-8)],INK); E(20,3,4,5,INK); E(46,3,4,5,INK); E(48,16,11,8,(100,58,38)); P([(20,32),(48,29),(44,35),(26,37)],(150,60,52))
def pony(E,P,k):
    h=(206,92,34); 
    for x,y,r in((-66,-52,20),(-88,-40,21),(-106,-20,20),(-116,4,17),(-112,26,12)): E(x,y,r,r,h)
    E(-52,-46,10,10,(58,150,86)); E(-4,-10,54,54,h); E(12,6,43,42,k); P([(-14,20),(56,16),(40,46),(16,50)],k); E(-30,12,11,13,k); P([(-50,-34),(-10,-62),(40,-56),(58,-22),(34,-34),(8,-18),(-20,2),(-46,0)],h)
    E(22,2,8,9,(250,250,246)); E(47,2,7,9,(250,250,246)); E(25,3,5,6,(52,120,70)); E(49,3,4.5,6,(52,120,70)); E(57,12,5,4,(244,170,140)); P([(22,27),(48,25),(42,37),(28,38)],(250,248,240)); E(8,18,12,8,(240,140,116))
if __name__=='__main__':
    guide('guide/c_big.png',(222,168,120),1.3,big); guide('guide/c_bob.png',(248,212,178),.92,bob); guide('guide/c_spike.png',(200,142,100),.9,spike); guide('guide/c_puffs.png',(116,70,48),1.05,puffs,True)
    # clothes only: the reference picture without its head, so that no face is copied
    for src,dst,cy in(('out/idle.png','guide/ref_clothes.png',262),('out/r_keeper.png','guide/ref_kclothes.png',262)):
        im=Image.open(src).convert('RGB'); a=np.asarray(im).copy(); a[:cy]=a[4,4]; b=a.astype(int); m=(b[...,2]-np.maximum(b[...,0],b[...,1]))<60; ys,xs=np.where(m); c=Image.fromarray(a).crop((xs.min()-14,ys.min()-14,xs.max()+15,min(640,ys.max()+15))); w=round(c.width/16)*16; h=round(c.height/16)*16; c.resize((w,h)).save(dst)
    D=dict(big="a big, chubby, broad-shouldered boy: very round wide face with full cheeks and a soft double chin, thick straight black eyebrows, broad round nose, small gap between his front teeth, short straight dark brown hair cut in a flat fringe, olive skin, thick arms and legs, proud confident grin",
     bob="a small, slight girl: heart-shaped face, narrow almond eyes behind big round red glasses, tiny button nose, small shy closed smile, very smooth shiny jet-black bob haircut with a perfectly straight fringe, light skin, thin arms and legs",
     spike="a tall, lanky ten-year-old boy with a sweet boyish cartoon face: long oval face, slightly pointed chin, small upturned nose, big friendly eyes, thin light brown eyebrows, wide cheeky lopsided grin with a dimple, messy golden-blond hair sticking up in soft short tufts, light brown skin",
 puffs="a sporty girl goalkeeper: oval face with high cheekbones, big bright round eyes with long lashes, wide nose, very wide toothy laugh, black curly hair tied in two big round afro puffs on top of her head, pink-purple hair band, deep dark brown skin")
    J=[]
    for w,t in D.items():
        k=w=='puffs'; J.append(dict(name='r_'+w,w=640,h=640,seed=11,refs=[f'guide/c_{w}.png','guide/ref_kclothes.png' if k else 'guide/ref_clothes.png'],prompt=f"Image 1 is a rough colour-block guide. Image 2 shows only the clothes and the painting technique. Repaint image 1 as a finished hand-painted cartoon character in ink and watercolor with a dark ink outline and visible pigment texture: {t}. A clearly individual face with its own shape, eyes, nose and mouth. Clothes exactly as in image 2. Keep the head shape, hair silhouette, body build, pose, size, position and side view of image 1. Exactly two arms and two legs. No ball, no ground, no shadow, no text. The background is one completely flat solid blue colour."))
    json.dump(J,open('/tmp/jcast_all.json','w')); print(len(J))
    o=Image.new('RGB',(1280,320))
    for i,w in enumerate(D): o.paste(Image.open(f'guide/c_{w}.png').resize((320,320)),(320*i,0))
    o.save('out/k.png')
    guide('guide/c_jad2.png',(128,79,55),.97,locks); guide('guide/c_girl2.png',(250,208,176),.96,pony)
    D2=dict(jad2="a tall slim boy with a calm, thoughtful look: long oval face, high forehead, almond eyes looking ahead, wide rounded nose, full lips in a gentle closed smile, black hair in many short thick dreadlocks standing up and falling back, small gold stud in his ear, dark brown skin",
     girl2="a lively, mischievous girl: small round face with a little pointed chin, very big round green eyes with thick lashes, turned-up nose, a sprinkle of freckles, laughing mouth with one missing front tooth, long wavy copper-red hair in a high ponytail with a green band, light skin")
    t0=J[0]['prompt']; d0=D['big']
    for w,t in D2.items(): J.append(dict(name='r_'+w,w=640,h=640,seed=11,refs=[f'guide/c_{w}.png','guide/ref_clothes.png'],prompt=t0.replace(d0,t)))
    json.dump(J,open('/tmp/jcast_all.json','w')); print(len(J))
    o=Image.new('RGB',(640,320))
    for i,w in enumerate(D2): o.paste(Image.open(f'guide/c_{w}.png').resize((320,320)),(320*i,0))
    o.save('out/k.png')
    guide('guide/c_braids.png',(226,170,126),1.0,braids); guide('guide/c_ears.png',(246,200,164),.94,ears); J=[]
    D3=dict(braids="a strong athletic girl: square jaw, thick dark straight eyebrows, big dark almond eyes, straight strong nose, confident closed-lip-corner grin showing teeth, very dark brown hair parted in the middle and tied in two long thick braids flying out behind her, each with an orange ribbon at the end, warm olive skin",
     ears="a small wiry funny boy: egg-shaped head, very short light brown buzz-cut hair, huge round ears sticking out, small close-set dot eyes, short button nose with a sticking plaster across it, huge open laugh with a wide gap between the two front teeth, fair skin")
    for w,t in D3.items(): J.append(dict(name='r_'+w,w=640,h=640,seed=11,refs=[f'guide/c_{w}.png','guide/ref_clothes.png'],prompt=t0.replace(d0,t)))
    json.dump(J,open('jcast3.json','w')); o=Image.new('RGB',(640,320))
    for i,w in enumerate(D3): o.paste(Image.open(f'guide/c_{w}.png').resize((320,320)),(320*i,0))
    o.save('out/k2.png')
