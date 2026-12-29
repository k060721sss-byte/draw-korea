"""심사 효과음(sfx.mp3)을 만든다. 음악은 없다. 타자기, 카메라, 줌, 판사봉, 도장, 징, 방청객은 여기서 계산해 만들고,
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
# 방청객. 목소리 하나는 성대 떨림(톱니파)에 숨소리를 섞어 입 모양(포먼트) 거르개에 통과시킨 것이고, 여럿을 조금씩 어긋나게 겹친다
FM={'a':(800,1250,2700),'o':(480,850,2600),'e':(520,1850,2600),'i':(320,2200,2900),'u':(350,800,2400),'eo':(600,1050,2600)}
def res(x,f,q):return bp(x,f*(1-.5/q),f*(1+.5/q))
def voice(d,f0,v0,v1,env,br=.12):
    """f0: 시간(0~1)에 따른 높이. 모음 v0에서 v1로 옮겨 간다"""
    n=int(SR*d);t=np.arange(n)/SR;p=t/d;f=f0(p)*(1+.012*np.sin(2*np.pi*(4.6+R.random()*1.6)*t+R.random()*6)+.02*np.interp(t,np.linspace(0,d,int(d*14)+2),R.standard_normal(int(d*14)+2)));ph=np.cumsum(f)/SR
    x=2*(ph%1)-1+R.standard_normal(n)*br*2;F=lambda v:sum(g*res(x,a*R.uniform(.94,1.07),5)for a,g in zip(FM[v],(1,.55,.25)));return(F(v0)*(1-p)+F(v1)*p)*env(p)
def crowd(d,N,mk):
    y=np.zeros((2,int(SR*d)))
    for i in range(N):
        x,at,g=mk(i);a=int(at*SR);m=min(len(x),y.shape[1]-a)
        if m>0:pan=R.uniform(.25,.75);y[:,a:a+m]+=np.outer([np.cos(pan*np.pi/2),np.sin(pan*np.pi/2)],x[:m]/(np.sqrt((x**2).mean())+1e-9)*g)
    return y
def wet(y,g=.25,d=.6):
    z=room(y.mean(0),d,g)-np.pad(y.mean(0),(0,int(SR*d)))[None];z[:,:y.shape[1]]+=y;return z
pit=lambda i:R.uniform(105,165)if i%2 else R.uniform(190,270)
up=lambda a,b:lambda p:np.clip(p/a,0,1)*np.clip((1-p)/b,0,1)**1.3
# 오~는 높은 데서 시작해 끝까지 올라간다. 입도 점점 벌어진다. 끝이 내려가면 김이 빠진다
def ooh(i):b=pit(i)*1.55;return voice(R.uniform(.9,1.15),lambda p:b*(1+.34*np.clip(p*1.3,0,1)**.8),'o','a',up(.18,.5)),R.uniform(0,.14),R.uniform(.6,1)
def boo(i):b=pit(i)*1.4;return voice(R.uniform(.75,1.0),lambda p:b*(1.12-.42*p**1.4),'e','i',up(.1,.55)),R.uniform(0,.16),R.uniform(.6,1)
def gasp(i):b=pit(i)*1.25;return voice(R.uniform(.32,.45),lambda p:b*(1.1-.25*p),'eo','eo',up(.12,.5),.5),R.uniform(0,.09),R.uniform(.6,1)
def mur(i):
    # 웅성웅성: 뜻 없는 음절을 잇는다
    b=pit(i)*.92;L=[];t=0
    while t<2.5:
        d=R.uniform(.11,.22);v=[*FM];q=b*R.uniform(.9,1.15);L.append((t,R.uniform(.4,1),voice(d,lambda p:q*(1-.08*p),v[R.integers(6)],v[R.integers(6)],up(.2,.4),.25)));t+=d+(R.uniform(.02,.06)if R.random()<.8 else R.uniform(.2,.45))
    return mix(2.6,*L),0,R.uniform(.5,1)
put('ooh',wet(crowd(1.4,12,ooh)),.6);put('boo',wet(crowd(1.3,12,boo)),.6);put('gasp',wet(crowd(.65,9,gasp)),.6)
x=wet(crowd(2.6,14,mur));x*=np.interp(np.arange(x.shape[1])/SR,[0,.25,2.4,3.2],[0,1,1,0]);put('murmur',x,.5)
# 귀뚜라미 두 번, 헛기침
t=T(.42);cr=np.sin(2*np.pi*4150*t+.5*np.sin(2*np.pi*70*t))*np.clip(np.sin(2*np.pi*27*t),0,1)**1.5*np.sin(np.pi*t/.42)**.4;put('cricket',mix(1.35,(0,1,cr),(.7,.85,cr)),.35,.1,.3)
cg=lambda d,f:voice(d,lambda p:f*(1.15-.4*p),'eo','eo',lambda p:np.exp(-p*4)*np.clip(p/.04,0,1),1.1);put('cough',mix(.75,(0,1,cg(.2,125)),(.29,.8,cg(.26,112))),.55,.14,.4)
# ----- 판결 소리. 새 소리는 늘 여기 뒤에 붙인다(앞에 끼우면 난수 순서가 밀려 앞의 소리가 다 바뀐다)
# 타격은 세 단계다: tap(판사의 한 단어) < slam(장면 제목) < verdict(점수 공개와 ‘가짜’). 휴대폰에서도 들리게 800~2500Hz를 넉넉히 넣되, 그 위는 덜어 귀를 찌르지 않게 한다
put('tap',np.tanh(mix(.4,(0,.55,ring(.3,[(118,1,22),(236,.6,26)])),(0,.8,tick(.12,700,2300,34)),(0,.75,ring(.2,[(610,1,30),(1130,.8,38),(1760,.45,52)])))*1.6),.8,.08,.25)
t=T(1.1);bm=np.sin(2*np.pi*(58*t+7*(1-np.exp(-t*20))))*np.exp(-t*6);put('verdict',np.tanh(mix(1.1,(0,.6,bm),(0,1.25,tick(.45,650,2500,11)),(0,.95,ring(.6,[(392,.8,9),(784,1,11),(1175,.8,14),(1660,.5,19)])),(.055,.5,tick(.2,800,2200,20)))*2.1),.92,.14,.5)
# 징: 채가 두툼해서 때리는 순간은 무르고, 0.1초쯤 뒤에 쇳소리가 피어오르며 우우웅 하고 흔들린다. 겹친 두 음의 차이가 맥놀이가 된다
t=T(2.6);jg=np.zeros(len(t))
for i,(f,g,k,at) in enumerate([(147,.8,1.1,.012),(148.7,.6,1.1,.012),(294,.7,1.4,.03),(297.2,.5,1.4,.03),(441,.55,1.7,.05),(613,.6,2.0,.07),(618,.45,2.0,.07),(842,.5,2.4,.09),(1109,.42,2.9,.1),(1391,.3,3.4,.11),(1830,.16,4.2,.12)]):
    w=2*np.pi*np.cumsum(f*(1+.012*np.exp(-t*3)*np.sin(2*np.pi*2.3*t)))/SR;jg+=g*np.sin(w+i*1.7)*np.exp(-t*k)*(1-np.exp(-t/at))
put('gong',mix(2.6,(0,1,jg),(0,.5,tick(.09,250,1300,48))),.75,.1,.5)
# 환호: 와아아! 하고 솟구쳐 높은 데서 머문다. 휘파람 둘과 손뼉을 섞는다
def yay(i):b=R.uniform(210,290)if i%3==0 else R.uniform(340,480);return voice(R.uniform(1.3,1.8),lambda p:b*(.82+.36*np.clip(p*5,0,1)+.05*np.sin(p*9+i)),'o'if i%4==0 else'a','a',up(.06,.45),.2),R.uniform(0,.22),R.uniform(.6,1)
def whis(d,L):
    t=T(d);f=np.interp(t/d,np.linspace(0,1,len(L)),L);return np.sin(2*np.pi*np.cumsum(f)/SR)*np.clip(t/.03,0,1)*np.clip((d-t)/.08,0,1)
y=crowd(2.1,18,yay);y/=np.abs(y).max();y+=mix(2.1,(.3,.13,whis(.5,[1300,2100,2250,1700])),(.95,.1,whis(.55,[1450,2300,2350,1800])),*[(R.uniform(.1,1.7),R.uniform(.1,.22),tick(.05,900,3200,95))for _ in range(46)])
put('cheer',wet(y,.18,.5),.72)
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
