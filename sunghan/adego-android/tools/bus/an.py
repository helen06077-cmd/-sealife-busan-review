import json,math,collections
B=json.load(open('bus.json',encoding='utf8'));R=json.load(open('routes.json',encoding='utf8'))
D=lambda a,b:math.hypot((a[0]-b[0])*111320,(a[1]-b[1])*91000)
S={**B['X'],**B['S']}
P33="석불사,을숙도피크닉광장,회동저수지,황령산전망대,운수사,국보미역 본점,해변짚불곰장어,원조짚불곰장어 기장외가집,카페윤,이터널저니,시랑이랑,국립부산과학관,감천문화마을,봉래산,호천마을,청사포,청사포 다릿돌전망대,장산,해운대수목원,신선대,소막마을,금정산,장림포구,승학산,가덕도 연대봉,죽성드림세트장,아홉산숲,오랑대공원,오시리아 해안산책로,일광해수욕장,임랑해수욕장,장안사,대룡마을".split(',')
idx={l[0]:i for i,l in enumerate(B['L'])}
use=collections.defaultdict(list)
for id,v in B['AT'].items():
    for l,p in v: use[l].append((id,p))
norm=lambda n:n.split('(')[0]
if __name__=='__main__':
    bad=[]
    for k,r in R.items():
        if norm(r['no']) in idx:
            l=idx[norm(r['no'])]; by={s[0]:s for s in r['st']}; best=(0,0)
            for off in range(-3,4):
                ok=sum(1 for id,p in use[l] if p+off in by and D(S[id][1:3],by[p+off][3:5])<130); best=max(best,(ok,-abs(off),off))
            n=len(use[l])
            if best[0]<n*.9 or best[2]!=1: bad.append((r['no'],best[0],n,best[2]))
    print('기존 노선인데 순번 불일치/오프셋≠1:',len(bad),bad)
    print('새 노선:',[r['no'] for r in R.values() if norm(r['no']) not in idx])
    for q in P33:
        c=B['C'][q]; near={}
        for r in R.values():
            for s in r['st']:
                d=D(c,s[3:5])
                if d<1150: near.setdefault((round(d),s[2]),set()).add(r['no'])
        z=sorted(near.items())[:3]; al=set().union(*near.values()) if near else set()
        print(q,[(a[0],a[1],'/'.join(sorted(b))) for a,b in z],'전체',len(al))
