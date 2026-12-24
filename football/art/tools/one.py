# a quick look at chosen frames of chosen children before everything is built: one.py child,child frame,frame -> out/k.png
import sys, json, os, make as M
from PIL import Image
N,F=sys.argv[1].split(','),sys.argv[2].split(','); O=Image.new('RGBA',(1600,410*len(N)),(120,170,90,255))
for j,n in enumerate(N):
    keep={e:open(f'sheets/{n}.{e}','rb').read() for e in('webp','json') if os.path.exists(f'sheets/{n}.{e}')}
    M.make(n,F); s=Image.open(f'sheets/{n}.webp').convert('RGBA'); P=json.load(open(f'sheets/{n}.json'))
    for i,f in enumerate(F):
        if f in P: x,y,w,h=P[f][:4]; O.alpha_composite(s.crop((x,y,x+w,y+h)),(int(i*1600/len(F))+P[f][4]//2,410*j+P[f][5]))
    for e,b in keep.items(): open(f'sheets/{n}.{e}','wb').write(b)
O.convert('RGB').save('out/k.png')
