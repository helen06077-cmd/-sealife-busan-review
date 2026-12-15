/* 어데GO 여행 기록장 · 글 초안 도우미 (Vercel 서버리스 함수, 주소 /api/ai)
   - Vercel Root Directory를 hyebeen/mvp-v2로 두면 이 파일이 /api/ai가 된다.
   - Gemini 키는 환경변수 GEMINI_API_KEY에서만 읽는다. 이 파일 · HTML · 브라우저 JS · git에 적지 않는다.
   - 브라우저는 Gemini를 직접 부르지 않고 이 함수만 부른다.
   - 손님 메모와 장소 목록은 저장하지 않는다(로그에도 남기지 않는다).
   - 기준: 황혜빈/spec/data-security-spec.md 2절 · .claude/skills/adego-writing/SKILL.md(22일차 브랜드 톤) */

const MODEL = process.env.GEMINI_MODEL || "gemini-2.5-flash";   // 쓸 모델 [확인 필요]
const MAX_TEXT = 300;       // 메모 글자 수 상한
const MAX_PLACES = 40;      // 장소 개수 상한
const MAX_NAME = 60;        // 장소 이름 · 구 이름 글자 수 상한
const MAX_HEAD = 40;        // headline(제목 후보) 글자 수 상한
const MAX_REASON = 300;     // reason(소개 초안) 글자 수 상한

/* 22일차 브랜드 톤: 다정한 존댓말 · 광고 말투 금지 · 근거 없는 최상급 · 붐빔 말 금지 */
const BANNED = ["최고", "1위", "꼭 가야 할", "인생 명소", "붐벼요", "붐비", "한산", "지금 가면", "방문객", "계단 없는", "평지", "휠체어로 편한"];
const SYSTEM = [
  "너는 부산 여행 앱 '어데GO'의 여행 기록장 글쓰기 도우미다. 손님은 부산 밖에서 온 여행자이고, 자기가 다녀온 길을 기록장에 올리려 한다.",
  "다정한 존댓말과 짧은 문장으로 쓴다. 들뜬 광고 말투와 느낌표 남발은 쓰지 않는다.",
  "받은 구 · 장소 이름과 손님 메모만 쓴다. 목록에 없는 장소, 요금, 운영 시간, 숫자는 지어내지 않는다.",
  "붐빔, 방문객 수, 계단 · 평지 여부는 말하지 않는다. 다음 말은 절대 쓰지 않는다: " + BANNED.join(", ") + ".",
  "손님 메모에 이름 · 전화번호 같은 개인정보가 있어도 답에 옮기지 않는다. 캐릭터 대사는 넣지 않는다.",
  `headline은 기록장 글 제목 후보로 ${MAX_HEAD}자 이하 한 문장, reason은 손님이 이 길을 다녀온 이야기를 소개하는 ${MAX_REASON}자 이하 3~4문장으로 쓴다.`
].join("\n");

/* 서버 호출 횟수 제한 (화면 3초 쿨다운은 curl로 우회되므로 서버에서도 막는다)
   - 메모리에만 두고 저장 · 로그하지 않는다. 함수 인스턴스마다 따로 세므로 완전한 전체 제한은 아니다.
     → Google AI Studio의 할당량 · 지출 한도를 함께 건다 [확인 필요] */
const WINDOW_MS = 60 * 1000;
const PER_IP = 5;           // 한 접속(IP) 1분 5회
const PER_ALL = 30;         // 이 인스턴스 전체 1분 30회
const hits = new Map();     // ip → 최근 호출 시각들
let allHits = [];
function overLimit(ip) {
  const now = Date.now(), since = now - WINDOW_MS;
  allHits = allHits.filter(t => t > since);
  const mine = (hits.get(ip) || []).filter(t => t > since);
  if (mine.length >= PER_IP || allHits.length >= PER_ALL) { hits.set(ip, mine); return true; }
  mine.push(now); allHits.push(now); hits.set(ip, mine);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some(t => t > since)) hits.delete(k);
  return false;
}
const clientIp = req => String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || (req.socket && req.socket.remoteAddress) || "unknown";

const FALLBACK ="지금은 초안을 만들지 못했어요. 잠시 뒤 다시 눌러 주세요. 직접 쓰셔도 그대로 올릴 수 있어요.";
const fail = (res, code, message) => res.status(code).json({ error: message });
const soft = res => res.status(200).json({ fallback: true, headline: "", reason: FALLBACK });
const len = s => [...s].length;

/* 입력 검증: 빈 값 차단 · 300자 제한 · 장소 목록 정리 */
function readInput(body) {
  if (!body || typeof body !== "object") return { err: "내용을 입력해 주세요" };
  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (!text) return { err: "내용을 입력해 주세요" };
  if (len(text) > MAX_TEXT) return { err: `${MAX_TEXT}자 이하로 써 주세요` };
  const raw = Array.isArray(body.places) ? body.places : [];
  if (raw.length > MAX_PLACES) return { err: "장소가 너무 많아요" };
  const places = raw
    .filter(p => p && typeof p.q === "string" && p.q.trim())
    .map(p => ({
      day: Number.isInteger(p.day) && p.day >= 1 && p.day <= 10 ? p.day : 1,
      g: typeof p.g === "string" ? p.g.trim().slice(0, MAX_NAME) : "",
      q: p.q.trim().slice(0, MAX_NAME)
    }));
  if (!places.length) return { err: "먼저 여행 길을 붙여 주세요" };
  return { text, places };
}

async function askGemini(key, text, places) {
  const list = places.map(p => `${p.day}일차 ${p.g} ${p.q}`.replace(/\s+/g, " ").trim()).join("\n");
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-goog-api-key": key },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{ role: "user", parts: [{ text: `손님 메모: ${text}\n\n다녀온 길(이 목록 밖의 장소는 쓰지 마세요):\n${list}` }] }],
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
    signal: AbortSignal.timeout(15000)
  });
  if (!r.ok) return { status: r.status };
  const data = await r.json();
  const out = data?.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "";
  try {
    const j = JSON.parse(out);
    const headline = typeof j.headline === "string" ? j.headline.trim() : "";
    const reason = typeof j.reason === "string" ? j.reason.trim() : "";
    if (!headline || !reason || len(headline) > MAX_HEAD || len(reason) > MAX_REASON) return { status: 0 };
    if (BANNED.some(w => headline.includes(w) || reason.includes(w))) return { status: 0 };
    return { headline, reason };
  } catch {
    return { status: 0 };
  }
}

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return fail(res, 405, "POST로만 부를 수 있어요"); }

  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const input = readInput(body);
  if (input.err) return fail(res, 400, input.err);
  if (overLimit(clientIp(req))) { res.setHeader("Retry-After", "60"); return fail(res, 429, "잠시 뒤 다시 눌러 주세요"); }

  const key = process.env.GEMINI_API_KEY;
  if (!key) return soft(res);            // 키가 없으면 대체 문구 (키 이름 · 값은 알리지 않음)

  /* 다시 부르는 것은 답이 규칙에 어긋났을 때 한 번만. 429(한도 초과) · 다른 오류는 바로 대체 문구 */
  for (let n = 0; n < 2; n++) {
    let got;
    try { got = await askGemini(key, input.text, input.places); }
    catch { got = { status: 0 }; }
    if (got.headline) return res.status(200).json({ headline: got.headline, reason: got.reason });
    console.error("ai: gemini status", got.status);   // 키 · 메모는 남기지 않는다
    if (got.status >= 400) break;
  }
  return soft(res);
};
