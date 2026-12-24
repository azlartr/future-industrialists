# finishes a stadium picture: 1824 x 1276, half a pitch. The painted pitch is glazed once more in the colours of its plan (the
# painter leaves much bare paper, and a white ball needs a darker ground), and the painted stands go above it, boards on the edge of the grass
import sys, math
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
import field as F
W,H,UP=1824,976,300; X0=64; SC=.86; Y1=364
PARTS=dict(grass=[(295,984),(295,1655)],harbour=[(83,1655)],clouds=[(83,1655)],roof=[(83,1655)])
GLAZE=dict(grass=(.8,.85),harbour=(.7,.85),clouds=(.7,.85),roof=(.6,.7))   # how much of the glaze, and its white
LINE={}
def tex(k):   # uneven like a real brush: more and less pigment along the lines
    r=np.random.default_rng(len(k)); a=np.asarray(Image.fromarray((r.random((H//14,W//14))*255).astype('uint8')).resize((W,H),Image.BICUBIC)).astype(float)/255; return a
def lines(k):
    K=3; im=Image.new('L',(W*K,H*K),0); d=ImageDraw.Draw(im); L,D=F.L,F.D; b,g=4.6,1.8; R=np.random.default_rng(3)
    def gl(A,B,w=.155,n=40):
        P=[]; Q=[]; l=math.hypot(B[0]-A[0],B[1]-A[1]); nx,nz=-(B[1]-A[1])/l/2,(B[0]-A[0])/l/2*1.3; j=0
        for i in range(n+1): t=i/n; j=j*.8+R.normal(0,.004); u=w*(1+R.normal(0,.06)); x,z=A[0]+(B[0]-A[0])*t+nx*j*4,A[1]+(B[1]-A[1])*t+nz*j*4; P.append(F.pr(x+nx*u,z+nz*u)); Q.append(F.pr(x-nx*u,z-nz*u))
        d.polygon([(x*K,y*K) for x,y in P+Q[::-1]],fill=255)
    for A,B in(((-2,0),(L,0)),((-2,D),(L,D)),((L,0),(L,D)),((0,0),(0,D)),((L-b,b),(L-b,D-b)),((L-b,b),(L,b)),((L-b,D-b),(L,D-b)),((L-g,7.2),(L-g,14.8)),((L-g,7.2),(L,7.2)),((L-g,14.8),(L,14.8))): gl(A,B)
    c=[(3*math.sin(t/60*math.pi*2),D/2+3*math.cos(t/60*math.pi*2)) for t in range(61)]; [gl(c[i],c[i+1],n=2) for i in range(60)]
    for Z,u in((0,1),(D,-1)): q=[(L-.9*math.cos(t/12*math.pi/2),Z+u*.9*math.sin(t/12*math.pi/2)) for t in range(13)]; [gl(q[i],q[i+1],n=2) for i in range(12)]
    for X in(0,L-3.4): x,y=F.pr(X,D/2); d.ellipse([(x-8)*K,(y-5)*K,(x+8)*K,(y+5)*K],fill=255)
    im=im.resize((W,H),Image.LANCZOS); a,z=F.GZ; q=ImageDraw.Draw(im); q.polygon([F.pr(L+.08,a,F.GH),F.pr(L+.08,z,F.GH),F.pr(L+.9,z,F.GH),F.pr(L+F.GD+.1,a-.1),F.pr(L+.08,a-.1)],fill=0); return im   # nothing over the goal
def goal(im):   # the frame in white with an ink edge, the net as pale thread over the painted one
    K=3; L=F.L; a,z=F.GZ; pr=F.pr; lay=Image.new('RGBA',(W*K,H*K),(250,247,236,0)); d=ImageDraw.Draw(lay); q=lambda p:(p[0]*K,p[1]*K); mix=lambda p,q,t:(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t)
    n,f,nt,ft=pr(L,a),pr(L,z),pr(L,a,F.GH),pr(L,z,F.GH); bn,bf,btn,btf=pr(L+F.GD,a),pr(L+F.GD,z),pr(L+.7,a,F.GH),pr(L+.7,z,F.GH)
    d.polygon([q(p) for p in(n,nt,ft,btf,bf,bn)],fill=(250,247,236,26))
    def net(p,q2,c,e,nx,ny,al):
        for i in range(nx+1): d.line([q(mix(p,q2,i/nx)),q(mix(c,e,i/nx))],fill=(252,250,242,al),width=4)
        for i in range(ny+1): d.line([q(mix(p,c,i/ny)),q(mix(q2,e,i/ny))],fill=(252,250,242,al),width=4)
    net(btf,btn,bf,bn,17,7,120); net(ft,btf,f,bf,5,7,120); net(ft,nt,btf,btn,17,3,185); net(nt,btn,n,bn,5,7,185)
    for p,e in((btn,bn),(btf,bf),(btn,btf),(bn,bf),(n,bn),(f,bf)): d.line([q(p),q(e)],fill=(236,230,214,235),width=8)
    for c,w in(((40,34,42,235),30),((253,251,244,255),21)):
        for p,e in((f,ft),(ft,nt),(nt,n)): d.line([q(p),q(e)],fill=c,width=w); [d.ellipse([v[0]*K-w/2,v[1]*K-w/2,v[0]*K+w/2,v[1]*K+w/2],fill=c) for v in(p,e)]
    for p,e in((ft,nt),(nt,n)): d.line([(p[0]*K+6,p[1]*K+3),(e[0]*K+6,e[1]*K+3)],fill=(176,184,196,255),width=6)
    lay=lay.resize((W,H),Image.LANCZOS); im=im.convert('RGBA'); im.alpha_composite(lay); return im.convert('RGB')
def mend_roof(art):   # the painter put houses on the far side of the court: that side is laid again with the painted floor of the near side
    L,D=F.L,F.D; b=4.6; yy,xx=np.mgrid[:H,:W]; pr=F.pr
    def poly(P,bl): i=Image.new('L',(W,H),0); ImageDraw.Draw(i).polygon([tuple(p) for p in P],fill=255); return np.asarray(i.filter(ImageFilter.GaussianBlur(bl))).astype(float)[...,None]/255
    far=np.clip((345-yy)/70.,0,1)[...,None]; court=poly([(0,pr(0,D)[1]),pr(L,D),pr(L,0),(0,pr(0,0)[1])],2); box=poly([pr(L-b,D-b),pr(L,D-b),pr(L,b),pr(L-b,b)],1.5)
    floor=art[np.clip(868-yy,0,H-1),np.clip(1035-((xx-X0)*.78).astype(int),0,W-1)]; m=court*far*(1-box); art=art*(1-m)+floor*m
    y0=int(pr(L,D-b)[1]); d=78; o=art[np.clip(yy+d,0,H-1),np.clip(xx+int(d*.235),0,W-1)]; m=box*np.clip((y0+d+4-yy)/10.,0,1)[...,None]; art=art*(1-m)+o*m
    from scipy.ndimage import grey_closing, gaussian_filter      # and its misplaced lines inside the box are washed over
    q=np.stack([gaussian_filter(grey_closing(art[...,c],size=(19,19)),4) for c in range(3)],-1); n=np.random.default_rng(4).normal(0,1,(H,W)); q=q+(gaussian_filter(n,1.2)*14+gaussian_filter(n,9)*110)[...,None]; return art*(1-box*.9)+q*box*.9
def polym(P,bl): i=Image.new('L',(W,H),0); ImageDraw.Draw(i).polygon([tuple(q) for q in P],fill=255); return np.asarray(i.filter(ImageFilter.GaussianBlur(bl))).astype(float)[...,None]/255
def relay(art,p,mask,good):   # where the painter put something that does not belong on the pitch: the planned colours with the brushwork of the finished grass picture
    g=np.asarray(Image.open('out/r_grass.png').convert('L')).astype(float); b=lambda q,r:np.asarray(Image.fromarray(q.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float)
    t=(g/np.maximum(b(g,22),20)).clip(.55,1.25)[...,None]; q=p*255*t; w=good[...,0]>.9; c=[art[...,i][w].mean()/q[...,i][w].mean() for i in range(3)]; return art*(1-mask)+q*np.array(c)*mask
def mend_harbour(art,p):
    L,D=F.L,F.D; pr=F.pr; e=lambda z:pr(L+1.1,z); top=polym([(-60,-60),(e(D+1)[0],-60),e(D),e(15.5),(-60,pr(0,15.5)[1])],16); left=polym([(-60,-60),(385,-60),(385,pr(0,-.15)[1]),(-60,pr(0,-.15)[1])],14); post=polym([(285,762),(432,762),(432,pr(0,-.15)[1]),(285,pr(0,-.15)[1])],7)
    return relay(art,p,np.maximum(np.maximum(top,left),post),polym([(460,300),(960,300),(1080,700),(460,700)],1))
MEND=dict(harbour=mend_harbour)
# the ground inside the lines: [dark band, light band]. Even, saturated and darker than everybody who runs on it
GROUND=dict(grass=((62,122,58),(84,146,70)),harbour=((38,112,104),(56,136,122)),clouds=((66,134,84),(88,158,100)),roof=((66,54,84),(88,72,108)))
def calm(art,p,k):
    L,D=F.L,F.D; pr=F.pr; court=polym([(-60,pr(0,D+1.1)[1]),pr(L+1.05,D+1.1),pr(L+1.05,-.9),(-60,pr(0,-.9)[1])],5); g=np.asarray(Image.fromarray(art.clip(0,255).astype('uint8')).convert('L')).astype(float)
    b=lambda q,r:np.asarray(Image.fromarray(q.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(r))).astype(float); fine=(g/np.maximum(b(g,9),20)-1).clip(-.3,.3); wide=(b(g,9)/np.maximum(b(g,60),20)-1).clip(-.25,.25)
    lo,hi=[np.array(c,float) for c in GROUND[k]]; band=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(band)
    G=lambda x0,z0,x1,z1,c=255: d.polygon([(x*2,y*2) for x,y in(pr(x0,z0),pr(x1,z0),pr(x1,z1),pr(x0,z1))],fill=c)
    if k=='grass': [G(i*5.0+1.25,-1.2,i*5.0+3.75,D+1.4) for i in range(-1,5)]
    if k=='harbour': [G(i*4.0-2,z*D/6-(1.2 if z==0 else 0),i*4.0+2,(z+1)*D/6+(1.4 if z==5 else 0)) for i in range(0,6) for z in range(6) if (i+z)%2]
    if k=='clouds':
        for n in range(11,0,-1): R0=n*2.4; q=[pr(R0*math.cos(t/90*math.pi*2),D/2+R0*math.sin(t/90*math.pi*2)) for t in range(91)]; d.polygon([(x*2,y*2) for x,y in q],fill=255 if n%2 else 0)
    if k=='roof': G(-3,-1.2,L+2,D+1.4,70); G(0,0,L,D,150)
    band=np.asarray(band.resize((W,H),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.2))).astype(float)[...,None]/255; q=(lo+(hi-lo)*band)*(1+fine*.3+wide*.03)[...,None]
    if k=='roof': o=polym([pr(L-4.6,4.6),pr(L,4.6),pr(L,D-4.6),pr(L-4.6,D-4.6)],1); o=np.maximum(o,polym([pr(3*math.cos(t/60*math.pi*2),D/2+3*math.sin(t/60*math.pi*2)) for t in range(61)],1)); q=q*(1-o)+np.array((178,92,64.))*(1+fine*.3+wide*.03)[...,None]*o
    return art*(1-court)+(q*.96+art*.04)*court,court
def stage(k,src=None,glaze=None):
    a,w=glaze or GLAZE[k]; art=np.asarray(Image.open(src or f'out/r_{k}.png').convert('RGB').resize((W,H),Image.LANCZOS)).astype(float)
    p=np.asarray(Image.open(f'guide/f_{k}.png').convert('RGB').resize((W,H)).resize((W//3,H//3),Image.BOX).filter(ImageFilter.MedianFilter(9)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(3))).astype(float)/255; art=mend_roof(art) if k=='roof' and not src else art; xx=np.arange(W)[None,:,None]; c=np.clip(1-(xx-X0-120)/260,0,1)*.85; soft=np.asarray(Image.fromarray(art.astype('uint8')).resize((W//3,H//3),Image.BOX).filter(ImageFilter.MedianFilter(9)).resize((W,H),Image.BICUBIC).filter(ImageFilter.GaussianBlur(9))).astype(float); fine=art-np.asarray(Image.fromarray(art.astype('uint8')).filter(ImageFilter.GaussianBlur(3))).astype(float); art=art*(1-c)+(soft+fine*.3)*c   # calm near the centre line, where the mirrored half would show the same stains twice
    art=art*((1-a)+a*p/w)
    if k in MEND: art=MEND[k](art,p)
    art,court=calm(art,p,k); m=np.asarray(lines(k)).astype(float)[...,None]/255*(.93+.07*tex(k))[...,None]; art=art*(1-m)+np.array(LINE.get(k,(253,250,239)))*m
    o=Image.new('RGB',(W,H+UP)); o.paste(goal(Image.fromarray(art.clip(0,255).astype('uint8'))),(0,UP))
    w=Image.open(f'out/wide_{k}.png').convert('RGB'); y0=Y1-round((UP+4)/SC); ps=[w.crop((x0,y0,x1,Y1)) for x0,x1 in PARTS[k]]; s=Image.new('RGB',(sum(q.width for q in ps),Y1-y0)); x=0
    for q in ps: s.paste(q,(x,0)); x+=q.width
    s=s.resize((round(s.width*SC),UP+4),Image.LANCZOS); band=Image.new('RGB',(W,UP+4)); band.paste(s.crop((0,0,X0,UP+4)).transpose(Image.FLIP_LEFT_RIGHT),(0,0)); band.paste(s,(X0,0)); g=W-X0-s.width
    if g>0: band.paste(s.crop((s.width-g,0,s.width,UP+4)).transpose(Image.FLIP_LEFT_RIGHT),(X0+s.width,0))
    o.paste(band,(0,0)); sh=Image.new('L',(W,H+UP),0); ImageDraw.Draw(sh).rectangle([0,UP+3,W,UP+18],fill=130); sh=sh.filter(ImageFilter.GaussianBlur(5)); q=np.asarray(o).astype(float); m=np.asarray(sh).astype(float)[...,None]/255; m[:UP+4]=0; q=q*(1-m*.6); q=q.clip(0,255); c2=np.zeros((H+UP,W,1)); c2[UP:]=court; gl=polym([F.pr(F.L-.1,F.GZ[0]-.3),F.pr(F.L-.1,F.GZ[1]+.3,F.GH+.1),F.pr(F.L+.9,F.GZ[1]+.3,F.GH+.1),F.pr(F.L+F.GD+.2,F.GZ[0]-.3)],4); c2[UP:]=np.maximum(c2[UP:],gl*.35); grey=q.mean(2,keepdims=True); far=(grey+(q-grey)*.8)*.84+np.array((6,9,16)); q=far*(1-c2)+q*c2; return Image.fromarray(q.clip(0,255).astype('uint8')).crop((0,0,W,UP+952))   # below that the paper edge begins
if __name__=='__main__':
    for k in sys.argv[1:]: stage(k).save(f"out/stage_{k}.png")
