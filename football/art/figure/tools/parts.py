# every point of the figure, by where it lies in the front picture, belongs to one bone at first
import numpy as np
WIDTH=dict(hips=.05,legL=.05,legR=.05,armL=.035,armR=.035,neck=.02,head=.015,spine=.07,chest=.05)
def parts(x,y,z):
    o=np.full(len(x),'chest',object); o[y>450]='spine'; o[y>545]='hips'
    for s,k in((1,'L'),(-1,'R')):
        u=(x-388)*s; o[(y>606)&(u>=0)]='leg'+k; o[(y>742)&(u>=0)]='shin'+k; o[(y>884)&(u>=0)]='foot'+k
        a=(u>82)&(y>300)&(y<606)&((y-408)<(u-86)*1.12+6); o[a]='arm'+k; al=((u-74)*.67+(y-342)*.74); o[a&(al>149)]='fore'+k; o[a&(al>248)]='hand'+k
    o[(y<305)&(np.abs(x-388)<60)]='neck'; o[(y<286)]='head'; o[(y<300)&(np.abs(x-388)>=60)&(y<296)]='head'; return o
CLOTH=(.305,.665); HAIR=290   # shorts and shirt, as parts of the height; how far down the picture the hair reaches
def ARM(h): return np.where(h<.55,.24,.17)
MID=.02; CROTCH=.385; GAP=.030   # the middle line, where the legs of the shorts part, and half the gap between them at the hem
SLEEVE=(.18,.36,.67,.74,.2)      # shoulder x and y, direction and length of a sleeve
FACE=dict(jaw=(326,457,212,288),mouth=(352,432,226,250),ear=196,mid=391,temple=66)   # places in the front picture
HEMS=(561,697,826)   # shirt, shorts, top of the socks
