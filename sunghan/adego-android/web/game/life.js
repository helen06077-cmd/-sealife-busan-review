/* 살아 있는 느낌(2026-12-17): 캐릭터마다 다른 행동 · 혼잣말 · 둘이 나누는 잡담 · 물건을 누르면 나오는 반응.
   game.js가 ADG_LIFE(도구)로 부른다. 대사는 voice.js. 새 단추나 메뉴는 없다.
   좌표: 방에서는 방 좌표, 인트로에서는 화면 좌표(도트) */
window.ADG_LIFE = x => {
"use strict";
const { A, vo, talk, sfx, emote, route, free, ls, CALM, layer } = x, { R, OL, disc, map, box } = A;
const pick = a => a[Math.random() * a.length | 0], rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ================= 행동: 캐릭터마다 잘하는 것이 다르다 ================= */
const OWN = { butter: ["eat", "nap", "bounce", "dance", "stretch"], haeri: ["photo", "flap", "look", "dance", "spin"], naru: ["map", "bubble", "sing", "stretch", "look"] };
const DUR = { eat: 3.2, nap: 5, bounce: 1.8, dance: 4, stretch: 1.8, photo: 2.4, flap: 1.98, look: 3, spin: 1.2, map: 3.6, bubble: 3, sing: 3, wave: 1.4, pet: 2.4 };
function act(c, k, sec) { c.act = { k, t: 0, d: sec || DUR[k] || 2, s: 0 }; c.go = false; }
const idle = c => { act(c, pick(window.ADG_THEME ? ADG_THEME.acts(OWN[c.who]) : OWN[c.who]));   /* v111: 명절 · 현충일 · 비 오는 날에 따라 */ if (c.act.k === "photo") sfx("snap"); return c.act.d; };
/* 그림 한 칸 · 높이(dy) · 윗몸 옮기기(k)를 정한다. 늘이기 · 돌리기는 도트가 깨져서 쓰지 않는다 */
const hop = (t, p, h) => { const q = t % p / p; return q < .18 ? [0, -2] : q < .72 ? [-Math.sin((q - .18) / .54 * Math.PI) * h, 1] : q < .88 ? [0, -2] : [0, 0]; };   // 움츠렸다 뛰고 폭신하게 내려앉는다
function pose(c) {
  const { k, t, d } = c.act, o = { n: 0, dy: 0, k: 0, flip: c.flip }, bl = t % 2.2 > 2.06 ? 4 : 0, br = (t * 1.6 | 0) % 2 ? -1 : 0;
  if (k === "eat") { o.n = t > d - .6 ? 9 : (t * 5 | 0) % 2 ? 5 : 0; o.k = t > d - .6 ? 0 : (t * 2.5 | 0) % 2 ? -1 : 0; }
  else if (k === "nap") { o.n = 4; o.k = (t * .7 | 0) % 2 ? -2 : -1; }
  else if (k === "bounce") { [o.dy, o.k] = hop(t, .6, 6); o.n = o.dy ? 9 : 0; }
  else if (k === "dance") { const b = t * 3 | 0; o.n = t > d - .7 ? 9 : [0, 1, 0, 3][b % 4]; o.k = t > d - .7 ? 0 : b % 2 ? 1 : -1; if ((b / 4 | 0) % 2) o.flip = !c.flip; }
  else if (k === "stretch") { const p = t / d; o.k = p < .15 ? -1 : p < .3 ? 1 : p < .72 ? 2 : p < .82 ? 1 : 0; o.n = p > .15 && p < .82 ? 4 : p >= .82 ? 9 : 0; }
  else if (k === "photo") { o.n = t < 1.5 ? bl : 9; o.k = t > .9 && t < 1.5 ? -1 : 0; }
  else if (k === "flap") { [o.dy, o.k] = hop(t, .66, 7); o.n = o.dy ? 1 : 0; }
  else if (k === "look") { const s = t / d; o.n = c.back ? 6 : bl; o.k = br; if (s > .35 && s < .75) o.flip = !c.flip; }
  else if (k === "spin") { const s = t / .2 | 0; o.n = [0, 6, 6, 0][s] || (s > 3 ? 9 : 0); if (s === 2 || s === 3) o.flip = !c.flip; }
  else if (k === "map") { o.n = t > d - .5 ? 9 : bl; o.k = br; }
  else if (k === "sing") { o.n = (t * 4 | 0) % 2 ? 5 : 0; o.k = (t * 2 | 0) % 2 ? -1 : 0; }
  else if (k === "bubble") { o.n = t % 1 < .5 ? 5 : 0; o.k = t % 1 < .5 ? -1 : 0; }
  else if (k === "wave") { o.n = 9; if (t < .9) [o.dy, o.k] = hop(t, .45, 3); }
  else if (k === "pet") { o.n = 9; o.k = (t * 2 | 0) % 2 ? -2 : -1; }
  return o;
}
/* 손에 든 것. (X, Y) = 그림 왼쪽 위 */
const BREAD = ["..aaaaaa..", ".acccccca.", "acbbbbbbca", "acbbbbbbca", "acbbbbbbca", ".aaaaaaaa."], BP = { a: "#7a4a1c", c: "#d98a3c", b: "#ffe9b8" };
function held(c, G, X, Y) {
  const { k, t, d } = c.act, f = c.flip ? 1 : -1;
  if (k === "eat") { const left = Math.ceil((1 - t / (d - .6)) * 3), bx = X + 15 + f, by = Y + 20; if (left < 1 || t > d - .6) return; G.save(); G.beginPath(); G.rect(bx, by, 10 * left / 3, 6); G.clip(); map(G, bx, by, BREAD, BP); G.restore(); }
  else if (k === "map") { const bx = X + 9, by = Y + 22; box(G, bx, by, 23, 14, "#fff3d0", "#fffbe8", "#e4d3a2"); R(G, "#8ed3e6", bx + 2, by + 8, 19, 4); R(G, "#9fd07a", bx + 3, by + 3, 12, 5); R(G, "#e4d3a2", bx + 8, by + 1, 1, 12); R(G, "#e4d3a2", bx + 15, by + 1, 1, 12); const p = t / d * 14 | 0; for (let i = 0; i < p; i += 2) R(G, "#e2503e", bx + 4 + i, by + 6 + (i % 4 ? 1 : 0), 1, 1); R(G, "#e2503e", bx + 3 + p, by + 5, 2, 2); }
  else if (k === "photo") { const p = (t - 1.25) / .22; if (p > 0 && p < 1) { G.globalAlpha = .85 * (1 - p); const px = X + 20 - f * 3, py = Y + 28; disc(G, "#ffffff", px, py, 5, 5); R(G, "#ffffff", px - 10, py, 21, 1); R(G, "#ffffff", px, py - 10, 1, 21); G.globalAlpha = 1; } }
}
/* 행동 중에 나오는 알갱이(빵가루 · 음표 · 물방울 · 깃털 · 쿨쿨) */
function actTick(c, dt) {
  const a = c.act; if (!a) return; if (c.go || (c.path && c.path.length)) { c.act = null; return; }
  a.t += dt; a.s -= dt; if (a.t >= a.d) { c.act = null; return; } if (a.s > 0) return; const f = c.flip ? 1 : -1;
  if (a.k === "eat") { a.s = .28; put(c.x + f, c.y - 14, rnd(-8, 8), -8, 60, .5, "#d98a3c"); }
  else if (a.k === "nap") { a.s = 1.1; fx.push({ x: c.x + 10, y: c.y - 32, vx: 5, vy: -9, ay: 0, t: 1.5, d: 1.5, m: ["aaa", ".a.", "aaa"], p: { a: "#fffaf0" } }); }
  else if (a.k === "dance" || a.k === "sing") { a.s = .55; note(c.x + rnd(-14, 14), c.y - 34); }
  else if (a.k === "bubble") { a.s = .3; fx.push({ x: c.x + f * 12, y: c.y - 20, vx: rnd(-5, 5), vy: -14, ay: -4, t: 1.8, d: 1.8, r: pick([1, 2, 2, 3]) }); }
  else if (a.k === "flap") { a.s = .66; put(c.x + rnd(-12, 12), c.y - 16, rnd(-6, 6), 2, 12, 1, "#ffffff", 2); }
  else if (a.k === "pet") { a.s = .6; heart(c.x + f * 12, c.y - 18); }
  else a.s = 9;
}

/* ================= 알갱이 ================= */
let fx = []; const NOTE = ["..aa", "..a.", "..a.", "aaa.", "aaa."], HEART = [".a.a.", "aaaaa", "aaaaa", ".aaa.", "..a.."], STAR = ["..a..", ".aaa.", "aaaaa", ".aaa.", "..a.."];
const put = (X, Y, vx, vy, ay, t, c, w) => { if (fx.length < 160) fx.push({ x: X, y: Y, vx, vy, ay, t, d: t, c, w: w || 1 }); };
const burst = (X, Y, cs, n, v, w) => { for (let i = 0; i < n; i++) { const a = rnd(-2.9, -.25); put(X, Y, Math.cos(a) * v * rnd(.5, 1), Math.sin(a) * v * rnd(.6, 1.1), v * 2.4, rnd(.5, .9), pick(cs), w || 2); } };
const note = (X, Y) => fx.push({ x: X, y: Y, vx: rnd(-4, 4), vy: -13, ay: 0, t: 1.1, d: 1.1, m: NOTE, p: { a: pick(["#e2475a", "#2f8f88", "#f5952e"]) } });
const heart = (X, Y) => fx.push({ x: X, y: Y, vx: rnd(-4, 4), vy: -14, ay: 0, t: 1, d: 1, m: HEART, p: { a: "#e2475a" } });
const spark = (X, Y, n) => { for (let i = 0; i < (n || 5); i++) fx.push({ x: X + rnd(-14, 14), y: Y + rnd(-12, 12), vx: 0, vy: -3, ay: 0, t: rnd(.4, 1), d: 1, m: STAR, p: { a: "#fff3b0" } }); };
function drawFx(g, ox, oy, dt) {
  fx = fx.filter(p => (p.t -= dt) > 0); fx.forEach(p => { p.vy += p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; const X = p.x - ox | 0, Y = p.y - oy | 0; g.globalAlpha = Math.min(1, p.t / p.d * 2);
    if (p.m) map(g, X - 2, Y - 2, p.m, p.p); else if (p.r) { disc(g, "#2f78a0", X, Y, p.r, p.r); disc(g, "#d8f6fb", X, Y, p.r - 1, p.r - 1); R(g, "#ffffff", X - 1, Y - 1, 1, 1); } else R(g, p.c, X, Y, p.w, p.w); }); g.globalAlpha = 1; }

/* ================= 말풍선(누르지 않아도 저절로 사라진다) ================= */
let bubs = [];
function bub(c, s, sec) { if (!s) return; const dg = document.getElementById("g-dlg"); if (dg && !dg.hidden) return;   /* 대화 창 위로 말풍선이 겹치지 않게 */ bubs.filter(b => b.c === c).forEach(drop); while (bubs.length > 1) drop(bubs[0]); const el = document.createElement("div"); el.className = "g-hint g-bub"; el.textContent = s; layer.appendChild(el); c.bub = 1; bubs.push({ c, el, t: sec || 2 + Math.min(3, [...s].length * .07) }); }
function drop(b) { b.el.remove(); b.c.bub = 0; bubs = bubs.filter(q => q !== b); }
const hush = () => bubs.slice().forEach(drop);
function drawBub(dt, cx, cy) {
  const S = x.S(), W = x.W(); const rt = document.getElementById("g"), rb = rt && rt.getBoundingClientRect(), hd = document.getElementById("g-hud"), ic = document.querySelector("#g .g-icons"), hb = hd && rb ? hd.getBoundingClientRect().bottom - rb.top : 0, ib = ic && ic.offsetParent && rb ? ic.getBoundingClientRect() : null;
  /* v111: 말풍선이 위 상태판 밑으로 들어가거나 오른쪽 음악 · 가방 단추에 가려 잘렸다 → 그 아래 · 그 왼쪽까지만 */
  bubs.slice().forEach(b => { b.t -= dt; if (b.t < 0) return drop(b); const w = b.el.offsetWidth, h = b.el.offsetHeight, Y = Math.max(4, hb + 4, (b.c.y - cy - 45 - (b.c.lift || 0)) * S - h), rR = ib && Y < ib.bottom - rb.top && Y + h > ib.top - rb.top ? ib.left - rb.left - 6 : W * S - 6, X = clamp((b.c.x - cx) * S - w / 2, 6, Math.max(6, rR - w)); b.el.style.transform = `translate(${X | 0}px,${Y | 0}px)`; b.el.style.setProperty("--ax", clamp((b.c.x - cx) * S - X, 14, w - 14) + "px"); }); }

/* ================= 잠깐 켜지는 효과 ================= */
const sp = {}, on = k => sp[k] > 0, tickSp = dt => { for (const k in sp) if (sp[k] > 0) sp[k] -= dt; };

/* ================= 방: 친구들의 하루 ================= */
const TRIPS = [
  { at: [86, 172], f: 0, k: "eat", o: "hot", v: "idle_eat", not: "naru" }, { at: [142, 318], f: 1, k: "dance", o: "snd", v: "idle_dance", music: 1 }, { at: [150, 346], f: 1, k: "look", o: "lang", v: "idle_globe" },
  { at: [86, 312], f: 1, k: "nap", v: "idle_nap", sit: [44, 316, 11] }, { at: [23, 261], back: 1, k: "look", o: "me" }, { at: [104, 100], back: 1, k: "look", o: "map", v: "idle_map" }, { cat: 1, k: "pet" }, { ball: 1 }];
const SAY = { eat: "idle_eat", nap: "idle_nap", dance: "idle_dance", sing: "idle_dance", photo: "idle_photo", map: "idle_map" };
let chat = null, quiet = 5, ball = null, crab = null, crabT = 14, fly = null, idleT = 0;
const others = n => [x.P(), ...Object.values(x.NPC())].filter(c => c && c !== n);
const chatty = () => quiet <= 0 && !bubs.length && !chat, spoke = () => { quiet = rnd(7, 13); };
/* 말을 걸거나 방을 나가면 하던 일을 바로 멈춘다 */
function stop(n) { n.act = null; n.then = null; n.path = null; n.go = false; if (n.lift) { n.lift = 0; n.x = 86; n.y = 312; } n.rest = 3; if (chat) chat = null; }
function home(n, then) { const p = route(n.x, n.y, n.home[0] + rnd(-6, 8), n.home[1] + rnd(-2, 6)); n.away = 0; if (p) { n.path = p; n.spd = 34; n.then = then || null; } }
function trip(n) {
  const C = x.CAT(), t = pick(TRIPS.filter(t => t.not !== n.who && !(t.music && !x.music()) && !(t.cat && n.who === "naru"))), at = t.cat ? [C.x + (C.x > 104 ? -20 : 20), C.y + 2] : t.ball ? [ball.x, ball.y + 2] : t.at;
  if (others(n).some(o => Math.hypot(o.x - at[0], o.y - at[1]) < 26)) return; const p = route(n.x, n.y, at[0], at[1]); if (!p) return;
  n.path = p; n.spd = 40; n.away = 1; if (t.cat) { C.path = null; C.rest = 9; }
  n.then = () => { n.back = !!t.back; if (t.ball) { n.rest = 1.5; act(n, "wave"); return; } n.flip = t.cat ? C.x > n.x : !!t.f; n.rest = 1; if (t.o) hit(t.o);
    const go = () => { act(n, t.k); if (t.v && chatty()) { bub(n, vo(n.who, t.v)); spoke(); } };
    if (t.sit) { n.path = [[t.sit[0], t.sit[1]]]; n.then = () => { n.lift = t.sit[2]; n.flip = true; go(); n.act.d = 9; }; } else go(); };
}
function npc(n, k, dt) {
  if (x.busy()) return; const P = x.P();
  if (chat) { if (chat.a === n) chatTick(dt); if (chat && (chat.a === n || chat.b === n)) return; }
  if (n.act || n.path) return; if (n.lift) { n.lift = 0; n.path = [[86, 312]]; n.rest = .3; return; }
  if (far(P, n) < 34 && !n.away) n.flip = P.x > n.x;
  n.rest -= dt; if (n.rest > 0) return; n.back = false; n.rest = rnd(3, 6.5);
  if (n.away) return home(n);
  const r = Math.random(), first = k === "route" && !ls("adgMet");   /* 처음 온 손님이 길잡이를 쉽게 찾도록 그때는 제자리에서 손짓한다 */
  if (first) { act(n, "wave"); emote(n, "!", 2); return; }
  if (far(P, n) < 40 && r < .5) { act(n, "wave"); return; }
  if (r < .42) trip(n);
  else if (r < .56 && k === "route" && chatty()) chatStart(n, x.NPC().log);
  else if (window.ADG_THEME && chatty() && Math.random() < .3 && ADG_THEME.line(n.who)) { act(n, "wave"); bub(n, ADG_THEME.line(n.who)); spoke(); }   /* v111: 그날 분위기 한마디 */
  else { idle(n); const v = SAY[n.act.k]; if (v && chatty() && Math.random() < .5) { bub(n, vo(n.who, v)); spoke(); } }
}
function chatStart(a, b) {
  if (b.lift) return; const L = pick(talk(a.who, b.who)); if (!L) return; const p = route(a.x, a.y, b.x + (b.x > 110 ? -25 : 25), b.y + 2); if (!p) return; a.act = b.act = b.path = b.then = null; b.go = false;
  chat = { a, b, L, i: -1, t: 12 }; a.path = p; a.spd = 40; a.away = 1; a.then = () => { if (!chat) return; a.flip = b.x > a.x; b.flip = a.x > b.x; a.back = b.back = false; chat.t = .2; }; }
function chatTick(dt) {
  const c = chat; if (!c.a.path && (c.t -= dt) < 0) { c.a.talk = c.b.talk = false; if (++c.i >= c.L.length) { chat = null; spoke(); c.a.happy = c.b.happy = 1; c.a.rest = 1.6; return; } const l = c.L[c.i], w = l.who === c.a.who ? c.a : c.b; w.talk = true; bub(w, l.s, 2.5); c.t = 2.6; } }

/* ---------- 눌렀을 때 ---------- */
const obj = id => x.OBJ().find(o => o.id === id || o.d === id);
const hit = id => { const o = obj(id); if (o) o.hit = .7; };
const ZONES = [{ d: "win", x: 12, y: 12, w: 46, h: 46, i: 0, spot: [90, 100] }, { d: "win", x: 150, y: 12, w: 46, h: 46, i: 1, spot: [126, 110] }, { d: "lights", x: 0, y: -30, w: 208, h: 40, spot: null }, { d: "cushion", x: 87, y: 144, w: 34, h: 16, spot: [104, 166] }, { d: "slip", x: 62, y: 350, w: 18, h: 16, spot: [92, 350] }];
const POSE = { crate: "eat", umb: "look", plant: "look", bags: "look", tube: "wave", cushion: "wave", slip: "dance", lights: "wave" };
const react = {
  map: o => { sfx("pop"); [[22, 10], [46, 17], [57, 11], [30, 26], [33, 41]].forEach(([a, b], i) => fx.push({ x: o.x + a, y: o.y + b - 4, vx: 0, vy: -26, ay: 90, t: .55 + i * .08, d: .6, m: STAR, p: { a: "#ffdf6b" } })); },
  hot: o => { sfx("pop"); for (let i = 0; i < 12; i++) fx.push({ x: o.x + rnd(8, 30), y: o.y + 34, vx: rnd(-4, 4), vy: rnd(-26, -12), ay: 0, t: rnd(.6, 1.3), d: 1.3, c: "#ffffff", w: 3 }); },
  log: o => { sfx("snap"); for (let i = 0; i < 4; i++) fx.push({ x: o.x + 8 + i * 15, y: o.y + 14, vx: rnd(-12, 12), vy: -20, ay: 46, t: 1.1, d: 1.1, m: ["aaaaa", "abcba", "addda", "aaaaa"], p: { a: "#fffaf0", b: "#8ed3e6", c: "#ffdf6b", d: "#9fd07a" } }); },
  route: o => { sfx("pop"); spark(o.x + 28, o.y + 14, 6); }, me: o => { sfx("ding"); spark(o.x + 15, o.y + 22, 6); }, ride: () => { sfx("honk"); sp.bus = 4; }, rest: o => { sfx("boing"); burst(o.x + 33, o.y + 22, ["#fff6e4", "#ffd0bf"], 10, 34); },
  snd: o => { sfx("pop"); for (let i = 0; i < 5; i++) note(o.x + rnd(4, 42), o.y + rnd(-2, 8)); }, lang: () => { sfx("ding"); sp.globe = 2.4; }, exit: () => sfx("knock"),
  crate: o => { sfx("pop"); for (let i = 0; i < 3; i++) fx.push({ x: o.x + 9, y: o.y + 2, vx: rnd(-26, 10), vy: rnd(-70, -48), ay: 170, t: .9, d: .9, m: [".gg..", ".ooo.", "ohooo", "ooooo", ".ooo."], p: { o: "#ff9d3c", h: "#ffe0a8", g: "#458b48" } }); },
  umb: () => { sfx("pop"); sp.umb = 3; }, plant: o => { sfx("swish"); for (let i = 0; i < 8; i++) fx.push({ x: o.x + rnd(4, 30), y: o.y + rnd(2, 16), vx: rnd(-10, 14), vy: rnd(4, 12), ay: 10, t: 1.6, d: 1.6, m: ["aa.", ".aa"], p: { a: pick(["#63b04f", "#8fd06a", "#458b48"]) } }); fly = { x: o.x + 17, y: o.y + 4, t: 0 }; },
  bags: o => { sfx("pop"); const m = pick([[["..aaa..", ".abcba.", "abcbcba", "abcbcba", ".aaaaa."], { a: "#7a4a1c", b: "#ffd9a0", c: "#f58a73" }], [BREAD, BP], [["aaaaaaa", "abbbbca", "abbbbba", "aggggga", "aaaaaaa"], { a: "#fffaf0", b: "#8ed3e6", c: "#ffdf6b", g: "#9fd07a" }], [HEART, { a: "#e2475a" }]]); fx.push({ x: o.x + 16, y: o.y, vx: 0, vy: -62, ay: 95, t: 1.5, d: 1.5, m: m[0], p: m[1] }); burst(o.x + 18, o.y + 4, ["#ffdf6b", "#fffaf0"], 6, 30, 1); },
  tube: o => { sfx("boing"); o.hop = .8; }, win: z => { sfx("gull"); sp["win" + z.i] = 6; }, lights: () => { sfx("ding"); sp.lights = 12; for (let i = 0; i < 10; i++) spark(10 + i * 20, 14, 1); },
  slip: z => { sfx("squeak"); burst(z.x + 9, z.y + 8, ["#8fdad2", "#f4e7c4"], 7, 26, 1); },
  cushion: () => { sfx("meow"); const C = x.CAT(); C.path = route(C.x, C.y, 104, 153); C.rest = 8; }
};
/* 꾸밈 물건: 바로 반응하고, 내가 다가가서 한마디 한다 */
function touch(o) {
  const P = x.P(), k = o.d || o.id; if (o.im) o.hit = .7; react[k] && react[k](o); hush();
  const end = () => { if (x.busy()) return; P.flip = o.x + o.w / 2 > P.x; P.back = k === "win"; if (POSE[k]) act(P, POSE[k], k === "crate" ? 2.6 : 1.6); bub(P, vo(P.who, k)); spoke(); };
  if (o.spot && Math.hypot(P.x - o.spot[0], P.y - o.spot[1]) > 14) x.goTo(o.spot[0], o.spot[1], end); else { P.path = null; P.then = null; P.go = false; end(); } }
function self(c) { hush(); sfx("pop"); c.path = null; c.then = null; const s = vo(c.who, "self"), i = window.ADG_VOICE.V.self[c.who[0]].findIndex(a => a.includes(s)); act(c, { butter: ["stretch", "eat", "bounce"], haeri: ["flap", "photo", "flap"], naru: ["wave", "map", "bubble"] }[c.who][i] || "wave"); bub(c, s); spoke(); }
/* 먼저 볼 것: 나 · 공 · 꽃게. 처리했으면 true */
function roomTap(X, Y) {
  const P = x.P(); if (Math.abs(X - P.x) < 13 && Y < P.y + 3 && Y > P.y - 34) { self(P); return true; }
  if (ball && Math.hypot(X - ball.x, Y - ball.y + 6) < 11) { kick(rnd(-1, 1), rnd(-1, 1), 120); hush(); bub(P, vo(P.who, "ball")); spoke(); return true; }
  if (crab && Math.hypot(X - crab.x, Y - crab.y + 4) < 13) { sfx("squeak"); crab.path = null; crab.out = 1; crab.run = 1; hush(); emote(P, "!", 1.4); P.jump = .45; bub(P, vo(P.who, "crab")); spoke(); return true; }
  return false; }
const zone = (X, Y) => ZONES.find(z => X >= z.x && X < z.x + z.w && Y >= z.y && Y < z.y + z.h);

/* ---------- 공 · 꽃게 · 나비 ---------- */
const BALL = [0, 1].map(v => A.cv(13, 13, g => { disc(g, OL, 6, 6, 6, 6); disc(g, "#fffaf0", 6, 6, 5, 5); for (let Y = -5; Y <= 5; Y++) for (let X = -5; X <= 5; X++) if (X * X + Y * Y < 28) { const a = ((Math.atan2(Y, X) + 6.283 + v * .52) / 1.047 | 0) % 6; if (a % 2 === 0) R(g, ["#e2503e", "#58b4b0", "#ffdf6b"][a / 2], 6 + X, 6 + Y, 1, 1); } R(g, "#ffffff", 4, 3, 2, 1); }));
const CRAB = [["aa.........aa", "ara.......ara", ".aa.a.a.aaaa.", "..aaeaeaaa...", "..arrrrrrra..", ".aarrwwrrraa.", "a.aaaaaaaaa.a", ".a.a.....a.a."], [".aa.......aa.", "ara.......ara", ".aa.a.a.aaaa.", "..aaeaeaaa...", "..arrrrrrra..", "a.arrwwrrra.a", ".aaaaaaaaaaa.", "a...a...a...a"]].map(m => A.cv(13, 8, g => map(g, 0, 0, m, { a: "#7a1f14", r: "#f0664a", w: "#ffc2a8", e: "#1c1c24" })));
function kick(dx, dy, v) { const l = Math.hypot(dx, dy) || 1; ball.vx = dx / l * v; ball.vy = dy / l * v; ball.vz = v * .5; sfx("boing"); }
function enter() { ball = { x: 96, y: 198, z: 0, vx: 0, vy: 0, vz: 0, r: 0 }; crab = null; crabT = rnd(12, 24); fly = null; chat = null; fx = []; quiet = 4; idleT = 0; hush(); }
const okBall = (X, Y) => X > 13 && X < 195 && Y > 100 && Y < 372 && !(X < 84 && Y < 180) && free(X, Y);
function roomTick(dt) {
  tickSp(dt); quiet -= dt; const P = x.P(), N = Object.values(x.NPC()), b = ball; [P, ...N].forEach(c => actTick(c, dt));
  x.OBJ().forEach(o => { if (o.hit > 0) o.hit -= dt; if (o.hop > 0) o.hop -= dt; });
  /* 공: 부딪히면 굴러가고 벽에서 튕긴다 */
  [P, ...N].forEach(c => { if (c.go && far(c, b) < 12) kick(b.x - c.x + rnd(-2, 2), b.y - c.y + rnd(-2, 2), c === P ? 90 : 62); });
  if (b.vx || b.vy || b.z) { const nx = b.x + b.vx * dt, ny = b.y + b.vy * dt; if (okBall(nx, b.y)) b.x = nx; else b.vx *= -.7; if (okBall(b.x, ny)) b.y = ny; else b.vy *= -.7; b.r += Math.hypot(b.vx, b.vy) * dt / 7; const q = Math.pow(.32, dt); b.vx *= q; b.vy *= q; b.vz -= 190 * dt; b.z += b.vz * dt; if (b.z < 0) { b.z = 0; b.vz = b.vz < -28 ? -b.vz * .5 : 0; } if (Math.hypot(b.vx, b.vy) < 4) b.vx = b.vy = 0; }
  /* 꽃게: 가끔 문틈으로 들어와 옆걸음으로 돌아다니다 나간다 */
  if (!crab) { crabT -= dt; if (crabT < 0) { crabT = rnd(35, 60); crab = { x: 104, y: 372, t: 0, n: 0, rest: 0 }; } }
  else { const c = crab; c.t += dt; if (c.path && c.path.length) { const [tx, ty] = c.path[0], dx = tx - c.x, dy = ty - c.y, d = Math.hypot(dx, dy), s = (c.run ? 95 : 26) * dt; if (d <= s) { c.x = tx; c.y = ty; c.path.shift(); } else { c.x += dx / d * s; c.y += dy / d * s; } c.mv = 1; } else { c.mv = 0; if (c.out && far(c, { x: 104, y: 372 }) < 8) crab = null; else if (c.out) { c.path = route(c.x, c.y, 104, 372); if (!c.path) crab = null; } else if ((c.rest -= dt) < 0) { c.rest = rnd(1, 3); if (++c.n > 4) c.out = 1; else c.path = route(c.x, c.y, rnd(60, 150), rnd(255, 350)); } } }
  if (fly) { fly.t += dt; fly.x += (Math.sin(fly.t * 2.1) * 20 + 9) * dt; fly.y += (Math.cos(fly.t * 2.9) * 16 - 15) * dt; if (fly.t > 11 || fly.y < 20) fly = null; }
  /* 가만히 두면 나도 심심해서 무언가 한다 */
  if (P.go || P.path || x.busy()) idleT = 0; else if (!P.act && (idleT += dt) > 8) { idleT = -rnd(0, 5); P.back = false; idle(P); }
}
const items = (g, ox, oy) => [...(ball ? [[ball.y, () => { const b = ball, X = b.x - ox | 0, Y = b.y - oy | 0; R(g, "rgba(40,22,10,.28)", X - 5, Y - 1, 10, 2); g.drawImage(BALL[b.r % 2 | 0], X - 6, Y - 12 - b.z | 0); }]] : []), ...(crab ? [[crab.y, () => { const X = crab.x - ox | 0, Y = crab.y - oy | 0; R(g, "rgba(40,22,10,.25)", X - 5, Y - 1, 10, 2); g.drawImage(CRAB[crab.mv ? (crab.t * 9 | 0) % 2 : (crab.t * 1.5 | 0) % 2], X - 6, Y - 8); }]] : [])];
/* 물건 그리기: 눌리면 두 번 폴짝한다(늘이면 도트가 깨진다) */
function drawObj(g, o, ox, oy) {
  const X = o.x - ox, Y = o.y - oy - (o.hop > 0 ? Math.abs(Math.sin(o.hop / .8 * Math.PI * 2)) * 14 * o.hop : 0) | 0; if (!(o.hit > 0)) { g.drawImage(o.im, X, Y); return; }
  const p = o.hit / .7, q = p > .78 ? 2 : p > .56 ? 0 : p > .36 ? 1 : 0; g.drawImage(o.im, X, o.id === "map" ? Y + (q ? 1 : 0) : Y - q); }
const GULL = ["....aaaa....", "...awwwwa...", "...awewweo..", "...awwwwoo..", "..aawwwwa...", ".agggwwwa...", "agggggwwa...", ".aaaaaaa....", "...o..o....."], GP = { a: "#4a4a5c", w: "#ffffff", e: "#1c1c24", o: "#f5a83c", g: "#b9c3cf" };
function floorFx() {}   // 카펫 나침반이 도는 반응은 정신없다고 해서 뺐다(2026-12-17, 다시 넣지 말 것)
function roomFx(g, ox, oy, dt, T) {
  [0, 1].forEach(i => { if (!on("win" + i)) return; const t = sp["win" + i], X = (i ? 150 : 12) + 17 - ox, Y = 12 + 31 - oy + (t > 5.6 ? (t - 5.6) * 40 : t < .4 ? (.4 - t) * 40 : 0) - ((T * 3 | 0) % 4 === 0 ? 1 : 0) | 0; g.save(); g.beginPath(); g.rect((i ? 150 : 12) + 5 - ox, 17 - oy, 36, 35); g.clip(); map(g, X, Y, GULL, GP); g.restore(); });
  if (on("umb")) { const p = Math.min(1, (3 - sp.umb) * 6, sp.umb * 5), X = 84 - ox, Y = 88 - oy, r = 19 * p | 0; R(g, OL, X, Y - 4, 1, 14); for (let j = 0; j <= r * .7; j++) { const w = r * Math.sqrt(1 - Math.pow(1 - j / (r * .7 || 1), 2)) | 0; R(g, OL, X - w - 1, Y - (r * .7) + j, w * 2 + 3, 1); for (let i = -w; i <= w; i++) R(g, Math.floor((i + 40) / 8) % 2 ? "#e2503e" : "#fffaf0", X + i, Y - (r * .7) + j, 1, 1); } }
  if (on("globe")) { const o = obj("lang"), X = o.x + 17 - ox, Y = o.y + 12 - oy; g.save(); g.beginPath(); for (let j = -10; j <= 10; j++) { const w = Math.round(11 * Math.sqrt(1 - j * j / 122)); g.rect(X - w, Y + j, w * 2 + 1, 1); } g.clip(); R(g, "#4fb3cf", X - 12, Y - 12, 25, 25); for (let i = 0; i < 4; i++) { const u = ((i * 13 + T * 60 * Math.min(1, sp.globe)) % 52) - 18; disc(g, "#8fd06a", X + u | 0, Y - 4 + (i % 3) * 5, 5, 3 + i % 2); } R(g, "#a9e2ee", X - 6, Y - 8, 5, 2); g.restore(); }
  if (fly) { const X = fly.x - ox | 0, Y = fly.y - oy | 0, w = (T * 10 | 0) % 2; map(g, X, Y, w ? ["aa.aa", "aabaa", ".aba."] : [".a.a.", ".aba.", ".aba."], { a: "#ffdf6b", b: OL }); }
  drawFx(g, ox, oy, dt);
}

/* ================= 인트로 바닷길 ================= */
const SMOKE = ["#ffffff", "#dfe9ef"];
function introAdd(g, I, oy, dt, T) {
  tickSp(dt);
  if (on("bridge")) I.gw.pts.forEach(([X, Y]) => { if (X % 3 === 0) R(g, ["#7df0ff", "#b7a0ff", "#ff9ad0", "#ffe08a"][(X / 3 + (T * 12 | 0)) & 3], X, Y - oy, 2, 2); });
  if (on("village")) for (let i = 0; i < 16; i++) if (Math.sin(T * 5 + i * 2.1) > -.2) R(g, "#ffe98a", (i * 23 + 5) % (I.w * .34) | 0, I.HZ - 8 - (i * 17) % 46 - oy, 2, 2); }
const introFx = (g, oy, dt) => drawFx(g, 0, oy, dt);
function introTap(X, Y) {
  const I = x.IN(), W = I.w, w = x.in(), say = (k, f) => { const c = x.fr().slice().sort((a, b) => Math.hypot(a.x - X, a.y - Y) - Math.hypot(b.x - X, b.y - Y))[Math.random() < .6 ? 0 : Math.random() * 3 | 0]; hush(); c.path = null; c.go = false; c.back = false; c.rest = 5; c.flip = X > c.x; act(c, f || "wave"); bub(c, vo(c.who, k)); return true; };
  const bx = W * .56 | 0; if (X > bx - 1 && X < bx + 35 && Y > I.PY - 14 && Y < I.PY + 12) { sfx("meow"); heart(bx + 12, I.PY - 14); sp.bcat = 3; return say("bcat", "pet"); }
  for (const l of [W * .1, W * .88]) if (X > l - 3 && X < l + 16 && Y > I.PY - 40 && Y < I.PY + 12) { sfx("ding"); sp.lamp = 9; spark(l + 7, I.PY - 30, 4); return say("lamp"); }
  const g = w.gulls.find(b => Math.hypot(b.x + 6 - X, b.y + 3 - Y) < 13); if (g) { sfx("gull"); w.gulls.forEach(b => { b.v += 60; b.y -= 6; setTimeout(() => { b.v -= 60; }, 1300); }); return say("gull", "flap"); }
  const pg = w.pg.find(b => !b.fly && b.t >= 0 && Math.hypot(b.x + 5 - X, b.y + 4 - Y) < 10); if (pg) { sfx("swish"); w.pg.forEach(b => { b.fly = 1; }); return say("gull", "look"); }
  const b = w.boats.find(b => X > b.x - 3 && X < b.x + 31 && Y > b.sy - 6 && Y < b.sy + 24); if (b) { sfx("horn"); for (let i = 0; i < 8; i++) fx.push({ x: b.x + 14, y: b.sy - 1, vx: rnd(-7, 7), vy: rnd(-18, -8), ay: 0, t: rnd(.7, 1.5), d: 1.5, c: pick(SMOKE), w: 3 }); return say("boat"); }
  if (X > W - 27 && X < W - 4 && Y > I.LY - 38 && Y < I.LY + 10) { sfx("horn"); sp.light = 8; return say("light"); }
  for (const f of [W * .7, W * .19]) if (X > f - 2 && X < f + 24 && Y > I.PY - 6 && Y < I.PY + 12) { sfx("swish"); burst(f + 11, I.PY - 2, ["#e2475a", "#ff9aa6", "#ffd75e"], 16, 42); return say("flower", "spin"); }
  if (X < W * .38 && Y > I.HZ - 96 && Y < I.HZ - 2) { sfx("ding"); sp.village = 5; return say("village", "photo"); }
  if (Y > I.HZ - 54 && Y < I.HZ + 4 && X < W - 80) { sfx("ding"); sp.bridge = 6; return say("bridge", "photo"); }
  if (Y > I.HZ + 4 && Y < I.PY - 14) { sfx("splash"); burst(X, Y, ["#ffffff", "#bfeaf5", "#8fd6ec"], 14, 46); w.jump(clamp(X - 11, 4, W - 30)); return say("sea"); }
  return false; }
const introTick = (fr, dt) => fr.forEach(c => actTick(c, dt));
return { act, idle, pose, held, npc, stop, hit, react: id => { const o = obj(id); if (o) { hit(id); react[id] && react[id](o); } }, touch, roomTap, zone, enter, roomTick, items, drawObj, floorFx, roomFx, introTap, introAdd, introFx, introTick, bub, drawBub, hush, on, _: { trip, chatStart, self, get ball() { return ball; }, get crab() { return crab; }, crabNow() { crabT = 0; }, get chat() { return chat; }, TRIPS, sp } };
};
