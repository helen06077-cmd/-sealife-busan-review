/* 어데GO v111 계절 · 날씨 · 공휴일 테마(2026-12-20 사용자 요청)
   - 휴대폰 날짜 · 부산 날씨를 보고 저절로 바뀐다. 게임 화면(인트로 · 방 · 대화)은 옷 · 행동 · 가구 · 창밖 · 음악까지,
     앱 화면(지도 · 일정 · 안내)은 하단 탭의 장식 줄과 색만 바뀐다(길 안내를 가리지 않게 눈 · 비 효과는 넣지 않는다)
   - 공휴일: 신정 · 설날 · 삼일절 · 어린이날 · 부처님오신날 · 현충일(차분하게) · 광복절 · 추석 · 개천절 · 한글날 · 크리스마스
   - 음력 날짜는 아래 LUN 표(2026~2030, 한국천문연구원 음양력 기준). 2031년부터는 표를 늘려야 음력 명절이 나온다
   - 날씨: Open-Meteo(열쇠 없음)에 부산 시청 자리만 묻는다. 내 위치는 보내지 않는다. 30분마다, 안 되면 날씨 효과 없이
   - 미리 보기: 방의 시계 · 인트로의 시간 단추를 길게 누르면 테마가 하나씩 바뀐다(ADG_THEME.preview) */
window.ADG_THEME = (() => {
"use strict";
const A = window.ADG_ART, { R, cv, OL } = A, disc = A.disc, pmap = A.map;
const lang = () => (typeof state !== "undefined" && state.lang) || "ko";
const HZ = s => window.ADG_HANT ? ADG_HANT.t(s) : s;
const L4 = a => { const l = lang(); return l === "zh" ? HZ(a[2]) : l === "ja" ? a[3] : l === "en" ? a[1] : a[0]; };
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
const pick = a => a[Math.random() * a.length | 0];

/* ================= 오늘은 무슨 날 ================= */
const LUN = { 2026: ["02-17", "05-24", "09-25"], 2027: ["02-07", "05-13", "09-15"], 2028: ["01-27", "05-02", "10-03"], 2029: ["02-13", "05-20", "09-22"], 2030: ["02-03", "05-09", "09-12"] };   /* 설날 · 부처님오신날 · 추석 */
function holiday(d) {
  const y = d.getFullYear(), m = d.getMonth() + 1, dd = d.getDate(), t0 = new Date(y, m - 1, dd), L = LUN[y];
  const near = (s, a, b) => { const [M, D] = s.split("-").map(Number), k = Math.round((t0 - new Date(y, M - 1, D)) / 864e5); return k >= a && k <= b; };
  if (L && near(L[2], -2, 2)) return "chu"; if (L && near(L[0], -2, 2)) return "seol"; if (L && near(L[1], -3, 0)) return "buddha";
  if ((m === 12 && dd === 31) || (m === 1 && dd <= 2)) return "newyear"; if (m === 12 && dd >= 15 && dd <= 26) return "xmas";
  return { "3-1": "samil", "5-5": "kids", "6-6": "memorial", "8-15": "liber", "10-3": "gaech", "10-9": "hangul" }[m + "-" + dd] || "";
}
const season = d => { const m = d.getMonth() + 1; return m >= 3 && m <= 5 ? "spring" : m <= 8 && m >= 6 ? "summer" : m >= 9 && m <= 11 ? "autumn" : "winter"; };
const FLAG = new Set(["samil", "liber", "gaech", "hangul", "memorial"]), FEST = new Set(["xmas", "newyear", "seol", "chu", "kids"]);

/* ================= 부산 날씨 ================= */
let WX = (() => { try { const w = JSON.parse(ls("adgWx") || "null"); return w && Date.now() - w.at < 3 * 3600e3 ? w : null; } catch (e) { return null; } })();
const wxKind = c => c == null ? "" : (c >= 71 && c <= 77) || c === 85 || c === 86 ? "snow" : (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? "rain" : "";
async function wxGet() {
  if (WX && Date.now() - WX.at < 30 * 60e3) return; if (navigator.onLine === false) return;
  try { const r = await fetch("https://api.open-meteo.com/v1/forecast?latitude=35.1798&longitude=129.0750&current=weather_code,temperature_2m&timezone=Asia%2FSeoul", { cache: "no-store" }); if (!r.ok) return;
    const j = await r.json(), c = j.current || {}; WX = { at: Date.now(), code: c.weather_code, temp: c.temperature_2m }; ls("adgWx", JSON.stringify(WX)); apply(); } catch (e) {} }

/* ================= 지금 테마 ================= */
const PV = ["", "xmas", "newyear", "seol", "samil", "kids", "buddha", "memorial", "liber", "chu", "gaech", "hangul", "spring", "summer", "autumn", "winter", "rain", "snow"];
let pv = "", cur = null; const subs = [];
function make() {
  const d = new Date(); let hol = holiday(d), sea = season(d), wx = wxKind(WX && WX.code), temp = WX ? WX.temp : null;
  if (pv) { const fake = { rain: ["summer", "rain"], snow: ["winter", "snow"], spring: ["spring", ""], summer: ["summer", ""], autumn: ["autumn", ""], winter: ["winter", ""] }[pv];
    if (fake) { hol = ""; [sea, wx] = fake; } else { hol = pv; wx = ""; sea = { xmas: "winter", newyear: "winter", seol: "winter", samil: "spring", kids: "spring", buddha: "spring", memorial: "summer", liber: "summer", chu: "autumn", gaech: "autumn", hangul: "autumn" }[pv]; } temp = null; }
  return { hol, sea, wx, temp, key: hol || wx || sea, pv: !!pv };
}
function apply() { const n = make(), was = cur; cur = n; const H = document.documentElement; H.dataset.th = n.hol || n.sea; H.dataset.thw = n.wx; if (!was || was.key !== n.key || was.hol !== n.hol || was.wx !== n.wx || was.sea !== n.sea) subs.forEach(f => { try { f(n, was); } catch (e) { console.error("theme", e); } }); }
apply(); wxGet(); setInterval(() => { apply(); wxGet(); }, 60e3); addEventListener("online", wxGet);
document.addEventListener("visibilitychange", () => { if (!document.hidden) { apply(); wxGet(); } });

/* ================= 이름 · 알림 글 · 대사 ================= */
const NAMES = { xmas: ["메리 크리스마스!", "Merry Christmas!", "圣诞快乐！", "メリークリスマス！"], newyear: ["새해 복 많이 받으세요", "Happy New Year!", "新年快乐！", "あけましておめでとう"], seol: ["설날이에요", "Happy Lunar New Year!", "春节快乐！", "ソルラル（旧正月）です"],
  samil: ["삼일절", "March 1st Movement Day", "三一节", "三・一節"], kids: ["어린이날", "Children’s Day", "儿童节", "こどもの日"], buddha: ["부처님오신날", "Buddha’s Birthday", "佛诞日", "釈迦誕生日"], memorial: ["현충일", "Memorial Day", "显忠日", "顕忠日"],
  liber: ["광복절", "Liberation Day", "光复节", "光復節"], chu: ["추석이에요", "Happy Chuseok!", "中秋节快乐！", "チュソク（秋夕）です"], gaech: ["개천절", "National Foundation Day", "开天节", "開天節"], hangul: ["한글날", "Hangeul Day", "韩文节", "ハングルの日"],
  spring: ["봄", "Spring", "春天", "春"], summer: ["여름", "Summer", "夏天", "夏"], autumn: ["가을", "Autumn", "秋天", "秋"], winter: ["겨울", "Winter", "冬天", "冬"], rain: ["비 오는 날", "Rainy day", "雨天", "雨の日"], snow: ["눈 오는 날", "Snowy day", "下雪天", "雪の日"] };
const MSG = { xmas: ["방에 트리를 세우고 캐럴을 틀었어요", "We put up a tree and turned on carols", "房间里摆上圣诞树，放起了颂歌", "部屋にツリーを飾って、キャロルを流しています"],
  newyear: ["새해 첫 부산 여행, 해돋이 보러 갈까요?", "First trip of the year — catch a sunrise?", "新年第一趟釜山之旅，去看日出吧？", "新年最初の釜山旅、初日の出を見に行く？"],
  seol: ["설빔 차려입고 떡국 한 그릇! 연휴엔 쉬는 가게도 있어요", "Holiday hats on, tteokguk on the table. Some shops close for the holiday", "戴上节日帽，喝碗年糕汤！假期有些店不营业", "晴れ着の帽子にトック一杯！連休は休む店もあります"],
  samil: ["1919년 3월 1일 독립운동을 기억하는 날이에요", "A day to remember the 1919 independence movement", "纪念1919年三一独立运动的日子", "1919年の三・一独立運動を記念する日です"],
  kids: ["풍선 달고 신나게! 가족 나들이로 붐빌 수 있어요", "Balloons up! Family outings can make places busy", "挂上气球！家庭出游多，可能会比较拥挤", "風船を飾ろう！家族連れで混むかも"],
  buddha: ["연등을 걸었어요. 절마다 연등이 환해요", "Lotus lanterns are up — temples glow with lights", "挂起了莲花灯，寺庙灯火通明", "蓮の灯籠を飾りました。お寺が灯りでいっぱい"],
  memorial: ["나라를 위해 희생하신 분들을 기억하는 날이에요. 오전 10시에 사이렌이 울려요", "A day to honor those who gave their lives for the country. A siren sounds at 10 a.m.", "纪念为国牺牲者的日子。上午10点会响起警报", "国のために犠牲になった方々を追悼する日です。午前10時にサイレンが鳴ります"],
  liber: ["1945년 8월 15일 광복을 기념하는 날이에요", "Marks Korea’s liberation on August 15, 1945", "纪念1945年8月15日光复的日子", "1945年8月15日の光復を記念する日です"],
  chu: ["보름달 뜨는 한가위! 송편 빚었어요. 연휴엔 쉬는 가게도 있어요", "Full-moon harvest festival — we made songpyeon. Some shops close for the holiday", "满月中秋！做了松饼。假期有些店不营业", "満月のハンガウィ！ソンピョンを作りました。連休は休む店もあります"],
  gaech: ["고조선 건국을 기념하는 날이에요", "Marks the founding of Gojoseon, Korea’s first kingdom", "纪念古朝鲜建国的日子", "古朝鮮の建国を記念する日です"],
  hangul: ["세종대왕이 만든 한글을 기념해요. 간판 한글도 읽어 볼까요?", "Celebrating the Korean alphabet — try reading some signs!", "纪念世宗大王创制的韩文，试着读读招牌吧？", "世宗大王が作ったハングルの記念日。看板を読んでみる？"],
  spring: ["꽃바람이 살랑살랑 불어요", "A soft, flowery breeze", "春风带着花香", "花の風がそよそよ"], summer: ["바다가 반짝여요. 물 자주 마시고 그늘에서 쉬어 가요", "Sparkling sea — drink water and rest in the shade", "大海闪闪发光，多喝水，在阴凉处休息", "海がキラキラ。水分をとって日陰で休もう"],
  autumn: ["단풍잎이 떨어져요. 걷기 좋은 때예요", "Falling leaves — great for walking", "枫叶飘落，正适合散步", "紅葉が舞っています。歩くのにいい季節"], winter: ["바닷바람이 차요. 따뜻하게 입고 나가요", "The sea wind is cold — dress warm", "海风很冷，穿暖和点再出门", "海風が冷たいです。暖かくして出かけよう"],
  rain: ["부산에 비가 와요. 실내 장소 위주로 가요", "It’s raining in Busan — indoor spots are a good bet", "釜山在下雨，多去室内景点吧", "釜山は雨です。屋内スポット中心がおすすめ"], snow: ["부산에 눈이 와요! 길이 미끄러울 수 있어요", "Snow in Busan! Roads may be slippery", "釜山下雪了！路面可能很滑", "釜山に雪！道が滑りやすいかも"] };
/* 캐릭터 대사: [반말, 존댓말, 영, 중, 일 반말, 일 존댓말]. 나루는 존댓말, 버터 · 해리는 반말(voice.js와 같다). 사투리 쓰지 않음 */
const LINE = { xmas: ["징글벨~ 트리 반짝이는 거 봐!", "트리가 반짝반짝해요. 메리 크리스마스!", "Jingle bells~ look at the tree sparkle!", "叮叮当～快看圣诞树闪闪发光！", "ジングルベル～ツリーがキラキラ！", "ツリーがキラキラしてますね。メリークリスマス！"],
  newyear: ["새해 복 많이 받아! 올해도 많이 다니자", "새해 복 많이 받으세요. 올해도 잘 부탁해요", "Happy New Year! Let’s go lots of places this year", "新年快乐！今年也要多出去走走", "あけおめ！今年もいっぱい出かけよう", "あけましておめでとうございます。今年もよろしくお願いします"],
  seol: ["떡국 먹으면 한 살 더 먹는 거래!", "떡국 한 그릇 드시고 가세요. 새해 복 많이 받으세요", "They say a bowl of tteokguk makes you a year older!", "听说喝了年糕汤就长一岁！", "トックを食べると一つ年をとるんだって！", "トックをどうぞ。新年の福をたくさん受けてくださいね"],
  samil: ["오늘은 삼일절이야. 태극기 달았어", "오늘은 삼일절이에요. 태극기를 달았어요", "It’s March 1st Movement Day — we hung the flag", "今天是三一节，挂上了太极旗", "今日は三・一節。太極旗を掲げたよ", "今日は三・一節です。太極旗を掲げました"],
  kids: ["풍선 하나 줄까? 오늘은 마음껏 놀자!", "오늘은 어린이날이에요. 마음껏 놀아요!", "Want a balloon? Today we play all day!", "要气球吗？今天尽情玩吧！", "風船いる？今日は思いっきり遊ぼう！", "今日はこどもの日です。思いっきり遊びましょう！"],
  buddha: ["연등 색이 참 곱다…", "연등 불빛이 참 고와요", "The lanterns are so pretty…", "莲花灯真好看……", "灯籠の色、きれいだなぁ…", "灯籠の灯り、きれいですね"],
  memorial: ["오늘은 조용히 지내자", "오늘은 조용히 기억하는 날이에요", "Let’s keep it quiet today", "今天我们安静地度过吧", "今日は静かに過ごそう", "今日は静かに追悼する日です"],
  liber: ["광복절이야! 태극기 달았어", "광복절이에요. 태극기를 달았어요", "Liberation Day — the flag is up!", "光复节！挂上了太极旗", "光復節だ！太極旗を掲げたよ", "光復節です。太極旗を掲げました"],
  chu: ["송편 하나 먹어 봐! 오늘 밤 보름달 크대", "송편 드셔 보세요. 오늘 밤 보름달이 떠요", "Try a songpyeon! Big full moon tonight", "尝个松饼吧！今晚月亮又大又圆", "ソンピョン食べてみて！今夜は満月だよ", "ソンピョンをどうぞ。今夜は満月ですよ"],
  gaech: ["오늘은 개천절! 태극기 달았어", "오늘은 개천절이에요. 태극기를 달았어요", "National Foundation Day — the flag is up!", "开天节！挂上了太极旗", "開天節！太極旗を掲げたよ", "開天節です。太極旗を掲げました"],
  hangul: ["가나다라~ 한글 간판 읽어 보자!", "한글날이에요. 간판 한글, 같이 읽어 볼까요?", "Ga-na-da-ra~ let’s read some Hangeul signs!", "가나다라～一起读读韩文招牌吧！", "カナダラ～ハングルの看板、読んでみよう！", "ハングルの日です。看板を一緒に読んでみましょうか？"],
  spring: ["꽃바람 분다~ 산책 가자", "꽃바람이 불어요. 산책하기 좋겠어요", "A flowery breeze~ let’s take a walk", "春风带着花香～去散步吧", "花の風～散歩に行こう", "花の風が吹いてます。散歩日和ですね"],
  summer: ["더워~ 바다 가고 싶다!", "덥네요. 물 자주 드세요", "So hot~ I want the beach!", "好热～想去海边！", "暑い～海行きたい！", "暑いですね。こまめに水を飲んでくださいね"],
  autumn: ["낙엽 밟는 소리 좋다", "걷기 좋은 계절이에요", "Love the crunch of leaves", "踩落叶的声音真好听", "落ち葉の音、いいね", "歩くのにいい季節ですね"],
  winter: ["으, 추워! 목도리 단단히 하자", "바람이 차요. 따뜻하게 입으세요", "Brr, it’s cold! Bundle up", "呜，好冷！围巾围好", "うー、寒い！マフラーしっかり巻こう", "風が冷たいです。暖かくしてくださいね"],
  rain: ["비 온다! 오늘은 실내 코스 어때?", "비가 오네요. 오늘은 실내 위주로 가요", "It’s raining! How about indoor spots today?", "下雨了！今天去室内景点怎么样？", "雨だ！今日は屋内コースはどう？", "雨ですね。今日は屋内中心で行きましょう"],
  snow: ["눈이다! 부산에 눈은 귀한데!", "눈이 와요. 길 미끄러우니 조심하세요", "Snow! That’s rare in Busan!", "下雪了！釜山很少下雪呢！", "雪だ！釜山じゃめずらしい！", "雪ですね。道が滑るので気をつけて"] };
function line(who, k) {
  const c = cur, key = k || (c.wx && c.hol ? pick([c.wx, c.hol]) : c.key), a = LINE[key]; if (!a) return ""; const p = who === "naru", l = lang();
  const t = l === "zh" ? HZ(a[3]) : l === "en" ? a[2] : l === "ja" ? a[p ? 5 : 4] : a[p ? 1 : 0];
  return /[.!?。！？~…]$/.test(t) ? t : t + (l === "zh" || l === "ja" ? "。" : ".");   /* 뒤에 다른 말이 이어 붙으니 문장을 끝맺는다 */ }
const ICON = { xmas: "🎄", newyear: "🌅", seol: "🧧", samil: "🇰🇷", kids: "🎈", buddha: "🏮", memorial: "🕊️", liber: "🇰🇷", chu: "🌕", gaech: "🇰🇷", hangul: "ㄱ", spring: "🌸", summer: "🌊", autumn: "🍁", winter: "❄️", rain: "☔", snow: "☃️" };
/* 알림 띠에 붙는 한 줄: 공휴일(있으면) + 날씨 */
function note() {
  const c = cur, k = c.hol || (c.wx ? "" : c.sea), w = c.wx, T = c.temp != null ? `\u00a0·\u00a0${Math.round(c.temp)}°C` : "";   /* 줄이 꺾여도 "· 4°C"만 따로 떨어지지 않게 */
  const a = k ? `${ICON[k]} ${L4(NAMES[k])} — ${L4(MSG[k])}` : "", b = w ? `${ICON[w]} ${L4(MSG[w])}${T}` : "";
  return { k: c.key, t: [a, b].filter(Boolean).join("\n") || (T ? `${L4(NAMES[c.sea])}${T}` : ""), pv: c.pv ? L4(["미리 보기", "preview", "预览", "プレビュー"]) + " · " + L4(NAMES[c.key]) : "" }; }

/* ================= 음악 ================= */
function song(k, tk) {
  const c = cur, h = c.hol; if (!["intro", "room", "route", "log", "hot"].includes(k)) return k;
  if (h === "xmas") return tk === "night" || tk === "eve" ? (k === "room" ? "silent" : "jingle") : "jingle";
  if (k !== "intro" && k !== "room") return k;
  if (h === "memorial") return "calm"; if (h === "seol") return "seol"; if (h === "newyear") return "newyear";
  if (h === "chu") return "chu"; if (h === "kids") return "kids"; if (h === "buddha") return "lotus"; if (c.wx === "rain" && k === "room") return "rainy";
  return k; }
/* 빗소리: 흩어진 잡음을 낮게 거른다(방 · 인트로에서만, 아주 작게) */
let amb = null;
function rainSound(ctx, on) {
  if (!ctx) return; if (on && !amb) { const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .002 ? 3 : 1);
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; f.type = "bandpass"; f.frequency.value = 1400; f.Q.value = .6; g.gain.setValueAtTime(0, ctx.currentTime); g.gain.linearRampToValueAtTime(.022, ctx.currentTime + 1.5); s.connect(f).connect(g).connect(ctx.destination); s.start(); amb = { s, g }; }
  else if (!on && amb) { const a = amb; amb = null; a.g.gain.cancelScheduledValues(ctx.currentTime); a.g.gain.setValueAtTime(a.g.gain.value, ctx.currentTime); a.g.gain.linearRampToValueAtTime(0, ctx.currentTime + .8); setTimeout(() => { try { a.s.stop(); } catch (e) {} }, 1000); } }
/* 행동: 현충일은 춤 · 빙글 · 통통을 쉬고, 명절은 춤을 더 자주, 비 오면 창밖을 더 자주 본다 */
function acts(L) { const c = cur; if (c.hol === "memorial") { const q = L.filter(k => !["dance", "spin", "bounce", "flap"].includes(k)); return q.length ? q : L; }
  if (FEST.has(c.hol)) return L.concat(L.filter(k => ["dance", "bounce", "sing", "spin"].includes(k))); if (c.wx) return L.concat(L.filter(k => k === "look"), L.filter(k => k === "look")); return L; }

/* ================= 모자 · 우산 ================= */
/* 걷기 그림(10칸)마다 머리 꼭대기 자리를 찾아 둔다: 모자를 그 위에 얹는다 */
const TOP = {};
function scan(who, im) {
  if (!im || !im.width) return; const c = cv(im.width, im.height, g => g.drawImage(im, 0, 0)), d = c.getContext("2d").getImageData(0, 0, im.width, im.height).data, out = [];
  /* 머리 위 깃털(해리) · 지느러미(나루)는 건너뛰고, 폭이 7칸 넘게 넓어지는 첫 줄을 머리 꼭대기로 본다 */
  const on = (n, x, y) => d[(y * im.width + n * 40 + x) * 4 + 3] > 40;
  for (let n = 0; n < 10; n++) { let y0 = -1, xs = []; for (let y = 0; y < 40 && y0 < 0; y++) { let k = 0; for (let x = 0; x < 40; x++) if (on(n, x, y)) k++; if (k >= 7) y0 = y; }
    if (y0 < 0) y0 = 4; for (let x = 0; x < 40; x++) if (on(n, x, y0) || on(n, x, y0 + 1)) xs.push(x);
    out.push(xs.length ? [Math.round((Math.min(...xs) + Math.max(...xs)) / 2), y0] : [20, 4]); } TOP[who] = out; }
const HAT = {
  santa: ["........aaa..", ".......awwwa.", "......arawwa.", ".....arrraa..", "....arrrra...", "...arrrrrra..", "..arrrrrrrra.", ".awwwwwwwwwwa", ".awwwwwwwwwwa", "..aaaaaaaaaa."],
  antler: ["k.k.....k.k", "kkk.....kkk", ".k.......k.", ".kk.....kk.", "..kkkkkkk.."],
  beanie: [".....aaa.....", "....awwwa....", "...aaaaaaa...", "..accccccca..", ".accccccccca.", ".addddddddda.", ".aaaaaaaaaaa."],
  straw: ["......aaaaa......", ".....ayyyyya.....", ".....ayyyyya.....", "..aaarrrrrrraaa..", ".ayyyyyyyyyyyyya.", "..aaaaaaaaaaaaa.."],
  cone: ["...aya...", "....a....", "...aca...", "...aca...", "..acdca..", "..acdca..", ".accdcca.", ".acdcdca.", "accdcdcca", "aaaaaaaaa"],
  bokgeon: ["....aaaaa....", "...abbbbba...", "..abbbbbbba..", ".abbbbbbbbba.", ".abbbbbbbbbaa", ".aaaaaaaaaaba", "...........aa"],
  jobawi: ["...aaaaaaa...", "..abbbbbbba..", ".abpbbbbbpba.", ".abbbbbbbbba.", ".arrrrrrrrra.", "..aaa.r.aaa..", "......r......"],
  gulle: ["....aaaaa....", "...a12345a...", "..a5123451a..", ".a234512345a.", ".abbbbbbbbba.", "..aaaaaaaaa.."]
};
const HP = { a: OL, w: "#fffaf0", r: "#e2475a", k: "#9a5b2c", y: "#f6d27a", b: "#2b2a3c", p: "#ff9ab0", 1: "#e2475a", 2: "#ffdf6b", 3: "#6ab54f", 4: "#4fa8d0", 5: "#ff9ab0" };
/* 캐릭터마다 다른 모자(공휴일은 방 안에서도 쓰고, 계절 모자 · 우산은 바깥(인트로)에서만) */
const WEAR = {
  xmas: { butter: ["santa", {}], haeri: ["antler", {}], naru: ["santa", { r: "#3f9f5a", w: "#ffdf6b" }] },
  seol: { butter: ["jobawi", {}], haeri: ["bokgeon", {}], naru: ["gulle", {}] }, chu: { butter: ["jobawi", { p: "#ffdf6b" }], haeri: ["bokgeon", {}], naru: ["gulle", {}] },
  kids: { butter: ["cone", { c: "#4fa8d0", d: "#ffdf6b" }], haeri: ["cone", { c: "#e2475a", d: "#fffaf0" }], naru: ["cone", { c: "#6ab54f", d: "#ff9ab0" }] },
  winter: { butter: ["beanie", { c: "#e2475a", d: "#b83a3a" }], haeri: ["beanie", { c: "#4fa8d0", d: "#2f78a0" }], naru: ["beanie", { c: "#ffdf6b", d: "#e0a63a" }] },
  summer: { butter: ["straw", {}], haeri: ["straw", { r: "#4fa8d0" }], naru: ["straw", { r: "#6ab54f" }] } };
const UMB = { butter: ["#ffdf6b", "#e0a63a"], haeri: ["#e2475a", "#b83a3a"], naru: ["#58c0b6", "#2f8f88"] };
function wear(G, who, n, x, y, scene) {
  const c = cur, out = scene === "intro", T = TOP[who]; if (!T) return; const [cx, top] = T[n] || [20, 4];
  let w = WEAR[c.hol]; if (!w && out && !c.wx) w = WEAR[c.sea]; if (!w && out && c.wx === "snow") w = WEAR.winter;
  if (w && w[who]) { const [k, p] = w[who], m = HAT[k], hw = m[0].length; pmap(G, x + cx - (hw >> 1), y + top + 2 - m.length + (k === "antler" ? 1 : 0), m, Object.assign({}, HP, p)); }
  if (out && c.wx) umbrella(G, who, x + cx, y + top, c.wx); }
function umbrella(G, who, cx, top, wx) {
  /* 머리 위로 한 뼘 띄운 둥근 우산 + 머리 옆으로 내려와 손에 쥔 대(뚜껑처럼 보이지 않게). 대는 몸 오른쪽 가장자리 */
  const [a, b] = UMB[who], X = cx + 2, Y = top - 17, rx = 14, ry = 8, P = X + 9, hy = top + 21;
  R(G, OL, P - 1, Y + ry, 3, hy - Y - ry + 1); R(G, "#8a5a2e", P, Y + ry, 1, hy - Y - ry);   /* 대: 테두리 있는 나무 대 */
  R(G, OL, P - 3, hy, 5, 3); R(G, "#8a5a2e", P - 2, hy + 1, 3, 1); R(G, OL, P - 4, hy - 2, 2, 3);   /* 손잡이(J) */
  for (let j = 0; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - Math.pow((ry - j) / ry, 2)))); R(G, OL, X - w - 1, Y + j, w * 2 + 3, 1); R(G, j < 2 ? "#fffaf0" : j % 4 === 3 ? b : a, X - w, Y + j, w * 2 + 1, 1); }
  for (let i = -rx; i <= rx; i += 7) { R(G, b, X + i, Y + 3, 1, ry - 2); }   /* 살 */
  for (let i = -rx; i < rx; i += 7) { R(G, OL, X + i, Y + ry + 1, 8, 1); R(G, a, X + i + 1, Y + ry + 1, 6, 1); R(G, OL, X + i + 2, Y + ry + 2, 4, 1); }   /* 물결 모양 가장자리 */
  R(G, OL, X - 1, Y - 3, 3, 3); R(G, b, X, Y - 2, 1, 2);   /* 꼭지 */
  if (wx === "snow") { R(G, "#fffaf0", X - 9, Y, 18, 2); R(G, "#fffaf0", X - 12, Y + 2, 5, 1); }
  else { const t = (Date.now() / 300 | 0) % 6; R(G, "#bfe8f0", X - rx + t * 4, Y + ry + 4 + t % 3, 1, 2); }   /* 우산에서 떨어지는 빗방울 */ }

/* ================= 방: 가구 바꾸기 ================= */
/* 화분(34×52 자리 그대로): 크리스마스 = 트리, 봄 = 벚꽃 가지, 가을 = 단풍, 설날 = 매화 */
function leafy(leaf, dots) { return cv(34, 52, g => {
  const L = (x, y, dx, c) => { for (let i = 0; i < 15; i++) R(g, OL, x + dx * i - 1, y - Math.sin(i / 15 * 2.4) * 13 - 1, 4, 5); for (let i = 0; i < 15; i++) R(g, c, x + dx * i, y - Math.sin(i / 15 * 2.4) * 13, 2, 3); };
  L(17, 26, .95, leaf[0]); L(15, 26, -.95, leaf[0]); L(17, 20, .7, leaf[1]); L(15, 20, -.7, leaf[1]); L(17, 16, .25, leaf[2]); R(g, OL, 14, 18, 5, 19); R(g, "#9a6a3c", 15, 18, 3, 18);
  if (dots) [[3, 17], [8, 12], [27, 13], [30, 18], [12, 6], [21, 4], [17, 1], [24, 9], [6, 21], [26, 22]].forEach(([x, y], i) => { R(g, OL, x - 1, y - 1, 4, 4); R(g, dots[i % dots.length], x, y, 2, 2); });
  A.box(g, 5, 34, 22, 17, "#58b4b0", "#8fdad2", "#2f8f88"); R(g, "#f4e7c4", 6, 40, 20, 2); R(g, "#5d3013", 8, 35, 16, 2); }); }
function tree() { return cv(34, 52, g => {
  const tier = (ty, h, k, c) => { for (let y = 0; y < h; y++) { const hw = Math.round((y + 2) * k); R(g, OL, 17 - hw - 1, ty + y, hw * 2 + 2, 1); R(g, y % 3 ? c : "#3f8f4f", 17 - hw, ty + y, hw * 2, 1); } R(g, OL, 17 - Math.round((h + 1) * k) - 1, ty + h, Math.round((h + 1) * k) * 2 + 2, 1); };
  tier(6, 10, .75, "#4fae5c"); tier(13, 11, .95, "#4aa557"); tier(21, 12, 1.2, "#43994f");
  pmap(g, 13, 0, ["..a..", ".aya.", "ayyya", ".aya.", "a...a"], { a: OL, y: "#ffdf6b" });
  [[15, 10, "#e2475a"], [20, 14, "#ffdf6b"], [11, 18, "#4fa8d0"], [22, 20, "#e2475a"], [14, 24, "#ffdf6b"], [8, 28, "#e2475a"], [25, 27, "#4fa8d0"], [18, 30, "#ffdf6b"]].forEach(([x, y, c]) => { R(g, c, x, y, 2, 2); R(g, "#fffaf0", x, y, 1, 1); });
  for (let i = 0; i < 9; i++) R(g, "#fffaf0", 9 + i * 2, 17 + i % 2 + (i > 4 ? 1 : 0), 1, 1);
  R(g, OL, 14, 33, 6, 4); R(g, "#8f5228", 15, 33, 4, 3);
  A.box(g, 6, 36, 22, 15, "#e2475a", "#f58a73", "#a8342a"); R(g, "#ffdf6b", 7, 41, 20, 2); }); }
/* 귤 상자(18×17): 크리스마스 = 선물 상자, 설날 · 추석 = 보자기 선물, 여름 = 수박 */
const gifts = () => cv(18, 17, g => { A.box(g, 0, 6, 11, 11, "#e2475a", "#f58a73", "#a8342a"); R(g, "#ffdf6b", 5, 6, 2, 11); R(g, "#ffdf6b", 0, 10, 11, 2); pmap(g, 2, 2, ["a...a", "aa.aa", ".aaa."], { a: "#ffdf6b" }); A.box(g, 9, 9, 9, 8, "#4fa8d0", "#a5dcf0", "#2f78a0"); R(g, "#fffaf0", 13, 9, 1, 8); R(g, "#fffaf0", 9, 12, 9, 1); R(g, "#fffaf0", 12, 6, 3, 3); });
const bojagi = (a, b) => cv(18, 17, g => { A.box(g, 1, 6, 16, 11, a, b, OL); R(g, b, 3, 8, 12, 1); pmap(g, 4, 0, ["aa....aa", "aba..aba", ".abaaba.", "..abba..", ".abbbba.", "aaaaaaaa"], { a: OL, b }); R(g, "#ffdf6b", 8, 11, 2, 2); });
const melon = () => cv(18, 17, g => { disc(g, OL, 9, 6, 7, 6); disc(g, "#3f9f5a", 9, 6, 6, 5); for (let i = -4; i <= 4; i += 3) R(g, "#205f34", 9 + i, 2, 1, 8); R(g, "#8fdc7a", 6, 3, 2, 1); A.box(g, 0, 8, 18, 9, "#c98248", "#e9ae74", "#8f5228"); R(g, "#8f5228", 1, 12, 16, 1); R(g, OL, 4, 9, 1, 8); R(g, OL, 13, 9, 1, 8); });
/* 튜브(34×30): 겨울에는 따뜻한 난로 */
const stove = () => cv(34, 30, g => { R(g, OL, 15, 0, 4, 8); R(g, "#7c8f98", 16, 0, 2, 8); disc(g, OL, 17, 17, 11, 11); disc(g, "#5d6b75", 17, 17, 10, 10); disc(g, "#7c8f98", 15, 15, 6, 6); A.box(g, 11, 15, 13, 8, "#ff9d3c", "#ffdf6b", "#e2503e"); R(g, OL, 9, 27, 4, 3); R(g, OL, 21, 27, 4, 3); });
/* 탁자 위 한 상 */
const MEAL = {
  xmas: cv(15, 11, g => { A.box(g, 1, 4, 13, 7, "#fffaf0", "#ffffff", "#e4dcc8"); R(g, "#e2475a", 2, 4, 11, 2); R(g, "#ff9ab0", 2, 7, 11, 1); R(g, "#e2475a", 4, 2, 2, 2); R(g, "#e2475a", 9, 2, 2, 2); R(g, "#ffdf6b", 7, 0, 1, 3); }),
  seol: cv(15, 9, g => { disc(g, OL, 7, 4, 7, 4); disc(g, "#fffaf0", 7, 3, 6, 2); [[3, 3], [6, 2], [9, 3], [5, 4], [10, 4]].forEach(([x, y]) => R(g, "#f4ecd8", x, y, 2, 1)); R(g, "#ffdf6b", 6, 3, 3, 1); R(g, "#3f9f5a", 8, 2, 2, 1); A.box(g, 3, 6, 9, 3, "#2f8f88", "#58c0b6"); }),
  chu: cv(15, 8, g => { disc(g, OL, 7, 5, 7, 3); disc(g, "#fffaf0", 7, 5, 6, 2); [[3, "#fffaf0"], [6, "#ff9ab0"], [9, "#8fd06a"], [5, "#f6d27a"]].forEach(([x, c], i) => { R(g, OL, x - 1, 1 + (i > 2 ? 1 : 0), 5, 3); R(g, c, x, 1 + (i > 2 ? 1 : 0), 3, 2); }); }),
  summer: cv(11, 16, g => { disc(g, OL, 5, 7, 5, 5); disc(g, "#fffaf0", 5, 6, 4, 4); R(g, "#8a3a2a", 3, 3, 5, 2); R(g, "#f6d27a", 2, 6, 2, 1); R(g, "#8fd06a", 7, 6, 2, 1); A.box(g, 1, 10, 9, 6, "#bfe8f0", "#ffffff", "#8ed3e6"); })
};
function obj(id) { const c = cur, h = c.hol;
  if (id === "plant") return h === "xmas" ? tree() : h === "seol" ? leafy(["#5a7a3c", "#6f8f4a", "#8fa860"], ["#fffaf0", "#ff9ab0"]) : c.sea === "spring" && !h ? leafy(["#5f9e4a", "#79bf5c", "#8fd06a"], ["#ffc0d0", "#ff9ab0", "#fffaf0"]) : c.sea === "autumn" && !h ? leafy(["#c9502e", "#e2803a", "#f2b040"]) : null;
  if (id === "crate") return h === "xmas" ? gifts() : h === "seol" ? bojagi("#e2475a", "#ff9ab0") : h === "chu" ? bojagi("#4f7fd0", "#a5c8f0") : c.sea === "summer" && !h ? melon() : null;
  if (id === "tube") return c.sea === "winter" && !["xmas"].includes(h) || h === "newyear" || h === "seol" ? stove() : null;
  return null; }
function meal(tk) { const c = cur, h = c.hol; if (h === "xmas" && tk !== "morning") return MEAL.xmas; if (h === "seol" || h === "newyear" && tk === "morning") return MEAL.seol; if (h === "chu") return MEAL.chu; if (!h && c.sea === "summer" && (tk === "pm" || tk === "am")) return MEAL.summer; return null; }

/* ================= 방: 벽 장식 · 줄전구 · 창밖 ================= */
const TAEGUK = ["aaaaaaaaaaaaa", "awkkwwwwwkkwa", "awwwwrrrwwwwa", "awwwrrrrrwwwa", "awwwbbbbbwwwa", "awwwwbbbwwwwa", "awkkwwwwwkkwa", "aaaaaaaaaaaaa"], TP = { a: OL, w: "#fffaf0", k: "#2b2a3c", r: "#d8323e", b: "#2f5fb8" };
function flagPole(g, x, y, h, low) { R(g, OL, x, y, 1, h); R(g, "#ffdf6b", x - 1, y - 2, 3, 2); pmap(g, x + 1, y + (low ? 8 : 1), TAEGUK, TP); }
const SOCK = [".aaaa.", ".awwa.", ".arra.", ".arra.", ".arraa", "arrrra", "aaaaa."], PUCH = ["..yy..", ".a..a.", "accca.", "acdcca", "acccca", ".aaaa."];
const JAMO = [["aaa", "..a", "..a"], ["a..", "a..", "aaa"], ["aaa", "a..", "aaa"], ["aaa", "aaa", "aaa"], ["aaa", "a.a", "aaa"], ["a.a", "aaa", "aaa"], [".a.", "a.a", "a.a"], [".a.", "a.a", ".a."]];   /* ㄱ ㄴ ㄷ ㄹ ㅁ ㅂ ㅅ ㅇ (아주 작게) */
/* 벽 줄전구 자리에: 크리스마스 = 빨강 · 초록 · 금색, 부처님오신날 = 연등, 한글날 = 자모 카드, 설날 · 추석 = 청사초롱. 그렸으면 true */
function bulbs(g, ox, oy, T, lamp) {
  const h = cur.hol; if (!["xmas", "buddha", "hangul", "seol", "chu", "newyear", "kids"].includes(h)) return false;
  for (let i = 0; i < 14; i++) { const x = 8 + i * 14.6 - ox | 0, y = 11 + Math.round(Math.abs(Math.sin(i * 1.57)) * 3) - oy;
    if (h === "xmas" || h === "newyear") { const c = h === "xmas" ? ["#e2475a", "#4fbf6a", "#ffdf6b"][i % 3] : ["#ffdf6b", "#fff3b0", "#ffc0d8"][i % 3], on = Math.sin(T * 2.2 + i * 2.1) > -.6; if (on) { g.globalAlpha = .3; disc(g, c, x + 1, y + 1, 4, 4); g.globalAlpha = 1; } R(g, OL, x, y - 2, 2, 1); R(g, on ? c : "#8f6a3c", x, y - 1, 2, 3); R(g, on ? "#fffbe0" : "#b08850", x, y - 1, 1, 1); }
    else if (h === "buddha") { const c = ["#ff9ab0", "#ffdf6b", "#8fd06a", "#ffb3a6"][i % 4]; R(g, OL, x + 1, y - 4, 1, 3); if (lamp) { g.globalAlpha = .28; disc(g, c, x + 2, y + 3, 6, 6); g.globalAlpha = 1; } R(g, OL, x - 1, y - 1, 6, 7); R(g, c, x, y, 4, 5); R(g, "#fffaf0", x + 1, y + 1, 1, 2); R(g, "#3f9f5a", x, y + 5, 4, 1); R(g, "#ffdf6b", x + 1, y + 6, 1, 2); }
    else if (h === "seol" || h === "chu") { if (i % 2) continue; R(g, OL, x + 1, y - 4, 1, 3); if (lamp) { g.globalAlpha = .28; disc(g, "#ffd98a", x + 2, y + 3, 6, 6); g.globalAlpha = 1; } R(g, OL, x - 1, y - 1, 6, 8); R(g, "#3f63c8", x, y, 4, 3); R(g, "#d8323e", x, y + 3, 4, 3); R(g, "#ffdf6b", x, y + 2, 4, 1); R(g, "#ffdf6b", x + 1, y + 7, 2, 2); }
    else if (h === "kids") { const c = ["#e2475a", "#4fa8d0", "#ffdf6b", "#6ab54f"][i % 4]; R(g, OL, x - 1, y - 2, 4, 1); pmap(g, x - 1, y - 1, ["accca", "accca", ".aca.", "..a.."], { a: OL, c }); }
    else if (h === "hangul") { if (i % 2) continue; R(g, OL, x - 1, y - 2, 7, 7); R(g, "#fffaf0", x, y - 1, 5, 5); pmap(g, x + 1, y, JAMO[(i >> 1) % JAMO.length], { a: "#2f5fb8" }); } }
  return true; }
/* 꾸밈 물건(벽 · 우산꽂이 · 소파): 자리[아래 y, 그리기] 목록 */
function items(g, ox, oy, T) {
  const c = cur, h = c.hol, L = [];
  if (h === "xmas") L.push([86, () => [152, 166, 180].forEach((x, i) => { R(g, "#c98248", x - ox, 66 - oy, 1, 2); pmap(g, x - 2 - ox, 68 - oy + (i % 2), SOCK, { a: OL, w: "#fffaf0", r: ["#e2475a", "#3f9f5a", "#e2475a"][i] }); })]);
  if (h === "seol" || h === "chu") L.push([86, () => [20, 34, 48].forEach((x, i) => pmap(g, x - ox, 67 - oy + (i % 2), PUCH, { a: OL, y: "#ffdf6b", c: ["#e2475a", "#ff9ab0", "#4f7fd0"][i], d: "#ffdf6b" }))]);
  if (FLAG.has(h)) L.push([107.5, () => flagPole(g, 82 - ox, 58 - oy, 30, h === "memorial")]);
  if (h === "kids") L.push([284, () => [[64, 250, "#e2475a"], [74, 244, "#4fa8d0"], [83, 252, "#ffdf6b"]].forEach(([x, y, col], i) => { const b = Math.round(Math.sin(T * 1.6 + i * 2) * 1.5), X = x - ox, Y = y - oy + b; for (let k = 0; k < 284 - y - 12; k += 2) R(g, "#f4e7c4", X + 3 + Math.round(Math.sin(k * .3 + i) * .6), Y + 12 + k, 1, 2); disc(g, OL, X + 3, Y + 4, 5, 6); disc(g, col, X + 3, Y + 4, 4, 5); R(g, "#fffaf0", X + 1, Y + 1, 1, 2); R(g, col, X + 2, Y + 10, 3, 2); })]);
  if (c.wx === "rain") L.push([108, () => { g.globalAlpha = .45; disc(g, "#8ed3e6", 84 - ox, 109 - oy, 10, 2); g.globalAlpha = 1; const p = (T * 1.2) % 1; R(g, "#8ed3e6", 81 - ox, 100 + p * 8 - oy | 0, 1, 2); const q = (T * .9 + .5) % 1; g.globalAlpha = 1 - q; disc(g, "#d4f8f8", 84 - ox, 109 - oy, 2 + q * 7 | 0, 1); g.globalAlpha = 1; }]);
  if (h === "xmas") L.push([378.5, () => { const s = (T * 3 | 0) % 8; [[15, 336], [20, 340], [11, 344], [22, 346], [14, 350], [26, 353]].forEach(([x, y], i) => { if ((i + s) % 4 === 0) { R(g, "#fffbe0", x + 6 - ox, y - oy, 1, 1); } }); }]);   /* 트리 반짝 */
  return L; }
/* 창밖 날씨: (x, y) = 창틀 왼쪽 위. 안쪽은 (x+5, y+5)부터 36 × 35 */
function win(g, x, y, i, T, tk) {
  const c = cur, X = x + 5, Y = y + 5, w = 36, hh = 35, h = c.hol;
  g.save(); g.beginPath(); g.rect(X, Y, w, hh); g.clip();
  if (h === "chu" && (tk === "eve" || tk === "night")) { g.globalAlpha = .3; disc(g, "#fff3c0", X + 10, Y + 9, 8, 8); g.globalAlpha = 1; disc(g, "#fff3c0", X + 10, Y + 9, 5, 5); R(g, "#f0dc9a", X + 8, Y + 8, 2, 1); }
  if (h === "newyear" && tk === "night") { const p = (T * .5 + i * .4) % 1; if (p < .6) { g.globalAlpha = 1 - p / .6; const r = p * 16; for (let k = 0; k < 10; k++) { const a = k / 10 * 6.283; R(g, ["#ffdf6b", "#ff7a8a", "#7df0ff"][k % 3], X + 18 + Math.cos(a) * r, Y + 10 + Math.sin(a) * r, 1, 1); } g.globalAlpha = 1; } }
  if (c.wx === "rain") { g.fillStyle = tk === "night" ? "rgba(40,50,70,.4)" : "rgba(92,102,124,.62)"; g.fillRect(X, Y, w, hh); g.fillStyle = "#d4f8f8"; for (let k = 0; k < 14; k++) { const p = (T * 1.6 + k * .137) % 1; g.globalAlpha = .7; g.fillRect(X + (k * 7 + i * 3) % w - p * 3, Y + p * (hh + 6) - 6, 1, 4); } g.globalAlpha = .8; [[6, 8], [27, 14], [14, 24], [31, 28]].forEach(([a, b], k) => R(g, "#e8fbff", X + a, Y + (b + T * (2 + k)) % hh, 1, 2)); g.globalAlpha = 1; }
  else if (c.wx === "snow" || h === "xmas") { for (let k = 0; k < 12; k++) { const p = (T * .18 + k * .083) % 1; R(g, "#ffffff", X + ((k * 11 + i * 5) % w) + Math.sin(T + k) * 2, Y + p * hh, k % 3 ? 1 : 2, k % 3 ? 1 : 2); } R(g, "#ffffff", X, Y + hh - 2, w, 2); }
  else if (c.sea === "spring" && !h) { for (let k = 0; k < 5; k++) { const p = (T * .2 + k * .2) % 1; R(g, "#ffb3c6", X + ((k * 13 + i * 7) % w) + p * 10, Y + p * hh, 2, 1); } }
  else if (c.sea === "autumn" && !h) { for (let k = 0; k < 4; k++) { const p = (T * .16 + k * .25) % 1; R(g, ["#e2803a", "#c9502e", "#f2b040"][k % 3], X + ((k * 17 + i * 9) % w) + Math.sin(T * 2 + k) * 3, Y + p * hh, 2, 2); } }
  g.restore();
  if (c.wx === "snow" || h === "xmas") { R(g, "#ffffff", x + 3, y + 40, w + 4, 1); R(g, "#eef6ff", x + 2, y + 41, w + 6, 1); } }

/* ================= 인트로(바깥) ================= */
/* 하늘: 비 · 눈 오면 흐리게, 추석 밤엔 큰 보름달, 설날엔 방패연, 어린이날엔 풍선, 새해 밤엔 불꽃 */
let fw = [];
/* 비 · 눈 오는 날 도시 · 바다를 살짝 흐리게(바닷길과 캐릭터는 그대로) */
function introVeil(g, I, oy, W) { const c = cur; if (!c.wx) return; g.fillStyle = c.wx === "snow" ? "rgba(200,206,220,.22)" : "rgba(60,72,95,.26)"; g.fillRect(0, -oy - I.UP, W, I.PY - 26 + I.UP); }
function introSky(g, I, oy, T, W, tk, sx, sy) {
  const c = cur, h = c.hol, HZ = I.HZ;
  if (c.wx) { g.fillStyle = c.wx === "snow" ? "rgba(160,168,185,.62)" : "rgba(88,100,122,.66)"; g.fillRect(0, -oy - I.UP, W, HZ + I.UP + 4);
    const cl = c.wx === "snow" ? ["#c9ccd6", "#b3b8c6"] : ["#7f8798", "#6a7284"]; for (let k = 0; k < 7; k++) { const x = ((T * (2 + k % 3) + k * 61) % (W + 80)) - 40 | 0, y = 18 + (k % 3) * 22 + (k * 13) % 17 - oy; disc(g, cl[k % 2], x, y, 26 + (k % 3) * 8, 8 + k % 3 * 2); disc(g, cl[(k + 1) % 2], x + 18, y + 4, 18, 6); } }
  if (h === "chu" && (tk === "eve" || tk === "night")) { const nt = tk === "night" && sx != null, x = nt ? sx : W * .24 | 0, y = nt ? sy - oy : HZ - 92 - oy;   /* 밤에는 원래 달을 크게 덮는다(달이 둘이 되지 않게) */ [24, 18, 13].forEach((r, k) => { g.globalAlpha = .1 + k * .05; disc(g, "#fff3c0", x, y, r, r); }); g.globalAlpha = 1; disc(g, "#fff6cf", x, y, 10, 10); R(g, "#efe0a0", x - 4, y - 2, 3, 2); R(g, "#efe0a0", x + 3, y + 3, 2, 2); }
  if (h === "seol") [[.18, 62, 0], [.7, 78, 2]].forEach(([fx, fy, p]) => { const x = W * fx + Math.sin(T * .6 + p) * 4 | 0, y = HZ - fy + Math.cos(T * .8 + p) * 3 - oy | 0; for (let k = 0; k < 14; k++) R(g, "#fffaf0", x + 4 + Math.round(Math.sin(T * 2 + k * .5 + p) * 2), y + 11 + k, 1, 1); R(g, OL, x - 1, y - 1, 11, 13); R(g, "#fffaf0", x, y, 9, 11); disc(g, OL, x + 4, y + 5, 2, 2); R(g, "#d8323e", x, y, 9, 2); R(g, "#2f5fb8", x, y + 9, 9, 2); R(g, OL, x + 4, y, 1, 11); });
  if (h === "kids") for (let k = 0; k < 5; k++) { const p = (T * .05 + k * .2) % 1, x = (k * 41 + 17) % W + Math.sin(T + k) * 4 | 0, y = HZ + 20 - p * (HZ + 60) - oy | 0, col = ["#e2475a", "#4fa8d0", "#ffdf6b", "#6ab54f", "#ff9ab0"][k]; disc(g, OL, x, y, 4, 5); disc(g, col, x, y, 3, 4); R(g, "#fffaf0", x - 1, y - 2, 1, 1); for (let j = 0; j < 8; j += 2) R(g, "#fffaf0", x + (j % 4 ? 1 : 0), y + 6 + j, 1, 2); }
  if (h === "newyear" && (tk === "eve" || tk === "night")) { if (fw.length < 2 && Math.random() < .02) fw.push({ x: W * (.15 + Math.random() * .7), y: HZ - 50 - Math.random() * 30, t: 0, c: pick(["#ffdf6b", "#ff7a8a", "#7df0ff", "#c9a0ff"]) });
    fw = fw.filter(f => (f.t += 1 / 60) < 1.6); fw.forEach(f => { const q = f.t / 1.6, r = 26 * (1 - Math.pow(1 - q, 3)); g.globalAlpha = Math.max(0, 1 - q); for (let k = 0; k < 18; k++) { const a = k / 18 * 6.283; R(g, k % 2 ? f.c : "#fff6d0", f.x + Math.cos(a) * r, f.y + Math.sin(a) * r + q * q * 8 - oy, 2, 2); } g.globalAlpha = 1; }); }
}
/* 바닷길: 가로등 사이 줄 장식 · 태극기 · 풍선 · 눈 덮인 난간 · 물웅덩이 */
function introFront(g, I, oy, T, W, tk) {
  const c = cur, h = c.hol, PY = I.PY, x0 = (W * .1 | 0) + 7, x1 = (W * .88 | 0) + 7, y0 = PY - 33 - oy, lit = tk === "eve" || tk === "night";
  const str = (n, f) => { for (let k = 0; k <= 40; k++) { const p = k / 40; R(g, "#5b4334", x0 + (x1 - x0) * p, y0 + Math.sin(p * Math.PI) * 7, 1, 1); } for (let k = 1; k < n; k++) { const p = k / n; f(x0 + (x1 - x0) * p | 0, y0 + Math.sin(p * Math.PI) * 7 + 1 | 0, k); } };
  if (h === "xmas" || h === "newyear") str(16, (x, y, k) => { const col = h === "xmas" ? ["#e2475a", "#4fbf6a", "#ffdf6b"][k % 3] : ["#ffdf6b", "#fff3b0", "#ffc0d8"][k % 3], on = Math.sin(T * 2.4 + k * 1.9) > -.5; if (on && lit) { g.globalAlpha = .3; disc(g, col, x, y + 2, 3, 3); g.globalAlpha = 1; } R(g, on ? col : "#8f6a3c", x - 1, y, 2, 3); });
  else if (h === "seol" || h === "chu") str(7, (x, y) => { if (lit) { g.globalAlpha = .28; disc(g, "#ffd98a", x, y + 4, 6, 6); g.globalAlpha = 1; } R(g, OL, x - 3, y, 7, 9); R(g, "#3f63c8", x - 2, y + 1, 5, 3); R(g, "#d8323e", x - 2, y + 4, 5, 3); R(g, "#ffdf6b", x - 2, y + 3, 5, 1); R(g, "#ffdf6b", x - 1, y + 9, 2, 2); });
  else if (h === "buddha") str(11, (x, y, k) => { const col = ["#ff9ab0", "#ffdf6b", "#8fd06a", "#ffb3a6"][k % 4]; if (lit) { g.globalAlpha = .3; disc(g, col, x, y + 4, 6, 6); g.globalAlpha = 1; } R(g, OL, x - 3, y + 1, 7, 7); R(g, col, x - 2, y + 2, 5, 5); R(g, "#fffaf0", x - 1, y + 3, 1, 2); R(g, "#3f9f5a", x - 2, y + 7, 5, 1); });
  else if (h === "kids") str(9, (x, y, k) => { const col = ["#e2475a", "#4fa8d0", "#ffdf6b", "#6ab54f"][k % 4]; pmap(g, x - 2, y, ["accca", "accca", ".aca.", "..a.."], { a: OL, c: col }); });
  if (FLAG.has(h)) [x0 - 1, x1 - 1].forEach(x => pmap(g, x + 3, PY - 50 + (h === "memorial" ? 9 : 0) - oy, TAEGUK, TP));
  if (h === "xmas") [x0, x1].forEach(x => { disc(g, OL, x, PY - 20 - oy, 4, 4); disc(g, "#3f9f5a", x, PY - 20 - oy, 3, 3); disc(g, OL, x, PY - 20 - oy, 1, 1); R(g, "#e2475a", x - 1, PY - 17 - oy, 3, 2); });
  if (c.wx === "snow" || h === "xmas") { R(g, "#ffffff", 0, PY - 12 - oy, W, 1); R(g, "#ffffff", (W * .56 | 0) + 1, PY - 3 - oy, 32, 1); [x0, x1].forEach(x => R(g, "#ffffff", x - 5, PY - 37 - oy, 10, 1)); }
  if (c.wx === "rain") { g.fillStyle = "rgba(40,55,80,.16)"; g.fillRect(0, PY - 20 - oy, W, I.h); [[.18, 30], [.52, 40], [.8, 24]].forEach(([fx, dy], k) => { const x = W * fx | 0, y = PY + dy - oy; g.globalAlpha = .5; disc(g, "#9fc4d8", x, y, 9, 2); const q = (T * .8 + k * .37) % 1; g.globalAlpha = (1 - q) * .8; disc(g, "#e8fbff", x, y, 2 + q * 8 | 0, 1); g.globalAlpha = 1; }); }
}
/* 하늘에서 내리는 것: 비 · 눈 · 벚꽃 · 단풍. 그렸으면 true(원래 동백 꽃잎은 그리지 않는다) */
let P = [], PK = "";
function fx(g, oy, dt, W, HH, T) {
  const c = cur, k = c.wx || (c.hol === "xmas" ? "snow" : c.hol ? "" : c.sea === "spring" ? "cherry" : c.sea === "autumn" ? "leaf" : ""); if (!k) return false;
  if (PK !== k + W) { PK = k + W; const n = { rain: 70, snow: 46, cherry: 18, leaf: 14 }[k]; P = Array.from({ length: n }, () => ({ x: Math.random() * W, y: Math.random() * HH, v: k === "rain" ? 230 + Math.random() * 80 : k === "snow" ? 14 + Math.random() * 16 : 12 + Math.random() * 12, p: Math.random() * 6, s: Math.random() < .3 ? 2 : 1, c: pick(k === "leaf" ? ["#e2803a", "#c9502e", "#f2b040"] : ["#ffc0d0", "#ff9ab0", "#fff0f4"]) })); }
  g.fillStyle = "#dff3ff";
  P.forEach(p => { p.y += p.v * dt;
    if (k === "rain") { p.x -= p.v * .18 * dt; if (p.y > HH || p.x < -4) { p.y = -8; p.x = Math.random() * (W + 40); } g.globalAlpha = .55; g.fillRect(p.x | 0, p.y | 0, 1, 5); g.fillRect(p.x - 1 | 0, p.y + 4 | 0, 1, 2); }
    else { p.x += Math.sin(T * (k === "snow" ? .9 : 1.4) + p.p) * (k === "snow" ? 6 : 10) * dt + (k === "snow" ? 0 : 5 * dt); if (p.y > HH) { p.y = -4; p.x = Math.random() * W; }
      g.globalAlpha = 1; if (k === "snow") R(g, "#ffffff", p.x, p.y, p.s, p.s); else { R(g, p.c, p.x, p.y, 2, k === "leaf" ? 2 : 1); R(g, k === "leaf" ? "#8a3a20" : "#fffaf0", p.x + (Math.sin(T * 3 + p.p) > 0 ? 1 : 0), p.y + 1, 1, 1); } } });
  g.globalAlpha = 1; return true; }

/* ================= 미리 보기 ================= */
function preview() { pv = PV[(PV.indexOf(pv) + 1) % PV.length]; P = []; PK = ""; apply(); return cur; }

return { get now() { return cur; }, on: f => subs.push(f), scan, wear, obj, meal, bulbs, items, win, introSky, introVeil, introFront, fx, song, rainSound, acts, line, note, preview, holiday, L4, NAMES, MSG, ICON };
})();
