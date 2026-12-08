"""v51 15초 티저: 시연 영상에서 장면을 골라 빠르게 잇고 큰 자막을 얹는다.
실행: python make_teaser.py <ffmpeg.exe> <원본 시연 영상> <저장할 mp4>   (이 폴더에 f.ttf 필요)"""
import sys, subprocess, pathlib

FF, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
HERE = pathlib.Path(__file__).parent
# (시작초, 원본 길이, 결과 길이, 자막)
SEG = [
    (0.8, 2.0, 2.0, "이번 주말, 부산 어디 가지?"),
    (8.0, 18.0, 2.5, "몇 번만 고르면 일정이 뚝딱"),
    (31.0, 11.0, 2.5, "끌어서 바꾸고 · ＋로 넣고 · ×로 빼고"),
    (47.0, 8.0, 2.0, "요즘 뜨는 인스타 핫플도 내 경로에"),
    (60.0, 8.0, 2.0, "지도 위 길과 이동 시간까지 한눈에"),
    (92.0, 8.0, 2.0, "여행 이야기는 블로그처럼 남기고 나누기"),
]
END = (3.2, 2.0, "부산 여행 코스, 고르면 짜 줘요", "어데GO")
BAND = 118

def txt(name, s):
    (HERE / name).write_text(s, encoding="utf-8"); return name

def caption(file, size, y, t0=0.05):
    return (f"drawtext=fontfile=f.ttf:textfile={file}:fontsize={size}:fontcolor=white:"
            f"x=(w-tw)/2:y={y}:alpha='min(1,max(0,(t-{t0})/0.22))'")

args, chains = [FF, "-hide_banner", "-loglevel", "error", "-y"], []
for i, (ss, ln, d, cap) in enumerate(SEG):
    args += ["-ss", str(ss), "-t", str(ln), "-i", SRC]
    k = ln / d
    chains.append(
        f"[{i}:v]setpts=(PTS-STARTPTS)/{k:.4f},fps=30,crop=1280:720:0:40,trim=duration={d},setpts=PTS-STARTPTS,"
        f"drawbox=x=0:y=ih-{BAND}:w=iw:h={BAND}:color=0x281c12@0.82:t=fill,"
        f"drawbox=x=0:y=ih-{BAND}:w=iw:h=6:color=0xb4e07a:t=fill,"
        + caption(txt(f"c{i}.txt", cap), 46, f"h-{BAND}+38") + f"[v{i}]")
n = len(SEG)
ss, d, l1, l2 = END
args += ["-ss", str(ss), "-t", "0.2", "-i", SRC]
chains.append(
    f"[{n}:v]trim=end_frame=1,setpts=PTS-STARTPTS,fps=30,crop=1280:720:0:40,tpad=stop_mode=clone:stop_duration={d},trim=duration={d},"
    f"drawbox=x=0:y=ih-{BAND+40}:w=iw:h={BAND+40}:color=0x281c12@0.86:t=fill,"
    f"drawbox=x=0:y=ih-{BAND+40}:w=iw:h=6:color=0xb4e07a:t=fill,"
    + caption(txt("e1.txt", l1), 50, f"h-{BAND+40}+30") + ","
    + caption(txt("e2.txt", l2), 32, f"h-{BAND+40}+102", 0.35)
    + f",fade=t=out:st={d-0.45}:d=0.45[v{n}]")
chains.append("".join(f"[v{i}]" for i in range(n + 1)) + f"concat=n={n+1}:v=1:a=0,fade=t=in:st=0:d=0.3[out]")
(HERE / "graph.txt").write_text(";\n".join(chains), encoding="utf-8")
args += ["-/filter_complex", "graph.txt", "-map", "[out]", "-c:v", "libx264", "-preset", "slow", "-crf", "20",
         "-pix_fmt", "yuv420p", "-movflags", "+faststart", OUT]
subprocess.run(args, cwd=HERE, check=True)
print("OK", OUT)
