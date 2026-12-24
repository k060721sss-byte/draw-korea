/* 못 그리면 빠집니다: 그린 땅 위로 주민들이 떨어진다. 땅·점수·물에 빠지는지는 모두 게임의 judge/inside로 판정 */
const W3=1080,H3=1920,HANF='"Black Han Sans"',PENF='"Nanum Pen Script"',SC=112,OX=418,OY=1050,PX=x=>x*SC+OX,PY=y=>y*SC+OY;
let RS=5;Math.random=()=>(RS=(RS*16807)%2147483647)/2147483647;
const K3={sea:'#8ed3e8',deep:'#5fb7d3',grid:'#74c2da',land:'#fff2bd',ink:'#0f2530',red:'#cd2e3a',paper:'#fffdf6',yel:'#ffd83d'};
const cl=x=>Math.max(0,Math.min(1,x)),ease=x=>1-(1-cl(x))**3,pop=x=>x<=0?0:x>=1?1:1-Math.exp(-6*x)*Math.cos(11*x);
const RP=[[-2.4,-2],[-1.6,-1.6],[-.9,-3],[.3,-3.2],[1.4,-3.9],[2.2,-4.3],[2.1,-3.5],[1.6,-2.7],[.5,-2],[.05,-1.2],[.9,-.1],[1.4,1.3],[1.5,2.4],[.7,3.3],[-.4,3.6],[-1.2,3.6],[-1.1,2.4],[-.9,1.3],[-1,.5],[-2,.2],[-1.9,-.6]],
AP=[[-2.3,-1.4],[-1.7,-2.1],[-.8,-2.5],[.2,-2.6],[1.2,-2.9],[2.3,-2.9],[2.6,-2.2],[1.9,-1.6],[1.1,-1.2],[1.1,-.6],[1.7,.1],[2.4,1],[2.5,2],[1.7,2.8],[.3,3],[-1.1,2.8],[-1.9,2],[-1.7,1.1],[-1.6,.5],[-2.4,.1],[-2.6,-.7]],
BP=[[-1.4,-2.2],[-1.1,-2.7],[-.6,-3.1],[0,-3.6],[.8,-3.9],[1.5,-3.6],[1.6,-3],[1.1,-2.3],[.6,-1.7],[.5,-1],[.9,-.2],[1,.8],[.8,1.9],[.4,3],[-.2,3.9],[-.9,3.9],[-1.1,2.8],[-.9,1.6],[-.7,.7],[-1.2,.2],[-1.5,-.8]];
const mkS=(A,t)=>wob(cr(A.map((a,i)=>[a[0]+(RP[i][0]-a[0])*t,a[1]+(RP[i][1]-a[1])*t]),16),.05,1.2);
const jj=cr([[JEP[0]-.42,JEP[1]+.02],[JEP[0],JEP[1]-.2],[JEP[0]+.42,JEP[1]],[JEP[0],JEP[1]+.2]],10);
const LAND=[judge(mkS(AP,-.1),[]),judge(mkS(BP,-.1),[]),judge(wob(resample(REF,400),.07,1.6),[jj])];
/* 주민: [그림, 사는 곳, 크기] */
const WHO=[['백두산 호랑이',P(128.1,41),'tiger',.82],['평양 냉면',P(125.95,38.95),'naeng',.8],['부산 갈매기',P(129.05,35.4),'gull',.74],['전주 비빔밥',P(127.1,35.5),'bibim',.8],['강원도 감자',P(128.6,37.95),'potato',.76],['수원 왕갈비',P(126.95,37.3),'galbi',.76],['제주 돌하르방',[JEP[0],JEP[1]+.05],'harubang',.76]],JJ=6;

const EYE={tiger:[-126,30,14],naeng:[-52,26,13],potato:[-112,26,15],harubang:[-142,24,17],bibim:[-52,26,13],gull:[-146,22,14],galbi:[-104,24,14]};
/* 특산물 하나: 발밑이 (0,0), 키 약 200. 비빔밥·어묵·왕갈비는 새로 그림 */
function food(c,k,{mouth=0,look=[.2,0],blink=false,wing=null}={}){const E=(x,y,a,b,f,w=6)=>{c.beginPath();c.ellipse(x,y,a,b,0,0,7);if(f){c.fillStyle=f;c.fill()}if(w){c.strokeStyle=K3.ink;c.lineWidth=w;c.stroke()}},D=(d,f,w=6,col=K3.ink)=>{const p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke(p)}};
 c.save();c.lineJoin=c.lineCap='round';const[ey,g,rr]=EYE[k],my={bibim:-24,eomuk:-88,galbi:-68}[k];
 if(k==='bibim'){E(0,-106,90,32,'#4a3328');c.save();c.beginPath();c.ellipse(0,-112,82,40,0,0,7);c.clip();[['#f08a24',-2.9],['#5aa23c',-2.1],['#fff6d8',-1.35],['#c23b2e',-.6],['#8a5a3c',.2],['#7fc04a',1.1],['#f4d9a0',2.1]].forEach(([f,a],i,A)=>{const b=i<A.length-1?A[i+1][1]:A[0][1]+6.283;c.beginPath();c.moveTo(0,-112);c.arc(0,-112,130,a,b);c.closePath();c.fillStyle=f;c.fill();c.lineWidth=4;c.strokeStyle=K3.ink;c.stroke()});c.restore();E(0,-112,82,40,null,5);E(0,-122,32,19,'#fff',5);E(1,-126,14,10,'#ffb400',4);D('M-90-104Q-86-14-38-10V0H38V-10Q86-14 90-104Q0-68-90-104Z','#5b6670')}
 else if(k==='eomuk'){D('M0-10V-214',null,18);D('M0-10V-214',null,8,'#e7c79a');D('M-52-190C-52-206 52-206 54-190C56-172 44-166 40-160C58-154 60-128 42-120C60-114 60-88 42-80C58-72 58-44 44-36C20-26-30-26-46-36C-60-46-58-72-42-80C-60-88-60-114-42-120C-60-128-58-154-40-160C-48-166-54-176-52-190Z','#efc27e');D('M40-160Q4-150-24-158M-42-80Q-6-68 26-76',null,5);D('M-30-186Q0-194 26-188M-26-50Q4-42 28-50',null,6,'#d99a4e')}
 else if(k==='galbi'){D('M-13-140V-196C-34-206-24-232-4-220C6-238 34-226 24-206C22-200 18-198 15-196V-140Z','#fff6e2');D('M-54-10C-78-60-66-150-34-158C-10-164 20-164 40-156C70-140 74-56 50-10Q0 6-54-10Z','#a9552f');D('M-50-132L-26-146M34-146L56-124M-60-38L-34-24M34-22L58-42M-6-32L10-22',null,7,'#6d2f18');for(const[x,y]of[[-34,-54],[40,-62],[4,-142],[-50,-88],[52,-92]])E(x,y,5,3,'#ffe9b8',0)}
 else{critter(c,k,mouth,blink)}
 if(!blink)for(const d of[-1,1]){E(d*g,ey,rr,rr,'#fff',4);E(d*g+look[0]*rr*.42,ey+look[1]*rr*.42,rr*.5,rr*.5,K3.ink,0)}else if(my)for(const d of[-1,1])D(`M${d*g-rr} ${ey}H${d*g+rr}`,null,5);
 if(my)E(0,my+mouth*5,13,3+mouth*13,mouth>.15?'#7c1420':K3.ink,4);
 if(k==='gull'){D('M-40-168L-12-159M40-168L12-159',null,7);if(wing!==null)for(const d of[-1,1]){c.save();c.translate(d*46,-92);c.scale(d,1);c.rotate(-.25-wing*.75);D('M-14-26C40-62 104-58 138-30C122-22 118-12 100-10C92 2 78 6 62 6C44 22 8 26-12 20Z','#9fb0b8');c.restore()}}
 if(k==='harubang'){c.fillStyle='#6c757c';D('M-9-138Q-20-108 0-106Q20-108 9-138','#6c757c',5)}
 c.restore()}
function ring(c,x,y,rx,part){const q0=part==='b'?Math.PI:0,q1=part==='b'?Math.PI*2:Math.PI;c.save();c.translate(x,y);for(const[w,k,ds]of[[42,K3.ink,[]],[28,'#fff',[]],[28,K3.red,[32,30]]]){c.setLineDash(ds);c.lineWidth=w;c.strokeStyle=k;c.beginPath();c.ellipse(0,0,rx,rx*.3,0,part?q0:0,part?q1:7);c.stroke()}c.restore()}
const guy=(c,i,z,o,rg)=>{c.scale(z,z);if(rg)ring(c,0,-52,86,'b');food(c,WHO[i][2],o);if(rg)ring(c,0,-52,86,'f')};
function label(c,s,x,y,sz=46){c.save();c.font=`400 ${sz}px ${HANF}`;const w=c.measureText(s).width+26,h=sz*1.2;c.fillStyle='#fff';c.strokeStyle=K3.ink;c.lineWidth=6;rrect(c,x-w/2,y-h/2,w,h,12);c.fill();c.stroke();T(c,s,x,y+3,sz,HANF,K3.ink);c.restore()}
/* 독도: 태극기 꽂힌 바위섬 두 개 */
function dokdo(c,o={}){c.save();c.lineJoin=c.lineCap='round';c.strokeStyle=K3.ink;c.lineWidth=7;c.beginPath();c.moveTo(-34,-118);c.lineTo(-34,-196);c.stroke();c.save();c.translate(-32,-196);c.fillStyle='#fff';c.fillRect(0,0,70,46);c.lineWidth=5;c.strokeRect(0,0,70,46);c.beginPath();c.arc(35,23,12,0,7);c.fillStyle='#0047a0';c.fill();c.beginPath();c.arc(35,23,12,Math.PI,0);c.fillStyle=K3.red;c.fill();c.restore();
 c.fillStyle='#8b8f86';c.beginPath();c.moveTo(-100,0);c.lineTo(-84,-62);c.lineTo(-58,-86);c.lineTo(-40,-124);c.lineTo(-14,-112);c.lineTo(4,-66);c.lineTo(24,0);c.closePath();c.fill();c.stroke();c.beginPath();c.moveTo(18,0);c.lineTo(34,-58);c.lineTo(58,-88);c.lineTo(82,-54);c.lineTo(104,0);c.closePath();c.fill();c.stroke();
 c.fillStyle='#6fae5c';c.beginPath();c.moveTo(-40,-124);c.lineTo(-14,-112);c.lineTo(-8,-94);c.lineTo(-26,-100);c.lineTo(-44,-90);c.lineTo(-52,-98);c.closePath();c.fill();
 for(const d of[-1,1]){const x=-38+d*18;c.beginPath();c.arc(x,-54,13,0,7);c.fillStyle='#fff';c.fill();c.lineWidth=4;c.stroke();c.beginPath();c.arc(x,-52,6,0,7);c.fillStyle=K3.ink;c.fill();c.lineWidth=7;c.beginPath();c.moveTo(x-d*13,-68);c.lineTo(x+d*13,-78);c.stroke()}
 c.beginPath();if(o.mouth)c.ellipse(-38,-24,11,10,0,0,7),c.fillStyle='#8c1f2a',c.fill();else{c.moveTo(-49,-22);c.quadraticCurveTo(-38,-32,-27,-22)}c.lineWidth=5;c.stroke();c.restore()}
const OK=LAND.map((r,k)=>WHO.map(([n,p])=>inside(r.g,...p)||r.ex.some(e=>inside(e,...p))));
/* 판: s 시작, dr 그리는 시간, d0 첫 낙하, gap 간격, end 끝 */
const R=[{s:0,dr:1,d0:.93,gap:.27,end:6.1},{s:6.1,dr:1.05,d0:7.25,gap:.2,end:10.6},{s:10.6,dr:1.75,d0:12.4,gap:.2,late:.6,end:99}],FALL=.42;
const ALL=14.85,HUSH=16.35,GULL=16.85,GH=17.75,ASK=18.6,CAN=19.7,ENDC=21,TOTAL=23.8;
const hitT=(k,i)=>R[k].d0+i*R[k].gap+FALL+(i===JJ&&R[k].late||0),scoreT=k=>hitT(k,JJ)+(k===2?.24:.3);
const line=(c,p)=>{smooth(c,p.map(q=>[PX(q[0]),PY(q[1])]))};
function T(c,t,x,y,sz,f,col,o={}){c.font=`400 ${sz}px ${f}`;const w=c.measureText(t).width,mx=o.max||1000;if(w>mx)c.font=`400 ${Math.floor(sz*mx/w)}px ${f}`;c.textAlign=o.al||'center';c.textBaseline='middle';if(o.st){c.lineJoin='round';c.lineWidth=o.lw||sz*.2;c.strokeStyle=o.st;c.strokeText(t,x,y)}c.fillStyle=col;c.fillText(t,x,y)}
function sea(c,t){c.fillStyle=K3.sea;c.fillRect(0,0,W3,H3);c.strokeStyle=K3.grid;c.lineWidth=5;c.lineCap='round';for(let r=0,y=90;y<H3;y+=135,r++)for(let i=0;i<5;i++){const a=((r%2?150:20)+i*270+t*60)%1350-80,b=y+Math.sin(t*2+r+i)*5;c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(a+15,b-17,a+30,b);c.quadraticCurveTo(a+45,b+17,a+60,b);c.stroke()}}
function land(c,k,p){const g=LAND[k].g;c.lineJoin=c.lineCap='round';const q=resample(g,400,false);if(p<1){const n=Math.max(2,Math.round(400*p));line(c,q.slice(0,n));c.strokeStyle=K3.ink;c.lineWidth=13;c.stroke();const e=q[n-1];c.save();c.translate(PX(e[0]),PY(e[1]));c.rotate(.62);c.lineWidth=8;c.strokeStyle=K3.ink;c.beginPath();c.moveTo(0,0);c.lineTo(-24,-52);c.lineTo(24,-52);c.closePath();c.fillStyle='#ffe0bd';c.fill();c.stroke();c.fillStyle=K3.yel;c.fillRect(-24,-215,48,163);c.strokeRect(-24,-215,48,163);c.fillStyle='#f28ba0';c.fillRect(-24,-250,48,36);c.strokeRect(-24,-250,48,36);c.restore();return}
 for(const e of[q,...LAND[k].ex]){c.save();c.translate(0,14);line(c,e);c.closePath();c.fillStyle='#5fb7d3';c.fill();c.restore();line(c,e);c.closePath();c.fillStyle=K3.land;c.fill();c.strokeStyle=K3.ink;c.lineWidth=11;c.stroke()}}
/* 물보라 */
function splash(c,x,y,u,z=1){if(u<0||u>1)return;c.save();c.translate(x,y);c.scale(z,z);c.strokeStyle='#fff';for(let k=0;k<3;k++){const v=u*1.5-k*.18;if(v<0||v>1)continue;c.globalAlpha=1-v;c.lineWidth=9*(1-v)+2;c.beginPath();c.ellipse(0,0,40+v*150,13+v*46,0,0,7);c.stroke()}c.globalAlpha=1-u*u;for(let i=0;i<14;i++){const a=(i/13-.5)*2.3,v=330+((i*53)%7)*46,X=Math.sin(a)*v*u*1.05,Y=-Math.cos(a)*v*1.35*u+820*u*u;c.beginPath();c.arc(X,Y,(15-(i%4)*2.6)*(1-u*.5),0,7);c.fillStyle=i%3?'#fff':'#d9f3fb';c.fill();c.strokeStyle=K3.ink;c.lineWidth=0}c.restore()}
/* 주민 하나: u = 바닥에 닿은 뒤 시간. 제주는 두 번째부터 튜브를 끼고 온다 */
function gaze(k,x,y,t){let tx,ty;const h=hitT(k,JJ);if(k===2&&t>=GULL-.35){tx=PX(DOK[0]);const f=cl((t-GULL)/(GH-GULL));ty=PY(DOK[1])-1150*(1-f*f)}else if(t>h-FALL-(R[k].late||0)&&t<h+.9){tx=PX(WHO[JJ][1][0]);const f=cl((t-h+FALL)/FALL);ty=PY(WHO[JJ][1][1])-1150*(1-f*f)}else return[0,0];const a=Math.atan2(ty-y,tx-x);return[Math.cos(a),Math.sin(a)]}
function resident(c,i,k,t){const[nm,p,kd,z0]=WHO[i],z=z0,bird=kd==='gull',fly=bird&&k===1?ease((t-hitT(k,i)-.85)/.45):0,x=PX(p[0]),y=PY(p[1])+18,u=t-hitT(k,i),ok=OK[k][i],air=u<0,rg=i===JJ&&k>0,stone=i===JJ;if(u<-FALL)return;
 const lx=x+(i===2?26:0);
 if(u<0){const f=(u+FALL)/FALL,yy=y-1150*(1-f*f);c.save();c.translate(x,yy);c.rotate(stone?Math.sin(t*9)*.08:Math.sin(t*22+i)*.22);c.scale(.94,1.08);guy(c,i,z,{mouth:stone?0:1,wing:bird?Math.sin(t*30):null},rg);c.restore();return}
 if(ok){const sq=Math.exp(-u*9)*Math.cos(u*24)*.34,j=t>ALL&&k===2&&t<HUSH?Math.abs(Math.sin((t-ALL)*7+i*.9))*52:0,w=k===2&&t>GH;c.save();c.translate(x,y-j);c.scale(1+sq,1-sq);guy(c,i,z,{mouth:j>8?1:w&&t<ASK?.7:0,look:gaze(k,x,y-90,t),blink:(t*1.1+i*.7)%3<.1},rg);c.restore();return}
 if(fly>0){const up=fly*165+Math.sin(t*5)*10*fly;c.save();c.translate(x,y+40*(1-fly)-up);c.rotate(Math.sin(t*5)*.05);guy(c,i,z,{mouth:t-hitT(k,i)<2.3?.5+.5*Math.sin(t*18):0,wing:Math.sin(t*24),look:[.6,0]});c.restore();for(let b=0;b<5;b++){const v=(t*1.6+b*.2)%1;c.globalAlpha=(1-v)*(1-cl((t-hitT(k,i)-1.6)/.6));c.beginPath();c.arc(x-32+b*16,y-up+v*up,6,0,7);c.fillStyle='#fff';c.fill()}c.globalAlpha=1;return}
 const dip=stone?34+Math.max(0,u-.3)*120:(kd==='bibim'?16:54)+Math.sin(t*9+i)*(kd==='bibim'?7:12),rise=u<.25?120*(1-u/.25):0,gone=stone&&u>1.5;
 if(rg)ring(c,x,y-4+Math.sin(t*3)*4,66,'b');
 if(!gone){c.save();c.beginPath();c.rect(x-200,y-420,400,424);c.clip();c.translate(x+(stone?0:Math.sin(t*13+i)*7),y+dip+rise);c.rotate(stone?.05:Math.sin(t*11+i*2)*.16);guy(c,i,z,{mouth:stone?0:.5+.5*Math.sin(t*20+i),wing:bird?Math.sin(t*22):null,look:stone?[0,-.6]:[Math.sin(t*7),0]});c.restore()}
 if(rg)ring(c,x,y-4+Math.sin(t*3)*4,66,'f');
 c.strokeStyle='#fff';c.lineWidth=7;for(let q=0;q<2;q++){const v=(t*1.5+q*.5+i*.3)%1;c.globalAlpha=1-v;c.beginPath();c.ellipse(x,y,62+v*46,14+v*12,0,0,7);c.stroke()}c.globalAlpha=1;
 if(stone&&u>.6)for(let b=0;b<4;b++){const v=(u*1.3+b*.25)%1;c.globalAlpha=1-v;c.beginPath();c.arc(x-27+b*18,y-v*80,11-b,0,7);c.strokeStyle='#fff';c.lineWidth=5;c.stroke();c.globalAlpha=1}
 splash(c,x,y,u/.62,stone?1.7:1.3);
 const gl=stone&&u>.75;if(u<.7||gl&&u<2.1){const v=gl?u-.75:u,s=pop(v/.25);c.save();c.translate(x+(x>480?150:gl?195:-125),y-(gl?70:190)-v*40);c.rotate(x>480?.12:-.1);c.scale(s,s);c.globalAlpha=1-cl((v-(gl?1.1:.45))/.25);T(c,gl?'꼬르륵':'풍덩!',0,0,gl?74:92,HANF,'#fff',{st:K3.ink,lw:22});c.restore()}}
function say(c,s,x,y,u,tx,ty,sz=62){if(u<=0)return;const q=pop(u/.3);c.save();c.translate(x,y);c.scale(q,q);c.font=`400 ${sz}px ${HANF}`;const w=c.measureText(s).width+60,h=sz*1.75;const L=Math.hypot(tx,ty),nx=-ty/L*24,ny=tx/L*24,e=Math.min(1,(w/2-46)/Math.max(1,Math.abs(tx))),bx=tx*e*(Math.abs(ty)<h?.96:.45),by=Math.abs(ty)<h?0:0,bd=()=>{c.beginPath();c.moveTo(bx+nx,by+ny);c.lineTo(tx,ty);c.lineTo(bx-nx,by-ny);c.closePath()};c.lineJoin='round';c.strokeStyle=K3.ink;c.lineWidth=14;rrect(c,-w/2,-h/2,w,h,26);c.stroke();bd();c.stroke();c.fillStyle='#fff';c.fill();rrect(c,-w/2,-h/2,w,h,26);c.fill();T(c,s,0,4,sz,HANF,K3.ink);c.restore()}
const HOLD=hitT(2,JJ)-FALL-R[2].late;
const live=k=>OK[k].filter(Boolean).length,pc=k=>Math.round(LAND[k].score*10)/10;
const CAP=()=>[[0,'한반도 못 그리면 빠집니다'],[R[1].s,'미안. 다시 그릴게'],[scoreT(1)+.1,'아 제주도 깜빡'],[R[2].s,'이번엔 다 살린다'],[HOLD,'제발'],[ALL,'전원 생존!!'],[HUSH,'어?'],[ASK,'독도를 안 그림'],[CAN,'한국인 취소']];
function board(c,k,t){const u=t-scoreT(k);if(u<0)return;const s=pop(u/.35);c.save();c.translate(815,840);c.rotate(.05);c.scale(s,s);T(c,pc(k)+'%',0,0,150,HANF,K3.red,{st:'#fff',lw:26});T(c,`생존 ${live(k)+(k===1?1:0)} / ${WHO.length}`,0,118,70,HANF,'#fff',{st:K3.ink,lw:18});c.restore()}
function drawReel(c,t){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;sea(c,t);
 if(t>=ENDC){const u=t-ENDC,S=(k,x,y,f)=>{if(k<=0)return;c.save();c.translate(x,y);c.scale(k,k);f();c.restore()};
  T(c,'한국인이면',540,470,205,HANF,K3.ink);T(c,'그려봐',540,690,205,HANF,K3.ink);
  S(pop((u-.15)/.4),540,910,()=>{c.rotate(-.035);c.fillStyle=K3.red;c.fillRect(-350,-90,700,180);T(c,'너는 몇 %?',0,6,130,HANF,'#fff')});
  S(pop((u-.4)/.4),540,1085,()=>T(c,'5bunman.kr/draw-korea',0,0,66,HANF,K3.ink));
  S(pop((u-.8)/.4),540,1200,()=>T(c,'댓글에 몇 %인지 적고 가',0,0,104,PENF,K3.red));
  for(let i=0;i<7;i++){const x=i<4?150+i*260:280+(i-4)*260,y=i>3?1690:1455,b=Math.abs(Math.sin(u*6+i))*26;c.save();c.translate(x,y-b);guy(c,i,.92,{mouth:b>14?1:0},i===JJ);c.restore()}return}
 const k=t<R[1].s?0:t<R[2].s?1:2,r=R[k];
 /* 카메라: 빠질 때마다 흔들, 독도에서 줌 */
 let sh=0;WHO.forEach((_,i)=>{const u=t-hitT(k,i);if(u>=0&&u<.4)sh+=Math.exp(-u*11)*(OK[k][i]?6:15)});const g=t-GH;if(g>=0)sh+=Math.exp(-g*8)*24;const cu=t-CAN-.1;if(cu>=0)sh+=Math.exp(-cu*8)*22;
 const zm=t>GH+.35?ease((t-GH-.35)/.5):0,z=1+zm*.95,fx=PX(DOK[0])+130,fy=PY(DOK[1])+40;
 c.save();c.translate(sh*Math.sin(t*95),sh*Math.cos(t*83));c.translate(fx,fy);c.scale(z,z);c.translate(-fx-zm*140,-fy+zm*30);
 const dp=r.dr?cl((t-r.s)/r.dr):1;land(c,k,dp<1?.01+.99*(dp<.5?2*dp*dp:1-2*(1-dp)**2):1);
 const o=[...WHO.keys()].sort((a,b)=>WHO[a][1][1]-WHO[b][1][1]);for(const i of o)if(t>=hitT(k,i))resident(c,i,k,t);
 if(k===2&&t>=GULL){const x=PX(DOK[0]),y=PY(DOK[1])+10,u=t-GH,z2=.8;if(u>=0){const up=u<.55?1:1-ease((u-.55)/.35);c.save();c.beginPath();c.rect(x-250,y-400,500,404);c.clip();c.translate(x,y+(8+up*230+Math.sin(t*3)*5)*z2);c.scale(z2,z2);dokdo(c,{mouth:t>ASK&&t<ASK+.6});c.restore();c.strokeStyle='#fff';c.lineWidth=5;for(let q=0;q<2;q++){const v=(t*.8+q*.5)%1;c.globalAlpha=1-v;c.beginPath();c.ellipse(x,y,92+v*50,17+v*13,0,0,7);c.stroke()}c.globalAlpha=1;splash(c,x,y,u/.75,1.5);if(u>.7)label(c,'독도',x,y+38,50)}}
 c.restore();
 /* 말풍선 */
 if(k===0){const u=t-scoreT(0)-.35;say(c,'살려주세요!!',800,1165,u,-190,125,72);say(c,'저 국밥 됐어요',330,1500,u-1.0,40,-125,68)}
 if(k===2&&t<HUSH&&t>ALL){for(let i=0;i<46;i++){const p=((t-ALL)*.55+i*.137)%1;c.save();c.translate((i*173)%1080+Math.sin(t*4+i)*25,380+p*1400);c.rotate(t*6+i);c.fillStyle=[K3.red,'#0047a0','#fff',K3.yel][i%4];c.fillRect(-13,-8,26,16);c.restore()}}
 if(t<HUSH)board(c,k,t);
 if(t>=ASK)say(c,'나는?',790,730,t-ASK,-105,190,110);
 if(t>=CAN+.1){const q=cl((t-CAN-.1)/.12),zz=2.4-1.4*q;c.save();c.globalAlpha=q;c.translate(540,1475);c.rotate(-.13);c.scale(zz,zz);c.fillStyle=K3.paper;c.fillRect(-430,-135,860,270);c.strokeStyle=K3.red;c.lineWidth=20;c.strokeRect(-430,-135,860,270);T(c,'한국인 취소',0,8,176,HANF,K3.red);c.restore()}
 T(c,'한국인이면 그려봐',540,190,132,HANF,K3.ink,{st:'#fff',lw:26});
 const q=CAP().filter(a=>a[0]<=t&&a[0]<CAN).pop(),kk=q[0]===0?1:pop((t-q[0])/.3);c.save();c.translate(540,338);c.scale(kk,kk);c.font=`400 88px ${HANF}`;const w=c.measureText(q[1]).width+64;c.fillStyle=q[0]===ALL?'#0047a0':q[0]===HUSH?K3.ink:K3.red;c.fillRect(-w/2,-62,w,122);T(c,q[1],0,4,88,HANF,'#fff');c.restore();
 for(let i=0;i<WHO.length;i++)if(t<hitT(k,i))resident(c,i,k,t);
 if(k===2&&t>=GULL&&t<GH){const x=PX(DOK[0]),y=PY(DOK[1])+10,z2=.8;const f=(t-GULL)/(GH-GULL);c.save();c.translate(x,y-1150*(1-f*f));c.rotate(Math.sin(t*20)*.2);c.scale(z2,z2*1.08);dokdo(c,{mouth:1});c.restore()}}
async function prep(){await Promise.all([HANF,PENF].map(f=>document.fonts.load(`400 60px ${f}`,'백두산호랑이평양냉면제발댓글에적고가지부산갈매기살려주세맞다새전주비빔밥강원도감자수원왕갈비제주돌하르방국물이너무짜요저국밥됐어요튜브왜샀지꼬르륵독도?한국인이면그려봐못빠집니다미안시게왜줄지를않아번엔살린전원생존어독도안림취소너는몇?%0123456789./!…풍덩쿵전라도아제주깜빡내땅디갔생선게인데수영못해요나5bunman.kr/draw-korea')))}
async function sound(){const SR=44100,o=new OfflineAudioContext(2,SR*TOTAL,SR),out=o.createGain(),lim=o.createDynamicsCompressor();lim.threshold.value=-8;lim.ratio.value=12;out.gain.value=1.5;out.connect(lim).connect(o.destination);
 const nb=o.createBuffer(1,SR,SR),nd=nb.getChannelData(0);for(let i=0;i<SR;i++)nd[i]=Math.random()*2-1;
 const N=(f,t,d,g,ty='triangle',f2)=>{if(t<0)t=0;const s=o.createOscillator(),q=o.createGain();s.type=ty;s.frequency.setValueAtTime(f,t);if(f2)s.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(.0001,t);q.gain.exponentialRampToValueAtTime(g,t+.006);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(q).connect(out);s.start(t);s.stop(t+d+.02)};
 const H=(t,d,g,f,f2)=>{if(t<0)t=0;const s=o.createBufferSource(),b=o.createBiquadFilter(),q=o.createGain();s.buffer=nb;s.loop=true;b.type='bandpass';b.Q.value=.8;b.frequency.setValueAtTime(f,t);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t+d);q.gain.setValueAtTime(g,t);q.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(b).connect(q).connect(out);s.start(t);s.stop(t+d+.02)};
 const boom=(t,g=.9)=>{N(130,t,.55,g,'sine',34);H(t,.16,.35,700)},plop=t=>{N(260,t,.09,.4,'sine',90);N(180,t+.09,.16,.35,'sine',620);H(t,.42,.5,1500,500);H(t+.05,.3,.28,4200,1800)},
 yell=(t,f,d=.38)=>{N(f*1.5,t,d,.13,'sawtooth',f*.72);N(f*1.52,t,d,.07,'square',f*.74)},thud=(t,i)=>{N(120,t,.12,.55,'sine',55);N(523.3*[1,1.122,1.26,1.335,1.498,1.682,1.888,2][i],t,.22,.2,'triangle')},
 talk=(t,q,f)=>[...q].forEach((z,i)=>{if(z===' ')return;const p=f*(1+((z.charCodeAt(0)*7)%9-4)*.045);N(p,t+i*.075,.07,.17,'square',p*(i%3?.86:1.14))}),womp=t=>[311,294,277,247].forEach((f,i)=>N(f,t+i*.16,i>2?.5:.15,.14,'sawtooth',i>2?f*.82:f*.98));
 const bgm=(a,b,k,g=1)=>{const st=.115,bs=[1,1,.75,.84],me=[4,0,5,4,6,0,4,0,3,0,4,3,5,3,2,0],sc=[1,1.122,1.26,1.498,1.682,2,2.245];for(let t=a,i=0;t<b-.03;t+=st,i++){if(i%4===0)N(150,t,.15,.34*g,'sine',45);if(i%4===2)H(t,.04,.09*g,8000);if(i%8===4)H(t,.09,.13*g,1900);if(i%4===0||i%8===3)N(98*k*bs[(i>>4)%4],t,.18,.18*g);const m=me[i%16];if(m)N(392*k*sc[m],t,.11,.045*g,'square')}};
 const V=[150,260,310,230,180,205,80];
 bgm(0,R[1].s,1);bgm(R[1].s,R[2].s,1.06);bgm(R[2].s,HOLD,1.19);bgm(ALL,HUSH,1.19);
 for(const k of[0,1,2]){if(R[k].dr)for(let t=R[k].s;t<R[k].s+R[k].dr-.05;t+=.085)H(t,.08,.15,2500+((t*370)%900));WHO.forEach((w,i)=>{const h=hitT(k,i);if(h<0)return;if(i!==JJ)yell(h-FALL,V[i]*1.6);else N(900,h-FALL,FALL,.16,'sine',300);if(OK[k][i])thud(h,i);else{plop(h);if(i===JJ)boom(h,.6)}});if(k<2){boom(scoreT(k),.6);womp(scoreT(k)+.05)}}
 talk(scoreT(0)+.45,'살려주세요!!',560);talk(scoreT(0)+1.45,'저 국밥 됐어요',260);for(const[a,f]of[[-.12,1500],[.08,1650]])N(f,scoreT(1)+a,.17,.17,'sawtooth',f*.6);for(let q=0;q<9;q++)H(scoreT(1)-.1+q*.13,.08,.16,900,500);N(420,scoreT(1)+.75,.12,.2,'sine',900);
 [523,659,784,1047,1319].forEach((f,i)=>{N(f,ALL+i*.09,.5,.14);N(f/2,ALL+i*.09,.4,.08,'sawtooth')});
 for(let t=HOLD,q=0;t<hitT(2,JJ)-.05;t+=.055,q++)N(190,t,.05,.1+q*.012,'triangle',120);N(1500,GULL,GH-GULL,.2,'sine',330);plop(GH);boom(GH,.7);talk(ASK+.05,'나는?',540);boom(CAN+.2,1.1);womp(CAN+.3);bgm(ENDC,TOTAL,1.19);H(ENDC+.15,.12,.25,2400);
 const b=await o.startRendering(),n=b.length,v=new Int16Array(n*2);for(let ch=0;ch<2;ch++){const d=b.getChannelData(ch);for(let i=0;i<n;i++)v[i*2+ch]=Math.max(-1,Math.min(1,d[i]*.9))*32767}
 let s='';const u=new Uint8Array(v.buffer);for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)}
