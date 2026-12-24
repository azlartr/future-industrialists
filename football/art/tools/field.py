# plans of the big pitches seen from higher up, true to scale. Half a pitch: the centre line at x=X0, the right goal at the end.
# S = pixels per metre at depth Z (0 near touchline, 22 far); a metre into the depth is about 0.6 of a metre sideways on the screen
from PIL import Image, ImageDraw, ImageFilter
import random, math, json, sys
L=20.0; D=22.0; SN=71.0; F=6969.0; HC=65.3; HZ=-3525.0; GZ=(8.6,13.4); GH=1.95; GD=1.5; TOP=228; X0=64; W,H=1824,976; K=2
def SC(Z): return 1/(1/SN+Z/F)
def pr(X,Z,h=0): s=SC(Z); return (X0+X*s, HZ+HC*s-h*s-TOP)
def plan(kind):
    R=random.Random(dict(grass=3,harbour=5,clouds=7,roof=9)[kind]); im=Image.new('RGB',(W*K,H*K)); d=ImageDraw.Draw(im); P=lambda q:[(x*K,y*K) for x,y in q]
    poly=lambda q,c:d.polygon(P(q),fill=c); ell=lambda x,y,a,b,c:d.ellipse(P([(x-a,y-b),(x+a,y+b)]),fill=c); line=lambda a,b,w,c:d.line(P([a,b]),fill=c,width=max(1,int(w*K)))
    G=lambda x0,z0,x1,z1,c:poly([pr(x0,z0),pr(x1,z0),pr(x1,z1),pr(x0,z1)],c)
    M=dict(grass=2.4,harbour=1.5,clouds=2.2,roof=1.7)[kind]; E=L+M+1.1          # how far the ground goes on past the lines
    # what lies around the pitch
    if kind=='grass':
        poly([(0,0),(W,0),(W,H),(0,H)],'#4c8f3a'); G(E,-4,E+1.7,D+3,'#b8643c'); 
        for z in range(24,-3,-1):
            for q in range(3): x,y=pr(E+2.3+q*1.3+R.uniform(-.3,.3),z+R.uniform(-.3,.3)); r=R.uniform(44,70); ell(x,y-22,r,r*.8,R.choice(['#3c7a34','#5b9a3a','#2f6a38','#8aa83a','#d6a72e'])); [ell(x+R.uniform(-r,r)*.6,y-22+R.uniform(-r,r)*.5,5,5,'#d0382c') for _ in range(5)]
    elif kind=='harbour':
        poly([(0,0),(W,0),(W,H),(0,H)],'#3f8fa0')
        for _ in range(170): x,y=R.uniform(0,W),R.uniform(0,H); ell(x,y,R.uniform(16,60),2.6,R.choice(['#f4cf86','#7cc0c0','#f7e2b0','#2f7488']))
        G(-3,-2,E+.35,D+3,'#7a4d30'); 
        for i in range(60): z=-1.9+i*.42; z<D+2 and G(-3,z,E+.2,z+.36,R.choice(['#b98553','#c6925d','#aa7748','#cf9f6a']))
        for z in range(-1,23,4): x,y=pr(E,z); d.rounded_rectangle(P([(x-9,y-44),(x+9,y+6)]),radius=6*K,fill='#6b4229'); ell(x,y-44,10,5,'#d9b98a')
        for x,z,c in((E+2.6,17,'#c8402f'),(E+3,6,'#2f6f9a')): a,b=pr(x,z); poly([(a-54,b-70),(a+4,b-108),(a+56,b-60),(a+50,b+58),(a,b+92),(a-52,b+52)],c); poly([(a-38,b-58),(a+4,b-84),(a+40,b-50),(a+36,b+46),(a,b+70),(a-38,b+42)],'#e2bd86'); [line((a-38,b+q),(a+38,b+q+6),9,'#8a5a36') for q in(-24,22)]
    elif kind=='clouds':
        poly([(0,0),(W,0),(W,H),(0,H)],'#7cc7e2')
        for _ in range(120): x,y=R.uniform(0,W),R.uniform(0,H); x,z=x,y; r=R.uniform(40,96); ell(x,z,r*1.4,r*.7,R.choice(['#fffdf6','#f1f6fb','#dbe9f4','#fff6e2']))
        q=[pr(-3,D+3)]+[pr(E+.4+.5*math.sin(i*1.7)+R.uniform(-.2,.2),D+3-i*.75) for i in range(37)]+[pr(-3,-3)]; poly([(x+10,y+16) for x,y in q],'#8a5f3c'); poly(q,'#5fae58')
        for i in range(30): x,y=pr(E+.7+R.uniform(-.2,.5),D+2.6-i*.85); r=R.uniform(26,46); ell(x+16,y+12,r*1.3,r*.7,'#fffdf6')
    else:
        poly([(0,0),(W,0),(W,H),(0,H)],'#23264e')
        for i in range(8):
            a,b=pr(E+2.6+(i%2)*1.6,24-i*3.4); poly([(a-70,b-60),(a+120,b-60),(a+130,b+70),(a-60,b+70)],R.choice(['#4a3f6e','#5c4a72','#3b3a68'])); [d.rectangle(P([(a-40+u*46,b-34+v*46),(a-18+u*46,b-8+v*46)]),fill='#ffd27a' if R.random()<.6 else '#6a5c86') for u in range(3) for v in range(2)]
        G(-3,-3,E+.9,D+3,'#8a5a52'); G(-3,-2.6,E+.5,D+3,'#b9a68e')
        for z in range(-1,24,3):
            x,y=pr(E+.55,z); line((x,y),(x,y-92),5,'#4a3a44'); ell(x,y-96,11,12,'#ffe08a')
        for x,z,c in((E-.15,2,'#c8643c'),(E-.1,19.5,'#c8643c'),(E-.1,17.8,'#3f7f8a')): a,b=pr(x,z); poly([(a-17,b-26),(a+17,b-26),(a+12,b+4),(a-12,b+4)],c); [ell(a+R.uniform(-15,15),b-40+R.uniform(-13,9),11,9,R.choice(['#3f8a4a','#5aa04c'])) for _ in range(6)]
    # the ground itself, each stadium with a pattern of its own
    lo,hi=dict(grass=('#3f8a34','#5fa83e'),harbour=('#558a38','#86a63e'),clouds=('#4ea660','#7fc877'),roof=('#1f6f78','#1f6f78'))[kind]; m=M
    if kind=='clouds': G(-3,-1.8,L+m,D+1.6,lo)
    else: G(-3,-1.2,L+m,D+1.6,lo)
    if kind=='grass':
        for k in range(-1,12,2): G(k*2.0,-1.2,min(k*2.0+2,L+m),D+1.6,hi)
    elif kind=='harbour':
        for i in range(-1,8):
            for j in range(-1,9):
                if (i+j)%2: G(max(-3,i*2.75),max(-1.2,j*2.75),min(L+m,i*2.75+2.75),min(D+1.6,j*2.75+2.75),hi)
    elif kind=='clouds':
        for k in range(12,0,-1):
            r=k*2.1; c=hi if k%2 else lo; q=[(r*math.cos(t/90*math.pi*2),11+r*math.sin(t/90*math.pi*2)) for t in range(91)]; q=[pr(max(-3,min(L+m,x)),max(-1.8,min(D+1.6,z))) for x,z in q]; poly(q,c)
    else:
        G(L-4.6,4.6,L,D-4.6,'#d9703f'); q=[(3*math.cos(t/60*math.pi*2),11+3*math.sin(t/60*math.pi*2)) for t in range(61)]; poly([pr(*a) for a in q],'#d9703f'); G(L,-1.2,L+m,D+1.6,'#2a5a86'); G(-3,-1.2,L+m,0,'#2a5a86'); G(-3,D,L+m,D+1.6,'#2a5a86')
    # soft light and shade over it
    lay=Image.new('RGBA',im.size,(0,0,0,0)); e=ImageDraw.Draw(lay); li,sh=dict(grass=((236,232,120,64),(14,58,46,96)),harbour=((255,190,80,92),(40,46,70,96)),clouds=((255,255,230,80),(30,96,110,70)),roof=((255,206,120,66),(16,20,62,110)))[kind]
    e.polygon(P([(0,330),(620,250),(1500,330),(1340,560),(620,620),(0,590)]),fill=li); e.polygon(P([(0,800),(600,840),(1300,800),(W,700),(W,H),(0,H)]),fill=sh); e.rectangle(P([(0,0),(W,44)]),fill=sh)
    lay=lay.filter(ImageFilter.GaussianBlur(22*K)); im.paste(lay,(0,0),lay); d=ImageDraw.Draw(im)
    def gl(A,B,w=.13):
        (xa,za),(xb,zb)=A,B; n=math.hypot(xb-xa,zb-za); nx,nz=-(zb-za)/n*w/2,(xb-xa)/n*w/2*1.3; d.polygon(P([pr(xa+nx,za+nz),pr(xb+nx,zb+nz),pr(xb-nx,zb-nz),pr(xa-nx,za-nz)]),fill='#fdfaf0')
    gl((-2,0),(L,0)); gl((-2,D),(L,D)); gl((L,0),(L,D)); gl((0,0),(0,D)); b=4.6; gl((L-b,b),(L-b,D-b)); gl((L-b,b),(L,b)); gl((L-b,D-b),(L,D-b)); g=1.8; gl((L-g,7.2),(L-g,14.8)); gl((L-g,7.2),(L,7.2)); gl((L-g,14.8),(L,14.8))
    c=[(3*math.sin(t/60*math.pi*2),D/2+3*math.cos(t/60*math.pi*2)) for t in range(61)]; [gl(c[i],c[i+1]) for i in range(60)]
    for X in(0,L-3.4): x,y=pr(X,D/2); ell(x,y,8,5,'#fdfaf0')
    for Z,u in((0,1),(D,-1)): q=[(L-.9*math.cos(t/12*math.pi/2),Z+u*.9*math.sin(t/12*math.pi/2)) for t in range(13)]; [gl(q[i],q[i+1]) for i in range(12)]
    for Z in(0,D): x,y=pr(L,Z); s=SC(Z); line((x,y),(x,y-s*1.1),4,'#f3e6c8'); poly([(x,y-s*1.1),(x-26,y-s*.93),(x,y-s*.74)],'#d0382c')
    # the goal
    a,z=GZ; N=pr; n,f,nt,ft=N(L,a),N(L,z),N(L,a,GH),N(L,z,GH); bn,bf,btn,btf=N(L+GD,a),N(L+GD,z),N(L+.7,a,GH),N(L+.7,z,GH); mix=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
    poly([n,f,bf,bn],dict(grass='#2f7434',harbour='#486f30',clouds='#3f8f58',roof='#1c4470')[kind])
    def net(a,b,c,e,nx,ny):
        for i in range(nx+1): line(mix(a,b,i/nx),mix(c,e,i/nx),1.5,'#f3f1e6')
        for i in range(ny+1): line(mix(a,c,i/ny),mix(b,e,i/ny),1.5,'#f3f1e6')
    net(btf,btn,bf,bn,15,8); net(ft,btf,f,bf,5,8); net(nt,btn,n,bn,5,8); net(ft,nt,btf,btn,15,3)
    for p,q,w in((btn,bn,3),(btf,bf,3),(btn,btf,3),(ft,f,8),(nt,n,9)): line(p,q,w,'#fdfaf0' if w>4 else '#d8d4c6')
    line(nt,ft,9,'#fdfaf0')
    # the boards along the far side
    B=dict(grass=['#c8352a','#f3e8cc','#2f7f7a','#e0a51c'],harbour=['#a8452f','#f3e4c0','#2f6f7f','#d98a2c'],clouds=['#e2703a','#fbf6e6','#4a9ac0','#e8b83a'],roof=['#7a3f6a','#e8d8c0','#2f5f8a','#d98a3c'])[kind]; z=D+1.6; s=SC(z)
    for i in range(-1,16): x0,x1=i*1.75-.02,i*1.75+1.7; poly([pr(x0,z,.62),pr(x1,z,.62),pr(x1,z),pr(x0,z)],B[i%4])
    return im.resize((W,H),Image.LANCZOS)
S="Image 1 is a rough plan. Image 2 shows the painting style to copy: hand-painted watercolor and ink on rough paper with visible pigment blooms, granulation and fine dark ink outlines. Repaint image 1 as a finished, richly coloured watercolor and ink illustration seen from a high side view: "
T=" Keep exactly the position and shape of every white pitch line, of the white goal with its net on the right and of the corner flags. The white lines are clean and crisp. No people, no players, no ball, no text, no letters."
Q=dict(grass="a real grass football pitch with neat mown stripes, light and dark green, with a red clay path and a dense hedge of round fruit trees with small red fruits behind the goal, soft morning light.",
 harbour="a grass football pitch with a chequered mowing pattern laid on a big wooden pier in a harbour at golden sunset, warm wooden planks around the grass, mooring posts, turquoise sea with golden reflections and two small rowing boats behind the goal.",
 clouds="a fresh green football pitch with round mowing rings on a floating meadow in the sky, a ragged grassy edge with soft white cumulus clouds and light blue sky behind the goal.",
 roof="a painted street football court on a city rooftop at night, deep teal floor with worn brush texture, orange penalty area and orange centre circle, blue border, a low wall with glowing round lamps and plant pots behind the goal, neighbouring roofs with lit windows in dark violet night.")
if __name__=='__main__':
    ks=sys.argv[1:] or list(Q); [plan(k).save(f'guide/f_{k}.png') for k in ks]
    for k in ks: json.dump([{"name":"f_"+k,"w":W,"h":H,"seed":5,"refs":[f"guide/f_{k}.png","guide/vstyle.png"],"prompt":S+Q[k]+T}],open(f'jf_{k}.json','w'))
    o=Image.new('RGB',(W,H*2)); [o.paste(Image.open(f'guide/f_{k}.png').resize((W//2,H//2)),((i%2)*W//2,(i//2)*H//2)) for i,k in enumerate(Q)]; o.crop((0,0,W,H)).save('out/k.png')
