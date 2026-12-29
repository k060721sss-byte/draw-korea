"""심사 효과음(sfx.mp3)을 만든다. 음악은 없다. 대부분 실제로 녹음한 CC0 음원을 자르고 겹친 것이다.
   음원은 npm에 올라온 두 묶음에서 받는다(작업 폴더에 한 번만 받아 둔다). 둘 다 소리는 CC0 1.0이라 출처를 적지 않아도 되지만 적어 둔다.
     game-sound-effects@0.2.6             Kenney, OpenGameArt·Freesound(FSD50K) 녹음자들
     media-cut-workbench-sounds-sfx@0.1.0 Ben Burnes, code4fukui, Kenney, Wyzowl
   렌즈 모터·플래시 충전음은 계산해 만들고, 북·심벌·실로폰은 MuseScore_General 사운드폰트(MIT·CC0)를 쓴다.
   apt install fluidsynth musescore-general-soundfont-lossless ffmpeg; pip install pyfluidsynth numpy scipy
   python3 tools/sfx.py [작업 폴더]  → sfx.mp3와, party.js의 SFX 표에 넣을 [시작, 길이](초)를 찍는다 """
import sys,json,subprocess,os,glob,io,tarfile,urllib.request
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2';R=np.random.default_rng(7);S={}
OUT=sys.argv[1]if len(sys.argv)>1 else'.'
def pack(name,v):
    d=os.path.join(OUT,'src-'+name)
    if not os.path.isdir(d):
        t=tarfile.open(fileobj=io.BytesIO(urllib.request.urlopen(f'https://registry.npmjs.org/{name}/-/{name}-{v}.tgz').read()));t.extractall(d,filter='data')
    return d
GS,MC=pack('game-sound-effects','0.2.6'),pack('media-cut-workbench-sounds-sfx','0.1.0')
def rec(name,a=0,d=None,rate=1,fo=.03,lo=60,hit=0):
    """녹음에서 a초부터 d초를 잘라 온다. rate로 높낮이를 바꾸고, 앞뒤를 매끈하게, 크기는 1로. hit이면 a부터 hit초 안에서 가장 센 순간이 맨 앞(6ms)에 오게 자른다"""
    p=(glob.glob(f'{GS}/**/{name}.mp3',recursive=True)+glob.glob(f'{MC}/**/{name}.wav',recursive=True))[0]
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-af',f'aresample={SR},asetrate={int(SR*rate)},aresample={SR}','-ac','1','-f','f32le','-'],capture_output=True,check=True).stdout,'<f4').astype(float)
    x=sosfilt(butter(2,lo,'high',fs=SR,output='sos'),x);i=int(a/rate*SR)
    if hit:i+=max(0,np.abs(x[i:i+int(hit/rate*SR)]).argmax()-int(.006*SR))
    x=x[i:i+int(d/rate*SR)if d else None].copy();n=min(len(x)//3,int(fo*SR));x[-n:]*=np.linspace(1,0,n);k=min(len(x)//4,40);x[:k]*=np.linspace(0,1,k);return x/np.abs(x).max()
T=lambda d:np.arange(int(SR*d))/SR
def bp(x,a,b):return sosfilt(butter(2,[a,b],'band',fs=SR,output='sos'),x)
def nz(d,a,b):x=bp(R.standard_normal(int(SR*d)),a,b);return x/np.abs(x).max()
def tick(d,a,b,k):t=T(d);return nz(d,a,b)*np.exp(-t*k)*np.minimum(1,t/.0004)
def ring(d,L):t=T(d);return sum(g*np.sin(2*np.pi*f*t+i)*np.exp(-t*k) for i,(f,g,k) in enumerate(L))*np.minimum(1,t/.0005)
def mix(d,*L):
    x=np.zeros(int(SR*d))
    for t,g,y in L:i=int(t*SR);n=min(len(y),len(x)-i);x[i:i+n]+=y[:n]*g
    return x
def room(x,d=.35,g=.18):
    """작은 방 울림"""
    n=int(SR*d);t=T(d);h=np.array([bp(R.standard_normal(len(t)),250,5000)*np.exp(-t*(5/d)) for _ in range(2)]);h/=np.sqrt((h**2).sum(1))[:,None];y=np.zeros((2,len(x)+n))
    for c in range(2):y[c,:len(x)]+=x;w=fftconvolve(x,h[c]);y[c,:len(w)]+=w*g*3
    return y
def put(name,x,pk=.8,wet=0,d=.35):
    x=room(x,d,wet)if wet else np.array([x,x])if x.ndim<2 else x
    n=x.shape[1];f=min(n//4,int(.03*SR));x=x.copy();x[:,-f:]*=np.linspace(1,0,f);S[name]=(x/np.abs(x).max()*pk).astype(np.float32)
def sweep(d,f0,f1,q=.5,sh=None):
    """바람 소리: 띠를 f0에서 f1로 옮긴다"""
    n=int(SR*d);x=R.standard_normal(n);X=np.zeros(n);H=2048;w=np.hanning(H)
    for i in range(0,n-H,H//4):p=i/n;f=f0*(f1/f0)**p;F=np.fft.rfft(x[i:i+H]*w);k=np.fft.rfftfreq(H,1/SR)+1;X[i:i+H]+=np.fft.irfft(F*np.exp(-(np.log(k/f)/q)**2))*w
    return X/np.abs(X).max()*(sh or(lambda p:np.sin(np.pi*p)**1.5))(np.arange(n)/n)
FS=None
def inst(prog,notes,d,bank=0):
    global FS
    if not FS:
        import fluidsynth
        f=fluidsynth.Synth(gain=.5,samplerate=float(SR));f.setting('synth.reverb.active',0);f.setting('synth.chorus.active',0);f.setting('synth.dynamic-sample-loading',1);FS=f,f.sfload(SF)
    f,s=FS;ch=9 if bank==128 else 0;f.program_select(ch,s,bank,prog);ev=sorted([(t,1,k,v)for t,l,k,v in notes]+[(t+l,0,k,0)for t,l,k,v in notes],key=lambda e:e[:2]);o=[];c=0
    for t,on,k,v in ev+[(d,0,0,0)]:
        n=min(int(t*SR),int(d*SR))
        if n>c:o.append(f.get_samples(n-c));c=n
        if t<d:f.noteon(ch,k,v)if on else f.noteoff(ch,k)
    f.all_sounds_off(ch);f.get_samples(8192);return np.concatenate(o).reshape(-1,2).T/32768.
# 타자기: 진짜 타자기의 한 타씩. 다섯 가지를 돌려 쓴다. 휴대폰에서도 묵직하게 몸통 소리를 조금 보탠다
for i,(n,a)in enumerate([('typewriter-1',.03),('typewriter-2',.03),('typewriter-3',.05),('typewriter-4',.03),('typewriter-5',.19)]):put(f'type{i}',mix(.19,(0,1,rec(n,a,.17,hit=.09)),(0,.35,ring(.07,[(168+9*i,1,60),(415,.5,85)]))),.8,.03,.12)
# 카메라: 진짜 셔터. shut은 찰-칵, shut1·shut2는 뒤에서 기자들이 누르는 것
put('shut',rec('camera-1',.035,.42),.9,.04,.15);put('shut1',rec('camera-2',.12,.24,hit=.15),.8,.06,.2);put('shut2',rec('camera-3',.1,.2,hit=.15),.8,.06,.2)
# 플래시: 팡, 그리고 충전되는 가는 소리
t=T(.75);put('flash',mix(.75,(0,1,tick(.12,900,6000,45)),(0,.6,ring(.15,[(140,1,28)])),(.06,.07,np.sin(2*np.pi*np.cumsum(2600+2600*(t/.75))/SR)*np.sin(np.pi*np.clip(t/.68,0,1))**.6)),.7,.08,.3)
# 확대·축소: 렌즈 모터 지잉 + 바람
def lens(d,a,b):
    t=T(d);p=t/d;f=a*(b/a)**(p*p*(3-2*p));ph=2*np.pi*np.cumsum(f)/SR;m=sum(np.sin(ph*k)/k**1.3 for k in(1,2,3,5));m*=(.75+.25*np.sin(2*np.pi*46*t))*np.sin(np.pi*np.clip(p,0,1))**.5;return m*.16+sweep(d,a*2.2,b*2.6,.55,lambda p:np.sin(np.pi*p**1.5))*.8
put('zoom',mix(.5,(0,1,lens(.42,260,760)),(.4,.5,tick(.04,1500,5000,160))),.6,.05,.15);put('zoomout',mix(.5,(0,1,lens(.42,640,230)),(.4,.35,tick(.04,1200,4000,160))),.5,.05,.15)
# 휙: 진짜로 휘두른 소리 둘을 겹쳐 0.2초에 가장 세게
put('whip',mix(.55,(.14,1,rec('003-whoosh-fast')),(.16,.7,rec('001-whoosh-fast'))),.65)
# 화살 꽂힘: 나무에 박히는 소리 + 부르르
t=T(.4);put('dart',mix(.42,(0,1,rec('wood_chop-2',hit=.1)),(0,.8,rec('hammer-2',hit=.1)),(.01,.25,np.sin(2*np.pi*185*t)*np.sin(2*np.pi*23*t)*np.exp(-t*11))),.85,.08,.25)
# 쾅: 묵직한 바닥 소리 + 땅이 울리는 녹음. 휴대폰 스피커는 낮은 소리를 못 내므로 가운데 소리를 충분히 섞는다
put('slam',np.tanh(mix(1.4,(0,.9,rec('ground_slam-5',hit=.1)),(0,.8,rec('ground_slam-2',hit=.1)),(0,.7,rec('ground_slam-1',.02,hit=.1)),(0,.55,rec('021-hit-low')),(0,.6,rec('024-hit-cinematic',0,1.4,fo=.5)))*1.9),.92,.12,.6)
# 판사봉: 탕, 탕
gv=lambda a:rec('gavel-1',a,.42,fo=.2,hit=.09);put('gavel',mix(.85,(0,1,gv(.955)),(.19,.85,gv(2.055))),.95,.16,.5)
# 도장: 두꺼운 나무가 종이를 누른다
put('stamp',np.tanh(mix(.6,(0,1,rec('021-hit-low')),(0,.9,rec('wood_chop-4',hit=.1)),(0,.3,rec('slap-1',rate=.8)))*1.4),.85,.05,.2)
# 째깍, 쇠창살, 냄비, 덜컥, 사이렌, 연필
put('tick',rec('clock_tick-4',.015),.6,.04,.12)
put('jail',np.tanh(mix(1.9,(0,1,rec('clang-2')),(0,.8,rec('152-door-close',hit=.1)),(.03,.45,rec('gate-1',.46,.5)),(.16,.35,rec('clang-1',rate=1.3)))*1.5),.9,.1,.6)
put('pot',rec('clang-3',0,1.1,rate=1.75,fo=.4,lo=200),.75,.05,.2);put('latch',rec('151-door-close',.02),.8,.05,.2)
put('siren',rec('siren-1',3.37,1.45,fo=.35),.45);put('pen',rec('165-pencil-write',.4,3.4,lo=500),.5)
# 녹음 악기: 두구두구, 챙, 딩동댕, 땡, 박수
n=int(1.86/.047);rl=[(i*.047+R.normal(0,.003)*(i>0),.06,38,int(26+78*(i/n)**1.5))for i in range(n)];x=inst(48,rl,1.95,128);x[:,int(1.88*SR):]*=np.linspace(1,0,x.shape[1]-int(1.88*SR));put('roll',x,.7)
x=inst(48,[(0,1.5,49,112),(0,1.5,57,96),(0,1,36,120)],2.2,128);x*=np.exp(-np.arange(x.shape[1])/SR*1.4);x[:,:len(S['slam'][0])]+=S['slam']*np.abs(x).max()*.8;put('crash',x,.9)
bell=lambda L,d:inst(9,L,d)+inst(13,L,d)*.8+inst(11,[(t,l,k-12,v)for t,l,k,v in L],d)*.5
put('ding',bell([(0,.3,79,104),(.2,.3,76,104),(.4,1.2,84,116),(.4,1.2,79,96)],1.7),.7);put('bong',bell([(0,1.1,67,120)],1.3)+inst(14,[(0,1,55,90)],1.3)*.25,.75)

# 방청객: 진짜 녹음. 한 사람씩인 웃음과 헉은 높낮이와 때를 달리해 여럿으로 겹친다
def many(d,L):
    y=np.zeros((2,int(SR*d)))
    for at,g,pan,x in L:a=int(at*SR);m=min(len(x),y.shape[1]-a);y[:,a:a+m]+=np.outer([np.cos(pan*np.pi/2),np.sin(pan*np.pi/2)],x[:m]/np.sqrt((x**2).mean())*g)
    return y
def wet(y,g=.2,d=.5):
    n=int(SR*d);z=room(y.mean(0),d,g)-np.pad(y.mean(0),(0,n))[None];z[:,:y.shape[1]]+=y;return z
def ease(x,*P):
    return x*np.interp(np.arange(x.shape[-1])/SR,*zip(*P))
g1,g2,g3,g4=(.06,.4),(.03,.4),(.05,.3),(2.3,.35)
put('gasp',wet(many(.85,[(0,1,.3,rec('gasp-1',*g1)),(.03,.9,.7,rec('gasp-2',*g2)),(.05,.8,.5,rec('gasp-3',*g3)),(.02,.8,.2,rec('gasp-3',*g4)),(.07,.6,.8,rec('gasp-1',*g1,rate=1.18)),(.04,.6,.4,rec('gasp-2',*g2,rate=.86))])),.6)
A=lambda q=1:rec('laugh-1',.08,1.75,rate=q,fo=.4,lo=150);B=lambda q=1:rec('laugh-2',.45,1.25,rate=q,fo=.3,lo=150);C=lambda q=1:rec('083-laugh-track',0,rate=q,fo=.15)
put('haha0',ease(wet(many(1.9,[(0,1,.35,A()),(.05,.7,.7,C(.95)),(.12,.6,.2,A(1.22)),(.2,.5,.8,B()),(.75,.5,.55,C(1.1))])),(0,1),(1.1,1),(2.4,0)),.6)
put('haha1',ease(wet(many(1.8,[(0,1,.6,C()),(.08,.7,.3,B(.92)),(.15,.6,.8,A(1.12)),(.3,.5,.2,C(.85)),(.55,.6,.5,A(.93))])),(0,1),(1,1),(2.3,0)),.6)
put('murmur',ease(wet(many(3,[(0,1,.35,rec('crowd-1',2,3)),(0,.8,.65,rec('crowd-1',8,3))])),(0,0),(.25,1),(2.5,1),(3.2,0)),.38)
put('clap',ease(wet(many(3.3,[(0,1,.3,rec('applause-1',2,3.3)),(0,1,.7,rec('applause-1',9,3.3))])),(0,0),(.2,1),(1.8,.85),(3.3,0)),.85)
put('cricket',ease(rec('crickets-2',0,1.6),(0,1),(1.1,1),(1.6,0)),.4)
if __name__=='__main__':
    out=OUT;root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    G=np.zeros((2,int(SR*.06)),np.float32);head=np.zeros((2,int(SR*.3)),np.float32);head[:,int(SR*.1):int(SR*.1)+40]=.9 # 0.1초의 딱 소리로 해독기마다 다른 밀림을 잰다
    X=[head];t=.3;A={}
    for k,x in S.items():A[k]=[round(t,4),round(x.shape[1]/SR,3)];X+=[x,G];t+=(x.shape[1]+G.shape[1])/SR
    X=np.concatenate(X,1);raw=os.path.join(out,'sfx.f32');X.T.tofile(raw);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i',raw,'-c:a','libmp3lame','-b:a','128k',os.path.join(root,'sfx.mp3')],check=True);os.remove(raw)
    json.dump(A,open(os.path.join(out,'sfx.json'),'w'));print(json.dumps(A,separators=(',',':')).replace('"',''))
    print('초',round(t,1),'KB',os.path.getsize(os.path.join(root,'sfx.mp3'))//1024)
    for k,x in S.items():
        F=np.abs(np.fft.rfft(x.mean(0)))**2;f=np.fft.rfftfreq(x.shape[1],1/SR);print(k.ljust(8),'peak',round(float(np.abs(x).max()),2),'무게중심',int((F*f).sum()/F.sum()),'Hz')
