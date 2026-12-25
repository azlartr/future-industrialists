# moves the finished 3D players from the workshop (g3) into the game: code, body and kits, heads; mesh and notes in one file each
import json,base64,os,shutil,glob,sys
G='/home/user/art/g3/'; O='/home/user/art/game/'; ready=sys.argv[1].split(',')
for f in ('main','view','fig3d','moves','kids3d'): shutil.copy(G+f'js/{f}.js',O+f'js/{f}.js')
k=open(O+'js/kids3d.js').read(); i=k.index('export const THREE'); open(O+'js/kids3d.js','w').write(k[:i]+"export const THREE = new Set(["+', '.join(f"'{t}'" for t in ready)+"]);\n")
T={t['id']:t for t in json.load(open('/home/user/art3d/kit/teams.json'))}; import re
t=open(O+'js/teams.js').read(); kids={}
for m in re.finditer(r"T\('(\w+)'.*?(\[\[.*?\]\])\)",t): kids[m[1]]=re.findall(r"\['(\w+)',",m[2])
shutil.rmtree(O+'img/fig',ignore_errors=True); os.makedirs(O+'img/fig/body'); os.makedirs(O+'img/fig/heads')
def one(a,b): h=json.load(open(a+'.json')); h['b']=base64.b64encode(open(a+'.bin','rb').read()).decode(); json.dump(h,open(b+'.json','w'),separators=(',',':'))
one(G+'img/fig/body/body',O+'img/fig/body/body'); n=0
for m in ('mask','mask_gk'): shutil.copy(G+f'img/fig/body/{m}.png',O+f'img/fig/body/{m}.png')
for q in ready:
    for x in ('','_gk'): shutil.copy(G+f'img/fig/body/{q}{x}.webp',O+f'img/fig/body/{q}{x}.webp')
    for c in kids[q]:
        p=G+f'img/fig/heads/{c}'; assert not os.path.islink(p+'.bin'),c; one(p,O+f'img/fig/heads/{c}'); shutil.copy(p+'.webp',O+f'img/fig/heads/{c}.webp'); n+=1
print(n,'heads',sum(os.path.getsize(f) for f in glob.glob(O+'img/fig/*/*'))//1024,'KB')
