
const REFQ=resample(REF,900),JQ=jj;
const mir=g=>{const xs=g.map(p=>p[0]),m=(Math.min(...xs)+Math.max(...xs))/2;return g.map(p=>[2*m-p[0],p[1]])};
const warp=(cx,cy,r,dx,dy)=>REFQ.map(([x,y])=>{const w=Math.exp(-((x-cx)**2+(y-cy)**2)/(r*r));return[x+dx*w,y+dy*w]});
const Q=[
 [{g:mkS(AP,-.1)},{mir:1,g:mir(REFQ),j:JQ.map(p=>[-p[0]+.1,p[1]])},{g:REFQ,j:JQ,ok:1},{g:mkS(BP,-.1)}],
 [{g:warp(1.35,1.9,1.1,-.75,0),j:JQ,bad:[1.0,1.9,'경상도 깎임']},{g:REFQ,j:JQ,ok:1},{g:warp(-1.9,0,.9,1.0,0),j:JQ,bad:[-1.5,0,'황해도 실종']},{g:warp(1.7,-4.2,1.5,-.5,1.2),j:JQ,bad:[1.6,-3.5,'함경도 잘림']}],
 [0,1,2,3].map(()=>({g:REFQ,j:JQ}))];
const WQ=[[['potato',[.15,-.2]],['bibim',[.1,.3]],['tiger',[-.1,-1.6]],['harubang',[0,.8]]],[['naeng',[-.05,1.5]],['gull',[.1,1.5]],['galbi',[.1,1.5]],['harubang',[.1,1.5]]]];
const POS=[[292,800],[788,800],[292,1330],[788,1330]],QS=46;
/* s 시작, c0 카운트 시작, n 카운트, rv 공개 */
/* PART 0: 한 편짜리(21.2초). 1: 문제편, 마지막 답을 댓글로 받고 끝난다(20.6초). 2: 정답편, 네 그림에서 시작해 독도가 떨어진다(9.3초) */
const PART=window.PART||0,ASKT=15.4,BAM=16.3,CLR=18,QLEN=[21.2,20.6,9.3][PART],qt=u=>PART===2?(u<2?13.75+u*.07:u+11.9):u;
const QR=[{s:0,c0:0,n:2,rv:2},{s:4,c0:4.3,n:3,rv:7.3},PART===1?{s:10,c0:10.4,n:5,rv:ASKT}:{s:10,c0:10.4,n:3,rv:13.4}],SINK=[[2,2.18,2.75,2.36],[8.3,7.3,8.48,8.66]];
const NONE=13.9,DROP=14.45,DHIT=15.1,NA=15.5,DRAW=17,PCT=18,QE=18.7,QEND=21.2;
/* 인스타·숏츠 화면에 가려지지 않는 자리: 위 250, 아래 1600, 오른쪽 버튼(y 1050부터) x 930까지. 장면 전체를 이 안으로 줄여 넣는다 */
const FIT=c=>c.setTransform(.89,0,0,.89,59,161);
function drawEnd(c,u){const S=(k,x,y,f)=>{if(k<=0)return;c.save();c.translate(x,y);c.scale(k,k);f();c.restore()};
 T(c,'한국인이면',540,385,195,HANF,K3.ink);T(c,'그려봐',540,590,195,HANF,K3.ink);
 S(pop((u-.15)/.4),540,785,()=>{c.rotate(-.035);c.fillStyle=K3.red;c.fillRect(-340,-85,680,170);T(c,'너는 몇 %?',0,6,124,HANF,'#fff')});
 S(pop((u-.4)/.4),540,945,()=>T(c,'5bunman.kr/draw-korea',0,0,66,HANF,K3.ink));
 S(pop((u-.8)/.4),510,1065,()=>T(c,'댓글에 몇 %인지 적고 가',0,0,94,PENF,K3.red));
 for(let i=0;i<7;i++){const x=i<4?155+i*225:267+(i-4)*225,y=i>3?1540:1320,b=Math.abs(Math.sin(u*6+i))*26;c.save();c.translate(x,y-b);guy(c,i,.86,{mouth:b>14?1:0},i===JJ);c.restore()}}
function cap(c,s,y,sz,bg,u=1,fg='#fff'){const k=u>=1?1:pop(u);c.save();c.translate(540,y);c.scale(k,k);c.font=`400 ${sz}px ${HANF}`;let w=c.measureText(s).width+64;if(w>1030){sz=Math.floor(sz*1030/w);w=1030}c.fillStyle=bg;c.fillRect(-w/2,-sz*.7,w,sz*1.4);T(c,s,0,4,sz,HANF,fg,{max:w-40});c.restore()}
function tile(c,k,n,t){const q=Q[k][n],R3=k===2,r=QR[k],[x,y]=POS[n],who=R3?null:WQ[k][n],rt=n%2,rv=R3?1e9:SINK[k][n],v=t-rv,ok=q.ok&&v>=0,no=!q.ok&&v>=0;
 const app=k===0?1:pop((t-r.s-n*.06)/.35);if(app<=0)return;
 c.save();c.translate(x,y);let jit=0;if(no&&v<.5)jit=Math.exp(-v*7)*13*Math.sin(t*80);if(R3&&t>=DHIT&&PART!==1)jit=Math.exp(-(t-DHIT)*5)*20*Math.sin(t*70+n);c.translate(jit,0);if(PART===1&&t>=CLR+.3)c.translate(0,-26*Math.max(0,Math.sin((t-CLR-.3)*5.2-n*1.2))**3);const pu=ok&&v<.6?1+.07*Math.exp(-v*6)*Math.cos(v*20):1;c.scale(app*pu,app*pu);
 c.beginPath();rrect(c,-232,-250,464,500,34);c.fillStyle=ok?'#c9f0d2':'#aee2f2';c.fill();c.strokeStyle=ok?'#1f9d55':K3.ink;c.lineWidth=ok?18:8;c.stroke();
 c.save();c.clip();const m=p=>[18+p[0]*QS,-2+p[1]*QS],sk=no?ease((v-.12)/.7):0;
 for(const[p,R]of(R3?[[ULP,8]]:[[ULP,8],[DOK,6]])){const[X,Y]=m(p);c.beginPath();c.arc(q.mir?4-X:X,Y,R,0,7);c.fillStyle=K3.land;c.fill();c.strokeStyle=K3.ink;c.lineWidth=5;c.stroke()}
 c.save();c.translate(0,sk*90);c.globalAlpha=1-sk*.88;for(const g of[q.g,...(q.j?[q.j]:[])]){smooth(c,g.map(m));c.closePath();c.fillStyle=K3.land;c.fill();c.strokeStyle=K3.ink;c.lineWidth=7;c.stroke()}c.restore();
 if(q.bad&&t>=r.rv+n*.09&&(!no||sk<.5)){const u=(t-r.rv-n*.09)/.3,[X,Y]=m(q.bad),a=cl(u);c.strokeStyle=K3.red;c.lineWidth=10;c.lineCap='round';c.beginPath();c.ellipse(X,Y,64,56,-.3,-1.5,-1.5+a*6.6);c.stroke()}
 if(who){const[X,Y]=m(who[1]),kd=who[0],st=kd==='harubang',z=k?.5:.58,fy=Y+20;c.save();
  if(ok){c.translate(X,fy-Math.abs(Math.sin(v*8))*38);c.scale(z,z);food(c,kd,{mouth:1,look:[0,0]})}
  else if(no){/* 땅이 꺼진 뒤 잠깐 떠 있다가 빠진다 */const h=.38,f=v-h,wy=fy+46;if(f<0){c.translate(X,fy-Math.sin(cl(v/h)*3.14)*16);c.scale(z,z);if(st&&k)ring(c,0,-52,86,'b');food(c,kd,{mouth:st?0:1,look:[0,.9],wing:kd==='gull'?Math.sin(t*30):null});if(st&&k)ring(c,0,-52,86,'f')}
   else{const dip=(st?40+f*150:kd==='bibim'||kd==='naeng'?16:64)+Math.sin(t*10+n)*6,rise=f<.22?90*(1-f/.22):0;if(st&&k)ring(c,X,wy,46,'b');c.save();c.beginPath();c.rect(X-150,wy-300,300,302);c.clip();c.translate(X+(st?0:Math.sin(t*13+n)*5),wy+(dip+rise)*z*1.3);c.rotate(st?0:Math.sin(t*11+n)*.17);c.scale(z,z);if(!st||f<1.2)food(c,kd,{mouth:st?0:.5+.5*Math.sin(t*20+n),look:[Math.sin(t*7),0]});c.restore();if(st&&k)ring(c,X,wy,46,'f');c.strokeStyle='#fff';c.lineWidth=5;for(let w=0;w<2;w++){const e=(t*1.5+w*.5)%1;c.globalAlpha=1-e;c.beginPath();c.ellipse(X,wy,46+e*36,11+e*9,0,0,7);c.stroke()}c.globalAlpha=1;splash(c,X,wy,f/.6,.85)}}
  else{c.translate(X,fy);c.scale(z,z);if(st&&k)ring(c,0,-52,86,'b');food(c,kd,{look:[.2,0],blink:(t*1.1+n*.7)%3<.1});if(st&&k)ring(c,0,-52,86,'f')}c.restore()}
 c.restore();
 const bx=-140;c.beginPath();c.arc(bx,-204,38,0,7);c.fillStyle=ok?'#1f9d55':K3.ink;c.fill();T(c,n+1,bx,-200,54,HANF,'#fff');
 const ty=-196,tx=105;if(ok){const s=pop(v/.3);c.save();c.translate(tx,ty);c.scale(s,s);T(c,'정답!',0,0,86,HANF,'#1f9d55',{st:'#fff',lw:20});c.restore()}
 if(no&&v>.38){const s=pop((v-.38)/.25);c.save();c.translate(tx,ty);c.scale(s,s);c.rotate(.08);T(c,'풍덩!',0,0,76,HANF,'#fff',{st:K3.ink,lw:20});c.restore()}
 if(q.bad&&t>=r.rv+.15+n*.09){const s=pop((t-r.rv-.15-n*.09)/.3);c.save();c.translate(0,212);c.scale(s,s);T(c,q.bad[2],0,0,60,HANF,K3.red,{st:'#fff',lw:16});c.restore()}
 c.restore()}
function timer(c,k,t){const r=QR[k],u=t-r.c0;if(u<0||t>=r.rv)return;const n=r.n-Math.floor(u),f=u%1,s=1+.35*Math.exp(-f*9);c.save();c.translate(540,1065);const big=PART===1&&k===2?[1.45,1.25,1.05,.92,.8][n-1]:.8;c.scale(s*big,s*big);c.beginPath();c.arc(0,0,88,0,7);c.fillStyle='#fff';c.fill();c.beginPath();c.moveTo(0,0);c.arc(0,0,78,-1.571,-1.571+6.283*(1-u/r.n));c.closePath();c.fillStyle=K3.red;c.fill();T(c,n,0,8,116,HANF,'#fff',{st:K3.ink,lw:22});c.restore()}
const QC=PART===1?[[0,'진짜 한반도 몇 번?'],[2.75,'정답 3번'],[4,'그럼 이건?'],[7.3,'정답 2번'],[10,'이번엔 몇 번?'],[ASKT-2,'빨리!!'],[ASKT,'정답은…'],[CLR,'정답은 다음 영상에']]:PART===2?[[0,'진짜 한반도 몇 번?'],[13.9,'없음'],[15.5,'독도가 없음']]:[[0,'진짜 한반도 몇 번?'],[2.75,'정답 3번'],[4,'그럼 이건?'],[7.3,'정답 2번'],[10,'이번엔 몇 번?'],[13.4,'정답은…'],[NONE,'없음'],[NA,'독도가 없음']];
/* 문제편 마지막: 가장자리가 점점 붉게 뛰다가, 정답이 나올 순간에 '다음 영상 공개'가 찍힌다 */
function rush(c,t){const u=t-10.4;if(u>0&&t<BAM){const p=cl(u/5),per=t>ASKT?.12:t>ASKT-2?.5:1,a=(.3+.65*p)*(.5+.5*Math.exp(-(u%per)*4));const g=c.createRadialGradient(540,960,640,540,960,1130);g.addColorStop(0,'rgba(255,38,48,0)');g.addColorStop(1,`rgba(255,38,48,${a})`);c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle=g;c.fillRect(0,0,W3,H3);c.restore()}
 if(t>=BAM&&t<CLR+.25){const v=t-BAM,o=1-cl((t-CLR)/.25),q=cl(v/.13),z=2.6-1.6*q;c.save();c.globalAlpha=o;c.fillStyle='rgba(15,37,48,.72)';c.fillRect(-300,-300,W3+600,H3+700);
  if(v<.16){c.fillStyle=`rgba(255,255,255,${.8*(1-v/.16)})`;c.fillRect(-300,-300,W3+600,H3+700)}
  c.globalAlpha=o*q;c.save();c.translate(540,900);c.rotate(-.05);c.scale(z,z);T(c,'정답은',0,-210,190,HANF,'#fff',{st:K3.ink,lw:30});c.fillStyle=K3.red;c.fillRect(-480,-95,960,250);c.strokeStyle='#fff';c.lineWidth=14;c.strokeRect(-480,-95,960,250);T(c,'다음 영상 공개',0,36,190,HANF,'#fff',{max:890});c.restore();
  if(v>.45){c.save();c.translate(300,1500-Math.abs(Math.sin(v*11))*24);c.scale(1.35,1.35);food(c,'potato',{mouth:1,look:[.2,-.6]});c.restore();say(c,'아 왜!!',660,1330,v-.5,-220,70,120)}c.restore()}}
function drawQuiz(c,t){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;sea(c,t);if(t>=QE&&PART!==1){drawEnd(c,t-QE);return}
 FIT(c);if(t>=DRAW&&PART!==1){const u=t-DRAW;land(c,0,u<.85?.01+.99*ease(u/.85)*.98:1);T(c,'한국인이면 그려봐',540,190,132,HANF,K3.ink,{st:'#fff',lw:26});cap(c,'그럼 직접 그려봐',345,104,K3.red,u/.3);const v=t-PCT;if(v>0){const s=pop(v/.3);c.save();c.translate(835,790);c.scale(s,s);T(c,'12%',0,0,190,HANF,K3.red,{st:'#fff',lw:30});c.restore();const w=cl((v-.18)/.1),z=2-w;if(w>0){c.save();c.globalAlpha=w;c.translate(540,1440);c.rotate(-.08);c.scale(z,z);c.fillStyle=K3.paper;c.fillRect(-410,-92,820,184);c.strokeStyle=K3.red;c.lineWidth=16;c.strokeRect(-410,-92,820,184);T(c,'이건 감자입니다',0,6,118,HANF,K3.red);c.restore()}}return}
 const k=t<QR[1].s?0:t<QR[2].s?1:2;let sh=0;const g=t-DHIT;if(g>=0&&PART!==1)sh=Math.exp(-g*7)*26;if(PART===1&&k===2){const u=t-ASKT;if(u<0&&u>-3)sh=(u+3)**2*1.1;else if(u>=0&&t<BAM)sh=11;else if(t>=BAM)sh=Math.exp(-(t-BAM)*7)*34}
 c.save();c.translate(sh*Math.sin(t*95),sh*Math.cos(t*83));
 if(PART===1&&k===2&&t<CLR){/* 1초마다 쿵, 정답 직전에는 천천히 다가간다 */const z=t<ASKT?1+.03*Math.exp(-((t-10.4+9)%(t>ASKT-2?.5:1))*7)*(t>10.4):t<BAM?1+.09*cl((t-ASKT)/(BAM-ASKT)):1;c.translate(540,1065);c.scale(z,z);c.translate(-540,-1065)}
 for(let n=0;n<4;n++)tile(c,k,n,t);timer(c,k,t);
 if(k===0&&t>=3.0)say(c,'저 국밥 됐어요',788,985,t-3.0,15,-85,62);
 if(k===2&&t>=NONE&&PART!==1){const a=cl((t-NONE)/.3)*.5;c.fillStyle=`rgba(15,37,48,${a})`;c.fillRect(-300,535,W3+600,1062)}
 if(t>=DROP&&PART!==1){const x=560,wy=1330,z=2.15;if(t<DHIT){const f=(t-DROP)/(DHIT-DROP);c.save();c.translate(x,wy-1700*(1-f*f));c.rotate(Math.sin(t*16)*.12);c.scale(z,z);dokdo(c,{mouth:1});c.restore()}else{const sq=Math.exp(-g*8)*Math.cos(g*24)*.25;c.save();c.translate(x,wy);c.scale(z*(1+sq),z*(1-sq));dokdo(c,{mouth:t>NA&&t<NA+.7});c.restore();splash(c,x,wy,g/.8,2.4);if(g>.25)label(c,'독도',x-20,wy+62,92)}}
 if(t>=NA&&PART!==1)say(c,'나는?',790,745,t-NA,-130,165,130);
 c.restore();
 if(PART===1&&k===2)rush(c,t);
 T(c,'한국인이면 그려봐',540,165,112,HANF,K3.ink,{st:'#fff',lw:24});
 const q=QC.filter(a=>a[0]<=t).pop();if(!(PART===1&&t>=BAM&&t<CLR))cap(c,q[1],325,q[0]===NONE?150:116,q[0]===2.75||q[0]===7.3?'#1f9d55':k===2&&t>=(PART===2?NONE:13.4)&&PART!==1?K3.ink:K3.red,q[0]===0?1:(t-q[0])/.3);
 const st=k===0?'1단계':k===1?'2단계: 하나 빼고 다 이상함':t<12?'3단계: 마지막':PART===1&&t>=ASKT?(t>=CLR?'정답 댓글에 먼저 써봐':''):PART===1&&t>=12?'다 똑같은데?':t<NONE?(PART===2?'지난 문제 정답 공개':'다 똑같은데?'):'';if(st&&(t<NA||PART===1))cap(c,st,472,56,'#fff',1,K3.ink)}
async function prepQuiz(){await document.fonts.load(`400 60px ${HANF}`,'진짜한반도몇번정답그럼이건이번엔은없음독가단계하나빼고다상함마지막똑같은데직접려봐경상도깎임황해실종함잘림풍덩국밥됐어요저입니다감자…!?:댓글에써봐다음영상서공개지난문제빨리!은먼저아왜')}
async function soundQuiz(){const SR=44100,o=new OfflineAudioContext(2,Math.round(SR*QLEN),SR),out=o.createGain(),lim=o.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=12;out.gain.value=1.5;out.connect(lim).connect(o.destination);
 const nb=o.createBuffer(1,SR,SR),nd=nb.getChannelData(0);for(let i=0;i<SR;i++)nd[i]=Math.random()*2-1;
 /* 편마다 쓸 소리만 골라 제시간으로 옮긴다 */
 let extra=false,mute=false;const at=t=>PART===1?(extra||!mute?Math.max(0,t):-1):PART===2?(extra||t>=NONE-.01?t-11.9:-1):Math.max(0,t);
 const N=(f,t,d,g,ty='triangle',f2)=>{t=at(t);if(t<0)return;const s=o.createOscillator(),q=o.createGain();s.type=ty;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(g,t+.006);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q).connect(out);s.start(t);s.stop(t+d+.02)};
 const H=(t,d,g,f,f2)=>{t=at(t);if(t<0)return;const s=o.createBufferSource(),b=o.createBiquadFilter(),q=o.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.Q.value=.8;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(g,t);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(q).connect(out);s.start(t);s.stop(t+d+.02)};
 const boom=(t,g=.9)=>{N(130,t,.55,g,'sine',34);H(t,.16,.35,700)},plop=t=>{N(260,t,.09,.4,'sine',90);N(180,t+.09,.16,.35,'sine',620);H(t,.42,.5,1500,500);H(t+.05,.3,.28,4200,1800)},
 yell=(t,f,d=.38)=>{N(f*1.5,t,d,.13,'sawtooth',f*.72);N(f*1.52,t,d,.07,'square',f*.74)},thud=(t,i)=>{N(120,t,.12,.55,'sine',55);N(523.3*[1,1.122,1.26,1.335,1.498,1.682,1.888,2][i],t,.22,.2,'triangle')},
 talk=(t,q,f)=>[...q].forEach((z,i)=>{if(z===' ')return;const p=f*(1+((z.charCodeAt(0)*7)%9-4)*.045);N(p,t+i*.075,.07,.17,'square',p*(i%3?.86:1.14))}),womp=t=>[311,294,277,247].forEach((f,i)=>N(f,t+i*.16,i>2?.5:.15,.14,'sawtooth',i>2?f*.82:f*.98));
 const bgm=(a,b,k,g=1)=>{const st=.115,bs=[1,1,.75,.84],me=[4,0,5,4,6,0,4,0,3,0,4,3,5,3,2,0],sc=[1,1.122,1.26,1.498,1.682,2,2.245];for(let t=a,i=0;t<b-.03;t+=st,i++){if(i%4===0)N(150,t,.15,.34*g,'sine',45);if(i%4===2)H(t,.04,.09*g,8000);if(i%8===4)H(t,.09,.13*g,1900);if(i%4===0||i%8===3)N(98*k*bs[(i>>4)%4],t,.18,.18*g);const m=me[i%16];if(m)N(392*k*sc[m],t,.11,.045*g,'square')}};

 const tick=(t,h)=>{N(h?1500:1050,t,.06,.2,'square');N(80,t,.12,.5,'sine',50)},ding=t=>[784,1047,1319].forEach((f,i)=>N(f,t+i*.07,.45,.17)),fall=t=>N(700,t,.36,.1,'sawtooth',260);
 bgm(0,QR[0].rv,1.06,.8);bgm(QR[0].rv,QR[1].s,1.06,.6);bgm(QR[1].s,QR[1].rv,1.19,.8);bgm(QR[1].rv,QR[2].s,1.19,.6);
 if(PART!==1)for(let t=QR[2].s+.4,i=0;t<QR[2].rv-.05;t+=.25,i++)N(i%2?98:110,t,.16,.3,'triangle',70);
 QR.forEach((r,k)=>{for(let i=0;i<r.n;i++)tick(r.c0+i,i===r.n-1);if(k)H(r.s,.18,.25,900,3500)});
 SINK.forEach((a,k)=>a.forEach((t,n)=>{if(Q[k][n].ok)ding(t);else{H(t,.25,.4,260,120);fall(t+.1);plop(t+.38)}}));for(let n of[0,2,3])H(QR[1].rv+n*.09,.12,.22,2600,3400);
 talk(3.1,'저 국밥 됐어요',260);mute=true;womp(NONE);N(1500,DROP,DHIT-DROP,.2,'sine',300);boom(DHIT,1.1);plop(DHIT);talk(NA+.05,'나는?',300);
 for(let t=DRAW;t<DRAW+.8;t+=.07)H(t,.07,.18,2500+((t*370)%900));bgm(DRAW,PCT,1.19,.7);boom(PCT+.28,.9);N(420,PCT+.35,.25,.16,'square',180);bgm(QE,QEND,1.19);H(QE+.15,.12,.25,2400);
 extra=true;if(PART===1){/* 심장 박동과 초침이 1초 → 1/2초 → 1/4초 → 1/8초로 빨라진다 */
  for(let u=0;u<4.98;){const d=u<2?.5:u<3?.25:u<4?.25:.125,p=u/5;N(1100+900*p,10.4+u,.045,.1+.12*p,'square');u+=d}
  for(let u=0;u<4.98;u+=u<3?1:.5){N(95,10.4+u,.16,.7,'sine',42);N(80,10.4+u+.17,.14,.5,'sine',38)}
  for(let u=0;u<5;u+=.1){const p=u/5;H(10.4+u,.13,.03+.2*p*p,800+u*900);N(170*4**p,10.4+u,.16,.02+.1*p*p,'sawtooth')}
  for(let u=0;u<.86;u+=.045){const p=u/.86;H(ASKT+u,.07,.35+.6*p,1900);N(165,ASKT+u,.06,.3+.35*p,'triangle',110);N(440*2**p,ASKT+u,.07,.06+.1*p,'sawtooth')}
  boom(BAM,1.2);N(160,BAM,.5,.3,'sawtooth',60);womp(BAM+.35);yell(BAM+.5,300,.5);bgm(CLR,QLEN,1.12,.85);H(CLR,.18,.25,900,3500)}
 if(PART===2){H(11.95,.18,.25,900,3500);for(let t=12,i=0;t<13.6;t+=.25,i++)N(i%2?98:110,t,.16,.3,'triangle',70)}
 const b=await o.startRendering(),n=b.length,v=new Int16Array(n*2);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)v[i*2+ch]=Math.max(-1,Math.min(1,d[i]*.9))*32767}
 let s='';const u=new Uint8Array(v.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}