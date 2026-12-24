/* 게임 화면 위에서 돌아가는 연출: 실제 포인터 입력으로 그리고, 게임의 grade()로 낙하·채점까지 간다. t는 초 */
(()=>{
/* HOOK: 후킹 강화판(11.7초). 위에 고정 제목을 두고, 북쪽 윤곽까지 그려진 데서 시작해 더 빨리 긋는다 */
const HK=!!self.HOOK,T=HK?{up:3.6,tap:4.54,grade:4.7,line:.5,perfect:3.75,res:6.7,ask:10.7,end:11.7}:{up:6.85,tap:7.84,grade:8,line:1,perfect:7,res:10,ask:14,end:15};
const BAND=HK?110:0,MAP=HK?{x:142,y:378,s:46.3}:{x:166,y:350,s:49}; // 그리는 자리(css px, 360×640)
let RND=0;Math.random=()=>RND;
const kf=(t,a,b)=>c01((t-a)/(b-a));
/* 손의 속도: 굽은 데서 느려지고 곧은 데서 빨라진다(2/3 법칙) + 약한 손떨림 */
const HANDPATH=(()=>{const p=resample(HAND.map(q=>[MAP.x+q[0]*MAP.s,MAP.y+q[1]*MAP.s]),900,false),n=p.length,v=[];
 for(let i=0;i<n;i++){const a=p[Math.max(0,i-14)],b=p[i],c=p[Math.min(n-1,i+14)],A=Math.atan2(b[1]-a[1],b[0]-a[0]),B=Math.atan2(c[1]-b[1],c[0]-b[0]);let k=Math.abs(B-A);if(k>Math.PI)k=2*Math.PI-k;v.push((.16+k)**-.36*(1+.13*Math.sin(i*.021+1)+.08*Math.sin(i*.053))*(1+.7*Math.exp(-i/70)))}
 const sm=v.map((_,i)=>{let s=0,m=0;for(let k=-22;k<=22;k++)if(v[i+k]){s+=v[i+k];m++}return s/m});let c=[0];for(let i=1;i<n;i++)c.push(c[i-1]+1/sm[i]);const L=c[n-1];
 return u=>{const g=c01(u)*L;let i=1;while(i<n-1&&c[i]<g)i++;const f=(g-c[i-1])/(c[i]-c[i-1]),e=Math.min(1,(1-u)*12);return[p[i-1][0]+(p[i][0]-p[i-1][0])*f+.22*e*Math.sin(u*150)+.12*e*Math.sin(u*263+1),p[i-1][1]+(p[i][1]-p[i-1][1])*f+.22*e*Math.cos(u*137)+.12*e*Math.sin(u*241)]}})();
const PRE=HK?1.25:.22,handAt=t=>HANDPATH((t+PRE)/(T.up+PRE));
const fire=(k,p)=>cv.dispatchEvent(new PointerEvent(k,{pointerId:1,clientX:p[0],clientY:p[1],button:0,isPrimary:true,bubbles:true}));

/* 채점 지도: 게임 paintMap에 이미 있는 단계 값(mv 옮기기, out 정답선, isl 섬, lab 첨삭, stamp 도장, num 점수)을 차례로 올린다 */
let NOW=-1;const R=T.res,K={out:[R+.25,R+1.4],num:[R+1.4,R+1.9],lab:R+1.95,stamp:[R+2.2,R+2.32],rise:[R+2.34,R+2.7]};
const steps=t=>({mv:eio(kf(t,R,R+.32)),out:eio(kf(t,...K.out)),isl:t<K.out[1]?0:t<K.out[1]+.15?1:t<K.out[1]+.3?2:3,lab:kf(t,K.lab,K.lab+.12),stamp:kf(t,...K.stamp),num:t<K.num[0]?null:res.score*eo(kf(t,...K.num))});
const paint0=paint;paint=function(){if(phase==='done'&&NOW>=0)paintMap(cx,W,H,steps(NOW),false);else paint0()};

/* 낙하: 앱 상단 메뉴에 ‘생존’ 글자가 가리지 않게 화면만 살짝 내리고, 독도에만 이름을 적는다 */
const drop0=dropPaint,LOW=HK?0:38;dropPaint=function(r,p,t,rg){const h=H,k=eo(t/230);cx.fillStyle=C.sea;cx.fillRect(0,0,W,h);H=h-LOW;cx.save();cx.translate(0,LOW*k);drop0(r,p,t,rg);cx.restore();H=h;
 const v=t-DOKT;if(v>0){const b=box(r.g),l=Math.min(-3.1,b.x-.2),X=Math.max(4.6,b.x+b.w+.2,DOK[0]+1.1),u=Math.min(-5.1,b.y-.4),d=Math.max(5.3,b.y+b.h+.2),HH=h-LOW,top=Math.min(118,HH*.17),s=Math.min(W/(X-l),(HH-top-14)/(d-u)),x=DOK[0]*s+W/2-(l+X)/2*s,y=DOK[1]*s+top+(HH-top-14)/2-(u+d)/2*s+LOW+s*.72,q=spring(v/220);
  cx.save();cx.translate(x,y);cx.scale(q,q);cx.font='400 21px "Black Han Sans"';cx.textAlign='center';cx.textBaseline='middle';cx.lineJoin='round';cx.lineWidth=5;cx.strokeStyle=INK;cx.strokeText('독도',0,0);cx.fillStyle='#fff';cx.fillText('독도',0,0);cx.restore()}};
const plan0=dropPlan;
dropPlan=r=>{RND=0;return plan0(r)};

/* 자막 */
const CAPS=[...(HK?[]:[[0,T.line,'한국인 22년차',50]]),[T.line,T.up+(HK?0:.15),HK?'이건\n눈 감고도\n그리지':'이건 눈 감고도 그리지',HK?31:36],[T.perfect,T.grade,'완벽',56],[T.ask,99,'...\u2005?',50]];
const cap=document.createElement('div');cap.style.cssText='position:fixed;left:0;right:0;top:112px;height:0;z-index:9;display:flex;align-items:center;justify-content:center;pointer-events:none;white-space:nowrap;font-family:"Black Han Sans";color:#fff;-webkit-text-stroke:11px #0f2530;paint-order:stroke fill;line-height:1';
document.body.append(cap);
if(HK){const b=document.createElement('div');b.style.cssText=`position:fixed;left:0;right:0;top:0;height:${BAND+8}px;z-index:8;background:linear-gradient(${C.sea} ${BAND-2}px,transparent);pointer-events:none`;for(const[x,y,f,w]of[['한국인 22년차',49,47,11],['한반도 그리기',91,29,8]]){const l=cap.cloneNode();l.style.top=y+'px';l.style.fontSize=f+'px';l.style.webkitTextStrokeWidth=w+'px';l.textContent=x;b.append(l)}document.body.append(b);cap.style.textAlign='center';cap.style.whiteSpace='pre'}
const css=document.createElement('style');css.textContent=(HK?`body{padding-top:${BAND}px}`:'')+'#rank{display:none}#stage.full{height:100vh!important}#next{margin-top:0!important}';document.head.append(css);
const once={},one=(k,f)=>{if(!once[k]){once[k]=1;f()}};
function drive(t){NOW=t;
 if(t<=T.up){if(cur)for(const d of HK?[2,1,0]:[0])fire('pointermove',handAt(t-d/180))}
 else one('up',()=>{fire('pointermove',HANDPATH(1));RND=.99;fire('pointerup',HANDPATH(1));RND=0});
 if(t>=T.tap)one('tap',()=>{$('bar').querySelector('.go').style.transform='scale(.93)'});
 if(t>=T.grade)one('grade',()=>{$('bar').querySelector('.go').style.transform='';$('stage').style.height=innerHeight-BAND+'px';RND=.99;grade();RND=0});
 if(phase==='done'){const st=$('stage'),q=eo(kf(t,...K.rise)),full=innerHeight-BAND,end=HK?342:Math.min(1.18*innerWidth,.68*innerHeight),h=full+(end-full)*q;if(once.h!==h){once.h=h;st.style.height=h+'px';size()}else paint()}
 const c=CAPS.find(c=>t>=c[0]&&t<c[1]);cap.hidden=!c;if(c){const q=c[0]===0||c[0]===T.ask?1:spring((t-c[0])/.28);cap.textContent=c[0]===T.ask?(n=>n>3?c[2]:c[2].slice(0,n))(1+Math.floor((t-T.ask)/.13)):c[2];cap.style.fontSize=c[3]+'px';cap.style.lineHeight=HK?1.16:1;cap.style.transform=`scale(${q})`;const pf=HK&&c[0]!==T.ask;cap.style.top=c[0]===T.ask?BAND+(HK?42:54)+'px':pf?'318px':'114px';cap.style.left=c[0]===T.ask?'34px':pf?'176px':'0';cap.style.justifyContent=c[0]===T.ask?'flex-start':'center'}}

Object.assign(self,{drive,fire,HANDPATH,handAt,PRE,plan0,CUE:{...T,...K}})})();
