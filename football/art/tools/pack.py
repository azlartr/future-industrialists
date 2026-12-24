# cut, size and store the finished frames for the game: pack.py boy run0 run1 ...  (source out/<prefix><name>.png)
import sys,os,numpy as np
from PIL import Image,ImageDraw
from key import cut
SRC=dict(boy='',girl='girl2_',jad='jad2_',spike='spike2_',**{k:k+'_' for k in('keeper','big','bob','puffs')})
def one(c,n):
    s=f'out/{SRC[c]}{n}.png'
    if not os.path.exists(s): return False
    os.makedirs(f'game/img/{c}',exist_ok=True); cut(s,'/tmp/k.png',448); Image.open('/tmp/k.png').save(f'game/img/{c}/{n}.webp',quality=88,method=6); return True
if __name__=='__main__':
    if sys.argv[1]=='base':
        Image.open('out/stadium.png').convert('RGB').save('game/img/stadium.webp',quality=88,method=6)
        b=Image.open('out/ball.png').convert('RGB'); a=np.asarray(b).astype(int); m=(a[...,2]-np.maximum(a[...,0],a[...,1]))<90; ys,xs=np.where(m); x0,x1,y0,y1=xs.min(),xs.max(),ys.min(),ys.max(); cx,cy,r=(x0+x1)/2,(y0+y1)/2,(x1-x0+y1-y0)/4-1; S=4; k=Image.new('L',(b.width*S,b.height*S),0); ImageDraw.Draw(k).ellipse([(cx-r)*S,(cy-r)*S,(cx+r)*S,(cy+r)*S],fill=255); b.putalpha(k.resize(b.size,Image.LANCZOS)); b.crop((int(cx-r)-1,int(cy-r)-1,int(cx+r)+2,int(cy+r)+2)).resize((200,200),Image.LANCZOS).save('game/img/ball.webp',quality=92)
    else: print(sys.argv[1],[n for n in sys.argv[2:] if not one(sys.argv[1],n)] or 'all packed')
