// 예시 그림: 못 그린 티 없이 자신 있게 그은 한 붓. falling/reel.js의 mkS(BP,0)과 같은 모양 (도 단위)
const cr=(P,n=24)=>{const o=[],m=P.length;for(let i=0;i<m;i++){const a=P[(i-1+m)%m],b=P[i],c=P[(i+1)%m],d=P[(i+2)%m];for(let k=0;k<n;k++){const t=k/n,f=(w)=>.5*((2*b[w])+(-a[w]+c[w])*t+(2*a[w]-5*b[w]+4*c[w]-d[w])*t*t+(-a[w]+3*b[w]-3*c[w]+d[w])*t*t*t);o.push([f(0),f(1)])}}return o};
const wob=(p,n,s)=>p.map((q,i)=>[q[0]+n*(Math.sin(i*.09*s+1)+.5*Math.sin(i*.23*s+2)),q[1]+n*(Math.cos(i*.08*s)+.5*Math.cos(i*.19*s+1))]);
const BP=[[-1.4,-2.2],[-1.1,-2.7],[-.6,-3.1],[0,-3.6],[.8,-3.9],[1.5,-3.6],[1.6,-3],[1.1,-2.3],[.6,-1.7],[.5,-1],[.9,-.2],[1,.8],[.8,1.9],[.4,3],[-.2,3.9],[-.9,3.9],[-1.1,2.8],[-.9,1.6],[-.7,.7],[-1.2,.2],[-1.5,-.8]];
const HAND=wob(cr(BP,16),.05,1.2);
/* 끝이 시작점에 매끈하게 닿도록 어긋난 만큼을 앞뒤 14점에 나눠 싣는다 (점수는 그대로 44.1) */
{const n=HAND.length,m=14,a=HAND[0],z=HAND[n-1],d=[(a[0]-z[0])/2,(a[1]-z[1])/2];for(let i=0;i<m;i++){const w=(i+1)/m,q=HAND[n-m+i],e=HAND[m-1-i];q[0]+=d[0]*w;q[1]+=d[1]*w;e[0]-=d[0]*w;e[1]-=d[1]*w}}
