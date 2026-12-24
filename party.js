/* ===== 단체전: 2~6명이 한 방에 모여 30초 동안 그리고, 다 같이 심사를 본다 =====
   index.html에서 단체전을 누르거나 방 주소(#room-코드)로 들어올 때만 불러온다. 채점(judge), 캐릭터(critter), 색과 글꼴은 index.html 것을 그대로 쓴다.
   통신은 Supabase Realtime 방송(broadcast)과 접속 확인(presence)만 쓰고 서버에는 아무것도 저장하지 않는다.
   방장 = 가장 먼저 들어온 접속자. 나가면 다음 사람이 이어받는다. 무료 요금제는 초당 100건이라 던지기·반응은 모아서 보낸다 */
const PARTY=(()=>{
const WS='wss://ggmfpxghefqoidxmfshr.supabase.co/realtime/v1/websocket?vsn=1.0.0&apikey=sb_publishable_gz6UzBNDq4B6FNfLDlUsEg_V0ocdHpn';
const MAX=6,COUNT=3600,DRAW_T=30000,GRACE=4500,AWAY=45000,now=()=>performance.now();
/* 캐릭터: [이름, 목소리(Hz), 방해할 때 던지는 것, 색] */
const CH={tiger:['호랑이',150,'호랑이 털','#f59a35'],gull:['갈매기',520,'새똥','#f4f7f2'],squid:['오징어',380,'먹물','#1c2a33'],bibim:['비빔밥',240,'고추장','#c23b2e'],octo:['낙지',340,'먹물','#1c2a33'],naeng:['냉면',260,'육수','#d8c79a'],
 crab:['꽃게',480,'게거품','#eef3f4'],jjajang:['짜장면',230,'짜장','#3a2017'],seal:['물범',190,'바닷물','#3f93c4'],galbi:['갈비',180,'갈비 양념','#6d2f18'],harubang:['돌하르방',90,'한라봉 즙','#f08a24'],duck:['오리',420,'진흙','#7a5a3a'],
 bear:['불곰',110,'꿀','#e2a21c'],potato:['감자',170,'감자전 반죽','#ead9a8'],goguma:['고구마',170,'고구마 앙금','#a8415e'],mandu:['만두',260,'만두소','#8f9a5a']};
const KIND=Object.keys(CH);
/* 빈자리를 채우는 특산물 봇 */
const BOT=[['daepa','대파',330],['gaji','가지',200],['hotbar','핫바',210],['banana','바나나',360],['tteok','가래떡',240],['galchi','갈치',420],['baguette','바게트',220]];
const SAY=['빨리 시작해','나 지리 1등급임','너 꼴찌 예약','떨린다','지도 보지 마라','ㅋㅋㅋㅋㅋ','벌칙 준비해라','나 이과야','손 풀고 있음','잠깐만 화장실'];
const EMPTY=['여기 앉을 사람?','꼴찌 예약석','지리 1등급 모십니다','빈자리. 냄새 안 남','한 명만 더'];
const OUCH=['악!','왜 나야','아야','누구야','귤이다','시다 셔'];
const BET=['자기 그림을 프사로 하루','커피 사기','아이스크림 돌리기','하루 종일 존댓말','애국가 1절 부르기','다음 모임 때 설거지','그냥 창피하기'];
const RX=['ㅋㅋㅋ','헐','인정','귤'];
const PLEA_T=12000;
/* 봇과 심심한 방장의 혼잣말 */
const MUM={daepa:['파절이는 아니에요','저 국내산이에요','뿌리 만지지 마세요'],gaji:['편식하지 마세요','저 보라색 한반도 그려요','구우면 맛있어요'],hotbar:['휴게소에서 왔어요','손잡이로 그립니다','케첩은 셀프'],banana:['저 원산지 필리핀인데요','한국인 아닌데 괜찮아요?','껍질 조심'],tteok:['떡국 되기 전에 끝내 주세요','늘려 그리기 전문','저 새해에 바빠요'],galchi:['제주에서 올라왔어요','직선만 그릴 줄 알아요','은갈치입니다'],baguette:['봉주르. 아니 안녕하세요','한국 온 지 3일 됐어요','저 딱딱한 사람이에요']};
const SOLO=['아무도 없어요?','혼자 하면 무조건 1등인데','친구 없는 거 아니죠?','링크 보내는 건 공짜예요'];

/* ----- 화면 ----- */
const css=`
#pt{position:fixed;inset:0;z-index:7;display:flex;flex-direction:column;gap:8px;padding:8px 10px calc(10px + env(safe-area-inset-bottom));color:#fff;background:radial-gradient(120% 60% at 50% 0,#2f7fd0,transparent 70%),linear-gradient(#0d4a9c,#072f66);overflow:hidden;user-select:none;-webkit-user-select:none}
#pt{touch-action:manipulation}#pt input{user-select:text;-webkit-user-select:text}#pt button{color:inherit}#pt .sq{width:44px;min-height:44px}
#ptH{display:flex;align-items:center;gap:4px}#ptH div{flex:1;text-align:center}
#ptT{display:block;font:400 clamp(17px,5.6vw,30px)/1.15 "Black Han Sans","Gothic A1",sans-serif;word-break:keep-all;text-wrap:balance}
#ptU{display:block;font-weight:700;font-size:14px;word-break:keep-all;line-height:1.35;color:#bfe0ff;min-height:19px}
#ptB{display:flex;gap:8px}#ptB button{flex:1;min-height:44px;padding:4px 10px;background:#ffffff1f;border-radius:8px;font-size:15px;line-height:1.2;text-align:left;display:flex;align-items:center;gap:8px;justify-content:center}
#ptB button[disabled]{cursor:default}#ptB button{font-size:clamp(13px,3.7vw,15px)}#ptB small{font:800 12px/1 "Gothic A1",sans-serif;background:#cd2e3a;padding:4px 6px;border-radius:4px;white-space:nowrap}#ptB #ptM{flex:none}#ptB svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round;flex:none;opacity:.8}#ptB [disabled] svg{display:none}
#ptG{flex:1;min-height:0;display:grid;grid-template:repeat(3,minmax(0,1fr))/repeat(2,minmax(0,1fr));gap:8px;width:100%;max-width:900px;margin:0 auto}
@media(min-aspect-ratio:1/1){#ptG{grid-template:repeat(2,minmax(0,1fr))/repeat(3,minmax(0,1fr))}}
#pt .st{position:relative;display:block;width:100%;height:100%;min-height:0;padding:0;border-radius:10px;overflow:hidden;box-shadow:inset 0 0 0 3px #ffffff8c;font-size:15px;background:linear-gradient(118deg,#ffffff38 0 24%,transparent 24.3%),linear-gradient(62deg,#ffffff24 0 34%,transparent 34.3%),linear-gradient(208deg,#0047a03d 0 30%,transparent 30.3%),linear-gradient(163deg,transparent 58%,#ffffff2b 58.3%),linear-gradient(#8fd6f5,#3d92d8)}
#pt .st:active{transform:none}#pt .st canvas{position:absolute;inset:0;width:100%;height:100%}
#pt .st.me{box-shadow:inset 0 0 0 4px #ffd83d}#pt .st.no{background:#ffffff12;box-shadow:inset 0 0 0 2px #ffffff40;color:#cfe6ff}
#pt .st b{position:absolute;left:6px;right:6px;top:7px;font:400 clamp(16px,4.8vw,22px)/1.15 "Black Han Sans","Gothic A1",sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff;text-shadow:0 0 3px #0f2530,0 0 3px #0f2530,0 2px 0 #0f2530;z-index:1}
#pt .st.no b{position:static;display:block;white-space:normal;text-shadow:none;font-size:clamp(15px,4.4vw,20px);padding:0 10px;word-break:keep-all}#pt .st.no i{display:block;font:400 34px/1 "Black Han Sans",sans-serif;margin-bottom:4px;opacity:.8}
#pt .rb{position:absolute;right:-6px;bottom:30px;background:#0047a0;color:#fff;font:400 17px/1 "Black Han Sans",sans-serif;padding:6px 14px 6px 12px;transform:rotate(-4deg);box-shadow:0 0 0 2px #fff;z-index:2}
#pt .rd{position:absolute;right:6px;bottom:32px;color:#0f2530;background:#7ee081;font:400 16px/1 "Black Han Sans",sans-serif;padding:6px 9px;border-radius:5px;box-shadow:0 0 0 2px #0f2530;transform:rotate(-4deg);z-index:2;animation:ptPop .3s cubic-bezier(.3,1.8,.5,1)}
#pt .hs{position:absolute;left:7px;top:34px;display:grid;gap:3px;justify-items:start;font:800 12px/1 "Gothic A1",sans-serif;z-index:1}#pt .hs i{font-style:normal;padding:4px 6px;border-radius:4px;background:#0f2530b8}#pt .hs .w{background:#ffd83d;color:#0f2530}#pt .hs .l{background:#cd2e3a}
#pt .sy{position:absolute;left:0;right:0;bottom:0;min-height:26px;display:flex;align-items:center;gap:6px;background:#ffb01f;color:#0f2530;font-weight:800;font-size:14px;line-height:1.2;padding:4px 8px;text-align:left;z-index:3;animation:ptUp .16s}#pt .sy svg{width:15px;height:15px;fill:#fff;stroke:#0f2530;stroke-width:1.6;flex:none}
#pt .st.off canvas{opacity:.45}#pt .st.off::after{content:'카톡 보러 감';position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-5deg);background:#0f2530d9;padding:7px 10px;border-radius:5px;font-weight:800;font-size:14px;white-space:nowrap;z-index:2}
#ptC{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 -10px;padding:0 10px;flex:none}#ptC::-webkit-scrollbar{display:none}#ptC button{flex:none;min-height:40px;padding:0 13px;font-size:15px;background:#ffffff24;border-radius:20px;white-space:nowrap}
#ptF{display:flex;gap:8px;flex:none;max-width:900px;width:100%;margin:0 auto}#ptF button{flex:1;min-height:56px;font-size:clamp(15px,4.6vw,18px);padding:0 4px;border-radius:8px;white-space:nowrap}#ptF .y{background:#ffd83d;color:#0f2530;box-shadow:0 4px 0 #0000003d}#ptF .y:active{transform:translateY(4px);box-shadow:none}#ptF .g{background:#7ee081;color:#0f2530}#ptF .o{background:#ffffff24}#ptF button:disabled{opacity:.5}
#ptF p{flex:1;margin:0;text-align:center;font-weight:800;font-size:16px;line-height:1.4;align-self:center;word-break:keep-all}
#ptZ{position:absolute;left:50%;bottom:132px;transform:translateX(-50%);background:#0f2530;color:#fff;font-weight:800;padding:11px 16px;border-radius:8px;max-width:88%;width:max-content;text-align:center;word-break:keep-all;opacity:0;transition:opacity .2s;pointer-events:none;z-index:9}#ptZ.on{opacity:1}
.ptO{position:fixed;left:0;top:0;width:38px;height:38px;margin:-19px 0 0 -19px;z-index:9;pointer-events:none}.ptO svg{width:100%;height:100%;display:block}
.ptW{position:fixed;z-index:9;pointer-events:none;font:400 24px/1 "Black Han Sans",sans-serif;color:#fff;text-shadow:0 0 3px #0f2530,0 0 3px #0f2530,0 0 5px #0f2530;transform:translate(-50%,-50%);white-space:nowrap;animation:ptW .8s ease-out both}
@keyframes ptW{0%{transform:translate(-50%,-20%) scale(.3)}25%{transform:translate(-50%,-70%) scale(1.15)}70%{opacity:1}to{transform:translate(-50%,-150%) scale(1);opacity:0}}
@keyframes ptPop{0%{transform:scale(0) rotate(-20deg)}}@keyframes ptUp{0%{transform:translateY(100%)}}
#ptN{position:absolute;inset:0;z-index:8;display:grid;place-content:center;justify-items:center;text-align:center;background:#062a5ce0;pointer-events:none}#ptN b{font:400 min(46vw,34vh)/1 "Black Han Sans",sans-serif;color:#ffd83d;text-shadow:0 8px 0 #0f2530;animation:ptN .9s cubic-bezier(.2,1.6,.4,1) both}#ptN span{font:400 clamp(24px,7.4vw,40px)/1.25 "Black Han Sans",sans-serif;padding:0 20px;word-break:keep-all}#ptN i{font-style:normal;color:#ffd83d}
@keyframes ptN{0%{transform:scale(2.6);opacity:0}30%{opacity:1}}
/* 그리는 동안 */
#ptD{position:fixed;left:8px;right:8px;top:8px;z-index:4;display:flex;align-items:center;gap:6px;background:var(--paper);color:var(--ink);border-radius:12px;padding:5px 6px 5px 12px;max-width:760px;margin:0 auto;transition:opacity .15s}
#ptK{font:400 34px/1 "Black Han Sans",sans-serif;min-width:46px;font-variant-numeric:tabular-nums}#ptD.hot #ptK{color:var(--red);animation:ptHot 1s infinite}@keyframes ptHot{0%{transform:scale(1.28)}40%{transform:none}}
#ptA{flex:1;display:flex;justify-content:center;gap:2px;overflow:hidden}#ptA span{position:relative;flex:0 1 38px;min-width:0;height:44px}#ptA canvas{width:100%;height:44px;object-fit:contain;display:block}#ptA .ok::after{content:'';position:absolute;right:1px;bottom:1px;width:15px;height:15px;border-radius:50%;background:#2ba84a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath d='M6 13l4 4 8-9' fill='none' stroke='%23fff' stroke-width='4'/%3E%3C/svg%3E");box-shadow:0 0 0 2px var(--paper)}
#ptD .go{padding:0 13px;min-height:48px;font-size:16px}.drawing #ptD{pointer-events:none}.drawing #ptD>:not(#ptK){opacity:.25}
.party #bar,.party #top{display:none}.party #hint{top:max(84px,12vh)}
#ptI{position:fixed;inset:0;z-index:3;pointer-events:none;overflow:hidden}#ptI div{position:absolute;width:62vmin;height:62vmin;margin:-31vmin 0 0 -31vmin;animation:ptI 2.3s ease-in both}#ptI svg{width:100%;height:100%;display:block}#ptI b{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(-6deg);font:400 24px/1.15 "Black Han Sans",sans-serif;color:#fff;text-shadow:0 0 3px #0f2530,0 0 3px #0f2530,0 0 5px #0f2530;white-space:nowrap;text-align:center}
@keyframes ptI{0%{transform:scale(.1)}8%{transform:scale(1.12)}14%{transform:none}72%{transform:none;opacity:1}to{transform:translateY(16vh) scaleY(1.25);opacity:0}}
/* 심사 */
#ptS{position:absolute;inset:0;width:100%;height:100%;display:none}#ptR{position:absolute;left:0;right:0;bottom:calc(8px + env(safe-area-inset-bottom));display:none;justify-content:center;gap:7px;z-index:2;padding:0 8px}#ptR button{min-height:46px;padding:0 15px;font:400 19px/1 "Black Han Sans",sans-serif;background:#ffffff2e;border-radius:23px;white-space:nowrap}#ptR svg{width:30px;height:30px;display:block}#ptR button:active{background:#ffd83d;color:#0f2530;transform:scale(1.12)}#ptR #ptK2{font:800 14px/1 "Gothic A1",sans-serif;background:none;padding:0 6px;opacity:.75}
#pt[data-s=show]{background:#0c2233}#pt[data-s=show] #ptS{display:block}#pt[data-s=show] #ptR{display:flex}#pt[data-s=show]>:is(#ptH,#ptB,#ptG,#ptC,#ptF,#ptE),#pt[data-s=end]>:is(#ptH,#ptB,#ptG,#ptC,#ptF){display:none}
#pt[data-s=wait] #ptB{display:none}
#pt .st.qr canvas{position:static;width:min(66%,11.5vh,132px);height:auto;aspect-ratio:1;border-radius:6px;image-rendering:pixelated;margin-bottom:5px}#pt .st.qr b{font-size:clamp(14px,4vw,18px)}
#pt .xx{position:absolute;right:0;top:0;width:44px;height:44px;display:grid;place-items:center;z-index:4}#pt .xx svg{width:22px;height:22px;padding:5px;box-sizing:content-box;background:#0f2530b8;border-radius:50%;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round}
/* 최후 변론 */
#ptY{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;gap:9px;align-items:center;padding:14px 14px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#0d4a9c,#072f66)}#ptY[hidden]{display:none}#ptY>*{width:100%;max-width:520px}
#ptY h2{font:400 clamp(30px,9vw,44px)/1.1 "Black Han Sans",sans-serif;margin:0;text-align:center;color:#ffd83d}#ptY p{margin:0;text-align:center;font-weight:800;font-size:16px;line-height:1.35;word-break:keep-all}#ptY>i{height:10px;border-radius:5px;background:#ffffff2b;overflow:hidden;flex:none}#ptY>i::after{content:'';display:block;height:100%;background:#ffd83d;border-radius:5px;transform-origin:0;animation:ptY var(--t) linear both}@keyframes ptY{to{transform:scaleX(0)}}
#ptY form{display:flex;gap:8px}#ptY input{flex:1;min-width:0;height:54px;border:0;border-radius:8px;padding:0 14px;font:800 18px/1 "Gothic A1",sans-serif;color:#0f2530;background:#fff}#ptY form button{min-height:54px;padding:0 18px;background:#ffd83d;color:#0f2530;border-radius:8px;font-size:18px;white-space:nowrap}#ptY div{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}#ptY div button{min-height:42px;padding:0 14px;font-size:15px;background:#ffffff24;border-radius:21px}#ptY canvas{flex:1;min-height:0;border-radius:10px;background:#8fd3e8}
#ptQ{text-align:center;color:var(--ink)}#ptQ h2{font:400 28px/1.15 "Black Han Sans",sans-serif;margin:0 0 4px}#ptQ p{font-size:16px;margin:0 0 10px}#ptQ canvas{width:min(270px,70vw,46vh);aspect-ratio:1;image-rendering:pixelated;display:block;margin:0 auto 12px}#ptQ div{display:grid;gap:8px}
/* 결과 */
#ptE{display:none;flex:1;min-height:0;flex-direction:column;gap:9px;align-items:center;width:100%;max-width:560px;margin:0 auto}#pt[data-s=end] #ptE{display:flex}
#ptE h2{font:400 clamp(27px,8.4vw,42px)/1.1 "Black Han Sans",sans-serif;margin:4px 0 0;text-align:center;word-break:keep-all;text-wrap:balance}#ptE p{margin:0;font-weight:800;font-size:16px;line-height:1.35;text-align:center;color:#ffd83d;word-break:keep-all}
#ptE figure{flex:1;min-height:0;margin:0;width:100%;position:relative}#ptE img{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;border-radius:8px;box-shadow:0 6px 22px #0006;-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default}
#ptE div{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}#ptE button{min-height:50px;font-size:16px;padding:0 6px;border-radius:8px;background:#ffffff24;white-space:nowrap}#ptE .y{background:#ffd83d;color:#0f2530}#ptE .g{background:#7ee081;color:#0f2530}#ptE .y,#ptE .g{min-height:56px;font-size:18px}
#ptJ{text-align:center;width:min(360px,92vw);padding:20px 18px;color:var(--ink)}#ptJ h2{font:400 30px/1.15 "Black Han Sans",sans-serif;margin:0 0 6px}#ptJ p{font-size:16px}#ptJ input{width:100%;height:56px;border:2px solid var(--ink);border-radius:6px;background:transparent;color:inherit;font:800 21px/1 "Gothic A1",sans-serif;text-align:center;margin-bottom:10px}#ptJ .go{min-height:56px;font-size:19px}
@media(max-height:620px){#pt{gap:6px}#ptC button{min-height:36px}#ptF button{min-height:50px}#ptU{min-height:0}}
@media(max-height:480px){#ptC{display:none}}
`;
const HORN='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10v5h4l9 5V5L7 10ZM18.5 9.5q3 3 0 6"/></svg>';
const GYUL='<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="22" r="15" fill="#ff9a1f" stroke="#0f2530" stroke-width="3"/><path d="M20 8q8-8 13-2-5 6-13 2Z" fill="#5aa845" stroke="#0f2530" stroke-width="2.5"/><circle cx="14" cy="18" r="2" fill="#ffd29a"/></svg>';
const BLOB=k=>`<svg viewBox="-52 -52 104 104" aria-hidden="true"><g fill="${k}" stroke="#0f2530" stroke-width="1.4"><path d="M-4-34C8-46 17-30 22-26S42-28 40-14 32 2 36 10 34 30 22 28 8 32 2 40-16 38-18 28-38 24-36 10-30-6-34-14-28-32-20-28-12-26-4-34Z"/><circle cx="42" cy="-34" r="5"/><circle cx="-43" cy="-32" r="4"/><circle cx="44" cy="30" r="4"/><circle cx="-40" cy="36" r="6"/><circle cx="8" cy="-46" r="3"/></g><path d="M-22-14q4-9 13-9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".55"/></svg>`;
const CHG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h14l-4-4M20 15H6l4 4"/></svg>';
let pt,built=false;
function build(){if(built)return;built=true;const s=document.createElement('style');s.textContent=css;document.head.append(s);
 document.body.insertAdjacentHTML('beforeend',`<div id="ptI"></div><div id="ptD" hidden><span id="ptK" role="timer"></span><span id="ptA"></span><button id="ptV" class="sq ln" aria-label="되돌리기">${$('bUndo').innerHTML}</button><button id="ptO" class="go">다 그림</button></div>
<section id="pt" hidden><canvas id="ptS" aria-label="심사 화면"></canvas><header id="ptH"><button id="ptX" class="sq" aria-label="나가기"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div><b id="ptT"></b><span id="ptU" role="status"></span></div><button id="ptL" class="sq" aria-label="소리"></button></header>
<div id="ptB"><button id="ptP"><small>벌칙</small><span></span>${CHG}</button><button id="ptM"><span></span>${CHG}</button></div><div id="ptG"></div><div id="ptC" aria-label="한마디"></div><footer id="ptF"></footer><div id="ptR"></div><div id="ptE"></div><div id="ptY" hidden><i></i><h2>최후 변론</h2><p>이 그림에 대해 할 말 있습니까?<br>심사 때 캐릭터가 대신 읽어 줍니다.</p><form><input type="text" maxlength="18" autocomplete="off" enterkeyhint="done" placeholder="직접 쓰기 (18자)" aria-label="변명"><button>제출</button></form><div></div><canvas></canvas></div><div id="ptN" hidden></div><div id="ptZ" role="status"></div></section>
<dialog id="ptJ" aria-labelledby="ptJT"><form><h2 id="ptJT">이름이 뭐예요?</h2><p>친구들이 알아볼 이름으로 적어 주세요.</p><input type="text" maxlength="8" autocomplete="off" enterkeyhint="go" aria-label="이름" placeholder="8자까지"><div><button class="go">입장</button></div></form></dialog>
<dialog id="ptQ" aria-labelledby="ptQT"><h2 id="ptQT">카메라로 찍으면 입장</h2><p>옆에 있는 친구는 이걸 찍게 하세요.</p><canvas></canvas><div><button class="go" id="ptQ1">단톡방에 링크 보내기</button><button class="ln" id="ptQ2">닫기</button></div></dialog>`);
 $('ptQ1').onclick=invite;$('ptQ2').onclick=()=>$('ptQ').close();$('ptY').querySelector('form').onsubmit=e=>{e.preventDefault();const v=line_($('ptY').querySelector('input').value);if(v)plead(v)};
 pt=$('pt');for(let i=0;i<MAX;i++){const b=document.createElement('button');b.className='st no';b.onclick=e=>tap(i,e);$('ptG').append(b)}
 SAY.forEach((t,k)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>say(k);$('ptC').append(b)});
 RX.forEach((t,k)=>{const b=document.createElement('button');if(k===3){b.innerHTML=GYUL;b.setAttribute('aria-label','귤 던지기')}else b.textContent=t;b.onpointerdown=()=>react(k);$('ptR').append(b)});$('ptR').insertAdjacentHTML('beforeend','<button id="ptK2" hidden>넘기기</button>');$('ptK2').onclick=skip;
 $('ptX').onclick=()=>leave();$('ptL').onclick=()=>{mem.mute=!mem.mute;keep();audio();ui();icon()};$('ptP').onclick=()=>{if(!boss())return;bet=(bet+1)%BET.length;beep(520,.07,.06);share_()};$('ptM').onclick=()=>{if(!boss())return;dark=!dark;beep(dark?300:620,.07,.06);share_()};
 $('ptV').onclick=()=>{if(rec){undo();beep(300,.06,.05)}};$('ptO').onclick=()=>submit(false);pt.addEventListener('pointerdown',()=>{audio();idle=now()});
 $('ptJ').querySelector('form').onsubmit=e=>{e.preventDefault();const v=nick($('ptJ').querySelector('input').value);if(!v)return;audio();mem.nick=v;keep();$('ptJ').close();me.n=v;if(me.in){me.v++;tell()}else enter()};$('ptJ').addEventListener('cancel',e=>{if(!me?.in){e.preventDefault();leave()}});
 document.addEventListener('visibilitychange',()=>{if(!PT)return;me.z=document.hidden;if(me.in)net?.send('zz',{f:me.id,z:me.z?1:0});if(!me.z){net?.wake();awake()}render()});addEventListener('online',()=>net?.wake());addEventListener('pagehide',()=>{if(PT&&me?.in)net?.send('bye',{f:me.id,soft:1})});addEventListener('resize',()=>fitS())}
const icon=()=>{$('ptL').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9Z"/>${snd()?'<path d="M17 9c1.6 1.6 1.6 4.4 0 6M19.5 6.5c3 3 3 8 0 11"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`};
let zt;const note=(m,t=2600)=>{$('ptZ').textContent=m;$('ptZ').classList.add('on');clearTimeout(zt);zt=setTimeout(()=>$('ptZ').classList.remove('on'),t)};
const nick=s=>[...String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\ufeff<>]/g,'').trim()].slice(0,8).join('');
/* 변명은 18자. 띄어쓰기 없는 긴 말은 말풍선에서 넘치지 않게 끊는다 */
const line_=s=>[...String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\ufeff<>]/g,' ').replace(/\s+/g,' ').trim()].slice(0,18).join('').replace(/\S{9}(?=\S)/g,'$& ');
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);

/* ----- 통신: Supabase Realtime에 바로 붙는다(Phoenix 규약). 끊기면 알아서 다시 붙고, 그동안의 중요한 말은 모았다 보낸다 ----- */
function connect(code,id,on){const topic='realtime:dk-'+code;let ws=null,ref=0,jr='',open=false,dead=false,tries=0,beat=false,tm=0,q=[];
 const raw=(event,payload,t=topic)=>{try{ws.send(JSON.stringify({topic:t,event,payload,ref:String(++ref),join_ref:jr}))}catch{}};
 const send=(ev,p,must)=>{if(open&&ws?.readyState===1)raw('broadcast',{type:'broadcast',event:ev,payload:p});else if(must)q.push([ev,p])};
 const go=()=>{clearTimeout(tm);if(dead)return;open=beat=false;let w;try{w=ws=new WebSocket(WS)}catch{return}const slow=setTimeout(()=>{if(w===ws&&!open)drop()},9000);
  const drop=()=>{if(w!==ws||dead)return;ws=null;open=false;clearTimeout(slow);try{w.close()}catch{}on.down(tries);tm=setTimeout(go,Math.min(8000,400*2**tries++)*(.7+Math.random()*.6))};w.drop=drop;
  w.onopen=()=>{if(w!==ws)return;jr=String(++ref);w.send(JSON.stringify({topic,event:'phx_join',ref:jr,join_ref:jr,payload:{config:{broadcast:{ack:false,self:false},presence:{enabled:true,key:id},private:false}}}))};
  w.onmessage=e=>{if(w!==ws)return;let m;try{m=JSON.parse(e.data)}catch{return}const p=m.payload||{};if(m.topic==='phoenix'){beat=false;return}if(m.topic!==topic)return;
   if(m.event==='phx_reply'&&m.ref===jr){if(p.status==='ok'){clearTimeout(slow);open=true;tries=0;on.up();for(const a of q.splice(0))send(...a)}else{on.bad(String(p.response?.reason||''));drop()}}
   else if(m.event==='broadcast')on.msg(p.event,p.payload||{});else if(m.event==='presence_state')on.here(p,true);else if(m.event==='presence_diff')on.here(p.joins||{},false,p.leaves||{});
   else if(m.event==='system'&&p.status==='error')on.bad(String(p.message||''));else if(m.event==='phx_close'||m.event==='phx_error')drop()};
  w.onclose=w.onerror=drop};
 const pulse=()=>{if(!open)return;if(beat){ws?.drop();return}beat=true;raw('heartbeat',{},'phoenix')},hb=setInterval(pulse,20000);go();
 return{send,track:p=>raw('presence',{type:'presence',event:'track',payload:p}),wake(){if(!open){if(!ws){tries=0;go()}return}beat=true;raw('heartbeat',{},'phoenix');const w=ws;setTimeout(()=>{if(beat&&w===ws)w?.drop()},3500)},get open(){return open},
  close(){dead=true;clearInterval(hb);clearTimeout(tm);if(open)raw('phx_leave',{});const w=ws;ws=null;open=false;setTimeout(()=>{try{w?.close()}catch{}},60)}}}

/* ----- 방 ----- */
let wl=null,blind0=false;const awake=async()=>{try{wl=await navigator.wakeLock.request('screen');if(!PT)wl.release()}catch{}};
let code='',me=null,net=null,M=new Map(),B=[],bet=0,dark=false,R=0,ph='lobby',scr='lobby',G=null,D={},SH=null,fresh=0,thrift=0,tick=0,fx={},ink=[],inkT=0,first=false;
const pub=m=>({id:m.id,n:m.n,c:m.c,at:m.at,r:m.r?1:0,w:m.w,l:m.l,v:m.v});
const clean=m=>m&&typeof m.id==='string'&&/^[\w-]{4,20}$/.test(m.id)?{id:m.id,n:nick(m.n)||'이름 없음',c:has(CH,m.c)?m.c:'tiger',at:+m.at||0,r:!!m.r,w:m.w|0,l:m.l|0,v:m.v|0}:null;
const cleanBot=b=>{const k=BOT.find(q=>q[0]===b?.c);return k&&typeof b.id==='string'&&/^b-[\w]{1,12}$/.test(b.id)?{id:b.id,n:k[1]+' 봇',c:k[0],b:1}:null};
function up_(m,on){if(!m||m.id===me.id)return null;const o=M.get(m.id);if(o&&m.v<o.v){if(on)o.on=true;return o}const k={...o,...m,at:o?.at??m.at,on:on||!!o?.on};/* 들어온 순서(=방장)는 처음 본 값으로 고정 */if(!k.on&&!k.off)k.off=now();k.seen=now();M.set(m.id,k);return k}
const people=()=>[...M.values()].filter(m=>m.on||now()-m.off<AWAY).sort((a,b)=>a.at-b.at||(a.id<b.id?-1:1));
const seats=()=>{const p=people().slice(0,MAX);return[...p,...B.slice(0,MAX-p.length)]};
const host=()=>{const p=people().filter(m=>m.on);return p.find(m=>!m.z)||p[0]},boss=()=>!!me?.in&&host()?.id===me.id;
const mk=n=>{const a='abcdefghjkmnpqrstuvwxyz23456789',b=crypto.getRandomValues(new Uint8Array(n));return[...b].map(x=>a[x%a.length]).join('')};
function open(c){build();if(PT){if(c===code)return;quit()}
 let s=null;try{s=JSON.parse(sessionStorage.getItem('dkroom')||'null')}catch{}
 const mine=c&&s?.code===c;code=c||mk(6);if(!mine)s={code,id:mk(9),at:c?Date.now():1};try{sessionStorage.setItem('dkroom',JSON.stringify(s))}catch{}
 PT=API_;blind0=blind;awake();$('start').className='gone';phase='party';res=null;rival=null;document.body.className='';
 M=new Map();B=[];bet=0;dark=blind;R=0;ph='lobby';G=SH=null;D={};fx={};ink=[];thrift=0;first=!!c;asks=0;askT=0;idle=now();
 me={id:s.id,n:nick(mem.nick),c:has(CH,mem.ch)?mem.ch:pick(KIND.slice(0,8)),at:s.at,r:false,w:0,l:0,v:1,on:true,in:false};if(!c)M.set(me.id,me);
 if(!c)try{history.pushState(null,'',location.pathname+location.search+'#room-'+code)}catch{location.hash='room-'+code}
 pt.hidden=false;icon();screen('lobby');clearInterval(tick);tick=setInterval(beatRoom,200);cancelAnimationFrame(lp);lp=requestAnimationFrame(loop);
 fresh=now()+(c?2500:0);
 net=connect(code,me.id,{up(){fresh=Math.max(fresh,now()+1500);net.lost=false;if(me.in){hello()}else net.send('peek',{f:me.id});render()},down(k){net.lost=true;if(k>3)note('접속이 몰리고 있어요. 계속 시도하는 중',4000);render()},bad(m){if(/too many|rate|limit/i.test(m))thrift=now()+60000},msg,here});
 if(me.n)enter();else ask()}
function ask(){const i=$('ptJ').querySelector('input');i.value=me.n;$('ptJT').textContent=me.in?'이름 바꾸기':'이름이 뭐예요?';$('ptJ').querySelector('.go').textContent=me.in?'바꾸기':'입장';$('ptJ').showModal();i.focus()}
function enter(){me.in=true;M.set(me.id,me);spare();fx[me.id]={born:now()};if(net.open)hello();render();ev('party_join',{host:me.at===1?1:0})}
/* 이미 있는 캐릭터면 다른 걸로 */
function spare(){const t=new Set(people().filter(m=>m.id!==me.id).map(m=>m.c));if(t.has(me.c))me.c=pick(KIND.filter(k=>!t.has(k)))}
function hello(){net.send('hi',{f:me.id,me:pub(me)});net.track(pub(me));again_()}
/* 끊기는 순간에 사라졌을지 모르니, 내가 다시 붙거나 남이 다시 붙으면 내 그림과 변명을 다시 보낸다(받은 쪽은 처음 것만 쓴다) */
function again_(){if(ph!=='draw'||!G)return;if(D[me.id])net.send('d',{f:me.id,R,d:D[me.id]});if(G.pl?.[me.id])net.send('pl',{f:me.id,R,t:G.pl[me.id]})}
/* 방장 다음으로 몇 번째인가(1부터) */
const rank=()=>1+people().filter(m=>m.on&&m.id!==host()?.id).findIndex(m=>m.id===me.id);
const tell=()=>{net?.send('me',{f:me.id,me:pub(me)},true);render()};
function leave(silent){if(me?.in&&net?.open)net.send('bye',{f:me.id});quit();try{sessionStorage.removeItem('dkroom')}catch{}if(!silent){try{history.replaceState(null,'',location.pathname+location.search)}catch{}home()}}
function quit(){stopShow();endDraw();$('ptY').hidden=true;$('ptQ').open&&$('ptQ').close();clearInterval(tick);net?.close();net=null;PT=null;blind=blind0;wl?.release?.().catch(()=>{});wl=null;told.clear();pt.hidden=true;$('ptN').hidden=true;$('ptJ').open&&$('ptJ').close();phase='start'}
/* 접속 확인: 같은 사람이 다시 붙는 동안 옛 접속이 끊겨도 자리가 유지되게 접속 번호를 센다 */
function here(joins,all,leaves={}){if(all)for(const m of M.values())if(m!==me){m.refs=new Set()}
 for(const[k,v]of Object.entries(joins)){const mt=v?.metas||[],m=up_(clean({...mt[mt.length-1],id:k}),true);if(m){m.refs??=new Set();mt.forEach(x=>m.refs.add(x.phx_ref));fx[k]??={born:now()}}}
 for(const[k,v]of Object.entries(leaves)){const m=M.get(k);if(!m||m===me)continue;(v?.metas||[]).forEach(x=>m.refs?.delete(x.phx_ref));if(!m.refs?.size&&m.on){m.on=false;m.off=now()}}
 if(all)for(const m of M.values())if(m!==me&&m.on&&!m.refs?.size){m.on=false;m.off=now()}
 render()}
let rt=0;const state=(full)=>({f:me.id,M:people().map(pub),off:people().filter(m=>!m.on).map(m=>m.id),B:B.map(b=>({id:b.id,c:b.c})),bet,dark:dark?1:0,R,ph,...(ph==='lobby'?{}:{G,el:Math.round(now()-(ph==='show'?SH.t0:G.t0)),...(G.q?{q:1}:{}),...(ph==='show'&&full?{plan:SH.plan,D}:{})})});
function share_(){render();net.send('room',state(),true)}
function msg(e,p){if(!p||typeof p!=='object'||p.f===me.id)return;const f=M.get(p.f);if(f){f.seen=now();if(!f.on&&e!=='bye')f.on=true}
 if(e==='peek'){/* 방장이 대답이 없으면 다시 묻는 횟수만큼 다음 사람도 대답한다 */if(me.in&&(boss()||rank()<(p.k|0)))net.send('room',state(true))}
 else if(e==='hi'){const was=boss(),m=up_(clean(p.me),true);if(!m||m.id!==p.f)return;m.z=false;if(!fx[m.id]||!f){fx[m.id]={born:now()};if(scr!=='show'){beep(660,.09,.08);setTimeout(()=>beep(990,.12,.08),90)}}render();setTimeout(()=>PT&&net&&again_(),300+Math.random()*900);if(was){clearTimeout(rt);rt=setTimeout(()=>net?.send('room',state(true)),120)}}
 else if(e==='room')room(p);
 else if(e==='me'){const m=up_(clean(p.me),true);if(m&&m.id===p.f)render()}
 else if(e==='bye'){if(!f)return;f.on=false;f.off=p.soft?now():-1e9;render()}
 else if(e==='zz'){if(f){f.z=!!p.z;render()}}
 else if(e==='say'){if(has(SAY,p.k))talk(p.f,SAY[p.k])}
 else if(e==='hit'){for(const[k,n]of Object.entries(p.to||{}).slice(0,MAX))if(n>0)toss(p.f,k,Math.min(6,n|0))}
 else if(e==='go')onGo(p);
 else if(e==='d'){if(p.R===R&&G)got(p.f,p.d)}
 else if(e==='ask'){if(p.R===R)onAsk(0)}
 else if(e==='pl'){if(p.R===R&&G&&f&&!G.pl?.[p.f]){const t=line_(p.t);if(t){(G.pl??={})[p.f]=t;if(scr==='wait')pop('제출!',...(spot_(p.f)||[0,0]))}}}
 else if(e==='ink'){if(p.R===R)splash(p.f,p.to)}
 else if(e==='show')onShow(p);
 else if(e==='need'){if(p.R===R&&SH&&Array.isArray(p.ids)&&(SH.by===me.id||boss())){const o={};p.ids.slice(0,MAX).forEach(i=>{if(has(D,i))o[i]=D[i]});net.send('got',{f:me.id,R,D:o})}}
 else if(e==='got'){if(p.R===R)take(p.D)}
 else if(e==='rx'){if(SH&&Array.isArray(p.k))p.k.slice(0,8).forEach((k,i)=>{if(has(RX,k))setTimeout(()=>emo(p.f,k),i*130)})}
 else if(e==='skip'){if(SH&&p.R===R&&host()?.id===p.f)jump(p.i|0)}}
function room(p){const wild=now()<fresh,my=wild&&(p.M||[]).map(clean).find(m=>m?.id===me.id);if(my&&my.v>=me.v){me.w=Math.max(me.w,my.w);me.l=Math.max(me.l,my.l);if(my.v>me.v||me.v===1)me.c=my.c;me.v=my.v+1;if(me.in)tell()}const off=new Set(p.off||[]);(p.M||[]).slice(0,20).forEach(x=>{const m=clean(x);if(m&&m.id!==me.id){const o=M.get(m.id);if(o||!off.has(m.id))up_(m,!o&&!off.has(m.id)?true:!!o?.on)}});
 if(!wild&&host()?.id!==p.f){render();return}fresh=0;asks=9;
 B=(p.B||[]).slice(0,MAX).map(cleanBot).filter(Boolean);bet=has(BET,p.bet)?p.bet:0;dark=!!p.dark;
 if(me.in&&first){first=false;const c=me.c;spare();if(c!==me.c){me.v++;tell()}}
 if((p.R|0)>R&&p.ph!=='lobby'&&p.G){/* 도중에 들어왔거나 다시 붙었다 */if(p.ph==='draw')onGo({...p.G,f:p.f,el:+p.el||0});else if(p.plan){onGo({...p.G,f:p.f,el:1e6,quiet:1});take(p.D);onShow({f:p.f,R:p.R,plan:p.plan,el:+p.el||0})}}
 else if((p.R|0)>R&&p.ph==='lobby')R=p.R|0;
 else if((p.R|0)===R&&G&&p.q&&!G.q&&!SH)onAsk(0);
 render()}
/* 봇: 빈자리에 특산물 봇을 앉힌다. 사람이 오면 비켜 준다 */
function addBot(){const u=new Set(B.map(b=>b.c)),k=pick(BOT.filter(b=>!u.has(b[0])));if(!k||seats().length>=MAX)return;const b=cleanBot({id:'b-'+mk(5),c:k[0]});fx[b.id]={born:now()};B=[...B.slice(0,MAX-people().length),b];beep(440,.1,.08);share_()}

/* ----- 대기방 ----- */
function tap(i,e){const s=seats()[i];audio();if(!me.in)return;
 if(!s){if($('ptG').children[i].classList.contains('qr')){qr($('ptQ').querySelector('canvas'),roomUrl());$('ptQ').showModal()}else invite();return}
 if(e?.target.closest?.('.xx')){B=B.filter(b=>b.id!==s.id);beep(240,.1,.08);share_();return}
 if(scr==='wait'&&G&&!SH){const g=G.seats.find(q=>q.id===s.id);if(s.id!==me.id&&g&&!g.b&&!D[s.id]&&inTime()&&D[me.id]){throwInk(s.id);return}}
 if(s.id===me.id){if(scr!=='lobby')return;if(e?.target.tagName==='B'){ask();return}const t=new Set(seats().map(m=>m.c)),k=KIND.indexOf(me.c);for(let n=1;n<=KIND.length;n++){const c=KIND[(k+n)%KIND.length];if(!t.has(c)){me.c=c;break}}mem.ch=me.c;keep();me.v++;fx[me.id]={born:now()-9999,hop:now()};beep(420+Math.random()*300,.08,.07);clearTimeout(tap.t);tap.t=setTimeout(tell,350);render();return}
 toss(me.id,s.id,1);out.to[s.id]=(out.to[s.id]||0)+1;flush()}
/* 던지기·반응은 1.3초에 한 번씩 모아 보낸다 */
let out={to:{},rx:[]},ot=0;function flush(){if(ot)return;ot=setTimeout(()=>{ot=0;const t=out.to,r=out.rx;out={to:{},rx:[]};if(!net||now()<thrift)return;if(Object.keys(t).length)net.send('hit',{f:me.id,to:t});if(r.length)net.send('rx',{f:me.id,k:r.slice(0,6)})},M.size>4?2000:1300)}
const spot_=id=>{const i=seats().findIndex(s=>s.id===id);if(i<0)return null;const r=$('ptG').children[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height*.56]};
function toss(a,b,n,art=GYUL,word){if(scr!=='lobby'&&scr!=='wait')return;for(let k=0;k<n;k++)setTimeout(()=>{const A=spot_(a),Z=spot_(b);if(!A||!Z||pt.hidden)return;const e=document.createElement('div');e.className='ptO';e.innerHTML=art;pt.append(e);const h=90+Math.random()*50,N=10;
  e.animate(Array.from({length:N+1},(_,i)=>{const u=i/N;return{transform:`translate(${A[0]+(Z[0]-A[0])*u}px,${A[1]+(Z[1]-A[1])*u-Math.sin(u*Math.PI)*h}px) rotate(${u*540}deg)`}}),{duration:400}).onfinish=()=>{e.remove();const f=fx[b]??={born:0};f.hit=now();f.n=(f.n||0)+(art===GYUL?1:0);beep(170+Math.random()*70,.1,.12,'square');pop(word||pick(OUCH),Z[0],Z[1]-20);render()}},k*150)}
function pop(t,x,y){const w=document.createElement('div');w.className='ptW';w.textContent=t;w.style.left=x+'px';w.style.top=y+'px';pt.append(w);setTimeout(()=>w.remove(),800)}
function talk(id,t){const f=fx[id]??={born:0};f.say=t;f.till=now()+3200;f.talk=now()+t.length*85;if(ac&&snd()){const v=voice(id);[...t].forEach((z,i)=>{if(z!==' ')setTimeout(()=>beep(v*(1+((z.charCodeAt(0)*7)%9-4)*.045),.06,.05,'square'),i*75)})}render()}
const voice=id=>{const s=[...M.values(),...B].find(m=>m.id===id);return s?has(CH,s.c)?CH[s.c][1]:BOT.find(b=>b[0]===s.c)?.[2]||200:200};
let sayT=0;function say(k){if(!me.in||now()-sayT<1100)return;sayT=now();talk(me.id,SAY[k]);if(now()>thrift)net.send('say',{f:me.id,k})}
const roomUrl=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'party.html')+'#'+code;
async function invite(){ev('party_invite');const u=roomUrl(),t=`우리 중에 가짜 한국인이 있다\n30초 안에 한반도 그리기. 꼴찌 벌칙은 ‘${BET[bet]}’`;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t,url:u});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(t+'\n'+u);note('링크를 복사했어요. 단톡방에 붙여넣으세요.')}catch{open_('txt',t+'\n'+u)}}
function screen(s){scr=s;pt.dataset.s=s;pt.hidden=s==='draw';$('ptD').hidden=s!=='draw';render()}
const btn=(t,c,f,d)=>{const b=document.createElement('button');b.textContent=t;b.className=c;b.onclick=f;b.disabled=!!d;return b};
function render(){if(!PT||!me)return;const S=seats(),h=host(),B_=boss(),wait=scr==='wait',mine=S.some(s=>s.id===me.id),lob=scr==='lobby',humans=S.filter(s=>!s.b);
 if(scr==='draw'){hud();return}if(scr!=='lobby'&&scr!=='wait')return;
 $('ptT').textContent=wait?waitTitle():'이 중에 가짜 한국인이 있다';
 $('ptU').textContent=net?.lost?'다시 연결하는 중':wait?waitSub():S.length<2?'친구를 부르면 자리에 앉아요':!mine&&me.in?'자리가 다 찼어요. 빈자리가 나면 앉습니다':'나를 누르면 변신, 친구는 귤';
 $('ptP').children[1].textContent=BET[bet];$('ptM').firstChild.textContent=dark?'눈 감고':'눈 뜨고';$('ptP').disabled=$('ptM').disabled=!B_;
 [...$('ptG').children].forEach((e,i)=>{const s=S[i],k=s?s.id:i===S.length&&lob&&me.in?'qr':'';if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=s?'<canvas></canvas><b></b><span class="hs"></span><span class="tg_"></span><span class="ln_"></span><span class="xq"></span>':k==='qr'?'<canvas></canvas><b>찍으면 입장</b>':`<i>+</i><b>${EMPTY[i%EMPTY.length]}</b>`;if(k==='qr')qr(e.firstChild,roomUrl())}
  if(!s){e.className='st no'+(k==='qr'?' qr':'');e.setAttribute('aria-label','빈자리. 친구 부르기');return}
  const f=fx[s.id]??={born:now()},g=wait&&G?.seats.find(q=>q.id===s.id),dn=g&&finished(s.id);e.className='st'+(s.id===me.id?' me':'')+(!s.b&&(!s.on||s.z&&s.id!==me.id)?' off':'');e.setAttribute('aria-label',s.n);
  e.children[1].textContent=s.n;const hs=(s.w?`<i class="w">진짜 ${s.w}회</i>`:'')+(s.l?`<i class="l">가짜 ${s.l}회</i>`:'')+(f.n?`<i>귤 ${f.n}대</i>`:'');if(e.children[2].innerHTML!==hs)e.children[2].innerHTML=hs;
  const tg=wait?g?G.q?s.b||G.pl?.[s.id]?'<span class="rd">변명 제출</span>':'<span class="rb" style="background:#cd2e3a">변명 중</span>':dn?'<span class="rd">다 그림</span>':'<span class="rb" style="background:#cd2e3a">그리는 중</span>':'':h&&s.id===h.id?'<span class="rb">방장</span>':s.b||s.r?'<span class="rd">준비</span>':'';if(e.children[3].dataset.v!==tg){e.children[3].dataset.v=tg;e.children[3].innerHTML=tg}
  const sy=f.till>now()?f.say:'';if(e.children[4].dataset.v!==sy){e.children[4].dataset.v=sy;e.children[4].innerHTML=sy?`<span class="sy">${HORN}<span>${esc(sy)}</span></span>`:''}
  const xx=s.b&&B_&&lob?'<span class="xx"><svg viewBox="0 0 24 24" aria-label="봇 내보내기"><path d="M6 6l12 12M18 6 6 18"/></svg></span>':'';if(e.children[5].innerHTML!==xx&&!!e.children[5].firstChild!==!!xx)e.children[5].innerHTML=xx});
 const F=$('ptF'),no=humans.filter(s=>s.id!==h?.id&&!s.r&&s.on).length,key=[scr,B_,S.length,no,mine,me.r,me.in,wait&&D[me.id]?1:0,wait&&G?.q?1:0].join();if(F.dataset.k===key)return;F.dataset.k=key;F.replaceChildren();
 if(!me.in)return;
 if(wait){const p=document.createElement('p');p.textContent=!D[me.id]?'다음 판부터 같이 합니다':G.q?'조금만 기다리세요':'그리는 친구를 누르면 화면에 '+CH[me.c][2]+' 투척';F.append(p);return}
 const full=S.length>=MAX;
 if(B_){F.append(btn('친구 부르기',S.length<2?'y':'o',invite));if(!full)F.append(btn('봇 앉히기','o',addBot));F.append(btn(S.length<2?'시작':no?'그냥 시작':'시작',S.length<2?'o':'y',start_,S.length<2))}
 else{F.append(btn('친구 부르기','o',invite));if(mine)F.append(btn(me.r?'준비 완료':'준비',me.r?'g':'y',()=>{me.r=!me.r;me.v++;beep(me.r?880:330,.1,.08);tell()}))}}
/* 자리마다 캐릭터를 그린다 */
let lt=0,lp=0;function loop(t){if(!PT)return;cancelAnimationFrame(lp);lp=requestAnimationFrame(loop);if(scr==='show'){frameShow();return}if(pt.hidden||t-lt<30||scr==='end')return;lt=t;const S=seats(),n=now();
 S.forEach((s,i)=>{const e=$('ptG').children[i]?.querySelector('canvas');if(!e)return;const w=e.clientWidth,h=e.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(e.width!==Math.round(w*d)||e.height!==Math.round(h*d)){e.width=Math.round(w*d);e.height=Math.round(h*d)}
  const c=e.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const f=fx[s.id]||{born:0},x=w/2,y=h*.88,z=Math.min(w/235,(h*.88-24)/208),g=G?.seats.find(q=>q.id===s.id),busy=scr==='wait'&&g&&!G.q&&!finished(s.id);
  c.fillStyle='#0b3c7d66';c.beginPath();c.ellipse(x,y,84*z,17*z,0,0,7);c.fill();c.strokeStyle='#ffffff80';c.lineWidth=2;c.stroke();
  const b=n-f.born,ht=n-(f.hit||-1e9),hp=n-(f.hop||-1e9);let dy=0,sx=1,sy=1,ro=0,ta=0;
  if(b<360){dy=-(1-(b/360)**2)*(h+40);sy=1.12;sx=.92;ta=1}else if(b<900){const q=Math.exp(-(b-360)/110)*Math.cos((b-360)*.024)*.34;sx=1+q;sy=1-q}
  else{const q=Math.sin(n*.0045+i*1.7)*.02;sx=1-q;sy=1+q}
  if(hp<420){dy-=Math.sin(hp/420*Math.PI)*h*.16;ro=Math.sin(hp*.02)*.14}
  if(ht<420){const q=Math.exp(-ht/120);sx*=1+q*.4;sy*=1-q*.4;ro+=Math.sin(ht*.05)*q*.3;ta=1}
  if((s.r||s.b)&&scr==='lobby'&&b>900){dy-=Math.abs(Math.sin(n*.006+i))*h*.045}
  if(busy)ro+=Math.sin(n*.013+i)*.05;if(f.talk>n)ta=Math.abs(Math.sin(n/48));
  c.save();c.translate(x,y+dy);c.rotate(ro);c.scale(z*sx,z*sy);critter(c,s.c,ta,(n+i*700)%2600<110);c.restore();
  if(busy){/* 연필 */const q=Math.sin(n*.017+i)*9;c.save();c.translate(x+58*z+q,y-62*z);c.rotate(.6);c.fillStyle='#ffd83d';c.strokeStyle=INK;c.lineWidth=2.4;c.beginPath();c.rect(-5,-34,10,34);c.fill();c.stroke();c.beginPath();c.moveTo(-5,0);c.lineTo(0,11);c.lineTo(5,0);c.closePath();c.fillStyle='#ffe9c4';c.fill();c.stroke();c.restore()}})}

/* ----- 한 판 ----- */
const inTime=()=>G&&now()-G.t0<COUNT+DRAW_T,hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
/* 봇은 정해진 때 다 그린 것으로 보여 준다 */
const finished=id=>!!D[id]||!!G?.seats.find(s=>s.id===id&&s.b)&&now()-G.t0>COUNT+9000+hash(id)%16000;
function start_(){if(!boss()||ph!=='lobby')return;const S=seats();if(S.length<2)return;const m={f:me.id,R:R+1,seats:S.map(s=>({id:s.id,n:s.n,c:s.c,b:s.b?1:0})),dark:dark?1:0,bet};net.send('go',m,true);onGo(m);ev('party_go',{n:S.filter(s=>!s.b).length,bots:S.filter(s=>s.b).length,mode:dark?'blind':'open'})}
const seatOf=x=>x&&typeof x.id==='string'&&/^[\w-]{4,20}$/.test(x.id)?{id:x.id,n:nick(x.n)||'이름 없음',c:has(CH,x.c)||BOT.some(b=>b[0]===x.c)?x.c:'tiger',b:x.b?1:0}:null;
function onGo(p){const r=p.R|0,S=(Array.isArray(p.seats)?p.seats:[]).slice(0,MAX).map(seatOf).filter(Boolean);if(r<=R||S.length<2)return;stopShow();endDraw();R=r;G={f:p.f,R:r,seats:S,dark:p.dark?1:0,bet:has(BET,p.bet)?p.bet:0,t0:now()-(p.el||0)};bet=G.bet;dark=!!G.dark;D={};SH=null;ink=[];inkT=0;ph='draw';idle=now();for(const m of M.values())m.r=false;$('ptJ').open&&me.in&&$('ptJ').close();if($('dlg').open)$('dlg').close();$('ptQ').open&&$('ptQ').close();$('ptY').hidden=true;
 screen(p.quiet?'wait':'lobby');if(p.quiet)return;countdown()}
const playing=()=>!!G?.seats.some(s=>s.id===me.id);
function countdown(){const g=G,N=$('ptN');if(now()-g.t0>COUNT-300){if(!playing())screen('wait');return}N.hidden=false;N.innerHTML=`<span>30초 안에<br><i>${g.dark?'눈 감고 ':''}한반도</i>를 그리세요</span>`;beep(220,.3,.1,'square');
 [3,2,1].forEach((k,i)=>setTimeout(()=>{if(G!==g||!PT)return;N.innerHTML=`<b>${k}</b>`;beep(440,.14,.14,'square');try{navigator.vibrate?.(30)}catch{}},900*(i+1)))}
function beginDraw(){$('ptN').hidden=true;blind=!!G.dark;going=false;reset();rec=[];G.d0=now();document.body.classList.add('party');screen('draw');size();ui();ava();beep(880,.35,.14,'square')}
function endDraw(){if(!rec)return;shiftId++;rec=null;cur=null;pid=null;scratch(0);phase='party';document.body.classList.remove('party','drawing');$('ptD').hidden=true;$('ptI').replaceChildren()}
function ava(){const A=$('ptA');A.replaceChildren();G.seats.filter(s=>s.id!==me.id).forEach(s=>{const e=document.createElement('span'),c=document.createElement('canvas');c.width=88;c.height=100;const x=c.getContext('2d');x.translate(44,96);x.scale(.39,.39);critter(x,s.c);e.dataset.id=s.id;e.title=s.n;e.append(c);A.append(e)})}
function hud(){for(const e of $('ptA').children)e.className=finished(e.dataset.id)?'ok':''}
const packLog=()=>{const most=Math.min(90,Math.max(10,Math.floor(1200/rec.length)));return rec.slice(0,80).map(s=>{if(!Array.isArray(s))return Math.max(0,Math.round(s-G.d0));const q=s.length>most?thin(s,most):s,t0=q[0][2]??G.d0;let l=t0;return[Math.max(0,Math.round(t0-G.d0)),...q.flatMap(p=>{const t=p[2]??l,o=[Math.round(p[0]),Math.round(p[1]),Math.max(0,Math.round(t-l))];l=Math.max(l,t);return o})]})};
function submit(auto){if(!rec)return;if(auto&&cur&&pid!==null)up({pointerId:pid});if(!auto){if(cur)return;if(!strokes.length){toast('한 획이라도 그어야죠.');return}const g=strokes[0];if(Math.abs(area(resample(g,120)))<box(g).d**2*.05){toast('땅이 안 보여요. 테두리를 한 바퀴 둘러 주세요.');return}}
 shiftId++;const d={s:strokes.length?[wire(strokes[0],420),...strokes.slice(1,13).map(s=>wire(s,60))]:[],l:packLog(),a:auto?1:0,t:Math.round((now()-G.d0)/100),k:ink.slice(-12)};
 endDraw();D[me.id]=clip(d);net.send('d',{f:me.id,R,d},true);beep(auto?160:700,.25,.14,auto?'sine':'triangle');screen('wait');if(auto)note('시간 끝! 강제 제출했습니다.')}
/* 남이 보낸 그림은 숫자만, 정해진 양만 받는다 */
const nums=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e6);
function clip(d){if(!d||typeof d!=='object')return null;const s=(Array.isArray(d.s)?d.s:[]).slice(0,13).filter(a=>nums(a,900)&&a.length>=2&&a.length%2===0),l=(Array.isArray(d.l)?d.l:[]).slice(0,80).filter(a=>typeof a==='number'&&isFinite(a)||nums(a,400)&&a.length>=4&&a.length%3===1);return{s,l,a:d.a?1:0,t:Math.max(0,Math.min(600,d.t|0)),k:(Array.isArray(d.k)?d.k:[]).filter(x=>typeof x==='string').slice(0,12)}}
function got(id,d){if(D[id]||!G.seats.some(s=>s.id===id&&!s.b))return;D[id]=clip(d);if(!D[id]){delete D[id];return}if(scr==='draw'){hud();beep(980,.08,.05)}else if(scr==='wait')pop('다 그림!',...(spot_(id)||[0,0]));render()}
function take(o){if(o&&typeof o==='object')for(const[k,d]of Object.entries(o))if(!D[k]&&G.seats.some(s=>s.id===k)){const q=clip(d);if(q)D[k]=q}}
/* 먼저 끝낸 사람의 특권: 아직 그리는 친구 화면에 던진다 */
function throwInk(to){const c=2600-(now()-inkT);if(c>0){note(`장전 중. ${(c/1000).toFixed(1)}초`,700);return}inkT=now();net.send('ink',{f:me.id,R,to});splash(me.id,to)}
function splash(f,to){const s=G?.seats.find(q=>q.id===f),a=s&&CH[s.c];if(!a)return;if(to===me.id&&rec){ink.push(f);if($('ptI').children.length>1)return;const e=document.createElement('div');e.style.left=22+Math.random()*56+'%';e.style.top=30+Math.random()*42+'%';e.innerHTML=BLOB(a[3])+`<b>${esc(s.n)}<br>${a[2]} 투척</b>`;$('ptI').append(e);plop(true);try{navigator.vibrate?.(60)}catch{}setTimeout(()=>e.remove(),2300)}
 else if(scr==='wait')toss(f,to,1,BLOB(a[3]),a[2]+'!')}
/* 최후 변론: 다 그리고 나면 자기 그림을 보면서 변명을 적는다. 심사 때 캐릭터가 읽는다 */
const PLS=['그릴 땐 완벽했거든요','폰이 작아서 그래요','저 이과예요','손가락이 두꺼워서요','한국인 맞아요. 김치 먹어요','제 마음속 한반도예요','아니 진짜 다 알았는데','손이 미끄러졌어요','고양이가 밟았어요','이게 최신 지도예요','왼손으로 그렸어요','누가 귤 던졌잖아요','지구 온난화 때문입니다','1초만 더 있었으면…'];
function onAsk(){if(!G||G.q||SH)return;if(rec)submit(true);G.q=now();G.pl??={};if(!playing()||!D[me.id])return;const Y=$('ptY'),v=D[me.id];Y.style.setProperty('--t',PLEA_T+'ms');Y.querySelector('input').value='';Y.querySelector('div').replaceChildren(...mix(PLS).slice(0,4).map(t=>btn(t,'',()=>plead(t))));$('ptN').hidden=true;Y.hidden=false;render();beep(330,.3,.12,'square');setTimeout(()=>beep(440,.4,.12,'square'),160);
 requestAnimationFrame(()=>{const o=Y.querySelector('canvas'),w=o.clientWidth,h=o.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w||h<40)return;o.width=w*d;o.height=h*d;const c=o.getContext('2d');c.scale(d,d);mug(c,v,w/2,h/2,w-30,h-24,{})});
 const g=G;setTimeout(()=>{if(G===g&&!Y.hidden)plead(line_(Y.querySelector('input').value)||pick(PLS,'pls'))},PLEA_T-150)}
function plead(t){if(!G||$('ptY').hidden)return;$('ptY').hidden=true;document.activeElement?.blur?.();t=line_(t);G.pl[me.id]=t;net.send('pl',{f:me.id,R,t},true);beep(700,.2,.12,'triangle');render()}
/* 그림 한 장을 칸에 맞춰 그린다(정답 없이). 얼굴을 붙이면 그림이 살아난다 */
function mug(c,d,cx,cy,w,h,o){const e=exam(d),P=e.g?[...e.g,...e.ex.flat()]:retrace(d,e.m,1000).st.filter(s=>s.die==null).flatMap(s=>s.P);c.lineJoin=c.lineCap='round';if(!P.length){TX(c,'백지',cx,cy,Math.min(w,h)*.3,{s:INK});return null}const b=box(P),s=Math.min(w/Math.max(b.w,2),h/Math.max(b.h,2)),T=z=>[(z[0]-b.cx)*s+cx,(z[1]-b.cy)*s+cy],lw=o.lw||Math.max(2.5,s*.09);c.strokeStyle=K.coast;c.lineWidth=lw;
 if(e.g){const g=e.g.map(T);smooth(c,g);c.closePath();c.fillStyle=K.land;c.fill();c.stroke();for(const x of e.ex){const z=x.map(T);if(box(z).d<lw*2){c.beginPath();c.arc(z[0][0],z[0][1],lw,0,7);c.fillStyle=K.coast;c.fill()}else{smooth(c,z);c.closePath();c.fillStyle=K.land;c.fill();c.stroke()}}}
 else for(const q of retrace(d,e.m,1000).st)if(q.die==null&&q.P.length>1){smooth(c,q.P.map(T));c.stroke()}
 const f=spotFace(e);if(o.mood!=null&&f){const[x,y]=T(f);face(c,x,y,f[2]*s*.95,o.mood,o.t||0)}return{T,s,b,f}}
/* 얼굴 자리: 땅 안에서 가장 넓은 곳 */
function spotFace(e){if(e.f!==undefined)return e.f;if(!e.g)return e.f=null;const b=box(e.g),n=22;let m=null;for(let i=1;i<n;i++)for(let j=1;j<n;j++){const x=b.cx-b.w/2+b.w*i/n,y=b.cy-b.h/2+b.h*j/n;if(!inside(e.g,x,y))continue;let d=9;for(const q of e.g){const k=Math.hypot(q[0]-x,q[1]-y);if(k<d)d=k}const v=d-(y-b.cy)*.03;if(!m||v>m[3])m=[x,y,d,v]}return e.f=m}
function face(c,x,y,r,mood,t,look=0){const k=r*.36,bl=t%2700<120;c.save();c.translate(x,y);c.lineCap='round';c.strokeStyle=INK;c.lineWidth=Math.max(1.5,r*.075);for(const s of[-1,1]){const ex=s*r*.45,ey=-r*.16;if(bl){c.beginPath();c.moveTo(ex-k*.8,ey);c.lineTo(ex+k*.8,ey);c.stroke();continue}c.beginPath();c.arc(ex,ey,k,0,7);c.fillStyle='#fff';c.fill();c.stroke();c.beginPath();c.arc(ex+Math.cos(look)*k*.32*(mood===2?0:1),ey+(mood===1?k*.25:Math.sin(look)*k*.3),k*.5,0,7);c.fillStyle=INK;c.fill();if(mood===1){c.beginPath();c.moveTo(ex-k*1.1,ey-k*(s<0?1.05:1.6));c.lineTo(ex+k*1.1,ey-k*(s<0?1.6:1.05));c.stroke();const q=(t*.0011+(s>0?.5:0))%1;c.save();c.globalAlpha=1-q;c.fillStyle='#4fb3e8';c.beginPath();c.ellipse(ex+s*k*.3,ey+k*1.2+q*r*.8,r*.1,r*.16,0,0,7);c.fill();c.restore()}}
 c.beginPath();if(mood===1)c.arc(0,r*.66,r*.24,Math.PI*1.12,Math.PI*1.88);else if(mood===2){c.arc(0,r*.28,r*.3,.1*Math.PI,.9*Math.PI);c.closePath();c.fillStyle='#7c1420';c.fill()}else{c.moveTo(-r*.17,r*.44);c.lineTo(r*.17,r*.44)}c.stroke();c.restore()}
const waitTitle=()=>{if(!G)return'';if(G.q)return'변명 받는 중';const l=Math.max(0,Math.ceil((COUNT+DRAW_T-(now()-G.t0))/1000));return l>0&&G.seats.some(s=>!s.b&&!finished(s.id))?`${Math.min(30,l)}초 남음`:'심사위원 입장 중'};
const waitSub=()=>{const k=G?G.seats.filter(s=>!finished(s.id)).length:0;return!playing()?'구경 중. 심사는 같이 볼 수 있어요':G?.q?'친구들이 변명을 쥐어짜고 있어요':k?`${k}명이 아직 그리는 중`:'곧 심사를 시작합니다'};
let hot=0,rk='',mum=0,idle=0,asks=0,askT=0;function beatRoom(){if(!PT||!me)return;const n=now();
 if(ph==='lobby'&&n-idle>9e5){leave();$('how').textContent='오래 자리를 비워서 단체전 방에서 나왔어요.';return}
 /* 접속 목록에 없는데 소식도 끊긴 사람은 나간 것으로 본다 */for(const m of M.values())if(m!==me&&m.on&&!m.refs?.size&&n-m.seen>12000){m.on=false;m.off=n}
 /* 들어왔는데 방 소식을 못 받았으면 다시 묻는다 */if(first&&me.in&&net?.open&&asks<6&&people().some(m=>m!==me&&m.on)){if(!askT)askT=n+1200;else if(n>askT){askT=n+1500;fresh=n+1400;net.send('peek',{f:me.id,k:asks++})}}
 if(scr==='lobby'&&ph==='lobby'&&me.in&&n>mum){if(mum){const S=seats(),b=pick(S.filter(s=>s.b));if(b)talk(b.id,pick(MUM[b.c],b.c));else if(S.length===1)talk(me.id,pick(SOLO,'solo'))}mum=n+5500+Math.random()*4500}
 if(ph==='draw'&&G){const e=n-G.t0,p=playing();if(p&&!D[me.id]&&!rec&&e>=COUNT&&e<COUNT+DRAW_T-2500)beginDraw();else if(!p&&e>=COUNT&&scr==='lobby'){$('ptN').hidden=true;screen('wait')}else if(p&&!rec&&!D[me.id]&&e>=COUNT+DRAW_T-2500&&scr!=='wait'){$('ptN').hidden=true;screen('wait')}
  if(rec){const l=Math.max(0,Math.ceil((COUNT+DRAW_T-e)/1000));if($('ptK').textContent!==String(Math.min(30,l))){$('ptK').textContent=Math.min(30,l);$('ptD').classList.toggle('hot',l<=10);if(l<=10&&l>0&&hot!==l){hot=l;beep(l<=3?990:700,.07,.09,'square')}}if(e>=COUNT+DRAW_T)submit(true)}
  const live=G.seats.filter(s=>!s.b&&(s.id===me.id||M.get(s.id)?.on));
  /* 다 모이면 최후 변론, 그다음 심사. 방장이 맡고, 방장 폰이 멈춰 있으면 들어온 순서대로 3.5초씩 기다렸다 대신한다 */
  const all=e>COUNT+DRAW_T+GRACE||e>COUNT+2500&&live.length&&live.every(s=>D[s.id]),turn=(boss()?0:rank())*3500;
  if(me.in&&!SH&&all){if(!G.q){G.w??=n;if(n-G.w>600+turn){net.send('ask',{f:me.id,R},true);onAsk(0)}}else if(live.every(s=>G.pl?.[s.id])||n-G.q>PLEA_T+1200){G.w2??=n;if(n-G.w2>200+turn)launch()}}
  if(e>COUNT+DRAW_T+GRACE+PLEA_T+24000&&!SH){ph='lobby';screen('lobby');note('심사가 시작되지 않았어요. 다시 시작해 주세요.')}}
 const k=people().map(m=>m.id+m.on).join()+host()?.id;if(k!==rk||scr==='wait'||Object.values(fx).some(f=>f.till&&f.till<n+250&&f.till>n-600)){rk=k;render()}else if(scr==='draw')hud()}

/* ----- 심사 준비: 방장이 점수와 대사를 정해 모두에게 보낸다. 그림의 모양은 각자 같은 채점 코드로 계산한다 ----- */
const EX=new WeakMap();
function exam(d){let e=EX.get(d);if(e)return e;const px=d.s.map(a=>pts(a,10)),g=px[0];let r=null;if(g?.length>2&&Math.abs(area(resample(g,120)))>box(g).d**2*.05){try{r=judge(g,px.slice(1));if(!(r.b.iou>0)||!isFinite(r.score))r=null}catch{r=null}}
 const P=d.l.filter(Array.isArray).flatMap(a=>{const o=[];for(let i=1;i<a.length;i+=3)o.push([a[i],a[i+1]]);return o});let m=[.026,-4.9,-7];if(r)m=r.b.m;else if(P.length){const b=box(P),s=Math.min(7/Math.max(b.w,60),8.5/Math.max(b.h,60));m=[s,.4-b.cx*s,-b.cy*s]}
 e={r,m,open:g?isOpen(g):true,exo:px.slice(1).map(knot),g:r?r.g:null,ex:r?r.ex:[],score:r?r.score:0};EX.set(d,e);return e}
/* 동네별 추가 독설. n은 ‘이름+님’ */
const XL={함경도:{m:n=>[`제 앞발, ${n}이 가져갔죠?`],o:n=>[`${n} 덕분에 러시아어 배워요`]},압록강:{m:n=>[`${n}, 백두산이 언덕 됐어요`],o:n=>[`${n}, 남의 나라까지 그리셨어요`]},신의주:{m:n=>[`${n}, 저희 집 주소가 바다예요`],o:n=>[`${n}, 압록강 돌려주세요`]},'평양 앞바다':{m:n=>[`${n} 때문에 면이 다 불었어요`],o:n=>[`${n}이 제 육수 다 마셨어요`]},
 황해도:{m:n=>[`${n}이 제 낮잠 자리 지웠어요`],o:n=>[`${n}, 백령도가 왜 육지예요?`]},인천:{m:n=>['공항이 바다에 빠졌는데요',`${n}, 비행기 말고 잠수함 타세요`],o:n=>['월미도까지 지하철 뚫렸대요']},태안:{m:n=>[`${n}, 앞으로 꽃게탕 금지예요`],o:n=>[`${n}, 해수욕장이 논이 됐어요`]},목포:{m:n=>[`${n}, 땅끝이 아니라 땅이 끝났어요`],o:n=>['홍도까지 걸어서 5분이래요']},
 여수:{m:n=>[`${n}, 여수 밤바다 말고 그냥 바다요`],o:n=>['남해가 어디 갔어요?']},부산:{m:n=>[`마, ${n}! 부산 어디 갔노`,'우리 할매 집도 잠겼다 아이가'],o:n=>[`마, ${n}! 대마도는 와 붙였노`]},포항:{m:n=>[`호랑이가 ${n} 찾던데요. 꼬리 내놓으래요`],o:n=>['꼬리가 아니라 다리인데요']},강릉:{m:n=>[`${n}, 강릉 숙소 환불 안 돼요`],o:n=>['정동진에 바다가 없는데요']},원산:{m:n=>[`${n}, 여기 지나가다 허리 부러져요`],o:n=>['한반도가 야식을 먹었나 봐요']}};
function roasts(d,e,who,used){const n=who.n+'님',r=e.r,one=(a,k)=>{const l=a.filter(x=>!used.has(x)),v=(l.length?l:a)[Math.floor(Math.random()*(l.length||a.length))];used.add(v);return v},L=[],add=(w,k,q)=>L.push({p:w+Math.random()*1.2,w:k,...q}),any=a=>a[Math.floor(Math.random()*a.length)];
 if(!r)return[{w:'dokgull',c:null,z:0,fx:'텅',t:one(['여기 분명 나라가 있었는데요','땅이 없어서 계속 날고 있어요','앉을 데가 없어요. 다리 아파요','혹시 투명 한반도예요?']),h:'한반도 행방불명',b:1},{w:'tiger2',c:null,z:0,fx:'',t:one([`${n}, 5천 년 역사를 지우셨어요`,`${n}이 다 가져갔대요`,'빙하기도 이 정도는 아니었어요',`${n}, 단군 할아버지가 찾으세요`]),h:`${who.n}, 국토 전체 분실`,b:1}];
 const v=r.tier[1],food=Object.keys(FOOD).find(k=>v===`이건 ${k}입니다`),lk=r.like[0];
 if(food)add(9,FOOD[food][0],{c:null,fx:'찰칵',t:['어머, 우리 막내예요',`${n}, 우리 애 그려 줘서 고마워요`,'저 지금 거울 보는 줄 알았어요',FOOD[food][3]],h:`${food} 측 “우리 애 맞다”`,b:1});
 else if(r.tier[0]<=0&&v.includes('남한'))add(9,'tiger2',{c:[.5,-1.6],z:1.2,fx:'싹둑',t:[`제 상체, ${n}이 가져갔어요`,'북쪽은 다음 주에 배송되나요?'],h:'한반도, 절반만 도착',b:1});
 else if(r.tier[0]<=0||lk.v>r.b.iou&&r.score<60)add(8,'sat',{c:null,fx:'이민',t:[`여긴 ${lk.n}인데요. ${n} 여권 주세요`,`${n}, ${lk.n} 대사관에서 전화 왔어요`],h:`${lk.n} 지도로 확인`,b:1,gh:LIKE.findIndex(l=>l.n===lk.n)});
 if(!r.dok)add(6.4,'dokgull',{sg:'분실 신고',c:DOK,z:.5,fx:'휑',t:[`저 지금 ${n} 폰 위에 앉아 있어요`,`${n}, 독도 입국 금지입니다`,`${n}, 노래방에서 독도는 우리 땅 금지요`,...ISLE.dok.q],h:'독도가 지도에서 빠졌다',b:1});
 if(r.big)add(6,'harubang',{sg:'제주 대륙',c:JEP,z:.9,fx:'쭈욱',t:['저 혼자 대륙 됐는데요','한라산 입구까지 버스로 이틀이에요','제가 이렇게 넓은 데 살았나요?'],h:'제주도, 육지를 넘본다',b:1});else if(!r.jeju)add(5.6,'harubang',{sg:'실종 신고',c:JEP,z:.7,fx:'뿅',t:[`${n}, 먹은 귤 다 토해 내세요`,`${n}은 제주 항공권 검색 금지예요`,'저 빼고 찍은 단체 사진 같네요',...ISLE.jeju.q],h:'제주도가 사라졌다',b:1});
 for(const b of r.bad){const q=LOCAL[b.r.n],k=b.r.miss.includes(b.t[1])?'m':'o';add(3+(r.rate[b.r.n]||0)*5,q.who,{sg:k==='m'?any(['침수 지역','배 타세요','수심 50m','입수 금지']):any(['무단 매립','불법 확장','분양 중','신도시 예정']),c:b.r.c,z:b.r.r,fx:SFX[q[k][1]]||'헉',t:[...XL[b.r.n][k](n),...XL[b.r.n][k](n),...q[k].slice(3)],h:q[k][2],b:1})}
 if(r.asp>1.2)add(5,'tiger2',{c:null,fx:'퉁퉁',t:['저 이렇게 안 쪘거든요?','야식은 그린 사람이 먹었는데요'],h:`실제보다 ${Math.round((r.asp-1)*100)}% 뚱뚱`,b:1});else if(r.asp<.82)add(5,'tiger2',{c:null,fx:'홀쭉',t:['저 지금 종이 인형이에요','밥 좀 주세요. 바람에 날아가요'],h:`실제보다 ${Math.round((1-r.asp)*100)}% 홀쭉`,b:1});
 if(r.tilt)add(4.6,'sat',{c:null,fx:'삐딱',t:['저 우주에서 고개 돌리고 있어요',`${n}, 폰을 옆으로 들고 계셨죠?`],h:`${r.tilt>0?'오른쪽':'왼쪽'}으로 ${Math.abs(r.tilt)}도 기울었다`,b:1});
 if(e.open)add(4.4,'duck',{c:null,fx:'콸콸',t:['땅에 문이 열려 있어요. 바닷물 들어와요','테두리 닫고 다니세요. 추워요'],h:'해안선, 문 열어 놓고 외출',b:1});
 if(r.junk)add(5.2,'seal',{sg:'분양 중',c:e.ex.map(x=>{const b=box(x);return[b.cx,b.cy]}).find(p=>dist(p,JEP)>1.4&&!(p[0]>1.25&&p[1]>-2&&p[1]<2.15)&&!inside(r.g,...p))||null,z:.5,fx:'분양',t:[`${who.n}도가 생겼어요. 분양합니다`,`지도에 없는 섬, ${who.n}도입니다`],h:`새 섬 ‘${who.n}도’ 발견`,b:1});
 if(r.eggs.includes('dong'))add(6,'dokgull',{c:DOK,z:.5,fx:'감동',t:['동도 서도 나눠 찍은 거 봤어요. 눈물 나요'],h:'독도를 둘로 나눠 찍었다',b:0});
 /* 그리는 과정 목격담 */const un=d.l.filter(a=>typeof a==='number').length,st=d.l.filter(Array.isArray),g0=st.length?Math.round(st[0][0]/1000):0;let mx=0,e_=0;for(const a of st){mx=Math.max(mx,e_?a[0]-e_:0);e_=a[0];for(let i=3;i<a.length;i+=3)e_+=a[i]}
 if(un>1)add(5.2,'sat',{c:null,fx:'쓱싹',t:[`${un}번 지우는 거 위성에서 다 봤어요`,`지우개가 ${n}한테 사과받고 싶대요`,`${un}번 지우고 이게 최종본이에요?`],h:`되돌리기 ${un}회 적발`,b:1});
 if(g0>5)add(4.6,'sat',{c:null,fx:'멍…',t:[`${g0}초 동안 빈 화면만 보시던데요`,'첫 획 기다리다 한 바퀴 돌고 왔어요'],h:`첫 획까지 ${g0}초, 긴장한 기색 역력`,b:1});
 if(mx>5000)add(4.6,'sat',{c:null,fx:'일시정지',t:[`중간에 ${Math.round(mx/1000)}초 멈추셨죠? 검색했어요?`,'그리다가 한국 생각이 안 나셨나 봐요'],h:`작전 타임 ${Math.round(mx/1000)}초`,b:1});
 if(d.t&&d.t<90)add(5.4,'sat',{c:null,fx:'후다닥',t:[`${(d.t/10).toFixed(1)}초 만에 5천 년 역사를 끝냈어요`,'컵라면 뚜껑도 못 열 시간인데요',`${n}, 뒤에 누가 쫓아와요?`],h:`${(d.t/10).toFixed(1)}초 만에 제출`,b:1});
 const top=r.score>=80,good=REG.filter(q=>r.rate[q.n]<.16).sort((a,b)=>r.rate[a.n]-r.rate[b.n]).slice(0,3).map(q=>{const l=LOCAL[q.n];return{w:l.who,sg:'모범 해안',c:q.c,z:q.r,fx:'완벽',t:l.g[1],h:l.g[0],b:0}});
 if(top){add(9,'sat',{c:null,fx:'소름',t:[`${n}, 지도 보고 그렸죠?`,'제 사진 어디서 유출됐지?',`${n} 방 벽지가 한국지도래요`],h:'위성 사진과 구분 불가',b:0});add(7,'tiger2',{c:null,fx:'찰칵',t:['저 지금 거울 보는 줄 알았어요','프로필 사진으로 쓸게요'],h:'호랑이 본인 확인 완료',b:0})}
 L.sort((a,b)=>b.p-a.p);const o=[];for(const q of[...L,...good])if(o.length<2&&!o.some(x=>x.w===q.w))o.push(q);if(r.score>=60&&!top&&good[0]&&Math.random()<.4&&good[0].w!==o[0]?.w)o[1]=good[0];
 while(o.length<2)o.push({w:'bear',c:null,z:0,fx:'음',t:'할 말을 잃었습니다',h:'심사위원, 말문이 막혔다',b:1});
 /* 약한 것 먼저, 센 것 나중 */return o.reverse().map(({w,c,z,fx,t,h,b,gh,sg})=>({w,sg:sg||'',c:c?[+c[0].toFixed(2),+c[1].toFixed(2)]:null,z:z||0,fx,t:Array.isArray(t)?one(t):t,h,b,...(gh>=0?{gh}:{})}))}
function plea(d,e,id,used){const s=e.score,w=G.seats.find(q=>q.id===d.k[d.k.length-1]);let l;if(w&&s<80&&Math.random()<.75)l=[`${w.n}님이 ${CH[w.c]?.[2]||'귤'} 던졌잖아요`,d.k.length>1?`${CH[w.c]?.[2]||'귤'} ${d.k.length}번 맞았거든요?`:'화면이 안 보였어요'];else if(!e.r)l=['여백의 미예요','펜이 안 나왔어요','설치 미술인데요','마음으로 그렸어요'];else if(G.dark)l=['눈 감았잖아요!','눈 뜨면 잘 그려요','실눈 떴으면 이렇게 나왔겠어요?'];else if(s>=82)l=['지도 안 봤어요. 진짜로','그냥 그렸는데 이렇게 됐어요','지리 선생님, 보고 계시죠?'];else if(d.a)l=['30초가 너무 짧잖아요','1초만 더 있었으면…','다 그리려고 했는데 뺏겼어요'];else l=['그릴 땐 완벽했거든요','폰이 작아서 그래요','저 이과예요','손가락이 두꺼워서요','한국인 맞아요. 김치 먹어요','제 마음속 한반도예요','아니 진짜 다 알았는데','손이 미끄러졌어요'];
 const f=l.filter(x=>!used.has(x)),v=pick(f.length?f:l,'pl');used.add(v);return v}
const RB=['받아들이지 않습니다','심사위원단, 단체로 한숨','변호사가 먼저 퇴근했습니다','본인만 믿는 중입니다','그럴 줄 알았습니다','참고만 하겠습니다','손은 잘못이 없습니다','녹음은 해 두겠습니다'],RB2=['일단 믿어 드립니다','의심스럽지만 통과','반박할 수가 없습니다'];
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a};
function launch(){const bots={};for(const s of G.seats)if(s.b&&!D[s.id])D[s.id]=bots[s.id]=clip(botDraw());else if(!s.b&&!D[s.id]&&(s.id===me.id||M.get(s.id)?.on))D[s.id]=bots[s.id]=clip({s:[],l:[],a:1,t:300});
 const S=G.seats.filter(s=>D[s.id]);if(S.length<2){ph='lobby';screen('lobby');note('다들 도망갔어요. 다시 모아 주세요.');share_();return}
 const used=told,P={},rows=S.map(s=>({s,e:exam(D[s.id])})).sort((a,b)=>a.e.score-b.e.score||D[b.s.id].t-D[a.s.id].t),lo=rows[0].s.id,hi=rows[rows.length-1].s.id;
 for(const{s,e}of rows)P[s.id]={sc:e.score,ti:e.r?[e.r.tier[1],e.r.tier[2],e.r.tier[3]]:['백지 제출',['증거','인멸'],'한반도가 통째로 사라졌습니다.'],ro:roasts(D[s.id],e,s,used),pl:G.pl?.[s.id]||plea(D[s.id],e,s.id,used),rb:(z=>{const f=z.filter(x=>!used.has(x)),v=pick(f.length?f:z,'rb');used.add(v);return v})(e.score>=80&&s.id!==lo&&s.id!==hi?RB2:RB)};
 const fin=mix([lo,hi]),plan={ids:[...mix(S.map(s=>s.id).filter(i=>i!==lo&&i!==hi)),...fin],fin,lo,hi,P};const m={f:me.id,R,plan,D:bots};net.send('show',m,true);onShow(m)}
function cleanPlan(p){try{const ok=i=>G.seats.some(s=>s.id===i),T=(s,n=40)=>String(s??'').slice(0,n),ids=[...new Set(p.ids)].filter(ok);if(ids.length<2||!ids.includes(p.lo)||!ids.includes(p.hi)||p.lo===p.hi)return null;const P={};
 for(const i of ids){const q=p.P[i];P[i]={sc:Math.max(0,Math.min(100,+q.sc||0)),ti:[T(q.ti[0]),[T(q.ti[1][0],8),T(q.ti[1][1],8)],T(q.ti[2],60)],pl:line_(q.pl)||'할 말 없습니다',rb:T(q.rb),ro:q.ro.slice(0,2).map(r=>({w:has(CAST,r.w)?r.w:'bear',c:Array.isArray(r.c)&&isFinite(r.c[0])&&isFinite(r.c[1])?[+r.c[0],+r.c[1]]:null,z:Math.min(2,+r.z||0),fx:T(r.fx,6),t:T(r.t,50),h:T(r.h),b:r.b?1:0,sg:T(r.sg,8),gh:has(LIKE,r.gh)?+r.gh:-1}))};if(P[i].ro.length<2)return null}
 return{ids:[...ids.filter(i=>i!==p.lo&&i!==p.hi),...ids.filter(i=>i===p.lo||i===p.hi)],lo:p.lo,hi:p.hi,P}}catch{return null}}
function onShow(p){if(p.R!==R||SH||!G)return;take(p.D);const plan=cleanPlan(p.plan);if(!plan)return;endDraw();const miss=plan.ids.filter(i=>!D[i]);if(miss.length)net.send('need',{f:me.id,R,ids:miss},true);
 $('ptN').hidden=$('ptY').hidden=true;ph='show';SH={plan,by:p.f,t0:now()-(p.el||0),reel:null,seg:-1,D};SH.reel=reel(plan);const s=SH;(function next(i){if(SH!==s||i>=plan.ids.length)return;if(D[plan.ids[i]])exam(D[plan.ids[i]]);setTimeout(next,30,i+1)})(0);
 const tx=JSON.stringify(plan)+G.seats.map(s=>s.n).join('')+BET[G.bet]+SHOWTX;Promise.all([`400 40px "Black Han Sans"`,`800 40px "Gothic A1"`,`400 40px "Nanum Pen Script"`].map(f=>document.fonts.load(f,tx))).catch(()=>{});
 for(const q of Object.values(plan.P)){told.add(q.pl);told.add(q.rb);q.ro.forEach(r=>told.add(r.t))}floats=[];audio();screen('show');fitS()}
/* 봇의 그림: 진짜 해안선을 적당히 망가뜨린다 */
function botDraw(){const L=.2+Math.random()*1.15,spud=Math.random()<.14,sx=1+(Math.random()-.5)*.55*L,ro=(Math.random()-.5)*.4*L,f=[0,1,2,3].map(()=>Math.random()*7),base=spud?Array.from({length:60},(_,i)=>[Math.cos(i/60*6.283)*2.2,Math.sin(i/60*6.283)*3.1]):thin(REFS,L>.8?34:80),k0=Math.floor(Math.random()*base.length);
 const V=([x,y])=>{const a=Math.atan2(y,x),q=1+L*.15*(Math.sin(a*2+f[0])+Math.sin(a*3+f[1])*.8+Math.sin(a*5+f[2])*.5),X=x*q*sx,Y=y*q;return[(X*Math.cos(ro)-Y*Math.sin(ro))*42+185,(X*Math.sin(ro)+Y*Math.cos(ro))*42+330]};
 const g=resample([...base.slice(k0),...base.slice(0,k0)].map(V),150).map(p=>[p[0]+(Math.random()-.5)*2,p[1]+(Math.random()-.5)*2]),l=[];let t=700+Math.random()*3200;const seg=a=>{const o=[Math.round(t)];a.forEach((p,i)=>{const dt=i?Math.round(40+Math.random()*50):0;t+=dt;o.push(Math.round(p[0]),Math.round(p[1]),dt)});l.push(o)};
 if(Math.random()<.45){seg(g.slice(0,30).map((p,i)=>[p[0]+i*1.6,p[1]-i]));t+=900;l.push(Math.round(t));t+=700}
 const cut=60+Math.floor(Math.random()*50);seg(g.slice(0,cut));t+=600+Math.random()*3500;seg(g.slice(cut-1));const s=[g];for(const[p,q]of[[JEP,.75],[DOK,.55],[ULP,.2]])if(Math.random()<q){t+=500+Math.random()*900;const[x,y]=V(p),a=p===JEP?Array.from({length:14},(_,i)=>[x+Math.cos(i/13*6.4)*15,y+Math.sin(i/13*6.4)*8]):[[x,y]];seg(a);s.push(a)}
 return{s:s.map(a=>a.flatMap(p=>[Math.round(p[0]*10),Math.round(p[1]*10)])),l,a:0,t:Math.min(299,Math.round(t/100))}}
const SHOWTX='쓱싹…일시정지후다닥기각통과판사의최후변론일단변명제주대륙모범해안×이 중에 가짜 한국인이 있다용의자번심사지금부터시작합니다재생독설변명판정보류결승에서공개점수꼴찌1등아니면남은사람둘하나는진짜검거인증벌칙동안그린과정멍지움또시간끝강제제출급해짐한붓에끝냄초컷빈화면만봄지우개다닳음ㅋㅋㅋ헐인정우우~0123456789.%:“”()!?';

/* ===== QR 코드: 옆에 있는 친구는 빈자리를 카메라로 찍고 들어온다. 바이트 모드, 오류 정정 L, 버전 3~5(106자까지) ===== */
function qr(o,t){const B_=[...new TextEncoder().encode(t)],v=[3,4,5].find(v=>B_.length<=[53,78,106][v-3]);if(!v)return;const N=17+4*v,nd=[55,80,108][v-3],ne=[15,20,26][v-3],bits=[],put_=(x,n)=>{while(n--)bits.push(x>>n&1)};put_(4,4);put_(B_.length,8);B_.forEach(b=>put_(b,8));put_(0,Math.min(4,nd*8-bits.length));while(bits.length%8)bits.push(0);
 const d=[];for(let i=0;i<bits.length;i+=8)d.push(parseInt(bits.slice(i,i+8).join(''),2));for(let k=0;d.length<nd;k++)d.push(k%2?17:236);
 const E=[],L=[];for(let i=0,x=1;i<255;i++){E[i]=x;L[x]=i;x<<=1;if(x>255)x^=285}const mul=(a,b)=>a&&b?E[(L[a]+L[b])%255]:0;let g=[1];for(let i=0;i<ne;i++){const q=[...g,0];g.forEach((c,j)=>q[j+1]^=mul(c,E[i]));g=q}const r=[...d,...Array(ne).fill(0)];for(let i=0;i<nd;i++){const c=r[i];if(c)g.forEach((k,j)=>r[i+j]^=mul(k,c))}
 const code_=[...d,...r.slice(nd)].flatMap(b=>[7,6,5,4,3,2,1,0].map(i=>b>>i&1)),M_=Array.from({length:N},()=>Array(N).fill(null)),set=(x,y,k)=>{if(x>=0&&y>=0&&x<N&&y<N)M_[y][x]=k?1:0};
 for(const[a,b]of[[0,0],[N-7,0],[0,N-7]])for(let y=-1;y<8;y++)for(let x=-1;x<8;x++){const m=Math.max(Math.abs(x-3),Math.abs(y-3));set(a+x,b+y,m!==2&&m!==4)}for(let i=8;i<N-8;i++){set(i,6,i%2===0);set(6,i,i%2===0)}for(let y=-2;y<3;y++)for(let x=-2;x<3;x++)set(N-7+x,N-7+y,Math.max(Math.abs(x),Math.abs(y))!==1);
 const fmt=[];for(let i=0;i<6;i++)fmt.push([8,i]);fmt.push([8,7],[8,8],[7,8]);for(let i=5;i>=0;i--)fmt.push([i,8]);const fm2=[];for(let i=0;i<8;i++)fm2.push([N-1-i,8]);for(let i=6;i>=0;i--)fm2.push([8,N-1-i]);for(const[x,y]of[...fmt,...fm2])M_[y][x]=0;M_[N-8][8]=1;
 const free=[];for(let x=N-1,up=true;x>0;x-=2,up=!up){if(x===6)x--;for(let k=0;k<N;k++)for(const c of[x,x-1]){const y=up?N-1-k:k;if(M_[y][c]===null)free.push([c,y])}}
 const MK=[(x,y)=>(x+y)%2,(x,y)=>y%2,x=>x%3,(x,y)=>(x+y)%3,(x,y)=>((y>>1)+(x/3|0))%2,(x,y)=>x*y%2+x*y%3,(x,y)=>(x*y%2+x*y%3)%2,(x,y)=>((x+y)%2+x*y%3)%2];
 /* 같은 색이 길게 이어지지 않는 무늬를 고른다 */
 let best=null;MK.forEach((f,m)=>{const Q=M_.map(r=>[...r]);free.forEach(([x,y],i)=>Q[y][x]=(code_[i]||0)^(f(x,y)?0:1));let z=8|m;let e=z<<10;for(let i=4;i>=0;i--)if(e>>(i+10)&1)e^=0x537<<i;z=(z<<10|e)^0x5412;fmt.forEach(([x,y],i)=>Q[y][x]=z>>i&1);fm2.forEach(([x,y],i)=>Q[y][x]=z>>i&1);let bad=0;for(const G_ of[Q,Q[0].map((_,x)=>Q.map(r=>r[x]))])for(const r of G_){let n=1;for(let i=1;i<=N;i++){if(r[i]===r[i-1])n++;else{if(n>4)bad+=n-2;n=1}}}if(!best||bad<best[0])best=[bad,Q]});
 const k=8,q=3;o.width=o.height=(N+q*2)*k;const c=o.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,o.width,o.width);c.fillStyle='#0f2530';best[1].forEach((r,y)=>r.forEach((b,x)=>{if(b)c.fillRect((x+q)*k,(y+q)*k,k,k)}))}

/* ===== 심사: 모두의 화면에서 같은 시각에 도는 쇼. 시각 t(ms)만 주면 그 장면을 그린다. 가로 720, 세로 VH(화면 비율대로) ===== */
const svgI=s=>{const m=/<svg[^>]*viewBox="([^"]+)"[^>]*>[\s\S]*?<\/svg>/.exec(s),[, ,w,h]=m[1].split(' '),i=new Image();i.src='data:image/svg+xml,'+encodeURIComponent(m[0].replace('<svg',`<svg xmlns="http://www.w3.org/2000/svg" width="${w*3}" height="${h*3}"`));return i};
let IM=null;const art=()=>IM??={crown:svgI(CROWN),pot:svgI(POT),irwol:svgI(IRWOL),slum:svgI(SLUM)};
const TX=(c,s,x,y,z,o={})=>{const F=k=>c.font=`${o.w||400} ${k}px ${o.f||HAN}`;F(z);c.textAlign=o.a||'center';c.textBaseline='middle';if(o.max){const w=c.measureText(s).width;if(w>o.max)F(z=Math.floor(z*o.max/w))}if(o.s){c.lineJoin='round';c.lineWidth=o.lw||z*.24;c.strokeStyle=o.s;c.strokeText(s,x,y)}c.fillStyle=o.c||'#fff';c.fillText(s,x,y);return z};
const pic=(c,i,x,y,w,h)=>{if(i.complete&&i.naturalWidth)c.drawImage(i,x,y,w,h)};
/* 그리는 과정: 멍때린 시간은 줄이고 획은 그대로, 전체를 REP에 맞춘다. 지움·멍·급함은 자막으로 */
function retrace(d,m,REP){const V=(x,y)=>[x*m[0]+m[1],y*m[0]+m[2]],st=[],cap=[],gv=g=>Math.min(1500,g*.42),sec=g=>Math.round(g/1000);let last=0,vt=0,un=0,at=[.4,0];
 for(const a of d.l){if(typeof a==='number'){vt+=gv(Math.max(0,a-last));last=Math.max(last,a);const s=st.findLast?st.findLast(q=>q.die==null):[...st].reverse().find(q=>q.die==null);if(s){s.die=vt;un++;cap.push({v:vt,p:6+un*.2,t:un===1?'(지움)':un===2?'(또 지움)':un===3?'(지우개 다 닳음)':`(${un}번째 지움)`,at})}continue}
  const g=Math.max(0,a[0]-last),z=V(a[1],a[2]);if(!st.length&&g>2800)cap.push({v:vt+gv(g)*.35,p:5,t:`(${sec(g)}초 동안 빈 화면만 봄)`,at:z});else if(st.length&&g>2300)cap.push({v:vt+gv(g)*.3,p:4+g/3000,t:g>6000?`(${sec(g)}초째 멍. 살아 있나?)`:`(${sec(g)}초째 멍)`,at});else if(a[0]>25000&&!cap.some(q=>q.r))cap.push({v:vt+gv(g)+60,p:4.5,r:1,t:'(급해짐)',at:z});
  vt+=gv(g);let t=Math.max(last,a[0]);const P=[];for(let i=1;i<a.length;i+=3){const dt=a[i+2];t+=dt;vt+=Math.min(450,dt);const q=V(a[i],a[i+1]);P.push([q[0],q[1],vt])}st.push({P,die:null});last=t;at=P[P.length-1]}
 const live=st.filter(s=>s.die==null).length;if(d.a&&st.length)cap.push({v:vt,p:7,t:'(시간 끝. 강제 제출)',at});else if(d.t&&d.t<90)cap.push({v:vt,p:6.5,t:`(${(d.t/10).toFixed(1)}초 컷. 대충의 신)`,at});else if(live===1&&!un)cap.push({v:vt,p:3,t:'(한 붓에 끝냄)',at});
 const k=REP*.94/Math.max(300,vt);for(const s of st){for(const p of s.P)p[2]*=k;if(s.die!=null)s.die*=k}const o=[];for(const q of cap.sort((a,b)=>b.p-a.p)){q.v=Math.min(q.v*k,REP-420);if(o.length<3&&o.every(x=>Math.abs(x.v-q.v)>720))o.push(q)}return{st,cap:o.sort((a,b)=>a.v-b.v)}}
let floats=[];const told=new Set();
function reel(plan){const S=G.seats,bt=G.bet,dk=G.dark,DD=D,lolz={n:{},at:0},who=Object.fromEntries(S.map(s=>[s.id,s])),no=id=>S.findIndex(s=>s.id===id)+1,n=plan.ids.length,q=n<4?1.1:n<5?.98:.88,I=Math.round(720*q),RP=Math.round(3000*q),TR=460,RO=Math.max(1380,Math.round(1500*q)),PL=Math.round(2250*Math.max(.94,q)),PN=Math.round(PL*.6),VD=Math.max(1800,Math.round(1950*q)),HD=1100,LINE=3000,DU=[1800,1400,3700,2900,3000];
 const seg=[{k:'line',t:0,len:LINE}];let LEN=LINE;for(const id of plan.ids){const fin=id===plan.lo||id===plan.hi,len=I+RP+TR+RO*2+PL+(fin?HD:VD);seg.push({k:'p',id,fin,t:LEN,len});LEN+=len}const dl=DU.reduce((a,b)=>a+b);seg.push({k:'duel',t:LEN,len:dl});LEN+=dl;
 const A0=I,A1=A0+RP,A2=A1+TR,A3=A2+RO*2,A4=A3+PL,bank=new Map();
 const V=id=>{let v=bank.get(id);if(v)return v;const d=DD[id];if(!d)return{e:{g:null,ex:[],exo:[],m:[1,0,0]},b:{st:[],cap:[]},bb:box([...REF,DOK,JEP]),L:null};const e=exam(d),b=retrace(d,e.m,RP),pt_=b.st.filter(s=>s.die==null).flatMap(s=>s.P);v={e,b,bb:box([...REF,DOK,JEP,...(e.g||pt_)]),L:undefined,gh:undefined};bank.set(id,v);return v};
 /* 모자란 땅(빨간 빗금)·넘친 땅(주황) */
 const SC=62,X0=-6.5,Y0=-7.5,diff=v=>{if(v.L!==undefined)return v.L;if(!v.e.g)return v.L=null;const w=13.5*SC,h=15*SC,Q=p=>p.map(z=>[(z[0]-X0)*SC,(z[1]-Y0)*SC]),ref=Q(REF),g=Q(v.e.g);return v.L={miss:layer(w,h,1,c=>{path(c,ref);c.save();c.clip();c.globalAlpha=.22;c.fillStyle=K.red;c.fillRect(0,0,w,h);c.globalAlpha=1;c.strokeStyle=K.red;c.lineWidth=SC*.035;c.beginPath();for(let x=-h;x<w;x+=SC*.17){c.moveTo(x,h);c.lineTo(x+h,0)}c.stroke();c.restore();c.globalCompositeOperation='destination-out';path(c,g);c.fill()}),over:layer(w,h,1,c=>{path(c,g);c.fillStyle='#f0932b';c.fill();c.globalCompositeOperation='destination-out';path(c,ref);c.fill()})}};
 const map=(c,v,cam,cx,cy,o)=>{const s=cam.s,X=x=>(x-cam.x)*s+cx,Y=y=>(y-cam.y)*s+cy,Q=p=>p.map(z=>[X(z[0]),Y(z[1])]);c.lineJoin=c.lineCap='round';c.strokeStyle='#74c2da';c.lineWidth=Math.max(1.5,s*.03);c.beginPath();for(let x=-9;x<=10;x+=1.55){c.moveTo(X(x),Y(-14));c.lineTo(X(x),Y(14))}for(let y=-14;y<=14;y+=2){c.moveTo(X(-12),Y(y));c.lineTo(X(13),Y(y))}c.stroke();
  if(o.rep!=null){let pen=null;for(const st of v.b.st){if(!st.P.length||st.P[0][2]>o.rep||st.die!=null&&st.die<o.rep)continue;const p=st.P.filter(z=>z[2]<=o.rep);pen=p[p.length-1];const z=Q(p);if(z.length<2||box(z).d<4){c.beginPath();c.arc(z[0][0],z[0][1],Math.max(6,s*.09),0,7);c.fillStyle=K.coast;c.fill()}else{smooth(c,z);c.strokeStyle=K.coast;c.lineWidth=Math.max(6,s*.095);c.stroke()}}
   if(pen){c.save();c.translate(X(pen[0]),Y(pen[1]));c.rotate(.55);c.fillStyle='#ffe9c4';c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.moveTo(0,0);c.lineTo(-10,-22);c.lineTo(10,-22);c.closePath();c.fill();c.stroke();c.fillStyle=K.yel;c.fillRect(-10,-84,20,62);c.strokeRect(-10,-84,20,62);c.fillStyle='#ff8f9a';c.fillRect(-10,-98,20,14);c.strokeRect(-10,-98,20,14);c.restore()}return{X,Y,s}}
  if(v.e.g){const g=Q(v.e.g);smooth(c,g);c.closePath();c.fillStyle=K.land;c.fill();const L=o.out>0&&diff(v);if(L){c.save();c.globalAlpha=.8*o.out;c.drawImage(L.over,X(X0),Y(Y0),13.5*s,15*s);c.globalAlpha=o.out;c.drawImage(L.miss,X(X0),Y(Y0),13.5*s,15*s);c.restore()}
   c.strokeStyle=K.coast;c.lineWidth=Math.max(4,s*.08);smooth(c,g);if(!v.e.open)c.closePath();c.stroke();
   v.e.ex.forEach((e,i)=>{const z=Q(e),b=box(z);if(b.d<s*.16){c.beginPath();c.arc(b.cx,b.cy,Math.max(4,s*.09),0,7);c.fillStyle=K.coast;c.fill()}else{smooth(c,z);if(v.e.exo[i]!==1){c.fillStyle=K.land;c.fill()}if(!v.e.exo[i])c.closePath();c.lineWidth=Math.max(3.5,s*.06);c.stroke()}})}
  else for(const st of v.b.st){if(st.die!=null)continue;const z=Q(st.P);if(z.length>1){smooth(c,z);c.strokeStyle=K.coast;c.lineWidth=Math.max(4,s*.08);c.stroke()}}
  if(o.mood!=null&&v.e.g){const f=spotFace(v.e);if(f)face(c,X(f[0]),Y(f[1]),f[2]*s*.95,o.mood,o.t||0,o.look?Math.atan2(o.look[1]-f[1],o.look[0]-f[0]):Math.sin((o.t||0)*.0016)*3)}
  if(o.out>0){const z=Q(REF);path(c,z.slice(0,Math.max(2,Math.round(z.length*o.out))),o.out>=1);c.strokeStyle=K.red;c.lineWidth=Math.max(3.5,s*.055);c.stroke();path(c,Q(JEJU));c.stroke();for(const p of[ULP,DOK]){c.beginPath();c.arc(X(p[0]),Y(p[1]),Math.max(4,s*.075),0,7);c.fillStyle=K.red;c.fill()}}
  if(o.gh>=0&&v.e.g){v.gh??=move(LIKE[o.gh].p,fit(resample(LIKE[o.gh].p,200),target(v.e.g)).m);path(c,Q(v.gh));c.save();c.globalAlpha=o.ga*.45;c.fillStyle='#7b5cd6';c.fill();c.globalAlpha=o.ga;c.strokeStyle='#5a3cc0';c.lineWidth=5;c.stroke();c.restore()}
  return{X,Y,s}};
 const yap=(t,s)=>{const d=[...s].length*78;return t>0&&t<d?Math.abs(Math.sin(t/48))*(.5+.5*Math.abs(Math.sin(t/131))):0};
 /* 말풍선: 왼쪽 아래 인물 옆 */
 const bubble=(c,s,k,by,x0=258)=>{if(k<=0)return;c.save();c.font=`400 50px ${HAN}`;const l=wrapK(c,s,400),w=Math.max(...l.map(z=>c.measureText(z).width))+56,h=l.length*60+38,x=Math.min(x0,720-22-w),y=by-66-h;c.translate(x,y+h);c.scale(k,k);c.translate(-x,-y-h);c.lineJoin='round';const tail=()=>{c.beginPath();c.moveTo(x+18,y+h-46);c.lineTo(x-24,y+h+18);c.lineTo(x+62,y+h-12);c.closePath()};c.strokeStyle=INK;c.lineWidth=12;rrect(c,x,y,w,h,24);c.stroke();tail();c.stroke();c.fillStyle='#fff';c.fill();rrect(c,x,y,w,h,24);c.fill();l.forEach((z,i)=>TX(c,z,x+28,y+51+i*60,50,{a:'left',c:INK}));c.restore()};
 const lower=(c,y,tag,h,u,bg=K.red)=>{const k=eo(u/180);c.fillStyle='#fff';c.fillRect(0,y,720*k,88);c.fillStyle=bg;c.fillRect(0,y,132*k,88);if(k>.7){TX(c,tag,66,y+46,46,{max:112});TX(c,h,152,y+46,50,{a:'left',c:INK,max:548})}};
 const stampAt=(c,x,y,R,s,k)=>{if(k<=0)return;R*=1+(1-k)*1.6;c.save();c.translate(x,y);c.rotate(-.21);c.globalAlpha=k;c.fillStyle='#fffdf6';c.beginPath();c.arc(0,0,R*1.08,0,7);c.fill();c.strokeStyle=K.red;c.lineWidth=R*.09;c.beginPath();c.arc(0,0,R,0,7);c.stroke();c.lineWidth=R*.03;c.beginPath();c.arc(0,0,R*.86,0,7);c.stroke();const z=R*(Math.max(...s.map(x=>x.replace(' ','').length))>2?.5:.62);TX(c,s[0],0,-R*.27,z,{c:K.red});TX(c,s[1],0,R*.34,z,{c:K.red});c.restore()};
 const petals=(c,t,H,col)=>{for(let i=0;i<30;i++){const p=(t*.00028+i*.137)%1;c.save();c.translate((i*97)%720+Math.sin(t*.003+i)*20,-20+p*(H+40));c.rotate(t*.004+i);c.fillStyle=col[i%col.length];c.beginPath();c.ellipse(0,0,10,6,0,0,7);c.fill();c.restore()}};
 /* 방청석: 나머지 사람들. 이미 채점된 사람은 점수표를 단다 */
 const seen=t=>new Set(seg.filter(s=>s.k==='p'&&!s.fin&&t>=s.t+A4+700).map(s=>s.id)),slot={};
 const aud=(c,t,y,skip,fun)=>{const L=S.filter(s=>s.id!==skip),w=Math.min(132,700/L.length),x0=360-w*(L.length-1)/2,ok=seen(t),low=[...ok].sort((a,b)=>plan.P[a].sc-plan.P[b].sc)[0];c.fillStyle='#0b3558';c.fillRect(0,y-46,720,400);c.fillStyle='#164f7d';c.fillRect(0,y-46,720,8);
  L.forEach((s,i)=>{const x=x0+i*w,rx=floats.find(f=>f.id===s.id&&now()-f.at<600),f=Math.max(fun*(.55+.45*Math.sin(t*.02+i*2)),rx?1:0),j=f>.1?Math.abs(Math.sin(t*.014+i*1.3))*20*Math.min(1,f+.2):Math.sin(t*.004+i)*1.5;slot[s.id]=[x,y-108];c.save();c.translate(x,y-j);const z=Math.min(.52,w/215);c.scale(z,z);critter(c,s.c,f>.1?.4+.6*Math.abs(Math.sin(t*.03+i)):0,(t+i*600)%2400<100);if(s.id===low&&n>3)pic(c,art().pot,-88,-256,176,137);c.restore();TX(c,s.n,x,y+20,23,{f:GO,w:800,max:w-8,c:s.id===me.id?K.yel:'#fff'});if(ok.has(s.id)){c.fillStyle=s.id===low?K.red:INK;rrect(c,x-37,y+35,74,30,6);c.fill();TX(c,plan.P[s.id].sc.toFixed(1),x,y+51,24)}})};
 const rxs=c=>{const T_=now();floats=floats.filter(f=>T_-f.at<(f.k===3?1900:1300));for(const f of floats){const p=(T_-f.at)/1300,[x,y]=slot[f.id]||[90,150];if(f.k===3){f.x??=150+Math.random()*420;f.y??=.2+Math.random()*.3;const u=(T_-f.at)/380,X=f.x,Y=f.y*VH;c.save();if(u<1){c.translate(x+(X-x)*u,y+(Y-y)*u-Math.sin(u*Math.PI)*170);c.rotate(u*9);const z=1.5-u*.5;c.scale(z,z);c.fillStyle='#ff9a1f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(0,0,30,0,7);c.fill();c.stroke();c.fillStyle='#5aa845';c.beginPath();c.ellipse(9,-31,14,7,-.5,0,7);c.fill();c.stroke()}else{const q=(u-1)/4;c.globalAlpha=1-c01((q-.5)/.5);c.translate(X,Y+q*46);const z=spring((u-1)*2);c.scale(z,z*(1+q*.3));c.rotate(f.at%6);c.fillStyle='#ff9a1f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();for(let i=0;i<=16;i++){const a=i/16*6.283,r=i%2?34:58+(i*7+Math.floor(f.at))%20;c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.stroke();c.fill();c.fillStyle='#ffd29a';c.beginPath();c.arc(-6,-6,16,0,7);c.fill()}c.restore();continue}c.save();c.globalAlpha=1-Math.max(0,(p-.6)/.4);c.translate(Math.max(70,Math.min(650,x+Math.sin(f.at)*26)),y-p*150);c.rotate(Math.sin(f.at*1.7)*.2);const z=spring(p*5);c.scale(z,z);TX(c,RX[f.k],0,0,46,{s:INK,c:[K.yel,'#fff','#7ee081'][f.k]});c.restore()}};
 const wall=(c,VH)=>{c.fillStyle='#e6dcc3';c.fillRect(0,0,720,VH);for(let i=0,y=120;y<VH;y+=74,i++){c.fillStyle=i%2?'#0f253055':'#0f2530';c.fillRect(0,y,720,i%2?3:5);if(!(i%2))for(const x of[46,674])TX(c,String(200-i*5),x,y-20,28,{f:GO,w:800,c:'#0f253099'})}};

 function line(c,u,VH){wall(c,VH);const rows=n<4?1:2,per=Math.ceil(S.length/rows),z=Math.min(1.15,660/per/205),order=Math.floor(u<1900?u/(u<1000?190:120):0)%S.length;
  S.forEach((s,i)=>{const r=Math.floor(i/per),k=Math.min(per,S.length-r*per),x=360+(i%per-(k-1)/2)*(680/per),y=VH*(rows<2?.7:r?.86:.56),q=spring((u-i*70)/300);c.save();c.translate(x,y+(1-q)*300);c.save();c.scale(z,z);critter(c,s.c,0,(u+i*300)%1200<110);c.restore();c.fillStyle=INK;rrect(c,-94,-8,188,62,8);c.fill();TX(c,s.n,0,25,34,{max:172,c:s.id===me.id?K.yel:'#fff'});c.restore();if(u>400&&u<1900&&i===order){c.save();c.globalCompositeOperation='multiply';const g=c.createRadialGradient(x,y-90,70,x,y-90,300);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#33405e');c.fillStyle=g;c.fillRect(0,0,720,VH);c.restore()}});
  if(u>1900){c.fillStyle='#0c2233d0';c.fillRect(0,0,720,VH)}
  const p=spring((u-120)/380);c.save();c.translate(360,VH*.14);c.scale(p,p);TX(c,'이 중에',0,-44,62,{s:INK});TX(c,'가짜 한국인이 있다',0,36,82,{s:INK,c:K.yel,max:680});c.restore();
  if(u>1900){const p=spring((u-1900)/320);c.save();c.translate(360,VH*.5);c.scale(p,p);TX(c,'지금부터',0,-46,60);TX(c,'심사를 시작합니다',0,44,86,{max:680});c.restore()}}

 function one(c,t,g,VH){const u=t-g.t,id=g.id,s=who[id],P=plan.P[id],v=V(id),TOP=132,LT=VH-352,AU=VH-150,mh=LT-TOP,cy=TOP+mh/2,HOME={x:v.bb.cx,y:v.bb.cy,s:Math.min(660/v.bb.w,(mh-34)/v.bb.h)},s2=Math.min(HOME.s,(mh-250)/v.bb.h),TALK={x:v.bb.cx-24/s2,y:v.bb.cy+112/s2,s:s2};
  const ri=u>=A2&&u<A3?Math.floor((u-A2)/RO):-1,ru=ri>=0?(u-A2)-ri*RO:0,ro=ri>=0?P.ro[ri]:null;
  /* 카메라: 독설 때 그 동네로 */
  const at=r=>r?.c?{x:r.c[0]+.4,y:r.c[1]+.5,s:HOME.s*1.75}:TALK,L=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,s:a.s*(b.s/a.s)**k});let cam=HOME;if(ri>=0)cam=L(ri?at(P.ro[0]):HOME,at(ro),eo(ru/380));else if(u>=A4)cam=L(TALK,HOME,eo((u-A4)/300));else if(u>=A3)cam=L(at(P.ro[1]),TALK,eo((u-A3)/380));
  let sk=0;if(ri>=0&&ru>330&&ru<620)sk=Math.exp(-(ru-330)/90)*13;if(!g.fin&&u>A4+640&&u<A4+1100)sk=Math.exp(-(u-A4-640)/110)*20;if(calm)sk=0;
  c.save();c.translate(Math.sin(u*.11)*sk,Math.cos(u*.093)*sk);c.fillStyle=K.sea;c.fillRect(-30,0,780,VH);c.save();c.beginPath();c.rect(-30,TOP,780,mh);c.clip();
  const rep=u<A1?Math.max(0,u-A0):null,m=map(c,v,cam,360,cy,{rep,out:u>=A1?eio((u-A1)/TR):0,gh:ro?.gh??-1,ga:c01((ru-350)/200),mood:u<A1+250?null:ro?ru>420?ro.b?1:2:0:u<A3+PN?0:u<A4+640||g.fin?1:P.sc>=70?2:1,t:u,look:ro?.c});
  if(rep!=null){for(const q of v.b.cap){const w=rep-q.v;if(w>-60&&w<950){const k=spring((w+60)/220),x=Math.max(230,Math.min(490,m.X(q.at[0]))),y=Math.max(TOP+60,Math.min(LT-60,m.Y(q.at[1])-70));c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.04);TX(c,q.t,0,0,54,{f:PEN,s:'#fff',c:K.red,lw:14,max:560});c.restore()}}
   if(!v.b.st.length&&u>A0+500)TX(c,'(아무것도 안 그림)',360,cy,60,{f:PEN,s:'#fff',c:K.red,lw:14})}
  if(ro&&ru>300){if(ro.c&&ro.z){c.strokeStyle=ro.b?K.red:'#1f8a5f';c.lineWidth=11;c.save();c.globalAlpha=c01((ru-300)/120);ringMark(c,m.X(ro.c[0]),m.Y(ro.c[1]),ro.z*cam.s*.85*(1+.6*(1-eo((ru-300)/200))));c.restore()}
   if(ro.sg&&ro.c&&ru>560){const k=spring((ru-560)/300),x=m.X(ro.c[0]),y=m.Y(ro.c[1]);c.save();c.translate(x,y+34);c.scale(k,k);c.rotate(-.05);c.fillStyle='#8a5a33';c.strokeStyle=INK;c.lineWidth=5;c.fillRect(-8,-40,16,74);c.strokeRect(-8,-40,16,74);c.font=`400 42px ${HAN}`;const w=c.measureText(ro.sg).width+40;c.fillStyle='#ffe9b8';rrect(c,-w/2,-104,w,68,8);c.fill();c.stroke();TX(c,ro.sg,0,-68,42,{c:ro.b?K.red:'#1f8a5f'});c.restore()}
   if(ro.fx){const k=spring((ru-360)/280),x=ro.c?Math.max(170,Math.min(550,m.X(ro.c[0])+(ro.c[0]>.6?-1:1)*170)):520,y=ro.c?Math.max(TOP+70,m.Y(ro.c[1])-ro.z*cam.s*.8-64):TOP+110;c.save();c.translate(x,y);c.rotate(-.12);c.scale(k,k);TX(c,ro.fx,0,0,94,{s:INK,lw:22,c:ro.b?'#fff':K.yel});c.restore()}}
  c.restore();
  /* 말하는 사람: 동네 주민, 그다음엔 본인 */
  const say=(kind,tx,w,big)=>{const ta=yap(w-190,tx),pop=spring((w-20)/360);if(w<0)return;c.save();c.beginPath();c.rect(0,0,720,LT+4);c.clip();c.translate(132,LT+4+(1-pop)*250-ta*7);c.rotate(Math.sin(w*.006)*.035);const z=/sat|crab/.test(kind)?.84:1.1;c.scale(z,z);critter(c,kind,ta,w%1700>1580);if(big)for(let i=0;i<3;i++){const p=(w*.0013+i*.33)%1;c.globalAlpha=1-p;c.fillStyle='#bfe9ff';c.strokeStyle=INK;c.lineWidth=4;const x=[-74,78,-60][i],y=-170+p*90;c.beginPath();c.moveTo(x,y-18);c.quadraticCurveTo(x+13,y+4,x,y+9);c.quadraticCurveTo(x-13,y+4,x,y-18);c.fill();c.stroke()}c.restore();bubble(c,tx,spring((w-150)/330),LT)};
  if(ro)say(CAST[ro.w][0],ro.t,ru-200);else if(u>=A3&&u<A4){say(s.c,P.pl,u-A3,1);if(u>A3+PN)stampAt(c,585,LT-104,88,P.sc>=80&&!g.fin?['일단','통과']:['변명','기각'],c01((u-A3-PN)/130))}
  /* 위: 누구를 심사하나 */
  c.fillStyle=K.navy;c.fillRect(-30,-30,780,TOP+30);c.fillStyle=K.yel;c.fillRect(-30,TOP-7,780,7);c.save();c.beginPath();c.rect(0,0,170,TOP-7);c.clip();c.translate(78,TOP-4);c.scale(.6,.6);critter(c,s.c,0,u%2100<100);c.restore();slot[id]=[78,150];
  TX(c,`용의자 ${no(id)}번`,158,34,28,{a:'left',f:GO,w:800,c:K.yel});TX(c,s.n,156,83,60,{a:'left',max:360});const k_=plan.ids.indexOf(id)+1,done=!g.fin&&u>A4+640;TX(c,done?P.sc.toFixed(1)+'%':rep!=null?(DD[id]?(Math.min(1,rep/RP)*(DD[id].t/10)).toFixed(1):'0.0')+'초':`${k_}/${n}`,696,74,done?58:46,{a:'right',c:done?'#ff8d8b':'#fff'});
  /* 아래 자막 */
  if(u<A1)lower(c,LT,'재생',dk?'눈 감고 그린 과정':'그린 과정',u-A0+200);else if(u<A2)lower(c,LT,'대조','빨간 선이 진짜 한반도',u-A1);else if(ro)lower(c,LT,ro.b?'속보':'단독',ro.h,ru,ro.b?K.red:'#1f8a5f');else if(u<A3+PN)lower(c,LT,'변명',`${s.n}의 최후 변론`,u-A3,'#3a4a63');else if(u<A4)lower(c,LT,'판사',P.rb,u-A3-PN);
  const lol=lolz.n[id]||0;if(lol&&rep==null||lol>2){const k=1+.5*Math.exp(-(now()-lolz.at)/120);c.save();c.translate(696,TOP+44);c.scale(k,k);TX(c,'ㅋ×'+lol,0,0,46,{a:'right',s:INK,c:K.yel});c.restore()}
  const w=u-A4;let fun=0;if(ri>=0&&ru>500||u>A3+PN&&w<0)fun=.8;
  if(w>=0){c.fillStyle=`rgba(12,34,51,${.62*c01(w/200)})`;c.fillRect(-30,TOP,780,mh);
   if(g.fin){lower(c,LT,'보류','점수는 마지막에 공개합니다',w,'#0047a0');const p=spring(w/300);c.save();c.translate(360,cy-30);c.scale(p,p);TX(c,'점수 보류',0,-36,110,{s:INK});TX(c,'1등 아니면 꼴찌',0,62,70,{s:INK,c:K.yel});c.restore()}
   else{const h=w>640,val=h?P.sc:P.sc*eio(w/620),z=h?1+.45*Math.max(0,1-(w-640)/170):1;c.save();c.translate(360,cy-60);c.scale(z,z);TX(c,'한국인일 확률',0,-112,46,{s:INK});TX(c,(h?P.sc:val).toFixed(1)+'%',0,0,150,{s:'#fff',lw:26,c:K.red});c.restore();if(h){const p=spring((w-820)/300);c.save();c.translate(360,cy+82);c.scale(p,p);TX(c,P.ti[0],0,0,64,{s:INK,c:K.yel,max:680});c.restore();stampAt(c,590,cy-190,84,P.ti[1],c01((w-980)/130));fun=1;lower(c,LT,'판정',`“${P.ti[2]}”`,w-640)}else lower(c,LT,'판정','두구두구두구',w)}}
  aud(c,t,AU,id,fun);
  if(u<I){/* 등장 */const k=c01(u/160)*(1-c01((u-I+170)/170));c.fillStyle=`rgba(12,34,51,${.86*k})`;c.fillRect(-30,0,780,VH);const p=spring(u/300);c.save();c.globalAlpha=k;c.translate(360,VH*.46);c.scale(p,p);c.save();c.translate(0,40);c.scale(1.5,1.5);critter(c,s.c,0);c.restore();TX(c,`용의자 ${no(id)}번`,0,-300,48,{c:K.yel});TX(c,s.n,0,118,104,{s:INK,max:660});c.restore()}
  c.restore()}

 /* 명패: 그림과 이름, 점수 */
 const plate=(c,id,y,col,mood,t)=>{const P=plan.P[id];c.fillStyle=INK;rrect(c,70,y,580,176,12);c.fill();c.strokeStyle=col;c.lineWidth=6;c.stroke();c.save();rrect(c,82,y+12,150,152,8);c.clip();c.fillStyle=K.sea;c.fillRect(82,y+12,150,152);mug(c,DD[id]||{s:[],l:[]},157,y+88,120,136,{lw:5,mood,t});c.restore();TX(c,who[id].n,252,y+52,58,{a:'left',max:384});TX(c,P.sc.toFixed(1)+'%',252,y+104,46,{a:'left',c:K.yel});TX(c,P.ti[0],252,y+146,32,{a:'left',max:384})};
 function duel(c,t,g,VH){let u=t-g.t;const[a,b]=plan.ids.slice(-2),F=[a,b],lo=plan.P[plan.lo].sc,hi=plan.P[plan.hi].sc;
  if(u<DU[0]){c.fillStyle='#0047a0';c.fillRect(0,0,720,VH);c.fillStyle='#cd2e3a';c.beginPath();c.moveTo(720,0);c.lineTo(720,VH);c.lineTo(0,VH);c.lineTo(0,VH*.62);c.lineTo(720,VH*.36);c.closePath();c.fill();F.forEach((id,i)=>{const s=who[id],q=eo((u-i*150)/360),x=(i?520:200)+(i?1:-1)*(1-q)*500,y=VH*(i?.78:.38);c.save();c.translate(x,y+Math.sin(u*.012+i*2)*8);c.scale(1.35,1.35);critter(c,s.c,.3*Math.abs(Math.sin(u*.02+i)));c.restore();TX(c,s.n,x,y+52,62,{s:INK,max:400})});TX(c,'VS',360,VH*.505,110*Math.min(1.2,spring((u-300)/300)),{s:'#fff',lw:22,c:INK});const p=spring((u-150)/320);c.save();c.translate(360,VH*.1);c.scale(p,p);TX(c,'남은 사람 둘',0,0,84,{s:INK});c.restore();if(u>650){const p=spring((u-650)/320);c.save();c.translate(360,VH*.91);c.scale(p,p);TX(c,'하나는 1등, 하나는 꼴찌',0,0,66,{s:INK,c:K.yel,max:690});c.restore()}return}
  u-=DU[0];const w=u-DU[1];
  if(w<DU[2]){c.fillStyle=K.navy;c.fillRect(0,0,720,VH);const hot=w>1900&&w<2850,go=w>=2850;TX(c,go?'나왔습니다':hot?'둘 중 하나는 여기까지':'점수 공개',360,70,hot?60:66,{c:K.yel,max:690});
   F.forEach((id,i)=>{const s=who[id],v=V(id),x=i*360,ty=130,mh=VH-130-420,win=id===plan.hi,cam={x:v.bb.cx,y:v.bb.cy,s:Math.min(330/v.bb.w,(mh-20)/v.bb.h)},q=eo((u-i*120)/380);c.save();c.translate((i?1:-1)*(1-q)*380+(hot&&!calm?Math.sin(u*.09+i)*3.5:0),0);c.save();c.beginPath();c.rect(x+7,ty,346,mh);c.clip();c.fillStyle=K.sea;c.fillRect(x,ty,360,mh);map(c,v,cam,x+180,ty+mh/2,{out:eio((u-450)/700),mood:go?win?2:1:hot?1:0,t:u});c.restore();c.strokeStyle=go?win?K.yel:'#5b6670':'#fff';c.lineWidth=6;c.strokeRect(x+7,ty,346,mh);
    const val=w<0?0:lo<15&&!go?(Math.floor(w/(w<1900?60:150))*37+i*53+7)%97:w<1900?lo*(1-(1-w/1900)**2.2):!go?lo:win?lo+(hi-lo)*eo((w-2850)/480):lo,z=go&&win?1+.35*Math.max(0,1-(w-2850)/260):1,y=ty+mh+74;c.save();c.translate(x+180,y);c.scale(z,z);TX(c,val.toFixed(1)+'%',0,0,go&&win?104:88,{c:go?win?K.yel:'#8fa3ad':'#fff',max:330});c.restore();TX(c,s.n,x+180,y+78,46,{max:330});
    c.save();c.translate(x+180,y+296-(go&&win?Math.abs(Math.sin(w*.012))*34:0));if(go&&!win)c.rotate(.5*eo((w-2900)/300));c.scale(.82,.82);critter(c,s.c,go&&win?.9:hot?.25+.2*Math.sin(u*.04+i):0);c.restore();if(go&&!win){c.fillStyle='#0c223388';c.fillRect(x+7,ty,346,mh);if(w>3050){c.save();c.translate(x+180,ty+mh/2);c.rotate(-.2);const p=spring((w-3050)/260);c.scale(p,p);TX(c,'꼴찌',0,0,120,{s:'#fff',c:K.red,lw:24});c.restore()}}c.restore()});return}
  const d=w-DU[2],im=art();
  if(d<DU[3]){const s=who[plan.lo],P=plan.P[plan.lo];c.fillStyle='#d8c48c';c.fillRect(0,0,720,VH);pic(c,im.slum,0,0,720,VH);const by=VH*.7,p=spring(d/320);c.save();c.translate(360,by+(1-p)*300);const sob=Math.abs(Math.sin(d*.008));c.scale(2.05,2.05*(1-sob*.03));critter(c,s.c,.35+.4*sob,d%900<480);const pd=c01((d-380)/200);pic(c,im.pot,-92,-262-(1-pd)*300,184,143);for(let i=0;i<4;i++){const p=(d*.0011+i*.25)%1;c.globalAlpha=1-p;c.fillStyle='#8fd0f2';c.beginPath();c.ellipse((i%2?-1:1)*(34+p*40),-120+p*110,7,11,0,0,7);c.fill()}c.restore();
   /* 철창 */const br=eo((d-900)/260);if(br>0){const h=VH*.62*br;for(let x=60;x<720;x+=100){c.fillStyle=INK;c.fillRect(x-14,VH*.2,28,h);c.fillStyle='#8b98a0';c.fillRect(x-9,VH*.2,18,h);c.fillStyle='#c7d0d4';c.fillRect(x-6,VH*.2,5,h)}for(const y of[VH*.2,VH*.2+h]){c.fillStyle=INK;c.fillRect(0,y-16,720,32);c.fillStyle='#8b98a0';c.fillRect(0,y-11,720,22)}}
   const q=c01((d-120)/160);c.save();c.translate(360,VH*.105);c.rotate(-.03);const z=1+(1-q)*1.4;c.globalAlpha=q;c.scale(z,z);TX(c,'가짜 한국인 검거',0,0,96,{s:'#fff',c:K.red,lw:24,max:690});c.restore();
   plate(c,plan.lo,by+6,'#fff',1,d);
   const bk=eo((d-1250)/260);if(bk>0){c.fillStyle=K.yel;c.fillRect(720*(1-bk),VH*.89,720,96);TX(c,`벌칙: ${BET[bt]}`,360+720*(1-bk),VH*.89+50,54,{c:INK,max:690})}
   if(d%500<250&&d<1500){c.fillStyle='#ff3b3b2e';c.fillRect(0,0,720,VH)}return}
  const e=d-DU[3],s=who[plan.hi],P=plan.P[plan.hi],h=Math.abs(Math.sin(e*.0048)),by=VH*.7;c.fillStyle='#24587f';c.fillRect(0,0,720,VH);pic(c,im.irwol,0,0,720,VH);c.fillStyle='#d92f2f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(622,VH*.25,48,0,7);c.fill();c.stroke();c.fillStyle='#fffdf0';c.beginPath();c.arc(98,VH*.25,48,0,7);c.fill();c.stroke();petals(c,e,VH,['#ffd3dc','#fff','#f7a3b5',K.yel]);
  c.save();c.translate(360,by-h*60);c.rotate(Math.sin(e*.0048)*.06);c.scale(2.05,2.05);critter(c,s.c,h);pic(c,im.crown,-80,-292-(1-c01(e/260))*260,160,110);c.restore();const p=spring((e-100)/320);c.save();c.translate(360,VH*.105);c.scale(p,p);TX(c,'진짜 한국인 인증',0,0,96,{s:INK,c:K.yel,lw:24,max:690});c.restore();
  plate(c,plan.hi,by+18,K.yel,2,e)}

 const find=t=>{let i=seg.length-1;while(i&&seg[i].t>t)i--;return i};
 return{seg,LEN,find,V,map,lolz,draw(c,t,VH){const g=seg[find(t)];if(g.k==='line')line(c,t,VH);else if(g.k==='p')one(c,t,g,VH);else duel(c,t,g,VH);if(g.k!=='line')rxs(c)},
  /* 장면 하나의 소리를 한꺼번에 예약한다. 돌려주는 함수를 부르면 멈춘다 */
  sound(i,out){const g=seg[i],z=synth(out,ac.currentTime+.03),{o,hiss,stab,boom,talk}=z,Dm=[146.8,174.6,220],F_=[174.6,220,261.6];
   if(g.k==='line'){boom(0,.7);stab(60,Dm,.5,.05);for(let t=400,k=0;t<1900;t+=t<1000?190:120,k++){o(620,t,.05,.07,'square');hiss(t,.03,.12,4000)}boom(1900,.9);stab(1930,[Dm[0]*.94,Dm[1],Dm[2]],.9,.07)}
   else if(g.k==='p'){const v=V(g.id),P=plan.P[g.id];boom(0,.6);stab(90,Dm,.28,.05);for(const s of v.b.st)for(let t=s.P[0]?.[2]||0,e=s.P[s.P.length-1]?.[2]||0;t<=e;t+=95)hiss(A0+t,.085,.07,2500+(t*13)%900);[523.3,587.3,659.3,523.3,784,659.3,587.3,523.3,659.3,587.3,523.3].forEach((f,k)=>o(f/2,A0+k*270,.16,.035,'triangle'));
    for(const q of v.b.cap)if(/지/.test(q.t)&&/움|개/.test(q.t))for(let k=0;k<4;k++)hiss(A0+q.v+k*70,.05,.16,1300);else o(330,A0+q.v,.22,.09,'sine',190);
    o(300,A1,TR/1000,.07,'sine',900);P.ro.forEach((r,k)=>{const t=A2+k*RO;hiss(t,.34,.3,400,3800);boom(t+350,.5);o(r.b?300:880,t+370,.22,.13,'square',r.b?120:1320);talk(t+390,r.t,CAST[r.w][3])});o(196,A3,.3,.08,'sawtooth',150);talk(A3+190,P.pl,voice(g.id));boom(A3+PN,.9);if(P.sc<80||g.fin){o(155,A3+PN+20,.45,.13,'sawtooth');o(163,A3+PN+20,.45,.1,'square')}else[784,1046.5].forEach((f,k)=>o(f,A3+PN+20+k*90,.3,.1));
    if(g.fin){boom(A4,.6);stab(A4+30,[Dm[0]*.94,Dm[1],Dm[2]],.8,.05)}else{for(let t=0;t<620;t+=42)hiss(A4+t,.04,.1+t*.0004,900);boom(A4+640,1);if(P.sc>=70)[523.3,659.3,784,1046.5].forEach((f,k)=>o(f,A4+700+k*85,.3,.1));else[311.1,293.7,277.2,261.6].forEach((f,k)=>o(f/2,A4+720+k*190,k>2?.7:.2,.12,'sawtooth',k>2?f*.43:f*.49));boom(A4+980,.45)}}
   else{const c=DU[0]+DU[1],r=c+2850,d=c+DU[2],e=d+DU[3];boom(0,.9);stab(60,Dm,.5,.07);boom(650,.7);stab(690,F_,.6,.06);hiss(DU[0],.4,.3,500,4200);for(let t=0,k=0;t<1900;t+=60+t*.02,k++)o(280+t*.32,c+t,.045,.07,'square');for(const t of[1950,2150,2500,2700])o(62,c+t,.16,.7,'sine',44);boom(r,1);stab(r+20,[261.6,329.6,392],.7,.08);[523.3,659.3,784,1046.5].forEach((f,k)=>o(f,r+k*70,.25,.09));
    boom(d,1);for(let k=0;k<4;k++){o(660,d+k*360,.18,.06,'square',880);o(880,d+k*360+180,.18,.06,'square',660)}boom(d+400,.6);o(900,d+400,.3,.12,'triangle',700);boom(d+1140,1);hiss(d+1140,.3,.4,2400);[233.1,220,207.7,196].forEach((f,k)=>o(f,d+1350+k*260,k>2?1:.26,.13,'sawtooth',k>2?f*.8:f*.97));
    boom(e,.8);[[261.6,329.6,392],[261.6,329.6,392],[349.2,440,523.3],[392,493.9,587.3],[523.3,659.3,784]].forEach((h,k)=>stab(e+[0,220,440,760,1100][k],h,k>3?1.1:.2,.055));for(let t=1100;t<2800;t+=180)hiss(e+t,.05,.1,6000)}
   return z.stop}}}
/* 합성기: newsSound와 같은 악기 */
function synth(out,T){const N=[],o=(f,t,d,g,type='triangle',f2)=>{const s=ac.createOscillator(),q=ac.createGain(),z=T+t/1000;s.type=type;s.frequency.setValueAtTime(f,z);if(f2)s.frequency.exponentialRampToValueAtTime(f2,z+d);q.gain.setValueAtTime(.0001,z);q.gain.exponentialRampToValueAtTime(g,z+.008);q.gain.exponentialRampToValueAtTime(.0001,z+d);s.connect(q).connect(out);s.start(z);s.stop(z+d+.02);N.push(s)},
 hiss=(t,d,g,f,f2)=>{const s=ac.createBufferSource(),q=ac.createGain(),b=ac.createBiquadFilter(),z=T+t/1000;s.buffer=ns.buffer;s.loop=true;b.type='bandpass';b.Q.value=1;b.frequency.setValueAtTime(f,z);if(f2)b.frequency.exponentialRampToValueAtTime(f2,z+d);q.gain.setValueAtTime(g,z);q.gain.exponentialRampToValueAtTime(.0001,z+d);s.connect(b).connect(q).connect(out);s.start(z);s.stop(z+d+.02);N.push(s)},
 stab=(t,ch,d=.35,g=.07)=>{for(const f of ch){o(f,t,d,g,'sawtooth');o(f*1.005,t,d,g*.6,'square')}o(ch[0]/2,t,d,g*1.6,'triangle')},boom=(t,g=.6)=>{o(140,t,.35,g,'sine',42);hiss(t,.12,g*.4,900)},
 talk=(t,s,f)=>{[...s].forEach((z,i)=>{if(z===' ')return;const p=f*(1+((z.charCodeAt(0)*7)%9-4)*.045);o(p,t+i*78,.07,.11,'square',p*(i%3?.86:1.14))})};
 return{o,hiss,stab,boom,talk,stop:()=>N.forEach(s=>{try{s.stop()}catch{}})}}
const mixer=()=>{const b=ac.createGain(),l=ac.createDynamicsCompressor(),w=ac.createWaveShaper(),g=ac.createGain();b.gain.value=2.6;l.threshold.value=-10;l.ratio.value=20;l.attack.value=.002;l.release.value=.12;w.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*1.6));g.gain.value=.78;b.connect(l).connect(w).connect(g);b.out=g;return b};
/* ----- 심사 화면 돌리기 ----- */
let vk=1,vx=0,vy=0,VH=1280,hush=null,bus=null;
function fitS(){if(!PT||scr!=='show')return;const e=$('ptS'),W_=e.clientWidth,H_=e.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W_)return;const w=Math.min(W_,H_*.66);let k=w/720;VH=H_/k;if(VH>1640){VH=1640}vk=k*d;vx=(W_-w)/2*d;vy=(H_-VH*k)/2*d;e.width=W_*d;e.height=H_*d}
function frameShow(){const s=SH;if(!s?.reel)return;const t=now()-s.t0,c=$('ptS').getContext('2d');if(t>=s.reel.LEN){finish();return}
 const i=s.reel.find(t);if(i!==s.seg){s.seg=i;hush?.();hush=null;if(ac&&snd()&&t-s.reel.seg[i].t<500){if(!bus)(bus=mixer()).out.connect(ac.destination);try{hush=s.reel.sound(i,bus)}catch(e){console.error(e)}}$('ptK2').hidden=!boss()||s.reel.seg[i].k==='duel'}
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#0c2233';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(vk,0,0,vk,vx,vy);c.save();c.beginPath();c.rect(0,0,720,VH);c.clip();try{s.reel.draw(c,Math.max(0,t),VH)}catch(e){console.error(e);c.restore();finish();return}c.restore()}
function emo(id,k){const s=SH;if(!s?.reel)return;floats.push({id,k,at:now()});if(floats.length>40)floats.shift();if(k===0){const g=s.reel.seg[s.reel.find(now()-s.t0)];if(g.k==='p'){const z=s.reel.lolz;z.n[g.id]=(z.n[g.id]||0)+1;z.at=now()}}if(k===3)setTimeout(()=>beep(170+Math.random()*70,.12,.13,'square'),380)}
function react(k){audio();if(!SH)return;emo(me.id,k);if(k<3)beep([520,300,700][k],.09,.07);out.rx.push(k);flush()}
function skip(){if(!SH||!boss())return;const i=SH.reel.find(now()-SH.t0)+1;if(!SH.reel.seg[i])return;net.send('skip',{f:me.id,R,i});jump(i)}
function jump(i){const g=SH?.reel?.seg[i];if(g&&now()-SH.t0<g.t)SH.t0=now()-g.t}
function stopShow(){hush?.();hush=null;floats=[]}
function finish(){idle=now();const s=SH,g=G;stopShow();SH=null;ph='lobby';if(playing()&&s.plan.ids.includes(me.id)){if(me.id===s.plan.hi)me.w++;if(me.id===s.plan.lo)me.l++;me.v++;tell()}ending(s,g)}

/* ===== 결과 화면과 나눌 그림 ===== */
let shots={};
function ending(s,g){const p=s.plan,name=i=>g.seats.find(q=>q.id===i)?.n||'',lo=name(p.lo),mine=me.id===p.lo,E=$('ptE');
 E.innerHTML=`<h2>${mine?'가짜 한국인, 본인입니다':me.id===p.hi?'진짜 한국인 인증 완료':`가짜 한국인은 ${esc(lo)}`}</h2><p>${esc(lo)}, ${BET[g.bet]}</p><figure></figure><div></div>`;screen('end');ev('party_end',{n:p.ids.length});
 const F=E.lastChild;F.append(btn('결과 보내기','y',()=>give('all')),btn('한 판 더','g',()=>{me.r=!boss();me.v++;tell();ph='lobby';screen('lobby');if(boss()&&!dark)note('이번엔 눈 감고 어때요? 위에서 바꿀 수 있어요.',3600)}),btn('벌칙 프사 받기','',()=>give('pf')),VT&&!INAPP?btn('심사 영상 받기','',()=>clipShow(s,g)):btn('나가기','',()=>leave()));
 shots={all:group(s,g),pf:profile(s,g),lo};shots.all.then(b=>{if(scr!=='end'||!b)return;const i=new Image();i.alt='단체전 결과';i.src=URL.createObjectURL(b);E.querySelector('figure').replaceChildren(i)})}
const site=()=>/^https?:/.test(location.protocol)?decodeURI(location.host+location.pathname).replace(/index\.html$|\/$/g,''):'5bunman.kr/draw-korea';
const png=o=>new Promise(r=>o.toBlob(r,'image/png'));
/* 단체 사진(1080×1350): 용의자 줄세우기 */
async function group(s,g){await ready();const o=document.createElement('canvas'),c=o.getContext('2d'),p=s.plan,L=g.seats.filter(q=>p.ids.includes(q.id)).sort((a,b)=>p.P[b.id].sc-p.P[a.id].sc),n=L.length,W=o.width=1080,H=o.height=1350,cols=n<3?2:n<4?3:n<5?2:3,rows=Math.ceil(n/cols),im=art(),lol=Object.entries(s.reel.lolz.n).sort((a,b)=>b[1]-a[1]),fun=lol[0]?.[1]>2&&lol[0][1]>(lol[1]?.[1]||0)?lol[0][0]:null,T0=196,B0=1150,gp=16,cw=(W-40-gp*(cols-1))/cols,ch=(B0-T0-gp*(rows-1))/rows;
 c.fillStyle='#0c2233';c.fillRect(0,0,W,H);TX(c,'이 중에',W/2,52,56);TX(c,'가짜 한국인이 있다',W/2,126,92,{c:K.yel});
 L.forEach((q,i)=>{const r=Math.floor(i/cols),k=Math.min(cols,n-r*cols),x=20+(cols-k)*(cw+gp)/2+(i%cols)*(cw+gp),y=T0+r*(ch+gp),P=p.P[q.id],lo=q.id===p.lo,hi=q.id===p.hi,v=s.reel.V(q.id),ph_=ch-128;
  c.save();rrect(c,x,y,cw,ch,14);c.clip();c.fillStyle=K.sea;c.fillRect(x,y,cw,ch);const ks=Math.min((cw-24)/v.bb.w,(ph_-24)/v.bb.h);s.reel.map(c,v,{x:v.bb.cx,y:v.bb.cy,s:ks},x+cw/2,y+ph_/2,{out:1,mood:lo?1:hi?2:0,t:700,look:[9,0]});if(!v.e.g&&!v.b.st.length)TX(c,'백지',x+cw/2,y+ph_*.34,70,{s:INK});
  c.fillStyle=lo?K.red:INK;c.fillRect(x,y+ph_,cw,128);c.save();c.translate(x+46,y+ch-10);const z=.4;c.scale(z,z);critter(c,q.c,lo?.6:0);if(lo)pic(c,im.pot,-92,-262,184,143);if(hi)pic(c,im.crown,-80,-288,160,110);c.restore();
  TX(c,q.n,x+94,y+ph_+40,44,{a:'left',max:cw-108});TX(c,P.sc.toFixed(1)+'%',x+94,y+ph_+92,46,{a:'left',c:K.yel});if(cw>420)TX(c,P.ti[0],x+cw-14,y+ph_+94,28,{a:'right',max:cw-270});c.restore();
  TX(c,`${i+1}위`,x+16,y+38,44,{a:'left',s:INK,c:hi?K.yel:'#fff'});c.strokeStyle=lo?K.red:hi?K.yel:'#ffffff66';c.lineWidth=lo||hi?10:4;rrect(c,x,y,cw,ch,14);c.stroke();
  if(q.id===fun){const w=150;c.fillStyle=K.yel;c.strokeStyle=INK;c.lineWidth=5;rrect(c,x+cw-w-12,y+12,w,48,24);c.fill();c.stroke();TX(c,'웃음상',x+cw-w/2-12,y+38,34,{c:INK})}
  if(lo){c.save();c.translate(x+cw/2,y+ph_*.55);c.rotate(-.22);const w=Math.min(cw*.86,430);c.strokeStyle=c.fillStyle=K.red;c.lineWidth=9;c.globalAlpha=.94;c.fillStyle='#fffdf6e8';rrect(c,-w/2,-w*.15,w,w*.3,10);c.fill();c.stroke();TX(c,'가짜 한국인',0,3,w*.18,{c:K.red});c.restore()}});
 const a=g.seats.find(q=>q.id===p.lo);c.fillStyle=K.yel;c.fillRect(0,1176,W,100);TX(c,`${a.n}, ${BET[g.bet]}`,W/2,1228,60,{c:INK,max:W-60});TX(c,'30초 안에 한반도 그리기',30,1314,34,{a:'left',f:GO,w:800});TX(c,site(),W-30,1314,34,{a:'right',f:GO,w:800,c:K.yel});return png(o)}
/* 벌칙 프사(1080×1080): 프사는 동그랗고 작게 보인다. 빨간 테두리에 글을 두르고 가운데는 울상이 된 자기 그림에 냄비를 씌운다 */
async function profile(s,g){await ready();const o=document.createElement('canvas'),c=o.getContext('2d'),p=s.plan,P=p.P[p.lo],W=o.width=o.height=1080,Z=540,im=art();c.fillStyle='#8c1a24';c.fillRect(0,0,W,W);c.fillStyle=K.red;c.beginPath();c.arc(Z,Z,Z,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(Z,Z,430,0,7);c.fill();c.save();c.beginPath();c.arc(Z,Z,416,0,7);c.clip();c.fillStyle=K.sea;c.fillRect(0,0,W,W);c.strokeStyle='#74c2da';c.lineWidth=4;c.beginPath();for(let i=90;i<W;i+=150){c.moveTo(i,0);c.lineTo(i,W);c.moveTo(0,i);c.lineTo(W,i)}c.stroke();
 const m=mug(c,s.D[p.lo]||{s:[],l:[],k:[]},Z,Z+44,520,560,{lw:14,mood:1,t:900});if(m){const f=m.f?m.T(m.f):[Z,Z],t=m.T([m.b.cx,m.b.cy-m.b.h/2])[1],r=m.f?m.f[2]*m.s:90,w=Math.max(230,r*3.2);pic(c,im.pot,f[0]-w/2,Math.max(150,f[1]-r*.62-w*.7),w,w*.777)}else{c.fillStyle=K.sea;c.fillRect(0,400,W,300);const q=g.seats.find(q=>q.id===p.lo);c.save();c.translate(Z,850);c.scale(2.5,2.5);critter(c,q?.c||'tiger',.5);pic(c,im.pot,-92,-262,184,143);c.restore();TX(c,'백지 냄',Z,215,110,{s:INK})}TX(c,site(),Z,900,34,{f:GO,w:800,s:'#fff',c:INK});c.restore();
 const ring=(tx,a0,flip)=>{c.save();c.translate(Z,Z);c.font=`400 72px ${HAN}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';const R_=485,wd=[...tx].map(z=>c.measureText(z).width+3),T=wd.reduce((a,b)=>a+b)/R_;let a=a0-(flip?-T/2:T/2);[...tx].forEach((z,i)=>{const h=wd[i]/R_/2;a+=flip?-h:h;c.save();c.rotate(a);c.translate(0,flip?R_:-R_);c.fillText(z,0,4);c.restore();a+=flip?-h:h});c.restore()};
 ring('한반도를 그리랬더니 이렇게 그렸습니다',0,false);ring(`단체전 꼴찌 ${P.sc.toFixed(1)}%`,0,true);return png(o)}
/* 심사 영상(720×1280): 꼴찌 차례 → 결승 → 검거 → 1등. 릴스 화면에서 위쪽이 계정 이름에 가리고 조금 잘리므로 위 112px은 비워 둔다 */
async function clipShow(s,g){ev('party_video');audio(true);blob=null;open_('vid');const say=t=>$('dP').textContent=t,bar=(p,w)=>{const b=$('dBar');b.hidden=p==null;b.classList.toggle('wait',!!w);b.firstChild.style.width=w?'':p+'%'};$('dVid').hidden=true;$('dGo').hidden=true;bar(0,1);say('영상 준비 중');await ready();if(!$('dlg').open)return;
 const p=s.plan,re=s.reel,S=re.seg,TOP=112,VH=1112,lead=2700,tail=2600,cuts=[],nm=g.seats.find(q=>q.id===p.lo)?.n||'';let T=lead;for(const k of[S.findIndex(q=>q.id===p.lo),S.length-1]){cuts.push({k,t:T,len:S[k].len});T+=S[k].len}const LEN=T+tail,im=art();
 const o=document.createElement('canvas');o.width=720;o.height=1280;o.id='dLive';$('dlg').querySelector('#dLive')?.remove();$('dVid').before(o);const c=o.getContext('2d'),st=o.captureStream(30);let b=null,h=null,cur=-1;
 if(ac){try{await ac.resume()}catch{}const d=ac.createMediaStreamDestination();b=mixer();b.out.connect(d);if(snd())b.out.connect(ac.destination);const a=d.stream.getAudioTracks()[0];if(a)st.addTrack(a)}
 const card=await shots.all.then(x=>createImageBitmap(x)).catch(()=>null);floats=[];
 const draw=t=>{c.setTransform(1,0,0,1,0,0);c.fillStyle='#0c2233';c.fillRect(0,0,720,1280);let k=cuts.length;while(k&&t<cuts[k-1].t)k--;if(k-1!==cur){cur=k-1;h?.();h=null;if(b){if(k&&t<T)h=re.sound(cuts[k-1].k,b);else if(!k)h=re.sound(0,b)}}
  c.save();c.translate(0,TOP);c.beginPath();c.rect(0,0,720,VH);c.clip();if(t<lead)re.draw(c,Math.min(1890,560+t*.5),VH);else if(t<T)re.draw(c,S[cuts[k-1].k].t+t-cuts[k-1].t,VH);else{const e=t-T;c.fillStyle='#0c2233';c.fillRect(0,0,720,VH);if(card){const z=.76+.03*Math.min(1,e/2600),w=680*z*1.08,H=w*1.25;c.drawImage(card,360-w/2,40,w,H)}const q=spring((e-250)/320);c.save();c.translate(360,VH-235);c.scale(q,q);TX(c,'너희 단톡방에도 있다',0,0,74,{s:INK,c:K.yel,max:690});c.restore();TX(c,site(),360,VH-160,40,{f:GO,w:800})}c.restore();
  if(t<lead){c.save();const q=spring((t+130)/300);c.translate(360,TOP+VH*.335);c.scale(q,q);TX(c,`${g.seats.length}명이 30초 만에 한반도 그린 결과`,0,0,50,{s:INK,max:690});c.restore()}};
 draw(0);const rc=new MediaRecorder(st,{mimeType:VT,videoBitsPerSecond:7e6,audioBitsPerSecond:128e3}),ch=[];let live=true;rc.ondataavailable=e=>e.data.size&&ch.push(e.data);const done=()=>{live=false;recStop=null;h?.();b?.out.disconnect();b?.disconnect();st.getTracks().forEach(t=>t.stop());o.remove()};recStop=()=>{if(live){live=false;rc.onstop=done;rc.stop()}};
 rc.onstop=()=>{done();if(!$('dlg').open)return;blob=new Blob(ch,{type:VT.split(';')[0]});blob.tag='단체전';if($('dVid').src)URL.revokeObjectURL($('dVid').src);$('dVid').src=URL.createObjectURL(blob);$('dVid').hidden=false;$('dGo').hidden=false;bar();say(`완성. ${nm}님에게 먼저 보내 주세요.`);$('dVid').play().catch(()=>{})};
 rc.start();const T0=now();(function go(){if(!live)return;const t=now()-T0;try{draw(Math.min(t,LEN-1))}catch(e){console.error(e)}const v=Math.min(99,Math.floor(t/LEN*100));bar(v);say(`심사 영상 만드는 중 ${v}%`);if(t>LEN){live=false;rc.stop()}else requestAnimationFrame(go)})()}
const ready=()=>Promise.race([document.fonts.load('400 40px "Black Han Sans"','이중에가짜한국인있다위벌칙수행단체전꼴찌반도를그리랬더니이렇게그렸습니다백지냄웃음상명초만결과너희톡방도0123456789.%'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
async function give(k){ev('party_save',{k});const b=await shots[k];if(!b)return;b.tag=k==='pf'?'벌칙프사':'단체전';const f=new File([b],`한국인이면그려봐_${b.tag}.png`,{type:'image/png'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share(k==='pf'?{files:[f]}:{files:[f],text:`가짜 한국인은 ${shots.lo}. 너희도 해봐 ${location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')}`});return}catch(e){if(e.name==='AbortError')return}}
 blob=b;if($('dImg').src)URL.revokeObjectURL($('dImg').src);$('dImg').src=INAPP?await new Promise(r=>{const q=new FileReader();q.onload=()=>r(q.result);q.readAsDataURL(b)}):URL.createObjectURL(b);$('dP').textContent=INAPP||matchMedia('(pointer:coarse)').matches?'그림을 길게 누르면 저장됩니다.':k==='pf'?'꼴찌에게 보내서 프사로 바꾸게 하세요.':'단톡방에 올릴 단체 사진입니다.';open_('img');if(INAPP)$('dGo').hidden=true}

const API_={done:()=>submit(false),leave,open};
return API_})();
