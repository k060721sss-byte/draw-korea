// 한국인이면 그려봐 채점 서버. Supabase Edge Function "draw-korea-rank" (Verify JWT 끔, 따로 넣을 시크릿 없음)
// 받는 것: { pid, mode: 0|1, s: [[x,y,x,y,...], ...] }. s[0]은 본토, 나머지는 섬. 좌표는 0.1px 단위 정수
// 점수는 받지 않는다. 그림을 게임과 똑같은 코드로 다시 채점해서 그 점수만 순위에 올린다. 중복 확인용 해시를 남기고,
// 새 화면(top: 1)이 보낸 그림이 잘 그린 5장이나 못 그린 5장에 들면 순위표에 걸 윤곽을 남긴다
// 닉네임은 { pid, id, nick }: 그 그림을 그린 브라우저만 달 수 있다
// GET ?mode=0|1 은 잘 그린 5장, &worst=1을 붙이면 못 그린 5장의 점수와 그림
// 채점 기준을 바꾸면: node supabase/build.mjs → 커밋·푸시 → 아래 커밋 번호를 바꿔 다시 배포
import { box, copied, pts, resample, tally } from "https://raw.githubusercontent.com/k060721sss-byte/draw-korea/__SHA__/supabase/functions/draw-korea-rank/grade.js";

const ORIGINS = ["https://5bunman.kr", "https://www.5bunman.kr", "https://k060721sss-byte.github.io", "http://localhost:5500", "http://127.0.0.1:5500"];
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

function json(req: Request, body: unknown, status = 200) {
  const o = req.headers.get("origin") ?? "";
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "content-type", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store",
    },
  });
}
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
const isPid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(v);

/* 게임이 보내는 모양 그대로인지: 본토 3000점, 섬 40개·200점까지 */
function read(s: unknown): number[][][] | null {
  if (!Array.isArray(s) || !s.length || s.length > 41) return null;
  for (let i = 0; i < s.length; i++) {
    const a = s[i];
    if (!Array.isArray(a) || a.length % 2 || a.length < (i ? 2 : 16) || a.length > (i ? 400 : 6000)) return null;
    for (const v of a) if (!Number.isInteger(v) || Math.abs(v) > 200000) return null;
  }
  return s.map((a) => pts(a, 10));
}
/* 자리와 크기를 바꿔도 같은 그림이면 같은 해시 */
function shape(p: number[][]) {
  const b = box(p);
  return resample(p, 60).map((q: number[]) => [(q[0] - b.x) / b.d, (q[1] - b.y) / b.d].map((v) => Math.round(v * 200)).join()).join(" ");
}

/* 순위표에 걸 그림: 본토 160점, 섬은 자리와 크기만(글씨나 낙서가 걸리지 않게) */
function draw(r: { g: number[][]; ex: number[][][] }) {
  const c = (v: number) => Math.round(Math.max(-20, Math.min(20, v)) * 100);
  return { g: resample(r.g, 160).flatMap((q: number[]) => q.map(c)), i: r.ex.slice(0, 8).flatMap((e) => { const b = box(e); return [c(b.cx), c(b.cy), c(Math.min(.6, b.d / 3))]; }) };
}
/* 닉네임 다듬기. 못 쓰는 이름이면 null */
const BAD = /시발|씨발|씨팔|시팔|쉬발|씹|ㅅㅂ|ㅆㅂ|병신|븅신|ㅂㅅ|지랄|ㅈㄹ|개새|개색|새끼|좆|니애미|느금|느개비|애미|애비|창녀|강간|성폭|섹스|야동|딸딸|보지|자지|불알|한남충|김치녀|된장녀|틀딱|짱깨|쪽바리|튀기|일베|운지|자살|fuck|shit|bitch|sex|porn|nigg|cunt|dick|운영자|관리자|admin/i;
function name(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 60) return null;
  const s = v.normalize("NFC").replace(/[\p{C}\p{M}]/gu, "").replace(/\s+/g, " ").trim(), k = s.toLowerCase().replace(/[^\p{L}]/gu, "");
  if (!s || [...s].length > 10 || BAD.test(k) || (s.match(/\d/g) ?? []).length > 6 || /https?:|www|@|\.(com|net|kr|io|me|co)/i.test(s)) return null;
  return s;
}
async function rpc(name: string, body: unknown) {
  const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/rpc/${name}`, {
    method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`db ${res.status} ${await res.text()}`);
  return await res.json();
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return json(req, null, 204);
  if (req.method !== "POST" && req.method !== "GET") return json(req, { error: "post" }, 405);
  const origin = req.headers.get("origin");
  if (origin && !ORIGINS.includes(origin)) return json(req, { error: "origin" }, 403);
  try {
    if (req.method === "GET") {
      const q = new URL(req.url).searchParams;
      return json(req, await rpc("draw_korea_board", { p_mode: q.get("mode") === "1" ? 1 : 0, p_worst: q.get("worst") === "1" }));
    }
    // deno-lint-ignore no-explicit-any
    let b: any = null;
    try { const t = await req.text(); if (t.length < 120000) b = JSON.parse(t); } catch { /* 아래에서 거른다 */ }
    if (b && b.nick !== undefined) {
      if (!isPid(b.pid) || !Number.isSafeInteger(b.id)) return json(req, { error: "bad" }, 400);
      const nick = name(b.nick);
      if (!nick) return json(req, { error: "nick" }, 422);
      return await rpc("draw_korea_nick", { p_pid: b.pid, p_id: b.id, p_nick: nick }) ? json(req, { nick }) : json(req, { error: "gone" }, 404);
    }
    const s = b && isPid(b.pid) && (b.mode === 0 || b.mode === 1) ? read(b.s) : null;
    if (!s) return json(req, { error: "bad" }, 400);
    const r = tally(s[0], s.slice(1));
    if (!(r.b.iou > 0)) return json(req, { error: "bad" }, 400);
    const ip = req.headers.get("cf-connecting-ip") ?? (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim();
    const d = await rpc("draw_korea_rank", {
      p_pid: b.pid, p_mode: b.mode, p_score: Math.round(r.score * 10),
      p_ip: await sha(`${new Date().toISOString().slice(0, 10)}|${ip}|${KEY}`), p_sig: await sha(shape(s[0])),
      p_ok: s[0].length >= 20 && !copied(r.g), p_draw: b.top === 1 ? draw(r) : null,
    });
    return json(req, { n: d.n, above: d.above, score: r.score, rec: d.rec, top: d.top, hi: d.hi, lo: d.lo });
  } catch (e) {
    console.error(e);
    return json(req, { error: "server" }, 500);
  }
});
