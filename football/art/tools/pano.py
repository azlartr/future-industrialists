# plan of half a pitch, true to scale; the other half is its mirror image. The centre line stands at x=92.
# camera: horizon y=-173.5, 5.04 m up; S = pixels per metre at a depth Z (0 near touchline, 10 far)
from PIL import Image, ImageDraw, ImageFilter
import random, math
W,H=1792,720; K=3; X0=92; HZ=-173.5; HC=5.04; F=3045; SN=167.8; L=9.3; D=10.0; GZ=(3.2,6.8); GH=2.0
def SC(Z): return 1/(1/SN+Z/F)
def pr(X,Z,h=0): s=SC(Z); return (X0+X*s, HZ+HC*s-h*s)
def make():
    im=Image.new('RGB',(W*K,H*K),'#a9d3ea'); d=ImageDraw.Draw(im); R=random.Random(11)
    P=lambda pts:[(x*K,y*K) for x,y in pts]
    poly=lambda pts,c:d.polygon(P(pts),fill=c)
    line=lambda a,b,w,c='#fbf8ee':d.line(P([a,b]),fill=c,width=max(1,int(w*K)))
    ell=lambda x,y,a,b,c:d.ellipse(P([(x-a,y-b),(x+a,y+b)]),fill=c)
    for x,y,r in((300,34,46),(380,26,60),(470,40,44),(1240,44,50),(1330,30,70),(1430,48,48)): ell(x,y,r*1.6,r*.5,'#f6f5ec')
    for x in range(980,1840,78):
        r=66+R.random()*46; ell(x,214,r,r*1.15,R.choice(['#3f7a35','#5c9438','#2f6638','#d0a82c']))
        for _ in range(7): ell(x+R.uniform(-r,r)*.7,214+R.uniform(-r,r)*.8,6,6,'#c8352a')
    # grandstand: deep red roof, dark inside, a lively mixed crowd
    poly([(0,58),(1010,58),(1062,96),(0,96)],'#a8301f'); poly([(0,96),(1030,96),(1030,322),(0,322)],'#33272f')
    SK=['#e9b690','#c98f68','#8d5a3e','#f0c8a4','#6b4330']; CL=['#e0a51c','#c8352a','#2f7f7a','#efe3c8','#2f5f8c','#e2703a','#7a2f3a','#4f9438']
    for row in range(5):
        y=134+row*37; x=4
        while x<1016:
            z=R.uniform(1.05,1.6)*(1+row*.05); c=R.choice(CL); yy=y+R.uniform(-6,6)
            if R.random()<.12: x+=R.uniform(18,36); continue
            if R.random()<.3:
                for q in(-1,1): line((x+q*6*z,yy+10*z),(x+q*R.uniform(9,14)*z,yy-R.uniform(8,16)*z),4*z,R.choice(SK))
            d.rounded_rectangle(P([(x-9*z,yy+5*z),(x+9*z,yy+34*z)]),radius=7*z*K,fill=c)
            ell(x,yy-z,6.5*z,7*z,R.choice(SK)); d.pieslice(P([(x-7*z,yy-9.5*z),(x+7*z,yy+5*z)]),180,360,fill=R.choice(['#2e2320','#5a3826','#1f1a1c','#a8672f',c]))
            if R.random()<.09: line((x+8*z,yy+8),(x+12*z,yy-28),2.5,'#6b5140'); poly([(x+12*z,yy-30),(x+38*z,yy-26),(x+12*z,yy-13)],R.choice(CL[:3]))
            x+=R.uniform(18,28)*z*.9
    for x in(60,300,540,780,1016): poly([(x,96),(x+11,96),(x+11,322),(x,322)],'#e6dcc6')
    for i,x in enumerate(range(150,1000,170)): line((x,58),(x,12),4,'#6a4a3c'); poly([(x,12),(x+50,21),(x,38)],['#e0a51c','#c8352a','#2f7f7a'][i%3])
    for x in(1120,1600): poly([(x,30),(x+10,30),(x+10,330),(x,330)],'#7c7f88'); d.rounded_rectangle(P([(x-40,2),(x+50,40)]),radius=5*K,fill='#f6eccb')
    for i,x in enumerate(range(-68,W,176)): poly([(x,316),(x+172,316),(x+172,352),(x,352)],['#c8352a','#f0e4c8','#2f7f7a','#e0a51c'][i%4])
    # grass, wide mowing bands
    poly([(0,350),(W,350),(W,H),(0,H)],'#3f8a34'); q=1.55
    for k in range(-1,9,2): poly([pr(k*q,D+1.2),pr(k*q+q,D+1.2),pr(k*q+q,-1.6),pr(k*q,-1.6)],'#58a53b')
    lay=Image.new('RGBA',im.size,(0,0,0,0)); e=ImageDraw.Draw(lay)
    e.polygon(P([(0,640),(700,655),(1300,628),(W,560),(W,H),(0,H)]),fill=(14,58,46,125)); e.polygon(P([(0,430),(700,400),(1250,410),(1120,520),(500,560),(0,560)]),fill=(196,220,84,95)); e.polygon(P([(0,350),(W,350),(W,372),(0,372)]),fill=(16,50,46,120))
    lay=lay.filter(ImageFilter.GaussianBlur(9*K)); im.paste(lay,(0,0),lay); d=ImageDraw.Draw(im)
    globals()['d']=d
    def gl(A,B,w=.075,n=24):   # a painted field line, w metres wide
        (xa,za),(xb,zb)=A,B; ln=math.hypot(xb-xa,zb-za); nx,nz=-(zb-za)/ln*w/2,(xb-xa)/ln*w/2*1.5
        d.polygon(P([pr(xa+nx,za+nz),pr(xb+nx,zb+nz),pr(xb-nx,zb-nz),pr(xa-nx,za-nz)]),fill='#fbf8ee')
    gl((-1,0),(L,0)); gl((-1,D),(L,D)); gl((L,0),(L,D)); gl((0,0),(0,D)); b=3.0
    gl((L-b,1.5),(L-b,D-1.5)); gl((L-b,1.5),(L,1.5)); gl((L-b,D-1.5),(L,D-1.5))
    c=[(1.7*math.sin(t/60*math.pi*2),D/2+1.7*math.cos(t/60*math.pi*2)) for t in range(61)]
    for i in range(60): gl(c[i],c[i+1])
    for X in(0,L-2.2): x,y=pr(X,D/2); ell(x,y,11,5,'#fbf8ee')
    for Z in(0,D): x,y=pr(L,Z); line((x,y),(x,y-SC(Z)*.9),4,'#e8dcc0'); poly([(x,y-SC(Z)*.9),(x-34,y-SC(Z)*.8),(x,y-SC(Z)*.62)],'#c8352a')
    # goal: 3.6 m wide, 2 m high, 1.2 m deep
    a,z=GZ; N=lambda X,Z,h:pr(X,Z,h); n,f,nt,ft=N(L,a,0),N(L,z,0),N(L,a,GH),N(L,z,GH); bn,bf,btn,btf=N(L+1.2,a,0),N(L+1.2,z,0),N(L+.6,a,GH),N(L+.6,z,GH)
    poly([n,f,bf,bn],'#2f7a34')
    mix=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
    def net(a,b,c,e,nx,ny):
        for i in range(nx+1): line(mix(a,b,i/nx),mix(c,e,i/nx),1.7,'#f3f1e6')
        for i in range(ny+1): line(mix(a,c,i/ny),mix(b,e,i/ny),1.7,'#f3f1e6')
    net(btf,btn,bf,bn,14,12); net(ft,btf,f,bf,5,12); net(nt,btn,n,bn,6,12); net(ft,nt,btf,btn,14,3)
    for p,q,w in((btn,bn,4),(btf,bf,3),(btn,btf,3),(ft,f,10),(nt,n,14)): line(p,q,w,'#fbf8ee' if w>4 else '#d8d4c6')
    line((nt[0]+6,nt[1]),(ft[0]-4,ft[1]),12)
    return im.resize((W,H),Image.LANCZOS)
if __name__=='__main__': make().save('guide/pano.png'); print({k:tuple(round(v) for v in pr(*p)) for k,p in dict(n=(L,GZ[0]),f=(L,GZ[1]),nt=(L,GZ[0],GH),ft=(L,GZ[1],GH),bn=(L+1.2,GZ[0]),btn=(L+.6,GZ[0],GH),near=(L,0),far=(L,D)).items()})
