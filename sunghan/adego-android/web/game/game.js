/* 어데GO 게임 층(v110): 인트로(부산 바닷길) → 여행자의 방 → 캐릭터와 대화로 추천 경로 → 지도에서 캐릭터가 길 설명 → 문으로 나가기
   - 계산 · 자료는 원래 앱 것을 그대로 쓴다. 여기서는 앱의 고르기 단추를 대신 누르고, 결과(resultModel)를 받아 보여 줄 뿐이다
   - 앱과 잇는 손잡이: window.ADG_APP (tools/add_game.py가 app.js에 넣는다)
   - 그림은 art.js, 걷기 그림은 sprites/*.png(한 칸 40×40, 10칸). window.ADG_SPR에 들어 있다 */
(() => {
"use strict";
const A = window.ADG_ART, APP = window.ADG_APP, SPR = window.ADG_SPR, { R, cv } = A, TH = window.ADG_THEME;   /* v111 계절 · 날씨 · 공휴일(theme.js) */
const $ = id => document.getElementById(id), H = document.documentElement, B = document.body, N = window.AdeApp || null;
const HZ = s => window.ADG_HANT ? ADG_HANT.t(s) : s;   /* 번체(대만): help.js */
const M = (ko, en, zh, ja) => state.lang === "zh" ? HZ(zh) : state.lang === "ja" ? ja : state.lang === "en" ? en : ko, L4 = a => M(...a);
const E = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
const wait = ms => new Promise(r => setTimeout(r, ms)), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), pick = a => a[Math.random() * a.length | 0];
const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAME = { butter: ["버터", "Butter", "黄油", "バター"], haeri: ["해리", "Haeri", "海莉", "ヘリ"], naru: ["나루", "Naru", "娜鲁", "ナル"] }, nm = w => L4(NAME[w]), { vo, talk } = window.ADG_VOICE, RG = window.ADG_REGION;
const IDS = ["butter", "haeri", "naru"];
let me = IDS.includes(ls("adgMe")) ? ls("adgMe") : "butter";
const guideId = () => ["naru", "haeri"].find(x => x !== me), logId = () => ["haeri", "butter"].find(x => x !== me && x !== guideId());

/* 대사는 voice.js(캐릭터마다 말투가 다르다), 행동 · 물건 반응은 life.js */
/* ================= 화면 틀 ================= */
const root = document.createElement("div"); root.id = "g"; root.innerHTML = `<canvas id="g-cv"></canvas><div id="g-tags"></div><div id="g-bub"></div><div id="g-hud"></div><div id="g-title"></div><button type="button" id="g-act" hidden></button><div id="g-joy" hidden><i></i></div>`;
const dl = document.createElement("div"); dl.id = "g-dlg"; dl.hidden = true;
dl.innerHTML = `<div class="gd-scroll" hidden></div><div class="gd-box" role="dialog" aria-modal="true"><div class="gd-main"><p class="gd-tx" aria-live="polite"></p><div class="gd-ch"></div><span class="gd-nx" aria-hidden="true"></span></div><div class="gd-face"><canvas width="40" height="40"></canvas><b></b></div></div>`;
const iris = document.createElement("canvas"); iris.id = "g-iris"; iris.hidden = true;
B.append(root, dl, iris); H.classList.add("g-on");
const cvs = $("g-cv"), g = cvs.getContext("2d"), tags = $("g-tags"), hud = $("g-hud"), title = $("g-title"), act = $("g-act"), joy = $("g-joy");
let W = 195, HH = 422, S = 2, scene = "", tk = A.when(), T = 0;
const img = {}, lit = {}, sil = {}; IDS.forEach(k => { img[k] = new Image(); img[k].onload = () => { sil[k] = A.grade(img[k], "#000000"); TH.scan(k, img[k]); dress(); }; img[k].src = SPR[k]; });
/* 바깥에서는 캐릭터도 그 시간의 빛을 받는다 */
function dress() { IDS.forEach(k => { if (img[k].width) lit[k] = A.grade(img[k], A.SKY[tk].tint); }); }
/* ---------- 시간대: 휴대폰 시계를 따라 저절로 바뀐다. 시간 단추(인트로) · 시계(방) · 해를 누르면 다른 시간을 미리 본다 ---------- */
const TN = { morning: ["아침", "Sunrise", "早晨", "朝"], am: ["오전", "Morning", "上午", "午前"], pm: ["오후", "Afternoon", "下午", "午後"], eve: ["저녁", "Evening", "傍晚", "夕方"], night: ["밤", "Night", "夜晚", "夜"] };
const TM = { morning: ["아침 햇살이 바다 위로 번져요", "Morning light spreads over the sea", "晨光洒在海面上", "朝の光が海に広がります"], am: ["맑은 오전, 나서기 좋은 때예요", "A clear morning, good for heading out", "晴朗的上午，正适合出门", "さわやかな午前、出かけるのにぴったり"], pm: ["나른한 오후 햇살이 들어요", "Lazy afternoon sun pours in", "慵懒的午后阳光照进来", "のんびりした午後の日差しです"], eve: ["노을이 지고 불이 하나둘 켜져요", "The sun sets and the lights come on", "夕阳西下，灯光一盏盏亮起", "夕日が沈み、明かりがともります"], night: ["별이 뜬 부산의 밤이에요", "A starry night in Busan", "繁星点点的釜山之夜", "星が輝く釜山の夜です"] };
const TMW = { rain: { d: ["창밖에 빗소리가 들려요", "You can hear the rain outside", "窗外传来雨声", "窓の外から雨の音が聞こえます"], n: ["비 내리는 부산, 불빛이 번져요", "Rainy Busan, the city lights blur", "雨中的釜山，灯光朦胧", "雨の釜山、明かりがにじみます"] }, snow: { d: ["창밖에 눈이 내려요", "Snow is falling outside", "窗外下着雪", "窓の外は雪です"], n: ["눈 내리는 부산의 밤이에요", "A snowy night in Busan", "下雪的釜山之夜", "雪の降る釜山の夜です"] } };
let pin = false, snap = null, snapA = 0, TIN = {}; const ban = document.createElement("div"); ban.id = "g-ban"; ban.hidden = true; root.appendChild(ban);
function setTk(k) {
  if (k === tk) return; if (!CALM && !root.hidden && cvs.width) { snap = cv(W, HH, q => q.drawImage(cvs, 0, 0)); snapA = 1; }   /* 앞 장면 위로 새 빛이 서서히 든다 */
  tk = k; H.dataset.tk = k; dress(); if (scene === "intro" || IN) IN = A.intro(W, HH, tk); base(); paintTitle(); hud._h = ""; paintHud(); bars(); if (!root.hidden) banner(); }
function nextTk() { const k = A.TIMES[(A.TIMES.indexOf(tk) + 1) % A.TIMES.length]; pin = k !== A.when(); setTk(k); sfx("ok"); }
let banT = 0; function banner() { const n = TH.note(); ban.innerHTML = `<img src="${A.iconURL[tk === "am" ? "sun" : tk === "night" ? "moon" : tk]}" alt=""><span><b>${L4(TN[tk])}${n.pv ? ` · ${E(n.pv)}` : ""}</b><small>${L4((TMW[TH.now.wx] || {})[tk === "night" || tk === "eve" ? "n" : "d"] || TM[tk])}</small>${n.t ? `<small class="g-thn">${E(n.t).replace(/\n/g, "<br>")}</small>` : ""}</span>`; ban.hidden = false; ban.style.animation = "none"; void ban.offsetWidth; ban.style.animation = ""; clearTimeout(banT); banT = setTimeout(() => { ban.hidden = true; }, n.t ? 5600 : 3400); }
/* v111: 테마가 바뀌면(날씨가 늦게 오거나 날짜가 바뀌면) 가구 · 알림을 다시 그린다 */
function reskin() { const f = { plant: A.O.plant, crate: A.O.crate, tube: A.O.tube }; OBJ.forEach(o => { if (f[o.d]) { o.im = TH.obj(o.d) || f[o.d](); o.w = o.im.width; o.h = o.im.height; } }); }
TH.on(() => { reskin(); hud._h = ""; paintHud(); if (!root.hidden && (scene === "intro" || scene === "room")) banner(); });
/* 미리 보기: 시계(방) · 시간 단추(인트로)를 길게 누르면 다음 테마 */
let lpT = 0, lpDone = false; const lpOn = e => { const b = e.target.closest('[data-h="time"],[data-ti="time"]'); if (!b) return; lpDone = false; clearTimeout(lpT); lpT = setTimeout(() => { lpDone = true; TH.preview(); sfx("win"); banner(); }, 650); }, lpOff = () => clearTimeout(lpT);
addEventListener("pointerdown", lpOn, true); ["pointerup", "pointercancel", "pointerleave"].forEach(k => addEventListener(k, lpOff, true)); addEventListener("click", e => { if (lpDone && e.target.closest('[data-h="time"],[data-ti="time"]')) { lpDone = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
const clockOn = () => { if (!pin) setTk(A.when()); }; setInterval(clockOn, 15000); document.addEventListener("visibilitychange", () => { if (!document.hidden) { pin = false; clockOn(); } });
/* 상태 표시줄 글자색(안드로이드) */
const bars = () => { if (N && N.bars) N.bars(scene === "room" ? false : scene === "intro" ? !A.SKY[tk].lamp : true); };
/* 해를 등진 그림자: 그림을 뒤집어 눕힌다 */
function castW(c, gx, gy, n, skew) { const [len, a] = A.SKY[tk].sh; if (!sil[c.who]) return; const L = scene === "room" ? len * .55 : len, f = c.flip ? -1 : 1; g.save(); g.globalAlpha = a; g.transform(f, 0, -skew * f * f, -L, gx - 20 * f + 38 * skew, gy + 38 * L); g.drawImage(sil[c.who], n * 40, 0, 40, 38, 0, 0, 40, 38); g.restore(); }
function size() {
  const r = root.getBoundingClientRect(), w = r.width || innerWidth, h = r.height || innerHeight, d = window.devicePixelRatio || 1, k = Math.max(1, Math.round(w * d / 195));
  S = k / d; W = Math.ceil(w / S); HH = Math.ceil(h / S); cvs.width = W; cvs.height = HH; cvs.style.width = W * S + "px"; cvs.style.height = HH * S + "px"; g.imageSmoothingEnabled = false;
  if (scene === "intro" || !IN) { const z = window.ADG_IN0; window.ADG_IN0 = null; IN = z && z.W === W && z.HH === HH && z.tk === tk ? z.IN : IN && IN.w === W && IN.h === HH && IN.tk === tk ? IN : A.intro(W, HH, tk); }
}
let IN = null, BASE = null;

/* ================= 소리: 화면이 바뀌면 그 화면의 곡으로 부드럽게 넘어간다(곡은 music.js). ♪ 단추 · 라디오로 끄고 켠다 ================= */
const MU = window.ADG_MUSIC, MOOD = { morning: [0, .94], am: [0, 1], pm: [0, .96], eve: [-2, .92], night: [-4, .84] };   /* 방 · 인트로는 시간대에 따라 높이와 빠르기가 조금 다르다 */
const snd = { on: ls("adgSnd") !== "0", c: null };
function ac() { if (!snd.c) { try { snd.c = new (window.AudioContext || window.webkitAudioContext)(); MU.start(snd.c); MU.on(snd.on); } catch (e) { snd.on = false; } } if (snd.c && snd.c.state === "suspended" && !document.hidden) snd.c.resume(); return snd.c; }
function tone(f, at, d, v, ty) { const c = snd.c, o = c.createOscillator(), a = c.createGain(); o.type = ty || "triangle"; o.frequency.value = f; a.gain.setValueAtTime(v, at); a.gain.exponentialRampToValueAtTime(.0001, at + d); o.connect(a).connect(c.destination); o.start(at); o.stop(at + d); }
function slide(f0, f1, d, v, at) { const c = snd.c, t = c.currentTime + (at || 0), o = c.createOscillator(), a = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0001, t + d + .04); o.connect(a).connect(c.destination); o.start(t); o.stop(t + d + .06); }
const sfx = k => { if (!snd.on || !ac()) return; const t = snd.c.currentTime; ({ tick: () => tone(560 + Math.random() * 60, t, .03, .018), ok: () => { tone(660, t, .08, .06); tone(990, t + .07, .12, .05); }, no: () => tone(240, t, .12, .06), door: () => { tone(330, t, .1, .07); tone(247, t + .1, .16, .07); }, pop: () => slide(380, 820, .09, .07), boing: () => { slide(180, 420, .12, .08); slide(420, 250, .16, .05, .11); }, ding: () => { tone(1320, t, .35, .045, "sine"); tone(1980, t + .05, .3, .02, "sine"); }, snap: () => { tone(2400, t, .03, .035); tone(1500, t + .06, .05, .035); }, squeak: () => { slide(900, 1500, .08, .045); slide(1000, 1600, .08, .04, .12); }, meow: () => { slide(620, 900, .16, .05); slide(900, 520, .26, .05, .15); }, gull: () => [0, .17, .34].forEach(d => slide(1500, 1000, .14, .035, d)), horn: () => { tone(147, t, .9, .09); tone(185, t, .9, .06); }, honk: () => { tone(392, t, .12, .06); tone(494, t, .12, .05); tone(392, t + .17, .2, .06); tone(494, t + .17, .2, .05); }, splash: () => { slide(900, 200, .22, .045); slide(1400, 500, .16, .03, .05); }, swish: () => { slide(700, 1300, .14, .025); slide(1100, 600, .18, .02, .08); }, knock: () => [0, .13].forEach(d => tone(196, t + d, .08, .09)),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * .1, .3, .05)) })[k](); };
const seen = e => e && !e.hidden && e.offsetParent !== null;
function song() {
  if (scene === "bye") return ""; if ($("a-tgbig") && !$("a-tgbig").hidden) return "ride"; if (!root.hidden) return scene === "intro" ? "intro" : "room";
  if (document.querySelector("dialog.tl-page[open]")) return "log"; const n = $("lg72"); if (n && !n.hidden) return n.querySelector(".lg-now.k-bus,.lg-now.k-subway,.lg-now.k-taxi") ? "move" : "walk";
  return !$("map-view").hidden ? "map" : !$("hot-view").hidden ? "hot" : "route"; }
setInterval(() => { const k = TH.song(song(), tk), r = k === "room" || k === "intro"; MU.mood(...(r ? MOOD[tk] : [0, 1])); MU.play(k); TH.rainSound(snd.c, snd.on && !root.hidden && scene !== "bye" && TH.now.wx === "rain"); }, 400);   /* v111: 공휴일 곡 · 빗소리 */
document.addEventListener("visibilitychange", () => { if (snd.c) document.hidden ? snd.c.suspend() : snd.on && snd.c.resume(); });
function sound(v) { snd.on = v; ls("adgSnd", v ? "1" : "0"); MU.on(v); if (v) { ac(); sfx("ok"); } else if (snd.c) snd.c.suspend(); paintHud(); paintTitle(); }
addEventListener("pointerdown", () => { if (snd.on) ac(); }, true); addEventListener("keydown", () => { if (snd.on) ac(); }, true);

/* ================= 캐릭터 ================= */
const walker = (who, x, y, o) => Object.assign({ who, x, y, flip: false, back: false, go: false, t: Math.random() * 3, blink: 1 + Math.random() * 3, path: null, spd: 58, jump: 0, emo: "", emoT: 0, talk: false, happy: 0 }, o);
const EMO = { "!": ["...aa...", "...aa...", "...aa...", "...aa...", "........", "...aa..."], "?": ["..aaa...", ".a...a..", "....a...", "...a....", "........", "...a...."], "v": [".rr.rr..", "rrrrrrr.", "rrrrrrr.", ".rrrrr..", "..rrr...", "...r...."], "n": ["...bbbb.", "...b..b.", "...b..b.", ".bbb.bb.", "bbbb.bb.", ".bb....."], "z": ["........", "........", "aa.aa.aa", "aa.aa.aa", "........", "........"] };
function emote(c, k, sec) { c.emo = k; c.emoT = sec || 1.6; }
function stepW(c, dt) {
  c.t += dt; c.blink -= dt; if (c.blink < -.14) c.blink = 2 + Math.random() * 3; if (c.emoT > 0) c.emoT -= dt; if (c.jump > 0) c.jump = Math.max(0, c.jump - dt); if (c.happy > 0) c.happy -= dt;
  if (c.path && c.path.length) {
    const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), s = c.spd * dt;
    if (d <= s) { c.x = tx; c.y = ty; c.path.shift(); if (!c.path.length) { c.go = false; c.path = null; const f = c.then; c.then = null; if (f) f(); } }
    else { c.x += dx / d * s; c.y += dy / d * s; c.go = true; if (Math.abs(dx) > .6) c.flip = dx > 0; c.back = dy < -Math.abs(dx) * 1.2; }
  }
}
/* 걸음: 느리게 걸으면 발도 느리게 움직인다 */
const wf = c => (c.t * 8 * clamp((c === P || c === hero && keys.any ? 74 : c.spd) / 58, .62, 1.2) | 0) % 4;
function drawW(c, ox, oy, q) {
  const G = q || g, Z = !c.go && c.act ? LIFE.pose(c) : null, up = c.lift || 0, fl = Z ? Z.flip : c.flip, f = c.go ? wf(c) : 0; let n = c.back ? [6, 7, 6, 8][f] : f;
  if (!c.go && !c.back) { if (c.happy > 0) n = 9; else if (c.talk && (c.t * 9 | 0) % 2) n = 5; else if (c.blink < 0) n = 4; } if (Z) n = Z.n;
  const hop = c.jump > 0 ? Math.sin((1 - c.jump / .45) * Math.PI) * 9 : Z ? -Z.dy : 0, breathe = !Z && !c.go && !c.jump && (c.t * 1.6 | 0) % 2 ? 1 : 0, x = Math.round(c.x - ox - 20), y = Math.round(c.y - oy - 38 - hop - up) + (up ? 4 : 0), hh = up ? 35 : 40;
  const sh = G === g && scene !== "bye" && !up && sil[c.who], src = G === g && scene === "intro" && lit[c.who] || img[c.who]; if (sh) castW(c, Math.round(c.x - ox), Math.round(c.y - oy), n, scene === "intro" ? IN.skew(c.x) * A.SKY[tk].sh[0] : A.SKY[tk].beam[2] * .45);
  G.fillStyle = `rgba(40,22,10,${sh ? .2 : .28})`; const w = 11 - hop / 2 | 0, sy = Math.round(c.y - oy - up); G.fillRect(x + 20 - w, sy - 1, w * 2, 3); G.fillRect(x + 22 - w, sy - 2, w * 2 - 4, 5);
  /* 몸짓은 도트가 깨지지 않게 윗몸(30줄)만 위아래로 옮긴다. k > 0 = 쭉 펴기, k < 0 = 움츠리기 */
  const k = Z ? Z.k : breathe ? -1 : 0, cut = k < 0 ? 30 - k : 30;
  G.save(); if (fl) { G.translate(x + 40, 0); G.scale(-1, 1); G.translate(-x, 0); }
  if (k) { G.drawImage(src, n * 40, cut, 40, hh - cut, x, y + cut, 40, hh - cut); for (let i = 0; i < k; i++) G.drawImage(src, n * 40, 29, 40, 1, x, y + 29 - i, 40, 1); G.drawImage(src, n * 40, 0, 40, 30, x, y - k, 40, 30); } else G.drawImage(src, n * 40, 0, 40, hh, x, y, 40, hh);
  TH.wear(G, c.who, n, x, y - k, scene);   /* v111: 모자 · 우산 */
  if (Z) { G.restore(); G.save(); LIFE.held(c, G, x, y - k); }
  G.restore();
  if (c.emoT > 0 && c.emo) { const bx = x + 25, by = y - 9 - (c.emoT > 1.45 ? 2 : 0); A.box(G, bx, by, 14, 12, "#fffdf6"); R(G, A.OL, bx + 3, by + 11, 4, 3); R(G, "#fffdf6", bx + 4, by + 10, 2, 3); A.map(G, bx + 3, by + 3, EMO[c.emo], { a: "#3a2113", r: "#e2475a", b: "#2f8f88" }); }
}

/* ================= 인트로 ================= */
let fr = [], hero = null, camY = 0, drop = 0, boats = [], gulls = [], petals = [], jumpF = { t: 3, x: 80 }, hint = null, LOGO = null, introT = 0;
const sunY = () => IN.t.sun[1] ? IN.HZ - IN.t.sun[1] : Math.min(IN.HZ - 56, Math.round(HH * .058) + 98), sunX = () => W * IN.t.sun[0] | 0;
const laneY = () => [IN.PY + 22, IN.PY + 44];
function introStart() {
  scene = "intro"; introT = 0; bars(); size(); H.classList.add("g-cover"); root.hidden = false; root.dataset.s = "intro"; tags.innerHTML = ""; act.hidden = true; hud.innerHTML = ""; hint = null;
  const [a, b] = laneY(); fr = IDS.map((w, i) => walker(w, W * [.5, .16, .84][i], a + (b - a) * [.75, .3, .5][i], { spd: [26, 20, 23][i], rest: .6 + i * 1.3 })); hero = fr.find(f => f.who === me); emote(hero, "v", 4);
  boats = [{ k: 0, x: W * .1, v: 5, w: 0 }]; gulls = [0, 1, 2, 3].map(i => ({ x: Math.random() * W, y: 30 + i * 26, v: 12 + i * 4, p: Math.random() * 6 }));
  petals = Array.from({ length: 12 }, () => ({ x: Math.random() * W, y: Math.random() * HH, v: 9 + Math.random() * 10, p: Math.random() * 6 }));
  camY = CALM ? 0 : -IN.UP; title.classList.remove("on"); mkLogo(); paintTitle(); pg = []; LIFE.hush();
}
/* 제목은 미리 그려 둔 그림(logo.json)을 쓴다. 맞는 크기가 없는 아주 낮은 화면에서만 새로 그린다 */
const LG = {}; function mkLogo() { const mw = Math.min(178, W - 14, Math.round(HH * (HH < 400 ? .33 : .41)))   /* v111: 낮은 화면(360×640 등)은 간판을 줄여 도시 · 부산타워를 덜 가린다 */, P0 = window.ADG_LOGO[state.lang] || window.ADG_LOGO.en, z = Object.keys(P0).map(Number).sort((a, b) => b - a).find(v => v <= mw), k = state.lang + z; if (z) { LOGO = LG[k]; if (!LOGO) { LOGO = LG[k] = new Image(); LOGO.src = P0[z]; } return; } try { LOGO = A.logo(M("어데GO", "Ade GO", "去哪GO", "どこGO"), '"Cafe24 Ssurround","Pretendard","Noto Sans SC","Noto Sans JP",sans-serif', mw); } catch (e) { LOGO = null; } }
if (document.fonts) Promise.all([document.fonts.load('40px "Cafe24 Ssurround"', "어데GO"), document.fonts.load('12px "Galmuri11"', "가")]).catch(() => {}).then(() => scene === "intro" && mkLogo());
function paintTitle() {
  if (scene !== "intro") return;
  title.innerHTML = `<div class="g-go"><button type="button" class="g-btn big" data-ti="start"><i class="cur"></i>${M("시작하기", "Start", "开始", "はじめる")}<small class="g-sub">${M("가이드와 함께 코스 짜기", "Plan with a local guide", "和向导一起规划路线", "ガイドとコースづくり")}</small></button><button type="button" class="g-btn sm g-quick" data-ti="quick">⚡ ${M("바로 코스 받기", "Get a route now", "直接获取路线", "今すぐコース")}<small class="g-sub">${M("질문 없이 · 지금 여기서 출발", "No questions · leave now", "无需提问 · 现在出发", "質問なし・今すぐ出発")}</small></button></div>
   <div class="g-lang" role="group" aria-label="Language">${LANGS.map(([k, t]) => `<button type="button" data-ti="l:${k}" aria-pressed="${langOn(k)}" lang="${k === "tw" ? "zh-Hant" : k}">${t}</button>`).join("")}</div>
   <div class="g-row"><button type="button" class="g-btn sm" data-ti="time" aria-label="${M("시간대 바꿔 보기", "Preview another time of day", "预览其他时段", "ほかの時間帯を見る")}"><img src="${A.iconURL[tk === "am" ? "sun" : tk === "night" ? "moon" : tk]}" alt="">${L4(TN[tk])}</button><button type="button" class="g-btn sm" data-ti="snd" aria-label="${M("소리", "Sound", "声音", "音")}">♪ ${snd.on ? M("켜짐", "On", "开", "オン") : M("꺼짐", "Off", "关", "オフ")}</button><button type="button" class="g-btn sm" data-ti="exit">${M("나가기", "Exit", "退出", "おわる")}</button></div>`;
}
title.addEventListener("click", e => { const b = e.target.closest("[data-ti]"); if (!b) return; const a = b.dataset.ti; e.stopPropagation();
  if (a === "start") enter(); else if (a === "quick") quick(); else if (a === "snd") sound(!snd.on); else if (a === "exit") askExit(); else if (a === "time") nextTk(); else { setLang4(a.slice(2)); sfx("ok"); setTimeout(() => { mkLogo(); paintTitle(); hintHide(); }, 30); } });
const LANGS = [["ko", "한국어"], ["en", "English"], ["zh", "中文"], ["tw", "繁體中文"], ["ja", "日本語"]];
const langOn = k => k === "tw" ? state.lang === "zh" && ADG_HANT.on : k === "zh" ? state.lang === "zh" && !ADG_HANT.on : state.lang === k;
function setLang4(k) { APP.setLang(k === "tw" ? "zh" : k); ADG_HANT.set(k === "tw"); }
/* v111 '⚡ 바로 코스 받기' = 지금 여기서 출발(2026-12-20 사용자 결정): 질문 없이 지금 시각 · 오늘 날씨 · 내 위치(못 찾으면 부산역)로
   오늘 코스 카드 3장 → 하나 고르면 바로 실시간 안내. '시작하기'는 가이드와 날짜 · 며칠 · 동네를 미리 짜는 여행 계획.
   - 코스는 앱의 추천 코스(APP.CC) 중 지금 자리에서 가까운 3곳을 앱이 원래 하던 계산(당일치기 · 오늘)으로 짠다. 새 계산 없음
   - 비가 오면 앱의 '비 오는 날 모드'(그 날을 실내 장소로 다시 짜기)를 켠 채로 짠다
   - 위치는 이 기기 안에서 거리만 견준다(밖으로 보내지 않는다) */
const BSN = [35.1152, 129.0403];
function qkHere() { return new Promise(r => { const no = { p: BSN, gps: 0 }; if (!navigator.geolocation) return r(no); let d = 0; const fin = v => { if (!d) { d = 1; r(v); } }; setTimeout(() => fin(no), 3500);
  try { navigator.geolocation.getCurrentPosition(p => { const a = p.coords.latitude, b = p.coords.longitude; fin(a > 34.9 && a < 35.45 && b > 128.75 && b < 129.35 ? { p: [a, b], gps: 1 } : no); }, () => fin(no), { enableHighAccuracy: false, timeout: 3000, maximumAge: 6e5 }); } catch (e) { fin(no); } }); }
const llOf = c => { const v = typeof COORDS !== "undefined" && COORDS[c.p]; return v ? (Array.isArray(v) ? v : [v.lat, v.lng]) : null; };
/* v111(12-21): 밤늦게(21:30~)나 새벽(~6시)엔 '지금 출발'할 곳이 문을 닫았다 → 아침 출발 코스로 짜고 그렇게 알린다. 2 = 내일 아침, 1 = 오늘 아침 */
const qkLate = () => { const d = new Date(), m = d.getHours() * 60 + d.getMinutes(); return m >= 21 * 60 + 30 ? 2 : m < 6 * 60 ? 1 : 0; };
function qkPick(here) { const late = (tk === "eve" || tk === "night") && !qkLate(), [a, b] = here.p;
  return APP.CC.map(c => { const q = llOf(c), d = q ? Math.hypot(q[0] - a, (q[1] - b) * .82) : 9; return { c, d, s: d - (late && /night|야경/i.test(c.t[0] + c.t[1]) ? .04 : 0) }; }).sort((x, y) => x.s - y.s); }
/* 지금 출발이라 남은 시간(밤 10시까지)에 다 못 가는 앞쪽 장소는 덜어 낸다: 앱의 조립(legoMark → legoList → render)과 같은 길. 적어도 2곳 */
const hmM = s => { const m = /^(\d+):(\d+)/.exec(s || ""); return m ? +m[1] * 60 + +m[2] : null; };
function qkTrim() {
  const m = APP.resultModel(), d = m && m.days[0]; if (!d || typeof legoList !== "function") return 0; const st = d.stops.filter(s => s.kind !== "stay"), t = st.map(s => hmM(s.t)); if (t.some(v => v == null) || st.length < 3) return 0;
  const now = new Date(), nm_ = now.getHours() * 60 + now.getMinutes(), left = 22 * 60 - nm_ - 20; if (nm_ < t[0] - 30) return 0;
  let cut = st.findIndex((_, i) => t[t.length - 1] + 60 - t[i] <= left); if (cut < 0) cut = st.length - 2; cut = Math.min(cut, st.length - 2); if (cut <= 0) return 0;
  legoMark(0, M("지금 출발", "Leave now", "现在出发", "今すぐ出発")); const L = legoList(0); if (!L || L.length !== st.length) { state.legoNote = null; return 0; } L.splice(0, cut); render(); return cut; }
async function qkMake(g) {
  A_.who = state.type || "c"; A_.len = 1; A_.date = day0(qkLate() === 2 ? 1 : 0); A_.gu = [g]; state.lego = {}; state.legoNote = null; /* v111(12-21): 전에 '남은 시간에 맞춰' 덜어 낸 목록이 남아 다음 코스도 2곳만 나오던 것 */ await apply();
  if (TH.now.wx === "rain") { state.swaps = { ...(state.swaps || {}), [`1|${g}|rainday`]: "1" }; render(); await wait(40); }
  let cut = 0; try { if (!qkLate()) cut = qkTrim(); } catch (e) { console.error("quick trim", e); } if (cut) await wait(40);
  const m = APP.resultModel(); let c = m; try { c = m ? JSON.parse(JSON.stringify(m)) : null; } catch (e) {} if (c) c.qkCut = cut; return c; }
const qk = document.createElement("div"); qk.id = "g-qk"; qk.hidden = true; qk.setAttribute("role", "dialog"); qk.setAttribute("aria-modal", "true"); B.appendChild(qk);
let QK = [], QKH = null, QKTODAY = 0;
const QW = { spot: "📍", meal: "🍚", cafe: "☕" };
function qkHead(loading, here) {
  const w = guideId(), lt = qkLate(), l = loading ? M("지금 갈 수 있는 코스 고르는 중…", "Picking routes you can start now…", "正在挑选现在就能出发的路线…", "今すぐ行けるコースを選んでいます…")
    : lt ? (w === "naru" ? M(`지금은 늦은 시간이라 문 연 곳이 거의 없어요. 대신 ${lt === 2 ? "내일" : "오늘"} 아침에 출발하는 코스 3개를 골랐어요`, `It’s late, so most places are closed. Here are 3 routes that start ${lt === 2 ? "tomorrow" : "this"} morning instead.`, `现在太晚了，大部分地方都关门了。我挑了3条${lt === 2 ? "明天" : "今天"}早上出发的路线。`, `今は遅い時間なので、ほとんどのお店が閉まっています。かわりに${lt === 2 ? "明日の" : "今日の"}朝に出発するコースを3つ選びました`)
      : M(`지금은 늦어서 문 연 데가 거의 없어. 대신 ${lt === 2 ? "내일" : "오늘"} 아침에 출발하는 코스 3개 골랐어!`, `It’s late, so most places are closed. Here are 3 routes that start ${lt === 2 ? "tomorrow" : "this"} morning instead!`, `现在太晚啦，大部分地方都关门了。我挑了3条${lt === 2 ? "明天" : "今天"}早上出发的路线！`, `もう遅いから、ほとんど閉まってるよ。かわりに${lt === 2 ? "明日の" : "今日の"}朝に出発するコースを3つ選んだよ！`))
    : w === "naru" ? M("지금 바로 갈 수 있는 코스 3개를 골랐어요. 마음에 드는 걸로 출발해요", "I picked 3 routes you can start right now. Choose one and let’s go!", "挑了3条现在就能出发的路线，选一条出发吧！", "今すぐ行けるコースを3つ選びました。お好きなもので出発しましょう")
    : M("지금 바로 갈 수 있는 코스 3개 골랐어! 마음에 드는 걸로 출발하자", "I picked 3 routes you can start right now. Choose one and let’s go!", "挑了3条现在就能出发的路线，选一条出发吧！", "今すぐ行けるコースを3つ選んだよ！好きなので出発しよう");
  const d = new Date(), n = TH.now, wx = n.wx ? `${TH.ICON[n.wx]} ${TH.L4(TH.NAMES[n.wx])}` : `${TH.ICON[n.hol || n.sea]} ${TH.L4(TH.NAMES[n.hol || n.sea])}`;
  return `<header><canvas width="40" height="40" aria-hidden="true"></canvas><div><b>${E(nm(w))}</b><p>${E(l)}</p></div></header>
    <div class="qk-ctx"><span>🕒 ${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}</span>${!loading && lt ? `<span>🌅 ${E(lt === 2 ? M("내일 아침 출발", "Starts tomorrow morning", "明天早上出发", "明日の朝に出発") : M("오늘 아침 출발", "Starts this morning", "今天早上出发", "今朝出発"))}</span>` : ""}<span>${E(wx)}${n.temp != null ? ` ${Math.round(n.temp)}°C` : ""}</span>${here ? `<button type="button" class="qk-from" data-q="from">📍 ${here.gps ? M("지금 위치 근처", "Near you", "你附近", "現在地の近く") : M(`${QH[here.hub].n[0]} 기준`, `From ${QH[here.hub].n[1]}`, `以${QH[here.hub].n[2]}为起点`, `${QH[here.hub].n[3]}から`)} <u>${M("바꾸기", "Change", "更改", "変更")}</u></button>` : ""}</div>`; }
/* 위치를 못 찾거나 다른 곳에서 출발할 때 고르는 출발 기준(역 출구 근처 좌표, 부산역 · 김해공항은 앱의 ARR과 같은 자리) */
const QH = { bsn: { c: [35.11573, 129.0399], n: ["부산역", "Busan Station", "釜山站", "釜山駅"] }, air: { c: [35.17191, 128.94855], n: ["김해공항", "Gimhae Airport", "金海机场", "金海空港"] }, smy: { c: [35.1578, 129.0593], n: ["서면역", "Seomyeon Station", "西面站", "西面駅"] },
  hud: { c: [35.1634, 129.1588], n: ["해운대역", "Haeundae Station", "海云台站", "海雲台駅"] }, gwa: { c: [35.1575, 129.1131], n: ["광안역", "Gwangan Station", "广安站", "広安駅"] }, nmp: { c: [35.0977, 129.0347], n: ["남포역", "Nampo Station", "南浦站", "南浦駅"] } };
function qkFromList() { const row = qk.querySelector(".qk-row"), dots = qk.querySelector(".qk-dots"); if (!row) return; if (dots) dots.innerHTML = "";
  row.className = "qk-row qk-fl"; row.innerHTML = `<p>${M("어디서 출발해요?", "Where are you starting from?", "从哪里出发？", "どこから出発しますか？")}</p><button type="button" data-from="gps">🛰️ ${M("내 위치 다시 찾기", "Find my location again", "重新定位", "現在地をもう一度探す")}</button>${Object.keys(QH).map(k => `<button type="button" data-from="${k}">${k === "air" ? "✈️" : "🚉"} ${E(M(...QH[k].n))}</button>`).join("")}`; }
/* 실시간 안내가 위치를 아직 못 받았을 때 '부산역' 대신 고른 곳에서 출발하는 길을 그린다(앱의 autoFrom, add_game.py HOOKS) */
window.ADG_FROM = () => { const k = ls("adgQkFrom"); return k && QH[k] && window.ADG_QKNOW && ADG_QKNOW() ? { c: QH[k].c, n: [QH[k].n[0], M(...QH[k].n)] } : null; };   /* 두 번째 이름은 지금 언어로(앱이 영어 이름을 중 · 일로 바꾸는 표에 역 이름이 없어서) */
function qkFace() { const c = qk.querySelector("header canvas"); if (!c) return; const q = c.getContext("2d"), w = guideId(); q.imageSmoothingEnabled = false; q.clearRect(0, 0, 40, 40); if (img[w].width) { q.drawImage(img[w], 9 * 40, 0, 40, 40, 0, 0, 40, 40); TH.wear(q, w, 9, 0, 0, "room"); } }
function qkOpen() { qk.innerHTML = `<div class="qk-box">${qkHead(1)}<div class="qk-row load">${[0, 1, 2].map(() => `<article class="qk-card sk"><i></i><i></i><i></i></article>`).join("")}</div><footer><button type="button" data-q="close" class="sub">${M("닫기", "Close", "关闭", "閉じる")}</button></footer></div>`; qk.hidden = false; qkFace(); }
function qkCards(L, here) {
  const n = TH.now, late = (tk === "eve" || tk === "night") && !qkLate();
  const card = (o, i) => { const d = o.m.days[0], st = d.stops.filter(s => s.kind !== "stay"), tags = [i === 0 ? `📍 ${M("가장 가까워요", "Closest", "最近", "いちばん近い")}` : "", n.wx === "rain" ? `☔ ${M("비가 와서 실내 위주", "Indoor picks for the rain", "下雨，以室内为主", "雨なので屋内中心")}` : "", late && /night|야경/i.test(o.c.t[0] + o.c.t[1]) ? `🌙 ${M("야경까지", "Ends with night views", "可看夜景", "夜景まで")}` : ""].filter(Boolean);
    if (o.m.qkCut) tags.push(`⏱ ${M(`남은 시간에 맞춰 ${st.length}곳만`, `${st.length} stops to fit the time left`, `按剩余时间只去${st.length}个地方`, `残り時間に合わせて${st.length}か所`)}`);
    const an = HP.AN(o.c.g), ttl = n.wx === "rain" ? M(`${an} 실내 코스`, `${an} indoor route`, `${an} 室内路线`, `${an} 屋内コース`) : L4(o.c.t);
    return `<article class="qk-card"><em>${i + 1}</em><h3>${E(ttl)}</h3><p class="qk-area">${E(HP.AN(o.c.g))} · ${E(M(`${st.length}곳`, `${st.length} stops`, `${st.length}个地点`, `${st.length}か所`))}</p>${tags.length ? `<p class="qk-tag">${tags.map(t => `<span>${E(t)}</span>`).join("")}</p>` : ""}
      <ol>${st.map(s => `<li><i>${QW[s.kind] || "📍"}</i>${E(s.name)}</li>`).join("")}</ol>${easy(o.m)}<button type="button" class="qk-go" data-go="${i}">${qkLate() ? M("이 코스로 할래 →", "Pick this route →", "就选这条 →", "このコースにする →") : M("이 코스로 출발 →", "Start this route →", "就走这条 →", "このコースで出発 →")}</button></article>`; };
  qk.innerHTML = `<div class="qk-box">${qkHead(0, here)}<div class="qk-row">${L.length ? L.map(card).join("") : `<p class="qk-none">${E(vo(guideId(), "fail"))}</p>`}</div><div class="qk-dots">${L.map((_, i) => `<s${i ? "" : ' class="on"'}></s>`).join("")}</div>
    <footer><button type="button" data-q="plan">${M("날짜 · 동네를 직접 정할래", "I’d rather plan it myself", "我想自己规划", "自分で計画したい")}</button><button type="button" data-q="close" class="sub">${M("닫기", "Close", "关闭", "閉じる")}</button></footer></div>`;
  qkFace(); const row = qk.querySelector(".qk-row"); row.addEventListener("scroll", () => { const k = Math.round(row.scrollLeft / (row.firstElementChild ? row.firstElementChild.offsetWidth + 12 : 1)); qk.querySelectorAll(".qk-dots s").forEach((e, i) => e.classList.toggle("on", i === k)); }, { passive: true }); }
/* 둘러보기만 하고 닫으면 원래 일정(여러 날 계획 등)을 그대로 되돌린다 */
let qkKeep = null;
function qkRestore(k) { if (!k) return; try { const o = JSON.parse(k.st); delete o.lang; Object.keys(state).forEach(x => { if (x !== "lang" && !(x in o)) delete state[x]; }); Object.assign(state, o); render(); if (k.made == null) localStorage.removeItem("made72"); else ls("made72", k.made); } catch (e) { console.error("quick restore", e); } }
/* 계산하는 동안 닫으면 계산이 끝난 뒤 quick()이 되돌린다 */
function qkClose(keep) { qk.hidden = true; qk.innerHTML = ""; if (keep) { qkKeep = null; return; } if (!busy) { const k = qkKeep; qkKeep = null; qkRestore(k); } }
async function quick(from) {
  if (busy) return; busy = true; LIFE.hush(); hintHide(); sfx("door");
  const k = qkKeep = { st: JSON.stringify(state), made: ls("made72") }, gone = () => { if (!qk.hidden) return false; qkKeep = null; qkRestore(k); return true; };
  try { qkOpen(); let here = from && QH[from] ? { p: QH[from].c, hub: from } : await qkHere(); if (!here.gps && !here.hub) here = { ...here, hub: "bsn" }; QKH = here; if (gone()) return; const L = [];
    /* 가까운 순으로 짜 보고, 앞 카드와 장소가 절반 넘게 겹치면(비 오는 날 이웃 동네 실내 장소를 빌려 올 때) 건너뛴다 */
    for (const o of qkPick(here)) { if (L.length >= 3) break; const m = await qkMake(o.c.g); if (gone()) return; const nmz = m && m.days && m.days[0] ? m.days[0].stops.filter(s => s.kind !== "stay").map(s => s.name) : [];
      if (nmz.length && !L.some(x => { const q = x.m.days[0].stops.map(s => s.name); return nmz.filter(v => q.includes(v)).length * 2 > nmz.length; })) L.push({ ...o, m }); }
    QK = L; qkCards(L, here); sfx(L.length ? "win" : "no"); } finally { busy = false; } }
async function qkGo(i) {
  const o = QK[i]; if (!o || busy) return; busy = true; sfx("ok");
  try { qk.querySelectorAll("button").forEach(b => b.disabled = true); await qkMake(o.c.g); ls("adgQkNow", qkSig()); ls("adgQkFrom", QKH && !QKH.gps ? QKH.hub : ""); qkClose(1); await irisTo(0, innerWidth / 2, innerHeight * .6); title.classList.remove("on"); title.innerHTML = ""; if (!$("intro").hidden) $("intro-start").click();
    scene = "app"; bars(); root.hidden = true; H.classList.remove("g-cover"); await openMap(); await wait(60); await irisTo(1, innerWidth / 2, innerHeight / 2);
    if (qkLate()) return;   /* 밤 · 새벽: 아침 출발 코스라 실시간 안내는 켜지 않고 지도의 일정만 보여 준다 */
    for (let k = 0; k < 30; k++) { const lg = $("lg72"); if (lg && !lg.hidden) break; if ($("nav-quick") && !$("map-view").hidden && k % 6 === 2) startNav(); await wait(160); } } finally { busy = false; } }
/* 지금 출발로 짠 일정인지: 고를 때 남긴 표시가 지금 일정(날짜 · 동네 · 며칠)과 같으면 */
const qkSig = () => `${state.start}|${(state.days || [])[0]}|${state.dur}`;
window.ADG_QKNOW = () => ls("adgQkNow") === qkSig();
qk.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.go) return qkGo(+b.dataset.go); if (b.dataset.q === "from") { sfx("ok"); return qkFromList(); } if (b.dataset.from) { const f = b.dataset.from; qkClose(); return quick(f === "gps" ? undefined : f); } if (b.dataset.q === "close") { sfx("no"); qkClose(); } else if (b.dataset.q === "plan") { qkClose(); enter(); } });
/* 친구를 누르면 여행지 귀띔(앱의 추천 코스 글을 그대로 쓴다) */
let hintN = Math.random() * 5 | 0;
function hintOf(c) { const x = APP.CC[hintN++ % APP.CC.length]; ls("adgHint", x.g); c.path = null; c.go = false; c.back = false; c.rest = 6; c.jump = .45; c.happy = 1.2; sfx("ok");
  LIFE.hush(); LIFE.act(c, "wave"); hint = { c, t: 6 }; tags.innerHTML = `<div class="g-hint"><b>${E(nm(c.who))}</b><i>${E(vo(c.who, "tip"))}</i><span>${E(L4(x.t))}</span><small>${E(L4(x.w))}</small></div>`; }
const hintHide = () => { hint = null; if (scene === "intro") tags.innerHTML = ""; };
/* 갈 곳: 다른 친구가 있거나 가려는 자리에서 떨어지고, 사이를 뚫고 지나가지 않는 곳 */
function roam(c, a, b) {
  const O = fr.filter(f => f !== c).map(f => f.path ? f.path[0][0] : f.x), N = fr.filter(f => f !== c).map(f => f.x);
  for (let i = 0; i < 14; i++) { const x = 20 + Math.random() * (W - 40); if (Math.abs(x - c.x) > 12 && O.every(v => Math.abs(v - x) > 38) && N.every(v => Math.abs(v - x) > 38 && (v - c.x) * (v - x) > 0)) return [x, a + Math.random() * (b - a)]; } return null; }
function introTick(dt) {
  const I = IN, t = I.t; introT += dt; camY = introT > .7 ? camY * Math.pow(.18, dt) : camY; if (camY > -1.5) camY = 0; if (!title.classList.contains("on") && camY > -26) { title.classList.add("on"); drop = 0; } if (title.classList.contains("on")) drop = Math.min(1, drop + dt * 1.5);
  const oy = Math.round(camY);
  g.drawImage(I.sky, 0, -I.UP - oy);
  /* 해 · 달 (누르면 낮 · 노을 · 밤이 바뀐다) */
  const [, , sr, sh] = t.sun, sx = sunX(), sy = sunY() - oy; if (!TH.now.wx) { for (let i = sh; i > 0; i--) { g.globalAlpha = .13; const r = sr + i * (t.lamp || t.mist ? 7 : 4) + ((T * 2 | 0) % 2); A.disc(g, t.orb2, sx, sy, r, r * (t.sun[1] ? .8 : 1) | 0); } g.globalAlpha = 1; A.disc(g, t.orb2, sx, sy, sr, sr); A.disc(g, t.orb, sx - 1, sy - 1, sr - 2, sr - 2); if (tk === "night") { A.disc(g, "#e3d9aa", sx - 3, sy + 2, 2, 2); A.disc(g, "#e3d9aa", sx + 4, sy - 3, 1, 1); } }   /* v111: 비 · 눈 오는 날은 해 · 달을 구름이 가린다 */
  sky2(I, t, oy, dt);
  I.clouds.forEach((c, i) => { const v = [3, 4.5, 2.2, 6][i], w = c.width, x = ((T * v + i * 71 + 30) % (W + w + 20)) - w - 10; g.drawImage(c, x | 0, [22, 72, -40, 100][i] - Math.round(oy * .8)); if (camY < 0) g.drawImage(c, ((x + 100) % (W + w)) - w | 0, -90 + i * 22 - Math.round(oy * .9)); });
  TH.introSky(g, I, oy, T, W, tk, sunX(), sunY());   /* v111: 흐린 하늘 · 보름달 · 연 · 풍선 · 불꽃 */
  g.drawImage(I.back, 0, -oy); TH.introVeil(g, I, oy, W);
  LIFE.introAdd(g, I, oy, dt, T);
  /* 광안대교 불빛 */
  if (t.lamp) I.gw.pts.forEach(([x, y]) => { if (x % 4 === 0) R(g, ["#7df0ff", "#b7a0ff", "#ff9ad0", "#ffe08a"][(x / 4 + (T * 5 | 0)) & 3], x, y - oy, 1, 1); });
  /* 해운대 창문이 하나둘 깜빡인다 */
  if (t.lamp) for (let i = 0; i < 9; i++) { const p = I.tw[(i * 37 + (T * .5 + i * .31 | 0) * 11) % I.tw.length]; R(g, "#fff3b0", p[0], p[1] - oy, 2, 2); }
  /* 감천마을 굴뚝 연기: 아침밥 · 저녁밥 짓는 때 */
  if (tk === "morning" || tk === "eve") [[16, 52], [37, 34], [58, 22]].forEach(([x, h], k) => { for (let i = 0; i < 5; i++) { const p = (T * .22 + i / 5 + k * .3) % 1; g.globalAlpha = .5 * (1 - p); const r = 1 + p * 3 | 0; A.disc(g, "#fff6ea", x + Math.sin(p * 5 + k) * 3 + p * 7 | 0, I.HZ - h - p * 22 - oy | 0, r, r); } g.globalAlpha = 1; });
  if (I.mist) { const m = I.mist; g.globalAlpha = .55; g.drawImage(m, -((T * 3) % W) | 0, I.HZ - 17 - oy); g.globalAlpha = .4; g.drawImage(m, ((T * 2) % W) - W | 0, I.HZ + 12 - oy); g.globalAlpha = 1; }
  /* 물결 반짝임 */
  for (let i = 0; i < 26; i++) { const p = (T * .9 + i * .37) % 2; if (p < .7) { const y = I.HZ + 8 + (i * 37) % (I.PY - I.HZ - 12); R(g, t.gl, (i * 53 + 9) % W, y - oy, p < .35 ? 3 : 5, 1); } }
  /* 배: 한 척씩 열린 물길만 다닌다. 등대 앞에서 쉬었다가 돌아 나가고, 다음 배가 들어온다(다리 · 등대와 겹치지 않게) */
  const bo = b => { const E = I.lane; if (b.w > 0) { b.w -= dt; if (b.w <= 0) b.v = -b.v; } else { b.x += b.v * dt; if (b.v > 0 && b.x >= E.x1) b.w = 2.5; if (b.v < 0 && b.x < -34) { b.x = -34; b.v = 5; b.k = (b.k + 1) % 3; } } const run = !(b.w > 0); const y = E.y - 20 + Math.round(Math.sin(T * 2 + b.k * 2)), s = A.boats[b.k]; b.sy = y; g.save(); if (b.v < 0) { g.translate((b.x | 0) + 28, 0); g.scale(-1, 1); g.drawImage(s, 0, y - oy); } else g.drawImage(s, b.x | 0, y - oy); g.restore(); R(g, t.gl, b.x - b.v, y - oy + 20, 26, 1); const bk = b.v > 0 ? b.x - 4 : b.x + 28; if (run) for (let i = 0; i < 4; i++) R(g, t.gl, bk - Math.sign(b.v) * (i * 5 + (T * 6 | 0) % 3), y - oy + 20 + (i % 2), 3, 1); if (t.lamp) { g.globalAlpha = .9; R(g, "#ffe08a", b.x + 11, y - oy + 8, 2, 2); R(g, "#ffe08a", b.x + 16, y - oy + 8, 2, 2); g.globalAlpha = .5; R(g, "#ffd98a", b.x + 10, y - oy + 22, 9, 1); R(g, "#ffd98a", b.x + 12, y - oy + 24, 5, 1); g.globalAlpha = 1; } };
  bo(boats[0]); g.drawImage(I.bridge, 0, -oy);
  /* 부산대교 위 자동차 */
  for (let i = 0; i < 5; i++) { const dir = i % 2 ? 1 : -1, x = ((T * (13 + i * 3) + i * 61) % (W + 20)) - 10, X = dir > 0 ? x : W - x, y = I.bb.dk - oy - 4; R(g, A.OL, X - 1, y - 1, 8, 5); R(g, ["#e2503e", "#ffdf6b", "#58b4b0", "#fffaf0", "#4a7fd0"][i], X, y, 6, 3); R(g, "#bfe8f0", X + 1, y, 3, 1); if (t.lamp) R(g, "#fff3b0", dir > 0 ? X + 6 : X - 2, y + 1, 2, 1); }
  /* 등대 불빛: 저녁부터 천천히 돈다 */
  if (t.lamp || LIFE.on("light")) { const a = Math.cos(T * .8), lx = W - 16, ly = I.LY - 28 - oy, n = Math.abs(a) * 110 | 0, d = a < 0 ? 1 : -1; for (let i = 4; i < n; i += 2) { g.globalAlpha = .26 * (1 - i / 115); const w = 2 + i * .2 | 0; R(g, "#fff0b0", lx + d * i, ly - w / 2, 2, w); } g.globalAlpha = 1; A.disc(g, "#fffbe0", lx, ly, 3, 3); }
  /* 벽에 부딪는 물거품 */
  for (let x = 0; x < W; x += 7) { const k = Math.sin(T * 2.2 + x * .4); if (k > -.2) R(g, t.gl, x, I.PY - 3 - (k > .6 ? 1 : 0) - oy, 4, 1); }
  /* 물고기 점프 */
  jumpF.t -= dt; if (jumpF.t < 0) { jumpF.t = 5 + Math.random() * 5; jumpF.x = 30 + Math.random() * (W - 70); } if (jumpF.t < 1) { const p = 1 - jumpF.t, y = I.PY - 18 - Math.sin(p * Math.PI) * 18; g.save(); g.translate(jumpF.x + p * 22 | 0, y - oy | 0); g.rotate((p - .5) * 1.6); g.drawImage(A.fish, -6, -4); g.restore(); if (p < .15 || p > .85) { R(g, "#fff", jumpF.x + p * 22 - 4, I.PY - 16 - oy, 2, 2); R(g, "#fff", jumpF.x + p * 22 + 4, I.PY - 17 - oy, 2, 2); } }
  gulls.forEach((b, i) => { b.x += b.v * dt; if (b.x > W + 14) { b.x = -14; b.y = 24 + Math.random() * 90; } g.drawImage(A.gull[(T * 3 + i) % 2 | 0], b.x | 0, b.y + Math.sin(T * 1.4 + b.p) * 4 - oy * .9 | 0); });
  g.drawImage(I.front, 0, -oy);
  [[W * .1, 0], [W * .88, 1]].forEach(([x]) => { g.drawImage(A.lamp, x | 0, I.PY - 36 - oy); if (t.lamp || LIFE.on("lamp")) { g.globalAlpha = .2; A.disc(g, "#ffe9a0", (x | 0) + 7, I.PY - 30 - oy, 17, 17); A.disc(g, "#ffe9a0", (x | 0) + 7, I.PY - 30 - oy, 10, 10); g.globalAlpha = .1; A.disc(g, "#ffe9a0", (x | 0) + 7, I.PY + 16 - oy, 26, 9); g.globalAlpha = 1; } });
  g.drawImage(A.bench, W * .56 | 0, I.PY - 2 - oy);
  /* 벤치 위 동네 고양이: 밤에는 잔다 */
  g.drawImage(A.cat[2], (W * .56 | 0) + 7, I.PY - 11 - oy); if (t.k > .3 && !LIFE.on("bcat")) { const p = (T * .5) % 1; g.globalAlpha = 1 - p; A.map(g, (W * .56 | 0) + 20 + p * 5 | 0, I.PY - 17 - p * 9 - oy | 0, ["aaa", ".a.", "aaa"], { a: "#fffaf0" }); g.globalAlpha = 1; } else if ((T % 3) < .3) R(g, "#f2a04a", (W * .56 | 0) + 21, I.PY - 5 - oy, 2, 1);
  TH.introFront(g, I, oy, T, W, tk);   /* v111: 줄 장식 · 태극기 · 눈 · 물웅덩이 */
  birds(dt, oy);
  /* 세 친구: 걷다가 잠깐 멈춘다. 출발 · 쉬는 시간이 서로 다르다 */
  const [a, b] = laneY(); fr.forEach(c => { if (!c.path && !keys.any && !c.act) { c.rest -= dt; if (c.rest < 0) { c.rest = 1.2 + Math.random() * 3.6; if (Math.random() < .6) { const q = roam(c, a, b); if (q) { c.path = [q]; c.go = true; } else c.rest = LIFE.idle(c) + .5; } else if (Math.random() < .25) { c.jump = .45; emote(c, pick(["n", "v", "!"])); } else c.rest = LIFE.idle(c) + .5; } } if (c === hero && keys.any) { c.path = null; c.rest = 3; moveK(c, dt, 14, W - 14, a, b); } stepW(c, dt); });
  LIFE.introTick(fr, dt); fr.slice().sort((p, q) => p.y - q.y).forEach(c => drawW(c, 0, oy)); LIFE.introFx(g, oy, dt); LIFE.drawBub(dt, 0, oy);
  /* 반딧불(밤) · 꽃잎(낮) */
  if (TH.fx(g, oy, dt, W, HH, T)) {}   /* v111: 비 · 눈 · 벚꽃 · 단풍이 내리면 동백 꽃잎 · 반딧불 대신 */
  else if (tk === "night") for (let i = 0; i < 14; i++) { const x = (i * 47 + Math.sin(T * .6 + i) * 14 + W) % W, y = I.PY + 62 + (i * 29) % Math.max(20, HH - I.PY - 70) + Math.cos(T * .8 + i * 2) * 6, a = .5 + .5 * Math.sin(T * 2.4 + i * 1.7); g.globalAlpha = a * .35; A.disc(g, "#d8ff8a", x | 0, y - oy | 0, 2, 2); g.globalAlpha = a; R(g, "#f4ffb8", x | 0, y - oy | 0, 1, 1); g.globalAlpha = 1; }
  else petals.forEach(p => { p.y += p.v * dt; p.x += Math.sin(T + p.p) * 8 * dt + 5 * dt; if (p.y > HH) { p.y = -4; p.x = Math.random() * W; } R(g, "#e2475a", p.x, p.y, 2, 1); R(g, "#ff9aa6", p.x + (Math.sin(T * 3 + p.p) > 0 ? 1 : 0), p.y + 1, 1, 1); });
  if (LOGO && LOGO.width && title.classList.contains("on")) { const e = 1 - Math.pow(1 - drop, 3), bob = drop >= 1 ? Math.round(Math.sin(T * 1.5)) : 0, x = (W - LOGO.width) / 2 | 0, y = -LOGO.height + (LOGO.height + (HH < 400 ? 10 : Math.max(22, HH * .058))) * e + (drop < 1 ? Math.sin(drop * 9) * 4 * (1 - drop) : 0) + bob | 0; R(g, "#4a2612", x + 22, 0, 2, y + 8); R(g, "#c98248", x + 22, 0, 1, y + 8); R(g, "#4a2612", x + LOGO.width - 24, 0, 2, y + 8); R(g, "#c98248", x + LOGO.width - 24, 0, 1, y + 8); g.drawImage(LOGO, x, y); }
  if (hint) { hint.t -= dt; const el = tags.firstChild; if (hint.t < 0 || !el) hintHide(); else { const w = el.offsetWidth, x = clamp(hint.c.x * S - w / 2, 8, W * S - w - 8); el.style.transform = `translate(${x | 0}px,${(hint.c.y - 46) * S - el.offsetHeight | 0}px)`; el.style.setProperty("--ax", clamp(hint.c.x * S - x, 18, w - 18) + "px"); } }
}
/* 하늘에 떠다니는 것: 비행기(낮) · 별똥별과 불꽃(밤) */
let fw = null, fwT = 2; const FC = ["#ff7a8a", "#ffdf6b", "#7df0ff", "#c9a0ff", "#9ff0a0"];
function sky2(I, t, oy, dt) {
  if (tk === "am" || tk === "pm") { const x = (T * 11) % (W * 2.2) - 30, y = I.HZ - 74 - x * .06 - oy | 0; if (x < W + 60) { for (let i = 0; i < 34; i += 2) { g.globalAlpha = .7 * (1 - i / 34); R(g, "#fff", x - 4 - i, y + 1 + i * .06, 2, 1); } g.globalAlpha = 1; R(g, "#6b7f92", x - 1, y, 8, 3); R(g, "#fff", x - 1, y, 7, 2); R(g, "#6b7f92", x - 2, y - 2, 2, 3); R(g, "#dfe9ef", x + 1, y + 2, 3, 2); } }
  if (tk === "night") {
    for (let i = 0; i < 16; i++) if (Math.sin(T * 2 + i * 2.3) > .5) { const x = (i * 61 + 13) % W, y = 70 + (i * 37) % Math.max(20, I.HZ - 100) - oy; R(g, "#fff", x, y - 1, 1, 3); R(g, "#fff", x - 1, y, 3, 1); }
    const p = (T % 9) / .7; if (p < 1) for (let i = 0; i < 16; i++) { g.globalAlpha = (1 - i / 16) * (1 - p * .5); R(g, "#fff", W * .2 + p * 80 - i, I.HZ - 84 + p * 26 - i * .33 - oy, 1, 1); } g.globalAlpha = 1;
    fwT -= dt; if (fwT < 0) { fwT = 4 + Math.random() * 4; fw = { x: W * (.34 + Math.random() * .32), y: I.HZ - 46 - Math.random() * 14, t: 0, c: pick(FC) }; }
    if (fw) { fw.t += dt; if (fw.t < .7) { const q = fw.t / .7; R(g, "#ffe9b0", fw.x, I.HZ - 8 - (I.HZ - 8 - fw.y) * q - oy, 1, 4); } else { const q = (fw.t - .7) / 1.5, r = 24 * (1 - Math.pow(1 - q, 3)); if (q >= 1) fw = null; else { g.globalAlpha = Math.min(1, (1 - q) * 1.6); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, k = i % 2 ? 1 : .62; R(g, i % 2 ? fw.c : "#fff6d0", fw.x + Math.cos(a) * r * k, fw.y + Math.sin(a) * r * k + q * q * 9 - oy, 1 + (q < .5 ? 1 : 0), 1 + (q < .5 ? 1 : 0)); } if (q < .5) { g.globalAlpha = .4; for (let i = 0; i < 8; i++) R(g, fw.c, fw.x - 12 + (i * 31) % 26, I.HZ + 10 + i * 4 - oy, 4, 1); } g.globalAlpha = 1; } } }
  }
}
/* 바닷길 비둘기: 쪼아 먹다가 캐릭터가 다가오면 날아간다. 밤에는 없다 */
let pg = [];
function birds(dt, oy) {
  if (tk === "night") return; if (!pg.length) pg = [0, 1, 2].map(i => ({ x: W * .28 + i * 13, y: IN.PY + 17 + i * 5, t: i, f: i % 2, fly: 0 }));
  pg.forEach((b, i) => { b.t += dt; if (b.fly) { b.x += 46 * dt; b.y -= 52 * dt; g.drawImage(A.gull[(b.t * 9 | 0) % 2], b.x | 0, b.y - oy | 0); if (b.y < 40) { b.fly = 0; b.x = W * (.2 + Math.random() * .5); b.y = IN.PY + 16 + i * 6; b.t = -2 - Math.random() * 3; } return; } if (b.t < 0) return;
    if (fr.some(c => c.go && Math.hypot(c.x - b.x - 5, c.y - b.y - 7) < 17)) { b.fly = 1; return; } if (Math.random() < dt * .4) b.f ^= 1; if ((b.t % 4) < .6) b.x += (b.f ? -7 : 7) * dt; const s = A.pigeon[(b.t * 2.2 + i | 0) % 3 === 0 ? 1 : 0]; R(g, "rgba(40,22,10,.25)", b.x + 1, b.y + 7 - oy, 7, 2); g.save(); if (b.f) { g.translate((b.x | 0) + 10, 0); g.scale(-1, 1); g.drawImage(s, 0, b.y - oy | 0); } else g.drawImage(s, b.x | 0, b.y - oy | 0); g.restore(); });
}
function introTap(x, y) {
  if (!title.classList.contains("on")) { camY = -1; introT = 9; return; }
  if (Math.hypot(x - sunX(), y - sunY()) < 20) return nextTk();
  const c = fr.slice().sort((p, q) => q.y - p.y).find(f => Math.abs(x - f.x) < 17 && y < f.y + 5 && y > f.y - 38); if (c) return hintOf(c); if (LIFE.introTap(x, y)) return hintHide();
  hintHide(); if (y > IN.PY - 4 && y < IN.PY + 60) { const [a, b] = laneY(); hero.path = [[clamp(x, 14, W - 14), clamp(y, a, b)]]; hero.rest = 4; emote(hero, "!", .7); }
}
async function enter() { LIFE.hush(); hintHide(); sfx("door"); await irisTo(0, hero.x * S, (hero.y - 16) * S); title.classList.remove("on"); title.innerHTML = ""; if (!$("intro").hidden) $("intro-start").click(); roomStart(true); await irisTo(1, sx_(P.x), sy_(P.y - 16));
  /* v111: '시작하기' = 가이드와 코스 짜기. 아직 짠 일정이 없으면 방에서 누구를 눌러야 할지 찾지 않게 나루가 먼저 말을 건다 */
  if (!(ls("made72") && APP.resultModel())) setTimeout(() => { const o = OBJ.find(q => q.id === "route"); if (scene === "room" && !busy && o) { const sp = spotOf(o); goTo(sp[0], sp[1], () => use(o)); } }, 500); }

/* 동그랗게 닫히고 열리는 화면 전환 */
async function irisTo(open, cx, cy) {
  const w = innerWidth, h = innerHeight, q = iris.getContext("2d"), r = root.getBoundingClientRect(), D = 6; iris.width = w / D | 0; iris.height = h / D | 0; iris.hidden = false; cx = (r.left + cx) / D; cy = (r.top + cy) / D; const max = Math.hypot(w, h) / D, n = CALM ? 1 : 11;
  for (let i = 1; i <= n; i++) { const k = open ? i / n : 1 - i / n; q.globalCompositeOperation = "source-over"; q.fillStyle = "#1c0f08"; q.fillRect(0, 0, iris.width, iris.height); if (k > 0) { q.globalCompositeOperation = "destination-out"; A.disc(q, "#000", cx | 0, cy | 0, max * k * k | 0, max * k * k | 0); } await wait(22); }
  if (open) iris.hidden = true;
}

/* ================= 방 ================= */
let P = null, NPC = {}, CAT = null, OBJ = [], camX = 0, camR = 0, near = null, busy = false, wins = [], dust = [];
const sx_ = x => (x - camX) * S, sy_ = y => (y - camR) * S;
const SOLID = [[118, 90, 20, 12], [76, 92, 14, 14], [8, 142, 66, 34], [138, 132, 62, 28], [70, 218, 56, 28], [8, 226, 30, 16], [162, 238, 40, 14], [8, 284, 66, 30], [154, 300, 46, 20], [166, 360, 36, 14], [8, 366, 32, 12], [44, 362, 37, 16], [128, 368, 34, 12]];
const free = (x, y) => x >= 15 && x <= A.RW - 15 && y >= 97 && y <= 377 && !SOLID.some(([a, b, w, h]) => x + 9 > a && x - 9 < a + w && y + 2 > b && y - 4 < b + h);
function buildRoom() {
  const a = A.O, I = (id, x, y, im, spot, label, go, up) => ({ id, x, y, im, w: im.width, h: im.height, base: y + im.height, spot, label, go, up }), D = (d, x, y, im, spot) => ({ ...I("", x, y, im, spot), d });   /* D = 꾸밈 물건: 누르면 반응한다(life.js) */
  OBJ = [I("map", 65, 9, a.map(), [104, 100], () => M("지도", "Map", "地图", "地図"), talkMap, 1), I("hot", 8, 98, a.cart(), [86, 172], () => M("뜨는 곳", "Trending", "热门", "人気"), talkHot), I("log", 138, 96, a.desk(), [146, 186], () => "", talkLog, 1), I("route", 70, 206, a.table(), [142, 262], () => "", talkRoute),
    I("me", 8, 186, a.mirror(), [23, 261], () => M("거울", "Mirror", "镜子", "かがみ"), talkMirror), I("ride", 162, 192, a.stop(), [178, 264], () => M("타는 법", "Transit", "乘车", "乗り方"), talkRide), I("rest", 8, 270, a.sofa(), [86, 312], () => "", talkSofa), I("snd", 154, 274, a.radio(), [142, 318], () => M("라디오", "Radio", "收音机", "ラジオ"), talkRadio),
    I("lang", 166, 328, a.globe(), [150, 346], () => M("언어", "Language", "语言", "言語"), talkLang), D("crate", 119, 84, TH.obj("crate") || a.crate(), [126, 112]), D("umb", 77, 80, a.umb(), [96, 112]), D("plant", 6, 326, TH.obj("plant") || a.plant(), [46, 334]), D("bags", 44, 338, a.bags(), [90, 352]), D("tube", 128, 350, TH.obj("tube") || a.tube(), [114, 366]), { id: "exit", x: 84, y: 364, w: 40, h: 36, base: 0, spot: [104, 374], label: () => M("나가기", "Exit", "出口", "出口"), go: talkExit, door: 1 }];
  const gi = guideId(), lo = logId(); NPC = { route: walker(gi, 142, 244, { home: [142, 244], rest: 3 }), log: walker(lo, 166, 178, { home: [166, 178], rest: 5, flip: false }) }; CAT = { x: 100, y: 330, t: 0, dir: 1, st: 2, rest: 4, path: null };
}
function base() { if (!BASE || BASE.tk !== tk) { BASE = { tk, c: A.roomBase(tk), l: A.lightMap(tk) }; wins = [[12, A.windowArt(tk, 46, 46)], [150, A.windowArt(tk, 46, 46)]]; } }
function roomStart(fresh) {
  scene = "room"; bars(); root.hidden = false; root.dataset.s = "room"; H.classList.add("g-cover"); base();
  size(); if (!OBJ.length || fresh) buildRoom(); if (!P || fresh) P = walker(me, 104, 372, { spd: 74 }); P.act = null; for (const k in NPC) { LIFE.stop(NPC[k]); NPC[k].talk = false; } LIFE.enter(); P.who = me; P.path = null; P.go = false;
  if (fresh) { P.back = true; P.path = [[104, 336]]; P.then = () => { P.back = false; if (!ls("adgMet")) setTimeout(() => emote(NPC.route, "!", 4), 200); }; busy = false; }
  paintTags(); paintHud(); camSet(1);
  { const k = new Date().toDateString() + TH.now.key + TH.now.wx; if (fresh && ls("adgThSeen") !== k && TH.note().t) { ls("adgThSeen", k); setTimeout(() => { if (scene === "room") banner(); }, 900); } }   /* v111: 그날 처음 방에 들어오면 오늘 분위기를 알려 준다 */
}
function paintTags() {
  if (scene !== "room") return;
  tags.innerHTML = OBJ.filter(o => o.label && o.label()).map(o => `<span class="g-tag${o.door ? " door" : ""}" data-o="${o.id}">${E(o.label())}</span>`).join("") + `<span class="g-tag npc" data-n="route"><em>${M("추천 경로", "Routes", "推荐路线", "おすすめルート")}</em>${E(nm(NPC.route.who))}</span><span class="g-tag npc" data-n="log"><em>${M("여행 기록", "Trip log", "旅行记录", "旅の記録")}</em>${E(nm(NPC.log.who))}</span><span class="g-tag me">${E(nm(me))}</span>`;
  tagEl = [...tags.children];
}
let tagEl = [], LM = null;
function paintHud() {
  if (scene !== "room") return; const d = new Date(), wd = d.getDay(), hh = d.getHours(), mm = String(d.getMinutes()).padStart(2, "0"), has = !!ls("made72");
  const h = `<div class="g-sign"><b>${M("여행자의 방", "Traveler’s Room", "旅人的房间", "旅人の部屋")} ${TH.ICON[TH.now.key] || ""}</b><small>${has ? M("할 일: 지도에서 일정 따라가기", "Quest: follow your plan on the map", "任务：在地图上跟着行程走", "クエスト：地図で予定をたどる") : M(`할 일: ${nm(guideId())}에게 추천 경로 받기`, `Quest: ask ${nm(guideId())} for a route`, `任务：向${nm(guideId())}要推荐路线`, `クエスト：${nm(guideId())}にルートを聞く`)}</small></div>
   <button type="button" class="g-clock" data-h="time" aria-label="${M("시간대 바꿔 보기", "Preview another time of day", "预览其他时段", "ほかの時間帯を見る")}"><img src="${A.iconURL[tk === "am" ? "sun" : tk === "night" ? "moon" : tk]}" alt=""><span><b>${d.getMonth() + 1}/${d.getDate()} ${M("일월화수목금토"[wd], ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][wd], "日一二三四五六"[wd], "日月火水木金土"[wd])} ${pin ? "" : `${hh}:${mm}`}</b><small>${L4(TN[tk])}${pin ? ` · ${M("미리 보기", "preview", "预览", "プレビュー")}` : ""}</small><u class="dial" style="--p:${(((pin ? { morning: 7, am: 10.5, pm: 14.5, eve: 18.5, night: 0.5 }[tk] : hh + d.getMinutes() / 60) + 19) % 24 / 24 * 100).toFixed(1)}%"><i></i></u></span></button>
   <div class="g-icons"><button type="button" data-h="snd" aria-pressed="${snd.on}" aria-label="${M("소리", "Sound", "声音", "音")}"><img src="${A.iconURL.note}" alt=""></button><button type="button" data-h="bag" aria-label="${M("바로 가기", "Shortcuts", "快捷方式", "ショートカット")}"><img src="${A.iconURL.bag}" alt=""></button></div>`;
  if (hud._h !== h) { hud._h = h; hud.innerHTML = h; }
  hudB = hud.offsetTop + hud.offsetHeight + 4;
}
let hudB = 0;
setInterval(() => { if (scene === "room") paintHud(); }, 15000);
hud.addEventListener("click", e => { const b = e.target.closest("[data-h]"); if (!b || busy) return; b.dataset.h === "snd" ? sound(!snd.on) : b.dataset.h === "time" ? nextTk() : talkBag(); });
function camSet(k) { const tx = W >= A.RW ? (A.RW - W) / 2 : clamp(P.x - W / 2, 0, A.RW - W), top = Math.ceil((hudB || 82) / S), lo = A.RH - HH + 10, ty = HH >= A.RH + top ? (A.RH - HH - top) / 2 : clamp(P.y - HH * .52, -top, lo);   /* v111: 예전엔 거의 들어가는 화면(390×844 등)에서 아래 37줄이 늘 잘렸다 */ camX += (tx - camX) * k; camR += (ty - camR) * k; }
/* 길 찾기: 6도트 칸으로 넓게 찾고, 막히지 않으면 곧게 편다 */
function route(x0, y0, x1, y1) {
  const C = 6, nx = Math.ceil(A.RW / C), ny = Math.ceil(A.RH / C), id = (i, j) => j * nx + i, cx = i => i * C + 3; let bi = -1, bd = 1e9, st = -1, sd = 1e9;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (free(cx(i), cx(j))) { const d = Math.hypot(cx(i) - x1, cx(j) - y1), s = Math.hypot(cx(i) - x0, cx(j) - y0); if (d < bd) { bd = d; bi = id(i, j); } if (s < sd) { sd = s; st = id(i, j); } }
  const pv = new Int32Array(nx * ny).fill(-2), q = [st]; pv[st] = -1; for (let k = 0; k < q.length && pv[bi] === -2; k++) { const c = q[k], i = c % nx, j = c / nx | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= ny) continue; const n = id(u, v); if (pv[n] !== -2 || !free(cx(u), cx(v)) || (a && b && (!free(cx(u), cx(j)) || !free(cx(i), cx(v))))) continue; pv[n] = c; q.push(n); } }
  if (pv[bi] === -2) return null; const pts = []; for (let c = bi; c >= 0; c = pv[c]) pts.unshift([cx(c % nx), cx(c / nx | 0)]); if (free(x1, y1)) pts.push([x1, y1]);
  const clear = (a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3); for (let i = 1; i <= n; i++) if (!free(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n)) return false; return true; };
  const out = []; let cur = [x0, y0], i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !clear(cur, pts[j])) j--; out.push(pts[j]); cur = pts[j]; i = j + 1; } return out;
}
function goTo(x, y, then) { const r = route(P.x, P.y, x, y); if (!r) return; P.path = r; P.then = then || null; }
const npcOf = id => NPC[id];
const spotOf = o => npcOf(o.id) ? [clamp(NPC[o.id].x, 15, 190), NPC[o.id].y + 17] : o.spot;
function use(o) { if (!o || busy || !o.go) return; LIFE.hush(); P.path = null; P.go = false; P.act = null; const n = npcOf(o.id); for (const k in NPC) NPC[k].act = null; if (n) { LIFE.stop(n); P.back = true; n.path = null; n.go = false; n.back = false; n.flip = P.x > n.x; } else P.back = !!o.up || o.id === "hot" || o.id === "ride" || o.id === "me"; busy = true; act.hidden = true; sfx("ok"); Promise.resolve(o.go()).catch(e => console.error("talk", e)).finally(() => { busy = false; if (P) P.back = false; hideDlg(); }); }
function roomTap(px, py) {
  if (busy) return; const x = px + camX, y = py + camR; P.act = null;
  if (CAT && Math.abs(x - CAT.x) < 13 && y < CAT.y + 5 && y > CAT.y - 14) { busy = true; CAT.path = null; CAT.st = 2; CAT.rest = 6; talkCat().finally(() => { busy = false; hideDlg(); }); return; }
  if (LIFE.roomTap(x, y)) return;
  const n = Object.keys(NPC).find(k => Math.abs(x - NPC[k].x) < 17 && y < NPC[k].y + 4 - (NPC[k].lift || 0) && y > NPC[k].y - 38 - (NPC[k].lift || 0)), o = n ? OBJ.find(q => q.id === n) : OBJ.filter(q => (q.go || q.d) && x >= q.x - 2 && x <= q.x + q.w + 2 && y >= q.y - 2 && y <= q.y + q.h + 2).sort((a, b) => b.base - a.base)[0];
  if (o && o.d) return LIFE.touch(o); const z = !o && LIFE.zone(x, y); if (z) { return LIFE.touch(z); }
  if (o) { if (n) LIFE.stop(NPC[n]); else LIFE.react(o.id); const s = spotOf(o); if (Math.hypot(P.x - s[0], P.y - s[1]) < 12) use(o); else goTo(s[0], s[1], () => use(o)); } else goTo(x, y);
  dust.push({ x, y: Math.max(y, 92), t: .5, r: 1 });
}
function roomTick(dt) {
  if (!busy && keys.any) { P.path = null; P.then = null; const ox = P.x, oy = P.y; P.act = null; moveK(P, dt, 15, A.RW - 15, 97, 377); if (!free(P.x, P.y)) { if (free(P.x, oy)) P.y = oy; else if (free(ox, P.y)) P.x = ox; else { P.x = ox; P.y = oy; } } }
  const was = P.t; stepW(P, dt); if (P.go && (was * 4 | 0) !== (P.t * 4 | 0)) dust.push({ x: P.x + (P.flip ? -7 : 7), y: P.y, t: .35 });
  for (const k in NPC) { const n = NPC[k]; LIFE.npc(n, k, dt); stepW(n, dt); if (n.flash > 0) n.flash -= dt; }
  LIFE.roomTick(dt); const C = CAT; C.t += dt; if (C.path) { const [tx, ty] = C.path[0], dx = tx - C.x, dy = ty - C.y, d = Math.hypot(dx, dy); C.st = 0; if (d < 1) { C.path.shift(); if (!C.path.length) { C.path = null; C.st = 2; } } else { C.x += dx / d * 24 * dt; C.y += dy / d * 24 * dt; if (Math.abs(dx) > .5) C.dir = dx > 0 ? 1 : -1; } } else { C.rest -= dt; const zz = tk === "night" || tk === "pm", at = Math.hypot(C.x - 104, C.y - 153) < 4; if (zz && at) { C.rest = 2; C.z = 1; } else C.z = 0; if (C.rest < 0 && zz && !at) { C.rest = 2; C.path = route(C.x, C.y, 104, 153); } else if (C.rest < 0) { C.rest = 4 + Math.random() * 6; C.path = route(C.x, C.y, 24 + Math.random() * 160, 180 + Math.random() * 190); } }
  camSet(Math.min(1, dt * 6)); const ox = Math.round(camX), oy = Math.round(camR);
  g.fillStyle = "#23130a"; g.fillRect(0, 0, W, HH); g.drawImage(BASE.c, -ox, -oy); wins.forEach(([x, c], i) => { g.drawImage(c, x - ox, 12 - oy); view(x - ox, 12 - oy, i); TH.win(g, x - ox, 12 - oy, i, T, tk); }); LIFE.floorFx(g, ox, oy, T);
  /* 문 앞 · 고를 수 있는 자리 빛 */
  const pul = (T * 2.4 | 0) % 2; g.globalAlpha = .55; A.disc(g, "#ffe98a", 104 - ox, 374 - oy, 15 + pul, 4 + pul); g.globalAlpha = 1; A.disc(g, "#2f8f88", 104 - ox, 374 - oy, 12, 2);
  const L = OBJ.filter(o => o.im).map(o => [o.id === "map" ? 0 : o.base - 3, () => { LIFE.drawObj(g, o, ox, oy); live(o, ox, oy); }]).concat(LIFE.items(g, ox, oy), TH.items(g, ox, oy, T));
  L.push([P.y, () => drawW(P, ox, oy)], [CAT.y, () => { const s = A.cat[C.st === 2 ? 2 : (C.t * 6 | 0) % 2], x = C.x - ox - 11 | 0; R(g, "rgba(40,22,10,.25)", x + 3, C.y - oy - 1, 16, 2); g.save(); if (C.dir < 0) { g.translate(x + 22, 0); g.scale(-1, 1); g.drawImage(s, 0, C.y - oy - 10 | 0); } else g.drawImage(s, x, C.y - oy - 10 | 0); g.restore(); if (CAT.z) { const p = (T * .5) % 1; g.globalAlpha = 1 - p; A.map(g, x + 14 + p * 5 | 0, C.y - oy - 14 - p * 10 | 0, ["aaa", ".a.", "aaa"], { a: "#fffaf0" }); g.globalAlpha = 1; } }]);
  for (const k in NPC) L.push([NPC[k].y, () => { const n = NPC[k]; drawW(n, ox, oy); if (n.flash > 0) { g.globalAlpha = .7; A.disc(g, "#ffffff", n.x - ox + (n.flip ? -4 : 4) | 0, n.y - oy - 12 | 0, 7, 7); g.globalAlpha = 1; } }]);
  dust = dust.filter(d => (d.t -= dt) > 0); dust.forEach(d => { if (d.r) { g.globalAlpha = d.t * 1.6; const r = 9 - d.t * 12 | 0; R(g, "#fffaf0", d.x - ox - r, d.y - oy, 2, 1); R(g, "#fffaf0", d.x - ox + r, d.y - oy, 2, 1); R(g, "#fffaf0", d.x - ox, d.y - oy - r / 2, 1, 1); R(g, "#fffaf0", d.x - ox, d.y - oy + r / 2, 1, 1); g.globalAlpha = 1; } else { g.globalAlpha = d.t; R(g, "#f7dcb4", d.x - ox - 1, d.y - oy - (.35 - d.t) * 9, 3, 2); g.globalAlpha = 1; } });
  L.sort((a, b) => a[0] - b[0]).forEach(l => l[1]()); LIFE.roomFx(g, ox, oy, dt, T); LIFE.drawBub(dt, ox, oy);
  /* 빛: 어두운 시간은 등불 둘레만 환하고, 창가에는 먼지가 햇살에 떠다닌다 */
  const t = A.SKY[tk]; if (BASE.l) { let m = BASE.l, x = -ox, y = -oy;
    if (t.lamp) { /* 사람 둘레는 조금 더 밝게 */ if (!LM || LM.width !== W || LM.height !== HH) LM = cv(W, HH); const q = LM.getContext("2d"); q.globalAlpha = 1; R(q, t.room, 0, 0, W, HH); q.drawImage(BASE.l, -ox, -oy); [P, NPC.route, NPC.log].forEach(c => [26, 19, 12].forEach(r => { q.globalAlpha = .26; A.disc(q, "#fff0d4", c.x - ox | 0, c.y - 16 - oy | 0, r, r); })); m = LM; x = y = 0; }
    if (TH.now.wx && !t.lamp) { g.globalCompositeOperation = "multiply"; R(g, TH.now.wx === "snow" ? "#e4e6ee" : "#d2d6e0", 0, 0, W, HH); g.globalCompositeOperation = "source-over"; } else { g.globalCompositeOperation = "multiply"; g.drawImage(m, x, y); g.globalCompositeOperation = "source-over"; } }   /* v111: 흐린 날엔 햇살 줄기 없이 */
  const tb = TH.bulbs(g, ox, oy, T, !!t.lamp); if (t.lamp || LIFE.on("lights")) bulbs(ox, oy, !tb); mood(ox, oy);   /* v111: 공휴일엔 줄전구 자리에 장식 */ if (tk !== "night" && !TH.now.wx) { const [c, , sl, len] = t.beam; for (let i = 0; i < 22; i++) { const p = (T * .05 + i * .137) % 1, yy = p * len * .9, x = (i % 2 ? 158 : 20) + (i * 13) % 34 + yy * sl + Math.sin(T * .7 + i) * 3; if (x < 7 || x > A.RW - 7) continue; g.globalAlpha = (.35 + .35 * Math.sin(T * 1.6 + i * 2)) * (1 - p); R(g, c, x - ox, 80 + yy - oy, 1, 1); } g.globalAlpha = 1; }
  /* 가까운 것 */
  near = null; if (!busy) { let bd = 24; OBJ.forEach(o => { if (!o.go) return; const s = spotOf(o), d = Math.hypot(P.x - s[0], P.y - s[1]); if (d < bd) { bd = d; near = o; } }); }
  if (!!near !== !act.hidden || (near && act._o !== near.id + state.lang)) { act.hidden = !near; if (near) { act._o = near.id + state.lang; const n = npcOf(near.id); act.innerHTML = `<i></i>${n ? M(`${nm(n.who)}에게 말 걸기`, `Talk to ${nm(n.who)}`, `和${nm(n.who)}说话`, `${nm(n.who)}と話す`) : E(near.label() || M("쉬어 가기", "Take a rest", "休息一下", "ひと休み"))}`; } }
  const ic = document.querySelector("#g .g-icons"), ib = ic && ic.offsetParent && ic.getBoundingClientRect(), rb = root.getBoundingClientRect();
  const PL = [], dlT = dl && !dl.hidden ? dl.getBoundingClientRect().top - rb.top : null; tagEl.forEach(el => { let x, y; if (el.dataset.n) { const n = NPC[el.dataset.n]; x = n.x; y = n.y - 42 - (n.lift || 0); el.style.opacity = n.bub ? 0 : 1; } else if (el.classList.contains("me")) { x = P.x; y = P.y - 41; el.style.opacity = P.bub ? 0 : 1; } else { const o = OBJ.find(q => q.id === el.dataset.o); x = o.x + o.w / 2; y = o.door ? 356 : o.y - 1; if (o.id === "map") y = o.y + 8; } const hw = (el.offsetWidth || 60) / 2 + 3; let X = clamp(sx_(x), hw, W * S - hw); const under = ib && X + hw > ib.left - rb.left && sy_(y) > ib.top - rb.top && sy_(y) - (el.offsetHeight || 16) < ib.bottom - rb.top;   /* 오른쪽 음악 · 가방 단추 밑에 깔린 이름표도 */
    if ((under || sy_(y) - (el.offsetHeight || 16) < (hudB || 82)) && !el.dataset.n && !el.classList.contains("me")) el.style.opacity = 0; else if (!el.dataset.n && !el.classList.contains("me")) el.style.opacity = "";   /* 위 상태판 밑으로 들어간 물건 이름표는 감춘다(반쯤 삐져나오지 않게) */ let Y = sy_(y); if (el.dataset.n || el.classList.contains("me")) { const th = (el.offsetHeight || 16) + 2; if (Y - th < (hudB || 82)) Y = sy_(y + 46) + th; if (ib && Y > ib.top - rb.top && Y - th < ib.bottom - rb.top && X + hw > ib.left - rb.left) X = Math.max(hw, ib.left - rb.left - hw);   /* 오른쪽 단추 밑에 깔리면 왼쪽으로 */   /* 머리 위 이름표가 위 상태판 밑에 깔리면 발밑으로 */ for (let k = 0; k < 3; k++) { const hit = PL.find(q => Math.abs(q.X - X) < q.hw + hw && Math.abs(q.Y - Y) < th); if (!hit) break; Y = hit.Y - th; } if (dlT != null && Y > dlT + 2) el.style.opacity = 0; if (el.style.opacity !== "0") PL.push({ X, Y, hw }); }   /* v111(12-21 방 다시 보기): 대화창 뒤에 깔린 캐릭터 이름표가 말하는 사람 이름 옆으로 삐져나와 'But Butter'처럼 보였다 → 대화창에 가린 이름표는 감춘다 */   /* v111: 캐릭터끼리 가까우면 이름표가 겹쳤다 → 뒤엣것을 위로 비켜 쌓는다 */
    el.style.transform = `translate(${X | 0}px,${Y | 0}px) translate(-50%,-100%)`; });   /* v111: 화면 가장자리에서 이름표가 잘리지 않게 */
}
/* 창밖: 지나가는 배와 갈매기 */
function view(x, y, i) {
  const e = { am: 9, pm: 10, morning: 12, eve: 11, night: 14 }[tk], a = x + e, b = x + 46 - e, put = (c, X, Y, w, h) => { for (let k = 0; k < w; k++) { const u = X + k | 0; if (u >= a && u < b && u !== x + 22 && u !== x + 23) R(g, c, u, Y, 1, h); } };
  const bx = a - 8 + (T * 1.6 + i * 14) % 38, gx = a - 6 + (T * 5 + i * 9) % 44; put("#3a2113", bx, y + 31, 7, 1); put(i ? "#e2503e" : "#fffaf0", bx + 1, y + 30, 5, 1); put("#fffaf0", bx + 2, y + 28, 2, 2); if (tk !== "night") { const u = (T * 4 | 0) % 2; put("#fffaf0", gx, y + 12 + u, 2, 1); put("#fffaf0", gx + 3, y + 12 + u, 2, 1); put("#5a5a6c", gx + 2, y + 13, 1, 1); } else if ((T + i) % 2 < 1) put("#ffe08a", bx + 3, y + 29, 1, 1);
}
/* 시간대 분위기: 아침 = 물안개 낀 햇살, 오후 = 바닥에 어른거리는 나뭇잎 그림자, 저녁 = 노을빛과 촛불, 밤 = 벽과 천장에 도는 별빛 */
function mood(ox, oy) {
  if (tk === "morning") { for (let i = 0; i < 3; i++) { g.globalAlpha = .09; A.disc(g, "#fff4dc", 60 + i * 46 + Math.sin(T * .3 + i * 2) * 10 - ox | 0, 112 + i * 9 - oy, 44, 9); } g.globalAlpha = 1; }
  else if (tk === "pm") { g.fillStyle = "#5a3a12"; const sw = Math.sin(T * .8) * 2; [[30, 118], [44, 132], [22, 148], [166, 112], [150, 126], [172, 140], [138, 156], [40, 164]].forEach(([x, y], i) => { g.globalAlpha = .13; const a = x - ox + sw * (1 + i % 3 * .4) | 0, b = y - oy; A.disc(g, "#5a3a12", a, b, 6, 2); A.disc(g, "#5a3a12", a + 5, b + 4, 5, 2); A.disc(g, "#5a3a12", a - 4, b + 5, 4, 1); }); g.globalAlpha = 1; }
  else if (tk === "eve") { [[30, 44], [176, 44]].forEach(([x, y]) => { g.globalAlpha = .12; A.disc(g, "#ff8a4a", x - ox, y - oy, 34, 30); }); g.globalAlpha = 1; }
  else if (tk === "night") { for (let i = 0; i < 26; i++) { const x = 8 + (i * 53 + T * 1.6) % 192, y = 12 + (i * 29) % 52, a = .35 + .45 * Math.sin(T * 1.1 + i * 1.9); if (a < .05 || (x > 10 && x < 60 && y > 10) || (x > 148 && x < 198 && y > 10)) continue; g.globalAlpha = a; R(g, i % 4 ? "#cfe0ff" : "#ffe9a8", x - ox, y - oy, i % 5 ? 1 : 2, i % 5 ? 1 : 2); } g.globalAlpha = 1; }
}
/* 저녁부터 벽 줄전구와 탁자 등잔에 불이 든다 */
function bulbs(ox, oy, str) {
  if (str) for (let i = 0; i < 14; i++) { const x = 8 + i * 14.6 - ox | 0, y = 11 + Math.round(Math.abs(Math.sin(i * 1.57)) * 3) - oy, c = ["#ffdf6b", "#ff9a7a", "#9fe8dc", "#ffc0d8"][i % 4], on = Math.sin(T * 1.8 + i * 1.3) > -.75; if (on) { g.globalAlpha = .28; A.disc(g, c, x + 1, y + 1, 4, 4); g.globalAlpha = 1; } R(g, A.OL, x, y - 2, 2, 1); R(g, on ? c : "#8f6a3c", x, y - 1, 2, 3); R(g, on ? "#fffbe0" : "#b08850", x, y - 1, 1, 1); }
  const f = (T * 7 | 0) % 3; [[114, 204], [187, 112]].forEach(([x, y], i) => { g.globalAlpha = .2; A.disc(g, "#ffd98a", x - ox, y - oy, 9 + (f === 1 ? 1 : 0), 8); g.globalAlpha = 1; if (!i) { R(g, "#ffb54a", x - 1 - ox, y - 2 - oy - (f ? 1 : 0), 3, 4); R(g, "#fff6c8", x - ox, y - oy, 1, 2); } });
}
/* 움직이는 물건: 김 나는 어묵 · 반짝이는 핀 · 라디오 음표 */
function live(o, ox, oy) {
  const x = o.x - ox, y = o.y - oy;
  if (o.id === "hot") for (let i = 0; i < 3; i++) { const p = (T * .7 + i * .33) % 1; g.globalAlpha = .6 * (1 - p); R(g, "#ffffff", x + 12 + i * 6 + Math.sin(T * 3 + i) * 2, y + 36 - p * 12, 2, 3); g.globalAlpha = 1; }
  else if (o.id === "route") { const m = TH.meal(tk) || A.meal[tk]; g.drawImage(m, x + 1, y + 8 - m.height + 4); if (tk !== "pm" && tk !== "am") for (let i = 0; i < 2; i++) { const p = (T * .5 + i * .5) % 1; g.globalAlpha = .55 * (1 - p); R(g, "#fff", x + 4 + i * 2 + Math.sin(T * 2.6 + i * 2) * 1.5, y - p * 10, 1, 3); } g.globalAlpha = 1; R(g, A.OL, x + 42, y - 1, 5, 9); R(g, "#ffdf6b", x + 43, y, 3, 2); R(g, "#c98248", x + 43, y + 5, 3, 2); R(g, "#fff6dc", x + 43, y + 2, 3, 3); }
  else if (o.id === "me") { /* 거울: 바로 앞(아래쪽)에 선 친구만, 선 자리 그대로 비친다. 멀어지면 뒤로 물러나 작은 칸 밖으로 사라진다. 거울을 보면 얼굴, 등지면 뒷모습 */
    const fy = o.y + 56, L = [P, ...Object.values(NPC)].filter(c => c && !c.lift && Math.abs(c.x - o.x - 15) < 14 && c.y > fy && c.y < fy + 44).sort((p, q) => q.y - p.y); if (!L.length) return;
    g.save(); g.beginPath(); for (let j = -15; j <= 15; j++) { const w = Math.round(8 * Math.sqrt(1 - j * j / 240)); g.rect(x + 15 - w, y + 23 + j, w * 2 + 1, 1); } g.clip();
    L.forEach(c => { const d = c.y - fy, f = c.go ? [0, 1, 2, 3][wf(c)] : 0, n = c.back ? f || (c.blink < 0 ? 4 : c.talk && (c.t * 9 | 0) % 2 ? 5 : 0) : [6, 7, 6, 8][f], X = Math.round(c.x - ox - 20), Y = Math.round(fy - oy - d * .4 - 37); g.globalAlpha = .85 * clamp((44 - d) / 12, 0, 1) * clamp((14 - Math.abs(c.x - o.x - 15)) / 4, 0, 1); if (c.flip) { g.save(); g.translate(X + 40, 0); g.scale(-1, 1); g.drawImage(img[c.who], n * 40, 0, 40, 40, 0, Y, 40, 40); g.restore(); } else g.drawImage(img[c.who], n * 40, 0, 40, 40, X, Y, 40, 40); });
    g.globalAlpha = .3; for (let i = 0; i < 10; i++) R(g, "#fff", x + 8 + i, y + 30 - i * 1.5, 2, 1); g.restore(); g.globalAlpha = 1; }
  else if (o.id === "map") { const k = (T * 1.2 | 0) % 5, p = [[22, 10], [46, 17], [57, 11], [30, 26], [33, 41]][k]; g.globalAlpha = .6; R(g, "#fff", x + p[0] - 4, y + p[1] - 2, 1, 1); R(g, "#fff", x + p[0] + 4, y + p[1] - 2, 1, 1); R(g, "#fff", x + p[0], y + p[1] - 7, 1, 2); g.globalAlpha = 1; }
  else if (o.id === "snd" && snd.on) for (let i = 0; i < 2; i++) { const p = (T * .6 + i * .5) % 1; g.globalAlpha = 1 - p; A.map(g, x + 12 + i * 14 + Math.sin(T * 3 + i * 2) * 3 | 0, y - p * 18 | 0, ["..aa", "..a.", "..a.", "aaa.", "aaa."], { a: i ? "#2f8f88" : "#e2475a" }); g.globalAlpha = 1; }
  else if (o.id === "ride") { /* 장난감 버스가 가끔 선반 위를 살짝 오간다 */ const p = T % 12, d = LIFE.on("bus") ? Math.abs(Math.sin(T * 4)) : p < 2 ? p / 2 : p < 6 ? 1 : p < 8 ? (8 - p) / 2 : 0; g.drawImage(A.toy, x + 5 + Math.round(d * 13), y + 24); }
}

/* ================= 조작: 바닥 탭 · 끌기(조이스틱) · 방향키 ================= */
const keys = { x: 0, y: 0, any: false, d: {} };
function moveK(c, dt, x0, x1, y0, y1) { const l = Math.hypot(keys.x, keys.y) || 1, s = c.spd * (c === hero && scene === "intro" ? 2.2 : 1) * dt, k = Math.min(1, l); c.x = clamp(c.x + keys.x / l * k * s, x0, x1); c.y = clamp(c.y + keys.y / l * k * s, y0, y1); c.go = true; if (Math.abs(keys.x) > .2) c.flip = keys.x > 0; c.back = keys.y < -Math.abs(keys.x) * 1.2; }
function setK(x, y) { const was = keys.any; keys.x = x; keys.y = y; keys.any = Math.hypot(x, y) > .25; if (was && !keys.any) { const c = scene === "room" ? P : hero; if (c && !c.path) { c.go = false; c.back = false; } } }
const KM = { ArrowLeft: "l", a: "l", ArrowRight: "r", d: "r", ArrowUp: "u", w: "u", ArrowDown: "d", s: "d" };
function keyMove() { const d = keys.d; setK((d.r ? 1 : 0) - (d.l ? 1 : 0), (d.d ? 1 : 0) - (d.u ? 1 : 0)); }
addEventListener("keydown", e => {
  if (!qk.hidden) { if (e.key === "Escape") qkClose(); return; } if (!dl.hidden) { dlgKey(e); return; } if (root.hidden || !bye.hidden) return; const k = KM[e.key.length === 1 ? e.key.toLowerCase() : e.key];
  if (k) { e.preventDefault(); keys.d[k] = 1; keyMove(); } else if ((e.key === " " || e.key === "Enter") && scene === "room" && near && !busy) { e.preventDefault(); use(near); } else if (e.key === "Enter" && scene === "intro" && !busy && title.classList.contains("on") && !(document.activeElement && title.contains(document.activeElement))) enter();
});
addEventListener("keyup", e => { const k = KM[e.key.length === 1 ? e.key.toLowerCase() : e.key]; if (k) { keys.d[k] = 0; keyMove(); } });
addEventListener("blur", () => { keys.d = {}; setK(0, 0); });
let pt = null;
root.addEventListener("pointerdown", e => { if (e.target !== cvs) return; const r = root.getBoundingClientRect(); pt = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, j: false }; try { cvs.setPointerCapture(e.pointerId); } catch (x) {} });
root.addEventListener("pointermove", e => { if (!pt || e.pointerId !== pt.id || busy) return; const r = root.getBoundingClientRect(), dx = e.clientX - r.left - pt.x, dy = e.clientY - r.top - pt.y, l = Math.hypot(dx, dy); if (!pt.j && l < 14) return; pt.j = true; joy.hidden = false; joy.style.transform = `translate(${pt.x}px,${pt.y}px)`; const m = Math.min(1, 34 / l); joy.firstChild.style.transform = `translate(${dx * m}px,${dy * m}px)`; setK(clamp(dx / 34, -1, 1), clamp(dy / 34, -1, 1)); });
const up = e => { if (!pt || e.pointerId !== pt.id) return; const p = pt; pt = null; joy.hidden = true; if (p.j) { setK(0, 0); return; } if (e.type === "pointerup") (scene === "intro" ? introTap : roomTap)(p.x / S, p.y / S); };
root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
act.addEventListener("click", () => use(near));

/* ================= 대화 상자 ================= */
const dt_ = dl.querySelector(".gd-tx"), dch = dl.querySelector(".gd-ch"), dfc = dl.querySelector(".gd-face canvas"), dnm = dl.querySelector(".gd-face b"), dsc = dl.querySelector(".gd-scroll"), dbx = dl.querySelector(".gd-box");
const D = { typing: 0, full: "", res: null, opt: null, who: null, i: 0 };
function face(t) { if (dl.hidden || !D.who) return; const q = dfc.getContext("2d"); q.clearRect(0, 0, 40, 40); if (D.who === "cat") { q.imageSmoothingEnabled = false; q.drawImage(A.cat[2], 2, 0, 12, 10, 2, 6, 36, 30); return; } const fn = D.typing && (t * 9 | 0) % 2 ? 5 : D.opt && D.opt.happy ? 9 : (t % 3) < .14 ? 4 : 0; q.drawImage(img[D.who], fn * 40, 0, 40, 40, 0, 0, 40, 40); TH.wear(q, D.who, fn, 0, 0, "room"); }
function hideDlg() { clearInterval(D.typing); D.typing = 0; dl.hidden = true; dsc.hidden = true; dsc.innerHTML = ""; D.res = null; D.who = null; Object.values(NPC).forEach(n => n.talk = false); if (P) P.talk = false; }
function done() { clearInterval(D.typing); D.typing = 0; dt_.textContent = D.full; dl.classList.add("ready"); Object.values(NPC).forEach(n => n.talk = false); }
/* 말하기. 고를 것이 없으면 누를 때 넘어가고, 있으면 고른 값을 돌려준다 */
function say(who, text, o) { LIFE.hush();
  o = o || {}; clearInterval(D.typing); D.opt = o; D.who = who; D.full = text; dl.hidden = false; dl.classList.remove("ready"); dl.classList.toggle("ask", !!(o.choices || o.html)); dl.classList.toggle("on-map", scene === "app");
  dnm.textContent = who === "cat" ? M("고양이", "Cat", "猫", "ねこ") : nm(who); dt_.textContent = ""; dch.className = "gd-ch" + (o.grid ? " grid" : ""); dch.innerHTML = o.html || (o.choices || []).map((c, i) => `<button type="button" data-i="${i}" class="${c.c || ""}"><i></i><span>${E(c.t)}${c.s ? `<small>${E(c.s)}</small>` : ""}</span></button>`).join(""); dch.scrollTop = 0;
  const np = Object.values(NPC).find(n => n.who === who); Object.values(NPC).forEach(n => n.talk = n === np && scene === "room"); if (P && who === P.who && scene === "room") P.talk = true;
  const chars = [...text]; D.i = 0; if (CALM) done(); else D.typing = setInterval(() => { D.i += 1; dt_.textContent = chars.slice(0, D.i).join(""); if (D.i % 3 === 0) sfx("tick"); if (D.i >= chars.length) { done(); if (P) P.talk = false; } }, 26);
  return new Promise(r => { D.res = v => { D.res = null; r(v); }; if (o.mount) o.mount(dch, v => { sfx("ok"); D.res && D.res(v); }); });
}
dl.addEventListener("click", e => { if (e.target.closest(".gd-scroll")) return; const b = e.target.closest(".gd-ch button[data-i]"); if (b) { sfx("ok"); const c = D.opt.choices[+b.dataset.i]; D.res && D.res(c.v); return; } if (e.target.closest(".gd-ch") && D.opt.html) return; if (D.typing) { done(); return; } if (!D.opt || !(D.opt.choices || D.opt.html)) { sfx("tick"); D.res && D.res(true); } });
function dlgKey(e) {
  const bs = [...dch.querySelectorAll("button")], i = bs.indexOf(document.activeElement), ch = !!(D.opt && D.opt.choices);
  if (e.key === "Escape") { e.preventDefault(); dlgBack(); } else if (/^Arrow/.test(e.key) && ch) { e.preventDefault(); const n = bs[(i + (/Down|Right/.test(e.key) ? 1 : -1) + bs.length) % bs.length]; n && n.focus(); } else if ((e.key === "Enter" || e.key === " ") && i < 0) { e.preventDefault(); if (D.typing) done(); else if (!ch && !(D.opt && D.opt.html)) D.res && D.res(true); else bs[0] && bs[0].focus(); }
}
function dlgBack() { if (dl.hidden) return false; if (D.typing) { done(); return true; } sfx("no"); if (D.res) D.res(D.opt && "cancel" in D.opt ? D.opt.cancel : D.opt && D.opt.choices ? D.opt.choices[D.opt.choices.length - 1].v : true); return true; }
const YES = () => M("응, 좋아!", "Yes, please!", "好啊！", "うん、行く！"), NO = () => M("아니, 나중에", "Not now", "以后再说", "あとで");

/* ================= 방 안 대화 ================= */
/* 방 → 앱 화면 */
async function leave(tab, before) {
  LIFE.hush();  hideDlg(); await irisTo(0, sx_(P.x), sy_(P.y - 16)); scene = "app"; bars(); root.hidden = true; H.classList.remove("g-cover"); if (before) await before(); else APP.go(tab); await wait(60); await irisTo(1, innerWidth / 2, innerHeight / 2);
}
async function home() { if (scene === "room" || scene === "going") return; scene = "going"; hideDlg(); await irisTo(0, innerWidth / 2, innerHeight * .6); roomStart(!P); busy = false; await irisTo(1, sx_(P.x), sy_(P.y - 16)); }
async function talkMap() { if (await say(me, vo(me, "map"), { choices: [{ t: YES(), v: 1 }, { t: NO(), v: 0 }] })) await leave("map"); }
async function talkHot() { if (await say(me, vo(me, "hot"), { choices: [{ t: YES(), v: 1 }, { t: NO(), v: 0 }] })) await leave("hot"); }
/* v110 여행 기록(방의 기록 캐릭터 · 하단 '여행 기록' 탭): 여행 카드(사진 저장 · 보내기)와 탐험 도감을 먼저, 미니홈피 · 기록장은 맨 아래(피칭 피드백: 기록은 SNS에 올린다) */
async function logHub(by) {
  const w = by || (NPC.log && NPC.log.who) || "butter", inRoom = scene === "room", r = TR.last() || (typeof CUR_TRIP !== "undefined" && CUR_TRIP.length ? TR._.result() : null);
  if (inRoom) emote(NPC.log, "v");
  const v = await say(w, vo(w, "log"), { choices: [
    ...(r ? [{ v: 2, t: M("🖼️ 여행 카드 만들기", "🖼️ Make my trip card", "🖼️ 制作旅行卡", "🖼️ 旅カードを作る"), s: M("사진으로 저장해서 SNS에 올려요", "Save as a picture for social media", "存成图片发到社交网络", "画像で保存してSNSへ") }] : []),
    { v: 3, t: M("📖 부산 탐험 도감", "📖 Busan Explorer Book", "📖 釜山探险图鉴", "📖 釜山探検図鑑"), s: M("다녀온 명소 · 동네 배지", "Places visited · area badges", "去过的景点 · 街区徽章", "行った名所・エリアバッジ") },
    { v: 1, t: M("📒 미니홈피 · 기록장", "📒 Minihompy & Trip Board", "📒 迷你小窝 · 记录墙", "📒 ミニホムピ・みんなの記録"), s: M("다른 여행자의 길 보기 · 내 길 올리기", "See others’ routes · share yours", "看看别人的路线 · 分享我的", "ほかの旅人のルート・自分のルートを投稿") },
    { v: 0, t: M("다음에 볼게", "Maybe later", "下次再看", "また今度"), c: "sub" }] });
  if (v === 2) await TR.show(r, false, w);
  else if (v === 3) await HP.book(w);
  else if (v === 1) { const open = () => { window.ADG_LOGDIRECT = 1; APP.go("log"); }; if (inRoom) await leave("log", async () => open()); else { hideDlg(); open(); } }
}
async function talkLog() { await logHub(); }
/* v111(12-21 방 다시 보기): 코스 귀띔의 설명은 코스 전체가 아니라 대표 장소(c.h) 설명이라 '송도 바다 · 케이블카 코스 — 송도 옆 절벽 공원…'처럼 어긋나 보였다 → 장소 이름을 앞에 붙인다 */
const CW = c => (c.h ? L4(c.h) + M(": ", ": ", "：", "：") : "") + L4(c.w);
async function talkSofa() { const c = pick(APP.CC); P.jump = .45; LIFE.react("rest"); await say(me, vo(me, "sofa")); /* v111(12-21): 코스 이름 뒤에 첫 장소 설명이 '…'로 바로 붙어 무슨 말인지 몰랐다 → '이런 코스 어때?' */ await say(me, `${M("이런 코스 어때? ", "How about this course? ", "这条路线怎么样？", "このコースはどう？")}‘${L4(c.t)}’ — ${CW(c)}`); }
async function talkCat() { const c = pick(APP.CC); sfx("ok"); const a = await say("cat", M("야옹. (뭔가 알고 있는 눈빛이다)", "Meow. (It looks like it knows something.)", "喵。（它好像知道些什么）", "ニャー。（何か知っていそうな目だ）"), { choices: [{ t: M("귀띔해 줘", "Give me a tip", "给点提示", "ヒントちょうだい"), v: 1 }, { t: M("쓰다듬기", "Pet the cat", "摸摸它", "なでる"), v: 2 }] }); if (a === 1) { ls("adgHint", c.g); await say("cat", `${M("야옹!", "Meow!", "喵！", "ニャ！")} ${L4(c.t)}. ${CW(c)}`); } else { emote(P, "v"); LIFE.act(P, "pet"); await say("cat", M("골골골…", "Purrrr…", "呼噜呼噜……", "ゴロゴロ…")); await say(me, vo(me, "cat")); } }
async function talkRadio() { sound(!snd.on); await say(me, snd.on ? vo(me, "radioOn") : vo(me, "radioOff")); }
async function talkLang() { const v = await say(me, "Language · 언어 · 语言 · 言語", { grid: 1, choices: LANGS.map(([v, t]) => ({ v, t, c: langOn(v) ? "on" : "" })), cancel: 0 }); if (v) { setLang4(v); await wait(40); paintTags(); hud._h = ""; paintHud(); act._o = ""; } }
async function talkMirror() {
  const v = await say(me, vo(me, "mirror"), { choices: [...IDS.map(k => ({ v: k, t: nm(k), s: L4({ butter: ["식빵을 쓴 새", "The bird in bread", "戴着吐司的小鸟", "食パンをかぶった鳥"], haeri: ["카메라를 멘 갈매기", "The seagull with a camera", "背相机的海鸥", "カメラを持ったカモメ"], naru: ["지도를 든 물고기", "The fish with a map", "拿地图的小鱼", "地図を持った魚"] }[k]), c: k === me ? "on" : "" })), { v: "", t: M("그대로 할래", "Stay as I am", "保持原样", "このままで") }] });
  if (v && v !== me) { me = v; ls("adgMe", me); meVar(); const x = P.x, y = P.y; buildRoom(); P.who = me; P.x = x; P.y = y; P.jump = .45; P.happy = 1.6; P.back = false; emote(P, "v"); paintTags(); hud._h = ""; paintHud(); sfx("win"); await say(me, vo(me, "became"), { happy: 1 }); } }
async function talkRide() { const v = await say(me, vo(me, "ride"), { choices: [{ t: YES(), v: 1 }, { t: M("교통카드는 어떻게 사?", "How do I get a transit card?", "交通卡怎么买？", "交通カードはどう買うの？"), v: 2 }, { t: NO(), v: 0 }] }); if (v === 1) APP.ride(); else if (v === 2) await say(me, HP.cardTip(me)); }
async function talkBag() {
  if (busy) return; busy = true; try { const v = await say(me, vo(me, "bag"), { grid: 1, cancel: "", choices: [["route", M("추천 경로", "Routes", "推荐路线", "おすすめルート")], ["plan", M("일정 화면", "My plan", "行程页面", "予定の画面")], ["map", M("지도", "Map", "地图", "地図")], ["hot", M("뜨는 곳", "Trending", "热门", "人気")], ["log", M("여행 기록", "Trip log", "旅行记录", "旅の記録")], ["ride", M("타는 법", "Transit", "乘车", "乗り方")], ["exit", M("나가기", "Exit", "退出", "終了")], ["", M("닫기", "Close", "关闭", "閉じる")]].map(([v, t]) => ({ v, t })) });
    if (v === "route") await talkRoute(); else if (v === "plan") await leave("route"); else if (v === "ride") APP.ride(); else if (v === "exit") await talkExit(); else if (v) await leave(v); } finally { busy = false; hideDlg(); } }

/* ---------- 추천 경로: 캐릭터가 묻고, 고르면 앱이 계산한다 ---------- */
const P64 = $("plan64"), q64 = s => [...P64.querySelectorAll(s)], iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const day0 = n => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const BACK = () => ({ v: "back", t: M("← 이전 질문", "← Back", "← 上一题", "← 前の質問"), c: "sub" });
function setRange(d, len) { const e = new Date(d); e.setDate(e.getDate() + len - 1); state.start = iso(d); state.end = iso(e); state.dur = len; state.month = d.getMonth() + 1; state.days = padDays(state.days, len); render(); if (typeof calSync === "function") calSync(); }
/* 계절 달력에서 도착하는 날 고르기 */
function calHTML(y, m, len) {
  const f = new Date(y, m, 1), n = new Date(y, m + 1, 0).getDate(), t0 = day0(0), wd = M("일월화수목금토", "SMTWTFS", "日一二三四五六", "日月火水木金土"); let c = ""; for (let i = 0; i < f.getDay(); i++) c += "<s></s>";
  for (let i = 1; i <= n; i++) { const d = new Date(y, m, i); c += `<button type="button" data-d="${iso(d)}"${d < t0 ? " disabled" : ""} class="${[0, 6].includes(d.getDay()) ? "we" : ""}${+d === +t0 ? " td" : ""}">${i}</button>`; }
  return `<div class="g-cal"><header><button type="button" data-m="-1"${y === t0.getFullYear() && m === t0.getMonth() ? " disabled" : ""}>◀</button><b>${M(`${y}년 ${m + 1}월`, `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][m]} ${y}`, `${y}年${m + 1}月`, `${y}年${m + 1}月`)}</b><button type="button" data-m="1">▶</button></header><div class="wd">${[...wd].map(x => `<span>${x}</span>`).join("")}</div><div class="dd">${c}</div></div><button type="button" data-d="back" class="sub"><i></i><span>${E(BACK().t)}</span></button>`; }
function askDay(w, len) { const t = day0(0); let y = t.getFullYear(), m = t.getMonth(); return say(w, vo(w, "cal"), { html: calHTML(y, m, len), cancel: "back", mount: (el, ok) => { el.onclick = e => { const b = e.target.closest("button"); if (!b || b.disabled) return; if (b.dataset.m) { m += +b.dataset.m; y += Math.floor(m / 12); m = (m + 12) % 12; el.innerHTML = calHTML(y, m, len); } else if (b.dataset.d) { el.onclick = null; ok(b.dataset.d); } }; } }); }
const A_ = { who: null, len: 0, date: null, gu: [] };
async function talkRoute() {
  const w = NPC.route.who, has = !!ls("made72") && !!APP.resultModel(); if (!ls("adgMet")) { ls("adgMet", "1"); await say(w, vo(w, "met"), { happy: 1 }); }
  for (;;) {
    const v = await say(w, (TH.line(w) ? TH.line(w) : vo(w, "hi_" + tk)) + " " + vo(w, has ? "plan1" : "plan0"), { choices: [{ v: 1, t: has ? M("새 추천 경로 받기", "Get a new route", "重新推荐路线", "新しいルートをもらう") : M("좋아, 물어봐!", "Sure, ask away!", "好，问吧！", "いいよ、聞いて！") }, ...(has ? [{ v: 2, t: M("지난번 일정 보여 줘", "Show my last plan", "看看上次的行程", "前の予定を見せて") }] : []), { v: 3, t: M("여행지 귀띔만 듣기", "Just give me a tip", "只听听推荐景点", "おすすめだけ聞く") }, { v: 0, t: M("다음에 올게", "See you later", "下次再来", "また来るね") }] });
    if (!v) return; if (v === 3) { const c = pick(APP.CC); ls("adgHint", c.g); await say(w, `${vo(w, "tip")} ${L4(c.t)}! ${CW(c)}`, { happy: 1 }); continue; }
    if (v === 2) return showPlan(w); if (await quiz(w)) return showPlan(w, true);
  }
}
async function quiz(w) {
  let i = 0, day = 0; A_.gu = []; const btnTx = b => [...b.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join("").trim();
  const steps = [
    () => say(w, vo(w, "q1"), { grid: 1, cancel: "back", choices: [...q64(".p64-who [data-w]").map(b => ({ v: b.dataset.w, t: btnTx(b), s: b.querySelector("small")?.textContent })), BACK()] }).then(v => v === "back" ? v : (A_.who = v)),
    () => say(w, vo(w, "q2"), { grid: 1, cancel: "back", choices: [...[1, 2, 3, 4].map(n => ({ v: n, t: n === 1 ? M("당일치기", "Day trip", "一日游", "日帰り") : M(`${n - 1}박 ${n}일`, `${n} days`, `${n - 1}晚${n}天`, `${n - 1}泊${n}日`) })), BACK()] }).then(v => v === "back" ? v : (A_.len = v)),
    async () => { for (;;) { const t = new Date().getDay(), sat = (6 - t + 7) % 7; const v = await say(w, vo(w, "q3"), { grid: 1, cancel: "back", choices: [{ v: 0, t: M("오늘", "Today", "今天", "今日") }, { v: 1, t: M("내일", "Tomorrow", "明天", "明日") }, { v: sat || 7, t: sat ? M("이번 주 토요일", "This Saturday", "这周六", "今週の土曜") : M("다음 주 토요일", "Next Saturday", "下周六", "来週の土曜") }, { v: "cal", t: M("달력에서 고르기", "Pick on a calendar", "从日历选择", "カレンダーで選ぶ") }, BACK()] }); if (v === "back") return v; if (v !== "cal") { A_.date = day0(v); return 1; } const d = await askDay(w, A_.len); if (d !== "back") { A_.date = new Date(d + "T00:00:00"); return 1; } } },
    async () => { for (;;) { const v = await askGu(w, day); if (v === "back") { if (day > 0) { day--; A_.gu.length = day; continue; } return v; } if (v === "auto") { const own = A_.gu.filter(Boolean), rest = guOrder(own[0]).map(x => x.g).filter(x => !own.includes(x)); while (A_.gu.length < A_.len) A_.gu.push(rest.shift() || own[0]); return 1; } A_.gu[day] = v; if (++day >= A_.len) return 1; } }
  ];
  while (i < steps.length) { if (i === 3) { day = 0; A_.gu = []; } const r = await steps[i](); if (r === "back") { if (!i) return false; i--; } else i++; }
  try { localStorage.removeItem("adgQkNow"); } catch (e) {}
  await say(w, vo(w, "ok_" + (["s", "f", "fa", "c"].includes(A_.who) ? A_.who : "x"))); emote(NPC.route, "z", 3); NPC.route.jump = .45;
  const typing = say(w, vo(w, "think")); await apply();
  /* v111: 오늘 출발인데 이미 늦은 시각이면(저녁에 '오늘'을 고른 경우) 1일차는 바로 코스 받기처럼 밤 10시까지 갈 수 있는 곳만 남긴다 */
  if (A_.date && +A_.date === +day0(0)) { try { const c = qkTrim(); if (c) { await wait(40); QKTODAY = c; } } catch (e) { console.error("today trim", e); } }
  await Promise.race([typing, wait(2600)]); return true;
}
/* 취향: 추천 코스 5개 + '다른 동네'(16개 구). 방금 귀띔으로 들은 코스는 맨 위로 */
const STAYS = RG.stays;
async function askGu(w, day) {
  if (!day) A_.stay = 0;
  const multi = A_.len > 1, d = M(`${day + 1}일차`, `Day ${day + 1}`, `第${day + 1}天`, `${day + 1}日目`), hintG = ls("adgHint"), cc = APP.CC.slice().sort((a, b) => (b.g === hintG) - (a.g === hintG)).filter(c => !A_.gu.slice(0, day).includes(c.g));
  for (;;) {
    const v = await say(w, (multi ? d + "! " : "") + vo(w, "q4"), { cancel: "back", choices: [...(multi && !day ? [{ v: "stay", t: M("숙소를 이미 잡았어", "I’ve already booked a place", "住宿已经订好了", "宿はもう予約したよ"), s: M("숙소가 있는 동네부터 시작할게", "We’ll start from that area", "从住宿附近开始安排", "宿のあるエリアから始めるね") }] : []), ...(day ? [{ v: "auto", t: M("나머지는 네가 골라 줘", "You pick the rest", "剩下的你来选", "残りはおまかせ"), s: A_.stay ? M("숙소에서 가까운 동네로", "Areas close to your stay", "选离住宿较近的区域", "宿に近いエリアで") : M("앞에서 고른 곳과 가까운 동네로", "Areas close to your earlier pick", "选离前面较近的区域", "先に選んだ場所に近いエリアで") }] : []), ...cc.map(c => ({ v: c.g, t: L4(c.t), s: `${c.g === hintG ? M("귀띔 들은 곳 · ", "From your tip · ", "刚才提到的 · ", "さっきのヒント · ") : ""}${HP.AN(c.g)} · ${L4(APP.WALK[c.wl])}` })), { v: "more", t: M("다른 동네도 볼래", "Show other districts", "看看其他区", "ほかのエリアも見る") }, BACK()] });
    if (v === "stay") { const u = await say(w, vo(w, "stay"), { grid: 1, cancel: "back", choices: [...STAYS.map(k => ({ v: k, t: ST(k), s: GN(k) })), { v: "more", t: M("다른 동네", "Another area", "其他区域", "ほかのエリア") }, BACK()] }); if (u === "back") continue; if (u !== "more") { A_.stay = 1; return u; } A_.stay = 1; }
    else if (v !== "more") return v;
    const u = await say(w, vo(w, "gus"), { grid: 1, cancel: "back", choices: [...q64(".p64-gu [data-g]").map(b => ({ v: b.dataset.g, t: HP.AN(b.dataset.g), s: `${GN(b.dataset.g)} · ${HP.AX(b.dataset.g)}` })), BACK()] }); if (u !== "back") return u; if (!day) A_.stay = 0;
  }
}
async function apply() {
  const b = q64(`.p64-who [data-w="${A_.who}"]`)[0]; if (b) b.click(); setRange(A_.date, A_.len); await wait(20);
  for (let i = 0; i < A_.len; i++) { const s = q64(`[data-slot72="${i}"]`)[0]; if (s && i) s.click(); else if (s) s.click(); q64(`.p64-gu [data-g="${A_.gu[i]}"]`)[0]?.click(); await wait(10); }
  const go = P64.querySelector(".p64-go"); go.disabled = false; go.click(); await wait(60); APP.wzGo(4); await wait(350); APP.wzPaint();
}
const ICM = { bus: "🚌", subway: "🚇", walk: "🚶", mix: "🚌", stx: "🚇", taxi: "🚕" }, MV = { bus: ["버스", "Bus", "公交", "バス"], subway: ["지하철", "Subway", "地铁", "地下鉄"], walk: ["도보", "Walk", "步行", "徒歩"], mix: ["버스+지하철", "Bus + subway", "公交+地铁", "バス+地下鉄"], stx: ["대중교통+택시", "Transit + taxi", "公共交通+出租车", "公共交通+タクシー"], taxi: ["택시", "Taxi", "出租车", "タクシー"] }, legTx = l => `${MV[l.mode] ? L4(MV[l.mode]) : L4(ICON_NAME[l.mode]) || ""} ${fmtMin(l.min)}`;
/* 처음 와도 따라갈 수 있는 루트인지: 일정표의 이동 값을 세어 보여 준다(새 계산 없음). 숙소에서 나서고 돌아오는 이동은 들어 있지 않아 '장소 사이'라고 쓴다 */
function easy(m) {
  const L = m.days.flatMap(d => d.legs), w = Math.max(0, ...L.filter(l => l.mode === "walk").map(l => l.min)), t = L.filter(l => l.mode === "taxi" || l.mode === "stx").length, p = L.filter(l => ["bus", "subway", "mix", "stx"].includes(l.mode)).length; if (!L.length) return "";
  return `<p class="ez">${[w ? `🚶 ${M(`장소 사이 걷기 길어야 ${fmtMin(w)}`, `Longest walk between stops ${fmtMin(w)}`, `景点间步行最长${fmtMin(w)}`, `スポット間の徒歩は最長${fmtMin(w)}`)}` : "", p ? `🚌 ${M(`버스·지하철 ${p}번`, `${p} bus or subway ${p > 1 ? "rides" : "ride"}`, `公交·地铁${p}次`, `バス・地下鉄${p}回`)}` : "", t ? `🚕 ${M(`택시 ${t}번`, `${t} with a taxi`, `出租车${t}次`, `タクシー${t}回`)}` : "", HP.carbonTx(m)].filter(Boolean).map(s => `<span>${E(s)}</span>`).join("")}</p>`; }
const dayGu = d => { const g = (CUR_TRIP[d.no - 1] || {}).gu; return g ? `${HP.AN(g)} (${GN(g)})` : d.gu; };
function scrollHTML(m) {
  return `<div class="gs-paper"><h3>${E(m.title)}</h3><p>${E(m.dateText)}${m.who ? ` · ${E(m.who)}` : ""}</p>${easy(m)}${m.days.map(d => { let h = d.arrive ? `<li class="ar"><b>${d.arrive.icon} ${E(d.arrive.name)}</b></li>${d.arrive.leg ? `<li class="mv">${ICM[d.arrive.leg.mode] || ""} ${E(legTx(d.arrive.leg))}</li>` : ""}` : "", n = 0;
    d.stops.forEach((s, k) => { if (d.back && d.back.replace && k === d.stops.length - 1) { if (d.back.leg) h += `<li class="mv">${ICM[d.back.leg.mode] || ""} ${E(legTx(d.back.leg))}</li>`; h += `<li class="ar"><em>${E(s.t)}</em><b>${E(d.back.name)}</b></li>`; return; } h += `<li class="${s.kind}"><em>${E(s.t)}</em><b>${s.kind === "stay" ? `<i class="st">${s.label === L("귀가", "Return") ? M("귀가", "Home", "返程", "帰路") : M("숙소", "Stay", "住宿", "宿")}</i>` : `<u>${++n}</u>`}${E(s.name)}</b></li>`; const l = d.legs.find(x => x.fromIdx === k); if (l) h += `<li class="mv">${ICM[l.mode] || ""} ${E(legTx(l))}</li>`; });
    if (d.back && !d.back.replace) h += `${d.back.leg ? `<li class="mv">${ICM[d.back.leg.mode] || ""} ${E(legTx(d.back.leg))}</li>` : ""}<li class="ar"><b>${d.back.icon} ${E(d.back.name)}</b></li>`;
    return `<section><h4>${M(`${d.no}일차`, `Day ${d.no}`, `第${d.no}天`, `${d.no}日目`)} <span>${E(dayGu(d))} · ${E(d.dateText)}</span></h4><ol>${h}</ol></section>`; }).join("")}<p class="nt">${M("이동 시간은 추정이에요", "Travel times are estimates", "移动时间为估算", "移動時間は目安です")}${HP.carbonTx(m) ? `<br>${E(HP.carbonNote())}` : ""}</p></div>`; }
async function showPlan(w, fresh) {
  const m = APP.resultModel(); if (!m) { await say(w, vo(w, "fail")); return; }
  if (fresh) { sfx("win"); emote(NPC.route, "v", 2); NPC.route.jump = .45; hud._h = ""; paintHud(); }
  dsc.innerHTML = scrollHTML(m); dsc.hidden = false; dsc.scrollTop = 0;
  const tdy = !(fresh && QKTODAY) ? "" : w === "naru" ? M("오늘은 시간이 얼마 안 남아서 아직 갈 수 있는 곳만 남겼어요. ", "It’s getting late, so I kept only places you can still reach today. ", "今天时间不多了，只留下还来得及去的地方。", "今日はもう遅いので、まだ間に合う場所だけ残しました。") : M("오늘은 시간이 얼마 안 남아서 아직 갈 수 있는 곳만 남겼어! ", "It’s getting late, so I kept only places you can still reach today! ", "今天时间不多了，只留下还来得及去的地方！", "今日はもう遅いから、まだ間に合う場所だけ残したよ！"); QKTODAY = 0;
  const v = await say(w, tdy + (fresh ? vo(w, "done") : vo(w, "old")), { happy: 1, grid: 1, cancel: 0, choices: [{ v: 1, t: M("지도로 가자!", "To the map!", "去地图！", "地図へ！") }, { v: 2, t: M("일정 자세히 보기", "See details", "查看详情", "くわしく見る") }, { v: 3, t: M("다시 고를래", "Choose again", "重新选择", "選び直す") }, { v: 0, t: M("방에 더 있을래", "Stay here", "留在房间", "部屋にいる") }] });
  dsc.hidden = true; dsc.innerHTML = "";
  if (v === 1) { await leave("map", openMap); await mapTalk(w, m); } else if (v === 2) await leave("route", async () => { APP.go("route"); APP.wzGo(4); }); else if (v === 3) { if (await quiz(w)) return showPlan(w, true); }
}

/* ================= 지도에서: 캐릭터가 하루 길을 설명하고, 실시간 안내 동안 말해 준다 ================= */
async function openMap() { APP.go("route"); APP.wzGo(4); for (let i = 0; i < 25; i++) { const b = document.querySelector("#route-view .tk67-go"); if (b) { b.click(); break; } await wait(80); } await wait(120); if ($("map-view").hidden) { APP.go("map"); document.querySelector('#map-mode [data-mode="route"]')?.click(); } }
async function mapTalk(w, m) {
  busy = true; try {
    const v = await say(w, vo(w, "onmap"), { choices: [{ v: 1, t: M("오늘 갈 길, 설명해 줘", "Walk me through the day", "给我讲讲今天的路线", "今日の道を説明して") }, { v: 2, t: M("바로 경로 안내 시작!", "Start guiding me now!", "马上开始导航！", "すぐに案内スタート！") }, { v: 0, t: M("지도만 둘러볼래", "I’ll just look around", "我只想看看地图", "地図だけ見る") }] });
    if (v === 1) { await brief(w, m.days[0]); const n = await say(w, vo(w, "brief"), { choices: [{ v: 1, t: M("출발!", "Let’s go!", "出发！", "しゅっぱつ！") }, { v: 0, t: M("조금 더 볼래", "Not yet", "再看看", "もう少し見る") }] }); if (n) startNav(); } else if (v === 2) startNav();
  } finally { busy = false; hideDlg(); } }
const startNav = () => { hideDlg(); $("nav-quick")?.click(); };
/* 하루 길 설명: 장소마다 지도를 옮기며 한마디씩. 시각 · 이동 시간은 일정표(resultModel) 값 */
async function brief(w, d) {
  const map = window.ADG_LOC && ADG_LOC.map(), st = d.stops.filter(s => s.kind !== "stay" || s.q), where = { spot: ["구경할 곳", "Sight", "景点", "見どころ"], meal: ["밥 먹을 곳", "Meal", "用餐", "食事"], cafe: ["쉬어 갈 카페", "Café break", "咖啡馆休息", "カフェ休憩"] };
  const show = (c, z) => { if (map && c) try { const p = map.project(c, z); p.y += innerHeight * .17; map.setView(map.unproject(p, z), z, { animate: !CALM }); } catch (e) {} };
  let n = 0; for (const s of st) { if (s.kind === "stay") continue; n++; const c = s.q && typeof COORDS !== "undefined" && COORDS[s.q]; show(c, 15); const l = d.legs.find(x => x.toIdx === s.idx), k = where[s.kind];
    const r = await say(w, `${n}. ${s.t} ${s.name}. ` + (k ? L4(k) + (state.lang === "ko" ? (w === "naru" ? (s.kind === "cafe" ? "예요. " : "이에요. ") : (s.kind === "cafe" ? "야. " : "이야. ")) : ". ") : "") + (l ? vo(w, "from", { l: legTx(l) }) : "")); if (r === "stop") break; } }
/* 실시간 안내: 안내 카드(.lg-card) 한 장 안에서 캐릭터가 말한다. 글 · 화살표는 앱 것 그대로이고, 얼굴(CSS)과 '오늘의 탐험 2/6' 한 줄만 더한다. 깜빡이는 효과는 없다 */
let sayK = "";
const trip = () => { try { const m = APP.resultModel(), p = JSON.parse(ls("busanRouteProgress") || "{}"), all = m.days.flatMap(d => d.stops.filter(s => s.q).map(s => ({ d: d.no, s }))), at = Math.min(p.sig && p.sig.split("|").length === all.length ? p.done || 0 : 0, all.length - 1), day = all[at].d, L = all.map((x, i) => ({ ...x, i })).filter(x => x.d === day && x.s.kind !== "stay"); return { n: L.filter(x => x.i < at).length, of: L.length, last: L.some(x => x.i === at), q: all[at].s.q }; } catch (e) { return null; } };
function navSay() {
  const h = $("lg72"); if (!h || h.hidden) return; const now = h.querySelector(".lg-card .lg-now"); if (!now) return;
  const w = guideId(), k = now.className, done = / done/.test(k), tr = trip(), big = now.querySelector(".lg-big")?.textContent || ""; H.style.setProperty("--gd", `url(${SPR[w]})`); H.classList.toggle("g-walk", /k-walk/.test(k));
  const x = nm(w) + (tr && tr.of ? " · " + (done && tr.q && TR.picked(tr.q) ? M("네가 고른 곳, 도착!", "The place you chose!", "你选的地方，到了！", "きみが選んだ場所、到着！") : done ? M(w === "haeri" ? `오늘 ${tr.n + 1}번째 발견이야!` : `오늘 ${tr.n + 1}번째 발견이에요!`, `Discovery no. ${tr.n + 1} today!`, `今天的第${tr.n + 1}个发现！`, `今日${tr.n + 1}つ目の発見！`) : M(`오늘의 탐험 ${tr.n}/${tr.of}`, `Today’s trail ${tr.n}/${tr.of}`, `今日探索 ${tr.n}/${tr.of}`, `今日の探検 ${tr.n}/${tr.of}`)) : "");
  const ht = `<span>${E(x)}</span><i>${tr && tr.of ? Array.from({ length: tr.of }, (_, i) => `<s class="${i < tr.n + (done ? 1 : 0) ? "ok" : i === tr.n ? "now" : ""}"></s>`).join("") : ""}</i>`;
  let t = now.querySelector(".g-trail"); if (!t) { t = document.createElement("span"); t.className = "g-trail"; now.querySelector("div").prepend(t); } if (t._h !== ht) { t._h = ht; t.innerHTML = ht; } HP.sosBtn(now); HP.track();
  const key = k + big.replace(/[\d.,]+/g, "#"); if (done && sayK !== key) sfx("win"); sayK = key; }
let so = null; const hookNav = () => { const h = $("lg72"); if (h && !so) { so = new MutationObserver(navSay); so.observe(h.querySelector(".lg-card"), { childList: true, subtree: true, characterData: true }); navSay(); } }; new MutationObserver(hookNav).observe(document.querySelector(".map-canvas-wrap"), { childList: true });

/* 갈림길 · 엔딩(trail.js): 안내 카드의 단추(둘러보고 이따 · 바로 다음 곳으로 · 안내 끝내기 · 도착했어요)를 누른 그때만 끼어든다. 새 단추는 없다 */
const TR = window.ADG_TRAIL({ A, M, L4, E, vo, ls, say, sfx, img, guide: guideId, pal: logId, me: () => me, APP, N, wait, sheet: h => { dsc.innerHTML = h; dsc.hidden = !h; dsc.scrollTop = 0; } });
const HP = window.ADG_HELP({ M, L4, E, vo, ls, say, sfx, APP, wait, N, guide: guideId, busy: () => busy, lock: v => { busy = v; if (!v) hideDlg(); }, sheet: h => { dsc.innerHTML = h; dsc.hidden = !h; dsc.scrollTop = 0; } });
const LIFE = window.ADG_LIFE({ A, vo, talk, sfx, emote, route, free, goTo, ls, CALM, layer: $("g-bub"), P: () => P, NPC: () => NPC, CAT: () => CAT, OBJ: () => OBJ, IN: () => IN, S: () => S, W: () => W, busy: () => busy, music: () => snd.on, fr: () => fr, in: () => ({ gulls, boats, pg, jump: x => { jumpF.t = 1; jumpF.x = x; } }) });
let pass = false; addEventListener("click", e => {
  const b = e.target.closest && e.target.closest('[data-lg="go"],[data-lg="leave"],[data-rg="done"]'); if (!b || pass) return; if (busy || !window.ADG_LOC || !ADG_LOC.stops) return;
  if (!ADG_LOC.done()) TR.start(); let f = null; try { f = TR.fork(); } catch (x) { console.error("fork", x); } const end = !f && TR.atEnd(); if (!f && !end) return;
  e.preventDefault(); e.stopImmediatePropagation(); busy = true; const sel = b.dataset.lg ? `[data-lg="${b.dataset.lg}"]` : '[data-rg="done"]';
  const on = () => { const n = b.isConnected ? b : document.querySelector(sel); if (!n) return; pass = true; try { n.click(); } finally { pass = false; } };
  (async () => { try { if (f) { await TR.ask(f); hideDlg(); on(); } else { await wait(0); on(); await TR.end(); } } catch (x) { console.error("trail", x); } finally { busy = false; hideDlg(); } })(); }, true);

/* 지도 위 내 위치: 파란 점(정확한 자리) 위에 내가 고른 캐릭터가 선다. 걷는 구간에서만 걷는다 */
const meVar = () => H.style.setProperty("--me", `url(${SPR[me]})`); meVar();

/* ================= 미니홈피: 사진 · 그림 캐릭터를 같은 도트 세계로 ================= */
const AVF = { "komi-wave": ["butter", 9, "#8ed3e6"], "komi-cheer": ["butter", 5, "#ffd9a0"], "komi-front": ["butter", 0, "#c5e59a"], "komi-walk": ["butter", 1, "#f6cfc4"], "morae-wave": ["haeri", 9, "#8ed3e6"], "morae-cheer": ["haeri", 5, "#ffd9a0"], "morae-map": ["haeri", 2, "#c5e59a"], "pado-hum": ["naru", 9, "#ffd9a0"], "pado-phone": ["naru", 5, "#f6cfc4"], "pado-map": ["naru", 2, "#c5e59a"] }, AVU = {};
const avURL = k => { const a = AVF[k]; if (!a || !img[a[0]].width) return ""; return AVU[k] || (AVU[k] = cv(40, 40, q => { R(q, a[2], 0, 0, 40, 29); R(q, "#7dbf6a", 0, 29, 40, 11); R(q, "#a5d98c", 0, 29, 40, 1); q.drawImage(img[a[0]], a[1] * 40, 0, 40, 40, 0, 0, 40, 40); }).toDataURL()); };
/* 기록 화면에 영어로 남아 있던 짧은 글(중 · 일). 'Board'는 앱이 '타다'로 잘못 옮기던 것 */
const LT = { "← Back to planner": ["← 返回行程", "← 予定に戻る"], "📒 Ade-GO Trip Board": ["📒 去哪GO 旅行记录", "📒 どこGO 旅の記録帳"], "Board": ["记录板", "みんなの記録"], "乗る": ["", "みんなの記録"], "上车": ["记录板", ""], "Ade-GO Trip Minihompy": ["去哪GO 旅行小窝", "どこGO 旅のミニホムピィ"], "Edit profile": ["编辑资料", "プロフィール編集"], "Share": ["分享", "共有"], "Scraps": ["收藏", "スクラップ"], "my room by the Busan sea": ["釜山海边的小屋", "釜山の海辺のわたしの部屋"], "Off to see the Busan sea~": ["去釜山看海啦～", "釜山の海を見に行こう～"], "Every route I walked lives here ♪": ["走过的路都收藏在这里 ♪", "歩いた道をここに残すよ ♪"], "Wave-hop districts ~♪": ["逛逛各区 ~♪", "エリアめぐり ~♪"] };
function logTx() { const i = { zh: 0, ja: 1 }[state.lang]; if (i == null || !logDlg) return; const w = document.createTreeWalker(logDlg, NodeFilter.SHOW_TEXT); for (let n; (n = w.nextNode());) { const t = n.nodeValue.trim(), k = t.replace(/^[✎📤]\s*/u, ""), v = LT[k]; if (v && v[i] && n.parentElement.tagName !== "TEXTAREA") n.nodeValue = n.nodeValue.replace(k, v[i]); } }
const logDlg = document.querySelector("dialog.tl37") || document.querySelector("dialog"); let mini = null, miniT = 0;
function dotLog() {
  logTx();
  const sc = document.querySelector(".cy53 .cy53-scene"); if (sc && !sc.querySelector(".g-mini")) { const c = document.createElement("canvas"); c.className = "g-mini"; c.width = 184; c.height = 112; sc.appendChild(c); mini = null; miniDraw(); }
  document.querySelectorAll(".cy53 .cy53-avo img, .cy53 img.cy53-av").forEach(i => { const s = i.getAttribute("src"); if (!s || i._dot === s) return; const k = i.closest(".cy53-avo")?.querySelector("input")?.value || (typeof CHAR !== "undefined" && Object.keys(AVF).find(k => CHAR[k] === s)), u = k && avURL(k); if (u) { i._dot = u; i.src = u; } }); }
function miniDraw() {
  const c = document.querySelector(".cy53 .g-mini"); if (!c || !c.offsetParent) return; const q = c.getContext("2d"), w = c.width, h = c.height, Y = 24; if (!mini || mini.tk !== tk) { const I = A.intro(w, 250, tk); mini = { tk, I, b: cv(w, h, m => { const [, up, sr] = I.t.sun, sy = (up ? I.HZ - up : 34) - Y; m.drawImage(I.sky, 0, -I.UP - Y); m.globalAlpha = .3; A.disc(m, I.t.orb2, w * I.t.sun[0] | 0, sy, sr + 5, sr + 5); m.globalAlpha = 1; A.disc(m, I.t.orb, w * I.t.sun[0] | 0, sy, sr - 1, sr - 1); m.drawImage(I.back, 0, -Y); m.drawImage(I.bridge, 0, -Y); m.drawImage(I.front, 0, -Y); }) }; }
  const t = miniT++; q.drawImage(mini.b, 0, 0); IDS.forEach((k, i) => { const x = [40, 92, 144][i], y = [104, 107, 104][i], n = (t + i * 5) % 22 < 1 ? 4 : (t + i * 7) % 34 < 4 ? 9 : 0; R(q, "rgba(40,22,10,.25)", x - 11, y - 2, 22, 3); q.drawImage(lit[k] || img[k], n * 40, 0, 40, 40, x - 20, y - 38, 40, 40); }); }
if (logDlg) new MutationObserver(dotLog).observe(logDlg, { childList: true, subtree: true }); setInterval(() => { if (logDlg && logDlg.open && !document.hidden) miniDraw(); }, 260);

/* ================= 나가기 ================= */
const bye = document.createElement("div"); bye.id = "g-bye"; bye.hidden = true; B.appendChild(bye);
async function askExit() { if (busy && scene === "intro") return; busy = true; try { if (await say(me, vo(me, "quit"), { choices: [{ v: 1, t: M("응, 나갈래", "Yes, exit", "是，退出", "うん、終わる") }, { v: 0, t: M("아니, 더 놀래", "No, stay", "不，再玩会儿", "ううん、まだ遊ぶ") }] })) { hideDlg(); await irisTo(0, W * S / 2, HH * S * .7); quit(); } } finally { busy = false; hideDlg(); } }
async function talkExit() {
  P.back = false; if (!await say(me, vo(me, "door"), { choices: [{ v: 1, t: M("응, 나갈래", "Yes, head out", "好，出去", "うん、出る") }, { v: 0, t: M("아니, 더 있을래", "No, stay", "不，再待会儿", "ううん、まだいる") }] })) { P.path = [[104, 346]]; return; }
  hideDlg(); emote(NPC.route, "v", 3); NPC.route.jump = .45; NPC.log.jump = .45; sfx("door"); await new Promise(r => { P.path = [[104, 374], [104, 398]]; P.then = r; }); await irisTo(0, sx_(104), sy_(384)); quit(); }
function quit() { if (N && N.exit) { N.exit(); setTimeout(() => { iris.hidden = true; P = null; introStart(); }, 900); return; }
  /* 브라우저 · 시연 파일은 스스로 닫을 수 없어 '꺼진 화면'을 보여 준다 */
  scene = "bye"; bye.innerHTML = `<div><canvas width="120" height="44"></canvas><p>${M("다음 부산에서 또 만나요!", "See you next time in Busan!", "下次釜山再见！", "また釜山で会おうね！")}</p><small>${M("어데GO를 종료했어요", "Ade GO is closed", "去哪GO已退出", "どこGOを終了しました")}</small><button type="button" class="g-btn">${M("다시 들어가기", "Come back in", "重新进入", "もう一度入る")}</button></div>`; bye.hidden = false; iris.hidden = true; const q = bye.querySelector("canvas").getContext("2d"); IDS.forEach((k, i) => q.drawImage(img[k], 360, 0, 40, 40, i * 40, 2, 40, 40));
  bye.querySelector("button").onclick = () => { bye.hidden = true; P = null; introStart(); }; }

/* ================= 돌리기 · 뒤로 가기 ================= */
let last = 0; function loop(t) {
  requestAnimationFrame(loop); const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; T += dt; face(T); if (document.hidden || root.hidden) return; if (scene === "intro") introTick(dt); else if (scene === "room") roomTick(dt); if (snap) { snapA -= dt / 1.1; if (snapA <= 0 || snap.width !== W || snap.height !== HH) snap = null; else { g.globalAlpha = snapA; g.drawImage(snap, 0, 0); g.globalAlpha = 1; } } }
let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => { size(); if (scene === "intro") { mkLogo(); const [a, b] = laneY(); fr.forEach(c => { c.x = clamp(c.x, 14, W - 14); c.y = clamp(c.y, a, b); c.path = null; }); } }, 120); });
const oldBack = window.appBack;
window.appBack = () => { if (!qk.hidden) { qkClose(); return true; } if (dlgBack()) return true; if (!bye.hidden || scene === "going") return true; if (APP.rideClose()) return true; if (scene === "intro") { askExit(); return true; } if (scene === "room") { if (!busy) { busy = true; talkExit().finally(() => { busy = false; hideDlg(); }); } return true; } if (oldBack()) return true; home(); return true; };
/* 옛 '처음으로' 단추는 방으로 */
document.addEventListener("click", e => { if (e.target.closest("#go-intro")) { e.preventDefault(); e.stopImmediatePropagation(); home(); } }, true);
window.ADG_GAME = { logHub() { if (busy || scene !== "app") return; busy = true; logHub().catch(e => console.error("log", e)).finally(() => { busy = false; hideDlg(); }); }, get trail() { return TR; }, get objs() { return OBJ; }, cam: () => [camX, camR], home, life: LIFE, room: roomTap, intro: introTap, get npc() { return NPC; }, get near() { return near; }, get in0() { return IN; }, get scene() { return scene; }, get me() { return P; }, use: id => use(OBJ.find(o => o.id === id)), say, time: k => { pin = k !== A.when(); setTk(k); } };
H.dataset.tk = tk; size(); introStart(); APP.repaint(); requestAnimationFrame(loop);
/* 로딩하는 동안 boot.js가 보여 준 인트로를 그 순간의 자리에서 이어받는다 */
let synced = 0; function introSync() {
  if (synced || scene !== "intro") return; synced = 1; let p = window.ADG_PRE_S; try { p = p || (parent !== window && parent.ADG_PRE_S); } catch (e) {} const e = p ? p.now() : 0; if (!e) return;
  const wrap = (v, lo, hi) => lo + (((v - lo) % (hi - lo)) + hi - lo) % (hi - lo);
  T = introT = e; if (p.still) introT = Math.min(.5, e); camY = introT <= .7 ? -IN.UP : -IN.UP * Math.pow(.18, e - .7); if (camY > -1.5) camY = 0;
  const t0 = .7 + Math.log(IN.UP / 26) / Math.log(1 / .18); if (introT > t0) { title.style.transitionDelay = Math.max(0, .35 - (e - t0)) + "s"; title.classList.add("on"); drop = Math.min(1, (e - t0) * 1.5); }
  const m = p.still ? 0 : e; boats.forEach(b => b.x = Math.min(IN.lane.x1, b.x + b.v * m)); gulls = p.gulls.map(b => ({ ...b, x: wrap(b.x + b.v * m, -14, W + 14) })); petals = p.petals.map(b => ({ ...b, y: wrap(b.y + b.v * e, -4, HH) }));
  introTick(0);
}
/* 첫 그림이 나온 뒤에 시작 덮개를 걷는다(add_game.py의 BOOT). 그전에 걷으면 옛 인트로가 잠깐 보인다 */
requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(bootOff))); setTimeout(bootOff, 1500);
function bootOff() { introSync(); window.ADG_BOOT && ADG_BOOT(); }
/* v111(12-21 지도 다시 보기): 실시간 안내에서 '전체 단계'를 누르면 목록이 카드 아래(화면 밖)에 펼쳐져 아무 일도 안 일어난 것처럼 보였다 → 펼친 목록이 보이게 카드를 내려 준다 */
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("#lg72 .lg-acts button:not(.main)"); if (!b) return;
  setTimeout(() => { const c = document.querySelector("#lg72 .lg-card"), a = c && c.querySelector(".lg-all"); if (!a || !a.offsetHeight) return; const r = a.getBoundingClientRect(), cr = c.getBoundingClientRect(); const amt = Math.min(r.bottom - cr.bottom + 8, r.top - cr.top - 40); if (amt > 20) c.scrollTo({ top: c.scrollTop + amt, behavior: "smooth" }); }, 120); }, true);
/* v111(12-21 지도 다시 보기): 폰에서 실시간 안내를 켜면 지도가 전체 화면(.map-canvas-wrap)이 되는데, 게임 대화창 · 바로 코스 창은 body에 있어 그 밑에 가려졌다(🙋 도움을 눌러도 아무것도 안 뜸) → 전체 화면인 동안은 그 안으로 옮기고, 끝나면 되돌린다 */
const fsMove = () => { const fe = document.fullscreenElement || document.webkitFullscreenElement; ["g-dlg", "g-qk", "g-iris"].forEach(id => { const el = document.getElementById(id); if (!el) return; const to = fe && !fe.contains(el) ? fe : !fe && el.parentElement !== document.body ? document.body : null; if (to) to.appendChild(el); }); };
document.addEventListener("fullscreenchange", fsMove); document.addEventListener("webkitfullscreenchange", fsMove);
})();
