import numpy as np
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
