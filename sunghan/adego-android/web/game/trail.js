/* 여행 중 갈림길 + 나만의 엔딩 (2026-12-16). game.js가 ADG_TRAIL(도구)로 부른다.
   갈림길: 한 곳을 떠날 때 다음 구경할 곳(분위기가 다른 2~3곳)이나 식사(종류가 다른 2~3곳)를 각각 하루 한 번 고른다. 고른 곳은 실제 일정(state.lego)에 들어가 시각 · 길 안내가 함께 바뀐다.
   엔딩: 마지막 장소를 마치면 고른 길과 다녀온 곳으로 칭호와 그림 한 장을 만든다. 저장은 이 휴대폰 안(adgTrail · adgEnd)에만 한다 */
window.ADG_TRAIL = x => {
"use strict";
const { A, M, L4, E, vo, ls, say, sfx, img, guide, pal, me, sheet, APP, N, wait } = x, { R, cv } = A, RG = window.ADG_REGION;
/* ---------- 장소의 분위기. 여기 없는 곳은 갈림길에 나오지 않는다 ---------- */
const V = {}, put = (v, s) => s.split("|").forEach(q => { V[q] = v; });
for (const v in RG.vibe) put(v, RG.vibe[v]);
const NO = new Set(RG.avoid);
const T = {
  sea: { go: ["바다 보러 갈래", "Take me to the sea", "想去看海", "海を見に行く"], yes: ["좋아, 바다다! 바람 맞으러 가자.", "Yes, the sea! Let’s go catch the breeze.", "好，去看海！一起去吹海风吧。", "いいね、海だ！風に当たりに行こう。"], n: ["바다 수집가", "Sea Collector", "大海收藏家", "海コレクター"], d: ["발길이 자꾸 바다로 향한 여행", "A trip that kept turning to the sea", "脚步总是走向大海的旅行", "足がいつも海へ向いた旅"], tk: "am" },
  green: { go: ["초록 길을 걸을래", "Walk somewhere green", "想走绿色小路", "緑の道を歩く"], yes: ["좋아, 초록 길이다! 천천히 걷자.", "Green it is! Let’s take it slow.", "好，走绿色小路！慢慢散步吧。", "いいね、緑の道だ！ゆっくり歩こう。"], n: ["초록 산책가", "Green Wanderer", "绿荫漫步者", "緑のさんぽ人"], d: ["나무 사이에서 숨을 고른 여행", "A trip that found its breath among the trees", "在树木间放慢呼吸的旅行", "木々の間でひと息ついた旅"], tk: "morning" },
  alley: { go: ["골목을 구경할래", "Explore the alleys", "想逛小巷", "路地をのぞく"], yes: ["좋아, 골목이다! 구석구석 구경하자.", "Alleys it is! Let’s peek into every corner.", "好，去逛小巷！每个角落都看看吧。", "いいね、路地だ！すみずみまで見よう。"], n: ["골목 탐험가", "Alley Explorer", "小巷探险家", "路地の探検家"], d: ["큰길보다 샛길이 궁금했던 여행", "A trip that chose side streets over main roads", "比起大路更爱小路的旅行", "大通りより小道が気になった旅"], tk: "pm" },
  story: { go: ["옛이야기를 만날래", "Find an old story", "想听老故事", "昔の物語に会う"], yes: ["좋아! 오래된 이야기를 들으러 가자.", "Great! Let’s go hear an old story.", "好！去听听古老的故事吧。", "いいね！昔の物語を聞きに行こう。"], n: ["이야기 탐정", "Story Detective", "故事侦探", "物語の探偵"], d: ["오래된 부산의 이야기를 찾아다닌 여행", "A trip on the trail of old Busan stories", "寻找老釜山故事的旅行", "古い釜山の物語を探した旅"], tk: "eve" },
  play: { go: ["신나게 즐길래", "Go have some fun", "想尽情玩", "思いきり楽しむ"], yes: ["좋아, 신나게 즐기러 가자!", "Let’s go have some fun!", "好，尽情去玩吧！", "いいね、思いきり楽しもう！"], n: ["즐거움 사냥꾼", "Fun Hunter", "快乐猎人", "楽しさハンター"], d: ["재미있는 곳을 그냥 지나치지 못한 여행", "A trip that never walked past the fun", "绝不错过任何乐趣的旅行", "楽しい場所を見逃さなかった旅"], tk: "pm" },
  view: { go: ["반짝이는 풍경을 볼래", "See a sparkling view", "想看闪亮的风景", "きらめく景色を見る"], yes: ["좋아! 멋진 풍경을 보러 가자.", "Great! Let’s go see that view.", "好！去看美丽的风景吧。", "いいね！すてきな景色を見に行こう。"], n: ["풍경 수집가", "View Chaser", "风景追逐者", "景色ハンター"], d: ["멋진 풍경 앞에서 오래 머문 여행", "A trip that lingered at every view", "在美景前久久停留的旅行", "美しい景色の前で足を止めた旅"], tk: "night" } };
/* 함께 다니면 잘 맞는 타입(재미로 정한 짝. 친구와 카드를 견줘 보게 하려는 것) */
const PAIR = { sea: ["view", "alley"], green: ["story", "sea"], alley: ["story", "play"], story: ["green", "alley"], play: ["alley", "view"], view: ["sea", "play"] };
const SNM = q => { try { return SN(q); } catch (e) { return q; } };
const IC = { bus: "🚌", subway: "🚇", walk: "🚶", mix: "🚌" };

/* ---------- 여행 하나의 기억 ---------- */
const tripId = () => [state.swapSig || "", state.start || "", state.end || ""].join("~");
const mem = () => { let t = null; try { t = JSON.parse(ls("adgTrail") || "null"); } catch (e) {} return t && t.id === tripId() && Array.isArray(t.picks) && t.asked ? t : { id: tripId(), asked: {}, picks: [] }; };
const keep = t => ls("adgTrail", JSON.stringify(t));

/* ---------- 갈림길 후보: 앱과 같은 이동 계산(legInfo)으로 고른다 ---------- */
const leg = (a, b) => { const g = legInfo(a, b); if (!g) return null; const p = legPickRaw(g, state.move || "rec"); return { m: p[0], t: p[1] }; };
const fine = l => l && IC[l.m] && l.t <= (l.m === "walk" ? 15 : 40);   /* 걷기는 15분, 대중교통은 40분까지. 택시로만 가는 곳은 권하지 않는다 */
const hour = s => { const m = /^(\d+):(\d+)/.exec(s || ""); return m ? +m[1] + m[2] / 60 : 12; };
function other(cur, nx, after) {
  const v0 = V[nx.q], m0 = META[nx.q]; if (!v0 || !m0) return null;
  const a0 = leg(cur.q, nx.q), b0 = after ? leg(nx.q, after.q) : null; if (!a0) return null;
  const inTrip = new Set(CUR_TRIP.flatMap(d => d.items.map(i => i.q).filter(Boolean))), late = hour(nx.t) >= 17, mon = new Date().getDay() === 1, hr = q => /^황령산/.test(q);
  const had = new Set(mem().picks.flatMap(p => [p.q, p.x, ...(p.o || [])].map(q => V[q])));   /* 이 여행에서 이미 나온 분위기는 뒤로 미룬다 */
  const best = {};
  for (const q in V) {
    const m = META[q], a = ATTR[q]; if (!m || !a || !COORDS[q] || V[q] === v0 || NO.has(q) || inTrip.has(q) || m.rainOnly) continue;
    if (hr(q) && [...inTrip].some(hr)) continue;
    if (!(m.fit && m.fit[state.type]) || ((state.type === "o" || state.type === "k" || state.type === "fa") && m.steep) || (m.season && !m.season.includes(state.month))) continue;
    if (late ? !m.night : V[q] === "view" && !m.in && q !== "용두산공원") continue;   /* 저녁에는 밤에도 볼 수 있는 곳만, 야경 자리는 낮에 권하지 않는다 */
    if (mon && m.in) continue;   /* 월요일은 쉬는 전시관이 많다 */
    if (Math.abs((m.h || 1) - (m0.h || 1)) > 1) continue;
    const l = leg(cur.q, q); if (!fine(l)) continue; const n = after ? leg(q, after.q) : null; if (after && !fine(n)) continue;
    const more = l.t + (n ? n.t : 0) - a0.t - (b0 ? b0.t : 0); if (more > 15) continue;   /* 원래 일정보다 이동이 15분 넘게 늘면 뺀다 */
    const sc = l.t + (n ? n.t : 0) - m.fit[state.type] * 5 + (had.has(V[q]) ? 15 : 0) + (V[q] === "alley" ? 4 : 0); if (!best[V[q]] || sc < best[V[q]].sc) best[V[q]] = { q, l, sc };
  }
  const os = Object.values(best).sort((a, b) => a.sc - b.sc).slice(0, 2); return os.length ? { l0: a0, os } : null;   /* 분위기마다 한 곳씩, 두 곳까지 */
}
/* ---------- 식사 고르기: 종류가 다른 가까운 식당. 앱 추천과 같은 기준(평가 50건 이상 · 위치 확실)에서 '확인 필요' 표시가 있는 곳은 뺀다 ---------- */
const F = {}, G = {
  soup: ["뜨끈한 국물이 당겨", "Something hot and soupy", "想喝热乎乎的汤", "あったかいスープが食べたい"], noodle: ["후루룩, 면 요리!", "Slurp! Noodles", "吸溜～来碗面", "つるっと麺料理！"], sea: ["바다 도시니까 해산물!", "Seafood, we’re by the sea!", "海边城市当然吃海鲜！", "海の街だから海鮮！"],
  meat: ["지글지글 고기!", "Sizzling meat!", "滋滋作响的烤肉！", "ジュージューお肉！"], rice: ["든든한 한식이 좋아", "A hearty Korean meal", "想吃丰盛的韩餐", "しっかり韓国料理"], jp: ["일식으로 할래", "Japanese food", "想吃日料", "和食にする"], cn: ["오늘은 중식!", "Chinese today!", "今天吃中餐！", "今日は中華！"], west: ["양식 먹을래", "Western food", "想吃西餐", "洋食にする"], asia: ["베트남 음식 어때?", "How about Vietnamese?", "越南菜怎么样？", "ベトナム料理はどう？"] };
[["soup", "국밥|해장국|곰탕|순대|추어|죽|샤브샤브"], ["noodle", "국수|칼국수|냉면"], ["sea", "회|해물,생선|게,대게|참치회|장어|조개|해산물뷔페|매운탕,해물탕"], ["meat", "육류,고기|갈비|곱창,막창|삼겹살|불고기,두루치기|스테이크,립"], ["rice", "한식|기사식당|한식뷔페|쌈밥|퓨전한식|분식"], ["jp", "돈까스,우동|초밥,롤|일식|일식집|일본식라면"], ["cn", "중국요리|중식"], ["west", "양식|이탈리안|피자|패밀리레스토랑"], ["asia", "베트남음식"]].forEach(([g, c]) => c.split("|").forEach(k => { F[k] = g; }));
const FNM = q => { try { return FN(q); } catch (e) { return q; } };
function dishes(cur, nx, after) {
  let now = null; for (const g in FOOD) now = now || (FOOD[g].food || []).find(r => r.name === nx.q); const g0 = now && F[now.cat], a0 = leg(cur.q, nx.q), b0 = after ? leg(nx.q, after.q) : null; if (!g0 || !a0) return null;
  const inTrip = new Set(CUR_TRIP.flatMap(d => d.items.map(i => i.q).filter(Boolean))), ctx = ctxNow(), pref = hour(nx.t) >= 16 ? "dinner" : "lunch", best = {};
  for (const g in FOOD) for (const r of FOOD[g].food || []) {
    const k = F[r.cat]; if (!k || k === g0 || !COORDS[r.name] || inTrip.has(r.name) || r.reviews < 50 || r.warn || APPROX_LOC.has(r.name)) continue;
    const l = leg(cur.q, r.name); if (!fine(l) || l.t > 25) continue; const n = after ? leg(r.name, after.q) : null; if (after && !fine(n)) continue;
    const more = l.t + (n ? n.t : 0) - a0.t - (b0 ? b0.t : 0); if (more > 10) continue;
    const sc = l.t + (n ? n.t : 0) - foodScore(r, "food", ctx, pref) * 8; if (!best[k] || sc < best[k].sc) best[k] = { q: r.name, g, c: k, l, sc };
  }
  const os = Object.values(best).sort((a, b) => a.sc - b.sc).slice(0, 2); return os.length ? { l0: a0, c0: g0, os } : null;
}
/* 지금 있는 곳을 떠나려 할 때: 다음이 구경할 곳이면 갈림길, 식당이면 식사 고르기. 각각 하루 한 번만 묻는다 */
function fork() {
  const P = window.ADG_LOC; if (!P || !P.stops) return null; const st = P.stops(), i = P.done(), cur = st[i], nx = st[i + 1]; if (!cur || !nx || nx.day !== cur.day) return null;
  const meal = nx.kind === "meal", key = (meal ? "m" : "") + cur.day; if (!meal && nx.kind !== "spot" || mem().asked[key]) return null;
  const a = st[i + 2], af = a && a.day === cur.day ? a : null, o = (meal ? dishes : other)(cur, nx, af); return o && { i, cur, nx, key, meal, ...o };
}
function swap(f, o) {
  const di = f.cur.day, d = CUR_TRIP[di], was = f.nx.q, to = o.q, n = f.meal ? FNM(to) : SNM(to);
  legoMark(di, M(`여행 중에 ‘${n}’ 골랐어요`, `You picked ${n} on the way`, `旅途中选择了“${n}”`, `旅の途中で「${n}」を選びました`));
  const list = legoList(di), j = list.findIndex(p => p.q === was); if (j < 0) { state.legoNote = null; return false; }
  list[j] = { ...list[j], k: f.meal ? "meal" : "spot", q: to, g: f.meal ? o.g : ATTR[to].gu, orig: 0 }; window.ADG_KEEP = f.i;
  try { render(); } finally { window.ADG_KEEP = null; }
  /* 이미 남긴 여행 기록이 있으면 같은 기록에서 그 장소만 바꾼다(기록이 둘로 늘지 않게) */
  try { const a = JSON.parse(localStorage.getItem("busanTripLog") || "[]"), r = a[0] && a[0].rec, day = r && r.d && r.d[di], now = CUR_TRIP[di].items.filter(i => i.q), k = day ? day.i.findIndex(i => i[2] === was) : -1;
    if (k >= 0 && day.g === d.gu && day.i.length === now.length) { day.i = now.map((n, i) => [String(n.t || ""), String(n.kind || ""), String(n.q), i === k ? f.meal ? FOOD_EN[to] || to : META[to].en[0] : day.i[i][3]]); r.s.lego = state.lego; localStorage.setItem("busanTripLog", JSON.stringify(a)); } } catch (e) {}
  return true;
}
async function ask(f) {
  const w = f.meal ? pal() : guide(), t = mem(), tx = l => `${IC[l.m] || "🚕"} ${fmtMin(l.t)}`, plan = M(" · 원래 일정", " · as planned", " · 原行程", " · もとの予定"), opt = (q, c, l, v, s) => ({ v, t: L4(f.meal ? G[c] : T[V[q]].go), s: `${f.meal ? FNM(q) : SNM(q)} · ${tx(l)}${s}` });
  const v = await say(w, f.meal ? vo(w, "meal") : vo(w, "fork"),
    { cancel: 0, choices: [opt(f.nx.q, f.c0, f.l0, 1, plan), ...f.os.map((o, i) => opt(o.q, o.c, o.l, i + 2, ""))] });
  if (!v) return;   /* 뒤로 가기: 원래 일정대로 가고, 다음에 떠날 때 다시 묻는다 */
  let q = f.nx.q; if (v > 1) { const o = f.os[v - 2]; if (swap(f, o)) q = o.q; else return; }
  t.asked[f.key] = 1; if (f.meal) (t.meals = t.meals || []).push(q); else t.picks.push({ d: f.cur.day + 1, q, x: v > 1 ? f.nx.q : f.os[0].q, o: f.os.map(o => o.q) }); keep(t);
  await say(w, f.meal ? vo(w, "yum") : vo(w, "y_" + V[q]), { happy: 1 });
}

/* ---------- 엔딩 ---------- */
function result() {
  const t = mem(), n = {}, m = APP.resultModel(); let spots = 0; if (!m) return null;
  CUR_TRIP.forEach(d => d.items.forEach(i => { if (i.kind === "spot" && i.q) { spots++; const v = V[i.q]; if (v) n[v] = (n[v] || 0) + 1; } }));
  t.picks.forEach((p, i) => { n[V[p.q]] = (n[V[p.q]] || 0) + 3 + i * .1; });
  const v = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "sea", d = new Date();
  return { v, me: me(), days: m.days.length, spots, picks: t.picks.slice(0, 3).map(p => p.q), at: [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(k => String(k).padStart(2, "0")).join(".") };
}
/* 칭호마다 다른 소품(도트) */
const OL = "#3a2113", box = A.box, disc = A.disc, PROP = {
  sea(q, x, y) { R(q, OL, x + 19, y - 52, 3, 52); R(q, "#fffaf0", x + 20, y - 51, 1, 50); for (let j = 0; j < 14; j++) { const a = Math.round(20 * Math.sqrt(j / 13)); R(q, OL, x + 20 - a - 1, y - 60 + j, a * 2 + 3, 1); for (let i = -a; i <= a; i++) R(q, Math.floor((i + 40) / 8) % 2 ? "#e2503e" : "#fffaf0", x + 20 + i, y - 60 + j, 1, 1); } R(q, OL, x - 1, y - 46, 43, 1); disc(q, OL, x + 36, y - 8, 8, 8); disc(q, "#ffdf6b", x + 36, y - 8, 7, 7); disc(q, OL, x + 36, y - 8, 3, 3); disc(q, "#5a4a3a", x + 36, y - 8, 2, 2); },
  green(q, x, y) { R(q, OL, x + 15, y - 26, 10, 26); R(q, "#9a6a3c", x + 16, y - 26, 8, 25); R(q, "#c98e55", x + 17, y - 26, 2, 25); [[20, -44, 20, 16], [8, -34, 11, 9], [33, -34, 11, 9]].forEach(([a, b, c, d]) => disc(q, "#1f4a2c", x + a, y + b, c, d)); [[19, -46, 18, 14], [7, -36, 9, 7], [32, -36, 9, 7]].forEach(([a, b, c, d]) => disc(q, "#458b48", x + a, y + b, c, d)); disc(q, "#79bf5c", x + 14, y - 51, 10, 6); [[8, -40], [26, -48], [32, -36], [18, -36]].forEach(([a, b]) => { R(q, "#8d1f33", x + a - 1, y + b - 1, 5, 5); R(q, "#e2475a", x + a, y + b, 3, 3); R(q, "#ffd75e", x + a + 1, y + b + 1, 1, 1); }); },
  alley(q, x, y) { R(q, OL, x + 1, y - 44, 3, 44); R(q, OL, x + 39, y - 44, 3, 44); box(q, x, y - 20, 43, 20, "#c98248", "#e2a565", "#8f5228"); for (let i = 0; i < 6; i++) { R(q, OL, x - 2 + i * 8, y - 54, 8, 15); R(q, i % 2 ? "#fffaf0" : "#e2503e", x - 1 + i * 8, y - 53, 7, 12); R(q, i % 2 ? "#e4d6b8" : "#b0331f", x - 1 + i * 8, y - 43, 7, 2); } [["#f5952e", 4], ["#8fd06a", 14], ["#e2475a", 24], ["#ffd75e", 34]].forEach(([c, a]) => { disc(q, OL, x + a + 2, y - 22, 4, 4); disc(q, c, x + a + 2, y - 22, 3, 3); }); disc(q, OL, x + 21, y - 32, 4, 5); disc(q, "#ffdf6b", x + 21, y - 32, 3, 4); },
  story(q, x, y) { [[6, 30, 0], [10, 22, 14], [13, 16, 27]].forEach(([a, w, u]) => { box(q, x + a, y - 12 - u, w, 12, "#cfc6b4", "#ece5d6", "#9c927e"); R(q, OL, x + a - 5, y - 16 - u, w + 10, 5); R(q, "#e4dcca", x + a - 4, y - 15 - u, w + 8, 2); R(q, "#a79d88", x + a - 4, y - 13 - u, w + 8, 1); }); R(q, OL, x + 19, y - 54, 4, 12); R(q, "#cfc6b4", x + 20, y - 53, 2, 10); disc(q, OL, x + 21, y - 55, 3, 3); disc(q, "#ffdf6b", x + 21, y - 55, 2, 2); },
  play(q, x, y) { [["#e2503e", 8, -50], ["#ffdf6b", 22, -60], ["#58b4b0", 36, -48]].forEach(([c, a, b]) => { A.line(q, "#8a6a4a", x + a, y + b + 8, x + 22, y - 12); disc(q, OL, x + a, y + b, 8, 10); disc(q, c, x + a, y + b, 7, 9); R(q, "#ffffff", x + a - 4, y + b - 5, 2, 4); }); box(q, x + 13, y - 14, 19, 14, "#f58ab0", "#ffc0d6", "#c95a84"); R(q, "#fffaf0", x + 21, y - 13, 3, 12); },
  view(q, x, y) { [[2, -62], [38, -58], [20, -74], [46, -78], [-6, -80]].forEach(([a, b]) => { R(q, "#fff3b0", x + a - 1, y + b, 3, 1); R(q, "#fff3b0", x + a, y + b - 1, 1, 3); }); A.line(q, OL, x + 20, y - 22, x + 8, y - 1, 3); A.line(q, OL, x + 20, y - 22, x + 32, y - 1, 3); R(q, OL, x + 19, y - 24, 4, 22); box(q, x + 6, y - 38, 30, 12, "#4fa8a2", "#8fdad2", "#2f7f7a"); box(q, x + 34, y - 41, 8, 18, "#ffdf6b", "#fff3b0", "#f5b03c"); R(q, OL, x + 2, y - 35, 5, 6); } };
/* 그림 한 장(1080 × 1925): 위는 도트 풍경, 가운데는 글, 맨 아래는 앱 받는 곳 QR */
async function card(r) {
  try { await Promise.all([document.fonts.load('400 33px "Galmuri11"', "가A"), document.fonts.load('700 77px "Galmuri11"', "가A")]); } catch (e) {}
  for (let i = 0; i < 40 && !["butter", "haeri", "naru"].every(k => img[k].width); i++) await wait(50);
  const K = 5, w = 216, sh = 200, t = T[r.v], I = A.intro(w, 300, t.tk), Y = 24, tint = A.SKY[t.tk].tint, gy = I.PY + 46 - Y;
  const sc = cv(w, sh, q => {
    const [a, up, s] = I.t.sun, sx = a * w | 0, sy = (up ? I.HZ - up : 44) - Y; q.drawImage(I.sky, 0, -I.UP - Y); q.globalAlpha = .3; disc(q, I.t.orb2, sx, sy, s + 5, s + 5); q.globalAlpha = 1; disc(q, I.t.orb, sx, sy, s, s);
    (r.v === "view" ? [[6, 6], [32, 24], [146, 4]] : [[12, 4], [92, 14], [150, 2]]).forEach(([p, y], i) => q.drawImage(I.clouds[i], p, y)); q.drawImage(I.back, 0, -Y); q.drawImage(I.bridge, 0, -Y); q.drawImage(I.front, 0, -Y); [[70, 40], [118, 30], [132, 46]].forEach(([x0, y0], i) => q.drawImage(A.gull[i % 2], x0, y0));
    q.drawImage(cv(60, 100, p => PROP[r.v](p, 9, 96)), 150, gy - 96); const rest = ["butter", "haeri", "naru"].filter(k => k !== r.me), one = (k, x0, y0, n) => { R(q, "rgba(40,22,10,.28)", x0 + 8, y0 - 2, 24, 3); q.drawImage(A.grade(img[k], tint), n * 40, 0, 40, 40, x0, y0 - 38, 40, 40); };
    one(rest[0], 26, gy - 4, 0); one(rest[1], 112, gy - 4, 0); one(r.me, 69, gy + 6, 9); });
  const c = cv(w * K, 1925), g = c.getContext("2d"); g.imageSmoothingEnabled = false; g.fillStyle = "#fff3d0"; g.fillRect(0, 0, c.width, c.height); g.drawImage(sc, 0, 0, w * K, sh * K);
  const bar = (k, y, h) => { g.fillStyle = k; g.fillRect(0, y, c.width, h); }; bar("#3a2113", 1000, 10); bar("#c98248", 1010, 20); bar("#3a2113", 1030, 10); g.strokeStyle = "#3a2113"; g.lineWidth = 20; g.strokeRect(10, 10, c.width - 20, c.height - 20); g.strokeStyle = "#c98248"; g.lineWidth = 15; g.strokeRect(27, 27, c.width - 54, c.height - 54);
  const tx = (s, y, px, col, b, max = 940, cx = c.width / 2) => { g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = col; do { g.font = `${b ? 700 : 400} ${px}px ${state.lang === "zh" ? '"Noto Sans SC","Microsoft YaHei",' : '"Galmuri11",'}sans-serif`; if (g.measureText(s).width <= max) break; px -= 2; } while (px > 22); g.fillText(s, cx, y); };
  tx(L4(RG.tx.me), 1092, 36, "#80522a"); tx(L4(t.n), 1172, 88, "#b0451f", 1); tx(L4(t.d), 1256, 38, "#3a2113");
  if (r.picks.length) { tx(M("내가 고른 길", "The paths I chose", "我选择的路", "わたしが選んだ道"), 1330, 33, "#2f7a74", 1); const ns = r.picks.map(SNM), one = ns.join("  →  "); if (one.length > 46 && ns.length > 2) { tx(`${ns[0]}  →  ${ns[1]}`, 1372, 33, "#3a2113", 1); tx(`→  ${ns[2]}`, 1416, 33, "#3a2113", 1); } else tx(one, 1382, 40, "#3a2113", 1); } else tx(L4(RG.tx.free), 1360, 38, "#3a2113", 1);
  tx(`${M("잘 맞는 여행 친구", "Best travel buddies", "合拍的旅伴", "相性のいい旅友")}  ♥  ${PAIR[r.v].map(k => L4(T[k].n)).join("  ·  ")}`, 1478, 34, "#b0451f", 1);
  tx(`${r.at}  ·  ${M(`${r.days}일 동안 ${r.spots}곳`, `${r.spots} ${r.spots === 1 ? "place" : "places"} in ${r.days} ${r.days === 1 ? "day" : "days"}`, `${r.days}天 ${r.spots}个地方`, `${r.days}日間で${r.spots}か所`)}  ·  ${M("어데GO", "Ade GO", "去哪GO", "どこGO")}`, 1545, 33, "#80522a");
  /* 앱 받는 곳: QR은 흰 바탕에 여백 네 칸을 지켜야 잘 읽힌다 */
  const qr = RG.get.qr.split("."), n = qr.length, m = 6, qs = (n + 8) * m, qx = 110, qy = 1588; g.fillStyle = "#c98248"; g.fillRect(qx - 6, qy - 6, qs + 12, qs + 12); g.fillStyle = "#ffffff"; g.fillRect(qx, qy, qs, qs); g.fillStyle = "#000000";
  qr.forEach((h, y) => { const b = BigInt("0x" + h).toString(2).padStart(n, "0"); for (let x = 0; x < n; x++) if (b[x] === "1") g.fillRect(qx + (x + 4) * m, qy + (y + 4) * m, m, m); });
  const side = (s, y, px, col, b) => tx(s, y, px, col, b, 580, (qx + qs + c.width - 50) / 2);
  side(M("너도 해 볼래?", "Want to try it too?", "你也来试试？", "あなたもやってみる？"), 1652, 48, "#b0451f", 1); side(M("QR을 찍고 어데GO 받기", "Scan to get Ade GO", "扫码获取去哪GO", "QRからどこGOをゲット"), 1728, 37, "#3a2113", 1); side(M("안드로이드 앱 · PC 체험판", "Android app · PC demo", "安卓应用 · 电脑体验版", "Androidアプリ · PC体験版"), 1792, 32, "#80522a");
  return c;
}
async function show(r, first, by) {
  const w = by || guide(), c = await card(r), u = c.toDataURL("image/png"), name = `AdeGO_${r.at.replace(/\./g, "")}.png`, b64 = u.split(",")[1]; let tell = first ? vo(w, "end", { t: L4(T[r.v].n) }) : vo(w, "again");
  if (first) sfx("win"); const file = () => new File([Uint8Array.from(atob(b64), k => k.charCodeAt(0))], name, { type: "image/png" }); let send = !!N; if (!N) try { send = !!(navigator.canShare && navigator.canShare({ files: [file()] })); } catch (e) {}
  try { for (;;) {
    sheet(`<div class="g-end"><img src="${u}" alt="${E(L4(T[r.v].n))}. ${E(L4(T[r.v].d))}"></div>`);
    const v = await say(w, tell, { happy: 1, cancel: 0, grid: send ? 1 : 0, choices: [{ v: 1, t: M("사진으로 저장", "Save picture", "保存图片", "画像を保存") }, ...(send ? [{ v: 2, t: M("친구에게 보내기", "Send to a friend", "发给朋友", "友だちに送る") }] : []), { v: 0, t: M("닫기", "Close", "关闭", "閉じる"), c: "sub" }] });
    if (!v) break;
    if (v === 1) { let ok = true; if (N) { ok = !!(N.saveImage && N.saveImage(b64, name)); if (!ok && N.shareImage) N.shareImage(b64, name); } else { const a = document.createElement("a"); a.href = u; a.download = name; a.click(); } tell = ok ? vo(w, "saved") : M("공유 창에서 사진을 저장해 줘.", "Save it from the share window.", "请在分享窗口中保存图片。", "共有画面から画像を保存してね。"); }
    else { try { await navigator.share({ files: [file()], title: L4(T[r.v].n), text: L4(RG.tx.share).replace("{t}", L4(T[r.v].n)) + "\n" + RG.get.url }); } catch (e) {} tell = L4(RG.tx.friend); }
  } } finally { sheet(""); }
}
const last = () => { try { const r = JSON.parse(ls("adgEnd") || "null"); return r && T[r.v] && Array.isArray(r.picks) && r.at && ["butter", "haeri", "naru"].includes(r.me) ? r : null; } catch (e) { return null; } };
return {
  fork, ask, last, show,
  start() { const t = mem(); if (t.picks.length || Object.keys(t.asked).length) { t.asked = {}; t.picks = []; t.meals = []; keep(t); } },
  picked: q => { const t = mem(); return t.picks.some(p => p.q === q) || (t.meals || []).includes(q); },
  atEnd: () => { const P = window.ADG_LOC, s = P && P.stops && P.stops(); return !!(s && s.length && P.done() === s.length - 1); },
  async end() { const r = result(); if (!r) return; ls("adgEnd", JSON.stringify(r)); await show(r, true); },
  _: { V, T, F, other, dishes, card, result }
};
};
