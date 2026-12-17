/* 로딩하는 동안 보이는 인트로(2026-12-17).
   앱을 읽는 동안 원래 인트로(하늘 .7초 → 바다로 내려오기 → 간판)를 여기서 먼저 보여 주고, 앱이 준비되면 game.js의 introSync가 그 순간의 자리에서 이어받는다.
   → 로딩 시간과 인트로 시간이 더해지지 않고 겹친다(브라우저에서만. 앱은 아래 still). 움직임의 값(빠르기 · 자리)은 game.js introTick과 같아야 한다. 연출은 줄이거나 빼지 말 것(사용자 결정).
   모두 CSS transform · opacity 움직임이라 앱을 읽느라 바쁠 때도 멈추지 않는다 */
window.ADG_PRE = host => {
  "use strict";
  const A = window.ADG_ART, SPR = window.ADG_SPR, LG = window.ADG_LOGO, tk = A.when(), t = A.SKY[tk], { R, disc } = A;
  const w = Math.min(host.clientWidth || innerWidth, 520), h = host.clientHeight || innerHeight, d = window.devicePixelRatio || 1, k = Math.max(1, Math.round(w * d / 195)), S = k / d, W = Math.ceil(w / S), HH = Math.ceil(h / S);
  let lang = "", me = ""; try { lang = (JSON.parse(localStorage.getItem("routeState") || "{}") || {}).lang; } catch (e) {}
  if (!LG[lang]) { const l = (navigator.language || "en").slice(0, 2); lang = LG[l] ? l : "en"; }
  /* 안드로이드 웹뷰는 앱을 읽는 동안 움직임이 뚝뚝 끊기고, 움직이는 것이 많으면 로딩도 늦어진다(재 봄) → 앱에서는 첫 장면(하늘)에 머물며 구름만 움직이고, 다 읽은 뒤 game.js가 매끄럽게 내려온다 */
  const still = !!(window.AdeApp && AdeApp.shown);
  const CALM = matchMedia("(prefers-reduced-motion: reduce)").matches, IN = A.intro(W, HH, tk), { UP, HZ, PY } = IN, px = v => v * S + "px", all = [];
  const cam = s => CALM ? 0 : s <= .7 ? -UP : (c => c > -1.5 ? 0 : c)(-UP * Math.pow(.18, s - .7)), T0 = CALM ? -9 : .7 + Math.log(UP / 26) / Math.log(1 / .18);   // T0 = 간판이 떨어지기 시작하는 때
  const el = document.createElement("div"); el.id = "g-pre"; el.setAttribute("role", "status"); el.setAttribute("aria-label", { ko: "여는 중", en: "Loading", zh: "正在打开", ja: "起動中" }[lang]);
  el.style.cssText = `position:absolute;z-index:2147483647;top:0;bottom:0;left:50%;width:${w}px;margin-left:${-w / 2}px;overflow:hidden;background:#bfe6f0`;
  const anim = (n, f, o, must) => { if (still && !must) return {}; const a = n.animate(f, { fill: "both", ...o }); a.pause(); all.push(a); return a; };
  const layer = rate => { const n = document.createElement("div"); n.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%"; el.appendChild(n);
    if (still) { if (rate && !CALM) n.style.transform = `translateY(${px(Math.round(UP * rate))})`; return n; }
    if (rate && !CALM) { const F = []; for (let i = 0; i <= 105; i++) F.push({ transform: `translateY(${px(-Math.round(cam(i / 30) * rate))})`, easing: "step-end" }); anim(n, F, { duration: 3500 }); } return n; };
  const put = (n, c, x, y) => { c.style.cssText = `position:absolute;left:${px(x)};top:${px(y)};width:${px(c.width)};height:${px(c.height)};max-width:none;image-rendering:pixelated`; n.appendChild(c); return c; };
  /* v = 1초에 가는 칸 수. 60초 동안만 */
  const drift = (c, vx, vy = 0, must) => { if (!CALM) anim(c, [{ transform: "none" }, { transform: `translate(${px(vx * 60)},${px(vy * 60)})` }], { duration: 60000, easing: `steps(${Math.max(1, Math.round(Math.abs(vx) * 60))})` }, must); return c; };
  const loop = still ? (c, a, b, sec, at) => { c.style.display = "none"; } : (c, a, b, sec, at) => anim(c, [{ transform: a }, { transform: b }], { duration: sec * 1000, delay: -at * 1000, iterations: Infinity });

  const sky = layer(1); put(sky, A.cv(W, IN.sky.height, g => g.drawImage(IN.sky, 0, 0)), 0, -UP);
  put(sky, A.cv(W, HH, g => { const [sx0, up, sr, sh] = t.sun, sx = W * sx0 | 0, sy = up ? HZ - up : Math.min(HZ - 56, Math.round(HH * .058) + 98);
    for (let i = sh; i > 0; i--) { g.globalAlpha = .13; const r = sr + i * (t.lamp || t.mist ? 7 : 4); disc(g, t.orb2, sx, sy, r, r * (up ? .8 : 1) | 0); } g.globalAlpha = 1; disc(g, t.orb2, sx, sy, sr, sr); disc(g, t.orb, sx - 1, sy - 1, sr - 2, sr - 2);
    if (tk === "night") { disc(g, "#e3d9aa", sx - 3, sy + 2, 2, 2); disc(g, "#e3d9aa", sx + 4, sy - 3, 1, 1); } }), 0, 0);
  if (tk === "am" || tk === "pm") drift(put(sky, A.cv(46, 9, g => { for (let i = 0; i < 34; i += 2) { g.globalAlpha = .7 * (1 - i / 34); R(g, "#fff", 34 - i, 3 + i * .06, 2, 1); } g.globalAlpha = 1; R(g, "#6b7f92", 37, 2, 8, 3); R(g, "#fff", 37, 2, 7, 2); R(g, "#6b7f92", 36, 0, 2, 3); R(g, "#dfe9ef", 39, 4, 3, 2); }), -68, HZ - 74), 11, -.66);
  const c1 = layer(.8), c2 = CALM ? null : layer(.9);
  IN.clouds.forEach((o, i) => { const v = [3, 4.5, 2.2, 6][i], cw = o.width, x = (i * 71 + 30) % (W + cw + 20) - cw - 10, copy = () => A.cv(cw, o.height, g => g.drawImage(o, 0, 0));
    drift(put(c1, copy(), x | 0, [22, 72, -40, 100][i]), v, 0, 1); if (c2) drift(put(c2, copy(), ((x + 100) % (W + cw)) - cw | 0, -90 + i * 22), v, 0, 1); });

  const sea = layer(1);
  put(sea, A.cv(W, HH, g => { g.drawImage(IN.back, 0, 0); if (t.lamp) IN.gw.pts.forEach(([x, y]) => { if (x % 4 === 0) R(g, ["#7df0ff", "#b7a0ff", "#ff9ad0", "#ffe08a"][(x / 4) & 3], x, y, 1, 1); });
    if (IN.mist) { g.globalAlpha = .55; g.drawImage(IN.mist, 0, HZ - 17); g.globalAlpha = .4; g.drawImage(IN.mist, -W, HZ + 12); g.globalAlpha = 1; } }), 0, 0);
  /* 물결 반짝임: 때가 비슷한 것끼리 네 묶음 */
  for (let q = 0; q < 4; q++) { const c = put(sea, A.cv(W, HH, g => { for (let i = 0; i < 26; i++) if ((i * .37 % 2) / .5 << 0 === q) R(g, t.gl, (i * 53 + 9) % W, HZ + 8 + (i * 37) % (PY - HZ - 12), 4, 1); }), 0, 0); if (!CALM) anim(c, [{ opacity: 1, easing: "step-end" }, { opacity: 0, offset: .35, easing: "step-end" }, { opacity: 0 }], { duration: 2222, delay: -(q * .5 + .25) * 1111, iterations: Infinity }); }
  const boat = i => { const v = 5, f = false; drift(put(sea, A.cv(60, 25, g => { g.save(); if (f) { g.translate(44, 0); g.scale(-1, 1); g.drawImage(A.boats[i], 0, 0); } else g.drawImage(A.boats[i], 16, 0); g.restore(); R(g, t.gl, 16, 20, 26, 1); for (let j = 0; j < 4; j++) R(g, t.gl, (f ? 44 : 12) - Math.sign(v) * j * 5, 20 + j % 2, 3, 1); }), (W * .1 | 0) - 16, IN.lane.y - 20), v); };
  boat(0); put(sea, A.cv(W, HH, g => g.drawImage(IN.bridge, 0, 0)), 0, 0);
  for (let i = 0; i < 5; i++) { const r = i % 2 > 0, v = 13 + i * 3, sec = (W + 20) / v, c = put(sea, A.cv(8, 5, g => { R(g, A.OL, 0, 0, 8, 5); R(g, ["#e2503e", "#ffdf6b", "#58b4b0", "#fffaf0", "#4a7fd0"][i], 1, 1, 6, 3); R(g, "#bfe8f0", 2, 1, 3, 1); }), 0, IN.bb.dk - 5); loop(c, `translateX(${px(r ? -11 : W + 9)})`, `translateX(${px(r ? W + 9 : -11)})`, sec, (i * 61 % (W + 20)) / v); }
  /* 갈매기 · 꽃잎의 자리는 game.js가 그대로 이어받는다 */
  const gulls = [0, 1, 2, 3].map(i => ({ x: Math.random() * W, y: 30 + i * 26, v: 12 + i * 4, p: Math.random() * 6 })), petals = Array.from({ length: 12 }, () => ({ x: Math.random() * W, y: Math.random() * HH, v: 9 + Math.random() * 10, p: Math.random() * 6 }));
  const gl = layer(.9); gulls.forEach((b, i) => { const o = document.createElement("div"); o.style.cssText = `position:absolute;left:${px(b.x | 0)};top:${px(b.y + Math.sin(b.p) * 4 | 0)};width:${px(13)};height:${px(7)};overflow:hidden`; gl.appendChild(o); drift(o, b.v);
    const c = put(o, A.cv(26, 7, g => { g.drawImage(A.gull[0], 0, 0); g.drawImage(A.gull[1], 13, 0); }), 0, 0); if (!CALM) anim(c, [{ transform: "none", easing: "step-end" }, { transform: `translateX(${px(-13)})`, offset: .5, easing: "step-end" }, { transform: "none" }], { duration: 667, delay: -333 * (i % 2), iterations: Infinity }); });
  const land = layer(1);
  put(land, A.cv(W, HH, g => {
    g.drawImage(IN.front, 0, 0); [W * .1, W * .88].forEach(x => { g.drawImage(A.lamp, x | 0, PY - 36); if (t.lamp) { g.globalAlpha = .2; disc(g, "#ffe9a0", (x | 0) + 7, PY - 30, 17, 17); disc(g, "#ffe9a0", (x | 0) + 7, PY - 30, 10, 10); g.globalAlpha = .1; disc(g, "#ffe9a0", (x | 0) + 7, PY + 16, 26, 9); g.globalAlpha = 1; } });
    g.drawImage(A.bench, W * .56 | 0, PY - 2); g.drawImage(A.cat[2], (W * .56 | 0) + 7, PY - 11);
    if (tk !== "night") [0, 1, 2].forEach(i => { const x = W * .28 + i * 13 | 0, y = PY + 17 + i * 5; R(g, "rgba(40,22,10,.25)", x + 1, y + 7, 7, 2); g.save(); if (i % 2) { g.translate(x + 10, 0); g.scale(-1, 1); g.drawImage(A.pigeon[0], 0, y); } else g.drawImage(A.pigeon[0], x, y); g.restore(); });
  }), 0, 0);
  const fl = put(land, A.cv(W, HH, () => {}), 0, 0).getContext("2d"), a = PY + 22, b = PY + 44, ids = ["butter", "haeri", "naru"], im = {};
  Promise.all(ids.map(n => new Promise(ok => { const m = im[n] = new Image(); m.onload = m.onerror = ok; m.src = SPR[n]; }))).then(() => ids.map((n, i) => [n, Math.round(W * [.5, .16, .84][i]), Math.round(a + (b - a) * [.75, .3, .5][i])]).sort((p, q) => p[2] - q[2]).forEach(([n, x, y]) => {
    const [len, al] = t.sh, q = -IN.skew(x) * len; fl.save(); fl.globalAlpha = al; fl.transform(1, 0, q, -len, x - 20 - 38 * q, y + 38 * len); fl.drawImage(A.grade(im[n], "#000000"), 0, 0, 40, 38, 0, 0, 40, 38); fl.restore();
    fl.fillStyle = "rgba(40,22,10,.2)"; fl.fillRect(x - 11, y - 1, 22, 3); fl.fillRect(x - 9, y - 2, 18, 5); fl.drawImage(A.grade(im[n], t.tint), 0, 0, 40, 40, x - 20, y - 38, 40, 40); })).catch(() => {});
  const top = layer(0); if (tk !== "night" && !CALM) petals.forEach(p => { const sec = (HH + 4) / p.v; loop(put(top, A.cv(2, 2, g => { R(g, "#e2475a", 0, 0, 2, 1); R(g, "#ff9aa6", 1, 1, 1, 1); }), p.x, 0), `translateY(${px(-4)})`, `translateY(${px(HH)})`, sec, (p.y + 4) / p.v); });
  /* 간판 */
  const mw = Math.min(178, W - 14, Math.round(HH * .41)), z = Object.keys(LG[lang]).map(Number).sort((p, q) => q - p).find(v => v <= mw);
  if (z && !still) { const m = new Image(); m.onload = () => { const lw = m.width, lh = m.height, Y = Math.max(22, HH * .058), ch = Math.ceil(Y) + 12, c = put(top, A.cv(lw, lh + ch, g => { [22, lw - 24].forEach(v => { R(g, "#4a2612", v, 0, 2, ch + 8); R(g, "#c98248", v, 0, 1, ch + 8); }); g.drawImage(m, 0, ch); }), (W - lw) / 2 | 0, -ch);
    const at = s => { const p = Math.min(1, Math.max(0, (s - T0) * 1.5)), e = 1 - Math.pow(1 - p, 3); return s < T0 ? -lh - 20 : -lh + (lh + Y) * e + (p < 1 ? Math.sin(p * 9) * 4 * (1 - p) : 0) + (p >= 1 ? Math.round(Math.sin(s * 1.5)) : 0) | 0; };
    if (CALM) c.style.top = px((Y | 0) - ch); else { const F = []; for (let i = 0; i <= 450; i++) F.push({ transform: `translateY(${px(at(i / 30))})`, easing: "step-end" }); const n = anim(c, F, { duration: 15000 }); if (on) { n.currentTime = main.currentTime; n.play(); } } }; m.src = LG[lang][z]; }
  host.appendChild(el);
  const main = anim(top, [{ opacity: 1 }, { opacity: 1 }], { duration: 600000 }, 1); let on = 0;
  const go = () => { if (!on) { on = 1; all.forEach(n => n.play()); } requestAnimationFrame(() => requestAnimationFrame(() => { try { window.AdeApp && AdeApp.shown && AdeApp.shown(); } catch (e) {} })); };
  window.ADG_IN0 = { IN, W, HH, tk }; window.ADG_PRE_S = { go, still, gulls, petals, now: () => CALM || !on ? 0 : (main.currentTime || 0) / 1000 };
  /* 앱에서는 시작 그림이 걷힌 다음(MainActivity uncover) go가 불리고, 그때 나머지를 읽기 시작한다 */
  if (!still) go();
  return el;
};
