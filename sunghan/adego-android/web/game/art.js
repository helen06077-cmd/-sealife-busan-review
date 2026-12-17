/* 어데GO 게임 화면 그림(도트). 사진 · 외부 그림 없이 모두 코드로 그린다.
   캐릭터만 팀 그림(sprites/*.png)을 쓴다. 좌표는 '도트' 단위(휴대폰 폭 ≈ 195도트) */
window.ADG_ART = (() => {
"use strict";
const OL = "#3a2113";
const cv = (w, h, f) => { const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d"); g.imageSmoothingEnabled = false; if (f) f(g, w, h); return c; };
const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
/* 테두리 있는 상자: 모서리 한 점을 깎고 위는 밝게, 아래는 어둡게 */
const box = (g, x, y, w, h, c, hi, lo, ol) => { R(g, ol || OL, x + 1, y, w - 2, h); R(g, ol || OL, x, y + 1, w, h - 2); R(g, c, x + 1, y + 1, w - 2, h - 2); if (hi) R(g, hi, x + 1, y + 1, w - 2, 1); if (lo) R(g, lo, x + 1, y + h - 3, w - 2, 2); };
const disc = (g, c, cx, cy, rx, ry) => { g.fillStyle = c; for (let y = -ry; y <= ry; y++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y * y) / (ry * ry + .6)))); g.fillRect(cx - w, cy + y, w * 2 + 1, 1); } };
const map = (g, x, y, rows, pal) => rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) { g.fillStyle = c; g.fillRect(x + i, y + j, 1, 1); } } });
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
const line = (g, c, x0, y0, x1, y1, t) => { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) R(g, c, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, t || 1, t || 1); };

/* ---------- 시간대 색 ---------- */
/* 아침 5~9시 · 오전 9~12시 · 오후 12~17시 · 저녁 17~20시 · 밤 20~5시
   sun: 가로 자리(0~1), 지평선 위 높이(null = 높이 뜬 해), 크기, 빛무리 겹 · sh: 그림자 길이와 진하기 · ref: 물에 비친 빛
   tint: 바깥 풍경 · 사람에게 입히는 빛, room: 방 안의 밝기, beam: 창으로 드는 햇살(색, 진하기, 기울기, 길이) · lit: 불 켜진 창 비율 */
const SKY = {
  morning: { sky: ["#6a8acb", "#8ba2da", "#b2b6e1", "#dac2dc", "#f6cac8", "#ffdab4", "#fff0c0"], cl: "#fff4ee", cs: "#efc3cb", orb: "#fffbe4", orb2: "#ffd58a", sea: ["#f3cdbd", "#a9bcd6", "#7aa6cc", "#5a8bb8"], gl: "#fff3d6", hill: "#8dac9c", hill2: "#c3c5d4", k: .04,
    sun: [.56, 30, 11, 6], sh: [.95, .2], ref: .75, tint: "#ffe9dc", room: "#ffe3d6", beam: ["#ffd9a4", .46, .85, 124], lit: .08, lamp: 0, mist: 1 },
  am: { sky: ["#3f9fe0", "#57b1e8", "#74c3ee", "#95d5f2", "#b6e5f4", "#d6f2f2", "#eefaea"], cl: "#ffffff", cs: "#cfe6f2", orb: "#fffbd8", orb2: "#ffe27a", sea: ["#4fb9d3", "#3da5ca", "#308dba", "#2878a6"], gl: "#d4f8f8", hill: "#7cc490", hill2: "#a8d8cf", k: 0,
    sun: [.62, null, 11, 3], sh: [.4, .24], ref: .25, tint: null, room: null, beam: ["#fffbe0", .36, .2, 58], lit: 0, lamp: 0 },
  pm: { sky: ["#3587cb", "#4d9ad5", "#6fb0de", "#9ac7e2", "#c8dcd8", "#f0e7bd", "#ffe09a"], cl: "#fffaf0", cs: "#ead2ac", orb: "#fff6c0", orb2: "#ffc93f", sea: ["#86c4d6", "#4fa6cc", "#3a8cbb", "#2d75a5"], gl: "#fff0b8", hill: "#93b96c", hill2: "#bccba4", k: 0,
    sun: [.36, null, 12, 4], sh: [.62, .25], ref: .45, tint: "#fff5de", room: "#ffe6ac", beam: ["#ffe27a", .5, -.4, 92], lit: 0, lamp: 0 },
  eve: { sky: ["#3a3a82", "#664a9a", "#a1599f", "#df7089", "#fb936c", "#ffb865", "#ffe08e"], cl: "#ffd3b4", cs: "#de8298", orb: "#fff0b0", orb2: "#ff9d4a", sea: ["#f0a07c", "#bd7896", "#7d66a2", "#4b5592"], gl: "#ffe3a6", hill: "#7c6f9c", hill2: "#b98aa8", k: .22,
    sun: [.45, 24, 15, 7], sh: [1.15, .26], ref: 1, tint: "#ffdcc2", room: "#f0bca4", beam: ["#ffa04e", .42, -.95, 134], lit: .42, lamp: 1 },
  night: { sky: ["#0f1638", "#152049", "#1c2c5c", "#26396e", "#324a80", "#41608f", "#58789c"], cl: "#4a6390", cs: "#33497a", orb: "#fdf6d0", orb2: "#e9deb0", sea: ["#2d4f7c", "#23406c", "#1b335c", "#152a4e"], gl: "#9fd0e8", hill: "#22345a", hill2: "#2c4470", k: .5,
    sun: [.52, null, 11, 3], sh: [.3, .22], ref: .5, tint: "#ccd3f4", room: "#958fce", beam: ["#bcd2ff", .26, .3, 74], lit: .66, lamp: 1 }
};
const TIMES = ["morning", "am", "pm", "eve", "night"];
const when = () => { const h = new Date().getHours(); return h >= 5 && h < 9 ? "morning" : h >= 9 && h < 12 ? "am" : h >= 12 && h < 17 ? "pm" : h >= 17 && h < 20 ? "eve" : "night"; };
/* 그림 전체에 빛깔 입히기(투명한 곳은 그대로) */
const grade = (c, t) => t ? cv(c.width, c.height, g => { g.drawImage(c, 0, 0); g.globalCompositeOperation = "multiply"; g.fillStyle = t; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "destination-in"; g.drawImage(c, 0, 0); }) : c;
const mix = (a, b, k) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), A = p(a), B = p(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, "0")).join(""); };

/* 색 띠 하늘 + 띠 사이 바둑무늬(도트 그러데이션) */
function skyFill(g, pal, w, h) {
  const n = pal.length, b = h / n;
  pal.forEach((c, i) => { R(g, c, 0, i * b, w, b + 1); });
  pal.forEach((c, i) => { if (i) for (let y = -3; y < 3; y++) for (let x = 0; x < w; x++) if ((x + y + 8) % (y < -1 || y > 1 ? 4 : 2) === 0) R(g, y < 0 ? c : pal[i - 1], x, i * b + y, 1, 1); });
}
const cloud = (w, t) => cv(w, Math.round(w * .42), (g, W, H) => {
  const r = rnd(w * 7 + 3), y = H - 4, P = [];
  for (let i = 0; i < 5; i++) P.push([W * (.18 + .16 * i), y - H * (.12 + (i === 2 ? .34 : i % 2 ? .24 : .08)) - r() * 2, W * (.13 + (i === 2 ? .06 : 0)), H * (i === 2 ? .42 : .3)]);
  P.forEach(p => disc(g, t.cs, p[0] | 0, (p[1] + 3) | 0, p[2] | 0, p[3] | 0)); R(g, t.cs, W * .1, y - 4, W * .8, 5);
  P.forEach(p => disc(g, t.cl, p[0] | 0, p[1] | 0, p[2] | 0, (p[3] - 1) | 0)); R(g, t.cl, W * .1, y - 5, W * .78, 3);
});

/* ---------- 광안대교: 주탑 둘 · 포물선 줄 · 두 층 다리 ---------- */
function gwangan(g, w, hz, t, o) {
  const nt = t.k, c = mix("#f6f1e4", "#5d77ab", nt * 1.4), s = mix("#b7c6cd", "#3a5188", nt * 1.4), hang = mix("#e3ece8", "#5a74a0", nt * 1.4);
  const dk = hz - 12, T1 = Math.round(w * .27), T2 = Math.round(w * .73), top = dk - (o && o.h || 36), mid = (T1 + T2) / 2, pts = [];
  for (let x = -4; x <= w + 4; x++) {
    let y;
    if (x < T1) y = top + (dk - 4 - top) * Math.pow((T1 - x) / (T1 + 14), 1.3);
    else if (x > T2) y = top + (dk - 4 - top) * Math.pow((x - T2) / (w - T2 + 14), 1.3);
    else y = dk - 6 - (dk - 6 - top) * Math.pow((x - mid) / (T2 - mid), 2);
    pts.push([x, Math.round(y)]);
  }
  pts.forEach(([x, y]) => { if (x % 5 === 0) R(g, hang, x, y, 1, dk - y); });
  pts.forEach(([x, y]) => { R(g, s, x, y + 1, 1, 1); R(g, c, x, y, 1, 1); });
  [T1, T2].forEach(x => {
    R(g, s, x - 4, top - 3, 3, hz - top + 5); R(g, c, x - 4, top - 3, 2, hz - top + 5); R(g, s, x + 2, top - 3, 3, hz - top + 5); R(g, c, x + 2, top - 3, 2, hz - top + 5);
    [0, 13, 25].forEach(d => { if (top + d < dk) R(g, c, x - 3, top + d, 7, 2); }); R(g, s, x - 6, hz - 1, 13, 3);
  });
  R(g, c, -4, dk, w + 8, 2); R(g, s, -4, dk + 2, w + 8, 1);
  for (let x = -4; x < w + 4; x += 6) { R(g, s, x, dk + 3, 1, 1); R(g, s, x + 1, dk + 4, 1, 1); R(g, s, x + 2, dk + 5, 1, 1); R(g, s, x + 3, dk + 4, 1, 1); R(g, s, x + 4, dk + 3, 1, 1); }
  R(g, c, -4, dk + 6, w + 8, 1); R(g, s, -4, dk + 7, w + 8, 1);
  for (let x = 12; x < w; x += 26) if (Math.abs(x - T1) > 8 && Math.abs(x - T2) > 8) R(g, s, x, dk + 8, 3, hz - dk - 6);
  return { pts, dk, T1, T2 };
}
/* ---------- 부산대교: 중구와 영도를 잇는 회백색 아치 다리(2008년부터 회백색) ---------- */
function busanBridge(g, w, dk, t) {
  const n = t.k, c = mix("#f1f2ec", "#7d90b8", n * 1.3), s = mix("#aebac0", "#4a5f92", n * 1.3), d = mix("#6f7f8a", "#22315a", n * 1.3);
  const x0 = Math.round(w * .2), x1 = Math.round(w * .8), rise = Math.round(w * .145), mid = (x0 + x1) / 2, arch = x => dk - rise * (1 - Math.pow((x - mid) / ((x1 - x0) / 2), 2));
  for (let x = x0; x <= x1; x++) { const y = Math.round(arch(x)); if ((x - x0) % 9 === 0) { R(g, d, x, y, 2, dk - y); R(g, s, x, y, 1, dk - y); } }
  for (let x = x0; x <= x1; x++) { const y = Math.round(arch(x)), y2 = Math.round(arch(Math.min(x1, x + 1))), h = Math.max(1, Math.abs(y2 - y)); R(g, d, x, Math.min(y, y2) - 1, 1, h + 5); R(g, c, x, Math.min(y, y2), 1, h + 1); R(g, s, x, Math.min(y, y2) + h + 1, 1, 2); }
  R(g, d, -2, dk - 1, w + 4, 8); R(g, c, -2, dk, w + 4, 2); R(g, s, -2, dk + 2, w + 4, 4);
  for (let x = 0; x < w; x += 4) R(g, c, x, dk - 3, 1, 2); R(g, c, -2, dk - 4, w + 4, 1);
  [x0 - 4, x1 - 2, 6, w - 12].forEach((x, i) => { const h = i < 2 ? 18 : 15; R(g, d, x - 1, dk + 6, 9, h); R(g, s, x, dk + 6, 7, h - 1); R(g, c, x, dk + 6, 2, h - 1); R(g, d, x - 3, dk + 5 + h, 13, 3); });
  return { x0, x1, dk, arch };
}
/* 감천문화마을: 계단처럼 쌓인 작은 집 + 용두산 부산타워 */
function gamcheon(g, w, hz, t) {
  const C = ["#f2a48f", "#f7dc8f", "#8fd3cf", "#9cc8ee", "#fbf2df", "#eeb97c", "#b9dca0", "#e6a3bd"], n = t.k * 1.5;
  const K = (c, d, k) => mix(c, d, Math.min(.85, n * (k || 1)));
  const tx = Math.round(w * .13), ty = hz - 40;
  for (let x = 0; x < w * .46; x++) { const y = Math.round(60 * Math.pow(Math.cos(Math.min(1.57, x / (w * .46) * 1.57)), .8)); R(g, mix(t.hill, "#4f8f63", .15), x, hz - y - 6, 1, y + 6); }
  R(g, K("#7a6a5c", "#16203f"), tx - 3, ty - 34, 7, 38); R(g, K("#fbf6ea", "#6a7cab"), tx - 2, ty - 33, 5, 38); R(g, K("#d3cfc6", "#4a5c8c"), tx + 1, ty - 33, 2, 38);
  box(g, tx - 6, ty - 41, 13, 8, K("#fbf6ea", "#7a8cb8"), null, null, K("#7a6a5c", "#16203f")); R(g, t.lamp ? "#ffdf7d" : "#6fb3cf", tx - 5, ty - 38, 11, 2); R(g, K("#e0654f", "#7d3f52"), tx - 4, ty - 44, 9, 3); R(g, K("#e0654f", "#7d3f52"), tx - 2, ty - 46, 5, 2); R(g, "#e9e3d6", tx, ty - 54, 1, 8);
  const r = rnd(11);
  for (let row = 5; row >= 0; row--) {
    const y = hz - 5 - row * 9, xe = w * .4 - row * row * 1.6 - row * 4;
    for (let x = -3 + (row % 2) * 4; x < xe; x += 9 + (r() * 3 | 0)) {
      const bw = 8 + (r() * 3 | 0), bh = 8 + (r() * 4 | 0), c = K(C[(r() * C.length) | 0], "#2b3c68"), lit = r() < t.lit;
      R(g, K("#5d4637", "#16203f"), x - 1, y - bh - 1, bw + 2, bh + 4); R(g, c, x, y - bh, bw, bh + 3); R(g, mix(c, "#ffffff", n > .5 ? .1 : .4), x, y - bh, bw, 1); R(g, mix(c, "#3a2b40", .25), x + bw - 1, y - bh + 1, 1, bh + 2);
      const wc = lit ? "#ffdf7d" : K("#4c7f9c", "#141d3a"); R(g, wc, x + 2, y - bh + 3, 2, 2); R(g, wc, x + bw - 3, y - bh + 3, 2, 2); if (r() > .7) R(g, K("#3f8fd0", "#1c2c5c"), x + 3, y - bh - 4, 4, 3);
    }
  }
}
/* 해운대 엘시티 · 마린시티 */
function haeundae(g, w, hz, t) {
  const n = Math.min(.85, t.k * 1.5), A = mix("#a9d3e6", "#26396a", n), B = mix("#d9eef4", "#3d5488", n), D = mix("#5e8ba6", "#141d3c", n), r = rnd(5), tw = [];
  [[w - 78, 26, 12], [w - 64, 38, 10], [w - 52, 58, 11], [w - 39, 74, 12], [w - 25, 64, 11], [w - 12, 44, 14]].forEach(([x, h, b], i) => {
    x = Math.round(x); R(g, D, x - 1, hz - h - 1, b + 2, h + 1); R(g, A, x, hz - h, b, h); R(g, B, x, hz - h, 2, h); if (i > 1 && i < 5) { R(g, D, x + 2, hz - h - 4, b - 4, 4); R(g, A, x + 3, hz - h - 3, b - 6, 4); }
    for (let y = hz - h + 3; y < hz - 3; y += 4) for (let k = x + 3; k < x + b - 1; k += 3) { const on = r() < t.lit; if (r() > .6) tw.push([k, y]); R(g, on ? "#ffe08a" : mix("#7fb4cf", "#1a2850", n), k, y, 2, 2); }
    if (t.lamp && i === 3) R(g, "#ff6a5a", x + 5, hz - h - 6, 2, 2);
  });
  return tw;
}

/* 물안개: 바둑무늬로 성기게 */
const mist = w => cv(w * 2, 26, (g, W, H) => { const r = rnd(31); for (let i = 0; i < 16; i++) { const x = r() * w, y = 8 + r() * 10, rx = 18 + r() * 26, ry = 2 + r() * 4; for (let j = -ry; j <= ry; j++) { const a = rx * Math.sqrt(1 - (j * j) / (ry * ry + .6)) | 0; for (let k = -a; k <= a; k++) if ((((x | 0) + k + ((y + j) | 0)) & 1) === 0) { R(g, "#fff8ee", ((x + k) % w + w) % w, y + j, 1, 1); R(g, "#fff8ee", ((x + k) % w + w) % w + w, y + j, 1, 1); } } } });
/* ---------- 인트로 한 장(움직이지 않는 부분). 되돌려 주는 값으로 움직이는 것을 얹는다 ---------- */
function intro(w, h, tk) {
  const t = SKY[tk], UP = 150, PY = h - 138, HZ = PY - Math.min(92, Math.round(h * .22)), n = t.k;
  /* 등대 바닥 높이(LY)와 배가 다니는 물길(물에 닿는 높이): 광안대교 다리발 아래, 아치 다리 위, 등대 왼쪽 */
  const LY = HZ + Math.max(43, Math.round((PY - HZ) * .52)), arcTop = PY - 26 - Math.round(w * .145), lane = { y: Math.max(HZ + 26, arcTop - 4), x1: w - 72 };
  const sky = cv(w, HZ + UP + 4, (g, W, H) => { skyFill(g, t.sky, W, H); if (n > .3) { const r = rnd(77); for (let i = 0; i < 90; i++) R(g, r() > .7 ? "#ffffff" : "#b9c9ee", r() * W, r() * H * .8, 1, 1); } });
  let gw, bb, tw; const [sl, sa] = t.sh, sx = t.sun[0] * w, skew = x => (x - sx) / w * 1.5;
  const back = cv(w, h, g => {
    /* 먼 산 */
    for (let x = 0; x < w; x++) { const y = 20 + 9 * Math.sin(x * .035 + 1) + 5 * Math.sin(x * .09); R(g, t.hill2, x, HZ - y, 1, y + 2); }
    for (let x = 0; x < w; x++) { const y = 11 + 6 * Math.sin(x * .05 + 3) + 3 * Math.sin(x * .13); R(g, t.hill, x, HZ - y, 1, y + 2); }
    tw = haeundae(g, w, HZ, t); gamcheon(g, w, HZ, t);
    /* 바다 */
    const sh = PY - HZ + 12; t.sea.forEach((c, i) => { const y0 = HZ + sh * [0, .16, .42, .72][i], y1 = HZ + sh; R(g, c, 0, y0, w, y1 - y0); if (i) for (let x = i % 2; x < w; x += 2) R(g, t.sea[i - 1], x, y0, 1, 1); });
    gw = gwangan(g, w, HZ + 3, t);
    /* 물에 비친 해(달)빛: 아래로 갈수록 넓게 흩어진다 */
    for (let y = HZ + 8; y < PY - 10; y += 2) { const p = (y - HZ) / sh, q = rnd(y * 13 + 5), wd = 3 + p * 15; for (let i = 0; i < 5; i++) { g.globalAlpha = t.ref * (.85 - p * .3); R(g, i % 2 ? t.gl : t.orb2, sx + (q() - .5) * wd * 2 - 2, y, 2 + q() * wd * .5, 1); } } g.globalAlpha = 1;
    const r = rnd(9); for (let i = 0; i < 46; i++) { const y = HZ + 6 + r() * (sh - 12), l = 2 + r() * 7; R(g, mix(t.gl, t.sea[1], .45), r() * w, y, l, 1); }
    /* 빨간 등대 */
    const lx = w - 20, ly = LY, K = (a, b) => mix(a, b, Math.min(.8, n * 1.4)); { const a = K("#b7ada0", "#3a4770"), b = K("#8d847c", "#28345c"), c = K("#5d5855", "#141d3c");
      [[-9, 0, 40, 3], [-12, 3, 44, 3], [-15, 6, 48, 4]].forEach(([x, y, l, q], i) => { R(g, c, lx + x - 1, ly + y, l, q); R(g, b, lx + x, ly + y, l, q - 1); for (let k = 0; k < 8; k++) R(g, a, lx + x + 1 + k * 6 - i % 2 * 2, ly + y, 4, 1); });
      for (let x = -17; x < 22; x += 5) R(g, t.gl, lx + x, ly + 10 - (x % 2 ? 1 : 0), 4, 1); }
    R(g, OL, lx - 1, ly - 25, 10, 26); R(g, K("#e2503e", "#8a3148"), lx, ly - 24, 8, 24); R(g, K("#f9f3e6", "#7f8cb0"), lx, ly - 15, 8, 5); R(g, K("#f58a73", "#a3475a"), lx, ly - 24, 2, 9); R(g, OL, lx - 1, ly - 32, 10, 7); R(g, "#ffe58a", lx + 1, ly - 31, 6, 5); R(g, OL, lx, ly - 35, 8, 3); R(g, K("#e2503e", "#8a3148"), lx + 1, ly - 35, 6, 2);
  });
  const bridge = cv(w, h, g => { bb = busanBridge(g, w, PY - 26, t); });
  /* 앞: 바닷길(난간 · 벽돌길) · 풀밭 · 동백 덤불 */
  const y1 = PY + 52;
  const front = cv(w, h, g => {
    const d = (a, k) => mix(a, "#1b2550", n * (k || 1));
    R(g, d("#5b4334"), 0, PY - 1, w, 12); R(g, d("#e8dcc2"), 0, PY, w, 3); R(g, d("#cbb994"), 0, PY + 3, w, 7);
    let k = 0;
    for (let y = PY + 10; y < y1; y += 6, k++) for (let x = -(k % 2) * 7; x < w; x += 14) { const v = Math.abs(x * 7 + k * 13) % 5; R(g, d("#b4783f"), x, y, 14, 6); R(g, d(v === 0 ? "#e8b583" : v === 2 ? "#cf9058" : "#dca672"), x, y, 13, 5); R(g, d("#eec396"), x, y, 13, 1); }
    R(g, d("#8c5a30"), 0, y1, w, 2); R(g, d("#f3e3c0"), 0, y1 + 2, w, 4); R(g, d("#c2a878"), 0, y1 + 6, w, 2);
    /* 난간 */
    for (let x = 3; x < w; x += 16) { R(g, OL, x - 1, PY - 14, 4, 16); R(g, d("#f7f2e6", .7), x, PY - 13, 2, 14); R(g, d("#58b4b0", .7), x, PY - 13, 2, 3); }
    [[PY - 11, 2], [PY - 5, 1]].forEach(([y, a]) => { R(g, OL, 0, y - 1, w, a + 2); R(g, d("#fffaf0", .7), 0, y, w, a); });
    /* 난간 · 가로등 · 벤치 그림자: 해가 낮을수록 길다 */
    g.fillStyle = `rgba(52,24,50,${sa})`; const cast = (x, wd, h0, h1) => { for (let i = h0 * sl | 0; i < h1 * sl; i++) { const y = PY + 11 + i; if (y < y1) g.fillRect(Math.round(x + skew(x) * i), y, wd, 1); } };
    if (!(t.lamp && n > .3)) { for (let x = 3; x < w; x += 16) cast(x, 2, 3, 14); for (let x = 5; x < w; x += 16) { cast(x, 14, 10, 12); cast(x, 14, 4, 5); } cast((w * .1 | 0) + 5, 3, 0, 44); cast((w * .1 | 0) + 1, 10, 38, 48); cast((w * .88 | 0) + 5, 3, 0, 44); cast((w * .88 | 0) + 1, 10, 38, 48); }
    /* 바닷길 소품: 구명 튜브 · 전망 망원경 · 꽃 상자 */
    { const x = w * .34 | 0, y = PY - 9; disc(g, OL, x, y, 6, 6); disc(g, d("#e2503e", .6), x, y, 5, 5); [[-5, -1, 3, 3], [3, -1, 3, 3], [-1, -5, 3, 3], [-1, 3, 3, 3]].forEach(a => R(g, d("#fffaf0", .6), x + a[0], y + a[1], a[2], a[3])); disc(g, OL, x, y, 2, 2); R(g, t.sea[3], x - 1, y - 1, 3, 3); }
    { const x = w * .45 | 0, y = PY - 14; R(g, OL, x + 4, y + 7, 4, 17); R(g, d("#7c8f98"), x + 5, y + 7, 2, 16); R(g, OL, x + 1, y + 22, 10, 3); box(g, x, y, 13, 8, d("#4fa8a2"), d("#8fdad2"), d("#2f7f7a")); R(g, OL, x - 2, y + 1, 3, 6); R(g, t.orb, x - 1, y + 2, 1, 4); }
    [w * .7 | 0, w * .19 | 0].forEach((x, i) => { box(g, x, PY + 2, 22, 9, d("#a8652f"), d("#d6955a"), d("#7d431c")); for (let k = 0; k < 5; k++) { const c = ["#e2475a", "#ffd75e", "#fffaf0", "#f58ab0"][(k + i) % 4]; R(g, d("#2f6b3a"), x + 2 + k * 4, PY - 1, 3, 4); R(g, d(c, .5), x + 2 + k * 4, PY - 3 + (k % 2), 3, 3); R(g, d("#f5952e", .4), x + 3 + k * 4, PY - 2 + (k % 2), 1, 1); } });
    /* 풀밭 */
    R(g, d("#5fa64c"), 0, y1 + 8, w, h - y1); const r = rnd(21);
    for (let i = 0; i < w * 1.6; i++) { const x = r() * w, y = y1 + 10 + r() * (h - y1 - 10), c = r(); R(g, d(c > .6 ? "#79bf5c" : c > .25 ? "#4b8f3f" : "#8fd06a"), x, y, 1, 2); if (c > .6) R(g, d("#79bf5c"), x + 2, y + 1, 1, 1); }
    for (let x = 0; x < w; x += 3) R(g, d("#4b8f3f"), x, y1 + 8 - (x % 2), 2, 3);
    /* 동백(부산의 꽃) 덤불 */
    const bush = (bx, by, s) => {
      disc(g, d("#1f4a2c"), bx, by, 17 * s | 0, 11 * s | 0); disc(g, d("#2f6b3a"), bx - 1, by - 2, 15 * s | 0, 9 * s | 0); disc(g, d("#458b48"), bx - 4, by - 4, 9 * s | 0, 5 * s | 0);
      const q = rnd(Math.abs(bx) * 3 + 7); for (let i = 0; i < 7 * s; i++) { const x = bx + (q() - .5) * 24 * s | 0, y = by - 1 + (q() - .5) * 13 * s | 0; R(g, d("#8d1f33", .6), x - 1, y - 1, 5, 5); R(g, d("#e2475a", .5), x, y - 1, 3, 4); R(g, d("#e2475a", .5), x - 1, y, 5, 2); R(g, "#ffd75e", x + 1, y, 1, 2); }
    };
    bush(4, y1 + 22, 1.1); bush(w - 5, y1 + 24, 1.15); bush(2, h - 6, 1.5); bush(w - 2, h - 8, 1.5);
  });
  return { w, h, t, tk, UP, PY, HZ, sky, back: grade(back, t.tint), bridge: grade(bridge, t.tint), front: grade(front, t.tint), gw, bb, tw, LY, lane, skew, mist: t.mist ? mist(w) : null, clouds: [cloud(58, t), cloud(40, t), cloud(76, t), cloud(30, t)] };
}
/* 소품: 가로등 · 벤치 · 배 · 갈매기 · 물고기 */
const lamp = cv(13, 50, g => { R(g, OL, 5, 10, 4, 39); R(g, "#3f7f84", 6, 11, 2, 37); R(g, OL, 3, 46, 8, 4); R(g, "#3f7f84", 4, 47, 6, 2); box(g, 2, 1, 10, 11, "#ffefb0", "#fffbe2", "#f2c25e"); R(g, OL, 1, 0, 12, 2); });
const bench = cv(34, 18, g => { box(g, 0, 0, 34, 5, "#c98248", "#e2a565"); box(g, 0, 5, 34, 5, "#b36e38", "#d08d4f"); box(g, 1, 9, 32, 4, "#c98248", "#e2a565"); R(g, OL, 3, 12, 3, 6); R(g, OL, 28, 12, 3, 6); });
const boat = (c1, c2) => cv(28, 22, g => { R(g, OL, 13, 0, 2, 12); R(g, "#ffe08a", 13, 1, 2, 2); box(g, 8, 6, 12, 8, "#fbf6ea", "#ffffff", "#d5cdbb"); R(g, "#6fb3cf", 10, 8, 3, 3); R(g, "#6fb3cf", 15, 8, 3, 3); R(g, OL, 0, 12, 28, 2); R(g, OL, 1, 14, 26, 3); R(g, OL, 3, 17, 22, 3); R(g, c1, 1, 13, 26, 2); R(g, c1, 3, 15, 22, 2); R(g, c2, 4, 17, 20, 2); });
const GP = { a: "#4a4a5c", w: "#ffffff", e: "#f5a83c" };
const gull = [cv(13, 7, g => map(g, 0, 0, ["aa.........aa", "awa.......awa", ".awwa...awwa.", "..awwwwwwwa..", "....awwwe....", ".....aaa....."], GP)),
  cv(13, 7, g => map(g, 0, 0, [".............", "....awwwa....", "..awwwwwwwe..", ".awwa...awwa.", "awa.......awa", "aa.........aa"], GP))];
const pigeon = [cv(10, 8, g => map(g, 0, 0, ["......aaa.", ".....abeba", "aa..abbba.", "abaacbbba.", ".abbbbbba.", "..abbbba..", "...aaaa...", "....r.r..."], { a: "#43465a", b: "#9aa4b8", c: "#5fae9c", e: "#1c1c24", r: "#e2503e" })),
  cv(10, 8, g => map(g, 0, 0, ["..........", "..........", "aa..aaa...", "abaabbbaa.", ".abbbbcbba", "..abbbabea", "...aaa.aaa", "....r.r..."], { a: "#43465a", b: "#9aa4b8", c: "#5fae9c", e: "#1c1c24", r: "#e2503e" }))];
const fish = cv(12, 8, g => map(g, 0, 0, ["....aaaaa...", "a..abbbbba..", "aaabbbbbwba.", "acabccccccba", "aaaccccccca.", "a..aaaaaaa.."], { a: "#1f3a60", b: "#5fb0e0", c: "#dff2fa", w: "#101828" }));

/* ---------- 제목 글자를 도트로: 굵은 글꼴을 작게 그려 이등분하고 테두리 · 빛을 입힌다 ---------- */
function logo(text, font, maxW) {
  let px = 46; const m = cv(4, 4).getContext("2d"), f = p => `700 ${p}px ${font}`; m.font = f(px); while (px > 18 && m.measureText(text).width > maxW - 34) { px--; m.font = f(px); }
  const tw = Math.ceil(m.measureText(text).width), W = tw + 34, H = Math.round(px * 1.25) + 22;
  const raw = cv(W, H, g => { g.font = f(px); g.textBaseline = "middle"; g.textAlign = "center"; g.fillStyle = "#000"; g.fillText(text, W / 2, H / 2 + 1); });
  const D = raw.getContext("2d").getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3] > 120;
  return cv(W, H, g => {
    /* 나무판 */
    const y0 = 6, bh = H - 12, n = Math.max(3, Math.round(bh / 13)), ph = bh / n;
    R(g, "#4a2612", 3, y0 - 2, W - 6, bh + 5); R(g, "#4a2612", 1, y0, W - 2, bh + 1);
    for (let i = 0; i < n; i++) {
      const y = Math.round(y0 + i * ph), hh = Math.round(ph), c = ["#b5713a", "#a8652f", "#bb7840", "#a5622d"][i % 4], e = (i % 2) * 2;
      R(g, c, 2 + e, y, W - 4 - e * 2, hh - 1); R(g, "#d6955a", 2 + e, y, W - 4 - e * 2, 1); R(g, "#7d431c", 2 + e, y + hh - 2, W - 4 - e * 2, 1);
      const r = rnd(i * 31 + 5); for (let k = 0; k < 7; k++) R(g, "#8f5425", 5 + r() * (W - 20), y + 2 + r() * (hh - 5), 4 + r() * 8, 1);
    }
    [[6, y0 + 3], [W - 9, y0 + 3], [6, y0 + bh - 6], [W - 9, y0 + bh - 6]].forEach(([x, y]) => { R(g, "#3a1c0c", x, y, 3, 3); R(g, "#f0c987", x, y, 2, 2); });
    const top = H / 2 - px * .45, bot = H / 2 + px * .45;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!on(x, y)) { let a = false; for (let j = -2; j <= 3 && !a; j++) for (let i = -2; i <= 2 && !a; i++) if (Math.abs(i) + Math.abs(j) < 4 && on(x - i, y - j)) a = true; if (a) R(g, "#3b1a0a", x, y, 1, 1); }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (on(x, y)) { const k = (y - top) / (bot - top); let c = k < .28 ? "#fff3b0" : k < .52 ? "#ffdf6b" : k < .76 ? "#ffbf45" : "#f5952e"; if (!on(x, y - 1)) c = "#fffbe0"; else if (!on(x, y + 1)) c = "#c9631a"; R(g, c, x, y, 1, 1); }
    /* 덩굴 잎 · 동백 */
    const leaf = (x, y, v) => map(g, x, y, v ? ["..dd", ".dgd", "dggd", "dgd.", ".d.."] : ["dd..", "dgd.", "dggd", ".dgd", "..d."], { d: "#1f4a2c", g: "#63b04f" });
    for (let x = 14; x < W - 16; x += 9) { const y = 1 + Math.round(Math.sin(x * .3) * 1.5); R(g, "#2f6b3a", x, y + 2, 9, 1); leaf(x + 2, y - 1 + (x % 2) * 2, x % 2); }
    [[8, 0], [W - 17, 1], [W - 14, H - 13], [5, H - 12]].forEach(([x, y]) => map(g, x, y, ["..aaaa...", ".arrrra..", "arrwrrra.", "arryyrra.", "arryyrra.", ".arrrra..", "..aaaa..."], { a: "#7a1628", r: "#e2475a", w: "#ff9aa6", y: "#ffd75e" }));
  });
}

/* ================= 방(여행자의 오두막) ================= */
const RW = 208, RH = 400;
function windowArt(tk, w, h) {
  const t = SKY[tk];
  return cv(w, h, g => {
    box(g, 0, 0, w, h, "#9a5b2c", "#c98248", "#7d431c"); R(g, OL, 4, 4, w - 8, h - 9);
    const iw = w - 10, ih = h - 11, s = cv(iw, ih, q => { skyFill(q, t.sky.slice(1), iw, Math.round(ih * .62)); R(q, t.sea[1], 0, ih * .62, iw, ih); R(q, t.sea[0], 0, ih * .62, iw, 3); for (let i = 0; i < 9; i++) R(q, t.gl, (i * 17) % iw, ih * .7 + (i * 5) % (ih * .28), 3, 1); gwangan(q, iw, Math.round(ih * .66), t, { h: 12 }); }); g.drawImage(s, 5, 5);
    R(g, "#9a5b2c", w / 2 - 1, 4, 2, h - 9); R(g, OL, 0, h - 6, w, 1); R(g, "#d6955a", 1, h - 5, w - 2, 2); R(g, "#7d431c", 1, h - 3, w - 2, 2);
    /* 커튼: 오전에 활짝, 아침 · 저녁 반쯤, 밤에는 거의 닫는다 */
    const cw = { am: 4, pm: 5, morning: 7, eve: 6, night: 9 }[tk], C = { morning: ["#ffd9c8", "#f3b8a6", "#d98f80"], am: ["#9fe6dc", "#6fcfc4", "#3f9f97"], pm: ["#fff0bd", "#f3d88a", "#d2ac55"], eve: ["#e58a6f", "#c9634e", "#9a4136"], night: ["#5f74b8", "#44569a", "#2f3d78"] }[tk];
    [[4, 1], [w - 5, -1]].forEach(([x, d]) => { for (let i = 0; i < cw; i++) { const hh = h - 11 - (tk === "night" ? 0 : i * (tk === "am" ? 3 : 1.4)); R(g, C[i % 3], x + d * i, 3, 1, hh); } if (tk === "am" || tk === "eve") R(g, "#ffdf6b", d > 0 ? x : x - 3, h - 22, 4, 2); });
    R(g, OL, 2, 2, w - 4, 1); R(g, C[0], 4, 3, w - 8, 3); for (let x = 5; x < w - 5; x += 4) R(g, C[2], x, 5, 2, 2);
  });
}
function roomBase(tk) {
  const t = SKY[tk];
  return cv(RW, RH, g => {
    /* 벽지(바다 민트 줄무늬) · 나무 들보 · 징두리 */
    R(g, "#bfe2d4", 0, 0, RW, 86); for (let x = 0; x < RW; x += 12) { R(g, "#b0d8c9", x, 0, 6, 86); R(g, "#d4eee2", x + 6, 0, 1, 86); }
    for (let y = 16; y < 64; y += 16) for (let x = 3 + (y % 32 ? 12 : 0); x < RW; x += 24) map(g, x, y, [".a.", "aba", ".a."], { a: "#e8a08f", b: "#ffe08a" });
    R(g, OL, 0, 0, RW, 9); R(g, "#8f5228", 0, 0, RW, 8); R(g, "#b5713a", 0, 1, RW, 2); for (let x = 10; x < RW; x += 37) R(g, "#6f3c1a", x, 4, 14, 1);
    R(g, OL, 0, 66, RW, 20); R(g, "#a8652f", 0, 67, RW, 17); R(g, "#d6955a", 0, 67, RW, 2); for (let x = 0; x < RW; x += 13) { R(g, "#7d431c", x, 69, 1, 15); R(g, "#bf7d45", x + 1, 69, 1, 15); } R(g, "#5d3013", 0, 82, RW, 3);
    /* 마루 */
    const P = ["#d99154", "#d28849", "#de9a5e", "#cf8446"], r = rnd(4);
    for (let y = 86, k = 0; y < RH; y += 10, k++) {
      R(g, P[k % 4], 0, y, RW, 10); R(g, "#e9ae74", 0, y, RW, 1); R(g, "#b56f38", 0, y + 9, RW, 1);
      for (let x = (k * 53) % 70; x < RW; x += 70) { R(g, "#b56f38", x, y, 1, 10); R(g, "#8f5228", x - 3, y + 2, 1, 1); R(g, "#8f5228", x + 3, y + 2, 1, 1); }
      for (let i = 0; i < 5; i++) R(g, "#c67c40", r() * RW, y + 3 + r() * 4, 6 + r() * 12, 1);
    }
    R(g, "rgba(58,33,19,.28)", 0, 86, RW, 4); R(g, "rgba(58,33,19,.14)", 0, 90, RW, 3);
    /* 가운데 러그: 나침반 무늬 */
    const cx = 104, cy = 232; disc(g, OL, cx, cy, 56, 40); disc(g, "#2f8f88", cx, cy, 55, 39); disc(g, "#f4e7c4", cx, cy, 51, 35); disc(g, "#58c0b6", cx, cy, 48, 32);
    for (let a = 0; a < 40; a++) { const q = a / 40 * 6.283; R(g, "#f4e7c4", cx + Math.cos(q) * 43, cy + Math.sin(q) * 28, 2, 1); }
    for (let i = 0; i < 24; i++) { const w = 5 - i * .2; R(g, "#ffdf6b", cx - w, cy - i, w, 1); R(g, "#f5952e", cx, cy - i, w, 1); R(g, "#f5952e", cx - w, cy + i, w, 1); R(g, "#ffdf6b", cx, cy + i, w, 1); }
    for (let i = 0; i < 34; i++) { const w = 4 - i * .11; R(g, "#e2503e", cx + i, cy - w, 1, w); R(g, "#f58a73", cx + i, cy, 1, w); R(g, "#f58a73", cx - i, cy - w, 1, w); R(g, "#e2503e", cx - i, cy, 1, w); } disc(g, "#fffaf0", cx, cy, 3, 3);
    /* 고양이 방석 · 실내화 */
    disc(g, OL, 104, 153, 17, 7); disc(g, "#e58a6f", 104, 152, 16, 6); disc(g, "#ffc2ad", 104, 151, 12, 4); for (let i = -10; i < 12; i += 5) R(g, "#fff6e4", 104 + i, 151, 2, 1);
    [[66, 352], [72, 354]].forEach(([x, y]) => { box(g, x, y, 5, 9, "#58b4b0", "#8fdad2"); R(g, "#f4e7c4", x + 1, y + 4, 3, 3); });
    /* 창으로 드는 햇살: 창살 무늬 그대로 바닥에 눕는다. 해 높이에 따라 기울기와 길이가 다르다 */
    { const [c, a, sl, len] = t.beam; g.fillStyle = c; [12, 150].forEach(wx => { for (let y = 0; y < len; y++) { const f = y / len, dx = y * sl; if (f > .8 && y % 2) continue; if (Math.abs(f - .5) < .02) continue; g.globalAlpha = a * (1 - f * .55); [[6, 17], [25, 17]].forEach(([x, w]) => { const x0 = Math.max(6, wx + x + dx), x1 = Math.min(RW - 6, wx + x + w + dx); if (x1 > x0) g.fillRect(x0 | 0, 88 + y, (x1 | 0) - (x0 | 0), 1); }); } }); g.globalAlpha = 1; }
    /* 아래 벽과 문 자리 */
    const wy = RH - 20; R(g, OL, 0, wy - 1, RW, 21); R(g, "#a8652f", 0, wy, RW, 20); R(g, "#d6955a", 0, wy, RW, 3); for (let x = 0; x < RW; x += 13) R(g, "#7d431c", x, wy + 3, 1, 17);
    R(g, OL, 80, wy - 8, 49, 28); R(g, "#7d431c", 81, wy - 7, 5, 27); R(g, "#7d431c", 123, wy - 7, 5, 27); R(g, "#d6955a", 81, wy - 7, 5, 2); R(g, "#d6955a", 123, wy - 7, 5, 2); R(g, "#c67c40", 86, wy - 8, 37, 28); R(g, { morning: "#f6e3a8", am: "#bfe6a0", pm: "#e2e08a", eve: "#f0a070", night: "#2c4470" }[tk], 86, RH - 7, 37, 7);
    box(g, 88, wy - 12, 33, 18, "#58b4b0", "#8fdad2", "#2f8f88"); R(g, "#f4e7c4", 91, wy - 9, 27, 1); R(g, "#f4e7c4", 91, wy + 1, 27, 1);
    map(g, 100, wy - 8, ["....a....", "....a....", "....a....", "....a....", ".aaaaaaa.", "..aaaaa..", "...aaa...", "....a...."], { a: "#fffaf0" });
    /* 양옆 벽 */
    [0, RW - 5].forEach(x => { R(g, "#7d431c", x, 0, 5, RH); R(g, "#b5713a", x + (x ? 0 : 3), 0, 2, RH); R(g, OL, x ? x - 1 : 5, 86, 1, RH); });
  });
}
/* 방 안 밝기 지도: 어두운 때는 등불 둘레만 환하다(화면에 곱해 쓴다) */
const LAMPS = [[190, 122, 46], [42, 128, 50], [104, 224, 54], [104, 376, 34], [172, 296, 26], [104, 20, 60], [30, 16, 34], [178, 16, 34]];
function lightMap(tk) {
  const t = SKY[tk]; if (!t.room) return null;
  return cv(RW, RH, g => { R(g, t.room, 0, 0, RW, RH); if (!t.lamp) return; const st = tk === "night" ? [.42, .52, .62] : [.26, .34, .46];
    st.forEach((a, i) => LAMPS.forEach(([x, y, r]) => { const q = r * [1, .76, .5][i] | 0, m = cv(q * 2 + 2, q * 2 + 2, c => { disc(c, "#ffe6b8", q, q, q, q * .86 | 0); c.globalCompositeOperation = "destination-out"; for (let k = 0; k < 360; k += 2) { const z = k * Math.PI / 180; if (k % 4) R(c, "#000", q + Math.cos(z) * (q - 1), q + Math.sin(z) * (q * .86 - 1), 1, 1); } }); g.globalAlpha = a; g.drawImage(m, x - q, y - q); })); g.globalAlpha = 1; });
}
/* --- 가구 --- */
const O = {};
/* 귤 상자 · 우산꽂이 · 탁자 위 등잔 */
O.crate = () => cv(18, 17, g => { [[3, 4], [8, 3], [13, 4], [5, 1], [10, 1]].forEach(([x, y]) => { disc(g, OL, x, y + 1, 3, 3); disc(g, "#ff9d3c", x, y + 1, 2, 2); R(g, "#ffd08a", x - 1, y, 1, 1); R(g, "#458b48", x, y - 2, 1, 1); }); box(g, 0, 6, 18, 11, "#c98248", "#e9ae74", "#8f5228"); R(g, "#8f5228", 1, 10, 16, 1); R(g, OL, 4, 7, 1, 9); R(g, OL, 13, 7, 1, 9); });
O.umb = () => cv(13, 27, g => { R(g, OL, 3, 1, 4, 18); R(g, "#e2503e", 4, 4, 2, 14); R(g, "#f4e7c4", 4, 1, 2, 3); R(g, OL, 7, 3, 4, 16); R(g, "#4fa8d0", 8, 6, 2, 12); R(g, "#f4e7c4", 8, 3, 2, 3); box(g, 1, 14, 11, 13, "#58b4b0", "#8fdad2", "#2f8f88"); R(g, "#f4e7c4", 2, 19, 9, 1); });
/* 벽에 걸린 부산 지도 */
O.map = () => cv(78, 56, g => {
  box(g, 0, 0, 78, 56, "#8f5228", "#c98248", "#6f3c1a"); R(g, OL, 4, 4, 70, 48); R(g, "#8ed3e6", 5, 5, 68, 46); for (let i = 0; i < 16; i++) R(g, "#b6e8f0", 8 + (i * 23) % 60, 30 + (i * 7) % 20, 4, 1);
  const land = y => y < 8 ? [10, 66] : y < 16 ? [9, 64] : y < 23 ? [8, 58] : y < 28 ? [10, 50] : y < 33 ? [14, 42] : y < 37 ? [18, 33] : null;
  for (let y = 5; y < 42; y++) { const l = land(y - 4); if (l) { const a = l[0] + Math.round(Math.sin(y * .9) * 1.6), b = l[1] + Math.round(Math.sin(y * .7 + 2) * 2.5); R(g, "#4f8f52", a - 1, y, b - a + 2, 1); R(g, y < 20 ? "#9fd07a" : "#b5da85", a, y, b - a, 1); } }
  disc(g, "#4f8f52", 33, 45, 7, 4); disc(g, "#b5da85", 33, 44, 6, 3);
  R(g, "#6fc3dc", 13, 5, 3, 26); line(g, "#fffaf0", 22, 12, 46, 20, 1); line(g, "#fffaf0", 46, 20, 58, 14, 1); line(g, "#fffaf0", 30, 28, 46, 20, 1);
  [[22, 10, "#e2503e"], [46, 17, "#ffb52e"], [57, 11, "#e2503e"], [30, 26, "#4a7fd0"], [33, 41, "#8e5cc0"]].forEach(([x, y, c]) => { R(g, OL, x - 2, y - 4, 5, 5); R(g, OL, x, y + 1, 1, 2); R(g, c, x - 1, y - 3, 3, 3); R(g, "#fff", x - 1, y - 3, 1, 1); });
  map(g, 60, 34, ["...a...", "..aba..", ".a.b.a.", "abbcbba", ".a.b.a.", "..aba..", "...a..."], { a: "#8f5228", b: "#e2503e", c: "#fffaf0" });
});
/* 부산 길거리 먹거리 수레: 요즘 뜨는 곳 */
O.cart = () => cv(66, 78, g => {
  R(g, OL, 4, 22, 3, 50); R(g, OL, 59, 22, 3, 50); R(g, "#b5713a", 5, 22, 1, 50); R(g, "#b5713a", 60, 22, 1, 50); R(g, "rgba(90,40,20,.55)", 7, 24, 52, 26);
  for (let i = 0; i < 8; i++) { const c = i % 2 ? "#fffaf0" : "#e2503e", l = i % 2 ? "#e4dcc8" : "#b83a2c"; R(g, OL, i * 8 + 1, 8, 8, 18); R(g, c, i * 8 + 1, 9, 8, 13); R(g, l, i * 8 + 1, 18, 8, 4); R(g, c, i * 8 + 2, 22, 6, 2); R(g, OL, i * 8 + 1, 24, 8, 1); }
  R(g, OL, 0, 9, 1, 14); R(g, OL, 65, 9, 1, 14); R(g, OL, 1, 8, 64, 1);
  box(g, 18, 0, 30, 12, "#ffdf6b", "#fff6c2", "#f5b03c"); map(g, 21, 2, ["...a....", "..aba...", ".abbaa..", "abbcba..", "abccba..", ".accba..", "..aaa..."], { a: "#c23a1e", b: "#ff7a3c", c: "#ffe9a0" });
  map(g, 31, 3, ["a.a.aaa.aaa", "a.a.a.a..a.", "aaa.a.a..a.", "a.a.a.a..a.", "a.a.aaa..a."], { a: "#7a2a14" });
  box(g, 2, 46, 62, 26, "#c98248", "#e9ae74", "#8f5228"); R(g, "#8f5228", 4, 52, 58, 1); for (let x = 12; x < 62; x += 12) R(g, "#8f5228", x, 52, 1, 18);
  box(g, 8, 55, 50, 12, "#fffaf0", null, "#e4dcc8"); for (let i = 0; i < 6; i++) { R(g, "#e2503e", 11 + i * 8, 58, 4, 4); R(g, "#ffdf6b", 12 + i * 8, 59, 2, 2); }
  /* 어묵 꼬치 · 씨앗호떡 */
  box(g, 6, 38, 24, 10, "#c9d3d6", "#ffffff", "#8fa0a8"); R(g, "#b56a2c", 8, 40, 20, 4);
  for (let i = 0; i < 4; i++) { R(g, "#f1d9a6", 10 + i * 5, 32, 1, 10); R(g, "#e0ad62", 9 + i * 5, 35, 3, 6); R(g, "#f6cf8c", 9 + i * 5, 35, 1, 6); }
  for (let i = 0; i < 3; i++) { disc(g, OL, 38 + i * 9, 43, 5, 4); disc(g, "#e09a45", 38 + i * 9, 42, 4, 3); disc(g, "#f7c471", 37 + i * 9, 41, 2, 1); R(g, "#7d431c", 38 + i * 9, 42, 1, 1); }
  [[10, 70], [48, 70]].forEach(([x, y]) => { disc(g, OL, x + 4, y + 2, 5, 5); disc(g, "#8f5228", x + 4, y + 2, 3, 3); R(g, "#ffdf6b", x + 4, y + 2, 1, 1); });
});
/* 여행 기록 책상: 일기장 · 사진 줄 · 스탠드 */
O.desk = () => cv(62, 64, g => {
  line(g, "#f4e7c4", 0, 6, 61, 6, 1);
  [[3, "#8ed3e6", "#b5da85"], [18, "#ffc078", "#b377a0"], [33, "#b6e8f0", "#e8c98a"], [48, "#324a80", "#ffdf6b"]].forEach(([x, a, b], i) => { const y = 7 + (i % 2); R(g, OL, x - 1, y, 13, 15); R(g, "#fffaf0", x, y + 1, 11, 13); R(g, a, x + 1, y + 2, 9, 8); R(g, b, x + 1, y + 7, 9, 3); R(g, "#e2503e", x + 4, y - 2, 3, 4); });
  box(g, 0, 34, 62, 12, "#c98248", "#e9ae74", "#9a5b2c"); box(g, 2, 45, 58, 17, "#9a5b2c", "#b5713a", "#7d431c"); box(g, 5, 47, 22, 12, "#b5713a", "#d6955a"); box(g, 35, 47, 22, 12, "#b5713a", "#d6955a"); R(g, "#ffdf6b", 15, 52, 3, 2); R(g, "#ffdf6b", 45, 52, 3, 2);
  map(g, 18, 31, ["...aaaaaaaaaaaaaaaaa...", "..abbbbbbbbabbbbbbbba..", ".abbccccccbabccccccbba.", ".abbbbbbbbbabbbbbbbbba.", "abbccccccbbabbcccccrbba", "abbbbbbbbbbabbbbbbbrbba", "ddddddddddddddddddddddd"], { a: OL, b: "#fffaf0", c: "#b7a78c", d: "#e2503e", r: "#e2503e" });
  map(g, 47, 22, ["...aaaaa...", "..ayyyyya..", ".ayyyyyyya.", "ayyyyyyyyya", "aaaaaaaaaaa", ".....a.....", ".....a.....", ".....a.....", ".....a.....", ".....a.....", "...aaaaa..."], { a: OL, y: "#ffdf6b" });
  box(g, 5, 29, 10, 8, "#58b4b0", "#8fdad2"); R(g, OL, 7, 23, 1, 7); R(g, "#e2503e", 8, 24, 1, 6); R(g, "#ffb52e", 11, 23, 1, 7); R(g, OL, 12, 24, 1, 6);
});
/* 지도 탁자(추천 경로) */
O.table = () => cv(56, 42, g => {
  R(g, OL, 5, 26, 5, 15); R(g, OL, 46, 26, 5, 15); R(g, "#8f5228", 6, 26, 3, 14); R(g, "#8f5228", 47, 26, 3, 14); box(g, 0, 8, 56, 24, "#c98248", "#e9ae74", "#8f5228"); R(g, OL, 1, 27, 54, 1);
  R(g, OL, 6, 10, 44, 15); R(g, "#fff3d0", 7, 10, 42, 14); R(g, "#8ed3e6", 9, 17, 38, 6); R(g, "#b5da85", 11, 12, 26, 7); R(g, "#b5da85", 18, 18, 10, 3); [21, 35].forEach(x => R(g, "#e4d3a2", x, 10, 1, 14));
  for (let i = 0; i < 9; i++) R(g, "#e2503e", 14 + i * 3, 15 + Math.round(Math.sin(i) * 2), 2, 1); R(g, "#e2503e", 12, 13, 3, 3);
  map(g, 40, 6, [".aaa.", "arrra", "arwra", "arrra", ".ara.", "..a.."], { a: OL, r: "#e2503e", w: "#fff" });
});
/* 거울 */
O.mirror = () => cv(30, 56, g => {
  box(g, 0, 0, 30, 54, "#9a5b2c", "#c98248", "#7d431c"); disc(g, OL, 15, 23, 10, 17); disc(g, "#bfe8f0", 15, 23, 9, 16); for (let i = 0; i < 12; i++) R(g, "#f2fdff", 9 + i, 30 - i * 1.4, 2, 1); for (let i = 0; i < 9; i++) R(g, "#f2fdff", 13 + i, 32 - i * 1.4, 1, 1);
  map(g, 11, 1, ["..a..a..", ".aba.ba.", "abbabbba", ".abbbba.", "..abba.."], { a: "#7a1628", b: "#e2475a" }); box(g, 4, 43, 22, 8, "#b5713a", "#d6955a"); R(g, "#ffdf6b", 14, 46, 3, 2); R(g, OL, 2, 53, 5, 3); R(g, OL, 23, 53, 5, 3);
});
/* 장난감 선반(타는 법): 나무 장식장 위에 장난감 버스와 지하철, 노선 그림 액자, 교통카드가 든 서랍 */
O.stop = () => cv(40, 60, g => {
  box(g, 6, 0, 28, 17, "#b5713a", "#e2a565", "#8f5228"); R(g, OL, 8, 2, 24, 13); R(g, "#fff3d0", 9, 3, 22, 11); line(g, "#e0953a", 11, 10, 28, 6, 1); line(g, "#5fa64c", 12, 5, 27, 12, 1); [[12, 10], [19, 8], [27, 6], [26, 12]].forEach(([x, y]) => { R(g, OL, x - 1, y - 1, 3, 3); R(g, "#fffaf0", x, y, 1, 1); });
  box(g, 0, 19, 40, 41, "#a8652f", "#e2a565", "#7d431c"); R(g, "#6f3c1a", 3, 22, 34, 13); R(g, "#c98248", 1, 35, 38, 3); R(g, OL, 1, 38, 38, 1); R(g, "#6f3c1a", 3, 39, 34, 9);
  /* 아래 칸: 장난감 지하철 */ box(g, 6, 40, 27, 8, "#e6ebea", "#ffffff", "#b4c0be"); R(g, "#e0953a", 7, 45, 25, 1); for (let i = 0; i < 4; i++) R(g, "#4fa8d0", 9 + i * 6, 42, 3, 2); R(g, OL, 19, 41, 1, 6);
  box(g, 3, 49, 34, 9, "#c98248", "#e9ae74", "#9a5b2c"); R(g, "#ffdf6b", 18, 53, 4, 2); box(g, 25, 47, 8, 5, "#58b4b0", "#8fdad2"); R(g, "#fff6dc", 27, 50, 4, 1);
});
const toy = cv(17, 11, g => { box(g, 0, 0, 17, 9, "#4fa8d0", "#a5dcf0", "#2f78a0"); [2, 6, 10].forEach(x => R(g, "#fff6dc", x, 2, 3, 3)); R(g, "#ffdf6b", 14, 5, 2, 2); R(g, "#e2503e", 1, 6, 12, 1); [3, 11].forEach(x => { R(g, OL, x, 7, 4, 4); R(g, "#c9d3d6", x + 1, 8, 2, 2); }); });
/* 탁자 위 한 상: 아침 = 빵과 우유, 오전 = 꽃병, 오후 = 시원한 귤차, 저녁 = 따뜻한 국물, 밤 = 코코아 */
const meal = {
  morning: cv(15, 11, g => { disc(g, OL, 5, 8, 5, 2); disc(g, "#fffaf0", 5, 8, 4, 1); box(g, 1, 2, 9, 6, "#e0a050", "#ffd08a", "#b56f38"); box(g, 10, 3, 5, 8, "#fffaf0", "#ffffff", "#d8cdb8"); }),
  am: cv(13, 18, g => { [[6, 3, "#e2475a"], [2, 6, "#ffdf6b"], [10, 6, "#ff9ab0"]].forEach(([x, y, c]) => { R(g, "#458b48", x, y + 2, 1, 6); R(g, OL, x - 2, y - 1, 5, 3); R(g, OL, x - 1, y - 2, 3, 5); R(g, c, x - 1, y - 1, 3, 3); R(g, "#fff6c2", x, y, 1, 1); }); box(g, 3, 10, 7, 8, "#58b4b0", "#8fdad2", "#2f8f88"); }),
  pm: cv(11, 16, g => { line(g, "#e2503e", 6, 4, 9, 0, 1); box(g, 1, 4, 8, 12, "#ffb04a", "#ffe9b0", "#e08a2a"); R(g, "#fff6dc", 3, 7, 2, 2); R(g, "#fff6dc", 5, 10, 2, 2); }),
  eve: cv(15, 9, g => { box(g, 0, 2, 15, 6, "#e2503e", "#f58a73", "#a8342a"); R(g, "#fff3d0", 2, 2, 11, 1); R(g, "#f0c27a", 4, 1, 3, 2); R(g, "#6fb54a", 9, 1, 2, 1); R(g, OL, 4, 8, 7, 1); }),
  night: cv(13, 10, g => { box(g, 0, 1, 10, 9, "#6f84c8", "#a5b6ea", "#4a5c9c"); R(g, OL, 10, 3, 3, 5); R(g, "#6f84c8", 10, 4, 2, 3); R(g, "#7a4a2c", 2, 2, 6, 1); R(g, "#fffaf0", 3, 2, 2, 1); })
};
/* 라디오 */
O.radio = () => cv(46, 46, g => {
  box(g, 0, 20, 46, 24, "#9a5b2c", "#d6955a", "#7d431c"); box(g, 3, 25, 19, 14, "#b5713a", "#d6955a"); box(g, 24, 25, 19, 14, "#b5713a", "#d6955a"); R(g, "#ffdf6b", 12, 31, 2, 2); R(g, "#ffdf6b", 33, 31, 2, 2); R(g, OL, 3, 43, 4, 3); R(g, OL, 39, 43, 4, 3);
  line(g, OL, 33, 5, 40, 0, 1); box(g, 7, 5, 32, 17, "#e2503e", "#f58a73", "#b83a2c"); disc(g, OL, 15, 13, 5, 5); disc(g, "#f4e7c4", 15, 13, 4, 4); for (let i = -3; i < 4; i += 2) R(g, "#8f5228", 12, 13 + i, 7, 1);
  box(g, 23, 8, 13, 6, "#fff3b0"); R(g, "#e2503e", 29, 9, 1, 4); R(g, OL, 24, 16, 3, 3); R(g, OL, 31, 16, 3, 3); R(g, "#ffdf6b", 25, 16, 1, 1); R(g, "#ffdf6b", 32, 16, 1, 1);
});
/* 지구본(언어) */
O.globe = () => cv(34, 46, g => {
  box(g, 2, 28, 30, 5, "#c98248", "#e9ae74"); R(g, OL, 5, 32, 4, 14); R(g, "#9a5b2c", 6, 32, 2, 13); R(g, OL, 25, 32, 4, 14); R(g, "#9a5b2c", 26, 32, 2, 13); disc(g, OL, 17, 12, 12, 12); disc(g, "#4fb3cf", 17, 12, 11, 11); disc(g, "#7dd0e2", 14, 9, 6, 6);
  map(g, 10, 5, ["..aaaa....a", "aaaaaa...aa", "aaaaa...aaa", ".aaa.....aa", "..aa......a", "...aaa.....", "...aaaa....", "...aaa..aa.", "....a...aaa", "....a....a."], { a: "#8fd06a" }); line(g, "#ffdf6b", 29, 4, 29, 20, 1); R(g, OL, 15, 24, 5, 3); R(g, "#ffdf6b", 12, 26, 11, 2); R(g, OL, 12, 28, 11, 1);
});
/* 소파 · 화분 · 여행 가방 · 튜브 */
O.sofa = () => cv(66, 44, g => {
  box(g, 0, 4, 66, 38, "#e58a6f", "#f7b09a", "#b85f48"); box(g, 6, 0, 54, 22, "#f09a80", "#ffc2ad", "#cf7459"); R(g, OL, 33, 2, 1, 19); box(g, 8, 20, 25, 13, "#f7ab92", "#ffd0bf", "#d98068"); box(g, 33, 20, 25, 13, "#f7ab92", "#ffd0bf", "#d98068"); box(g, 0, 12, 9, 27, "#e58a6f", "#ffc2ad", "#b85f48"); box(g, 57, 12, 9, 27, "#e58a6f", "#ffc2ad", "#b85f48"); R(g, OL, 3, 40, 5, 4); R(g, OL, 58, 40, 5, 4);
  box(g, 12, 9, 15, 13, "#58c0b6", "#8fdad2", "#2f8f88"); R(g, "#fffaf0", 18, 12, 3, 7); R(g, "#fffaf0", 16, 14, 7, 3); box(g, 40, 10, 14, 12, "#ffdf6b", "#fff3b0", "#f5b03c");
});
O.plant = () => cv(34, 52, g => {
  const L = (x, y, dx, c) => { for (let i = 0; i < 15; i++) R(g, OL, x + dx * i - 1, y - Math.sin(i / 15 * 2.4) * 13 - 1, 4, 5); for (let i = 0; i < 15; i++) R(g, c, x + dx * i, y - Math.sin(i / 15 * 2.4) * 13, 2, 3); };
  L(17, 26, .95, "#458b48"); L(15, 26, -.95, "#458b48"); L(17, 20, .7, "#63b04f"); L(15, 20, -.7, "#63b04f"); L(17, 16, .25, "#8fd06a"); R(g, OL, 14, 18, 5, 19); R(g, "#9a6a3c", 15, 18, 3, 18); box(g, 5, 34, 22, 17, "#58b4b0", "#8fdad2", "#2f8f88"); R(g, "#f4e7c4", 6, 40, 20, 2); R(g, "#5d3013", 8, 35, 16, 2);
});
O.bags = () => cv(38, 40, g => {
  R(g, OL, 13, 0, 10, 4); R(g, "#f4e7c4", 14, 1, 8, 1); box(g, 4, 3, 28, 18, "#ffb52e", "#ffdf6b", "#d98a1c"); R(g, "#8f5228", 10, 4, 3, 16); R(g, "#8f5228", 23, 4, 3, 16); R(g, "#e2503e", 15, 9, 6, 5);
  box(g, 0, 20, 36, 19, "#3f8fa3", "#7dd0e2", "#2c6a7c"); R(g, "#f4e7c4", 8, 21, 3, 17); R(g, "#f4e7c4", 25, 21, 3, 17); disc(g, "#ffdf6b", 18, 29, 4, 4); R(g, "#e2503e", 17, 27, 3, 4);
});
O.tube = () => cv(34, 30, g => {
  disc(g, OL, 16, 14, 16, 14); disc(g, "#e2503e", 16, 14, 15, 13);
  for (let y = -13; y <= 13; y++) for (let x = -15; x <= 15; x++) { const r = Math.hypot(x / 15, y / 13), a = (Math.atan2(y, x) + 6.283) % 1.571; if (r < .98 && a > .45 && a < 1.1) R(g, "#fffaf0", 16 + x, 14 + y, 1, 1); }
  disc(g, OL, 16, 14, 7, 6); disc(g, "#d28849", 16, 14, 6, 5); R(g, "#ffb3a6", 6, 5, 5, 1);
});
/* 고양이(떠돌며 귀띔): 걷기 두 장 + 앉기 */
const CP = { a: OL, o: "#f2a04a", w: "#fff6e4", d: "#c8722a", e: "#1c1c24", p: "#fd8171" };
const cat = [["...............a..a..", "a.............aoaaoa.", "oa............aooooa.", "aoa..........aoeooeoa", ".aoaaaaaaaaaaaowwpwwa", "..aoodoodoodooaowwoa.", "..aoooooooooooaaaaa..", "..aowwwwwwwwwoa......", "..aoa.aoa.aoaaoa.....", "..aa...aa..aa..aa...."],
  ["...............a..a..", "oa............aoaaoa.", "oa............aooooa.", ".aoa.........aoeooeoa", "..aoaaaaaaaaaaowwpwwa", "..aoodoodoodooaowwoa.", "..aoooooooooooaaaaa..", "..aowwwwwwwwwoa......", "...aoaaoa..aoaoa.....", "....aa.aa...aaa......"],
  ["....a..a............", "...aoaaoa...........", "...aooooa...........", "..aoeooeoa..........", "..awwpwwoa..........", "...aowwoaa..........", "...aooodooa.........", "..aowwoodooa..a.....", "..aowwooooooaaoa....", "..aaaaaaaaaaaaa....."]].map(r => cv(22, 10, g => map(g, 0, 0, r, CP)));

/* 작은 아이콘(하단 탭 · 메뉴) 12×12 */
const IC = { a: OL, r: "#e2503e", y: "#ffdf6b", o: "#f5952e", w: "#fffaf0", b: "#4fa8d0", g: "#6ab54f", n: "#b5713a", k: "#8f5228", m: "#58b4b0" };
const icons = {
  home: [".....aa.....", "....arra....", "...arrrra...", "..arrrrrra..", ".arrrrrrrra.", "arrrrrrrrrra", "aaannnnnnaaa", "..anbbnkka..", "..anbbnkka..", "..annnnkya..", "..annnnkka..", "..aaaaaaaa.."],
  route: ["aaaa........", "arra........", "arra........", "aaaa.ooooo..", ".aa.oo...oo.", "..........oo", "..ooooooooo.", ".oo.........", ".o......aaa.", ".oo....aggga", "..ooooaaggga", "........aaa."],
  map: ["aaaaaaaaaaaa", "awwwgawwgbba", "awggggawbbba", "agggrgagbbba", "aggrrrggbbba", "agggrggabbba", "awggggwabbba", "awwggwwabbwa", "abwwgwbabwwa", "abbwwbbawwwa", "abbbbbbawwwa", "aaaaaaaaaaaa"],
  hot: ["......a.....", ".....ara....", ".....arra...", "..a.arrra...", ".araarora.a.", ".arrroorara.", "arroooyorra.", "arrooyyorra.", "aroyyyyyora.", "aroywwyyora.", ".aroyyyora..", "..aaaaaaa..."],
  log: [".aaaaaaaaa..", "arrrrrrrrra.", "arwwwwwwwra.", "arwkkkkkwra.", "arwwwwwwwra.", "arwkkkkwwra.", "arwwwwwwwra.", "arwkkkkkwra.", "arwwwwwwwra.", "arrrrrrrrra.", "awwwwwwwwwa.", ".aaaaaaaaa.."],
  note: [".....aaaaaa.", "....ammmmma.", "....amaaama.", "....ama.ama.", "....ama.ama.", "....ama.ama.", "..aaama.ama.", ".ammmmaaama.", "ammmmmammma.", "ammmmammmma.", ".aaaa.ammma.", ".......aaa.."],
  bag: ["....aaaa....", "...akkkka...", "..aaannaaa..", ".annnnnnnna.", "annnnnnnnnna", "ankkkkkkkkna", "annnnyynnnna", "annnnyynnnna", "ankkkkkkkkna", "annnnnnnnnna", ".annnnnnnna.", "..aaaaaaaa.."],
  sun: ["......y.....", ".y....y...y.", "..y.......y.", "....oooo....", "...oyyyyo...", "yy.oywwyo.yy", "...oyyyyo...", "...oyyyyo...", "....oooo....", "..y......y..", ".y...y....y.", ".....y......"],
  morning: ["............", ".....y......", "..y..y..y...", "...y...y....", "....ooo.....", "y..oyyyo..y.", "..oyywyyo...", "..oywwwyo...", "bbbbbbbbbbb.", ".bbwwwwwbb..", "bbbbbbbbbbb.", "............"],
  pm: ["...y........", "y..y..y.....", ".y...y......", "..ooo.......", "yoyyyo.yy...", ".oywyyo.....", ".oyyyowww...", "..oowwwwww..", "y..wwwwwwww.", "..wwwwwwwwww", "..bbbbbbbbb.", "............"],
  eve: ["kk........kk", "............", "....ooo.....", "..oorrroo...", ".orroooorro.", ".rroyyyyorr.", "rroyywwyyorr", "mmmmmmmmmmmm", ".mmooyyoomm.", "mmmmmmmmmmmm", "...mooyom...", "............"],
  moon: ["....yyyy....", "..yyyy......", ".yyyy.......", ".yyy....w...", "yyyy...www..", "yyyy....w...", "yyyy........", "yyyyy.......", ".yyyyy....y.", ".yyyyyyyyyy.", "..yyyyyyyy..", "....yyyy...."]
};
const iconURL = {}; for (const k in icons) iconURL[k] = cv(12, 12, g => map(g, 0, 0, icons[k], IC)).toDataURL();

return { OL, cv, R, box, disc, map, rnd, line, mix, SKY, TIMES, when, grade, lightMap, pigeon, intro, lamp, bench, boats: [boat("#3f7fd0", "#e2503e"), boat("#e2503e", "#fffaf0"), boat("#58b4b0", "#ffb52e")], gull, fish, logo, RW, RH, windowArt, roomBase, O, cat, toy, meal, iconURL };
})();
