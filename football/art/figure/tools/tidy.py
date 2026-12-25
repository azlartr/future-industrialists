# tidy.py raw.npz front.png out_dir : the last hand on the skin. Hair and face are told apart on the figure itself (they meet in creases), every
# material is evened out, and the face is laid on again from a cleaned picture
import sys,numpy as np; from PIL import Image; from scipy import ndimage as nd, sparse as sp; from scipy.sparse.linalg import splu; from scipy.spatial import cKDTree
from rast import raster; exec(open('/home/user/art3d/parts.py').read())
raw,fr,out=sys.argv[1:4]; D=np.load(raw,allow_pickle=True); g=lambda k:D[k]; c,pos,no,part,yy,xx,pic,V,F,nr,vm,Fi,uv,own,pv,TX=[g(k) for k in('c','pos','no','part','yy','xx','pic','V','F','nr','vm','Fi','uv','own','picV','TX')]; TX=int(TX); c=c.astype(float); part=part.astype(str); own=own.astype(str)
S=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); mid=FACE['mid']; px,py=pic[:,0],pic[:,1]; lum=c.mean(1)
# ---- hair or skin: seeds that are certain, spread over the surface, stopped by creases
hv=np.isin(own,('head','neck')); id_=np.full(len(V),-1); id_[hv]=np.arange(hv.sum()); e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); e=e[hv[e].all(1)]; d=V[e[:,1]]-V[e[:,0]]; L2=(d**2).sum(1)+1e-9; k=((nr[e[:,1]]-nr[e[:,0]])*d).sum(1)/L2*np.sqrt(L2); w=np.exp(-np.clip(-k,0,None)*9)+1e-4; N=hv.sum(); A=sp.coo_matrix((w,(id_[e[:,0]],id_[e[:,1]])),(N,N)).tocsr(); A=A+A.T
P=pv[hv]; n=nr[hv]; z=V[hv,2]; x_=np.abs(P[:,0]-mid); zf=np.median(z[(x_<34)&(x_>12)&(P[:,1]>170)&(P[:,1]<260)&(n[:,2]>.6)]); depth=np.ptp(z)
skin=((x_<44)&(P[:,1]>150)&(P[:,1]<272)&(n[:,2]>.25)&(z>zf-depth*.2))|((own[hv]=='neck')&(P[:,1]>294)&(z>zf-depth*.6)); hair=(P[:,1]<104)|((x_>84)&(P[:,1]<250))|((z<zf-depth*.6)&(P[:,1]<280)); hair&=~skin
q=np.asarray(A.sum(1)).ravel(); M=sp.diags(q+1e-5+(skin|hair)*50.)-A; h=splu(M.tocsc()).solve(hair*50.); HV=np.zeros(len(V)); HV[hv]=h; print('front of the face',zf.round(3),'depth',depth.round(3),'head',N,'skin seeds',skin.sum(),'hair seeds',hair.sum(),'hair',(h>.5).mean().round(2))
o,_,_=raster(uv[Fi]*TX,HV[vm][Fi][...,None],Fi,TX,TX); hp=o[yy,xx,0]; head=np.isin(part,('head','neck')); H=S(hp,.42,.58)
# ---- the cleaned picture of the face: smooth skin everywhere, and on it only the eyes, brows, nose and mouth
a=np.asarray(Image.open(fr).convert('RGB')).astype(float); hh,ww=a.shape[:2]; Y,X=np.mgrid[:hh,:ww]; l=a.mean(2); feat=lambda gx,gy,rx,ry,f:1-S(np.hypot((X-gx)/rx,(Y-gy)/ry),1-f,1+f)
eyes=feat(mid,181,63,26,.12); mouth=np.maximum(feat(mid+1,234,42,17,.2),feat(mid+1,212,24,17,.25)); ok=(X>334)&(X<450)&(Y>150)&(Y<270)&(l>118)&(l<232)&(a[...,0]-a[...,2]>34)&(eyes<.05)&(np.maximum(mouth,0)<.05)
def fill(sg): b=nd.gaussian_filter(ok.astype(float),sg); return np.stack([nd.gaussian_filter(a[...,i]*ok,sg) for i in range(3)],-1)/np.maximum(b,1e-6)[...,None],b
f1,b1=fill(6); f2,b2=fill(22); base=np.median(a[ok],0); t=np.clip(b1*6,0,1)[...,None]; t2=np.clip(b2*12,0,1)[...,None]; smooth=(f1*t+f2*(1-t))*t2+base*(1-t2); F_=np.maximum(eyes,mouth)[...,None]; clean=a*F_+smooth*(1-F_)
smp=lambda im:np.stack([nd.map_coordinates(im[...,i],[py-.5,px-.5],order=1,mode='nearest') for i in range(3)],1)
py0=py; py=py-4.5*np.exp(-((px-mid)/17)**2-((py-219)/9)**2)
face=smp(clean); py=py0; side=np.clip(S(np.abs(px-mid),50,72)+1-S(no[:,2],.12,.5),0,1)[:,None]; back=(pos[:,2]<zf-depth*.3)[:,None]; side=np.where(back,1,side); under=S(-no[:,1],.25,.8)[:,None]; sk=face*(1-side)+base*side*[.99,.97,.96]; ch=(S(py,243,262)*(1-S(py,300,310)))[:,None]*.65; sk=sk*(1-ch)+base*ch; sk=sk*(1-under*.12)
nk=(part=='neck')|(py>285); sk=np.where(nk[:,None],base*[.93,.88,.86],sk)
tone=np.array([1.30,.93,.77]); hl=np.where((c[:,0]-c[:,2]>42)|(lum>88),46,np.clip(lum,24,74)); hc=c*.35+(hl[:,None]*tone)*.65; bad=(c[:,0]-c[:,2]>42)|(lum>88); hc[bad]=(hl[:,None]*tone)[bad]
green=(c[:,1]>c[:,0]+4)&(lum<120)
# the collar is a clean band round the neck: measure where it lies in every direction, smooth that, and paint it so
near=(np.abs(px-mid)<92)&(py>270)&(py<352)&np.isin(part,('neck','chest','head','armL','armR')); ce=np.array([np.median(pos[part=='neck',0]),np.median(pos[part=='neck',2])]); th=np.arctan2(pos[:,2]-ce[1],pos[:,0]-ce[0]); nb=36; b=((th+np.pi)/(2*np.pi)*nb).astype(int)%nb; q=near&green; T_=np.full(nb,np.nan); B_=T_.copy()
for i in range(nb):
    j=q&(b==i)
    if j.sum()>40: T_[i],B_[i]=np.percentile(py[j],[8,92])
def ring(v): g_=np.isfinite(v); v=np.interp(np.arange(3*nb),np.nonzero(np.tile(g_,3))[0],np.tile(v,3)[np.tile(g_,3)]); v=nd.median_filter(v,5); return nd.gaussian_filter1d(v,1.4)[nb:2*nb]
T_,B_=ring(T_),ring(B_); fb=(th+np.pi)/(2*np.pi)*nb-.5; at=lambda v:np.interp(fb%nb,np.arange(nb+1),np.append(v,v[0])); ct,cb=at(T_),np.maximum(at(B_),at(T_)+9); print('collar',T_.round()[::4],B_.round()[::4]); cg=np.median(c[q],0)
band=near&(py>ct)&(py<=cb); above=near&(py<=ct)&~head; shirt=near&(py>cb)&~((c[:,0]-c[:,2]>60)&(c[:,1]-c[:,2]>42)); ys_=np.median(c[(part=='chest')&(c[:,0]-c[:,2]>90)],0); c[band]=c[band]*.15*(green[band])[:,None]+cg*(1-.15*green[band])[:,None]; c[shirt]=ys_; hp[above]=0; head=head|above; cloth=near&(py>ct); i=head&~cloth; c[i]=(hc*H[:,None]+sk*(1-H[:,None]))[i]
# ---- every material evened out: a little of the slow drift, part of the fine detail, the rest is its own colour
def even(sel,low,fine,r,n=2200,med=None):
    i=np.nonzero(sel)[0]
    if len(i)<50: return
    j=np.random.default_rng(1).choice(i,min(n,len(i)),replace=False); d,k=cKDTree(pos[j]).query(pos[i],k=24,workers=4); w=np.exp(-(d/r)**2)+1e-6; m=(c[j][k]*w[...,None]).sum(1)/w.sum(1,keepdims=True); M=np.median(c[i],0) if med is None else med; c[i]=M+(m-M)*low+(c[i]-m)*fine; print(len(i),M.round())
lum=c.mean(1); yel=(c[:,0]-c[:,2]>60)&(c[:,1]-c[:,2]>42); u=np.ptp(V[:,1]); limb=~head
even(limb&np.isin(part,('chest','spine','hips','armL','armR'))&yel&(py<HEMS[0]+12),.22,.4,.03*u)
even(limb&np.isin(part,('hips','spine','legL','legR'))&(c[:,2]>c[:,0])&(py<HEMS[1]+8),.25,.45,.03*u)
arm=np.isin(part,('foreL','foreR','handL','handR')); i=arm&yel&(c[:,0]-c[:,2]>84); c[i]=np.median(c[arm&~yel],0); print('arm',i.sum()); yel&=~i
red=c[:,0]-c[:,1]>16
even(np.isin(part,('legL','legR','shinL','shinR'))&red&(py>HEMS[1]-8)&(py<HEMS[2]-2),.35,.3,.03*u)
even(np.isin(part,('armL','armR','foreL','foreR','handL','handR'))&red&~yel,.4,.35,.02*u,med=None)
even(np.isin(part,('shinL','shinR','footL','footR'))&(py>HEMS[2]+4)&(c[:,0]-c[:,1]<24)&(lum>120)&(py<905),.3,.35,.02*u,med=np.array([236,233,228.]))
# softer light on face and cloth: the thinned mesh has small facets that would show as wrinkles
e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); same=(HV[e[:,0]]>.5)==(HV[e[:,1]]>.5); e=e[same]; G=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(len(V),len(V))).tocsr(); G=G+G.T; n2=nr.copy(); kv=np.where(HV>.5,.12,.75); kv[np.isin(own,('footL','footR','toeL','toeR','handL','handR'))]=.25
for i in range(7): m_=G@n2; m_/=np.linalg.norm(m_,axis=1,keepdims=True)+1e-9; n2=n2*(1-kv[:,None])+m_*kv[:,None]; n2/=np.linalg.norm(n2,axis=1,keepdims=True)+1e-9
with open(out+'/fig.bin','r+b') as h_: h_.seek(len(vm)*12); h_.write(n2[vm].astype('<f4').tobytes())
hit=np.zeros((TX,TX),bool); hit[yy,xx]=True; tex=np.zeros((TX,TX,3)); tex[yy,xx]=c; ix=nd.distance_transform_edt(~hit,return_indices=True)[1]; tex=tex[ix[0],ix[1]].clip(0,255).astype('uint8'); Image.fromarray(tex).save(out+'/skin.png'); Image.fromarray(tex).resize((1024,1024),Image.LANCZOS).save(out+'/skin.webp',quality=90); print('tidy done')
np.savez(raw.replace('_raw.npz','_collar.npz'),top=T_,bottom=B_,ce=ce,HV=HV,c=c)
