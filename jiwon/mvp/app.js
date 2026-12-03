// 어데GO 프로토타입 v0 — 데이터는 ./assets/sample.json에서 읽음 (HTML · JS 안에 결과를 고정하지 않음).
// sample.json 구조: spec/data-flow.md 표 3개(places · choices · plans) + meta · assumptions.
// 저장 없음 · 외부 연결 없음. 코스 계산은 웹 초안 v43 spotsFor를 줄인 것(mvp/mvp-scope.md ②).
(function () {
  "use strict";

  var DATA = null;                                   // sample.json 전체
  var state = { step: 1, party: null, month: null, gu: null };
  var $ = function (id) { return document.getElementById(id); };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function fill(tpl, vars) { return tpl.replace(/\{(\w+)\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; }); }
  function partyOf(id) { return DATA.choices.party.filter(function (p) { return p.id === id; })[0]; }

  /* ---------- 코스 계산 (규칙 · 가중치는 sample.json plans에서) ---------- */
  function score(pl, fit, month) {
    var w = DATA.plans.score_weights, idx = pl.idx[month - 1] || 0;
    return fit * w.fit + Math.log10(pl.r12 + w.search_log_offset)
      + Math.min(idx, w.idx_cap) * w.idx_weight + (Math.min(idx, w.season_cap) - 1) * w.season_weight;
  }
  // 한 구의 1일차 코스. 맞는 곳이 없으면 가장 가까운 곳(다른 방문단위 적합도 중 가장 높은 값)으로 채움
  function dayCourse(gu, partyId, month) {
    var party = partyOf(partyId);
    var base = DATA.places.filter(function (pl) {
      if (pl.gu !== gu) return false;
      if (party.exclude_steep && pl.steep) return false;          // 노약자 동반: 오르막 · 계단 많은 곳 빼기
      if (pl.season && pl.season.indexOf(month) < 0) return false; // 철이 정해진 곳은 그 달에만
      return true;
    });
    var fitted = base.filter(function (pl) { return pl.fit[partyId]; })
      .map(function (pl) { return { pl: pl, fit: pl.fit[partyId], s: score(pl, pl.fit[partyId], month) }; });
    var nearest = false;
    if (!fitted.length) {
      nearest = true;
      fitted = base.map(function (pl) {
        var f = Math.max.apply(null, Object.keys(pl.fit).map(function (k) { return pl.fit[k]; }).concat([0]));
        return { pl: pl, fit: 0, s: score(pl, f, month) - 1 };
      });
    }
    var stops = fitted.sort(function (a, b) { return b.s - a.s; }).slice(0, party.stops)
      .sort(function (a, b) { return a.pl.ord - b.pl.ord; });
    return { stops: stops, nearest: nearest, short: !nearest && stops.length < party.stops, party: party };
  }

  // 장소마다 '왜 여기?' 근거 문장
  function reasons(stop, partyLabel, month) {
    var out = [], pl = stop.pl, idx = pl.idx[month - 1] || 0;
    if (stop.fit === 2) out.push({ t: partyLabel + "에게 추천", hot: false });
    else if (stop.fit === 1) out.push({ t: partyLabel + "도 가능", hot: false });
    else out.push({ t: "가장 가까운 대안", hot: false });
    if (idx >= DATA.plans.hot_ratio) out.push({ t: month + "월엔 평소의 " + idx.toFixed(1) + "배 찾는 곳", hot: true });
    else out.push({ t: month + "월 검색 지수 " + idx.toFixed(2) + " (가장 많이 찾는 달: " + pl.peak_month + "월)", hot: false });
    return out;
  }

  /* ---------- 화면 그리기 ---------- */
  function condText() { return partyOf(state.party).label + " · " + state.month + "월 · 당일"; }
  function press(sel, on) {
    document.querySelectorAll(sel).forEach(function (x) { x.setAttribute("aria-pressed", String(x === on)); });
  }

  function buildChoices() {
    DATA.choices.party.forEach(function (p) {
      var b = el("button", "tile"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.appendChild(el("span", "tile-ic", p.icon)).setAttribute("aria-hidden", "true");
      b.appendChild(document.createTextNode(p.label));
      b.addEventListener("click", function () { state.party = p.id; press("#type-tiles .tile", b); updateBar(); });
      $("type-tiles").appendChild(b);
    });
    DATA.choices.month.forEach(function (m) {
      var b = el("button", "month"); b.type = "button"; b.setAttribute("aria-pressed", "false");
      b.appendChild(el("span", "month-ic", m.icon)).setAttribute("aria-hidden", "true");
      b.appendChild(document.createTextNode(m.label));
      b.addEventListener("click", function () { state.month = m.month; press("#month-tiles .month", b); updateBar(); });
      $("month-tiles").appendChild(b);
    });
  }

  function renderGus() {
    $("cond-3").textContent = condText();
    $("guide-3").textContent = partyOf(state.party).guide;
    var grid = $("gu-grid"); grid.textContent = "";
    DATA.choices.gu.forEach(function (g) {
      var c = dayCourse(g, state.party, state.month);
      var card = el("div", "gu-card");
      card.appendChild(el("h3", "gu-name", g));
      var body = el("div", "gu-body");
      if (c.stops.length) {
        var ol = el("ol", "mini");
        c.stops.forEach(function (s) { ol.appendChild(el("li", null, s.pl.name)); });
        body.appendChild(ol);
        if (c.nearest) body.appendChild(el("p", "note", "가장 가까운 코스"));
        else if (c.short) body.appendChild(el("p", "note", "맞는 곳 " + c.stops.length + "곳"));
      } else {
        body.appendChild(el("p", "empty", "이 달에 갈 수 있는 관광지가 자료에 없어요."));
      }
      card.appendChild(body);
      var go = el("button", "gu-go"); go.type = "button";
      go.appendChild(document.createTextNode("이 구로 갈래요 "));
      go.appendChild(el("span", null, "→")).setAttribute("aria-hidden", "true");
      go.setAttribute("aria-label", g + "로 갈래요");
      go.disabled = !c.stops.length;
      go.addEventListener("click", function () { state.gu = g; show(4); });
      card.appendChild(go);
      grid.appendChild(card);
    });
  }

  function renderDay() {
    var g = state.gu, c = dayCourse(g, state.party, state.month);
    $("day-gu").textContent = g;
    $("cond-4").textContent = condText();

    // 결과 옆 안내 문장: 방문단위 규칙 + (가장 가까운 코스 / 짧은 코스 안내)
    var guide = $("day-guide"); guide.textContent = "";
    guide.appendChild(el("p", null, c.party.guide));
    if (c.nearest) guide.appendChild(el("p", "warn", fill(DATA.plans.nearest_guide, { party: c.party.label, gu: g })));
    else if (c.short) guide.appendChild(el("p", "warn", fill(DATA.plans.short_guide, { gu: g, n: c.stops.length })));

    var ol = $("day-route"); ol.textContent = "";
    c.stops.forEach(function (s, i) {
      var li = el("li");
      li.appendChild(el("span", "pin", String(i + 1))).setAttribute("aria-hidden", "true");
      var box = el("div", "stop");
      box.appendChild(el("b", "stop-name", s.pl.name));
      var d = el("span", "stop-desc", s.pl.desc);
      if (!s.pl.desc_checked) { d.appendChild(document.createTextNode(" ")); d.appendChild(el("span", "tag", "[확인 필요]")); }
      box.appendChild(d);
      var why = el("span", "why");
      reasons(s, c.party.label, state.month).forEach(function (r, k) {
        if (k) why.appendChild(document.createTextNode(" · "));
        why.appendChild(el("span", r.hot ? "tag tag-hot" : "tag", r.t));
      });
      box.appendChild(why);
      li.appendChild(box);
      ol.appendChild(li);
    });
  }

  function renderSources() {
    var ul = $("src-list"); ul.textContent = "";
    DATA.meta.sources.forEach(function (t) { ul.appendChild(el("li", null, t)); });
    var real = DATA.places.length;
    DATA.assumptions.forEach(function (a) {
      var t = a.label + ": " + a.value + (a.value === "[예시]" ? "" : " " + a.unit) + " " + a.kind + " — " + a.from;
      if (a.key === "cand_places" && a.value !== real) t += " ⚠ 실제 장소 행 수(" + real + ")와 다름";
      ul.appendChild(el("li", null, t));
    });
  }

  function markStep(n) {
    document.querySelectorAll(".step").forEach(function (s) {
      var k = Number(s.dataset.step);
      s.classList.toggle("done", k < n);
      s.classList.toggle("now", k === n);
    });
  }

  function updateBar() {
    var n = state.step;
    $("bar").hidden = n === 4 || !DATA;
    $("btn-prev").hidden = n === 1;
    $("btn-next").hidden = n === 3;
    $("btn-next").disabled = (n === 1 && !state.party) || (n === 2 && !state.month);
  }

  function show(n) {
    state.step = n;
    if (n === 3) renderGus();
    if (n === 4) renderDay();
    for (var i = 1; i <= 4; i++) $("screen-" + i).hidden = i !== n;
    markStep(n); updateBar();
    window.scrollTo(0, 0);
    var h = $("screen-" + n).querySelector("h1");
    if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); }
  }

  $("btn-next").addEventListener("click", function () { if (!this.disabled) show(state.step + 1); });
  $("btn-prev").addEventListener("click", function () { if (state.step > 1) show(state.step - 1); });
  document.querySelectorAll("[data-goto]").forEach(function (b) {
    b.addEventListener("click", function () { show(Number(b.dataset.goto)); });
  });

  /* ---------- sample.json 읽기 ---------- */
  function fail(err) {
    $("loading").hidden = true;
    $("screen-1").hidden = true;
    $("bar").hidden = true;
    $("load-error").hidden = false;
    $("load-detail").textContent = "자세한 오류: " + (err && err.message ? err.message : String(err));
  }

  function start(json) {
    if (!json.places || !json.choices || !json.plans) throw new Error("sample.json에 places · choices · plans 중 빠진 표가 있어요");
    DATA = json;
    $("data-badge").textContent = DATA.meta.badge;
    buildChoices();
    renderSources();
    $("loading").hidden = true;
    show(1);
  }

  // sample.json을 못 읽으면(더블클릭 file:// 등) 같은 내용의 예비 파일 assets/sample.js로 연다
  function fallback(err) {
    var s = document.createElement("script");
    s.src = "./assets/sample.js";
    s.onload = function () {
      try { if (!window.SAMPLE_DATA) throw err; start(window.SAMPLE_DATA); } catch (e) { fail(e); }
    };
    s.onerror = function () { fail(err); };
    document.head.appendChild(s);
  }

  // file://에서는 브라우저가 fetch를 막고 콘솔에 오류를 찍으므로 처음부터 예비 파일로 연다
  if (location.protocol === "file:") fallback(new Error("file://에서는 sample.json을 읽을 수 없어요"));
  else fetch("./assets/sample.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
    .then(start, fallback)
    .catch(fail);
})();
