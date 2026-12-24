# brings the separately painted frames (celebration, sadness) to 640 and gives each child its own shoe colour: finish.py KID...
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, binary_dilation, label
import build as B
from swap import hsv
def shoes(o,c):
    h=hsv(o); hh,s,v=h[...,0]*360/255,h[...,1]/255,h[...,2]/255; yy=np.mgrid[:640,:640][0]
    red=((hh<14)|(hh>344))&(s>.5)&(v>.4)&(yy>330); lab,n=label(red); sz=np.bincount(lab.ravel()); sz[0]=0; near=binary_dilation(sz[lab]>220,iterations=9)
    q=near&((hh<24)|(hh>338))&(s>.2)&(v>.32); w=gaussian_filter(q.astype(np.float32),.7)[...,None]; return o*(1-w)+np.clip(np.array(c)*((o*[.5,.3,.2]).sum(2)/134)[...,None],0,255)*w
if __name__=='__main__':
    for w in sys.argv[1:]:
        for f in('joy1','sad'):
            p=f'out/{w}_{f}.png'
            if not os.path.exists(p): print('missing',p); continue
            im=Image.open(p).convert('RGB')
            if im.width==640: continue
            o=np.asarray(im.resize((640,640),Image.LANCZOS)).astype(np.float32); c=B.KID[w].get('shoe'); B.im8(shoes(o,c) if c else o).save(p); print(p)
