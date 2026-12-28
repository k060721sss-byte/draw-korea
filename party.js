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
const SAY=['빨리 시작해','나 지리 1등급임','너 꼴찌 예약','떨린다','지도 켠 사람 나와','ㅋㅋㅋㅋㅋ','벌칙 준비해라','나 이과야','어제 제주도 갔다 옴','잠깐만 화장실','눈 감고도 그림','너 여권 색깔 뭐야'];
const EMPTY=['여기 앉을 사람?','꼴찌 예약석','지리 1등급 모십니다','빈자리. 냄새 안 남','한 명만 더'];
const OUCH=['악!','왜 나야','아야','누구야','귤이다','시다 셔','눈에 들어갔어','껍질째로?'];
/* 벌칙: 맨 앞은 심사 끝에 룰렛을 돌린다. 번호가 목록 길이와 같으면 방장이 직접 쓴 벌칙(bx) */
const BET=['룰렛으로 결정','커피 사기','아이스크림 돌리기','애국가 1절 부르기','하루 종일 존댓말','한 시간 동안 사극 말투','독도는 우리 땅 완창','1등에게 큰절','팔도 사투리로 사과하기','다음 모임 설거지','그냥 창피하기'];
const betOk=b=>Number.isInteger(b)&&b>0&&b<=BET.length,betOf=(b,x)=>b===BET.length?x||'그냥 창피하기':BET[b]||BET[0];
const RX=['ㅋㅋㅋ','헐','인정','귤'];
const PLEA_T=12000,VOTE_T=7000;
/* 카운트다운 때 한마디 */
const CNT=['지도 앱 끄세요','옆 사람 보지 마세요','커닝하면 국적 박탈','손목 푸세요','심호흡하세요','벽에 걸린 지도 떼세요','태극기에 경례','핑계는 이따가 받습니다'];
/* 그리는 동안 위에 잠깐 뜨는 재촉 */
const NAG={15:['절반 지났습니다. 부산은 그렸어요?','15초 남음. 아직 서해예요?','시간은 반, 땅도 반?'],10:['섬 빠뜨린 거 없죠?','테두리 닫으세요. 바닷물 들어와요','남해 도착하셨어요?'],5:['아무 데나 이으세요!!','일단 닫아요!!','제출이라도 하세요!!']};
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
/* 가짜 고르기: 결승에서 둘 중 하나를 누른다 */
#ptPk{position:absolute;left:0;right:0;bottom:calc(8px + env(safe-area-inset-bottom));display:none;gap:8px;z-index:3;padding:0 8px;max-width:600px;margin:0 auto}#pt[data-g=vote] #ptPk{display:flex}#pt[data-g=vote] #ptR{display:none!important}
#ptPk button{flex:1;min-width:0;min-height:58px;padding:4px 8px;border-radius:10px;background:#fff;color:#0f2530!important;font:400 clamp(17px,5.2vw,22px)/1.15 "Black Han Sans",sans-serif;box-shadow:0 4px 0 #0000005c;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;animation:ptPk .5s cubic-bezier(.3,1.7,.5,1) both}#ptPk button:nth-child(2){animation-delay:.08s}#ptPk button[aria-pressed=true]{background:#cd2e3a;color:#fff!important;transform:translateY(4px);box-shadow:none}@keyframes ptPk{0%{transform:translateY(90px)}}
#ptR button{transition:transform .12s,background .12s}
/* 큰 글자 한 방: 시작, 그만, 제출 */
.ptSl{position:fixed;inset:0;z-index:9;pointer-events:none;display:grid;place-content:center;text-align:center;font:400 min(27vw,170px)/1 "Black Han Sans",sans-serif;color:#ffd83d;text-shadow:0 0 6px #0f2530,0 0 6px #0f2530,0 0 10px #0f2530,0 8px 0 #0f2530;animation:ptSl var(--d,.75s) both}.ptSl.r{color:#ff5a55}@keyframes ptSl{0%{transform:scale(3.2) rotate(-9deg);opacity:0}16%{transform:scale(.92) rotate(-4deg);opacity:1}26%{transform:scale(1.04) rotate(-4deg)}34%,78%{transform:rotate(-4deg);opacity:1}to{transform:scale(1.25) rotate(-4deg);opacity:0}}
#pt.jolt>*,.jolt#ptI{animation:ptJo .34s}@keyframes ptJo{20%{transform:translate(-7px,5px)}40%{transform:translate(6px,-5px)}60%{transform:translate(-4px,3px)}80%{transform:translate(3px,-2px)}}
#ptTk{position:fixed;left:0;right:0;top:74px;z-index:4;pointer-events:none;text-align:center;font:400 clamp(17px,5vw,24px)/1.2 "Black Han Sans",sans-serif;color:var(--red);padding:0 14px;word-break:keep-all;text-shadow:0 0 3px #fff,0 0 3px #fff,0 0 4px #fff,0 0 6px #fff}#ptTk span{display:inline-block;animation:ptTk 2.1s both}@keyframes ptTk{0%{transform:translateY(-24px) scale(.7);opacity:0}10%{transform:none;opacity:1}85%{opacity:1}to{opacity:0}}
/* 벌칙 고르기 */
#ptBt{color:var(--ink);text-align:center}#ptBt h2{font:400 28px/1.15 "Black Han Sans",sans-serif;margin:0 0 12px}#ptBt div{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;margin-bottom:12px}#ptBt div button{flex:none;min-height:44px;padding:0 14px;font-size:16px;border-radius:22px;background:light-dark(#0f253014,#eaf7fb1f)}#ptBt div button:first-child{background:#ffd83d;color:#0f2530;font:400 18px/1 "Black Han Sans",sans-serif}#ptBt div button[aria-pressed=true]{outline:3px solid var(--red)}#ptBt form{display:flex;gap:8px}#ptBt input{flex:1;min-width:0;height:52px;border:2px solid var(--ink);border-radius:6px;background:transparent;color:inherit;font:800 17px/1 "Gothic A1",sans-serif;padding:0 12px}#ptBt form .go{min-height:52px;padding:0 18px}
#pt .st.qr canvas{position:static;width:min(66%,11.5vh,132px);height:auto;aspect-ratio:1;border-radius:6px;image-rendering:pixelated;margin-bottom:5px}#pt .st.qr b{font-size:clamp(14px,4vw,18px)}
#pt .xx{position:absolute;right:0;top:0;width:44px;height:44px;display:grid;place-items:center;z-index:4}#pt .xx svg{width:22px;height:22px;padding:5px;box-sizing:content-box;background:#0f2530b8;border-radius:50%;fill:none;stroke:#fff;stroke-width:3;stroke-linecap:round}
/* 최후 변론 */
#ptY{position:absolute;inset:0;z-index:7;display:flex;flex-direction:column;gap:9px;align-items:center;padding:14px 14px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#0d4a9c,#072f66)}#ptY[hidden]{display:none}#ptY>*{width:100%;max-width:520px}
#ptY h2{font:400 clamp(30px,9vw,44px)/1.1 "Black Han Sans",sans-serif;margin:0;text-align:center;color:#ffd83d}#ptY p{margin:0;text-align:center;font-weight:800;font-size:16px;line-height:1.35;word-break:keep-all}#ptY>i{height:10px;border-radius:5px;background:#ffffff2b;overflow:hidden;flex:none}#ptY>i::after{content:'';display:block;height:100%;background:#ffd83d;border-radius:5px;transform-origin:0;animation:ptY var(--t) linear both}@keyframes ptY{to{transform:scaleX(0)}}
#ptY form{display:flex;gap:8px}#ptY input{flex:1;min-width:0;height:54px;border:0;border-radius:8px;padding:0 14px;font:800 18px/1 "Gothic A1",sans-serif;color:#0f2530;background:#fff}#ptY form button{min-height:54px;padding:0 18px;background:#ffd83d;color:#0f2530;border-radius:8px;font-size:18px;white-space:nowrap}#ptY div{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}#ptY div button{min-height:42px;padding:0 14px;font-size:15px;background:#ffffff24;border-radius:21px}#ptY canvas{flex:1;min-height:0;border-radius:10px;background:#8fd3e8}
#ptY h2{animation:ptN .5s cubic-bezier(.2,1.6,.4,1) both}#ptY div button{animation:ptPop .35s cubic-bezier(.3,1.6,.5,1) both}#ptY div button:nth-child(2){animation-delay:.06s}#ptY div button:nth-child(3){animation-delay:.12s}#ptY div button:nth-child(4){animation-delay:.18s}
#pt .st.pk{box-shadow:inset 0 0 0 5px #ff4b45}#pt[data-q=vote] .st:not(.no){animation:ptWg 1.6s infinite}#pt[data-q=vote] .st:nth-child(even){animation-delay:.3s}@keyframes ptWg{0%,80%,to{transform:none}85%{transform:rotate(-1.4deg) scale(1.02)}93%{transform:rotate(1.4deg) scale(1.02)}}
#ptQ{text-align:center;color:var(--ink)}#ptQ h2{font:400 28px/1.15 "Black Han Sans",sans-serif;margin:0 0 4px}#ptQ p{font-size:16px;margin:0 0 10px}#ptQ canvas{width:min(270px,70vw,46vh);aspect-ratio:1;image-rendering:pixelated;display:block;margin:0 auto 12px}#ptQ div{display:grid;gap:8px}
/* 결과 */
#ptE{display:none;flex:1;min-height:0;flex-direction:column;gap:9px;align-items:center;width:100%;max-width:560px;margin:0 auto}#pt[data-s=end] #ptE{display:flex}
#ptE h2{font:400 clamp(27px,8.4vw,42px)/1.1 "Black Han Sans",sans-serif;margin:4px 0 0;text-align:center;word-break:keep-all;text-wrap:balance}#ptE p{margin:0;font-weight:800;font-size:16px;line-height:1.35;text-align:center;color:#ffd83d;word-break:keep-all}
#ptE figure{flex:1;min-height:0;margin:0;width:100%;position:relative}#ptE img{position:absolute;inset:0;margin:auto;max-width:100%;max-height:100%;border-radius:8px;box-shadow:0 6px 22px #0006;-webkit-user-select:auto;user-select:auto;-webkit-touch-callout:default}
#ptE div{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%}#ptE button{min-height:50px;font-size:16px;padding:0 6px;border-radius:8px;background:#ffffff24;white-space:nowrap}#ptE .y{background:#ffd83d;color:#0f2530}#ptE .g{background:#7ee081;color:#0f2530}#ptE .y,#ptE .g{min-height:56px;font-size:18px}#ptE .o{background:#ffffff24}#ptE div .w{grid-column:1/-1}
#ptE h2{animation:ptN .55s cubic-bezier(.2,1.6,.4,1) both}#ptE figure{animation:ptDr .7s .15s cubic-bezier(.3,1.35,.5,1) both}@keyframes ptDr{0%{transform:translateY(-70vh) rotate(-14deg)}}#ptE .call{animation:ptWg .9s infinite}
#ptE>i{position:absolute;top:-20px;width:10px;height:15px;pointer-events:none;z-index:3;animation:ptCf 2.8s linear both}@keyframes ptCf{to{transform:translateY(108vh) rotate(900deg)}}#pt[data-s=end].lo{background:radial-gradient(120% 60% at 50% 0,#a3313a,transparent 70%),linear-gradient(#6b1a22,#33090e)}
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
 document.body.insertAdjacentHTML('beforeend',`<div id="ptI"></div><div id="ptTk"></div><div id="ptD" hidden><span id="ptK" role="timer"></span><span id="ptA"></span><button id="ptV" class="sq ln" aria-label="되돌리기">${$('bUndo').innerHTML}</button><button id="ptO" class="go">다 그림</button></div>
<section id="pt" hidden><canvas id="ptS" aria-label="심사 화면"></canvas><header id="ptH"><button id="ptX" class="sq" aria-label="나가기"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5 5 19"/></svg></button><div><b id="ptT"></b><span id="ptU" role="status"></span></div><button id="ptL" class="sq" aria-label="소리"></button></header>
<div id="ptB"><button id="ptP"><small>벌칙</small><span></span>${CHG}</button><button id="ptM"><span></span>${CHG}</button></div><div id="ptG"></div><div id="ptC" aria-label="한마디"></div><footer id="ptF"></footer><div id="ptR"></div><div id="ptPk"><button></button><button></button></div><div id="ptE"></div><div id="ptY" hidden><i></i><h2>최후 변론</h2><p>이 그림에 대해 할 말 있습니까?<br>심사 때 캐릭터가 읽고, 판사가 대답합니다.</p><form><input type="text" maxlength="18" autocomplete="off" enterkeyhint="done" placeholder="직접 쓰기 (18자)" aria-label="변명"><button>제출</button></form><div></div><canvas></canvas></div><div id="ptN" hidden></div><div id="ptZ" role="status"></div></section>
<dialog id="ptJ" aria-labelledby="ptJT"><form><h2 id="ptJT">이름이 뭐예요?</h2><p>친구들이 알아볼 이름으로 적어 주세요.</p><input type="text" maxlength="8" autocomplete="off" enterkeyhint="go" aria-label="이름" placeholder="8자까지"><div><button class="go">입장</button></div></form></dialog>
<dialog id="ptBt" aria-labelledby="ptBtT"><h2 id="ptBtT">꼴찌 벌칙</h2><div></div><form><input type="text" maxlength="14" autocomplete="off" enterkeyhint="done" placeholder="직접 쓰기 (14자)" aria-label="벌칙 직접 쓰기"><button class="go">결정</button></form></dialog>
<dialog id="ptQ" aria-labelledby="ptQT"><h2 id="ptQT">카메라로 찍으면 입장</h2><p>옆에 있는 친구는 이걸 찍게 하세요.</p><canvas></canvas><div><button class="go" id="ptQ1">단톡방에 링크 보내기</button><button class="ln" id="ptQ2">닫기</button></div></dialog>`);
 $('ptQ1').onclick=invite;$('ptQ2').onclick=()=>$('ptQ').close();$('ptY').querySelector('form').onsubmit=e=>{e.preventDefault();const v=line_($('ptY').querySelector('input').value);if(v)plead(v)};
 pt=$('pt');for(let i=0;i<MAX;i++){const b=document.createElement('button');b.className='st no';b.onclick=e=>tap(i,e);$('ptG').append(b)}
 SAY.forEach((t,k)=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>say(k);$('ptC').append(b)});
 RX.forEach((t,k)=>{const b=document.createElement('button');if(k===3){b.innerHTML=GYUL;b.setAttribute('aria-label','귤 던지기')}else b.textContent=t;b.onpointerdown=()=>react(k);$('ptR').append(b)});$('ptR').insertAdjacentHTML('beforeend','<button id="ptK2" hidden>넘기기</button>');$('ptK2').onclick=skip;
 $('ptX').onclick=()=>leave();$('ptL').onclick=()=>{mem.mute=!mem.mute;keep();audio();ui();icon()};$('ptP').onclick=()=>{if(!boss())return;const L=$('ptBt').querySelector('div');L.replaceChildren(...BET.map((t,k)=>{const b=btn(k?t:'룰렛 돌리기','',()=>setBet(k));b.setAttribute('aria-pressed',k===bet);return b}));$('ptBt').querySelector('input').value=bet===BET.length?bx:'';beep(520,.07,.06);$('ptBt').showModal();L.firstChild.focus()};
 $('ptBt').querySelector('form').onsubmit=e=>{e.preventDefault();const v=[...line_($('ptBt').querySelector('input').value)].slice(0,16).join('').trim();if(v)setBet(BET.length,v);else $('ptBt').close()};$('ptBt').onclick=e=>{if(e.target===$('ptBt'))$('ptBt').close()};
 [...$('ptPk').children].forEach((b,k)=>b.onpointerdown=()=>choose(k));$('ptS').onpointerdown=e=>{if(pt.dataset.g==='vote')choose(e.clientX<innerWidth/2?0:1)};$('ptM').onclick=()=>{if(!boss())return;dark=!dark;beep(dark?300:620,.07,.06);share_()};
 $('ptV').onclick=()=>{if(rec){undo();beep(300,.06,.05)}};$('ptO').onclick=()=>submit(false);pt.addEventListener('pointerdown',()=>{audio();idle=now()});
 $('ptJ').querySelector('form').onsubmit=e=>{e.preventDefault();const v=nick($('ptJ').querySelector('input').value);if(!v)return;audio();mem.nick=v;keep();$('ptJ').close();me.n=v;if(me.in){me.v++;tell()}else enter()};$('ptJ').addEventListener('cancel',e=>{if(!me?.in){e.preventDefault();leave()}});
 document.addEventListener('visibilitychange',()=>{if(!PT)return;me.z=document.hidden;if(me.in)net?.send('zz',{f:me.id,z:me.z?1:0});if(!me.z){net?.wake();awake()}render()});addEventListener('online',()=>net?.wake());addEventListener('pagehide',()=>{if(PT&&me?.in)net?.send('bye',{f:me.id,soft:1})});addEventListener('resize',()=>fitS())}
const icon=()=>{$('ptL').innerHTML=`<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9Z"/>${snd()?'<path d="M17 9c1.6 1.6 1.6 4.4 0 6M19.5 6.5c3 3 3 8 0 11"/>':'<path d="m17 9 5 6m0-6-5 6"/>'}</svg>`};
let zt;const note=(m,t=2600)=>{$('ptZ').textContent=m;$('ptZ').classList.add('on');clearTimeout(zt);zt=setTimeout(()=>$('ptZ').classList.remove('on'),t)};
const nick=s=>[...String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\ufeff<>]/g,'').trim()].slice(0,8).join('');
/* 변명은 18자. 띄어쓰기 없는 긴 말은 말풍선에서 넘치지 않게 끊는다 */
const line_=s=>[...String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\ufeff<>]/g,' ').replace(/\s+/g,' ').trim()].slice(0,18).join('').replace(/\S{9}(?=\S)/g,'$& ');
const setBet=(k,x='')=>{if(!boss())return;bet=k;bx=k===BET.length?x:'';$('ptBt').close();beep(700,.12,.08,'triangle');share_()};
const slam=(t,d=750,c='')=>{const e=document.createElement('div');e.className='ptSl '+c;e.style.setProperty('--d',d+'ms');e.textContent=t;document.body.append(e);setTimeout(()=>e.remove(),d);if(!calm&&!pt.hidden){pt.classList.remove('jolt');void pt.offsetWidth;pt.classList.add('jolt');setTimeout(()=>pt.classList.remove('jolt'),360)}};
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
let code='',me=null,net=null,M=new Map(),B=[],bet=0,bx='',last=null,dark=false,R=0,ph='lobby',scr='lobby',G=null,D={},SH=null,fresh=0,thrift=0,tick=0,fx={},ink=[],inkT=0,first=false;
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
 M=new Map();B=[];bet=0;bx='';last=null;dark=blind;R=0;ph='lobby';G=SH=null;D={};fx={};ink=[];thrift=0;first=!!c;asks=0;askT=0;idle=now();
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
function again_(){if(ph!=='draw'||!G)return;if(D[me.id])net.send('d',{f:me.id,R,d:D[me.id]});if(G.pl?.[me.id])net.send('pl',{f:me.id,R,t:G.pl[me.id]});if(G.vt?.[me.id])net.send('vt',{f:me.id,R,t:G.vt[me.id]})}
/* 방장 다음으로 몇 번째인가(1부터) */
const rank=()=>1+people().filter(m=>m.on&&m.id!==host()?.id).findIndex(m=>m.id===me.id);
const tell=()=>{net?.send('me',{f:me.id,me:pub(me)},true);render()};
function leave(silent){if(me?.in&&net?.open)net.send('bye',{f:me.id});quit();try{sessionStorage.removeItem('dkroom')}catch{}if(!silent){try{history.replaceState(null,'',location.pathname+location.search)}catch{}home()}}
function quit(){stopShow();endDraw();$('ptY').hidden=true;$('ptQ').open&&$('ptQ').close();$('ptBt').open&&$('ptBt').close();$('ptTk').replaceChildren();clearInterval(tick);net?.close();net=null;PT=null;blind=blind0;wl?.release?.().catch(()=>{});wl=null;told.clear();pt.hidden=true;$('ptN').hidden=true;$('ptJ').open&&$('ptJ').close();phase='start'}
/* 접속 확인: 같은 사람이 다시 붙는 동안 옛 접속이 끊겨도 자리가 유지되게 접속 번호를 센다 */
function here(joins,all,leaves={}){if(all)for(const m of M.values())if(m!==me){m.refs=new Set()}
 for(const[k,v]of Object.entries(joins)){const mt=v?.metas||[],m=up_(clean({...mt[mt.length-1],id:k}),true);if(m){m.refs??=new Set();mt.forEach(x=>m.refs.add(x.phx_ref));fx[k]??={born:now()}}}
 for(const[k,v]of Object.entries(leaves)){const m=M.get(k);if(!m||m===me)continue;(v?.metas||[]).forEach(x=>m.refs?.delete(x.phx_ref));if(!m.refs?.size&&m.on){m.on=false;m.off=now()}}
 if(all)for(const m of M.values())if(m!==me&&m.on&&!m.refs?.size){m.on=false;m.off=now()}
 render()}
let rt=0;const state=(full)=>({f:me.id,M:people().map(pub),off:people().filter(m=>!m.on).map(m=>m.id),B:B.map(b=>({id:b.id,c:b.c})),bet,bx,...(last?{L:last}:{}),dark:dark?1:0,R,ph,...(ph==='lobby'?{}:{G,el:Math.round(now()-(ph==='show'?SH.t0:G.t0)),...(G.q?{q:1}:{}),...(ph==='show'&&full?{plan:SH.plan,D}:{})})});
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
 else if(e==='vt'){if(p.R===R&&G&&!SH)vote(p.f,p.t)}
 else if(e==='pk'){if(p.R===R&&SH)picked(p.f,p.s)}
 else if(e==='app'){if(f)appeal(p.f)}
 else if(e==='ink'){if(p.R===R)splash(p.f,p.to)}
 else if(e==='show')onShow(p);
 else if(e==='need'){if(p.R===R&&SH&&Array.isArray(p.ids)&&(SH.by===me.id||boss())){const o={};p.ids.slice(0,MAX).forEach(i=>{if(has(D,i))o[i]=D[i]});net.send('got',{f:me.id,R,D:o})}}
 else if(e==='got'){if(p.R===R)take(p.D)}
 else if(e==='rx'){if(SH&&Array.isArray(p.k))p.k.slice(0,8).forEach((k,i)=>{if(has(RX,k))setTimeout(()=>emo(p.f,k),i*130)})}
 else if(e==='skip'){if(SH&&p.R===R&&host()?.id===p.f)jump(p.i|0)}}
function room(p){const wild=now()<fresh,my=wild&&(p.M||[]).map(clean).find(m=>m?.id===me.id);if(my&&my.v>=me.v){me.w=Math.max(me.w,my.w);me.l=Math.max(me.l,my.l);if(my.v>me.v||me.v===1)me.c=my.c;me.v=my.v+1;if(me.in)tell()}const off=new Set(p.off||[]);(p.M||[]).slice(0,20).forEach(x=>{const m=clean(x);if(m&&m.id!==me.id){const o=M.get(m.id);if(o||!off.has(m.id))up_(m,!o&&!off.has(m.id)?true:!!o?.on)}});
 if(!wild&&host()?.id!==p.f){render();return}fresh=0;asks=9;
 B=(p.B||[]).slice(0,MAX).map(cleanBot).filter(Boolean);bet=betOk(p.bet)?p.bet:0;bx=line_(p.bx);if(p.L&&!last)last={lo:String(p.L.lo),hi:String(p.L.hi)};dark=!!p.dark;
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
 if(voting()){if(G.seats.some(q=>q.id===s.id)){vote(me.id,s.id);net.send('vt',{f:me.id,R,t:s.id},true)}return}
 if(scr==='wait'&&G&&!SH){const g=G.seats.find(q=>q.id===s.id);if(s.id!==me.id&&g&&!g.b&&!D[s.id]&&inTime()&&D[me.id]){throwInk(s.id);return}}
 if(s.id===me.id){if(scr!=='lobby')return;if(e?.target.tagName==='B'){ask();return}const t=new Set(seats().map(m=>m.c)),k=KIND.indexOf(me.c);for(let n=1;n<=KIND.length;n++){const c=KIND[(k+n)%KIND.length];if(!t.has(c)){me.c=c;break}}mem.ch=me.c;keep();me.v++;fx[me.id]={born:now()-9999,hop:now()};beep(420+Math.random()*300,.08,.07);clearTimeout(tap.t);tap.t=setTimeout(tell,350);render();return}
 toss(me.id,s.id,1);out.to[s.id]=(out.to[s.id]||0)+1;flush()}
/* 던지기·반응은 1.3초에 한 번씩 모아 보낸다 */
/* 한가할 때 첫 반응은 바로 보내고, 그다음부터 모아 보낸다 */
let out={to:{},rx:[]},ot=0,oz=-1e9;function flush(){if(ot)return;ot=setTimeout(()=>{ot=0;oz=now();const t=out.to,r=out.rx;out={to:{},rx:[]};if(!net||now()<thrift)return;if(Object.keys(t).length)net.send('hit',{f:me.id,to:t});if(r.length)net.send('rx',{f:me.id,k:r.slice(0,6)})},Math.max(90,oz+(M.size>4?2000:1300)-now()))}
const spot_=id=>{const i=seats().findIndex(s=>s.id===id);if(i<0)return null;const r=$('ptG').children[i].getBoundingClientRect();return[r.left+r.width/2,r.top+r.height*.56]};
function toss(a,b,n,art=GYUL,word){if(scr!=='lobby'&&scr!=='wait')return;for(let k=0;k<n;k++)setTimeout(()=>{const A=spot_(a),Z=spot_(b);if(!A||!Z||pt.hidden)return;const e=document.createElement('div');e.className='ptO';e.innerHTML=art;pt.append(e);const h=90+Math.random()*50,N=10;
  e.animate(Array.from({length:N+1},(_,i)=>{const u=i/N;return{transform:`translate(${A[0]+(Z[0]-A[0])*u}px,${A[1]+(Z[1]-A[1])*u-Math.sin(u*Math.PI)*h}px) rotate(${u*540}deg)`}}),{duration:400}).onfinish=()=>{e.remove();const f=fx[b]??={born:0},T=now();f.cb=T-(f.hit||0)<1500?(f.cb||1)+1:1;f.hit=T;if(art===GYUL){f.n=(f.n||0)+1;f.sp=[...f.sp||[],{x:(Math.random()-.5)*96,y:-40-Math.random()*110,r:13+Math.random()*12,a:Math.random()*6,t:T}].slice(-9);if(b===me.id)try{navigator.vibrate?.(25)}catch{}}beep(170+Math.random()*70+Math.min(f.cb,8)*30,.1,.12,'square');pop(word||(f.cb>2?`${f.cb}연타!`:f.n&&f.n%10===0?`귤 ${f.n}개째`:pick(OUCH)),Z[0],Z[1]-20);render()}},k*150)}
function pop(t,x,y){const w=document.createElement('div');w.className='ptW';w.textContent=t;w.style.left=x+'px';w.style.top=y+'px';pt.append(w);setTimeout(()=>w.remove(),800)}
function talk(id,t){const f=fx[id]??={born:0};f.say=t;f.till=now()+3200;f.talk=now()+t.length*85;if(ac&&snd()){synth(ac.destination,ac.currentTime+.02).talk(0,voice(id))}render()}
const voice=id=>{const s=[...M.values(),...B].find(m=>m.id===id);return s?has(CH,s.c)?CH[s.c][1]:BOT.find(b=>b[0]===s.c)?.[2]||200:200};
let sayT=0;function say(k){if(!me.in||now()-sayT<1100)return;sayT=now();talk(me.id,SAY[k]);if(now()>thrift)net.send('say',{f:me.id,k})}
const roomUrl=()=>location.href.split(/[?#]/)[0].replace(/[^/]*$/,'party.html')+'#'+code;
async function invite(){ev('party_invite');const u=roomUrl(),t=`${me.n}님이 너 한국인 맞는지 의심하고 있음\n30초 안에 한반도 그려서 증명해 봐. 꼴찌 벌칙은 ${bet?`‘${betOf(bet,bx)}’`:'룰렛으로 정함'}`;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t,url:u});return}catch(e){if(e.name==='AbortError')return}}
 try{await navigator.clipboard.writeText(t+'\n'+u);note('링크를 복사했어요. 단톡방에 붙여넣으세요.')}catch{open_('txt',t+'\n'+u)}}
function screen(s){scr=s;pt.dataset.s=s;pt.hidden=s==='draw';$('ptD').hidden=s!=='draw';render()}
const btn=(t,c,f,d)=>{const b=document.createElement('button');b.textContent=t;b.className=c;b.onclick=f;b.disabled=!!d;return b};
function render(){if(!PT||!me)return;const S=seats(),h=host(),B_=boss(),wait=scr==='wait',mine=S.some(s=>s.id===me.id),lob=scr==='lobby',humans=S.filter(s=>!s.b);
 if(scr==='draw'){hud();return}if(scr!=='lobby'&&scr!=='wait')return;
 $('ptT').textContent=wait?waitTitle():'이 중에 가짜 한국인이 있다';
 $('ptU').textContent=net?.lost?'다시 연결하는 중':wait?waitSub():S.length<2?'친구를 부르면 자리에 앉아요':!mine&&me.in?'자리가 다 찼어요. 빈자리가 나면 앉습니다':'나를 누르면 변신, 친구는 귤';
 $('ptP').children[1].textContent=betOf(bet,bx);pt.dataset.q=voting()?'vote':'';$('ptM').firstChild.textContent=dark?'눈 감고':'눈 뜨고';$('ptP').disabled=$('ptM').disabled=!B_;
 [...$('ptG').children].forEach((e,i)=>{const s=S[i],k=s?s.id:i===S.length&&lob&&me.in?'qr':'';if(e.dataset.k!==k){e.dataset.k=k;e.innerHTML=s?'<canvas></canvas><b></b><span class="hs"></span><span class="tg_"></span><span class="ln_"></span><span class="xq"></span>':k==='qr'?'<canvas></canvas><b>찍으면 입장</b>':`<i>+</i><b>${EMPTY[i%EMPTY.length]}</b>`;if(k==='qr')qr(e.firstChild,roomUrl())}
  if(!s){e.className='st no'+(k==='qr'?' qr':'');e.setAttribute('aria-label','빈자리. 친구 부르기');return}
  const f=fx[s.id]??={born:now()},g=wait&&G?.seats.find(q=>q.id===s.id),dn=g&&finished(s.id);e.className='st'+(s.id===me.id?' me':'')+(voting()&&G.vt?.[me.id]===s.id?' pk':'')+(!s.b&&(!s.on||s.z&&s.id!==me.id)?' off':'');e.setAttribute('aria-label',s.n);
  e.children[1].textContent=s.n;const hs=(s.w?`<i class="w">진짜 ${s.w}회</i>`:'')+(s.l?`<i class="l">가짜 ${s.l}회</i>`:'')+(f.n?`<i>귤 ${f.n}대</i>`:'');if(e.children[2].innerHTML!==hs)e.children[2].innerHTML=hs;
  const tg=wait?g?G.q?s.b||G.pl?.[s.id]?G.seats.length<3||!(s.b||G.vt?.[s.id])?`<span class="rd">변명 제출</span>`:'<span class="rd">지목 완료</span>':'<span class="rb" style="background:#cd2e3a">변명 중</span>':dn?'<span class="rd">다 그림</span>':'<span class="rb" style="background:#cd2e3a">그리는 중</span>':'':h&&s.id===h.id?'<span class="rb">방장</span>':s.b||s.r?'<span class="rd">준비</span>':'';if(e.children[3].dataset.v!==tg){e.children[3].dataset.v=tg;e.children[3].innerHTML=tg}
  const sy=f.till>now()?f.say:'';if(e.children[4].dataset.v!==sy){e.children[4].dataset.v=sy;e.children[4].innerHTML=sy?`<span class="sy">${HORN}<span>${esc(sy)}</span></span>`:''}
  const xx=s.b&&B_&&lob?'<span class="xx"><svg viewBox="0 0 24 24" aria-label="봇 내보내기"><path d="M6 6l12 12M18 6 6 18"/></svg></span>':'';if(e.children[5].innerHTML!==xx&&!!e.children[5].firstChild!==!!xx)e.children[5].innerHTML=xx});
 const F=$('ptF'),no=humans.filter(s=>s.id!==h?.id&&!s.r&&s.on).length,key=[scr,B_,S.length,no,mine,me.r,me.in,wait&&D[me.id]?1:0,wait&&G?.q?1:0,voting()?1:0,voting()&&G.vt?.[me.id]||''].join();if(F.dataset.k===key)return;F.dataset.k=key;F.replaceChildren();
 if(!me.in)return;
 if(wait){const p=document.createElement('p');p.textContent=!D[me.id]?'다음 판부터 같이 합니다':voting()?G.vt?.[me.id]?G.vt[me.id]===me.id?'자수했습니다. 정상 참작은 없어요':`${G.seats.find(q=>q.id===G.vt[me.id])?.n} 지목. 다른 자리를 누르면 바뀝니다`:'가짜 같은 사람을 누르세요':G.q?'조금만 기다리세요':'그리는 친구를 누르면 화면에 '+CH[me.c][2]+' 투척';F.append(p);return}
 const full=S.length>=MAX;
 if(B_){F.append(btn('친구 부르기',S.length<2?'y':'o',invite));if(!full)F.append(btn('봇 앉히기','o',addBot));F.append(btn(S.length<2?'시작':no?'그냥 시작':'시작',S.length<2?'o':'y',start_,S.length<2))}
 else{F.append(btn('친구 부르기','o',invite));if(mine)F.append(btn(me.r?'준비 완료':'준비',me.r?'g':'y',()=>{me.r=!me.r;me.v++;beep(me.r?880:330,.1,.08);tell()}))}}
/* 자리마다 캐릭터를 그린다 */
let lt=0,lp=0;function loop(t){if(!PT)return;cancelAnimationFrame(lp);lp=requestAnimationFrame(loop);if(scr==='show'){frameShow();return}if(pt.hidden||t-lt<30||scr==='end')return;lt=t;const S=seats(),n=now();
 S.forEach((s,i)=>{const e=$('ptG').children[i]?.querySelector('canvas');if(!e)return;const w=e.clientWidth,h=e.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w)return;if(e.width!==Math.round(w*d)||e.height!==Math.round(h*d)){e.width=Math.round(w*d);e.height=Math.round(h*d)}
  const c=e.getContext('2d');c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);const f=fx[s.id]||{born:0},x=w/2,y=h*.88,hat=last&&(s.id===last.lo||s.id===last.hi),z=Math.min(w/235,(h*.88-24)/(hat?262:208)),g=G?.seats.find(q=>q.id===s.id),busy=scr==='wait'&&g&&!G.q&&!finished(s.id);
  c.fillStyle='#0b3c7d66';c.beginPath();c.ellipse(x,y,84*z,17*z,0,0,7);c.fill();c.strokeStyle='#ffffff80';c.lineWidth=2;c.stroke();
  const b=n-f.born,ht=n-(f.hit||-1e9),hp=n-(f.hop||-1e9);let dy=0,sx=1,sy=1,ro=0,ta=0;
  if(b<360){dy=-(1-(b/360)**2)*(h+40);sy=1.12;sx=.92;ta=1}else if(b<900){const q=Math.exp(-(b-360)/110)*Math.cos((b-360)*.024)*.34;sx=1+q;sy=1-q}
  else{const q=Math.sin(n*.0045+i*1.7)*.02;sx=1-q;sy=1+q}
  if(hp<420){dy-=Math.sin(hp/420*Math.PI)*h*.16;ro=Math.sin(hp*.02)*.14}
  if(ht<420){const q=Math.exp(-ht/120);sx*=1+q*.4;sy*=1-q*.4;ro+=Math.sin(ht*.05)*q*.3;ta=1}
  if((s.r||s.b)&&scr==='lobby'&&b>900){dy-=Math.abs(Math.sin(n*.006+i))*h*.045}
  if(busy)ro+=Math.sin(n*.013+i)*.05;if(f.talk>n)ta=Math.abs(Math.sin(n/48));
  c.save();c.translate(x,y+dy);c.rotate(ro);c.scale(z*sx,z*sy);critter(c,s.c,ta,(n+i*700)%2600<110||ht<260);
  if(f.sp){f.sp=f.sp.filter(q=>n-q.t<14000);for(const q of f.sp){const a=(n-q.t)/1000;c.save();c.globalAlpha=Math.min(1,(14-a)/3);c.translate(q.x,q.y+Math.min(46,a*5));c.rotate(q.a);const k=spring(a*5);c.scale(k,k*(1+a*.03));c.fillStyle='#ff9a1f';c.strokeStyle=INK;c.lineWidth=3;c.beginPath();for(let j=0;j<=14;j++){const w=j/14*6.283,r=q.r*(j%2?.68:1.15);c[j?'lineTo':'moveTo'](Math.cos(w)*r,Math.sin(w)*r)}c.closePath();c.stroke();c.fill();c.fillStyle='#ffd29a';c.beginPath();c.arc(-3,-3,q.r*.3,0,7);c.fill();c.restore()}}
  if(last&&!busy&&b>360){if(s.id===last.lo)pic(c,art().pot,-88,-256,176,137);else if(s.id===last.hi)pic(c,art().crown,-76,-280,152,105)}c.restore();
  if(busy){/* 연필 */const q=Math.sin(n*.017+i)*9;c.save();c.translate(x+58*z+q,y-62*z);c.rotate(.6);c.fillStyle='#ffd83d';c.strokeStyle=INK;c.lineWidth=2.4;c.beginPath();c.rect(-5,-34,10,34);c.fill();c.stroke();c.beginPath();c.moveTo(-5,0);c.lineTo(0,11);c.lineTo(5,0);c.closePath();c.fillStyle='#ffe9c4';c.fill();c.stroke();c.restore()}})}

/* ----- 한 판 ----- */
const inTime=()=>G&&now()-G.t0<COUNT+DRAW_T,hash=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
/* 봇은 정해진 때 다 그린 것으로 보여 준다 */
const finished=id=>!!D[id]||!!G?.seats.find(s=>s.id===id&&s.b)&&now()-G.t0>COUNT+9000+hash(id)%16000;
function start_(){if(!boss()||ph!=='lobby')return;const S=seats();if(S.length<2)return;const m={f:me.id,R:R+1,seats:S.map(s=>({id:s.id,n:s.n,c:s.c,b:s.b?1:0})),dark:dark?1:0,bet,bx};net.send('go',m,true);onGo(m);ev('party_go',{n:S.filter(s=>!s.b).length,bots:S.filter(s=>s.b).length,mode:dark?'blind':'open'})}
const seatOf=x=>x&&typeof x.id==='string'&&/^[\w-]{4,20}$/.test(x.id)?{id:x.id,n:nick(x.n)||'이름 없음',c:has(CH,x.c)||BOT.some(b=>b[0]===x.c)?x.c:'tiger',b:x.b?1:0}:null;
function onGo(p){const r=p.R|0,S=(Array.isArray(p.seats)?p.seats:[]).slice(0,MAX).map(seatOf).filter(Boolean);if(r<=R||S.length<2)return;stopShow();endDraw();R=r;G={f:p.f,R:r,seats:S,dark:p.dark?1:0,bet:betOk(p.bet)?p.bet:0,bx:line_(p.bx),t0:now()-(p.el||0)};bet=G.bet;bx=G.bx;dark=!!G.dark;D={};SH=null;ink=[];inkT=0;ph='draw';idle=now();for(const m of M.values())m.r=false;$('ptJ').open&&me.in&&$('ptJ').close();$('ptBt').open&&$('ptBt').close();if($('dlg').open)$('dlg').close();$('ptQ').open&&$('ptQ').close();$('ptY').hidden=true;
 screen(p.quiet?'wait':'lobby');if(p.quiet)return;countdown()}
const playing=()=>!!G?.seats.some(s=>s.id===me.id);
function countdown(){const g=G,N=$('ptN');if(now()-g.t0>COUNT-300){if(!playing())screen('wait');return}N.hidden=false;N.innerHTML=`<span>30초 안에<br><i>${g.dark?'눈 감고 ':''}한반도</i>를 그리세요</span>`;beep(220,.3,.1,'square');
 const L=mix(CNT);[3,2,1].forEach((k,i)=>setTimeout(()=>{if(G!==g||!PT)return;N.innerHTML=`<b>${k}</b><span class="c">${L[i]}</span>`;beep(440+i*70,.14,.14,'square');try{navigator.vibrate?.(30)}catch{}},900*(i+1)))}
function beginDraw(){$('ptN').hidden=true;blind=!!G.dark;going=false;reset();rec=[];G.d0=now();document.body.classList.add('party');screen('draw');size();ui();ava();slam('시작!',650);beep(880,.35,.14,'square');nag={}}
function endDraw(){if(!rec)return;shiftId++;rec=null;cur=null;pid=null;scratch(0);phase='party';document.body.classList.remove('party','drawing');$('ptD').hidden=true;$('ptI').replaceChildren();$('ptTk').replaceChildren()}
function ava(){const A=$('ptA');A.replaceChildren();G.seats.filter(s=>s.id!==me.id).forEach(s=>{const e=document.createElement('span'),c=document.createElement('canvas');c.width=88;c.height=100;const x=c.getContext('2d');x.translate(44,96);x.scale(.39,.39);critter(x,s.c);e.dataset.id=s.id;e.title=s.n;e.append(c);A.append(e)})}
/* 그리는 동안 위에 잠깐 뜨는 한마디 */
let nag={};const tick_=t=>{if(!rec)return;const e=document.createElement('span');e.textContent=t;$('ptTk').replaceChildren(e);clearTimeout(tick_.t);tick_.t=setTimeout(()=>e.remove(),2100)};
function hud(){for(const e of $('ptA').children)e.className=finished(e.dataset.id)?'ok':''}
const packLog=()=>{const most=Math.min(90,Math.max(10,Math.floor(1200/rec.length)));return rec.slice(0,80).map(s=>{if(!Array.isArray(s))return Math.max(0,Math.round(s-G.d0));const q=s.length>most?thin(s,most):s,t0=q[0][2]??G.d0;let l=t0;return[Math.max(0,Math.round(t0-G.d0)),...q.flatMap(p=>{const t=p[2]??l,o=[Math.round(p[0]),Math.round(p[1]),Math.max(0,Math.round(t-l))];l=Math.max(l,t);return o})]})};
function submit(auto){if(!rec)return;if(auto&&cur&&pid!==null)up({pointerId:pid});if(!auto){if(cur)return;if(!strokes.length){toast('한 획이라도 그어야죠.');return}const g=strokes[0];if(Math.abs(area(resample(g,120)))<box(g).d**2*.05){toast('땅이 안 보여요. 테두리를 한 바퀴 둘러 주세요.');return}}
 shiftId++;const d={s:strokes.length?[wire(strokes[0],420),...strokes.slice(1,13).map(s=>wire(s,60))]:[],l:packLog(),a:auto?1:0,t:Math.round((now()-G.d0)/100),k:ink.slice(-12)};
 endDraw();D[me.id]=clip(d);net.send('d',{f:me.id,R,d},true);beep(auto?160:700,.25,.14,auto?'sine':'triangle');screen('wait');slam(auto?'그만!':'제출!',auto?900:600,auto?'r':'');if(auto){try{navigator.vibrate?.([80,60,120])}catch{}note('시간 끝! 강제로 걷어 갑니다.')}}
/* 남이 보낸 그림은 숫자만, 정해진 양만 받는다 */
const nums=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(v=>typeof v==='number'&&isFinite(v)&&Math.abs(v)<1e6);
function clip(d){if(!d||typeof d!=='object')return null;const s=(Array.isArray(d.s)?d.s:[]).slice(0,13).filter(a=>nums(a,900)&&a.length>=2&&a.length%2===0),l=(Array.isArray(d.l)?d.l:[]).slice(0,80).filter(a=>typeof a==='number'&&isFinite(a)||nums(a,400)&&a.length>=4&&a.length%3===1);return{s,l,a:d.a?1:0,t:Math.max(0,Math.min(600,d.t|0)),k:(Array.isArray(d.k)?d.k:[]).filter(x=>typeof x==='string').slice(0,12)}}
function got(id,d){if(D[id]||!G.seats.some(s=>s.id===id&&!s.b))return;D[id]=clip(d);if(!D[id]){delete D[id];return}if(scr==='draw'){hud();beep(980,.08,.05);const s=G.seats.find(q=>q.id===id),left=G.seats.filter(q=>q.id!==me.id&&!finished(q.id)).length,t=(D[id].t/10).toFixed(0);tick_(left?pick([`${s.n} 제출. ${t}초 컷`,`${s.n}, 벌써 다 그림`,`${s.n} 제출. 자신감인지 포기인지`],'fin'):`${me.n}만 그리는 중. 다들 기다려요`)}else if(scr==='wait')pop('다 그림!',...(spot_(id)||[0,0]));render()}
function take(o){if(o&&typeof o==='object')for(const[k,d]of Object.entries(o))if(!D[k]&&G.seats.some(s=>s.id===k)){const q=clip(d);if(q)D[k]=q}}
/* 먼저 끝낸 사람의 특권: 아직 그리는 친구 화면에 던진다 */
function throwInk(to){const c=2600-(now()-inkT);if(c>0){note(`장전 중. ${(c/1000).toFixed(1)}초`,700);return}inkT=now();net.send('ink',{f:me.id,R,to});splash(me.id,to)}
function splash(f,to){const s=G?.seats.find(q=>q.id===f),a=s&&CH[s.c];if(!a)return;if(to===me.id&&rec){ink.push(f);if($('ptI').children.length>1)return;const e=document.createElement('div');e.style.left=22+Math.random()*56+'%';e.style.top=30+Math.random()*42+'%';e.innerHTML=BLOB(a[3])+`<b>${esc(s.n)}<br>${a[2]} 투척</b>`;$('ptI').append(e);plop(true);try{navigator.vibrate?.(60)}catch{}setTimeout(()=>e.remove(),2300)}
 else if(scr==='wait')toss(f,to,1,BLOB(a[3]),a[2]+'!')}
/* 지목: 변명을 낸 사람은 가짜 같은 사람을 하나 고른다. 결과는 심사 첫 장면에서 공개한다. 둘이면 고를 게 없으니 건너뛴다 */
const voting=()=>scr==='wait'&&!!G?.q&&!SH&&G.seats.length>2&&playing()&&!!G.pl?.[me.id];
function vote(f,to){if(!G||typeof to!=='string'||!G.seats.some(q=>q.id===f)||!G.seats.some(q=>q.id===to))return;(G.vt??={})[f]=to;if(scr!=='wait'){return}if(f===me.id){beep(f===to?240:360,.16,.12,'square');const z=spot_(to);if(z)pop(f===to?'자수!':'지목!',...z)}else{const z=spot_(f);if(z&&voting())pop('지목 완료',...z)}render()}
/* 결승: 둘 중 가짜를 고른다. 방청석 캐릭터가 고른 쪽으로 뛰어간다 */
let pkT=0;function picked(f,k){const r=SH?.reel;if(!r||(k!==0&&k!==1)||!G.seats.some(q=>q.id===f)||r.picks[f]?.k===k)return;r.picks[f]={k,at:now()-SH.t0,was:r.picks[f]?.k}}
function choose(k){const r=SH?.reel;if(!r||!playing()||r.seg[r.find(now()-SH.t0)].k!=='vote'||r.picks[me.id]?.k===k||now()-pkT<350)return;pkT=now();audio();picked(me.id,k);net.send('pk',{f:me.id,R,s:k});beep(k?520:420,.12,.12,'square');try{navigator.vibrate?.(25)}catch{}[...$('ptPk').children].forEach((b,i)=>b.setAttribute('aria-pressed',i===k))}
/* 꼴찌의 항소: 한 판 더 하자고 모두에게 알린다 */
function appeal(id){const m=M.get(id);if(!m)return;note(`${m.n}님이 항소했습니다. 재심 어때요?`,4500);beep(330,.12,.14,'square');setTimeout(()=>beep(330,.12,.14,'square'),170);const b=$('ptE').querySelector('.g');if(scr==='end'&&b){b.textContent='재심 열기';b.classList.add('call')}}
/* 최후 변론: 다 그리고 나면 자기 그림을 보면서 변명을 적는다. 심사 때 캐릭터가 읽는다 */
const myPls=d=>{const e=exam(d),r=e.r,L=[],w=G.seats.find(q=>q.id===d.k[d.k.length-1]);if(w)L.push(`${w.n}님이 던졌잖아요`,'앞이 안 보였어요');if(!r)return[...L,'여백의 미예요','아직 1장짜리 예고편이에요'];if(!r.dok)L.push('독도는 가슴에 있어요','독도는 말로 지킬게요');if(!r.jeju&&!r.big)L.push('제주도는 날씨 탓에 결항','제주도는 유료 결제예요');if(r.big)L.push('제주도가 좋아서요');if(r.tilt)L.push('지구가 원래 기울었어요');if(r.asp>1.2)L.push('한반도도 벌크업해요');if(r.asp<.82)L.push('요즘 다이어트 중이래요');if(e.open)L.push('환기 좀 시켰어요');if(d.l.filter(a=>typeof a==='number').length>1)L.push('지우개가 망쳤어요');if(d.a)L.push('1초만 더 있었으면…');if(d.t<90)L.push('원래 천재는 빨라요');if(r.score>=82)L.push('지도 안 봤어요. 진짜로');if(G.dark)L.push('눈 감았잖아요!');return L};
const PLS=['그릴 땐 완벽했거든요','폰이 작아서 그래요','저 이과예요','손가락이 두꺼워서요','한국인 맞아요. 김치 먹어요','제 마음속 한반도예요','아니 진짜 다 알았는데','손이 미끄러졌어요','고양이가 밟았어요','이게 최신 지도예요','왼손으로 그렸어요','누가 귤 던졌잖아요','지구 온난화 때문입니다','엄마가 불렀어요','이거 북극에서 본 거예요','일부러 못 그렸어요','다들 이 정도 아니에요?','한반도 어릴 때 사진이에요','스티브 잡스도 못 그려요'];
function onAsk(){if(!G||G.q||SH)return;if(rec)submit(true);G.q=now();G.pl??={};if(!playing()||!D[me.id])return;const Y=$('ptY'),v=D[me.id];Y.style.setProperty('--t',PLEA_T+'ms');Y.querySelector('input').value='';Y.querySelector('div').replaceChildren(...mix([...new Set([...mix(myPls(v)).slice(0,2),...mix(PLS)])].slice(0,4)).map(t=>btn(t,'',()=>plead(t))));$('ptN').hidden=true;Y.hidden=false;render();beep(330,.3,.12,'square');setTimeout(()=>beep(440,.4,.12,'square'),160);
 requestAnimationFrame(()=>{const o=Y.querySelector('canvas'),w=o.clientWidth,h=o.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!w||h<40)return;o.width=w*d;o.height=h*d;const c=o.getContext('2d');c.scale(d,d);mug(c,v,w/2,h/2,w-30,h-24)});
 const g=G;setTimeout(()=>{if(G===g&&!Y.hidden)plead(line_(Y.querySelector('input').value)||pick(PLS,'pls'))},PLEA_T-150)}
function plead(t){if(!G||$('ptY').hidden)return;$('ptY').hidden=true;document.activeElement?.blur?.();t=line_(t);G.pl[me.id]=t;net.send('pl',{f:me.id,R,t},true);beep(700,.2,.12,'triangle');render()}
/* 그림 한 장을 칸에 맞춰 그린다(정답 없이) */
function mug(c,d,cx,cy,w,h,lw_){const e=exam(d),P=e.g?[...e.g,...e.ex.flat()]:retrace(d,e.m,1000).st.filter(s=>s.die==null).flatMap(s=>s.P);c.lineJoin=c.lineCap='round';if(!P.length){TX(c,'백지',cx,cy,Math.min(w,h)*.3,{s:INK});return null}const b=box(P),s=Math.min(w/Math.max(b.w,2),h/Math.max(b.h,2)),T=z=>[(z[0]-b.cx)*s+cx,(z[1]-b.cy)*s+cy],lw=lw_||Math.max(2.5,s*.09);c.strokeStyle=K.coast;c.lineWidth=lw;
 if(e.g){const g=e.g.map(T);smooth(c,g);c.closePath();c.fillStyle=K.land;c.fill();c.stroke();for(const x of e.ex){const z=x.map(T);if(box(z).d<lw*2){c.beginPath();c.arc(z[0][0],z[0][1],lw,0,7);c.fillStyle=K.coast;c.fill()}else{smooth(c,z);c.closePath();c.fillStyle=K.land;c.fill();c.stroke()}}}
 else for(const q of retrace(d,e.m,1000).st)if(q.die==null&&q.P.length>1){smooth(c,q.P.map(T));c.stroke()}
 return{T,s,b}}
const waitTitle=()=>{if(!G)return'';if(voting())return'누가 가짜 한국인일까요?';if(G.q)return'변명 받는 중';const l=Math.max(0,Math.ceil((COUNT+DRAW_T-(now()-G.t0))/1000));return l>0&&G.seats.some(s=>!s.b&&!finished(s.id))?`${Math.min(30,l)}초 남음`:'심사위원 입장 중'};
const waitSub=()=>{const k=G?G.seats.filter(s=>!finished(s.id)).length:0;return!playing()?'구경 중. 심사는 같이 볼 수 있어요':voting()?G.w3?`${Math.max(0,Math.ceil((VOTE_T-(now()-G.w3))/1000))}초 뒤 심사 시작`:'지목 결과는 심사 때 공개합니다':G?.q?'친구들이 변명을 쥐어짜고 있어요':k?`${k}명이 아직 그리는 중`:'곧 심사를 시작합니다'};
let hot=0,rk='',mum=0,idle=0,asks=0,askT=0;function beatRoom(){if(!PT||!me)return;const n=now();
 if(ph==='lobby'&&n-idle>9e5){leave();$('how').textContent='오래 자리를 비워서 단체전 방에서 나왔어요.';return}
 /* 접속 목록에 없는데 소식도 끊긴 사람은 나간 것으로 본다 */for(const m of M.values())if(m!==me&&m.on&&!m.refs?.size&&n-m.seen>12000){m.on=false;m.off=n}
 /* 들어왔는데 방 소식을 못 받았으면 다시 묻는다 */if(first&&me.in&&net?.open&&asks<6&&people().some(m=>m!==me&&m.on)){if(!askT)askT=n+1200;else if(n>askT){askT=n+1500;fresh=n+1400;net.send('peek',{f:me.id,k:asks++})}}
 if(scr==='lobby'&&ph==='lobby'&&me.in&&n>mum){if(mum){const S=seats(),b=pick(S.filter(s=>s.b));if(b)talk(b.id,pick(MUM[b.c],b.c));else if(S.length===1)talk(me.id,pick(SOLO,'solo'))}mum=n+5500+Math.random()*4500}
 if(ph==='draw'&&G){const e=n-G.t0,p=playing();if(p&&!D[me.id]&&!rec&&e>=COUNT&&e<COUNT+DRAW_T-2500)beginDraw();else if(!p&&e>=COUNT&&scr==='lobby'){$('ptN').hidden=true;screen('wait')}else if(p&&!rec&&!D[me.id]&&e>=COUNT+DRAW_T-2500&&scr!=='wait'){$('ptN').hidden=true;screen('wait')}
  if(rec){const l=Math.max(0,Math.ceil((COUNT+DRAW_T-e)/1000));if($('ptK').textContent!==String(Math.min(30,l))){$('ptK').textContent=Math.min(30,l);$('ptD').classList.toggle('hot',l<=10);if(NAG[l]&&!nag[l]){nag[l]=1;tick_(pick(NAG[l]))}if(l<=10&&l>0&&hot!==l){hot=l;beep(l<=3?990:700,.07,.09,'square')}}if(e>=COUNT+DRAW_T)submit(true)}
  const live=G.seats.filter(s=>!s.b&&(s.id===me.id||M.get(s.id)?.on));
  /* 다 모이면 최후 변론, 그다음 심사. 방장이 맡고, 방장 폰이 멈춰 있으면 들어온 순서대로 3.5초씩 기다렸다 대신한다 */
  const all=e>COUNT+DRAW_T+GRACE||e>COUNT+2500&&live.length&&live.every(s=>D[s.id]),turn=(boss()?0:rank())*3500;
  if(me.in&&!SH&&all){if(!G.q){G.w??=n;if(n-G.w>600+turn){net.send('ask',{f:me.id,R},true);onAsk(0)}}else if(live.every(s=>G.pl?.[s.id])||n-G.q>PLEA_T+1200){/* 변명이 다 모이면 지목을 마저 기다린다 */G.w3??=n;if(G.seats.length<3||live.every(s=>G.vt?.[s.id])||n-G.w3>VOTE_T){G.w2??=n;if(n-G.w2>400+turn)launch()}}}
  if(e>COUNT+DRAW_T+GRACE+PLEA_T+VOTE_T+24000&&!SH){ph='lobby';screen('lobby');note('심사가 시작되지 않았어요. 다시 시작해 주세요.')}}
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
function roasts(d,e,who,used,votes=0){const n=who.n+'님',r=e.r,one=(a,k)=>{const l=a.filter(x=>!used.has(x)),v=(l.length?l:a)[Math.floor(Math.random()*(l.length||a.length))];used.add(v);return v},L=[],add=(w,k,q)=>L.push({p:w+Math.random()*1.2,w:k,...q}),any=a=>a[Math.floor(Math.random()*a.length)];
 if(!r)return[{w:'dokgull',c:null,z:0,fx:'텅',g:'weed',cr:'국토 통째 분실',t:one(['여기 분명 나라가 있었는데요','땅이 없어서 계속 날고 있어요','앉을 데가 없어요. 다리 아파요','혹시 투명 한반도예요?']),h:'한반도 행방불명',b:1},{w:'tiger2',c:null,z:0,fx:'',g:'weed',cr:'국토 통째 분실',t:one([`${n}, 5천 년 역사를 지우셨어요`,`${n}이 다 가져갔대요`,'빙하기도 이 정도는 아니었어요',`${n}, 단군 할아버지가 찾으세요`]),h:`${who.n}, 국토 전체 분실`,b:1}];
 const v=r.tier[1],food=Object.keys(FOOD).find(k=>v===`이건 ${k}입니다`),lk=r.like[0];
 if(food)add(9,FOOD[food][0],{g:'twin',cr:`${food} 사칭`,c:null,fx:'찰칵',t:['어머, 우리 막내예요','얘가 왜 한반도 옷을 입고 있죠?',`${n}, 우리 애 그려 줘서 고마워요`,'저 지금 거울 보는 줄 알았어요',FOOD[food][3]],h:`${food} 측 “우리 애 맞다”`,b:1});
 else if(r.tier[0]<=0&&v.includes('남한'))add(9,'tiger2',{g:'cut',cr:'국토 절반 횡령',c:[.5,-1.6],z:1.2,fx:'싹둑',t:['반만 그렸으니 점수도 반만요',`제 상체, ${n}이 가져갔어요`,'북쪽은 다음 주에 배송되나요?'],h:'한반도, 절반만 도착',b:1});
 else if(r.tier[0]<=0||lk.v>r.b.iou&&r.score<60)add(8,'sat',{g:'fly',cr:`${lk.n} 밀반입`,c:null,fx:'이민',t:[`${n}, ${lk.n} 지도는 잘 그리시네요`,`${lk.n} 사람들이 고맙대요`,`여긴 ${lk.n}인데요. ${n} 여권 주세요`,`${n}, ${lk.n} 대사관에서 전화 왔어요`],h:`${lk.n} 지도로 확인`,b:1,gh:LIKE.findIndex(l=>l.n===lk.n)});
 if(!r.dok)add(6.4,'dokgull',{g:'sonar',cr:'독도 유기',sg:'분실 신고',c:DOK,z:.5,fx:'휑',t:['노래방 가면 1절은 부르면서',`저 지금 ${n} 폰 위에 앉아 있어요`,`${n}, 독도 입국 금지입니다`,`${n}, 노래방에서 독도는 우리 땅 금지요`,...ISLE.dok.q],h:'독도가 지도에서 빠졌다',b:1});
 if(r.big)add(6,'harubang',{g:'grow',cr:'제주도 불법 증축',sg:'제주 대륙',c:JEP,z:.9,fx:'쭈욱',t:['저 혼자 대륙 됐는데요','한라산 입구까지 버스로 이틀이에요','제가 이렇게 넓은 데 살았나요?'],h:'제주도, 육지를 넘본다',b:1});else if(!r.jeju)add(5.6,'harubang',{g:'gyul',cr:'제주도 실종 방치',sg:'실종 신고',c:JEP,z:.7,fx:'뿅',t:[`${n}, 먹은 귤 다 토해 내세요`,`${n}은 제주 항공권 검색 금지예요`,'저 빼고 찍은 단체 사진 같네요',...ISLE.jeju.q],h:'제주도가 사라졌다',b:1});
 for(const b of r.bad){const q=LOCAL[b.r.n],k=b.r.miss.includes(b.t[1])?'m':'o';add(3+(r.rate[b.r.n]||0)*5,q.who,{g:k==='m'?'shark':'apt',cr:k==='m'?`${b.r.n} 침수 방조`:`${b.r.n} 무단 매립`,sg:k==='m'?any(['침수 지역','배 타세요','수심 50m','입수 금지']):any(['무단 매립','불법 확장','분양 중','신도시 예정']),c:b.r.c,z:b.r.r,fx:SFX[q[k][1]]||'헉',t:[...XL[b.r.n][k](n),...XL[b.r.n][k](n),...q[k].slice(3)],h:q[k][2],b:1})}
 if(r.asp>1.2)add(5,'tiger2',{g:'fat',cr:'한반도 과식 방조',c:null,fx:'퉁퉁',t:['바지가 안 잠겨요','저 이렇게 안 쪘거든요?','야식은 그린 사람이 먹었는데요'],h:`실제보다 ${Math.round((r.asp-1)*100)}% 뚱뚱`,b:1});else if(r.asp<.82)add(5,'tiger2',{g:'thin',cr:'한반도 굶긴 죄',c:null,fx:'홀쭉',t:['저 어제부터 굶었어요','저 지금 종이 인형이에요','밥 좀 주세요. 바람에 날아가요'],h:`실제보다 ${Math.round((1-r.asp)*100)}% 홀쭉`,b:1});
 if(r.tilt)add(4.6,'sat',{g:'tilt',cr:'국토 삐딱하게 걸기',c:null,fx:'삐딱',t:['액자 좀 똑바로 걸어 주세요','저 우주에서 고개 돌리고 있어요',`${n}, 폰을 옆으로 들고 계셨죠?`],h:`${r.tilt>0?'오른쪽':'왼쪽'}으로 ${Math.abs(r.tilt)}도 기울었다`,b:1});
 if(e.open)add(4.4,'duck',{g:'leak',cr:'국경 문단속 소홀',c:null,fx:'콸콸',t:['방충망이라도 달아 주세요','땅에 문이 열려 있어요. 바닷물 들어와요','테두리 닫고 다니세요. 추워요'],h:'해안선, 문 열어 놓고 외출',b:1});
 if(r.junk)add(5.2,'seal',{g:'flag',cr:'무허가 섬 건축',sg:'분양 중',c:e.ex.map(x=>{const b=box(x);return[b.cx,b.cy]}).find(p=>dist(p,JEP)>1.4&&!(p[0]>1.25&&p[1]>-2&&p[1]<2.15)&&!inside(r.g,...p))||null,z:.5,fx:'분양',t:[`${who.n}도가 생겼어요. 분양합니다`,`지도에 없는 섬, ${who.n}도입니다`],h:`새 섬 ‘${who.n}도’ 발견`,b:1});
 if(r.eggs.includes('dong'))add(6,'dokgull',{g:'spark',cr:'독도 과잉 사랑',c:DOK,z:.5,fx:'감동',t:['동도 서도 나눠 찍은 거 봤어요. 눈물 나요'],h:'독도를 둘로 나눠 찍었다',b:0});
 /* 그리는 과정 목격담 */const un=d.l.filter(a=>typeof a==='number').length,st=d.l.filter(Array.isArray),g0=st.length?Math.round(st[0][0]/1000):0;let mx=0,e_=0;for(const a of st){mx=Math.max(mx,e_?a[0]-e_:0);e_=a[0];for(let i=3;i<a.length;i+=3)e_+=a[i]}
 if(un>1)add(5.2,'sat',{g:'erase',cr:'지우개 혹사',c:null,fx:'쓱싹',t:[`${un}번 지우는 거 위성에서 다 봤어요`,`지우개가 ${n}한테 사과받고 싶대요`,`${un}번 지우고 이게 최종본이에요?`],h:`되돌리기 ${un}회 적발`,b:1});
 if(g0>5)add(4.6,'sat',{g:'weed',cr:'시작부터 멍때림',c:null,fx:'멍…',t:[`${g0}초 동안 빈 화면만 보시던데요`,'첫 획 기다리다 한 바퀴 돌고 왔어요'],h:`첫 획까지 ${g0}초, 긴장한 기색 역력`,b:1});
 if(mx>5000)add(5,'sat',{g:'find',cr:'검색 의혹',c:null,fx:'일시정지',t:[`중간에 ${Math.round(mx/1000)}초 멈추셨죠? 검색했어요?`,'그리다가 한국 생각이 안 나셨나 봐요'],h:`작전 타임 ${Math.round(mx/1000)}초`,b:1});
 if(d.t&&d.t<90)add(5.4,'sat',{g:'zoom',cr:'과속',c:null,fx:'후다닥',t:[`${(d.t/10).toFixed(1)}초 만에 5천 년 역사를 끝냈어요`,'컵라면 뚜껑도 못 열 시간인데요',`${n}, 뒤에 누가 쫓아와요?`],h:`${(d.t/10).toFixed(1)}초 만에 제출`,b:1});
 /* 미리 지목당한 사람 */if(votes>1)r.score<62?add(5.6,'bear',{g:'point',cr:'다들 알고 있었음',c:null,fx:'그럼 그렇지',t:[`${votes}명이 미리 지목했어요. 보는 눈 있네`,`그리기도 전에 ${votes}표 받으셨던데요`],h:`친구 ${votes}명, 이미 알고 있었다`,b:1}):add(5.8,'bear',{g:'point',cr:'억울하게 의심받음',c:null,fx:'어라?',t:[`${votes}명이 의심했는데 멀쩡하네요`,`${n}을 찍은 ${votes}명, 사과하세요`],h:`지목 ${votes}표, 알고 보니 생사람`,b:0});
 const top=r.score>=80,good=REG.filter(q=>r.rate[q.n]<.16).sort((a,b)=>r.rate[a.n]-r.rate[b.n]).slice(0,3).map(q=>{const l=LOCAL[q.n];return{w:l.who,g:'spark',cr:'너무 잘 그림',sg:'모범 해안',c:q.c,z:q.r,fx:'완벽',t:l.g[1],h:l.g[0],b:0}});
 if(top){add(9,'sat',{g:'scan',cr:'지도 유출 의혹',c:null,fx:'소름',t:[`${n}, 지도 보고 그렸죠?`,'제 사진 어디서 유출됐지?',`${n} 방 벽지가 한국지도래요`],h:'위성 사진과 구분 불가',b:0});add(7,'tiger2',{g:'spark',cr:'지도 유출 의혹',c:null,fx:'찰칵',t:['저 지금 거울 보는 줄 알았어요','프로필 사진으로 쓸게요'],h:'호랑이 본인 확인 완료',b:0})}
 L.sort((a,b)=>b.p-a.p);const o=[];for(const q of[...L,...good])if(o.length<2&&!o.some(x=>x.w===q.w))o.push(q);if(r.score>=60&&!top&&good[0]&&Math.random()<.4&&good[0].w!==o[0]?.w)o[1]=good[0];
 while(o.length<2)o.push({w:'bear',g:'weed',cr:'한국인 사칭',c:null,z:0,fx:'음',t:o.length?'더 말하면 제가 울 것 같아요':'할 말을 잃었습니다',h:'심사위원, 말문이 막혔다',b:1});
 /* 약한 것 먼저, 센 것 나중 */return o.reverse().map(({w,c,z,fx,t,h,b,gh,sg,g,cr})=>({w,g:g||'',cr:cr||'한국인 사칭',sg:sg||'',c:c?[+c[0].toFixed(2),+c[1].toFixed(2)]:null,z:z||0,fx,t:Array.isArray(t)?one(t):t,h,b,...(gh>=0?{gh}:{})}))}
function plea(d,e,id,used){const s=e.score,w=G.seats.find(q=>q.id===d.k[d.k.length-1]);let l;if(w&&s<80&&Math.random()<.75)l=[`${w.n}님이 ${CH[w.c]?.[2]||'귤'} 던졌잖아요`,d.k.length>1?`${CH[w.c]?.[2]||'귤'} ${d.k.length}번 맞았거든요?`:'화면이 안 보였어요'];else if(!e.r)l=['여백의 미예요','펜이 안 나왔어요','설치 미술인데요','마음으로 그렸어요'];else if(G.dark)l=['눈 감았잖아요!','눈 뜨면 잘 그려요','실눈 떴으면 이렇게 나왔겠어요?'];else if(s>=82)l=['지도 안 봤어요. 진짜로','그냥 그렸는데 이렇게 됐어요','지리 선생님, 보고 계시죠?'];else if(d.a)l=['30초가 너무 짧잖아요','1초만 더 있었으면…','다 그리려고 했는데 뺏겼어요'];else l=['그릴 땐 완벽했거든요','폰이 작아서 그래요','저 이과예요','손가락이 두꺼워서요','한국인 맞아요. 김치 먹어요','제 마음속 한반도예요','아니 진짜 다 알았는데','손이 미끄러졌어요'];
 const f=l.filter(x=>!used.has(x)),v=pick(f.length?f:l,'pl');used.add(v);return v}
const RB=['받아들이지 않습니다','심사위원단, 단체로 한숨','변호사가 먼저 퇴근했습니다','본인만 믿는 중입니다','그럴 줄 알았습니다','방청석도 안 믿습니다','녹음은 해 두겠습니다','길게 들을 말이 아니네요','변명도 다시 그려 오세요'],RB2=['일단 믿어 드립니다','의심스럽지만 통과','반박할 수가 없습니다'];
/* 변명에 들어 있는 말을 듣고 받아친다. 위에 있는 것부터 */
const RBK=[[/엄마|아빠|부모|할머니|할아버지|누나|언니|오빠|동생/,['가족은 건드리지 맙시다','집에 전화해서 확인하겠습니다']],[/독도/,['독도는 말이 아니라 점으로 지킵니다']],[/제주/,['제주도민이 듣고 있습니다']],[/폰|화면|액정|갤럭시|아이폰|배터리/,['폰은 묵비권을 쓰는 중입니다','다른 분들도 폰으로 그렸습니다']],[/지우개|펜|연필/,['지우개도 할 말 있답니다','도구 탓은 가중 처벌입니다']],[/손|왼손|손목/,['손은 시키는 대로 했답니다','머리가 시킨 거잖아요']],
 [/귤|먹물|새똥|던졌|던진|방해|앞이 안/,['맞기 전 그림도 확인했습니다','던진 사람은 따로 부르겠습니다']],[/시간|초만|급했|급해|30초/,['30초는 모두에게 똑같았습니다','한 시간 드려도 똑같을 겁니다']],[/고양이|강아지|개가|댕댕/,['고양이를 증인으로 부르겠습니다']],[/이과|문과|예체능|공대|전공/,['전공은 참작하지 않습니다','이과한테 사과하세요']],[/눈 감|안 보|안경|렌즈/,['눈은 죄가 없습니다','마음의 눈은 어디 갔죠?']],
 [/취했|취해|취한|한잔|술을|술 ?마|술김|졸려|졸았|졸다|피곤|잠이|잠결/,['맨정신이어도 이랬을 겁니다']],[/미안|죄송|잘못했|반성|용서/,['사과는 받고, 벌칙도 드립니다']],[/인정|자백|맞습니다|제가 범인/,['자백으로 처리합니다']],[/김치|한국인|애국|주민등록|태극기/,['김치는 외국인도 먹습니다','그걸 지도로 증명하셨어야죠']],[/예술|미술|추상|피카소|마음속|감성|작품|여백|잡스/,['여긴 미술관이 아닙니다']],
 [/지구|온난화|해수면|지진|위성|북극|최신/,['기상청은 처음 듣는다고 합니다']],[/학교|선생|배운|안 배|지리|수업/,['지리 선생님께 전달했습니다']],[/일부러|봐준|봐줬/,['일부러였으면 더 나쁩니다']],[/몰라|모르|까먹/,['모르면 다입니까']],[/게임|재미|장난/,['저희는 지금 진지합니다']],[/^아니|억울|진짜/,['억울한 건 한반도입니다']],[/[ㅋㅎ]{2}/,['지금 웃음이 나옵니까?']],[/\?/,['질문은 저희가 합니다']]];
/* 판사의 대답 */
function ruling(t,s,e,safe,used){const w=G.seats.find(q=>q.id!==s.id&&[...q.n].length>1&&t.includes(q.n));let z=safe&&e.score>=80?RB2:null;if(!z){if(w)z=['남 탓은 가중 처벌입니다',`${w.n}님, 가만히 계실 건가요?`];else z=RBK.find(k=>k[0].test(t))?.[1]||([...t].length<4?['성의부터 다시 제출하세요']:RB)}
 let f=z.filter(x=>!used.has(x));if(!f.length&&z!==RB2)f=RB.filter(x=>!used.has(x));const v=pick(f.length?f:z,'rb');used.add(v);return v}
/* 검거된 사람의 마지막 말, 1등 상품 */
const LAST=['저 진짜 한국인이에요!!','주민등록증 볼래요?','애국가 4절까지 알아요','엄마한테 전화할래요','변호사 불러 주세요','한 판만 더 해요','저 김치 잘 먹어요','이거 편집해 주세요'],PRIZE=['상금은 없습니다. 명예뿐입니다','다음 판 견제 대상 1순위','부상: 돈가스 세 장','단톡방 지리 담당으로 임명','친구들의 질투를 드립니다'];
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const k=Math.floor(Math.random()*(i+1));[a[i],a[k]]=[a[k],a[i]]}return a};
function launch(){const bots={};for(const s of G.seats)if(s.b&&!D[s.id])D[s.id]=bots[s.id]=clip(botDraw());else if(!s.b&&!D[s.id]&&(s.id===me.id||M.get(s.id)?.on))D[s.id]=bots[s.id]=clip({s:[],l:[],a:1,t:300});
 const S=G.seats.filter(s=>D[s.id]);if(S.length<2){ph='lobby';screen('lobby');note('다들 도망갔어요. 다시 모아 주세요.');share_();return}
 const ids=S.map(s=>s.id),vt={};for(const[f,t]of Object.entries(G.vt||{}))if(ids.includes(f)&&ids.includes(t))vt[f]=t;if(S.length>2)for(const s of S)if(s.b)vt[s.id]=pick(ids.filter(i=>i!==s.id),'v'+s.id);
 const cnt=i=>Object.values(vt).filter(t=>t===i).length,rnd=n=>Math.floor(Math.random()*n);
 const used=told,P={},rows=S.map(s=>({s,e:exam(D[s.id])})).sort((a,b)=>a.e.score-b.e.score||D[b.s.id].t-D[a.s.id].t),lo=rows[0].s.id,nx=rows[1].s.id,hi=rows[rows.length-1].s.id;
 for(const{s,e}of rows){const fin=s.id===lo||s.id===nx,pl=G.pl?.[s.id]||plea(D[s.id],e,s.id,used),ro=roasts(D[s.id],e,s,used,cnt(s.id));
  P[s.id]={sc:e.score,ti:e.r?[e.r.tier[1],e.r.tier[2],e.r.tier[3]]:['백지 제출',['증거','인멸'],'한반도가 통째로 사라졌습니다.'],cr:ro[ro.length-1].cr,ro:fin&&S.length<4?ro:ro.slice(-1),pl,rb:ruling(pl,s,e,!fin,used),sv:e.score<70&&Math.random()<.45?1:Math.random()<.4?2:0}}
 /* 꼴찌와 바로 위 사람이 결승에 남는다. 나머지는 그 전에 점수를 받고 풀려난다 */
 const fin=mix([lo,nx]),plan={ids:[...mix(ids.filter(i=>!fin.includes(i))),...fin],lo,nx,hi,P,vt,bt:G.bet||1+rnd(BET.length-1),rl:G.bet?0:1,lw:pick(LAST,'lw'),pz:pick(PRIZE,'pz'),sd:rnd(1e6)};const m={f:me.id,R,plan,D:bots};net.send('show',m,true);onShow(m)}
const GAGS=['weed','twin','cut','fly','sonar','grow','gyul','shark','apt','fat','thin','tilt','leak','flag','spark','erase','find','zoom','scan','point'];
function cleanPlan(p){try{const ok=i=>G.seats.some(s=>s.id===i),T=(s,n=40)=>String(s??'').slice(0,n),ids=[...new Set(p.ids)].filter(ok);if(ids.length<2||![p.lo,p.nx,p.hi].every(i=>ids.includes(i))||p.lo===p.nx||p.lo===p.hi)return null;const P={},vt={};
 for(const i of ids){const q=p.P[i];P[i]={sc:Math.max(0,Math.min(100,+q.sc||0)),ti:[T(q.ti[0]),[T(q.ti[1][0],8),T(q.ti[1][1],8)],T(q.ti[2],60)],cr:T(q.cr,20)||'한국인 사칭',sv:q.sv===1?1:q.sv===2?2:0,pl:line_(q.pl)||'할 말 없습니다',rb:T(q.rb),ro:q.ro.slice(0,2).map(r=>({w:has(CAST,r.w)?r.w:'bear',g:GAGS.includes(r.g)?r.g:'',c:Array.isArray(r.c)&&isFinite(r.c[0])&&isFinite(r.c[1])?[+r.c[0],+r.c[1]]:null,z:Math.min(2,+r.z||0),fx:T(r.fx,6),t:T(r.t,50),h:T(r.h),b:r.b?1:0,sg:T(r.sg,8),gh:has(LIKE,r.gh)?+r.gh:-1}))};if(!P[i].ro.length)return null}
 for(const[f,t]of Object.entries(p.vt||{}))if(ids.includes(f)&&ids.includes(t))vt[f]=t;const F=[p.lo,p.nx];
 return{ids:[...ids.filter(i=>!F.includes(i)),...ids.filter(i=>F.includes(i))],lo:p.lo,nx:p.nx,hi:p.hi,P,vt,bt:betOk(p.bt)?p.bt:1,rl:p.rl?1:0,lw:T(p.lw,24),pz:T(p.pz,30),sd:Math.abs(p.sd|0)}}catch{return null}}
function onShow(p){if(p.R!==R||SH||!G)return;take(p.D);const plan=cleanPlan(p.plan);if(!plan)return;endDraw();const miss=plan.ids.filter(i=>!D[i]);if(miss.length)net.send('need',{f:me.id,R,ids:miss},true);
 $('ptN').hidden=$('ptY').hidden=true;ph='show';SH={plan,by:p.f,t0:now()-(p.el||0),reel:null,seg:-1,D};SH.reel=reel(plan);art();const s=SH;(function next(i){if(SH!==s||i>=plan.ids.length)return;if(D[plan.ids[i]])exam(D[plan.ids[i]]);setTimeout(next,30,i+1)})(0);
 const tx=JSON.stringify(plan)+G.seats.map(s=>s.n).join('')+BET.join('')+G.bx+SHOWTX;Promise.all([`400 40px "Black Han Sans"`,`800 40px "Gothic A1"`,`400 40px "Nanum Pen Script"`].map(f=>document.fonts.load(f,tx))).catch(()=>{});
 for(const q of Object.values(plan.P)){told.add(q.pl);told.add(q.rb);q.ro.forEach(r=>told.add(r.t))}floats=[];[...$('ptPk').children].forEach((b,i)=>{b.textContent=(G.seats.find(q=>q.id===plan.ids.slice(-2)[i])?.n||'');b.setAttribute('aria-pressed',false)});audio();screen('show');fitS()}
/* 봇의 그림: 진짜 해안선을 적당히 망가뜨린다 */
function botDraw(){const L=.2+Math.random()*1.15,spud=Math.random()<.14,sx=1+(Math.random()-.5)*.55*L,ro=(Math.random()-.5)*.4*L,f=[0,1,2,3].map(()=>Math.random()*7),base=spud?Array.from({length:60},(_,i)=>[Math.cos(i/60*6.283)*2.2,Math.sin(i/60*6.283)*3.1]):thin(REFS,L>.8?34:80),k0=Math.floor(Math.random()*base.length);
 const V=([x,y])=>{const a=Math.atan2(y,x),q=1+L*.15*(Math.sin(a*2+f[0])+Math.sin(a*3+f[1])*.8+Math.sin(a*5+f[2])*.5),X=x*q*sx,Y=y*q;return[(X*Math.cos(ro)-Y*Math.sin(ro))*42+185,(X*Math.sin(ro)+Y*Math.cos(ro))*42+330]};
 const g=resample([...base.slice(k0),...base.slice(0,k0)].map(V),150).map(p=>[p[0]+(Math.random()-.5)*2,p[1]+(Math.random()-.5)*2]),l=[];let t=700+Math.random()*3200;const seg=a=>{const o=[Math.round(t)];a.forEach((p,i)=>{const dt=i?Math.round(40+Math.random()*50):0;t+=dt;o.push(Math.round(p[0]),Math.round(p[1]),dt)});l.push(o)};
 if(Math.random()<.45){seg(g.slice(0,30).map((p,i)=>[p[0]+i*1.6,p[1]-i]));t+=900;l.push(Math.round(t));t+=700}
 const cut=60+Math.floor(Math.random()*50);seg(g.slice(0,cut));t+=600+Math.random()*3500;seg(g.slice(cut-1));const s=[g];for(const[p,q]of[[JEP,.75],[DOK,.55],[ULP,.2]])if(Math.random()<q){t+=500+Math.random()*900;const[x,y]=V(p),a=p===JEP?Array.from({length:14},(_,i)=>[x+Math.cos(i/13*6.4)*15,y+Math.sin(i/13*6.4)*8]):[[x,y]];seg(a);s.push(a)}
 return{s:s.map(a=>a.flatMap(p=>[Math.round(p[0]*10),Math.round(p[1]*10)])),l,a:0,t:Math.min(299,Math.round(t/100))}}
/* 심사 화면에 그릴 글자: 코드에서 그대로 긁어 온다 */
const SHOWTX=[...new Set((reel+'').replace(/\/\*.*?\*\//g,'').match(/[가-힣ㅋ]/g))].join('')+'0123456789.%:“”()!?×→~… ';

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
/* 장면: 줄 세우기(+지목 결과) → 한 명씩 심문 → 남은 둘 → 가짜 고르기 → 점수 공개(바닥이 열린다) → 검거(+벌칙 룰렛) → 1등 */
function reel(plan){const S=G.seats,bt=plan.bt,bx_=G.bx,dk=G.dark,DD=D,lolz={n:{},at:0,b:{}},picks={},who=Object.fromEntries(S.map(s=>[s.id,s])),no=id=>S.findIndex(s=>s.id===id)+1,n=plan.ids.length,F=plan.ids.slice(-2),isF=id=>F.includes(id),
  /* 웃음 포인트는 한 번에 하나씩 나오고, 다 뜬 뒤 글자 수만큼 머문다(RD). 5명부터는 조금 줄인다 */big=n>4,RD=t=>Math.round(Math.max(1400,Math.min(3200,800+[...String(t)].length*95))*(big?.88:1)),/* 머그샷: MF에 플래시, MC에 혐의 */MF=450,MC=850,RP=big?1700:2600,TR=big?500:600,/* 독설 하나(rs): 카메라가 가고 → GG에 몸개그 → SG 뒤에 팻말 → tk에 한마디 */GG=600,SG=650,/* 변명: pn에 판사봉, JG 뒤에 판사의 한마디 */JG=550,TI=2900,HD=big?1500:1800,RV=[900,1500,1200],
  /* 지목표 */vt=Object.entries(plan.vt),tal={};for(const[,b]of vt)tal[b]=(tal[b]||0)+1;const rk=Object.entries(tal).sort((a,b)=>b[1]-a[1]),star=rk[0]?.[1]>1&&rk[0][1]>(rk[1]?.[1]||0)?rk[0][0]:null,VS=1700,VG=big?330:420,VE=VS+vt.length*VG+700,LINE=vt.length?VE+2500:4200,
  VSL=3000,VOL=5400,/* 결승 공개는 통째로 RK배 느리게 */RK=1.25,RCL=6400*RK,RL0=plan.lw?1550+RD(plan.lw):2300,RLD=2300,PB=plan.rl?RL0+RLD:RL0,BUL=PB+900+RD(betOf(bt,bx_)),PZ=1300,CRL=PZ+700+RD(plan.pz);
 const seg=[{k:'open',t:0,len:TI},{k:'line',t:TI,len:LINE}];let LEN=TI+LINE;const put=(k,len,o)=>{seg.push({k,t:LEN,len,...o});LEN+=len};
 for(const id of plan.ids){const P=plan.P[id],fin=isF(id),I=MC+350+RD(P.cr),a0=I,a1=I+RP,a2=a1+TR,rs=[];let x=a2;for(const r of P.ro){const tk=GG+(r.sg&&r.c?1550:1100);rs.push({s:x-a2,tk});x+=tk+400+RD(r.t)}const a3=x,pn=450+RD(P.pl),a4=a3+pn+JG+300+RD(P.rb);put('p',a4+(fin?HD:RV[P.sv]+Math.max(big?2400:2800,500+RD(P.ti[2]))),{id,fin,a0,a1,a2,a3,a4,rs,pn,rv:RV[P.sv]})}
 put('vs',VSL);put('vote',VOL);put('race',RCL);put('bust',BUL);put('crown',CRL);
 const bank=new Map();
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
  if(o.out>0){const z=Q(REF);path(c,z.slice(0,Math.max(2,Math.round(z.length*o.out))),o.out>=1);c.strokeStyle=K.red;c.lineWidth=Math.max(3.5,s*.055);c.stroke();path(c,Q(JEJU));c.stroke();for(const p of[ULP,DOK]){c.beginPath();c.arc(X(p[0]),Y(p[1]),Math.max(4,s*.075),0,7);c.fillStyle=K.red;c.fill()}}
  if(o.gh>=0&&v.e.g){v.gh??=move(LIKE[o.gh].p,fit(resample(LIKE[o.gh].p,200),target(v.e.g)).m);path(c,Q(v.gh));c.save();c.globalAlpha=o.ga*.45;c.fillStyle='#7b5cd6';c.fill();c.globalAlpha=o.ga;c.strokeStyle='#5a3cc0';c.lineWidth=5;c.stroke();c.restore()}
  return{X,Y,s}};
 const yap=(t,s)=>{const d=[...s].length*78;return t>0&&t<d?Math.abs(Math.sin(t/85))*(.5+.5*Math.abs(Math.sin(t/230))):0};
 /* 말풍선: 왼쪽 아래 인물 옆 */
 const bubble=(c,s,k,by,x0=258)=>{if(k<=0)return;c.save();c.font=`400 50px ${HAN}`;const l=wrapK(c,s,400),w=Math.max(...l.map(z=>c.measureText(z).width))+56,h=l.length*60+38,x=Math.min(x0,720-22-w),y=by-66-h;c.translate(x,y+h);c.scale(k,k);c.translate(-x,-y-h);c.lineJoin='round';const tail=()=>{c.beginPath();c.moveTo(x+18,y+h-46);c.lineTo(x-24,y+h+18);c.lineTo(x+62,y+h-12);c.closePath()};c.strokeStyle=INK;c.lineWidth=12;rrect(c,x,y,w,h,24);c.stroke();tail();c.stroke();c.fillStyle='#fff';c.fill();rrect(c,x,y,w,h,24);c.fill();l.forEach((z,i)=>TX(c,z,x+28,y+51+i*60,50,{a:'left',c:INK}));c.restore()};
 const lower=(c,y,tag,h,u,bg=K.red)=>{const k=eo(u/180);c.fillStyle='#fff';c.fillRect(0,y,720*k,88);c.fillStyle=bg;c.fillRect(0,y,132*k,88);if(k>.7){const p=eo((u-110)/200);TX(c,tag,66,y+46,46,{max:112});c.save();c.beginPath();c.rect(132,y,588,88);c.clip();c.font=`400 50px ${HAN}`;const w=c.measureText(h).width,x=152+(1-p)*90;if(w<640)TX(c,h,x,y+46,50,{a:'left',c:INK,max:552});else{c.font=`400 36px ${HAN}`;const L=wrapK(c,h,556).slice(0,2);L.forEach((z,i)=>TX(c,z,x,y+(L[1]?26+i*40:46),L[1]?36:42,{a:'left',c:INK,max:556}))}c.restore()}};
 const stampAt=(c,x,y,R,s,k)=>{if(k<=0)return;R*=1+(1-k)*1.6;c.save();c.translate(x,y);c.rotate(-.21);c.globalAlpha=k;c.fillStyle='#fffdf6';c.beginPath();c.arc(0,0,R*1.08,0,7);c.fill();c.strokeStyle=K.red;c.lineWidth=R*.09;c.beginPath();c.arc(0,0,R,0,7);c.stroke();c.lineWidth=R*.03;c.beginPath();c.arc(0,0,R*.86,0,7);c.stroke();const z=R*(Math.max(...s.map(x=>x.replace(' ','').length))>2?.5:.62);TX(c,s[0],0,-R*.27,z,{c:K.red});TX(c,s[1],0,R*.34,z,{c:K.red});c.restore()};
 const petals=(c,t,H,col)=>{for(let i=0;i<30;i++){const p=(t*.00028+i*.137)%1;c.save();c.translate((i*97)%720+Math.sin(t*.003+i)*20,-20+p*(H+40));c.rotate(t*.004+i);c.fillStyle=col[i%col.length];c.beginPath();c.ellipse(0,0,10,6,0,0,7);c.fill();c.restore()}};
 /* 방청석: 나머지 사람들. 풀려난 사람은 점수표를 달고, 그중 제일 잘 그린 사람이 왕관을 쓴다 */
 const seen=t=>new Set(seg.filter(s=>s.k==='p'&&!s.fin&&t>=s.t+s.a4+s.rv+250).map(s=>s.id)),judged=t=>new Set(seg.filter(s=>s.k==='p'&&s.fin&&t>=s.t+s.len).map(s=>s.id)),slot={};
 const hatOn=(c,k)=>k==='pot'?pic(c,art().pot,-88,-256,176,137):pic(c,art().crown,-76,-282,152,105);
 const aud=(c,t,y,skip,fun)=>{const L=S.filter(s=>s.id!==skip&&plan.P[s.id]),w=Math.min(132,700/L.length),x0=360-w*(L.length-1)/2,ok=seen(t),hold=judged(t),top=[...ok].sort((a,b)=>plan.P[b].sc-plan.P[a].sc)[0];c.fillStyle='#0b3558';c.fillRect(-30,y-46,780,460);c.fillStyle='#164f7d';c.fillRect(-30,y-46,780,8);
  L.forEach((s,i)=>{const x=x0+i*w,rx=floats.find(f=>f.id===s.id&&now()-f.at<600),f=Math.max(fun*(.55+.45*Math.sin(t*.02+i*2)),rx?1:0),j=f>.1?Math.abs(Math.sin(t*.009+i*1.3))*16*Math.min(1,f+.2):Math.sin(t*.004+i)*1.5;slot[s.id]=[x,y-108];c.save();c.translate(x,y-j);const z=Math.min(.5,w/215);c.scale(z,z);critter(c,s.c,f>.1?.3+.5*Math.abs(Math.sin(t*.014+i)):0,(t+i*600)%2400<100);if(s.id===top)hatOn(c,'crown');c.restore();TX(c,s.n,x,y+18,22,{f:GO,w:800,max:w-8,c:s.id===me.id?K.yel:'#fff'});const tg=ok.has(s.id)?plan.P[s.id].sc.toFixed(1):hold.has(s.id)?'보류':'';if(tg){c.fillStyle=ok.has(s.id)?'#1f8a5f':K.red;rrect(c,x-36,y+32,72,28,6);c.fill();TX(c,tg,x,y+47,22)}})};
 const rxs=c=>{const T_=now();floats=floats.filter(f=>T_-f.at<(f.k===3?1900:1300));for(const f of floats){const p=(T_-f.at)/1300,[x,y]=slot[f.id]||[360,VH-150];if(f.k===3){f.x??=150+Math.random()*420;f.y??=.2+Math.random()*.3;const u=(T_-f.at)/380,X=f.x,Y=f.y*VH;c.save();if(u<1){c.translate(x+(X-x)*u,y+(Y-y)*u-Math.sin(u*Math.PI)*170);c.rotate(u*9);const z=1.5-u*.5;c.scale(z,z);c.fillStyle='#ff9a1f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(0,0,30,0,7);c.fill();c.stroke();c.fillStyle='#5aa845';c.beginPath();c.ellipse(9,-31,14,7,-.5,0,7);c.fill();c.stroke()}else{const q=(u-1)/4;c.globalAlpha=1-c01((q-.5)/.5);c.translate(X,Y+q*46);const z=spring((u-1)*2);c.scale(z,z*(1+q*.3));c.rotate(f.at%6);c.fillStyle='#ff9a1f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();for(let i=0;i<=16;i++){const a=i/16*6.283,r=i%2?34:58+(i*7+Math.floor(f.at))%20;c[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}c.closePath();c.stroke();c.fill();c.fillStyle='#ffd29a';c.beginPath();c.arc(-6,-6,16,0,7);c.fill()}c.restore();continue}/* 던진 귤 말고는 위로 떠오른다 */c.save();c.globalAlpha=1-Math.max(0,(p-.6)/.4);c.translate(Math.max(70,Math.min(650,x+Math.sin(f.at)*26)),y-p*150);c.rotate(Math.sin(f.at*1.7)*.2);const z=spring(p*5);c.scale(z,z);TX(c,RX[f.k],0,0,46,{s:INK,c:[K.yel,'#fff','#7ee081'][f.k]});c.restore()}};
 const wall=(c,VH)=>{c.fillStyle='#e6dcc3';c.fillRect(0,0,720,VH);for(let i=0,y=120;y<VH;y+=74,i++){c.fillStyle=i%2?'#0f253055':'#0f2530';c.fillRect(0,y,720,i%2?3:5);if(!(i%2))for(const x of[46,674])TX(c,String(200-i*5),x,y-20,28,{f:GO,w:800,c:'#0f253099'})}};

 /* ----- 몸개그: 독설에 맞춰 지도 위에서 벌어지는 일. u 시작한 뒤 ms, x·y 그 동네, s 지도 배율, B 그림 상자(화면 좌표), TOP·LT 지도 위아래 끝 ----- */
 const ink=(c,f,lw=5)=>{if(f){c.fillStyle=f;c.fill()}c.strokeStyle=INK;c.lineWidth=lw;c.stroke()},star4=(c,x,y,r,f)=>{if(r<=0)return;c.beginPath();for(let i=0;i<8;i++){const a=i*.7854,q=i%2?r*.34:r;c[i?'lineTo':'moveTo'](x+Math.cos(a)*q,y+Math.sin(a)*q)}c.closePath();ink(c,f,4)},
  arr=(c,x,y,a,l,f)=>{c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,-9);c.lineTo(l-30,-9);c.lineTo(l-30,-26);c.lineTo(l,0);c.lineTo(l-30,26);c.lineTo(l-30,9);c.lineTo(0,9);c.closePath();c.lineJoin='round';ink(c,f,5);c.restore()},
  orange=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,7);ink(c,'#ff9a1f',4);c.beginPath();c.ellipse(x+r*.3,y-r*1.02,r*.46,r*.22,-.5,0,7);ink(c,'#5aa845',3)},
  tag=(c,s,x,y,z,bg,col='#fff',r=0)=>{c.save();c.translate(x,y);c.rotate(r);c.font=`400 ${z}px ${HAN}`;const w=c.measureText(s).width+z*.8;rrect(c,-w/2,-z*.76,w,z*1.46,z*.2);ink(c,bg,Math.max(4,z*.1));TX(c,s,0,z*.02,z,{c:col});c.restore();return w};
 const GAG={
  /* 땅이 모자란 자리: 상어가 맴돈다 */
  shark(c,u,x,y,s){for(let i=0;i<2;i++){const a=u*.0033+i*3.14,d=Math.sin(a)>0?-1:1,z=Math.min(1.5,s/66)*(.94+.16*Math.sin(a))*spring(u/300);c.save();c.translate(x+Math.cos(a)*s*.95,y+s*.28+Math.sin(a)*s*.3);c.scale(z*d,z);c.lineJoin='round';c.beginPath();c.moveTo(-26,8);c.quadraticCurveTo(-14,-30,-26,-58);c.quadraticCurveTo(18,-42,30,8);c.closePath();ink(c,'#5b6b78');c.strokeStyle='#fff';c.lineWidth=6;c.beginPath();c.moveTo(-48,10);c.quadraticCurveTo(-24,0,0,10);c.quadraticCurveTo(24,20,50,8);c.stroke();c.restore()}},
  /* 바다를 메운 자리: 아파트가 솟는다 */
  apt(c,u,x,y){const H=[128,186,150,108];for(let i=0;i<4;i++){const k=spring((u-i*110)/280);if(k<=0)continue;const w=60,h=H[i]*k,X=x+(i-1.5)*68-w/2,Y=y+34;c.beginPath();c.rect(X,Y-h,w,h);ink(c,i%2?'#ffe9b8':'#fff');c.fillStyle='#3f93c4';for(let r=0;r<Math.floor(h/28)-1;r++)for(const e of[10,36])c.fillRect(X+e,Y-h+34+r*26,14,14);TX(c,`10${i+1}`,X+w/2,Y-h+18,21,{f:GO,w:800,c:K.red})}},
  sonar(c,u,x,y,s){for(let i=0;i<3;i++){const p=(u*.0009+i/3)%1;c.globalAlpha=1-p;c.strokeStyle=K.red;c.lineWidth=9*(1-p)+2;c.beginPath();c.arc(x,y,s*.3+p*s*1.7,0,7);c.stroke()}c.globalAlpha=1;[[-1.5,.9],[1.1,1.1],[-.9,-1.3]].forEach(([a,b],i)=>{const k=spring((u-200-i*160)/260);c.save();c.translate(x+a*s,y+b*s);c.rotate((i-1)*.25);c.scale(k,k);TX(c,'?',0,Math.sin(u*.006+i)*8,92,{s:'#fff',lw:16,c:K.red});c.restore()})},
  gyul(c,u,x,y,s){for(let i=0;i<7;i++){const k=spring((u-i*70)/240);if(k<=0)continue;const a=i*.9,X=x+Math.cos(a)*s*(.55+i%3*.42),Y=y+Math.sin(a)*s*.5+Math.sin(u*.006+i*2)*6;orange(c,X,Y,27*k);c.strokeStyle='#fff';c.lineWidth=5;c.beginPath();c.moveTo(X-30,Y+15);c.quadraticCurveTo(X-14,Y+8,X,Y+15);c.quadraticCurveTo(X+14,Y+22,X+30,Y+14);c.stroke()}},
  grow(c,u,x,y,s){const p=.5+.5*Math.sin(u*.011);[0,1.571,3.142,4.712].forEach(a=>arr(c,x+Math.cos(a)*(s*.7+p*26),y+Math.sin(a)*(s*.5+p*20),a,84,K.yel))},
  /* 한 판 도플갱어 */
  twin(c,u,x,y,s,o){const B=o.B,z=Math.min(B.w/150,B.h/190),k=Math.floor(u/260)%2;c.save();c.globalAlpha=u<900?k?.92:.12:.92;c.translate(B.cx,B.cy+96*z);c.scale(z,z);critter(c,CAST[o.ro.w][0],.5);c.restore();if(u>620){c.save();const p=spring((u-620)/260);c.translate(360,o.TOP+190);c.scale(p,p);tag(c,'유전자 99% 일치',0,0,48,'#1f8a5f');c.restore()}},
  /* 편도 비행기표 */
  fly(c,u,x,y,s,o){const nm=LIKE[o.ro.gh]?.n||'외국',p=spring((u-150)/360),Y=o.TOP+196;c.save();c.translate(360+(1-p)*600,Y);c.rotate(-.035);rrect(c,-300,-62,600,124,14);ink(c,'#fffdf6',6);c.fillStyle='#0047a0';rrect(c,-300,-62,600,36,14);c.fill();TX(c,'한반도항공 탑승권',-280,-43,23,{a:'left',f:GO,w:800});c.setLineDash([9,9]);c.strokeStyle=INK;c.lineWidth=4;c.beginPath();c.moveTo(168,-26);c.lineTo(168,62);c.stroke();c.setLineDash([]);TX(c,`인천 → ${nm}`,-66,20,54,{c:INK,max:430});TX(c,'편도',234,20,54,{c:K.red});c.restore();
   const f=c01((u-300)/1100),X=-60+f*860,Z=Y+300-f*170;if(f<1){c.save();c.setLineDash([4,20]);c.lineCap='round';c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.moveTo(-60,Y+300);c.lineTo(X-50,Z+10);c.stroke();c.restore();c.save();c.translate(X,Z);c.rotate(-.2);c.beginPath();c.moveTo(-10,-8);c.lineTo(-34,-56);c.lineTo(-10,-56);c.lineTo(26,-8);c.closePath();ink(c,'#cfe0ea');c.beginPath();c.ellipse(0,0,66,17,0,0,7);ink(c,'#fff');c.beginPath();c.moveTo(-62,-6);c.lineTo(-78,-38);c.lineTo(-56,-38);c.lineTo(-40,-10);c.closePath();ink(c,K.red);c.beginPath();c.moveTo(-6,4);c.lineTo(-40,48);c.lineTo(-14,48);c.lineTo(28,4);c.closePath();ink(c,'#cfe0ea');c.restore()}},
  /* 가위가 지나간 자리로 잘려 있다 */
  cut(c,u,x,y,s,o){const Y=o.B.y-6,X=40+640*eio(u/820),a=Math.abs(Math.sin(u*.018))*.5;c.save();c.setLineDash([18,14]);c.strokeStyle=K.red;c.lineWidth=7;c.beginPath();c.moveTo(20,Y);c.lineTo(X,Y);c.stroke();c.restore();for(const d of[-1,1]){c.save();c.translate(X,Y);c.rotate(d*a);c.beginPath();c.moveTo(0,-5*d);c.lineTo(92,0);c.lineTo(0,8*d);c.closePath();ink(c,'#dfe7ea');c.beginPath();c.arc(-40,d*22,20,0,7);c.strokeStyle=INK;c.lineWidth=17;c.stroke();c.strokeStyle=K.red;c.lineWidth=9;c.stroke();c.restore()}},
  /* 안 닫힌 해안선으로 물이 샌다 */
  leak(c,u,x,y,s,o){const[a,b]=o.ends||[[360,300],[360,300]],mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,dx=o.B.cx-mx,dy=o.B.cy-my,L=Math.hypot(dx,dy)||1;for(let i=0;i<26;i++){const p=(u*.0011+i/26)%1,sp=(i*37%11-5)*.05,q=p*Math.min(260,L+90);c.globalAlpha=Math.min(1,u/200)*(1-p*.6);c.beginPath();c.arc(mx+(dx/L+sp*-dy/L)*q,my+(dy/L+sp*dx/L)*q+p*p*70,15-p*7,0,7);ink(c,i%3?'#bfe9ff':'#fff',3)}c.globalAlpha=1;ringMark(c,mx,my,34)},
  flag(c,u,x,y){const k=spring(u/300),X=x+118,Y=y+40;c.save();c.translate(X,Y);c.scale(k,k);c.beginPath();c.rect(-4,-150,8,150);ink(c,'#8a5a33',4);c.beginPath();c.moveTo(6,-148);for(let i=0;i<=8;i++)c.lineTo(6+i*13,-148+Math.sin(u*.012+i*.8)*6);for(let i=8;i>=0;i--)c.lineTo(6+i*13,-86+Math.sin(u*.012+i*.8)*6);c.closePath();ink(c,K.red);TX(c,'내 땅',58,-116,34);c.restore()},
  spark(c,u,x,y,s,o){const w=o.ro.c?s*1.1:o.B.w*.52,h=o.ro.c?s*.9:o.B.h*.46;for(let i=0;i<9;i++){const p=(u*.0011+i*.37)%1,a=i*2.4;star4(c,x+Math.cos(a)*w*(.5+i%3*.3),y+Math.sin(a)*h*(.5+i%2*.45),(18+i%3*10)*Math.sin(p*Math.PI),i%2?'#fff':K.yel)}},
  scan(c,u,x,y,s,o){const B=o.B,p=(u*.0009)%1,Y=B.y-20+(B.h+40)*(p<.5?p*2:2-p*2);c.strokeStyle='#1fbf6b';c.lineWidth=9;for(const[a,b]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const X=B.cx+a*(B.w/2+26),Z=B.cy+b*(B.h/2+26);c.beginPath();c.moveTo(X-a*54,Z);c.lineTo(X,Z);c.lineTo(X,Z-b*54);c.stroke()}const g=c.createLinearGradient(0,Y-60,0,Y);g.addColorStop(0,'#1fbf6b00');g.addColorStop(1,'#1fbf6b88');c.fillStyle=g;c.fillRect(B.cx-B.w/2-26,Y-60,B.w+52,60);c.fillStyle='#1fbf6b';c.fillRect(B.cx-B.w/2-26,Y,B.w+52,7)},
  erase(c,u,x,y,s,o){const B=o.B,X=B.cx+Math.sin(u*.013)*B.w*.36,Y=B.cy+Math.sin(u*.0045)*B.h*.22;for(let i=0;i<14;i++){const p=(u*.0012+i/14)%1;c.globalAlpha=1-p;c.save();c.translate(X+(i*53%120)-60,Y+20+p*150);c.rotate(i+p*5);rrect(c,-10,-4,20,8,4);ink(c,'#8f9aa3',2);c.restore()}c.globalAlpha=1;c.save();c.translate(X,Y);c.rotate(-.35+Math.sin(u*.026)*.1);rrect(c,-66,-36,132,72,12);ink(c,'#fff',6);c.beginPath();c.rect(-66,-36,82,72);ink(c,'#0047a0',6);TX(c,'지우개',-25,2,26);c.restore()},
  /* 검색창에 뭐라고 쳤는지 */
  find(c,u,x,y,s,o){const q='한반도 생긴 거 보여줘',k=spring(u/320),m=[...q].slice(0,Math.floor(Math.max(0,u-260)/62)).join('');c.save();c.translate(360,o.TOP+196);c.scale(k,k);rrect(c,-310,-46,620,92,46);ink(c,'#fff',7);c.strokeStyle=INK;c.lineWidth=9;c.beginPath();c.arc(-258,-5,17,0,7);c.stroke();c.beginPath();c.moveTo(-246,8);c.lineTo(-232,23);c.stroke();TX(c,m+(u%500<250?'|':''),-208,3,48,{a:'left',c:INK});c.restore()},
  zoom(c,u,x,y,s,o){c.save();c.lineCap='round';for(let i=0;i<18;i++){const p=(u*.0026+i*.61)%1,Y=o.TOP+30+(i*97)%(o.LT-o.TOP-60);c.globalAlpha=.9*Math.sin(p*Math.PI);c.strokeStyle='#fff';c.lineWidth=5+i%3*4;const X=760-p*1100;c.beginPath();c.moveTo(X,Y);c.lineTo(X+150+i%4*50,Y);c.stroke()}c.restore()},
  /* 휑한 데를 굴러가는 회전초 */
  weed(c,u,x,y,s,o){const X=-70+u*.66,Y=(o.TOP+o.LT)/2+40-Math.abs(Math.sin(u*.0075))*90;c.save();c.translate(X,Y);c.rotate(u*.009);c.strokeStyle='#8a5a2b';c.lineWidth=7;c.lineCap='round';for(let i=0;i<7;i++){c.beginPath();c.ellipse(0,0,56-i%3*9,30+i*4,i*.9,i,i+4.6);c.stroke()}c.restore();c.globalAlpha=.4;c.fillStyle='#fff';for(let i=1;i<5;i++){c.beginPath();c.arc(X-i*44,(o.TOP+o.LT)/2+92,14-i*2.4,0,7);c.fill()}c.globalAlpha=1},
  /* 지목한 사람들이 옆에서 고개를 내민다 */
  point(c,u,x,y,s,o){const L=vt.filter(e=>e[1]===o.id&&e[0]!==o.id).slice(0,4);L.forEach(([f],i)=>{const k=spring((u-i*130)/300),Y=o.TOP+(o.LT-o.TOP-170)*(i+1)/(L.length+1)+60;c.save();c.translate(748-k*78,Y+Math.sin(u*.014+i)*5);c.rotate(-.42);c.scale(.62,.62);critter(c,who[f].c,.3+.4*Math.abs(Math.sin(u*.02+i)));c.restore();arr(c,610-k*20+Math.sin(u*.014+i)*9,Y-70,3.05,104,K.red)})}};
 /* 그림이 통째로 움직이는 것들 */
 const warp=(c,g,u,cy,sg)=>{if(calm||u<=0)return;c.translate(360,cy);if(g==='fat'){const q=Math.abs(Math.sin(u*.0085))*.13;c.scale(1.05+q,1-q*.6)}else if(g==='thin'){c.rotate(Math.sin(u*.0062)*.09);c.scale(.84+.05*Math.sin(u*.011),1.02)}else if(g==='tilt')c.rotate(sg*(.1+.34*Math.exp(-u/520)*Math.cos(u*.0105)));c.translate(-360,-cy)};

 /* ----- 첫 장면: 줄 세우고, 누가 누구를 지목했는지 공개한다 ----- */
 const spots=(VH)=>{const rows=n<4?1:2,per=Math.ceil(n/rows),L=S.filter(s=>plan.P[s.id]);return L.map((s,i)=>{const r=Math.floor(i/per),k=Math.min(per,L.length-r*per);return{s,x:360+(i%per-(k-1)/2)*(680/per),y:VH*(rows<2?.66:r?.86:.52),z:Math.min(rows<2?1.7:1.4,660/per/205,VH*.27/215)}})};
 /* 큰 글자가 쾅 박힌다 */
 /* 웃음 포인트가 나올 때마다 쓰는 효과: 만화 집중선(rays)과 뾰족 말풍선(pow) */
 const rays=(c,x,y,r,u,f='#fff')=>{if(calm||u<0||u>420)return;const k=eo(u/420);c.save();c.globalAlpha=1-k*k;c.strokeStyle=f;c.lineCap='round';for(let i=0;i<14;i++){const a=i*.4488+.2,q=r*(1+k*.55)*(i%2?1:1.14);c.lineWidth=(i%2?9:15)*(1-k);c.beginPath();c.moveTo(x+Math.cos(a)*q,y+Math.sin(a)*q*.62);c.lineTo(x+Math.cos(a)*(q+r*.5*(1-k)+20),y+Math.sin(a)*(q+r*.5*(1-k)+20)*.62);c.stroke()}c.restore()},
  pow=(c,w,h,f)=>{c.beginPath();for(let i=0;i<24;i++){const a=i*.2618,q=i%2?1:1.3+(i*7%5)*.05;c[i?'lineTo':'moveTo'](Math.cos(a)*w*q,Math.sin(a)*h*q)}c.closePath();c.lineJoin='round';ink(c,f,8)};
 const slam_=(c,t,x,y,z,u,o={})=>{if(u<0)return;const k=1+2.2*Math.exp(-u/45),r=calm?0:Math.sin(u*.12)*14*Math.exp(-u/90);c.save();c.globalAlpha=c01(u/50);c.translate(x+r,y-r*.6);c.rotate(o.r||0);c.scale(k,k);TX(c,t,0,0,z,{max:680,...o});c.restore()};
 /* 맨 처음: 이 중에 / 가짜 / 한국인이 있다 */
 function open1(c,u,VH){const a=u>620;c.fillStyle=a?K.red:'#070d12';c.fillRect(0,0,720,VH);if(a&&!calm){const v=u-620;c.save();c.translate(360,VH*.46);c.rotate(v*.00012);c.fillStyle='#b3202c';for(let i=0;i<12;i++){c.rotate(.5236);c.beginPath();c.moveTo(0,0);c.lineTo(-95,-1500);c.lineTo(95,-1500);c.closePath();c.fill()}c.restore()}
  TX(c,'이 중에',360,a?VH*.27:VH*.46,a?84:104+u*.03);slam_(c,'가짜',360,VH*.45,330,u-620,{s:INK,lw:34,c:K.yel});slam_(c,'한국인이 있다',360,VH*.64,120,u-1300,{s:INK,lw:24});if(a&&u<740&&!calm){c.fillStyle=`rgba(255,255,255,${1-(u-620)/120})`;c.fillRect(0,0,720,VH)}}
 function line(c,u,VH){wall(c,VH);const L=spots(VH),E=vt.length?VS:1900,at=Object.fromEntries(L.map(p=>[p.s.id,p])),order=Math.floor(u<E?u/340:0)%L.length,got={};
  vt.forEach(([,b],j)=>{const w=u-VS-j*VG-330;if(w>0){got[b]=got[b]||{n:0,w:0};got[b].n++;got[b].w=w}});
  L.forEach(({s,x,y,z},i)=>{const q=spring((u-i*70)/300),h=got[s.id],k=h?Math.exp(-h.w/110):0;c.save();c.translate(x+(h?Math.sin(h.w*.05)*k*16:0),y+(1-q)*300);c.save();c.scale(z*(1+k*.16),z*(1-k*.16));critter(c,s.c,h&&h.w<420?1:0,(u+i*300)%1200<110);c.restore();rrect(c,-94,-8,188,62,8);c.fillStyle=INK;c.fill();TX(c,s.n,0,25,34,{max:172,c:s.id===me.id?K.yel:'#fff'});c.restore()});
  if(u>300&&u<E){const p=L[order];c.save();c.globalCompositeOperation='multiply';const g=c.createRadialGradient(p.x,p.y-90,80,p.x,p.y-90,320);g.addColorStop(0,'#ffffff');g.addColorStop(1,'#33405e');c.fillStyle=g;c.fillRect(0,0,720,VH);c.restore()}
  /* 지목 화살 */
  vt.forEach(([a,b],j)=>{const w=u-VS-j*VG,A=at[a],Z=at[b];if(w<0||!A||!Z)return;if(a===b){const k=spring((w-300)/260);if(k>0){c.save();c.translate(A.x,A.y-218*A.z);c.scale(k,k);tag(c,'자수',0,0,40,K.red,'#fff',-.1);c.restore()}return}
   const y0=A.y-110*A.z,y1=Z.y-120*Z.z,D=Math.hypot(Z.x-A.x,y1-y0)||1,ux=(Z.x-A.x)/D,uy=(y1-y0)/D,s0=66*A.z,s1=D-74*Z.z,l=(s1-s0)*eo(w/330);if(l<44)return;c.save();c.globalAlpha=w<500?1:.82;arr(c,A.x+ux*s0,y0+uy*s0,Math.atan2(uy,ux),l,a===me.id?K.yel:K.red);c.restore()});
  for(const id in got){const p=at[id],k=1+.6*Math.exp(-got[id].w/110);c.save();c.translate(p.x+78*p.z,p.y-190*p.z);c.scale(k,k);c.beginPath();c.arc(0,0,33,0,7);ink(c,K.yel,6);TX(c,String(got[id].n),0,2,46,{c:INK});c.restore()}
  const last=vt.length?VE:1900,p=u>last?0:spring((u-120)/380);if(u>last){c.fillStyle='#0c2233dc';c.fillRect(0,0,720,VH)}
  c.save();c.translate(360,VH*.12);c.scale(p,p);if(vt.length&&u>VS-150&&u<=last){TX(c,'누가 누구를 의심했나',0,0,74,{s:INK,c:K.yel,max:690})}else{TX(c,'이 중에',0,-44,62,{s:INK});TX(c,'가짜 한국인이 있다',0,36,82,{s:INK,c:K.yel,max:680})}c.restore();
  if(u>last){const p=spring((u-last)/320),v=u-last;c.save();c.translate(360,VH*.52);c.scale(p,p);if(star){TX(c,'유력 용의자',0,-250,58);c.save();c.translate(0,60);c.scale(1.35,1.35);critter(c,who[star].c,Math.abs(Math.sin(v*.012)),v%900<120);c.restore();TX(c,who[star].n,0,118,92,{s:INK,c:K.yel,max:660});TX(c,`${tal[star]}명이 지목했습니다`,0,206,50,{max:660})}else if(vt.length){TX(c,'의견이 갈렸습니다',0,-46,72,{max:660});TX(c,'서로 못 믿는 사이',0,44,72,{c:K.yel,max:660})}else{TX(c,'지금부터',0,-46,60);TX(c,'심사를 시작합니다',0,44,86,{max:680})}c.restore()}}

 /* ----- 한 명씩 심문 ----- */
 function one(c,t,g,VH,BT){const u=t-g.t,id=g.id,s=who[id],P=plan.P[id],v=V(id),I=g.a0,A0=I,A1=g.a1,A2=g.a2,A3=g.a3,A4=g.a4,PN=g.pn,nr=P.ro.length,TOP=132,AU=VH-BT-64,LT=AU-204,mh=LT-TOP,cy=TOP+mh/2,HOME={x:v.bb.cx,y:v.bb.cy,s:Math.min(660/v.bb.w,(mh-34)/v.bb.h)},s2=Math.min(HOME.s,(mh-250)/v.bb.h),TALK={x:v.bb.cx-24/s2,y:v.bb.cy+112/s2,s:s2};
  const ri=u>=A2&&u<A3?(nr>1&&u-A2>=g.rs[1].s?1:0):-1,ru=ri>=0?u-A2-g.rs[ri].s:0,TK=ri>=0?g.rs[ri].tk:0,ro=ri>=0?P.ro[ri]:null,w=u-A4,RVL=g.rv,hit=w>RVL;
  /* 카메라: 독설 때 그 동네로 */
  const at=r=>r?.c?{x:r.c[0]+.4,y:r.c[1]+.5,s:HOME.s*1.75}:TALK,L=(a,b,k)=>({x:a.x+(b.x-a.x)*k,y:a.y+(b.y-a.y)*k,s:a.s*(b.s/a.s)**k});let cam=HOME;if(ri>=0)cam=L(ri?at(P.ro[0]):HOME,at(ro),eo(ru/380));else if(w>=0)cam=L(TALK,HOME,eo(w/300));else if(u>=A3)cam=L(at(P.ro[nr-1]),TALK,eo((u-A3)/380));
  let sk=0;if(ri>=0&&ru>GG&&ru<GG+400)sk=Math.exp(-(ru-GG)/100)*13;if(u>A3+PN&&w<0)sk=Math.exp(-(u-A3-PN)/90)*10;if(!g.fin&&hit)sk=Math.exp(-(w-RVL)/110)*13;if(!g.fin&&P.sv===1&&w>1100&&!hit)sk=5;if(calm)sk=0;
  c.save();c.translate(Math.sin(u*.11)*sk,Math.cos(u*.093)*sk);c.fillStyle=K.sea;c.fillRect(-30,0,780,VH);c.save();c.beginPath();c.rect(-30,TOP,780,mh);c.clip();
  const rep=u<A1?Math.max(0,u-A0):null,gu=ru-GG;c.save();if(ro&&gu>0&&!calm){const k=1+.16*Math.exp(-gu/130);c.translate(360,cy);c.scale(k,k);c.translate(-360,-cy)}if(ro)warp(c,ro.g,gu,cy,v.e.r?.tilt<0?-1:1);const m=map(c,v,cam,360,cy,{rep,out:u>=A1?eio((u-A1)/TR):0,gh:ro?.gh??-1,ga:c01(gu/200)});c.restore();
  if(rep!=null){for(const q of v.b.cap){const w=rep-q.v;if(w>-60&&w<950){const k=spring((w+60)/220),x=Math.max(230,Math.min(490,m.X(q.at[0]))),y=Math.max(TOP+60,Math.min(LT-60,m.Y(q.at[1])+(m.Y(q.at[1])>TOP+230?-150:90)));c.save();c.translate(x,y);c.scale(k,k);c.rotate(-.04);TX(c,q.t,0,0,58,{f:PEN,s:'#fff',c:K.red,lw:15,max:600});c.restore()}}
   if(!v.b.st.length&&u>A0+500)TX(c,'(아무것도 안 그림)',360,cy,60,{f:PEN,s:'#fff',c:K.red,lw:14})}
  if(ro&&gu>0&&has(GAG,ro.g)){const z=v.gb??=box(v.e.g||[...REF]),B={x:m.X(z.x),y:m.Y(z.y),w:z.w*cam.s,h:z.h*cam.s,cx:m.X(z.cx),cy:m.Y(z.cy)},e=v.e.g;c.save();c.lineJoin='round';GAG[ro.g](c,gu,ro.c?m.X(ro.c[0]):B.cx,ro.c?m.Y(ro.c[1]):B.cy,cam.s,{ro,B,id,TOP,LT,ends:e&&[e[0],e[e.length-1]].map(p=>[m.X(p[0]),m.Y(p[1])])});c.restore()}
  if(ro&&gu>0){if(ro.c&&ro.z&&ro.g!=='sonar'){c.strokeStyle=ro.b?K.red:'#1f8a5f';c.lineWidth=11;c.save();c.globalAlpha=c01(gu/120);ringMark(c,m.X(ro.c[0]),m.Y(ro.c[1]),ro.z*cam.s*.85*(1+.6*(1-eo(gu/200))));c.restore()}
   if(ro.sg&&ro.c&&gu>SG){const k=spring((gu-SG)/300),x=m.X(ro.c[0]),y=m.Y(ro.c[1])+(ro.g==='apt'||ro.g==='gyul'?112:0);c.save();c.translate(x,y+34);c.scale(k,k);c.rotate(-.05);c.fillStyle='#8a5a33';c.strokeStyle=INK;c.lineWidth=5;c.fillRect(-8,-40,16,74);c.strokeRect(-8,-40,16,74);c.font=`400 42px ${HAN}`;const w=c.measureText(ro.sg).width+40;c.fillStyle='#ffe9b8';rrect(c,-w/2,-104,w,68,8);c.fill();c.stroke();TX(c,ro.sg,0,-68,42,{c:ro.b?K.red:'#1f8a5f'});c.restore()}
   if(ro.fx){const k=1+1.8*Math.exp(-gu/55),low=/fly|find|twin/.test(ro.g),x=ro.c?Math.max(170,Math.min(550,m.X(ro.c[0])+(ro.c[0]>.6?-1:1)*190)):low?560:500,y=ro.c?Math.max(TOP+70,m.Y(ro.c[1])-ro.z*cam.s*.8-(ro.g==='apt'?120:70)):low?TOP+330:TOP+100;c.save();c.translate(x,y);c.rotate(-.12);rays(c,0,0,150,gu,K.yel);c.scale(k,k);c.font=`400 94px ${HAN}`;const fw=Math.min(300,c.measureText(ro.fx).width);pow(c,fw*.5+34,62,ro.b?K.red:'#1f8a5f');TX(c,ro.fx,0,2,94,{s:INK,lw:18,max:300,c:ro.b?'#fff':K.yel});c.restore()}}
  c.restore();
  /* 말하는 사람: 동네 주민, 그다음엔 본인 */
  const say=(kind,tx,w,big)=>{const ta=yap(w-190,tx),pop=spring((w-20)/360);if(w<0)return;c.save();c.beginPath();c.rect(0,0,720,LT+4);c.clip();rays(c,430,LT-130,230,w-150,K.yel);c.translate(132,LT+4+(1-pop)*250-ta*7);c.rotate(Math.sin(w*.006)*.035);const z=/sat|crab/.test(kind)?.84:1.1;c.scale(z,z);critter(c,kind,ta,w%1700>1580);if(big)for(let i=0;i<3;i++){const p=(w*.0013+i*.33)%1;c.globalAlpha=1-p;c.fillStyle='#bfe9ff';c.strokeStyle=INK;c.lineWidth=4;const x=[-74,78,-60][i],y=-170+p*90;c.beginPath();c.moveTo(x,y-18);c.quadraticCurveTo(x+13,y+4,x,y+9);c.quadraticCurveTo(x-13,y+4,x,y-18);c.fill();c.stroke()}c.restore();bubble(c,tx,spring((w-150)/330)*(1+.05*Math.exp(-Math.max(0,w-150)/160)),LT)};
  if(ro&&ru>TK){c.fillStyle=`rgba(12,34,51,${.42*c01((ru-TK)/160)})`;c.fillRect(-30,TOP,780,mh)}
  if(ro)say(CAST[ro.w][0],ro.t,ru-TK);else if(u>=A3&&u<A4){say(s.c,P.pl,u-A3,1);const k=u-A3-PN,SY=Math.min(250,mh-110);stampAt(c,585,LT-SY,92,P.sc>=80&&!g.fin?['일단','통과']:['변명','기각'],c01(k/90));
   /* 판사봉: 뒤로 젖혔다가 내리친다 */if(k>-260&&k<520){const a=k<-90?1.15*eo((k+260)/170):k<0?1.15*(1-((k+90)/90)**2):.5*Math.exp(-k/130)*Math.abs(Math.sin(k*.02)),o=k>300?1-(k-300)/220:1;c.save();c.globalAlpha=Math.max(0,o);c.translate(770,LT-SY+98);c.rotate(a);c.scale(1.1,1.1);rrect(c,-150,-98,150,20,8);ink(c,'#b9804a',6);rrect(c,-216,-140,70,104,12);ink(c,'#8a5a33',7);c.fillStyle='#ffc531';c.fillRect(-212,-124,62,11);c.fillRect(-212,-62,62,11);c.restore();if(k>=0&&k<220)for(let i=0;i<7;i++){const b=-2.9+i*.42,r=100+k*.45;c.strokeStyle=K.yel;c.lineWidth=9*(1-k/220);c.beginPath();c.moveTo(585+Math.cos(b)*r,LT-SY+Math.sin(b)*r);c.lineTo(585+Math.cos(b)*(r+44),LT-SY+Math.sin(b)*(r+44));c.stroke()}}}
  /* 위: 누구를 무슨 죄로 심사하나 */
  c.fillStyle=K.navy;c.fillRect(-30,-30,780,TOP+30);c.fillStyle=K.yel;c.fillRect(-30,TOP-7,780,7);c.save();c.beginPath();c.rect(0,0,170,TOP-7);c.clip();c.translate(78,TOP-4);c.scale(.6,.6);critter(c,s.c,0,u%2100<100);c.restore();slot[id]=[78,150];
  const k_=plan.ids.indexOf(id)+1,done=!g.fin&&hit;TX(c,s.n,156,84,58,{a:'left',max:350});c.fillStyle=K.red;c.font=`400 30px ${HAN}`;const cw=c.measureText(P.cr).width;rrect(c,156,14,58,38,5);c.fill();TX(c,'혐의',185,34,25);TX(c,P.cr,226,34,30,{a:'left',c:K.yel,max:450});TX(c,done?P.sc.toFixed(1)+'%':rep!=null?(DD[id]?(Math.min(1,rep/RP)*(DD[id].t/10)).toFixed(1):'0.0')+'초':`${k_}/${n}`,696,88,done?54:44,{a:'right',c:done?'#8df0a8':'#fff'});
  /* 아래 자막 */
  if(u<A1)lower(c,LT,'재생',dk?'눈 감고 그린 과정':'그린 과정',u-A0+200);else if(u<A2)lower(c,LT,'대조','빨간 선이 진짜 한반도',u-A1);else if(ro)lower(c,LT,ro.b?'속보':'단독',ro.h,ru,ro.b?K.red:'#1f8a5f');else if(u<A3+PN)lower(c,LT,'변명',`${s.n}의 최후 변론`,u-A3,'#3a4a63');else if(u<A4)lower(c,LT,'판사',P.sc>=80&&!g.fin?'변명을 받아들입니다':'변명을 기각합니다',u-A3-PN);
  {const k=u-A3-PN-JG;if(k>0&&w<0){c.fillStyle=`rgba(12,34,51,${.5*c01(k/120)})`;c.fillRect(-30,TOP,780,mh*.56);const y=TOP+mh*.28;c.font=`400 76px ${HAN}`;const L=wrapK(c,P.rb,640).slice(0,3);rays(c,360,y,250,k,K.yel);L.forEach((z,i)=>slam_(c,z,360,y+(i-(L.length-1)/2)*88,76,k,{s:INK,lw:20,c:K.yel}))}}
  const lol=lolz.n[id]||0;if(lol&&rep==null||lol>2){const k=1+.5*Math.exp(-(now()-lolz.at)/120);c.save();c.translate(696,TOP+44);c.scale(k,k);TX(c,'ㅋ×'+lol,0,0,46,{a:'right',s:INK,c:K.yel});c.restore()}
  let fun=0;if(ri>=0&&ru>TK+500||u>A3+PN+JG+350&&w<0)fun=.8;
  if(w>=0){c.fillStyle=`rgba(12,34,51,${.66*c01(w/200)})`;c.fillRect(-30,TOP,780,mh);
   if(g.fin){lower(c,LT,'보류','점수는 결승에서 공개합니다',w,'#0047a0');const p=spring(w/300);c.save();c.translate(360,cy-30);c.scale(p,p);TX(c,'점수 보류',0,-42,118,{s:INK});TX(c,'아직 용의자입니다',0,62,64,{s:INK,c:K.yel,max:680});c.restore()}
   else{const fake=Math.min(99,P.sc+25+plan.sd%9);let tx,up='한국인일 확률',big=1;
    if(hit){tx=P.sc.toFixed(1);big=1+.5*Math.max(0,1-(w-RVL)/170)}
    else if(P.sv===1){tx=(w<620?fake*eio(w/620):w<1100?fake:fake+(P.sc-fake)*eo((w-1100)/(RVL-1100))).toFixed(1);if(w>=620&&w<1100){up='어? 의외로?';big=1.12}else if(w>=1100)up='…인 줄 알았죠?'}
    else if(P.sv===2&&P.sc<100){const d=P.sc.toFixed(1).padStart(4,'0');tx=[...d].map((z,i)=>z==='.'?z:w>[380,740,0,RVL][i]?z:String((Math.floor(w/46)*7+i*3)%10)).join('')}
    else tx=(P.sc*eio(w/RVL)).toFixed(1);
    if(hit&&P.sv===1)up='…인 줄 알았죠?';
    c.save();c.translate(360,cy-60);c.scale(big,big);TX(c,up,0,-118,50,{s:INK,c:up==='한국인일 확률'?'#fff':K.yel});TX(c,tx+'%',0,0,156,{s:'#fff',lw:28,c:K.red});c.restore();
    if(hit){rays(c,360,cy-60,250,w-RVL,K.yel);const p=spring((w-RVL-300)/300);c.save();c.translate(360,cy+88);c.scale(p,p);TX(c,P.ti[0],0,0,66,{s:INK,c:K.yel,max:680});c.restore();stampAt(c,592,cy-204,84,P.ti[1],c01((w-RVL-800)/110));fun=1;
     const f=spring((w-RVL-1350)/300);if(f>0){c.save();c.translate(360,cy+196);c.scale(f,f);tag(c,'꼴찌 아님. 석방',0,0,54,'#1f8a5f');c.restore()}
     lower(c,LT,'판정',`“${P.ti[2]}”`,w-RVL)}else lower(c,LT,'판정','두구두구두구',w)}}
  aud(c,t,AU,id,fun);
  /* 다 같이 ㅋㅋㅋ를 누르면 폭소가 터진다 */
  const lb=now()-(lolz.b[id]||-1e9);if(lb<1700){for(let i=0;i<22;i++){const p=c01(lb/1500-(i%6)*.05);if(p<=0)continue;c.globalAlpha=1-Math.max(0,(p-.7)/.3);c.save();c.translate((i*173)%720+Math.sin(p*7+i)*30,AU-60-p*(AU-60)*(.6+i%4*.15));c.rotate(Math.sin(lb*.012+i)*.5);TX(c,'ㅋ',0,0,58+i%4*22,{s:INK,c:['#ffd83d','#fff','#7ee081'][i%3]});c.restore()}c.globalAlpha=1;const p=spring(lb/280)*(lb>1400?1-(lb-1400)/300:1);c.save();c.translate(360,TOP+110);c.rotate(-.06);c.scale(p,p);tag(c,'방청석 폭소',0,0,70,K.yel,INK);c.restore()}
  /* 등장: 머그샷 */
  if(u<I){const k=1-c01((u-I+200)/200),Y=VH*.53,p=spring(u/280),mine=id===me.id,tl=tal[id]||0;c.save();c.globalAlpha=k;c.translate(-Math.sin(u*.11)*sk,0);wall(c,VH);const g=c.createRadialGradient(360,Y-130,140,360,Y-130,560);g.addColorStop(0,'#0c223300');g.addColorStop(1,'#0c2233c8');c.fillStyle=g;c.fillRect(0,0,720,VH);
   c.save();c.translate(360,Y+(1-p)*420);c.scale(1.9,1.9);critter(c,s.c,0,u>1500&&u<1620);c.restore();c.save();c.translate(360,Y+34+(1-p)*420);c.rotate(-.025);rrect(c,-270,-78,540,156,10);ink(c,INK,0);c.strokeStyle='#fff';c.lineWidth=6;c.stroke();TX(c,s.n,0,4,96,{max:500,c:mine?K.yel:'#fff'});c.restore();
   c.save();c.translate(360,VH*.115);c.scale(p,p);TX(c,mine?'본인 등판':`용의자 ${no(id)}번`,0,0,92,{s:INK,c:K.yel,max:680});c.restore();
   if(tl){const z=spring((u-MC-550)/260);c.save();c.translate(598,Y-300);c.scale(z,z);tag(c,`지목 ${tl}표`,0,0,44,K.red,'#fff',.12);c.restore()}
   const b=eo((u-MC)/260);if(b>0){c.fillStyle=K.red;c.fillRect(720*(1-b),Y+146,720,104);slam_(c,`혐의: ${P.cr}`,360,Y+200,60,u-MC-120)}
   const f=u-MF;if(f>0&&f<220&&!calm){c.fillStyle=`rgba(255,255,255,${.75*(1-f/220)})`;c.fillRect(0,0,720,VH)}c.restore()}
  c.restore()}

 /* 명패: 그림과 이름, 점수, 죄명 */
 const plate=(c,id,y,col)=>{const P=plan.P[id];c.fillStyle=INK;rrect(c,60,y,600,176,12);c.fill();c.strokeStyle=col;c.lineWidth=6;c.stroke();c.save();rrect(c,72,y+12,150,152,8);c.clip();c.fillStyle=K.sea;c.fillRect(72,y+12,150,152);mug(c,DD[id]||{s:[],l:[]},147,y+88,124,136,5);c.restore();TX(c,who[id].n,242,y+50,56,{a:'left',max:230});TX(c,P.sc.toFixed(1)+'%',640,y+50,54,{a:'right',c:K.yel});TX(c,P.ti[0],242,y+100,32,{a:'left',max:398});TX(c,(id===plan.hi?'':'죄명: ')+(id===plan.hi?`“${P.ti[2]}”`:P.cr),242,y+142,32,{a:'left',max:398,c:id===plan.hi?'#bfe0ff':'#ff8d8b'})};

 /* ----- 결승: 꼴찌와 바로 위 사람 ----- */
 function vs(c,u,VH,BT){c.fillStyle='#0047a0';c.fillRect(0,0,720,VH);c.fillStyle='#cd2e3a';c.beginPath();c.moveTo(720,0);c.lineTo(720,VH);c.lineTo(0,VH);c.lineTo(0,VH*.64);c.lineTo(720,VH*.38);c.closePath();c.fill();
  c.save();c.globalAlpha=.16;c.fillStyle='#fff';for(let i=0;i<14;i++){const x=((i*137+u*(i%2?1.5:-1.5))%900+900)%900-90;c.save();c.translate(x,(i*211)%VH);c.rotate(-.35);c.fillRect(0,0,150+i%3*60,10);c.restore()}c.restore();
  F.forEach((id,i)=>{const s=who[id],q=eo((u-i*130)/320),x=(i?520:200)+(i?1:-1)*(1-q)*520,y=i?Math.min(VH*.76,VH-BT-190):VH*.4;c.save();c.translate(x,y+Math.sin(u*.012+i*2)*8);c.scale(1.3,1.3);critter(c,s.c,.3*Math.abs(Math.sin(u*.02+i)));c.restore();TX(c,s.n,x,y+50,62,{s:INK,max:390})});
  const k=u<560?0:1+1.6*Math.exp(-(u-560)/70);if(k)TX(c,'VS',360,VH*.51,116*k,{s:'#fff',lw:24*k,c:INK});const p=spring((u-100)/320);c.save();c.translate(360,VH*.095);c.scale(p,p);TX(c,n>2?'남은 용의자 둘':'용의자는 둘',0,0,88,{s:INK,max:690});c.restore();if(u>1150){const p=spring((u-1150)/300);c.save();c.translate(360,VH-BT-70);c.scale(p,p);TX(c,'하나는 석방, 하나는 가짜',0,0,64,{s:INK,c:K.yel,max:690});c.restore()}}
 /* 방청석이 고른 쪽. 봇은 번호로 정해진 때에 고른다 */
 const t4=seg.find(g=>g.k==='vote').t,choice=(s,t)=>{if(s.b){const h=hash(s.id+plan.sd),at=t4+900+h%2600;return t>=at?{k:h>>5&1,at}:null}const p=picks[s.id];return p&&p.at<=t?p:null};
 const ground=(VH,BT)=>{const ty=126,mh=VH-BT-ty-392;return{ty,mh,sy:ty+mh+48,py:ty+mh+268,ay:ty+mh+382}};
 const crowd=(c,t,ay,go)=>{const L=S.filter(s=>plan.P[s.id]&&!isF(s.id)),side=[[],[]],idle=[];for(const s of L){const p=choice(s,t);p?side[p.k].push([s,p]):idle.push(s)}const z=L.length<4?.5:.4,put=(s,x,y,m,ro)=>{slot[s.id]=[x,ay-90];c.save();c.translate(x,y);if(ro)c.rotate(ro);c.scale(z,z);critter(c,s.c,m,(t+hash(s.id))%2100<100);c.restore();TX(c,s.n,x,ay+16,21,{f:GO,w:800,max:L.length<4?100:78,c:s.id===me.id?K.yel:'#fff'})};
  idle.forEach((s,i)=>put(s,360+(i-(idle.length-1)/2)*(L.length<4?96:64),ay-Math.abs(Math.sin(t*.008+i))*5,0));
  side.forEach((A,k)=>A.sort((a,b)=>a[1].at-b[1].at).forEach(([s,p],i)=>{const X=(k?540:180)+(i-(A.length-1)/2)*Math.min(82,320/A.length),x0=p.was!=null?p.was?540:180:360,e=c01((t-p.at)/380),x=x0+(X-x0)*eio(e),ok=go&&F[k]===plan.lo;put(s,x,ay-Math.sin(e*Math.PI)*70-(ok?Math.abs(Math.sin(t*.013+i))*26:go?0:Math.abs(Math.sin(t*.009+i))*6),ok?.8:go?.15:0,go&&!ok?Math.sin(t*.02+i)*.14:0)}));return side};
 const panels=(c,t,u,VH,BT,o)=>{const{ty,mh}=ground(VH,BT);F.forEach((id,i)=>{const v=V(id),x=i*360,cam={x:v.bb.cx,y:v.bb.cy,s:Math.min(330/v.bb.w,(mh-90)/v.bb.h)},on=o.on===i,go=o.go,lose=id===plan.lo;c.save();c.beginPath();c.rect(x+7,ty,346,mh);c.clip();c.fillStyle=K.sea;c.fillRect(x,ty,360,mh);map(c,v,cam,x+180,ty+(mh-56)/2,{out:1});if(o.on!=null&&!on&&!go||go&&lose){c.fillStyle=go?'#0c2233a0':'#0c223370';c.fillRect(x+7,ty,346,mh)}c.fillStyle=go&&!lose?'#1f8a5f':INK;c.fillRect(x+7,ty+mh-56,346,56);TX(c,who[id].n,x+180,ty+mh-27,42,{max:320,c:id===me.id?K.yel:'#fff'});c.restore();c.strokeStyle=go?lose?'#5b6670':'#7ee081':on?K.yel:'#fff';c.lineWidth=on||go&&!lose?12:6;c.strokeRect(x+7,ty,346,mh)})};
 /* 무대 바닥. 문이 열리면 발밑이 꺼진다 */
 const stage=(c,py,op=[0,0])=>{F.forEach((_,i)=>{const x=i*360+180;c.fillStyle='#06121c';c.fillRect(x-112,py-2,224,24);for(const d of[-1,1]){c.save();c.translate(x+d*112,py);c.rotate(d*-1.45*op[i]);c.beginPath();c.rect(d>0?-112:0,0,112,18);ink(c,'#ffc531',5);c.fillStyle=INK;for(let j=0;j<3;j++){const a=(d>0?-112:0)+12+j*36;c.beginPath();c.moveTo(a,17);c.lineTo(a+12,1);c.lineTo(a+24,1);c.lineTo(a+12,17);c.fill()}c.restore()}c.fillStyle='#8b98a0';c.fillRect(x-180,py-2,66,20);c.fillRect(x+114,py-2,66,20)})};
 function ballot(c,t,u,VH,BT){BT+=BT>60?44:4;const{ty,mh,sy,py,ay}=ground(VH,BT),l=Math.max(0,Math.ceil((VOL-u)/1000));c.fillStyle=K.navy;c.fillRect(0,0,720,VH);const p=spring(u/300);c.save();c.translate(360,66);c.scale(p,p);TX(c,'누가 가짜 한국인?',0,0,80,{c:K.yel,max:690});c.restore();
  panels(c,t,u,VH,BT,{});stage(c,py);F.forEach((id,i)=>{const s=who[id],x=i*360+180,k=spring((u-200-i*120)/280);c.save();c.translate(x,sy);c.scale(k,k);tag(c,plan.P[id].cr,0,2,Math.min(34,300/[...plan.P[id].cr].length),K.red);c.restore();c.save();c.translate(x+Math.sin(u*.03+i)*2,py);c.scale(.86,.86);critter(c,s.c,Math.abs(Math.sin(u*.006+i*1.6))>.8?.5:0,(u+i*500)%1700<100);for(let j=0;j<2;j++){const p=(u*.0013+j*.5)%1;c.globalAlpha=1-p;c.beginPath();c.ellipse(j?70:-70,-150+p*80,6,10,0,0,7);ink(c,'#bfe9ff',3)}c.restore();slot[id]=[x,py-170];const me_=choice(s,t);if(me_)tag(c,me_.k===i?'제가 범인':'저 말고 쟤요',x+(i?-64:64),py-168,28,'#fff',INK,i?-.08:.08)});
  crowd(c,t,ay,false);const r=54+(l<4?10*Math.exp(-((VOL-u)%1000<0?0:1000-(VOL-u)%1000)/160):0);c.beginPath();c.arc(360,ty+(mh-56)/2,r,0,7);ink(c,l<4?K.red:K.yel,8);TX(c,String(l),360,ty+(mh-56)/2+3,74,{c:l<4?'#fff':INK});c.strokeStyle='#fff';c.lineWidth=8;c.beginPath();c.arc(360,ty+(mh-56)/2,r+9,-1.571,-1.571+6.283*(1-u/VOL));c.stroke()}
 const PING=[1700,1810,1930,2070,2240,2460,2720];
 function race(c,t,u,VH,BT){BT+=BT>60?44:4;const{ty,mh,sy,py,ay}=ground(VH,BT),lo=plan.P[plan.lo].sc,hi=plan.P[plan.nx].sc,hot=u>1700&&u<2900,go=u>=2900,li=F.indexOf(plan.lo);let on=null;if(hot){const k=PING.filter(z=>u>=z).length;on=(k+plan.sd)%2}
  c.save();if(!calm&&u>4650&&u<5100){const k=Math.exp(-(u-4650)/110)*26;c.translate(Math.sin(u*.13)*k,Math.cos(u*.1)*k)}/* 발밑이 열린 사람을 바짝 당겨 잡는다 */{const k=1+.75*(eo((u-3180)/220)-c01((u-4560)/60)),x=li*360+180;c.translate(x,py-110);c.scale(k,k);c.translate(-x,110-py)}c.fillStyle=K.navy;c.fillRect(-30,-30,780,VH+60);TX(c,go?`${who[plan.nx].n}, 석방!`:hot?'둘 중 하나는 여기까지':'점수 공개',360,66,hot?66:78,{c:go?'#8df0a8':K.yel,max:690});
  panels(c,t,u,VH,BT,{on,go});const op=[0,0];op[li]=eo((u-3080)/150);stage(c,py,op);const side=crowd(c,t,ay,go&&u>3100);
  F.forEach((id,i)=>{const s=who[id],x=i*360+180,win=id===plan.nx,near=lo<15&&!go,val=near?(Math.floor(u/(u<1700?60:140))*37+i*53+7)%97:u<1700?lo*(1-(1-u/1700)**2.2)*(1-(i^plan.sd&1?.06*(1-u/1700):0)):!go?lo:win?lo+(hi-lo)*eo((u-2900)/420):lo,z=go&&win?1+.4*Math.max(0,1-(u-2900)/260):on===i?1.06:1;c.save();c.translate(x,sy);c.scale(z,z);TX(c,val.toFixed(1)+'%',0,0,go&&win?88:80,{c:go?win?K.yel:'#8fa3ad':'#fff',max:330});c.restore();
   if(win){c.save();c.translate(x+(hot&&!calm?Math.sin(u*.09)*3:0),py-(go?Math.abs(Math.sin((u-2900)*.011))*38:0));c.scale(.86,.86);critter(c,s.c,go?.9:hot?.25:0);c.restore();slot[id]=[x,py-170]}});
  if(go&&u>3100)side.forEach((A,k)=>{if(A.length){const p=spring((u-3100)/260);c.save();c.translate(k?540:180,ay+18);c.scale(p,p);tag(c,F[k]===plan.lo?'적중':'헛다리',0,0,34,F[k]===plan.lo?'#1f8a5f':'#5b6670');c.restore()}});
  /* 꼴찌: 문이 열려도 잠깐 떠 있다가 화면을 보고 떨어진다 */
  {const s=who[plan.lo],x=li*360+180,f=u-3960,y=f>0?(f/400)**2*900:0;slot[plan.lo]=[x,py-170];if(y<VH){c.save();c.translate(x+(hot&&!calm?Math.sin(u*.09+1)*3:0),py+y);if(f>0)c.rotate(f*.004*(li?1:-1));c.scale(.86,.86*(f>0?1.12:1));critter(c,s.c,f>0?1:u>3080?.12:hot?.25:0,u>3500&&u<3580||u>3720&&u<3790);c.restore()}
   if(u>3140&&f<0){const p=spring((u-3140)/200);c.save();c.translate(x+(li?-104:104),py-176);c.scale(p,p);tag(c,'어…?',0,0,46,'#fff',INK);c.restore()}if(f>40&&f<900){c.save();c.globalAlpha=1-c01((f-600)/300);c.translate(x+(li?-70:70),py-60);c.rotate(-.1);const p=spring((f-40)/200);c.scale(p,p);TX(c,'으아아아',0,0,84,{s:INK,max:270});c.restore()}
   for(let i=0;i<9;i++){const p=c01((f-330-i*18)/620);if(p>0&&p<1){c.globalAlpha=1-p;c.beginPath();c.arc(x+(i-4)*(16+p*22),py+6-p*(60+i%3*34),16+p*20,0,7);ink(c,'#fff',4)}}c.globalAlpha=1}
   if(u>4650){c.fillStyle='#070d12d8';c.fillRect(-30,-30,780,VH+60);slam_(c,who[plan.lo].n,360,VH*.48-265,110,u-4650,{s:INK,lw:22});slam_(c,'가짜',360,VH*.48,330,u-4650,{s:'#fff',lw:40,c:K.red,r:-.08})}
  c.restore()}
 /* 검거: 냄비, 철창, 벌칙(룰렛이면 여기서 돌린다) */
 const wheel=(()=>{if(!plan.rl)return null;const L=[];let k=plan.sd;for(let i=0;i<22;i++){let j=1+(k=(k*9301+49297)%233280)%(BET.length-1);if(BET[j]===L[L.length-1])j=1+j%(BET.length-1);L.push(BET[j])}L.push(betOf(bt,bx_),BET[1+bt%(BET.length-1)]);return L})(),spin=v=>(wheel.length-2)*(1-(1-c01(v/RLD))**3.4);
 function bust(c,d,VH,BT){const im=art(),s=who[plan.lo];c.fillStyle='#d8c48c';c.fillRect(0,0,720,VH);pic(c,im.slum,0,0,720,VH);const bh=126,bY=VH-BT-bh-14,by=bY-206,p=spring((d-60)/320);c.save();c.translate(360,by-900*(1-c01(d/190))**2);const sob=Math.abs(Math.sin(d*.008)),land=Math.exp(-Math.max(0,d-190)/90)*(d>190?.25:0),z=Math.min(2.05,(by-VH*.2)/262);c.scale(z*(1+land),z*(1-sob*.03-land));critter(c,s.c,.35+.4*sob,d%900<480);const pd=c01((d-430)/180);pic(c,im.pot,-92,-262-(1-pd)*500,184,143);for(let i=0;i<4;i++){const p=(d*.0011+i*.25)%1;c.globalAlpha=1-p;c.fillStyle='#8fd0f2';c.beginPath();c.ellipse((i%2?-1:1)*(34+p*40),-120+p*110,7,11,0,0,7);c.fill()}c.restore();
  const br=eo((d-900)/230),t0=VH*.19;if(br>0){const h=(by-t0+10)*br;for(let x=60;x<720;x+=100){c.fillStyle=INK;c.fillRect(x-14,t0,28,h);c.fillStyle='#8b98a0';c.fillRect(x-9,t0,18,h);c.fillStyle='#c7d0d4';c.fillRect(x-6,t0,5,h)}for(const y of[t0,t0+h]){c.fillStyle=INK;c.fillRect(0,y-16,720,32);c.fillStyle='#8b98a0';c.fillRect(0,y-11,720,22)}}
  const q=c01((d-120)/150);c.save();c.translate(360,VH*.1);c.rotate(-.03);const g=1+(1-q)*1.8;c.globalAlpha=q;c.scale(g,g);TX(c,'가짜 한국인 검거',0,0,96,{s:'#fff',c:K.red,lw:24,max:690});c.restore();
  if(plan.lw&&d>1150){const k=spring((d-1150)/300);c.save();c.translate(360,t0+66);rays(c,0,0,230,d-1150,K.yel);c.scale(k,k);c.beginPath();c.moveTo(-16,24);c.lineTo(8,84);c.lineTo(40,24);c.closePath();ink(c,'#fff',8);tag(c,plan.lw,0,0,46,'#fff',INK);c.restore()}
  plate(c,plan.lo,by+12,'#fff');
  const bk=eo((d-RL0+230)/230);if(bk>0){const v=d-RL0,end=!plan.rl||v>RLD,fl=end?Math.exp(-(d-PB)/160):0;c.save();c.translate(720*(1-bk),0);c.fillStyle=end?K.yel:'#fff';c.fillRect(0,bY,720,bh);c.strokeStyle=INK;c.lineWidth=7;c.strokeRect(-10,bY,740,bh);c.save();c.beginPath();c.rect(0,bY+4,720,bh-8);c.clip();
   if(plan.rl&&v<RLD+30){const o=spin(Math.max(0,v)),i=Math.floor(o),f=o-i;for(let j=-1;j<3;j++)if(wheel[i+j])TX(c,wheel[i+j],360,bY+bh/2+4+(j-f)*92,56,{c:INK,max:600})}else{const k=1+.35*Math.max(0,fl);c.translate(360,bY+bh/2+3);c.scale(k,k);TX(c,(plan.rl?'':'벌칙: ')+betOf(bt,bx_),0,0,64,{c:INK,max:660})}c.restore();
   if(plan.rl){for(const x of[-1,1]){c.save();c.translate(360+x*344,bY+bh/2);c.scale(x,1);c.beginPath();c.moveTo(-34,0);c.lineTo(10,-24);c.lineTo(10,24);c.closePath();ink(c,K.red,5);c.restore()}tag(c,'벌칙 룰렛',110,bY-4,32,K.red)}c.restore();if(end&&fl>.02&&!calm){c.fillStyle=`rgba(255,255,255,${.5*Math.min(1,fl)})`;c.fillRect(0,0,720,VH)}}
  {const e=d-PB;if(e>0){c.fillStyle='#070d12d0';c.fillRect(0,0,720,VH);slam_(c,'벌칙',360,VH*.33,100,e,{s:INK,lw:20});c.font=`400 120px ${HAN}`;const L=wrapK(c,betOf(bt,bx_),650).slice(0,3);rays(c,360,VH*.48,300,e-260,K.yel);L.forEach((z,i)=>slam_(c,z,360,VH*.48+(i-(L.length-1)/2)*134,120,e-260,{s:INK,lw:28,c:K.yel}))}}
  if(d%500<250&&d<1400&&!calm){c.fillStyle='#ff3b3b2e';c.fillRect(0,0,720,VH)}}
 function crown(c,e,VH,BT){const im=art(),s=who[plan.hi],h=Math.abs(Math.sin(e*.0048)),by=VH-BT-326;c.fillStyle='#24587f';c.fillRect(0,0,720,VH);pic(c,im.irwol,0,0,720,VH);c.fillStyle='#d92f2f';c.strokeStyle=INK;c.lineWidth=5;c.beginPath();c.arc(622,VH*.25,48,0,7);c.fill();c.stroke();c.fillStyle='#fffdf0';c.beginPath();c.arc(98,VH*.25,48,0,7);c.fill();c.stroke();
  if(!calm){c.save();c.translate(360,by-150);c.rotate(e*.0004);c.globalAlpha=.2;c.fillStyle=K.yel;for(let i=0;i<10;i++){c.rotate(.628);c.beginPath();c.moveTo(0,0);c.lineTo(-90,-1100);c.lineTo(90,-1100);c.closePath();c.fill()}c.restore()}petals(c,e,VH,['#ffd3dc','#fff','#f7a3b5',K.yel]);
  const z=Math.min(2.05,(by-VH*.2)/300);c.save();c.translate(360,by-h*60);c.rotate(Math.sin(e*.0048)*.06);c.scale(z,z);critter(c,s.c,h);pic(c,im.crown,-80,-292-(1-c01(e/260))*260,160,110);c.restore();const p=spring((e-100)/320);c.save();c.translate(360,VH*.1);c.scale(p,p);TX(c,'진짜 한국인 인증',0,0,96,{s:INK,c:K.yel,lw:24,max:690});c.restore();
  plate(c,plan.hi,by+18,K.yel);const k=eo((e-PZ)/230);if(k>0&&plan.pz){const y=VH-BT-112;c.fillStyle=K.yel;c.fillRect(-720*(1-k),y,720,84);TX(c,plan.pz,360-720*(1-k),y+44,46*(1+.35*Math.exp(-Math.max(0,e-PZ-150)/110)),{c:INK,max:680});rays(c,360,y+42,300,e-PZ-150,'#fff')}}
 /* 심사 영상의 첫 장면: 번호만 붙인 그림을 늘어놓고 보는 사람에게 맞혀 보라고 한다 */
 function hook(c,u,VH){if(u<TI){open1(c,u,VH);return}u-=TI;c.fillStyle=K.navy;c.fillRect(0,0,720,VH);const L=S.filter(s=>plan.P[s.id]),m=L.length,cols=m<3?2:m<5?2:3,rows=Math.ceil(m/cols),T0=208,B0=VH-172,gp=14,cw=(720-24-gp*(cols-1))/cols,ch=(B0-T0-gp*(rows-1))/rows,p=spring((u+200)/300);c.save();c.translate(360,0);c.scale(p,p);TX(c,'이 중에',0,52,62,{s:INK});TX(c,'가짜 한국인이 있다',0,136,84,{s:INK,c:K.yel,max:690});c.restore();
  L.forEach((s,i)=>{const r=Math.floor(i/cols),k=Math.min(cols,m-r*cols),x=12+(cols-k)*(cw+gp)/2+(i%cols)*(cw+gp),y=T0+r*(ch+gp),q=spring((u+60-i*90)/300);if(q<=0)return;c.save();c.translate(x+cw/2,y+ch/2);c.scale(q,q);c.rotate((i%2?1:-1)*.012);c.translate(-cw/2,-ch/2);rrect(c,0,0,cw,ch,12);c.fillStyle=K.sea;c.fill();c.save();c.clip();mug(c,DD[s.id]||{s:[],l:[]},cw/2,ch/2,cw*.74,ch*.76,7);c.restore();rrect(c,0,0,cw,ch,12);c.strokeStyle='#fff';c.lineWidth=6;c.stroke();c.beginPath();c.arc(40,40,31,0,7);ink(c,K.yel,5);TX(c,String(i+1),40,43,46,{c:INK});c.restore()});
  const z=spring((u-1100)/300);if(z>0){c.save();c.translate(360,VH-112);c.scale(z,z);tag(c,'몇 번이 가짜일까요?',0,0,60,K.red);c.restore()}}

 const find=t=>{let i=seg.length-1;while(i&&seg[i].t>t)i--;return i};
 const Dm=[146.8,174.6,220],Lo=[138.6,174.6,220],Fj=[174.6,220,261.6];
 const intro=z=>{z.boom(620,.8);z.stab(630,Dm,.9);z.wood(1310,220);z.wood(1470,293.7)};
 return{TI,intro,seg,LEN,find,V,map,lolz,picks,choice,hook,vt,tal,star,F,draw(c,t,VH,BT=0){const g=seg[find(t)],u=t-g.t;if(g.k==='open')open1(c,u,VH);else if(g.k==='line')line(c,u,VH);else if(g.k==='p')one(c,t,g,VH,BT);else if(g.k==='vs')vs(c,u,VH,BT);else if(g.k==='vote')ballot(c,t,u,VH,BT);else if(g.k==='race')race(c,t,u/RK,VH,BT);else if(g.k==='bust')bust(c,u,VH,BT);else crown(c,u,VH,BT);
   if(!/^(open|line|p)$/.test(g.k)&&u<150&&!calm){c.fillStyle=`rgba(255,255,255,${.5*(1-u/150)})`;c.fillRect(0,0,720,VH)}if(!/^(open|line)$/.test(g.k))rxs(c)},
  /* 장면 하나의 소리를 한꺼번에 예약한다. 돌려주는 함수를 부르면 멈춘다.
     악기는 나무 건반(wood), 북(boom), 화음(stab), 바람(hiss) 넷뿐이고 음은 레 단조 안에서만 쓴다. 한 순간에 소리 하나: 글자가 뜰 때만 울리고 읽는 동안은 비워 둔다 */
  sound(i,out,r=1){const g=seg[i],z=synth(out,ac.currentTime+.03,g.k==='race'?r*RK:r),{o,hiss,stab,boom,talk,laugh,buzz,wood}=z,/* 웃음 포인트 신호: 늘 같은 ‘따단’ */hit=t=>{wood(t,293.7,.14);wood(t+90,440,.17);boom(t+90,.5)},voices=S.filter(s=>s.id!==g.id&&plan.P[s.id]).map(s=>voice(s.id)),up=(t,g=.13)=>[261.6,349.2,440].forEach((f,k)=>wood(t+k*130,f,g)),down=(t,g=.13)=>[220,174.6,146.8].forEach((f,k)=>wood(t+k*190,f,g));
   if(g.k==='open')intro(z);
   else if(g.k==='line'){const E=vt.length?VS:1900,X=vt.length?VE:1900;for(let t=340,k=0;t<E-200;t+=680,k++)wood(t,k%2?146.8:174.6,.07);vt.forEach(([,b],j)=>{const t=VS+j*VG+330;wood(t,[146.8,174.6,196,220,261.6,293.7][j%6],.13);if(b===me.id)buzz(t,30)});boom(X,.7);stab(X+30,star?Lo:Dm,.9)}
   else if(g.k==='p'){const P=plan.P[g.id],A0=g.a0,A1=g.a1,A2=g.a2,A3=g.a3,A4=g.a4,PN=g.pn,mine=g.id===me.id;/* 머그샷: 찰칵, 혐의 */boom(30,.4);hiss(MF,.06,.35,1800);hit(MC+30);if(mine)buzz(MF,[60,40,60]);
    /* 그리는 동안은 낮은 건반만 천천히 */for(let t=0,k=0;t<A1-A0-200;t+=520,k++)wood(A0+t,[146.8,220,174.6,220][k%4],.06);
    P.ro.forEach((r,k)=>{const t=A2+g.rs[k].s,tk=g.rs[k].tk;hit(t+GG-90);foley(z,r.g,t+GG+160);if(r.sg&&r.c)wood(t+GG+SG,349.2,.1);talk(t+tk+170,CAST[r.w][3])});
    talk(A3+250,voice(g.id));/* 땅! */boom(A3+PN,.9);wood(A3+PN,196,.2);if(mine)buzz(A3+PN,50);/* 정적 뒤에 판사의 한마디 */stab(A3+PN+JG+10,Lo,.7);
    if(g.fin)stab(A4+30,Dm,.9);else{const V_=A4+g.rv;for(let t=0;t<g.rv-100;t+=150)wood(A4+t,146.8+t*.05,.05);boom(V_,.9);if(mine)buzz(V_,90);P.sc>=70?up(V_+300):down(V_+300);boom(V_+800,.35);wood(V_+1350,349.2,.1);wood(V_+1480,440,.1)}}
   else if(g.k==='vs'){boom(560,.9);stab(580,Lo,.8);wood(1170,220);wood(1300,146.8);if(isF(me.id))buzz(560,120)}
   else if(g.k==='vote'){for(let l=VOL,k=0;l>100;l-=l>3100?1000:500,k++)wood(VOL-l,l<1100?293.7:k%2?174.6:220,l<3100?.13:.09)}
   else if(g.k==='race'){for(let t=0;t<1600;t+=200)wood(t,146.8+t*.05,.06);PING.forEach((t,k)=>wood(t,k%2?174.6:220,.13));boom(2900,.8);up(2920);/* 덜컹, 휘이이 쿵 */hiss(3080,.1,.25,600);o(330,3960,.55,.13,'triangle',80);boom(4650,1);stab(4670,Lo,1);laugh(5300,voices);if(me.id===plan.lo)buzz(3960,[200,60,200]);if(me.id===plan.nx)buzz(2900,60)}
   else if(g.k==='bust'){boom(190,.9);/* 냄비 */wood(610,392,.2);/* 철창 */boom(1040,.6);if(plan.lw)talk(1300,voice(plan.lo));
    if(plan.rl){let p=-1;for(let v=0;v<=RLD;v+=8){const k=Math.floor(spin(v));if(k!==p){p=k;wood(RL0+v,220,.08)}}}boom(PB,.5);boom(PB+260,.9);stab(PB+280,Dm,1);laugh(PB+1000,voices)}
   else [[0,Fj,.3],[300,Fj,.3],[600,[174.6,220,293.7],.3],[900,[174.6,261.6,349.2],1.3]].forEach(([t,h,d])=>stab(t,h,d)),plan.pz&&hit(PZ+60);
   return z.stop}}}
/* 몸개그 소리 */
function foley({o,hiss,boom},g,t){if(g==='shark')[82.4,87.3,82.4,87.3].forEach((f,k)=>o(f,t+k*190,.17,.2,'sawtooth'));else if(g==='apt')for(let k=0;k<3;k++){o(200+k*50,t+k*170,.14,.12,'square',270+k*50)}else if(g==='sonar')for(let k=0;k<2;k++)o(470,t+k*420,.35,.14,'sine',455);else if(g==='fly')o(180,t+100,1,.1,'sawtooth',520);else if(g==='fat')for(let k=0;k<3;k++)o(110,t+k*330,.24,.3,'sine',60);else if(g==='thin')hiss(t,1,.2,500,1400);else if(g==='tilt'){o(500,t,.3,.1,'triangle',260);o(400,t+330,.25,.08,'triangle',240)}else if(g==='leak')hiss(t,1,.22,1100,700);else if(g==='erase')for(let k=0;k<4;k++)hiss(t+k*200,.08,.2,800+k%2*300);else if(g==='find')for(let k=0;k<4;k++)hiss(t+260+k*170,.03,.25,1500+k%3*200);else if(g==='zoom')for(let k=0;k<2;k++)hiss(t+k*260,.16,.25,500,1700);else if(g==='spark')[392,523.3,659.3,784].forEach((f,k)=>o(f,t+k*90,.25,.06,'sine'));else if(g==='scan')o(190,t,.9,.1,'sine',520);else if(g==='weed')hiss(t,1,.15,350,700);else if(g==='cut')for(let k=0;k<2;k++)hiss(t+k*300,.07,.3,2100);else if(g==='gyul')for(let k=0;k<3;k++)o(260+k*40,t+k*150,.12,.12,'sine',160);else if(g==='grow')for(let k=0;k<2;k++)o(160,t+k*420,.4,.12,'triangle',420);else if(g==='twin')o(300,t,.5,.12,'triangle',470);else if(g==='flag')o(262,t,.2,.12,'square',392);else if(g==='point')for(let k=0;k<3;k++)o(230+k*55,t+k*130,.12,.12,'square')}
/* 합성기: 둥근 소리만 낸다. 높은 소리는 눌러서 귀가 아프지 않게 한다 */
const low=f=>f>220?220+(f-220)*.4:f;
function synth(out,T,r=1){const N=[],lp=f=>{const b=ac.createBiquadFilter();b.type='lowpass';b.frequency.value=f;b.Q.value=.4;b.connect(out);return b},soft=lp(1100),air=lp(1700),o=(f,t,d,g,type='triangle',f2)=>{const s=ac.createOscillator(),q=ac.createGain(),z=T+t*r/1000;s.type=type==='sine'?type:'triangle';s.frequency.setValueAtTime(f,z);if(f2)s.frequency.exponentialRampToValueAtTime(f2,z+d);q.gain.setValueAtTime(.0001,z);q.gain.exponentialRampToValueAtTime(g,z+.014);q.gain.exponentialRampToValueAtTime(.0001,z+d);s.connect(q).connect(soft);s.start(z);s.stop(z+d+.02);N.push(s)},
 hiss=(t,d,g,f,f2)=>{const s=ac.createBufferSource(),q=ac.createGain(),b=ac.createBiquadFilter(),z=T+t*r/1000;s.buffer=ns.buffer;s.loop=true;b.type='bandpass';b.Q.value=1;b.frequency.setValueAtTime(f,z);if(f2)b.frequency.exponentialRampToValueAtTime(f2,z+d);q.gain.setValueAtTime(g*.6,z);q.gain.exponentialRampToValueAtTime(.0001,z+d);s.connect(b).connect(q).connect(air);s.start(z);s.stop(z+d+.02);N.push(s)},
 /* 나무 건반 */wood=(t,f,g=.13)=>{o(f,t,.42,g);o(f*3.93,t,.07,g*.18,'sine')},
 stab=(t,ch,d=.6,g=.075)=>{for(const f of ch)o(f*2,t,d,g);o(ch[0],t,d,g*1.5)},boom=(t,g=.6)=>o(120,t,.32,g*.8,'sine',44),
 /* 말소리: 한마디에 ‘음, 음’ 두 번이면 된다 */
 talk=(t,f)=>{const p=Math.max(130,low(f));o(p,t,.17,.12,'triangle',p*1.12);o(p*1.06,t+250,.24,.12,'triangle',p*.9)},
 /* 방청객 웃음: 결승과 벌칙, 그리고 ㅋㅋㅋ가 모였을 때만 */
 laugh=(t,L,k=3)=>L.slice(0,2).map(low).forEach((f,i)=>{for(let j=0;j<k;j++)o(f*(1.2-j*.05),t+i*90+j*190,.13,.07,'triangle',f*(1-j*.05))}),
 buzz=(t,p)=>{const id=setTimeout(()=>{try{navigator.vibrate?.(p)}catch{}},t*r);N.push({stop:()=>clearTimeout(id)})};
 return{o,hiss,wood,stab,boom,talk,laugh,buzz,stop:()=>N.forEach(s=>{try{s.stop()}catch{}})}}
/* 대기방·그리기에서 쓰는 짧은 소리도 같은 악기로 */
const beep=(f,t=.06,g=.06)=>{if(!ac||!snd())return;synth(ac.destination,ac.currentTime+.005).o(low(f),0,Math.max(.12,t),g)};
const mixer=()=>{const b=ac.createGain(),l=ac.createDynamicsCompressor(),w=ac.createWaveShaper(),g=ac.createGain();b.gain.value=2.2;l.threshold.value=-12;l.ratio.value=6;l.attack.value=.002;l.release.value=.12;w.curve=Float32Array.from({length:1025},(_,i)=>Math.tanh((i/512-1)*1.6));g.gain.value=.78;b.connect(l).connect(w).connect(g);b.out=g;return b};
/* ----- 심사 화면 돌리기 ----- */
let vk=1,vx=0,vy=0,VH=1280,BT=0,hush=null,bus=null;
function fitS(){if(!PT||scr!=='show')return;const e=$('ptS'),W_=e.clientWidth,H_=e.clientHeight,d=Math.min(2,devicePixelRatio||1);if(!W_)return;const w=Math.min(W_,H_*.66);let k=w/720;VH=H_/k;if(VH>1640){VH=1640}vk=k*d;/* 아래 단추에 가리는 높이 */BT=Math.max(0,$('ptR').offsetHeight+16+(parseFloat(getComputedStyle($('ptR')).bottom)||8)-8-(H_-VH*k)/2)/k;vx=(W_-w)/2*d;vy=(H_-VH*k)/2*d;e.width=W_*d;e.height=H_*d}
function frameShow(){const s=SH;if(!s?.reel)return;const t=now()-s.t0,c=$('ptS').getContext('2d');if(t>=s.reel.LEN){finish();return}
 const i=s.reel.find(t);if(i!==s.seg){s.seg=i;hush?.();hush=null;if(ac&&snd()&&t-s.reel.seg[i].t<500){if(!bus)(bus=mixer()).out.connect(ac.destination);try{hush=s.reel.sound(i,bus)}catch(e){console.error(e)}}const K_=s.reel.seg[i].k;pt.dataset.g=K_;$('ptK2').hidden=!boss()||!/^(open|line|p)$/.test(K_)}
 c.setTransform(1,0,0,1,0,0);c.fillStyle='#0c2233';c.fillRect(0,0,c.canvas.width,c.canvas.height);c.setTransform(vk,0,0,vk,vx,vy);c.save();c.beginPath();c.rect(0,0,720,VH);c.clip();try{s.reel.draw(c,Math.max(0,t),VH,BT)}catch(e){console.error(e);c.restore();finish();return}c.restore()}
function emo(id,k){const s=SH;if(!s?.reel)return;floats.push({id,k,at:now()});if(floats.length>40)floats.shift();if(k===0){const g=s.reel.seg[s.reel.find(now()-s.t0)];if(g.k==='p'){const z=s.reel.lolz,m=z.n[g.id]=(z.n[g.id]||0)+1,q=Math.max(6,G.seats.filter(x=>!x.b).length*3);z.at=now();if(m%q===0&&now()-(z.b[g.id]||-1e9)>2500){z.b[g.id]=now();if(ac&&snd())synth(bus||ac.destination,ac.currentTime+.02).laugh(0,[150,260],5)}}}if(k===3)setTimeout(()=>beep(170+Math.random()*70,.12,.13,'square'),380)}
function react(k){audio();if(!SH)return;emo(me.id,k);if(k<3)beep([520,300,700][k],.09,.07);out.rx.push(k);flush()}
function skip(){if(!SH||!boss())return;const i=SH.reel.find(now()-SH.t0)+1;if(!SH.reel.seg[i])return;net.send('skip',{f:me.id,R,i});jump(i)}
function jump(i){const g=SH?.reel?.seg[i];if(g&&now()-SH.t0<g.t)SH.t0=now()-g.t}
function stopShow(){hush?.();hush=null;floats=[];if(pt)pt.dataset.g=''}
function finish(){idle=now();const s=SH,g=G;stopShow();SH=null;ph='lobby';last={lo:s.plan.lo,hi:s.plan.hi};pt.dataset.g='';if(playing()&&s.plan.ids.includes(me.id)){if(me.id===s.plan.hi)me.w++;if(me.id===s.plan.lo)me.l++;me.v++;tell()}ending(s,g)}

/* ===== 결과 화면과 나눌 그림 ===== */
let shots={};
/* 지목이 맞았는지 한 줄로 */
const verdict_=(s,g)=>{const p=s.plan,re=s.reel,nm=i=>g.seats.find(q=>q.id===i)?.n||'',k=re.tal[p.lo]||0,lo=nm(p.lo);if(p.vt[p.lo]===p.lo)return`${lo}, 자수했는데 진짜였습니다`;if(re.star===p.lo)return`${k}명이 미리 지목했고, 맞았습니다`;if(re.star)return`${re.tal[re.star]}명이 의심한 ${nm(re.star)}, 억울했습니다`;return k?`${k}명만 알아봤습니다`:re.vt.length?'아무도 의심하지 않았습니다':`한국인일 확률 ${p.P[p.lo].sc.toFixed(1)}%`};
function ending(s,g){const p=s.plan,name=i=>g.seats.find(q=>q.id===i)?.n||'',lo=name(p.lo),mine=me.id===p.lo,win=me.id===p.hi,E=$('ptE'),pen=betOf(p.bt,g.bx),vt=p.vt[me.id],pk=s.reel.picks[me.id],sharp=!mine&&(vt===p.lo||pk&&s.reel.F[pk.k]===p.lo);
 E.innerHTML=`<h2>${mine?'가짜 한국인, 본인입니다':win?'진짜 한국인 인증 완료':`가짜 한국인은 ${esc(lo)}`}</h2><p>${mine?`죄명 ${esc(p.P[p.lo].cr)}. 벌칙은 ${esc(pen)}`:`벌칙은 ${esc(pen)}. ${sharp?'눈썰미 좋으시네요':esc(verdict_(s,g))}`}</p><figure></figure><div></div>`;pt.classList.toggle('lo',mine);
 if(win&&!calm)E.insertAdjacentHTML('beforeend',Array.from({length:26},(_,i)=>`<i style="left:${(i*37)%100}%;background:${['#ffd83d','#fff','#7ee081','#ff7a76'][i%4]};animation-delay:${(i*7%13)*.13}s"></i>`).join(''));
 screen('end');ev('party_end',{n:p.ids.length});const again=()=>{me.r=!boss();me.v++;tell();ph='lobby';screen('lobby');if(boss()&&!dark)note('이번엔 눈 감고 어때요? 위에서 바꿀 수 있어요.',3600)};
 const D_=E.querySelector('div'),vid=VT&&!INAPP;D_.append(btn('결과 보내기','y',()=>give()),btn(mine?'항소하기':'한 판 더','g',()=>{if(mine){net?.send('app',{f:me.id},true);ev('party_appeal')}again()}));if(vid)D_.append(btn('심사 영상 받기','o',()=>clipShow(s,g)));D_.append(btn('나가기',vid?'o':'o w',()=>leave()));
 shots={all:group(s,g),lo,txt:`[속보] ${lo}, ${p.P[p.lo].cr} 혐의로 검거\n한국인일 확률 ${p.P[p.lo].sc.toFixed(1)}%. 벌칙은 ${pen}\n너희 중에도 있다`};shots.all.then(b=>{if(scr!=='end'||!b)return;const i=new Image();i.alt='단체전 결과';i.src=URL.createObjectURL(b);E.querySelector('figure').replaceChildren(i)})}
const site=()=>/^https?:/.test(location.protocol)?decodeURI(location.host+location.pathname).replace(/index\.html$|\/$/g,''):'5bunman.kr/draw-korea';
const png=o=>new Promise(r=>o.toBlob(r,'image/png'));
/* 단체 사진(1080×1350): 그림, 죄명, 변명, 지목표 */
async function group(s,g){await ready(JSON.stringify(s.plan)+g.seats.map(q=>q.n).join('')+g.bx+BET.join(''));const o=document.createElement('canvas'),c=o.getContext('2d'),p=s.plan,re=s.reel,L=g.seats.filter(q=>p.ids.includes(q.id)).sort((a,b)=>p.P[b.id].sc-p.P[a.id].sc),n=L.length,W=o.width=1080,H=o.height=1350,cols=n<3?2:n<4?3:n<5?2:3,rows=Math.ceil(n/cols),im=art(),lol=Object.entries(re.lolz.n).sort((a,b)=>b[1]-a[1]),fun=lol[0]?.[1]>2&&lol[0][1]>(lol[1]?.[1]||0)?lol[0][0]:null,T0=188,B0=1112,gp=16,cw=(W-40-gp*(cols-1))/cols,ch=(B0-T0-gp*(rows-1))/rows,wide=cw>420;
 c.fillStyle='#0c2233';c.fillRect(0,0,W,H);TX(c,'이 중에',W/2,48,54);TX(c,'가짜 한국인이 있다',W/2,120,92,{c:K.yel});
 L.forEach((q,i)=>{const r=Math.floor(i/cols),k=Math.min(cols,n-r*cols),x=20+(cols-k)*(cw+gp)/2+(i%cols)*(cw+gp),y=T0+r*(ch+gp),P=p.P[q.id],lo=q.id===p.lo,hi=q.id===p.hi,v=re.V(q.id),ph_=ch-124;
  /* 변명은 그림 아래에 말풍선으로 */const qz=wide?36:30;c.font=`400 ${qz}px ${HAN}`;const ql=wrapK(c,`“${P.pl}”`,cw-56).slice(0,2),qh=ql.length*(qz+6)+20,mh=ph_-qh-14;
  c.save();rrect(c,x,y,cw,ch,14);c.clip();c.fillStyle=K.sea;c.fillRect(x,y,cw,ch);const ks=Math.min((cw-24)/v.bb.w,(mh-20)/v.bb.h);re.map(c,v,{x:v.bb.cx,y:v.bb.cy,s:ks},x+cw/2,y+mh/2,{out:1});if(!v.e.g&&!v.b.st.length)TX(c,'백지',x+cw/2,y+mh*.34,70,{s:INK});
  c.fillStyle=lo?K.red:INK;c.fillRect(x,y+ph_,cw,124);
  c.font=`400 ${qz}px ${HAN}`;const qw=Math.max(...ql.map(z=>c.measureText(z).width))+34,qy=y+ph_-qh-10,qx=x+14;c.fillStyle='#fff';c.strokeStyle=INK;c.lineWidth=5;c.lineJoin='round';c.beginPath();c.moveTo(qx+30,qy+qh-6);c.lineTo(qx+34,qy+qh+22);c.lineTo(qx+66,qy+qh-6);c.closePath();c.fill();c.stroke();rrect(c,qx,qy,qw,qh,14);c.stroke();c.fill();ql.forEach((z,j)=>TX(c,z,qx+17,qy+10+(qz+6)*(j+.5),qz,{a:'left',c:INK,max:cw-60}));
  c.save();c.translate(x+46,y+ch-10);const cz=q.c==='crab'?.31:.4;c.scale(cz,cz);critter(c,q.c,lo?.6:0);if(lo)pic(c,im.pot,-92,-262,184,143);if(hi)pic(c,im.crown,-80,-288,160,110);c.restore();
  const sc=P.sc.toFixed(1)+'%',sz=wide?50:38;c.font=`400 ${sz}px ${HAN}`;const sw=c.measureText(sc).width;if(wide)TX(c,sc,x+cw-14,y+ph_+42,sz,{a:'right',c:K.yel});TX(c,q.n,x+94,y+ph_+42,wide?46:40,{a:'left',max:wide?cw-122-sw:cw-108});TX(c,(wide?'혐의: ':'')+P.cr,x+94,y+ph_+92,wide?32:28,{a:'left',max:cw-108,c:lo?'#fff':'#bfe0ff'});c.restore();
  TX(c,`${i+1}위`,x+16,y+38,44,{a:'left',s:INK,c:hi?K.yel:'#fff'});/* 칸이 좁으면 점수는 등수 아래로 */if(!wide)TX(c,sc,x+16,y+82,36,{a:'left',s:INK,c:K.yel});c.strokeStyle=lo?K.red:hi?K.yel:'#ffffff66';c.lineWidth=lo||hi?10:4;rrect(c,x,y,cw,ch,14);c.stroke();
  const bd=[[re.tal[q.id]&&`지목 ${re.tal[q.id]}표`,K.red,'#fff'],[q.id===fun&&'웃음상',K.yel,INK]].filter(z=>z[0]);bd.forEach(([t,bg,col],j)=>{c.font=`400 32px ${HAN}`;const w=c.measureText(t).width+34;c.fillStyle=bg;c.strokeStyle=INK;c.lineWidth=5;rrect(c,x+cw-w-12,y+12+j*56,w,48,10);c.fill();c.stroke();TX(c,t,x+cw-w/2-12,y+38+j*56,32,{c:col})});
  if(lo){c.save();const w=Math.min(cw*.56,280);c.translate(x+cw-w/2-10,y+mh-w*.2);c.rotate(-.14);c.strokeStyle=c.fillStyle=K.red;c.lineWidth=9;c.fillStyle='#fffdf6f0';rrect(c,-w/2,-w*.14,w,w*.28,10);c.fill();c.stroke();TX(c,'가짜 한국인',0,3,w*.175,{c:K.red});c.restore()}});
 const a=g.seats.find(q=>q.id===p.lo);c.fillStyle=K.yel;c.fillRect(0,1130,W,146);TX(c,`${a.n}, 벌칙은 ${betOf(p.bt,g.bx)}`,W/2,1184,60,{c:INK,max:W-60});TX(c,verdict_(s,g),W/2,1244,36,{c:K.red,max:W-60});TX(c,'30초 안에 한반도 그리기',30,1314,34,{a:'left',f:GO,w:800});TX(c,site(),W-30,1314,34,{a:'right',f:GO,w:800,c:K.yel});return png(o)}
/* 심사 영상(720×1280): 번호 붙인 그림(맞혀 보세요) → 꼴찌 심문 → 결승 → 검거와 벌칙 → 1등. 릴스 화면에서 위쪽이 계정 이름에 가리고 조금 잘리므로 위 112px은 비워 둔다 */
async function clipShow(s,g){ev('party_video');audio(true);blob=null;open_('vid');const say=t=>$('dP').textContent=t,bar=(p,w)=>{const b=$('dBar');b.hidden=p==null;b.classList.toggle('wait',!!w);b.firstChild.style.width=w?'':p+'%'};$('dVid').hidden=true;$('dGo').hidden=true;bar(0,1);say('영상 준비 중');await ready();if(!$('dlg').open)return;
 const p=s.plan,re=s.reel,S=re.seg,TOP=112,VH=1112,BT=26,SL=1,lead=re.TI+3400,tail=2500,cuts=[],nm=g.seats.find(q=>q.id===p.lo)?.n||'';let T=lead;for(const k of[S.findIndex(q=>q.id===p.lo),...['vs','race','bust','crown'].map(z=>S.findIndex(q=>q.k===z))]){cuts.push({k,t:T,len:S[k].len});T+=S[k].len}const LEN=T+tail,im=art();
 const o=document.createElement('canvas');o.width=720;o.height=1280;o.id='dLive';$('dlg').querySelector('#dLive')?.remove();$('dVid').before(o);const c=o.getContext('2d'),st=o.captureStream(30);let b=null,h=null,cur=-2;
 if(ac){try{await ac.resume()}catch{}const d=ac.createMediaStreamDestination();b=mixer();b.out.connect(d);if(snd())b.out.connect(ac.destination);const a=d.stream.getAudioTracks()[0];if(a)st.addTrack(a)}
 const card=await shots.all.then(x=>createImageBitmap(x)).catch(()=>null);floats=[];
 const draw=t=>{c.setTransform(1,0,0,1,0,0);c.fillStyle='#0c2233';c.fillRect(0,0,720,1280);let k=cuts.length;while(k&&t<cuts[k-1].t)k--;if(k-1!==cur){cur=k-1;h?.();h=null;if(b){if(k&&t<T)h=re.sound(cuts[k-1].k,b,SL);else if(!k){const z=synth(b,ac.currentTime+.03,SL);re.intro(z);g.seats.forEach((_,i)=>z.wood(re.TI+90+i*90,[146.8,174.6,196,220,261.6,293.7][i%6],.09));z.boom(re.TI+1130,.7);z.stab(re.TI+1150,[138.6,174.6,220],.8);h=z.stop}}}
  c.save();c.translate(0,TOP);c.beginPath();c.rect(0,0,720,VH);c.clip();if(t<lead)re.hook(c,t,VH);else if(t<T)re.draw(c,S[cuts[k-1].k].t+t-cuts[k-1].t,VH,BT);else{const e=t-T;c.fillStyle='#0c2233';c.fillRect(0,0,720,VH);if(card){const z=.76+.03*Math.min(1,e/2600),w=680*z*1.08,H=w*1.25;c.drawImage(card,360-w/2,40,w,H)}const q=spring((e-250)/320);c.save();c.translate(360,VH-235);c.scale(q,q);TX(c,'너희 단톡방에도 있다',0,0,74,{s:INK,c:K.yel,max:690});c.restore();TX(c,site(),360,VH-160,40,{f:GO,w:800})}c.restore();
  };
 draw(0);const rc=new MediaRecorder(st,{mimeType:VT,videoBitsPerSecond:7e6,audioBitsPerSecond:128e3}),ch=[];let live=true;rc.ondataavailable=e=>e.data.size&&ch.push(e.data);const done=()=>{live=false;recStop=null;h?.();b?.out.disconnect();b?.disconnect();st.getTracks().forEach(t=>t.stop());o.remove()};recStop=()=>{if(live){live=false;rc.onstop=done;rc.stop()}};
 rc.onstop=()=>{done();if(!$('dlg').open)return;blob=new Blob(ch,{type:VT.split(';')[0]});blob.tag='단체전';if($('dVid').src)URL.revokeObjectURL($('dVid').src);$('dVid').src=URL.createObjectURL(blob);$('dVid').hidden=false;$('dGo').hidden=false;bar();say(`완성. ${nm}님에게 먼저 보내 주세요.`);$('dVid').play().catch(()=>{})};
 rc.start();const T0=now();(function go(){if(!live)return;const t=(now()-T0)/SL;try{draw(Math.min(t,LEN-1))}catch(e){console.error(e)}const v=Math.min(99,Math.floor(t/LEN*100));bar(v);say(`심사 영상 만드는 중 ${v}%`);if(t>LEN){live=false;rc.stop()}else requestAnimationFrame(go)})()}
const ready=(t='')=>Promise.race([document.fonts.load('400 40px "Black Han Sans"',t+'이중에가짜한국인있다위벌칙은백지웃음상지목표혐의죄명몇번일까요너희단톡방도명이미리했고맞았습니다의심억울했만알아봤아무하지않자수는데진확률0123456789.%“”:,'),new Promise(r=>setTimeout(r,2500))]).catch(()=>{});
async function give(){ev('party_save');const b=await shots.all;if(!b)return;b.tag='단체전';const f=new File([b],`한국인이면그려봐_${b.tag}.png`,{type:'image/png'});
 if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f],text:`${shots.txt} ${location.href.split(/[?#]/)[0].replace(/[^/]*$/,'party.html')}`});return}catch(e){if(e.name==='AbortError')return}}
 blob=b;if($('dImg').src)URL.revokeObjectURL($('dImg').src);$('dImg').src=INAPP?await new Promise(r=>{const q=new FileReader();q.onload=()=>r(q.result);q.readAsDataURL(b)}):URL.createObjectURL(b);$('dP').textContent=INAPP||matchMedia('(pointer:coarse)').matches?'그림을 길게 누르면 저장됩니다.':'단톡방에 올릴 단체 사진입니다.';open_('img');if(INAPP)$('dGo').hidden=true}

const API_={done:()=>submit(false),leave,open};
return API_})();
