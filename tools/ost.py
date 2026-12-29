"""심사 음악(ost.mp3)을 만든다. 아리랑을 능청스러운 재즈 왈츠로. 콘트라베이스, 스냅, 장구에 가락 악기 하나씩만 얹는다.
   악보는 여기 숫자로 적혀 있고, 연주는 MuseScore_General 사운드폰트(MIT·CC0)로 한다. 장구와 스냅은 여기서 만든다.
   apt install fluidsynth musescore-general-soundfont-lossless ffmpeg; pip install pyfluidsynth numpy scipy
   python3 tools/ost.py [작업 폴더]  → ost.mp3와, party.js의 OST 표에 넣을 [시작, 길이](초)를 찍는다
   한 마디는 BAR(1.05초). party.js의 시간표와 맞물린 곡: open(OT, IM, TI), enter(VQ, VS), pair(VG=두 마디, VA), reveal(VR~VE), dread(PL) """
import sys,json,subprocess,os,zlib
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
# 악기: 뱅크, 번호, 좌우(-1~1), 크기, 울림
I=dict(bass=(0,32,0,0.85,.08),koto=(0,107,-.25,1.6,.22),mar=(0,12,.3,1.7,.2),vib=(0,11,-.35,0.9,.3),cl=(0,71,.2,1.7,.25),mute=(0,59,.25,1.9,.28),gtr=(0,26,-.4,1.6,.15),
 har=(0,22,.05,2.1,.4),flu=(0,77,-.1,0.65,.45),fid=(8,40,.1,2,.42),tuba=(0,58,-.15,1,.18),tb=(0,57,.3,1.25,.22),pz=(0,45,.2,.9,.25),glo=(0,9,.35,1.5,.35),acc=(0,21,-.3,1.1,.22),
 br=(128,40,.1,5,.12),dr=(128,48,0,.8,.2))
BAR=1.05;Q=BAR/3
# 아리랑(본조, 전래 민요). [박, 길이, 음]을 네 마디씩. 도는 파(65)
def tune(*bars):
    o=[]
    for b,L in enumerate(bars):
        t=0
        for d,k in L:o.append((b*3+t,d,k));t+=d
    return o
sw=2/3;_a=[(1.5+1/6,60),(1/3,62),(sw,60),(1/3,62)];_b=[(1.5+1/6,65),(1/3,67),(sw,65),(1/3,67)];_c=[(1,69),(sw,67),(1/3,69),(sw,65),(1/3,62)]
PH=[tune(_a,_b,_c,_a),tune(_b,[(sw,69),(1/3,67),(sw,65),(1/3,62),(sw,60),(1/3,62)],[(1.5+1/6,65),(1/3,67),(1,65)],[(2.6,65)]),
 tune([(1,72),(1,72),(1,72)],[(1,72),(1,69),(1,67)],_c,_a)];PH.append(PH[1])
# 화음: 능청스러운 단조와, 1등에게만 주는 장조. [베이스 근음, 화음]
Dm,Gm,Bb,Am,Cc,F=(38,(53,57,60)),(31+12,(53,58,62)),(34,(53,57,62)),(33,(52,55,60)),(36,(52,58,62)),(41,(53,57,60))
SLY=[[Dm,Dm,Bb,Am],[Dm,Gm,Bb,Dm],[Dm,Am,Bb,Am],[Dm,Gm,Bb,Dm]];SUN=[[F,F,Bb,Cc],[F,Bb,Cc,F]]
def hall():
    r=np.random.default_rng(5);n=int(SR*1.3);t=np.arange(n)/SR;o=[]
    for c in range(2):
        x=r.standard_normal(n);lo=sosfilt(butter(2,2600,'low',fs=SR,output='sos'),x);hi=x-lo
        y=lo*np.exp(-t*6.5)+hi*np.exp(-t*12)*.55;y=sosfilt(butter(2,170,'high',fs=SR,output='sos'),y);y*=np.minimum(1,t/.012);y=np.r_[np.zeros(int(SR*.018)),y]
        for d,g in((.011,.5),(.019,.38),(.031,.3),(.043,.22)):y[int(SR*(d+c*.003))]+=g*9
        o.append(y/np.sqrt((y**2).sum()))
    return np.array(o)
class Cue:
    def __init__(s,len_,lvl,tail=0,cut=0):s.len=len_;s.lvl=lvl;s.p={};s.syn=[];s.env={};s.cut=cut;s.n=0
    def add(s,part,t,d,notes,v=90):
        for k in([notes]if isinstance(notes,int)else notes):s.p.setdefault(part,[]).append((t,d,k,v))
        return s
    def seq(s,part,t,step,notes,v=90,gate=.85):
        for i,k in enumerate(notes):
            if k is not None:s.add(part,t+i*step,step*gate,k,v if not callable(v)else v(i))
    def roll(s,part,t0,t1,k,v0,v1,step=.055):
        n=max(1,int((t1-t0)/step))
        for i in range(n):s.add(part,t0+i*step,step*1.6,k,int(v0+(v1-v0)*i/n))
    def hit(s,k,t,g=1):s.syn.append((k,t,g))
    def swell(s,part,pts):s.env[part]=pts
    def mel(s,part,t,ph,v=92,up=0,q=Q,gate=.9,n=99):
        for b,d,k in ph[:n]:s.add(part,t+b*q,d*q*gate,k+up,v+(6 if b%3==0 else 0))
    def band(s,t,chords,bass=1,snap=1,jang=0,comp=None,v=88):
        '''한 마디씩: 걷는 베이스, 둘째·셋째 박 스냅, 세마치 장구, 뒷박 화음'''
        for i,(r,ch) in enumerate(chords):
            u=t+i*BAR;nx=chords[(i+1)%len(chords)][0]
            if bass:
                w=[r,r+7 if r<40 else r-5,nx+(1 if nx<=r else -1)]
                for j,k in enumerate(w):s.add('bass',u+j*Q,Q*.88,k,v+(10 if j==0 else 0))
                if i%4==3:s.add('bass',u+Q*(1+sw),Q*.3,w[1],v-14)
            if snap:s.hit('snap',u+Q,.8);s.hit('snap',u+2*Q,.55)
            if snap:s.add('br',u,.1,42 if i%2 else 44,46);s.add('br',u+Q*(1+sw),.1,42,34);s.add('br',u+Q*2,.1,42,44)
            if jang:
                for b,k,g in((0,'kung',1),(0,'deok',.6),(1,'kung',.6),(1+sw,'deok',.7),(2,'kung',.75),(2+sw,'deok',.5)):s.hit(k,u+b*Q,g*jang)
            if comp:s.add(comp,u+Q*sw,Q*.4,list(ch),58);s.add(comp,u+Q*2,Q*.3,list(ch),50)
C={}
def cue(name,len_,lvl,**k):C[name]=c=Cue(len_,lvl,**k);return c
def compose():
    # 오프닝: 글자마다 베이스가 한 음씩 까치발로 걷고, 다 찍히면(3.16) 탁. 그다음 스냅만
    c=cue('open',4.7,-20)
    for t,k in zip((.22,.4,.56,1.02,1.4,1.88,1.99,2.1,2.21,2.39,2.51),(38,41,43,45,44,43,41,43,41,40,39)):c.add('bass',t,.3 if t<1 or t>1.8 else .5,k,96)
    c.hit('kung',1.02,1);c.hit('kung',1.4,1.1);c.hit('deok',1.4,.8)
    c.add('bass',3.16,.9,38,112);c.add('vib',3.16,1.2,[53,57,60,64],78);c.add('koto',3.16,.8,[50,62],96);c.hit('kung',3.16,1.2);c.hit('deok',3.16,1)
    for i in range(3):c.hit('snap',3.16+Q*(i+1),.7)
    c.seq('koto',3.16+Q*2,Q/3*1.0,[60,62,65],80,1)
    # 입장(0~1.9)은 베이스와 스냅, 2.0부터 ‘누가 누구를 의심했나’
    c=cue('enter',3.7,-22);c.band(0,[Dm,Dm]);c.seq('mar',Q*3,Q/3*1.5,[62,65,67,65],70,.6)
    c.add('bass',2.1,.7,38,96);c.seq('cl',2.1,Q*.5,[62,64,65,None,68,69],74,.8);c.hit('snap',2.1+Q,.8);c.hit('snap',2.1+Q*2,.6);c.hit('snap',2.1+Q*3,.8);c.hit('snap',2.1+Q*4,.6);c.add('bass',3.15,.4,33,90)
    # 한 쌍에 두 마디. 화살이 꽂히는 0.52초에 가야금 한 번
    c=cue('pair',12.7,-21)
    for j in range(6):
        t=j*BAR*2;c.band(t,[[Dm,Dm],[Gm,Gm],[Bb,Am],[Dm,Dm],[Gm,Bb],[Am,Am]][j]);k=(62,65,67,69,72,74)[j];c.add('koto',t+.52,.6,[k,k-12],98);c.hit('deok',t+.52,.9);c.seq('mar',t+BAR+Q*sw,Q*(1/3+sw),[k-3 if j%2 else k-5,k-7],62,.4)
    # 전체 화살: 장구가 몰아치다 뚝
    c=cue('reveal',2.0,-20,cut=1.95)
    for i,t in enumerate((0,.4,.75,1.05,1.3,1.5,1.66,1.8,1.9)):c.hit('kung' if i%2==0 else 'deok',t,.7+i*.04);c.add('bass',t,.12,(38,38,41,41,43,43,44,44,45)[i],88+i*2)
    # 결론: 능청스러운 한 방과 가야금 꼬리
    c=cue('sting',3.0,-20);c.add('bass',0,1,38,112);c.add('vib',0,1.6,[53,57,60,64],80);c.hit('kung',0,1.1);c.hit('deok',0,.9);c.seq('koto',Q*2,Q/2,[69,67,65,62,60,62],84,1.2)
    for i in(1,2,4,5,7):c.hit('snap',i*Q,.6)
    # 그림 재생: 사람마다 아리랑의 다음 소절. 가락 악기만 바뀐다. 네 마디 뒤에는 다음 소절로 이어진다
    for i,(p,up) in enumerate((('koto',0),('cl',0),('mar',0),('mute',0))):
        c=cue(f'draw{i}',round(BAR*8+.3,2),-21);c.band(0,SLY[i]+SLY[(i+1)%4],jang=.32 if i else 0,comp='gtr' if i%2 else 'vib');c.mel(p,0,PH[i],96,up);c.mel(p,BAR*4,PH[(i+1)%4],92,up)
        if p=='koto':
            for b,d,k in PH[i]:
                if d>1:c.add('koto',(b+1)*Q,.3,k-12,64)
    # 최후 변론: ‘나를 버리고 가시는 님은’을 혼자 느리게. 반주 없음
    for j,(p,up) in enumerate((('har',0),('flu',0),('fid',0))):
        c=cue(f'plea{j}',5.4,-27);c.mel(p,.35,PH[2],84,up,q=.46,gate=1.02,n=10);c.add('bass',.35,1.2,38,60);c.add('bass',.35+1.38,1.2,33,56);c.add('bass',.35+2.76,1.2,34,56)
    # 점수 직전: 솔로 스네어만. 끝은 1.9초
    c=cue('swell',1.95,-22,cut=1.9);c.roll('br',0,1.88,38,16,92,.06);c.swell('br',[(0,.3),(1.88,1.3)])
    c=cue('fake',1.15,-21,cut=1.1);c.seq('mar',0,.09,[60,62,65,67,69,72,74,77],86,1);c.add('mute',.72,.35,[69,72],84)
    # 판정: 붙으면 아리랑 끝 가락을 밝게, 떨어지면 뿌우 뿌우
    c=cue('win',3.8,-20);c.seq('mar',0,Q/3*1.5,[65,69,72],96,.8);c.add('mute',Q*1.5,.9,[69,72,77],88);c.add('glo',Q*1.5,.8,[89],80);c.add('bass',0,Q,41,100);c.add('bass',Q*1.5,.9,29+12,104);c.hit('kung',0,.8);c.hit('kung',Q*1.5,1);c.hit('deok',Q*1.5,.8);c.band(BAR*1.5,[F,F],v=76)
    c=cue('lose',4.0,-21);c.seq('tb',0,.36,[50,49,48],92,.8);c.add('tb',1.08,1.0,47,96);c.seq('tuba',0,.36,[38,37,36],88,.7);c.add('tuba',1.08,.95,35,92);c.hit('kung',0,.8);c.hit('kung',1.08,1);c.band(BAR*2,[Dm],v=72)
    c=cue('sneak',BAR*8,-26);c.band(0,SLY[0]+SLY[1],v=80)
    # 시상대: 0.4초에 앉는다
    for j in range(4):
        c=cue(f'step{j}',2.2,-22);k=(50,53,55,57)[j];c.seq('pz',0,.1,[k,k+2,k+3,k+5],80,.8);c.add('koto',.4,.6,[k+12,k+7],96);c.add('bass',.4,.6,k-12,104);c.hit('kung',.4,1);c.hit('deok',.4,.6);c.hit('snap',.4+Q*2,.7);c.hit('snap',.4+Q*3,.5)
    # 1등: 여기서만 다 같이 밝게
    c=cue('glory',BAR*8,-18.5);c.band(0,SUN[0]+SUN[1],jang=.8,comp='acc',v=96);c.mel('mute',0,PH[0],98);c.mel('koto',0,PH[0],100);c.mel('mute',BAR*4,PH[1],98);c.mel('koto',BAR*4,PH[1],100);c.mel('glo',0,PH[0],60,24);c.mel('glo',BAR*4,PH[1],60,24)
    # 꼴찌의 단이 올라간다(1.47초에 뚝), 그리고 뿌웅
    c=cue('dread',1.5,-22,cut=1.47);c.seq('pz',0,.147,[50+i for i in range(10)],84,.8);c.seq('mar',0,.147,[62+i for i in range(10)],72,.8)
    c=cue('doom',2.6,-19);c.add('tuba',0,.9,26+12,112);c.add('tb',0,.8,[45,50],92);c.hit('kung',0,1.4);c.add('dr',0,1.5,49,70);c.hit('deok',.9,.6)
    # 검거: 튜바가 뒤뚱뒤뚱 끌고 가는 아리랑
    c=cue('march',BAR*8,-20);q=Q
    for i,(r,ch) in enumerate(SLY[0]+SLY[1]):
        t=i*BAR;c.add('tuba',t,q*.7,r if r<40 else r-12,100);c.add('acc',t+q,q*.45,list(ch),72);c.add('acc',t+2*q,q*.45,list(ch),66);c.hit('kung',t,.9);c.hit('snap',t+q,.6);c.hit('snap',t+2*q,.6)
    c.mel('tb',0,PH[0],92,-12,gate=.8);c.mel('tb',BAR*4,PH[1],92,-12,gate=.8);c.mel('cl',BAR*4,PH[1],70,12,gate=.6)
    c=cue('end',3.0,-19.5);c.mel('koto',0,PH[1][-4:-1]and[(0,sw,69),(sw,1/3,67),(1,1,65)],98);c.mel('mute',0,[(0,sw,69),(sw,1/3,67),(1,1,65)],88);c.add('bass',0,Q*.8,36,96);c.add('bass',Q,Q,41,104);c.add('koto',Q*3,1.4,[53,60,65,69,77],96);c.add('bass',Q*3,1.2,29,108);c.hit('kung',Q*3,1.1);c.hit('deok',Q*3,.8)
DRUM={}
def drum(k):
    '''장구 북편(kung), 채편(deok), 손가락 스냅(snap)'''
    if k not in DRUM:
        r=np.random.default_rng(3);n=int(SR*.6);t=np.arange(n)/SR;z=r.standard_normal(n);bp=lambda a,b:sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),z)
        if k=='kung':x=np.sin(2*np.pi*(98*t+1.6*(1-np.exp(-t*30))))*np.exp(-t*11)+.35*np.sin(2*np.pi*187*t)*np.exp(-t*19)+bp(250,900)*np.exp(-t*70)*.8
        elif k=='deok':x=bp(1400,4200)*np.exp(-t*60)*.9+.5*np.sin(2*np.pi*410*t)*np.exp(-t*42)+.25*np.sin(2*np.pi*655*t)*np.exp(-t*55)
        else:e=np.exp(-t*85)+.6*np.where(t>.011,np.exp(-(t-.011)*70),0);x=bp(1500,3300)*e*1.2+bp(700,1300)*np.exp(-t*60)*.4
        DRUM[k]=x*np.minimum(1,t/.0008)/np.abs(x).max()
    return DRUM[k]
FS=None
def synth():
    global FS
    if not FS:
        import fluidsynth
        f=fluidsynth.Synth(gain=.35,samplerate=float(SR));f.setting('synth.reverb.active',0);f.setting('synth.chorus.active',0);f.setting('synth.dynamic-sample-loading',1);FS=f,f.sfload(SF)
    return FS
def render(name):
    rng=np.random.default_rng(zlib.crc32(name.encode()));c=C[name];N=int(SR*(c.len+.6));dry=np.zeros((2,N));wet=np.zeros((2,N))
    fs,sf=synth()
    for p,notes in sorted(c.p.items()):
        bank,prog,pan,g,send=I[p];ch=9 if bank==128 else 0;fs.program_select(ch,sf,bank,prog);fs.cc(ch,7,110);fs.cc(ch,10,64);ev=[]
        for t,d,k,v in notes:
            t=max(0,t+(0 if t<.004 else rng.normal(0,.005)));v=int(np.clip(v+rng.normal(0,4),1,127));ev+=[(t,1,k,v),(t+max(.04,d),0,k,0)]
        # 같은 음이 겹치면 앞 음을 먼저 뗀다
        ev.sort(key=lambda e:(e[0],e[1]));out=[];cur=0
        for t,on,k,v in ev:
            n=min(N,int(t*SR))
            if n>cur:out.append(fs.get_samples(n-cur));cur=n
            fs.noteon(ch,k,v)if on else fs.noteoff(ch,k)
        if cur<N:out.append(fs.get_samples(N-cur))
        x=np.concatenate(out).reshape(-1,2).T/32768.;fs.all_sounds_off(ch);fs.get_samples(4096)
        if p in c.env:a,b=zip(*c.env[p]);x=x*np.interp(np.arange(N)/SR,a,b)
        l,r=np.cos((pan+1)*np.pi/4)*1.41,np.sin((pan+1)*np.pi/4)*1.41;x=x*g*np.array([[l],[r]]);dry+=x;wet+=x*send
    for k,a,g in c.syn:
        h=drum(k);i=int((a+(0 if a<.004 else abs(rng.normal(0,.003))))*SR);n=min(len(h),N-i);pan=dict(kung=-.12,deok=.2,snap=-.3)[k];lr=np.array([[1-max(0,pan)],[1+min(0,pan)]]);x=h[:n]*g*rng.uniform(.9,1.05)*dict(kung=.36,deok=.5,snap=.7)[k]*lr;dry[:,i:i+n]+=x;wet[:,i:i+n]+=x*.16
    H=hall()*.8;x=dry+np.array([fftconvolve(wet[k],H[k])[:N]for k in range(2)])
    x=sosfilt(butter(2,35,'high',fs=SR,output='sos'),x)
    n=int(c.len*SR);x=x[:,:n]
    if c.cut:i=int(c.cut*SR);f=int(.03*SR);x[:,i-f:i]*=np.linspace(1,0,f);x[:,i:]=0
    else:f=int(min(.8,c.len*.2)*SR);x[:,-f:]*=np.linspace(1,0,f)**2
    # 가장 큰 0.4초의 크기를 lvl(dB)에 맞추고 부드럽게 눌러 준다
    w=int(.4*SR);e=np.convolve((x**2).mean(0),np.ones(w)/w,'same').max()**.5;x*=10**(c.lvl/20)/e;x=np.tanh(x*1.05)/1.05;pk=np.abs(x).max()
    if pk>.93:x*=.93/pk
    return name,x.astype(np.float32)
compose()
if __name__=='__main__':
    out=sys.argv[1]if len(sys.argv)>1 else'.';root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    R=dict(render(k)for k in C)
    G=np.zeros((2,int(SR*.12)),np.float32);head=np.zeros((2,int(SR*.5)),np.float32);head[:,int(SR*.1):int(SR*.1)+40]=.9 # 0.1초의 딱 소리로 해독기마다 다른 밀림을 잰다
    X=[head];t=.5;T={}
    for k in C:T[k]=[round(t,4),C[k].len];X+=[R[k],G];t+=(R[k].shape[1]+G.shape[1])/SR
    X=np.concatenate(X,1);raw=os.path.join(out,'ost.f32');X.T.tofile(raw);np.save(os.path.join(out,'ost.npy'),X)
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i',raw,'-c:a','libmp3lame','-b:a','112k',os.path.join(root,'ost.mp3')],check=True);os.remove(raw)
    json.dump(T,open(os.path.join(out,'ost.json'),'w'));print(json.dumps(T,separators=(',',':')).replace('"',''));print('초',round(t,1),'MB',round(os.path.getsize(os.path.join(root,'ost.mp3'))/1e6,2))
    for k,x in R.items():print(k,'peak',round(float(np.abs(x).max()),2),'rms',round(20*np.log10(np.sqrt((x**2).mean())+1e-9),1))
