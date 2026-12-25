# mesh + a way to colour any point of it -> <path>.bin .json .webp for the game (unfolded, light, with its bones)
import numpy as np,json,os,xatlas; from PIL import Image; from scipy import ndimage as nd; from rast import raster
H0=json.load(open('/home/user/art/g3/img/fig/boy/fig.json'))
def headbones(P):   # the head turns as one piece; the neck shares its movement with the chest
    J=np.array(H0['joints']); i=H0['names'].index; a,b=J[i('neck')][1],J[i('head')][1]; S=lambda v,a,b:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); u=S(P[:,1],a-.045,a+.01); h=S(P[:,1],a-.01,b+.035); w=np.stack([h*u,(1-h)*u,1-u,0*u],1); return w,np.tile([i('head'),i('neck'),i('chest'),0],(len(P),1))
def write(path,head,P,N,uv,W,J,fi,extra={}):
    # small numbers: places in 16 bits of the box, directions and weights in 8. Each point starts on 4 bytes
    n=len(P); lo=P.min(0); sp_=float((P.max(0)-lo).max())+1e-9; q16=np.zeros((n,4),'<u2'); q16[:,:3]=np.round((P-lo)/sp_*65535); n8=np.zeros((n,4),'i1'); n8[:,:3]=np.round(N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)*127)
    w8=W/np.maximum(W.sum(1,keepdims=True),1e-9); w8=np.round(w8*255).astype(int); w8[np.arange(n),w8.argmax(1)]+=255-w8.sum(1); assert n<65536
    with open(path+'.bin','wb') as g: [g.write(a.tobytes()) for a in(q16,n8,np.round(uv.clip(0,1)*65535).astype('<u2'),w8.astype('u1'),J.astype('u1'),fi.astype('<u2'))]
    json.dump(dict(head,n=n,f=len(fi),lo=[round(float(v),6) for v in lo],span=round(sp_,6),**extra),open(path+'.json','w'))
def pack(P,N,F,colour,path,W=None,J=None,TX=1024,size=512,pad=4,extra={}):
    at=xatlas.Atlas(); at.add_mesh(P.astype(np.float32),F.astype(np.uint32)); co=xatlas.ChartOptions(); co.max_iterations=3; co.normal_deviation_weight=1.0; po=xatlas.PackOptions(); po.padding=pad; po.resolution=TX; at.generate(co,po); m,fi,uv=at[0]; fi=fi.astype(int)
    q,hit,_=raster(uv[fi]*TX,np.concatenate([P[m],N[m]],1)[fi],fi,TX,TX); yy,xx=np.where(hit); no=q[yy,xx,3:]; no/=np.linalg.norm(no,axis=1,keepdims=True)+1e-9; c=colour(q[yy,xx,:3],no); ix=nd.distance_transform_edt(~hit,return_indices=True)[1]; t=np.zeros((TX,TX,3)); t[yy,xx]=c; t=t[ix[0],ix[1]]; im=Image.fromarray(t.clip(0,255).astype('uint8')); im.resize((size,size),Image.LANCZOS).save(path+'.webp',quality=90)
    if W is None: W,J=headbones(P)
    write(path,H0,P[m],N[m],uv,W[m],J[m],fi,extra); print(path,'points',len(m),'faces',len(fi),'pages',at.atlas_count,'used',round(float(at.utilization),2),{k:os.path.getsize(path+k)//1024 for k in('.bin','.webp')})
