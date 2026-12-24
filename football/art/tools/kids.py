# how every child is built: team -> five children, keeper first. ref/col/lim come from build.KID for the ten painted whole, the rest have a head on a sheet (sheet, place)
import build as B
KID=dict(B.KID)
RED,BLK,WHT,BRN,PUR,ORG,BLU,YEL=(None,(66,62,66),(236,232,222),(150,92,46),(126,58,96),(226,112,40),(222,92,128),(206,198,184))   # no cloth colours and no blue, so neither the cutting nor the team colours touch the shoes
KID['bob']['shoe']=PUR; KID['jad']=B.KID['jad2']
KID['spike2']=dict(ref='r_spike2',col=(323,264),lim=[(0,252),(301,252),(306,246),(312,240),(322,247),(334,253),(344,255.5),(352,256),(360,254.5),(368,250),(640,240)],sx=.92,sy=1.12,shoe=(226,120,40))
KID['braids']=dict(ref='r_braids',col=(320,262),sx=.98,sy=1.0,shoe=(236,232,222)); KID['ears']=dict(ref='r_ears',col=(320,262),sx=.86,sy=.9,shoe=BLU)
def h(n,i,sx,sy,shoe): return dict(sheet=n,at=i,sx=sx,sy=sy,shoe=shoe)
KID.update(coco1=h(0,0,.95,1.0,WHT),coco2=h(0,1,1.2,.95,ORG),coco3=h(0,2,.9,1.14,RED),oran1=h(0,3,.9,1.08,BRN),oran2=h(0,4,.98,.93,BLU),
 berr1=h(1,0,.93,1.07,WHT),berr2=h(1,1,.96,.96,RED),berr3=h(1,2,1.14,1.0,BLK),berr4=h(1,3,.9,.92,YEL),lemo1=h(1,4,.98,1.02,WHT),
 lemo2=h(2,0,1.02,1.1,BLK),lemo3=h(2,1,.86,.84,BLU),wate1=h(2,2,.95,1.08,BRN),wate2=h(2,3,.97,.94,RED),wate3=h(2,4,1.18,.96,BLK),
 grap1=h(3,0,.95,1.03,YEL),grap2=h(3,1,.96,1.06,RED),grap3=h(3,2,1.08,.87,ORG),grap4=h(3,3,.93,.93,PUR),grap5=h(3,4,.9,1.1,BLK),
 drag1=h(4,0,1.0,1.0,YEL),drag2=h(4,1,.95,1.05,WHT),drag3=h(4,2,1.1,1.06,BRN),drag4=h(4,3,.94,.92,PUR),pome1=h(4,4,.93,1.12,WHT),
 pome2=h(5,0,.96,.98,YEL),pome3=h(5,1,.9,.97,ORG),pome4=h(5,2,.94,1.04,BLK),pome5=h(5,3,.98,1.13,BLU),drag5=h(5,4,1.2,.98,RED))
KID['wate1']['cut']=[(v/2.5,w/2.5) for v,w in((386,468),(434,464),(474,437),(492,405),(560,405),(560,720),(398,720),(398,500),(384,482))]   # the strand in front of the far shoulder would end in mid-air
KID['wate2']['wisps']=1; KID['wate3']['green']=1
TEAMS=dict(lemon=['puffs','jad','coco1','coco2','coco3'],berry=['berr3','bob','berr1','berr2','berr4'],pomegranate=['lemo2','boy','lemo1','lemo3','braids'],coconut=['keeper','girl2','oran1','oran2','spike2'],
 orange=['wate3','wate1','wate2','drag4','ears'],grape=['grap2','grap5','grap1','grap4','grap3'],dragon=['drag5','big','drag2','drag1','drag3'],melon=['pome1','pome3','pome2','pome4','pome5'])
GOALIE={t[0] for t in TEAMS.values()}
