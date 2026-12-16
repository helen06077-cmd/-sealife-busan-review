"""팀 도트 마스코트 3종(해리 · 버터 · 나루) → 게임용 걷기 그림.
사용: python -X utf8 tools/make_sprites.py   → web/game/sprites/{haeri,butter,naru}.png (가로로 프레임 10칸)
한 칸 40×40, 투명 바탕, 발바닥은 늘 같은 줄(y=38). 프레임마다 낱장도 sprites/frames/에 둔다.
  0 서기 · 1 왼발 · 2 서기 · 3 오른발 · 4 눈 감기 · 5 말하기 · 6 뒤 서기 · 7 뒤 왼발 · 8 뒤 오른발 · 9 신남
글자 그림은 '미니홈피 픽셀 마스코트 3종.png'를 원래 도트 크기(약 30×34)로 되돌린 것이다."""
from pathlib import Path
from PIL import Image

OUT = Path(__file__).resolve().parent.parent / "web/game/sprites"
C = 40
HAERI = """
..........aaa...............
........aa..aa..............
........aa...aaa............
........aaaa..aa............
.........aa...aa............
.............aa.............
...........aaaaaaa..........
.........aa##a####aa........
........a###########a.......
.......a#############a......
.......a##############a.....
......a###############a.aaa.
..aaa.a####a##a##a####aaaca.
.abbbaa#dd###aea###dd#aacca.
abbbbba#dd###aea###dd#acca..
abbbbbba######a######acaaaa.
abbbbbb#aa#########aaacaccca
aabbbbb#adaaaaaaaaacccaaacca
.abbbb##ada#acccccccaa##aaaa
.aabbb##ada##acccccaaa###a..
..aaba###ada##aaccaada###a..
...aaa###ada###aa#da##bbba..
....a#####ada#####ada#bbbba.
....a######adaaaaada##bbbbba
....a#######adddddaa##bbbbba
....ab#######addaadd##abbbba
....ab#######ada#add###abbba
.....a#######addaadd####aaa.
.....abb#####addddda####a...
......abbb####aaaaa####a....
.......aaa###########aa.....
........aaaaa#####aaaa......
........aeeeaaaaaaeea.......
........aeeea...aeeea.......
........aaeaa...aaeaa.......
.........aaa.....aaa........"""
BUTTER = """
.......bbbb....bbbb...........
......bbcccb..bccccbb..bbbbb..
.....bb###ccbbc####cbbbccccbb.
.....b#########bb###cc####ccbb
.....b########baa##########ccb
.....b########bab##########ccb
.....bc###aaaabbaaaa#######ccb
.....bc#aaaaaaaaaaaaaa####cccb
.....b#aaaaiaaaaaaaaaaa###ccb.
.bbb.b#aeeaaabbbaaiaaaa##ccbb.
bbaabb#aeeaaab#baaaaeea##ccb..
baaaabbaaaaaabebaaaaeea##ccb..
baaaaabaaaaaaabaaaaaaaa##ccb..
bbaaaabbaaaaaaaaaaaaaa###ccb..
.baaaaabddaaaaaaaaaaaadddccb..
..baaaa#ddddddddddddddd#abbb..
...bbb####dfffffffdd###aaaabb.
....bc#####dfffffd####baaaaabb
...bb#######dfffd#####baaaaaab
...bc##cc####dfd######bbaaabbb
...b###cc#####d####cc##bbaaab.
...b###############c###cbbbb..
...b###################ccb....
...bc####cc###cc####c##ccbbbb.
...bc####c####c####cc##ccbaaab
...bcc#############c###ccbaaab
....bb################cbbaaab.
.....bbbbbbbbbbbbbbbbbbb.bbbb.
........bbggbb.bbggbb.........
.......bbgggb..bbgggb.........
.......bbbgbb..bbbgbb.........
.........bbb.....bbb.........."""
NARU = """
................bbbb..............
...............beeeeb.............
..............beeeeeb.............
..............beeeeeb.............
.........bbbbbbbbbbbb.............
.......bb##########bbb............
......b###############bb..........
.....b##################b.........
....b####################b........
...bdd####b######b#####dddb.......
..b#dd####b#b##b#b####ddd#b.......
..b#####hh###bb####hh######b......
..bd#####################ddb......
.b#ddd#################ddd#b......
.b#####bb###bb###bb#########b.....
bbd####aalbbaabbbaab######ddb.bbb.
bddd###aaafaaafaaaab####ddddbbeeeb
b####bbbaafaaafahhabbb######bbeeeb
b###b###bafaaafahhb###b#####beeeeb
b#aa####bafaaafaaab####aaa##beeeb.
baaa###baafaaafaaaabb##aaaaabeeb..
baaaabbabafabbbaabbaab#aaaabbeeb..
baaaaaaaabbbaaabbcbaabbbbbbcbeeeb.
.baaaaaaaaaaaaaaabccbcccccbbbeeeeb
.bfaaaaaaaaaaaaaaabcbbbbbcbbbeeeeb
..bfaaaaaaaaaaaaaaabccbhbccbbbeeeb
...bffaaaaaaaaaaaaaabccccccb..bbb.
....bbffaaaaaaaaaaaabccccb........
.....bbbbaaaaaaaaabbbbbbb.........
......b###bbbbbbbb###b............
......b####b....b####b............
.......bbbb......bbbb............."""
PAL = {
    "haeri": dict(zip("#abcde", ["fbf6f0", "251d1d", "c7c1c7", "a1e5c8", "fd8171", "fcc048"])),
    "butter": dict(zip("#abcdefgi", ["fcc14d", "fcebd3", "2f180c", "d6721c", "011b5f", "fc7e69", "134fcf", "fd8c1e", "14100e"])),
    "naru": dict(zip("#abcdefhl", ["85cbf8", "f9f2ed", "231b1c", "fbe972", "263d76", "447dc7", "d5d0d3", "fd8b7f", "f9f2ed"])),
}
# feet: 발이 시작하는 줄과 왼발 · 오른발 칸, limb: 걸을 때 살짝 흔들리는 곳(날개 · 손 · 꼬리)
CFG = {
    "haeri": dict(src=HAERI, top=32, feet=((8, 12), (16, 20)), limb=[(0, 11, 6, 20)], dx=6),
    "butter": dict(src=BUTTER, top=28, feet=((7, 13), (15, 20)), limb=[(0, 8, 5, 14), (24, 22, 29, 27)], dx=5),
    "naru": dict(src=NARU, top=29, feet=((6, 11), (16, 21)), limb=[(29, 14, 33, 26)], dx=4),
}


def sub(rows, edits):
    rows = [list(r) for r in rows]
    for y, x, t in edits:
        for i, c in enumerate(t):
            if c != " ":
                rows[y][x + i] = c
    return ["".join(r) for r in rows]


def face(name, rows, kind):
    if name == "haeri":
        if kind == "blink": return sub(rows, [(12, 11, "#"), (12, 17, "#"), (13, 10, "aa"), (13, 17, "aa")])
        if kind == "talk": return sub(rows, [(14, 13, "ada"), (15, 13, "aea"), (16, 14, "a")])
        if kind == "happy": return sub(rows, [(11, 11, "a"), (12, 10, "a#a"), (11, 17, "a"), (12, 16, "a#a")])
    if name == "butter":
        if kind == "blink": return sub(rows, [(8, 11, "a"), (9, 18, "a"), (9, 10, "bb"), (9, 18, "bb")])
        if kind == "talk": return sub(rows, [(11, 13, "bbb"), (12, 14, "a")])
        if kind == "happy": return sub(rows, [(8, 11, "b"), (9, 10, "b"), (9, 12, "b"), (9, 18, "b"), (8, 18, "b"), (9, 17, "b"), (9, 19, "b"), (9, 18, "a")])
    if name == "naru":
        if kind == "blink": return sub(rows, [(9, 10, "#"), (9, 17, "#"), (10, 9, "bb"), (10, 17, "bb")])
        if kind == "talk": return sub(rows, [(11, 12, "bhhb"), (12, 13, "bb")])
        if kind == "happy": return sub(rows, [(9, 10, "b"), (10, 9, "b#b"), (9, 17, "b"), (10, 16, "b#b")])
    return rows


def back(name, rows):
    """뒷모습: 얼굴과 앞에 든 것을 몸 색으로 덮는다"""
    g = [list(r) for r in rows]
    def fill(x0, y0, x1, y1, f):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if g[y][x] != ".": g[y][x] = f(x, y, g[y][x])
    if name == "haeri":
        fill(7, 12, 20, 15, lambda x, y, c: "#")
        fill(8, 18, 20, 27, lambda x, y, c: "#")
        fill(11, 18, 20, 30, lambda x, y, c: "#")
        for i, y in enumerate(range(18, 29)): g[y][19 - i] = "d"; g[y][min(20, 20 - i)] = "d"     # 어깨끈이 등을 가로지른다
        for x in range(9, 20): g[17][x] = "c"; g[18][x] = "c" if 11 < x < 18 else g[18][x]
    elif name == "butter":
        fill(7, 4, 22, 13, lambda x, y, c: "#")
        for y in range(5, 14): g[y][7] = "#"
        for x in (9, 10, 16): g[8][x] = "c"; g[9][x] = "c"
    else:
        fill(6, 9, 21, 12, lambda x, y, c: c if c == "d" else "#")
        fill(3, 14, 22, 18, lambda x, y, c: c if c == "d" else "#")
        fill(4, 19, 22, 21, lambda x, y, c: "a" if y > 19 else "#")
        fill(1, 22, 18, 22, lambda x, y, c: "a")
        for y in range(4, 15): g[y][13] = "e"; g[y][14] = "e"     # 등지느러미 줄
        g[4][13] = g[4][14] = "b"
    return ["".join(r) for r in g]


def draw(name, rows, step=0):
    """step 0 서기 · 1 왼발 들기 · 2 오른발 들기"""
    c, pal = CFG[name], PAL[name]
    im = Image.new("RGBA", (C, C)); px = im.load()
    H = len(rows); oy = 39 - H; ox = c["dx"]
    def put(x, y, ch):
        if ch != "." and 0 <= x < C and 0 <= y < C:
            h = pal[ch]; px[x, y] = (int(h[:2], 16), int(h[2:4], 16), int(h[4:], 16), 255)
    def infoot(x, y): return y >= c["top"] and any(a <= x <= b for a, b in c["feet"])
    up = 1 if step else 0
    for k, (a, b) in enumerate(c["feet"]):
        lift = 3 if step == k + 1 else 0
        for y in range(c["top"], H):
            for x in range(a, b + 1): put(ox + x, oy + y - lift, rows[y][x])
        if step and not lift:
            for x in range(a, b + 1): put(ox + x, oy + c["top"] - 1, rows[c["top"]][x])
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if infoot(x, y): continue
            d = up
            if step and any(x0 <= x <= x1 and y0 <= y <= y1 for x0, y0, x1, y1 in c["limb"]): d = up + (1 if step == 1 else -1)
            if d != up: put(ox + x, oy + y - up, ch)   # 흔들린 날개와 몸 사이가 비지 않게 제자리에도 한 번
            put(ox + x, oy + y - d, ch)
    return im


(OUT / "frames").mkdir(parents=True, exist_ok=True)
for name, c in CFG.items():
    rows = c["src"].strip("\n").split("\n"); w = max(map(len, rows)); rows = [r.ljust(w, ".") for r in rows]
    bk = back(name, rows)
    fr = [draw(name, rows), draw(name, rows, 1), draw(name, rows), draw(name, rows, 2), draw(name, face(name, rows, "blink")),
          draw(name, face(name, rows, "talk")), draw(name, bk), draw(name, bk, 1), draw(name, bk, 2), draw(name, face(name, rows, "happy"), 0)]
    sh = Image.new("RGBA", (C * len(fr), C))
    for i, f in enumerate(fr):
        sh.paste(f, (i * C, 0))
        f.save(OUT / "frames" / f"{name}_{i}.png")
    sh.save(OUT / f"{name}.png", optimize=True)
print("ok")
