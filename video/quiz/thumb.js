/* 퀴즈 숏츠 썸네일 두 장: OUT=폴더 node thumb.js. 글자와 그림은 프로필 격자(3:4)에서도 보이는 y 240~1680 안에 둔다 */
const {chromium}=require('playwright'),fs=require('fs'),{execFileSync}=require('child_process'),D=__dirname,OUT=process.env.OUT||D+'/st';
const GAME=require('os').tmpdir()+'/draw-korea-f6e6682.html';fs.writeFileSync(GAME,execFileSync('git',['-C',D,'show','f6e6682:index.html'],{maxBuffer:1e8}));
const TH=[{k:0,t:.5,a:'진짜 한반도',b:'몇 번?'},{k:1,t:6,a:'이거 틀리면',b:'한국인 취소'}];
(async()=>{const b=await chromium.launch(),p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**/functions/v1/*',r=>r.abort());await p.goto('file://'+GAME);await p.waitForTimeout(400);
 await p.evaluate(()=>{tide++;document.body.innerHTML+=''}).catch(()=>{});for(const f of['shapes.js','reel.js','quiz.js'])await p.addScriptTag({content:fs.readFileSync(D+'/'+f,'utf8')});
 fs.mkdirSync(OUT,{recursive:true});
 for(let i=0;i<TH.length;i++){const u=await p.evaluate(async h=>{await prep();await prepQuiz();await document.fonts.load(`400 60px ${HANF}`,h.a+h.b+'1234');const o=document.createElement('canvas');o.width=1080;o.height=1920;const c=o.getContext('2d');sea(c,1);
  T(c,h.a,540,385,235,HANF,K3.ink,{st:'#fff',lw:40,max:940});
  c.save();c.translate(540,590);c.rotate(-.025);c.font=`400 190px ${HANF}`;const w=c.measureText(h.b).width+80;c.fillStyle=K3.red;c.fillRect(-w/2,-108,w,216);T(c,h.b,0,8,190,HANF,'#fff');c.restore();
  c.save();c.translate(54,228);c.scale(.9,.9);for(let n=0;n<4;n++){tile(c,h.k,n,h.t);const[x,y]=POS[n];c.beginPath();c.arc(x-152,y-192,58,0,7);c.fillStyle=K3.ink;c.fill();T(c,n+1,x-152,y-186,84,HANF,'#fff')}c.restore();
  return o.toDataURL('image/png').split(',')[1]},TH[i]);fs.writeFileSync(`${OUT}/thumb_${'AB'[i]}.png`,Buffer.from(u,'base64'))}
 await b.close()})()
