"""심사 효과음(sfx.mp3)을 만든다. 음악은 없다. 타자기, 카메라, 줌, 판사봉, 도장은 여기서 계산해 만들고,
   북소리·심벌·실로폰·박수는 MuseScore_General 사운드폰트(MIT·CC0) 녹음을 쓴다.
   apt install fluidsynth musescore-general-soundfont-lossless ffmpeg; pip install pyfluidsynth numpy scipy
   python3 tools/sfx.py [작업 폴더]  → sfx.mp3와, party.js의 SFX 표에 넣을 [시작, 길이](초)를 찍는다 """
import sys,json,subprocess,os
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2';R=np.random.default_rng(7);S={}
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
# 타자기: 활자가 종이를 치는 딱, 몸통 울림, 자판이 돌아오는 짧은 소리. 다섯 가지를 돌려 쓴다
for i in range(5):
    q=1+.07*(i-2);put(f'type{i}',mix(.15,(0,1,tick(.05,2200*q,7500,190)),(.0015,.9,tick(.08,500*q,1500*q,75)),(0,.7,ring(.09,[(168*q,1,55),(415*q,.4,80)])),(.066+.004*i,.22,tick(.03,2600,6500,260))),.75,.05,.12)
# 카메라: 찰(거울이 올라감) 칵(셔터가 닫힘), 뒤에 필름 감기는 소리 조금
put('shut',mix(.42,(0,.8,tick(.05,1800,8000,150)),(0,.5,ring(.06,[(320,1,70),(890,.5,95)])),(.016,.4,tick(.03,3000,9000,220)),(.085,1,tick(.06,1300,7000,115)),(.085,.7,ring(.07,[(240,1,60),(640,.5,80)])),(.103,.5,tick(.04,2500,9000,180)),*[(.15+k*.0135,.09,tick(.014,2200,5200,320))for k in range(12)]),.85,.05,.15)
# 플래시: 팡, 그리고 충전되는 가는 소리
t=T(.75);put('flash',mix(.75,(0,1,tick(.12,900,6000,45)),(0,.6,ring(.15,[(140,1,28)])),(.06,.07,np.sin(2*np.pi*np.cumsum(2600+2600*(t/.75))/SR)*np.sin(np.pi*np.clip(t/.68,0,1))**.6)),.7,.08,.3)
# 확대·축소: 렌즈 모터 지잉 + 바람
def lens(d,a,b):
    t=T(d);p=t/d;f=a*(b/a)**(p*p*(3-2*p));ph=2*np.pi*np.cumsum(f)/SR;m=sum(np.sin(ph*k)/k**1.3 for k in(1,2,3,5));m*=(.75+.25*np.sin(2*np.pi*46*t))*np.sin(np.pi*np.clip(p,0,1))**.5;return m*.16+sweep(d,a*2.2,b*2.6,.55,lambda p:np.sin(np.pi*p**1.5))*.8
put('zoom',mix(.5,(0,1,lens(.42,260,760)),(.4,.5,tick(.04,1500,5000,160))),.6,.05,.15);put('zoomout',mix(.5,(0,1,lens(.42,640,230)),(.4,.35,tick(.04,1200,4000,160))),.5,.05,.15)
# 휙, 화살 꽂힘(퍽 + 부르르)
put('whip',sweep(.32,500,3200,.5,lambda p:np.sin(np.pi*p**1.9)**2),.6)
t=T(.4);put('dart',mix(.4,(0,1,tick(.07,700,4200,85)),(0,.9,ring(.12,[(150,1,38),(330,.5,60)])),(.01,.28,np.sin(2*np.pi*185*t)*np.sin(2*np.pi*23*t)*np.exp(-t*11))),.8,.08,.2)
# 쾅. 휴대폰 스피커는 낮은 소리를 못 내므로 가운데 소리(400~2500Hz)를 충분히 섞는다
t=T(.9);bm=np.sin(2*np.pi*(52*t+6*(1-np.exp(-t*22))))*np.exp(-t*6.5);put('slam',np.tanh(mix(.9,(0,.9,bm),(0,1.1,tick(.4,380,2500,13)),(0,.6,ring(.4,[(233,1,13),(371,.8,16),(590,.5,20)])),(0,.6,tick(.06,1500,6000,90)))*2.2),.9,.12,.5)
# 판사봉: 나무 두 번(탕, 탕)
wd=mix(.25,(0,1,ring(.2,[(410,1,34),(985,.7,52),(1720,.4,75),(205,.6,28)])),(0,.8,tick(.03,1200,6000,200)));put('gavel',mix(.6,(0,1,wd),(.175,.8,wd)),.9,.2,.5)
# 도장
put('stamp',mix(.35,(0,1,ring(.2,[(95,1,24),(210,.5,42)])),(0,.6,tick(.08,350,2400,65)),(.09,.13,nz(.1,1500,5000)*np.hanning(int(SR*.1)))),.85,.06,.2)
# 째깍, 쇠창살, 용수철 단
put('tick',mix(.09,(0,1,tick(.03,2400,7000,260)),(0,.5,ring(.05,[(1450,1,110),(2300,.6,140)]))),.5,.05,.12)
put('jail',mix(1.3,*[(a,g,ring(1.2,[(312*q,1,4.5),(511*q,.8,6),(867*q,.7,7),(1391*q,.5,9),(2137*q,.35,13)]))for a,g,q in((0,1,1),(.012,.7,1.09),(.13,.35,.94))],(0,1.3,tick(.1,400,5000,50)),(0,1.5,ring(.3,[(88,1,16)]))),.85,.12,.6)
# 녹음 악기: 두구두구, 챙, 딩동댕, 땡, 박수
n=int(1.86/.047);rl=[(i*.047+R.normal(0,.003)*(i>0),.06,38,int(26+78*(i/n)**1.5))for i in range(n)];x=inst(48,rl,1.95,128);x[:,int(1.88*SR):]*=np.linspace(1,0,x.shape[1]-int(1.88*SR));put('roll',x,.7)
x=inst(48,[(0,1.5,49,112),(0,1.5,57,96),(0,1,36,120)],2.2,128);x*=np.exp(-np.arange(x.shape[1])/SR*1.4);x[:,:len(S['slam'][0])]+=S['slam']*np.abs(x).max()*.8;put('crash',x,.9)
bell=lambda L,d:inst(9,L,d)+inst(13,L,d)*.8+inst(11,[(t,l,k-12,v)for t,l,k,v in L],d)*.5
put('ding',bell([(0,.3,79,104),(.2,.3,76,104),(.4,1.2,84,116),(.4,1.2,79,96)],1.7),.7);put('bong',bell([(0,1.1,67,120)],1.3)+inst(14,[(0,1,55,90)],1.3)*.25,.75)
x=inst(126,[(0,3.2,60,115),(.03,3.2,64,100),(.06,3.2,55,100)],3.3);x*=np.interp(np.arange(x.shape[1])/SR,[0,.25,1.8,3.3],[0,1,.8,0]);put('clap',x,.55)
if __name__=='__main__':
    out=sys.argv[1]if len(sys.argv)>1 else'.';root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    G=np.zeros((2,int(SR*.06)),np.float32);head=np.zeros((2,int(SR*.3)),np.float32);head[:,int(SR*.1):int(SR*.1)+40]=.9 # 0.1초의 딱 소리로 해독기마다 다른 밀림을 잰다
    X=[head];t=.3;A={}
    for k,x in S.items():A[k]=[round(t,4),round(x.shape[1]/SR,3)];X+=[x,G];t+=(x.shape[1]+G.shape[1])/SR
    X=np.concatenate(X,1);raw=os.path.join(out,'sfx.f32');X.T.tofile(raw);subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i',raw,'-c:a','libmp3lame','-b:a','128k',os.path.join(root,'sfx.mp3')],check=True);os.remove(raw)
    json.dump(A,open(os.path.join(out,'sfx.json'),'w'));print(json.dumps(A,separators=(',',':')).replace('"',''))
    print('초',round(t,1),'KB',os.path.getsize(os.path.join(root,'sfx.mp3'))//1024)
    for k,x in S.items():
        F=np.abs(np.fft.rfft(x.mean(0)))**2;f=np.fft.rfftfreq(x.shape[1],1/SR);print(k.ljust(8),'peak',round(float(np.abs(x).max()),2),'무게중심',int((F*f).sum()/F.sum()),'Hz')
