# cut.py in.png out.png : figure on pure white (and out_a.png, its mask), with the open BiRefNet lite weights (MIT)
import sys,numpy as np,onnxruntime as ort
from PIL import Image
def mask(im):
    s=ort.InferenceSession('/home/user/art3d/cut/model.onnx',providers=['CPUExecutionProvider']); x=(np.asarray(im.resize((1024,1024),Image.LANCZOS)).astype('float32')/255-[.485,.456,.406])/[.229,.224,.225]; o=s.run(None,{s.get_inputs()[0].name:x.transpose(2,0,1)[None].astype('float32')})[-1]; o=o.reshape(o.shape[-2:]); o=1/(1+np.exp(-o)) if o.min()<0 or o.max()>1 else o; return np.asarray(Image.fromarray((o*255).astype('uint8')).resize(im.size,Image.LANCZOS))/255
if __name__=='__main__':
    im=Image.open(sys.argv[1]).convert('RGB'); a=mask(im)[...,None]; b=np.asarray(im)/255; Image.fromarray(((b*a+1-a)*255).round().clip(0,255).astype('uint8')).save(sys.argv[2]); Image.fromarray((a[...,0]*255).astype('uint8')).save(sys.argv[2][:-4]+'_a.png')
