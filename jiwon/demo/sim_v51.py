"""v51 사용자 시뮬레이션 녹화 (Playwright + 설치된 Chrome).
실행: pwenv/Scripts/python sim.py <v51 html 경로> <영상 저장 폴더>"""
import sys, time, pathlib
from playwright.sync_api import sync_playwright

APP = pathlib.Path(sys.argv[1]).resolve()
OUT = pathlib.Path(sys.argv[2]).resolve(); OUT.mkdir(parents=True, exist_ok=True)
W, H = 1280, 800

CURSOR_JS = r"""
(() => {
  const mk = () => {
    if (document.getElementById('__cur')) return;
    const c = document.createElement('div'); c.id='__cur';
    c.style.cssText='position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;transform:translate(-3px,-2px);transition:none';
    c.innerHTML='<svg width="22" height="22" viewBox="0 0 22 22"><path d="M2 2 L2 18 L6.5 13.8 L9.6 20.5 L12.6 19.2 L9.6 12.6 L16 12.6 Z" fill="#fff" stroke="#222" stroke-width="1.6" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
    const cap = document.createElement('div'); cap.id='__cap';
    cap.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:2147483646;pointer-events:none;max-width:86vw;padding:10px 18px;border-radius:14px;background:rgba(40,28,18,.86);color:#fff;font:600 17px/1.45 system-ui,"Malgun Gothic",sans-serif;text-align:center;opacity:0;transition:opacity .25s';
    document.documentElement.appendChild(cap);
  };
  window.__cap = (t) => { mk(); const c=document.getElementById('__cap'); c.textContent=t; c.style.opacity=t?1:0; };
  document.addEventListener('mousemove', e => { mk(); const c=document.getElementById('__cur'); c.style.left=e.clientX+'px'; c.style.top=e.clientY+'px'; }, true);
  document.addEventListener('mousedown', e => { mk(); const r=document.createElement('div');
    r.style.cssText=`position:fixed;left:${e.clientX-16}px;top:${e.clientY-16}px;width:32px;height:32px;border-radius:50%;border:3px solid #58b4d1;z-index:2147483646;pointer-events:none;transition:transform .45s,opacity .45s`;
    document.documentElement.appendChild(r); requestAnimationFrame(()=>{ r.style.transform='scale(1.8)'; r.style.opacity='0'; }); setTimeout(()=>r.remove(),500); }, true);
  /* 기록장을 새 창 대신 같은 화면에서 열어 한 영상으로 이어지게 */
  window.open = (u) => { location.href = u; return null; };
})();
"""

def run():
    with sync_playwright() as p:
        b = p.chromium.launch(channel="chrome", headless=True, args=["--disable-features=Translate"])
        ctx = b.new_context(viewport={"width": W, "height": H}, record_video_dir=str(OUT), record_video_size={"width": W, "height": H},
                            locale="ko-KR", reduced_motion="no-preference")
        ctx.add_init_script(CURSOR_JS)
        pg = ctx.new_page()
        pos = {"x": W/2, "y": H/2}

        def wait(s): pg.wait_for_timeout(int(s*1000))
        def cap(t): pg.evaluate("t=>window.__cap&&window.__cap(t)", t)
        def go(x, y, steps=22):
            pg.mouse.move(x, y, steps=steps); pos.update(x=x, y=y)
        def point(loc, dx=0.5, dy=0.5):
            loc.scroll_into_view_if_needed(); wait(.35)
            bb = loc.bounding_box(); x = bb["x"]+bb["width"]*dx; y = bb["y"]+bb["height"]*dy
            go(x, y); return x, y
        def click(loc, pause=.7, **kw):
            loc = loc.first if hasattr(loc, "first") else loc
            point(loc, **kw); wait(.25); pg.mouse.down(); wait(.08); pg.mouse.up(); wait(pause)
        def typ(loc, text, delay=70):
            click(loc, .3); pg.keyboard.type(text, delay=delay); wait(.4)
        def scroll(dy, n=6):
            for _ in range(n): pg.mouse.wheel(0, dy/n); wait(.06)
            wait(.5)

        pg.goto(APP.as_uri()); wait(3.2)
        go(640, 420, 5)
        cap("어데GO 시작 화면 · 사용자가 처음 들어왔어요"); wait(2.2)
        click(pg.locator("#intro-start"), 1.4)

        cap("STEP 1 · 누구랑 가는지 골라요 → 친구"); wait(.8)
        click(pg.locator('#type button[data-v="f"]'), .9)
        click(pg.locator("#wz-next"), 1.2)

        cap("STEP 2 · 달력에서 출발일과 돌아오는 날을 눌러요")
        days = pg.locator("#cal button[data-d]:not([disabled])")
        n = days.count(); a = min(9, n-3)
        click(days.nth(a), .8); click(days.nth(a+1), 1.2)
        click(pg.locator("#wz-next"), 1.2)

        cap("STEP 3 · 이동 방법 · 추천 조합 그대로 두고 다음")
        wait(1.4); click(pg.locator("#wz-next"), 1.2)

        cap("STEP 4 · 여행 테마를 고르면 맞는 구로 짜 줘요 → 바다 보러")
        click(pg.locator('.wz-pane[data-step="4"]').get_by_text("바다 보러", exact=True), 1.4)
        click(pg.locator("#wz-next"), 1.6)

        cap("STEP 5 · 하루 일정이 완성됐어요")
        wait(1.0); scroll(420, 8); wait(1.6)
        bar = pg.locator("#plan article.day:not([hidden]) .lv-bar")
        bar.scroll_into_view_if_needed(); wait(.8)
        cap("노란 상자 · 장소 이름을 끌어서 순서를 바꿔요")
        names = bar.locator(".lv-nm")
        if names.count() >= 3:
            x, y = point(names.nth(0), .3); wait(.3); pg.mouse.down(); wait(.2)
            t = names.nth(2).bounding_box(); ty = t["y"]+t["height"]*0.8
            pg.mouse.move(x, y+8, steps=4); pg.mouse.move(x, ty, steps=30); wait(.4); pg.mouse.up(); wait(1.8)
        cap("줄 사이 ＋ 를 눌러 장소를 넣어요 → 🔥 요즘 뜨는 곳 탭")
        click(bar.locator(".lv-ins button").nth(2), 1.0)
        click(pg.locator('[data-dw-tab="hot"]'), 1.2)
        click(pg.locator("#dw-list .dw-pick").first, 1.8)
        cap("✕ 로 빼고 싶은 곳은 바로 빼요 (고치면 자동 저장)")
        bar = pg.locator("#plan article.day:not([hidden]) .lv-bar")
        click(bar.locator(".lv-x").last, 1.8)

        cap("🔥 요즘 뜨는 곳 · 인스타에서 뜨는 가게를 경로에 넣어요")
        pg.evaluate("window.scrollTo({top:0,behavior:'smooth'})"); wait(.8)
        click(pg.locator("#hot-tab"), 1.4)
        scroll(500, 6); wait(.6)
        add = pg.locator("[data-hot-add]")
        click(add.nth(1), 1.0)
        dd = pg.locator("[data-hot-day]")
        if dd.count() and dd.first.is_visible(): click(dd.first, 1.0)
        wait(2.2)

        cap("지도로 보기 · 추천 경로 목록에 구간마다 이동 시간과 교통비가 보여요")
        pg.evaluate("window.scrollTo({top:0})"); wait(.6)
        click(pg.locator("#map-tab"), 2.0)
        click(pg.locator('#map-view [data-mode="route"]'), 2.5)
        side = pg.locator("#map-view .tl-move").first
        if side.count(): point(side); wait(2.5)

        cap("📒 내 여행 기록 · 블로그처럼 여행 이야기를 남겨요")
        click(pg.locator("#route-tab"), 1.0)
        click(pg.locator("#triplog-btn"), 2.5)
        pg.wait_for_selector(".card", timeout=15000); wait(1.4)
        click(pg.locator('a.btn.pri[href="#write"]'), 1.2)
        cap("제목 · 내용 · 스티커 · 테마 색 · 지금 짠 일정을 붙여서 올려요")
        typ(pg.locator("#e-title"), "친구랑 해운대 당일치기 🌊")
        typ(pg.locator("#e-body"), "아침엔 해변 산책, 점심은 근처 맛집! 요즘 뜨는 카페도 들렀어요 ", 45)
        click(pg.locator('.tools [data-cmd="stk"]'), .6); click(pg.locator('[data-stk="🐚"]'), .5); click(pg.locator('[data-stk="☀️"]'), .6)
        click(pg.locator('[data-theme="lime"]'), .8)
        sel = pg.locator("#e-route"); sel.scroll_into_view_if_needed(); point(sel); wait(.4)
        if sel.locator("option").count() > 1: sel.select_option(index=1)
        wait(1.4)
        typ(pg.locator("#e-nick"), "부산여행러")
        click(pg.locator("#e-save"), 2.2)
        cap("올린 글 · 좋아요 · 아래에 경로 카드")
        click(pg.locator('[data-act="like"]'), 1.0)
        scroll(500, 8); wait(1.4)
        cap("다른 사람 글의 길도 '이 길로 일정 가져오기'로 바로 써요")
        click(pg.locator('[data-act="use"]'), 3.5)
        cap("가져온 일정으로 바뀌었어요 · 끝!"); wait(3.0)
        cap(""); wait(.6)
        vid = pg.video.path()
        ctx.close(); b.close()
        print("VIDEO", vid)

run()
