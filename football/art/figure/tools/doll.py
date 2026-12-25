# a stand-in made of capsules, to check the bones and the movements before the real figure is there
import json,numpy as np,trimesh
from PIL import Image
J=json.load(open('joints.json')); names=list(J); s=2/930; P=np.array([[(J[n][0]-388)*s,(985-J[n][1])*s,(.16 if 'toe' in n else 0)] for n in names]); P[[names.index('toeL'),names.index('toeR')],1]=.04
par=[names.index(J[n][2]) if J[n][2] else -1 for n in names]; V=[];N=[];Q=[];I=[];F=[];U=[]; k=0
col=dict(skin=(230,150,110),shirt=(222,166,34),short=(40,130,130),sock=(245,245,240),boot=(200,40,40),hair=(60,38,32)); C=list(col)
def cap(a,b,r,bone,c):
    global k
    a,b=np.array(a),np.array(b); h=np.linalg.norm(b-a); m=trimesh.creation.capsule(h,r,count=[14,14]); T=trimesh.geometry.align_vectors([0,0,1],(b-a)/max(h,1e-6)); m.apply_transform(T); m.apply_translation(a); V.append(m.vertices);N.append(m.vertex_normals);F.append(m.faces+k);n=len(m.vertices);k+=n; Q.append(np.tile([1,0,0,0],(n,1)));I.append(np.tile([names.index(bone),0,0,0],(n,1))); U.append(np.tile([(C.index(c)+.5)/len(C),.5],(n,1)))
p=lambda n:P[names.index(n)]
cap(p('hips'),p('spine'),.17,'hips','short'); cap(p('spine'),p('chest')-[0,.08,0],.185,'spine','shirt'); cap(p('chest')-[0,.04,0],p('neck')-[0,.16,0],.18,'chest','shirt'); cap(p('neck')-[0,.06,0],p('head'),.06,'neck','skin'); cap(p('head')+[0,.18,0],p('head')+[0,.24,0],.2,'head','skin'); cap(p('head')+[0,.26,-.06],p('head')+[0,.3,-.06],.235,'head','hair'); cap(p('head')+[0,.16,.2],p('head')+[0,.17,.22],.03,'head','boot')
for s_ in 'LR':
    cap(p('arm'+s_),p('fore'+s_),.06,'arm'+s_,'shirt'); cap(p('fore'+s_),p('hand'+s_),.045,'fore'+s_,'skin'); d=p('hand'+s_)-p('fore'+s_); cap(p('hand'+s_),p('hand'+s_)+d*.4,.05,'hand'+s_,'skin'); cap(p('leg'+s_),p('shin'+s_),.095,'leg'+s_,'short' if s_=='L' else 'hair'); cap(p('shin'+s_),p('foot'+s_),.065,'shin'+s_,'skin' if s_=='L' else 'sock'); cap(p('foot'+s_)*[1,0,1]+[0,.07,-.06],p('toe'+s_)+[0,.03,.04],.065,'foot'+s_,'boot')
V,N,Q,I,F,U=map(np.concatenate,(V,N,Q,I,F,U)); o='/home/user/art/game/img/fig/doll/'; json.dump(dict(names=names,parents=par,joints=P.tolist(),n=len(V),f=len(F)),open(o+'fig.json','w'))
with open(o+'fig.bin','wb') as h: [h.write(a.astype(t).tobytes()) for a,t in((V,'<f4'),(N,'<f4'),(U,'<f4'),(Q,'<f4'),(I,'<u2'),(F,'<u4'))]
im=Image.new('RGB',(384,64)); [im.paste(c,(i*64,0,i*64+64,64)) for i,c in enumerate(col.values())]; im.save(o+'skin.webp',lossless=True); print(len(V),len(F))
