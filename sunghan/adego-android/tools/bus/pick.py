from an import *
PEAK={'황령산전망대','봉래산','장산','승학산','금정산','가덕도 연대봉','석불사'}
SKIP={'5-1','9','101','138-1','148','172','200','307','338','3006','부산진구12','북구8-2','사하구3','88(A)','88-1A'}
Z=[q for q in P33 if q not in PEAK]
if __name__=='__main__':
    lines={}
    for k,r in R.items():
        if r['no'] in SKIP: continue
        hit=sorted({q for q in Z for s in r['st'] if D(B['C'][q],s[3:5])<1110})
        if hit: lines[r['no']]=(hit,norm(r['no']) in idx,k)
    print(len(lines)); 
    for n,(h,e,k) in lines.items(): print(n,'기존 %s분'%B['L'][idx[norm(n)]][4] if e else '새 노선',k,R[k]['a'],'~',R[k]['b'],len(R[k]['st']),h)
