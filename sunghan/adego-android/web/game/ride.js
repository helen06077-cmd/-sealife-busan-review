/* 환승 안내 화면(transfer-guide.html) 안에서 도는 도트 그림. tools/add_game.py가 그 화면 끝에 붙인다(팀 원본 파일은 그대로)
   - 장면 순서 · 글 · 실제 값(출구 번호, 버스 번호, 방향)은 원래 화면 것을 그대로 쓰고, 그림만 바꾼다
   - 그림 도구와 캐릭터는 바깥 앱의 ADG_ART · ADG_SPR을 빌린다. 빌릴 수 없으면 원래 그림이 그대로 나온다 */
(() => {
"use strict";
let PA = null; try { PA = parent !== window && parent.ADG_ART && parent.ADG_SPR ? parent : null; } catch (e) {} if (!PA || !window.ADG_ENV) return;
const { config, state, miss, val, local, short, cjk, draw } = window.ADG_ENV;
const A = PA.ADG_ART, K = 5, W = 128, stage = document.getElementById("stage"), cvs = document.createElement("canvas"), g = cvs.getContext("2d");
const { box, disc, map, mix, OL } = A, R = A.R;
document.documentElement.classList.add("pix"); document.documentElement.dataset.tk = PA.document.documentElement.dataset.tk || "am";
try { const f = PA.document.getElementById("game-style").textContent.match(/@font-face\{[^}]+\}/g), s = document.createElement("style"); s.textContent = f.join("\n"); document.head.appendChild(s); document.fonts.load('12px "Galmuri11"', "가").then(() => draw(state.phase)); } catch (e) {}
const img = {}; for (const k in PA.ADG_SPR) { img[k] = new Image(); img[k].onload = () => draw(state.phase); img[k].src = PA.ADG_SPR[k]; }
cvs.className = "pix-cv"; stage.appendChild(cvs);
let H = 99, oy = 0, G = 88;
function fit() { const r = stage.getBoundingClientRect(); if (!r.width) return; H = Math.max(96, Math.min(150, Math.round(W * r.height / r.width))); if (cvs.width !== W * K || cvs.height !== H * K) { cvs.width = W * K; cvs.height = H * K; } oy = H - 99; G = 88; }
addEventListener("resize", () => draw(state.phase));

const E = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, seg = (p, a, b) => Math.max(0, Math.min(1, (p - a) / (b - a)));
/* 글자만 화면 해상도로 또렷하게 */
function tx(s, x, y, px, c, al, max) { s = String(s ?? ""); g.font = `700 ${px}px "Galmuri11","Noto Sans KR","Noto Sans SC","Noto Sans JP",sans-serif`; while (max && px > 5 && g.measureText(s).width > max) { px -= .5; g.font = g.font.replace(/[\d.]+px/, px + "px"); } g.fillStyle = c; g.textAlign = al || "left"; g.textBaseline = "middle"; g.fillText(s, x, y + .5, max); }
/* 캐릭터: 발끝 자리 · 걷는 중 · 칸 번호 */
/* 캐릭터: 발끝 자리 · 걷는 중 · 칸 번호(0~3 걷기, 4 눈 감기, 9 신남)
   - 걷는 그림은 실제로 움직인 거리만큼 넘긴다(발이 미끄러지지 않게), 걸을 때 한 칸씩 살짝 들썩
   - 서 있을 때는 가끔 눈을 깜빡이고, 숨 쉬듯 아주 조금 움직인다 */
const WK = {}, now = () => performance.now() / 1000;
function who(k, x, y, o) {
  o = o || {}; const w = WK[k] || (WK[k] = { x, y, d: 0, b: Math.random() * 3 }); const dx = Math.hypot(x - w.x, y - w.y); if (dx < 40) w.d += dx; w.x = x; w.y = y;
  const t = now(); let n, by = 0;
  if (o.n != null) n = o.n; else if (o.go) { n = (w.d / 4.5 | 0) % 4; by = n % 2 ? -1 : 0; } else n = (t + w.b) % 3.4 < .13 ? 4 : 0;
  if (n === 9 && !o.go) by = Math.round(-Math.max(0, Math.sin((t + w.b) * 5)) * 1.5);
  if (!o.free) { x = Math.max(24, Math.min(W - 24, x)); y = Math.min(96, y); } x = Math.round(x); y = Math.round(y); R(g, "rgba(40,22,10,.22)", x - 11 + (by ? 1 : 0), y - 1, by ? 20 : 22, 3); g.save(); if (o.l !== 1) { g.translate(x * 2, 0); g.scale(-1, 1); } if (img[k].width) g.drawImage(img[k], n * 40, 0, 40, 40, x - 20, y - 38 + by, 40, 40); g.restore(); }
const ok = (x, y, u) => { if (u <= 0) return; const r = Math.round(6 * Math.min(1, E(u) * 1.15)); disc(g, OL, x, y, r + 1, r + 1); disc(g, "#6fb54a", x, y, r, r); if (u > .5) map(g, x - 4, y - 3, [".......a", "......aa", "a....aa.", "aa..aa..", ".aaaa...", "..aa...."], { a: "#fffdf6" }); };
const wave = (x, y, p) => { if (p > .3 && p < .95) for (let i = 0; i < 3; i++) if ((p * 9 + 3 - i | 0) % 3 !== 2) { const r = 3 + i * 3; for (let a = -3; a <= 3; a++) R(g, "#3fa79c", x - Math.cos(a * .28) * r, y + Math.sin(a * .28) * r, 1, 1); } };
const card = (x, y) => { box(g, x, y, 9, 6, "#58b4b0", "#8fdad2"); R(g, "#fff6dc", x + 2, y + 3, 5, 1); };
const note = (w, t) => { box(g, 5, 5 - oy + 2, w, 27, "#fff6df", "#ffffff", "#ead6a8"); tx(t, 10, 12 - oy, 6, "#8a5a2c", "left", w - 9); };
const num = (x, y, s, n) => { box(g, x, y, n || 15, 14, "#ffdf6b", "#fff6c2", "#f0b840"); tx(s, x + (n || 15) / 2, y + 7, 9, "#4a2612", "center", (n || 15) - 3); };
const busIc = (x, y) => map(g, x, y, [".aaaaaaa.", "awwwwwwwa", "awwwwwwwa", "aaaaaaaaa", "ayaaaaaya", "aaaaaaaaa", ".aa...aa."], { a: "#fffdf6", w: "#2f6fa8", y: "#ffdf6b" });
const subIc = (x, y) => map(g, x, y, [".aaaaaaa.", "aawwwwwaa", "aawwwwwaa", "aaaaaaaaa", "ayaaaaaya", "aaaaaaaaa", ".a.....a.", "a.......a"], { a: "#fffdf6", w: "#2f6653", y: "#ffdf6b" });
const arrow = (x, y, c) => map(g, x, y, ["...a...", "...aa..", "aaaaaa.", "aaaaaaa", "aaaaaa.", "...aa..", "...a..."], { a: c });

/* ---------- 배경 ---------- */
function outdoor() {
  const t = A.SKY[document.documentElement.dataset.tk] || A.SKY.am, n = t.sky.length, h = 62 + oy; t.sky.forEach((c, i) => R(g, c, 0, i * h / n - oy, W, h / n + 1));
  disc(g, t.cl, 26, 14 - oy, 10, 3); disc(g, t.cl, 33, 12 - oy, 8, 4); disc(g, t.cl, 108, 26 - oy, 9, 3);
  for (let x = 0; x < W; x++) R(g, t.hill2, x, 56 - 6 * Math.sin(x * .05 + 1) - 3 * Math.sin(x * .13), 1, 20);
  [[4, 20, 13], [18, 30, 11], [30, 17, 14], [46, 25, 10], [98, 22, 12], [111, 33, 14]].forEach(([x, b, w], i) => { const c = mix(["#f2c4a8", "#a9d3e6", "#f7e6b0", "#b9dcc0", "#e9c3cf", "#c7dcea"][i], "#26396a", t.k * 1.2); R(g, mix(c, "#3a2b40", .35), x - 1, 69 - b, w + 2, b); R(g, c, x, 70 - b, w, b); for (let y = 73 - b; y < 66; y += 5) for (let k = x + 2; k < x + w - 2; k += 4) R(g, t.lamp ? "#ffe08a" : mix(c, "#3f6f8c", .45), k, y, 2, 3); });
  const d = c => mix(c, "#1b2550", t.k * .8); R(g, d("#6aa84f"), 0, 68, W, 4); R(g, d("#e3cfa4"), 0, 72, W, 27); R(g, d("#c7ae7c"), 0, 72, W, 1); for (let y = 78, k = 0; y < 99; y += 6, k++) { R(g, d("#d0b98a"), 0, y, W, 1); for (let x = (k % 2) * 8; x < W; x += 16) R(g, d("#d0b98a"), x, y, 1, 6); }
}
function station() {
  R(g, "#f3e6cb", 0, -oy, W, 76 + oy); for (let y = -oy + (oy % 9); y < 60; y += 9) R(g, "#e6d4b0", 0, y, W, 1); for (let x = 6; x < W; x += 14) R(g, "#e6d4b0", x, -oy, 1, 60 + oy);
  R(g, "#58b4b0", 0, 58, W, 4); R(g, "#8fdad2", 0, 58, W, 1); R(g, "#c7ae86", 0, 74, W, 2); R(g, "#bfa27a", 0, 76, W, 23); for (let y = 76, k = 0; y < 99; y += 8, k++) for (let x = (k % 2) * 8; x < W; x += 16) R(g, "#cdb28b", x, y, 8, 8); R(g, "#f0c24a", 0, 94, W, 2);
}
function inBus(door) {
  R(g, "#e9dfc6", 0, -oy, W, 99 + oy); R(g, "#cdbf9c", 0, -oy, W, 5 + oy * .6); R(g, "#b5a580", 0, 4 - oy * .4, W, 1); R(g, "#a9855a", 0, 78, W, 21); R(g, "#c09a6a", 0, 78, W, 2); for (let x = 0; x < W; x += 10) R(g, "#99764d", x, 82, 1, 17);
  const t = A.SKY[document.documentElement.dataset.tk] || A.SKY.am; [[6, 34], [46, 34]].forEach(([x, w]) => { box(g, x, 16, w, 29, t.sky[4], null, null); R(g, t.hill2, x + 1, 36, w - 2, 8); R(g, "#fffdf6", x + 3, 18, 2, 8); });
  [[8], [30]].forEach(([x]) => { box(g, x, 50, 15, 18, "#3f8f97", "#7cc8c4", "#2c6a72"); box(g, x - 1, 66, 18, 8, "#4fa8a8", "#8fdad2", "#2c6a72"); R(g, OL, x + 2, 73, 2, 6); R(g, OL, x + 12, 73, 2, 6); });
  R(g, OL, 0, 9, W, 3); R(g, "#f0b840", 0, 10, W, 1); for (let x = 12; x < 84; x += 16) { R(g, OL, x, 11, 1, 6); R(g, "#fffdf6", x - 2, 17, 5, 5); R(g, "#e9dfc6", x - 1, 18, 3, 3); }
  if (door) { box(g, 88, 14, 36, 70, "#6f8f88", "#9fbdb4", "#4d6d67"); R(g, OL, 105, 16, 1, 62); }
}
const pole = x => { R(g, OL, x - 1, 8, 4, 78); R(g, "#f0b840", x, 8, 2, 77); R(g, "#ffe9a0", x, 8, 1, 77); };

/* ---------- 장면 ---------- */
const S = {
  exit(p) {
    station(); const n = config.exitNumber;
    /* 위로 나가는 계단 */ box(g, 82, 38, 42, 40, "#5b4a3a", null, null); for (let i = 0; i < 6; i++) R(g, i % 2 ? "#e0cfa8" : "#f1e3c2", 84 + i * 3, 72 - i * 6, 38 - i * 3, 6); R(g, "#cfe9ef", 102, 39, 21, 6);
    box(g, 66, 8, 59, 23, "#2f5a4d", "#4d8270", "#1f4137"); num(70, 12, n, 16); tx("Exit", 90, 15.5, 7, "#fffdf6"); tx("나가는 곳", 90, 24.5, 6, "#d9ecd0", "left", 33);
    note(56, local("YOUR ROUTE", "내 이동 경로")); num(10, 16 - oy, n); tx(local("Exit", "번 출구"), 28, 23 - oy, 7, "#4a2612", "left", 30);
    if (p > .55 && (p * 12 | 0) % 2) { R(g, "#ffdf6b", 68, 10, 20, 1); R(g, "#ffdf6b", 68, 27, 20, 1); R(g, "#ffdf6b", 68, 10, 1, 18); R(g, "#ffdf6b", 87, 10, 1, 18); }
    const u = E(seg(p, .05, .6)); who("naru", 26 + u * 42, G + 2, { go: u > 0 && u < 1, t: p, n: p > .7 ? 9 : null }); },
  gate(p, enter) {
    station(); const open = p > .42, u = E(seg(p, .02, .25)), v = E(seg(p, .58, .95)), lb = enter ? local("Metro entrance", "지하철 입구") : miss.exit ? local("Exit", "나가는 곳") : local(`Exit ${config.exitNumber}`, `${config.exitNumber}번 출구`);
    box(g, 12, 6 - oy / 2, 104, 18, "#2f5a4d", "#4d8270", "#1f4137"); subIc(18, 11 - oy / 2 | 0); tx(lb, 32, 15 - oy / 2, 8.5, "#fffdf6", "left", 66); arrow(104, 12 - oy / 2 | 0, "#ffdf6b");
    const gate = (x, f) => { box(g, x, 52, 16, 36, "#dfe7e4", "#ffffff", "#a9b8b4"); box(g, x + 2, 55, 12, 8, open ? "#8fd06a" : "#3f6f78"); if (f) { R(g, "#fffdf6", x + 5, 58, 6, 2); } R(g, open ? "#6fb54a" : "#e2503e", x + 6, 68, 4, 4); R(g, "#58b4b0", x + 1, 78, 14, 3); };
    gate(106); const fl = open ? 4 : 18; box(g, 89, 62, Math.max(4, 18 - (open ? 14 : 0)), 12, "#f58a73", "#ffc2ad", "#c9563f"); R(g, OL, 89 + fl, 62, 1, 1);
    gate(70, 1); who("haeri", 28 + u * 30 + v * 48, G + 3 + v * 4, { go: (u > 0 && u < 1) || (v > 0 && v < 1), t: p, n: open && !v ? 9 : null }); if (!v) card(64, 55 - (p > .25 ? 1 : 0)); wave(76, 48, p); ok(78, 42, seg(p, .42, .54)); },
  stop(p) {
    outdoor(); const u = E(seg(p, .05, .78)); R(g, OL, 64, 36, 3, 52); R(g, OL, 118, 36, 3, 52); R(g, "#8fa8a0", 65, 37, 1, 50); R(g, "#8fa8a0", 119, 37, 1, 50); R(g, "rgba(190,230,235,.55)", 67, 41, 51, 33); box(g, 59, 32, 66, 7, "#c98248", "#e9ae74", "#8f5228"); box(g, 72, 72, 42, 5, "#c98248", "#e9ae74"); R(g, OL, 76, 77, 2, 10); R(g, OL, 108, 77, 2, 10);
    R(g, OL, 54, 16, 3, 72); R(g, "#c9d3d6", 55, 17, 1, 70); disc(g, OL, 55, 18, 11, 11); disc(g, "#3f7fd0", 55, 18, 10, 10); busIc(51, 15);
    box(g, 70, 10, 55, 18, "#fff6df", "#ffffff", "#ead6a8"); tx(local("Bus stop", "버스 정류장"), 97, 15, 6, "#2f6fa8", "center", 49); tx(short(val("stopNameEn", "stopNameKo"), 18), 97, 22.5, 7, "#3a2113", "center", 50);
    who("butter", 26 + u * 60, G + 4, { go: u > 0 && u < 1, t: p, n: u >= 1 ? 9 : null }); ok(112, 50, seg(p, .82, .95)); },
  bus(x, y) { /* 앞을 보고 오른쪽에서 왼쪽으로 온 버스 옆모습 */
    const b = config.busNumber, d = short(val("destinationEn", "destinationKo"), cjk() ? 13 : 16); box(g, x, y, 118, 46, "#4fa8d0", "#a5dcf0", "#2f78a0"); R(g, "#fffdf6", x + 2, y + 30, 114, 3); box(g, x + 3, y + 4, 112, 12, "#22353f"); tx(b, x + 8, y + 10, 8, "#ffdf6b", "left", 26); tx(d, x + 38, y + 10, 7, "#fff3c0", "left", 74);
    [[26, 18], [46, 18], [66, 18]].forEach(([a, w]) => { box(g, x + a, y + 17, w, 13, "#cfeaf2"); R(g, "#ffffff", x + a + 2, y + 19, 2, 6); }); box(g, x + 5, y + 17, 18, 27, "#8fc4d8", "#d7eff7"); R(g, OL, x + 14, y + 18, 1, 25); box(g, x + 88, y + 17, 18, 27, "#8fc4d8", "#d7eff7"); R(g, OL, x + 97, y + 18, 1, 25);
    [36, 78].forEach(a => { disc(g, OL, x + a, y + 46, 7, 7); disc(g, "#8a949a", x + a, y + 46, 3, 3); }); R(g, "#fff3b0", x, y + 36, 2, 5); },
  match(p) {
    outdoor(); R(g, "#7d8288", 0, 82, W, 17); R(g, "#c9cdd0", 0, 82, W, 1); for (let x = 4; x < W; x += 18) R(g, "#f0e6c0", x, 92, 9, 1); const u = E(seg(p, 0, .3)), x = 7 + Math.round((1 - u) * 124); S.bus(x, 38);
    const a = seg(p, .36, .5), b = seg(p, .62, .78), q = val("busGuEn"); box(g, 5, 4 - oy, 118, 28, "#fff6df", "#ffffff", "#ead6a8"); tx(local("YOUR ROUTE", "내가 탈 버스"), 10, 9.5 - oy, 6, "#8a5a2c", "left", 100);
    box(g, 9, 14 - oy, q ? 42 : 30, 15, "#3f7fd0", "#8fb8f0", "#2c5fa4"); tx((q ? q + " " : "") + config.busNumber, (q ? 30 : 24), 21.5 - oy, 9, "#fff", "center", q ? 38 : 26); const X = q ? 69 : 57; tx("→ " + short(val("destinationEn", "destinationKo"), cjk() ? 13 : 17), X, 21.5 - oy, 8.5, "#4a2612", "left", 106 - X);
    const bx = (c, y0, w) => { R(g, "#ffdf6b", c, y0, w, 1); R(g, "#ffdf6b", c, y0 + 12, w, 1); R(g, "#ffdf6b", c, y0, 1, 13); R(g, "#ffdf6b", c + w, y0, 1, 13); }; if (p > .34 && p < .6) bx(x + 4, 41, 32); if (p >= .6) bx(x + 36, 41, 78); ok(q ? 60 : 48, 21 - oy, a); ok(115, 21 - oy, b);
    who("butter", 102, 95, { l: 1, n: p > .8 ? 9 : null }); },
  tapOn(p) {
    outdoor(); R(g, "#7d8288", 0, 86, W, 13); box(g, 52, 10, 90, 74, "#4fa8d0", "#a5dcf0", "#2f78a0"); box(g, 55, 13, 80, 13, "#22353f"); tx(config.busNumber, 60, 19.5, 8, "#ffdf6b", "left", 24); tx(short(val("destinationEn", "destinationKo"), cjk() ? 11 : 14), 86, 19.5, 6.5, "#fff3c0", "left", 40);
    box(g, 58, 29, 38, 53, "#39505a"); R(g, "#6b8088", 60, 31, 34, 40); R(g, "#f0c24a", 60, 70, 34, 2); R(g, "#f0c24a", 60, 77, 34, 2); box(g, 99, 31, 27, 25, "#cfeaf2"); R(g, "#fff", 102, 34, 2, 9); R(g, "#fffdf6", 99, 64, 29, 3);
    const u = E(seg(p, .02, .34)), o = p > .46; box(g, 84, 42, 12, 18, o ? "#8fd06a" : "#dfe7e4", "#ffffff", "#8fa0a0"); R(g, o ? "#fffdf6" : "#58b4b0", 87, 46, 6, 5); R(g, OL, 89, 60, 2, 10);
    who("haeri", 26 + u * 38, G + 3 - u * 8, { go: u > 0 && u < 1, t: p, n: p > .6 ? 9 : null }); card(71, 47); wave(82, 50, p - .04); ok(90, 37, seg(p, .46, .6)); box(g, 5, 6 - oy, 44, 15, "#ffdf6b", "#fff6c2", "#f0b840"); tx(local("FRONT DOOR", "앞문"), 27, 13.5 - oy, 7.5, "#4a2612", "center", 39); },
  bell(p) {
    inBus(1); pole(72); const on = p > .4; box(g, 66, 38, 14, 18, "#fff6df", "#ffffff", "#d8c496"); disc(g, OL, 73, 47, 5, 5); disc(g, on ? "#ff4a3a" : "#c4523f", 73, 47, 4, 4); R(g, on ? "#ffd0c0" : "#f09a88", 71, 44, 2, 1); if (on) { g.globalAlpha = .28; disc(g, "#ff6a4a", 73, 47, 9 + (p * 8 | 0) % 2, 9); g.globalAlpha = 1; }
    const u = E(seg(p, .02, .3)); who("butter", 34 + u * 20, G + 4, { go: u > 0 && u < 1, t: p, n: on ? 9 : null }); if (on) { box(g, 40, 5 - oy, 82, 15, "#7d2418", "#b5483a", "#551208"); tx(local("STOP REQUESTED", "하차벨 눌림"), 81, 12.5 - oy, 7.5, "#ffdf6b", "center", 78); } },
  tapOff(p) {
    inBus(1); const op = E(seg(p, .62, .78)), o = p > .46, w = Math.round(15 * (1 - op)); if (op > 0) { const t = A.SKY[document.documentElement.dataset.tk] || A.SKY.am; R(g, t.sky[4], 90, 17, 32, 50); R(g, "#e3cfa4", 90, 60, 32, 20); R(g, "#6f8f88", 90, 17, w + 1, 63); R(g, "#6f8f88", 121 - w, 17, w + 1, 63); } R(g, "#f0c24a", 90, 80, 32, 2);
    pole(82); box(g, 77, 40, 12, 18, o ? "#8fd06a" : "#dfe7e4", "#ffffff", "#8fa0a0"); R(g, o ? "#fffdf6" : "#58b4b0", 80, 44, 6, 5); const u = E(seg(p, .02, .3)), v = E(seg(p, .82, 1)); who("haeri", 30 + u * 28 + v * 42, G + 4, { go: (u > 0 && u < 1) || (v > 0 && v < 1), free: v > .5, n: o && !v ? 9 : null }); if (!v) card(65, 46); wave(75, 48, p - .04); ok(83, 34, seg(p, .46, .6));
    box(g, 6, 5 - oy, 62, 14, "#fff6df", "#ffffff", "#ead6a8"); tx(local("Bus stopped", "완전히 정차"), 37, 12 - oy, 7, "#2f7a4a", "center", 57); },
  metro(p) { /* 옆에서 본 지하철 입구: 인도와 같은 높이에서 계단이 땅속으로 내려가고, 안쪽은 지붕(바닥판) 밑으로 들어간다 */
    outdoor(); const u = E(seg(p, .05, .5)), v = seg(p, .55, .98), F = 78, X0 = 72, SX = 104;
    R(g, "#3d332a", X0, F, W - X0, 99 - F); R(g, "#2c241d", SX, F, W - SX, 99 - F);
    for (let i = 0; i < 8; i++) { const x = X0 + i * 8, y = F + i * 3; R(g, i % 2 ? "#c2ae88" : "#cfbc96", x, y, 8, 99 - y); R(g, "#efe2c0", x, y, 8, 1); R(g, "#9c8762", x, y, 1, 3); }
    R(g, "#e3cfa4", X0 - 2, F - 1, 2, 22); R(g, "#c7ae7c", X0 - 2, F - 1, 4, 1);
    for (let x = X0; x < SX; x++) R(g, "#8fa8a0", x, F - 16 + (x - X0) * .375 | 0, 1, 1); [X0 + 2, X0 + 18].forEach(x => R(g, "#8fa8a0", x, F - 15 + (x - X0) * .375 | 0, 1, 15));
    R(g, "#8fa8a0", 68, 40, 2, F - 40); R(g, OL, 67, 40, 1, F - 40);
    const wx = v > 0 ? X0 + v * 66 : 26 + u * (X0 - 26), st = Math.max(0, (wx - X0) / 8), fy = v > 0 ? F + (Math.min(7, Math.floor(st)) + (st < 7 ? E(Math.min(1, st % 1 * 2.4)) : 0)) * 3 : F; /* 계단 한 칸마다 발을 내딛듯 툭 내려간다 */
    who("naru", wx, fy, { go: (u > 0 && u < 1) || (v > 0 && v < 1), free: v > 0 });
    for (let x = SX - 6; x < W; x++) { g.globalAlpha = Math.min(.96, Math.max(0, (x - SX + 6) / 20)); R(g, "#1e1813", x, F, 1, 99 - F); } g.globalAlpha = 1;
    box(g, SX, 62, W - SX + 2, 16, "#b9b2a4", "#d8d2c4", "#8a8274"); R(g, "#f0c24a", SX, 75, W - SX, 2); R(g, "#7d766a", SX, 78, W - SX, 2);
    R(g, "#d8e6e2", 64, 36, W - 64, 4); R(g, OL, 64, 40, W - 64, 1); box(g, 70, 12, 54, 22, "#2f5a4d", "#4d8270", "#1f4137"); subIc(75, 19); tx("METRO", 89, 18.5, 8, "#fffdf6", "left", 32); tx("지하철", 89, 27, 6, "#d9ecd0", "left", 32);
    if (p > .5 && p < .62) arrow(X0 + 4, F - 26, "#ffdf6b"); },
  platform(p) {
    station(); const c = /^#[0-9a-fA-F]{6}$/.test(config.metroColor) ? config.metroColor : "#de9855", u = E(seg(p, 0, .4)), x = Math.round(38 + (1 - u) * 96);
    R(g, "#3a3f46", 34, 36, 94, 44); g.save(); g.beginPath(); g.rect(34, 36, 94, 44); g.clip(); box(g, x, 40, 130, 38, "#e6ebea", "#ffffff", "#b4c0be"); R(g, c, x + 1, 62, 128, 5); for (let i = 0; i < 4; i++) { box(g, x + 6 + i * 32, 46, 11, 12, "#8fc9dc"); box(g, x + 20 + i * 32, 45, 13, 32, "#cfd8d6", "#ffffff"); R(g, OL, x + 26 + i * 32, 46, 1, 30); } g.restore(); R(g, OL, 34, 35, 94, 2); for (let i = 34; i < W; i += 23) R(g, "#9fb0ac", i, 36, 2, 44); R(g, "#58b4b0", 34, 78, 94, 2);
    box(g, 5, 6 - oy / 2, 118, 24, "#22353f", "#45606c", "#14242c"); const y = 17.5 - oy / 2; disc(g, "#fffdf6", 17, y | 0, 9, 9); disc(g, c, 17, y | 0, 8, 8); tx(config.metroLine, 17.5, y, 10, "#fff", "center", 14); tx(val("metroLabelEn") || local("Line", "호선") + " " + config.metroLine, 31, y - 6, 6, "#cfe0c8", "left", 60); tx("→ " + short(val("metroDirectionEn", "metroDirectionKo"), 18), 31, y + 3.5, 9, "#ffdf6b", "left", 76); ok(116, y | 0, seg(p, .48, .62));
    who("naru", 24, G + 4, { n: p > .6 ? 9 : null }); },
  complete(p) { outdoor(); ok(64, 30, 1); who("haeri", 30, G + 3, { n: 9 }); who("naru", 98, G + 3, { n: 9, l: 1 }); who("butter", 64, G + 7 - Math.round(Math.abs(Math.sin(p * 9)) * 4 * (1 - p)), { n: 9 }); }
};
const FN = { exit: S.exit, "gate-out": p => S.gate(p, false), "gate-in": p => S.gate(p, true), stop: S.stop, match: S.match, "tap-on": S.tapOn, bell: S.bell, "tap-off": S.tapOff, metro: S.metro, platform: S.platform, complete: S.complete };
let LAST = null; window.ADG_PIX = (kind, p) => { LAST = [kind, p]; fit(); g.setTransform(K, 0, 0, K, 0, oy * K); g.imageSmoothingEnabled = false; FN[kind](p); return true; };
draw(state.phase);
/* 안내가 멈춘 뒤에도 캐릭터가 눈을 깜빡이고 들썩이게 1초에 10번 다시 그린다(움직임 줄이기 · 내보내기 · 안 보일 때는 쉼) */
setInterval(() => { if (!LAST || state.reduced || state.export || document.hidden || (state.phase < 1 && !state.manual)) return; fit(); g.setTransform(K, 0, 0, K, 0, oy * K); g.imageSmoothingEnabled = false; FN[LAST[0]](LAST[1]); }, 100);
})();
