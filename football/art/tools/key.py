# cuts a painted figure out of its flat blue ground and gives it a thin paper edge
import sys,numpy as np
from PIL import Image,ImageFilter
def cut(src,dst,size=448,edge=3.2):
    a=np.asarray(Image.open(src).convert('RGB')).astype(np.float32); bg=np.median(np.concatenate([a[:20].reshape(-1,3),a[-20:].reshape(-1,3)]),0); n=bg[2]-max(bg[0],bg[1])
    k=np.clip((a[...,2]-np.maximum(a[...,0],a[...,1]))/n,0,1); al=np.clip((1-k)*1.10-.06,0,1); c=(a-(1-al)[...,None]*bg)/np.maximum(al,.05)[...,None]; c=np.clip(c,0,255); c[...,2]=np.minimum(c[...,2],np.maximum(c[...,0],c[...,1])+6)
    A=Image.fromarray((al*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(edge)); e=np.clip((np.asarray(A).astype(np.float32)/255-.12)*6,0,1)
    w=np.array([252,247,236],np.float32); o=np.maximum(al,e); rgb=(c*al[...,None]+w*(1-al)[...,None]); im=Image.fromarray(np.dstack([rgb,o*255]).clip(0,255).astype(np.uint8),'RGBA')
    im.resize((size,size),Image.LANCZOS).save(dst)
if __name__=='__main__':
    for n in sys.argv[1:]: cut(f'out/{n}.png',f'demo/{n}.png')
