# puts the newly painted crowd into the stadium picture: out/stand.png covers x 0-1056, y 88-344 of out/pano_a.png
from PIL import Image, ImageFilter, ImageDraw
import numpy as np
a=Image.open('out/pano_a.png').convert('RGB'); s=Image.open('out/stand2.png').convert('RGB').resize((1056,256),Image.LANCZOS)
A=np.asarray(a.crop((0,88,1056,344))).astype(float); B=np.asarray(s).astype(float)
yy,xx=np.mgrid[:256,:1056]; inn=(yy>14)&(yy<242)&(xx<996)     # match the overall tone of the old stand inside the frame
for c in range(3): B[...,c]=(B[...,c]-B[...,c][inn].mean())*1.0+B[...,c][inn].mean()*.75+A[...,c][inn].mean()*.25
s=Image.fromarray(B.clip(0,255).astype('uint8'))
m=Image.new('L',(1056,256),0); ImageDraw.Draw(m).rectangle([0,15,997,241],fill=255); m=m.filter(ImageFilter.GaussianBlur(1.6)); M=np.asarray(m).copy(); M[15:241,:4]=255
o=a.copy(); o.paste(s,(0,88),Image.fromarray(M)); o.save('out/stadium.png'); o.crop((0,40,1100,420)).save('out/k.png')
