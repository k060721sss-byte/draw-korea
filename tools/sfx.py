"""심사 효과음(sfx.mp3)을 만든다. 음악은 없다. 거의 모두 CC0 녹음을 다듬고 겹쳐서 만든다(출처를 적을 의무는 없지만 README에 적어 둔다).
   재료: npm의 game-sound-effects@0.2.6(G)과 media-cut-workbench-sounds-sfx@0.1.0(M)을 풀어 놓은 폴더.
         심벌·실로폰·땡은 예전 sfx.mp3(커밋 3903f18)에 든 MuseScore_General 사운드폰트(MIT·CC0) 녹음을 잘라 쓴다.
         관중 소리(W)는 한 폴더에 받아 둔다. bigsoundbank.com(Joseph SARDIN, CC0)의 /UPLOAD/mp3/{0237,2479,2483,2487}.mp3,
         opengameart.org(CC0)의 /sites/default/files/{oooooooooo,group_giggling}.ogg
   pip install numpy scipy; ffmpeg
   python3 tools/sfx.py <G/package/public/sounds> <M/package/audio> <W>  → sfx.mp3와, party.js의 SFX 표에 넣을 [시작, 길이](초)를 찍는다 """
import sys,json,subprocess,os,glob
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt,resample_poly
SR=44100;ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));G,M,W=sys.argv[1:4];R=np.random.default_rng(7);S={}
T=lambda d:np.arange(int(SR*d))/SR
def dec(src,data=None):return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',src,'-f','f32le','-ac','1','-ar',str(SR),'-'],input=data,capture_output=True,check=True).stdout,np.float32).astype(float)
OLD=dec('pipe:0',subprocess.run(['git','-C',ROOT,'show','3903f18:sfx.mp3'],capture_output=True,check=True).stdout);OLD=OLD[int((np.argmax(np.abs(OLD[:int(.3*SR)])>.25)/SR-.1)*SR):]
OAT=dict(slam=(6.15,1.4),stamp=(8.77,.55),tick=(9.38,.21),jail=(9.65,1.9),roll=(11.61,1.95),crash=(13.62,2.2),ding=(15.88,1.7),bong=(17.64,1.3),clap=(19,3.3),gasp=(26.38,1.25),murmur=(27.69,3.2),cricket=(30.95,1.65),cough=(32.66,1.15),tap=(33.87,.65),verdict=(34.58,1.6),gong=(36.24,3.1),cheer=(39.4,2.6),type0=(.3,.27),shut=(1.95,.57),flash=(2.58,1.05),zoom=(3.69,.65),whip=(5.11,.32),dart=(5.49,.6),gavel=(7.61,1.1))
def old(k):a,l=OAT[k];return OLD[int(a*SR):int((a+l)*SR)].copy()
def flt(x,lo=None,hi=None,n=2):
    if lo:x=sosfilt(butter(n,lo,'high',fs=SR,output='sos'),x)
    if hi:x=sosfilt(butter(n,hi,'low',fs=SR,output='sos'),x)
    return x
def rec(p,a=0,d=None,rate=1,lo=60,hi=None,trim=True,fo=.02):
    """녹음 하나: a초부터 d초. 첫 소리가 0에 오게 앞을 자르고, 빠르기(높낮이)를 바꾸고, 끝을 부드럽게 줄인다"""
    x=dec(glob.glob(os.path.join(W,p[2:]+'.*')if p[:2]=='w/'else os.path.join(M if p[0].isdigit() else G,p+'*'))[0]);x=x[int(a*SR):]
    if trim:x=x[max(0,np.argmax(np.abs(x)>np.abs(x).max()*.1)-int(.002*SR)):]
    if d:x=x[:int(d*rate*SR)]
    if rate!=1:x=np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
    x=flt(x,lo,hi);x/=np.abs(x).max();f=min(len(x)//3,int(fo*SR));x[-f:]*=np.linspace(1,0,f)**1.5;x[:44]*=np.linspace(0,1,44);return x
def mix(d,*L):
    x=np.zeros(int(SR*d))
    for t,g,y in L:i=int(t*SR);n=min(len(y),len(x)-i);x[i:i+n]+=y[:n]*g
    return x
def loud(x):
    """귀에 들리는 크기: 휴대폰 스피커가 내는 300~6000Hz만 남기고, 가장 큰 50ms의 세기"""
    x=flt(x.mean(0)if x.ndim>1 else x,300,6000);n=int(.05*SR);return np.sqrt(np.convolve(x*x,np.ones(n)/n,'same').max())
def verb(d,lo,hi,seed):
    q=np.random.default_rng(seed);t=T(d);h=np.array([flt(q.standard_normal(len(t)),lo,hi)*np.exp(-t*6.9/d)*np.minimum(1,t/.004)for _ in range(2)]);return h/np.sqrt((h**2).sum(1))[:,None]
ROOM=verb(.32,250,7000,1);HALL=verb(1.1,250,5200,2)
def put(name,x,lv,wet=.12,hall=0,tail=None,lo=95):
    """lv: 크기. 글자면 예전 그 소리와 같은 크기로 맞춘다(섞인 균형을 지킨다). 모든 소리가 같은 방에서 난 듯 짧은 울림을 조금씩 넣는다"""
    x=flt(x,lo);n=len(x)+int(SR*(tail if tail is not None else .9 if hall else .22));y=np.zeros((2,n))
    for c in range(2):
        y[c,:len(x)]+=x
        for h,g in((ROOM,wet),(HALL,hall)):
            if g:w=fftconvolve(x,h[c])[:n];y[c,:len(w)]+=w*g*1.6
    f=min(n//4,int(.06*SR));y[:,-f:]*=np.linspace(1,0,f)**2;y*=(loud(old(lv))if isinstance(lv,str)else lv)/loud(y);p=np.abs(y).max()
    if p>.93:y=np.tanh(y/p*1.5*min(1.6,p))/np.tanh(1.5*min(1.6,p))*.93 # 넘치는 꼭대기만 둥글린다
    S[name]=(y*min(1,(loud(old(lv))if isinstance(lv,str)else lv)/loud(y))).astype(np.float32)
I='impact-sounds/impact';O='opengameart/';K='interface-sounds/';C='casino-audio/'
# 타자기 다섯 대. 높은 쇳소리는 덜고 몸통 소리를 받친다
for i in range(5):put(f'type{i}',mix(.2,(0,1,rec(O+f'typewriter-{i+1}',d=.16,hi=5200)),(0,.55,rec(I+f'Wood_light_00{i}',d=.12,lo=150))),'type0',.08,tail=.1)
# 카메라: 0에 찰, 0.063초에 칵
put('shut',mix(.36,(0,1,rec(O+'camera-3',a=.115,hi=7500))),'shut',.1);put('flash',mix(.5,(0,1,rec(O+'pop-3',d=.2,hi=4000)),(0,.5,rec(I+'Glass_light_001',d=.3,hi=6000))),'flash',.2)
# 확대·축소: 바람 소리에 기계가 맞물리는 소리
w=rec(O+'whoosh-3',a=1,d=.5,trim=False)*np.sin(np.pi*T(.5)[:int(.5*SR)][:len(rec(O+'whoosh-3',a=1,d=.5,trim=False))]/.5)**1.3
sw=rec('004-whoosh-fast',lo=150);put('zoom',mix(.5,(0,.8,w),(.02,.9,rec('006-whoosh-slow',d=.42,lo=150)),(.36,.4,rec(K+'switch_003',d=.1))),'zoom',.1);put('zoomout',mix(.5,(0,.9,rec('007-whoosh-slow',d=.45,lo=150,rate=.9)),(.38,.35,rec(K+'switch_004',d=.1))),loud(old('zoom'))*.85,.1)
put('whip',mix(.3,(0,1,sw),(0,.45,rec('009-swish',lo=150))),.24,.08,tail=.12)
put('dart',mix(.35,(0,1,rec(I+'Plank_medium_001')),(0,.8,rec(I+'Wood_light_002')),(.012,.35,rec(O+'spring-1',d=.3,rate=1.7))),.2,.14,lo=150)
# 타격 세 단계: tap < slam < verdict. 북과 나무판이 몸통, 그 위에 휴대폰에서도 들리는 딱 소리
D2=rec(O+'drum-2');D1=rec(O+'drum-1');TP=rec('022-hit-low');PL=rec(I+'Plank_medium_002')
put('tap',mix(.4,(0,1,D1),(0,.9,rec(I+'Wood_medium_001')),(0,.9,PL),(0,.5,rec(I+'Wood_light_001'))),.24,.16,lo=170)
put('slam',mix(.8,(0,1,D2),(0,.7,TP),(0,.9,rec(I+'Plank_medium_000')),(0,.7,rec(I+'Punch_heavy_001')),(.004,.5,rec(O+'ground_slam-3'))),.34,.18,.22,lo=170)
put('verdict',mix(1.5,(0,1,TP),(0,.9,rec(O+'drum-3')),(0,.9,rec(I+'Plank_medium_003')),(0,.8,rec(I+'Punch_heavy_002')),(.003,.7,rec(O+'ground_slam-1',lo=200)),(.006,.45,flt(old('crash'),300,5500)[:int(1.4*SR)]/np.abs(old('crash')).max())),.44,.12,.3,lo=170)
gv=rec('freesound/gavel-1',d=.5);put('gavel',mix(.75,(0,1,gv),(0,.6,rec(I+'Wood_heavy_001')),(.175,.8,rec('freesound/gavel-1',a=.9,d=.5)),(.175,.45,rec(I+'Wood_heavy_002'))),'gavel',.1,.12)
put('stamp',mix(.3,(0,1,rec('030-stamp')),(0,.8,rec(I+'Soft_heavy_001')),(0,.7,rec('rpg-audio/bookPlace1',d=.25)),(.004,.4,rec(I+'Wood_medium_003'))),.24,.12,lo=150)
put('tick',rec(O+'clock_tick-3',d=.14,hi=6500),'tick',.07,tail=.08);put('jail',mix(1.3,(0,1,rec(O+'clang-1')),(0,.7,rec(I+'Metal_heavy_002')),(.09,.5,rec(I+'Metal_medium_001')),(.05,.2,rec(O+'chain-3',hi=7000))),'jail',.1,.3)
put('roll',(lambda x:x*np.linspace(.35,1,len(x))**1.3)(rec(O+'drumroll-1',d=1.9)),'roll',.1,.1,tail=.05)
for k in('crash','ding','bong'):put(k,flt(old(k),None,6500)/np.abs(old(k)).max(),loud(old(k))*(.7 if k=='bong'else 1),0,tail=0)
put('gong',mix(2.4,(0,1,rec('180-gong')),(0,.8,rec(O+'clang-3')),(.01,.5,old('gong')[:int(2.2*SR)]/np.abs(old('gong')).max())),'gong',.06,.3,tail=.5)
# 방청석
ap=rec(O+'applause-1',a=1,d=4.5,trim=False,lo=200);env=lambda x,*p:x*np.interp(np.arange(len(x))/len(x),*p)
put('clap',env(ap[:int(3*SR)],[0,.05,.55,1],[0,1,.8,0]),'clap',.05,tail=.1)
pp=[rec(f'18{i}-party-popper',d=.7,lo=150)for i in(1,2,3)]
# 환호: 여러 무리의 ‘예에~’를 조금씩 어긋나게 겹치고, 휘파람과 손뼉, 폭죽을 얹는다
ye=lambda k,a=0,d=2.5,r=1:rec('w/'+k,a=a,d=d,rate=r,lo=200,fo=.7)
put('cheer',mix(2.6,(0,1,ye('2479',.12)),(.05,.9,ye('2483',.3)),(.09,.6,ye('0237')),(.03,.45,ye('2483',.3,r=1.13)),(.35,.4,ye('2487',.8,2.1)),(0,.35,env(ap[SR:int(3.5*SR)],[0,.04,.6,1],[0,1,.85,0])),(0,.6,pp[0]),(.13,.45,pp[1])),'cheer',.05,.08,tail=.1)
oo=lambda r:rec('w/oooooooooo',d=1.35,rate=r,lo=220,fo=.4);put('ooh',mix(1.5,(0,1,oo(1.1)),(.05,.55,oo(1.38))),'gasp',.04,.05,tail=.3,lo=250)
cr=rec(O+'crowd-1',a=2,d=6,trim=False,lo=180);put('murmur',env(cr[:int(2.9*SR)],[0,.1,.8,1],[0,1,1,0]),'murmur',.08,.1,tail=.2)
g1=lambda r:rec('freesound/gasp-1',rate=r,d=.45,lo=180);g2=lambda r:rec('freesound/gasp-2',rate=r,d=.5,lo=180)
put('gasp',mix(.65,(0,1,g1(1)),(.12,.55,g2(1.12))),'gasp',.04,.06,tail=.25)
put('cricket',mix(1.7,(0,1,rec(O+'crickets-1',a=.6,d=.62,fo=.08)),(.76,.9,rec(O+'crickets-1',a=1.4,d=.62,fo=.08))),'cricket',.05,.12,tail=.2);put('cough',mix(.8,(0,1,rec('freesound/gasp-3',a=2.2,d=.4,lo=150)),(.36,.7,rec('freesound/gasp-3',d=.3,rate=.92,lo=150))),'cough',.1,.14,tail=.3)
ha=rec('083-laugh-track',d=.72,lo=180);put('laugh',mix(.85,(0,1,ha),(.05,.55,rec('083-laugh-track',d=.72,rate=1.17,lo=180)),(.09,.4,rec('083-laugh-track',d=.72,rate=.87,lo=180)),(.02,.4,rec('w/group_giggling',a=.1,d=.8,lo=250,fo=.2))),loud(old('gasp'))*.95,.08,.1,tail=.3)
# ----- 새로 생긴 소리 -----
q=loud(old('tap'))
for i,k in enumerate(('pop-1','pop-2','pop-5','pop-4')):put(f'pop{i}',mix(.16,(0,1,rec(O+k,d=.15,lo=120))),q*.55,.08,tail=.08)
put('up',rec('091-slide-whistle',d=.62,hi=6000),q*.45,.08,.08,tail=.25);put('down',rec('092-slide-whistle',d=.56,hi=6000),q*.5,.08,.08,tail=.25);put('wah',rec('093-slide-whistle',d=1.9,hi=5500,fo=.2),q*.45,.08,.1,tail=.25)
put('tada',mix(1.25,(0,1,rec('freesound/trumpet-2',a=1.72,d=1.25,hi=6500,fo=.3))),q*.75,.06,.2,tail=.4);put('fanfare',rec('freesound/trumpet-2',d=2.9,hi=6500,fo=.3),q*.75,.06,.2,tail=.4)
put('siren',rec(O+'siren-1',d=2.0,hi=4500,fo=.3),q*.5,.05,.12,tail=.2)
pc=rec('166-pencil-write',lo=250,hi=7000);put('pencil',pc[:int(2.4*SR)],q*.32,.04,tail=.05)
put('snip',rec(O+'scissors-1',d=.26,hi=7500),q*.75,.06);put('creak',mix(.6,(0,1,rec('rpg-audio/creak1',lo=200,hi=6000))),q*.6,.1,.1,tail=.3)
put('splash',mix(.6,(0,1,rec(O+'splash-2')),(.01,.6,rec(O+'splash-4'))),q*.55,.08,.06,tail=.25);put('pour',rec(O+'water_flow-1',a=.2,d=1.4,lo=150,hi=6500,trim=False,fo=.3),q*.6,.05,tail=.1);put('rain',env(rec(O+'rain-3',a=.3,d=2.6,lo=200,hi=7000,trim=False),[0,.12,.6,1],[0,1,.8,0]),q*.4,.03,tail=.1)
put('build',mix(.32,(0,1,rec(I+'Plank_medium_004')),(0,.8,rec(O+'hammer-1')),(.07,.5,rec(I+'Metal_light_001'))),q*.85,.1);put('switch',rec(K+'switch_002',d=.12),q*.5,.08,tail=.1)
put('squash',mix(.55,(0,1,rec('028-punch')),(0,.8,rec(O+'squish-1',d=.4)),(.02,.4,rec('rpg-audio/metalPot1',d=.5))),q*1.1,.1,tail=.2);put('pot',mix(.9,(0,1,rec('rpg-audio/metalPot1')),(0,.6,rec(I+'Tin_medium_001'))),q*.8,.12,.15,tail=.4)
put('flap',mix(.3,*[(k*.036,1-.1*k,rec(C+f'card-slide-{k+1}',d=.06,hi=7000))for k in range(6)]),q*.55,.06,tail=.1);put('wind',env(rec(O+'wind-4',d=1.6,trim=False,lo=200),[0,.4,1],[0,1,0]),q*.45,.05,.1,tail=.2)
put('chime',rec(O+'chime-4',hi=7000),q*.55,.06,.2,tail=.4);put('land',mix(.8,(0,1,rec(I+'Bell_heavy_002',lo=200)),(0,.6,rec(O+'ding-1'))),q*.7,.08,.15,tail=.3)
# 초점 맞는 소리 두 번, 음파 탐지: 이 둘은 진짜로도 전자음이라 계산해 만든다
pip=lambda f,d:np.sin(2*np.pi*f*T(d))*np.minimum(1,T(d)/.004)*np.clip((d-T(d))/.02,0,1)
put('focus',mix(.2,(0,.75,pip(1950,.045)),(.085,1,pip(1950,.07)))+0,q*.28,.1);t=T(1.1);pg=(np.sin(2*np.pi*(930*t-18*t*t))+.25*np.sin(2*np.pi*1860*t))*np.exp(-t*4.5)*np.minimum(1,t/.006);put('ping',mix(1.7,(0,1,pg),(.42,.28,pg),(.84,.1,pg)),q*.45,.05,.35,tail=.3)
# 일치율이 차는 소리(1.75초, party.js의 LO와 같은 길이): 같은 간격의 또르르르가 음을 타고 매끄럽게 올라간다. 게이지 곡선 g와 높이를 맞춘다
LO=1.75;g=lambda p:p*p*(3-2*p);bl=rec(I+'Bell_heavy_002',d=.16,lo=250,fo=.1);tk=rec(O+'clock_tick-4',d=.05,hi=6500);L=[]
for i in range(44):
    a=i/44;r=.75*2**(1.25*g(a));y=np.interp(np.arange(0,len(bl)-1,r),np.arange(len(bl)),bl);L+=[(a*LO,.32+.5*a,y),(a*LO,.22+.1*a,tk)]
t=T(LO);p=t/LO;n=flt(R.standard_normal(len(t)),700,4200);air=n/np.abs(n).max()*p**2*.16*np.clip((LO-t)/.03,0,1)
put('fill',mix(LO+.12,*L,(0,1,air)),q*.5,.08,.06,tail=.15)
if __name__=='__main__':
    P=np.zeros((2,int(SR*.06)),np.float32);head=np.zeros((2,int(SR*.3)),np.float32);head[:,int(SR*.1):int(SR*.1)+40]=.9 # 0.1초의 딱 소리로 해독기마다 다른 밀림을 잰다
    X=[head];t=.3;A={}
    for k,x in S.items():A[k]=[round(t,3),round(x.shape[1]/SR,3)];X+=[x,P];t+=(x.shape[1]+P.shape[1])/SR
    X=np.concatenate(X,1);f=os.path.join(ROOT,'sfx.mp3');subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','-','-c:a','libmp3lame','-b:a','160k',f],input=X.T.astype(np.float32).tobytes(),check=True)
    print('AT',json.dumps(A,separators=(',',':')).replace('"',''));print('초',round(t,1),'KB',os.path.getsize(f)//1024)
    for k,x in S.items():m=x.mean(0);F=np.abs(np.fft.rfft(m))**2;f=np.fft.rfftfreq(len(m),1/SR);print(k.ljust(8),'길이',round(len(m)/SR,2),'최고',round(float(np.abs(x).max()),2),'크기',round(float(loud(x)),3),'중심',int(f[np.searchsorted(np.cumsum(F)/F.sum(),.5)]),'Hz')
