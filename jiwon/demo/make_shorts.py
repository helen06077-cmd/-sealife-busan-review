"""어데GO 세로 쇼츠 (1080x1920): 캐릭터가 핵심 기능 3개를 소개.
실행: python make_shorts.py <ffmpeg.exe> <휴대폰 녹화 webm> <캐릭터 png 폴더> <저장할 mp4>"""
import sys, json, subprocess, pathlib
from playwright.sync_api import sync_playwright

FF, REC, CHARS, OUT = sys.argv[1], sys.argv[2], pathlib.Path(sys.argv[3]).resolve(), sys.argv[4]
HERE = pathlib.Path(__file__).parent.resolve(); PNG = HERE / "png"; PNG.mkdir(exist_ok=True)
W, H = 1080, 1920
CX, CY, CW, CH = 160, 250, 760, 1247          # 앱 화면 자리
XF = 0.45                                      # 장면 사이 겹침(초)

# 장면: (녹화 시작, 녹화 끝, 장면 길이, 머리 칩, 제목, 캐릭터 이미지, 이름, 이름 색, 말풍선 두 줄)
SC = [
    (1.8, 5.25, 3.6, "어데GO", "부산 여행, 어디 GO?", "komi-wave", "버터", "#f2a93b", "안녕! 부산 여행 짜는 법<br>우리가 알려 줄게"),
    (7.89, 22.6, 8.0, "핵심 기능 1", "고르기만 하면 일정 완성", "morae-map", "해리", "#5fc3a0", "누구랑·언제·뭐 볼지만<br>고르면 길을 짜 줘요!"),
    (22.6, 28.44, 6.2, "핵심 기능 2", "끌어서 순서 바꾸기", "komi-walk", "버터", "#f2a93b", "가고 싶은 순서대로<br>쭉 끌어다 놓으면 끝!"),
    (30.04, 38.87, 7.6, "핵심 기능 3", "요즘 뜨는 핫플 넣기", "pado-phone", "나루", "#4fa6e0", "인스타에서 뜨는 곳도<br>내 일정에 쏙 넣어요"),
]
OUTRO = 3.6

FONT = '<link href="https://fonts.googleapis.com/css2?family=Jua&display=swap" rel="stylesheet">'
BASE = "*{margin:0;box-sizing:border-box}html,body{background:transparent;font-family:'Jua','Malgun Gothic',sans-serif;color:#2f2418}"

def shot(pg, html, name, w=W, h=H, transparent=True):
    pg.set_viewport_size({"width": w, "height": h})
    pg.set_content(f"<!doctype html><meta charset=utf-8>{FONT}<style>{BASE}</style>{html}")
    pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(300)
    pg.screenshot(path=str(PNG / name), omit_background=transparent)

SKY = ("background:linear-gradient(180deg,#bfe6f6 0%,#dff3fb 46%,#f3fbfd 70%,#fbefd2 86%,#f6e1b4 100%);")
DOTS = "".join(f'<i style="position:absolute;left:{x}px;top:{y}px;width:{s}px;height:{s}px;border-radius:50%;background:#fff;opacity:.7"></i>'
               for x, y, s in [(70,330,26),(990,420,18),(40,900,14),(1020,1080,22),(90,1420,18),(980,1500,14)])

def frame_html():
    return f"""<div style="position:relative;width:{W}px;height:{H}px;{SKY}overflow:hidden">
<div style="position:absolute;right:-80px;top:-80px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,#ffe27a 0 55%,#ffd25a 56% 100%);opacity:.95"></div>
{DOTS}</div>
<div style="position:absolute;left:{CX}px;top:{CY}px;width:{CW}px;height:{CH}px;border-radius:46px;box-shadow:0 0 0 12px #fff,0 18px 40px 12px rgba(47,36,24,.22);background:#000" id="hole"></div>"""

def header_html(chip, title):
    return f"""<div style="position:absolute;left:0;right:0;top:58px;text-align:center">
<span style="display:inline-block;padding:10px 26px;border-radius:999px;background:linear-gradient(#d4f0a2,#b4e07a);font-size:34px;box-shadow:0 3px 0 #8fc35a">{chip}</span>
<div style="margin-top:16px;font-size:70px;letter-spacing:-1px;text-shadow:0 3px 0 #fff">{title}</div></div>"""

def bubble_html(name, color, text):
    return f"""<div style="position:absolute;left:24px;top:30px;width:660px;padding:34px 36px 30px;border-radius:40px;background:#fff;border:5px solid #2f2418;box-shadow:0 8px 0 rgba(47,36,24,.18);font-size:46px;line-height:1.32">
<span style="position:absolute;left:30px;top:-30px;padding:6px 22px;border-radius:999px;background:{color};color:#fff;font-size:32px;border:4px solid #2f2418">{name}</span>{text}
<i style="position:absolute;left:-34px;top:96px;width:0;height:0;border:22px solid transparent;border-right:34px solid #2f2418"></i>
<i style="position:absolute;left:-23px;top:101px;width:0;height:0;border:17px solid transparent;border-right:26px solid #fff"></i></div>"""

def outro_html():
    return f"""<div style="position:relative;width:{W}px;height:{H}px;{SKY}overflow:hidden;text-align:center">
<div style="position:absolute;right:-80px;top:-80px;width:300px;height:300px;border-radius:50%;background:radial-gradient(circle,#ffe27a 0 55%,#ffd25a 56% 100%)"></div>{DOTS}
<div style="position:absolute;left:0;right:0;top:330px;font-size:190px;color:#ff8a3d;-webkit-text-stroke:10px #2f2418;paint-order:stroke fill;text-shadow:0 12px 0 #2f2418;letter-spacing:4px">어데GO</div>
<div style="position:absolute;left:0;right:0;top:640px;font-size:60px">부산 여행 코스,<br>고르면 짜 줘요</div>
<div style="position:absolute;left:290px;right:290px;top:1520px;padding:18px 0;border-radius:999px;background:linear-gradient(#d4f0a2,#b4e07a);font-size:44px;box-shadow:0 5px 0 #8fc35a">지금 바로 짜 보기 →</div></div>"""

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True); pg = b.new_page()
    # 바깥 틀: 앱 자리를 검정으로 칠한 뒤 colorkey 대신 직접 뚫는다
    shot(pg, frame_html(), "frame_full.png", transparent=False)
    for i, s in enumerate(SC):
        shot(pg, header_html(s[3], s[4]), f"head{i}.png")
        shot(pg, bubble_html(s[6], s[7], s[8]), f"bub{i}.png", 720, 300)
    shot(pg, outro_html(), "outro.png", transparent=False)
    b.close()

def ff(*a): subprocess.run([FF, "-hide_banner", "-loglevel", "error", "-y", *a], cwd=HERE, check=True)

# 둥근 구멍 마스크 (흰 둥근 사각형 = 앱 보이는 곳)
ff("-f", "lavfi", "-i", f"color=black:s={W}x{H}", "-f", "lavfi", "-i", f"color=white:s={CW}x{CH}",
   "-filter_complex", f"[1]format=gray,geq=lum='if(gt(abs(X-{CW}/2)-({CW}/2-46),0)*gt(abs(Y-{CH}/2)-({CH}/2-46),0),"
   f"if(lte(hypot(abs(X-{CW}/2)-({CW}/2-46),abs(Y-{CH}/2)-({CH}/2-46)),46),255,0),255)'[r];[0]format=gray[b];[b][r]overlay={CX}:{CY}",
   "-frames:v", "1", "png/hole.png")
# 틀 = 배경에서 구멍만 투명하게
ff("-i", "png/frame_full.png", "-i", "png/hole.png", "-filter_complex", "[1]negate,format=gray[m];[0]format=rgba[f];[f][m]alphamerge",
   "-frames:v", "1", "png/frame.png")

parts = []
for i, (a, z, d, chip, title, ch, name, col, txt) in enumerate(SC):
    k = (z - a) / (d - 0.6)                      # 끝에 0.6초 멈춤
    out = f"sc{i}.mp4"; parts.append((out, d))
    g = (f"[0]setpts=(PTS-STARTPTS)/{k:.4f},fps=30,scale={CW}:{CH},tpad=stop_mode=clone:stop_duration=2,trim=duration={d}[app];"
         f"[1]scale={W}:{H}[bg];[bg][app]overlay={CX}:{CY}[v0];[v0][2]overlay=0:0[v1];"
         f"[v1][3]overlay=0:0:shortest=1[v2];"
         f"[4]scale=-1:330,format=rgba,fade=t=in:st=0.15:d=0.3:alpha=1[ch];"
         f"[v2][ch]overlay=x=24:y='1555+10*sin(2*PI*t/1.2)':shortest=1[v3];"
         f"[5]format=rgba,fade=t=in:st=0.35:d=0.3:alpha=1[bu];"
         f"[v3][bu]overlay=x=330:y='1560+max(0,40*(1-(t-0.35)/0.3))':shortest=1,trim=duration={d},format=yuv420p[out]")
    ff("-ss", str(a), "-t", str(z - a), "-i", REC,
       "-loop", "1", "-t", str(d), "-i", "png/frame_full.png",
       "-loop", "1", "-t", str(d), "-i", "png/frame.png",
       "-loop", "1", "-t", str(d), "-i", f"png/head{i}.png",
       "-loop", "1", "-t", str(d), "-i", str(CHARS / f"{ch}.png"),
       "-loop", "1", "-t", str(d), "-i", f"png/bub{i}.png",
       "-filter_complex", g, "-map", "[out]", "-r", "30", "-c:v", "libx264", "-crf", "16", "-preset", "medium", out)

# 마무리: 세 친구가 통통
cs = [("morae-cheer", 150, 0.0), ("komi-cheer", 400, 0.35), ("pado-hum", 650, 0.7)]
g = "[0]scale=1080:1920,format=rgba[bg];"
for j, (c, x, ph) in enumerate(cs):
    g += f"[{j+1}]scale=-1:300,format=rgba,fade=t=in:st={0.1+ph/2}:d=0.3:alpha=1[c{j}];"
prev = "bg"
for j, (c, x, ph) in enumerate(cs):
    g += f"[{prev}][c{j}]overlay=x={x}:y='1040+14*sin(2*PI*(t+{ph})/0.9)':shortest=1[o{j}];"; prev = f"o{j}"
g += f"[{prev}]fade=t=out:st={OUTRO-0.5}:d=0.5,format=yuv420p[out]"
args = ["-loop", "1", "-t", str(OUTRO), "-i", "png/outro.png"]
for c, _, _ in cs: args += ["-loop", "1", "-t", str(OUTRO), "-i", str(CHARS / f"{c}.png")]
ff(*args, "-filter_complex", g, "-map", "[out]", "-r", "30", "-c:v", "libx264", "-crf", "16", "sc9.mp4")
parts.append(("sc9.mp4", OUTRO))

# 장면 잇기 (부드럽게 겹치기)
args, g, off, prev = [], "", 0.0, "0:v"
for i, (f, d) in enumerate(parts): args += ["-i", f]
for i in range(1, len(parts)):
    off += parts[i-1][1] - XF
    lab = f"x{i}"; g += f"[{prev}][{i}:v]xfade=transition=fade:duration={XF}:offset={off:.2f}[{lab}];"; prev = lab
g += f"[{prev}]fade=t=in:st=0:d=0.3,format=yuv420p[out]"
ff(*args, "-filter_complex", g, "-map", "[out]", "-c:v", "libx264", "-crf", "20", "-preset", "slow",
   "-movflags", "+faststart", OUT)
print("OK", OUT)
