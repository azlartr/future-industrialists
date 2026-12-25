# the painting jobs for the 3D heads: three children on a sheet, front view, in the finish of the first 3D boy
import json,re
from PIL import Image
s=open('game/js/frames.js').read(); D='/home/user/art3d/heads/'
G=[('a',['puffs','jad','coco1']),('b',['coco2','coco3','lemo1']),('c',['lemo2','lemo3','braids'])]
T=dict(puffs="a cheerful girl with dark brown skin, black hair in two big round afro puffs high on her head, a lilac headband, full happy smile with white teeth",
 jad="a calm boy with brown skin, short black locs that stand up and out in all directions like a crown, thick eyebrows, a broad rounded nose, a small gold ear stud, a relaxed closed smile",
 coco1="a girl with deep brown skin, neat black cornrows running back over her head into thin braids with yellow and white beads that hang behind her shoulders, oval face, big bright eyes, a joyful open smile",
 coco2="a sturdy boy with brown skin, very short black buzz cut hair with a crisp hairline, round cheeks, a broad nose, a big grin with white teeth",
 coco3="a slim boy with very dark brown skin, a tall round black afro, a long narrow face, narrow thoughtful eyes, a quiet closed smile",
 lemo1="a girl with olive skin wearing a neat smooth cream white sports headscarf that covers all her hair, her ears and her whole neck, oval face, big brown eyes, dark eyebrows, a warm closed smile",
 lemo2="a boy with tan skin, short thick wavy black hair, thick black eyebrows, a long straight nose, a square chin, a confident open smile",
 lemo3="a small boy with light skin and light freckles, messy straight chestnut brown hair with a tuft sticking up, big brown eyes, a small upturned nose, a shy closed smile",
 braids="a girl with light olive skin, dark brown hair with a middle parting and two thick braids that stick out to the left and to the right with orange ties, strong dark eyebrows, a bright smile with white teeth")
b=Image.open('/home/user/art3d/front.png').convert('RGB').crop((215,30,567,400)); b=b.resize((448,int(448*b.height/b.width)//16*16),Image.LANCZOS); b.save(D+'style.png'); J=[]
for n,ks in G:
    o=Image.new('RGB',(768,272),'white')
    for i,k in enumerate(ks):
        m=re.search(r'\b'+k+r': (\{.*?\}),?\n',s); f=json.loads(m.group(1)); a=f.get('idle') or list(f.values())[0]; im=Image.open(f'game/img/kids/{k}.webp').convert('RGBA').crop((a[0],a[1],a[0]+a[2],a[1]+a[3])); im=im.crop((0,0,im.width,int(im.height*.37))); im=im.crop(im.getbbox()); r=min(250/im.width,256/im.height); im=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS); o.paste(im,(256*i+(256-im.width)//2,272-im.height),im)
    o.save(D+f'who_{n}.png'); w=('On the left','In the middle','On the right')
    J.append(dict(name='t3_heads_'+n,w=1216,h=496,seed=21,prompt="Three separate head portraits side by side in one row, all in exactly the finished 3D animated film style of the child in image 2: soft rounded shapes, big expressive eyes, smooth skin with rosy cheeks, thick sculpted hair. The three children are the ones drawn in image 1, in the same order from left to right, now seen straight from the front, looking directly at the camera, heads upright and symmetrical. "+'. '.join(f"{p}: {T[k]}" for p,k in zip(w,ks))+". Each portrait shows the whole head with all of the hair, the bare neck and the top of a plain white round-neck t-shirt, and nothing below the shoulders. All three heads are ten year old children, the same size, on the same height, with wide empty white space between them. Even soft light from the front, no hard shadows. Plain pure white background, no text, no frame, no border.",refs=[D+f'who_{n}.png',D+'style.png']))
json.dump(J,open('jheads.json','w'))
o=Image.new('RGB',(1216,816),'gray'); [o.paste(Image.open(D+f'who_{n}.png'),(0,272*i)) for i,(n,_) in enumerate(G)]; o.paste(b,(768,0)); o.save('out/k.png'); print(b.size)
