from pose import *
M=dict(
 idle=A(y=386,lean=8,legN=(20,30,0),legF=(-12,18,0),armN=(-18,62),armF=(24,70)),
 slide=A(x=262,y=476,lean=-48,legN=(84,4,-10),legF=(62,96,0),armN=(-62,20),armF=(30,40),head=34),
 trip=A(x=270,y=420,lean=46,legN=(-26,60,-20),legF=(44,70,10),armN=(70,30),armF=(96,24),head=-6),
 sad=A(y=382,lean=12,legN=(13,8,0),legF=(-13,6,0),armN=(4,8),armF=(10,8),head=-26),
 cheer=A(y=378,lean=0,legN=(10,6,0),legF=(-12,6,0),armN=(-28,60),armF=(150,10),al=1.2),
 kidle=A(y=402,lean=24,legN=(44,62,0),legF=(-24,34,0),armN=(48,50),armF=(74,40)),
 kstep=A(y=390,lean=20,legN=(28,38,0),legF=(-14,34,0),armN=(44,56),armF=(70,44)),
 kjump=A(y=340,lean=6,legN=(20,50,-30),legF=(-20,46,-30),armN=(168,4),armF=(164,6),al=1.25),
 kdive=A(x=250,y=330,lean=78,legN=(-74,14,-40),legF=(-96,22,-40),armN=(98,8),armF=(112,6),al=1.2,head=-46),
 kcatch=A(y=384,lean=4,legN=(14,16,0),legF=(-12,10,0),armN=(32,78),armF=(44,70)))
if __name__=='__main__':
    for k,p in M.items(): draw(p,f'guide/{k}.png')
