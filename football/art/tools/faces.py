# rough colour plans of 30 more heads, five to a sheet, each with its own face shape, features and hair -> guide/h_N.png, jh_N.json
# the teams are named after fruit; faces are described only by what they look like
import json, math
from PIL import Image, ImageDraw
CW,CH,S,Z=256,288,4,1.12; BLUE=(37,99,235); INK=(26,18,18)
class C:
    def __init__(s,d,i,skin): s.d=d; s.ox=(i*CW+138); s.oy=128; s.k=skin
    def e(s,x,y,a,b,c): s.d.ellipse([(s.ox+(x-a)*Z)*S,(s.oy+(y-b)*Z)*S,(s.ox+(x+a)*Z)*S,(s.oy+(y+b)*Z)*S],fill=c)
    def p(s,pts,c): s.d.polygon([((s.ox+x*Z)*S,(s.oy+y*Z)*S) for x,y in pts],fill=c)
    def l(s,pts,w,c): s.d.line([((s.ox+x*Z)*S,(s.oy+y*Z)*S) for x,y in pts],fill=c,width=int(w*Z*S),joint='curve')
sh=lambda c,k:tuple(int(max(0,min(255,v*k))) for v in c)
def face(q,w=44,h=46,jaw=0,nose='round',eye='dot',ec=INK,brow=(4,INK),mouth='open',ear=1,cheek=1):
    k=q.k; q.p([(-20,30),(12,30),(12,60),(-22,60)],sh(k,.9)); q.e(8,0,w,h,k)
    if jaw>0: q.p([(8-w*.9,10),(8+w*.96,8),(8+w*.72,h*.82+jaw),(8-w*.4,h*.9+jaw)],k); q.e(14,h*.72+jaw*.6,w*.62,h*.3,k)
    if jaw<0: q.p([(8-w*.7,14),(8+w*.96,8),(8+w*.5,h+8),(8+w*.1,h+10)],k)
    q.e(-w+10,10,11*ear,14*ear,k); q.e(-w+11,10,6*ear,8*ear,sh(k,.8))
    X=8+w*.93
    dict(round=lambda:q.e(X+2,14,9,8,sh(k,.92)),button=lambda:q.e(X-2,14,5.5,5,sh(k,.92)),long=lambda:q.p([(X-8,-2),(X+10,17),(X-6,20)],sh(k,.95)),wide=lambda:q.e(X-2,15,12,8,sh(k,.9)),up=lambda:q.p([(X-6,4),(X+9,9),(X-4,18)],sh(k,.95)))[nose]()
    for x,z in((22,1),(46,.86)):
        if eye=='dot': q.e(x,2,4*z,6*z,ec)
        elif eye=='big': q.e(x,1,9*z,10.5*z,(252,250,244)); q.e(x+2,2,5.4*z,6.6*z,ec); q.e(x+2.6,2.4,2.6*z,3.4*z,INK)
        elif eye=='almond': q.p([(x-10*z,3),(x-3*z,-4),(x+4*z,-5),(x+10*z,-1),(x+4*z,5),(x-4*z,6)],(252,250,244)); q.e(x+1,0,4.4*z,5*z,ec)
        elif eye=='soft': q.l([(x-7*z,1),(x-2*z,-3),(x+4*z,-3),(x+8*z,1)],3,INK); q.e(x+1,2,4.2*z,5*z,ec)
        b,c=brow; q.l([(x-9*z,-14),(x,-17),(x+8*z,-14)],b,c)
    if cheek: q.e(10,20,11,8,tuple(int(a*.55+b*.45) for a,b in zip(k,(226,92,78))))
    m=h*.62+jaw*.4
    dict(open=lambda:(q.p([(22,m-6),(48,m-9),(43,m+7),(30,m+9)],(120,26,30)),q.p([(24,m-6),(47,m-8),(45,m-3),(26,m-1)],(252,250,244))),grin=lambda:q.p([(20,m-4),(49,m-8),(43,m+5),(28,m+7)],(252,250,244)),smile=lambda:q.l([(22,m-4),(32,m+2),(46,m-5)],3,INK),smirk=lambda:q.l([(28,m+1),(40,m),(48,m-7)],3,INK),gap=lambda:(q.p([(22,m-6),(48,m-9),(43,m+7),(30,m+9)],(120,26,30)),q.e(32,m-3,4,4,(252,250,244)),q.e(42,m-4,4,4,(252,250,244))))[mouth]()
def cap(q,c,w=50,h=50,front=-14,back=18): q.e(-4,-12,w+3,h,c); return lambda k:(q.e(10,6,40,42,k))
def bust(q): q.p([(-62,100),(-52,74),(-26,58),(14,58),(36,72),(46,100)],(224,168,36)); q.l([(-25,55),(-14,64),(0,67),(12,62),(15,55)],10,(46,128,72))
def curls(q,pts,c):
    for x,y,r in pts: q.e(x,y,r,r,c)
def ring(cx,cy,a,b,t0,t1,n,r): return [(cx+a*math.cos(math.radians(t0+(t1-t0)*i/(n-1))),cy-b*math.sin(math.radians(t0+(t1-t0)*i/(n-1))),r) for i in range(n)]
BLK=(28,24,28); DBR=(52,34,28); BRN=(98,62,40); LBR=(158,106,62); BLD=(230,190,104)
fr=lambda q,c,y=-26:q.p([(-44,-6),(-46,-34),(-10,-58),(34,-56),(56,-30),(54,y),(20,y+4),(-20,y+2),(-30,8)],c)
def k(name,skin,desc,hair,**f): return dict(name=name,skin=skin,desc=desc,hair=hair,f=f)
SH=[
 [k('coco1',(98,60,42),"a girl with deep brown skin, neat black cornrows running back into thin braids with yellow and white beads at the ends, oval face, big bright eyes, wide joyful open smile",lambda q:(q.e(-4,-12,50,48,BLK),[q.l([(40-i*14,-48+abs(i-2)*3),(-20-i*7,-40+i*14),(-54-i*3,-6+i*13)],5,(60,46,44)) for i in range(4)],[q.l([(-44,-10+i*12),(-66,14+i*10)],9,BLK) for i in range(4)],[q.e(-68,18+i*10,6,6,(240,196,60) if i%2 else (250,246,236)) for i in range(4)]),w=42,h=47,nose='wide',eye='big',ec=(60,36,24),mouth='open'),
  k('coco2',(132,84,58),"a stocky boy with brown skin, round full face, very short black hair with a razor line on the side, thick eyebrows, broad nose, big toothy grin",lambda q:(q.e(-2,-12,49,46,BLK),q.l([(-36,-20),(-14,-26)],3,(132,84,58))),w=48,h=46,nose='wide',eye='dot',brow=(6,BLK),mouth='grin'),
  k('coco3',(74,46,36),"a tall boy with very dark brown skin, long narrow face, high rounded black afro hair, thin eyebrows, calm eyes, gentle closed smile",lambda q:curls(q,ring(-2,-26,44,38,-20,205,15,20)+[(-6,-34,46)],BLK),w=39,h=50,jaw=3,nose='wide',eye='almond',ec=(50,30,22),mouth='smile'),
  k('oran1',(250,214,184),"a boy with fair skin and wavy chestnut brown hair falling over his forehead, thin green round glasses, long nose, shy smile, long oval face",lambda q:(q.e(-4,-14,53,50,BRN),fr(q,BRN,-18),q.e(-46,14,12,18,BRN)),w=41,h=48,jaw=4,nose='long',eye='dot',mouth='smile'),
  k('oran2',(253,222,200),"a girl with very fair pink skin, pale blond hair in a thick braid wrapped around her head like a crown, round face, blue eyes, small upturned nose, happy open mouth",lambda q:(q.e(-4,-10,52,50,BLD),fr(q,BLD,-22),curls(q,ring(2,-18,48,40,10,190,11,11),(212,168,84))),w=45,h=44,nose='up',eye='big',ec=(66,100,200),brow=(3,LBR),mouth='open')],
 [k('berr1',(248,216,180),"a boy with light skin and straight glossy black hair swept to one side over his forehead, slim face, dark brown eyes, small nose, cool half smile",lambda q:(q.e(-4,-13,52,50,BLK),q.p([(-46,8),(-48,-34),(-6,-62),(44,-52),(60,-20),(40,-30),(6,-34),(-22,-14),(-28,16)],BLK),q.p([(6,-56),(58,-40),(62,-6),(44,-24)],BLK)),w=41,h=47,jaw=-1,nose='button',eye='almond',ec=(60,38,28),mouth='smirk'),
  k('berr2',(250,220,188),"a girl with light skin, long straight black hair tied in a low side ponytail with a blue ribbon, soft round face, thin curved eyebrows, bright dark eyes, cheerful open smile",lambda q:(q.e(-4,-10,52,51,BLK),fr(q,BLK,-20),q.p([(-50,10),(-30,24),(-46,70),(-66,84),(-72,56)],BLK),q.e(-46,26,9,7,(60,96,190))),w=45,h=45,nose='button',eye='big',ec=(54,36,30),brow=(3,BLK),mouth='open'),
  k('berr3',(240,200,156),"a sturdy boy with warm beige skin, wide square face, black crew cut standing up like a brush, straight eyebrows, flat nose, big laugh with closed happy eyes",lambda q:(q.e(-2,-12,51,44,BLK),q.p([(-42,-30),(-36,-62),(46,-62),(54,-28)],BLK)),w=49,h=44,jaw=6,nose='wide',eye='soft',brow=(5,BLK),mouth='open'),
  k('berr4',(244,208,170),"a girl with light tan skin, short messy black pixie hair with one long blue-dyed strand, freckles on her nose, sharp chin, playful grin",lambda q:(q.e(-4,-12,51,49,BLK),q.p([(-46,14),(-52,-20),(-40,-56),(0,-66),(46,-56),(60,-22),(46,-34),(36,-16),(24,-34),(10,-14),(-4,-32),(-16,-8),(-26,20)],BLK),q.p([(30,-56),(58,-34),(54,2),(44,-28)],(62,104,200))),w=42,h=46,jaw=-1,nose='up',eye='almond',ec=(70,44,30),mouth='grin'),
  k('lemo1',(222,172,130),"a girl with olive skin wearing a neat smooth emerald green sports headscarf that covers all her hair and neck, oval face, big brown eyes, strong dark eyebrows, warm confident smile",lambda q:(q.e(-6,-6,58,60,(46,128,72)),q.p([(-50,20),(-30,62),(20,62),(38,42),(-10,30)],(46,128,72)),q.e(16,2,38,42,(222,172,130))),w=38,h=43,nose='round',eye='big',ec=(76,46,28),brow=(5,DBR),mouth='smile',ear=0)],
 [k('lemo2',(210,154,110),"a boy with tan skin, short neat wavy black hair faded at the sides, thick black eyebrows, long straight nose, square chin, bright confident grin",lambda q:(q.e(-2,-12,49,44,BLK),curls(q,ring(6,-34,40,20,0,180,8,15),BLK)),w=43,h=46,jaw=5,nose='long',eye='almond',ec=(58,36,26),brow=(7,BLK),mouth='grin'),
  k('lemo3',(232,184,142),"a small boy with light olive skin, round face, soft dark brown hair in a tousled bowl over his ears, big hazel eyes, tiny nose, two missing front teeth",lambda q:(q.e(-4,-12,55,52,DBR),fr(q,DBR,-14),q.e(-42,16,16,20,DBR)),w=46,h=43,nose='button',eye='big',ec=(130,96,44),brow=(4,DBR),mouth='gap',ear=.6),
  k('wate1',(196,130,92),"a girl with warm copper skin, very long straight black hair parted in the middle flowing behind her, small round green hair clip, high cheekbones, calm dark eyes, proud smile",lambda q:(q.e(-6,-10,53,52,BLK),q.p([(-52,-20),(-20,10),(-36,60),(-56,92),(-84,78),(-70,20)],BLK),q.p([(10,-60),(-30,-20),(-36,14),(-50,-10),(-40,-50)],BLK),q.p([(10,-60),(52,-40),(58,-14),(40,-34)],BLK),q.e(-30,-32,8,8,(70,150,84))),w=41,h=46,nose='long',eye='almond',ec=(48,30,24),mouth='smile'),
  k('wate2',(250,212,178),"a girl with light freckled skin, messy light brown hair in a loose top bun with stray curls, thick straight fringe, green eyes, wide laughing mouth",lambda q:(q.e(-4,-10,52,50,LBR),q.e(-18,-70,22,20,LBR),q.p([(-40,-6),(-46,-40),(0,-60),(46,-52),(58,-22),(54,-14),(-26,-14)],LBR),q.l([(-44,10),(-52,30)],4,LBR)),w=45,h=45,nose='button',eye='big',ec=(76,140,84),brow=(4,BRN),mouth='open'),
  k('wate3',(240,196,156),"a chubby-cheeked boy with tan skin, wavy sandy brown hair sticking out under a green baseball cap worn forwards, dimples, round nose, lopsided smile",lambda q:(q.e(-6,-4,53,46,LBR),q.p([(-54,-16),(-50,-46),(-10,-64),(34,-60),(56,-28),(54,-20)],(58,132,70)),q.p([(40,-34),(92,-26),(94,-16),(44,-18)],(40,104,54))),w=48,h=44,nose='round',eye='dot',mouth='smirk')],
 [k('grap1',(166,108,72),"a girl with warm brown skin, one very long thick black braid down her back with a purple tie, oval face, large dark eyes, graceful eyebrows, bright toothy smile",lambda q:(q.e(-6,-10,52,51,BLK),fr(q,BLK,-28),curls(q,[(-54,10,16),(-62,28,15),(-66,46,14),(-66,63,13),(-62,78,11)],BLK),q.e(-62,88,7,5,(150,80,190))),w=42,h=46,nose='round',eye='big',ec=(48,30,22),brow=(4,BLK),mouth='grin'),
  k('grap2',(146,94,62),"a lively boy with brown skin, thick wavy jet black hair in a high quiff, bushy eyebrows, big round nose, huge laughing open mouth",lambda q:(q.e(-4,-12,51,47,BLK),q.p([(-30,-44),(-10,-70),(30,-78),(62,-62),(58,-36),(30,-34)],BLK),q.e(44,-58,20,16,BLK)),w=43,h=47,jaw=2,nose='round',eye='dot',brow=(7,BLK),mouth='open'),
  k('grap3',(196,142,98),"a short boy with golden brown skin, wide face with soft cheeks, short straight black hair with a jagged fringe, small flat nose, narrow smiling eyes, sweet closed smile",lambda q:(q.e(-3,-12,53,47,BLK),q.p([(-44,2),(-46,-36),(0,-58),(46,-50),(58,-22),(46,-28),(34,-16),(22,-28),(8,-16),(-6,-28),(-20,-14),(-28,6)],BLK)),w=48,h=43,nose='wide',eye='soft',mouth='smile'),
  k('grap4',(208,156,112),"a girl with golden tan skin, chin-length wavy black hair with a small purple flower clip, heart-shaped face, button nose, dark sparkling eyes, open smile",lambda q:(q.e(-6,-8,56,53,BLK),q.e(-40,28,22,24,BLK),q.e(-28,42,16,12,BLK),fr(q,BLK,-24),[q.e(-26+8*math.cos(t),-34+8*math.sin(t),5,5,(180,110,210)) for t in(0,1.26,2.5,3.77,5)]),w=43,h=44,jaw=-1,nose='button',eye='big',ec=(56,34,26),mouth='open'),
  k('grap5',(178,122,84),"a serious boy with medium brown skin, neatly side-parted black hair, square black glasses, slim face, straight nose, small proud smile",lambda q:(q.e(-3,-13,50,48,BLK),q.p([(-44,-2),(-46,-36),(-14,-60),(-8,-46),(50,-46),(56,-26),(10,-30),(-24,-22),(-30,2)],BLK)),w=40,h=47,jaw=3,nose='long',eye='dot',mouth='smile')],
 [k('drag1',(206,148,104),"a boy with tan skin, big mop of springy brown curls falling over his forehead, dimpled cheeks, round nose, hazel eyes, cheeky open grin",lambda q:curls(q,ring(0,-24,46,32,-12,196,12,19)+[(-2,-28,42),(26,-34,17),(46,-28,14),(8,-32,16)],BRN),w=44,h=45,nose='round',eye='big',ec=(120,84,40),brow=(5,DBR),mouth='open'),
  k('drag2',(226,174,132),"a girl with light tan skin, long flowing wavy dark brown hair blowing back with a pink flower behind her ear, full lips, long eyelashes, sparkling smile",lambda q:(q.e(-6,-10,53,52,DBR),curls(q,[(-52,4,22),(-66,24,20),(-72,46,18),(-82,64,15),(-46,36,16)],DBR),fr(q,DBR,-28),q.e(-32,-10,11,11,(236,96,160)),q.e(-32,-10,4,4,(250,220,100))),w=42,h=46,nose='button',eye='big',ec=(70,44,28),mouth='grin'),
  k('drag3',(178,116,80),"a boy with copper brown skin, straight shoulder-length black hair held by a pink headband, strong wide cheekbones, wide nose, quiet confident smile",lambda q:(q.e(-4,-10,53,51,BLK),q.p([(-54,-8),(-22,10),(-24,58),(-58,62),(-62,20)],BLK),fr(q,BLK,-24),q.p([(-56,-28),(-52,-40),(58,-38),(58,-26)],(232,84,150))),w=46,h=45,jaw=4,nose='wide',eye='almond',ec=(44,28,22),mouth='smile'),
  k('drag4',(150,98,68),"a girl with brown skin, tight curly dark hair pulled up into one big fluffy puff on top with a green band, round forehead, small nose, laughing eyes, gap-toothed smile",lambda q:(q.e(-4,-10,50,48,DBR),curls(q,ring(-10,-72,22,16,0,360,9,14)+[(-10,-72,22)],DBR),q.e(-8,-54,20,6,(90,180,90))),w=44,h=46,nose='round',eye='big',ec=(56,34,24),mouth='gap'),
  k('pome1',(202,148,104),"a boy with tan skin, short tight dark brown curls, long oval face, thick eyebrows, long straight nose, light brown eyes, big friendly smile",lambda q:curls(q,ring(-2,-22,40,28,-4,192,14,12)+[(-2,-24,40)],DBR),w=41,h=48,jaw=3,nose='long',eye='almond',ec=(120,78,40),brow=(6,DBR),mouth='grin')],
 [k('pome2',(214,162,118),"a girl with golden olive skin, a huge cloud of loose dark brown curls around her head, red headband, heart-shaped face, bright eyes, joyful open smile",lambda q:(curls(q,ring(-10,-14,52,44,-50,215,16,22)+[(-10,-14,54)],DBR),q.p([(-50,-34),(-44,-44),(52,-40),(54,-30)],(204,52,48))),w=42,h=45,jaw=-1,nose='button',eye='big',ec=(84,52,30),brow=(4,DBR),mouth='open'),
  k('pome3',(168,114,78),"a wiry boy with brown skin, shaved black hair, big ears, very thick eyebrows, wide mouth with a mischievous smirk, bright eyes",lambda q:q.e(-1,-8,47,45,(66,50,46)),w=43,h=47,jaw=2,nose='round',eye='big',ec=(50,32,24),brow=(7,BLK),mouth='smirk',ear=1.35),
  k('pome4',(236,190,150),"a girl with light olive skin, wavy dark auburn hair in a high ponytail with a red band, long eyelashes, green-brown eyes, slightly curved nose, determined smile",lambda q:(q.e(-4,-12,51,49,(96,46,34)),fr(q,(96,46,34),-28),curls(q,[(-52,-48,17),(-68,-36,17),(-82,-18,16),(-88,2,14),(-86,20,11)],(96,46,34)),q.e(-42,-44,9,9,(204,52,48))),w=42,h=46,nose='long',eye='almond',ec=(110,110,60),mouth='smile'),
  k('pome5',(224,176,132),"a tall boy with light tan skin, curly golden brown hair short at the sides, green eyes, freckles, dimple in his chin, relaxed open smile",lambda q:(q.e(-3,-10,48,44,(150,98,52)),curls(q,ring(4,-36,38,20,-8,186,10,15)+[(4,-38,26)],(164,108,58))),w=42,h=48,jaw=4,nose='round',eye='big',ec=(96,140,80),brow=(5,BRN),mouth='open'),
  k('drag5',(236,188,144),"a sturdy boy with light tan skin, round face, short spiky dark hair combed forwards, small moustache of chocolate milk, squinting happy eyes, huge laugh",lambda q:(q.e(-3,-12,52,46,DBR),q.p([(-42,-6),(-46,-40),(-6,-62),(40,-60),(62,-36),(50,-34),(54,-20),(36,-30),(28,-18),(12,-32),(-4,-20),(-28,-8)],DBR)),w=48,h=45,nose='round',eye='soft',brow=(6,DBR),mouth='open')]]
def sheet(n):
    im=Image.new('RGB',(CW*5*S,CH*S),BLUE); d=ImageDraw.Draw(im)
    for i,c in enumerate(SH[n]):
        q=C(d,i,c['skin']); bust(q); late=c['name'] in('lemo1',)
        c['hair'](q); f=dict(c['f']); 
        # the face goes over the back of the hair, then the front of the hair is drawn again above the brow
        face(q,**f)
        lay=Image.new('RGBA',im.size,(0,0,0,0)); D=ImageDraw.Draw(lay); r=C(D,i,c['skin']); c['hair'](r); m=Image.new('L',im.size,0); M=ImageDraw.Draw(m); r2=C(M,i,255); w=f.get('w',44)
        # keep of it only the crown and what hangs behind the ear
        M.rectangle([i*CW*S,0,(i+1)*CW*S,(128-24*Z)*S],fill=255); M.rectangle([i*CW*S,0,(138+(-w+4)*Z+i*CW)*S,CH*S],fill=255 if c['name'] not in('lemo1',) else 0)
        if c['name']!='lemo1': im.paste(lay.convert('RGB'),(0,0),Image.composite(lay.getchannel('A'),Image.new('L',im.size,0),m))
        if c['f'].get('ear',1) and c['name'] not in('grap4','lemo3','drag3','wate1'): e=c['f'].get('ear',1); q.e(-w+10,10,11*e,14*e,c['skin']); q.e(-w+11,10,6*e,8*e,sh(c['skin'],.8))
        if c.get('over'): c['over'](q)
        if 'glasses' in c['desc']:
            g=(70,130,90) if 'green' in c['desc'] else INK
            for x,a in((22,13),(47,11)): d.ellipse([(q.ox+(x-a)*Z)*S,(q.oy-10*Z)*S,(q.ox+(x+a)*Z)*S,(q.oy+14*Z)*S],outline=g,width=int(3*S*Z))
            q.l([(-24,0),(9,0)],3,g)
    return im.resize((CW*5,CH),Image.LANCZOS)
if __name__=='__main__':
    for n in range(len(SH)):
        sheet(n).save(f'guide/h_{n}.png'); t='; '.join(f"{w}: {c['desc']}" for w,c in zip(('First from the left','Second','Third','Fourth','Fifth'),SH[n]))
        json.dump([dict(name=f'h_{n}',w=CW*5,h=CH,seed=6,refs=[f'guide/h_{n}.png','guide/facestyle.png'],prompt=f"Image 1 is a rough colour-block plan of five separate head-and-shoulder portraits of children in a row, side view facing right. Image 2 shows the painting style to copy, not the faces. Repaint image 1 as five finished hand-painted cartoon portraits in ink and watercolor with an even dark ink outline and visible pigment texture. {t}. All of them are about ten years old, charming, natural and dignified, each clearly a different person with an own head shape, eyes, nose and mouth. Keep the head shapes, hair silhouettes, skin colours, sizes and positions of image 1. Each wears a mustard yellow shirt with a plain round dark green collar. Nothing touches between the portraits. The background is one completely flat solid blue colour. No text.")],open(f'jh_{n}.json','w'))
    # style sample: two heads already painted
    a=Image.open('out/r_girl2.png').convert('RGB').crop((180,110,420,350)); b=Image.open('out/r_spike2.png').convert('RGB').crop((210,40,450,280)); o=Image.new('RGB',(480,240)); o.paste(a,(0,0)); o.paste(b,(240,0)); o.save('guide/facestyle.png')
    o=Image.new('RGB',(1280,288*6)); [o.paste(Image.open(f'guide/h_{n}.png'),(0,288*n)) for n in range(6)]; o.save('out/k.png')
