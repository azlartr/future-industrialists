# cuts the recordings (all CC0, see CREDITS) into the game's sounds: one sheet of short sounds, and longer crowd, place and menu pieces
import sys,subprocess,json,os,numpy as np
from scipy.signal import butter,sosfiltfilt,resample_poly
import imageio_ffmpeg; FF=imageio_ffmpeg.get_ffmpeg_exe(); R=44100; S='/tmp/claude-0/s/295249763968/scratchpad/snd/hq/'; O='/home/user/art/game/snd/'; os.makedirs(O,exist_ok=True)
C={}
def dec(n,ch=1):
    k=(n,ch)
    if k not in C: f=S+n+'.mp3' if not n.startswith('/') else n; C[k]=np.frombuffer(subprocess.run([FF,'-v','error','-i',f,'-ac',str(ch),'-ar',str(R),'-f','f32le','-'],capture_output=True).stdout,dtype='f4').astype(float).reshape(-1,ch)
    return C[k]
def cut(n,a,b,ch=1): return dec(n,ch)[int(a*R):int(b*R)].copy()
def flt(x,lo=None,hi=None,o=2):
    if lo: x=sosfiltfilt(butter(o,lo,'highpass',fs=R,output='sos'),x,axis=0)
    if hi: x=sosfiltfilt(butter(o,hi,'lowpass',fs=R,output='sos'),x,axis=0)
    return x
def fade(x,a=.003,b=.05):
    n=len(x); i,j=min(n,max(1,int(a*R))),min(n,max(1,int(b*R))); x=x.copy(); x[:i]*=np.linspace(0,1,i)[:,None]; x[-j:]*=np.linspace(1,0,j)[:,None]**1.5; return x
def pk(x,v=.9): return x/max(1e-9,abs(x).max())*v
def rms(x,db): return x*10**(db/20)/max(1e-9,np.sqrt((x**2).mean()))
def sp(x,k): return resample_poly(x,1000,int(1000*k),axis=0)   # k>1: faster and higher
def mix(*p):
    n=max(int(t*R)+len(x) for t,x in p); o=np.zeros((n,p[0][1].shape[1]))
    for t,x in p: i=int(t*R); o[i:i+len(x)]+=x
    return o
def lim(x,c=.92): return np.tanh(x/c)*c
def hit(n,t,d=.3,near=.12):   # from just before the loudest point near t
    x=dec(n); i=int((t-near)*R); w=abs(x[max(0,i):int((t+near)*R),0]); p=max(0,i)+int((w>w.max()*.3).argmax()); return x[max(0,p-90):p+int(d*R)].copy()
def save(n,x,kb,ch=None):
    x=x.clip(-1,1); subprocess.run([FF,'-v','error','-y','-f','f32le','-ar',str(R),'-ac',str(x.shape[1]),'-i','-','-c:a','libmp3lame','-b:a',f'{kb}k',O+n+'.mp3'],input=x.astype('f4').tobytes(),check=True); print(n,round(len(x)/R,1),'s',os.path.getsize(O+n+'.mp3')//1024,'KB rms',round(20*np.log10(np.sqrt((x**2).mean())),1),'peak',round(abs(x).max(),2))
def fx():
    k3=[.55,1.95,3.65,4.95,6.35,7.8,9.05,10.35]; q={}
    body=lambda x,g=1.6: x+flt(x,55,240)*g        # the leather's thud, which small recorders lose
    for i,t in enumerate(k3[:4]): q[f'kick{i}']=pk(fade(body(flt(hit('kick3',t,.3),45)),.001,.12),.8)
    b=hit('kick5',.59,.42)
    for i,t in enumerate((3.95,8.0,18.95)): h=hit('kick4',t,.3); q[f'shot{i}']=pk(lim(fade(mix((0,pk(body(b,2.4),1)*(.9+.1*i)),(0,pk(h,1)*.55)),.001,.16)*1.5),.97)
    for i,t in enumerate(k3[4:7]): q[f'touch{i}']=pk(fade(flt(hit('kick3',t,.16),60,2600),.001,.08),.5)
    for i,t in enumerate((10.35,11.6)): q[f'bounce{i}']=pk(fade(body(flt(hit('kick3',t,.24),50,1500),2.2),.001,.1),.6)
    w=cut('wh3',.06,1.25); q['whistle0']=pk(fade(flt(w,900),.004,.5),.5)
    s=cut('wh3',.2,.5); n=int(.06*R); r=np.linspace(0,1,n)[:,None]; long=cut('wh3',.06,.5)
    for _ in range(4): long=np.concatenate([long[:-n],long[-n:]*np.cos(r*np.pi/2)+s[:n]*np.sin(r*np.pi/2),s[n:]])
    long=np.concatenate([long[:-n],long[-n:]*np.cos(r*np.pi/2)+cut('wh3',.44,1.5)[:n]*np.sin(r*np.pi/2),cut('wh3',.44,1.5)[n:]]); q['whistle1']=pk(fade(flt(long,900),.004,.6),.5)
    q['post0']=pk(fade(dec('post2'),.001,.3),.85); q['post1']=pk(fade(sp(dec('post1'),.86),.001,.15),.85)
    net=flt(cut('net1',1.36,1.96),350,9000); q['net0']=pk(fade(mix((0,pk(net,1)),(.02,pk(flt(cut('cloth1',.12,.7),200),1)*.55)),.002,.3),.75); q['net1']=pk(fade(mix((0,pk(sp(net,.9),1)),(0,pk(flt(cut('cloth2',.15,.6),200),1)*.6)),.002,.3),.75)
    g=[flt(cut('gr1',.1,.62),220,9000),flt(cut('gr2',.05,.5),220,9000)]
    q['tackle0']=pk(fade(mix((0,pk(body(hit('kick5',1.97,.3),2),1)),(.01,pk(g[1],1)*.45)),.001,.2),.85); q['tackle1']=pk(fade(mix((0,pk(body(hit('kick3',13.05,.3),2),1)),(.0,pk(g[0],1)*.45)),.001,.2),.8)
    q['slide0']=pk(fade(mix((0,pk(flt(cut('gslide',.08,.95),160,6000),1)*.8),(.05,pk(g[1],1)*.5)),.03,.3),.6)
    q['save0']=pk(fade(mix((0,pk(body(hit('catch1',.35,.3),1.8),1)),(0,pk(hit('kick3',5.0,.25),1)*.5)),.001,.12),.9); q['save1']=pk(fade(body(hit('catch1',1.17,.24),2.2),.001,.1),.85)
    q['splash0']=pk(fade(mix((0,pk(cut('splat1',.07,.6),1)*.8),(.02,pk(cut('splash1',.07,1.9),1)*.8)),.002,.7),.9)
    q['charge0']=pk(fade(cut('splash1',.35,1.35)[::-1],.35,.05),.5)
    q['drop0']=pk(fade(cut('splash2',.05,.9),.004,.3),.5)
    q['step0'],q['step1'],q['step2'],q['step3']=[pk(fade(flt(cut('run4',t,t+.17),120,7000),.012,.07),.35) for t in(.0,.29,1.14,1.42)]
    q['note0']=pk(fade(cut('kal',0,1.6),.0005,.9),.6)
    q['ui0']=pk(fade(hit('ui2',.2,.12,.2),.001,.05),.35)
    gap=int(.05*R); mark=np.zeros((int(.2*R),1)); mark[int(.1*R):int(.1*R)+24]=.9; out=[mark]; at=len(mark); J={}
    for n,x in q.items(): J[n]=[round((at-int(.1*R))/R,4),round(len(x)/R,4)]; out+= [x,np.zeros((gap,1))]; at+=len(x)+gap
    save('fx',np.concatenate(out),112); return J
def crowd():
    st=lambda f:np.concatenate([f(0),f(1)],1)
    def seg(n,t,d,k=1,lo=130,hi=9000): x=dec(n); a=int(t*R); return pk(flt(sp(x[a:a+int(d*k*R)+64],k),lo,hi),1)[:int(d*R)]
    def kids(D,c,at,ks):   # a children's match: the same stretch from two places, crossfaded so that it never stops
        o=0
        for a,k in zip(at,ks):
            x=dec('goal7'); y=np.concatenate([x[int((.9+a)*R):int(12.6*R)],x[int(15.2*R):int(25.6*R)]]); n=int(1.2*R); u=int((12.6-.9-a)*R); r=np.linspace(0,1,n)[:,None]; y=np.concatenate([y[:u-n],y[u-n:u]*(1-r)+y[u:u+n]*r,y[u+n:]]); y=np.roll(np.tile(sp(y,k),(3,1)),int((c*5.3+a*7)*R),0); o=o+rms(flt(y[:int(D*R)],220,9000),-20)
        return o
    D=26
    # calm: many quiet stretches of real matches over one another, left and right from different minutes, so no single voice can be followed
    calm=st(lambda c:sum(rms(seg('bed1',t+c*17,D,k,160,5200),-27) for t,k in((3,1),(98,1)))+rms(seg('bed6',1+c*2.2,D,1,180,6000),-28)+rms(seg('goal9',.4+c*.9,D,1,130,8000),-22)+rms(kids(D,c,(1.0,),(1,)),-18)); save('bed',rms(calm,-23).clip(-.9,.9),80)
    D=15
    hype=st(lambda c:rms(seg('goal9',1+c*8,D,1.02,130,9000),-17)+rms(seg('goal7',1+c*1.6,D,1,200,9000),-21)+rms(seg('goal7',12-c*1.3,D,.95,200,9000),-23)+rms(seg('bed10',28+c*2,D,1,150,9000),-20)); save('hype',lim(rms(hype,-17)),96)
    n=int(8.5*R); T=np.arange(n)[:,None]/R; ex=lambda x:np.pad(x,((0,max(0,n-len(x))),(0,0)))[:n]
    def goal(a,b): return st(lambda c:ex(a(c))*1+ex(b(c))*1)*np.minimum(1,T/.05)*np.clip((8.5-T)/3.2,0,1)**1.2
    e1=lambda c:rms(sp(cut('bed10',56.05+c*.03,63.5),1),-13); r1=lambda c:mix((.05,rms(cut('clap3',.05,7.2),-15)),(.25+c*.07,rms(sp(cut('clap3',.05,7.2),1.09-c*.13),-18)),(.8,rms(cut('goal2',2+c*3,9.6+c*3),-20)),(.3,rms(flt(cut('goal7',1+c*2,9+c*2),250),-21)))
    save('goal0',lim(rms(goal(e1,r1),-14)*1.15),112)
    e2=lambda c:rms(cut('goal12',5.12+c*.02,9.9),-14)*np.clip((4.78-np.arange(int((9.9-5.12-c*.02)*R))[:,None]/R)/1.6,0,1)[:len(cut('goal12',5.12+c*.02,9.9))]; r2=lambda c:mix((.1,rms(cut('ooh4',.1,8.4),-16)),(0.2,rms(cut('goal11',.1+c*.4,8),-18)),(.5+c*.1,rms(sp(cut('clap3',.3,7.2),.94),-19)),(1,rms(cut('goal6',c*.5,7.4),-22)))
    save('goal1',lim(rms(goal(e2,r2),-14)*1.15),112)
    # the other side scores, or a shot goes just wide
    aw=st(lambda c:mix((.02+c*.03,rms(flt(cut('ooh2',.34,2.2),150),-15)),(.07-c*.03,rms(sp(cut('ooh2',.34,2.2),1.05-c*.09),-17)),(.0,rms(cut('ooh5',36.2+c*.2,38.4+c*.2)*np.linspace(1,.2,int((38.4+c*.2)*R)-int((36.2+c*.2)*R))[:,None],-17)),(.1,rms(cut('goal11',9+c*2,11.2+c*2),-20)),(.05,rms(flt(cut('goal9',3+c*5,5.4+c*5),130)*np.hanning(int(5.4*R)-int(3*R))[:len(cut('goal9',3+c*5,5.4+c*5)),None],-22)))[:int(2.2*R)]); save('aww',lim(rms(fade(aw,.02,.9),-15)),96)
    oo=st(lambda c:mix((0,rms(cut('ooh5',31.35+c*.1,33.7+c*.1),-15)),(.06,rms(cut('ooh4',.3+c*.6,2.6+c*.6)*np.hanning(int((2.6+c*.6)*R)-int((.3+c*.6)*R))[:,None]**.5,-18)),(.1,rms(cut('clap3',.3+c*.4,2.3+c*.4)*np.hanning(int((2.3+c*.4)*R)-int((.3+c*.4)*R))[:,None],-17)))[:int(2.2*R)]); save('ooh',lim(rms(fade(oo,.03,.9),-15)),96)
    cl=st(lambda c:mix((0,rms(cut('goal6',.1+c*1.1,4.8+c*1.1),-19)),(.1,rms(cut('clap1',1+c*2,5.6+c*2),-20)))[:int(4.4*R)]); save('clap',lim(rms(fade(cl,.35,2.4),-20)),80)
def places():
    st=lambda f:np.concatenate([f(0),f(1)],1); D=14
    w=lambda n,t,k=1,lo=80,hi=12000:flt(sp(dec(n)[int(t*R):int(t*R)+int(D*k*R)+64],k),lo,hi)[:int(D*R)]
    save('grass',rms(st(lambda c:w('birds',.5+c*6,1,500)),-24).clip(-.8,.8),64)
    g=lambda c:rms(w('harb',.5+c*9,1,120),-24)+rms(w('gulls',1+c*13,1,500),-27); save('harbour',rms(st(g),-24).clip(-.8,.8),64)
    save('clouds',rms(st(lambda c:w('wind2',2+c*17,1,90)),-23).clip(-.8,.8),64)
    save('roof',rms(st(lambda c:np.concatenate([w('night',5.6+c*.4,1,70)])),-25).clip(-.8,.8),64)
def menu():
    m=dec('/tmp/claude-0/s/295249763968/scratchpad/snd/raw/mus_Sunflower-Valley-isaiah658.ogg',2); e=abs(m).max(1); i=int((e>.01).argmax()); j=len(e)-int((e[::-1]>.01).argmax()); save('menu',rms(m[max(0,i-200):j],-19).clip(-.95,.95),80)
if __name__=='__main__':
    for a in sys.argv[1:]:
        r=globals()[a]()
        if r: json.dump(r,open('/home/user/art/snd/fx.json','w')); print(json.dumps(r))
