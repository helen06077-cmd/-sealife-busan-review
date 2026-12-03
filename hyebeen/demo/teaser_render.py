import sys,subprocess,imageio_ffmpeg,pathlib
from playwright.sync_api import sync_playwright
SP=pathlib.Path(sys.argv[1]); OUT=sys.argv[2]; FPS=30; only=sys.argv[3:] 
fr=SP/'frames'; fr.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel="chrome",headless=True)
    pg=b.new_page(viewport={"width":1280,"height":720},device_scale_factor=1)
    pg.goto((SP/'stage.html').as_uri()); pg.wait_for_timeout(1500)
    pg.evaluate("document.fonts.ready"); 
    total=pg.evaluate("TOTAL"); n=round(total*FPS); print('total',total,'frames',n)
    idx=[int(x) for x in only] if only else range(n)
    for f in idx:
        pg.evaluate(f"seek({f*1000/FPS})")
        pg.screenshot(path=str(fr/f'f{f:04d}.png'))
    b.close()
if not only:
    subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-framerate',str(FPS),'-i',str(fr/'f%04d.png'),
        '-c:v','libx264','-preset','slow','-crf','18','-pix_fmt','yuv420p','-movflags','+faststart',OUT],check=True)
    print('OK',OUT)
