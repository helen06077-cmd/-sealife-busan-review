/* 섬 마을 지도 그림(2026-12-16 사용자 요청: '동물의 숲' 지도 분위기를 참고해 앱에 맞게). 그림은 모두 여기서 새로 그린 도트이고 다른 게임 그림은 쓰지 않는다.
   실제 지도 자료(해안선 · 강 · 산 · 길 · 건물 · 이름)의 자리와 모양은 건드리지 않고 색 · 무늬 · 바닷가 띠만 입힌다 → 부산 지리가 그대로 보인다.
   1) 땅 · 숲 · 바다 · 길 색  2) 바닷가 모래 띠와 얕은 물  3) 숲 나무 · 물결 무늬  4) 부산 명소 그림 */
(() => {
  const K = { land: "#cfe8a6", out: "#dbe3c4", wood: "#93cc78", woodLo: "#6cab5b", park: "#b4e08e", sand: "#f8e3a6", sea: "#7ed0dc", shallow: "#a9e4e6", foam: "#f3fffb", river: "#8ad6e0", ink: "#4b3a28", halo: "#fffbea" };
  const px = (w, h, s, f) => { const c = document.createElement("canvas"); c.width = w * s; c.height = h * s; const x = c.getContext("2d"); f((col, a, b, ww = 1, hh = 1) => { x.fillStyle = col; x.fillRect(a * s, b * s, ww * s, hh * s); }); return x.getImageData(0, 0, c.width, c.height); };
  /* 한 줄에 [색, x, y, 폭, 높이] */
  const draw = l => r => l.forEach(a => r(...a));
  const tree = (r, x, y) => { r("#4f8f45", x + 2, y + 1, 5, 6); r("#4f8f45", x + 1, y + 2, 7, 4); r("#62a852", x + 2, y, 5, 5); r("#62a852", x + 1, y + 1, 7, 3); r("#83c66a", x + 3, y + 1, 2, 1); r("#83c66a", x + 2, y + 2, 1, 1); r("#8a5a34", x + 4, y + 7, 1, 2); };
  const W = "#ffffff", O = "#4b3a28";
  /* 명소 그림: [이름, 위도, 경도, 그림 24×24] — 자리는 앱 장소 자료(COORDS)에 있으면 그것을 쓴다 */
  const MARKS = [
    ["bridge", 35.1473, 129.1290, "", [["#5d87b8", 0, 15, 24, 2], ["#3f6796", 0, 17, 24, 1], ["#4f7fb5", 5, 4, 2, 15], ["#4f7fb5", 17, 4, 2, 15], ["#2f5a8c", 6, 4, 1, 15], ["#2f5a8c", 18, 4, 1, 15], ["#6f9fd0", 8, 7, 1, 1], ["#6f9fd0", 9, 9, 1, 1], ["#6f9fd0", 10, 11, 1, 1], ["#6f9fd0", 11, 12, 2, 1], ["#6f9fd0", 13, 11, 1, 1], ["#6f9fd0", 14, 9, 1, 1], ["#6f9fd0", 15, 7, 1, 1], ["#6f9fd0", 3, 7, 1, 1], ["#6f9fd0", 2, 9, 1, 1], ["#6f9fd0", 0, 11, 2, 1], ["#6f9fd0", 20, 7, 1, 1], ["#6f9fd0", 21, 9, 1, 1], ["#6f9fd0", 22, 11, 2, 1], ["#ffd75e", 7, 14, 1, 1], ["#ffd75e", 12, 14, 1, 1], ["#ffd75e", 16, 14, 1, 1]]],
    ["tower", 35.1012, 129.0323, "다이아몬드타워", [[O, 10, 2, 4, 1], ["#f4f0e6", 11, 0, 2, 3], ["#ef7f5e", 8, 4, 8, 2], [O, 7, 6, 10, 1], ["#9fd8ea", 8, 7, 8, 2], ["#f4f0e6", 8, 9, 8, 1], ["#f4f0e6", 10, 10, 4, 11], ["#d8d0bd", 12, 10, 2, 11], ["#c9825a", 8, 21, 8, 2]]],
    ["temple", 35.1884, 129.2233, "해동용궁사", [["#3f6f6a", 2, 7, 20, 2], ["#2f5551", 4, 5, 16, 2], ["#2f5551", 7, 3, 10, 2], ["#e0664a", 5, 9, 14, 2], ["#f6dca6", 5, 11, 14, 7], ["#b8452f", 6, 9, 2, 9], ["#b8452f", 16, 9, 2, 9], ["#7a3f17", 10, 12, 4, 6], ["#b9b2a3", 3, 18, 18, 3]]],
    ["temple", 35.2839, 129.0683, "범어사", null],
    ["village", 35.0975, 129.0106, "감천문화마을", [["#f29a8e", 2, 12, 7, 9], ["#c96a5c", 2, 10, 7, 2], ["#8fd0f0", 8, 8, 7, 13], ["#5b9cc4", 8, 6, 7, 2], ["#ffd977", 14, 13, 8, 8], ["#d9a53c", 14, 11, 8, 2], ["#b6e39a", 15, 4, 6, 7], ["#7fb864", 15, 2, 6, 2], [W, 4, 14, 2, 2], [W, 10, 10, 2, 2], [W, 10, 14, 2, 2], [W, 17, 15, 2, 2], [W, 17, 6, 2, 2], ["#7a4a2c", 5, 18, 2, 3], ["#7a4a2c", 18, 18, 2, 3]]],
    ["light", 35.0516, 129.0877, "태종대", [["#fff3b0", 1, 4, 6, 2], ["#fff3b0", 17, 4, 6, 2], [O, 9, 1, 6, 1], ["#ef7f5e", 9, 2, 6, 1], ["#ffe27a", 9, 3, 6, 4], ["#f7f5ee", 9, 7, 6, 13], ["#ef7f5e", 9, 10, 6, 2], ["#ef7f5e", 9, 15, 6, 2], ["#dcd6c8", 13, 7, 2, 3], ["#a9a294", 6, 20, 12, 3]]],
    ["beach", 35.1570, 129.1620, "", [["#e8604c", 4, 6, 16, 3], ["#e8604c", 6, 4, 12, 2], ["#e8604c", 9, 3, 6, 1], [W, 8, 4, 3, 5], [W, 14, 4, 3, 5], ["#8a5a34", 12, 9, 1, 11], ["#ffd977", 3, 19, 18, 3], ["#4fa6d8", 15, 17, 6, 2]]],
    ["beach", 35.1150, 128.9660 - 0.0035, "", null],
    ["beach", 35.0480, 128.9655, "다대포해수욕장", null],
    ["cinema", 35.1711, 129.1270, "영화의전당", [["#6a5acd", 1, 6, 22, 3], ["#ef7fb0", 1, 8, 8, 1], ["#7fe0ef", 9, 8, 7, 1], ["#ffd75e", 16, 8, 7, 1], ["#e8eef4", 5, 9, 5, 10], ["#c3d0dc", 14, 12, 8, 7], ["#4b5a70", 6, 12, 3, 4], ["#a9a294", 3, 19, 19, 2]]],
    ["plane", 35.1732, 128.9466, "", [["#ffffff", 10, 1, 4, 21], ["#cfdbe6", 13, 3, 1, 18], ["#5b9cc4", 1, 11, 22, 3], ["#8fd0f0", 1, 11, 9, 1], ["#5b9cc4", 7, 19, 10, 2], ["#4b5a70", 11, 3, 2, 2]]],
    ["train", 35.1152, 129.0403, "", [["#e9eff5", 4, 4, 16, 14], ["#3f77b8", 4, 12, 16, 3], ["#8fd0f0", 6, 6, 5, 4], ["#8fd0f0", 13, 6, 5, 4], ["#ffe27a", 6, 15, 2, 2], ["#ffe27a", 16, 15, 2, 2], ["#4b3a28", 5, 18, 14, 2], ["#a9a294", 2, 21, 20, 1]]],
    ["bird", 35.1015, 128.9415, "", [["#ffffff", 8, 8, 8, 7], ["#ffffff", 5, 10, 4, 4], ["#ffffff", 14, 3, 3, 7], ["#ef8f3e", 17, 4, 3, 1], [O, 15, 4, 1, 1], ["#cfd8dd", 6, 11, 6, 3], ["#ef8f3e", 10, 15, 1, 5], ["#ef8f3e", 13, 15, 1, 5]]],
    ["isle", 35.0935, 129.1270, "", [["#7c8a7a", 3, 11, 5, 8], ["#6cab5b", 3, 9, 5, 3], ["#8c998a", 10, 8, 5, 11], ["#6cab5b", 10, 6, 5, 3], ["#7c8a7a", 17, 12, 4, 7], ["#6cab5b", 17, 10, 4, 3], [W, 2, 19, 20, 1]]],
    ["ball", 35.1940, 129.0615, "", [[W, 7, 4, 10, 16], [W, 4, 7, 16, 10], [W, 5, 5, 14, 14], ["#e8604c", 7, 6, 1, 3], ["#e8604c", 8, 9, 1, 6], ["#e8604c", 7, 15, 1, 3], ["#e8604c", 16, 6, 1, 3], ["#e8604c", 15, 9, 1, 6], ["#e8604c", 16, 15, 1, 3]]],
    ["wall", 35.2470, 129.0560, "", [["#6cab5b", 6, 3, 12, 4], ["#93cc78", 3, 6, 18, 5], ["#b9b2a3", 1, 11, 22, 8], ["#d4cebf", 1, 11, 4, 2], ["#d4cebf", 10, 11, 4, 2], ["#d4cebf", 19, 11, 4, 2], ["#8f887a", 1, 15, 22, 1], ["#7a4a2c", 10, 15, 4, 4], ["#2f5551", 7, 9, 10, 2]]]
  ].filter(m => !(m[0] === "beach" && m[1] === 35.1150));
  /* 그림 둘레에 흰 테를 둘러 땅 색 위에서도 또렷하게 */
  const sticker = l => { const s = 2, n = 28, c = document.createElement("canvas"); c.width = c.height = n * s; const x = c.getContext("2d"), t = document.createElement("canvas"); t.width = t.height = n * s; const y = t.getContext("2d"); l.forEach(([k, a, b, w = 1, h = 1]) => { y.fillStyle = k; y.fillRect((a + 2) * s, (b + 2) * s, w * s, h * s); });
    const m = document.createElement("canvas"); m.width = m.height = n * s; const z = m.getContext("2d"); z.drawImage(t, 0, 0); z.globalCompositeOperation = "source-in"; z.fillStyle = "#fffdf2"; z.fillRect(0, 0, n * s, n * s);
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j < 7) x.drawImage(m, i * s * .9, j * s * .9); x.drawImage(t, 0, 0); return x.getImageData(0, 0, n * s, n * s); };

  window.ADG_MAPSKIN = gl => {
    const T = f => { try { f(); } catch (e) { console.warn("mapskin", String(f).slice(0, 90), e); } }, L = gl.getStyle().layers, has = id => !!gl.getLayer(id);
    const P = (id, k, v) => { try { if (has(id)) gl.setPaintProperty(id, k, v); } catch (e) { console.warn("mapskin", id, k, e.message); } }, Z = (id, a, b) => T(() => has(id) && gl.setLayerZoomRange(id, a, b));
    const z = (...a) => ["interpolate", ["linear"], ["zoom"], ...a];
    const img = (n, d) => T(() => gl.hasImage(n) || gl.addImage(n, d, { pixelRatio: 2 }));
    img("ac-trees", px(40, 36, 2, r => { tree(r, 3, 2); tree(r, 22, 8); tree(r, 10, 20); tree(r, 30, 25); }));
    img("ac-waves", px(56, 40, 2, r => { const w = (x, y) => { r("#a4e2e8", x, y, 4, 1); r("#a4e2e8", x + 4, y - 1, 3, 1); r("#a4e2e8", x + 7, y, 4, 1); }; w(5, 9); w(34, 28); }));
    img("ac-grass", px(32, 32, 2, r => { const g = (x, y) => { r("#9ccf78", x, y, 1, 2); r("#9ccf78", x + 2, y, 1, 2); r("#9ccf78", x + 1, y + 1, 1, 2); }; g(5, 6); g(21, 20); r("#fff7d0", 14, 12, 1, 1); r("#ffd1dc", 26, 5, 1, 1); }));
    /* 1) 색 */
    const ROAD = { motorway: "#ffdc8c", trunk: "#ffe3a0", secondary: "#fff0c4", link: "#fff0c4" };
    for (const l of L) {
      const id = l.id, sl = l["source-layer"] || "";
      if (l.type === "background") P(id, "background-color", K.land);
      else if (id === "gu-mask") P(id, "fill-color", K.out);
      else if (id === "gu-line") { P(id, "line-color", "#fffdf0"); P(id, "line-width", z(8, 1.4, 11, 2.4)); P(id, "line-dasharray", [2, 1.4]); }
      else if (id === "gu-name") { P(id, "text-color", K.ink); P(id, "text-halo-color", K.halo); P(id, "text-halo-width", 2); P(id, "text-opacity", ["step", ["zoom"], 1, 13, 0]); }   /* 구 이름과 동네 이름이 겹쳐 흐려지지 않게 한 번에 바꾼다 */
      else if (id === "water") P(id, "fill-color", K.sea);
      else if (/^waterway_/.test(id) && l.type === "line") P(id, "line-color", K.river);
      else if (id === "landcover_wood") { P(id, "fill-color", K.wood); P(id, "fill-opacity", 1); }
      else if (id === "park" || /^landcover_(grass|wetland)$/.test(id)) { P(id, "fill-color", K.park); P(id, "fill-opacity", .85); }
      else if (id === "park_outline") P(id, "line-color", "#8cc66f");
      else if (id === "landcover_sand") P(id, "fill-color", K.sand);
      else if (id === "landuse_residential") { P(id, "fill-color", "#e2edbb"); P(id, "fill-opacity", z(10, .55, 14, .8)); }
      else if (/^landuse_/.test(id)) P(id, "fill-color", "#e6e9c0");
      else if (/^aeroway_/.test(id)) P(id, l.type === "fill" ? "fill-color" : "line-color", "#e9e2cd");
      else if (id === "building") { P(id, "fill-color", ["match", ["%", ["round", ["coalesce", ["get", "render_height"], 5]], 5], 0, "#fff6df", 1, "#fdeed2", 2, "#f1f2e6", 3, "#fff1cf", "#f9ead9"]); P(id, "fill-outline-color", "#d9bd94"); }
      else if (/^yakdo-bldg-shadow/.test(id)) P(id, "fill-color", "rgba(92,74,40,.11)");
      else if (id === "yakdo-center") P(id, "line-color", "#f3c25a");
      else if (sl === "transportation" && l.type === "line" && !/^yakdo/.test(id)) {
        if (/rail/.test(id)) P(id, "line-color", "#b99f78");
        else if (/_casing$/.test(id)) P(id, "line-color", "#d8bf8c");
        else { const k = Object.keys(ROAD).find(k => id.includes(k)); P(id, "line-color", k ? ROAD[k] : "#fffaea"); }
      } else if (l.type === "symbol" && !/shield/.test(id)) { P(id, "text-color", /water/.test(id) ? "#2b7387" : K.ink); P(id, "text-halo-color", K.halo); P(id, "text-halo-width", 1.8); if (sl === "place") P(id, "text-opacity", ["step", ["zoom"], 0, 13, 1]); }
    }
    /* 2) 바닷가: 모래 띠는 바다 '아래'에 깔아 땅 쪽 절반만 보이고, 얕은 물 · 흰 물결은 바다 쪽으로만 */
    const w = L.find(l => l.id === "water"), wi = L.findIndex(l => l.id === "water"), up = (L[wi + 1] || {}).id, sea = ["==", ["get", "class"], "ocean"], j = { "line-join": "round", "line-cap": "round" };
    const add = (d, b) => T(() => has(d.id) || gl.addLayer(d, b && has(b) ? b : undefined));
    if (w) {
      const src = { type: "line", source: w.source, "source-layer": "water", layout: j };
      add({ id: "ac-sand", ...src, filter: sea, paint: { "line-color": K.sand, "line-width": z(9, 2.5, 12, 7, 15, 13, 18, 16) } }, "water");
      add({ id: "ac-bank", ...src, filter: ["!", sea], paint: { "line-color": "#a3cf7c", "line-width": z(9, .8, 13, 4, 17, 8) } }, "water");
      add({ id: "ac-shallow", ...src, filter: sea, paint: { "line-color": K.shallow, "line-width": z(9, 2, 12, 5, 15, 9), "line-offset": z(9, 1, 12, 2.5, 15, 4.5) } }, up);
      add({ id: "ac-foam", ...src, filter: sea, paint: { "line-color": K.foam, "line-width": z(9, .7, 13, 1.6, 17, 2.4), "line-offset": z(9, .3, 13, .8, 17, 1.2) } }, up);
      add({ id: "ac-waves", type: "fill", source: w.source, "source-layer": "water", filter: sea, paint: { "fill-pattern": "ac-waves", "fill-opacity": .9 } }, "ac-shallow");
    }
    /* 3) 산 · 숲: 아래로 살짝 밀린 진한 초록을 깔아 언덕처럼 한 단 올라와 보이게, 그 위에 나무 */
    const f = L.find(l => l.id === "landcover_wood"), fi = L.findIndex(l => l.id === "landcover_wood");
    if (f) {
      const src = { type: "fill", source: f.source, "source-layer": f["source-layer"], filter: f.filter };
      add({ id: "ac-hill", ...src, minzoom: 10, paint: { "fill-color": K.woodLo, "fill-translate": z(10, ["literal", [0, 1.5]], 14, ["literal", [0, 4]]), "fill-antialias": true } }, "landcover_wood");
      add({ id: "ac-trees", ...src, paint: { "fill-pattern": "ac-trees", "fill-opacity": z(9, .55, 11, .85, 16, .75) } }, (L[fi + 1] || {}).id);
    }
    const g = L.find(l => l.id === "park"); if (g) add({ id: "ac-grass", type: "fill", source: g.source, "source-layer": g["source-layer"], ...(g.filter ? { filter: g.filter } : {}), minzoom: 13, paint: { "fill-pattern": "ac-grass", "fill-opacity": .8 } }, f ? "ac-hill" : undefined);
    /* 4) 명소 그림: 글 · 경로를 가리지 않게 길 이름 아래에. 아주 가까이(16단계 이상)서는 사라진다 */
    const pic = {}; MARKS.forEach(m => { if (m[4]) pic[m[0]] = m[4]; }); for (const n in pic) T(() => gl.hasImage("ac-" + n) || gl.addImage("ac-" + n, sticker(pic[n]), { pixelRatio: 1.5 }));
    const at = m => { const c = m[3] && typeof COORDS !== "undefined" && COORDS[m[3]]; return c ? [c[1], c[0]] : [m[2], m[1]]; };
    T(() => { if (!gl.getSource("ac-marks")) gl.addSource("ac-marks", { type: "geojson", data: { type: "FeatureCollection", features: MARKS.map(m => ({ type: "Feature", properties: { i: "ac-" + m[0] }, geometry: { type: "Point", coordinates: at(m) } })) } }); });
    const first = L.find(l => l.type === "symbol");
    add({ id: "ac-marks", type: "symbol", source: "ac-marks", maxzoom: 15, layout: { "icon-image": ["get", "i"], "icon-size": z(8, .5, 10, .75, 13, 1.1), "icon-allow-overlap": true, "icon-ignore-placement": true }, paint: { "icon-opacity": z(14.2, 1, 15, 0) } }, first && first.id);
  };
})();
