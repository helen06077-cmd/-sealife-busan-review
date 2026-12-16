import re,html,json,subprocess,time,os
h=html.unescape(open('kc/idx.html',encoding='utf8').read())
L={a:re.sub(r'\s+',' ',re.sub(r'<[^>]+>',' ',b)).strip() for a,b in re.findall(r'<a[^>]+href="/citybus/route/(BSB\d+)/contents\.html"[^>]*>(.*?)</a>',h,flags=re.S)}
city=set('2 3 5-1 6 7 8 9 11 16 20 22 24 27 31 36 38 39 40 42 43 55 58 58-1 58-2 63 70 73 82 85 87 88(A) 88-1A 90 96 96-1 99 100 100-1 101 103 107 113 115-1 131 133 138 138-1 139 141 148 161 168 171 172 179 180 181 182 183 184 185 186 187 188 189 189-1 190 200 203 302 307 338 508 520 1001 1002 1003 3001 3003 3006 3007 3008'.split())
out={}
for k,t in L.items():
    m=re.match(r'(일반|마을)버스 (.+?)번? (\S.*) ~ (.*)$',t)
    if not m: print('?',t);continue
    ty,no,a,b=m.groups()
    if ty=='일반' and no not in city: continue
    if ty=='마을' and not re.match('사하구|서구|중구|해운대구|기장군|금정구|영도구|동구|부산진구|남구|북구|사상구|강서구1$|강서구1-1|강서구20|연제구',no): continue
    f=f'kc/{k}.json'
    if not os.path.exists(f):
        r=subprocess.run(['curl','-s','-m','30',f'https://info.koreacharts.com/citybus/route/{k}/contents.html'],capture_output=True).stdout.decode('utf8','replace')
        x=re.search(r'data-stations="(\[.*?\])"',r,flags=re.S)
        if not x: print('없음',t); time.sleep(1.2); continue
        open(f,'w',encoding='utf8').write(html.unescape(x[1])); time.sleep(1.2)
    out[k]={'no':no,'ty':ty,'a':a,'b':b,'st':[[s['nodeOrd'],s['nodeId'],s['nodeNm'],float(s['gpsLati']),float(s['gpsLong'])] for s in json.load(open(f,encoding='utf8'))]}
json.dump(out,open('routes.json','w',encoding='utf8'),ensure_ascii=False); print(len(out),'노선',sum(len(x['st']) for x in out.values()),'정류장')
