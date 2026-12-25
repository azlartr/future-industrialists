# the first boy's head as a piece of its own
import sys,json,numpy as np; from scipy.spatial import cKDTree; exec(open('/home/user/art3d/parts.py').read()); from pack import pack
SRC='/home/user/art/g3/img/fig/boy/'; D=np.load('boy_s_raw.npz',allow_pickle=True); C=np.load('boy_s_collar.npz'); V,F,vm=D['V'],D['F'],D['vm']; own=D['own'].astype(str); pv=D['picV']; n=json.load(open(SRC+'fig.json'))['n']; b=open(SRC+'fig.bin','rb').read()
P=np.frombuffer(b,'<f4',n*3).reshape(n,3); N=np.frombuffer(b,'<f4',n*3,n*12).reshape(n,3); inv=np.zeros(len(V),int); inv[vm]=np.arange(n); P,N=P[inv],N[inv]
f36=(np.arctan2(V[:,2]-C['ce'][1],V[:,0]-C['ce'][0])+np.pi)/(2*np.pi)*36-.5; top=np.interp(f36%36,np.arange(37),np.append(C['top'],C['top'][0])); near=(np.abs(pv[:,0]-FACE['mid'])<92)&(pv[:,1]<352); up=(own=='head')|(near&(pv[:,1]<top+1)); f=F[up[F].all(1)]
u,i=np.unique(f,return_inverse=True); f=i.reshape(-1,3); s=2/np.ptp(V[:,1]); T=cKDTree((D['pos']-[0,V[:,1].min(),0])*s); col=C['c']
CH=P[own=='head'][:,1].min(); sk=np.median(col[(np.abs(T.data[:,1]-(P[:,1].max()*.0+1.585))<.02)&(T.data[:,2]>.08)&(np.abs(T.data[:,0])<.12)],0); print('skin',sk,'chin',CH)
def colour(p,no):
    d,j=T.query(p,k=4,workers=4); w=1/(d+1e-4); c=(col[j]*w[...,None]).sum(1)/w.sum(1,keepdims=True); low=(p[:,1]<1.53)&(np.hypot(p[:,0]-.013,p[:,2]-.008)<.16); bad=low&((c[:,0]-c[:,2]<35)|(c[:,1]>c[:,0]*.86)|(c.sum(1)<sk.sum()*.66)); c[bad]=sk*.93; return c
pack(P[u].astype(float),N[u].astype(float),f,colour,sys.argv[1],TX=1536,size=1024)
