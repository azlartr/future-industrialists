# gives the people in the stand back the skin colours they had in the plan (the painter had made nearly everyone pale): whole faces and arms, never parts
from PIL import Image
import numpy as np, sys
from scipy.ndimage import binary_fill_holes, gaussian_filter, label, find_objects
def fix(img,plan,box):
    a=np.asarray(img.convert('RGB')).astype(np.float32); g=np.asarray(plan.convert('RGB').resize(img.size,Image.LANCZOS)).astype(np.float32); h=np.asarray(img.convert('RGB').convert('HSV')).astype(np.float32); H,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255
    skin=((H<38)|(H>345))&(s>.09)&(s<.46)&(v>.78); x0,y0,x1,y1=box; q=np.zeros_like(skin); q[y0:y1,x0:x1]=skin[y0:y1,x0:x1]; lab,n=label(q); W=np.zeros(skin.shape+(3,),np.float32)+1; k=0
    near=[(np.abs(g-np.array(c)).sum(2)<40,np.array(t)) for c,t in(((207,148,104),(.86,.7,.58)),((150,97,63),(.66,.47,.37)),((116,74,51),(.52,.36,.29)))]
    for i,sl in enumerate(find_objects(lab),1):
        m=lab[sl]==i; sz=m.sum(); hh,ww=m.shape
        if sz<45 or sz>1100 or hh>58 or ww>58: continue
        fr=[(d[sl]&m).sum()/sz for d,_ in near]; j=int(np.argmax(fr))
        if fr[j]<.34: continue
        f=binary_fill_holes(m); w=W[sl]; w[f]=near[j][1]; k+=1
    W=np.stack([gaussian_filter(W[...,c],.8) for c in range(3)],-1); print('tinted',k); return Image.fromarray((a*W).round().clip(0,255).astype('uint8'))
if __name__=='__main__':
    s=fix(Image.open('out/stand.png'),Image.open('guide/stand.png'),(0,24,1490,360)); s.save('out/stand2.png'); s.crop((0,0,1200,384)).save('out/k.png')
