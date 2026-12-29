"""심사 음악(ost.mp3)을 만든다. 악보는 여기 숫자로 적혀 있고, 연주는 MuseScore_General 사운드폰트(MIT, 현악은 VSCO2 CC0)로 한다.
   apt install fluidsynth musescore-general-soundfont-lossless ffmpeg; pip install pyfluidsynth numpy scipy
   python3 tools/ost.py [작업 폴더]  → ost.mp3와, party.js의 OST 표에 넣을 [시작, 길이](초)를 찍는다
   party.js의 시간표와 맞물린 곡: open(OT, IM, TI), enter(VQ, VS), pair(VG, VA), reveal(VR~VE), dread(PL) """
import sys,json,subprocess,os,zlib
import numpy as np
from scipy.signal import fftconvolve,butter,sosfilt
SR=44100;SF='/usr/share/sounds/sf2/MuseScore_General_Full.sf2'
# 악기: 뱅크, 번호, 좌우(-1~1), 크기, 울림
I=dict(v1=(20,48,-.45,.9,.3),v2=(25,48,-.2,.8,.3),va=(30,48,.15,.9,.3),vc=(40,48,.35,1,.28),cb=(50,48,.45,1.1,.22),
 v1s=(20,49,-.45,.9,.4),v2s=(25,49,-.2,.8,.4),vas=(30,49,.15,.9,.4),vcs=(40,49,.35,1,.35),cbs=(50,49,.45,1.1,.28),
 vt=(20,44,-.4,.8,.4),vat=(30,44,.15,.8,.4),vct=(40,44,.35,.9,.35),cbt=(50,44,.45,1,.3),
 pz=(20,45,-.35,1.1,.35),pzv=(30,45,.1,1.1,.35),pzc=(40,45,.35,1.2,.3),pzb=(50,45,.4,1.2,.25),
 solo=(0,42,.08,1.3,.5),fid=(8,40,-.1,1.1,.55),vla=(0,41,.05,1.3,.5),
 hn=(0,60,-.3,1,.45),tp=(0,56,.25,.65,.4),tb=(0,57,.35,.85,.38),tu=(0,58,.3,.95,.3),bs=(0,61,.1,.7,.4),fg=(0,70,.15,1,.35),cl=(0,71,-.1,.8,.4),
 ch=(0,52,0,1.1,.6),oo=(0,53,0,1,.6),bell=(0,14,-.35,.7,.6),glo=(0,9,.3,.3,.5),hp=(0,46,-.5,.8,.45),
 ti=(0,47,.1,1.25,.4),dr=(128,48,0,1.15,.4))
BD,SN,CY,CY2=36,38,49,57
def hall():
    r=np.random.default_rng(5);n=int(SR*2.6);t=np.arange(n)/SR;o=[]
    for c in range(2):
        x=r.standard_normal(n);lo=sosfilt(butter(2,2600,'low',fs=SR,output='sos'),x);hi=x-lo
        y=lo*np.exp(-t*3.1)+hi*np.exp(-t*7)*.55;y=sosfilt(butter(2,170,'high',fs=SR,output='sos'),y);y*=np.minimum(1,t/.012);y=np.r_[np.zeros(int(SR*.018)),y]
        for d,g in((.011,.5),(.019,.38),(.031,.3),(.043,.22)):y[int(SR*(d+c*.003))]+=g*9
        o.append(y/np.sqrt((y**2).sum()))
    return np.array(o)
class Cue:
    def __init__(s,len_,lvl,tail=0,cut=0):s.len=len_;s.lvl=lvl;s.p={};s.sub=[];s.env={};s.cut=cut;s.n=0
    def add(s,part,t,d,notes,v=90):
        for k in([notes]if isinstance(notes,int)else notes):s.p.setdefault(part,[]).append((t,d,k,v))
        return s
    def seq(s,part,t,step,notes,v=90,gate=.85):
        for i,k in enumerate(notes):
            if k is not None:s.add(part,t+i*step,step*gate,k,v if not callable(v)else v(i))
    def roll(s,part,t0,t1,k,v0,v1,step=.055):
        n=max(1,int((t1-t0)/step))
        for i in range(n):s.add(part,t0+i*step,step*1.6,k,int(v0+(v1-v0)*i/n))
    def boom(s,t,g=1):s.sub.append((t,g))
    def swell(s,part,pts):s.env[part]=pts
    def tutti(s,t,d,ch,v=115,choir=True,cym=True,brass=True):
        """ch: 근음 미디(D2 부근)와 화음 간격"""
        r,q=ch;up=[r+x for x in q]
        s.boom(t,1);s.add('dr',t,1,BD,min(127,v+8));s.add('ti',t,1,r if r>35 else r+12,v)
        if cym:s.add('dr',t,3,CY,v-8);s.add('dr',t+.005,3,CY2,v-14)
        s.add('cb',t,d,r-12 if r>=36 else r,v);s.add('vc',t,d,[r,r+12],v)
        s.add('va',t,d,[r+12+x for x in q],v-4);s.add('v2',t,d,[r+24+x for x in q[:2]],v-4);s.add('v1',t,d,[r+36,r+24+q[2]],v-2)
        if brass:s.add('tu',t,d,r,v);s.add('tb',t,d,[r+12,r+12+q[2]],v);s.add('hn',t,d,[r+12+x for x in q],v);s.add('tp',t,d,[r+24+x for x in q],v-14)
        if choir:s.add('ch',t,d,[r+12,r+12+q[2],r+24,r+24+q[1],r+24+q[2]],v)
m=(0,3,7);M=(0,4,7);dim=(0,3,6);sus=(0,5,7)
C={}
def cue(name,len_,lvl,**k):C[name]=c=Cue(len_,lvl,**k);return c
def compose():
    # ---- 오프닝: OT에 글자가 찍힌다. 가(1.02), 짜(1.4), 전체(3.16)
    c=cue('open',5.0,-14)
    c.add('cbt',0,4.5,26,80);c.add('vct',.2,2.75,[38,45],70);c.swell('vct',[(0,.25),(1.0,.5),(2.9,1.5),(3,0),(9,0)])
    for t,k in((.22,38),(.4,38),(.56,39)):c.add('pzb',t,.3,k-12,100);c.add('pzc',t,.3,k,95)
    c.tutti(1.02,.28,(38,m),108,choir=False,cym=False);c.tutti(1.4,.42,(39,dim),118,choir=False)
    for i,t in enumerate((1.88,1.99,2.1,2.21,2.39,2.51)):
        for p,o in(('cb',26),('vc',38),('va',50),('v2',62),('v1',74)):c.add(p,t,.1,o+(0,2,3,5,7,8)[i],92+i*5)
        c.add('ti',t,.3,(38,38,38,45,45,45)[i],70+i*7)
    c.roll('dr',2.5,2.94,SN,40,112);c.add('vt',2.5,.42,[81,86],100)
    c.tutti(3.16,1.05,(38,m),124);c.add('bell',3.16,3,[62],115);c.seq('hn',3.45,.2,[53,52,53,50],110,.95)
    c.roll('ti',4.0,4.5,38,30,100);c.add('vat',3.9,.6,[57,62],100)
    # ---- 용의자 입장(0~1.85)과 ‘누가 누구를 의심했나’(2.0~3.7)
    c=cue('enter',3.75,-19);s=.23
    c.seq('pzb',0,s,[26,None,33,None,29,None,33,32],110);c.seq('pzc',0,s,[None,50,None,53,None,50,None,49],100);c.seq('fg',0,s,[38,None,45,None,41,None,45,44],80,.5)
    c.seq('cl',.92,s/2,[62,65,69,68,69,65,62,61],74,.8)
    c.add('cbs',2,1.75,26,95);c.add('vat',2,1.72,[50,57],85);c.add('vt',2.5,1.22,[74,77],80);c.swell('vt',[(2.4,.2),(3.6,1.4)]);c.add('hn',2,1.6,[50],80);c.add('ti',2,1,38,100);c.add('dr',2,1,BD,96);c.add('ti',2.9,.5,38,70);c.roll('ti',3.2,3.7,38,30,90)
    # ---- 한 쌍씩: 2초마다 반음씩 오르고 0.52초에 꽂힌다
    c=cue('pair',12.1,-17)
    for j in range(6):
        t=j*2.0;r=38+j;q=.125
        for i in range(16):
            a=i in(0,4,7,10,12);k=(0,0,3,0,7,0,3,-1)[i%8];v=(104 if a else 76)+j*3
            if i in(3,4):continue
            c.add('vc',t+i*q,q*.7,r+k,v)
            if j>1:c.add('va',t+i*q,q*.7,r+12+k,v-10)
            if j>3:c.add('v2',t+i*q,q*.7,r+24+k,v-14)
        c.add('cbs',t,1.95,r-12,92);c.add('hn',t+.52,1.35,[r+12,r+19],84+j*5);c.add('oo',t+.52,1.4,[r+24,r+31],70+j*8)
        h=t+.52;c.boom(h,.8);c.add('dr',h,1,BD,112);c.add('ti',h,1,r if r<46 else r-12,104);c.add('tb',h,.3,[r,r+7],100+j*4);c.add('tu',h,.35,r-12 if r-12>27 else r,104);c.add('cb',h,.25,r-12,115)
        for b in(1.16,1.78):c.add('dr',t+b,.5,BD,64+j*3)
    # ---- 전체 화살: 북이 잦아지며 부풀다가 1.94초에 뚝
    c=cue('reveal',2.0,-15,cut=1.95)
    for i,t in enumerate((0,.56,1.05,1.42,1.68,1.86)):c.boom(t,.5);c.add('dr',t,.6,BD,92+i*6);c.add('ti',t,.5,(38,38,38,45,45,45)[i],92+i*6);c.add('tb',t,.18,[38,45],88+i*7);c.add('vc',t,.18,[38,50],100+i*4)
    c.add('cbs',0,1.95,25,100);c.add('vt',0,1.95,[69,73,79],92);c.add('vat',0,1.95,[52,57,61],92);c.add('ch',0,1.95,[57,61,64,69],92);c.roll('dr',.9,1.92,SN,24,108)
    for p in('vt','vat','ch'):c.swell(p,[(0,.25),(1.9,1.5)])
    # ---- 결론이 쾅
    c=cue('sting',3.6,-14);c.tutti(0,1.1,(38,m),120);c.add('bell',0,3,62,110);c.add('cbs',1,2.4,26,80);c.add('vct',1,2.4,[38,41],66);c.seq('solo',1.25,.38,[53,52,53,50],84,1)
    # ---- 머그샷
    c=cue('mug',2.2,-18);c.boom(0,.7);c.add('dr',0,1,BD,108);c.add('tu',0,.7,26+12,104);c.add('tb',0,.7,[38,45],96);c.add('cb',0,.7,26,112);c.add('vc',0,.7,[38,39],100);c.add('bell',0,2,50,84);c.add('vt',.1,1.8,[74,75],60)
    # ---- 그림 재생: 심판의 날(중세 성가)을 주제로, 뒷사람일수록 편성이 커진다. 140bpm
    B=60/140;di=[53,52,53,50,52,48,50,50];ro=[38,38,34,31,33,38]
    for L in range(4):
        c=cue(f'draw{L}',8.7,(-22,-20.5,-19,-17)[L]);q=B/4
        for b in range(5):
            t=b*B*4;r=ro[b];ch=(m,m,M,m,M)[b]
            for i in range(16):
                k=r+(12 if r<37 else 0)+(0,12,ch[1],12,ch[2],12,ch[1],12,0,12,ch[1],12,ch[2],12,ch[1]+12,12)[i]-(12 if i%2 and L<2 else 0);a=i in(0,6,12)
                if L==0:
                    if i%2==0:c.add('pzc',t+i*q,q*2,k,98 if a else 76)
                    if i%4==2:c.add('pz',t+i*q,q,62+(0,3,7,6)[i//4],64)
                else:
                    c.add('vc',t+i*q,q*.7,k,100 if a else 72)
                    if L>1:c.add('va',t+i*q,q*.7,k+12,94 if a else 66)
                    if L>2 and i%2==0:c.add('v2',t+i*q,q*.7,k+24,90)
                if i%4==0:c.add('dr',t+i*q,.1,37,58)
            c.add('pzb',t,B,r-12 if r>37 else r,104);c.add('pzb',t+B*1.5,B,r-12 if r>37 else r,84)
            if L:c.add('cb',t,B*.8,r-12 if r>37 else r,104);c.add('cb',t+B*1.5,B*.4,r-12 if r>37 else r,92);c.add('cb',t+B*3,B*.4,r-12 if r>37 else r,92)
            if L>1:
                for h,v in((0,100),(1.5,82),(3,88)):c.add('dr',t+h*B,.6,BD,v);c.add('ti',t+h*B,.5,r+12 if r<36 else r,v-8)
            if L>2:c.boom(t,.45);c.add('ch',t,B*3.9,[r+24,r+24+ch[1],r+24+ch[2]],92);c.add('tu',t,B*3,r if r>32 else r+12,96)
        mel=dict(enumerate(di+[53,53,57,55,53,52,50,49]))
        for i,k in mel.items():
            t=i*B*(1 if i<99 else 0)+(0 if L else B*.0)
            if L==0:c.add('fg',t,B*.6,k,82)
            if L==1:c.add('solo',t,B*.95,k,92);c.add('cl',t,B*.9,k+12,60)
            if L==2:c.add('hn',t,B*.95,k,104);c.add('vas',t,B,k+12,84)
            if L==3:c.add('hn',t,B*.95,[k,k+12],114);c.add('tb',t,B*.95,k,108);c.add('v1s',t,B*1.02,[k+24],108);c.add('tp',t,B*.9,k+12,82)
        if L>1:c.roll('dr',B*15,B*16,SN,30,96)
    # ---- 최후 변론: 낮은 음과 느린 큰북, 홀로 우는 현
    for j,(p,o,mel) in enumerate((('solo',0,[(1.3,.55,69),(1.85,.3,70),(2.15,.7,69),(2.85,.35,65),(3.2,.9,64),(4.1,1.5,62)]),('vla',0,[(1.3,.75,74),(2.05,.3,72),(2.35,.45,70),(2.8,.8,69),(3.6,.4,67),(4.0,1.6,69)]),('fid',12,[(1.3,.4,65),(1.7,.4,69),(2.1,1,74),(3.1,.3,73),(3.4,.4,74),(3.8,1.7,69)]))):
        c=cue(f'plea{j}',5.6,-23);c.add('cbs',0,5.5,26,84);c.add('vcs',0,5.5,[38,45],60);c.add('oo',.6,4.9,[50,57],52)
        for i in range(5):c.add('dr',.05+i*1.15,1,BD,84);c.boom(.05+i*1.15,.3)
        for t,d,k in mel:c.add(p,t,d*1.04,k-12+(o if o else 0),100)
    # ---- 점수 직전: 끝(1.9초)에 맞춰 튼다. 0.3초 정적은 뒤에 온다
    c=cue('swell',1.95,-15,cut=1.9);c.add('ch',0,1.95,[57,62,67,69,74],110);c.add('vt',0,1.95,[74,79,81],105);c.add('vat',0,1.95,[57,62],100);c.add('cbt',0,1.95,33,100);c.add('hn',.3,1.6,[57,62,64],100);c.roll('ti',0,1.88,33+12,30,118);c.roll('dr',.2,1.88,SN,14,110);c.roll('dr',.9,1.88,CY,8,70,.09)
    for p in('ch','vt','vat','cbt','hn'):c.swell(p,[(0,.12),(1,.5),(1.88,1.6)])
    # ---- 속임수: 이긴 줄 알았지
    c=cue('fake',1.15,-15,cut=1.1);c.add('ch',0,1.1,[60,65,69,72],104);c.add('v1s',0,1.1,[77,81],100);c.add('va',0,1.1,[60,65],100);c.seq('tp',0,.155,[60,65,69,72,None,None,None],104);c.add('tp',.62,.5,[72,77],104);c.add('cbs',0,1.1,29,100);c.roll('ti',0,1.08,41,60,110)
    # ---- 판정: 붙음 / 떨어짐
    c=cue('win',4.6,-15);c.tutti(0,.5,(41,M),116);c.seq('tp',.55,.14,[65,65,69],108);c.tutti(.97,.35,(34+0,M),100,cym=False);c.tutti(1.39,1.5,(41,M),118);c.add('glo',1.39,1,[89,93,96],90);c.seq('hp',1.39,.05,[65,69,72,77,81,84,89],90,3)
    c=cue('lose',4.8,-14.5);c.tutti(0,.75,(38,m),122);c.seq('tb',.8,.42,[50,48,46],112,.95);c.seq('hn',.8,.42,[62,60,58],108,.95);c.seq('tu',.8,.42,[38,36,34],108,.95);c.seq('ti',.8,.42,[38,38,38],100);c.seq('vc',.8,.42,[38,36,34],110,.95);c.tutti(2.06,1.3,(33,M),108,cym=False);c.add('bell',2.06,2.5,57,96)
    # ---- 독설이 끝난 뒤: 살금살금
    c=cue('sneak',8.4,-25);s=.232
    c.seq('pzb',0,s,([26,None,33,None,29,None,33,32]*4)[:34],100);c.seq('pzc',0,s,([None,50,None,53,None,50,None,49]*2+[None,50,None,55,None,53,None,52]+[None,50,None,53,None,49,None,50]),86);c.seq('fg',s*8,s,[None,None,57,56,57,None,53,None,50,None,None,None,None,57,58,57,55,53,52,None,50],66,.5)
    # ---- 시상대: 단이 하나씩(0.4초에 쿵)
    for j in range(4):
        c=cue(f'step{j}',2.5,-17+j*.6);r=(38,41,43,45)[j];ch=(m,M,m,M)[j];c.seq('vc',0,.1,[r-5,r-3,r-1,r],96);c.seq('va',0,.1,[r+7,r+9,r+11,r+12],96);h=.4;c.boom(h,.7);c.add('dr',h,1,BD,110);c.add('ti',h,1,r,108);c.add('tb',h,1.2,[r,r+7],92+j*5);c.add('hn',h,1.3,[r+12+x for x in ch],96+j*5);c.add('cb',h,1.2,r-12,110)
        q=.125
        for i in range(12):c.add('vc',h+i*q,q*.7,r+(0 if i%3 else 12),84+j*5);c.add('va',h+i*q,q*.7,r+12+ch[i%3],76+j*6)
    # ---- 1등
    c=cue('glory',7.4,-14.5);b=.42;c.tutti(0,.3,(41,M),112);c.tutti(b,.3,(34,M),108,cym=False);c.tutti(b*2,1.2,(41,M),120)
    for i,(k,d) in enumerate(((72,1.5),(69,.5),(72,1),(74,1),(77,2),(76,1),(74,1),(72,2.4))):
        t=b*(4+sum(x[1]for x in((72,1.5),(69,.5),(72,1),(74,1),(77,2),(76,1),(74,1),(72,2.4))[:i]));c.add('tp',t,d*b*.95,[k,k-12+0],104);c.add('v1s',t,d*b,[k+12,k],110);c.add('hn',t,d*b*.95,k-12,108);c.add('ch',t,d*b,[k,k-5 if k not in(74,) else k-4],104)
    for i,(r,ch) in enumerate(((41,M),(46,M),(43,m),(36,M),(41,M))):
        t=b*(4+i*2+(0 if i<4 else .4));c.add('cbs',t,b*2,r-12 if r>39 else r,108);c.add('tu',t,b*1.8,r,96);c.add('tb',t,b*1.8,[r+12,r+12+ch[1]],92);c.add('vas',t,b*2,[r+12+x for x in ch],96);c.add('ti',t,.6,r if r<46 else 41,108);c.add('dr',t,.8,BD,104)
        for k in range(8):c.add('v2',t+k*b/4,b/5,r+24+ch[k%3],86)
    c.add('dr',b*8,3,CY,104);c.add('dr',b*12.4,3,CY,112);c.seq('hp',b*4,b/4,[53,57,60,65,69,72,77,81]*3,76,3)
    # ---- 꼴찌의 단이 1등만큼 올라간다(끝이 1.47초), 그리고 추락
    c=cue('dread',1.5,-16,cut=1.47);c.seq('vt',0,.147,[[62+i,65+i]for i in range(10)],104,1.1);c.seq('vat',0,.147,[[50+i,57+i]for i in range(10)],104,1.1);c.seq('hn',0,.147,[50+i for i in range(10)],94,1.05);c.roll('ti',0,1.45,38,40,118);c.roll('dr',.2,1.45,SN,16,106);c.add('ch',0,1.47,[62,65],100)
    for p in('vt','vat','ch','hn'):c.swell(p,[(0,.3),(1.45,1.5)])
    c=cue('doom',4.6,-13.5);c.tutti(0,1.6,(38,m),126);c.add('tu',0,1.7,26+12,120);c.add('bell',0,3.5,[50,62],120);c.boom(0,1.2);c.add('dr',.9,2,BD,90);c.add('ti',.9,1,38,84);c.add('dr',1.5,2,BD,76)
    # ---- 장송 행진곡(쇼팽 소나타 2번, 1839). 0.54초에 한 박. 앞 여덟 박은 현과 저음 금관, 뒤 여덟 박은 전부
    c=cue('march',9.6,-16.5);Q=.54
    mel=[(0,1,62),(1,.75,62),(1.75,.25,62),(2,1,62),(3,.75,65),(3.75,.25,64),(4,.75,64),(4.75,.25,62),(5,.75,62),(5.75,.25,61),(6,2,62)]
    for h in range(2):
        for i in range(8):
            t=(h*8+i)*Q;ch=[50,53,57]if i%2==0 else[50,53,58];c.add('cbs',t,Q*.95,38 if i%2==0 else 34,100);c.add('vcs',t,Q*.95,ch[:2],84);c.add('tu',t,Q*.7,38 if i%2==0 else 34,86+h*14);c.add('dr',t,.8,BD,(98 if i%2==0 else 70)+h*12);c.add('ti',t,.5,38,(90 if i%2==0 else 60)+h*14)
            c.add('vas',t,Q*.95,ch,76+h*16)
            if h:c.add('ch',t,Q*.98,[x+12 for x in ch],98);c.boom(t,.4 if i%2==0 else .15)
        for a,d,k in mel:
            t=(h*8+a)*Q;d*=Q
            if h==0:c.add('hn',t,d*.92,k,100);c.add('tb',t,d*.92,k-12,96);c.add('vcs',t,d,k-12,90)
            else:c.add('tp',t,d*.92,k,100);c.add('hn',t,d*.92,[k,k-12],112);c.add('tb',t,d*.92,[k-12],114);c.add('v1s',t,d,[k+12],112);c.add('v2s',t,d,k,104)
    c.roll('dr',Q*7,Q*8,SN,24,92);c.add('dr',Q*8,3,CY,108)
    # ---- 영상 끝: 마침꼴
    c=cue('end',3.4,-14.5);c.tutti(0,.45,(33,M),108,cym=False);c.tutti(.54,.45,(33,M),112,cym=False);c.tutti(1.08,1.4,(38,m),122);c.add('bell',1.08,2.2,62,110)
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
    t=np.arange(int(SR*1.1))/SR;hit=np.sin(2*np.pi*(46*t+5.2*(1-np.exp(-t*16))))*np.exp(-t*4.2)*np.minimum(1,t/.003);peak=np.abs(dry).max()+1e-9
    for a,g in c.sub:i=int(a*SR);n=min(len(hit),N-i);dry[:,i:i+n]+=hit[:n]*g*peak*.34
    H=hall()*1.15;x=dry+np.array([fftconvolve(wet[k],H[k])[:N]for k in range(2)])
    x=sosfilt(butter(2,32,'high',fs=SR,output='sos'),x);air=sosfilt(butter(1,3500,'high',fs=SR,output='sos'),x);x+=air*.35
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
