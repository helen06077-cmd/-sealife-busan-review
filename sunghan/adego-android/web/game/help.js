/* 사업성 분석 5번 '현재 앱의 보완 과제'(2026-12-18)를 한곳에 모은 파일. game.js가 ADG_HELP(도구)로 부른다.
   5.2 관광객에게 익숙한 동네 이름 · 5.3 여행 중 일정 바뀜 · 5.4 기사님께 보여 주기 · 교통카드 · 번체 · 5.5 탐험 도감 · 5.6 탄소 추정
   새 화면 · 새 탭은 없다. 실시간 안내 카드의 단추 하나, 방 안 캐릭터 대화의 선택지만 늘었다 */

/* ---------- 번체(대만) 중국어: 간체 글을 화면에 그릴 때 바꾼다. 표는 tools/make_hant.py(OpenCC s2tw)가 만든 web/game/hant.json ----------
   자동 변환이라 대만 사람의 검수가 필요하다. 켜는 값: localStorage adgHant = "1" 이고 언어가 중국어일 때 */
window.ADG_HANT = (() => {
  const T = window.ADG_HANT_TAB || { c: "", p: {} }, C = {}, cs = [...T.c]; for (let i = 0; i + 1 < cs.length; i += 2) C[cs[i]] = cs[i + 1];
  const keys = Object.keys(T.p).sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  const RX = new RegExp((keys.length ? keys.join("|") + "|" : "") + "[" + Object.keys(C).join("") + "]", "g"), HAS = /[\u3400-\u9fff]/;
  let on = false; try { on = localStorage.getItem("adgHant") === "1"; } catch (e) {}
  const live = () => on && typeof state !== "undefined" && state.lang === "zh";
  const cv = s => s.replace(RX, m => T.p[m] || C[m] || m), t = s => typeof s === "string" && live() && HAS.test(s) ? cv(s) : s;
  /* 바꾼 글의 원래(간체) 글을 기억해 두었다가, 번체를 끄면 되돌린다 */
  const OT = new WeakMap(), OA = new WeakMap();
  const ATT = ["placeholder", "aria-label", "title", "alt"];
  function node(n) {
    if (n.nodeType === 3) { if (n.parentNode && /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) return; const v = t(n.nodeValue); if (v !== n.nodeValue) { OT.set(n, [n.nodeValue, v]); n.nodeValue = v; } return; }
    if (n.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA)$/.test(n.nodeName)) return;
    ATT.forEach(a => { const v = n.getAttribute && n.getAttribute(a); if (v) { const w = t(v); if (w !== v) { const o = OA.get(n) || {}; o[a] = [v, w]; OA.set(n, o); n.setAttribute(a, w); } } });
    if (n.nodeName === "INPUT") return; for (let c = n.firstChild; c; c = c.nextSibling) node(c);
  }
  function back(d) { if (!d.body) return; const w = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = w.currentNode; n; n = w.nextNode()) { if (n.nodeType === 3) { const o = OT.get(n); if (o && n.nodeValue === o[1]) n.nodeValue = o[0]; OT.delete(n); } else { const o = OA.get(n); if (o) { for (const a in o) if (n.getAttribute(a) === o[a][1]) n.setAttribute(a, o[a][0]); OA.delete(n); } } }
    if (d.documentElement.lang === "zh-Hant-TW") d.documentElement.lang = "zh-CN"; }
  const docs = new Set();
  function watch(d) { if (!d || docs.has(d) || !d.documentElement) return; docs.add(d);
    new MutationObserver(L => { if (!live()) return; for (const m of L) { if (m.type === "characterData") node(m.target); else if (m.type === "attributes") node(m.target); else m.addedNodes.forEach(node); } if (d.documentElement.lang !== "zh-Hant-TW") d.documentElement.lang = "zh-Hant-TW"; })
      .observe(d.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATT.concat("lang") });
    if (live()) { node(d.body || d.documentElement); d.documentElement.lang = "zh-Hant-TW"; } }
  /* 환승 안내 그림처럼 안에 든 화면(iframe)도 같이 바꾼다 */
  const frames = () => document.querySelectorAll("iframe").forEach(f => { try { const d = f.contentDocument; if (d && d.body) { if (!docs.has(d)) watch(d); else if (live() && !d._hant) { d._hant = 1; node(d.body); } } } catch (e) {} });
  setInterval(() => { if (live()) frames(); }, 1200);
  const start = () => watch(document); if (document.documentElement) start(); else addEventListener("DOMContentLoaded", start);
  /* 앱 위쪽의 언어 단추(번체 단추가 없다)를 누르면 번체를 끈다 */
  addEventListener("click", e => { const b = e.target.closest && e.target.closest("#lang-top button,#lang button"); if (!b) return; if (b.dataset.hant) { e.preventDefault(); e.stopImmediatePropagation(); window.ADG_APP.setLang("zh"); set(true); return; } set(false); }, true);
  function set(v) { const was = on && live(); on = !!v;
    /* 번체 → 간체: 이미 바꿔 그린 글을 되돌리려고 앱이 한 번 다시 그리게 한다(언어를 잠깐 영어로 거쳐 중국어로) */
    if (was && !on) docs.forEach(d => { try { back(d); } catch (e) {} });
    try { localStorage.setItem("adgHant", on ? "1" : "0"); } catch (e) {} if (live()) { node(document.body); frames(); document.documentElement.lang = "zh-Hant-TW"; } bar(); }
  /* 앱 위쪽 언어 줄(#lang-top · #lang)에도 '繁體' 단추를 중국어 옆에 둔다 */
  function bar() { ["lang-top", "lang"].forEach(id => { const g = document.getElementById(id), z = g && g.querySelector('[data-v="zh"]'); if (!z) return; let b = g.querySelector("[data-hant]");
    if (!b) { b = z.cloneNode(false); b.removeAttribute("data-v"); b.removeAttribute("id"); b.dataset.hant = "1"; b.lang = "zh-Hant"; b.textContent = "繁體"; z.after(b); }
    const zh = typeof state !== "undefined" && state.lang === "zh"; b.setAttribute("aria-pressed", String(zh && on)); if (zh) z.setAttribute("aria-pressed", String(!on)); }); }
  setInterval(bar, 700);
  return { t, set, get on() { return on; }, live, node: n => live() && node(n) };
})();

window.ADG_HELP = x => {
"use strict";
const { M, L4, E, vo, ls, say, sfx, APP, wait, sheet, guide, N } = x, RG = window.ADG_REGION;
const MV = w => (ko, en, zh, ja, kp, jp) => w === "naru" ? M(kp ?? ko, en, zh, jp ?? ja) : M(ko, en, zh, ja);   /* 나루는 존댓말(voice.js와 같게) */
const SNM = q => { try { return SN(q); } catch (e) { return q; } }, FNM = q => { try { return FN(q); } catch (e) { return q; } };
const isFood = q => { for (const g in FOOD) for (const k of ["food", "cafe"]) if ((FOOD[g][k] || []).some(r => r.name === q)) return { g, k, r: (FOOD[g][k] || []).find(r => r.name === q) }; return null; };
const nameOf = (q, kind) => kind === "meal" || kind === "cafe" || isFood(q) ? FNM(q) : SNM(q);

/* ---------- 5.2 동네 이름: 구 이름보다 관광객이 아는 곳 · 대표 경험을 먼저 (구 자료 구조는 그대로) ---------- */
const AN = g => RG.area(g), AX = g => RG.areaX(g);   /* 표는 region.js의 areas */

/* ---------- 지금 안내 중인 곳 ---------- */
const P = () => window.ADG_LOC, stops = () => (P() && P().stops ? P().stops() : []), done = () => (P() && P().done ? P().done() : 0);
const arrived = () => !!document.querySelector("#lg72 .lg-card .lg-now.done");
/* here = 지금 가는 곳(도착했으면 지금 있는 곳), next = 택시로 갈 곳(도착했으면 그다음 곳) */
function target(next) { const st = stops(), i = done(); if (!st.length) return null; const k = Math.min(next && arrived() ? i + 1 : i, st.length - 1); return { i: k, s: st[k] }; }
const hm = s => { const m = /^(\d+):(\d+)/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; }, tx = n => `${String(Math.floor(n / 60) % 24).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
const dayDate = di => { if (!state.start) return null; const d = new Date(state.start + "T00:00:00"); d.setDate(d.getDate() + di); return d; };

/* 일정 바꾸기(앱의 '조립'과 같은 길: legoMark → legoList → render). 안내는 지금 하던 순서를 잃지 않는다 */
function edit(di, what, fn, keep) {
  const on = !!(P() && P().navOn && P().navOn());   /* 다시 그리면 안내가 꺼지므로, 켜져 있었으면 새 일정으로 다시 켠다 */
  legoMark(di, what); const list = legoList(di); if (!list) { state.legoNote = null; return false; }
  if (fn(list) === false) { state.legoNote = null; return false; }
  window.ADG_KEEP = keep; try { render(); } finally { window.ADG_KEEP = null; }
  setTimeout(() => { try { if (on && P().again) P().again(); } catch (e) {} }, 700); return true;   /* 지도의 정류장 목록이 새 일정으로 바뀐 뒤에 */
}
function drop(idx) {
  const st = stops(), s = st[idx]; if (!s) return false; const n = nameOf(s.q, s.kind), i0 = done();
  return edit(s.day, M(`‘${n}’ 뺐어요`, `Removed ${n}`, `已移除“${n}”`, `「${n}」を外しました`), list => { const j = list.findIndex(p => p.q === s.q); if (j < 0) return false; list.splice(j, 1); legoRefit(s.day, list, [[j - 1, 1], [j, -1]]); }, idx < i0 ? i0 - 1 : Math.min(i0, st.length - 2));
}

/* ---------- 5.4 기사님께 보여 주기: 한국어 문장을 크게, 복사 단추 ---------- */
function addrOf(q) { const f = isFood(q); if (f && f.r.addr) return f.r.addr; try { const m = META[q]; if (m && m.addr) return m.addr; } catch (e) {} try { if (ATTR[q] && ATTR[q].gu) return `부산 ${ATTR[q].gu}`; } catch (e) {} return ""; }   /* 관광지는 주소 자료가 없어 구까지만 */
function enName(q) { const f = isFood(q); if (f) return (typeof FOOD_EN !== "undefined" && FOOD_EN[q]) || q; try { return META[q].en[0]; } catch (e) { return q; } }
async function copy(s) { try { if (N && N.copy) { N.copy(s); return true; } await navigator.clipboard.writeText(s); return true; } catch (e) { try { const a = document.createElement("textarea"); a.value = s; document.body.appendChild(a); a.select(); const ok = document.execCommand("copy"); a.remove(); return ok; } catch (e2) { return false; } } }
async function driver(w, q, kind) {
  const ko = `${q}에 가 주세요.`, ad = addrOf(q), nm = nameOf(q, kind), en = enName(q);
  const fl = M("", `Please take me to ${en}.`, `请带我去${nm}。`, `${nm}までお願いします。`);
  sheet(`<div class="g-show"><small>${E(M("기사님께 보여 주세요", "Show this to the driver", "请给司机看", "運転手さんに見せてください"))}</small><b lang="ko">${E(ko)}</b>${ad ? `<p lang="ko">${E(ad.replace(/^부산\s*/, "부산 "))}</p>` : ""}${fl ? `<i>${E(fl)}</i>` : ""}</div>`);
  let tell = MV(w)("이 화면을 기사님께 보여 줘.", "Show this screen to the driver.", "把这个画面给司机看。", "この画面を運転手さんに見せてね。", "이 화면을 기사님께 보여 주세요.", "この画面を運転手さんに見せてください。");
  try { for (;;) { const v = await say(w, tell, { cancel: 0, choices: [{ v: 1, t: M("한국어 문장 복사", "Copy the Korean", "复制韩语句子", "韓国語の文をコピー") }, { v: 0, t: M("닫기", "Close", "关闭", "閉じる"), c: "sub" }] });
    if (!v) break; tell = await copy(ad ? `${ko}\n${ad}` : ko) ? MV(w)("복사했어. 번역 앱이나 문자에 붙여 넣어도 돼.", "Copied. Paste it into a message or a translator.", "已复制，可以粘贴到短信或翻译软件。", "コピーしたよ。メッセージや翻訳アプリに貼れるよ。", "복사했어요. 번역 앱이나 문자에 붙여 넣어도 돼요.", "コピーしました。メッセージや翻訳アプリに貼れます。") : MV(w)("복사가 안 됐어. 화면을 그대로 보여 줘.", "Couldn’t copy. Just show the screen.", "复制失败，直接给司机看画面吧。", "コピーできなかった。画面をそのまま見せてね。", "복사가 안 됐어요. 화면을 그대로 보여 주세요.", "コピーできませんでした。画面をそのまま見せてください。"); } } finally { sheet(""); }
}

/* ---------- 5.3 늦어졌을 때: 늦은 만큼 남은 시각을 밀어 보여 주고(추정), 너무 늦어지면 한 곳 빼기 ---------- */
async function late(w) {
  const st = stops(), tg = target(); if (!tg) return; const day = tg.s.day, rest = st.map((s, i) => ({ s, i })).filter(o => o.i >= tg.i && o.s.day === day), d0 = dayDate(day), now = new Date();
  const today = d0 && d0.toDateString() === now.toDateString(), plan = hm(tg.s.t), cur = now.getHours() * 60 + now.getMinutes(), lag = today && plan != null ? Math.max(0, cur - plan) : 0;
  const end = rest.length ? hm(rest[rest.length - 1].s.t) : null, endNew = end != null ? end + lag : null;
  sheet(`<div class="gs-paper"><h3>${E(M("남은 오늘 일정", "The rest of today", "今天剩下的行程", "今日の残りの予定"))}</h3><p>${E(today ? (lag ? M(`원래보다 ${lag}분 늦었어요`, `${lag} min behind plan`, `比原计划晚了${lag}分钟`, `予定より${lag}分遅れ`) : M("일정대로예요", "On schedule", "按计划进行", "予定どおり")) : M("여행 날이 아니라 원래 시각만 보여요", "Not your trip day, so planned times are shown", "今天不是旅行日，只显示原定时间", "旅行日ではないので予定時刻のみ"))}</p>
    <ol>${rest.map(o => { const t0 = hm(o.s.t); return `<li class="${o.s.kind}"><em>${t0 == null ? "" : tx(t0 + lag)}</em><b>${E(nameOf(o.s.q, o.s.kind))}</b>${lag && t0 != null ? `<small class="was">${E(o.s.t)}</small>` : ""}</li>`; }).join("")}</ol>
    <p class="nt">${E(M("예상 시각 = 원래 시각 + 늦은 시간(머무는 · 이동 시간은 그대로 둔 추정, 실시간 정보 아님)", "Estimated = planned time + delay (stay and travel times unchanged; not live data)", "预计时间 = 原定时间 + 延误（停留与移动时间不变的估算，非实时）", "予想時刻 = 予定時刻 + 遅れ（滞在・移動時間はそのままの目安、リアルタイムではない）"))}</p></div>`);
  const tooLate = endNew != null && endNew > 22 * 60 && lag, can = st.length > 1 ? rest.filter(o => o.s.kind !== "stay") : [];
  try { const v = await say(w, tooLate ? MV(w)(`이대로면 마지막 곳이 ${tx(endNew)}쯤이야. 한 곳 뺄까?`, `At this pace the last stop is around ${tx(endNew)}. Drop one?`, `照这样最后一站要到${tx(endNew)}左右，要去掉一个地方吗？`, `このままだと最後は${tx(endNew)}ごろ。ひとつ外す？`, `이대로면 마지막 곳이 ${tx(endNew)}쯤이에요. 한 곳 뺄까요?`, `このままだと最後は${tx(endNew)}ごろです。ひとつ外しますか？`) : MV(w)("시간이 모자라면 남은 곳에서 한 곳을 뺄 수 있어.", "Short on time? You can drop one of the remaining stops.", "时间不够的话，可以去掉一个剩下的地方。", "時間が足りなければ、残りからひとつ外せるよ。", "시간이 모자라면 남은 곳에서 한 곳을 뺄 수 있어요.", "時間が足りなければ、残りからひとつ外せます。"),
      { cancel: 0, choices: [...(can.length ? [{ v: 1, t: M("한 곳 빼기", "Drop a stop", "去掉一个地方", "ひとつ外す") }] : []), { v: 0, t: M("이대로 갈게", "Keep going", "就这样走", "このまま行く"), c: "sub" }] });
    if (v !== 1) return;
    const u = await say(w, MV(w)("어디를 뺄까? 앞뒤 식당 · 카페는 앱이 다시 맞춰.", "Which one? Nearby meals and cafés get re-picked.", "去掉哪里？前后的餐厅·咖啡馆会重新安排。", "どこを外す？前後の食事・カフェはアプリが合わせ直すよ。", "어디를 뺄까요? 앞뒤 식당 · 카페는 앱이 다시 맞춰요.", "どこを外しますか？前後の食事・カフェはアプリが合わせ直します。"), { cancel: -1, grid: 1, choices: [...can.map(o => ({ v: o.i, t: nameOf(o.s.q, o.s.kind), s: o.s.t })), { v: -1, t: M("그만둘래", "Never mind", "算了", "やめる"), c: "sub" }] });
    if (u >= 0 && drop(u)) { sfx("ok"); sheet(""); await say(w, MV(w)("뺐어. 남은 길을 다시 찾았어.", "Done. I found the way again.", "已去掉，并重新规划了路线。", "外したよ。道を探し直したよ。", "뺐어요. 남은 길을 다시 찾았어요.", "外しました。道を探し直しました。"), { happy: 1 }); }
  } finally { sheet(""); }
}

/* ---------- 5.3 식당 줄이 길 때: 지금 식당에서 걸어서 15분 안의 같은 종류(평가 50건 이상 · 위치 확실 · 이 여행에 없는 곳) ---------- */
function nearFood(q) {
  const f = isFood(q), A = COORDS[q]; if (!f || !A) return [];
  const inTrip = new Set(CUR_TRIP.flatMap(d => d.items.map(i => i.q).filter(Boolean))), ctx = ctxNow(), L = [];
  for (const g in FOOD) for (const r of FOOD[g][f.k] || []) { if (r.name === q || !COORDS[r.name] || inTrip.has(r.name) || r.reviews < 50 || r.warn || APPROX_LOC.has(r.name)) continue; const km = kmBetween(A, COORDS[r.name]); if (km > .85) continue;   /* 걸어서 15분 안(직선 × 1.35) */ L.push({ r, g, km, sc: foodScore(r, f.k, ctx) - km * 2 }); }
  return L.sort((a, b) => b.sc - a.sc).slice(0, 3).map(o => ({ ...o, min: Math.max(1, Math.round(o.km * 1350 / 1000 / walkKmh() * 60)) }));
}
async function queue(w, tg) {
  const c = nearFood(tg.s.q); if (!c.length) { await say(w, MV(w)("걸어서 15분 안에 바꿀 만한 곳이 없어. 조금만 기다려 보자.", "Nothing good within a 15-minute walk. Let’s wait a little.", "步行15分钟内没有合适的店，再等等吧。", "歩いて15分以内にいい店がないよ。少し待ってみよう。", "걸어서 15분 안에 바꿀 만한 곳이 없어요. 조금만 기다려 봐요.", "歩いて15分以内にいい店がありません。少し待ってみましょう。")); return; }
  const v = await say(w, MV(w)("가까운 곳으로 바꿀까? 걷는 시간은 직선거리로 어림했어.", "Switch to somewhere close? Walk times are rough estimates.", "换一家近的？步行时间是按直线距离估算的。", "近くの店に変える？歩く時間は直線距離の目安だよ。", "가까운 곳으로 바꿀까요? 걷는 시간은 직선거리로 어림했어요.", "近くの店に変えますか？歩く時間は直線距離の目安です。"), { cancel: -1, choices: [...c.map((o, i) => ({ v: i, t: FNM(o.r.name), s: `🚶 ${M(`약 ${o.min}분`, `about ${o.min} min`, `约${o.min}分钟`, `約${o.min}分`)} · ${o.r.cat || ""}` })), { v: -1, t: M("그냥 기다릴래", "I’ll wait", "我再等等", "待つことにする"), c: "sub" }] });
  if (v < 0) return; const o = c[v], s = tg.s, n = FNM(o.r.name);
  if (edit(s.day, M(`줄이 길어 ‘${n}’로 바꿨어요`, `Long queue, switched to ${n}`, `排队太长，换成“${n}”`, `行列が長いので「${n}」に変更`), list => { const j = list.findIndex(p => p.q === s.q); if (j < 0) return false; list[j] = { ...list[j], q: o.r.name, g: o.g, orig: 0 }; }, tg.i)) { sfx("ok"); await say(w, MV(w)(`좋아, ${n}(으)로 가자!`, `Okay, off to ${n}!`, `好，去${n}吧！`, `よし、${n}へ行こう！`, `좋아요, ${n}(으)로 가요!`, `では、${n}へ行きましょう！`), { happy: 1 }); }
}

/* ---------- 실시간 안내 카드의 '도움' 단추 ---------- */
/* v110: 도움 메뉴를 4개로 줄였다(버스를 놓쳤어 · 숙소가 바뀌었어 뺌). 길을 벗어나면 안내가 저절로 다시 찾는다 */
async function sos() {
  const w = guide(), tg = target(); if (!tg) return; const s = tg.s, food = s.kind === "meal" || s.kind === "cafe", nm = nameOf(s.q, s.kind);
  const v = await say(w, MV(w)(`지금 가는 곳은 ${nm}. 무슨 일이야?`, `We’re heading to ${nm}. What happened?`, `现在要去${nm}。怎么了？`, `いま向かっているのは${nm}。どうしたの？`, `지금 가는 곳은 ${nm}. 무슨 일 있으세요?`, `いま向かっているのは${nm}です。どうしましたか？`), { cancel: 0, choices: [
    { v: "taxi", t: M("🚕 기사님께 보여 주기", "🚕 Show the driver", "🚕 给司机看", "🚕 運転手さんに見せる"), s: M("목적지를 한국어로 크게", "The destination in big Korean", "用大字韩语显示目的地", "行き先を大きな韓国語で") },
    { v: "late", t: M("⏰ 늦었어 · 시간이 모자라", "⏰ Running late", "⏰ 晚了·时间不够", "⏰ 遅れた・時間が足りない"), s: M("남은 시각 다시 보기 · 한 곳 빼기", "See new times · drop a stop", "重看剩余时间·去掉一处", "残りの時刻・ひとつ外す") },
    { v: "shut", t: M("🚫 문을 닫았어", "🚫 It’s closed", "🚫 关门了", "🚫 閉まっていた"), s: M(`${nm} 빼고 다음 곳으로`, `Skip ${nm}, go to the next stop`, `跳过${nm}，去下一处`, `${nm}を外して次へ`) },
    ...(food ? [{ v: "queue", t: M("🍜 줄이 너무 길어", "🍜 The line is too long", "🍜 排队太长", "🍜 行列が長すぎる"), s: M("근처 다른 곳", "Somewhere nearby", "附近别的店", "近くのほかの店") }] : []),
    { v: 0, t: M("닫기", "Close", "关闭", "閉じる"), c: "sub" }] });
  if (v === "taxi") { const n = target(true).s; return driver(w, n.q, n.kind); }
  if (v === "late") return late(w);
  if (v === "queue") return queue(w, tg);
  if (v === "shut") { if (stops().length < 2) { await say(w, MV(w)("남은 곳이 여기뿐이라 뺄 수 없어.", "This is the only stop left.", "只剩这一个地方了。", "残りはここだけだよ。", "남은 곳이 여기뿐이라 뺄 수 없어요.", "残りはここだけです。")); return; }
    if (await say(w, MV(w)(`${nm}을(를) 일정에서 뺄까? 앞뒤 식당 · 카페는 앱이 다시 맞춰.`, `Remove ${nm} from the plan? Nearby meals and cafés get re-picked.`, `把${nm}从行程中去掉吗？前后的餐厅·咖啡馆会重新安排。`, `${nm}を予定から外す？前後の食事・カフェは合わせ直すよ。`, `${nm}을(를) 일정에서 뺄까요? 앞뒤 식당 · 카페는 앱이 다시 맞춰요.`, `${nm}を予定から外しますか？前後の食事・カフェは合わせ直します。`), { cancel: 0, choices: [{ v: 1, t: M("응, 빼 줘", "Yes, remove it", "好，去掉", "うん、外して") }, { v: 0, t: M("아니", "No", "不用", "ううん"), c: "sub" }] }) && drop(tg.i)) { sfx("ok"); await say(w, MV(w)("뺐어. 다음 곳으로 길을 다시 찾았어.", "Removed. Here’s the way to the next stop.", "已去掉，已重新规划到下一处的路线。", "外したよ。次の場所への道を探し直したよ。", "뺐어요. 다음 곳으로 길을 다시 찾았어요.", "外しました。次の場所への道を探し直しました。"), { happy: 1 }); } return; }
}
addEventListener("click", e => { const b = e.target.closest && e.target.closest(".g-sos"); if (!b) return; e.preventDefault(); e.stopPropagation(); if (x.busy()) return; x.lock(true); sos().catch(er => console.error("sos", er)).finally(() => x.lock(false)); }, true);
function sosBtn(now) { if (!now || now.querySelector(".g-sos")) return; const b = document.createElement("button"); b.type = "button"; b.className = "g-sos"; b.textContent = M("🙋 도움", "🙋 Help", "🙋 求助", "🙋 ヘルプ"); b.setAttribute("aria-label", M("일정이 바뀌었거나 도움이 필요할 때", "Plan changed or need help", "行程有变或需要帮助", "予定が変わった・困ったとき")); const t = now.querySelector(".g-trail"); if (t) t.appendChild(b); }

/* ---------- 5.5 부산 탐험 도감: 안내에서 '도착'으로 넘긴 곳을 남긴다. 그 자리 400m 안에서 위치가 잡혔으면 📍 위치 확인 ---------- */
const dex = () => { try { return JSON.parse(ls("adgDex") || "{}") || {}; } catch (e) { return {}; } };
let seen = { sig: "", n: -1 };
function track() {
  const st = stops(); if (!st.length) return; const sig = st.map(s => s.q).join("|"), n = done();
  if (seen.sig === sig && n === seen.n + 1 && st[seen.n]) { const s = st[seen.n]; if (s.kind !== "stay") { const D = dex(), pt = P().pt && P().pt(), c = COORDS[s.q], live = P().live && P().live(), gps = !!(live && pt && c && kmBetween(pt, c) < .4), d = new Date(); const o = D[s.q] || {}; D[s.q] = { g: s.gu, d: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`, p: o.p || (gps ? 1 : 0) }; ls("adgDex", JSON.stringify(D)); } }
  seen = { sig, n };
}
setInterval(() => { try { track(); } catch (e) {} }, 1000);   /* 안내 카드가 닫혀도 놓치지 않게 */
async function book(w) {
  const D = dex(), main = Object.keys(RG.icons), more = Object.keys(D).filter(q => !main.includes(q)), got = main.filter(q => D[q]).length, gus = Object.keys(RG.areas), on = new Set(Object.values(D).map(o => o.g));
  const li = q => { const o = D[q]; return `<li class="${o ? "ok" : ""}"><em>${o ? (o.p ? "📍" : "✋") : "·"}</em><b>${E(SNM(q))}</b><small>${E(o ? o.d : M("미방문", "Not yet", "未到访", "未訪問"))}</small></li>`; };
  sheet(`<div class="gs-paper g-dex"><h3>${E(M("나의 부산 탐험 도감", "My Busan Explorer Book", "我的釜山探险图鉴", "わたしの釜山探検図鑑"))}</h3><p class="ez"><span>${E(M(`대표 명소 ${got}/${main.length}`, `Must-sees ${got}/${main.length}`, `代表景点 ${got}/${main.length}`, `代表スポット ${got}/${main.length}`))} (${Math.round(got / main.length * 100)}%)</span><span>${E(M(`동네 배지 ${gus.filter(g => on.has(g)).length}/${gus.length}`, `Area badges ${gus.filter(g => on.has(g)).length}/${gus.length}`, `区域徽章 ${gus.filter(g => on.has(g)).length}/${gus.length}`, `エリアバッジ ${gus.filter(g => on.has(g)).length}/${gus.length}`))}</span></p>
    <h4>${E(M("대표 명소", "Must-sees", "代表景点", "代表スポット"))}</h4><ol>${main.map(li).join("")}</ol>${more.length ? `<h4>${E(M("그 밖에 다녀온 곳", "Other places", "其他去过的地方", "ほかに行った場所"))}</h4><ol>${more.map(li).join("")}</ol>` : ""}
    <h4>${E(M("동네 배지", "Area badges", "区域徽章", "エリアバッジ"))}</h4><div class="g-badge">${gus.map(g => `<span class="${on.has(g) ? "ok" : ""}">${E(AN(g))}</span>`).join("")}</div>
    <p class="nt">${E(M("실시간 안내에서 도착으로 넘긴 곳이 남아요. 📍 = 그 자리에서 위치가 확인됨, ✋ = 직접 넘김", "Places you marked as arrived in live guidance. 📍 = location confirmed there, ✋ = marked by hand", "在实时导航中标记到达的地点会留在这里。📍 = 在现场确认了位置，✋ = 手动标记", "リアルタイム案内で到着にした場所が残るよ。📍 = その場で位置を確認、✋ = 手動"))}</p></div>`);
  /* v111(12-21): 대표 명소 말고 다른 곳만 다녀왔어도 '빈 도감'이라고 하던 것 → 다녀온 곳 전부로 센다 */
  const all = Object.keys(D).length;
  try { await say(w, all ? MV(w)(`벌써 ${all}곳이나 탐험했네!`, `${all} explored already!`, `已经探索了${all}个地方！`, `もう${all}か所も探検したね！`, `벌써 ${all}곳이나 탐험했네요!`, `もう${all}か所も探検しましたね！`) : MV(w)("아직 빈 도감이야. 안내를 따라 첫 곳에 도착해 보자!", "Still empty. Follow the guide to your first stop!", "图鉴还是空的，跟着导航去第一个地方吧！", "まだ空っぽ。案内について最初の場所へ行こう！", "아직 빈 도감이에요. 안내를 따라 첫 곳에 도착해 봐요!", "まだ空っぽです。案内について最初の場所へ行きましょう！"), { happy: 1, cancel: 0, choices: [{ v: 0, t: M("닫기", "Close", "关闭", "閉じる"), c: "sub" }] }); } finally { sheet(""); }
}

/* ---------- 5.6 탄소 추정: 택시로만 다닐 때와 견준 값. 거리 = 장소 사이 직선거리 × 1.3 ----------
   1km당 1인 배출: 승용차(택시) 210g · 버스 27.7g · 지하철 1.53g. 그린피스 코리아 글에 실린 값이며 원출처는 확인하지 못했다(README) */
const CO2 = { taxi: 210, stx: 210, bus: 27.7, mix: 27.7, subway: 1.53, walk: 0 };
function carbon(m) {
  let km = 0, g = 0; m.days.forEach(d => d.legs.forEach(l => { const a = d.stops[l.fromIdx], b = d.stops[l.toIdx], A = a && COORDS[a.q], B = b && COORDS[b.q]; if (!A || !B) return; const k = kmBetween(A, B) * 1.3; km += k; g += k * (CO2[l.mode] ?? 210); }));
  const save = (km * 210 - g) / 1000; return km && save >= .1 ? { save: save.toFixed(1), km: km.toFixed(0) } : null;
}
const carbonTx = m => { const c = carbon(m); return c ? `🌱 ${M(`택시로만 다닐 때보다 CO₂ 약 ${c.save}kg 덜 나와요(추정)`, `About ${c.save} kg less CO₂ than taxis only (estimate)`, `比只坐出租车少排放约${c.save}kg CO₂（估算）`, `タクシーだけより CO₂ 約${c.save}kg 少ない（目安）`)}` : ""; };
const carbonNote = () => M("탄소는 장소 사이 직선거리×1.3과 1km당 1인 배출 승용차 210g · 버스 27.7g · 지하철 1.53g으로 어림한 값이에요", "CO₂ uses straight-line distance ×1.3 and per-person g/km: car 210, bus 27.7, subway 1.53", "碳排放按直线距离×1.3及每人每公里：汽车210g·公交27.7g·地铁1.53g估算", "CO₂は直線距離×1.3と1人1kmあたり乗用車210g・バス27.7g・地下鉄1.53gで概算");

/* ---------- 5.4 교통카드 · 1회권 (타는 법) ---------- */
const cardTip = w => MV(w)("교통카드(티머니 · 캐시비 같은 카드)는 편의점에서 사고, 편의점이나 지하철역 충전기에서 현금으로 충전해. 지하철만 탈 거면 역 발매기에서 1회권을 사도 돼. 갈아탈 때는 같은 카드를 계속 찍어야 해.",
  "Get a transit card (like T-money or Cashbee) at a convenience store and top it up with cash there or at a subway-station machine. For the subway only, a single-ride ticket from the station machine also works. Keep tapping the same card when you transfer.",
  "交通卡（T-money、Cashbee等）可以在便利店购买，在便利店或地铁站充值机用现金充值。只坐地铁的话，也可以在车站售票机买单程票。换乘时要一直刷同一张卡。",
  "交通カード（T-money・Cashbeeなど）はコンビニで買って、コンビニや地下鉄駅のチャージ機で現金チャージしてね。地下鉄だけなら駅の券売機で1回券も買えるよ。乗り換えるときは同じカードをタッチし続けてね。", "교통카드(티머니 · 캐시비 같은 카드)는 편의점에서 사고, 편의점이나 지하철역 충전기에서 현금으로 충전해요. 지하철만 탈 거면 역 발매기에서 1회권을 사도 돼요. 갈아탈 때는 같은 카드를 계속 찍어야 해요.", "交通カード（T-money・Cashbeeなど）はコンビニで買って、コンビニや地下鉄駅のチャージ機で現金チャージしてください。地下鉄だけなら駅の券売機で1回券も買えます。乗り換えるときは同じカードをタッチし続けてください。");

return { AN, AX, sos, sosBtn, track, book, carbonTx, carbonNote, cardTip, _: { target, drop, nearFood, carbon, late } };
};

/* v110 기록장 '🚩 신고 · 숨기기': 한 번 더 눌러야 숨긴다(확인 창 없이). 이 기기에서 숨기고(localStorage adgHide), DB에 trip_reports 표가 있으면 신고도 남긴다 */
addEventListener("click", async e => {
  const b = e.target.closest && e.target.closest(".adg-rep"); if (!b) return; e.preventDefault(); e.stopPropagation();
  const L4 = (ko, en, zh, ja) => { const l = typeof state !== "undefined" ? state.lang : "ko"; return l === "zh" ? zh : l === "ja" ? ja : l === "en" ? en : ko; };
  if (!b.classList.contains("ask")) { b.classList.add("ask"); b.textContent = "🚩 " + L4("한 번 더 누르면 숨겨요", "Tap again to hide", "再点一次即隐藏", "もう一度押すと非表示"); setTimeout(() => { if (b.isConnected && b.classList.contains("ask")) { b.classList.remove("ask"); b.textContent = "🚩 " + L4("신고 · 숨기기", "Report · hide", "举报 · 隐藏", "通報・非表示"); } }, 4000); return; }
  let a = []; try { a = JSON.parse(localStorage.getItem("adgHide") || "[]"); if (!Array.isArray(a)) a = []; } catch (er) {}
  if (!a.includes(b.dataset.rep)) a.push(b.dataset.rep); try { localStorage.setItem("adgHide", JSON.stringify(a.slice(-300))); } catch (er) {}
  const sent = window.ADG_BOARD ? await ADG_BOARD.report(b.dataset.id, "user") : false;
  const it = b.closest("li"); if (it) { it.innerHTML = `<p class="tl37-empty">${L4(sent ? "신고했어요. 이 글은 이 기기에서 더 안 보여요." : "이 글을 숨겼어요. 이 기기에서 더 안 보여요.", sent ? "Reported. You won't see this post on this device." : "Hidden. You won't see this post on this device.", sent ? "已举报。此设备上不再显示这篇文章。" : "已隐藏。此设备上不再显示这篇文章。", sent ? "通報しました。この端末ではもう表示されません。" : "非表示にしました。この端末ではもう表示されません。")}</p>`; }
}, true);
