# a friendlier crowd for the stand: a plan at 1.5x of the strip x 0-1060, y 88-344 of the stadium picture
from PIL import Image, ImageDraw
import random
S=3; k=1.5; W,H=1584,384; R=random.Random(23)
a=Image.open('out/pano_a.png').convert('RGB').crop((0,88,1056,344)).resize((W,H),Image.LANCZOS); a.save('guide/stand_ref.png')
im=a.resize((W*S,H*S)); d=ImageDraw.Draw(im); E=lambda x,y,a,b,c:d.ellipse([(x-a)*S,(y-b)*S,(x+a)*S,(y+b)*S],fill=c)
d.rectangle([0,20*S,1500*S,363*S],fill='#33272f')
SK=['#eeb98f','#cf9468','#96613f','#f4cda8','#744a33']; HR=['#2e2320','#5a3826','#1f1a1c','#a8672f','#d9a13e','#7a2f1f','#8a8a8a']; CL=['#e0a51c','#c8352a','#2f7f7a','#efe3c8','#2f5f8c','#e2703a','#7a2f3a','#4f9438','#d97fa0']
for row in range(4):
    y=84+row*78; x=14+row%2*22
    while x<1496:
        z=R.uniform(.92,1.18); c=R.choice(CL); sk=R.choice(SK); h=R.choice(HR); yy=y+R.uniform(-9,9)
        if R.random()<.07: x+=30; continue
        up=R.random()
        if up<.42:
            for q in((-1,1) if up<.28 else (R.choice((-1,1)),)): d.line([((x+q*15*z)*S,(yy+30*z)*S),((x+q*24*z)*S,(yy-4*z)*S),((x+q*21*z)*S,(yy-22*z)*S)],fill=sk,width=int(8*z*S),joint='curve'); E(x+q*21*z,yy-25*z,5.5*z,5.5*z,sk)
        d.rounded_rectangle([(x-19*z)*S,(yy+18*z)*S,(x+19*z)*S,(yy+84*z)*S],radius=int(14*z*S),fill=c)
        g=R.random(); E(x,yy-4*z,18.5*z,19*z,h)
        if g<.4: E(x-15*z,yy+8*z,7*z,16*z,h); E(x+15*z,yy+8*z,7*z,16*z,h)
        E(x,yy+3*z,15*z,15.5*z,sk); d.pieslice([(x-16*z)*S,(yy-17*z)*S,(x+16*z)*S,(yy+3*z)*S],180,360,fill=h)
        for q in(-1,1): E(x+q*5.5*z,yy+2*z,1.7*z,2.3*z,'#1c1416'); E(x+q*9.5*z,yy+7.5*z,3.4*z,2.4*z,'#e58a6f')
        d.pieslice([(x-5.5*z)*S,(yy+2.5*z)*S,(x+5.5*z)*S,(yy+13*z)*S],0,180,fill='#7a1f22')
        if R.random()<.11: d.line([((x+24*z)*S,(yy+20)*S),((x+30*z)*S,(yy-40)*S)],fill='#6b5140',width=4*S); d.polygon([((x+30*z)*S,(yy-44)*S),((x+66*z)*S,(yy-34)*S),((x+30*z)*S,(yy-20)*S)],fill=R.choice(CL[:3]))
        x+=R.uniform(36,45)*z
for x in(83*0+58,300,540,780): d.rectangle([(x-9)*k*S,18*S,(x+3)*k*S,364*S],fill='#dcd2be')
o=im.resize((W,H),Image.LANCZOS); m=a.crop((1494,0,W,H)); o.paste(m,(1494,0)); o.save('guide/stand.png')
