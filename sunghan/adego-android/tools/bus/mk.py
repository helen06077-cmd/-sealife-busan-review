from pick import *
import subprocess,time,os,collections
# nodeId -> 앱에 이미 있는 정류장
vote=collections.defaultdict(collections.Counter)
for k,r in R.items():
    if r['no'] in SKIP or norm(r['no']) not in idx: continue
    by={s[0]:s for s in r['st']}
    for id,p in use[idx[norm(r['no'])]]:
        s=by.get(p+1)
        if s and D(S[id][1:3],s[3:5])<130: vote[s[1]][id]+=1
N2={n:c.most_common(1)[0][0] for n,c in vote.items()}
for k,r in R.items():
    for s in r['st']:
        i='b'+s[1][3:]
        if s[1] not in N2 and i in B['AT']: N2[s[1]]=i
zp=[B['C'][q] for q in Z]
L=[];AT=collections.defaultdict(list);X={}
for k,r in R.items():
    if r['no'] in SKIP: continue
    if not any(D(c,s[3:5])<1110 for c in zp for s in r['st']): continue
    no=norm(r['no'])
    if no in idx: l=idx[no]; have={p for _,p in use[l]}
    else: l=len(B['L'])+len(L); L.append([no,'마을' if r['ty']=='마을' else '',r['a'],r['b'],0]); have=set()
    for o,n,nm,la,lo in r['st']:
        p=o-1
        if p in have: continue
        near=min(D(c,(la,lo)) for c in zp)<1110; st=min(D(x[1:3],(la,lo)) for x in B['ST'])<300
        if n in N2: id=N2[n]
        elif near or st: id='b'+n[3:]; X[id]=[nm,round(la,5),round(lo,5),nm]
        else: continue
        if not any(a==l and b==p for a,b in B['AT'].get(id,[])): AT[id].append([l,p])
print('새 노선',len(L),'새 정류장',len(X),'노선-정류장 칸',sum(map(len,AT.values())))
# 실제 걷는 거리
W=json.load(open('wd.json',encoding='utf8')) if os.path.exists('wd.json') else {}
allS={**S,**X}
for q,c in zip(Z,zp):
    if q in W: continue
    ids=[i for i in sorted(allS,key=lambda i:D(c,allS[i][1:3])) if (i in X or i in B['AT']) and D(c,allS[i][1:3])<1110][:40]
    u='https://routing.openstreetmap.de/routed-foot/table/v1/foot/'+';'.join(f'{a[1]},{a[0]}' for a in [c]+[allS[i][1:3] for i in ids])+'?sources=0&annotations=distance'
    t=subprocess.run(['curl','-s','-m','40','-A','route-data-script',u],capture_output=True).stdout
    try: d=json.loads(t)['distances'][0][1:]
    except Exception as e: print('거리 실패',q,t[:120]); time.sleep(5); continue
    W[q]={'#'+i:round(x) for i,x in zip(ids,d) if x is not None}; json.dump(W,open('wd.json','w',encoding='utf8'),ensure_ascii=False); time.sleep(2.5)
for q in Z:
    z=sorted((v,allS[k[1:]][0]) for k,v in W.get(q,{}).items())[:2]; print(q,z)

keep=set(); LN=collections.defaultdict(list); nodes=collections.defaultdict(list)
for id,v in list(AT.items())+list(B['AT'].items()):
    for l,p in v: nodes[l].append((p,id))
pl=lambda l:(B['L']+L)[l]
good=set()
for q in Z:
    w={k[1:]:v for k,v in W.get(q,{}).items() if v<=1150}
    for l,ns in nodes.items():
        c=sorted({(w[id],id) for p,id in ns if id in w})[:2]
        for v,id in c: keep.add(id); good.add(l)
for l in good:
    for st in B['ST']:
        c=sorted({(D(st[1:3],allS[id][1:3]),id) for p,id in nodes[l] if D(st[1:3],allS[id][1:3])<300})[:2]
        if any(id not in X for _,id in c): c=[x for x in c if x[1] not in X] if len([x for x in c if x[1] not in X])==2 else c
        for _,id in c: keep.add(id)
X={i:x for i,x in X.items() if i in keep}
AT={i:[e for e in v if e[0] in good] for i,v in AT.items() if i in X or i in B['AT']}; AT={i:v for i,v in AT.items() if v}
X={i:x for i,x in X.items() if i in AT}
# 새 노선 번호 다시 매기기
n0=len(B['L']); ul=sorted(l for l in good if l>=n0); mp={l:n0+j for j,l in enumerate(ul)}; L=[L[l-n0] for l in ul]
AT={i:[[mp.get(l,l),p] for l,p in v] for i,v in AT.items()}
W={q:{k:v for k,v in w.items() if k[1:] in X or k[1:] in B['AT']} for q,w in W.items()}
print('남김: 새 노선',[x[0] for x in L],'정류장',len(X),'칸',sum(map(len,AT.values())))
tr=sorted({x[0] for x in X.values()}-set(B['TR'])); print('번역 없는 이름',len(tr),'|'.join(tr))
json.dump({'L':L,'AT':AT,'X':X,'W':W},open('busx.json','w',encoding='utf8'),ensure_ascii=False,separators=(',',':')); print(os.path.getsize('busx.json'))
