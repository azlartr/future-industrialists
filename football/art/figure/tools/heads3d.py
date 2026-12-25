# the painting jobs for the 3D heads: three children on a sheet, front view, in the finish of the first 3D boy
import json,re
from PIL import Image
s=open('game/js/frames.js').read(); D='/home/user/art3d/heads/'
G=[('a',['puffs','jad','coco1']),('b',['coco2','coco3','lemo1']),('c',['lemo2','lemo3','braids']),('d',['berr3','bob','berr1']),('e',['berr2','berr4','keeper']),('f',['girl2','oran1','oran2']),('g',['spike2','wate3','wate1']),('h',['wate2','drag4','ears']),('i',['grap2','grap5','grap1']),('j',['grap4','grap3','pome1']),('k',['pome3','pome2','pome4']),('l',['pome5','drag5','big']),('m',['drag2','drag1','drag3'])]
T=dict(puffs="a cheerful girl with dark brown skin, black hair in two big round afro puffs high on her head, a lilac headband, full happy smile with white teeth",
 jad="a calm boy with brown skin, short black locs that stand up and out in all directions like a crown, thick eyebrows, a broad rounded nose, a small gold ear stud, a relaxed closed smile",
 coco1="a girl with deep brown skin, neat black cornrows running back over her head into thin braids with yellow and white beads that hang behind her shoulders, oval face, big bright eyes, a joyful open smile",
 coco2="a sturdy boy with brown skin, very short black buzz cut hair with a crisp hairline, round cheeks, a broad nose, a big grin with white teeth",
 coco3="a slim boy with very dark brown skin, a tall round black afro, a long narrow face, narrow thoughtful eyes, a quiet closed smile",
 lemo1="a girl with olive skin wearing a neat smooth cream white sports headscarf that covers all her hair, her ears and her whole neck, oval face, big brown eyes, dark eyebrows, a warm closed smile",
 lemo2="a boy with tan skin, short thick wavy black hair, thick black eyebrows, a long straight nose, a square chin, a confident open smile",
 lemo3="a small boy with light skin and light freckles, messy straight chestnut brown hair with a tuft sticking up, big brown eyes, a small upturned nose, a shy closed smile",
 braids="a girl with light olive skin, dark brown hair with a middle parting and two thick braids that stick out to the left and to the right with orange ties, strong dark eyebrows, a bright smile with white teeth",
 berr3="a sturdy boy with warm beige skin, short spiky jet black hair that stands up, straight black eyebrows, a small flat round nose, dark brown eyes, a big cheerful open laugh",
 bob="a girl with fair skin, a smooth glossy black chin-length bob haircut with a straight thick fringe, big round red glasses, a tiny nose, a small closed smile",
 berr1="a slim boy with light skin, straight glossy black hair swept to one side over his forehead, dark brown eyes, a small nose, a cool half smile",
 berr2="a girl with light skin, smooth black hair parted at the side and tied in one low ponytail that hangs over her right shoulder with a white tie, a soft round face, bright dark eyes, a cheerful open smile",
 berr4="a girl with light tan skin, short messy black pixie hair with one long white strand at the side of her face, many freckles, a sharp chin, a playful grin",
 keeper="a boy with fair rosy skin, straight blond hair down to his jaw under a dark red baseball cap worn backwards, blue eyes, an open happy smile",
 girl2="a girl with fair freckled skin, bright ginger hair tied in one high curly ponytail with a green band that swings out to the side, green eyes, a big open smile",
 oran1="a boy with fair skin, thick wavy chestnut brown hair over his forehead, thin round green glasses, a long nose, a long oval face, a shy closed smile",
 oran2="a girl with very fair pink skin, pale blond hair with a side parting and one thick braid that hangs over her right shoulder, blue eyes, a small upturned nose, a happy open mouth",
 spike2="a boy with fair skin, wild spiky bright blond hair, big blue-grey eyes, thick ears, a wide cheeky grin with white teeth",
 wate3="a boy with chubby cheeks and tan skin, wavy sandy brown hair that sticks out under a green baseball cap worn forwards, a round nose, a lopsided smile",
 wate1="a girl with warm copper skin, very long straight black hair with a short fringe that falls behind her shoulders, a round green hair clip, high cheekbones, calm dark eyes, a proud closed smile",
 wate2="a girl with light freckled skin, light brown hair in a loose bun on top of her head with a thick straight fringe, green eyes, a wide laughing mouth",
 drag4="a girl with brown skin, tight curly black hair pulled up into one big round fluffy puff on top of her head with a green band, a round forehead, laughing eyes, a wide smile with white teeth",
 ears="a small lively boy with tan skin and big ears that stick out, short tousled red brown hair, thick eyebrows, freckles, a wide happy grin",
 grap2="a lively boy with brown skin, thick shiny jet black curls piled high on top of his head, bushy eyebrows, a broad soft nose, a huge laughing open mouth",
 grap5="a serious boy with medium brown skin, neat side-parted short black hair, square black glasses, a slim face, a straight nose, a small proud closed smile",
 grap1="a girl with warm brown skin, black hair with a side fringe and one thick long black braid that hangs over her right shoulder with a white tie, an oval face, large dark eyes, a bright smile with white teeth",
 grap4="a girl with golden tan skin, chin-length wavy black hair that curls outwards with a small pink flower clip, a heart-shaped face, dark sparkling eyes, an open smile",
 grap3="a short boy with golden brown skin, a wide face with soft cheeks, short straight black hair with a jagged fringe, a small flat nose, narrow smiling eyes, a sweet closed smile",
 pome1="a boy with tan skin, short tight black curls, a long oval face, thick eyebrows, a long straight nose, light brown eyes, a big friendly smile",
 pome3="a wiry boy with brown skin, very short shaved black hair, big ears, very thick eyebrows, a wide mouth with a mischievous closed smirk, bright eyes",
 pome2="a girl with golden olive skin, a huge round cloud of loose brown curls all around her head, a red headband, a heart-shaped face, bright eyes, a joyful open smile",
 pome4="a girl with light olive skin, dark auburn hair in one high wavy ponytail with a red band that swings out to the side, green eyes, a determined closed smile",
 pome5="a boy with light tan skin, thick curly golden blond hair, green eyes, freckles, a dimple in his chin, a relaxed closed smile",
 drag5="a sturdy boy with light tan skin, a round smooth face, short spiky dark brown hair combed forwards, a small round nose, happy squinting eyes, a huge open laugh",
 big="a big round-faced boy with light tan skin and full cheeks, a dark brown bowl haircut with a straight fringe, very thick eyebrows, a round pink nose, a friendly lopsided smile",
 drag2="a girl with light tan skin, long flowing wavy dark brown hair that falls behind her shoulders, a pink flower behind one ear, long eyelashes, a sparkling closed smile",
 drag1="a boy with tan skin, a big mop of springy brown curls over his forehead, dimpled cheeks, a round nose, hazel eyes, a cheeky open grin",
 drag3="a boy with copper brown skin, straight black hair down to his jaw held by a pink headband, strong wide cheekbones, a wide nose, a quiet closed smile")
import sys; want=sys.argv[1] if len(sys.argv)>1 else 'abc'; G=[g for g in G if g[0] in want]
b=Image.open('/home/user/art3d/front.png').convert('RGB').crop((215,30,567,400)); b=b.resize((448,int(448*b.height/b.width)//16*16),Image.LANCZOS); b.save(D+'style.png'); J=[]
for n,ks in G:
    o=Image.new('RGB',(768,272),'white')
    for i,k in enumerate(ks):
        m=re.search(r'\b'+k+r': (\{.*?\}),?\n',s); f=json.loads(m.group(1)); a=f.get('idle') or list(f.values())[0]; im=Image.open(f'game/img/kids/{k}.webp').convert('RGBA').crop((a[0],a[1],a[0]+a[2],a[1]+a[3])); im=im.crop((0,0,im.width,int(im.height*.37))); im=im.crop(im.getbbox()); r=min(250/im.width,256/im.height); im=im.resize((int(im.width*r),int(im.height*r)),Image.LANCZOS); o.paste(im,(256*i+(256-im.width)//2,272-im.height),im)
    o.save(D+f'who_{n}.png'); w=('On the left','In the middle','On the right')
    J.append(dict(name='t3_heads_'+n,w=1216,h=496,seed=21,prompt="Three separate head portraits side by side in one row, all in exactly the finished 3D animated film style of the child in image 2: soft rounded shapes, big expressive eyes, smooth skin with rosy cheeks, thick sculpted hair. The three children are the ones drawn in image 1, in the same order from left to right, now seen straight from the front, looking directly at the camera, heads upright and symmetrical. "+'. '.join(f"{p}: {T[k]}" for p,k in zip(w,ks))+". Each portrait shows the whole head with all of the hair, the bare neck and the top of a plain white round-neck t-shirt, and nothing below the shoulders. All three heads are ten year old children, the same size, on the same height, with wide empty white space between them. Even soft light from the front, no hard shadows. Plain pure white background, no text, no frame, no border.",refs=[D+f'who_{n}.png',D+'style.png']))
json.dump(J,open(sys.argv[2] if len(sys.argv)>2 else 'jheads.json','w'))
print(len(J),'sheets')
