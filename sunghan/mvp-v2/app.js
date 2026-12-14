/* 추천 결과 화면. 앱 v104 web/app.js의 wzRes()를 옮긴 것이다.
   결과 값은 TRIPS, '이날 자세히 보기' 값은 DETAIL(assets/trip-data.js)에서 가져온다.
   화면 글자를 읽어 계산하지 않는다. 주소 끝에 ?empty=1을 붙이면 일정이 없는 상황을 볼 수 있다. */
(() => {
  const $ = id => document.getElementById(id);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const ICON = { bus: "🚌", subway: "🚇", walk: "🚶", mix: "🚌", stx: "🚇", taxi: "🚕" };

  /* 앱에 있는 문구는 앱 것을 그대로 쓴다. ★ 표시한 줄만 새로 쓴 것 [확인 필요: 영 · 중 · 일 문구 검수] */
  const TEXT = {
    ko: {
      done: "일정이 완성됐어요", total: "전체", walk: "걷기", level: ["", "가벼움", "보통", "많음"], base: "1일차 기준",
      day: n => `${n}일차`, count: n => `${n}곳`, note: "이동 시간은 추정이에요",
      min: (h, m) => h ? `${h}시간${m ? ` ${m}분` : ""}` : `${m}분`,
      empty: "일정을 불러오지 못했어요. 다시 골라 주세요.", change: "다시 고르기", follow: "지도에서 따라가기",
      detail: "이날 자세히 보기 (가는 법)",                          // ★
      pick: "어떤 여행을 볼까요?", first: "첫 이동", close: "닫기",  // ★
      live: "실시간 길 안내는 어데GO 앱에서 볼 수 있어요."           // ★
    },
    en: {
      done: "Your plan is ready", total: "Total", walk: "Walking", level: ["", "Light", "Moderate", "A lot"], base: "Day 1",
      day: n => `DAY ${n}`, count: n => `${n} stops`, note: "Travel times are estimates",
      min: (h, m) => h ? `${h} h${m ? ` ${m} min` : ""}` : `${m} min`,
      empty: "We couldn’t load your plan. Please choose again.", change: "Change", follow: "Follow on the map",
      detail: "This day in detail (directions)",
      pick: "Which trip would you like to see?", first: "First leg", close: "Close",
      live: "Live directions are available in the AdeGO app."
    },
    zh: {
      done: "行程已生成", total: "全程", walk: "步行", level: ["", "轻松", "一般", "较多"], base: "第1天",
      day: n => `第${n}天`, count: n => `${n}处`, note: "移动时间为估算",
      min: (h, m) => h ? `${h}小时${m ? `${m}分钟` : ""}` : `${m}分钟`,
      empty: "无法加载行程，请重新选择。", change: "重新选择", follow: "在地图上跟着走",
      detail: "查看当天详情（路线）",
      pick: "想看哪个行程？", first: "第一段路", close: "关闭",
      live: "实时导航请在 AdeGO 应用中查看。"
    },
    ja: {
      done: "プラン完成", total: "全体", walk: "徒歩", level: ["", "軽め", "ふつう", "多め"], base: "1日目",
      day: n => `${n}日目`, count: n => `${n}か所`, note: "移動時間は目安です",
      min: (h, m) => h ? `${h}時間${m ? `${m}分` : ""}` : `${m}分`,
      empty: "プランを読み込めませんでした。もう一度選んでください。", change: "選び直す", follow: "地図でたどる",
      detail: "この日の詳細（行き方）",
      pick: "どの旅を見ますか？", first: "最初の移動", close: "閉じる",
      live: "リアルタイム案内は AdeGO アプリで見られます。"
    }
  };

  let lang = "ko";
  let trip = new URLSearchParams(location.search).has("empty") ? null : "two";   // null = 일정 없음
  let picking = false;

  const legText = l => `${ICON[l.mode] || "➜"} ${window.MOVES[lang][l.mode] || l.mode} ${TEXT[lang].min(Math.floor(l.min / 60), l.min % 60)}`;

  /* 이동 줄: 계산이 안 된 구간은 시간을 지어내지 않고 줄을 뺀다 */
  const leg = l => l ? `<li class="leg"><span>${esc(legText(l))}</span></li>` : "";
  const stop = (cls, time, mark, name, kind) =>
    `<li class="stop ${cls}"><span class="time">${esc(time)}</span><span class="mark">${esc(mark)}</span><span class="name"><b>${esc(name)}</b>${kind ? `<small>${esc(kind)}</small>` : ""}</span></li>`;

  function detailBox(rows) {
    if (!rows || !rows.length) return "";
    return `<details><summary>📋 ${esc(TEXT[lang].detail)}</summary><ol class="detail">${rows.map(r =>
      `<li><p><span class="d-time">${esc(r.time)}</span> <b class="d-name">${esc(r.name)}</b> <small>${esc(r.kind)}</small></p>${r.leg ? `<p class="d-leg">↓ <b>${esc(r.leg)}</b></p>` : ""}${r.how ? `<p class="d-how">${esc(r.how)}</p>` : ""}</li>`).join("")}</ol></details>`;
  }

  function dayBox(d, detail) {
    const T = TEXT[lang];
    let rows = "", no = 0;
    if (d.arrive) rows += stop("end", "", d.arrive.icon, d.arrive.name) + leg(d.arrive.leg);
    d.stops.forEach((s, i) => {
      /* 마지막 날의 '귀가' 줄은 도착했던 곳으로 돌아가는 줄로 바꾼다 */
      if (d.back && d.back.replace && i === d.stops.length - 1) {
        rows += leg(d.back.leg) + stop("end", s.t, s.icon, d.back.name);
        return;
      }
      rows += s.kind === "stay"
        ? stop("end", s.t, s.icon, s.name)
        : stop(s.kind === "spot" ? "spot" : "", s.t, ++no, s.name, `${s.icon} ${s.label}`);
      rows += leg(d.legs.find(l => l.fromIdx === i));
    });
    if (d.back && !d.back.replace) rows += leg(d.back.leg) + stop("end", "", d.back.icon, d.back.name);
    return `<section class="day"><header><h2>${T.day(d.no)}</h2><b>${esc(d.gu)}</b><span>${esc(d.dateText)} · ${T.count(d.count)}</span></header><ol class="line">${rows}</ol>${detailBox(detail)}</section>`;
  }

  function resultView(model, detail) {
    const T = TEXT[lang], sum = model.days[0].sum;
    return `<section class="top">
        <p class="done">✨ ${T.done}</p>
        <h1>${esc(model.title)}</h1>
        <p>📅 ${esc(model.dateText)}${model.who ? ` · ${esc(model.who)}` : ""}</p>
        ${model.days.length > 1 ? `<p class="base">${T.base}</p>` : ""}
        <dl><div><dt>⏱ ${T.total}</dt><dd>${esc(sum.start)} → ${esc(sum.end)}</dd></div><div><dt>🚶 ${T.walk}</dt><dd>${T.level[sum.walkLevel]}</dd></div></dl>
      </section>
      ${model.days.map((d, i) => dayBox(d, detail[i])).join("")}
      <p class="note">${T.note}</p>`;
  }

  const emptyView = () => `<section class="top empty"><h1>${TEXT[lang].empty}</h1><button type="button" data-do="change">✏️ ${TEXT[lang].change}</button></section>`;

  const pickView = () => `<section class="top pick"><h1>${TEXT[lang].pick}</h1>${Object.keys(window.TRIPS).map(k => {
    const m = window.TRIPS[k][lang];
    return `<button type="button" data-trip="${k}"><b>${esc(m.title)}</b><span>${esc(m.dateText)}</span></button>`;
  }).join("")}</section>`;

  /* '지도에서 따라가기': 이 화면에는 지도가 없으므로 자세히 보기의 첫 이동만 보여 준다 */
  function followView() {
    const T = TEXT[lang], [from, to] = window.DETAIL[trip][lang][0];
    return `<h2>${T.first}</h2><p><b>${esc(from.name)} → ${esc(to.name)}</b></p><p>${ICON[from.mode] || "➜"} ${esc(from.leg)}</p><p>${esc(from.how)}</p><p>${T.live}</p><button type="button" data-do="close">${T.close}</button>`;
  }

  function paint() {
    const T = TEXT[lang], model = trip && window.TRIPS[trip] && window.TRIPS[trip][lang];
    document.documentElement.lang = lang === "zh" ? "zh-CN" : lang;
    document.querySelectorAll("[data-lang]").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
    $("result").innerHTML = picking ? pickView() : model ? resultView(model, window.DETAIL[trip][lang]) : emptyView();
    $("bar").hidden = picking;
    $("bar").innerHTML = `<button type="button" data-do="change">✏️ ${T.change}</button><button type="button" class="go" data-do="follow"${model ? "" : " disabled"}>🗺️ ${T.follow}</button>`;
  }

  document.addEventListener("click", e => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.lang) {
      /* 펼쳐 둔 '자세히 보기'는 언어를 바꿔도 그대로 둔다 */
      const open = [...document.querySelectorAll("details")].map(d => d.open);
      lang = b.dataset.lang;
      paint();
      document.querySelectorAll("details").forEach((d, i) => { d.open = !!open[i]; });
    } else if (b.dataset.trip) { trip = b.dataset.trip; picking = false; paint(); scrollTo(0, 0); }
    else if (b.dataset.do === "change") { picking = true; paint(); scrollTo(0, 0); }
    else if (b.dataset.do === "follow") { $("follow").innerHTML = followView(); $("follow").showModal(); }
    else if (b.dataset.do === "close") $("follow").close();
  });

  paint();
})();
