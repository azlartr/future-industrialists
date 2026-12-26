# where every child's head lies on the painted sheets, and what the eye must tell the tools: box, middle of the face, height of eyes, mouth,
# chin and collar, half the width of the face at the eyes, colours. Cuts the heads out (the shirt goes) and writes heads.json.   cast3d.py [ids]
import sys,json,os,numpy as np; from PIL import Image; from scipy import ndimage as nd; D='/home/user/art3d/heads/'
def c(sheet,box,mid,eye,mouth,chin,cut,half,hair,**k): return dict(sheet=sheet,box=box,mid=mid,eye=eye,mouth=mouth,chin=chin,cut=cut,half=half,hair=hair,**k)
CAST=dict(
 puffs=c('a',(36,392),222,247,315,370,404,94,'#1d1c22',rim=1.02,extra=['#b48ae2'],band=238,notin=(106,150),zone=[[-118,104,118,235]]),
 jad=c('a',(430,786),611,244,315,370,404,98,'#1f1f24',cheek=.03,earall=1),
 coco1=c('a',(862,1166),1017,230,308,367,402,105,'#1e1f26',rim=1.02,lids=.3,ears=(-.15,.45),extra=['#e8c832','#b9b4ae'],zone=[[60,340,160,392],[-160,340,-90,388]]),
 coco2=c('b',(40,360),198,221,300,361,404,106,'#1b1b1f'),
 coco3=c('b',(445,772),607,222,298,351,398,90,'#1c1c20'),
 lemo1=c('b',(850,1160),1021,220,302,360,406,107,'#dac9a8',scarf=1,noears=1,shine=1.1),
 lemo2=c('c',(62,372),217,227,299,360,402,99,'#1d1e22'),
 lemo3=c('c',(450,768),606,243,315,370,410,103,'#6b4a33',fringe=.16),
 braids=c('c',(836,1176),1010,235,309,362,408,101,'#3a2b28',trim=414,extra=['#e8702a'],zone=[[-150,392,-95,420]]),
 berr3=c('d',(60,372),212,228,302,362,402,100,'#1b1c22',nape=.35),
 bob=c('d',(425,785),608,238,311,369,408,108,'#17181d',fringe=.16,noears=1,specs=1,extra=['#c81e2a'],zone=[[-122,200,122,290]]),
 berr1=c('d',(870,1152),1015,220,301,360,402,97,'#1a1b20',fringe=.16),
 berr2=c('e',(35,365),226,224,302,359,398,103,'#17181f',near=.8,tie=(-126,292,-84,330),extra=['#e4e0e8'],pony=(-200,-66,334,.62),zone=[[-128,284,-74,332]]),
 berr4=c('e',(440,778),611,224,307,368,404,104,'#1b1b20',fringe=.16,extra=['#d6d2d2'],zone=[[-120,96,-58,372]],lock=[[100,-72],[110,-78],[134,-91],[158,-102],[182,-107],[206,-113],[230,-117],[278,-119],[302,-117],[326,-109],[350,-97],[376,-84]]),
 keeper=c('e',(822,1164),1022,224,305,367,402,104,'#d9bd84',fringe=.16,extra=['#7d1d36','#57504f'],zone=[[-204,24,130,178],[-204,178,-104,280]],cap=[143,201,209],hole=[55,111],ears=[-.1,.48]),
 girl2=c('f',(22,346),229,243,308,360,403,97,'#b5541a',bits=.03,extra=['#4a8a4a'],zone=[[-64,94,-14,120]]),
 oran1=c('f',(440,772),609,207,279,342,388,99,'#4a3128',fringe=.42,specs=1,specw=1.13,extra=['#3f8f58'],zone=[[-108,168,110,252]]),
 oran2=c('f',(866,1160),1022,235,305,360,408,102,'#dccdaa',pony=(-156,-58,312,.55)),
 spike2=c('g',(40,372),214,232,302,360,402,102,'#d6b765',fringe=.16,nape=.35),
 wate3=c('g',(446,772),609,217,289,356,400,104,'#8a6b50',fringe=.16,near=.8,capf=[176,190,212],extra=['#3f9455'],zone=[[-136,30,140,196]]),
 wate1=c('g',(838,1192),1019,216,293,349,394,99,'#17181c',fringe=.16,long=1,neckw=.5,earlow=.5,near=.8,least=5,extra=['#4faa68'],pony=[(-181,-60,346,.45),(60,173,346,.45)],zone=[[-134,96,-98,156]]),
 wate2=c('h',(60,352),218,245,313,372,412,100,'#8f7a5c',fringe=.16,nape=.4,cheek=.03,lip=.195,hairfill='#80694b'),
 drag4=c('h',(456,746),611,264,328,386,430,99,'#1b1c1f',rim=1.02,near=.8,least=5,extra=['#2f8a45'],zone=[[-74,108,74,138]]),
 ears=c('h',(858,1166),1015,248,318,377,420,100,'#9a4f2f',fringe=.16,nape=.35,earw=1.62),
 grap2=c('i',(42,378),215,227,300,357,400,97,'#191a1e',earw=1.5,cheek=.03),
 grap5=c('i',(468,744),609,205,279,339,390,97,'#17181c',specs=1,specdark=64,pupils=[[-47,207,27,17],[48,207,27,17]],extra=['#1b1b20'],zone=[[-112,176,112,246]]),
 grap1=c('i',(842,1166),1018,217,294,353,398,100,'#17181c',fringe=.16,cheek=.03,near=.8,least=5,tie=(-146,383,-92,397),drop=[(-111,374,-56,402),(-97,400,-56,432)],dye=[(-139,423,-104,449,'#8d5bd6')],pony=(-172,-62,342,.52),extra=['#8d5bd6'],zone=[[-146,376,-96,404]]),
 grap4=c('j',(20,420),230,224,298,358,406,98,'#17181c',fringe=.16,long=1,noears=1,cheek=.03,neckw=.5,near=.8,least=5,extra=['#e39cc6'],zone=[[-142,96,-94,158]]),
 grap3=c('j',(456,762),610,220,296,358,406,108,'#17181c',fringe=.16,nape=.3,cheek=.03),
 pome1=c('j',(862,1152),1012,227,303,364,412,101,'#17181c',earw=1.5,cheek=.03),
 pome3=c('k',(40,356),199,225,297,356,404,100,'#2b2220',earw=1.55,nape=.3,cheek=.03,earall=1),
 pome2=c('k',(400,812),612,247,315,370,408,95,'#5f3f2e',fringe=.16,long=1,noears=1,neckw=.6,cheek=.03,near=.8,least=5,tone=(.97,.85,.98),extra=['#cc2f3c'],zone=[[-96,128,76,190]]),
 pome4=c('k',(812,1160),1029,234,307,358,406,97,'#4d2623',fringe=.16,cheek=.03,earx=1.3,near=.8,least=5,extra=['#c22a35'],zone=[[-84,72,-38,102]]),
 pome5=c('l',(48,380),219,232,297,358,404,99,'#c9a05a',fringe=.16,earw=1.5,cheek=.03),
 drag5=c('l',(462,754),612,222,295,363,402,101,'#3a302d',fringe=.16,earw=1.5,cheek=.03),
 big=c('l',(836,1180),1018,232,304,388,412,126,'#3d302b',fringe=.16,cheek=.03,neckw=.6,skintop=172,ears=(-.15,.5),edge=1,wipe=[(-98,381,-64,412),(54,381,72,398)]),
 drag2=c('m',(28,438),249,221,290,343,394,95,'#3d2a26',fringe=.16,long=1,neckw=.5,earlow=.5,skintop=123,ears=(-.15,.5),earw=1.17,earx=1.2,earo=1.16,edge=1,bit=3,near=.8,least=5,cheek=.03,pony=[(-217,-54,318,.5,52),(54,188,318,.5,-46)],extra=['#d8588f'],zone=[[-142,188,-98,248]]),
 drag1=c('m',(444,784),613,217,284,342,392,99,'#4a362c',fringe=.16,earw=1.5,cheek=.03),
 drag3=c('m',(856,1164),1016,211,292,345,398,97,'#17181c',long=1,neckw=.5,earlow=.45,skintop=100,ears=(-.15,.47),earw=1.2,earx=1.2,earo=1.2,edge=1,skinbox=[(-92,128,86,250),(-140,176,140,250)],near=.8,least=5,cheek=.03,extra=['#ee86bb'],zone=[[-134,58,114,196]]),
)
def stand(a,mid,cut,W=480,sx=.74,sy=.42):
    # a head alone comes out hollow like a mask: it is set on a small grey body, which is dropped again afterwards
    b=Image.open('/home/user/art3d/front.png').convert('RGB'); b=np.asarray(b.crop((60,304,710,985)).resize((int(650*sx),int(681*sy)),Image.LANCZOS)).astype(float); m=(255-b.min(2))>14; m=nd.binary_fill_holes(m); m=nd.binary_opening(m,iterations=1); g=b.mean(2); g=150+(g-g[m].mean())*.28; mx=(390-60)*sx; H=cut+b.shape[0]+14
    o=np.full((H,W,3),255.); y0=cut-8; x0=int(W/2-mx); h,w=m.shape; xa=max(0,-x0); xb=min(w,W-x0); t=o[y0:y0+h,x0+xa:x0+xb]; mm=m[:,xa:xb]; t[mm]=g[:,xa:xb][mm][:,None].clip(95,205); k=int(W/2-mid); q=a[:min(H,a.shape[0])]; c=(255-q.min(2))>14
    ys,xs=np.where(c); o[ys,(xs+k).clip(0,W-1)]=q[ys,xs]; return o,W//2
def run(ids):
    J=json.load(open(D+'heads.json')) if os.path.exists(D+'heads.json') else {}
    for i in ids:
        q=dict(CAST[i]); a=np.asarray(Image.open(f"/home/user/art/out/t3_heads_{q['sheet']}.png").convert('RGB')).astype(int).copy(); x0,x1=q['box']; a=a[:,x0:x1]; Y,X=np.mgrid[:a.shape[0],:a.shape[1]]; mx,mn=a.max(2),a.min(2); mid=q['mid']-x0
        if q.get('tone'):   # skin that came out too yellow is warmed; hair, cheeks and teeth are less yellow and stay
            r_=a.astype(float); st=lambda v,p,q_:(lambda t:t*t*(3-2*t))(np.clip((v-p)/(q_-p),0,1)); w=(st((r_[...,1]-r_[...,2])/(r_[...,0]+1),.17,.25)*st(r_[...,0],85,125))[...,None]; a=np.round(r_*(1-w)+r_*np.array(q['tone'])*w).clip(0,255).astype(int); mx,mn=a.max(2),a.min(2)
        for u0,v0,u1,v1,co in q.get('dye',[]):   # a white tie takes a colour, or it would go with the shirt
            t=a[v0:v1,int(mid+u0):int(mid+u1)]; w=((t.min(2)>120)&(np.ptp(t,axis=2)<46))[...,None]; t[:]=np.where(w,t.mean(2,keepdims=True)/235*np.array([int(co[i:i+2],16) for i in(1,3,5)]),t).clip(0,255)
        mx,mn=a.max(2),a.min(2)
        if q.get('scarf'):   # the scarf covers neck and ears: skin outside the oval of the face takes the colour of the cloth
            u=q['chin']-q['eye']; oval=((X-mid)/(q['half']*1.02))**2+((Y-(q['eye']+.1*u))/(u*.915))**2<1; dull=(mx-mn<36)&(mn>120); face=oval&~(dull&((Y<q['eye']-.45*u)|(np.abs(X-mid)>q['half']*.93)))
            fg=nd.binary_fill_holes(nd.binary_closing((255-mn)>4,iterations=2)); fg=nd.binary_opening(fg,iterations=2); lb,n=nd.label(fg); fg=lb==lb[q['eye'],int(mid)]; cloth=fg&~face&(Y<q['cut']+q.get('hem',6)); skin_=nd.binary_dilation((a[...,0]-a[...,2]>34),iterations=2)&cloth; L_=nd.gaussian_filter(a.mean(2),1.0); g=np.where(skin_,np.clip(L_/np.percentile(L_[skin_],80),.74,1.0),np.clip(L_/246,.62,1.0)); g=np.where(cloth,g,1); cl=np.array([int(q['hair'][i:i+2],16) for i in(1,3,5)]); a[cloth]=(cl*(1-(1-g[cloth])*.9)[:,None]).astype(int); a[(Y>=q['cut']+q.get('hem',6))|~(fg|face)]=255; mx,mn=a.max(2),a.min(2)
        paper=(mn>q.get('paper',72))&(mx-mn<38)&(Y>q['chin']+4) if not q.get('scarf') else (Y>q['cut']+q.get('hem',6)); paper|=(not q.get('scarf'))&(Y>q['cut']+18)&(np.abs(X-mid)<q['half']*.75)&(a.mean(2)>70); paper=nd.binary_opening(paper,iterations=1); lb,n=nd.label(paper); big=np.isin(lb,[k for k in range(1,n+1) if (lb==k).sum()>400]); a[nd.binary_dilation(big,iterations=2)&(Y>q['chin']+4)]=255
        for u0,v0,u1,v1 in q.get('wipe',[]): a[v0:v1,int(mid+u0):int(mid+u1)]=255   # a scrap of the collar
        if q.get('pony'):   # a long tail of hair is drawn shorter, so that it ends at the shoulder: (x from, x to, y from, how much stays)
            for u0,u1,v0,k,*sl in (q['pony'] if isinstance(q['pony'][0],(list,tuple)) else [q['pony']]):
                u0,u1=max(0,int(mid+u0)),int(mid+u1); H=a.shape[0]; t=a[v0:,u0:u1].copy(); src=v0+np.arange(H-v0)/k; yy=np.clip(src-v0,0,H-v0-1); lo=yy.astype(int); hi=np.minimum(lo+1,H-v0-1); fr=(yy-lo)[:,None,None]; w=(t[lo]*(1-fr)+t[hi]*fr).round().astype(int); w[src>H-1]=255
                if sl:   # and led inwards, so that it hangs instead of standing out
                    for r_ in range(len(w)):
                        d=int(round(sl[0]*min(1,(src[r_]-v0)/110)))
                        if d: w[r_]=np.roll(w[r_],d,0); w[r_][(slice(0,d) if d>0 else slice(d,None))]=255
                a[v0:,u0:u1]=w
        m=(255-a.min(2))>14; thick=nd.binary_dilation(nd.binary_opening(m,iterations=2),iterations=5); a[m&~thick]=255   # loose single hairs go
        m=(255-a.min(2))>14; lb,n=nd.label(m); sz=nd.sum(m,lb,range(1,n+1)); a[np.isin(lb,[k+1 for k in range(n) if sz[k]<sz.max()*.004])]=255
        e=(np.abs(X-mid)<q['half']*.75)&(Y>q['eye']+20)&(Y<q['mouth']-10); q['skin']='#%02x%02x%02x'%tuple(int(v) for v in np.median(a[e],0)); q['mid']=mid; a,q['mid']=stand(a,mid,q['cut']); q['skin']=q['skin']; Image.fromarray(a.astype('uint8')).save(D+i+'.png'); J[i]=q; print(i,a.shape,q['skin'])
    json.dump(J,open(D+'heads.json','w'),indent=0)
if __name__=='__main__': run(sys.argv[1:] or list(CAST))
