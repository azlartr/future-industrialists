# the two painted leaps without the boy's own head, so that any child can jump: out/joy1.png, out/joy2.png -> out/j1.png, out/j2.png
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
BL=(6,102,255)
OFF=dict(joy1=[[(221,30),(221,88),(222,108),(220,116),(225,124),(241,146),(250,162),(254,169),(263,174),(267,178),(281,198),(291,211),(314,212),(332,207),(344,197),(351,187),(351,178),(345,163),(344,148),(349,137),(357,126),(361,117),(360,103),(363,92),(367,86),(367,30)],[(212,156),(220,160),(227,171),(232,182),(212,186)]],
 joy2=[[(238,30),(239,84),(235,93),(251,126),(263,156),(266,153),(273,163),(281,185),(288,204),(293,209),(314,210),(328,205),(343,194),(350,183),(351,174),(348,166),(342,152),(342,143),(352,126),(362,104),(356,92),(356,78),(362,71),(362,30)],[(180,90),(218,96),(221,102),(231,126),(242,154),(248,167),(241,176),(237,186),(237,198),(180,200)]])
ARM=dict(joy1=([(345,146),(338,176),(334,193),(350,191),(354,177),(352,163)],[(345,144),(338,176),(334,194)],[(314,214),(334,194),(350,190),(344,199),(330,210)]),
 joy2=([(343,143),(338,170),(335,188),(351,184),(354,172),(349,158)],[(343,141),(338,170),(335,189)],[(312,212),(335,188),(351,184),(345,195),(328,207)]))
BOX=dict(joy1=[(310,215),(330,192),(330,140),(346,140),(351,163),(354,177),(352,191),(345,199)],joy2=[(308,213),(330,188),(330,138),(344,138),(350,160),(353,174),(352,186),(345,196)])
SOCK=dict(j1=[[(182,398),(232,398),(233,425),(182,422)],[(298,429),(317,450),(286,477),(271,456)]],j2=[[(180,371),(221,382),(216,409),(174,399)],[(336,419),(357,434),(340,469),(315,450)]])
def socks(f,solid):
    m=Image.new('L',(640,640),0); [ImageDraw.Draw(m).polygon(p,fill=255) for p in SOCK[f]]; return (np.asarray(m)>128)&solid
def run():
    for n,ps in OFF.items():
        a=Image.open(f'out/{n}.png').convert('RGB').resize((640,640),Image.LANCZOS); q=np.asarray(a).astype(np.float32); bg=np.median(q[:12].reshape(-1,3),0); w=np.clip((q[...,2]-np.maximum(q[...,0],q[...,1]))/(bg[2]-max(bg[0],bg[1])),0,1)[...,None]; q=q+(np.array(BL)-bg)*w; q=np.where(w>.8,np.array(BL,np.float32),q); a=Image.fromarray(q.clip(0,255).astype('uint8'))
        m=Image.new('L',(2560,2560),0); d=ImageDraw.Draw(m); [d.polygon([(x*4,y*4) for x,y in p],fill=255) for p in ps]; m=m.resize((640,640),Image.LANCZOS); a.paste(BL,(0,0),m)
        d=ImageDraw.Draw(a); arm,line,sh=ARM[n]     # what the face had covered of the far arm and shoulder
        big=a.resize((2560,2560),Image.BICUBIC); d=ImageDraw.Draw(big); d.polygon([(x*4,y*4) for x,y in sh],fill=(236,178,58)); d.polygon([(x*4,y*4) for x,y in arm],fill=(252,212,180)); d.line([(x*4,y*4) for x,y in line],fill=(28,20,20),width=10); w=Image.new('L',(640,640),0); ImageDraw.Draw(w).polygon(BOX[n],fill=255); a.paste(big.resize((640,640),Image.LANCZOS),(0,0),w)
        if n=='joy1':     # the open collar becomes a closed round one
            v=Image.new('L',(2560,2560),0); ImageDraw.Draw(v).polygon([(x*4,y*4) for x,y in((288,211),(291,222),(300,231),(310,239),(318,233),(324,226),(326,212))],fill=255); v=v.resize((640,640),Image.LANCZOS); t=a.crop((290,250,330,280)).resize((60,45)); f=Image.new('RGB',(640,640)); f.paste(t,(280,203)); a.paste(f,(0,0),v)
        a.save(f'out/j{n[-1]}.png')
if __name__=='__main__': run()
