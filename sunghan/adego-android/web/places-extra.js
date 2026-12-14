/* v105: 검색에 안 나오던 유명 명소 더하기 (2026-12-14). 자료는 web/places-extra.json → build_web.py가 __PLACES__ 자리에 넣는다.
   이름 · 좌표 · 설명 근거: 부산시 부산명소정보(data.go.kr 15063481) · 비짓부산 다국어 페이지, 없는 곳은 OpenStreetMap. 검색량: 팀 데이터랩 원자료(2023-01~2026-10).
   look:1 = 검색 · 지도 · 장소 끼우기에만 나온다. 자동 추천 일정은 예전 기준(구별 Top 5) 그대로 */
(()=>{
const X=__PLACES__, W=__WALK__;
window.ALIAS105={"부산타워 전망대":"부산타워","해운대 해변열차":"해운대블루라인파크 블루라인파크 스카이캡슐 해변열차","부산엑스더스카이":"엑스더스카이 엘시티전망대","해월전망대":"달맞이길","을숙도공원":"을숙도","황령산":"황령산봉수대","민락수변공원":"광안대교","광안리해수욕장":"광안대교","차이나타운":"상해거리","부산어린이대공원":"성지곡수원지"};
const NM=q=>String(q).toLocaleLowerCase().replace(/[\s·.,()&-]/g,"");
/* 띄어쓰기 · 다른 이름 · 네 언어 이름으로도 찾기 */
window.hay105=(...a)=>NM(a.join(" "))+" "+NM(window.ALIAS105[a[0]]||"")+" "+NM((I18N_X[a[1]]||[]).join(" "));
window.q105=NM;
for(const p of X){
  const n=p.n; ATTR[n]={...(ATTR[n]||{}),...p.a}; COORDS[n]=p.xy; if(p.al) window.ALIAS105[n]=p.al;
  META[n]={...p.m,d:p.ds[0],en:[p.nm[0],p.ds[1]]};
  I18N_X[p.nm[0]]=[p.nm[1],p.nm[2]]; I18N_X[p.ds[1]]=[p.ds[2],p.ds[3]];
  if(W[n]) WALK_D[n]={...(WALK_D[n]||{}),...W[n]};
  PLACE_STOPS[n]=Object.entries(BUS_STOPS).filter(([,s])=>/[가-힣]/.test(s[0])&&!/택시/.test(s[0])).map(([id,s])=>[id,kmBetween(p.xy,[s[1],s[2]])]).filter(x=>x[1]<=1).sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0]);
  const h=p.ph; if(!h) continue; const id="x105"+(h.uc||n); window.PHOTO_IMG[id]=h;
  if(h.uc) window.PUB_OF[n]=[id,n,h.uc,0,"b",""]; else window.PHOTO_OF[n]=id;
}
window.PUB_OF["청사포 다릿돌전망대"]=window.PUB_OF["다릿돌전망대"];
})();
