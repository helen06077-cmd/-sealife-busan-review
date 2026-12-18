/* v110 택시는 손님이 고른다(2026-12-18 사용자 결정) — tools/add_game.py가 fix110.js 다음에 넣는다. 이동 계산이 처음 돌기 전에 있어야 한다
   - 어르신 · 아이와 함께이고 걷기가 10분 넘는 구간(그냥 걷기, 또는 버스 · 지하철 앞뒤로 걷는 합)에는 앱이 택시로 바꾸지 않고,
     일정표 구간 아래에 '🚕 택시로 가기' 단추만 보인다. 누른 구간만 택시로 계산하고, 다시 누르면 버스 · 지하철로 돌아간다
   - 일정표 · 시각 · 지도 · 실시간 안내가 모두 legPickRaw를 거치므로 같은 값이 나온다. 그날 장소는 누르기 전 그대로 둔다(legoList로 고정)
   - 고른 구간(장소 이름 쌍)은 이 기기의 localStorage adgTaxi에만 남긴다. 위치는 담지 않는다 */
window.ADG_TX = (() => {
  const K = "adgTaxi";
  let S; try { S = new Set(JSON.parse(localStorage.getItem(K) || "[]")); } catch (e) { S = new Set(); }
  const save = () => { try { localStorage.setItem(K, JSON.stringify([...S].slice(-60))); } catch (e) {} };
  const hasTo = b => { for (const k of S) if (k.endsWith("\t" + b)) return true; return false; };
  /* g._k = 장소 사이 구간, g._to = 실시간 안내에서 지금 위치 → 다음 곳.
     지금 위치에서 다시 찾을 때는 그 곳으로 가는 구간을 택시로 골랐고, 아직 10분 넘게 걸어야 할 때만 택시(거의 다 왔으면 걷기) */
  const easy = () => typeof state !== "undefined" && (state.type === "o" || state.type === "k");
  const on = g => !!(g && g.taxi && g.taxi.min != null && (g._k ? g.easyTaxi && S.has(g._k) : g._to && easy() && g.walk && g.walk.min > 10 && hasTo(g._to)));
  const why = g => M4(`고르신 택시 구간이에요. 걸으면 ${g.walk.min}분이에요`, `You chose a taxi here. On foot it is ${g.walk.min} min`, `这段您选择了出租车。步行要${g.walk.min}分钟`, `ここはタクシーを選びました。歩くと${g.walk.min}分です`);
  function btn(g, used) {
    if (!g || !g._k || !g.easyTaxi || !g.taxi || g.taxi.min == null) return "";
    const t = used === "taxi";
    const label = t ? M4("🚌 버스·지하철로 돌아가기", "🚌 Back to bus / subway", "🚌 改回公交 / 地铁", "🚌 バス・地下鉄に戻す")
      : M4(`🚕 택시로 가기 · 약 ${g.taxi.min}분 (추정)`, `🚕 Take a taxi · about ${g.taxi.min} min (est.)`, `🚕 改坐出租车 · 约${g.taxi.min}分钟（估算）`, `🚕 タクシーで行く · 約${g.taxi.min}分（推定）`);
    return `<button type="button" class="adg-tx${t ? " on" : ""}" data-tx="${encodeURIComponent(g._k)}">${label}</button>`;
  }
  function toggle(k) {
    const [a, b] = k.split("\t");
    /* 그날 장소를 고정: 시각이 바뀌어도 다른 곳으로 바뀌지 않게 */
    try { (typeof CUR_TRIP !== "undefined" && CUR_TRIP || []).forEach((d, di) => { const qs = (d.items || []).map(it => it.q); for (let i = 1; i < qs.length; i++) if (qs[i - 1] === a && qs[i] === b) { legoList(di); return; } }); } catch (e) {}
    if (S.has(k)) S.delete(k); else S.add(k);
    save();
    const L = window.ADG_LOC, nav = !!(L && L.navOn && L.navOn());   /* 다시 그리면 안내가 꺼지므로, 켜져 있었으면 새 일정으로 다시 켠다 */
    render();
    setTimeout(() => { try { if (nav && L.again) L.again(); } catch (e) {} }, 700);
  }
  document.addEventListener("click", e => {
    const el = e.target && e.target.closest && e.target.closest(".adg-tx"); if (!el) return;
    e.preventDefault(); e.stopPropagation(); toggle(decodeURIComponent(el.dataset.tx));
  }, true);
  const css = ".adg-tx{display:inline-block;margin:6px 0 2px;padding:6px 12px;border-radius:999px;border:1.5px solid #3FB8AF;background:#fff;color:#5A4232;font:inherit;font-size:13px;font-weight:700;line-height:1.3;cursor:pointer}.adg-tx.on{border-color:#cdbfae;color:#7a6a5a;font-weight:600}";
  const put = () => { if (document.getElementById("adg-tx-css")) return; const st = document.createElement("style"); st.id = "adg-tx-css"; st.textContent = css; (document.head || document.documentElement).appendChild(st); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", put); else put();
  return { on, why, btn, toggle };
})();
