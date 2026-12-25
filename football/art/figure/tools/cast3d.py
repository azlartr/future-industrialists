# where every child's head lies on the painted sheets, and what the eye must tell the tools: box, middle of the face, height of eyes, mouth,
# chin and collar, half the width of the face at the eyes, colours. Cuts the heads out (the shirt goes) and writes heads.json.   cast3d.py [ids]
import sys,json,os,numpy as np; from PIL import Image; from scipy import ndimage as nd; D='/home/user/art3d/heads/'
def c(sheet,box,mid,eye,mouth,chin,cut,half,hair,**k): return dict(sheet=sheet,box=box,mid=mid,eye=eye,mouth=mouth,chin=chin,cut=cut,half=half,hair=hair,**k)
CAST=dict(
 puffs=c('a',(36,392),222,247,315,370,404,94,'#1d1c22',extra=['#b48ae2'],band=238,notin=(106,150),zone=[[-118,104,118,235]]),
 jad=c('a',(430,786),611,244,315,370,404,98,'#1f1f24'),
 coco1=c('a',(862,1166),1017,230,308,367,402,105,'#1e1f26',lids=.3,ears=(-.15,.45),extra=['#e8c832','#b9b4ae'],zone=[[60,340,160,392],[-160,340,-90,388]]),
 coco2=c('b',(40,360),198,221,300,361,404,106,'#1b1b1f'),
 coco3=c('b',(445,772),607,222,298,351,398,90,'#1c1c20'),
 lemo1=c('b',(850,1160),1021,220,302,360,406,107,'#dac9a8',scarf=1,noears=1,shine=1.1),
 lemo2=c('c',(62,372),217,227,299,360,402,99,'#1d1e22'),
 lemo3=c('c',(450,768),606,243,315,370,410,103,'#6b4a33'),
 braids=c('c',(836,1176),1010,235,309,362,408,101,'#3a2b28',trim=414,extra=['#e8702a'],zone=[[-150,392,-95,420]]),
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
        if q.get('scarf'):   # the scarf covers neck and ears: skin outside the oval of the face takes the colour of the cloth
            u=q['chin']-q['eye']; oval=((X-mid)/(q['half']*1.02))**2+((Y-(q['eye']+.1*u))/(u*.915))**2<1; dull=(mx-mn<36)&(mn>120); face=oval&~(dull&((Y<q['eye']-.45*u)|(np.abs(X-mid)>q['half']*.93)))
            fg=nd.binary_fill_holes(nd.binary_closing((255-mn)>4,iterations=2)); fg=nd.binary_opening(fg,iterations=2); lb,n=nd.label(fg); fg=lb==lb[q['eye'],int(mid)]; cloth=fg&~face&(Y<q['cut']+q.get('hem',6)); skin_=nd.binary_dilation((a[...,0]-a[...,2]>34),iterations=2)&cloth; L_=nd.gaussian_filter(a.mean(2),1.0); g=np.where(skin_,np.clip(L_/np.percentile(L_[skin_],80),.74,1.0),np.clip(L_/246,.62,1.0)); g=np.where(cloth,g,1); cl=np.array([int(q['hair'][i:i+2],16) for i in(1,3,5)]); a[cloth]=(cl*(1-(1-g[cloth])*.9)[:,None]).astype(int); a[(Y>=q['cut']+q.get('hem',6))|~(fg|face)]=255; mx,mn=a.max(2),a.min(2)
        paper=(mn>q.get('paper',72))&(mx-mn<38)&(Y>q['chin']+4) if not q.get('scarf') else (Y>q['cut']+q.get('hem',6)); paper|=(not q.get('scarf'))&(Y>q['cut']+18)&(np.abs(X-mid)<q['half']*.75)&(a.mean(2)>70); paper=nd.binary_opening(paper,iterations=1); lb,n=nd.label(paper); big=np.isin(lb,[k for k in range(1,n+1) if (lb==k).sum()>400]); a[nd.binary_dilation(big,iterations=2)&(Y>q['chin']+4)]=255
        m=(255-a.min(2))>14; lb,n=nd.label(m); sz=nd.sum(m,lb,range(1,n+1)); a[np.isin(lb,[k+1 for k in range(n) if sz[k]<sz.max()*.004])]=255
        e=(np.abs(X-mid)<q['half']*.75)&(Y>q['eye']+20)&(Y<q['mouth']-10); q['skin']='#%02x%02x%02x'%tuple(int(v) for v in np.median(a[e],0)); q['mid']=mid; a,q['mid']=stand(a,mid,q['cut']); q['skin']=q['skin']; Image.fromarray(a.astype('uint8')).save(D+i+'.png'); J[i]=q; print(i,a.shape,q['skin'])
    json.dump(J,open(D+'heads.json','w'),indent=0)
if __name__=='__main__': run(sys.argv[1:] or list(CAST))
