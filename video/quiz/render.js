const {chromium}=require('playwright');const fs=require('fs'),{execFileSync}=require('child_process');const D=__dirname,mode=process.argv[2];
/* 이 영상은 게임 f6e6682 판에 맞춰 만들었다 */
const GAME=require('os').tmpdir()+'/draw-korea-f6e6682.html';fs.writeFileSync(GAME,execFileSync('git',['-C',D,'show','f6e6682:index.html'],{maxBuffer:1e8}));
(async()=>{const b=await chromium.launch();const open=async()=>{const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));await p.route('**/functions/v1/*',r=>r.abort());await p.goto('file://'+GAME);await p.waitForTimeout(400);
 await p.evaluate(()=>{tide++;document.body.innerHTML+=''}).catch(()=>{});for(const f of['shapes.js','reel.js','quiz.js'])await p.addScriptTag({content:fs.readFileSync(D+'/'+f,'utf8')});await p.evaluate(async()=>{await prep();await prepQuiz();window.cc=document.createElement('canvas');cc.width=1080;cc.height=1920;window.c2=cc.getContext('2d')});return p};
 const shot=(p,t)=>p.evaluate(t=>{drawQuiz(c2,t);return cc.toDataURL('image/jpeg',.95).split(',')[1]},t);
 if(mode==='still'){const p=await open();console.log(JSON.stringify(await p.evaluate(()=>Q.map(a=>a.map(z=>judge(z.g,z.j?[z.j]:[]).score)))));fs.mkdirSync(D+'/st',{recursive:true});let i=0;for(const t of process.argv.slice(3))fs.writeFileSync(`${D}/st/${String(i++).padStart(2,'0')}.jpg`,Buffer.from(await shot(p,+t),'base64'))}
 else{fs.rmSync(D+'/fr',{recursive:true,force:true});fs.mkdirSync(D+'/fr');const F=60,QT=21.2,N=Math.round(QT*F),W=4;await Promise.all([...Array(W)].map(async(_,w)=>{const p=await open();if(!w)fs.writeFileSync(D+'/a.pcm',Buffer.from(await p.evaluate(()=>soundQuiz()),'base64'));for(let i=w;i<N;i+=W)fs.writeFileSync(`${D}/fr/${String(i).padStart(4,'0')}.jpg`,Buffer.from(await shot(p,i/F),'base64'))}))}
 await b.close()})()
