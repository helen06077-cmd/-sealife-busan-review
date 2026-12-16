import subprocess,re,json,time,os,html
M="https://bus.busan.go.kr/busanBIMS/mobile/webApp/page/busInfo/"
def post(p,**d):
    a=["curl","-s","-m","30","-A","route-data-script","-X","POST",M+p]
    for k,v in d.items(): a+=["--data-urlencode",f"{k}={v}"]
    x=subprocess.run(a,capture_output=True).stdout
    try: return x.decode("utf8")
    except UnicodeDecodeError: return x.decode("cp949","replace")
L=json.load(open("lines.json",encoding="utf8"))
O=json.load(open("bims.json",encoding="utf8")) if os.path.exists("bims.json") else {}
for i,(n,rt) in L.items():
    if i in O or '심야' in n or '아침' in n or '임시' in n: continue
    for t in range(2):
        x=post("busNumbResult.asp",line_id=i,line_name=n)
        if "route_list" in x: break
        time.sleep(5)
    else: print("실패",n,flush=True); continue
    s=re.sub(r"<!--.*?-->","",x,flags=re.S).replace("&nbsp;"," ")
    info=re.sub(r"\s+"," ",re.sub("<[^>]+>"," ",s[s.find('section info round'):s.find('rout_tab')]))
    dirs=[]
    for b in re.split(r'<ul class="route_list',s)[1:]:
        dirs.append([[a,html.unescape(re.sub(r"\s+"," ",m)).strip(),re.sub(r"\s+"," ",g).strip()] for a,m,g in re.findall(r"search_stationinfo\('(\d+)'\);\">(.*?)<span[^>]*>(.*?)</span>",b,flags=re.S)])
    O[i]={"no":n,"rt":rt,"info":info[:400],"dirs":dirs}
    json.dump(O,open("bims.json","w",encoding="utf8"),ensure_ascii=False); time.sleep(1.2)
print("끝",len(O),flush=True)
