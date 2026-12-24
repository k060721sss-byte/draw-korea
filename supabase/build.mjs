// index.html의 채점 코드를 채점 서버용 파일로 옮긴다. 채점 기준을 바꿨으면 `node supabase/build.mjs` 후 함수를 다시 배포한다.
import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url), html = readFileSync(new URL('../index.html', here), 'utf8');
const geo = JSON.parse(html.match(/^const GEO=(\{.*\});?$/m)[1]);
const ptsLine = html.match(/^const pts=.*$/m)[0];
const parts = [...html.matchAll(/\/\*<서버 공용.*?>\*\/\n([\s\S]*?)\/\*<\/서버 공용>\*\//g)].map(m => m[1]);
if (parts.length !== 2) throw new Error('서버 공용 표시를 찾지 못했습니다');
writeFileSync(new URL('functions/draw-korea-rank/grade.js', here),
  `// 자동 생성: supabase/build.mjs. 직접 고치지 말고 index.html을 고친다.\n${ptsLine}\nconst REFS=pts(${JSON.stringify(geo.score)},100),REF=pts(${JSON.stringify(geo.show)},100);\n${parts.join('')}/* 정답 해안선을 그대로 옮겨 적은 좌표인가. 손으로는 아무리 잘 그려도 이만큼 붙지 않는다 */
const SHOW=resample(REF,900),SCORE=resample(REFS,900);
const copied=g=>{const n=resample(g,200);return Math.min(near(n,SHOW),near(n,SCORE))<.03};
export{pts,tally,copied,resample,box};\n`);
