"""앱 아이콘 만들기(2026-12-17): 인트로와 같은 도트 세계(광안대교 바다 + 세 친구 + 제목 글자).
사용: python -X utf8 tools/make_icon.py
108×108 도트로 한 번 그리고 정수 배로만 키운다 → 어느 화면에서도 도트가 또렷하다. 배경 · 앞 그림을 나눠 안드로이드 적응형 아이콘으로 쓴다."""
import base64, json, re, subprocess, tempfile
from io import BytesIO
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
GAME, RES = ROOT / "web/game", ROOT / "app/src/main/res"
EDGE = r"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
app = (ROOT / "app/src/main/assets/www/index.html").read_text(encoding="utf8")
font = re.search(r'@font-face\{[^}]*Cafe24 Ssurround[^}]*?url\(["\']?([^"\')]+)', app)[1]
if font.startswith("m/"):
    font = "data:font/woff2;base64," + base64.b64encode((ROOT / "app/src/main/assets/www" / font).read_bytes()).decode()
spr = {k: "data:image/png;base64," + base64.b64encode((GAME / "sprites" / f"{k}.png").read_bytes()).decode() for k in ("butter", "haeri", "naru")}
JS = r"""
(async()=>{ const A=ADG_ART,{R,disc,cv,OL,mix}=A, N=108;
  const ff=new FontFace("T",`url(${FONT})`); await ff.load(); document.fonts.add(ff);
  const im={}; for(const k in SPR){ im[k]=new Image(); im[k].src=SPR[k]; await im[k].decode(); }
  /* 배경: 민트 하늘 · 해 · 구름 · 광안대교 · 바다 */
  const HZ=62, t=A.SKY.am, bg=cv(N,N,g=>{
    const sky=["#4fc0b8","#6fcfc6","#93ddd2","#b9ebdd","#dcf5e6","#fff3cf"], b=HZ/6; sky.forEach((c,i)=>R(g,c,0,i*b,N,b+1)); sky.forEach((c,i)=>{ if(i) for(let y=-2;y<2;y++) for(let x=0;x<N;x++) if((x+y+8)%2===0) R(g,y<0?c:sky[i-1],x,i*b+y,1,1); });
    [[15,.35],[12,.5]].forEach(([r,a])=>{ g.globalAlpha=a; disc(g,"#fff3b0",66,29,r,r); }); g.globalAlpha=1; disc(g,"#ffc93f",66,29,9,9); disc(g,"#ffe78a",65,28,7,7);
    for(let x=0;x<N;x++){ const y=9+5*Math.sin(x*.07+1)+3*Math.sin(x*.17); R(g,"#8fd3b8",x,HZ-y,1,y+1); }
    ["#58c6cf","#3fb3c6","#2f9cb8","#2685a5"].forEach((c,i)=>{ const y=HZ+46*[0,.14,.36,.64][i]; R(g,c,0,y,N,N-y); if(i) for(let x=i%2;x<N;x+=2) R(g,["#58c6cf","#3fb3c6","#2f9cb8"][i-1],x,y,1,1); });
    for(let i=0;i<34;i++) R(g,"#d4f8f8",(i*37+5)%N,HZ+4+(i*13)%42,3+i%3,1);
  });
  /* 다리는 뒤 배경에 함께 둔다 */
  { const g=bg.getContext("2d"), dk=HZ-7, T1=28,T2=80, top=27, mid=54, W="#fffaf0", D="#5b8f9c";
    const cy=x=>x<T1?top+(dk-top)*Math.pow((T1-x)/26,1.2):x>T2?top+(dk-top)*Math.pow((x-T2)/26,1.2):dk-4-(dk-4-top)*Math.pow((x-mid)/(T2-mid),2);
    for(let x=0;x<N;x++){ const y=Math.round(cy(x)); if(y<dk){ if(x%5===0) R(g,"#e8f4ee",x,y,1,dk-y); R(g,D,x,y+1,1,1); R(g,W,x,y,1,2); } }
    [T1,T2].forEach(x=>{ R(g,D,x-4,top-4,9,HZ-top+8); R(g,W,x-3,top-3,3,HZ-top+6); R(g,W,x+1,top-3,3,HZ-top+6); [2,14,26].forEach(d=>R(g,W,x-3,top+d,7,3)); });
    R(g,D,0,dk-1,N,7); R(g,W,0,dk,N,3); R(g,"#cfe0dd",0,dk+3,N,2); }
  /* 앞: 바닷길 + 세 친구 + 제목 */
  const text=(g,s,cx,cy,px)=>{ const raw=cv(N,40,q=>{ q.font=`700 ${px}px T`; q.textAlign="center"; q.textBaseline="middle"; q.fillText(s,cx,20); }), P=raw.getContext("2d").getImageData(0,0,N,40).data, on=(x,y)=>x>=0&&y>=0&&x<N&&y<40&&P[(y*N+x)*4+3]>118, oy=cy-20;
    for(let y=0;y<40;y++) for(let x=0;x<N;x++) if(!on(x,y)){ let a=0; for(let j=-2;j<=3&&!a;j++) for(let i=-2;i<=2&&!a;i++) if(Math.abs(i)+Math.abs(j)<4&&on(x-i,y-j)) a=1; if(a) R(g,"#3b1a0a",x,y+oy,1,1); }
    for(let y=0;y<40;y++) for(let x=0;x<N;x++) if(on(x,y)){ const k=(y-20)/px+.5; R(g,!on(x,y-1)?"#fffbe0":k<.35?"#fff3b0":k<.6?"#ffdf6b":k<.8?"#ffbf45":"#f5952e",x,y+oy,1,1); } };
  const outline=(s,n)=>cv(44,44,q=>{ const o=cv(40,40,z=>{ z.drawImage(im[s],n*40,0,40,40,0,0,40,40); z.globalCompositeOperation="source-in"; z.fillStyle="#fffaf0"; z.fillRect(0,0,40,40); }); for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) q.drawImage(o,2+i,2+j); q.drawImage(im[s],n*40,0,40,40,2,2,40,40); });
  const trio=(g,out)=>{ [["butter",38,80,9,0],["naru",69,80,9,0],["haeri",54,87,0,0]].forEach(([k,x,y,n,f])=>{ g.globalAlpha=.3; disc(g,"#1b3a4a",x,y,12,3); g.globalAlpha=1; g.save(); if(f){ g.translate(x*2,0); g.scale(-1,1);} g.drawImage(outline(k,n),x-22,y-40); g.restore(); }); };
  const fg=cv(N,N,g=>{ trio(g); text(g,"어데GO",54,37,14); });
  const splash=cv(N,N,g=>{ trio(g); text(g,"어데GO",54,37,14); });
  /* 한 가지 색 아이콘(안드로이드 13 테마 아이콘): 해리 얼굴 모양만 */
  const mono=cv(N,N,g=>{ const q=cv(40,40,z=>z.drawImage(im.haeri,0,0,40,40,0,0,40,40)), d=q.getContext("2d").getImageData(0,0,40,40).data; for(let y=0;y<40;y++) for(let x=0;x<40;x++){ const i=(y*40+x)*4; if(d[i+3]>100 && d[i]+d[i+1]+d[i+2]<720){ R(g,"#000",x+34,y+35,1,1); } } });
  document.title="ok"; const o=document.createElement("pre"); o.id="out"; o.textContent=JSON.stringify({bg:bg.toDataURL(),fg:fg.toDataURL(),splash:splash.toDataURL(),mono:mono.toDataURL()}); document.body.appendChild(o);
})();"""
with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as d:
    h = Path(d) / "i.html"
    h.write_text(f'<!doctype html><meta charset="utf-8"><body><script>{(GAME / "art.js").read_text(encoding="utf8")}\nconst SPR={json.dumps(spr)},FONT={json.dumps(font)};{JS}</script>', encoding="utf8")
    out = subprocess.run([EDGE, "--headless=new", "--user-data-dir=" + d + "/u", "--virtual-time-budget=9000", "--dump-dom", h.as_uri()], capture_output=True, timeout=90).stdout.decode("utf8", "ignore")
m = re.search(r'<pre id="out">(.*?)</pre>', out, re.S)
if not m:
    raise SystemExit("[멈춤] 아이콘 그림을 받지 못했다")
L = {k: Image.open(BytesIO(base64.b64decode(v.split(",")[1]))).convert("RGBA") for k, v in json.loads(m[1].replace("&quot;", '"').replace("&amp;", "&")).items()}
big = lambda im, n: im.resize((n, n), Image.NEAREST)
for dens, n in (("mdpi", 108), ("xhdpi", 216), ("xxhdpi", 324), ("xxxhdpi", 432)):
    o = RES / f"drawable-{dens}"; o.mkdir(exist_ok=True)
    for name, k in (("ic_launcher_bg", "bg"), ("ic_launcher_fg", "fg"), ("ic_launcher_mono", "mono"), ("ic_fg", "splash")):
        big(L[k], n).save(o / f"{name}.png", optimize=True)
full = Image.alpha_composite(L["bg"], L["fg"]).crop((18, 18, 90, 90))
big(full, 720).resize((512, 512), Image.BOX).convert("RGB").save(GAME / "icon-512.png", optimize=True)   # 스토어용
full.resize((216, 216), Image.NEAREST).resize((192, 192), Image.LANCZOS).convert("RGB").save(GAME / "icon-192.png", optimize=True)
(RES / "mipmap-anydpi/ic_launcher.xml").write_text("""<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@drawable/ic_launcher_bg" />
    <foreground android:drawable="@drawable/ic_launcher_fg" />
    <monochrome android:drawable="@drawable/ic_launcher_mono" />
</adaptive-icon>
""", encoding="utf8", newline="\n")
# 미리 보기: 둥근 사각형 · 동그라미 · 실제 크기
from PIL import ImageDraw
pv = Image.new("RGB", (1000, 460), "#e9eef0"); f = big(full, 360)
for x, r in ((30, 84), (420, 180)):
    k = Image.new("L", (360, 360)); ImageDraw.Draw(k).rounded_rectangle((0, 0, 359, 359), r, fill=255); pv.paste(f, (x, 50), k)
for y, n in ((50, 144), (230, 96), (360, 48)):
    k = Image.new("L", (n * 4, n * 4)); ImageDraw.Draw(k).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill=255); pv.paste(big(full, n * 4).resize((n, n), Image.LANCZOS), (820, y), k.resize((n, n), Image.LANCZOS))
pv.save(ROOT / "build/icon-preview.png")
print("ok")
