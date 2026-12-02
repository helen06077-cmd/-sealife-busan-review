// 어데GO 프로토타입 v0 — 저장하지 않음(새로 고치면 화면 1)
// 데이터: ./assets/sample.json (spec/data-flow.md ② 테이블 3개 모양)
// 장소 · 붐빔 기준 · 안내 문장은 모두 sample.json에서 읽는다. 이 파일에는 결과 값을 적지 않는다.

const DATA_URL = "./assets/sample.json";

let DATA = null;   // sample.json 전체
let RULES = null;  // DATA.rules
let PLACES = [];   // DATA.places

const state = {
  month: null,
  plan: [],          // 지금 일정 3곳(장소 객체)
  swapIndex: null,
  changedIndex: null,
  choice: null,      // 표 2 choices 한 줄 모양 (화면에서만, 저장 안 함)
  record: null,      // 표 3 plans 한 줄 모양 (화면에서만, 저장 안 함)
};
let choiceSeq = 0;

const $ = (id) => document.getElementById(id);
const fmt = (n) => Number(n).toLocaleString("ko-KR");
const fill = (tpl, vars) => String(tpl).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* ── 판단 ─────────────────────────────────────────── */

// 이 곳의 2025년 평균과 붐빔 · 한산 경계. sample.json의 condition을 먼저 쓰고, 없으면 계산한다.
function cond(place) {
  if (place._cond) return place._cond;
  const vals = place.monthly.filter((x) => x != null);
  const avg = place.condition?.avg_2025 ?? (vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null);
  const c = {
    avg,
    busy_from: place.condition?.busy_from ?? (avg == null ? null : Math.ceil(avg * RULES.busy_at)),
    calm_to:   place.condition?.calm_to   ?? (avg == null ? null : Math.floor(avg * RULES.calm_at)),
  };
  place._cond = c;
  return c;
}

// 그 달 값. 빈칸이면 ±nearest_month_range 안에서 가장 가까운 달 값을 대신 쓴다(순서 정하기용).
function monthValue(place, month) {
  const v = place.monthly[month - 1];
  if (v != null) return { value: v, near: null };
  const range = RULES.nearest_month_range ?? 2;
  for (let d = 1; d <= range; d++) {
    for (const m of [month - d, month + d]) {
      const mm = ((m - 1 + 12) % 12) + 1;
      const nv = place.monthly[mm - 1];
      if (nv != null) return { value: nv, near: mm };
    }
  }
  return { value: null, near: null };
}

// 결과 한 칸: 붐빔 단계 · 정렬용 배수 · 근거 문장
function judge(place, month) {
  const c = cond(place);
  const mv = monthValue(place, month);
  const ratio = mv.value == null || !c.avg ? null : mv.value / c.avg;
  let key;
  if (mv.near != null || mv.value == null) key = "none";
  else if (mv.value >= c.busy_from) key = "busy";
  else if (mv.value <= c.calm_to) key = "calm";
  else key = "mid";

  const lv = RULES.levels[key];
  const pct = ratio == null ? 0 : Math.round(Math.abs(ratio - 1) * 100);
  const diff = ratio == null ? "" : ratio >= 1 ? `+${pct}%` : `−${pct}%`;
  const guide = mv.value == null
    ? `${month}월과 가까운 달 자료가 모두 없어요. 순서는 맨 뒤로 두었어요.`
    : fill(lv.guide, { month, avg: fmt(Math.round(c.avg)), pct, diff, near: mv.near, nearCount: fmt(mv.value) });
  const basis = fill(RULES.basis_line, {
    busy_from: fmt(c.busy_from), calm_to: fmt(c.calm_to), busy_at: RULES.busy_at, calm_at: RULES.calm_at,
  });
  return {
    key, label: lv.label, ratio, guide, basis,
    count: place.monthly[month - 1],  // 화면에 보이는 숫자는 그 달 실제 칸(빈칸이면 '자료 없음')
  };
}

// 배수가 낮은 순서, 비교할 값이 없으면 맨 뒤. 가까운 달로 대신한 곳은 그 달 값이 있는 곳 뒤.
function byCalm(month) {
  return (a, b) => {
    const ja = judge(a, month), jb = judge(b, month);
    const ra = ja.ratio == null ? Infinity : ja.ratio + (ja.key === "none" ? 1000 : 0);
    const rb = jb.ratio == null ? Infinity : jb.ratio + (jb.key === "none" ? 1000 : 0);
    return ra - rb;
  };
}

// 고른 조건에 맞는 장소. 모자라면 가장 가까운 곳으로 채우고 안내 문구를 돌려준다.
function pool(month) {
  const theme = RULES.theme;
  const inTheme = PLACES.filter((p) => !theme || p.theme === theme);
  const notes = [];
  let list = inTheme;
  if (inTheme.length < RULES.pick) {
    const others = PLACES.filter((p) => !inTheme.includes(p)).sort(byCalm(month));
    list = inTheme.concat(others);
    notes.push(fill(RULES.messages.short_pool, { theme, n: inTheme.length }));
  }
  if (list.length && list.every((p) => p.monthly[month - 1] == null)) {
    notes.push(fill(RULES.messages.no_month_data, { month }));
  }
  return { list, notes };
}

/* ── 화면 1 ───────────────────────────────────────── */

function renderMonths() {
  const box = $("months");
  box.innerHTML = "";
  for (let i = 1; i <= 12; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "month";
    b.textContent = `${i}월`;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(state.month === i));
    b.addEventListener("click", () => pickMonth(i));
    box.appendChild(b);
  }
}

function pickMonth(m) {
  state.month = m;
  [...$("months").children].forEach((b, i) => b.setAttribute("aria-checked", String(i + 1 === m)));
  $("btn-show").disabled = false;
}

function showScreen(name) {
  $("screen-pick").hidden = name !== "pick";
  $("screen-plan").hidden = name !== "plan";
  window.scrollTo(0, 0);
}

/* ── 화면 2 ───────────────────────────────────────── */

function buildPlan() {
  const { list, notes } = pool(state.month);
  state.plan = [...list].sort(byCalm(state.month)).slice(0, RULES.pick);
  state.notes = notes;
  state.changedIndex = null;

  // 표 2 · 표 3 모양으로 화면 안에서만 기록 (저장하지 않음)
  choiceSeq += 1;
  const cid = `c-${String(choiceSeq).padStart(4, "0")}`;
  state.choice = { choice_id: cid, month: state.month, theme: RULES.theme, with: null };
  state.record = {
    plan_id: `p-${String(choiceSeq).padStart(4, "0")}`, choice_id: cid,
    first_ids: state.plan.map((p) => p.id), detail_ids: [],
    final_ids: state.plan.map((p) => p.id), swaps: 0,
  };
}

function crowdHTML(place, j, m) {
  const count = j.count == null ? "자료 없음" : `${fmt(j.count)}건`;
  return `
    <span class="card-crowd">
      <span class="badge ${j.key}">${esc(j.label)}</span>
      <span class="count">${m}월 ${count}</span>
      <span class="est">추정 · T map 검색건수</span>
    </span>`;
}

function renderPlan() {
  const m = state.month;
  $("cond-text").textContent = `${m}월 · ${RULES.theme}`;
  $("plan-lead").textContent = fill(RULES.messages.lead, { month: m });

  const notice = $("plan-notice");
  notice.innerHTML = (state.notes || []).map((t) => `<p>${esc(t)}</p>`).join("");
  notice.hidden = !(state.notes && state.notes.length);

  const ol = $("cards");
  ol.innerHTML = "";
  state.plan.forEach((p, i) => {
    const j = judge(p, m);
    const li = document.createElement("li");
    li.className = "card" + (i === state.changedIndex ? " changed" : "");
    li.innerHTML = `
      <span class="card-no" aria-hidden="true">${i + 1}</span>
      <span class="card-name">${esc(p.name)}</span>
      <span class="card-gu">${esc(p.gu)}</span>
      ${crowdHTML(p, j, m)}
      <div class="card-why">
        <p class="why-guide">${esc(j.guide)}</p>
        <p class="why-basis">${esc(j.basis)}</p>
        ${p.note ? `<p class="why-note">${esc(p.note)}</p>` : ""}
      </div>
      <div class="card-actions">
        <button type="button" class="btn btn-outline">바꾸기</button>
      </div>`;
    li.querySelector("button").addEventListener("click", () => openSheet(i));
    ol.appendChild(li);
  });
}

/* ── 판 · 바꿀 후보 ───────────────────────────────── */

let lastFocus = null;

function openSheet(index) {
  state.swapIndex = index;
  const m = state.month;
  const inPlan = new Set(state.plan.map((p) => p.id));
  const cands = pool(m).list.filter((p) => !inPlan.has(p.id)).sort(byCalm(m)).slice(0, RULES.pick);

  $("sheet-sub").textContent = `${index + 1}번 ${state.plan[index].name} 대신 넣을 곳을 골라 주세요.`;
  const ul = $("cands");
  ul.innerHTML = "";
  if (!cands.length) {
    ul.innerHTML = `<li class="cand-empty">${esc(RULES.messages.no_candidates)}</li>`;
  }
  cands.forEach((p) => {
    const j = judge(p, m);
    const li = document.createElement("li");
    li.innerHTML = `
      <button type="button" class="cand">
        <span class="cand-name">${esc(p.name)}</span>
        <span class="cand-gu">${esc(p.gu)}</span>
        ${crowdHTML(p, j, m)}
        <span class="cand-why">${esc(j.guide)}</span>
      </button>`;
    li.querySelector("button").addEventListener("click", () => swapTo(p));
    ul.appendChild(li);
  });

  lastFocus = document.activeElement;
  $("sheet-backdrop").hidden = false;
  $("sheet").hidden = false;
  (ul.querySelector("button") || $("btn-keep")).focus();
}

function closeSheet() {
  $("sheet-backdrop").hidden = true;
  $("sheet").hidden = true;
  state.swapIndex = null;
  lastFocus?.focus();
}

function swapTo(place) {
  const i = state.swapIndex;
  state.plan[i] = place;
  state.changedIndex = i;
  state.record.final_ids = state.plan.map((p) => p.id);
  state.record.swaps += 1;
  closeSheet();
  renderPlan();
  $("cards").children[i].querySelector("button").focus();
}

/* ── 불러오기 실패 안내 ───────────────────────────── */

function showLoadError(err) {
  const isFile = location.protocol === "file:";
  $("screen-pick").hidden = true;
  $("screen-plan").hidden = true;
  $("load-error").hidden = false;
  $("load-error-why").textContent = isFile
    ? "파일을 더블클릭해서 열면(file://) 브라우저 보안 때문에 sample.json을 읽지 못해요."
    : `sample.json을 읽지 못했어요. 파일 위치(${DATA_URL})와 JSON 쉼표 · 따옴표를 확인해 주세요.`;
  $("load-error-detail").textContent = String(err && err.message ? err.message : err);
  console.error("[어데GO] sample.json 불러오기 실패:", err);
}

/* ── 시작 ─────────────────────────────────────────── */

function wire() {
  $("btn-show").addEventListener("click", () => {
    if (state.month == null) return;
    buildPlan();
    renderPlan();
    showScreen("plan");
  });
  $("btn-repick").addEventListener("click", () => showScreen("pick"));
  $("btn-keep").addEventListener("click", closeSheet);
  $("sheet-backdrop").addEventListener("click", closeSheet);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !$("sheet").hidden) closeSheet();
  });
}

async function start() {
  try {
    const res = await fetch(DATA_URL, { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    DATA = await res.json();
    RULES = DATA.rules;
    PLACES = Array.isArray(DATA.places) ? DATA.places : [];
    if (!RULES || !PLACES.length) throw new Error("sample.json에 rules 또는 places가 없어요.");
  } catch (err) {
    showLoadError(err);
    return;
  }
  if (DATA.meta?.badge) $("sample-badge").textContent = DATA.meta.badge;
  $("theme-name").textContent = RULES.theme;
  $("btn-show").disabled = state.month == null;
  renderMonths();
  wire();
}

start();
