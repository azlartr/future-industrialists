# the body all children share: the first boy below his collar, unfolded anew, with every point's cloth written down, then dressed for each team.
#   body.py out_dir            -> body.json body.bin  mask.png (red skin, green leather)  <team>.webp <team>_gk.webp
import sys,os,json,numpy as np; from PIL import Image; from scipy import ndimage as nd; from scipy.spatial import cKDTree; from rast import raster; exec(open('/home/user/art3d/parts.py').read())
out=sys.argv[1]; os.makedirs(out,exist_ok=True); KIT='/home/user/art3d/kit/'; TX=1536; SRC='/home/user/art/g3/img/fig/boy/'
D=np.load('boy_s_raw.npz',allow_pickle=True); C=np.load('boy_s_collar.npz'); V,F,vm=D['V'],D['F'],D['vm']; own=D['own'].astype(str); pv=D['picV']; h=json.load(open(SRC+'fig.json')); n=h['n']; b=open(SRC+'fig.bin','rb').read(); o=0
def take(k,t):
    global o; a=np.frombuffer(b,t,n*k,o).reshape(n,k); o+=a.nbytes; return a
P,N_,_,W_,J_=take(3,'<f4'),take(3,'<f4'),take(2,'<f4'),take(4,'<f4'),take(4,'<u2'); inv=np.zeros(len(V),int); inv[vm]=np.arange(n); P,N_,W_,J_=P[inv],N_[inv],W_[inv],J_[inv]
ring=lambda v,q:(lambda f:np.interp(f%36,np.arange(37),np.append(v,v[0])))((np.arctan2(q[:,2]-C['ce'][1],q[:,0]-C['ce'][0])+np.pi)/(2*np.pi)*36-.5)
top=ring(C['top'],V); near=(np.abs(pv[:,0]-FACE['mid'])<92)&(pv[:,1]<352); up=(own=='head')|(near&(pv[:,1]<top-9)); f=F[~up[F].any(1)]; hd=F[up[F].any(1)]
import trimesh; cc=trimesh.graph.connected_components(np.concatenate([f[:,:2],f[:,1:]]),min_len=1); big=max(cc,key=len); f=f[np.isin(f[:,0],big)]; print('body faces',len(f),'head faces',len(hd))
import xatlas; at=xatlas.Atlas(); at.add_mesh(P.astype(np.float32),f.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_iterations=3; co.normal_deviation_weight=1.2; po=xatlas.PackOptions(); po.padding=4; po.resolution=1024; at.generate(co,po); m,fi,uv=at[0]; fi=fi.astype(int); print('unfolded',len(m),'pages',at.atlas_count,'used',round(float(at.utilization),2),'charts',at.chart_count)
q,hit,_=raster(uv[fi]*TX,np.concatenate([V[m],N_[m]],1)[fi],fi,TX,TX); yy,xx=np.where(hit); pos,no=q[yy,xx,:3],q[yy,xx,3:]
d,j=cKDTree(D['pos']).query(pos,k=4,workers=4); w=1/(d+1e-4); c=(C['c'][j]*w[...,None]).sum(1)/w.sum(1,keepdims=True); part=D['part'].astype(str)[j[:,0]]; px,py=D['pic'][j[:,0]].T
# ---- what every point is made of
lum=c.mean(1); yel=(c[:,0]-c[:,2]>60)&(c[:,1]-c[:,2]>42); blue=c[:,2]>c[:,0]; tp,bt=ring(C['top'],pos),ring(C['bottom'],pos); isin=lambda *a:np.isin(part,a); nr_=(np.abs(px-FACE['mid'])<92)&(py<352)
SKIN,SHIRT,TRIM,SHORT,SOCK,SHOE,LACE=range(7); mat=np.full(len(pos),SKIN)
torso=isin('chest','spine','hips','armL','armR'); mat[torso&(py<HEMS[0])]=SHIRT; leg=isin('hips','spine','legL','legR'); mat[leg&(py>=HEMS[0]-3)&blue]=SHORT; mat[leg&(py>=HEMS[0])&(py<HEMS[1]-16)]=SHORT; mat[leg&yel]=SHIRT
arm=isin('armL','armR'); s=np.where(px>388,1,-1); al=((px-388)*s-74)*.67+(py-342)*.74; dark=(c[:,1]>c[:,0]+4)&(lum<112)&~(c[:,2]>c[:,1]+6)&(py<HEMS[0]-60); mat[(isin('armL','armR','foreL','foreR'))&~yel&~dark&(c[:,0]-c[:,1]>16)]=SKIN; 
# a sleeve ends in a clean cuff: measured round the arm, then painted so
for sd in(1,-1):
    k=dark&(s==sd)&(np.abs(px-388)>90)&isin('armL','armR','foreL','foreR','chest'); u=np.array([.67*sd,-.74]); dirn=no[:,2]*1.0; A0=np.percentile(al[k],[6,94]); th=np.arctan2(no[:,2],no[:,0]*.74*sd+no[:,1]*.67); nb=16; bi=((th+np.pi)/(2*np.pi)*nb).astype(int)%nb; lo=np.full(nb,np.nan); hi=lo.copy()
    for i in range(nb):
        q_=k&(bi==i)
        if q_.sum()>60: lo[i],hi[i]=np.percentile(al[q_],[10,90])
    g=np.isfinite(lo); f_=lambda v:nd.gaussian_filter1d(np.interp(np.arange(3*nb),np.nonzero(np.tile(g,3))[0],np.tile(v,3)[np.tile(g,3)]),1.5)[nb:2*nb]; lo,hi=f_(lo),f_(hi); at_=lambda v:(lambda f:np.interp(f%nb,np.arange(nb+1),np.append(v,v[0])))((th+np.pi)/(2*np.pi)*nb-.5); l_,h_=at_(lo),np.maximum(at_(hi),at_(lo)+9); print('cuff',A0.round(),lo.round()[::4],hi.round()[::4])
    q_=(s==sd)&(np.abs(px-388)>84)&isin('armL','armR','foreL','foreR','handL','handR')&(py<620); mat[q_&(al<l_)]=SHIRT; mat[q_&(al>=l_)&(al<=h_)]=TRIM; mat[q_&(al>h_)]=SKIN
mat[nr_]=SHIRT; mat[nr_&(py>tp)&(py<=bt)]=TRIM; mat[nr_&(py<=tp)]=SKIN
ft=isin('shinL','shinR','footL','footR'); mat[ft&(py>HEMS[2])&(c[:,0]-c[:,1]<30)]=SOCK; mat[ft&(c[:,0]-c[:,1]>62)&(py>HEMS[2]+20)]=SHOE; mat[ft&(py>890)&(c[:,0]-c[:,1]<=62)]=LACE; mat[isin('handL','handR')]=SKIN
im=np.full((TX,TX),-1); im[yy,xx]=mat   # single stray points follow their neighbours
for k in range(2):
    s_=np.stack([nd.uniform_filter((im==i).astype(np.float32),7) for i in range(7)]); im=np.where(hit,s_.argmax(0),-1)
mat=im[yy,xx]; print({k:int((mat==i).sum()) for i,k in enumerate(('skin','shirt','trim','short','sock','shoe','lace'))})
i_=(mat==SHORT)&(np.abs(no[:,0])>.8)&(np.abs(px-388)>75); zs=np.median(pos[i_,2]); print('side seam',zs.round(3),i_.sum()); sh=np.ones(len(pos)); med={}
for i in range(7):
    k=mat==i; med[i]=np.median(c[k],0) if k.any() else np.ones(3)*128; sh[k]=np.clip(c[k].mean(1)/med[i].mean(),.6,1.35)
fold=np.array(Image.fromarray((hit*0).astype('uint8'))); np.savez('body_map.npz',mat=mat,sh=sh,c=c,pos=pos,no=no,px=px,py=py,yy=yy,xx=xx,part=part,med=np.array([med[i] for i in range(7)]),hit=hit)
ix=nd.distance_transform_edt(~hit,return_indices=True)[1]
def save(a,name,**k): t=np.zeros((TX,TX,3)); t[yy,xx]=a; t=t[ix[0],ix[1]]; Image.fromarray(t.clip(0,255).astype('uint8')).resize((1024,1024),Image.LANCZOS).save(out+'/'+name,**k)
S=lambda v,a,b_:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b_-a),0,1))
save(np.stack([(mat==SKIN)*255.,(mat==SHOE)*255.,np.zeros(len(mat))],1),'mask.png')
hexc=lambda s:np.array([int(s[i:i+2],16) for i in(1,3,5)],float)
def flat(name,X,Y): a=np.asarray(Image.open(KIT+name).convert('RGB')).astype(float); return np.stack([nd.map_coordinates(a[...,i],[(Y*4-.5)%a.shape[0] if 'shorts' in name else (Y*4-.5).clip(0,a.shape[0]-1),(X*4-.5)%a.shape[1] if 'shorts' in name else (X*4-.5).clip(0,a.shape[1]-1)],order=1,mode='nearest') for i in range(3)],1)
def dress(t,gk):
    o=np.zeros((len(mat),3)); L=sh[:,None]; soft=1+(L-1)*.75; k=200/(HEMS[0]-300); X,Y=158+(px-FACE['mid'])*k*np.where(no[:,2]<0,-1,1),50+(py-300)*k; pat=os.path.exists(KIT+f"shirt_{t['id']}.png") and not gk; body=hexc(t['g'] if gk else t['c'])
    i=mat==SHIRT; o[i]=(flat(f"shirt_{t['id']}.png",X[i],Y[i]) if pat else body)*soft[i]
    tr=hexc(t['trim']); tr=tr if np.abs(tr-body).sum()>90 else hexc(t['d']); i=mat==TRIM; o[i]=tr*(1+(L[i]-1)*.4)
    i=mat==SHORT; so=hexc(t['s']); o[i]=(flat(f"shorts_{t['id']}.png",X[i],Y[i]) if os.path.exists(KIT+f"shorts_{t['id']}.png") and not gk else so)*soft[i]
    # a stripe down the side of the shorts, a ring on the socks
    e=(mat==SHORT)&(no[:,0]*np.where(px>388,1,-1)>.25)&(np.abs(pos[:,2]-zs)<.034); o[e]=tr*soft[e]
    i=mat==SOCK; o[i]=hexc(t['k'])*soft[i]; r=(mat==SOCK)&(py>HEMS[2]+8)&(py<HEMS[2]+20); o[r]=(tr if np.abs(tr-hexc(t['k'])).sum()>90 else hexc(t['d']))*soft[r]
    i=mat==SKIN; o[i]=med[SKIN]+np.clip(c[i]-med[SKIN],-22,22)*np.where(np.abs(c[i]-med[SKIN]).max(1)>58,0,1)[:,None]; i=mat==SHOE; o[i]=np.clip(c[i].mean(1)/med[SHOE].mean(),.4,1.6)[:,None]*np.array([200,200,200.]); i=mat==LACE; o[i]=c[i]
    m=mat==SKIN
    if gk:   # long sleeves and gloves
        i=(mat==SKIN)&isin('armL','armR','foreL','foreR'); o[i]=body*soft[i]; i=(mat==SKIN)&isin('handL','handR'); o[i]=np.array([244,240,230.])*(1+(L[i]-1)*1.2); w=(al>228)&(al<256)&isin('foreL','foreR','handL','handR')&(mat==SKIN); o[w]=tr*soft[w]; m=m&~isin('armL','armR','foreL','foreR','handL','handR')
    save(o,t['id']+('_gk' if gk else '')+'.webp',quality=88)
    if gk and not os.path.exists(out+'/mask_gk.png'): save(np.stack([m*255.,(mat==SHOE)*255.,m*0.],1),'mask_gk.png')
T=json.load(open(KIT+'teams.json')); pick=sys.argv[2].split(',') if len(sys.argv)>2 else [t['id'] for t in T]
for t in T:
    if t['id'] in pick: dress(t,0); dress(t,1)
# a skin-coloured cap closes the collar from inside, so that no neck, thin or wide, leaves a gap
jn=dict(zip(h['names'],np.array(h['joints']))); pos=(pos-[0,V[:,1].min(),0])*(2/np.ptp(V[:,1])); q=(mat==TRIM)&(np.abs(pos[:,0])<.24)&(pos[:,1]>jn['chest'][1]); c0=pos[q].mean(0); an=np.arctan2(pos[q,2]-c0[2],pos[q,0]-c0[0]); K=24; ring=[]
for k in range(K):
    w=np.argsort(np.abs((an-(k/K*2*np.pi)+np.pi)%(2*np.pi)-np.pi))[:160]; g=pos[q][w]; r=np.hypot(g[:,0]-c0[0],g[:,2]-c0[2]); ring.append((np.percentile(r,30),np.percentile(g[:,1],60)))
ring=np.array(ring); ring=(ring+np.roll(ring,1,0)+np.roll(ring,-1,0))/3; print('collar',c0.round(3),ring[::4].round(3).tolist())
t_=np.arange(K)/K*2*np.pi; pt=lambda f_,up:np.stack([c0[0]+np.cos(t_)*ring[:,0]*f_,ring[:,1]+up,c0[2]+np.sin(t_)*ring[:,0]*f_],1); cap=np.concatenate([pt(1.02,-.03),pt(.86,-.004),pt(.5,.016),[[c0[0],ring[:,1].mean()+.02,c0[2]]]]); n0=np.concatenate([np.stack([np.cos(t_)*a_,np.full(K,b_),np.sin(t_)*a_],1) for a_,b_ in((.6,.8),(.4,.9),(.15,1))]+[[[0,1,0]]]); tri=[]
for r_ in range(2):
    for k in range(K): a_,b_=r_*K+k,r_*K+(k+1)%K; tri+=[[a_,a_+K,b_],[b_,a_+K,b_+K]]
tri+=[[2*K+k,3*K,2*K+(k+1)%K] for k in range(K)]; tri=np.array(tri); fn=np.cross(cap[tri[:,1]]-cap[tri[:,0]],cap[tri[:,2]]-cap[tri[:,0]]); tri=tri if fn[:,1].mean()>0 else tri[:,::-1]
clear=nd.distance_transform_edt(np.where(hit,0,0)+0) if 0 else None; sk=np.zeros((TX,TX),bool); i=(mat==SKIN)&isin('shinL','shinR','legL','legR'); sk[yy[i],xx[i]]=1; e_=nd.distance_transform_edt(sk); yk,xk=np.unravel_index(e_.argmax(),e_.shape); print('skin spot',e_.max())
Pm,Nm,Wm_,Jm=P[m],N_[m],W_[m],J_[m]; fi=np.concatenate([fi,tri+len(Pm)]); Pm=np.concatenate([Pm,cap]); Nm=np.concatenate([Nm,n0]); uv=np.concatenate([uv,np.tile([(xk+.5)/TX,(yk+.5)/TX],(len(cap),1))]); w_=np.zeros((len(cap),4)); w_[:,0]=1; Wm_=np.concatenate([Wm_,w_]); j_=np.zeros((len(cap),4),int); j_[:,0]=h['names'].index('chest'); Jm=np.concatenate([Jm,j_])
from pack import write; write(out+'/body',h,Pm,Nm,uv,Wm_,Jm,fi,dict(skin=[round(float(v),1) for v in med[SKIN]])); print({k:os.path.getsize(out+'/'+k)//1024 for k in sorted(os.listdir(out))})
