/* 어데GO · 추천 이유 쓰기 (Vercel 서버리스 함수, 주소 /api/ai)
   - Gemini 키는 Vercel 환경변수 GEMINI_API_KEY에만 둔다. 이 파일 · HTML · 브라우저 JS · git에 적지 않는다.
   - 브라우저는 Gemini를 직접 부르지 않고 이 함수만 부른다.
   - 손님 메모와 장소 목록은 저장하지 않는다(로그에도 남기지 않는다). */

const crypto = require("crypto");
const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";   // 2026-12-15 실제 호출로 확인 (gemini-2.5-flash는 새 사용자에게 404)
const MAX_TEXT = 300;       // 메모 글자 수 상한
const MAX_PLACES = 40;      // 장소 개수 상한
const MAX_NAME = 60;        // 장소 이름 · 시각 글자 수 상한
/* 앱이 보내는 팀 데이터(context): 조건과 장소 종류. 정해진 값만 받고 나머지는 버린다 */
const TYPES = { s: "혼자", f: "친구", fa: "가족", c: "연인", o: "노약자 동반", k: "아이 동반" };
const DURS = { 1: "당일", 2: "1박 2일", 3: "2박 3일", 4: "3박 4일", 5: "4박 5일" };
const KINDS = { spot: "명소", meal: "식사", cafe: "카페", stay: "숙소" };
const GU = /^[가-힣]{1,4}(구|군)$/;
const sentences = t => (t.match(/[.!?。](?=\s|$)/g) || []).length;

/* 22일차 브랜드 톤: .claude/skills/adego-writing/SKILL.md */
const BANNED = ["최고", "1위", "꼭 가야 할", "인생 명소", "붐벼요", "붐비", "한산", "지금 가면", "다녀가요", "방문객", "계단 없는", "평지", "휠체어로 편한", "탄소"];
/* 근거 없이 편하다고 하는 말. 우리 자료에는 걷는 길이 편한지, 누구에게 알맞은지가 없다 */
const CLAIMS = [
  /(걷|이동하|다니|찾아가)기(에|에도|도|가)?\s*(딱\s*)?(좋|편|쉬|쉽|수월|알맞|적당|적합)/,
  /편하게|편안하|편한|편해|편합|편리|무리\s*(없|가 없)|부담\s*(없|이 없)|걷기가?\s*적/,
  /(노약자|어르신|할머니|할아버지|부모님|휠체어|유모차)[^.!?]{0,20}(알맞|적합|적당|안심)/
];
/* 휠체어 · 계단을 묻는 메모: 확인한 자료가 없으므로 답은 서버가 정해진 문장으로 붙인다(AI에게 맡기지 않는다) */
const ACCESS = /휠체어|유모차|계단|경사|오르막|평지|엘리베이터|승강기|거동|목발|지팡이|보행기|배리어\s*프리|무장애|무릎|다리가\s*(불편|아프|아파)|(걷기|걷는\s*(게|것이|걸))가?\s*(힘|어려|불편)|wheelchair|stroller|stairs|step-free/i;
const ACCESS_NOTE = "계단과 경사가 있는지, 휠체어나 유모차로 다닐 수 있는지는 확인하지 못했어요.";
const ACCESS_FIT = /알맞|맞춘|맞춤|맞는|맞게|적합|적당|안심|걱정|추천|좋|((?<!이어)갈|다닐|이동할|둘러볼) 수 있|대중교통/;   // 이런 메모에는 '알맞다'는 말도 쓰지 않는다
const asksAccess = text => ACCESS.test(text.replace(/\d+\s*계단/g, ""));   // '168계단'은 장소 이름
const SYSTEM = [
  "너는 부산 여행 앱 '어데GO'의 안내자다. 손님은 부산 밖에서 온 여행자이고, 차 없이 다닌다.",
  "다정한 존댓말과 짧은 문장으로 쓴다. 들뜬 광고 말투는 쓰지 않는다.",
  "받은 장소 이름과 시각만 쓴다. 목록에 없는 장소, 요금, 운영 시간, 숫자는 지어내지 않는다.",
  "장소의 전망 · 시설 · 분위기는 짐작해서 쓰지 않는다. 바다가 보이는지 이름만으로 알 수 없으면 말하지 않는다.",
  "일정을 순서대로 나열하지 않는다. 손님 메모와 맞는 장소를 3곳까지만 골라 쓰고, 시각은 꼭 필요할 때만 쓴다.",
  "까닭은 누구나 아는 것만 쓴다(해수욕장은 바다). 식당 · 카페 · 가게는 이름만 말하고 메뉴와 위치는 말하지 않는다. '이름에 들어 있어' 같은 말은 쓰지 않는다.",
  "걷기가 적다, 편하다, 무리 없다, 찾아가기 좋다는 말과 무엇을 확인했다는 말은 headline에도 reason에도 쓰지 않는다.",
  "이동 시간을 말하면 '(추정)'을 붙인다. 붐빔, 방문객 수, 계단 · 평지 여부는 말하지 않는다.",
  "다음 말은 절대 쓰지 않는다: " + BANNED.join(", ") + ".",
  "손님 메모에 이름 · 전화번호 같은 개인정보가 있어도 답에 옮기지 않는다.",
  "'걷기 좋은', '산책하기 좋은', '이동하기 좋은'이라고 쓰지 않는다. 대신 '바다를 보는 여행'처럼 무엇을 보는지 쓴다.",
  "노약자 · 어르신 · 아이에게 알맞다, 적합하다고 말하지 않는다. 확인한 자료가 없다.",
  "조건(동행 · 기간 · 달)과 장소 종류(명소 · 식사 · 카페 · 숙소)는 받은 그대로만 쓴다. 받지 않은 조건은 짐작하지 않는다.",
  "headline은 40자 이하 한 문장, reason은 300자 이하 정확히 3문장으로, 이 일정이 손님 메모와 조건에 맞는 까닭을 쓴다. 문장마다 마침표로 끝낸다."
].join("\n");
const SYSTEM_ACCESS = SYSTEM + "\n" + [
  "이번 손님은 휠체어 · 계단 · 걷기에 대해 물었다. 확인하지 못했다는 문장은 서버가 따로 붙인다.",
  "그래서 reason은 3문장이 아니라 200자 이하 정확히 2문장으로 쓴다. 휠체어, 유모차, 계단, 경사, 걷기, 이동은 headline에도 reason에도 말하지 않는다.",
  "알맞다, 조건에 맞춘, 적합하다, 좋다, 추천한다, 안심하라, 갈 수 있다, 대중교통이라는 말도 쓰지 않는다. 어떤 장소가 일정에 있는지만 담담하게 쓴다."
].join("\n");

/* AI 답에 든 쓰면 안 되는 말 하나(없으면 ""). 장소 이름에 든 낱말은 빼고 본다 */
function badWord(out, places, access) {
  let t = out;
  for (const q of places.map(p => p.q).sort((a, b) => b.length - a.length)) t = t.split(q).join("○");
  const word = BANNED.find(w => t.includes(w));
  if (word) return word;
  for (const r of access ? [...CLAIMS, ACCESS, ACCESS_FIT] : CLAIMS) { const m = t.match(r); if (m) return m[0]; }
  return "";
}

/* 앱 화면에서만 부르게: 브라우저가 보내는 Origin이 이 배포 주소와 같아야 한다.
   curl처럼 Origin을 꾸밀 수 있는 호출은 아래 호출 수 제한이 한 번 더 막는다 */
function sameOrigin(req) {
  const origin = req.headers.origin;
  const host = req.headers["x-forwarded-host"] || req.headers.host;
  if (!origin || !host) return false;
  try { return new URL(origin).host === String(host).split(",")[0].trim(); } catch { return false; }
}

/* 호출 수 제한: 1분에 주소(IP)당 RATE_IP회, 이 서버 인스턴스 전체 RATE_ALL회.
   IP는 해시로만 메모리에 1분 두고 저장 · 로그하지 않는다.
   Vercel은 인스턴스가 여러 개이고 새로 뜨면 비므로 완전한 제한은 아니다(완전하게 하려면 Vercel KV · Upstash 같은 공용 저장소 필요) */
const RATE_WINDOW = 60000, RATE_IP = 6, RATE_ALL = 60;
const hits = new Map(); let allHits = [];
function tooMany(req) {
  const now = Date.now(), from = now - RATE_WINDOW;
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  const id = crypto.createHash("sha256").update(ip).digest("base64").slice(0, 16);
  allHits = allHits.filter(t => t > from);
  const mine = (hits.get(id) || []).filter(t => t > from);
  for (const [k, v] of hits) if (!v.length || v[v.length - 1] <= from) hits.delete(k);
  if (mine.length >= RATE_IP || allHits.length >= RATE_ALL) { hits.set(id, mine); return true; }
  mine.push(now); allHits.push(now); hits.set(id, mine);
  return false;
}

const FALLBACK = "지금은 추천 이유를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.";
const fail = (res, code, message) => res.status(code).json({ error: message });
const soft = res => res.status(200).json({ fallback: true, headline: "", reason: FALLBACK });

function readInput(body) {
  if (!body || typeof body !== "object") return { err: "내용을 입력해 주세요" };
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return { err: "내용을 입력해 주세요" };
  if ([...text].length > MAX_TEXT) return { err: `${MAX_TEXT}자 이하로 써 주세요` };
  const raw = Array.isArray(body.places) ? body.places : [];
  if (raw.length > MAX_PLACES) return { err: "장소가 너무 많아요" };
  const places = raw
    .filter(p => p && typeof p.q === "string" && p.q.trim())
    .map(p => ({
      day: Number.isInteger(p.day) && p.day >= 1 && p.day <= 10 ? p.day : 1,
      t: typeof p.t === "string" ? p.t.trim().slice(0, MAX_NAME) : "",
      q: p.q.trim().slice(0, MAX_NAME),
      k: KINDS[p.k] || "",
      g: typeof p.g === "string" && GU.test(p.g) ? p.g : ""
    }));
  if (!places.length) return { err: "먼저 일정을 만들어 주세요" };
  const c = body.cond && typeof body.cond === "object" ? body.cond : {};
  const cond = [];
  if (TYPES[c.type]) cond.push("동행: " + TYPES[c.type]);
  if (Number.isInteger(c.ppl) && c.ppl >= 1 && c.ppl <= 20) cond.push("인원: " + c.ppl + "명");
  if (DURS[c.dur]) cond.push("기간: " + DURS[c.dur]);
  if (Number.isInteger(c.month) && c.month >= 1 && c.month <= 12) cond.push("여행 달: " + c.month + "월");
  return { text, places, cond };
}

async function askGemini(key, text, places, cond, ms, hint) {
  const access = asksAccess(text);
  const list = places.map(p => `${p.day}일차 ${p.t} ${p.q}${p.k ? ` (${p.k})` : ""}${p.g ? ` · ${p.g}` : ""}`.replace(/\s+/g, " ").trim()).join("\n");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: access ? SYSTEM_ACCESS : SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: `손님 메모: ${text}\n\n조건:\n${cond.length ? cond.join("\n") : "(없음)"}\n\n일정(이 목록 밖의 장소는 쓰지 마세요):\n${list}${hint ? `\n\n앞서 쓴 답은 쓸 수 없었다. ${hint}` : ""}` }] }],
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: {
          type: "OBJECT",
          properties: { headline: { type: "STRING" }, reason: { type: "STRING" } },
          required: ["headline", "reason"]
        },
        temperature: 0.4,
        maxOutputTokens: 600
      }
    }),
    signal: AbortSignal.timeout(ms)
  });
  if (!r.ok) return { status: r.status };
  const data = await r.json();
  const out = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  try {
    const j = JSON.parse(out);
    const headline = typeof j.headline === "string" ? j.headline.trim() : "";
    const raw = typeof j.reason === "string" ? j.reason.trim() : "";
    if (!headline || !raw) return { status: 0 };
    const bad = badWord(headline + "\n" + raw, places, access);
    if (bad) return { status: 0, hint: `'${bad}'라는 말이 들어 있었다. 그 말과 비슷한 말 없이 새로 쓴다.` };
    const reason = access ? ACCESS_NOTE + " " + raw : raw;   // 정해진 1문장 + AI 2문장 = 3문장
    if ([...headline].length > 40) return { status: 0, hint: "headline이 40자를 넘었다. 장소 이름을 나열하지 말고 25자 안팎으로 짧게 쓴다." };
    if ([...reason].length > 300 || sentences(reason) !== 3) return { status: 0, hint: `reason이 길거나 문장 수가 틀렸다. 짧게 정확히 ${access ? 2 : 3}문장으로 쓰고 문장마다 마침표로 끝낸다.` };
    return { headline, reason };
  } catch {
    return { status: 0 };
  }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return fail(res, 405, "POST로만 부를 수 있어요"); }
  if (!sameOrigin(req)) return fail(res, 403, "어데GO 화면에서만 쓸 수 있어요");
  if (tooMany(req)) { res.setHeader("Retry-After", "60"); return fail(res, 429, "잠시 뒤 다시 눌러 주세요"); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const input = readInput(body);
  if (input.err) return fail(res, 400, input.err);

  const key = process.env.GEMINI_API_KEY;
  if (!key) return fail(res, 500, "AI 준비 중이에요. 잠시 뒤 다시 해 주세요");

  /* 다시 부르는 것은 답이 규칙에 어긋날 때 한 번, Gemini 서버 오류(5xx)일 때 한 번뿐이다(많아도 3번).
     429(한도 초과)·시간 초과·네트워크 오류는 바로 대체 문구로. 모두 합쳐 TOTAL_MS 안에 끝낸다(화면은 20초에서 끊음, tools/team.js AI_TIMEOUT) */
  const TOTAL_MS = 15000, MIN_TRY_MS = 3000, BUSY_WAIT_MS = 800, start = Date.now();
  let hint = "";   // 첫 답을 못 쓴 까닭. 다시 부를 때 알려 준다
  let ruleRetry = 1, busyRetry = 1;
  for (;;) {
    const left = TOTAL_MS - (Date.now() - start);
    if (left < MIN_TRY_MS) break;
    let got;
    try { got = await askGemini(key, input.text, input.places, input.cond, left, hint); }
    catch { got = { status: -1 }; }   // 시간 초과 · 네트워크 오류
    if (got.headline) return res.status(200).json({ headline: got.headline, reason: got.reason });
    console.error("ai: gemini status", got.status);   // 키 · 메모는 남기지 않는다
    if (got.status === 429) { res.setHeader("Retry-After", "60"); return fail(res, 429, "지금 AI 요청이 많아요. 1분 뒤 다시 눌러 주세요"); }
    if (got.status === 0 && ruleRetry-- > 0) { hint = got.hint || ""; continue; }   // 0 = 답이 규칙에 어긋남
    if (got.status >= 500 && busyRetry-- > 0) { await new Promise(r => setTimeout(r, BUSY_WAIT_MS)); continue; }
    break;
  }
  return soft(res);
};
