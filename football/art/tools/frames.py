# collects the finished sheets for the game: img/kids/*.webp, img/teams/*.webp (the five standing side by side), img/places/*.webp and js/frames.js
import json, glob, os, shutil, sys
from PIL import Image
from kids import TEAMS
new=lambda out,*src:not os.path.exists(out) or os.path.getmtime(out)<max(map(os.path.getmtime,src))   # only what has changed is written again
for d in('kids','teams','places'): os.makedirs('game/img/'+d,exist_ok=True)
O=[]; T=[]; miss=[]
for t,five in TEAMS.items():
    R=[]; ims=[]; X=0
    for n in five:
        if not os.path.exists(f'sheets/{n}.json'): miss.append(n); R.append(None); continue
        P=json.load(open(f'sheets/{n}.json')); new(f'game/img/kids/{n}.webp',f'sheets/{n}.webp') and shutil.copy(f'sheets/{n}.webp',f'game/img/kids/{n}.webp'); O.append(f'  {n}: '+json.dumps(P,separators=(',',':'))); r=P.get('idle') or P.get('kcatch') or P.get('kidle') or P['run2']; ims.append((Image.open(f'sheets/{n}.webp').convert('RGBA').crop((r[0],r[1],r[0]+r[2],r[1]+r[3])),X)); R.append([X,0]+r[2:]); X+=r[2]+2
    if ims and new(f'game/img/teams/{t}.webp',*[f'sheets/{n}.webp' for n in five if os.path.exists(f'sheets/{n}.webp')],'kids.py'): S=Image.new('RGBA',(X,max(i.height for i,_ in ims)),(0,0,0,0)); [S.paste(i,(x,0)) for i,x in ims]; S.save(f'game/img/teams/{t}.webp',quality=84,method=4)
    T.append(f'    {t}: '+json.dumps(R,separators=(',',':')))
open('game/js/frames.js','w').write('/* made by tools/frames.py: for each child and pose the place on the sheet (x, y, w, h), its offset in the frame, the collar, the hem and the half width of the shirt */\nexport const FRAMES = { size: 400,\n'+',\n'.join(O)+',\n  teams: {\n'+',\n'.join(T)+' } };\n')
for v,src in dict(grass='out/stage_grass.png',harbour='out/stage_harbour.png',clouds='out/stage_clouds.png',roof='out/stage_roof.png').items():
    if not os.path.exists(src): miss.append(v); continue
    if not new(f'game/img/places/{v}-s.webp',src): continue
    im=Image.open(src).convert('RGB'); im.save(f'game/img/places/{v}.webp',quality=88,method=6); im.crop((560,30,1824,760)).resize((320,185),Image.LANCZOS).save(f'game/img/places/{v}-s.webp',quality=82)
print('missing',miss,sum(os.path.getsize(f) for f in glob.glob('game/img/kids/*.webp'))//1024,'KB kids',sum(os.path.getsize(f) for f in glob.glob('game/img/teams/*.webp'))//1024,'KB teams')
