// 어데GO 프로토타입 v0 — 저장하지 않음(새로 고치면 화면 1)

// 붐빔 기준값 — 임시 값. [확인 필요: jaehee가 팀 기준값을 정하면 바꾸기] (spec/spec.md '붐빔 규칙')
const BUSY_AT = 1.2;   // 배수가 이 값 이상이면 '붐빔'
const CALM_AT = 0.8;   // 배수가 이 값 이하이면 '한산'

// 관광명소 6곳 · 2025년 1~12월 검색건수
// 출처: jaehee/data/processed/csv/부산_구군별_Top5_2_월별_검색건수.csv '2025-01'~'2025-12' 칸 그대로.
// 빈칸은 null(= 자료 없음, 0으로 읽지 않음).
// 6곳은 팀이 고르기 전 임시 목록. [확인 필요: 팀이 고른 6곳으로 바꾸기]
const PLACES = [
  { id: "yongdusan", name: "용두산공원",     gu: "중구",     m: [548, 455, 539, 594, 748, 498, 458, 547, 481, 1071, 537, 477] },
  { id: "amnam",     name: "암남공원",       gu: "서구",     m: [2113, 1581, 1925, 1824, 2727, 1965, 1389, 1809, 1734, 3837, 2070, 1814] },
  { id: "taejongdae",name: "태종대",         gu: "영도구",   m: [5066, 3597, 4230, 3978, 6937, 6405, 5572, 5338, 3509, 11012, 4677, 3731] },
  { id: "citizens",  name: "부산시민공원",   gu: "부산진구", m: [2150, 1912, 3527, 5167, 7146, 5228, 2952, 2899, 4578, 9676, 6323, 3320] },
  { id: "heosimcheong", name: "허심청",      gu: "동래구",   m: [5293, 3748, 3708, 2963, 3683, 3259, 3139, 3623, 2880, 6145, 3928, 4604] },
  { id: "igidae",    name: "이기대수변공원", gu: "남구",     m: [1487, 1002, 1777, 1832, 2233, 1603, 1201, 1524, 1397, 3214, 1878, 1199] },
];

const LEVEL = {
  busy: { cls: "busy", label: "붐빔" },
  mid:  { cls: "mid",  label: "보통" },
  calm: { cls: "calm", label: "한산" },
  none: { cls: "none", label: "자료 없음" },
};

const state = { month: null, plan: [], swapIndex: null, changedIndex: null };

const $ = (id) => document.getElementById(id);

// 그 곳의 그 달 값 ÷ 그 곳 2025년 평균(빈칸 뺀 달만)
function ratio(place, month) {
  const v = place.m[month - 1];
  if (v == null) return null;
  const vals = place.m.filter((x) => x != null);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  return v / avg;
}

function level(place, month) {
  const r = ratio(place, month);
  if (r == null) return LEVEL.none;
  if (r >= BUSY_AT) return LEVEL.busy;
  if (r <= CALM_AT) return LEVEL.calm;
  return LEVEL.mid;
}

// 배수가 낮은 순서, '자료 없음'은 맨 뒤
function byRatio(month) {
  return (a, b) => {
    const ra = ratio(a, month), rb = ratio(b, month);
    if (ra == null && rb == null) return 0;
    if (ra == null) return 1;
    if (rb == null) return -1;
    return ra - rb;
  };
}

function badgeHTML(lv) {
  return `<span class="badge ${lv.cls}">${lv.label}</span>`;
}

function countText(place, month) {
  const v = place.m[month - 1];
  return v == null ? "자료 없음" : `${v.toLocaleString("ko-KR")}건`;
}

/* 화면 1 */
function renderMonths() {
  const box = $("months");
  for (let i = 1; i <= 12; i++) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "month";
    b.textContent = `${i}월`;
    b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", "false");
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

/* 화면 2 */
function buildPlan() {
  state.plan = [...PLACES].sort(byRatio(state.month)).slice(0, 3);
  state.changedIndex = null;
}

function renderPlan() {
  const m = state.month;
  $("cond-text").textContent = `${m}월 · 관광명소`;
  $("plan-lead").textContent = `${m}월에 덜 붐비는 곳부터 골랐어요. 마음에 안 드는 곳은 바꿀 수 있어요.`;
  const ol = $("cards");
  ol.innerHTML = "";
  state.plan.forEach((p, i) => {
    const li = document.createElement("li");
    li.className = "card" + (i === state.changedIndex ? " changed" : "");
    li.innerHTML = `
      <span class="card-no" aria-hidden="true">${i + 1}</span>
      <span class="card-name">${p.name}</span>
      <span class="card-gu">${p.gu}</span>
      <span class="card-crowd">
        ${badgeHTML(level(p, m))}
        <span class="count">${m}월 ${countText(p, m)}</span>
        <span class="est">추정 · T map 검색건수</span>
      </span>
      <div class="card-actions">
        <button type="button" class="btn btn-outline">바꾸기</button>
      </div>`;
    li.querySelector("button").addEventListener("click", () => openSheet(i));
    ol.appendChild(li);
  });
}

/* 판 · 바꿀 후보 */
let lastFocus = null;

function openSheet(index) {
  state.swapIndex = index;
  const m = state.month;
  const inPlan = new Set(state.plan.map((p) => p.id));
  const cands = PLACES.filter((p) => !inPlan.has(p.id)).sort(byRatio(m)).slice(0, 3);

  $("sheet-sub").textContent = `${index + 1}번 ${state.plan[index].name} 대신 넣을 곳을 골라 주세요.`;
  const ul = $("cands");
  ul.innerHTML = "";
  cands.forEach((p) => {
    const li = document.createElement("li");
    li.innerHTML = `
      <button type="button" class="cand">
        <span class="cand-name">${p.name}</span>
        <span class="cand-gu">${p.gu}</span>
        <span class="card-crowd">
          ${badgeHTML(level(p, m))}
          <span class="count">${m}월 ${countText(p, m)}</span>
          <span class="est">추정 · T map 검색건수</span>
        </span>
      </button>`;
    li.querySelector("button").addEventListener("click", () => swapTo(p));
    ul.appendChild(li);
  });

  lastFocus = document.activeElement;
  $("sheet-backdrop").hidden = false;
  $("sheet").hidden = false;
  ul.querySelector("button")?.focus();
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
  closeSheet();
  renderPlan();
  $("cards").children[i].querySelector("button").focus();
}

/* 연결 */
renderMonths();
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
