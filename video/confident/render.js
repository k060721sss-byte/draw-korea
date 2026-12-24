/* node render.js still 0 1.2 … → st/*.jpg | node render.js all → fr/%04d.jpg, a.pcm */
const {chromium}=require('playwright');const fs=require('fs'),path=require('path');const D=process.env.OUT||__dirname,mode=process.argv[2],F=60,HOOK=!!process.env.HOOK,END=HOOK?10.9:15;
const clock=()=>{const P=performance,rn=P.now.bind(P),raf=self.requestAnimationFrame.bind(self),st=self.setTimeout.bind(self),ct=self.clearTimeout.bind(self);let on=false,v=0,id=1e6,R=[],S=[];
 P.now=()=>on?v:rn();self.requestAnimationFrame=f=>{if(!on)return raf(n=>on?R.push(f):f(n));R.push(f);return ++id};
 self.setTimeout=(f,d=0,...a)=>{if(!on)return st(f,d,...a);S.push({i:++id,at:v+d,f:()=>f(...a)});return id};self.clearTimeout=i=>{S=S.filter(s=>s.i!==i);ct(i)};
 self.__v={freeze(){v=rn();on=true;this.z=v},to(ms){v=this.z+ms;for(let s;s=S.filter(s=>s.at<=v).sort((a,b)=>a.at-b.at)[0];){S=S.filter(q=>q!==s);s.f()}const r=R;R=[];r.forEach(f=>f(v));for(const a of document.getAnimations()){if(a.__b==null){a.__b=v;a.pause()}const e=a.effect.getComputedTiming().endTime;if(v-a.__b>=e)a.finish();else a.currentTime=v-a.__b}}}};
(async()=>{const b=await chromium.launch();const open=async()=>{const p=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:3,colorScheme:'light'});p.on('pageerror',e=>console.log('ERR',e.message));
  await p.route(/functions\/v1|googletagmanager|google-analytics/,r=>r.abort()); // 순위·통계에 섞이지 않게
  await p.addInitScript(clock);await p.addInitScript(h=>{self.HOOK=h},HOOK);await p.goto('file://'+path.resolve(__dirname,'../../index.html'));await p.evaluate(()=>fonts());
  await p.evaluate(()=>document.fonts.load('40px "Black Han Sans"',dropText()+'독도한국인22년차한반도그리기이건눈감고도그리지완벽.?여권확인부탁드립니다신분증우기는중생존'));
  await p.click('#bGo');await p.waitForFunction(()=>phase==='draw'&&!going);
  for(const f of['shape.js','stage.js','sound.js'])await p.addScriptTag({content:fs.readFileSync(__dirname+'/'+f,'utf8')});
  await p.waitForFunction(h=>!h||H===530,HOOK);await p.evaluate(()=>{__v.freeze();fire('pointerdown',HANDPATH(0));for(let t=-PRE;t<0;t+=1/(self.HOOK?180:60))fire('pointermove',handAt(t));__v.to(0);document.getAnimations().forEach(a=>a.finish())});return p};
 const step=(p,i,j)=>p.evaluate(([i,j,F])=>{for(let k=i;k<=j;k++){const t=k/F+1e-6;__v.to(t*1000);drive(t)}},[i,j,F]);
 const shot=(p,f,q)=>p.screenshot({path:f,type:'jpeg',quality:q,animations:'allow'});
 if(mode==='still'){const p=await open();fs.rmSync(D+'/st',{recursive:true,force:true});fs.mkdirSync(D+'/st',{recursive:true});let k=0;for(const t of process.argv.slice(3).map(Number)){const j=Math.round(t*F);await step(p,k,j);k=j+1;await shot(p,`${D}/st/${t.toFixed(2).padStart(5,'0')}.jpg`,90)}
  console.log(await p.evaluate(()=>res?JSON.stringify([res.score,res.tier,plan0(res).n]):'채점 전'))}
 else{fs.rmSync(D+'/fr',{recursive:true,force:true});fs.mkdirSync(D+'/fr',{recursive:true});const N=Math.round(END*F),w=4;await Promise.all([...Array(w)].map(async(_,q)=>{const p=await open();if(!q)fs.writeFileSync(D+'/a.pcm',Buffer.from(await p.evaluate(()=>sound()),'base64'));const a=Math.round(N*q/w),z=Math.round(N*(q+1)/w);if(a)await step(p,0,a-1);for(let i=a;i<z;i++){await step(p,i,i);await shot(p,`${D}/fr/${String(i).padStart(4,'0')}.jpg`,95)}}))}
 await b.close()})()
