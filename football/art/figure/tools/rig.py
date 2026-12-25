# mesh + front and back picture -> light, coloured, boned figure for the game.   rig.py boy.ply front.png back.png out_dir
import sys,json,os,numpy as np,trimesh,fast_simplification as fs
from PIL import Image
from scipy import ndimage as nd, sparse as sp
from scipy.sparse.linalg import splu
from scipy.spatial import cKDTree
from scipy.optimize import minimize
src,fr,bk,out=sys.argv[1:5]; NF=int(os.environ.get('NF',26000)); TX=int(os.environ.get('TX',2048)); os.makedirs(out,exist_ok=True)
m=trimesh.load(src,process=False); V=np.asarray(m.vertices,float); F=np.asarray(m.faces)
S=np.load(src[:-4]+'_axes.npy') if os.path.exists(src[:-4]+'_axes.npy') else np.eye(3); V=V@S.T
if np.linalg.det(S)<0: F=F[:,::-1]
F=F[:,::-1] if trimesh.Trimesh(V,F,process=False).volume<0 else F
def smooth(V,F,n,l=.5,mu=-.53):   # takes the voxel steps away without shrinking
    N=len(V); E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(N,N)).tocsr(); A=((A+A.T)>0).astype(float); D=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1)); W=D@A
    for i in range(n):
        for k in(l,mu): V=V+k*(W@V-V)
    return V
V=smooth(V,F,10)
def iron(V,F,n=12):   # cloth has fine steps from the voxels: iron it, and leave skin, hair, hems and boots as they are
    h=(V[:,1]-V[:,1].min())/np.ptp(V[:,1]); x=np.abs(V[:,0]-np.median(V[:,0])); lo,hi=CLOTH; k=np.clip((h-lo)/.012,0,1)*np.clip((hi-h)/.05,0,1)*np.clip((ARM(h)-x)/.03,0,1); N=len(V); E=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(E)),(E[:,0],E[:,1])),(N,N)).tocsr(); A=((A+A.T)>0).astype(float); W=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
    for i in range(n): V=V+(k*.6)[:,None]*(W@V-V)
    return V
exec(open(os.environ.get('PARTS','/home/user/art3d/parts.py')).read()); V=iron(V,F); DV=np.concatenate([V,V[F].mean(1)]); V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=NF); V=V.astype(float); print('light mesh',V.shape,F.shape)
P=Image.open(fr).convert('RGB'); H,W=P.height,P.width
def mask(p):
    q=p[:-4]+'_a.png'; return np.asarray(Image.open(q).convert('L').resize(Image.open(p).size))>128 if os.path.exists(q) else (255-np.asarray(Image.open(p).convert('RGB')).astype(int).min(2))>14
def raster(xy,val,F,H,W,z=None):   # triangles xy (n,3,2) with values (n,3,k); keeps the nearest if z
    k=val.shape[2]; o=np.zeros((H,W,k)); zb=np.full((H,W),-1e9); hit=np.zeros((H,W),bool)
    a,b,c=xy[:,0],xy[:,1],xy[:,2]; ar=(b[:,0]-a[:,0])*(c[:,1]-a[:,1])-(b[:,1]-a[:,1])*(c[:,0]-a[:,0]); lo=np.floor(xy.min(1)).astype(int); hi=np.ceil(xy.max(1)).astype(int)
    for i in np.nonzero(np.abs(ar)>1e-9)[0]:
        x0,y0=max(lo[i,0],0),max(lo[i,1],0); x1,y1=min(hi[i,0]+1,W),min(hi[i,1]+1,H)
        if x1<=x0 or y1<=y0: continue
        X,Y=np.meshgrid(np.arange(x0,x1)+.5,np.arange(y0,y1)+.5); A,B,C=a[i],b[i],c[i]
        w1=((X-A[0])*(C[1]-A[1])-(Y-A[1])*(C[0]-A[0]))/ar[i]; w2=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/ar[i]; w0=1-w1-w2; e=-1e-6; q=(w0>=e)&(w1>=e)&(w2>=e)
        if not q.any(): continue
        if z is not None: zz=w0*z[i,0]+w1*z[i,1]+w2*z[i,2]; q&=zz>zb[y0:y1,x0:x1]; zb[y0:y1,x0:x1][q]=zz[q]
        hit[y0:y1,x0:x1][q]=True; o[y0:y1,x0:x1][q]=(w0[...,None]*val[i,0]+w1[...,None]*val[i,1]+w2[...,None]*val[i,2])[q]
    return o,hit,zb
MF=mask(fr); ys,xs=np.where(MF); bx=(xs.min(),xs.max()+1,ys.min(),ys.max()+1)
def fit(M,sign):   # place the figure over the picture so that the outlines agree
    ys,xs=np.where(M); b=(xs.min(),xs.max()+1,ys.min(),ys.max()+1); s=(b[3]-b[2])/np.ptp(DV[:,1]); X=DV[:,0]*sign; p=np.array([(b[0]+b[1])/2-(X.max()+X.min())/2*s,(b[2]+b[3])/2+(DV[:,1].max()+DV[:,1].min())/2*s,s,s]); q=3; Y0=DV[:,1]
    def cost(p):
        h=np.zeros((H//q,W//q),bool); h[((p[1]-Y0*p[3])/q).astype(int).clip(0,H//q-1),((p[0]+X*p[2])/q).astype(int).clip(0,W//q-1)]=True; h=nd.binary_closing(h,iterations=1); m=M[q//2::q,q//2::q][:H//q,:W//q]; return 1-(h&m).sum()/(h|m).sum()
    r=minimize(cost,p,method='Nelder-Mead',options=dict(maxfev=int(os.environ.get('FEV',120)),initial_simplex=np.array([p]+[p+d for d in np.diag([6,6,s*.03,s*.03])]))); print('outline agrees',round(1-r.fun,3),'start',round(1-cost(p),3),r.x.round(1)); return r.x
pf=fit(MF,1); toF=lambda q:np.stack([pf[0]+q[:,0]*pf[2],pf[1]-q[:,1]*pf[3]],1)
FRONT=1.6
# ---- bones, placed in the front picture (x, y); depth is the middle of the body there
J=json.load(open(os.environ.get('JOINTS','/home/user/art3d/joints.json'))); names=list(J); par=[names.index(J[n][2]) if J[n][2] else -1 for n in names]
px=toF(V); mid=lambda x,y,r=10:(lambda k:(V[k,2].min()+V[k,2].max())/2 if k.any() else 0)((np.abs(px[:,0]-x)<r)&(np.abs(px[:,1]-y)<r))
JP=np.array([[(J[n][0]-pf[0])/pf[2],(pf[1]-J[n][1])/pf[3],mid(*J[n][:2])+(J[n][3] if len(J[n])>3 else 0)] for n in names]); print({n:p.round(2).tolist() for n,p in zip(names,JP)})
# ---- which bone owns which part, then let the borders melt over the surface
own=parts(px[:,0],px[:,1],V[:,2]); Hd=np.zeros((len(V),len(names))); Hd[np.arange(len(V)),[names.index(o) for o in own]]=1
e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); L=np.linalg.norm(V[e[:,0]]-V[e[:,1]],axis=1)+1e-4; N=len(V); A=sp.coo_matrix((np.full(len(e),.29),(e[:,0],e[:,1])),(N,N)).tocsr(); A=A+A.T; D=sp.diags(np.asarray(A.sum(1)).ravel()); tri=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1)/2; ma=np.bincount(F.ravel(),np.repeat(tri/3,3),N)+1e-9
width=np.array([WIDTH.get(o,.03) for o in own]); lu=splu(((D-A)+sp.diags(ma/width**2)).tocsc()); w=lu.solve((ma/width**2)[:,None]*Hd).clip(0); w/=w.sum(1,keepdims=True); I=np.argsort(-w,1)[:,:4]; Q=np.take_along_axis(w,I,1); Q/=Q.sum(1,keepdims=True)
# ---- colours: unfold the skin, look every point up in the two pictures, borrow from the neighbours where neither saw it
import xatlas; vm,Fi,uv=xatlas.parametrize(V.astype(np.float32),F.astype(np.uint32)); Fi=Fi.astype(int); nr=np.asarray(trimesh.Trimesh(V,F,process=False).vertex_normals); V2,N2=V[vm],nr[vm]; I,Q=I[vm],Q[vm]; print('unfolded',len(V2))
t=uv*TX; o,hit,_=raster(t[Fi],np.concatenate([V2,N2],1)[Fi],Fi,TX,TX); yy,xx=np.where(hit); pos=o[yy,xx,:3]; no=o[yy,xx,3:]; no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9
def look(img,M,to,sign):
    a=np.asarray(Image.open(img).convert('RGB')).astype(float)
    if FACE:   # curls that hang beside the jaw in the picture must not colour the cheek, nor bare temples the curls
        x0,x1,y0,y1=FACE['jaw']; mx0,mx1,my0,my1=FACE['mouth']; Y_,X_=np.mgrid[:H,:W]; lm=a.mean(2); bad=(X_>x0)&(X_<x1)&(Y_>y0)&(Y_<y1)&(lm<100)&~((X_>mx0)&(X_<mx1)&(Y_>my0)&(Y_<my1)); bad=nd.binary_dilation(bad,iterations=4)&(X_>x0-4)&(X_<x1+4)&(Y_>y0)&~((X_>mx0)&(X_<mx1)&(Y_>my0)&(Y_<my1)); good=(~bad)&(lm>125)&(X_>x0)&(X_<x1)&(Y_>y0-10)&(Y_<y1+4); i_=nd.distance_transform_edt(~good,return_indices=True)[1]; a[bad]=a[i_[0],i_[1]][bad]; sm=np.stack([nd.gaussian_filter(a[...,q],3) for q in range(3)],-1); a[bad]=sm[bad]
        t=(Y_<FACE['ear'])&(np.abs(X_-FACE['mid'])>FACE['temple'])&(a.mean(2)>72); a[t]*=(58/a.mean(2)[t])[:,None]; a[t]=a[t]*.5+np.array([66,46,40])*.5
    dd=nd.distance_transform_edt(M); yy_=np.arange(H)[:,None]; E=dd>np.where((yy_>HAIR-140)&(yy_<HAIR+6)|(yy_>880),4,9); ix=nd.distance_transform_edt(~E,return_indices=True)[1]; a=a[ix[0],ix[1]]; hd=np.arange(H)[:,None]<HAIR; ed=hd&(nd.distance_transform_edt(M)<16); lum=a.mean(2); a=np.where((ed&(lum>62)&((a.max(2)-a.min(2))<46))[...,None],a*(62/np.maximum(lum,1))[...,None],a); k=2; xy=to(V)*k; _,_,z=raster(xy[F],np.zeros((len(F),3,1)),F,H*k,W*k,V[F][:,:,2]*sign)
    q=to(pos); c=np.stack([nd.map_coordinates(a[...,i],[q[:,1]-.5,q[:,0]-.5],order=1,mode='nearest') for i in range(3)],1); zz=nd.map_coordinates(z,[q[:,1]*k-.5,q[:,0]*k-.5],order=0,mode='nearest'); see=pos[:,2]*sign>zz-.03; return c,see*np.clip((no[:,2]*sign-.12)/.88,0,1)**1.5
cf,wf=look(fr,MF,toF,1); C=[cf]; WT=[wf*np.clip(no[:,2]*2,0,1)*FRONT]; sc=2/np.ptp(V[:,1]); bs=V[:,1].min(); K=1024/2.58
part=np.asarray(own)[cKDTree(V).query(pos)[1]]
if os.path.exists(bk):   # the sheet with the back and both sides, painted over this very figure: every point's place on it is known
    A=np.asarray(Image.open(bk).convert('RGB')).astype(float); from sheet_map import VIEWS; SM=nd.binary_opening((255-A.min(2))>16); ps=(pos-[0,bs,0])*sc; Vs=(V-[0,bs,0])*sc; E=nd.binary_erosion(nd.binary_fill_holes(SM),iterations=2); ix=nd.distance_transform_edt(~E,return_indices=True)[1]; A=A[ix[0],ix[1]]
    for yaw,may,ux,px_,uy,py_ in VIEWS:
        t=np.radians(yaw); cs,sn=round(np.cos(t)),round(np.sin(t)); ln=lambda v,a,b:np.where(v<a[0],b[0]+(v-a[0])*(b[1]-b[0])/(a[1]-a[0]),np.where(v>a[-1],b[-1]+(v-a[-1])*(b[-1]-b[-2])/(a[-1]-a[-2]),np.interp(v,a,b))); raw=lambda q:np.stack([512+(cs*q[:,0]+sn*q[:,2])*K,819.2-q[:,1]*K],1); to=lambda q:np.stack([ln((cs*q[:,0]+sn*q[:,2])*K,ux,px_),ln(819.2-q[:,1]*K,uy,py_)],1); dep=lambda q:-sn*q[:,0]+cs*q[:,2]; hh=ww=1024; k=2; dV=dep(Vs); _,_,z=raster((raw(Vs)*k)[F],np.zeros((len(F),3,1)),F,hh*k,ww*k,dV[F])
        q=to(ps); qr=raw(ps); c=np.stack([nd.map_coordinates(A[...,i],[q[:,1]-.5,q[:,0]-.5],order=1,mode='nearest') for i in range(3)],1); zz=nd.map_coordinates(z,[(qr[:,1]*k-.5).clip(0,hh*k-1),(qr[:,0]*k-.5).clip(0,ww*k-1)],order=0,mode='nearest'); nn=-sn*no[:,0]+cs*no[:,2]; w=(dep(ps)>zz-.03)*np.clip((nn-.1)/.9,0,1)**2*np.isin(part,may)
        if yaw!=180: w=w*np.clip((.22-no[:,2])/.25,0,1)
        # the same cloth must have the same colour from every side: match where this view and the ones before it overlap
        W0=sum(WT); c0=sum(a*b[:,None] for a,b in zip(C,WT))/np.maximum(W0,1e-6)[:,None]
        for grp in(('head','neck'),('chest','spine','armL','armR'),('hips','legL','legR'),('shinL','shinR'),('footL','footR'),('foreL','foreR','handL','handR')):
            i=np.isin(part,grp); j=i&(w>.04)&(W0>.04); gain=np.clip((np.median(c0[j],0)+4)/(np.median(c[j],0)+4),.72,1.4) if j.sum()>300 else np.ones(3); print(yaw,grp[0],j.sum(),gain.round(2)); c[i]*=gain if grp[0] not in('head','footL') else np.clip(gain.mean(),.85,1.1)**.5
        C.append(c.clip(0,255)); WT.append(w)
WT=[w**1.6 for w in WT]; wt=sum(WT); c=sum(a*b[:,None] for a,b in zip(C,WT))/np.maximum(wt,1e-9)[:,None]; ok=wt>.012   # what no picture saw takes its colour from around the limb, not from further along it
ax=np.tile([0.,1.,0.],(len(pos),1)); 
for q_,a_,b_ in(('armL','armL','handL'),('foreL','armL','handL'),('handL','armL','handL'),('armR','armR','handR'),('foreR','armR','handR'),('handR','armR','handR')): u_=JP[names.index(b_)]-JP[names.index(a_)]; ax[part==q_]=u_/np.linalg.norm(u_)
grp=np.array([0 if p[:3] in('arm','for','han') else 1 if p in('head','neck') else 2 for p in part]); far=pos+ax*((pos*ax).sum(1)*4)[:,None]; far=np.concatenate([far,grp[:,None]*3.+(pos[:,:1]>0)*(grp[:,None]==0)*9.],1); T=cKDTree(far[ok]); d,j=T.query(far[~ok],k=40,workers=4); g=1/(d+.02)**2; g=g*np.clip((no[ok][j]*no[~ok][:,None]).sum(2)+.3,.05,1.3); c[~ok]=(c[ok][j]*g[...,None]).sum(1)/g.sum(1)[:,None]; print('seen',round(ok.mean(),3))
ypic=pf[1]-pos[:,1]*pf[3]; lum=c.mean(1)   # the pictures carry their own lamp light: even it out on cloth and limbs, the game has a sun of its own
for sel,lo_ in((np.isin(part,('chest','spine','hips'))&(c[:,0]-c[:,2]>60)&(ypic<HEMS[0]+14),75),(np.isin(part,('hips','legL','legR','spine'))&(c[:,2]>c[:,0])&(ypic<HEMS[1]+4),0),(np.isin(part,('legL','legR','shinL','shinR'))&(ypic>HEMS[1]+6)&(ypic<HEMS[2]-6),0),(np.isin(part,('foreL','foreR','handL','handR')),0)):
    i=np.nonzero(sel&(lum>lo_))[0]; q=np.random.default_rng(1).choice(i,min(1500,len(i)),replace=False); dd_,jj=cKDTree(pos[q]).query(pos[i],k=18,workers=4); sl=lum[q][jj].mean(1); c[i]*=(np.median(lum[i])/np.maximum(sl,20))[:,None]**.75
lum=c.mean(1); i=np.isin(part,('footL','footR','toeL','toeR'))&(c[:,0]-c[:,1]>22)&(lum<165); red=np.median(c[i&(c[:,0]-c[:,1]>120)],0); k_=np.clip((lum[i]/red.mean())**.6,.55,1.25)[:,None]; c[i]=c[i]*.2+red*k_*.8   # leather stays red all the way round
i=(part=='head')&(no[:,2]<.75)&(lum>165)&(c[:,0]-c[:,2]<95)&(ypic>FACE['ear']-30); sk=np.median(c[(part=='head')&(lum>140)&(lum<190)&(c[:,0]-c[:,2]>60)],0); c[i]=c[i]*.15+sk*.85; print('red',red.round(),'skin',sk.round(),i.sum())
np.savez(src[:-4]+'_raw.npz',c=c,pos=pos,no=no,part=part.astype(str),yy=yy,xx=xx,pic=toF(pos),V=V,F=F,nr=nr,vm=vm,Fi=Fi,uv=uv,own=np.asarray(own).astype(str),picV=toF(V),TX=TX)
tex=np.zeros((TX,TX,3)); tex[yy,xx]=c; ix=nd.distance_transform_edt(~hit,return_indices=True)[1]; tex=tex[ix[0],ix[1]]; Image.fromarray(tex.clip(0,255).astype('uint8')).save(out+'/skin.png'); Image.fromarray(tex.clip(0,255).astype('uint8')).resize((1024,1024),Image.LANCZOS).save(out+'/skin.webp',quality=90)
s=2/np.ptp(V[:,1]); base=V[:,1].min(); g=lambda p:(p-[0,base,0])*s   # two units tall, feet on the ground
head=dict(names=names,parents=par,joints=g(JP).round(4).tolist(),n=len(V2),f=len(Fi)); json.dump(head,open(out+'/fig.json','w'))
with open(out+'/fig.bin','wb') as h: h.write(g(V2).astype('<f4').tobytes()); h.write(N2.astype('<f4').tobytes()); h.write(uv.astype('<f4').tobytes()); h.write(Q.astype('<f4').tobytes()); h.write(I.astype('<u2').tobytes()); h.write(Fi.astype('<u4').tobytes())
print('done',len(V2),len(Fi),os.path.getsize(out+'/fig.bin'))
