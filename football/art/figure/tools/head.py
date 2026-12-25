# a child's head: the mesh made from his picture, turned into a light piece that sits on the shared body.   head.py id
# colours: the front from the picture itself; hair, skin and extras elsewhere from what lies next to them on the surface
import sys,json,os,numpy as np,trimesh,fast_simplification as fs; from PIL import Image; from scipy import ndimage as nd,sparse as sp; from scipy.spatial import cKDTree; from scipy.optimize import minimize; from rast import raster; from pack import pack,H0
id_=sys.argv[1]; D='/home/user/art3d/heads/'; cfg=json.load(open(D+'heads.json')).get(id_,{}); NF=cfg.get('faces',9000)
m=trimesh.load(D+'mesh/'+id_+'.ply',process=False); V=np.asarray(m.vertices,float); F=np.asarray(m.faces); F=F[:,::-1] if m.volume<0 else F
def adj(F,N): e=np.concatenate([F[:,[0,1]],F[:,[1,2]],F[:,[2,0]]]); A=sp.coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(N,N)).tocsr(); return ((A+A.T)>0).astype(float)
A=adj(F,len(V)); Wm=sp.diags(1/np.maximum(np.asarray(A.sum(1)).ravel(),1))@A
for i in range(8):
    for k in(.5,-.53): V=V+k*(Wm@V-V)
im=Image.open(D+id_+'.png').convert('RGB'); a=np.asarray(im).astype(float); H,W=a.shape[:2]; M=(255-a.min(2))>14; M=nd.binary_fill_holes(M)
# ---- lay the mesh over the picture
ys,xs=np.where(M); s=(ys.max()-ys.min())/np.ptp(V[:,1]); p0=np.array([(xs.min()+xs.max())/2-(V[:,0].max()+V[:,0].min())/2*s,(ys.min()+ys.max())/2+(V[:,1].max()+V[:,1].min())/2*s,s,s]); q=3; dv=np.concatenate([V,V[F].mean(1)])
def cost(p): h=np.zeros((H//q+1,W//q+1),bool); h[((p[1]-dv[:,1]*p[3])/q).astype(int).clip(0,H//q),((p[0]+dv[:,0]*p[2])/q).astype(int).clip(0,W//q)]=1; h=nd.binary_closing(h); mm=np.zeros_like(h); t=M[::q,::q]; mm[:t.shape[0],:t.shape[1]]=t; return 1-(h&mm).sum()/(h|mm).sum()
r=minimize(cost,p0,method='Nelder-Mead',options=dict(maxfev=90,initial_simplex=np.array([p0]+[p0+d for d in np.diag([6,6,s*.04,s*.04])]))); p=r.x; print(id_,'outline agrees',round(1-r.fun,3)); to=lambda P:np.stack([p[0]+P[:,0]*p[2],p[1]-P[:,1]*p[3]],1)
# lips and lids are painted, not carved: ledges there would throw shadows across the painted smile
q0=to(V); u0=cfg['chin']-cfg['eye']; m0,h0_=cfg['mid'],cfg['half']; bump=lambda c,r,f_:1-(lambda t:t*t*(3-2*t))(np.clip((np.abs(c)-r)/f_,0,1)); fr0=V[:,2]>V[(np.abs(q0[:,0]-m0)<h0_*.5)&(np.abs(q0[:,1]-cfg['mouth'])<u0*.2),2].max()-.20
wm=bump(q0[:,0]-m0,h0_*.46,h0_*.22)*bump(q0[:,1]-(cfg['mouth']+u0*.02),u0*.13,u0*.10)*fr0; we=bump(np.abs(q0[:,0]-m0)-h0_*.50,h0_*.26,h0_*.12)*bump(q0[:,1]-cfg['eye'],u0*.13,u0*.1)*fr0; W3=(wm*cfg.get('lips',1))[:,None]; W4=(we*cfg.get('lids',.8))[:,None]
idx=np.where(we>0)[0]; Wi=Wm[idx]; Wb=W4[idx]*.6
for i in range(45): V[idx]+=(Wi@V-V[idx])*Wb
V0,F0=V,F; V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=int(NF*2.1)); V=V.astype(float); nr=np.asarray(trimesh.Trimesh(V,F,process=False).vertex_normals).copy(); xy=to(V)
if len(sys.argv)>2 and sys.argv[2]=='lay':
    o,h,_=raster(xy[F],nr[F],F,H,W,V[F][:,:,2]); g=np.clip(o@np.array([-.3,.5,.8]),0,1)*200+40; g[~h]=255; Image.fromarray(np.concatenate([a.astype('uint8'),np.repeat(g[...,None],3,2).astype('uint8')],1)).save(D+id_+'_lay.png'); sys.exit()
lumi_=lambda c:np.asarray(c).mean(-1); S=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); mid,eye,mouth,chin,cut,hw=[cfg[k] for k in('mid','eye','mouth','chin','cut','half')]; u=chin-eye   # u: eyes to chin in the picture, the measure of the face; half: half the width of the face at the eyes
hexc=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float); skin,hair=hexc(cfg['skin']),hexc(cfg['hair']); extra=[hexc(c) for c in cfg.get('extra',[])]
# ---- classes in the picture: 0 skin, 1 hair, 2 shirt, 3.. extras
def lab(c): c=np.clip(c,0,255)/255; l=(c**2.2)@np.array([.2126,.7152,.0722]); r_=c.sum(-1)+.06; return np.stack([l**.42*1.0,c[...,0]/r_*2.2,c[...,1]/r_*2.2,c[...,2]/r_*2.2],-1)
Y,X=np.mgrid[:H,:W]; soft=np.stack([nd.gaussian_filter(a[...,i],1.2) for i in range(3)],-1); P_=[skin,hair,np.array([150,150,150.])]+extra; d=np.stack([np.linalg.norm((lab(soft)-lab(c))*[1.5,1,1,1],axis=-1) for c in P_],-1); d[...,2]+=np.where(Y>cut-6,0,9); d[...,0]-=.05
for i in range(len(extra)):   # bands, beads, glasses: only close to their own colour, and only where the notes say they are
    far=d[...,3+i]>cfg.get('near',.3); z=(cfg.get('zone') or [None]*9)[i]; far|=(~((X>z[0]+mid)&(X<z[2]+mid)&(Y>z[1])&(Y<z[3])) if z else False); no_=cfg.get('notin'); far|=(((X-mid)/no_[0])**2+((Y-(eye+.3*u))/no_[1])**2<1) if no_ else False; d[...,3+i]+=far*9
cls=d.argmin(-1); face=((X-mid)/(hw*.86))**2+((Y-(eye+u*.28))/(u*.80))**2<1; cls[face&(cls!=0)&(cls<(3 if cfg.get('glasses') else 99))]=0; ax_=np.abs(X-mid)
if not cfg.get('scarf'): cls[(Y>eye+u*.45)&(Y<cut-3)&(ax_<hw*.8)&(cls==1)]=0; e0,e1=cfg.get('ears',(-.15,.75)); cls[(cls==0)&(Y<chin)&((ax_>hw*1.42)|((ax_>hw*.93)&((Y<eye+u*e0)|(Y>eye+u*e1)))|(Y<eye-u*cfg.get('brow',.95)))]=1
if not cfg.get('noears') and not cfg.get('scarf'):   # an ear in its own shade is still an ear
    er=(ax_>hw*1.03)&(ax_<hw*1.5)&(Y>eye-u*.12)&(Y<eye+u*cfg.get('earlow',.40))&(cls==1)&(((lumi_(soft)>lumi_(skin)*.40)&(lumi_(soft)>lumi_(hair)*1.25)&(soft[...,0]-soft[...,1]>18))|((soft[...,1]<soft[...,0]*.62)&(soft[...,0]>55))); cls[nd.binary_opening(er,iterations=1)]=0
# ---- seen from the front?
k=2; _,_,zb=raster(xy[F]*k,np.zeros((len(F),3,1)),F,H*k,W*k,V[F][:,:,2]); zat=lambda q,z:z>nd.map_coordinates(zb,[(q[:,1]*k-.5).clip(0,H*k-1),(q[:,0]*k-.5).clip(0,W*k-1)],order=0,mode='nearest')-.02
IN=nd.distance_transform_edt(M); inn=nd.map_coordinates(IN,[xy[:,1],xy[:,0]],order=1,mode='nearest'); vis=zat(xy,V[:,2])&(nr[:,2]>.3)&(inn>2.5); vc=cls[xy[:,1].round().astype(int).clip(0,H-1),xy[:,0].round().astype(int).clip(0,W-1)]; nc=len(P_)
A=adj(F,len(V)).tocoo(); dv_=V[A.col]-V[A.row]; L=np.linalg.norm(dv_,axis=1)+1e-9; kr=((nr[A.col]-nr[A.row])*dv_).sum(1)/L; w=np.exp(-np.clip(-kr,0,None)*cfg.get('crease',7))+2e-3; Gw=sp.coo_matrix((w,(A.row,A.col)),A.shape).tocsr(); Gw=(Gw+Gw.T)/2; deg=np.asarray(Gw.sum(1)).ravel()
seed=np.zeros((len(V),nc)); seed[vis,vc[vis]]=1; ztop=V[vis,2].max(); nh=cfg.get('neck',.48)*hw/p[2]; nb_=(xy[:,1]>chin+(cut-chin)*.45)&(xy[:,1]<cut-2)&(np.abs(xy[:,0]-mid)<hw*.3); zf=np.percentile(V[nb_&(nr[:,2]>.3),2],80); zk=np.percentile(V[nb_&(nr[:,2]<-.3)&(V[:,2]<zf-nh),2],88); zc=(zf+zk)/2; nh=max(nh,(zf-zk)/2); print('neck from',zf.round(2),'to',zk.round(2))   # middle of the neck in depth
bk=~vis&(V[:,2]<zc-.02)&(nr[:,2]<0); up_=bk&(xy[:,1]<chin-u*cfg.get('nape',.15)); ear_=bk&(np.abs(xy[:,0]-mid)>hw*1.09)&(xy[:,1]>eye+u*cfg.get('ears',(-.15,.75))[0])&(xy[:,1]<eye+u*cfg.get('ears',(-.15,.75))[1])&(not cfg.get('noears')); ev=vis&(vc==0)&(np.abs(xy[:,0]-mid)>hw*1.03)&(xy[:,1]>eye-u*.1)&(xy[:,1]<eye+u*.6)
if ev.sum()>4: ear_&=(V[:,2]>np.percentile(V[ev,2],12)-.075)&(np.abs(xy[:,0]-mid)<np.abs(xy[ev,0]-mid).max()+3)
up_&=~ear_; seed[up_]=0; seed[up_,1]=.6; seed[ear_]=0; seed[ear_,0]=.6; lo_=bk&(xy[:,1]>chin+u*.05)&(np.abs(xy[:,0]-mid)<hw*.62)&(V[:,2]>zc-.3); 
if not cfg.get('long'): seed[lo_]=0; seed[lo_,0]=.6
from scipy.sparse.linalg import splu; B=seed.sum(1); pr=splu((sp.diags(deg+B*30+1e-5)-Gw).tocsc()).solve(seed*30); pr/=pr.sum(1,keepdims=True)+1e-9; own=pr.argmax(1); print('classes',np.bincount(own,minlength=nc))
if cfg.get('band'):   # a band lies in a plane: found from the part that is seen, carried on round the head, down to the height that the notes give
    q_=vis&(vc==3); B_=V[q_]; c0=np.median(B_,0); nn_=np.linalg.svd(B_-c0,full_matrices=False)[2][2]; ds=np.abs((V-c0)@nn_); h_=np.percentile(ds[q_],85)*1.1; j=(ds<h_)&(xy[:,1]<cfg['band'])&(np.abs(xy[:,0]-mid)<hw*1.3)&~(vis&(vc==0)); j|=q_; pr[j]=0; pr[j,3]=1; k_=~j&(pr.argmax(1)==3); pr[k_,3]=0; pr[k_,1]+=.01; own=pr.argmax(1); print('band',nn_.round(2),round(h_,3),j.sum())
if cfg.get('scarf'):   # only what the picture shows inside the face is skin; all the rest is cloth
    qx=xy.round().astype(int); inp=cls[qx[:,1].clip(0,H-1),qx[:,0].clip(0,W-1)]==0; ov=((xy[:,0]-mid)/(hw*1.03))**2+((xy[:,1]-(eye+.1*u))/(u*.93))**2<1
    fc=(inp&ov&(V[:,2]>zc-.02)&(nr[:,2]>-.25)).astype(float); W2=sp.coo_matrix((np.ones(len(A.row)),(A.row,A.col)),A.shape).tocsr(); W2=sp.diags(1/np.maximum(np.asarray(W2.sum(1)).ravel(),1))@W2
    for i in range(5): fc=.4*fc+.6*(W2@fc)
    fc=np.clip((fc-.5)*3+.5,0,1); pr[:]=0; pr[:,0]=fc; pr[:,1]=1-fc; own=pr.argmax(1)
# ---- cut: the shirt goes, the neck ends just inside the collar of the body
if cfg.get('trim'): own=np.where((own!=0)&(xy[:,1]>cfg['trim']),2,own)
low=xy[:,1]>cut; gone=low&(np.isin(own,(0,2))|bool(cfg.get('cutall'))) | (own==2); f=F[~gone[F].all(1)]; el=np.linalg.norm(V[f]-V[np.roll(f,1,1)],axis=2).max(1); f=f[~((el>.11)&(xy[f][:,:,1].max(1)>cut-4))]; f=f[~(gone[f].any(1)&(own[f]==1).any(1))]
import scipy.sparse.csgraph as cg; nlab,lb=cg.connected_components(adj(f,len(V))); ct=np.bincount(lb[f[:,0]],minlength=nlab); f=f[ct[lb[f[:,0]]]>len(f)*.006]; use,i=np.unique(f,return_inverse=True); f=i.reshape(-1,3); print('faces',len(f))
# ---- the mouth: ledges and hollows there would tear the painted smile, so one smooth sheet is laid over it
if cfg.get('lips',1):
    rx,ry,yc_=hw*.70,u*cfg.get('lip',.225),mouth+u*.045; st=3; gx,gy=np.meshgrid(np.arange(mid-rx,mid+rx+st,st),np.arange(yc_-ry,yc_+ry+st,st)); em=lambda x_,y_:np.abs((x_-mid)/rx)**3+np.abs((y_-yc_)/ry)**3; e=em(gx,gy); Z=nd.map_coordinates(zb,[(gy*k-.5).clip(0,H*k-1),(gx*k-.5).clip(0,W*k-1)],order=0); Z=nd.median_filter(Z,5); kn=(e>.62)&(Z>Z.max()-.22); ux,uy=(gx-mid)/hw,(gy-mouth)/u; Q_=np.stack([np.ones(e.shape),ux,uy,ux**2,uy**2,ux*uy],-1); co=np.linalg.lstsq(Q_[kn],Z[kn],rcond=None)[0]; q_=Q_@co; R_=np.where(kn,Z-q_,0)
    for i in range(700): B_=nd.gaussian_filter(R_,1.2,mode='nearest'); R_=np.where(kn,Z-q_,B_)
    Z=nd.gaussian_filter(q_+R_,1.0)+.0015-.007*S(e,.86,1.02); q3=xy[f]; gone_=(em(q3[...,0],q3[...,1])<.72).all(1)&(V[f][...,2]>Z.max()-.34).all(1)&(own[f]!=1).all(1); f=f[~gone_]; f=use[f]; ev_=em(xy[:,0],xy[:,1]); pk=(V[:,2]>Z.max()-.3)&(own!=1); V=V.copy(); V[:,2]-=.045*(1-S(ev_,.55,.80))*pk; n_=len(V); PV=np.stack([(gx-p[0])/p[2],(p[1]-gy)/p[3],Z],-1); h_,w_=e.shape; id2=n_+np.arange(h_*w_).reshape(h_,w_); oke=(e<1.02); c0,c1,c2,c3=id2[:-1,:-1],id2[:-1,1:],id2[1:,:-1],id2[1:,1:]; ok4=oke[:-1,:-1]&oke[:-1,1:]&oke[1:,:-1]&oke[1:,1:]; new=np.concatenate([np.stack([c0,c2,c1],-1)[ok4],np.stack([c1,c2,c3],-1)[ok4]])
    NP=np.stack([-np.gradient(Z,st/p[2],axis=1),np.gradient(Z,st/p[3],axis=0),np.ones_like(Z)],-1); NP/=np.linalg.norm(NP,axis=-1,keepdims=True); PV,NP=PV.reshape(-1,3),NP.reshape(-1,3); PV2,new2=fs.simplify(PV.astype(np.float32),(new-n_).astype(np.int32),target_count=700); nn_=cKDTree(PV).query(PV2)[1]; PV,NP,new=PV2.astype(float),NP[nn_],new2+n_
    V=np.concatenate([V,PV]); nr=np.concatenate([nr,NP]); F=np.concatenate([F,new]); f=np.concatenate([f,new]); pz=np.zeros((len(PV),nc)); pz[:,0]=1; pr=np.concatenate([pr,pz]); own=pr.argmax(1); xy=to(V); SHEET=(n_,NP); use,i=np.unique(f,return_inverse=True); f=i.reshape(-1,3); print('mouth sheet',len(new),'taken out',gone_.sum())
# ---- to the size and place of the body (two units tall): chin and neck go where the first boy has them
J=dict(zip(H0['names'],np.array(H0['joints']))); BD=np.load('/home/user/art3d/boy_s_raw.npz',allow_pickle=True); bv,bp,bo=BD['V'],BD['picV'],BD['own'].astype(str); sb=2/np.ptp(bv[:,1]); base=bv[:,1].min(); ln=np.polyfit(bp[:,1],(bv[:,1]-base)*sb,1); yb=lambda py:ln[0]*py+ln[1]; nk=bv[bo=='neck']; zb0=(nk[:,2].min()+nk[:,2].max())/2*sb*.5+J['neck'][2]*.5; wb=np.ptp(np.percentile(nk[:,0],[3,97]))*sb
NK=(0,1,2) if cfg.get('cutall') or cfg.get('scarf') else (0,2); EYE,CHIN,CUT=yb(181),yb(285),yb(322); g=(EYE-CHIN)/u*cfg.get('scale',1)   # units for every pixel of this picture
def place(Q):
    q=to(Q); y=CHIN+(chin-q[:,1])*g; b=q[:,1]>chin; y=np.where(b,CHIN-(q[:,1]-chin)*(CHIN-CUT)/max(cut-chin,1),y); y=np.where(q[:,1]>cut,CUT-(q[:,1]-cut)*g,y); return np.stack([(q[:,0]-mid)*g,y,(Q[:,2]-zc)*p[2]*g+zb0],1)
Pn=place(V); t=S(xy[:,1],chin-u*.1,cut); atn=np.abs(V[:,2]-zc)<nh*1.7; nn=(xy[:,1]>cut-14)&(xy[:,1]<cut+4)&np.isin(own,NK[:-1])&atn&(np.abs(xy[:,0]-mid)<hw*.7); wn=np.ptp(np.percentile(Pn[nn,0],[3,97])) if nn.sum()>9 else wb; f_=np.clip(wb*1.0/wn,.6,1.5); print('neck',round(wn,3),'->',round(wb,3)); t=t*np.isin(own,NK)*(np.abs(Pn[:,0])<max(wn,wb))*atn; fl_=S(Pn[:,1],CHIN*.35+CUT*.65,CUT-.01)*np.isin(own,NK)*(np.abs(Pn[:,0])<max(wn,wb))*atn*cfg.get('flare',.12); Pn[:,0]*=1+(f_-1)*t+fl_; Pn[:,2]=zb0+(Pn[:,2]-zb0)*(1+(f_-1)*t+fl_*1.05); Pn[:,1]-=fl_*.03; rr=np.hypot(Pn[:,0]-.013,Pn[:,2]-.008); lim=.098+S(Pn[:,1],1.462,1.50)*.3; k_=np.isin(own,NK)&atn&(rr>lim); f1=np.where(k_,lim/np.maximum(rr,1e-6),1); Pn[:,0]=.013+(Pn[:,0]-.013)*f1; Pn[:,2]=.008+(Pn[:,2]-.008)*f1   # the foot of the neck spreads under the collar
n3=np.asarray(trimesh.Trimesh(Pn,F,process=False).vertex_normals).copy(); same=adj(F,len(V)).tocoo(); ok=own[same.row]==own[same.col]; G=sp.coo_matrix((np.ones(ok.sum()),(same.row[ok],same.col[ok])),same.shape).tocsr(); kv=np.where(own==0,.7,cfg.get('smooth',.12))[:,None]
for i in range(6): m_=G@n3; m_/=np.linalg.norm(m_,axis=1,keepdims=True)+1e-9; n3=n3*(1-kv)+m_*kv; n3/=np.linalg.norm(n3,axis=1,keepdims=True)+1e-9
HOOD=None
if cfg.get('scarf'):   # the scarf is made anew as one smooth hood just under the cloth of the front: over the head, round the back, in soft folds down into the collar
    cl=own==1; sk_=own==0; dirs=lambda t,q:np.stack([np.sin(t)*np.cos(q),np.sin(q),np.cos(t)*np.cos(q)],-1); hy=EYE+.03; hc_=np.array([np.median(Pn[sk_,0]),hy,(np.percentile(Pn[sk_,2],50)+np.percentile(Pn[cl&(Pn[:,1]>EYE+.05),2],5))/2]); D_=Pn-hc_; rs=np.linalg.norm(D_,axis=1); U_=D_/np.maximum(rs,1e-6)[:,None]; th_=np.arctan2(D_[:,0],D_[:,2])
    gt,gp=np.meshgrid(np.linspace(-np.pi,np.pi,48,endpoint=False),np.linspace(-.35,1.55,16),indexing='ij'); GD=dirs(gt,gp).reshape(-1,3); cv_=np.where(cl&(Pn[:,1]>hy-.09))[0]; Rg=np.array([np.percentile(rs[cv_[z_]],45) if len(z_)>3 else np.nan for z_ in cKDTree(U_[cv_]).query_ball_point(GD,.2)]); gd_=~np.isnan(Rg); T2=cKDTree(GD[gd_])
    def RS(d_): dq,iq=T2.query(d_,k=16); wq=np.exp(-(dq/.2)**2)+1e-9; return (Rg[gd_][iq]*wq).sum(1)/wq.sum(1)
    sv_=np.where(sk_&(xy[:,1]<chin+u*.02))[0]; T3=cKDTree(U_[sv_])
    def under(P):   # keep a point of the hood inside the face
        d_=P-hc_; r_=np.linalg.norm(d_,axis=1); d_=d_/r_[:,None]; dq,iq=T3.query(d_,k=5); on=dq[:,2]<.10; lim=rs[sv_][iq].min(1)-.014; return hc_+d_*np.where(on,np.minimum(r_,lim),r_)[:,None]
    nt=80; th=np.linspace(-np.pi,np.pi,nt,endpoint=False); at=np.abs(th); P2=[]; na=14; nb=20
    for q_ in np.linspace(1.5,0,na): d_=dirs(th,np.full(nt,q_)); P2.append(under(hc_+d_*(RS(d_)*(1-.016*(1-S(at,1.3,1.6))))[:,None]))
    R0=RS(dirs(th,np.zeros(nt)))*(1-.016*(1-S(at,1.3,1.6))); y1=CUT-.035; nb_=np.array([.013,.008])
    for v_ in np.linspace(0,1,nb)[1:]:
        q_=S(v_,.12,.96); e_=np.sin(np.pi*S(v_,.3,1)); fo=1+(.022*np.sin(th*7+1.1+v_*1.5)+.012*np.sin(th*12+v_*3))*e_; r_=(R0*(1-q_)+q_*.112)*fo; c_=hc_[[0,2]]*(1-q_)+q_*nb_; p_=np.stack([c_[0]+np.sin(th)*r_,np.full(nt,hy+(y1-hy)*v_),c_[1]+np.cos(th)*r_],1); P2.append(under(p_) if hy+(y1-hy)*v_>CHIN-.012 else p_)
    P2=np.concatenate(P2); i_,j_=np.mgrid[:na+nb-2,:nt]; a_,b_,c_,d_=[x.ravel() for x in(i_*nt+j_,i_*nt+(j_+1)%nt,(i_+1)*nt+j_,(i_+1)*nt+(j_+1)%nt)]; q2=np.concatenate([np.stack([a_,c_,b_],1),np.stack([b_,c_,d_],1)]); q2=np.concatenate([q2,[[j,(j+1)%nt,len(P2)] for j in range(nt)]]); P2=np.concatenate([P2,[hc_+[0,RS(np.array([[0,1.,0]]))[0]*.985,0]]])
    if np.einsum('ij,ij->i',np.cross(P2[q2[:,1]]-P2[q2[:,0]],P2[q2[:,2]]-P2[q2[:,0]]),P2[q2].mean(1)-hc_).mean()<0: q2=q2[:,::-1]
    N2=np.asarray(trimesh.Trimesh(P2,q2,process=False).vertex_normals).copy()
    mix=np.where(cl,S(np.abs(th_),.85,1.35)*.97,0); Pn=hc_+D_*(1+mix*(RS(U_)*1.002/np.maximum(rs,1e-6)-1))[:,None]; n3=n3*(1-mix)[:,None]+U_*mix[:,None]; n3/=np.linalg.norm(n3,axis=1,keepdims=True)+1e-9
    kill=cl&((np.abs(th_)>1.5)|(Pn[:,1]<hy-.02)&((np.abs(th_)>1.25)|(Pn[:,1]<CHIN+.01)))|(~cl&((Pn[:,1]<CHIN-.03)|(np.abs(th_)>1.22))); f=use[f]; f=f[~kill[f].any(1)]; nl_,lb_=cg.connected_components(adj(f,len(Pn))); ct_=np.bincount(lb_[f[:,0]],minlength=nl_); f=f[ct_[lb_[f[:,0]]]>len(f)*.02]; f0_=f.copy()
    n0_=len(Pn); f=np.concatenate([f,q2+n0_]); Pn=np.concatenate([Pn,P2]); n3=np.concatenate([n3,N2]); use,i=np.unique(f,return_inverse=True); f=i.reshape(-1,3)
    smp_=lambda P,F_:trimesh.sample.sample_surface(trimesh.Trimesh(P,F_,process=False),160000,seed=1)[0]; HOOD=(cKDTree(smp_(Pn,f0_)),cKDTree(smp_(P2,q2))); print('hood',len(q2))
# ---- colour
A0=adj(F0,len(V0)); dg=np.maximum(np.asarray(A0.sum(1)).ravel(),1); Hc=V0.copy()
for i in range(6): Hc=Hc*.3+.7*(sp.diags(1/dg)@A0@Hc)
n0=np.asarray(trimesh.Trimesh(V0,F0,process=False).vertex_normals); cav=((V0-Hc)*n0).sum(1); cav=cav/np.percentile(np.abs(cav),90); TH=cKDTree(V0); TV=cKDTree(V); med=np.median(a[(cls==0)&(Y>eye-u*.2)&(Y<chin)&(np.abs(X-mid)<hw*.8)&M],0); print('skin',med.round()); lumi=lambda c:c.mean(-1)
okk=(cls==0)&M&(IN>3)&(np.abs(lumi(a)-med.mean())<60)&(Y<chin+u*.1); wt=nd.gaussian_filter(okk.astype(float),u*.22); low_=nd.gaussian_filter(lumi(a)*okk,u*.22)/np.maximum(wt,1e-3); gain=np.where(wt>.05,(med.mean()/np.maximum(low_,20)),1).clip(.7,1.5)**.65; al=a*gain[...,None]   # even light on the face
inside=nd.distance_transform_edt(~(IN>2.5),return_indices=True)[1]; al=al[inside[0],inside[1]]
feat=((ax_<hw*cfg.get('eyes',.82))&(Y>eye-u*.24)&(Y<eye+u*.2))|((ax_<hw*.78)&(Y>eye-u*cfg.get('brow',.95)*.62)&(Y<=eye-u*.24))|((ax_<hw*.6)&(Y>mouth-u*.34)&(Y<mouth+u*.2))   # brows, eyes, nose, mouth: only here may the face be dark or white
odd=(np.abs(lumi(al)-med.mean())>med.mean()*.27)|(al[...,0]-al[...,2]<(med[0]-med[2])*.62); odd=nd.binary_dilation(odd&~feat,iterations=3)&~feat; g_=~odd&(cls==0)&(Y<cut); ix_=nd.distance_transform_edt(~g_,return_indices=True)[1]; f2=al[ix_[0],ix_[1]]; f2=np.stack([nd.gaussian_filter(f2[...,i],4) for i in range(3)],-1); al=np.where((odd|(~feat&(cls!=0)))[...,None],f2,al)
inv=dict(P=Pn,T=cKDTree(Pn[:len(V)]))
def colour(P,no):
    d_,j=inv['T'].query(P,k=4,workers=4); w_=1/(d_+1e-5); w_/=w_.sum(1,keepdims=True); O=(V[j]*w_[...,None]).sum(1); q=(pr[j]*w_[...,None]).sum(1); q=q**4; q/=q.sum(1,keepdims=True); xy_=to(O)
    ex=np.stack([mid+P[:,0]/g,chin-(P[:,1]-CHIN)/g],1); fa=ex[:,1]<chin-u*.12; xy_[fa]=ex[fa]; O[fa]=np.stack([(ex[fa,0]-p[0])/p[2],(p[1]-ex[fa,1])/p[3],(P[fa,2]-zb0)/(p[2]*g)+zc],1)   # above the chin the way back to the picture is exact: eyes stay crisp
    nz=(nr[j]*w_[...,None]).sum(1)[:,2]; smp=lambda im_:np.stack([nd.map_coordinates(im_[...,i],[xy_[:,1],xy_[:,0]],order=1,mode='nearest') for i in range(3)],1)
    pic=smp(al); raw=smp(a); see=zat(xy_,O[:,2])*S(nz,.22,.6); mm_=bump(xy_[:,0]-mid,hw*.52,hw*.2)*bump(xy_[:,1]-(mouth+u*.02),u*.16,u*.08)*(O[:,2]>zc+(zf-zc)*.2); see=np.maximum(see,mm_*S(nz,-.35,0)); c_=cav[TH.query(O,workers=4)[1]].clip(-1.6,1.6); shade=np.clip(1+c_*(.24 if HOOD is None else .07),.5,1.4)[:,None]
    fl=[med*np.array([.985,.96,.95])]+[hexc(cfg.get('hairfill',cfg['hair']))*shade]+[np.tile(med,(1,1))*np.ones((len(P),1))]+[e*shade for e in extra]; fill=sum(q[:,i:i+1]*(x if x.ndim>1 else np.tile(x,(len(P),1))) for i,x in enumerate(fl))
    hc=hexc(cfg.get('hairfill',cfg['hair'])); lr=lumi(raw)[:,None]; hp=raw*np.minimum(1,lumi(hc)*cfg.get('shine',1.6)/np.maximum(lr,1))*.45+.55*hc*np.clip(lr/np.maximum(lumi(hc),1),.55,1.5); isf=(q[:,0]+q[:,2])[:,None]; isx=q[:,3:].sum(1)[:,None]; fr=pic*isf+raw*isx+hp*(1-isf-isx).clip(0,1); side=np.abs(xy_[:,0]-mid)/hw; see=see*np.where((q[:,0]>.5)&(side>.95),.35,1)*np.where(xy_[:,1]>chin+u*.12,.0,1)
    k_=see[:,None]; out=fr*k_+fill*(1-k_)
    if HOOD: h_=HOOD[1].query(P,workers=4)[0]<HOOD[0].query(P,workers=4)[0]; out[h_]=hexc(cfg['hair'])
    return out
pack(Pn[use],n3[use],f,colour,'/home/user/art/g3/img/fig/heads/'+id_,TX=1536,size=768,extra=dict(skin=[round(float(v),1) for v in med]))
