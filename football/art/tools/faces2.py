# a seventh sheet: heads painted again because the first try had a fault, with the plan corrected -> guide/h_6.png, jh_6.json
import json, faces as F
from faces import *
NEW=[]
def scarf(q):
    c=(244,236,222); q.e(-6,-6,58,60,c); q.p([(-52,16),(-34,62),(24,64),(40,40),(-10,30)],c); q.p([(-50,24),(-34,58),(-58,86),(-78,70),(-64,34)],c); q.e(18,2,36,42,(222,172,130))
NEW.append(k('ears2',(236,184,140),"a small lively boy with tan skin and big sticking-out ears, short tousled reddish brown hair, thick eyebrows, small round button nose, freckles, a wide happy grin",lambda q:(q.e(-3,-12,50,46,(120,66,40)),q.p([(-40,-8),(-46,-38),(-10,-62),(30,-62),(56,-38),(48,-30),(30,-38),(10,-26),(-8,-38),(-26,-14)],(120,66,40))),w=44,h=44,nose='button',eye='big',ec=(90,60,34),brow=(6,(90,50,32)),mouth='grin',ear=1.4))
NEW.append(k('berr3b',(240,200,156),"a sturdy boy with warm beige skin and a wide friendly face, short spiky black hair with loose uneven spikes standing up, straight eyebrows, small flat round nose, dark brown eyes, big cheerful open laugh",lambda q:(q.e(-2,-12,51,46,BLK),q.p([(-46,-14),(-54,-40),(-40,-44),(-38,-64),(-20,-58),(-10,-74),(6,-60),(22,-74),(30,-58),(48,-62),(48,-44),(60,-34),(50,-26),(-20,-30)],BLK)),w=49,h=45,jaw=4,nose='button',eye='dot',brow=(5,BLK),mouth='open'))
NEW.append(k('lemo1b',(222,172,130),"a girl with olive skin wearing a neat smooth cream white sports headscarf that covers all her hair, her ears and her whole neck down to the shirt collar, only her face shows, oval face, big brown eyes, dark eyebrows, warm confident open smile",scarf,w=38,h=44,nose='button',eye='big',ec=(92,58,34),brow=(5,DBR),mouth='open',ear=.001))
NEW.append(k('grap2b',(146,94,62),"a lively boy with brown skin, thick wavy jet black hair in a high quiff, bushy eyebrows, a broad softly rounded nose of exactly the same brown as his face, huge laughing open mouth",F.SH[3][1]['hair'],w=43,h=47,jaw=2,nose='wide',eye='dot',brow=(7,BLK),mouth='open',cheek=0))
NEW.append(k('drag5b',(228,176,130),"a sturdy ten year old boy with light tan skin and a smooth clean child's face without any beard or moustache, round face, short spiky dark brown hair combed forwards, small round nose, squinting happy eyes, huge open laugh",F.SH[5][4]['hair'],w=49,h=46,jaw=2,nose='button',eye='soft',brow=(5,DBR),mouth='open'))
def wrap(q): c=(244,236,222); q.p([(-46,8),(-34,56),(-12,62),(12,62),(24,54),(30,46),(6,42),(-12,30),(-24,12)],c); q.l([(-22,14),(-8,34),(10,46),(30,48)],3,(206,192,170)); q.l([(-25,57),(-14,66),(0,69),(12,64),(17,56)],10,(46,128,72))
NEW[2]['over']=wrap
def run():
    F.SH[:]=[[]]*6+[NEW]; F.sheet(6).save('guide/h_6.png'); t='; '.join(f"{w}: {c['desc']}" for w,c in zip(('First from the left','Second','Third','Fourth','Fifth'),NEW)); n=len(NEW)
    j=json.load(open('jh_1.json'))[0]; p=j['prompt']; a,b=p.index('watercolor with an even dark ink outline'),p.index('All of them are about ten'); head=p[:p.index('First from the left')]; 
    j.update(name='h_6',refs=['guide/h_6.png','guide/facestyle.png'],prompt=head.replace(' five ',f" {('','one','two','three','four','five')[n]} ")+t+'. '+p[b:]); json.dump([j],open('jh_6.json','w')); print(j['prompt'][:400])
if __name__=='__main__': run()
