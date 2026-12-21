/* 어데GO 배경음악: 화면마다 한 곡. 캐럴 두 곡(옛 노래)을 빼면 모두 새로 지은 가락이고 음악 파일 없이 휴대폰이 그 자리에서 소리를 만든다
   가락 적는 법: "음이름+옥타브:길이"(길이 1 = 8분음표, - = 쉼표). 코드는 한 마디에 하나.
   밝은 장조 · 느긋한 빠르기 · 둥근 음색만 쓴다(길 안내 중에는 더 작고 단순하게) */
window.ADG_MUSIC = (() => {
"use strict";
const SONGS = {
  /* 인트로 — 부산 바닷길: 파도처럼 오르내리는 오르골 */
  intro: { bpm: 88, v: .9, lead: "bell", back: "roll", ch: "F C Dm Bb F C Bb F | Bb C Am Dm Bb C F F",
    tune: "A4:2 C5:2 F5:3 E5:1 | G5:3 E5:1 C5:4 | D5:2 F5:2 A5:3 G5:1 | F5:4 D5:4 | A4:2 C5:2 F5:3 G5:1 | A5:2 G5:2 E5:2 C5:2 | D5:3 F5:1 E5:2 D5:2 | F5:6 -:2 | Bb5:3 A5:1 G5:2 F5:2 | G5:3 F5:1 E5:2 C5:2 | E5:2 A5:4 G5:2 | F5:4 D5:2 E5:2 | F5:3 D5:1 Bb4:2 D5:2 | E5:2 G5:2 C5:4 | F5:4 A5:2 C6:2 | A5:6 -:2" },
  /* 여행자의 방 — 포근한 집 */
  room: { bpm: 80, v: .85, lead: "soft", back: "pick", ch: "C G Am F C G F C | F G Em Am F G C C",
    tune: "E5:3 D5:1 C5:2 G4:2 | B4:2 D5:2 G5:4 | E5:3 D5:1 C5:2 A4:2 | C5:4 A4:4 | G4:2 C5:2 E5:3 F5:1 | D5:2 B4:2 G4:4 | A4:2 C5:2 F5:2 E5:2 | E5:6 -:2 | A5:3 G5:1 F5:2 C5:2 | B4:2 D5:2 G5:2 F5:2 | E5:3 D5:1 B4:4 | C5:2 E5:2 A5:4 | A5:2 G5:2 F5:2 D5:2 | D5:2 F5:2 B4:2 D5:2 | C5:6 E5:2 | C5:6 -:2" },
  /* 추천 경로 · 일정 — 계획 세우는 설렘 */
  route: { bpm: 104, v: .75, lead: "pluck", back: "step", ch: "G D Em C G D C G | C D Bm Em C D G G",
    tune: "D5:1 G5:1 B5:2 A5:1 G5:1 D5:2 | F#5:2 A5:2 D5:4 | E5:1 G5:1 B5:2 A5:1 G5:1 E5:2 | G5:3 E5:1 C5:4 | D5:1 G5:1 B5:2 D6:2 B5:2 | A5:2 F#5:2 D5:4 | E5:1 G5:1 C6:2 B5:1 A5:1 E5:2 | G5:6 -:2 | C6:2 B5:1 A5:1 G5:2 E5:2 | F#5:2 A5:2 D6:4 | D6:2 B5:2 F#5:2 B5:2 | G5:4 E5:4 | E5:1 G5:1 C6:2 A5:2 G5:2 | F#5:2 A5:2 D5:2 F#5:2 | G5:2 B5:2 D6:2 B5:2 | G5:6 -:2" },
  /* 지도 — 탐험을 떠나는 발걸음 */
  map: { bpm: 98, v: .75, lead: "flute", back: "pick", ch: "D A Bm G D A G D | G A F#m Bm G A D D",
    tune: "A4:2 D5:2 F#5:3 E5:1 | E5:4 C#5:2 A4:2 | B4:2 D5:2 F#5:3 G5:1 | B5:4 G5:4 | A5:3 F#5:1 D5:2 F#5:2 | E5:6 A4:2 | B4:2 D5:2 G5:2 F#5:2 | F#5:6 -:2 | B5:3 A5:1 G5:2 D5:2 | C#5:2 E5:2 A5:4 | A5:2 F#5:2 C#5:2 F#5:2 | D5:4 B4:4 | B4:2 D5:2 G5:2 B5:2 | A5:2 E5:2 C#5:2 E5:2 | D5:4 F#5:2 A5:2 | D5:6 -:2" },
  /* 실시간 안내(걷기) — 가볍게 산책, 여백 많게 */
  walk: { bpm: 100, v: .5, lead: "soft", back: "step", ch: "C F C G C F G C | Am F C G F G C C",
    tune: "G4:2 C5:2 E5:4 | F5:2 C5:2 A4:4 | G4:2 C5:2 E5:2 G5:2 | D5:6 -:2 | E5:2 G5:2 C5:4 | A4:2 C5:2 F5:4 | D5:2 B4:2 G4:2 B4:2 | C5:6 -:2 | E5:4 C5:4 | A4:2 C5:2 F5:4 | E5:2 G5:2 E5:2 C5:2 | D5:6 -:2 | F5:2 A5:2 C5:4 | B4:2 D5:2 G5:4 | E5:4 C5:4 | C5:4 -:4" },
  /* 실시간 안내(버스 · 지하철) — 창밖 보며 흔들흔들 */
  move: { bpm: 92, v: .5, lead: "bell", back: "roll", ch: "Eb Bb Cm Ab Eb Bb Ab Eb | Ab Bb Gm Cm Ab Bb Eb Eb",
    tune: "G4:4 Bb4:4 | D5:4 Bb4:4 | Eb5:4 G5:4 | C5:6 -:2 | G4:4 Bb4:2 Eb5:2 | F5:4 D5:4 | C5:2 Eb5:2 Ab4:4 | Bb4:6 -:2 | C5:4 Eb5:4 | D5:4 F5:4 | Bb4:4 D5:4 | Eb5:6 -:2 | C5:2 Eb5:2 Ab5:4 | F5:4 D5:4 | Eb5:4 G4:4 | Eb5:4 -:4" },
  /* 뜨는 곳 — 시장 골목 구경(통통 튀는 스윙) */
  hot: { bpm: 116, v: .7, lead: "pluck", back: "stride", swing: .6, ch: "Bb Gm Cm F Bb Gm F Bb | Eb F Dm Gm Cm F Bb Bb",
    tune: "D5:2 F5:1 D5:1 Bb4:2 D5:2 | G5:2 F5:1 D5:1 Bb4:4 | Eb5:2 G5:1 Eb5:1 C5:2 Eb5:2 | F5:2 A5:2 C5:4 | F5:2 D5:1 F5:1 Bb5:2 F5:2 | G5:2 D5:1 Bb4:1 D5:4 | C5:1 Eb5:1 F5:2 A5:2 F5:2 | Bb5:6 -:2 | G5:2 Bb5:1 G5:1 Eb5:2 G5:2 | A5:2 F5:1 A5:1 C6:4 | A5:2 F5:1 D5:1 F5:2 A5:2 | G5:4 D5:4 | Eb5:1 G5:1 C6:2 G5:2 Eb5:2 | F5:2 A5:2 C5:2 Eb5:2 | D5:2 F5:2 Bb5:2 F5:2 | Bb4:6 -:2" },
  /* 여행 기록 — 사진첩 넘기는 왈츠(한 마디 6) */
  log: { bpm: 96, v: .8, bar: 6, lead: "bell", back: "waltz", ch: "G Em C D G Em Am D | C D Bm Em Am D G G",
    tune: "B4:2 D5:2 G5:2 | G5:4 E5:2 | E5:2 G5:2 C5:2 | D5:6 | B4:2 D5:2 B5:2 | B5:4 G5:2 | A5:2 E5:2 C5:2 | D5:4 F#5:2 | G5:4 E5:2 | A5:4 F#5:2 | D5:2 F#5:2 B5:2 | G5:6 | C5:2 E5:2 A5:2 | F#5:2 D5:2 A4:2 | B4:2 D5:2 G5:2 | G5:4 -:2" },
  /* 타는 법 — 차근차근 따라 하기 */
  ride: { bpm: 92, v: .6, lead: "pluck", back: "pick", ch: "F Bb F C F Bb C F | Dm Bb F C Bb C F F",
    tune: "C5:2 F5:2 A5:4 | Bb5:2 F5:2 D5:4 | C5:2 F5:2 A5:2 F5:2 | G5:6 -:2 | A5:2 F5:2 C5:4 | D5:2 F5:2 Bb5:4 | G5:2 E5:2 C5:2 E5:2 | F5:6 -:2 | A5:4 F5:4 | D5:2 F5:2 Bb5:4 | A5:2 F5:2 C5:2 F5:2 | G5:6 -:2 | D5:2 F5:2 Bb4:4 | E5:2 G5:2 C5:4 | F5:2 A5:2 C6:2 A5:2 | F5:6 -:2" },
  /* ---- v111 계절 · 날씨 · 공휴일(theme.js가 고른다) ----
     캐럴 두 곡은 저작권이 끝난 옛 노래(징글벨 1857년 · 고요한 밤 1818년), 나머지는 새로 지은 가락 */
  jingle: { bpm: 116, v: .8, lead: "bell", back: "step", ch: "C C C C F C D G | C C C C F C G C",
    tune: "E5:2 E5:2 E5:4 | E5:2 E5:2 E5:4 | E5:2 G5:2 C5:3 D5:1 | E5:8 | F5:2 F5:2 F5:3 F5:1 | F5:2 E5:2 E5:2 E5:1 E5:1 | E5:2 D5:2 D5:2 E5:2 | D5:4 G5:4 | E5:2 E5:2 E5:4 | E5:2 E5:2 E5:4 | E5:2 G5:2 C5:3 D5:1 | E5:8 | F5:2 F5:2 F5:3 F5:1 | F5:2 E5:2 E5:2 E5:1 E5:1 | G5:2 G5:2 F5:2 D5:2 | C5:6 -:2" },
  silent: { bpm: 66, v: .8, bar: 6, lead: "bell", back: "waltz", ch: "C C C C G G C C F F C C | F F C C G G C C C G C C",
    tune: "G4:3 A4:1 G4:2 | E4:6 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | B4:6 | C5:4 C5:2 | G4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | A4:4 A4:2 | C5:3 B4:1 A4:2 | G4:3 A4:1 G4:2 | E4:6 | D5:4 D5:2 | F5:3 D5:1 B4:2 | C5:6 | E5:6 | C5:2 G4:2 E4:2 | G4:3 F4:1 D4:2 | C4:6 | -:6" },
  /* 설날 — 다섯 음(궁 · 상 · 각 · 치 · 우)으로 통통 */
  seol: { bpm: 100, v: .8, lead: "pluck", back: "roll", ch: "C Am F G C Am G C | F G Em Am F G C C",
    tune: "E5:2 G5:2 A5:2 G5:2 | E5:2 D5:2 C5:4 | D5:2 E5:2 G5:2 E5:2 | D5:6 -:2 | E5:2 G5:2 A5:2 C6:2 | A5:2 G5:2 E5:4 | D5:2 E5:2 D5:2 C5:2 | C5:6 -:2 | A5:2 C6:2 A5:2 G5:2 | G5:2 A5:2 D5:4 | E5:2 G5:2 E5:2 D5:2 | C5:2 D5:2 E5:4 | A5:2 G5:2 E5:2 G5:2 | D5:2 E5:2 G5:4 | E5:2 D5:2 C5:2 D5:2 | C5:6 -:2" },
  /* 추석 — 보름달 아래 세마치 장단 느낌 */
  chu: { bpm: 72, v: .8, bar: 6, lead: "flute", back: "waltz", ch: "Am C G Am F C G Am | F G C Am F G Am Am",
    tune: "A4:2 C5:2 D5:2 | E5:4 D5:2 | C5:2 D5:2 E5:2 | A4:6 | G5:2 E5:2 D5:2 | E5:4 C5:2 | D5:2 C5:2 A4:2 | A4:6 | C5:2 D5:2 E5:2 | G5:4 E5:2 | A5:4 G5:2 | E5:6 | D5:2 E5:2 G5:2 | E5:4 D5:2 | C5:2 D5:2 C5:2 | A4:6" },
  /* 어린이날 — 신나는 뜀박질 */
  kids: { bpm: 126, v: .75, lead: "pluck", back: "stride", ch: "G C G D G C D G | C D G Em C D G G",
    tune: "D5:2 G5:2 G5:2 A5:2 | G5:2 E5:2 C5:4 | B4:2 D5:2 G5:2 B5:2 | A5:6 -:2 | D5:2 G5:2 G5:2 A5:2 | B5:2 A5:2 G5:2 E5:2 | D5:2 F#5:2 A5:2 F#5:2 | G5:6 -:2 | E5:2 G5:2 C6:2 G5:2 | F#5:2 A5:2 D6:4 | B5:2 G5:2 D5:2 G5:2 | E5:2 G5:2 B5:4 | C6:2 B5:2 A5:2 G5:2 | A5:2 F#5:2 D5:4 | G5:2 B5:2 D6:2 B5:2 | G5:6 -:2" },
  /* 부처님오신날 — 연등 아래 느린 종소리 */
  lotus: { bpm: 66, v: .8, lead: "bell", back: "roll", ch: "F C Dm Bb F C Bb F | Dm Bb F C Bb C F F",
    tune: "A4:4 C5:4 | G4:4 C5:4 | D5:4 F5:4 | D5:6 -:2 | C5:4 A4:4 | G4:4 C5:2 D5:2 | D5:4 C5:2 A4:2 | A4:6 -:2 | F5:4 D5:4 | D5:4 F5:4 | C5:4 A4:4 | G4:6 -:2 | F5:4 D5:4 | C5:4 G5:4 | F5:2 D5:2 C5:2 A4:2 | F4:6 -:2" },
  /* 현충일 — 조용히, 작게 */
  calm: { bpm: 58, v: .45, lead: "soft", back: "roll", ch: "C G Am Em F C Dm G | C G Am Em F G C C",
    tune: "E5:6 D5:2 | D5:8 | C5:6 E5:2 | B4:8 | A4:4 C5:4 | G4:6 E4:2 | F4:4 A4:4 | G4:8 | E5:6 D5:2 | D5:8 | C5:6 E5:2 | B4:8 | A4:4 C5:4 | D5:6 B4:2 | C5:8 | C5:8" },
  /* 새해 — 해돋이 팡파르 */
  newyear: { bpm: 108, v: .8, lead: "bell", back: "step", ch: "D G D A D G A D | G A F#m Bm G A D D",
    tune: "A4:2 D5:2 F#5:2 A5:2 | B5:4 G5:4 | F#5:2 A5:2 D6:4 | C#6:6 -:2 | B5:2 A5:2 F#5:2 D5:2 | G5:2 B5:2 D6:4 | C#6:2 B5:2 A5:2 E5:2 | D5:6 -:2 | B5:2 D6:2 B5:2 G5:2 | A5:2 E5:2 C#5:4 | F#5:2 A5:2 C#6:2 A5:2 | B5:6 F#5:2 | G5:2 B5:2 D6:2 B5:2 | A5:2 F#5:2 E5:4 | D5:2 F#5:2 A5:2 C#6:2 | D6:6 -:2" },
  /* 비 오는 날 — 창가에서 빗소리 들으며 */
  rainy: { bpm: 76, v: .7, lead: "soft", back: "pick", ch: "F Am Bb C F Am Bb F | Dm Am Bb F Gm C F F",
    tune: "C5:2 F5:2 A5:4 | G5:2 E5:2 C5:4 | D5:2 F5:2 Bb5:3 A5:1 | G5:6 -:2 | A5:2 G5:2 F5:2 C5:2 | E5:2 C5:2 A4:4 | Bb4:2 D5:2 F5:2 D5:2 | C5:6 -:2 | D5:2 F5:2 A5:4 | E5:2 A5:2 C6:2 A5:2 | Bb5:2 F5:2 D5:4 | C5:2 F5:2 A5:4 | Bb5:2 G5:2 D5:2 G5:2 | C6:2 G5:2 E5:4 | F5:2 A5:2 C6:2 A5:2 | F5:6 -:2" }
};
const N = { C: 0, "C#": 1, Db: 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, Ab: 8, A: 9, Bb: 10, B: 11 };
const note = s => { const m = /^([A-G][#b]?)(\d)$/.exec(s); return N[m[1]] + (+m[2] + 1) * 12; }, hz = n => 440 * Math.pow(2, (n - 69) / 12);
const bars = s => s.split("|").map(b => b.trim().split(/\s+/));
for (const k in SONGS) { const s = SONGS[k]; s.bar = s.bar || 8; s.chords = s.ch.replace("|", "").trim().split(/\s+/).map(c => { const m = /^([A-G][#b]?)(m?)$/.exec(c), r = N[m[1]]; return [r, r + (m[2] ? 3 : 4), r + 7]; });
  s.ev = bars(s.tune).map(b => { let t = 0; const o = b.map(x => { const [n, l] = x.split(":"), e = { t, n: n === "-" ? 0 : note(n), l: +l }; t += +l; return e; }); s.bad = s.bad || t !== s.bar; return o.filter(e => e.n); }); s.bad = s.bad || s.ev.length !== s.chords.length; }

let c = null, out = null, cur = null, want = "", on = false, mood = { tr: 0, sp: 1 };
/* 둥근 소리 하나: 사각파(삑삑 소리)는 쓰지 않는다 */
function tone(dst, f, t, d, v, ty, at) { const o = c.createOscillator(), a = c.createGain(); o.type = ty; o.frequency.value = f; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + at); a.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(a).connect(dst); o.start(t); o.stop(t + d + .02); }
const LEAD = {
  bell: (g, f, t, d, v) => { tone(g, f, t, Math.max(.9, d * 1.5), v, "sine", .006); tone(g, f * 3, t, .28, v * .13, "sine", .004); tone(g, f * 2, t, .6, v * .18, "sine", .006); },
  soft: (g, f, t, d, v) => { tone(g, f, t, Math.max(.6, d * 1.35), v * .85, "triangle", .018); tone(g, f * 2, t, .5, v * .12, "sine", .01); },
  pluck: (g, f, t, d, v) => { tone(g, f, t, Math.max(.35, Math.min(.8, d * 1.1)), v * .9, "triangle", .004); tone(g, f * 2, t, .16, v * .2, "sine", .003); },
  flute: (g, f, t, d, v) => { tone(g, f, t, Math.max(.5, d * 1.4), v * .9, "sine", .035); tone(g, f * 2, t, d * .9, v * .12, "sine", .04); }
};
const low = (r, o) => r + o * 12 + (r > 7 && o > 3 ? -12 : 0);
function backing(s, g, ch, t, e, rep) {   /* e = 8분음표 길이(초) */
  const [r, th, fi] = ch, B = (n, i, l, v) => tone(g, hz(n), t + i * e, l * e, v, "triangle", .012), P = (n, i, l, v) => tone(g, hz(n), t + i * e, l * e, v, "sine", .02), b = low(r, 3), a = [low(r, 5) - (r > 7 ? 0 : 0), low(th % 12, 5), low(fi % 12, 5)].map(n => n > 71 ? n - 12 : n).sort((x, y) => x - y);
  if (s.back === "roll") { B(b, 0, 7, .11); [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, i) => P(a[k], i, 2.4, .045)); }
  else if (s.back === "pick") { B(b, 0, 4, .12); B(b + 7, 4, 4, .085); [[1, 2], [2, 3], [3, 1], [5, 2], [6, 3], [7, 1]].forEach(([i, k]) => P(a[k - 1], i, 2, .045)); }
  else if (s.back === "step") { B(b, 0, 2.4, .12); B(b + 7, 4, 2.4, .09); [2, 6].forEach(i => a.forEach(n => P(n, i, 1.5, .03))); }
  else if (s.back === "stride") { B(b, 0, 1.8, .13); B(b + 7, 4, 1.8, .11); [2, 6].forEach(i => a.forEach(n => P(n, i, 1, .036))); if (rep) P(a[2], 7, .8, .03); }
  else if (s.back === "waltz") { B(b, 0, 5, .12); [2, 4].forEach(i => a.forEach(n => P(n, i, 1.8, .034))); }
}
function schedule() {
  if (!on || !c || c.state !== "running" || !cur) return; const s = SONGS[cur.k]; if (cur.t < c.currentTime) cur.t = c.currentTime + .06;
  while (cur.t < c.currentTime + 1.2) {
    const e = 30 / (s.bpm * mood.sp), i = cur.i % s.ev.length, rep = Math.floor(cur.i / s.ev.length) % 3, T0 = cur.t;
    backing(s, cur.g, s.chords[i].map(x => x + mood.tr), T0, e, rep);
    /* 세 번에 한 번은 가락을 쉬어 반주만: 오래 들어도 덜 물린다 */
    if (!(rep === 2 && i < s.ev.length / 2)) s.ev[i].forEach(n => { const sw = s.swing && n.t % 2 ? (s.swing - .5) * 2 * e : 0; LEAD[s.lead](cur.g, hz(n.n + mood.tr), T0 + n.t * e + sw, n.l * e, .13 * (n.t % 4 ? .88 : 1)); });
    cur.t += s.bar * e; cur.i++;
  }
}
function swap() {
  if (!c) return; if (cur && cur.k === want) return; const t = c.currentTime;
  if (cur) { const g = cur.g; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + .9); setTimeout(() => g.disconnect(), 2600); cur = null; }
  if (!want) return; const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(SONGS[want].v, t + 1.4); g.connect(out); cur = { k: want, g, t: t + .25, i: 0 }; schedule();
}
setInterval(schedule, 250);
return { SONGS,
  start(ctx, dest) { if (c === ctx) return; c = ctx; out = c.createGain(); out.gain.value = 1.9; const f = c.createBiquadFilter(), l = c.createDynamicsCompressor(); f.type = "lowpass"; f.frequency.value = 3600; out.connect(f).connect(l).connect(dest || c.destination); swap(); },
  on(v) { on = v; if (v) schedule(); }, play(k) { if (k === want) return; want = k; swap(); }, mood(tr, sp) { mood = { tr, sp }; }, get now() { return want; }, tick: schedule };
})();
