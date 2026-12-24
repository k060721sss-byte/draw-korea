/* 소리: 전부 합성. 낙하·채점 효과음은 게임의 beep·plop 값을 그대로 쓴다 */
async function sound(){const SR=44100,L=CUE.end,o=new OfflineAudioContext(2,Math.round(SR*L),SR),out=o.createGain(),lim=o.createDynamicsCompressor();lim.threshold.value=-9;lim.ratio.value=10;out.connect(lim).connect(o.destination);out.gain.value=1.5;
 let sd=7;const rnd=()=>(sd=sd*16807%2147483647)/2147483647,nb=o.createBuffer(1,SR,SR),nd=nb.getChannelData(0);for(let i=0;i<SR;i++)nd[i]=rnd()*2-1;
 const N=(f,t,d,g,ty='triangle',f2,a=.004)=>{const s=o.createOscillator(),q=o.createGain();s.type=ty;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(g,t+a);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q).connect(out);s.start(t);s.stop(t+d+.02)};
 const H=(t,d,g,f,f2,Q=.8)=>{const s=o.createBufferSource(),b=o.createBiquadFilter(),q=o.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.Q.value=Q;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(g,t);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(q).connect(out);s.start(t,rnd()*.5);s.stop(t+d+.02)};
 /* 펜 긋는 소리: 게임처럼 3200Hz 잡음을 손 속도에 맞춰 키운다 */
 const pen=(a,b,g,f)=>{const s=o.createBufferSource(),p=o.createBiquadFilter(),q=o.createGain();s.buffer=nb;s.loop=true;p.type='bandpass';p.frequency.value=f;p.Q.value=.8;q.gain.value=0;for(let t=a;t<b;t+=1/60)q.gain.setTargetAtTime(g(t),t,.03);q.gain.setTargetAtTime(0,b,.03);s.connect(p).connect(q).connect(out);s.start(a);s.stop(Math.min(L,b+.3))};
 const sp=t=>dist(handAt(t+1/60),handAt(t));pen(0,CUE.up,t=>Math.min(.17,sp(t)*.05)*(.8+.2*Math.sin(t*41)),3200);
 /* 콧노래 같은 태연한 반주 (직접 지은 가락). 완벽에서 딱 끊긴다 */
 const st=60/132/2,nt=n=>261.63*2**(n/12),mel=[7,,4,7,9,,7,4, 2,,4,7,4,,,,7,,9,12,9,,7,4, 2,4,2,,0,,,],bs=[0,0,-7,-5];
 for(let i=0,t=.04;t<CUE.up-.04;i++,t=.04+i*st){const b=nt(bs[(i>>3)%4]-24);if(i%4===0)N(b*2,t,.2,.2,'triangle');if(i%8===6)N(b*3,t,.12,.12,'triangle');if(i%4===2){H(t,.05,.2,2300,1500,2);H(t+.006,.03,.12,4200)}if(i%2)H(t,.025,.03,8500);const m=mel[i%32];if(m!=null&&i<30){const d=mel[(i+1)%32]==null?st*1.8:st*.95;N(nt(m+12),t,d,.075,'sine',null,.02);N(nt(m+24),t,d*.5,.012,'triangle',null,.02)}}
 [0,4,7,12].forEach((m,i)=>N(nt(m+12),CUE.perfect+i*.045,.7,.1,'triangle'));N(nt(24),CUE.perfect+.2,.5,.05,'sine');
 H(CUE.tap,.03,.3,2600);N(320,CUE.tap,.05,.12,'triangle',200);
 /* 낙하: 게임 dropShow의 소리 */
 const G=CUE.grade,OK=dropPlan(res0()).at,plop=(t,big)=>{N(big?200:300,t,.18,.3,'sine',big?66:100);H(t,.34,big?.42:.28,1500,420)};
 FOLK.forEach((_,i)=>{const h=G+HIT(i)/1000,f=FALL/1000;N(i===6?760:1250+i*70,h-f,f,.045,'sine',i===6?260:480);OK[i]?(N(420+i*70,h,.09,.2),N(130,h,.08,.25,'sine',60)):plop(h,i===6)});
 {const h=G+DOKT/1000;N(900,h-.28,.28,.05,'sine',300);plop(h,true)}N(620,G+TALK/1000,.08,.09,'square',760);N(520,G+(DOKT+60)/1000,.1,.07,'square',690);for(let i=0;i<4;i++)N(210-i*22,G+1.62+i*.075,.06,.12,'sine',330-i*30);
 /* 채점: 게임의 쿵, 빨간펜, 숫자, 도장 */
 N(150,CUE.res,.25,.55,'sine',50);pen(CUE.out[0],CUE.out[1],t=>.075+.05*Math.sin(t*23)*Math.sin(t*9),2500);
 for(let i=0;i<3;i++)H(CUE.out[1]+i*.15,.09,.24,2600,1500);
 for(let i=0;i<9;i++){const u=1-(1-i/9)**.45;N(700+i*35,CUE.num[0]+u*(CUE.num[1]-CUE.num[0]),.03,.09,'square')}N(392,CUE.num[1],.4,.16,'triangle');N(311.1,CUE.num[1]+.01,.45,.12,'triangle');
 H(CUE.lab,.14,.2,2700,1700);{const t=CUE.stamp[1]-.02;N(120,t,.32,.95,'sine',42);H(t,.1,.5,800,300);H(t,.03,.25,3000)}H(CUE.rise[0]+.05,.28,.09,700,1800);
 for(let i=0;i<4;i++)i<3?N(480,CUE.ask+i*.13,.07,.13,'sine',430):N(520,CUE.ask+.39,.2,.15,'sine',800);
 const b=await o.startRendering(),n=b.length,v=new Int16Array(n*2);for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0;i<n;i++)v[i*2+c]=Math.max(-1,Math.min(1,d[i]*.9*Math.min(1,(n-i)/800)))*32767}
 let s='';const u=new Uint8Array(v.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
/* 소리에 쓸 생존 여부도 같은 그림을 채점해서 얻는다 */
const res0=()=>judge(HAND,[]);
