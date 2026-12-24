# rough colour-block puppet: exact poses for the painter to redraw. Angles in degrees from straight down, + is forward (right)
import math
from PIL import Image, ImageDraw
W=H=640; BLUE=(52,104,214)
SK=(232,150,105); SKd=(196,112,80); Y=(222,166,34); Yd=(178,128,26); T=(98,140,134); Td=(66,100,98); WH=(240,238,230); WHd=(196,194,196); R=(198,44,40); Rd=(146,30,32); HR=(66,40,30); G=(40,110,64)
def pt(o,a,l): a=math.radians(a); return (o[0]+math.sin(a)*l,o[1]+math.cos(a)*l)
def draw(p,path,ball=None,S=2):
    im=Image.new('RGB',(W*S,H*S),BLUE); d=ImageDraw.Draw(im); s=lambda q:(q[0]*S,q[1]*S)
    def limb(a,b,w1,w2,c):
        n=24
        for i in range(n+1): t=i/n; x=a[0]+(b[0]-a[0])*t; y=a[1]+(b[1]-a[1])*t; r=(w1+(w2-w1)*t)/2; d.ellipse([(x-r)*S,(y-r)*S,(x+r)*S,(y+r)*S],fill=c)
    hip=(p.get('x',300),p.get('y',372)); lean=p.get('lean',10); neck=pt(hip,180-lean,128); sh=pt(hip,180-lean,112)
    def leg(th,kn,ft,far):
        c=(SKd,Td,WHd,Rd) if far else (SK,T,WH,R); h=(hip[0]+(6 if far else -4),hip[1]); k=pt(h,th,92); a=pt(k,th-kn,92); m=pt(k,th-kn,34)
        limb(h,k,36,27,c[0]); limb(k,a,27,20,c[0]); limb(m,a,27,23,c[2]); q=pt(h,th,66); limb(h,q,66,62,c[1])
        t=th-kn+90+ft; toe=pt(a,t,38); heel=pt(a,t,-10); limb(heel,toe,30,25,c[3]); b0=pt(heel,t-90,11); b1=pt(toe,t-90,10); d.line([s(b0),s(b1)],fill=WHd,width=7*S)
    def arm(u,e,far,q=p.get('al',1)):
        c=(SKd,Yd) if far else (SK,Y); o=(sh[0]+(5 if far else -5),sh[1]+4); el=pt(o,u,58*q); w=pt(el,u+e,52*q); limb(o,el,24,20,c[0]); limb(el,w,20,16,c[0]); limb(w,pt(w,u+e,9),24,22,c[0]); limb(o,pt(o,u,38),36,40,c[1])
    arm(*p['armF'],True); leg(*p['legF'],True)
    limb(pt(hip,180-lean,4),sh,74,70,Y); 
    leg(*p['legN'],False); limb(pt(hip,180-lean,14),pt(hip,180-lean,30),78,76,Y)
    hd=pt(neck,180-lean*.4+p.get('head',0),44); limb(neck,hd,28,28,SK); limb(pt(neck,180-lean,-4),pt(neck,180-lean,-2),40,40,G)
    d.ellipse([(hd[0]-60)*S,(hd[1]-66)*S,(hd[0]+52)*S,(hd[1]+38)*S],fill=HR); d.ellipse([(hd[0]-34)*S,(hd[1]-42)*S,(hd[0]+54)*S,(hd[1]+50)*S],fill=SK); d.pieslice([(hd[0]-58)*S,(hd[1]-68)*S,(hd[0]+56)*S,(hd[1]+30)*S],180,350,fill=HR)
    d.ellipse([(hd[0]-34)*S,(hd[1]-6)*S,(hd[0]-10)*S,(hd[1]+22)*S],fill=(224,96,70))
    for x in(22,40): d.ellipse([(hd[0]+x-3)*S,(hd[1]-7)*S,(hd[0]+x+4)*S,(hd[1]+5)*S],fill=(20,14,14))
    d.pieslice([(hd[0]+14)*S,(hd[1]+8)*S,(hd[0]+42)*S,(hd[1]+34)*S],0,180,fill=(110,20,24))
    arm(*p['armN'],False)
    if ball: d.ellipse([(ball[0]-29)*S,(ball[1]-29)*S,(ball[0]+29)*S,(ball[1]+29)*S],fill=WH)
    im.resize((W,H),Image.LANCZOS).save(path)
A=dict
RUN=[A(y=380,legN=(42,12,18),legF=(-28,52,-20),armN=(-48,70),armF=(38,88)),
     A(y=392,legN=(26,38,8),legF=(-10,98,-20),armN=(-30,80),armF=(22,92)),
     A(y=378,legN=(0,18,6),legF=(26,112,-10),armN=(0,88),armF=(-8,86)),
     A(y=362,legN=(-28,8,-28),legF=(60,78,0),armN=(32,95),armF=(-42,72))]
RUN+=[{**r,'legN':r['legF'],'legF':r['legN'],'armN':r['armF'],'armF':r['armN']} for r in RUN]
KICK=[A(y=376,lean=2,legF=(24,14,8),legN=(-46,70,-10),armN=(40,40),armF=(-60,30)),
      A(y=386,lean=-4,legF=(8,16,2),legN=(-52,104,-24),armN=(52,30),armF=(-70,24)),
      A(y=382,lean=-10,legF=(-2,10,2),legN=(26,40,-28),armN=(10,40),armF=(20,40)),
      A(y=374,lean=-18,legF=(-10,6,-14),legN=(74,4,-22),armN=(-52,30),armF=(64,26)),
      A(y=372,lean=-14,legF=(-12,6,-18),legN=(98,10,-10),armN=(-66,26),armF=(74,22)),
      A(y=378,lean=0,legF=(-6,10,0),legN=(46,52,0),armN=(-34,40),armF=(40,50))]
if __name__=='__main__':
    for i,p in enumerate(RUN): draw(p,f'guide/run{i}.png')
    for i,p in enumerate(KICK): draw(p,f'guide/kick{i}.png')
    o=Image.new('RGB',(320*8,640))
    for i in range(8): o.paste(Image.open(f'guide/run{i}.png').resize((320,320)),(320*i,0))
    for i in range(6): o.paste(Image.open(f'guide/kick{i}.png').resize((320,320)),(320*i,320))
    o.resize((1600,400)).save('guide/sheet.png')
JOY=[A(y=410,lean=14,legN=(48,92,0),legF=(36,84,0),armN=(-60,20),armF=(-40,20)),
     A(y=330,lean=-6,legN=(24,70,-30),legF=(-30,60,-30),armN=(-142,-14),armF=(140,12),al=1.25),
     A(y=318,lean=-8,legN=(-28,72,-30),legF=(36,62,-30),armN=(-150,-10),armF=(148,8),al=1.25)]
def extra():
    for i,p in enumerate(JOY): draw(p,f'guide/joy{i}.png')
