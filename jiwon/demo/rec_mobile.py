"""쇼츠용 휴대폰 화면 녹화 (390x640, 2배 해상도). 장면 시작·끝 시각을 marks.json 에 남긴다.
실행: python rec_mobile.py <v51 html> <저장 폴더>"""
import sys, time, json, pathlib
from playwright.sync_api import sync_playwright

APP = pathlib.Path(sys.argv[1]).resolve().as_uri()
OUT = pathlib.Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
W, H = 390, 640

TOUCH_JS = r"""
(() => {
  const mk = () => { if (document.getElementById('__dot')) return;
    const d = document.createElement('div'); d.id='__dot';
    d.style.cssText='position:fixed;left:-99px;top:-99px;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:rgba(255,255,255,.55);border:2.5px solid rgba(47,36,24,.55);box-shadow:0 2px 8px rgba(0,0,0,.18);z-index:2147483647;pointer-events:none;transition:transform .12s';
    document.documentElement.appendChild(d); };
  document.addEventListener('mousemove', e => { mk(); const d=document.getElementById('__dot'); d.style.left=e.clientX+'px'; d.style.top=e.clientY+'px'; }, true);
  document.addEventListener('mousedown', e => { mk(); document.getElementById('__dot').style.transform='scale(.8)';
    const r=document.createElement('div');
    r.style.cssText=`position:fixed;left:${e.clientX-18}px;top:${e.clientY-18}px;width:36px;height:36px;border-radius:50%;border:3px solid #7cc242;z-index:2147483646;pointer-events:none;transition:transform .5s,opacity .5s`;
    document.documentElement.appendChild(r); requestAnimationFrame(()=>{ r.style.transform='scale(2)'; r.style.opacity='0'; }); setTimeout(()=>r.remove(),600); }, true);
  document.addEventListener('mouseup', () => { const d=document.getElementById('__dot'); if (d) d.style.transform=''; }, true);
})();
"""

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True, args=["--force-device-scale-factor=2"])
    ctx = b.new_context(viewport={"width": W, "height": H}, device_scale_factor=2, locale="ko-KR")
    ctx.add_init_script(TOUCH_JS)
    pg = ctx.new_page()
    FR = OUT / "frames"; FR.mkdir(exist_ok=True); frames = []
    cdp = ctx.new_cdp_session(pg)
    def on_frame(ev):
        n = len(frames); f = FR / f"{n:05d}.jpg"
        import base64; f.write_bytes(base64.b64decode(ev["data"])); frames.append((f.name, ev["metadata"]["timestamp"]))
        cdp.send("Page.screencastFrameAck", {"sessionId": ev["sessionId"]})
    cdp.on("Page.screencastFrame", on_frame)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 92, "maxWidth": W*2, "maxHeight": H*2})
    marks = {}
    def mark(k): marks[k] = round(time.time(), 3)
    def wait(s): pg.wait_for_timeout(int(s*1000))
    def tap(loc, pause=.6):
        loc = loc.first; loc.scroll_into_view_if_needed(); wait(.2)
        bb = loc.bounding_box(); x, y = bb["x"]+bb["width"]/2, bb["y"]+bb["height"]/2
        pg.mouse.move(x, y, steps=14); wait(.18); pg.mouse.down(); wait(.1); pg.mouse.up(); wait(pause)
    def wheel(dy, n=10):
        for _ in range(n): pg.mouse.wheel(0, dy/n); wait(.05)
        wait(.4)

    pg.goto(APP); wait(1.2); pg.mouse.move(W/2, H*0.5); wait(.3); pg.mouse.move(W/2, H*0.55); mark("intro_a"); wait(2.6); mark("intro_b")
    tap(pg.locator("#intro-start"), 1.0)

    mark("s1_a")
    tap(pg.locator('#type button[data-v="f"]'), .5); tap(pg.locator("#wz-next"), .7)
    d = pg.locator("#cal button[data-d]:not([disabled])")
    tap(d.nth(9), .3); tap(d.nth(10), .5); tap(pg.locator("#wz-next"), .6)
    tap(pg.locator("#wz-next"), .6)
    tap(pg.locator('.wz-pane[data-step="4"]').get_by_text("바다 보러", exact=True), .6)
    tap(pg.locator("#wz-next"), 2.2)
    mark("s1_b")

    mark("s2_a")
    bar = pg.locator("#plan article.day:not([hidden]) .lv-bar")
    top = bar.bounding_box()["y"]; wheel(top - 150, 14); wait(.6)
    names = bar.locator(".lv-nm")
    a = names.nth(0).bounding_box(); t = names.nth(2).bounding_box()
    x, y = a["x"]+a["width"]*.35, a["y"]+a["height"]/2
    pg.mouse.move(x, y, steps=14); wait(.35); pg.mouse.down(); wait(.3)
    pg.mouse.move(x, y+8, steps=4); pg.mouse.move(x, t["y"]+t["height"]*.8, steps=40); wait(.5); pg.mouse.up(); wait(1.6)
    mark("s2_b")

    pg.evaluate("scrollTo(0,0)"); wait(.3)
    mark("s3_a")
    tap(pg.locator("#hot-tab"), 1.0)
    add = pg.locator("[data-hot-add]")
    tgt = None
    for i in range(add.count()):
        if add.nth(i).is_visible(): tgt = add.nth(i); break
    y = tgt.bounding_box()["y"]; wheel(y - H*0.62, 14); wait(.6)
    tap(tgt, 1.0)
    dd = pg.locator("[data-hot-day]")
    if dd.count() and dd.first.is_visible(): tap(dd.first, 2.2)
    else: wait(2.2)
    mark("s3_b")
    wait(.5)
    cdp.send("Page.stopScreencast"); ctx.close(); b.close()
    t0 = frames[0][1]
    marks = {k: round(v - t0, 2) for k, v in marks.items()}
    lines = []
    for i, (f, t) in enumerate(frames):
        nxt = frames[i+1][1] if i+1 < len(frames) else t + 0.5
        lines += [f"file 'frames/{f}'", f"duration {max(0.001, nxt - t):.4f}"]
    lines.append(f"file 'frames/{frames[-1][0]}'")
    (OUT/"frames.txt").write_text(chr(10).join(lines), encoding="utf-8")
    (OUT/"marks.json").write_text(json.dumps(marks), encoding="utf-8")
    print(json.dumps(marks), len(frames), "frames")
