import csv,json,re,math,os,glob,html,collections,sys
sys.stdout.reconfigure(encoding="utf8")
B="./"  # 자료를 받아 둔 작업 폴더
CS={r["정류장번호"]:r for r in csv.DictReader(open("dl/stops.csv",encoding="cp949",errors="replace")) if r["정류장번호"].startswith("BSB")}
S=json.load(open("stops_app.json",encoding="utf8"));A=json.load(open("ars_app.json",encoding="utf8"));L,AT=json.load(open("at_app.json",encoding="utf8"))
D=lambda a,b:math.hypot((a[0]-b[0])*111000,(a[1]-b[1])*90800)
n=lambda s:re.sub(r"\(.*?\)|[^가-힣A-Za-z0-9]","",s).lower()
kd=[d for d in glob.glob(B+"*/scratchpad/kc")+["kcx"] if os.path.isdir(d)]
idx=next(p for d in kd for p in [d+"/idx.html"] if os.path.exists(p))
h=html.unescape(open(idx,encoding="utf8").read())
N={}
for a,b in re.findall(r'<a[^>]+href="/citybus/route/(BSB\d+)/contents\.html"[^>]*>(.*?)</a>',h,flags=re.S):
    m=re.match(r'(일반|마을|급행|심야|좌석)\S*버스 (.+?)번? (\S.*) ~ (.*)$',re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',b)).strip())
    if m: N.setdefault(re.sub(r"\s","",m[2]),[]).append(a)
R={}
need={l for k in S if k[0]!='b' and not A.get(k) for l,p in AT.get(k,[])}
miss=[]
for l in need:
    no=L[l][0]
    for rid in N.get(no,[]):
        f=next((d+f"/{rid}.json" for d in kd if os.path.exists(d+f"/{rid}.json")),None)
        if f: R.setdefault(l,[]).append([(s['nodeOrd'],s['nodeId'],s['nodeNm'],(float(s['gpsLati']),float(s['gpsLong']))) for s in json.load(open(f,encoding="utf8"))])
        else: miss.append(rid)
    if no not in N: print("no route page",no)
if __name__=="__main__": print("fetch needed",miss)
def cands(k):
    """노선마다 같은 순번(±2)의 공식 정류장. 이름이 같고 130m 안"""
    out=[]
    for l,p in AT.get(k,[]):
        for st in R.get(l,[]):
            c=[(abs(o-1-p),round(D(S[k][1:3],xy)),i,nm) for o,i,nm,xy in st if D(S[k][1:3],xy)<130 and (n(nm)==n(S[k][0]) or abs(o-1-p)==0)]
            if c: out.append((L[l][0],p,min(c),len(c)))
    return out
def strict(k):
    v=collections.Counter(); ex=collections.Counter()
    for no,p,(dp,dm,i,nm),q in cands(k):
        if dp==0: ex[i]+=1
    return ex
if __name__=="__main__":
    # 검증: 번호를 아는 비-b 정류장
    ok=bad=0; B_=[]
    for k in S:
        if k[0]!='b' and A.get(k):
            e=strict(k)
            if len(e)==1:
                i=next(iter(e)); num=CS.get(i,{}).get("모바일단축번호","")
                if num==A[k]: ok+=1
                else: bad+=1; B_.append((S[k][0],A[k],num,CS.get(i,{}).get("정류장명"),cands(k)[0]))
    print("verify ok",ok,"bad",bad); print(*B_[:15],sep="\n")
    cat=collections.Counter()
    for k in S:
        if k[0]=='b' or A.get(k): continue
        e=strict(k); r=cands(k)
        if not AT.get(k): t="unused"
        elif len(e)==1:
            i=next(iter(e)); num=CS.get(i,{}).get("모바일단축번호",""); t="NUM" if num else "officialblank"
        else: t="ambig" if e else "none"
        cat[t]+=1
        print(t,k,S[k][0],"|",[(a,b,c[0],c[1],c[2][3:],c[3],CS.get(c[2],{}).get("모바일단축번호")) for a,b,c,q in r][:4],"" if r else AT.get(k) and [(L[l][0],p) for l,p in AT[k]])
    print(cat)
