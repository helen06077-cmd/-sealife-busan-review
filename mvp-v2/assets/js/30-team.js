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
  addEventListener("storage", e => { if (e.key === KEY && e.newValue) takeImport(); });
  addEventListener("load", () => setTimeout(takeImport, 300));
})();
