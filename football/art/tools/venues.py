# three more stadiums on the same measured pitch: a rough plan of each (new surroundings, relit grass, the painted goal kept) for the painter
import math, random, json, sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
W,H,K=1792,720,3; X0,HZ,HC,F,SN=83,-161.5,5.04,3045,167.8; L,D=9.3,10.0; GZ=(3.2,6.8); GH=2.0; TOP=334
SC=lambda Z:1/(1/SN+Z/F); pr=lambda X,Z,h=0:(X0+X*SC(Z),HZ+HC*SC(Z)-h*SC(Z))
A=Image.open('out/stadium.png').convert('RGB')
def goalmask():
    im=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(im); a,z=GZ; n,f,nt,ft=pr(L,a),pr(L,z),pr(L,a,GH),pr(L,z,GH); bn,bf,btn,btf=pr(L+1.2,a),pr(L+1.2,z),pr(L+.6,a,GH),pr(L+.6,z,GH)
    for q in((nt,ft,f,n),(nt,btn,bn,n),(ft,btf,bf,f),(btf,btn,bn,bf),(nt,ft,btf,btn)): d.polygon([(x*2,y*2) for x,y in q],fill=255)
    return im.resize((W,H)).filter(ImageFilter.MaxFilter(13)).filter(ImageFilter.GaussianBlur(1.5))
def goal():                                       # white posts and net lifted off the painted picture
    a=np.asarray(A).astype(float); lo=a.min(2); loc=np.asarray(Image.fromarray(lo.astype('uint8')).filter(ImageFilter.GaussianBlur(7))).astype(float); al=np.clip((lo-loc-9)/38,0,1); al=np.maximum(al,np.clip((lo-205)/25,0,1)); m=np.asarray(goalmask())/255; return al*m
def ink(d,pts,w=2,c=(60,44,48)): d.line([(x*K,y*K) for x,y in pts],fill=c,width=int(w*K),joint='curve')
class P:
    def __init__(s,seed,sky): s.im=Image.new('RGB',(W*K,TOP*K),sky[0]); s.d=ImageDraw.Draw(s.im); s.R=random.Random(seed); s.sky=sky; n=TOP; [s.d.rectangle([0,y*K,W*K,(y+1)*K],fill=tuple(int(a+(b-a)*(y/n)) for a,b in zip(sky[0],sky[1]))) for y in range(n)]
    def poly(s,p,c): s.d.polygon([(x*K,y*K) for x,y in p],fill=c)
    def ell(s,x,y,a,b,c): s.d.ellipse([(x-a)*K,(y-b)*K,(x+a)*K,(y+b)*K],fill=c)
    def rect(s,x0,y0,x1,y1,c,r=0): s.d.rounded_rectangle([x0*K,y0*K,x1*K,y1*K],radius=r*K,fill=c)
    def line(s,a,b,w,c): s.d.line([(a[0]*K,a[1]*K),(b[0]*K,b[1]*K)],fill=c,width=max(1,int(w*K)))
    def fan(s,x,y,z=1.0,up=None):                 # one happy spectator, head and shoulders, y = the bottom
        R=s.R; sk=R.choice([(248,214,180),(236,186,144),(207,148,104),(150,97,63),(116,74,51)]); hr=R.choice([(46,32,28),(92,58,36),(30,24,28),(190,120,60),(228,190,110),(170,168,170)]); c=R.choice([(224,165,28),(200,53,42),(47,127,122),(239,227,200),(47,95,140),(226,112,58),(122,60,120),(90,150,70)])
        if up or (up is None and R.random()<.4): q=R.choice((-1,1)); s.line((x+q*8*z,y-14*z),(x+q*14*z,y-40*z),5*z,sk)
        s.rect(x-11*z,y-20*z,x+11*z,y,c,6*z); s.ell(x,y-29*z,10*z,10.5*z,sk); s.d.pieslice([(x-10.5*z)*K,(y-41*z)*K,(x+10.5*z)*K,(y-18*z)*K],178,362,fill=hr); s.ell(x-3.6*z,y-28*z,1.4*z,1.9*z,(30,20,20)); s.ell(x+3.6*z,y-28*z,1.4*z,1.9*z,(30,20,20)); s.d.pieslice([(x-4.5*z)*K,(y-28*z)*K,(x+4.5*z)*K,(y-20*z)*K],10,170,fill=(150,40,40))
    def out(s): return s.im.resize((W,TOP),Image.LANCZOS)
def harbour():
    p=P(5,((250,196,120),(252,222,170))); R=p.R; p.ell(1240,150,58,58,(255,236,170)); 
    for x,y,a in((420,40,130),(760,70,110),(1500,46,150),(1040,30,90)): p.ell(x,y,a,13,(244,150,110)); p.ell(x+50,y+12,a*.7,9,(236,128,112))
    p.poly([(0,176),(1792,176),(1792,TOP),(0,TOP)],(70,140,160)); 
    for i in range(70): x=R.uniform(0,1792); y=R.uniform(186,320); p.rect(x,y,x+R.uniform(20,70),y+3,R.choice([(250,204,140),(120,184,190),(48,110,136)]),1)
    p.poly([(1380,176),(1500,130),(1620,150),(1792,118),(1792,190),(1380,190)],(150,110,128)); p.poly([(1520,150),(1532,56),(1552,56),(1564,150)],(246,238,222)); p.poly([(1525,112),(1528,88),(1556,88),(1559,112)],(204,66,50)); p.rect(1528,36,1556,58,(255,226,130),3); p.poly([(1522,38),(1542,18),(1562,38)],(170,52,44))
    for i in range(7): x=1590+i*30; p.rect(x,112-R.uniform(0,20),x+24,160,R.choice([(236,170,110),(226,120,90),(240,214,170),(120,150,160)])); p.poly([(x-3,112),(x+12,84),(x+27,112)],(176,76,60))
    def boat(x,w,y,c,n,sail=None,z=1.0):
        if sail: p.line((x,y-20),(x,y-215*z),5,(110,74,52)); p.poly([(x+6,y-208*z),(x+6,y-62),(x+w*.42,y-70)],sail); p.poly([(x-6,y-190*z),(x-6,y-62),(x-w*.3,y-66)],tuple(int(v*.88) for v in sail))
        for i in range(n): p.fan(x-w/2+w*(i+.7)/(n+.4),y-22+R.uniform(-3,3)-(10 if i%2 else 0),1.12*z)
        p.poly([(x-w/2-16,y-36),(x+w/2+22,y-42),(x+w/2-10,y+16),(x-w/2+14,y+16)],c); p.poly([(x-w/2-16,y-36),(x+w/2+22,y-42),(x+w/2+18,y-32),(x-w/2-13,y-26)],(246,236,212)); 
        for k in range(3): p.ell(x-w*.25+k*w*.25,y-6,8,8,(60,46,50)); p.ell(x-w*.25+k*w*.25,y-6,4,4,c)
    boat(300,240,262,(66,120,140),7,(244,226,190),.9); boat(640,220,256,(196,84,60),6,(236,150,90),.9); boat(960,230,262,(222,166,60),7,(246,238,220),.86)
    boat(170,250,326,(200,66,52),7,None,1.1); boat(480,260,330,(236,186,80),8,None,1.1); boat(800,250,328,(60,130,120),7,None,1.1); boat(1090,190,322,(120,80,120),5,None,1.05)
    for i in range(5): q=[(120+i*250+t*25,96+math.sin(t/10*math.pi)*22) for t in range(11)]; [p.poly([(x,y),(x+15,y+1),(x+7,y+19)],[(200,53,42),(224,165,28),(47,127,122),(240,228,200)][k%4]) for k,(x,y) in enumerate(q[:-1])]
    for x,y in((1330,70),(1400,96),(1290,110),(700,24)): ink(p.d,[(x-14,y-5),(x-5,y-9),(x,y),(x+6,y-9),(x+15,y-5)],2.4,(90,60,70))
    return p.out()
def clouds():
    p=P(9,((92,170,214),(206,234,236))); R=p.R
    for i in range(26): x=R.uniform(0,1792); y=R.uniform(230,334); r=R.uniform(40,92); p.ell(x,y+24,r*1.3,r*.62,(214,226,238)); p.ell(x,y+10,r*1.2,r*.55,(252,250,244))
    for x,y,r in((1330,60,60),(1420,72,44),(1640,40,64)): p.ell(x,y,r*1.5,r*.4,(250,248,242))
    C=[((206,60,50),(246,232,204)),((232,168,40),(200,84,50)),((60,136,130),(246,226,170)),((122,70,140),(240,170,90)),((226,110,60),(250,240,220)),((70,110,170),(236,200,90))]
    def balloon(x,y,r,c,n,z=1.0):
        a,b=c; bw=r*.95; by=y+r*1.62
        for k in(-.62,-.2,.2,.62): p.line((x+k*r*.8,y+r*.74),(x+k*bw*.7,by-6),2,(120,86,60))
        p.ell(x,y,r,r*1.04,a); p.poly([(x-r*.86,y+r*.5),(x+r*.86,y+r*.5),(x+r*.4,y+r*1.12),(x-r*.4,y+r*1.12)],a)
        for k,w in((-.56,.2),(0,.24),(.56,.2)): p.ell(x+k*r,y,r*w*.8,r*1.02*(1-abs(k)*.28),b); p.poly([(x+(k-w*.7)*r,y+r*.5),(x+(k+w*.7)*r,y+r*.5),(x+k*r*.5+r*.06,y+r*1.1),(x+k*r*.5-r*.06,y+r*1.1)],b)
        for i in range(n): p.fan(x-bw/2+bw*(i+.5)/n,by+4+(i%2)*3,z)
        p.poly([(x-bw*.62,by-4),(x+bw*.62,by-4),(x+bw*.5,by+34*z),(x-bw*.5,by+34*z)],(176,120,66)); p.rect(x-bw*.66,by-8,x+bw*.66,by+3,(140,90,50),3)
        for i in range(5): p.line((x-bw*.5+i*bw*.25,by+4),(x-bw*.45+i*bw*.225,by+32*z),1.6,(140,90,50))
    balloon(330,66,56,C[2],3,.95); balloon(590,54,60,C[3],4,.95); balloon(850,70,56,C[5],3,.95); balloon(1060,46,52,C[0],3,.9)
    balloon(205,128,92,C[0],5,1.25); balloon(462,140,90,C[1],5,1.25); balloon(722,132,92,C[4],5,1.25); balloon(966,146,84,C[2],4,1.2); balloon(1360,86,44,C[1],3,.8); balloon(1560,120,60,C[3],3,.95); balloon(1730,80,50,C[5],3,.85)
    for i in range(12): x=R.uniform(0,1792); r=R.uniform(44,80); p.ell(x,336,r*1.4,r*.42,(255,253,247))
    return p.out()
def roof():
    p=P(13,((28,34,82),(116,82,140))); R=p.R; p.ell(1300,66,36,36,(252,238,190)); p.ell(1288,60,32,32,(48,46,100))
    for i in range(60): p.ell(R.uniform(0,1792),R.uniform(0,120),1.8,1.8,(250,240,200))
    for x in range(-10,1800,74): h=R.uniform(110,210); p.rect(x,h,x+72,TOP,R.choice([(60,56,112),(74,62,120),(52,52,100)])); [p.rect(x+10+a*20,h+14+b*26,x+20+a*20,h+28+b*26,(250,200,100) if R.random()<.5 else (84,74,130),1) for a in range(3) for b in range(6)]
    p.rect(1420,120,1476,190,(120,80,70),4); p.poly([(1412,122),(1448,92),(1484,122)],(90,60,64)); [p.line((x,188),(x,250),4,(80,56,62)) for x in(1426,1448,1470)]
    B=[(214,120,84),(120,140,150),(226,176,110),(170,96,104),(110,128,110)]
    for i,x in enumerate((-46,164,378,590,804,1010)):
        c=B[i%5]; p.rect(x,64+(i%3)*14,x+206,TOP,c); p.rect(x-5,56+(i%3)*14,x+211,72+(i%3)*14,tuple(int(v*.72) for v in c),2)
        for r,y in enumerate((176,262)):
            for q in range(2):
                X=x+14+q*98; p.rect(X,y-62,X+82,y+26,(255,214,120),6); p.rect(X,y-62,X+82,y-54,(110,64,60)); [p.fan(X+16+k*25+R.uniform(-3,3),y+24,1.12) for k in range(3)]
            p.rect(x+4,y+6,x+202,y+12,(70,46,58),2); p.rect(x+4,y+30,x+202,y+37,(70,46,58),2); [p.line((x+8+k*16,y+8),(x+8+k*16,y+34),2.2,(70,46,58)) for k in range(13)]
            if (i+r)%2: [p.poly([(x+20+k*28,y+37),(x+44+k*28,y+37),(x+42+k*28,y+58),(x+22+k*28,y+58)],R.choice([(224,165,28),(200,53,42),(240,228,200),(60,136,130)])) for k in range(6)]
    for a in range(9):
        x0=-40+a*215; q=[(x0+t*215/14,18+math.sin(t/14*math.pi)*34) for t in range(15)]; [p.line(q[k],q[k+1],2,(40,30,50)) for k in range(14)]; [p.ell(x,y+7,7,8.5,(255,226,130)) for x,y in q[1::2]]
    return p.out()
def relit(kind):                                   # the same painted grass in another light
    a=np.asarray(A).astype(np.float32)/255; h=np.asarray(A.convert('HSV')).astype(np.float32); green=np.clip((h[...,1]/255-.10)/.12,0,1)*((h[...,0]>28)&(h[...,0]<128)); lum=a@np.array([.3,.59,.11],np.float32); yy=np.mgrid[:H,:W][0]/H; xx=np.mgrid[:H,:W][1]/W
    if kind=='harbour': t=a*np.array([1.16,.98,.72]); k=.9
    elif kind=='clouds': t=np.stack([lum*.66+.05,lum*.96+.10,lum*.74+.16],-1); k=.9
    else: t=np.stack([lum*.26+.02,lum*.62+.06,lum*.56+.13],-1); k=1
    w=(green*k)[...,None]; o=a*(1-w)+t*w
    if kind=='roof':
        o=np.where(w<.5,o*np.array([.80,.80,1.0]),o); 
        for cx,cy,r in((.2,.72,.22),(.62,.78,.24),(.95,.62,.2)): g=np.exp(-(((xx-cx)/r)**2+((yy-cy)/(r*1.1))**2))[...,None]; o=o+(np.array([1.,.82,.42])*lum[...,None]*.9+.05)*g*.8
    return Image.fromarray((o.clip(0,1)*255).astype('uint8'))
TXT=dict(harbour="a football pitch floating in an old harbour at golden sunset. Behind the low coloured boards the spectators stand crowded in wooden fishing boats and sailing boats with patched sails, cheering, bunting between the masts, calm sea with golden reflections, a red and white lighthouse and a small town on the right",
 clouds="a football pitch flying high in the sky above the clouds. Behind the low coloured boards the spectators watch from the wicker baskets of many big striped hot-air balloons, cheering and waving, soft white cumulus clouds under and between them, bright turquoise morning sky",
 roof="a football pitch on a city rooftop at night. Behind the low coloured boards the spectators cheer from the lit balconies of old apartment houses with laundry hanging below the railings, strings of warm light bulbs across the sky, a crescent moon, a wooden water tower and glowing windows of the city on the right, deep indigo and violet night with warm yellow lamp light")
def plan(kind):
    o=relit(kind); bg=dict(harbour=harbour,clouds=clouds,roof=roof)[kind](); al=goal(); base=o.copy(); m=Image.new('L',(W,H),0); ImageDraw.Draw(m).rectangle([0,0,W,TOP-4],fill=255); m=m.filter(ImageFilter.GaussianBlur(1.5)); big=Image.new('RGB',(W,H)); big.paste(bg,(0,0)); base=Image.composite(big,base,m)
    tint=dict(harbour=(255,240,214),clouds=(252,252,250),roof=(214,214,240))[kind]; g=np.asarray(base).astype(float); w=al[...,None]; g=g*(1-w)+np.array(tint)*w; return Image.fromarray(g.clip(0,255).astype('uint8'))
if __name__=='__main__':
    J=[]
    for k in TXT:
        f=plan(k); f.save(f'guide/v_{k}.png'); f.crop((0,0,W,448)).save(f'guide/vt_{k}.png')
        J=[dict(name=f'v_{k}',w=W,h=448,seed=5,refs=[f'guide/vt_{k}.png','guide/vstyle.png'],prompt=f"Image 1 is a rough plan. Image 2 shows the painting style to copy: hand-painted watercolor and ink on rough paper with visible pigment blooms and fine dark ink outlines. Repaint image 1 as a finished watercolor and ink illustration of {TXT[k]}. Every spectator is different, with a warm friendly cartoon face, dot eyes and an open smile. Keep exactly the position of the white goal with its net, the white pitch lines, the coloured boards and the grass bands of image 1, and the places of all big shapes. Side view. No players, no ball, no text, no letters.")]; json.dump(J,open(f'jv_{k}.json','w'))
    Image.open('out/stadium.png').convert('RGB').crop((420,60,1060,444)).save('guide/vstyle.png')
    o=Image.new('RGB',(1344,540*3))
    for i,k in enumerate(TXT): o.paste(Image.open(f'guide/v_{k}.png').resize((1344,540)),(0,540*i))
    o.save('out/k.png')
