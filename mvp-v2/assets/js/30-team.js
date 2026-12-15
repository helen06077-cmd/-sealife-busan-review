/* 팀 MVP v2: 앱 v105와 혜빈 기록장(board/)을 잇는다. 자료는 이 브라우저의 localStorage로만 주고받는다(spec/spec-v2.md 4절) */
(() => {
  const KEY = "busanTripImport";
  /* 새 창이 막히면 이 창에서 연다 */
  const openBoard = hash => { const u = "board/index.html" + (hash || ""), w = window.open(u, "adegoBoard"); if (w) w.focus(); else location.href = u; };
  document.getElementById("triplog-btn").addEventListener("click", () => openBoard());

  document.addEventListener("click", e => {
    if (e.target.closest('[data-team="log"]') && window.ADG_TRIP.remember(false) !== "none") openBoard("#trips");
  });

  /* 기록장의 '이 길로 일정 가져오기': {code,t}를 한 번만 읽고 지운 뒤 결과 화면을 보인다 */
  function takeImport() {
    let v = null;
    try { v = JSON.parse(localStorage.getItem(KEY) || "null"); if (v) localStorage.removeItem(KEY); } catch { return; }
    const rec = v && typeof v.code === "string" && window.ADG_TRIP.dec(v.code);
    if (!rec || !window.ADG_TRIP.apply(rec)) return;
    if (!document.getElementById("intro").hidden) document.getElementById("intro-start").click();
    document.querySelector('#a-tabs [data-t="route"]').click();
    window.ADG_STEP(4);
  }
  /* 추천 이유 쓰기: 서버(/api/ai)만 부른다. Gemini 키는 브라우저에 없다.
     보내는 것은 메모(300자 이하)와 일정의 장소 이름 · 시각뿐이고, 위치는 보내지 않는다(AGENTS.md) */
  const AI_MAX = 300, AI_WAIT = 3000, AI_TIMEOUT = 20000;   // 서버는 15초 안에 끝냄(api/ai.js TOTAL_MS)
  const aiSignal = () => (window.AbortSignal && AbortSignal.timeout ? AbortSignal.timeout(AI_TIMEOUT) : undefined);
  const AI_SORRY = "지금은 추천 이유를 만들지 못했어요. 잠시 뒤 다시 눌러 주세요.";
  const css = document.createElement("style");
  css.textContent = ".a-ai{margin:12px 10px 0;padding:12px;border:2px solid #d9c3a8;border-radius:14px;background:#fffaf2;color:#6b4a35}"
    + ".a-ai-l{display:block;font:700 14px var(--body)}.a-ai textarea{box-sizing:border-box;width:100%;margin-top:8px;padding:10px;border:1px solid #d9c3a8;border-radius:10px;font:14px var(--body);color:#5A4232;background:#fff;resize:vertical}"
    + ".a-ai-n{display:block;margin-top:4px;font-size:12px}.a-ai .a-res-more{width:100%;margin:8px 0 0}.a-ai .a-res-more:disabled{opacity:.55;cursor:wait}"
    + ".a-ai-out:empty{display:none}.a-ai-out{margin-top:10px;font:14px/1.55 var(--body);color:#5A4232}.a-ai-out b{display:block;margin-bottom:4px}"
    + ".a-ai-save:empty{display:none}.a-ai-save p{margin:6px 0 0;font-size:13px}";
  document.head.appendChild(css);
  /* 팀 데이터(context): 지금 일정의 조건(동행 · 인원 · 기간 · 달)과 날짜별 장소 이름 · 시각 · 종류 · 구 */
  const recNow = () => (window.ADG_TRIP && window.ADG_TRIP.now ? window.ADG_TRIP.now() : null);
  const aiPlaces = r => r ? r.d.flatMap((day, n) => day.i.map(x => ({ day: n + 1, t: x[0], k: x[1], q: x[2], g: day.g }))).slice(0, 40) : [];
  const aiCond = r => { const s = (r && r.s) || {}; return { type: s.type, ppl: s.ppl, dur: s.dur, month: s.month }; };
  const aiShow = (out, head, text) => { out.textContent = ""; if (head) { const b = document.createElement("b"); b.textContent = head; out.appendChild(b); } out.appendChild(document.createTextNode(text)); };
  document.addEventListener("click", async e => {
    const btn = e.target.closest('[data-team="ai"]'); if (!btn || btn.disabled) return;
    const box = btn.closest('[data-team="ai-box"]'), ta = box.querySelector("textarea"), out = box.querySelector(".a-ai-out");
    const sv = aiSaveBox(box); sv.textContent = ""; LAST = null;
    const text = ta.value.trim();
    if (!text) { aiShow(out, "", "어떤 여행인지 한 줄 써 주세요."); ta.focus(); return; }
    if ([...text].length > AI_MAX) { aiShow(out, "", `${AI_MAX}자 이하로 써 주세요.`); ta.focus(); return; }
    btn.disabled = true; const label = btn.textContent; btn.textContent = "쓰는 중이에요…"; aiShow(out, "", "");
    try {
      const rec = recNow();
      const r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text, cond: aiCond(rec), places: aiPlaces(rec) }), signal: aiSignal() });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.headline && j.reason) { aiShow(out, j.headline, j.reason); LAST = { title: j.headline, body: j.reason, rec }; aiSaveBtn(sv); }
      else if (r.status === 400 && j.error) aiShow(out, "", j.error + ".");
      else if (r.status === 429) aiShow(out, "", "지금 AI 요청이 많아요. 1분 뒤 다시 눌러 주세요.");
      else if (r.status >= 500) aiShow(out, "", "AI가 잠시 쉬고 있어요. 잠시 뒤 다시 눌러 주세요.");
      else { if (!r.ok) console.error(j.error || r.status); aiShow(out, "", AI_SORRY); }
    } catch (err) { console.error(err); aiShow(out, "", AI_SORRY); }
    btn.textContent = label;
    setTimeout(() => { btn.disabled = false; }, AI_WAIT);   // 3초 쉬기: 무료 한도(429) 막기
  });

  /* 이 추천 저장: AI 제목 · 추천 사유 3문장 · 일정 코드(조건 · 장소)를 trip_posts에 1건 (assets/db.js · config.js).
     손님 메모 원문은 저장하지 않는다. 저장되면 기록장 '모두의 기록' 최신 20건에 바로 보인다 */
  let LAST = null;
  const aiSaveBox = box => box.querySelector(".a-ai-save") || box.appendChild(Object.assign(document.createElement("div"), { className: "a-ai-save" }));
  function aiSaveBtn(sv) {
    if (!(window.ADG_DBX && window.ADG_DBX.on())) return;   // config.js가 비어 있으면 버튼을 보이지 않는다
    sv.textContent = "";
    const b = Object.assign(document.createElement("button"), { type: "button", className: "a-res-more", textContent: "💾 이 추천 저장 (여행 기록장 '모두의 기록'에 공개돼요)" });
    b.dataset.team = "ai-save"; sv.appendChild(b);
  }
  const aiNote = (sv, text, link) => {
    sv.querySelectorAll("p").forEach(x => x.remove());
    const p = document.createElement("p"); p.textContent = text;
    if (link) { const a = Object.assign(document.createElement("a"), { href: "board/index.html", textContent: " 기록장에서 보기" }); a.addEventListener("click", ev => { ev.preventDefault(); openBoard(); }); p.appendChild(a); }
    sv.appendChild(p);
  };
  document.addEventListener("click", async e => {
    const btn = e.target.closest('[data-team="ai-save"]'); if (!btn || btn.disabled) return;
    const sv = btn.closest(".a-ai-save");
    if (!LAST || !LAST.title || !LAST.body) { aiNote(sv, "먼저 '추천 이유 보기'를 눌러 주세요."); return; }
    if ([...LAST.title].length > 60 || [...LAST.body].length > 300) { aiNote(sv, "추천 글이 너무 길어 저장하지 못했어요. 다시 한 번 눌러 주세요."); return; }
    btn.disabled = true; aiNote(sv, "저장하는 중이에요…");
    let code = null; try { code = LAST.rec && window.ADG_TRIP.enc ? window.ADG_TRIP.enc(LAST.rec) : null; } catch (err) { console.error(err); }
    const ok = await window.ADG_DBX.save({ title: LAST.title, body: LAST.body, trip_code: code }, { quiet: true });
    if (ok) { btn.remove(); aiNote(sv, "저장했어요!", true); LAST = null; }
    else { btn.disabled = false; aiNote(sv, "저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요."); }
  });

  addEventListener("storage", e => { if (e.key === KEY && e.newValue) takeImport(); });
  addEventListener("load", () => setTimeout(takeImport, 300));
})();
