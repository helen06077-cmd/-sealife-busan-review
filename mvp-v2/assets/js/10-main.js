/* Map view shares the planner's existing attraction and route data. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const norm = s => s.replace(/\s/g, '');
  const html = esc;
  const catalog = [], byKey = new Map();
  const characters = {komi:{ko:'버터',en:'Butter',sheet:'komi-sheet.png',face:'komi-front'},morae:{ko:'해리',en:'Haeri',sheet:'friends-sheet.png',face:'morae-cheer'},pado:{ko:'나루',en:'Naru',sheet:'friends-sheet.png',face:'pado-hum'}};
  let saved = new Set(), character = 'komi';
  try { const keys = JSON.parse(localStorage.getItem('busanSaved') || '[]'); if(Array.isArray(keys)) saved = new Set(keys.filter(x=>typeof x==='string')); const c=localStorage.getItem('busanCharacter'); if(characters[c]) character=c; } catch {}
  function add(p) {
    const key=norm(p.name); if(byKey.has(key)) return;
    const coords=COORDS[p.name];
    if(!coords || !coords.every(Number.isFinite)) return;
    const place={...p,key,coords,id:catalog.length}; catalog.push(place); byKey.set(key,place);
  }
  for(const [name,a] of Object.entries(ATTR)) if(META[name]) add({name,en:META[name].en?.[0]||name,description:META[name].d+(META[name].chk?' (설명 [확인 필요])':''),enDescription:(META[name].en?.[1]||META[name].d)+(META[name].chk?' (description unverified)':''),gu:a.gu,kind:'sight',url:placeURL(name)});
  for(const course of PASS_COURSES) for(const step of course.steps) if(step.kind==='spot') add({name:step.name[0],en:step.name[1],description:step.sub[0],enDescription:step.sub[1],gu:step.gu,kind:'sight',url:placeURL(step.name[0])});
  for(const [gu,groups] of Object.entries(FOOD)) for(const kind of ['food','cafe']) for(const p of groups[kind]||[]) add({name:p.name,en:FOOD_EN[p.name]||p.name,description:`${p.cat} · ★${p.rating} · 평가 ${p.reviews}건 · 믿음 점수 ${trustScore(p).toFixed(2)} · ${p.addr}${APPROX_LOC.has(p.name)?" (위치 대략)":""}`,enDescription:`${CN(p.cat)} · ★${p.rating} · ${p.reviews} reviews · trust ${trustScore(p).toFixed(2)} · Sign: ${p.name} · ${p.addr}`,gu,kind,url:p.url});
  const Leaf=window.L;
  let map, tiles=null, satellite=false, setSatellite=null, pinLayer, routeLayer, currentMarker, accuracyCircle, visible=[], selected=null, routeKeys=new Set(), currentTrip=[];
  let watchId=null, generation=0, isLive=false, lastPoint=null, lastAccuracy=0, demo=true, lastFixTime=null, pending=false;
  const T=(ko,en)=>L(ko,en);
  const nameOf=p=>T(p.name,p.en);
  const charName=()=>T(characters[character].ko,characters[character].en);
  const categoryName=k=>k==='sight'?T('명소','Sight'):k==='food'?T('맛집','Food'):T('카페','Cafe');
  const spriteSheets={"komi-sheet.png": "m/6a0d6ba7a8cc70.webp", "friends-sheet.png": "m/1040aab8f74f33.webp"};
  const sprite=()=>`<span class="sprite ${character}"><img src="${CHAR[characters[character].face]}" alt=""></span>`;
  /* 캐릭터 선택 버튼은 같은 그림을 또 넣지 않고 spriteSheets 에서 가져온다 (파일 크기 절약) */
  document.querySelectorAll('img[data-face]').forEach(img=>{img.src=CHAR[img.dataset.face];});
  const reducedMotion=()=>document.documentElement.classList.contains('lite')||window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function updateItinerary(){
    currentTrip=buildTrip(homeNow(),ctxNow());
    /* v51: '요즘 뜨는 곳'에서 넣은 곳도 지도 핀·경로 따라가기에 넣는다 */
    currentTrip.forEach(d=>d.items.forEach(it=>{ if(it.hot&&!byKey.has(norm(it.q))) add({name:it.q,en:it.en||it.q,description:it.sub,enDescription:it.sub,gu:d.gu,kind:it.kind==='cafe'?'cafe':it.kind==='meal'?'food':'sight',url:it.url}); }));
    routeKeys=new Set(currentTrip.flatMap(d=>d.items.filter(i=>i.q).map(i=>norm(i.q))));
    syncRoute();
  }

  /* ===== v5 경로 따라가기 =====
     '지금 선택한 경로만'을 켜면 일정 순서대로 한 구간씩 안내한다.
     - 다녀온 곳은 지도·목록에서 빠지고, 마지막으로 다녀온 곳 → 다음 목적지 한 구간만 선으로 그린다.
     - 실제 도로 경로 데이터는 없어서(링크 안에서는 외부 길찾기 서버를 쓸 수 없음) 선은 방향만 보여 주고,
       이동 수단·시간·노선은 위 일정과 같은 계산(legInfo/legPick)으로, 실제 길은 그 구간을 바로 여는 길찾기 링크로 안내한다.
     - 진행 상황은 이 브라우저에 저장해 두어(같은 일정일 때만) 새로고침해도 이어진다. */
  const DAY_C=['#ff8a78','#2fb592','#9277e2'], DAY_D=['#c94a37','#1d8a68','#6a3fb8'];
  let routeStops=[], routeDone=0, routeSig='';
  /* v53 일차 탭: 2일 이상 여행이면 지도에 한 날만 그린다 (모든 날을 한꺼번에 그리면 선·핀이 겹쳐 지저분).
     mapDay = 'auto'(지금 여행 중인 날, 기본) | 숫자(고른 날, 0부터) | 'all'(전체) */
  let mapDay='auto', mapDayAutoAt=-1;
  const autoDay=()=>(routeStops[routeDone]||routeStops[routeStops.length-1]||{day:0}).day;
  function shownDay(){
    if(currentTrip.length<2||mapDay==='all') return -1;
    if(mapDay==='auto') return autoDay();
    return Math.min(mapDay,currentTrip.length-1);
  }
  const dayOk=d=>{ const sd=shownDay(); return sd<0||d===sd; };
  window.busanMapDay=()=>routeOn()?shownDay():-1;
  function dayTabs(){
    const wrap=document.querySelector('.map-canvas-wrap'); if(!wrap) return;
    let el=byId('map-daytabs');
    const on=routeOn()&&currentTrip.length>1;
    if(!on){ if(el) el.hidden=true; return; }
    if(!el){ el=document.createElement('div'); el.id='map-daytabs'; el.className='map-daytabs'; el.setAttribute('role','tablist');
      el.addEventListener('click',e=>{ const b=e.target.closest('[data-mday]'); if(!b) return;
        const v=b.dataset.mday; mapDay=v==='all'?'all':(+v===autoDay()?'auto':+v); mapDayAutoAt=autoDay();
        renderPins(); if(routeOn()) renderRoute(); fitDay(); if(window.busanXgPins) window.busanXgPins(); });
      wrap.appendChild(el); }
    const sd=shownDay(), now=autoDay();
    const h=currentTrip.map((d,i)=>{ const C=guc(d.gu); return `<button type="button" role="tab" data-mday="${i}" aria-selected="${sd===i}" style="--g:${C.c};--gd:${C.d}"><i></i>${html(T(`${i+1}일차`,`Day ${i+1}`))} <span>${html(T(d.gu,GU_EN[d.gu]||d.gu))}</span>${i===now?`<em>${html(T('지금','Now'))}</em>`:''}</button>`; }).join('')
      +`<button type="button" role="tab" data-mday="all" aria-selected="${sd<0}" class="all">${html(T('전체','All'))}</button>`;
    if(el.dataset.h!==h){ el.dataset.h=h; el.innerHTML=h; }
    el.hidden=false;
  }
  function fitDay(){
    if(!map) return; const sd=shownDay();
    const pts=routeStops.filter(s=>sd<0||s.day===sd).map(s=>s.p.coords);
    const sb=document.querySelector('.map-sidebar'), side=innerWidth>900&&sb&&!sb.classList.contains('sh66-peekst')?sb.getBoundingClientRect().width+40:70;   /* v90: 왼쪽 패널에 가리지 않게 */
    if(pts.length) map.fitBounds(Leaf.latLngBounds(pts),{paddingTopLeft:[side,70],paddingBottomRight:[60,60],maxZoom:detailZoom(15),animate:!reducedMotion()});
  }
  function syncRoute(){
    routeStops=[];
    currentTrip.forEach((day,di)=>day.items.filter(it=>it.q).forEach(it=>{const p=byKey.get(norm(it.q)); if(p) routeStops.push({p,q:it.q,day:di,gu:day.gu,kind:it.kind,t:it.t,label:it.label});}));
    const sig=routeStops.map(s=>s.p.key).join('|');
    if(sig!==routeSig){
      routeSig=sig; routeDone=0;
      try{const s=JSON.parse(localStorage.getItem('busanRouteProgress')||'null'); if(s&&s.sig===sig&&Number.isInteger(s.done)) routeDone=Math.min(Math.max(s.done,0),routeStops.length);}catch{}
    }
  }
  function saveRoute(){ try{localStorage.setItem('busanRouteProgress',JSON.stringify({sig:routeSig,done:routeDone}));}catch{} }

  /* ===== 실제 길 따라 그리기 =====
     v10: 길 모양은 위쪽 공용 legGeom()이 만든다(경로 화면 미니 지도와 같은 선). 버스는 정류장 → 정류장 차도, 정류장·역까지는 걷는 길.
     출발이 '내 위치'면 q = '@위도,경도' (그 구간 길은 화면에서 받아 온다) */
  function legParts(origin,target,mode,g){ return legGeom(origin.q,target.q,mode,g,origin.p.coords,target.p.coords); }
  /* 거리 계산(평면 근사, 부산 범위에서 충분) */
  const KY=111320,KX=111320*Math.cos(35.15*Math.PI/180);
  const dM=(p,q)=>Math.hypot((p[0]-q[0])*KY,(p[1]-q[1])*KX);
  function pathOf(parts){const pts=[],cum=[];parts.forEach(pt=>pt.pts.forEach(c=>{if(pts.length){const last=pts[pts.length-1];if(last[0]===c[0]&&last[1]===c[1])return;cum.push(cum[cum.length-1]+dM(last,c));}else cum.push(0);pts.push(c);}));return {pts,cum,total:cum[cum.length-1]||0};}
  /* 점 → 경로 위 가장 가까운 지점: {along(m), off(m), idx, at} */
  function projectOn(path,p){let best=null;for(let i=1;i<path.pts.length;i++){const a=path.pts[i-1],b=path.pts[i];const ax=0,ay=0,bx=(b[1]-a[1])*KX,by=(b[0]-a[0])*KY,px=(p[1]-a[1])*KX,py=(p[0]-a[0])*KY;const L2=bx*bx+by*by;let t=L2?((px*bx+py*by)/L2):0;t=Math.max(0,Math.min(1,t));const off=Math.hypot(px-bx*t,py-by*t);if(!best||off<best.off)best={off,along:path.cum[i-1]+Math.sqrt(L2)*t,idx:i,at:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]};}return best;}
  const fmtDist=m=>m>=1000?(m/1000).toFixed(1)+' km':Math.max(10,Math.round(m/10)*10)+' m';
  /* 길 안내 문장 (OSRM 갈림길 정보 → 한국어/영어) — 실시간 길 안내 화면이 쓴다 */
  function stepText(s){
    const [type,mod,name]=s,nm=name&&state.lang!=='ko'&&/[가-힣]/.test(name)?MAPTR.name(name,state.lang,'transportation_name').replace('⁣',''):name||'';
    const turn={left:T('좌회전','Turn left'),right:T('우회전','Turn right'),'slight left':T('왼쪽 길로','Bear left'),'slight right':T('오른쪽 길로','Bear right'),'sharp left':T('왼쪽으로 크게 꺾기','Sharp left'),'sharp right':T('오른쪽으로 크게 꺾기','Sharp right'),straight:T('직진','Go straight'),uturn:T('되돌아가기','Turn around')}[mod]||T('계속 가기','Continue');
    if(type==='depart')return nm?T(`${nm} 쪽으로 출발`,`Head out on ${nm}`):T('출발','Head out');
    if(type==='arrive')return T('도착','Arrive');
    if(type==='roundabout'||type==='rotary'||type==='roundabout turn')return nm?T(`회전교차로 지나 ${nm}`,`Roundabout onto ${nm}`):T('회전교차로 지나기','Through the roundabout');
    if(type==='continue'||type==='new name')return nm?T(`${nm} 따라 쭉`,`Keep on ${nm}`):T('길 따라 쭉','Keep going');
    return nm?T(`${turn} · ${nm}`,`${turn} onto ${nm}`):turn;
  }
  const turnIco=s=>{const m=s[1]||'',t=s[0];if(t==='depart')return '●';if(t==='arrive')return '◎';if(/uturn/.test(m))return '↶';if(/sharp left|^left/.test(m))return '↰';if(/sharp right|^right/.test(m))return '↱';if(/slight left/.test(m))return '↖';if(/slight right/.test(m))return '↗';return '↑';};
  /* 짧은 갈림길(15m 미만)·같은 길 이어짐은 합쳐서 읽기 쉽게 */
  function tidySteps(steps){const out=[];(steps||[]).forEach(s=>{const prev=out[out.length-1];
    if(prev&&s[0]!=='arrive'&&(s[3]<15||((s[0]==='continue'||s[0]==='new name')&&s[2]===prev[2]))){prev[3]+=s[3];return;}out.push(s.slice());});return out;}
  /* 지금 구간의 길 정보 (패널·지도·실시간 진행이 같이 쓴다) */
  let navCur=null, travelLine=null;
  function buildNav(){const l=routeLeg();if(!(l.origin&&l.target))return navCur={...l,parts:null,path:null};const parts=legParts(l.origin,l.target,l.mode,l.g);return navCur={...l,parts,path:pathOf(parts)};}
  /* v21 버스 번호 안내 (예전 '길 안내 자세히' 자리): 타는 정류장 → 버스 번호(몇 정거장) → 내리는 정류장.
     번호는 부산버스정보시스템에서 미리 뽑아 둔 표(BUS_LINES·BUS_AT)로 찾는다. 걷기·지하철이 추천이어도 버스로 갈 수 있으면 같이 보여 준다 */
  function busPick(g,origin,target){ let bp=g.bp; if(g.km>=0.7&&(!bp||!busLines(bp.on.id,bp.off.id).length)) bp=busPlanXY(origin.p.coords,target.p.coords)||bp; return bp; }
  /* v34: 지도 위 경로 선에 커서를 올리면(휴대폰은 누르면) 커서 위에 뜨는 짧은 버스 번호 안내 */
  function busTipHTML(nav){
    const {g,mode,origin,target}=nav; if(!origin||!target||!g) return '';
    const head=`<b class="bt-h"><span class="bt-bus" aria-hidden="true"></span>${T('버스 번호 안내','Which bus to take')}</b>`;
    const bp=((nav.parts||[]).find(p=>p.kind==='bus'&&p.bp)||{}).bp||busPick(g,origin,target);
    if(!bp) return `<div class="bt-card">${head}<p class="bt-note">${mode==='bus'?T('이 구간은 버스 번호 자료가 없어요. 왼쪽 카드의 카카오맵 길찾기로 확인해 줘!','No bus number data for this leg. Check Kakao Map on the card.'):g.km<0.7?T('가까운 거리라 버스보다 걷는 게 빨라요.','It’s close, so walking beats the bus here.'):T('근처 버스 정류장 자료가 없어요.','No nearby bus stop data.')}</p></div>`;
    const ls=busLines(bp.on.id,bp.off.id), ars=state.lang==='ko'&&BUS_ARS[bp.on.id];
    const chips=ls.slice(0,6).map(x=>`<span class="bn-chip${x.type?' t-'+x.type:''}"><b>${html(x.no)}</b><small>${T(`${x.n}정거장`,`${x.n} stop${x.n>1?'s':''}`)}</small></span>`).join('')+(ls.length>6?`<small class="bn-more">${T(`외 ${ls.length-6}개`,`+${ls.length-6}`)}</small>`:'');
    const alt=mode&&mode!=='bus'?`<p class="bt-note">${T(`추천은 ${L(...ICON_NAME[mode])} 이동이에요. 버스로 간다면:`,`${L(...ICON_NAME[mode])} is recommended. By bus:`)}</p>`:'';
    return `<div class="bt-card">${head}${alt}<div class="bt-st">🚏 <b>${html(bp.on.name)}</b> ${T('승차','board')}${ars?`<small>${ars}</small>`:''}</div>`
      +(ls.length?`<div class="bn-chips">${chips}</div>`:`<p class="bt-note">${T('바로 가는 버스가 없어요. 갈아타야 할 수 있어요.','No direct bus. You may need to transfer.')}</p>`)
      +`<div class="bt-st off">🚏 <b>${html(bp.off.name)}</b> ${T('하차','get off')}</div></div>`;
  }
  function busNumHTML(g,mode,origin,target){
    if(!origin||!g) return `<p class="bn-note">${T('출발 위치를 알면 탈 버스를 알려 줄게. 아래 ‘내 위치 찾기’를 켜 줘!','Turn on “Find my location” below and I’ll show which bus to take.')}</p>`;
    /* 정해 둔 정류장 짝이 없거나 그 짝을 바로 잇는 버스가 없으면, 출발·도착 500m 안 다른 정류장 짝도 찾아본다 */
    const bp=busPick(g,origin,target);
    if(!bp) return `<p class="bn-note">${g.km<0.7?T('가까운 거리라 버스보다 걷는 게 빨라요.','It’s close, so walking beats the bus here.'):T('근처 버스 정류장 자료가 없어요. 아래 지도 앱으로 확인해 줘.','No nearby bus stop data. Check a map app below.')}</p>`;
    const ls=busLines(bp.on.id,bp.off.id), w=(a,b)=>Math.max(1,Math.round(walkMin(kmBetween(a,b))));
    const w1=w(origin.p.coords,[bp.on.la,bp.on.lo]), w2=w([bp.off.la,bp.off.lo],target.p.coords), ars=state.lang==='ko'&&BUS_ARS[bp.on.id];
    let h=mode&&mode!=='bus'?`<p class="bn-alt">${T(`추천은 ${L(...ICON_NAME[mode])} 이동이에요. 버스로 가고 싶다면:`,`${L(...ICON_NAME[mode])} is recommended. If you’d rather take the bus:`)}</p>`:'';
    const chips=ls.slice(0,6).map(x=>`<span class="bn-chip${x.type?' t-'+x.type:''}" title="${html(T(`${x.from} ↔ ${x.to}${x.hw?` · 배차 약 ${x.hw}분`:''}`,`${x.from} ↔ ${x.to}${x.hw?` · every ~${x.hw} min`:''}`))}"><b>${html(x.no)}</b>${x.type&&!x.no.includes(x.type)?`<i>${html(T(x.type,BUS_TYPE_EN[x.type]||x.type))}</i>`:''}<small>${T(`${x.n}정거장`,`${x.n} stop${x.n>1?'s':''}`)}</small></span>`).join('');
    const more=ls.length>6?`<small class="bn-more">${T(`외 ${ls.length-6}개 노선`,`+${ls.length-6} more`)}</small>`:'';
    h+=`<ol class="bn-flow"><li><span class="bn-dot">🚏</span><div><b>${html(bp.on.name)}</b> ${T('에서 타요','· board here')}<small>${T(`걸어서 ${w1}분`,`${w1} min walk`)}${ars?T(` · 정류장 번호 ${ars}`,` · stop no. ${ars}`):''}</small></div></li>`
      +`<li class="bn-ride"><span class="bn-dot">${icons(['bus'])}</span><div>${ls.length?`<div class="bn-chips">${chips}${more}</div><small>${T('이 중 아무 버스나 타면 돼요(정거장 수가 적은 순, 심야버스는 맨 뒤)','Any of these buses goes there (fewest stops first, late-night buses last)')}</small>`:`<b>${T('두 정류장을 바로 잇는 버스를 못 찾았어요','No direct bus between these two stops')}</b><small>${T('갈아타야 할 수 있어요. 아래 카카오맵 길찾기로 확인해 줘','You may need to transfer. Check Kakao Map below')}</small>`}</div></li>`
      +`<li><span class="bn-dot">🚏</span><div><b>${html(bp.off.name)}</b> ${T('에서 내려요','· get off here')}<small>${T(`내려서 걸어서 ${w2}분`,`then ${w2} min walk`)}</small></div></li></ol>`;
    return h+`<p class="bn-src">${T(`버스 번호: 부산버스정보시스템(${BUS_DATE} 조회). 노선이 바뀔 수 있으니 정류장 안내판도 같이 봐 줘!`,`Bus numbers: Busan Bus Information System (retrieved ${BUS_DATE}). Routes can change, so check the sign at the stop too.`)}</p>`;
  }
  /* 내 위치(실시간)가 있으면: 어디까지 왔는지·남은 길·지금 단계 표시, 지나온 길은 회색으로 덮는다 */
  function routeLive(){
    if(!routeOn()||!navCur||!navCur.path)return;
    const box=byId('rg-prog');if(!box)return;
    const path=navCur.path, live=isLive&&!demo&&lastPoint;
    let along=null;
    if(live){
      const pr=projectOn(path,lastPoint);
      if(pr&&!NV&&pr.off>(navCur.fromMe?80:150)&&Date.now()-lastReroute>10000){ reroute(); return; }
      if(pr&&pr.off<200){
        along=pr.along;const left=Math.max(0,path.total-along),pct=Math.min(100,Math.round(along/path.total*100));
        box.innerHTML=`<div class="rg-prog-top"><b>${left<40?T('거의 다 왔어! 도착하면 아래 버튼을 눌러 줘','Almost there! Tap the button when you arrive'):T(`${fmtDist(along)} 왔어요 · 남은 길 ${fmtDist(left)}`,`${fmtDist(along)} done · ${fmtDist(left)} to go`)}</b></div><div class="rg-bar"><i style="width:${pct}%"></i></div>`;
        if(travelLine)travelLine.setLatLngs(path.pts.slice(0,pr.idx).concat([pr.at]));
      } else box.innerHTML=`<div class="rg-prog-top">${T(`지금 경로에서 ${fmtDist(pr?pr.off:0)} 떨어져 있어요. 출발 지점 쪽으로 가 볼까?`,`You're ${fmtDist(pr?pr.off:0)} off the route. Head toward the start.`)}</div>`;
    } else box.innerHTML=`<div class="rg-prog-top rg-hint">${T('아래 ‘내 위치 찾기’를 켜면 어디까지 왔는지 알려 줄게!','Turn on “Find my location” below to see how far you’ve come.')}</div>`;
  }
  const routeOn=()=>byId('route-only').checked;
  /* 지금 구간: origin(마지막으로 다녀온 곳, 날이 바뀌면 없음) → target(다음 목적지)
     v10 내 위치 출발: 실시간 위치가 있고 ① 그날 첫 장소이거나 ② 계획한 길에서 150m 넘게 떨어져 있으면 '내 위치 → 다음 목적지'로 길을 새로 짠다.
     한 번 내 위치 출발로 바뀐 구간은 목적지가 바뀔 때까지 그대로 둔다(왔다 갔다 하지 않게). 길에서 80m 넘게 벗어나면 10초에 한 번 다시 짠다 */
  const liveMe=()=>isLive&&!demo&&!!lastPoint;
  /* v73: 일정표와 같은 계산(legInfo · legPick)을 그대로 쓴다 */
  function legFor(a,b){ const g=legInfo(a.q,b.q); if(!g) return {g:null,mode:'walk',min:null}; const [mode,min]=legPick(g,state.move); return {g,mode,min}; }
  /* 위치를 못 쓸 때 직접 고른 출발지(그 목적지까지만) */
  let startAt=null;
  const startFor=t=>startAt&&t&&startAt.key===t.p.key?startAt:null;
  function setStart(pt,nm){ const t=routeStops[routeDone]; if(!t) return; startAt={pt,nm,key:t.p.key}; meAnchor=null; if(NV) rebuildNav(); else if(routeOn()){ filter(); fitLeg(); } }
  let meAnchor=null, meFor=null, lastReroute=0; const placePath=new Map();
  function wantMe(po,target){
    if(!liveMe()||kmBetween(lastPoint,target.p.coords)>40||lastAccuracy>(po?150:1500)) return false;
    if(meFor===target.p.key&&meAnchor) return true;
    if(!po) return true;
    const k=po.q+'>'+target.q; let pp=placePath.get(k);
    if(!pp){ const l=legFor(po,target); pp=pathOf(legParts(po,target,l.mode,l.g)); placePath.set(k,pp); }
    const pr=projectOn(pp,lastPoint); return !pr||pr.off>150;
  }
  function routeLeg(){
    const target=routeStops[routeDone]||null;
    const prev=routeDone>0?routeStops[routeDone-1]:null;
    let origin=target&&prev&&prev.day===target.day?prev:null;
    let mode=null,min=null,g=null,fromMe=false; const sf=startFor(target);
    if(sf){ g=legInfoPt(sf.pt,target.q); if(g){ fromMe=true; origin={me:true,q:'@'+sf.pt[0].toFixed(5)+','+sf.pt[1].toFixed(5),p:{name:sf.nm[0],en:sf.nm[1],coords:sf.pt,key:'@me'},day:target.day,gu:target.gu}; } }
    else if(target&&wantMe(origin,target)){
      if(!meAnchor||meFor!==target.p.key){ meAnchor=lastPoint.slice(); meFor=target.p.key; }
      g=legInfoPt(meAnchor,target.q);
      if(g){ fromMe=true; origin={me:true,q:'@'+meAnchor[0].toFixed(5)+','+meAnchor[1].toFixed(5),p:{name:'내 위치',en:'My location',coords:meAnchor,key:'@me'},day:target.day,gu:target.gu}; }
    }
    if(!fromMe&&origin&&target) ({g,mode,min}=legFor(origin,target));
    else if(g) [mode,min]=legPick(g,state.move);
    return {target,prev,origin,g,mode,min,fromMe};
  }
  function dirLinks(origin,target,mode){
    const [la,lo]=target.p.coords, tn=encodeURIComponent(target.p.name);
    const gmode=mode==='walk'?'walking':'transit';
    const google=origin?`https://www.google.com/maps/dir/?api=1&origin=${origin.p.coords.join(',')}&destination=${la},${lo}&travelmode=${gmode}`:`https://www.google.com/maps/dir/?api=1&destination=${la},${lo}&travelmode=${gmode}`;
    const kakao=origin?`https://map.kakao.com/link/from/${encodeURIComponent(origin.p.name)},${origin.p.coords.join(',')}/to/${tn},${la},${lo}`:`https://map.kakao.com/link/to/${tn},${la},${lo}`;
    return `<a class="map-btn" href="${html(kakao)}" target="_blank" rel="noopener noreferrer">${T('카카오맵 길찾기 ↗','Kakao Map route ↗')}</a><a class="map-btn" href="${html(google)}" target="_blank" rel="noopener noreferrer">${T('구글 길찾기 ↗','Google route ↗')}</a>`;
  }
  const dayName=d=>T(`${d+1}일차`,`Day ${d+1}`);
  /* v39: 이번 구간 한눈에 — 내용은 v39-addon.js window.leg39, 지하철 방면 함수(sgDir 등)는 이 안에 있어 넘겨 준다 */
  function leg39HTML(){ return window.leg39?window.leg39(navCur,{sgDir,sgToward,sgLine}):""; }
  function renderRoute(){
    const box=byId('route-guide'), n=routeStops.length;
    box.hidden=false;
    if(!n){ box.innerHTML=`<p class="rg-note">${T('‘경로로 보기’에서 일정을 먼저 골라 줘!','Pick a plan in Route view first!')}</p>`; return; }
    const pct=Math.round(routeDone/n*100);
    /* v8.1: 한 화면 타임라인 — 다녀온 곳(접힌 줄) · 지금 구간(펼친 카드) · 남은 곳(이동 수단·시간과 함께)을 지하철 노선도처럼 한 줄에 */
    let h=`<div class="rg-top"><b>${T('추천 경로','My route')}</b><span>${T(`${n}곳 중 ${routeDone}곳 다녀옴`,`${routeDone} of ${n} done`)}${routeDone>0?` · <button type="button" class="rg-reset" data-rg="reset">${T('처음부터','Restart')}</button>`:''}</span></div><div class="rg-bar"><i style="width:${pct}%"></i></div>`;
    const {target,prev,origin,g,mode,min,parts,path,fromMe}=buildNav();
    /* 지금 구간 카드 */
    let nowCard='';
    if(target){
      const dc=guc(target.gu).c, dd=guc(target.gu).d;
      box.style.setProperty('--dc',dc); box.style.setProperty('--dd',dd); /* 버튼도 그날 색으로 */
      const steps=parts&&parts.length?guideSteps(navCur):[], from=fromMe?(startFor(target)?nameOf(origin.p):G('내 위치','My location','我的位置','現在地')):origin?nameOf(origin.p):'';
      nowCard+=`<div class="rg-leg">${photoHTML({name:target.p.name,kind:target.p.kind==='sight'?'spot':target.p.kind,label:nameOf(target.p)},'ph-leg')}<b class="rg-name">${html(nameOf(target.p))}</b><small class="rg-sub">${target.t} · ${html(target.label)}</small>`
        +(steps.length?`<p class="rg72-sum">${G('약 ','~','约','約')}${fmtMin(fromMe?Math.max(1,Math.round(steps.reduce((m,s)=>m+s.min+s.wait,0))):min)} <small>${html(G(`${from}에서`,`from ${from}`,`从${from}出发`,`${from}から`))}</small></p>${stepsHTML(steps)}`:`<p class="rg72-sum"><small>${G('실시간 안내를 누르면 지금 있는 곳에서 길을 찾아요','Start the live guide to get directions from where you are','点“实时导航”，从你所在的位置查找路线','「リアルタイム案内」で現在地からの道を探します')}</small></p>`)
        +`<button type="button" class="rg-navgo" data-rg-nav tabindex="-1"></button><div class="rg-actions"><button type="button" class="map-btn rg-go" data-rg="done">✓ ${T('도착했어요','I’m here')}</button>${routeDone>0?`<button type="button" class="map-btn" data-rg="undo">↶ ${T('되돌리기','Undo')}</button>`:''}</div><div class="rg-links">${dirLinks(origin,target,mode)}</div></div>`;
    }
    /* 다녀온 곳: 지운 듯 접어 두되, 펼치면 다시 볼 수 있게 */
    if(routeDone>0) h+=`<details class="tl-donebox"><summary>✓ ${T(`다녀온 곳 ${routeDone}곳`,`${routeDone} visited`)}</summary><ol class="tl-done">${routeStops.slice(0,routeDone).map((s,i)=>`<li><button type="button" data-rg-jump="${i}" title="${T('여기서부터 다시','Resume from here')}"><span>✓</span>${html(nameOf(s.p))}<small>${s.t}</small></button></li>`).join('')}</ol></details>`;
    /* 지금 + 남은 곳: 하루씩, 사이에 이동 수단·시간 */
    let tl='';
    currentTrip.forEach((day,di)=>{
      if(!dayOk(di)) return;   /* v90: 지도에서 고른 일차만 목록에 */
      const ss=routeStops.map((s,i)=>[s,i]).filter(([s,i])=>s.day===di&&i>=routeDone); if(!ss.length) return;
      const C=guc(day.gu);
      tl+=`<li class="tl-day" style="--dc:${C.c};--dd:${C.d}">${T(`${di+1}일차 · ${day.gu}`,`Day ${di+1} · ${GU_EN[day.gu]||day.gu}`)}</li>`;
      ss.forEach(([s,i])=>{
        const a=i>0?routeStops[i-1]:null;
        if(a&&a.day===s.day&&i>routeDone){ const {g:lg,mode:md,min:mn}=legFor(a,s); if(lg){ tl+=`<li class="tl-move m-${md}" style="--dc:${C.c};--dd:${C.d}"><span>${MOVE_IC[md]||''} ${L(...ICON_NAME[md])} ${fmtMin(mn)}${fareShort(a.q,s.q,state.move)}</span></li>`; } }
        if(i===routeDone) tl+=`<li class="tl-stop now" style="--dc:${C.c};--dd:${C.d}"><span class="tl-dot">${i+1}</span><div class="tl-body">${nowCard}</div></li>`;
        else tl+=`<li class="tl-stop later" style="--dc:${C.c};--dd:${C.d}"><span class="tl-dot">${i+1}</span><button type="button" class="tl-row" data-rg-jump="${i}" title="${T('여기로 건너뛰기','Skip to here')}"><b>${html(nameOf(s.p))}</b><small>${s.t} · ${html(s.label)}</small></button></li>`;
      });
    });
    if(tl) h+=`<ol class="tl">${tl}</ol>`;
    if(!target){
      h+=`<div class="rg-finish"><img src="${CHAR['komi-cheer']}" alt=""><div><b>${T('일정을 다 돌았어요!','You finished the whole route!')}</b><span>${T('수고했어, 오늘도 즐거웠지?','Great job. Hope you had fun!')}</span></div></div><div class="rg-actions"><button type="button" class="map-btn" data-rg="undo">↶ ${T('되돌리기','Undo')}</button><button type="button" class="map-btn primary" data-rg="reset">${T('처음부터 다시','Start over')}</button></div>`;
    }
    const bnOpen=box.querySelector('.rg-busnum'), bnWas=bnOpen?bnOpen.open:null, bnFor=box.dataset.leg||'';
    box.innerHTML=h;
    /* v21: 같은 구간을 다시 그릴 때는 사용자가 접거나 편 '버스 번호 안내' 상태를 그대로 둔다 */
    const legKey=target?target.p.key+'@'+routeDone:''; box.dataset.leg=legKey;
    const bnNow=box.querySelector('.rg-busnum'); if(bnNow&&bnWas!==null&&bnFor===legKey) bnNow.open=bnWas;
    routeLive();
    /* 남은 곳 목록(v8부터 추천 경로 화면에서는 위 '전체 일정 줄'이 대신하므로 숨겨 둠): 일정 순서대로, 번호는 전체 일정 순번, 색은 일차 색 */
    const rest=routeStops.slice(routeDone);
    byId('place-list').innerHTML=rest.length?rest.map((s,k)=>{const i=routeDone+k, p=s.p;
      return `<li class="place-row rg-row${k===0?' rg-next':''}${selected===p.id?' selected':''}" data-place-row="${p.id}" style="--dc:${guc(s.gu).c};--dd:${guc(s.gu).d}"><div class="place-row-main"><button type="button" class="place-select" data-place="${p.id}"><span class="rg-num">${i+1}</span><span><strong>${html(nameOf(p))}</strong><small>${dayName(s.day)} · ${s.t} · ${html(s.label)}${k===0?T(' · 다음 목적지',' · Next'):''}</small></span></button></div></li>`;}).join('')
      : `<li class="map-empty">${T('남은 곳이 없어요. 오늘도 수고했어!','Nothing left. Nicely done!')}</li>`;
  }
  /* v8.1: 기본은 '하루 전체'(그날 남은 곳 + 지금 구간)가 한 화면에, 버튼으로 '이 구간 크게' */
  let legZoom=false;
  function fitLeg(){
    if(!map||!routeOn()) return;
    const {target,origin}=routeLeg();
    const nav=(navCur&&navCur.target===target)?navCur:buildNav();
    let pts=nav.path?nav.path.pts:[target,origin].filter(Boolean).map(s=>s.p.coords);
    if(!legZoom&&target) pts=pts.concat(routeStops.filter((s,i)=>s.day===target.day&&(i>=routeDone||s===origin)).map(s=>s.p.coords));
    /* 한 구간은 가까운 경우가 많아서, 배경 타일의 최대 레벨(예비 지도는 13)보다 더 확대해도 된다(구 경계 지도는 벡터라 깨지지 않음) */
    const zMax=Math.min(16,map.getMaxZoom()||16);
    if(pts.length>1) map.fitBounds(Leaf.latLngBounds(pts),{padding:[80,80],maxZoom:zMax,animate:!reducedMotion()});
    else if(pts.length) map.setView(pts[0],Math.min(15,zMax),{animate:!reducedMotion()});
    else fitPins();
  }
  function stepRoute(action){
    if(action==='done'&&routeDone<routeStops.length) routeDone++;
    else if(action==='undo'&&routeDone>0) routeDone--;
    else if(action==='reset') routeDone=0;
    else if(/^\d+$/.test(action)) routeDone=Math.min(+action,routeStops.length); /* v8: 일정 줄에서 고른 곳으로 건너뛰기 */
    saveRoute(); selected=null; filter(); fitLeg(); navAfterStep(action);
  }
  function routeIcon(num,cls,dc,dd,label,kind){
    return Leaf.divIcon({className:'rg-marker',html:`<span class="rg-pin ${cls}" style="--dc:${dc};--dd:${dd}">${num}${kind&&KIND_IC[kind]?`<span class="rg-k" aria-hidden="true">${KIND_IC[kind]}</span>`:''}</span>${label?`<span class="rg-tag" style="--dd:${dd}">${label}</span>`:''}`,iconSize:[0,0],iconAnchor:[0,0]});
  }
  /* ===== v6 지도 꾸미기 =====
     - 여행에 들어간 구(1~3일차)를 구 색 테두리·이름표로 표시
     - 지금 구간 말고 다른 구간도 실제 길을 따라 흐리게 그려서 하루 전체 동선이 보이게(다녀온 구간은 회색)
     - 지금 구간 가운데에 '🚶 11분 · 760 m' 이름표, 고른 캐릭터가 길을 따라 걸어가는 움직임
     - 왼쪽 아래 범례: 날짜별 구 색과 선 모양 */
  let walker=null, walkRaf=0, walkKey='';
  function stopWalker(){ cancelAnimationFrame(walkRaf); walkRaf=0; walkKey=''; if(walker){ walker.remove(); walker=null; } }
  /* v21 깜빡임 고침: 캐릭터는 routeLayer(다시 그릴 때마다 지워짐)가 아니라 지도에 직접 붙이고, 같은 구간·같은 길이면 그대로 둔다.
     예전엔 다시 그릴 때마다 캐릭터를 새로 만들어 출발점으로 튀고 얼굴 그림도 다시 떠서 깜빡였다 */
  function startWalker(){ stopWalker(); }   /* v34: 길을 따라 걷는 아이콘 대신 내 실시간 위치 아이콘(markerIcon)을 쓴다 */
  function tripDecor(target,origin){
    if(NV){ byId('map-legend').hidden=true; return; }   /* v72: 안내 중엔 지금 구간만 */
    const opt=o=>({interactive:false,lineCap:'round',lineJoin:'round',...o});
    /* 1) 여행에 들어간 구 강조 */
    const sdD=shownDay(), gus=[...new Set(currentTrip.filter((d,i)=>sdD<0||i===sdD).map(d=>d.gu))];
    gus.forEach(g=>{
      const shape=BUSAN_GU.find(x=>x.n===g); if(!shape) return; const C=guc(g), dayNo=sdD>=0?sdD+1:currentTrip.findIndex(d=>d.gu===g)+1;
      Leaf.polygon(shape.p,{pane:'guhi',color:C.c,weight:2.5,opacity:.85,dashArray:'7 6',fillColor:C.c,fillOpacity:.07,interactive:false}).addTo(routeLayer);
      const ring=shape.p.reduce((a,b)=>b.length>a.length?b:a,[]), c=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]);
      Leaf.marker(c,{icon:Leaf.divIcon({className:'gu-hi-label',html:`<span style="--gd:${C.d}">${T(`${dayNo}일차 · ${g}`,`Day ${dayNo} · ${GU_EN[g]}`)}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:-500}).addTo(routeLayer);
    });
    /* 2) 다른 구간들도 실제 길로 (지금 구간은 아래에서 진하게 따로) · v8: 지도에 실제로 그린 선 종류만 범례에 */
    const lgKinds=new Set(), partKind=pt=>pt.approx&&pt.kind!=='subway'?'approx':pt.kind==='subway'||pt.kind==='bus'||pt.kind==='taxi'?pt.kind:'walk'; /* 도보·역까지 걷기 같은 선 */
    for(let j=1;j<routeStops.length;j++){
      const a=routeStops[j-1], b=routeStops[j]; if(a.day!==b.day||!dayOk(b.day)) continue;
      if(origin&&target&&b===target&&a===origin) continue;
      const {g,mode}=legFor(a,b);
      const parts=legParts(a,b,mode,g), pts=pathOf(parts).pts, done=j<routeDone;
      const C=guc(b.gu);
      Leaf.polyline(pts,opt({color:'#fff',weight:7,opacity:.8})).addTo(routeLayer);
      if(done){ Leaf.polyline(pts,opt({color:'#9aa4b6',weight:3.5,opacity:.8,dashArray:'4 7'})).addTo(routeLayer); lgKinds.add('done'); }
      else parts.forEach(pt=>{ lgKinds.add(partKind(pt)); partLines(pt,C.c,C.d,.65).forEach(l=>l.addTo(routeLayer)); });
    }
    if(origin&&target&&navCur&&navCur.parts) navCur.parts.forEach(pt=>lgKinds.add(partKind(pt)));
    /* 3) 다녀온 곳은 작은 회색 ✓ 핀 */
    routeStops.slice(0,routeDone).forEach((s,i)=>{ if(origin&&s===origin||!dayOk(s.day)) return;
      Leaf.marker(s.p.coords,{icon:Leaf.divIcon({className:'rg-marker',html:`<span class="rg-trip-pin done">✓</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:-200}).addTo(routeLayer); });
    /* 4) 범례 */
    const lg=byId('map-legend');
    if(hiddenLines.size) lgKinds.add('local');
    lg.innerHTML=(currentTrip.length>1&&sdD<0?`<div class="lg-row">${currentTrip.map((d,i)=>{const C=guc(d.gu);return `<span class="lg-gu" style="--g:${C.c};--gd:${C.d}"><i></i>${T(`${i+1}일차 ${d.gu}`,`Day ${i+1} ${GU_EN[d.gu]}`)}</span>`;}).join('')}</div>`:'')
      +`<div class="lg-row">${legendLines(lgKinds)}</div>`;
    lg.hidden=false;
  }
  /* v8: 범례 선 모양 (지도에 실제로 있는 것만) · v10: 도보·버스·지하철을 색과 무늬로 확실히 나눈다 */
  const LG_LN={
    walk:['<path d="M3 4H23" stroke="#d9dee6" stroke-width="7" stroke-linecap="round"/><path d="M3 4H23" stroke="#fff" stroke-width="5.6" stroke-linecap="round"/><path d="M3 4H23" stroke="#ff6b57" stroke-width="3.4" stroke-linecap="round" stroke-dasharray="0.1 5.5"/>','🚶 도보','🚶 Walk'],
    access:['<path d="M3 4H23" stroke="#d9dee6" stroke-width="5.5" stroke-linecap="round"/><path d="M3 4H23" stroke="#fff" stroke-width="4.2" stroke-linecap="round"/><path d="M3 4H23" stroke="#ff6b57" stroke-opacity=".75" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="0.1 4"/>','🚶 역·정류장까지 걷기','🚶 To station/stop'],
    bus:['<path d="M3 4H23" stroke="#d9dee6" stroke-width="7.5" stroke-linecap="round"/><path d="M3 4H23" stroke="#fff" stroke-width="6.2" stroke-linecap="round"/><path d="M3 4H23" stroke="#17a865" stroke-width="4.4" stroke-linecap="round"/><path d="M6 4H20" stroke="#fff" stroke-width="1.1" stroke-dasharray="4 3"/>','🚌 버스(정류장 → 정류장)','🚌 Bus (stop to stop)'],
    subway:['<path d="M3 4H23" stroke="#d9dee6" stroke-width="7.5" stroke-linecap="round"/><path d="M3 4H23" stroke="#fff" stroke-width="6.2" stroke-linecap="round"/><path d="M3 4H23" stroke="#f06a00" stroke-width="4.4" stroke-linecap="round"/><path d="M3 4H23" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-dasharray="0.1 4"/>','🚇 지하철(노선 색)','🚇 Subway (line color)'],
    approx:['<path d="M2 4H24" stroke="#8a94a6" stroke-width="2.5" stroke-dasharray="4 3"/>','길 자료 없음(곧은 선)','No road data (straight)'],
    local:['<path d="M2 4H24" stroke="#5b3a0a" stroke-width="6" stroke-linecap="round"/><path d="M2 4H24" stroke="#ffd36b" stroke-width="2.5" stroke-linecap="round"/>','🌿 현지인 길','🌿 Local path'],
    done:['<path d="M2 4H24" stroke="#9aa4b6" stroke-width="3" stroke-dasharray="4 4"/>','다녀온 길','Done']};
  const legendLines=kinds=>Object.keys(LG_LN).filter(k=>kinds.has(k)).map(k=>`<span class="lg-ln"><svg viewBox="0 0 26 8">${LG_LN[k][0]}</svg>${T(LG_LN[k][1],LG_LN[k][2])}</span>`).join('');
  /* ===== v10 선 모양 (수단마다 색 + 무늬가 다르다) =====
     - 도보: 빨간 동글 점선(발자국). 역·정류장까지 걷기는 조금 가늘게
     - 버스: 초록 굵은 실선 + 가운데 흰 차선(차도 느낌) + 지금 구간은 흐르는 점
     - 지하철: 짙은 테두리 + 노선 색 + 흰 침목 무늬(선로 느낌) + 역 점
     - 길 자료가 없는 부분: 회색 끊은 곧은 선 (실제 길과 다를 수 있음)
     - 숨은 길: 갈색 테두리 + 노란 속선(산책로 느낌), 🌿 이름표 */
  /* v36 카툰 선: 우리 화면 버튼처럼 남색(#10345e) 굵은 테두리 + 밝은 속선 + 수단별 무늬.
     - 도보: 크림색 길 위에 산호색 동글 발자국 점 / 역·정류장까지 걷기는 조금 가늘게
     - 버스: 초록 굵은 길 + 가운데 흰 차선(지금 구간은 흐름)
     - 지하철: 노선 색 + 흰 침목 점
     - 길 자료 없음: 회색 끊은 선 */
  /* v53 노선 디자인 다시: 남색 굵은 테두리(탁하고 겹치면 지저분) → 흰 테두리 + 은은한 그림자, 지금 구간은 수단 색 빛 번짐.
     - 도보: 흰 길 위 산호색 동글 발자국 점 / 역·정류장까지 걷기는 더 가늘고 옅게
     - 버스: 초록 실선 + 가운데 가는 흰 차선(지금 구간은 흐름)
     - 지하철: 노선 색 실선 + 가운데 흰 선로 점
     - 다른 구간(지금 구간 아님): 더 가늘고 옅게 → 지금 갈 길이 한눈에 */
  /* v53 깜빡임 고침: 지금 구간의 흐르는 선(rgFlow)이 경로 그림(SVG 하나에 선 60여 개)을 통째로 1초에 6번 다시 칠했고,
     배경 벡터 지도와 그래픽카드를 같이 쓰면서 선·핀이 사라졌다 나타났다. → 흐르는 선만 따로 떼어 낸 작은 층(rgflow)에 그려,
     움직여도 나머지 경로 그림은 다시 칠하지 않게 한다. 빛 번짐 선도 두 줄 → 한 줄 */
  let flowR=null;
  function flowRenderer(){
    if(!flowR&&map){ const pn=map.createPane('rgflow'); pn.style.zIndex=450; pn.style.pointerEvents='none'; flowR=Leaf.svg({pane:'rgflow'}); }
    return flowR;
  }
  function partLines(pt,dc,dd,op=1,cur=false){
    const o=x=>({interactive:false,lineCap:'round',lineJoin:'round',...x}), w=cur?1:.76, out=[];
    const CASE='rt-case', fade=1; op=cur?op:Math.max(op,.88);   /* 다른 구간: 조금 가늘게만, 색은 또렷하게 */
    if(pt.approx&&pt.kind!=='subway'){ out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:7*w,opacity:.9*op,className:CASE}))); out.push(Leaf.polyline(pt.pts,o({color:'#8a94a6',weight:3.2*w,opacity:op,dashArray:'6 7'}))); return out; }
    const glow=c=>{ if(cur) out.push(Leaf.polyline(pt.pts,o({color:c,weight:19,opacity:.16*op}))); };
    const flow=cur?{className:'rg-flow',renderer:flowRenderer()}:{};   /* 움직이는 선은 따로 떼어 낸 층에 */
    const shade=wt=>out.push(Leaf.polyline(pt.pts,o({color:'#10273d',weight:wt+2.5,opacity:.16*op})));   /* 흰 테두리 밖 얇은 그림자(필터 없이) */
    if(pt.kind==='subway'){
      const c=pt.line.color; glow(c);
      shade(12*w); out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:12*w,opacity:op,className:CASE})));
      out.push(Leaf.polyline(pt.pts,o({color:c,weight:8*w,opacity:fade*op})));
      out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:2.6*w,opacity:.9*op,dashArray:'0.1 9'})));
    } else if(pt.kind==='bus'||pt.kind==='taxi'){
      const c=pt.kind==='taxi'?'#e39a12':'#17a865'; glow(c);
      shade(12*w); out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:12*w,opacity:op,className:CASE})));
      out.push(Leaf.polyline(pt.pts,o({color:c,weight:8*w,opacity:fade*op})));
      out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:1.8*w,opacity:.85*op,dashArray:'8 10',lineCap:'butt',...flow})));
    } else {
      const acc=false, c='#ff6b57'; if(!acc) glow(c); /* 역·정류장까지 걷기도 도보와 같은 점선 */
      shade((acc?7:9.5)*w); out.push(Leaf.polyline(pt.pts,o({color:'#fff',weight:(acc?7:9.5)*w,opacity:(acc?.85:1)*op,className:CASE})));
      out.push(Leaf.polyline(pt.pts,o({color:c,weight:(acc?3.6:5.2)*w,opacity:(acc?.75:1)*fade*op,dashArray:acc?'0.1 7':'0.1 10',...flow})));
    }
    return out;
  }
  /* ===== v7 숨은 길 레이어 ===== '🌿 숨은 길' 버튼으로 켜고 끈다. 경로 따라가기 중에는 다음 목적지 가까이(1.5km) 있는 숨은 길을 자동으로 보여 준다 */
  let hiddenLayer=null, hiddenOn=false; const hiddenLines=new Map();
  function hiddenPopup(h){
    const s=h.pts[0], e=h.pts[h.pts.length-1];
    const kakao=`https://map.kakao.com/link/to/${encodeURIComponent(h.ko)},${s[0]},${s[1]}`;
    return `<div class="hid-pop"><b>🌿 ${html(HN(h))}</b><small>${html(GN(h.gu))} · ${T('약','about')} ${fmtDist(h.m)}</small><p>${html(L(...h.d))}</p><p class="hid-src">${T('근거','Source')}: ${html(h.src)}${h.chk?T(' · 설명 [확인 필요]',' · description unverified'):''}</p><a class="map-btn" href="${html(kakao)}" target="_blank" rel="noopener noreferrer">${T('시작점까지 길찾기 ↗','Directions to start ↗')}</a></div>`;
  }
  function drawHidden(only){
    if(!map) return; hiddenLayer.clearLayers(); hiddenLines.clear();
    const list=only||(hiddenOn?HIDDEN:[]);
    list.forEach(h=>{
      const o={lineCap:'round',lineJoin:'round'};
      Leaf.polyline(h.pts,{...o,color:'#fff',weight:11,opacity:.9,interactive:false}).addTo(hiddenLayer);
      Leaf.polyline(h.pts,{...o,color:'#5b3a0a',weight:7,opacity:.95,interactive:false}).addTo(hiddenLayer);
      const top=Leaf.polyline(h.pts,{...o,color:'#ffd36b',weight:3,opacity:1,dashArray:'10 6'}).addTo(hiddenLayer);
      top.bindPopup(hiddenPopup(h)); hiddenLines.set(h.id,top);
      const mid=h.pts[Math.floor(h.pts.length/2)];
      Leaf.marker(mid,{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="hid-tag">🌿 ${html(HN(h))}</span>`,iconSize:[0,0]}),keyboard:false,zIndexOffset:600}).on('click',()=>top.openPopup(mid)).addTo(hiddenLayer);
    });
  }
  function hiddenForRoute(){
    return [];   /* v72: 지도에서 현지인 길을 뺐다 */
  }
  function showHidden(id){
    const h=HIDDEN.find(x=>x.id===id); if(!h) return;
    /* v8: '현지인 길' 탭으로 열고 그 길을 고른다 */
    hiddenOn=true; localSel=id; localTab='path'; courseSel=null; byId('route-only').checked=false; selected=null;
    switchTab('map'); filter();
    /* 탭을 바꾸면 지도가 전체 핀에 맞춰 다시 움직이므로, 그 뒤에 숨은 길로 맞춘다 */
    setTimeout(()=>focusLocal(id,false),450);
    requestAnimationFrame(()=>{
      byId('map-view').scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}); });
  }
  /* ===== v8 지도 보기 방식: explore(둘러보기) · route(추천 경로) · local(현지인 길) =====
     route = 기존 '내 경로 따라가기'(route-only), local = 기존 '숨은 길' 켜기(hiddenOn) */
  let localSel=null, localTab='course', courseSel=null;
  const mapMode=()=>routeOn()?'route':hiddenOn?'local':'explore';
  function syncMode(){
    const m=mapMode(); byId('map-sidebar').dataset.mode=m;
    { const fp=byId('fit-places'); if(fp){ fp.disabled=m!=='explore'; fp.title=m!=='explore'?T('둘러보기에서만 쓸 수 있어요','Only in Explore'):''; } }   /* v53: 추천 경로·현지인 추천에서는 '전체 핀 보기'가 필요 없어 음영 처리 */
    document.querySelectorAll('#map-mode [data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===m)));
    byId('local-guide').hidden=m!=='local';
  }
  function setMode(m){
    if(m===mapMode()) return;
    selected=null; localSel=null; courseSel=null;
    byId('route-only').checked=m==='route'; hiddenOn=m==='local';
    if(m==='route'){byId('place-search').value='';byId('map-category').value='all';byId('map-district').value='all';byId('saved-only').checked=false;}
    filter();
    if(m==='route') fitLeg();
    else if(m==='local'&&map) map.fitBounds(Leaf.latLngBounds(localTab==='course'?LOCAL_ROUTES.flatMap(c=>c.stops.map(lrPt).filter(Boolean)):HIDDEN.flatMap(h=>h.pts)),{padding:[40,40],animate:!reducedMotion()});
    else fitPins();
  }
  /* ===== v12 현지인 추천 경로 =====
     예전 '현지인 코스'(믿음 점수로 고른 밥집 → 숨은 길 → 카페)는 현지인 글 근거가 없었고, 가게가 최대 6km 떨어지기도 하고 곧은 점선으로 이어서 어색했다 → 뺐다.
     지금은 '부산 사람이 직접 쓴 글'에 나온 동선만 쓴다. 근거·뺀 글: sunghan/research/2026-11-20-local-routes.md
     - 판정: 글쓴이가 본문에서 부산에서 나고 자랐다/살았다고 밝힌 글만 '현지인 글'. 제목의 '현지인 추천' 꼬리표만 있는 글은 세지 않음
     - 검색으로 찾은 18건 중 15건을 읽음 → 현지인이라고 밝힌 글 5건 → 동선이 있는 2건 + 거주는 안 밝혔지만 자주 걷는다고 쓴 1건([확인 필요])
     - 글쓴이 닉네임은 규칙(공개 자료에 닉네임 넣지 않음)에 따라 적지 않는다
     - 장소 사이 선: FOSSGIS OSRM 걷기 경로(OpenStreetMap). 글에서 버스를 탄 구간만 버스 */
  const LR_FOUND={found:18,read:15,local:5,used:2,habit:1};
  const LOCAL_ROUTES=[
    {id:'nampo-rain',gu:'중구',lvl:'self',
     title:['토박이의 비 오는 날 남포동 코스','A Busan native’s rainy-day Nampo walk'],
     who:['글쓴이가 본문에 ‘부산 토박이’라고 씀','The writer calls themselves a Busan native'],
     src:{site:['브런치 개인 글','Personal Brunch post'],date:'2024-02-15',url:'https://brunch.co.kr/@pocarisweet27/10'},
     tip:['비가 오면 사람이 적어 시장 골목을 걷기 좋았대요. 실내(도서관·시장 아케이드)가 많아요.','Fewer crowds in the rain; mostly indoor stops (library, covered market).'],
     stops:[
       {n:'북두칠성도서관',en:'Bukduchilseong Library',k:'spot',approx:1,why:['부산역 10번 출구 쪽 하늘공원으로 나가면 차도로 가지 않고 안전하게 내려가는 길이 있대요','From Busan Station exit 10, a skywalk park leads down safely, away from traffic']},
       {n:'국제시장',en:'Gukje Market',k:'spot',mv:'bus',why:['비가 세게 와서 버스를 타고 바로 넘어갔대요','It rained hard, so the writer took a bus straight here']},
       {n:'이승학돈가스 본점',en:'Lee Seung-hak Donkatsu',k:'meal',why:['줄 없이 바로 앉아 10분쯤 만에 음식이 나왔대요','No queue; food came in about 10 minutes']},
       {n:'부평깡통시장',en:'Bupyeong Kkangtong Market',k:'spot',approx:1,why:['비 오는 날이라 평소보다 사람이 적어 이야기하며 걷기 좋았대요','Quieter than usual in the rain, easy to stroll and chat']},
       {n:'아인스크레페',en:'Eins Crepe',k:'cafe',why:['글쓴이가 ‘부산에서 제일 맛있는 크레페 가게’로 데려간 곳','The writer’s pick for the best crepes in Busan']},
       {n:'용두산공원',en:'Yongdusan Park',k:'spot',why:['공원 가는 길이 운치 있다고 했어요','The way up to the park has atmosphere']}]},
    {id:'suyeong-mangmi',gu:'수영구',lvl:'former',
     title:['수영구 20년 산 기자의 수영·망미 골목 걷기','Suyeong & Mangmi lanes, by a writer who lived here 20+ years'],
     who:['글쓴이가 ‘수영구에서 20년 넘게 살았다’고 씀 (지금 사는 곳은 안 밝힘)','The writer says they lived in Suyeong-gu for 20+ years'],
     src:{site:['부산시보 ‘함께 걷는 부산 길 ⑦’','Busan city magazine, “Walking Busan ⑦”'],date:'2020-07-02',url:'https://www.busan.go.kr/news/specnews/view?dataNo=64462&gugun=Next'},
     tip:['2020년 글이라 가게·공간 운영은 바뀌었을 수 있어요 [확인 필요]. F1963 앞뒤로 거리가 조금 있어요.','Written in 2020; venues may have changed. The stretch to and from F1963 is a little longer.'],
     stops:[
       {n:'수영팔도시장',en:'Suyeong Paldo Market',k:'spot',why:['수영우체국 앞에서 출발. 즉석 오뎅·순대·옛날통닭을 먹으며 시작','Start by the post office; fish cakes, sundae and old-style fried chicken']},
       {n:'수영성마을박물관',en:'Suyeongseong Village Museum',k:'spot',approx:1,why:['옛 좌수영성 마을 이야기를 보여 주는 작은 박물관','A small museum about the old naval fortress village']},
       {n:'수영사적공원',en:'Suyeong Historical Park',k:'spot',why:['천연기념물 곰솔(제270호)·푸조나무(제311호)가 있어요','Home to two natural-monument trees']},
       {n:'수영민속예술관',en:'Suyeong Folk Arts Hall',k:'spot',why:['수영 민속놀이를 하는 놀이마당','Courtyard for Suyeong folk performances']},
       {n:'F1963',en:'F1963',k:'spot',why:['글에서 ‘제법 멀다’고 한 다음 구간. 헌책방과 공장을 고친 문화공간','A longer hop; a converted wire factory with a secondhand bookshop']},
       {n:'망미단길',en:'Mangmi-dan-gil',k:'spot',why:['F1963에서 대나무 숲길을 지나 수영고가 아래 비콘그라운드(글을 쓸 때 개장 예정, 지금 운영은 [확인 필요])를 거쳐 망미역 근처 골목으로. 카페에서 마무리','From F1963 through a bamboo path, under the overpass past Beacon Ground (opening at the time; check now), to the lanes by Mangmi Station; finish at a cafe']}]},
    {id:'mipo-rail',gu:'해운대구',lvl:'habit',
     title:['송정 → 미포 옛 철길 해안 산책','Songjeong to Mipo along the old coastal railway'],
     who:['글쓴이가 ‘보통은 송정해수욕장에서 출발’한다며 자주 걷는다고 씀. 부산에 산다고는 안 밝혀서 [확인 필요]','The writer says they usually start at Songjeong; residence not stated (unverified)'],
     src:{site:['클리앙 사용기 게시판','Clien community board'],date:'2024-10-14',url:'https://www.clien.net/service/board/use/18820176'},
     tip:['거의 평지 데크길이라 계단이 없어 어르신과 함께 걸어도 된대요. 편도 약 1시간 30분. 다릿돌전망대는 바닥이 유리예요.','Mostly flat boardwalk, no stairs; about 90 min one way. Daritdol lookout has a glass floor.'],
     stops:[
       {n:'송정해수욕장',en:'Songjeong Beach',k:'spot',why:['글쓴이가 보통 출발하는 곳','Where the writer usually starts']},
       {n:'구덕포',en:'Gudeokpo',k:'spot',why:['송정 옆 작은 포구. 이날은 여기서 출발','A small cove next to Songjeong']},
       {n:'다릿돌전망대',en:'Daritdol Skywalk',k:'spot',why:['바닥 전체가 유리라 못 지나가는 사람도 있대요','All-glass floor; some people can’t cross it']},
       {n:'청사포',en:'Cheongsapo',k:'spot',why:['건널목에서 기차가 지나갈 때 바다와 함께 찍으면 예쁘대요. 캡슐열차 타는 곳','Photo spot at the rail crossing; sky capsule boarding']},
       {n:'해월전망대',en:'Haewol Lookout',k:'spot',why:['청사포 뒤 숲 구간이 ‘가장 아름다운 구간’이라고 했어요','The forest stretch after Cheongsapo is “the most beautiful part”']},
       {n:'미포',en:'Mipo',k:'spot',why:['해운대 끝 작은 포구에서 마무리. 해변열차는 주말에 대기가 길대요','Finish at Mipo; beach-train queues are long on weekends']},
       {n:'동백섬',en:'Dongbaek Island',k:'spot',opt:1,why:['더 걷고 싶으면 해운대해수욕장 지나 동백섬까지 (선택)','Optional: on past Haeundae Beach to Dongbaek Island']}]}
  ];
  const LR_LVL={self:['🏠 본인이 부산 토박이','🏠 Busan native'],former:['🏠 20년 넘게 산 사람','🏠 20+ years in the area'],habit:['🚶 자주 걷는 사람 · 거주 [확인 필요]','🚶 Regular walker · residence unverified']};
  /* 좌표: 앱 COORDS → 없으면 아래 표. OpenStreetMap Nominatim·Overpass 장소 검색(장소마다 1건) 또는 글에 적힌 주소(2026-11-20). 위치 대략: 북두칠성도서관(부산역 10번 출구 좌표로 대신), 부평깡통시장(부평1길), 수영성마을박물관(수영성로). 비콘그라운드는 지도 자료에 없어 핀 대신 설명으로 */
  const LR_COORD={"북두칠성도서관":[35.11512,129.03992],"국제시장":[35.101164,129.028193],"이승학돈가스 본점":[35.100413,129.031242],"부평깡통시장":[35.10131,129.025817],"아인스크레페":[35.098948,129.032627],
    "수영팔도시장":[35.169582,129.117094],"수영성마을박물관":[35.169993,129.118571],"수영민속예술관":[35.171221,129.113955],"망미단길":[35.171753,129.107523],
    "송정해수욕장":[35.177653,129.198583],"구덕포":[35.169012,129.196551],"다릿돌전망대":[35.164114,129.195984],"청사포":[35.161258,129.191384],"해월전망대":[35.155249,129.180968],"미포":[35.158084,129.172935],"동백섬":[35.154064,129.152086]};
  const lrPt=s=>COORDS[s.n]||LR_COORD[s.n]||null;
  /* 구간 하나: 글에서 버스를 탔으면 버스(차도), 아니면 걷기. 키 'lr:이름' (파일에 넣어 둔 길, 없으면 화면에서 받아 옴) */
  function lrLegs(c){
    const out=[];
    for(let i=1;i<c.stops.length;i++){
      const a=c.stops[i-1], b=c.stops[i], A=lrPt(a), B=lrPt(b); if(!A||!B) continue;
      const mode=b.mv==='bus'?'bus':'walk';
      const parts=legGeom('lr:'+a.n,'lr:'+b.n,mode,{bp:null,sub:null},A,B);
      const P=pathOf(parts), d=parts.reduce((s,p)=>s+(p.d||0),0)||P.total;
      const min=mode==='bus'?Math.round(d/1000/17*60+7):Math.max(1,Math.round(d/1000/walkKmh()*60));
      out.push({a,b,mode,parts,d,min,approx:parts.some(p=>p.approx),opt:!!b.opt});
    }
    return out;
  }
  function localCourses(){ return LOCAL_ROUTES; }
  function courseOf(id){ return LOCAL_ROUTES.find(c=>c.id===id); }
  function courseHTML(c,near){
    const on=courseSel===c.id, legs=lrLegs(c);
    const main=legs.filter(l=>!l.opt), tot=main.reduce((s,l)=>s+l.min,0), dist=main.reduce((s,l)=>s+l.d,0);
    let steps='';
    c.stops.forEach((s,i)=>{
      const leg=legs.find(l=>l.b===s);
      if(leg) steps+=`<li class="lr-mv m-${leg.mode}${leg.opt?' opt':''}"><span>${leg.mode==='bus'?'🚌':'🚶'} ${leg.mode==='bus'?T('버스','Bus'):T('걷기','Walk')} ${T(`약 ${fmtMin(leg.min)}`,`~${fmtMin(leg.min)}`)} · ${fmtDist(leg.d)}${leg.approx?T(' · 길 받는 중(대략)',' · rough'):''}</span></li>`;
      steps+=`<li class="lr-st${s.opt?' opt':''}"><span class="n">${i+1}</span><button type="button" class="lr-nm" data-lr-stop="${c.id}:${i}"><b>${html(T(s.n,s.en))}</b>${s.opt?`<em>${T('선택','optional')}</em>`:''}${s.approx?`<em class="ap">${T('위치 대략','approx.')}</em>`:''}</button><small>${html(T(...s.why))}</small></li>`;
    });
    return `<li class="lcc-card lr-card${on?' on':''}" data-lcc="${c.id}"><button type="button" class="lcc-head" data-lcc-go="${c.id}" aria-pressed="${on}"><span class="lcc-k">🧭 ${T('현지인 추천 경로','LOCAL ROUTE')} · ${html(GN(c.gu))}${near?T(' · 내 추천 경로 근처',' · near my route'):''}</span><strong>${html(T(...c.title))}</strong><small>${T(`${c.stops.filter(s=>!s.opt).length}곳 · 이동 약 ${fmtMin(tot)} · ${fmtDist(dist)}`,`${c.stops.filter(s=>!s.opt).length} stops · ~${fmtMin(tot)} moving · ${fmtDist(dist)}`)}</small><span class="lr-lvl lv-${c.lvl}">${html(T(...LR_LVL[c.lvl]))}</span></button>
      <div class="lr-who"><b>${T('누가 쓴 길?','Whose route?')}</b> ${html(T(...c.who))}<br><a href="${html(c.src.url)}" target="_blank" rel="noopener noreferrer">${html(T(...c.src.site))} · ${c.src.date} ↗</a></div>
      <ol class="lcc-steps lr-steps">${steps}</ol><p class="lcc-why">💡 ${html(T(...c.tip))}</p>
      <div class="lcc-acts"><button type="button" class="map-btn primary" data-lr-sim="${c.id}">▶ ${T('미리 걸어 보기','Preview walk')}</button><a class="map-btn" href="${html(kakaoLink(c))}" target="_blank" rel="noopener noreferrer">${T('카카오맵 길찾기 ↗','Kakao Map ↗')}</a></div></li>`;
  }
  const kakaoLink=c=>{ const s=c.stops.filter(x=>!x.opt), a=s[0], b=s[s.length-1], A=lrPt(a), B=lrPt(b); return `https://map.kakao.com/link/by/walk/${encodeURIComponent(a.n)},${A[0]},${A[1]}/${encodeURIComponent(b.n)},${B[0]},${B[1]}`; };
  function renderLocal(){
    const box=byId('local-guide');
    const nearH=new Set(HIDDEN.filter(h=>routeStops.some(s=>h.pts.some((c,i)=>i%4===0&&kmBetween(s.p.coords,c)<=1.5))).map(h=>h.id));
    const nearC=new Set(LOCAL_ROUTES.filter(c=>c.stops.some(s=>{const P=lrPt(s);return P&&routeStops.some(r=>kmBetween(r.p.coords,P)<=1.5);})).map(c=>c.id));
    const tabs=`<div class="lc-tabs" role="group" aria-label="${T('현지인 추천 보기','Local view')}"><button type="button" data-lc-tab="course" aria-pressed="${localTab==='course'}">🧭 ${T('현지인 추천 경로','Local routes')}</button><button type="button" data-lc-tab="path" aria-pressed="${localTab==='path'}">🌿 ${T('숨은 길','Hidden paths')}</button></div>`;
    if(localTab==='course'){
      const cs=[...LOCAL_ROUTES].sort((a,b)=>nearC.has(b.id)-nearC.has(a.id));
      box.innerHTML=tabs+`<div class="lc-intro"><b>🧭 ${T('부산 사람이 직접 걸은 길','Routes Busan people actually walked')}</b><p>${T('관광 안내가 아니라 부산 사람이 블로그·커뮤니티에 직접 쓴 동선을 그대로 옮겼어요. 장소마다 글쓴이가 든 이유를 붙였어요.','Routes copied from posts Busan people wrote themselves, with the writer’s reasons for each stop.')}</p><details class="lc-src"><summary>${T(`글 ${LR_FOUND.found}건 중 ${LR_FOUND.read}건을 읽었어요 · 어떻게 골랐나요?`,`Read ${LR_FOUND.read} of ${LR_FOUND.found} posts · how were these chosen?`)}</summary><p>${T(`글쓴이가 본문에서 부산에서 나고 자랐거나 살았다고 밝힌 글만 ‘현지인 글’로 셌어요(${LR_FOUND.read}건 중 ${LR_FOUND.local}건). 그중 순서 있는 동선이 있는 ${LR_FOUND.used}건과, 거주는 안 밝혔지만 자주 걷는다고 쓴 ${LR_FOUND.habit}건([확인 필요] 표시)을 경로로 만들었어요. 제목에만 ‘현지인 추천’이 붙은 글, 광고·업체 채널 글은 뺐어요. 네이버 블로그 검색은 이번에 볼 수 없어서 표본이 작아요 [확인 필요]. 2026-11-20 조사.`,`Only posts where the writer says in the text that they are from or lived in Busan count as local (${LR_FOUND.local} of ${LR_FOUND.read}). ${LR_FOUND.used} had an ordered route; ${LR_FOUND.habit} more is from a regular walker (residence unverified). Posts labelled “local” only in the title, ads and brand channels were excluded. Naver blogs could not be searched this time, so the sample is small. Surveyed 2026-11-20.`)}</p></details></div><ol class="lc-list">${cs.map(c=>courseHTML(c,nearC.has(c.id))).join('')}</ol>`;
      return;
    }
    const list=[...HIDDEN].sort((a,b)=>(nearH.has(b.id)-nearH.has(a.id)));
    const ok=HIDDEN.filter(h=>!h.chk).length;
    let h=tabs+`<div class="lc-intro"><b>🌿 ${T('숨은 길','Hidden paths')}</b><p>${T('관광지 사이를 큰길·차로만 잇지 않고, 동네 골목·계단길·해안 산책로로 걸어 보는 길이에요. 추천 경로 중간에 끼워 걷기 좋아요.','Instead of main roads between sights, walk through neighborhood lanes, stairways and coastal trails.')}</p>`
      +`<p class="lc-src">${T(`${HIDDEN.length}곳 중 ${ok}곳은 기사 근거가 있고, ${HIDDEN.length-ok}곳은 OpenStreetMap 길 이름만 근거라 설명이 [확인 필요]예요. 현지인 글 근거는 없어요.`,`${ok} of ${HIDDEN.length} have news sources; ${HIDDEN.length-ok} rely on OpenStreetMap names only (unverified). Not from local posts.`)}</p></div>`;
    h+=`<ol class="lc-list">${list.map(x=>{const s=x.pts[0], min=Math.max(1,Math.round(x.m/1000/walkKmh()*60));
      const kakao=`https://map.kakao.com/link/to/${encodeURIComponent(x.ko)},${s[0]},${s[1]}`;
      return `<li class="lc-card${localSel===x.id?' on':''}" data-lc="${x.id}"><button type="button" class="lc-main" data-lc-go="${x.id}" aria-pressed="${localSel===x.id}"><strong>${html(HN(x))}</strong><small>${html(GN(x.gu))} · ${T('약','about')} ${fmtDist(x.m)} · ${T(`걸어서 약 ${min}분`,`~${min} min walk`)}</small><span class="lc-d">${html(L(...x.d))}</span><span class="lc-badges">${nearH.has(x.id)?`<span class="lc-badge near">🧭 ${T('내 추천 경로 근처','Near my route')}</span>`:''}${x.chk?`<span class="lc-badge">${T('설명 [확인 필요]','Unverified')}</span>`:`<span class="lc-badge ok">${T('기사 근거','News source')}</span>`}</span></button><div class="lc-acts"><a class="map-btn" href="${html(kakao)}" target="_blank" rel="noopener noreferrer">${T('시작점까지 길찾기 ↗','Directions to start ↗')}</a></div></li>`;}).join('')}</ol>`;
    box.innerHTML=h;
  }
  function focusLocal(id,anim=true){
    const x=HIDDEN.find(v=>v.id===id); if(!x||!map) return;
    localSel=id; document.querySelectorAll('#local-guide .lc-card').forEach(c=>{const on=c.dataset.lc===id;c.classList.toggle('on',on);c.querySelector('.lc-main')?.setAttribute('aria-pressed',String(on));});
    map.invalidateSize(); map.fitBounds(Leaf.latLngBounds(x.pts),{padding:[70,70],maxZoom:17,animate:anim&&!reducedMotion()});
    setTimeout(()=>hiddenLines.get(id)?.openPopup(x.pts[x.pts.length-1]),anim?400:150);
  }
  /* 지도: 고른 경로만. 장소마다 번호 핀(누르면 사진·이유), 사이는 실제 걷는 길(버스 구간은 버스 선) */
  let lrSim=null;
  function drawCourse(){
    const c=courseOf(courseSel); if(!c||!map) return [];
    const C=guc(c.gu), pts=[];
    lrLegs(c).forEach(l=>{ const P=pathOf(l.parts); Leaf.polyline(P.pts,{color:'#fff',weight:12,opacity:.9,interactive:false,lineCap:'round',lineJoin:'round'}).addTo(routeLayer); l.parts.forEach(pt=>partLines(pt,C.c,C.d,l.opt?.55:1,true).forEach(x=>x.addTo(routeLayer))); pts.push(...P.pts); });
    c.stops.forEach((s,i)=>{ const P=lrPt(s); if(!P) return; pts.push(P);
      const m=Leaf.marker(P,{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="lcc-pin lr-pin${s.opt?' opt':''}" style="--g:${C.c};--gd:${C.d}">${i+1}<small>${html(T(s.n,s.en))}</small></span>`,iconSize:[0,0]}),keyboard:true,title:T(s.n,s.en),zIndexOffset:1500-i}).addTo(routeLayer);
      m.bindPopup(lrPopup(c,i),{maxWidth:290,minWidth:250,className:'ph-popup',autoPanPadding:[20,20]}); });
    const lg=byId('map-legend'); const k=new Set(['walk']); if(c.stops.some(s=>s.mv==='bus')) k.add('bus'); if(lrLegs(c).some(l=>l.approx)) k.add('approx'); lg.innerHTML=`<div class="lg-row">${legendLines(k)}</div>`; lg.hidden=false;
    return pts;
  }
  /* 경로를 고르기 전: 경로마다 출발점 핀 + 흐린 전체 선. 누르면 그 경로로 */
  function drawCourseStarts(){
    if(!map) return;
    LOCAL_ROUTES.forEach(c=>{ const C=guc(c.gu);
      lrLegs(c).forEach(l=>{ const P=pathOf(l.parts); Leaf.polyline(P.pts,{color:C.c,weight:5,opacity:.55,interactive:false,lineCap:'round',lineJoin:'round'}).addTo(routeLayer); });
      const P=lrPt(c.stops[0]); if(!P) return;
      Leaf.marker(P,{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="lr-start" style="--g:${C.c};--gd:${C.d}">🧭 ${html(T(...c.title))}</span>`,iconSize:[0,0]}),keyboard:true,title:T(...c.title),zIndexOffset:1400}).on('click',()=>focusCourse(c.id)).addTo(routeLayer);
    });
    const lg=byId('map-legend'); lg.innerHTML=`<div class="lg-row">${T('🧭 현지인 추천 경로 · 이름표를 누르면 그 경로로','🧭 Local routes · tap a label')}</div>`; lg.hidden=false;
  }
  function lrPopup(c,i){
    const s=c.stops[i], nm=T(s.n,s.en);
    return `<div class="pop-card">${photoHTML({name:s.n,kind:s.k==='spot'?'spot':s.k,label:nm},'ph-pop')}<strong class="pop-name">${i+1}. ${html(nm)}</strong><span class="pop-meta">${html(T(...c.title))}${s.approx?T(' · 위치 대략',' · approx. location'):''}</span><p class="pop-desc">💬 ${html(T(...s.why))}</p><div class="pop-links"><a class="map-btn" href="https://map.kakao.com/?q=${encodeURIComponent('부산 '+s.n)}" target="_blank" rel="noopener noreferrer">${T('카카오맵 ↗','Kakao Map ↗')}</a></div></div>`;
  }
  function focusCourse(id){
    courseSel=courseSel===id?null:id; renderLocal(); renderPins();
    if(!map) return;
    const c=courseOf(courseSel);
    const pts=c?c.stops.map(lrPt).filter(Boolean):HIDDEN.flatMap(h=>h.pts);
    map.invalidateSize(); map.fitBounds(Leaf.latLngBounds(pts),{padding:[60,60],maxZoom:17,animate:!reducedMotion()});
    document.querySelector(`[data-lcc="${courseSel}"]`)?.scrollIntoView({block:'nearest',behavior:reducedMotion()?'auto':'smooth'});
  }
  /* ▶ 미리 걸어 보기: 고른 캐릭터가 경로를 따라 걸어가며 장소에 닿을 때마다 그 장소 카드가 열린다 */
  function lrPreview(id){
    if(courseSel!==id) focusCourse(id);
    const c=courseOf(id); if(!c||!map) return;
    if(lrSim){ cancelAnimationFrame(lrSim.raf); lrSim.m.remove(); }
    const legs=lrLegs(c).filter(l=>!l.opt), P=pathOf(legs.flatMap(l=>l.parts)); if(P.total<20) return;
    const stopsAt=c.stops.filter(s=>!s.opt).map(s=>{const pr=projectOn(P,lrPt(s));return pr?pr.along:0;});
    const m=Leaf.marker(P.pts[0],{icon:Leaf.divIcon({className:'nv-marker',html:`<span class="nv-me k-walk" style="--dd:${guc(c.gu).d}"><span class="nv-face"><img src="${CHAR[characters[character].face]}" alt=""></span><span class="nv-ride" aria-hidden="true"></span></span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:2600}).addTo(routeLayer);
    const dur=Math.min(40000,Math.max(14000,P.total*6)), t0=performance.now(); let shown=-1;
    const S={m,raf:0}; lrSim=S;
    const step=now=>{ if(lrSim!==S||!map.hasLayer(m)) return; const f=Math.min(1,(now-t0)/dur), d=f*P.total, at=pointAt(P,d).at; m.setLatLng(at);
      if(!reducedMotion()) map.panTo(at,{animate:false});
      const k=stopsAt.findIndex((a,i)=>i>shown&&d>=a-8); if(k>=0){ shown=k; const s=c.stops.filter(x=>!x.opt)[k]; const ci=c.stops.indexOf(s); routeLayer.eachLayer(l=>{ if(l.options&&l.options.title===T(s.n,s.en)) l.openPopup(); }); }
      if(f<1) S.raf=requestAnimationFrame(step); else { toast(T('경로 끝까지 걸어 봤어요!','Reached the end of the route!')); } };
    if(!reducedMotion()) map.setView(P.pts[0],Math.min(16,map.getMaxZoom()||16),{animate:false});
    S.raf=requestAnimationFrame(step);
  }
  /* v21 버스 정류장 핀: 타는 정류장(초록) 위에 탈 수 있는 버스 번호, 내리는 정류장(회색). 누르면 정류장 번호와 노선 전체 */
  function busStopPins(bp){
    const ls=busLines(bp.on.id,bp.off.id), nums=ls.slice(0,4), more=ls.length-nums.length, ars=state.lang==='ko'&&BUS_ARS[bp.on.id];
    const pin=(st,board)=>{
      const head=`🚏 ${html(st.name)} · ${board?T('승차','Board'):T('하차','Get off')}`;
      const chips0=board?(nums.length?`<span class="bp-nums">${nums.map(x=>`<b>${html(x.no)}</b>`).join('')}${more>0?`<i>+${more}</i>`:''}</span>`:`<span class="bp-none">${T('바로 가는 버스 없음','No direct bus')}</span>`):'';
      const m=Leaf.marker([st.la,st.lo],{icon:Leaf.divIcon({className:'bus-pin-icon',html:`<span class="bp-dot${board?'':' off'}"></span><span class="bus-pin${board?'':' off'}"><span class="bp-head">${head}</span></span>`,iconSize:[0,0]}),zIndexOffset:board?1470:1460,keyboard:false,title:st.name}).addTo(routeLayer);
      const list=ls.map(x=>`<li><b>${html(x.no)}</b>${x.type&&!x.no.includes(x.type)?` <i>${html(T(x.type,BUS_TYPE_EN[x.type]||x.type))}</i>`:''} · ${T(`${x.n}정거장`,`${x.n} stop${x.n>1?'s':''}`)}${x.hw?T(` · 배차 약 ${x.hw}분`,` · every ~${x.hw} min`):''}</li>`).join('');
      m.bindPopup(`<div class="bp-pop"><b>${head}</b>${board&&ars?`<small>${T(`정류장 번호 ${ars}`,`Stop no. ${ars}`)}</small>`:''}${board?(list?`<ul>${list}</ul>`:`<p>${T('두 정류장을 바로 잇는 버스를 못 찾았어요. 카카오맵 길찾기로 확인해 줘.','No direct bus found. Check Kakao Map.')}</p>`):`<p>${T(`${html(bp.on.name)}에서 탄 버스를 여기서 내려요`,`Get off here after boarding at ${html(bp.on.name)}`)}</p>`}<small>${T(`부산버스정보시스템 · ${BUS_DATE} 조회`,`Busan BIMS · retrieved ${BUS_DATE}`)}</small></div>`,{maxWidth:260,className:'bp-popup'});
    };
    pin(bp.on,true); pin(bp.off,false);
  }
  function drawRoute(){
    const {target,origin}=routeLeg();
    let walkOn=false;
    /* 여행이 다음 날로 넘어가면 고른 날 대신 다시 '지금 날'을 따라간다 */
    if(mapDay!=='auto'&&mapDay!=='all'&&mapDayAutoAt!==autoDay()) mapDay='auto';
    dayTabs();
    tripDecor(target,origin);
    /* 남은 곳: 다음 목적지는 크게, 나머지는 작고 흐리게 (번호 = 일정 순번) */
    routeStops.slice(routeDone).forEach((s,k)=>{
      const i=routeDone+k, next=k===0; if(!dayOk(s.day)||(NV&&!next)) return;
      const m=Leaf.marker(s.p.coords,{icon:routeIcon(i+1,next?'next':'later',guc(s.gu).c,guc(s.gu).d,next?T('다음','Next'):'',s.kind),zIndexOffset:next?1500:500-k,title:nameOf(s.p),keyboard:true}).addTo(routeLayer);
      m.bindTooltip(html(`${i+1}. ${nameOf(s.p)}`),{direction:'top',offset:[0,next?-22:-14]});
      m.on('click',()=>selectPlace(s.p.id,true)); markerById.set(s.p.id,m);
    });
    if(origin&&!origin.me&&dayOk(origin.day)){
      Leaf.marker(origin.p.coords,{icon:routeIcon('✓','from',guc(origin.gu).c,guc(origin.gu).d,T('출발','From')),zIndexOffset:1400,interactive:false}).addTo(routeLayer);
    }
    travelLine=null;
    const nav=(navCur&&navCur.target===target)?navCur:buildNav();
    if(origin&&target&&nav.parts&&dayOk(target.day)){
      const dc=guc(target.gu).c,dd=guc(target.gu).d,opt=o=>({interactive:false,lineCap:'round',lineJoin:'round',...o});
      /* 바깥 흰 테두리 → 조각별 선(걷기: 점선 / 버스: 굵은 선 + 흐르는 점 / 지하철: 노선 색) */
      Leaf.polyline(nav.path.pts,opt({color:'#fff',weight:20,opacity:.92})).addTo(routeLayer);   /* v36: 카툰 선의 흰 가장자리 */
      const busPart=nav.parts.find(pt=>pt.kind==='bus'&&pt.bp);
      nav.parts.filter(pt=>pt.kind==='bus'&&pt.bp).forEach(pt=>busStopPins(pt.bp));
      nav.parts.forEach(pt=>{
        const on=!NV||!NV.steps[NV.i]||NV.steps[NV.i].pt.pts===pt.pts||NV.steps[NV.i].pt===pt; partLines(pt,dc,dd,on?1:.5,on).forEach(l=>l.addTo(routeLayer));
        if(pt.kind==='subway'){
          pt.pts.forEach((c,i)=>{const end=i===0||i===pt.pts.length-1;
            Leaf.circleMarker(c,{radius:end?5.5:3,color:pt.line.color,weight:end?3:2,fillColor:'#fff',fillOpacity:1,interactive:true}).bindTooltip(html(stName(pt.stations[i],pt.line)),{direction:'top',permanent:end,className:'rg-st-tip'}).addTo(routeLayer);});
        }
        /* v7: 지하철 출구 · 버스 정류장 표시 */
        if(pt.exit) Leaf.marker([pt.exit.la,pt.exit.lo],{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="rg-exit">${html(T(`${pt.exit.ref}번 출구`,`Exit ${pt.exit.ref}`))}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1360}).addTo(routeLayer);
        const stp=pt.toStop||pt.fromStop;
        if(stp&&!busPart) Leaf.marker([stp.la,stp.lo],{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="rg-stop">🚏 ${html(stp.name)}${pt.toStop?T(' · 승차',' · board'):T(' · 하차',' · get off')}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1360}).addTo(routeLayer);
      });
      /* 지나온 길(내 위치가 있을 때 회색으로 덮음) */
      travelLine=Leaf.polyline([],opt({color:'#9aa4b6',weight:8,opacity:.95})).addTo(routeLayer);
      /* 진행 방향 화살표를 길 위에 고르게 몇 개 (화면 좌표로 방향을 잰다) */
      const P=nav.path,nArr=Math.max(1,Math.min(6,Math.round(P.total/450)));
      for(let k=0;k<nArr;k++){
        const target_m=P.total*(k+.5)/nArr;let i=1;while(i<P.cum.length-1&&P.cum[i]<target_m)i++;
        const a=P.pts[i-1],b=P.pts[i],t=(target_m-P.cum[i-1])/((P.cum[i]-P.cum[i-1])||1),at=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        const pa=map.latLngToLayerPoint(a),pb=map.latLngToLayerPoint(b),ang=Math.atan2(pb.y-pa.y,pb.x-pa.x)*180/Math.PI;
        Leaf.marker(at,{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="rg-arrow" style="--dd:${dd};transform:translate(-50%,-50%) rotate(${ang}deg)">➜</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1300}).addTo(routeLayer);
      }
      /* v6: 구간 가운데 이름표 (수단 · 시간 · 거리) */
      if(nav.mode&&P.total&&!NV){
        const half=P.total*.5;let i=1;while(i<P.cum.length-1&&P.cum[i]<half)i++;
        const a=P.pts[i-1],b=P.pts[i],t=(half-P.cum[i-1])/((P.cum[i]-P.cum[i-1])||1);
        const min=nav.mode==='walk'?Math.max(1,Math.round(P.total/1000/walkKmh()*60)):nav.min;
        Leaf.marker([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="rg-legpill" style="--dd:${dd}">${MOVE_IC[nav.mode]||''} ${fmtMin(min)} · ${fmtDist(P.total)}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1350}).addTo(routeLayer);
      }
      if(!NV) partTags(nav.parts,dd);
      /* v34: 지금 구간 선 위에 보이지 않는 넓은 선을 깔아, 커서가 경로에 들어서면 버스 번호 안내가 커서 위에 뜬다 */
      const tip=busTipHTML(nav);
      if(tip) Leaf.polyline(P.pts,{color:'#000',opacity:0,weight:28,lineCap:'round',lineJoin:'round',interactive:true,className:'rg-hit'})
        .bindTooltip(tip,{sticky:true,direction:'top',offset:[0,-16],className:'bus-tip',opacity:1}).addTo(routeLayer);
      if(false){ startWalker(P,dd,`${origin.p.key}>${target.p.key}|${Math.round(P.total)}|${character}`); walkOn=true; }
      routeLive();
    }
    if(!walkOn) stopWalker();
  }
  /* ===== v10 수단 조각 띠(카드) · 지도 위 수단 이름표 ===== */
  const partLen=pt=>{let s=0;for(let k=1;k<pt.pts.length;k++)s+=dM(pt.pts[k-1],pt.pts[k]);return s;};
  const partMin=pt=>pt.min!=null?pt.min:pt.kind==='taxi'?Math.round((pt.d||partLen(pt)*1.4)/1000/25*60+5):pt.kind==='subway'?Math.max(1,(pt.stations.length-1)*pt.line.per):Math.max(1,Math.round((pt.d||partLen(pt))/1000/(pt.kind==='bus'?17:walkKmh())*60));
  function modeStrip(parts){
    const out=[]; parts.forEach(pt=>{ const last=out[out.length-1], k=pt.kind;
      if(last&&last.k===k&&k==='walk'){ last.min+=partMin(pt); return; }
      out.push({k,min:partMin(pt),lc:pt.line&&pt.line.color,nm:pt.line?pt.line.id:'',approx:!!pt.approx,xfer:!!(last&&last.k==='subway'&&k==='subway')}); });
    /* 버스·지하철 앞에는 기다리는 시간(추정: 버스 7분, 지하철 4분, 갈아탈 때 5분)도 보여 준다 */
    const wait=x=>x.k==='bus'||x.k==='subway'?`<span class="ms ms-wait" title="${T('기다림(추정)','Wait (est.)')}">⏱ ${fmtMin(x.k==='bus'?7:x.xfer?SUB_XFER:SUB_WAIT)}</span><i aria-hidden="true">›</i>`:'';
    return `<div class="rg-strip" aria-label="${T('이동 순서','Travel order')}">${out.map(x=>`${wait(x)}<span class="ms ms-${x.k}${x.approx?' ms-approx':''}"${x.lc?` style="--lc:${x.lc}"`:''}>${x.k==='walk'?'🚶':x.k==='bus'?'🚌':'🚇'}${x.nm?`<em>${html(x.nm)}</em>`:''} ${fmtMin(x.min)}</span>`).join('<i aria-hidden="true">›</i>')}</div>`;
  }
  function partTags(parts,dd){
    parts.forEach(pt=>{
      const len=partLen(pt); if(len<(pt.access?140:60)) return;
      /* v21: 버스는 타는 정류장 핀(busStopPins)이 이름·번호를 보여 주므로, 이름표는 구간 가운데에 '버스'만 (승차 핀과 겹치지 않게) */
      const P=pathOf([pt]), at=pointAt(P,len*(pt.kind==='walk'||(pt.kind==='bus'&&pt.bp)?.5:.35)).at;
      const txt=pt.kind==='subway'?`🚇 ${html(lineName(pt.line))} · ${html(stName(pt.stations[0],pt.line))}`
        :pt.kind==='taxi'?`🚕 ${T('택시','Taxi')}`:pt.kind==='bus'?`🚌 ${T('버스','Bus')}`
        :`🚶 ${T('도보','Walk')} ${fmtMin(partMin(pt))}`;
      Leaf.marker(at,{icon:Leaf.divIcon({className:'rg-arrow-icon',html:`<span class="rg-mtag mt-${pt.kind}${pt.approx?' mt-approx':''}"${pt.line?` style="--lc:${pt.line.color}"`:''}>${txt}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1340}).addTo(routeLayer);
    });
  }
  /* 길 위의 점: 처음부터 d m 간 곳 */
  function pointAt(P,d){
    d=Math.max(0,Math.min(P.total,d)); let lo=1,hi=P.cum.length-1; while(lo<hi){const mid=(lo+hi)>>1; if(P.cum[mid]<d) lo=mid+1; else hi=mid;}
    const i=Math.max(1,Math.min(lo,P.pts.length-1)), a=P.pts[i-1], b=P.pts[i]||a, u=Math.min(1,Math.max(0,(d-P.cum[i-1])/((P.cum[i]-P.cum[i-1])||1)));
    return {at:[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u],idx:i};
  }

  /* ===== v72 실시간 안내 (v10 자동차 내비 방식 · 미리 달려 보기 · 음성 · 캐릭터 대사 · 손잡이를 모두 걷어내고 새로 씀) =====
     대중교통 + 도보 여행자용. 한 구간을 '걷기 → 타기 → 내리기 → 걷기 → 도착' 단계로 나눠 지금 할 일 하나만 크게 보여 준다.
     - 걷기: 남은 거리 · 다음 갈림길. 길에서 벗어나면 지금 위치에서 다시 찾는다(위치가 정확할 때만).
     - 타기: 버스 번호 · 정류장 번호 · 어느 쪽에서 타는지 / 지하철 호선 · 방면.
     - 타고 가는 중: 몇 정거장 남았는지, 한 정거장 전에 '다음에 내려요' + 진동. 지하에서 GPS가 끊기면 탄 시각으로 어림하고 '어림'이라고 적는다.
     - 도착: 다음 일정에 맞추려면 몇 시에 나서면 되는지.
     - 단계는 GPS로 저절로 넘어가고, 안 되면 버튼으로 직접 넘긴다. 위치를 못 쓰면 출발 장소를 고르게 한다(가짜 위치·가짜 주행 없음).
     - 버스가 몇 분 뒤 오는지는 자료가 없어서 말하지 않는다(정류장 전광판). */
  let NV=null, navTimer=0, hud=null;
  const km2=(a,b)=>kmBetween(a,b)*1000;
  const hhmm=d=>`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;
  const clockMin=t=>{ const m=/^(\d+):(\d+)/.exec(t||''); return m?+m[1]*60+ +m[2]:null; };
  const minClock=m=>`${Math.floor(m/60)%24}:${String(m%60).padStart(2,'0')}`;
  const buzz=p=>{ try{ navigator.vibrate&&navigator.vibrate(p); }catch(e){} };
  /* 위치를 단계 넘기기에 써도 되나: 실제 위치 · 오차 150m 안 · 부산 근처 · 출발 장소를 직접 고르지 않았을 때 */
  const tracking=()=>liveMe()&&!!NV&&!startFor(NV.target)&&lastAccuracy<=150&&kmBetween(lastPoint,NV.target.p.coords)<=40;
  /* ---- 단계 만들기 ---- */
  function guideSteps(nav){
    const out=[]; if(!nav||!nav.parts||!nav.target) return out;
    nav.parts.forEach((pt,i)=>{
      const P=pathOf([pt]), s={pt,P,min:pt.kind==='walk'?(pt.d||partLen(pt))/1000/walkKmh()*60:partMin(pt)}, nx=nav.parts[i+1], pv=nav.parts[i-1];
      if(pt.kind==='subway'){ s.n=pt.stations.length-1; if(s.n<1) return; s.k='subway'; s.from=pt.stations[0]; s.to=pt.stations[s.n]; s.dir=sgDir(pt); s.xfer=!!(pv&&pv.kind==='subway'); s.wait=pt.wait??(s.xfer?SUB_XFER:SUB_WAIT); s.change=!!(nx&&nx.kind==='subway'); }
      else if(pt.kind==='bus'){
        const ls=pt.ls||(pt.bp?busLines(pt.bp.on.id,pt.bp.off.id):[]);
        if(!ls.length){ s.k='app'; s.wait=7; }
        else { s.k='bus'; s.bp=pt.bp; s.ls=ls; s.line=ls.find(x=>x.no===pt.real)||ls.find(x=>x.type!=='심야')||ls[0]; s.ls=[s.line,...ls.filter(x=>x!==s.line&&Math.abs(x.n-s.line.n)<=1)]; s.n=s.line.n; s.wait=pt.wait??7; Object.defineProperty(s,'side',{configurable:true,enumerable:true,get:()=>window.nextStop72?window.nextStop72(s.line.l,s.line.p):null});
          const r=window.BUS_PATH&&pt.real?window.BUS_PATH[s.line.l]:null; if(r){ let c=0; s.cum=r.d.slice(s.line.p-r.o,s.line.q-r.o).map(x=>c+=x||0); } }
      } else if(pt.kind==='taxi'){ s.k='taxi'; s.wait=0; s.st=pt.toSt||null; if(nav.parts.length===1) s.min=nav.min||s.min; }
      else {
        s.k='walk'; s.wait=0; s.out=pt.fromSt&&pt.outOf&&!pt.toSt?nearExit(pt.outOf,P.pts[P.pts.length-1]):null;
        if(pt.toSt){ s.st=pt.toSt; const st=P.pts[P.pts.length-1]; /* 내 위치에서 출발하면, 우리 자료의 출구가 역보다 가까울 때만 출구 번호를 말한다(자료에 없는 출구가 더 가까울 수 있어서) */
          s.exit=pt.exit&&(!nav.fromMe||km2(P.pts[0],[pt.exit.la,pt.exit.lo])<=km2(P.pts[0],st))?pt.exit:null; s.end=s.exit?[s.exit.la,s.exit.lo]:st; s.r=s.exit?50:100; }
        else if(pt.toStop){ s.stop=pt.toStop; s.end=[pt.toStop.la,pt.toStop.lo]; s.r=30; }
        else { s.goal=true; s.end=nav.target.p.coords; s.r=35; if(pt.fromSt) s.out=pt.exit||s.out||null; s.fromSt=pt.fromSt; }
        s.turns=tidySteps(pt.steps).filter(x=>x[0]!=='depart'&&x[0]!=='arrive').map(x=>({at:(projectOn(P,[x[4],x[5]])||{along:0}).along,x})).sort((a,b)=>a.at-b.at);
        if((P.total<12||(pt.fromStop&&P.total<40))&&!s.goal) return;
      }
      out.push(s);
    });
    return out;
  }
  const koName=(shown,ko)=>state.lang!=='ko'&&ko&&ko!==noNum(shown)?ko:'';   /* 외국어 화면: 표지판과 맞춰 볼 한글 이름 */
  const stopKo=id=>(BUS_STOPS[id]||BUS_STOPS_X[id]||[''])[0];
  const exitNo=e=>G(`${e.ref}번 출구`,`Exit ${e.ref}`,`${e.ref}号出口`,`${e.ref}番出口`);
  const nStops=n=>G(`${n}정거장`,`${n} stop${n>1?'s':''}`,`${n}站`,`${n}駅`);
  const BUS_GU={"강서구":["Gangseo-gu","江西区","江西区"],"금정구":["Geumjeong-gu","金井区","金井区"],"기장군":["Gijang-gun","机张郡","機張郡"],"남구":["Nam-gu","南区","南区"],"동구":["Dong-gu","东区","東区"],"동래구":["Dongnae-gu","东莱区","東莱区"],"부산진구":["Busanjin-gu","釜山镇区","釜山鎮区"],"북구":["Buk-gu","北区","北区"],"사상구":["Sasang-gu","沙上区","沙上区"],"사하구":["Saha-gu","沙下区","沙下区"],"서구":["Seo-gu","西区","西区"],"수영구":["Suyeong-gu","水营区","水営区"],"연제구":["Yeonje-gu","莲堤区","蓮堤区"],"영도구":["Yeongdo-gu","影岛区","影島区"],"중구":["Jung-gu","中区","中区"],"해운대구":["Haeundae-gu","海云台区","海雲台区"]};
  const busGu=no=>{ const m=/^([가-힣]+[구군])(\d.*)$/.exec(no), v=m&&BUS_GU[m[1]]; return v?[state.lang==='ko'?m[1]:v[state.lang==='zh'?1:state.lang==='ja'?2:0],m[2]]:['',no]; };   /* '수영구2' → [구 이름, '2'] */
  const busNoL=no=>{ const [g,n]=busGu(no); return g+(g&&state.lang==='en'?' ':'')+n; };
  const busNos=s=>busNosKo(s).map(busNoL);
  const busNosKo=s=>s.ls.filter(x=>x.type!=='심야').concat(s.ls.filter(x=>x.type==='심야')).slice(0,4).map(x=>x.no);
  const destName=s=>s.st?`${sgStn(s.st)}${s.exit?' '+exitNo(s.exit):''}`:s.stop?numLast(s.stop.name,G(' 정류장',' stop',' 站点',' 停留所')):nameOf((NV?NV.target:navCur.target).p);
  const STEP_IC={taxi:'🚕',walk:'🚶',bus:'🚌',subway:'🚇',app:'🗺️'};
  /* 한 줄 요약(전체 단계 · 추천 경로 카드 · '다음' 줄이 같이 쓴다) */
  function stepLine(s){
    if(s.k==='walk') return s.out?G(`${exitNo(s.out)}로 나가 ${destName(s)}까지 걷기`,`Leave by ${exitNo(s.out)}, walk to ${destName(s)}`,`从${exitNo(s.out)}出站，步行到${destName(s)}`,`${exitNo(s.out)}を出て ${destName(s)}まで歩く`):G(`${destName(s)}까지 걷기`,`Walk to ${destName(s)}`,`步行到${destName(s)}`,`${destName(s)}まで歩く`);
    if(s.k==='subway') return `${sgLine(s.pt.line)}${s.dir?' '+sgToward(s.dir,s.pt.line):''} → ${sgStn(s.to,s.pt&&s.pt.line)}`;
    if(s.k==='bus') return G(`${busNos(s).join(' · ')}번 버스 → ${s.bp.off.name}`,`Bus ${busNos(s).join(' / ')} → ${s.bp.off.name}`,`${busNos(s).join(' / ')}路公交 → ${s.bp.off.name}`,`${busNos(s).join(' / ')}番バス → ${s.bp.off.name}`);
    if(s.k==='taxi') return G(`택시로 ${destName(s)}까지`,`Taxi to ${destName(s)}`,`乘出租车到${destName(s)}`,`タクシーで${destName(s)}まで`);
    return G('대중교통 · 지도 앱에서 확인','Transit · check a map app','公共交通 · 请用地图App确认','公共交通 · 地図アプリで確認');
  }
  const rm=m=>fmtMin(Math.max(1,Math.round(m)));
  const stepSub=s=>s.k==='walk'?`${fmtDist(s.pt.d||s.P.total)} · ${rm(s.min)}`:s.n?`${nStops(s.n)} · ${G('약 ','~','约','約')}${rm(s.min)}${s.wait>=1?G(` + 기다림 ${Math.round(s.wait)}분`,` + ${Math.round(s.wait)} min wait`,` + 候车${Math.round(s.wait)}分钟`,` + 待ち${Math.round(s.wait)}分`):''}`:`${G('약 ','~','约','約')}${rm(s.min)}`;
  function stepsHTML(steps,cur=-1,jump=false){
    return `<ol class="st72">${steps.map((s,i)=>{ const b=`<span class="ic k-${s.k}"${s.k==='subway'?` style="--lc:${s.pt.line.color}"`:''} aria-hidden="true">${i<cur?'✓':STEP_IC[s.k]}</span><span class="tx"><b>${html(stepLine(s))}</b><small>${html(stepSub(s))}</small></span>`;
      return `<li class="${i<cur?'past':i===cur?'cur':''}">${jump?`<button type="button" data-lg-step="${i}"${i===cur?' aria-current="step"':''}>${b}</button>`:b}</li>`; }).join('')}</ol>`;
  }
  /* ---- 지금 상태 ---- */
  /* 타고 가는 중: 위치가 노선 위에 있고 새것이면 위치로, 아니면 탄 시각으로 어림 */
  function rideState(s){
    const pr=tracking()&&Date.now()-(lastFixTime||0)<25000?projectOn(s.P,lastPoint):null, ok=pr&&pr.off<(s.k==='subway'?220:150);
    const along=ok?pr.along:Math.min(.97,(Date.now()-NV.t0)/60000/Math.max(1,s.min))*s.P.total, left=Math.max(0,s.P.total-along);
    let n; if(s.k==='subway'){ const P=s.P; let idx=0; s.pt.pts.forEach((c,i)=>{ if(P.cum[i]!=null&&P.cum[i]<=along+60) idx=i; }); n=s.n-idx; }
    else if(s.cum&&s.cum.length===s.n){ const f=s.cum[s.n-1]/(s.P.total||1); n=s.cum.filter(c=>c>along*f+30).length; }
    else n=Math.ceil(s.n*left/(s.P.total||1));
    return {est:!ok,off:pr?pr.off:null,left,n:Math.max(1,Math.min(s.n,n)),frac:Math.min(1,along/(s.P.total||1))};
  }
  function walkState(s){
    const pr=tracking()?projectOn(s.P,lastPoint):null; const full=s.pt.d||s.P.total, k=full/(s.P.total||1); if(!pr) return {left:full,live:false,off:0,frac:0,turn:null};
    const left=Math.max((s.P.total-pr.along)*k,km2(lastPoint,s.end)), t=s.turns.find(t=>t.at>pr.along+8);
    return {left,live:true,off:pr.off,frac:Math.min(1,pr.along/(s.P.total||1)),turn:t&&pr.off<45?{d:t.at-pr.along,x:t.x}:null};
  }
  function minsLeft(){
    let m=0; NV.steps.forEach((s,i)=>{ if(i<NV.i) return; if(i>NV.i){ m+=s.min+s.wait; return; }
      if(s.k==='walk') m+=walkState(s).left/1000/walkKmh()*60; else if(s.k==='taxi') m+=tracking()?Math.min(s.min,km2(lastPoint,s.P.pts[s.P.pts.length-1])*1.4/25000*60+2):s.min; else if(NV.phase==='ride') m+=s.min*(1-rideState(s).frac); else m+=s.min+s.wait; });
    return Math.max(0,Math.round(m));
  }
  const isToday=t=>{ if(!state.start) return false; const d=new Date(state.start+'T00:00:00'); d.setDate(d.getDate()+t.day); return d.toDateString()===new Date().toDateString(); };
  /* ---- 화면 ---- */
  function hudEl(){
    if(hud) return hud;
    hud=document.createElement('section'); hud.className='lg72'; hud.id='lg72'; hud.hidden=true;
    hud.innerHTML='<header class="lg-top"></header><div class="lg-tg" hidden></div><div class="lg-card"></div><p class="lg-sr" role="status" aria-live="polite"></p>';
    document.querySelector('.map-canvas-wrap').appendChild(hud);
    hud.addEventListener('click',e=>{ const j=e.target.closest('[data-lg-step]'); if(j){ goGuide(+j.dataset.lgStep); return; } const b=e.target.closest('[data-lg]'); if(b) navCtl(b.dataset.lg,b); });
    return hud;
  }
  const put=(el,h)=>{ if(el._h!==h){ el._h=h; el.innerHTML=h; } };
  const btn=(a,t,c='')=>`<button type="button" class="lg-b ${c}" data-lg="${a}">${html(t)}</button>`;
  function tgCtx(s,hot){
    const pv=NV.steps[NV.i-1], nx=NV.steps[NV.i+1], rk=x=>x&&(x.k==='bus'||x.k==='subway')?x.k:'';
    const b=s.k==='bus'?s:s.k==='walk'&&nx&&nx.k==='bus'?nx:null, m=s.k==='subway'?s:s.k==='walk'&&nx&&nx.k==='subway'?nx:null, L=m&&m.pt.line;
    const al=f=>{ const c=state.lang,o={}; try{ for(const l of ['ko','en','zh','ja']){ state.lang=l; o[l]=noNum(f()); } }finally{ state.lang=c; } return o; };   /* 같은 이름을 네 언어로 */
    const stL=x=>{ const v=BUS_STOPS[x.id]||BUS_STOPS_X[x.id]; return v?al(()=>stopNm(v)):al(()=>x.name); };
    return {k:s.k,ph:NV.phase,hot:!!hot,xfer:!!s.xfer,change:!!s.change,goal:!!s.goal,
      fromSt:s.k==='walk'&&!!(s.out||s.pt.fromSt),toStop:s.k==='walk'&&!!s.stop,toSt:s.k==='walk'&&!!s.st,
      exit:s.k==='walk'&&s.out&&s.out.ref!=null?String(s.out.ref):'',after:rk(pv)||(pv&&pv.k==='walk'?rk(NV.steps[NV.i-2]):''),next:rk(nx),
      bus:b&&b.bp?{no:String(busNosKo(b)[0]||''),num:busGu(String(busNosKo(b)[0]||''))[1],noL:al(()=>busNoL(String(busNosKo(b)[0]||''))),guL:al(()=>busGu(String(busNosKo(b)[0]||''))[0]),to:b.bp.off.name,toKo:stopKo(b.bp.off.id)||b.bp.off.name,at:b.bp.on.name,atKo:stopKo(b.bp.on.id)||b.bp.on.name,toL:stL(b.bp.off),atL:stL(b.bp.on)}:null,
      sub:L?{id:L.id,name:sgLine(L),color:L.color,dir:sgStn(m.dir||m.to,L),dirKo:m.dir||m.to,nameL:al(()=>sgLine(L)),dirL:al(()=>sgStn(m.dir||m.to,L))}:null};
  }
  function paintNav(){
    if(!NV||!hud) return; const t=NV.target, s=NV.steps[NV.i], card=hud.querySelector('.lg-card');
    /* 위: 어디로 · 몇 시 도착 · 일정보다 빠른지 늦는지 */
    let eta='', pill='';
    if(s&&!NV.arrived){ const m=minsLeft(), at=new Date(Date.now()+m*60000), plan=clockMin(t.t); eta=G(`${hhmm(at)} 도착 예상 · ${fmtMin(Math.max(1,m))}`,`Arrive ~${hhmm(at)} · ${fmtMin(Math.max(1,m))}`,`预计${hhmm(at)}到达 · ${fmtMin(Math.max(1,m))}`,`${hhmm(at)}着予定 · ${fmtMin(Math.max(1,m))}`);
      if(plan!=null&&isToday(t)){ const d=at.getHours()*60+at.getMinutes()-plan, big=Math.abs(d)>180; pill=big?`<em>${G(`일정 ${t.t}`,`Plan ${t.t}`,`计划 ${t.t}`,`予定 ${t.t}`)}</em>`:d>5?`<em class="late">${G(`일정보다 ${d}분 늦음`,`${d} min late`,`比计划晚${d}分钟`,`予定より${d}分遅れ`)}</em>`:`<em class="ok">${d<-5?G(`${-d}분 여유`,`${-d} min early`,`早${-d}分钟`,`${-d}分の余裕`):G('일정대로','On time','按计划','予定どおり')}</em>`; } }
    put(hud.querySelector('.lg-top'),`<span class="lg-to"><b>${html(nameOf(t.p))}</b><small>${eta}</small></span>${pill}<button type="button" class="lg-x" data-lg="exit" aria-label="${html(G('안내 끝내기','End guidance','结束导航','案内を終了'))}">✕</button>`);
    if(NV.arrived||!s) window.adgTG&&adgTG(null);
    if(NV.arrived){ put(card,arriveHTML(t)); return; }
    if(!s){ put(card,startHTML()); return; }
    let ic=STEP_IC[s.k], big='', sub='', info='', acts='', frac=null, hot=false, warn='';
    if(s.k==='walk'){
      const w=walkState(s); frac=w.live?w.frac:null;
      if(w.turn&&w.turn.d<120){ ic=turnIco(w.turn.x); big=w.turn.d<20?stepText(w.turn.x):G(`${fmtDist(w.turn.d)} 앞 ${stepText(w.turn.x)}`,`${stepText(w.turn.x)} in ${fmtDist(w.turn.d)}`,`${fmtDist(w.turn.d)}后 ${stepText(w.turn.x)}`,`${fmtDist(w.turn.d)}先 ${stepText(w.turn.x)}`); sub=G(`${destName(s)}까지 ${fmtDist(w.left)}`,`${fmtDist(w.left)} to ${destName(s)}`,`距${destName(s)} ${fmtDist(w.left)}`,`${destName(s)}まで ${fmtDist(w.left)}`); }
      else { big=s.out&&(!w.live||w.frac<.15)?G(`${exitNo(s.out)}로 나가요`,`Take ${exitNo(s.out)}`,`从${exitNo(s.out)}出站`,`${exitNo(s.out)}へ出る`):G(`${fmtDist(w.left)} 걸어요`,`Walk ${fmtDist(w.left)}`,`步行${fmtDist(w.left)}`,`${fmtDist(w.left)}歩く`); sub=G(`${destName(s)}까지 · ${fmtMin(Math.max(1,Math.round(w.left/1000/walkKmh()*60)))}`,`to ${destName(s)} · ${fmtMin(Math.max(1,Math.round(w.left/1000/walkKmh()*60)))}`,`到${destName(s)} · ${fmtMin(Math.max(1,Math.round(w.left/1000/walkKmh()*60)))}`,`${destName(s)}まで · ${fmtMin(Math.max(1,Math.round(w.left/1000/walkKmh()*60)))}`); }
      const ko=s.st?koName(sgStn(s.st),sgSub(s.st)):s.stop?koName(s.stop.name,stopKo(s.stop.id)):koName(nameOf(t.p),t.p.name);
      if(ko) info+=`<span class="lg-ko" lang="ko">${html(ko)}</span>`;
      if(s.pt.approx) info+=`<span>${G('길 자료가 없어 곧은 선이에요. 방향만 참고해요','No street data here, so the line is straight: direction only','此处无道路资料，直线仅供参考方向','道データがないため直線です。方向の目安に')}</span>`;
      acts=btn('next',s.goal?G('도착했어요','I’m here','已到达','着いた'):s.stop?G('정류장에 왔어요','At the stop','已到站点','停留所に着いた'):G('역에 왔어요','At the station','已到车站','駅に着いた'),w.live?'':'main');
    } else if(s.k==='taxi'){
      big=G('택시를 타요','Take a taxi','乘坐出租车','タクシーに乗る'); sub=G(`${destName(s)}까지 약 ${rm(s.min)}`,`~${rm(s.min)} to ${destName(s)}`,`到${destName(s)}约${rm(s.min)}`,`${destName(s)}まで約${rm(s.min)}`);
      const ko=s.st?koName(sgStn(s.st),sgSub(s.st)):koName(nameOf(t.p),t.p.name); if(ko) info+=`<span>${G('','Show the driver','请给司机看','運転手さんに見せてね')}</span><span class="lg-ko" lang="ko">${html(/^황령산/.test(ko)?"황령산 전망쉼터":ko)}</span>`;
      if(NV.steps.length===1) info+=`<span>${html(usedDetail('taxi',NV.nc.g))}</span>`;
      acts=`<span class="lg-links">${dirLinks(NV.nc.origin,t,'bus')}</span>`+btn('next',G('도착했어요','I’m here','已到达','着いた'),'main');
    } else if(s.k==='app'){
      big=G('지도 앱에서 확인해 주세요','Check a map app','请用地图App确认','地図アプリで確認'); sub=G('바로 가는 버스나 가까운 역을 찾지 못했어요','No direct bus or nearby station found','没有找到直达公交或附近车站','直通バスも近い駅も見つかりません');
      acts=`<span class="lg-links">${dirLinks(NV.nc.origin,t,'bus')}</span>`+btn('next',G('도착했어요','I’m here','已到达','着いた'));
    } else if(NV.phase==='wait'){
      const sb=s.k==='subway';
      big=sb?`${sgLine(s.pt.line)}${s.dir?' '+sgToward(s.dir,s.pt.line):''}`:G(`${busNos(s).join(' · ')}번 버스`,`Bus ${busNos(s).join(' / ')}`,`${busNos(s).join(' / ')}路公交`,`${busNos(s).join(' / ')}番バス`);
      sub=sb?(s.xfer?G(`${sgStn(s.from,s.pt&&s.pt.line)}에서 갈아타요`,`Change at ${sgStn(s.from,s.pt&&s.pt.line)}`,`在${sgStn(s.from,s.pt&&s.pt.line)}换乘`,`${sgStn(s.from,s.pt&&s.pt.line)}で乗り換え`):G(`${sgStn(s.from,s.pt&&s.pt.line)}에서 타요`,`Board at ${sgStn(s.from,s.pt&&s.pt.line)}`,`在${sgStn(s.from,s.pt&&s.pt.line)}上车`,`${sgStn(s.from,s.pt&&s.pt.line)}で乗る`)):G(`${s.bp.on.name} 정류장에서 타요`,`Board at ${s.bp.on.name}`,`在${s.bp.on.name}上车`,`${s.bp.on.name}で乗る`);
      sub+=` → ${G(`${nStops(s.n)} 뒤 ${sb?sgStn(s.to,s.pt&&s.pt.line):s.bp.off.name} 하차`,`${nStops(s.n)}, off at ${sb?sgStn(s.to,s.pt&&s.pt.line):s.bp.off.name}`,`${nStops(s.n)}后在${sb?sgStn(s.to,s.pt&&s.pt.line):s.bp.off.name}下车`,`${nStops(s.n)}目 ${sb?sgStn(s.to,s.pt&&s.pt.line):s.bp.off.name}で降りる`)}`;
      if(!sb&&state.lang==='ko'){ const ars=BUS_ARS[s.bp.on.id]||(/^b(\d+)/.test(s.bp.on.id)?BUS_ARS[s.bp.on.id]:null);
        if(ars) info+=`<span>${G('정류장 번호','Stop no.','站点编号','停留所番号')} <b>${html(ars)}</b></span>`;
        if(s.side) info+=`<span>${html(G(`다음 정류장이 ‘${s.side}’인 쪽에서 타요`,`Board on the side where the next stop is “${s.side}”`,`请在下一站为“${s.side}”的一侧候车`,`次の停留所が「${s.side}」の側で乗る`))}</span>`;
        info+=`<span>${s.line.hw?G(`${s.line.no}번 배차 약 ${s.line.hw}분 · `,`Bus ${s.line.no}: every ~${s.line.hw} min · `,`${s.line.no}路约每${s.line.hw}分钟一班 · `,`${s.line.no}番 約${s.line.hw}分間隔 · `):''}${G('몇 분 뒤 오는지는 정류장 전광판에서 봐요','See the stop’s display for arrivals','到站时间请看站牌显示屏','到着時刻は停留所の表示板で')}</span>`; }
      const ko=sb?koName(sgStn(s.to,s.pt&&s.pt.line),sgSub(s.to)):koName(s.bp.off.name,stopKo(s.bp.off.id)); if(ko) info+=`<span class="lg-ko" lang="ko">${html(ko)}</span>`;
      acts=btn('next',G('탔어요','I’m on','已上车','乗った'),'main');
    } else {
      const r=rideState(s), to=s.k==='subway'?sgStn(s.to,s.pt&&s.pt.line):s.bp.off.name, toKo=s.k==='subway'?sgSub(s.to):stopKo(s.bp.off.id); frac=r.frac; hot=r.n<=1;
      big=hot?G('다음에 내려요','Get off next','下一站下车','次で降りる'):G(`${r.est?'약 ':''}${r.n}정거장 남았어요`,`${r.est?'~':''}${r.n} stops to go`,`${r.est?'约':''}还有${r.n}站`,`${r.est?'約':''}あと${r.n}駅`);
      sub=(s.change?G(`${to}에서 내려 갈아타요`,`Change at ${to}`,`在${to}下车换乘`,`${to}で乗り換え`):G(`${to}에서 내려요`,`Get off at ${to}`,`在${to}下车`,`${to}で降りる`))+(hot&&s.k==='bus'?G(' · 벨을 눌러요',' · press the bell',' · 请按铃',' · ボタンを押す'):'');
      const ko=koName(to,toKo); if(ko) info+=`<span class="lg-ko" lang="ko">${html(ko)}</span>`;
      if(r.est) info+=`<span>${G('탄 시각으로 어림한 값이에요. 안내 방송도 확인해요','Estimated from when you boarded. Listen for the stop name too','按上车时间估算，请同时留意报站','乗った時刻からの目安です。車内放送も確認を')}</span>`;
      if(!r.est&&r.off==null) info+='';
      if(NV.lost) warn=`<div class="lg-warn">${G('정해 둔 노선과 다른 길로 가고 있어요','You seem to be off the planned line','似乎偏离了预定线路','予定の路線から外れているようです')}${btn('reroute',G('여기서 다시 찾기','Find from here','从这里重新查找','ここから探し直す'))}</div>`;
      acts=btn('next',G('내렸어요','I’m off','已下车','降りた'),'main');
    }
    const nx=NV.steps[NV.i+1], tr=tracking();
    const loc=pending?G('내 위치를 찾는 중이에요','Finding you…','正在定位…','現在地を探しています')
      :tr?'':startFor(t)?G('고른 출발지 기준이에요. 단계는 버튼으로 넘겨요','From the start you picked. Use the button to move on','以所选出发地为准，请用按钮进入下一步','選んだ出発地からの案内です。ボタンで進めてね')
      :liveMe()&&lastAccuracy>150?G(`위치 오차가 ${fmtDist(lastAccuracy)}라 단계는 버튼으로 넘겨요`,`Location is off by up to ${fmtDist(lastAccuracy)}, so use the button to move on`,`定位误差约${fmtDist(lastAccuracy)}，请用按钮进入下一步`,`位置の誤差が${fmtDist(lastAccuracy)}あるため、ボタンで進めてね`)
      :G('위치가 꺼져 있어 단계는 버튼으로 넘겨요','Location is off, so use the button to move on','定位未开启，请用按钮进入下一步','位置がオフのため、ボタンで進めてね');
    put(card,`<div class="lg-now k-${s.k}${hot?' hot':''}"${s.k==='subway'?` style="--lc:${s.pt.line.color}"`:''}><span class="lg-ic" aria-hidden="true">${ic}</span><div><b class="lg-big">${html(big)}</b><span class="lg-sub">${html(sub)}</span></div></div>`
      +(frac!=null?`<div class="lg-bar" aria-hidden="true"><i style="width:${Math.round(frac*100)}%"></i></div>`:'')
      +(info?`<div class="lg-info">${info}</div>`:'')+warn
      +(nx?`<p class="lg-nx"><small>${G('다음','Next','下一步','次')}</small>${STEP_IC[nx.k]} ${html(stepLine(nx))}</p>`:'')
      +`<div class="lg-acts">${acts}${btn('all',NV.open?G('접기','Hide','收起','閉じる'):G('전체 단계','All steps','全部步骤','全ステップ'))}${tr&&!NV.follow?btn('follow',G('내 위치로','Center on me','回到我的位置','現在地へ')):''}</div>`
      +(loc?`<p class="lg-loc">${html(loc)}${!pending&&!tr?` <button type="button" data-lg="locate">${G('내 위치 켜기','Use my location','开启定位','現在地を使う')}</button>`:''}</p>`:'')
      +(NV.open?`<div class="lg-all">${stepsHTML(NV.steps,NV.i,true)}<div class="lg-links">${dirLinks(NV.nc.origin,t,NV.nc.mode)}</div></div>`:''));
    window.adgTG&&adgTG(tgCtx(s,hot));
    hud.parentNode.style.setProperty('--lgh',card.offsetHeight+(hud.querySelector('.lg-tg').offsetHeight||0)+'px');
    if(hot&&NV.hot!==NV.i){ NV.hot=NV.i; buzz([300,120,300,120,300]); say72(`${big}. ${sub}`); }
    if(NV.said!==NV.i+NV.phase){ NV.said=NV.i+NV.phase; say72(`${big}. ${sub}`); }
  }
  const say72=t=>{ if(hud) hud.querySelector('.lg-sr').textContent=t; };   /* 화면 읽기 프로그램용 글(소리 안내 아님) */
  function startHTML(){
    return pending?`<div class="lg-now"><span class="lg-ic" aria-hidden="true">📍</span><div><b class="lg-big">${G('내 위치를 찾는 중이에요','Finding you…','正在定位…','現在地を探しています')}</b><span class="lg-sub">${G('위치 권한을 물으면 허용해 주세요','Allow location access if asked','如有提示请允许定位','位置情報の許可を求められたら許可してね')}</span></div></div><div class="lg-acts">${btn('pre:부산역',G('부산역에서 출발','From Busan Station','从釜山站出发','釜山駅から出発'))}${btn('pick',G('지도에서 고르기','Pick on the map','在地图上选','地図で選ぶ'))}</div>`
      :`<div class="lg-now"><span class="lg-ic" aria-hidden="true">📍</span><div><b class="lg-big">${G('어디서 출발해요?','Where are you starting?','从哪里出发？','どこから出発？')}</b><span class="lg-sub">${liveMe()?G('지금은 부산에서 멀리 있거나 위치가 정확하지 않아요','You’re far from Busan, or the location is too rough','你离釜山较远，或定位不够准确','釜山から遠いか、位置が不正確です'):G('내 위치를 쓸 수 없어요','Your location isn’t available','无法使用定位','現在地を使えません')}</span></div></div>
       <div class="lg-acts wrap">${btn('pre:부산역',G('부산역','Busan Station','釜山站','釜山駅'),'main')}${btn('pre:공항',G('김해공항','Gimhae Airport','金海机场','金海空港'))}${btn('pick',G('지도에서 고르기','Pick on the map','在地图上选','地図で選ぶ'))}${btn('locate',G('내 위치 다시 찾기','Try my location again','重新定位','現在地を再取得'))}</div>`;
  }
  function arriveHTML(t){
    const nx=routeStops[routeDone+1], same=nx&&nx.day===t.day; let tip='';
    if(same){ const L0=legFor(t,nx), pm=clockMin(nx.t); if(L0.g&&pm!=null){ const go=pm-L0.min; tip=G(`${minClock(go)}에 나서면 다음 ${nameOf(nx.p)}(${nx.t})에 맞아요`,`Leave by ${minClock(go)} to reach ${nameOf(nx.p)} at ${nx.t}`,`${minClock(go)}出发，正好赶上下一站${nameOf(nx.p)}（${nx.t}）`,`${minClock(go)}に出れば次の${nameOf(nx.p)}（${nx.t}）に間に合います`); if(L0.min) tip+=` · ${MOVE_IC[L0.mode]||''} ${fmtMin(L0.min)}`; } }
    else tip=nx?G('오늘 일정은 여기까지예요','That’s all for today','今天的行程到此结束','今日の予定はここまで'):G('모든 일정을 마쳤어요','You’ve finished the whole trip','全部行程已完成','すべての予定が終わりました');
    return `<div class="lg-now done"><span class="lg-ic" aria-hidden="true">✓</span><div><b class="lg-big">${html(G(`${nameOf(t.p)} 도착`,`Arrived: ${nameOf(t.p)}`,`已到达${nameOf(t.p)}`,`${nameOf(t.p)}に到着`))}</b><span class="lg-sub">${html(tip)}</span></div></div><div class="lg-acts">${same?btn('leave',G('둘러보고 이따 갈게요','Stay here for now','先逛逛，稍后出发','ゆっくり見てから'),'main')+btn('go',G('바로 다음 곳으로','Go to next stop','直接去下一站','次の場所へ')):btn('leave',G('안내 끝내기','End guidance','结束导航','案内を終了'),'main')}</div>`;
  }
  /* ---- 움직임 ---- */
  function camera(force){
    if(!NV||!map) return; const s=NV.steps[NV.i]; if(!s) return; const sz=map.getSize(), ch=(hud.querySelector('.lg-card').offsetHeight||0)+(hud.querySelector('.lg-tg').offsetHeight||0), side=sz.x>900;
    if(tracking()&&NV.follow){ const z=force?Math.min(s.k==='walk'?17:15,map.getMaxZoom()||17):map.getZoom(), c=map.unproject(map.project(lastPoint,z).add(side?[-200,0]:[0,(ch-70)/2]),z); map.setView(c,z,{animate:!reducedMotion()&&!force}); }
    else if(force) map.fitBounds(Leaf.latLngBounds(s.P.pts),{paddingTopLeft:side?[440,50]:[40,100],paddingBottomRight:side?[50,50]:[40,Math.min(sz.y*.55,ch+30)],maxZoom:17,animate:false});
  }
  function goGuide(i,phase){
    if(!NV) return; if(i>=NV.steps.length){ navArrive(); return; }
    NV.i=Math.max(0,i); const s=NV.steps[NV.i]; NV.phase=phase||(s.k==='walk'||s.k==='app'||s.k==='taxi'?'walk':'wait'); NV.t0=Date.now(); NV.offAt=0; NV.lost=false; NV.arrived=false; NV.follow=true; NV.hot=-1;
    if(NV.live) buzz(120);
    paintNav(); renderPins(); camera(true);
  }
  function navNext(){ const s=NV.steps[NV.i]; if(!s) return; if((s.k==='bus'||s.k==='subway')&&NV.phase==='wait') goGuide(NV.i,'ride'); else goGuide(NV.i+1); }
  function navArrive(){ NV.arrived=true; buzz([120,80,120]); paintNav(); say72(hud.querySelector('.lg-card').textContent); }
  function navCtl(a){
    if(!NV) return;
    if(a==='next') navNext();
    else if(a==='all'){ NV.open=!NV.open; paintNav(); }
    else if(a==='follow'){ NV.follow=true; camera(true); paintNav(); }
    else if(a==='locate'){ startAt=null; locate(); rebuildNav(); }
    else if(a==='reroute') reroute();
    else if(a==='pick'){ document.querySelector('.loc65-fix')?.click(); }
    else if(a.startsWith('pre:')){ const n=a.slice(4), c=stCoordOf(n); if(c) setStart(c,n==='공항'?['김해공항','Gimhae Airport','金海机场','金海空港']:['부산역','Busan Station','釜山站','釜山駅']); }
    else if(a==='go') stepRoute('done');
    else if(a==='leave'){ stopNav(true); stepRoute('done'); }
    else if(a==='exit') stopNav();
  }
  /* 새 위치가 올 때마다: 단계 넘기기 · 길 벗어남 */
  function navFix(){
    if(!NV||NV.arrived) return; const s=NV.steps[NV.i]; if(!s){ paintNav(); return; }
    if(tracking()){
      const acc=lastAccuracy||0, now=Date.now(), late=(bad,ms)=>{ if(!bad){ NV.offAt=0; return false; } if(!NV.offAt) NV.offAt=now; return now-NV.offAt>=ms; };
      NV.live=true;
      { const cp=s.P&&s.P.pts?projectOn(s.P,lastPoint):null; if(acc<=80&&(!cp||cp.off>60)) for(let j=NV.i+1;j<NV.steps.length;j++){ const x=NV.steps[j]; if(!x||!x.P||!x.P.pts||x.P.pts.length<2) continue; const p=projectOn(x.P,lastPoint), ride=x.k==='bus'||x.k==='subway'; if(p&&p.off<(x.k==='subway'?150:ride?60:40)+acc*.5&&p.along>30){ if(ride&&p.along>=x.P.total-(x.k==='subway'?200:40)) goGuide(j+1); else goGuide(j,ride?'ride':undefined); return; } } }
      if(s.k==='walk'){
        const d=km2(lastPoint,s.end); if(acc<=80&&d<=Math.max(s.r,Math.min(acc,60))){ goGuide(NV.i+1); return; }
        { const pe=projectOn(s.P,lastPoint), stale=now-(lastFixTime||now);
          if(acc<=80&&pe&&pe.off<25+acc*.5&&pe.along>=s.P.total-Math.max(15,s.r*.5)&&d<=s.r*2){ goGuide(NV.i+1); return; }
          if(s.st&&stale>30000&&d<=200){ goGuide(NV.i+1); return; }
          if(!s.goal&&acc<=60&&d<=Math.max(60,s.r*1.5)){ if(!NV.dw||km2(NV.dw.p,lastPoint)>15) NV.dw={p:lastPoint.slice(),t:now}; else if(now-NV.dw.t>=20000){ NV.dw=null; goGuide(NV.i+1); return; } } else NV.dw=null; }
        const pr=projectOn(s.P,lastPoint); if(acc<=80&&late(pr&&pr.off>(s.pt.approx?300:60)+acc,8000)&&now-lastReroute>15000){ reroute(); return; }
      } else if(s.k==='taxi'){ if(acc<=80&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=(s.st?80:40)){ goGuide(NV.i+1); return; } } else if(s.k==='app'){ if(acc<=80&&km2(lastPoint,NV.target.p.coords)<=35){ navArrive(); return; } }
      else { const pr=projectOn(s.P,lastPoint), sub=s.k==='subway';
        if(NV.phase==='wait'){ if(acc<=80&&pr&&pr.off<(sub?150:60)&&pr.along>(sub?350:150)+acc){ goGuide(NV.i,'ride'); return; }
          if(acc<=80&&late(km2(lastPoint,s.P.pts[0])>400&&pr&&pr.off>250,15000)&&now-lastReroute>15000){ reroute(); return; } }
        else { if(acc<=100&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=(sub?130:50)+acc*.3&&now-NV.t0>15000){ goGuide(NV.i+1); return; }
          if(acc<=100&&pr&&pr.off<(sub?150:50)+acc*.5&&pr.along>=s.P.total-25&&now-NV.t0>15000){ goGuide(NV.i+1); return; }
          if(sub&&acc<=100&&now-(lastFixTime||0)<10000&&now-NV.t0>Math.max(15000,s.min*36000)&&km2(lastPoint,s.P.pts[s.P.pts.length-1])<=300){ goGuide(NV.i+1); return; }
          NV.lost=late(!!pr&&pr.off>400,20000); }
      }
      if(NV.follow) camera(false);
    }
    paintNav();
  }
  function planNav(keep){ const o=keep&&NV&&NV.nc, t=routeStops[routeDone]; let nc; if(o&&o.origin&&o.target&&t&&o.target.p.key===t.p.key){ const parts=legParts(o.origin,o.target,o.mode,o.g); nc=navCur={...o,parts,path:pathOf(parts)}; } else { navCur=null; nc=buildNav(); } return {nc,target:nc.target,steps:nc.parts&&nc.path&&nc.parts.length?guideSteps(nc):[]}; }
  function rebuildNav(keep){
    if(!NV) return; const p=planNav(keep); if(!p.target){ stopNav(); return; }
    const same=keep&&p.steps.length===NV.steps.length&&p.steps.every((s,i)=>s.k===NV.steps[i].k);
    Object.assign(NV,p,{key:p.target.p.key});
    if(same){ paintNav(); renderPins(); } else goGuide(0);
    if(!NV.steps.length){ NV.arrived=false; paintNav(); renderPins(); }
  }
  function startNav(){
    if(!map||!routeOn()||!routeStops[routeDone]) return false;
    const p=planNav(); if(!p.target) return false;
    hudEl().hidden=false;
    NV={...p,key:p.target.p.key,i:0,phase:'walk',t0:Date.now(),offAt:0,open:false,follow:true,live:false,arrived:false,hot:-1,said:''};
    hud.style.setProperty('--dd',guc(p.target.gu).d);
    document.querySelector('.map-canvas-wrap').classList.add('nav-on'); byId('map-sidebar').classList.add('nav-on'); carOn();
    if(!map._lg72){ map._lg72=true; map.on('dragstart',()=>{ if(NV&&NV.follow){ NV.follow=false; paintNav(); } }); }
    if(!isLive&&!pending&&!startFor(p.target)) locate();
    map.closePopup();
    if(NV.steps.length) goGuide(0); else { paintNav(); renderPins(); fitLeg(); }
    clearInterval(navTimer); navTimer=setInterval(()=>{ if(NV) navFix(); },1000);
    return true;
  }
  function stopNav(quiet){
    clearInterval(navTimer); const had=!!NV; NV=null; if(hud) hud.hidden=true;
    document.querySelector('.map-canvas-wrap')?.classList.remove('nav-on'); byId('map-sidebar')?.classList.remove('nav-on'); carOff();
    if(had&&!quiet&&map&&routeOn()){ filter(); fitLeg(); }
  }
  function navAfterStep(){ if(!NV) return; if(!startNav()) stopNav(); }
  function reroute(){ if(!liveMe()) return; lastReroute=Date.now(); startAt=null; meAnchor=lastPoint.slice(); meFor=routeStops[routeDone]?routeStops[routeDone].p.key:null; if(NV){ rebuildNav(); toast(G('지금 위치에서 길을 다시 찾았어요','New route from where you are','已从当前位置重新规划','現在地からルートを探し直しました')); } else filter(); }
  let toastEl=null, toastT=0;
  function toast(msg){ if(!toastEl){ toastEl=document.createElement('div'); toastEl.className='nv-toast'; toastEl.setAttribute('role','status'); document.querySelector('.map-canvas-wrap').appendChild(toastEl); } toastEl.textContent=msg; toastEl.classList.add('on'); clearTimeout(toastT); toastT=setTimeout(()=>toastEl.classList.remove('on'),3200); }
  /* 실제 길을 새로 받아 오면 하던 단계 그대로 선과 거리만 바꾼다 */
  document.addEventListener('roadlive',()=>{ placePath.clear(); if(!map||!routeOn()) return; if(NV) rebuildNav(true); else { navCur=null; filter(); } });
  function navButton(e){ if(!e.target.closest('[data-rg-nav]')) return false; e.stopPropagation(); quickNav(); return true; }
  /* 안내 중엔 지도가 화면을 채우고(폰은 전체 화면도 시도) 화면이 꺼지지 않게 한다 */
  let wakeLock=null, carFs=false;
  async function wakeOn(){ try{ if(navigator.wakeLock&&!wakeLock&&document.visibilityState==='visible'){ wakeLock=await navigator.wakeLock.request('screen'); wakeLock.addEventListener('release',()=>{ wakeLock=null; }); } }catch(e){ wakeLock=null; } }
  function carOn(){
    const was=document.body.classList.contains('nav-car'); document.body.classList.add('nav-car'); wakeOn(); if(was) return;
    const w=document.querySelector('.map-canvas-wrap');
    if(matchMedia('(pointer: coarse)').matches&&w.requestFullscreen&&!document.fullscreenElement){ w.requestFullscreen({navigationUI:'hide'}).then(()=>{ carFs=true; map&&map.invalidateSize(); }).catch(()=>{}); }
    map&&map.invalidateSize({pan:false});
  }
  function carOff(){
    if(!document.body.classList.contains('nav-car')) return;
    document.body.classList.remove('nav-car'); map&&map.invalidateSize({pan:false});
    setTimeout(()=>{ if(NV) return; try{ wakeLock&&wakeLock.release(); }catch(e){} wakeLock=null; if(carFs&&document.fullscreenElement){ document.exitFullscreen().catch(()=>{}); } carFs=false; },0);
  }
  document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement) carFs=false; map&&map.invalidateSize({pan:false}); });
  /* 앱을 잠깐 나갔다 오면 위치를 다시 켜고 하던 단계에서 이어 간다 */
  document.addEventListener('visibilitychange',()=>{ if(document.visibilityState!=='visible'||!NV) return; wakeOn(); if(!isLive&&!pending&&!startFor(NV.target)) locate(); });
  function quickNav(){
    if(NV||!map) return; if(!routeOn()) setMode('route');
    if(!routeStops.length) toast(G('먼저 ‘경로로 보기’에서 일정을 만들어 주세요','Make a plan in Route view first','请先在“路线”中生成行程','先に「ルート」で予定を作ってね'));
    else if(routeDone>=routeStops.length) toast(G('일정을 다 돌았어요','You’ve finished the whole route','全部行程已完成','すべて回りました'));
    else startNav();
  }
  (()=>{ const w=document.querySelector('.map-canvas-wrap'); if(!w) return; const b=document.createElement('button'); b.type='button'; b.className='nv-quick'; b.id='nav-quick'; b.addEventListener('click',quickNav); w.appendChild(b); })();
  function quickLabel(b){ if(b) b.textContent=M4('실시간 안내','Live guide','实时导航','リアルタイム案内'); }
  function copy(){
    quickLabel(byId('nav-quick')); /* v13 */
    document.querySelectorAll('[data-mko]').forEach(el=>el.textContent=T(el.dataset.mko,el.dataset.men));
    byId('place-search').placeholder=T('명소, 지역, 키워드 검색','Search places, districts, keywords');
    const gu=byId('map-district').value, kind=byId('map-category').value;
    byId('map-district').innerHTML=`<option value="all">${T('부산 전체','All districts')}</option>`+GUS.map(g=>`<option value="${html(g)}">${html(GN(g))}</option>`).join('');
    byId('map-district').value=gu||'all';
    byId('map-category').innerHTML=[['sight',T('모든 명소','All sights')],['all',T('전체','All places')],['food',T('맛집','Food')],['cafe',T('카페','Cafes')]].map(([v,n])=>`<option value="${v}">${n}</option>`).join('');
    byId('map-category').value=kind||'sight';
    document.querySelectorAll('[data-character]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.character===character)));
    if(!pending) byId('locate-me').textContent=isLive?T('내 위치로 이동','Center on me'):T('내 위치 찾기','Find my location');
  }
  function filter(){
    const q=byId('place-search').value.trim().toLocaleLowerCase(), gu=byId('map-district').value, kind=byId('map-category').value;
    syncMode();
    if(routeOn()) visible=routeStops.slice(routeDone).map(s=>s.p).filter((p,i,a)=>a.indexOf(p)===i); /* 경로 따라가기: 남은 곳만, 일정 순서대로 */
    else if(hiddenOn) visible=[]; /* v8 현지인 길: 핀 대신 길만 */
    else visible=catalog.filter(p=>!(window.placeStatus41&&(window.placeStatus41(p.name)||{}).s==='closed')&&(gu==='all'||p.gu===gu)&&(kind==='all'||p.kind===kind)&&(!byId('route-only').checked||routeKeys.has(p.key))&&(!byId('saved-only').checked||saved.has(p.key))&&(!q||hay105(p.name,p.en,p.gu,GU_EN[p.gu]||'',p.description,p.enDescription).includes(q105(q))));
    if(q&&!visible.length&&kind==='sight'&&!routeOn()&&!hiddenOn) visible=catalog.filter(p=>!(window.placeStatus41&&(window.placeStatus41(p.name)||{}).s==='closed')&&(gu==='all'||p.gu===gu)&&(!byId('route-only').checked||routeKeys.has(p.key))&&(!byId('saved-only').checked||saved.has(p.key))&&hay105(p.name,p.en).includes(q105(q)));
    if(selected!==null && !visible.some(p=>p.id===selected)) selected=null;
    renderList(); renderPins();
    byId('map-count').textContent=routeOn()?T(`남은 곳 ${routeStops.length-routeDone}곳`,`${routeStops.length-routeDone} stops left`):T(`${visible.length}곳 · 부산 여행`,`${visible.length} places · Busan`);
    if(!routeOn()) byId('route-guide').hidden=true;
    for(const id of ['place-search','map-district','map-category','saved-only']) byId(id).disabled=routeOn(); /* 따라가기 중에는 검색·필터가 의미 없음 */
    byId('map-caption').textContent=routeOn()?T('다음 목적지까지 한 구간씩 안내할게!','One leg at a time to your next stop!'):hiddenOn?(localTab==='course'?T('🧭 경로 이름표나 왼쪽 목록에서 골라 봐! 번호 핀을 누르면 사진과 글쓴이가 든 이유가 나와.','Pick a route, then tap numbered pins for photos and the writer’s reasons.'):T('🌿 노란 길을 누르면 설명이 나와! 왼쪽 목록에서 골라도 돼.','Tap a yellow path for details, or pick one on the left.')):T('핀을 누르거나 목록에서 골라 봐! 핀 색은 구마다 달라.','Select a pin or a place in the list. Pin colors show the district.');
  }
  /* v53: '↗' 글자가 글꼴에서 빈칸으로 그려져 버튼 글자가 왼쪽으로 치우쳤다 → 화살표를 작은 SVG 아이콘으로 */
  const EXT_IC='<svg class="ext-ic" viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 8.5l5-5M4.5 3.5h4v4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function links(p){return `<a class="map-btn" href="${html(p.url)}" target="_blank" rel="noopener noreferrer"><span>${T('카카오맵','Kakao Map')}</span>${EXT_IC}</a><a class="map-btn" href="https://www.google.com/maps/dir/?api=1&destination=${p.coords.join(',')}&travelmode=transit" target="_blank" rel="noopener noreferrer"><span>${T('길찾기','Directions')}</span>${EXT_IC}</a>`;}
  function renderList(){
    if(routeOn()){renderRoute();return;}
    if(hiddenOn){renderLocal();return;}
    byId('place-list').innerHTML=visible.length?visible.map((p,i)=>`<li class="place-row${selected===p.id?' selected':''}" data-place-row="${p.id}"><div class="place-row-main"><button type="button" class="place-select" data-place="${p.id}" aria-expanded="${selected===p.id}"><span class="place-number">${String(i+1).padStart(2,'0')}</span><span><strong>${html(nameOf(p))}</strong><small>${html(GN(p.gu))} · ${categoryName(p.kind)}${routeKeys.has(p.key)?T(' · 내 경로',' · In route'):''}</small></span></button><button type="button" class="save-place" data-save="${p.id}" aria-pressed="${saved.has(p.key)}" aria-label="${html(nameOf(p))} ${T('저장','save')}">${saved.has(p.key)?'★':'☆'}</button></div>${selected===p.id?`<div class="place-details">${photoHTML({name:p.name,kind:p.kind==='sight'?'spot':p.kind,label:nameOf(p)},'ph-side')}<p>${html(T(p.description,p.enDescription))}</p>${links(p)}</div>`:''}</li>`).join(''):`<li class="map-empty">${T('앗, 여기 맞는 곳이 없어. 검색어나 필터를 바꿔 볼까?','No places match. Try changing the search or filters.')}</li>`;
  }
  function pinIcon(p,i){
    return Leaf.divIcon({className:'bookmark-marker',html:`<span style="--pc:${guc(p.gu).c}" class="bookmark-pin ${p.kind}${selected===p.id?' active':saved.has(p.key)?' saved':''}"></span>`,iconSize:[22,22],iconAnchor:[11,11],popupAnchor:[0,-10]});
  }
  const markerById=new Map();
  function renderPins(){
    if(!map) return;
    pinLayer.clearLayers(); routeLayer.clearLayers(); markerById.clear();
    drawHidden(routeOn()?hiddenForRoute():(hiddenOn&&localTab==='course')?[]:null);
    if(routeOn()){drawRoute();return;}
    dayTabs(); stopWalker();
    if(hiddenOn){ const lg=byId('map-legend'); lg.innerHTML=`<div class="lg-row">${legendLines(new Set(['local']))}</div>`; lg.hidden=false; if(localTab==='course'){ if(courseSel) drawCourse(); else drawCourseStarts(); } return; }
    byId("map-legend").hidden=true;
    /* v6: 지역 필터로 구를 고르면 그 구를 구 색으로 강조 */
    const fg=byId("map-district").value; const shape=fg!=="all"&&BUSAN_GU.find(x=>x.n===fg);
    if(shape){const C=guc(fg);Leaf.polygon(shape.p,{pane:"guhi",color:C.c,weight:2.5,opacity:.85,dashArray:"7 6",fillColor:C.c,fillOpacity:.07,interactive:false}).addTo(routeLayer);}
    visible.forEach((p,i)=>{
      const marker=Leaf.marker(p.coords,{icon:pinIcon(p,i),title:nameOf(p),alt:nameOf(p),keyboard:true,zIndexOffset:selected===p.id?900:0}).addTo(pinLayer);
      marker.bindTooltip(html(nameOf(p)),{direction:'top',offset:[0,-31]});
      marker.on('click',()=>selectPlace(p.id,true)); markerById.set(p.id,marker);
    });
    if(byId('route-only').checked){
      const visibleKeys=new Set(visible.map(p=>p.key));
      currentTrip.forEach((day,i)=>{
        let segment=[];
        const flush=()=>{if(segment.length>1) Leaf.polyline(segment,{color:['#ff7f68','#2fb592','#9277e2'][i%3],weight:3,dashArray:'6 9',opacity:.75,interactive:false}).addTo(routeLayer);segment=[];};
        day.items.filter(it=>it.q).forEach(it=>{const p=byKey.get(norm(it.q));if(p&&visibleKeys.has(p.key)) segment.push(p.coords);else flush();});flush();
      });
    }
  }
  /* v11: 지도 위 장소(명소·맛집·카페)를 누르면 사진(없으면 그림) + 무슨 곳인지 설명 + 길찾기 */
  const popKind=p=>p.kind==='sight'?'spot':p.kind;
  function popupHTML(p){
    const desc=T(p.description,p.enDescription), rs=routeStops.find(s=>s.p===p);
    return `<div class="pop-card">${photoHTML({name:p.name,kind:popKind(p),label:nameOf(p)},'ph-pop')}<strong class="pop-name">${html(nameOf(p))}</strong><span class="pop-meta">${html(GN(p.gu))} · ${categoryName(p.kind)}${rs?` · ${T(`내 경로 ${routeStops.indexOf(rs)+1}번째 · ${rs.t}`,`Stop ${routeStops.indexOf(rs)+1} · ${rs.t}`)}`:''}</span><p class="pop-desc">${html(desc)}</p><div class="pop-links">${links(p)}</div></div>`;
  }
  function selectPlace(id,fromPin=false){
    const p=catalog[id]; if(!p) return;
    selected=id;renderList();renderPins();
    if(map){map.setView(p.coords,detailZoom(Math.max(map.getZoom(),15)),{animate:!reducedMotion()});const pop=document.createElement('div');pop.innerHTML=popupHTML(p);markerById.get(id)?.bindPopup(pop,{maxWidth:290,minWidth:250,className:'ph-popup',autoPanPadding:[20,20]}).openPopup();}
    if(fromPin){const row=document.querySelector(`[data-place-row="${id}"]`);const list=byId('place-list');if(row) list.scrollTo({top:row.offsetTop-list.offsetTop,behavior:reducedMotion()?'auto':'smooth'});}
  }
  /* 지금 쓰는 배경 지도에 실제 타일이 있는 최대 레벨까지만 자동 확대한다(HOT 18, 위성 19, 예비용 Esri 일반 지도는 한국에서 13레벨까지). */
  function detailZoom(z){const native=tiles?.options?.maxNativeZoom;return native?Math.min(z,native):z;}
  function fitPins(){if(!map) return;const points=visible.map(p=>p.coords);if(points.length) map.fitBounds(Leaf.latLngBounds(points),{padding:[35,45],maxZoom:detailZoom(14),animate:!reducedMotion()});}
  /* v7: 지도 위 경로 선·정류장·출구·숨은 길은 OpenStreetMap 자료라, 배경 지도(위성사진·구 경계 예비 지도 포함)와 상관없이
     지도 오른쪽 아래 출처 칸에 늘 표시한다 (OSMF Attribution Guidelines: 지도 구석, 누르지 않아도 보이게, ODbL 링크) */
  let dataAttr=null;
  function setDataAttr(){
    if(!map||!map.attributionControl) return;
    if(dataAttr) map.attributionControl.removeAttribution(dataAttr);
    dataAttr=T('경로·정류장·출구: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> (ODbL) · 길찾기 <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS OSRM</a>',
               'Routes, stops, exits: <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a> (ODbL) · routing <a href="https://routing.openstreetmap.de/about.html" target="_blank" rel="noopener">FOSSGIS OSRM</a>');
    map.attributionControl.addAttribution(dataAttr);
  }
  document.addEventListener('routechange',setDataAttr);
  function initMap(){
    if(map) {map.invalidateSize();return;}
    if(!Leaf?.map){byId('map-error').hidden=false;byId('map-error').textContent=T('지도를 불러오지 못했어요. 새로고침해 주세요. 명소 목록과 길찾기는 사용할 수 있어요.','Map could not load. Refresh to retry. The place list and directions still work.');return;}
    /* v33: 지도는 부산(가덕도·다대포 ~ 기장, 강서·김해 시내 ~ 기장 바닷가) 둘레까지만 보인다. 전국으로 축소하면 지도 그림을 너무 많이 받아서 느려졌다.
       이 네모 밖으로는 끌어도 안 나가고, 이 네모가 화면에 꽉 차는 단계보다 더 축소되지 않는다 */
    const BUSAN_AREA=Leaf.latLngBounds([34.96,128.76],[35.40,129.32]);
    map=Leaf.map('busan-map',{zoomControl:false,scrollWheelZoom:true,maxBounds:BUSAN_AREA.pad(0.03),maxBoundsViscosity:1.0,maxZoom:19}).setView([35.171,129.06],11);
    const fitMinZoom=()=>{ const sz=map.getSize(); if(!sz.x||!sz.y) return; map.setMinZoom(Math.max(8,map.getBoundsZoom(BUSAN_AREA,false))); };
    fitMinZoom(); map.on('resize',fitMinZoom);
    /* v13.1: 지도 칸 크기가 바뀌면(안내 시작·끝, 전체 화면, 애니메이션, 사이드바 변화 등) 언제든 지도와 벡터 배경 크기를 다시 맞춘다 → 회색 빈칸·어긋난 배경 지도 방지 */
    if(window.ResizeObserver){ let roF=0; new ResizeObserver(()=>{ cancelAnimationFrame(roF); roF=requestAnimationFrame(()=>map&&map.invalidateSize()); }).observe(byId('busan-map')); }
    setDataAttr();
    /* v33: 우측 상단 + / − 를 누르면 '내가 갈 구'를 화면 가운데에 두고 확대·축소한다.
       내가 갈 구 = '내 경로만' 보기 중이면 다음 목적지의 구, 그 외에는 일정에 든 구 가운데 지금 화면 가운데와 가장 가까운 구.
       구를 못 찾으면(일정이 없거나 경로를 다 돎) 원래처럼 화면 가운데 기준 */
    /* 구의 기준점 = 그 구에 있는 명소들의 한가운데(구 경계의 한가운데는 산일 때가 많다. 예: 해운대구 → 장산). 명소가 없으면 구 경계의 한가운데 */
    const guCenter=g=>{ if(!g) return null;
      const pts=(typeof catalog!=='undefined'?catalog:[]).filter(p=>p.gu===g&&p.coords).map(p=>p.coords);
      if(pts.length) return Leaf.latLngBounds(pts).getCenter();
      const shape=BUSAN_GU.find(x=>x.n===g); if(!shape) return null;
      const ring=shape.p.reduce((a,b)=>b.length>a.length?b:a,[]); return Leaf.polygon(ring).getBounds().getCenter(); };
    const targetGu=()=>{
      if(routeOn()){ const nx=routeStops[routeDone]; if(nx&&nx.p&&nx.p.gu) return nx.p.gu; }
      const gus=[...new Set((currentTrip||[]).map(d=>d.gu).filter(Boolean))];
      if(gus.length===1) return gus[0];
      if(gus.length>1){ const mc=map.getCenter(); let best=null,bd=Infinity;
        gus.forEach(g=>{ const c=guCenter(g); if(c){ const d=mc.distanceTo(c); if(d<bd){bd=d;best=g;} } }); if(best) return best; }
      return null;
    };
    const zoomCtl=Leaf.control.zoom({position:'topright'});
    const guZoom=d=>{
      /* 빠르게 두 번 누르면 첫 확대가 끝나기 전이라 getZoom()이 아직 옛 단계 → 두 번째 클릭이 무시됐다. 움직이는 중이면 가고 있는 단계를 기준으로 */
      const z0=map._animatingZoom?map._animateToZoom:map.getZoom();
      const z=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),z0+d)); if(z===z0) return;
      const c=guCenter(targetGu());
      if(c) map.setView(c,z,{animate:!reducedMotion()}); else map.setZoom(z,{animate:!reducedMotion()});
    };
    zoomCtl._zoomIn=function(e){ if(!this._disabled) guZoom(this._map.options.zoomDelta*(e&&e.shiftKey?3:1)); };
    zoomCtl._zoomOut=function(e){ if(!this._disabled) guZoom(-this._map.options.zoomDelta*(e&&e.shiftKey?3:1)); };
    zoomCtl.addTo(map);
    /* v33 확대·축소 렉: 손가락·휠로 움직이는 동안 표시(선 그림자 끄기용) */
    { const el=byId('busan-map'); map.on('zoomstart',()=>el.classList.add('map-moving')); map.on('zoomend',()=>el.classList.remove('map-moving')); }
    /* 배경 지도: 키가 필요 없는 타일만 사용. 파일(file://)로 열면 OSM 프랑스 HOT 지도를 먼저 쓰고(OSM 본 서버는 파일 접속을 막음, HOT는 부산에서 18레벨까지 실제 타일이 있음), 서버(http://)로 열면 OSM을 먼저 쓴다. Esri 일반 지도는 한국 지역에 13레벨까지만 실제 타일이 있어 마지막 예비용으로만 둔다. CARTO는 파일 접속 시 'API Key Required' 그림을 보내서 뺐다. 각 지도의 maxZoom을 실제 타일이 있는 레벨(maxNativeZoom)과 같게 두어, 늘린 흐릿한 타일이 보이지 않게 한다. */
    const TILE_HOT=['https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png',{subdomains:'abc',maxNativeZoom:18,maxZoom:18,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors, Tiles style by <a href="https://www.hotosm.org/" target="_blank" rel="noopener">HOT</a> hosted by <a href="https://openstreetmap.fr/" target="_blank" rel="noopener">OSM France</a>'}];
    const TILE_ESRI=['https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:13,maxZoom:17,attribution:'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> &mdash; Esri, HERE, Garmin, &copy; OpenStreetMap contributors'}];
    const TILE_OSM=['https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}];
    /* 위성사진: '위성사진' 버튼을 누르면 쓴다. 부산에서 19레벨까지 실제 타일이 있다(19레벨까지 허용). */
    const TILE_IMAGERY=['https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',{maxNativeZoom:19,maxZoom:19,attribution:'Tiles &copy; <a href="https://www.esri.com" target="_blank" rel="noopener">Esri</a> &mdash; Esri, Maxar, Earthstar Geographics, and the GIS User Community'}];
    /* v4: 1순위는 OpenFreeMap Liberty 벡터 지도(키 없음). 지도 글자를 화면 언어에 맞춘다(영어 화면 = 영어, 한국어 화면 = 한국어).
       MapLibre·WebGL을 못 쓰거나 8초 안에 못 뜨면 아래 이미지 지도로 넘어간다 */
    const TILE_LIBERTY=['vector:liberty',{maxZoom:19,attribution:'<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}];
    /* v6 GLBase: MapLibre 벡터 지도를 Leaflet 화면에 붙이는 아주 작은 레이어 (플러그인 대신).
       - 움직이거나 확대할 때마다(애니메이션 유무와 상관없이) 같은 중심·확대 단계로 jumpTo 한다 → 경로 선과 배경 지도가 어긋나지 않는다.
       - 확대 애니메이션 중에는 Leaflet 이미지 레이어와 같은 방식(CSS 확대)으로 따라가고, 끝나면 바로 다시 그린다.
       - MapLibre 타일은 512px라 확대 단계가 Leaflet보다 1 작다 */
    const GLBase=Leaf.Layer.extend({
      options:{pane:'tilePane'},
      initialize(o){Leaf.setOptions(this,o);},
      getAttribution(){return this.options.attribution;},
      onAdd(m){
        const c=this._c=Leaf.DomUtil.create('div','leaflet-gl-base leaflet-zoom-animated');
        c.style.position='absolute';
        m.getPane(this.options.pane).appendChild(c);
        this._size();
        const ctr=m.getCenter();
        this._gl=new maplibregl.Map({container:c,style:this.options.style,interactive:false,attributionControl:false,center:[ctr.lng,ctr.lat],zoom:m.getZoom()-1,maxZoom:(this.options.maxZoom||19)-1,fadeDuration:0,trackResize:false,transformRequest:MAPTR.req});
        this._sync(null,true);
        m.on('move zoom viewreset',this._sync,this); m.on('zoomend moveend',this._settle,this); m.on('resize',this._resize,this);
        if(m._zoomAnimated) m.on('zoomanim',this._anim,this);
        this._stale=true;
        (window.__RG=window.__RG||{nav:false,v3:false,bases:new Set()}).bases.add(this);
      },
      onRemove(m){
        window.__RG&&window.__RG.bases.delete(this); clearTimeout(this._tm);
        m.off('move zoom viewreset',this._sync,this); m.off('zoomend moveend',this._settle,this); m.off('resize',this._resize,this); m.off('zoomanim',this._anim,this);
        try{this._gl.remove();}catch(e){} this._c.remove(); this._gl=null;
      },
      getMaplibreMap(){return this._gl;},
      _size(){const s=this._map.getSize();this._c.style.width=s.x+'px';this._c.style.height=s.y+'px';},
      /* v26 렉 줄이기: 길 안내 중에는 카메라가 1초에 16번쯤 조금씩 움직이는데, 그때마다 배경 지도를 새로 그리면(글자 자리 계산 포함) 느린 PC에서 화면이 뚝뚝 끊겼다.
         → 길 안내 중이고 확대 단계가 같으면 0.2초에 한 번만 새로 그린다. 그 사이에는 이미 그려 둔 지도 그림이 Leaflet 화면과 같이 밀려서 위치는 어긋나지 않는다.
         → 3D를 켜 두면 아래 2D 지도는 보이지 않으니 아예 그리지 않고, 3D를 끌 때 한 번 다시 그린다(window.__RG.v3) */
      _sync(e,force){
        const m=this._map; if(!m||!this._gl||m._animatingZoom) return;
        const R=window.__RG; if(R&&R.v3){ this._stale=true; return; }
        const z=m.getZoom(), now=performance.now();
        if(!force&&R&&R.nav&&z===this._z&&now-(this._t||0)<200){
          this._stale=true; if(!this._tm) this._tm=setTimeout(()=>{ this._tm=0; if(this._stale) this._sync(null,true); },Math.max(16,200-(now-this._t)));
          return;
        }
        /* v33 확대·축소 렉: Leaflet은 한 화면에서 'zoom'과 'move'를 연달아 보내고, 멈출 때도 zoomend·moveend가 같이 와서
           같은 그림을 2~4번 새로 그렸다 → 중심·확대 단계가 지난번과 똑같으면 건너뛴다 */
        const c0=m.getCenter(), key=z+'|'+c0.lat.toFixed(7)+'|'+c0.lng.toFixed(7);
        if(!this._stale&&key===this._key) return;
        this._key=key;
        clearTimeout(this._tm); this._tm=0; this._stale=false; this._t=now; this._z=z;
        Leaf.DomUtil.setPosition(this._c,m.containerPointToLayerPoint([0,0]));   // 확대 애니메이션의 scale도 여기서 지워진다
        const c=m.getCenter(); this._gl.jumpTo({center:[c.lng,c.lat],zoom:z-1});
        /* v21: jumpTo만 하면 MapLibre가 다음 화면에서야 그려서, 지도를 옮기는 동안 위치는 바뀌었는데 그림은 예전 것인 순간이 생겨 깜빡였다 → 바로 그린다 */
        try{ if(this._gl.isStyleLoaded()) this._gl.redraw(); }catch(e){}
      },
      /* 멈춘 순간 바로 그려서 깜빡임 없이. 길 안내 중에는 움직일 때마다 moveend가 같이 와서 두 번 그리게 되므로 _sync 한 번으로 */
      _settle(){ const R=window.__RG; if(R&&(R.nav||R.v3)) return this._sync(); this._sync(null,true); },   /* v33: _sync가 이미 그리므로 redraw를 한 번 더 하지 않는다 */
      _refresh(){ this._stale=true; this._sync(null,true); },
      _resize(){ if(!this._gl) return; this._size(); this._gl.resize(); this._stale=true; if(window.__RG&&window.__RG.v3){ this._stale=true; return; } this._refresh(); },
      _anim(e){ this._stale=true; const m=this._map; Leaf.DomUtil.setTransform(this._c,m._latLngBoundsToNewLayerBounds(m.getBounds(),e.zoom,e.center).min,m.getZoomScale(e.zoom)); }
    });
    const glOK=(()=>{ if(!window.maplibregl) return false; if(window.ADG_PERF&&window.ADG_PERF.soft) return false; try{const c=document.createElement('canvas');return !!(c.getContext('webgl2')||c.getContext('webgl'));}catch(e){return false;} })();
    const STREET_SOURCES=[...(glOK?[TILE_LIBERTY]:[]),...(location.protocol==='file:'?[TILE_HOT,TILE_ESRI]:[TILE_OSM,TILE_HOT,TILE_ESRI])];
    /* 벡터 지도 글자 언어: 도로 번호 표지(ref)는 그대로 두고, 이름(name)을 쓰는 글자만 바꾼다 */
    const GU80={"중구":["中区","中区"],"서구":["西区","西区"],"동구":["东区","東区"],"영도구":["影岛区","影島区"],"부산진구":["釜山镇区","釜山鎮区"],"동래구":["东莱区","東莱区"],"남구":["南区","南区"],"북구":["北区","北区"],"해운대구":["海云台区","海雲台区"],"사하구":["沙下区","沙下区"],"금정구":["金井区","金井区"],"강서구":["江西区","江西区"],"연제구":["莲堤区","蓮堤区"],"수영구":["水营区","水営区"],"사상구":["沙上区","沙上区"],"기장군":["机张郡","機張郡"]};
    const LABEL_EN=['coalesce',['get','name:en'],['get','name']];
    const LABEL_KO=['coalesce',['get','name:ko'],['get','name']];
    const LABEL_ZH=MAPTR.expr('name:zh-Hans','name:zh');   /* v14 */
    const LABEL_JA=MAPTR.expr('name:ja');
    const noLab=b=>['let','nm',['to-string',['get','name']],'bs',['to-string',b],['let','i',['index-of',' (No. ',['var','nm']],'j',['index-of',' (No. ',['var','bs']],
      ['let','b0',['case',['>=',['var','j'],0],['slice',['var','bs'],0,['var','j']],['var','bs']],
        ['case',['all',['>=',['var','i'],0],['==',['get','class'],'railway']],['concat',['var','b0'],['slice',['var','nm'],['var','i']]],['var','b0']]]]];
    const glLabels=()=>{
      const gl=tiles?.isVector && tiles.getMaplibreMap?.(); if(!gl) return;
      if(!gl.isStyleLoaded()){ if(!gl._lab80){ gl._lab80=true; gl.once('idle',()=>{ gl._lab80=false; glLabels(); }); } return; }
      if(gl._lang80===state.lang) return;
      /* 언어가 바뀌면 지도 조각도 그 언어로 다시 받는다(브라우저에 저장된 것을 쓴다) */
      if(gl._lang80||gl._born80!==state.lang){ const s=gl.getSource('openmaptiles'); if(s&&s.tiles&&s.setTiles) s.setTiles(s.tiles.slice()); }
      gl._lang80=state.lang;
      for(const l of gl.getStyle().layers){
        if(l.type!=='symbol' || !l.layout || l.layout['text-field']===undefined) continue;
        if(!JSON.stringify(l.layout['text-field']).includes('name')) continue;
        try{gl.setLayoutProperty(l.id,'text-field',state.lang==='ko'?LABEL_KO:noLab(({en:LABEL_EN,zh:LABEL_ZH,ja:LABEL_JA})[state.lang]));}catch(e){}
      }
    };
    document.addEventListener('routechange',glLabels);
    let TILE_SOURCES=satellite?[TILE_IMAGERY]:STREET_SOURCES;
    let tileIndex=0, tileErrors=0, tileOk=false;
    /* 파스텔 구 경계 지도: 타일보다 아래 층(z 150, 타일은 200)에 늘 깔아 둔다. 타일이 뜨면 가려지고,
       타일을 못 쓰는 곳(claude.ai 링크는 외부 이미지를 막음)에서는 이 지도가 배경이 된다 */
    map.createPane('districts'); map.getPane('districts').style.zIndex=150;
    map.createPane('guhi'); map.getPane('guhi').style.zIndex=350; map.getPane('guhi').style.pointerEvents='none';   // v6 여행 구 강조 (배경 지도 위, 경로 선 아래)
    const guLabels=Leaf.layerGroup();
    BUSAN_GU.forEach((g,i)=>{
      Leaf.polygon(g.p,{pane:'districts',className:'gu-shape',fillColor:guc(g.n).s,color:guc(g.n).m,weight:1.4,fillOpacity:1,interactive:false}).addTo(map);
      const ring=g.p.reduce((a,b)=>b.length>a.length?b:a,[]);   // 가장 큰 땅덩어리 가운데에 이름을 단다
      const c=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]);
      Leaf.marker(c,{icon:Leaf.divIcon({className:'gu-label',html:`<span data-ko="${g.n}" data-en="${g.e}">${T(g.n,g.e)}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false}).addTo(guLabels);
    });
    let vectorMode=false;
    const enterVectorMode=()=>{
      vectorMode=true;
      if(tiles){map.removeLayer(tiles);tiles=null;}
      guLabels.addTo(map); relabel(); map.setMaxZoom(16);
      const note=byId('map-error'); note.classList.add('map-note'); note.hidden=false;
      note.textContent=T('지도 사진을 불러올 수 없어서 구 경계로 그린 지도를 보여 줘요. 길은 장소마다 있는 “카카오맵”·“길찾기” 버튼으로 찾아 주세요.','Map tiles could not load, so districts are drawn instead. Use the Kakao Map or Directions button on each place to find your way.');
    };
    const relabel=()=>guLabels.eachLayer(m=>{const s=m.getElement()?.querySelector('span');if(s)s.textContent=T(s.dataset.ko,s.dataset.en);});
    document.addEventListener('routechange',relabel);
    /* v32 약도 스타일: 참고 그림(깔끔한 약도)처럼 배경 지도를 차분하게.
       따뜻한 연회색 땅 · 흰 건물 블록 + 옅은 그림자(입체 건물은 끔) · 회색 도로 + 흰 가장자리 · 큰길 노란 중앙선 · 회청색 물 ·
       가게·시설 아이콘은 숨기고 글자는 회색 + 흰 테두리. 우리 핀·경로 선이 잘 보이게 하려는 것 */
    /* v84 문 닫은 가게(음식점 인허가 폐업 · 여행 안내 폐점 표시, 2026-12-07 확인): 지도 배경에서 이름 + 자리가 모두 맞는 것만 뺀다 */
    const CLOSED84=[["나이스관광호텔",35.0917339,128.8126159],["수림횟집",35.2202357,128.9325267],["ZETA Motel",35.1042557,128.9295065],["메이",35.2073811,128.9792883],["엔모텔",35.1794997,128.9764881],["베르사체모텔",35.1527185,128.9754152],["유모텔",35.152736,128.9751524],["한려횟집",35.0467702,128.9688063],["뉴강변모텔",35.1949716,128.9862138],["테마모텔",35.2045496,128.9959073],["니꼬모텔",35.2020949,129.0024197],["글로리모텔",35.2020949,129.0024197],["피자 나라 치킨 공주",35.1863351,128.9871418],["벤츠모텔",35.1820296,128.9867824],["허니문모텔",35.1571658,128.9879411],["로미오모텔",35.1561966,128.9899582],["아모르모텔",35.151815,128.9867663],["뉴페션모텔",35.1522053,128.9895505],["푸라닭 부산금곡점",35.2628829,129.0180892],["등대횟집",35.0848643,129.026404],["K2모텔",35.0652004,129.0137708],["티파니모텔",35.0650116,129.0137976],["에쿠스모텔",35.2140037,129.0453082],["로얄모텔",35.1821042,129.0476364],["발렌타인모텔",35.1813193,129.0477437],["캐슬모텔",35.1552843,129.0561712],["범일모텔",35.1400813,129.0619862],["글로리모텔",35.1823628,129.0809494],["로망스모텔",35.1817666,129.0799999],["카니발모텔",35.1383529,129.0908039],["남광횟집",35.1236381,129.0872312],["벗거횟집",35.1263584,129.0903264],["그랜드모텔",35.2135348,129.1071439],["큰바다횟집",35.1380458,129.1127443],["비너스모텔",35.1874136,129.1214293],["위드모텔",35.1872601,129.1213489],["제일장횟집",35.1569773,129.1284192],["안동횟집",35.1544641,129.1321743],["우물횟집",35.1316232,129.1197449],["재재밀면",35.3208155,129.1826051],["맛고을 감자탕",35.3208155,129.1821331],["우주모텔",35.1581483,129.1721231],["바삭이",35.3254155,129.1890532],["나포리비치모텔",35.2137627,129.2220014],["필모텔",35.2135348,129.2220551],["보라카이모텔",35.1822225,129.205243],["노비오스모텔",35.1817534,129.2055219],["이동횟집",35.2715858,129.244414],["태향횟집",35.2434504,129.2446232],["미화횟집",35.2386047,129.2431962],["OK모텔",35.2205688,129.2272854],["미라보모텔",35.2203146,129.2271835],["금어횟집",35.3079724,129.2594451],["태화횟집",35.2996631,129.2594826],["코리아나관광호텔",35.1097808,128.8406664],["큐모텔",35.1891059,128.9801037],["렉스모텔",35.1853267,128.9775181],["엔모텔",35.1791402,128.9766115],["세느모텔",35.1536703,128.973586],["밀라노모텔",35.1573413,128.9779097],["썬테마모텔",35.1530431,128.9740956],["피렌체모텔",35.1257705,128.9678192],["아비숑모텔",35.1811177,128.986069],["오베론모텔",35.1505167,128.9911973],["힐탑모텔",35.1346547,128.996197],["모텔J",35.0648579,129.0138513],["MK모텔",35.0654638,129.0135187],["몽블랑모텔",35.2772747,129.0893018],["팔레스모텔",35.2768762,129.08876],["유성모텔",35.1573939,129.1288429],["프리존관광호텔",35.1750975,129.1959035],["블루비치모텔",35.1601613,129.1908181],["청사포블루비치호텔",35.1601788,129.1908824],["리베모텔",35.2190043,129.2265612],["조선모텔",35.2140388,129.2223448],["힐튼모텔",35.182889,129.2052644],["아시아나모텔",35.183095,129.2047334],["나인테마모텔",35.1828583,129.2049587],["나비야 모텔",35.1824023,129.2055005],["발리모텔",35.1821831,129.2055863],["발리모텔",35.2617923,129.2316788],["침례병원",35.2671578,129.0940922],["침례병원",35.1213039,129.0406787],["동부산대학교 (폐교)",35.2327378,129.1477633],["삼정더파크동물원(폐업)",35.1830381,129.0408611],["녹산횟집",35.1195,128.89396],["정가네추어탕",35.13092,128.9137],["매일횟집",35.21347,128.95097],["부일횟집",35.0736,129.01599],["캐니언파크 문현점",35.14831,129.06538],["더 박스 ( The box )",35.16392,129.12848],["정관 문현곱창",35.33562,129.16808],["청기와횟집",35.22761,129.16087],["헬카우",35.20199,129.204],["청솔횟집",35.17214,129.19745],["청호횟집",35.26073,129.23353],["삼성장횟집",35.263,129.23366],["신선횟집",35.23691,129.24277],["조은횟집",35.31858,129.26348],["경성코페",35.32072,129.26618],["문동횟집",35.30825,129.25963],["천우장횟집",35.31122,129.26118],["별장횟집",35.31206,129.26133],["별장횟집",35.31259,129.26156],["화전횟집",35.2906,129.25953],["달동횟집",35.29071,129.25888],["백초횟집",35.28958,129.25798],["동백칠광횟집",35.29114,129.25997],["그릿비 커피",35.27302,129.25416]];
    const yakdoStyle=gl=>{
      const st=gl.getStyle(); if(!st||!st.layers) return;
      try{ const d=.0003, ns=[...new Set(CLOSED84.flatMap(([n])=>[n,...['en','zh','ja'].map(l=>MAPTR.name(n,l,'poi'))]))], box={type:'MultiPolygon',coordinates:CLOSED84.map(([,a,o])=>[[[o-d,a-d],[o+d,a-d],[o+d,a+d],[o-d,a+d],[o-d,a-d]]])};
        for(const id of ['poi_r1','poi_r7','poi_r20']) if(gl.getLayer(id)) gl.setFilter(id,['all',gl.getFilter(id)||true,['!',['all',['in',['get','name'],['literal',ns]],['within',box]]]]);
      }catch(e){ console.warn('closed84',e); }
      const P=(id,k,v)=>{ try{ if(gl.getLayer(id)) gl.setPaintProperty(id,k,v); }catch(e){} };
      const hide=id=>{ try{ if(gl.getLayer(id)) gl.setLayoutProperty(id,'visibility','none'); }catch(e){} };
      const ROAD={minor:'#d2d2d0',service:'#d8d8d6',street:'#d2d2d0',link:'#cbcbc9',secondary:'#c8c8c6',trunk:'#c3c3c1',motorway:'#bfbfbd',path:'#dcdcda'};   /* v34: 참고 약도처럼 중간 회색 도로 */
      for(const l of st.layers){
        const id=l.id, sl=l['source-layer']||'';
        if(l.type==='background') P(id,'background-color','#ebebe9');
        else if(id==='natural_earth'||id==='road_area_pattern'||id==='building-3d'||/^poi_r(7|20)$/.test(id)||/^road_one_way/.test(id)) hide(id);
        else if(id==='park'||/^landcover_(wood|grass|wetland)$/.test(id)){ P(id,'fill-color','#e1e6dc'); P(id,'fill-opacity',.9); }
        else if(id==='park_outline') P(id,'line-color','#d6ddd0');
        else if(id==='landcover_sand') P(id,'fill-color','#eee5d0');
        else if(id==='landuse_residential'){ P(id,'fill-color','#e6e6e4'); P(id,'fill-opacity',.7); }
        else if(/^landuse_/.test(id)) P(id,'fill-color','#e4e4e1');
        else if(id==='water'){ P(id,'fill-color','#b3cae6'); }
        else if(/^waterway_(river|other|tunnel)$/.test(id)) P(id,'line-color','#b3cae6');
        else if(/^aeroway_/.test(id)) P(id,l.type==='fill'?'fill-color':'line-color','#dedcd7');
        else if(id==='building'){ P(id,'fill-color','#ffffff'); P(id,'fill-outline-color','#e0e0de'); P(id,'fill-opacity',1); try{ gl.setLayerZoomRange(id,13,24); }catch(e){} }   /* 원래는 z14까지만 평면, 그 위는 입체 건물 → 끝까지 평면 */
        else if(sl==='transportation'&&l.type==='line'){
          const tun=/^tunnel_/.test(id);
          if(/rail/.test(id)) P(id,'line-color','#b8b8b6');
          else if(/_casing$/.test(id)) P(id,'line-color','#f6f6f4');
          else { const k=Object.keys(ROAD).find(k=>id.includes(k)); if(k) P(id,'line-color',ROAD[k]); }
          if(tun) P(id,'line-opacity',.45);
        }
        else if(sl==='boundary'){ P(id,'line-color','#c9c3b8'); P(id,'line-opacity',.6); }
        else if(l.type==='symbol'&&l.layout&&l.layout['text-field']!==undefined&&!/shield/.test(id)){
          const place=sl==='place', water=/water/.test(id);
          P(id,'text-color',place?'#33373f':water?'#4f78a6':'#5f636b'); P(id,'text-halo-color','#ffffff'); P(id,'text-halo-width',1.6); P(id,'text-halo-blur',0);
          if(id==='poi_r1'||id==='poi_transit') P(id,'icon-opacity',.75);
        }
      }
      const src=(st.layers.find(l=>l.id==='building')||{}).source;
      try{ if(src&&!gl.getLayer('yakdo-bldg-shadow')) gl.addLayer({id:'yakdo-bldg-shadow',type:'fill',source:src,'source-layer':'building',minzoom:14,paint:{'fill-color':'rgba(40,40,40,.07)','fill-translate':[5,6],'fill-antialias':true}},'building'); }catch(e){}
      try{ if(src&&!gl.getLayer('yakdo-bldg-shadow2')) gl.addLayer({id:'yakdo-bldg-shadow2',type:'fill',source:src,'source-layer':'building',minzoom:14,paint:{'fill-color':'rgba(40,40,40,.08)','fill-translate':[2,2.5],'fill-antialias':true}},'building'); }catch(e){}
      const tsrc=(st.layers.find(l=>l['source-layer']==='transportation')||{}).source;
      try{ if(tsrc&&!gl.getLayer('yakdo-center')) gl.addLayer({id:'yakdo-center',type:'line',source:tsrc,'source-layer':'transportation',minzoom:14,
        filter:['all',['==',['geometry-type'],'LineString'],['match',['get','class'],['motorway','trunk','primary','secondary'],true,false],['!=',['get','brunnel'],'tunnel'],['!=',['get','ramp'],1]],
        layout:{'line-cap':'round','line-join':'round'},paint:{'line-color':'#efbf3a','line-width':['interpolate',['linear'],['zoom'],14,.8,18,2.2]}},gl.getLayer('road_major_rail')?'road_major_rail':undefined); }catch(e){}
      /* v34: 참고 약도의 흰 차선 점선 (가운데 노란 선 양옆) */
      try{ if(tsrc&&!gl.getLayer('yakdo-lane-l')) ['l','r'].forEach(sd=>gl.addLayer({id:'yakdo-lane-'+sd,type:'line',source:tsrc,'source-layer':'transportation',minzoom:15,
        filter:['all',['==',['geometry-type'],'LineString'],['match',['get','class'],['motorway','trunk','primary','secondary','tertiary'],true,false],['!=',['get','brunnel'],'tunnel'],['!=',['get','ramp'],1]],
        paint:{'line-color':'#ffffff','line-opacity':.85,'line-width':['interpolate',['linear'],['zoom'],15,.6,18,1.4],'line-dasharray':[4,4],
          'line-offset':['interpolate',['exponential',2],['zoom'],15,(sd==='l'?-1:1)*2.2,18,(sd==='l'?-1:1)*9]}},gl.getLayer('yakdo-center')?'yakdo-center':undefined)); }catch(e){}
      /* v35: 부산시 구·군 지도(부산시 누리집 '부산 기본 정보' 그림) 느낌 — 부산 전체가 보이게 축소했을 때만.
         흰 부산 땅 · 얇은 회청색 구 경계선 · 옅은 하늘색 바다 · 부산 밖 땅은 연회색 · 구 이름만(도로·건물·다른 글자는 흐려져 사라짐).
         확대하면(Leaflet 13~14단계) 위의 약도(거리) 모습으로 자연스럽게 바뀐다. MapLibre 단계 = Leaflet 단계 - 1 */
      try{ if(!gl.getSource('gu-map')&&typeof BUSAN_GU!=='undefined'){
        const ring=r=>{ const c=r.map(p=>[p[1],p[0]]); const a=c[0],b=c[c.length-1]; if(a[0]!==b[0]||a[1]!==b[1]) c.push(a.slice()); return c; };
        const gus=BUSAN_GU.map(g=>({type:'Feature',properties:{name:g.n,'name:ko':g.n,'name:en':g.e,'name:zh':(GU80[g.n]||[g.e])[0],'name:ja':(GU80[g.n]||[0,g.e])[1]},geometry:{type:'MultiPolygon',coordinates:g.p.map(r=>[ring(r)])}}));
        const mask={type:'Feature',properties:{},geometry:{type:'Polygon',coordinates:[[[127,33.5],[131,33.5],[131,37],[127,37],[127,33.5]]].concat(...BUSAN_GU.map(g=>g.p.map(ring)))}};
        const lab=BUSAN_GU.map(g=>{ const r=g.p.reduce((a,b)=>b.length>a.length?b:a,[]); let la=0,lo=0; r.forEach(p=>{la+=p[0];lo+=p[1];});
          return {type:'Feature',properties:{name:g.n,'name:ko':g.n,'name:en':g.e,'name:zh':(GU80[g.n]||[g.e])[0],'name:ja':(GU80[g.n]||[0,g.e])[1]},geometry:{type:'Point',coordinates:[lo/r.length,la/r.length]}}; });
        gl.addSource('gu-map',{type:'geojson',data:{type:'FeatureCollection',features:gus}});
        gl.addSource('gu-mask',{type:'geojson',data:{type:'FeatureCollection',features:[mask]}});
        gl.addSource('gu-lab',{type:'geojson',data:{type:'FeatureCollection',features:lab}});
        const FAR=11, NEAR=12.5;   /* MapLibre 11 이하 = 구 지도, 12.5 이상 = 거리 지도 */
        const fade=(far,near)=>['interpolate',['linear'],['zoom'],FAR,far,NEAR,near];
        const below=gl.getLayer('water')?'water':undefined;
        /* 땅·바다 색: 축소하면 흰 땅 + 옅은 하늘색 바다 */
        for(const l of gl.getStyle().layers){
          const id=l.id, sl=l['source-layer']||'';
          if(l.type==='background') P(id,'background-color',fade('#ffffff','#ebebe9'));
          else if(id==='water') P(id,'fill-color',fade('#cfdeea','#b3cae6'));
          else if(/^waterway_/.test(id)) P(id,'line-opacity',fade(0,1));
          else if(id==='park'||id==='park_outline'||/^landcover_/.test(id)||/^landuse_/.test(id)||/^aeroway_/.test(id)) P(id,l.type==='line'?'line-opacity':'fill-opacity',fade(0,id==='landuse_residential'?.7:id==='park'||/^landcover_(wood|grass|wetland)$/.test(id)?.9:1));
          else if(sl==='transportation'&&l.type==='line') P(id,'line-opacity',fade(0,/^tunnel_/.test(id)?.45:1));
          else if(sl==='boundary') P(id,'line-opacity',fade(0,.6));
          else if(l.type==='symbol'){ P(id,'text-opacity',fade(0,1)); P(id,'icon-opacity',fade(0,id==='poi_r1'||id==='poi_transit'?.75:1)); }
        }
        /* 부산 밖 땅 = 연회색 (바다 아래에 깔아서 바다는 그대로 하늘색) */
        gl.addLayer({id:'gu-mask',type:'fill',source:'gu-mask',paint:{'fill-color':'#e3e7ec','fill-opacity':fade(1,0),'fill-antialias':false}},below);
        /* 구 경계선 (바다 아래라 바다 위로 나간 행정 경계는 가려지고 해안선 안쪽만 보인다) */
        gl.addLayer({id:'gu-line',type:'line',source:'gu-map',layout:{'line-join':'round'},paint:{'line-color':'#9fb2c6','line-width':['interpolate',['linear'],['zoom'],8,.8,11,1.4],'line-opacity':fade(1,0)}},below);
        /* 구 이름 */
        const font=((gl.getStyle().layers.find(l=>l['source-layer']==='place'&&l.layout&&l.layout['text-font'])||{}).layout||{})['text-font']||['Noto Sans Regular'];
        gl.addLayer({id:'gu-name',type:'symbol',source:'gu-lab',layout:{'text-field':['coalesce',['get','name:ko'],['get','name']],'text-font':font,'text-size':['interpolate',['linear'],['zoom'],8,11,11,14],'text-allow-overlap':true,'text-ignore-placement':true},
          paint:{'text-color':'#3a3f47','text-halo-color':'#ffffff','text-halo-width':1.4,'text-opacity':fade(1,0)}});
        if(typeof glLabels==='function'){ gl._born80=gl._lang80||gl._born80; gl._lang80=null; glLabels(); }
      } }catch(e){ console.warn('gu-map style',e); }
    };
    const useTiles=()=>{
      if(vectorMode) return;
      if(tiles) map.removeLayer(tiles);
      tileErrors=0; tileOk=false;
      /* updateWhenZooming:false = 여러 단계를 한 번에 확대할 때 중간 단계 타일은 받지 않고 마지막 단계만 받는다.
         keepBuffer:4 = 화면 밖 타일을 더 오래 남겨 되돌아갈 때 다시 받지 않는다 */
      const [url,opts]=TILE_SOURCES[tileIndex];
      if(url==='vector:liberty'){
        const next=()=>{ if(tiles!==layer) return; if(tileIndex<TILE_SOURCES.length-1){tileIndex++;useTiles();} else enterVectorMode(); };
        const layer=new GLBase({style:'https://tiles.openfreemap.org/styles/liberty',attribution:opts.attribution,maxZoom:opts.maxZoom});
        layer.isVector=true; tiles=layer; layer.addTo(map);
        const gl=layer.getMaplibreMap(); gl._born80=state.lang;
        let loaded=false, styled=false, glErr=0;
        /* v33 버벅임: 전에는 지도 그림(타일)까지 8초 안에 다 못 받으면, 손님이 확대·이동하는 도중에도 배경 지도를 통째로 다른 지도로 갈아 끼워
           화면이 하얗게 비었다가 바뀌었다 → 지도 '설계도(스타일)'를 받았으면 지도는 살아 있는 것이니 갈아 끼우지 않는다.
           설계도조차 12초 안에 못 받을 때만 이미지 지도로 넘어간다 */
        const timer=setTimeout(()=>{ if(!loaded&&!styled) next(); },12000);
        gl.once('styledata',()=>{ styled=true; clearTimeout(timer); });
        gl.on('load',()=>{ loaded=true; clearTimeout(timer); tileOk=true; byId('map-error').hidden=true; glLabels(); yakdoStyle(gl); });
        gl.on('error',()=>{ if(!loaded && !styled && ++glErr>=3){ clearTimeout(timer); next(); } });   // 설계도를 받기 전에 오류가 3번 나면 바로 넘어감 (타일 한두 장 실패로는 안 넘어감)
        return;
      }
      tiles=Leaf.tileLayer(url,{...opts,updateWhenZooming:false,keepBuffer:4,bounds:BUSAN_AREA.pad(0.1)}).addTo(map);   /* v33: 울산~김해 밖 타일은 받지 않음 */
      tiles.on('tileerror',()=>{
        if(++tileErrors<3 || tileOk) return;
        if(tileIndex<TILE_SOURCES.length-1){tileIndex++;useTiles();return;}
        enterVectorMode();   // 모든 타일 서버가 실패하면 파스텔 구 경계 지도로 바꾼다
      });
      tiles.on('tileload',()=>{tileOk=true;tileErrors=0;byId('map-error').hidden=true;});
    };
    useTiles();
    /* 다음 단계 미리 받기: 지도가 멈추고 0.4초 뒤, '+'로 확대하면 보일 영역(화면 가운데 절반)의 한 단계 위 타일을
       조용히 받아 브라우저 캐시에 넣는다(HOT 타일은 10일 캐시). 확대하면 캐시에서 바로 뜬다.
       서버 부담을 줄이려고 한 번에 최대 24장, 이미 받은 타일은 다시 받지 않는다 */
    const prefetched=new Set();let prefetchTimer=null;
    const prefetchNext=()=>{
      if(!tiles||tiles.isVector||document.hidden) return;   // 벡터 지도는 미리 받기 대상이 아님
      const z=map.getZoom()+1, maxZ=tiles.options.maxNativeZoom??tiles.options.maxZoom;
      if(z>maxZ) return;
      const b=map.getBounds(), c=b.getCenter(), dLat=(b.getNorth()-b.getSouth())/4, dLng=(b.getEast()-b.getWest())/4;
      const nw=map.project([c.lat+dLat,c.lng-dLng],z).divideBy(256).floor(), se=map.project([c.lat-dLat,c.lng+dLng],z).divideBy(256).floor();
      let n=0;
      for(let y=nw.y;y<=se.y;y++) for(let x=nw.x;x<=se.x;x++){
        if(n>=24) return;
        const coords=Leaf.point(x,y); coords.z=z;
        const src=Leaf.Util.template(tiles._url,Leaf.extend({s:tiles._getSubdomain(coords),x,y,z,r:''},tiles.options));
        if(prefetched.has(src)) continue;
        prefetched.add(src); n++;
        const img=new Image(); img.decoding='async'; if('fetchPriority' in img) img.fetchPriority='low'; img.src=src;
      }
    };
    map.on('movestart zoomstart',()=>clearTimeout(prefetchTimer));
    map.on('moveend zoomend',()=>{clearTimeout(prefetchTimer);prefetchTimer=setTimeout(prefetchNext,400);});
    hiddenLayer=Leaf.layerGroup().addTo(map);pinLayer=Leaf.layerGroup().addTo(map);routeLayer=Leaf.layerGroup().addTo(map);
    filter();fitPins(); /* v10: 광안리 미리보기로 시작하지 않고, 지도를 열면 바로 내 위치를 찾는다(switchTab → locate). 위치를 못 쓰면 그때 미리보기 */
  }
  /* v34: 큰 '현재 위치' 캐릭터 마커를 없애고, 경로를 따라 돌던 작은 얼굴 아이콘이 내 실시간 위치를 보여 준다 */
  function markerIcon(){return Leaf.divIcon({className:'me-marker',html:`<span class="me-dot${demo?' demo':''}"><img src="${CHAR[characters[character].face]}" alt=""></span>`,iconSize:[0,0]});}
  function status(){
    if(!lastPoint)return;
    if(demo){byId('location-status').textContent=T(`${charName()}와 광안리 미리보기 중이에요 · 실제 내 위치는 아니에요.`,`Preview Gwangalli with ${charName()} · Not your actual location.`);return;}
    const [lat,lng]=lastPoint, outside=lat<34.95||lat>35.4||lng<128.75||lng>129.35;
    const accuracy=T(`오차 약 ${Math.round(lastAccuracy)}m`,`Accuracy ±${Math.round(lastAccuracy)} m`);
    const stamp=lastFixTime?new Date(lastFixTime).toLocaleTimeString(({en:'en-US',zh:'zh-CN',ja:'ja-JP'})[state.lang]||'ko-KR',{hour:'2-digit',minute:'2-digit'}):'';
    const rough=lastAccuracy>150;
    byId('location-status').textContent=T(`${charName()}가 내 위치에 있어요 · ${accuracy} · ${stamp} 확인${isLive?' · 갱신 중':' · 갱신 중지'}${outside?' · 지금은 부산 밖에 있어요.':''}${rough?(isLive?' · 아직 대략적인 위치예요. 더 정확한 위치를 계속 찾고 있어요.':' · 대략적인 위치예요.')+' 휴대폰은 GPS와 브라우저의 “정확한 위치”를 켜면 더 정확해져요. 컴퓨터는 Wi-Fi로 추정해서 오차가 클 수 있어요.':''}`,
      `${charName()} marks your location · ${accuracy} · Updated ${stamp}${isLive?' · Live':' · Paused'}${outside?' · You are outside the Busan area.':''}${rough?(isLive?' · Still approximate; looking for a better fix.':' · This is approximate.')+' On a phone, turn on GPS and “Precise location” for this browser. Computers estimate from Wi-Fi, so they can be off.':''}`);
  }
  /* v34: 새 위치가 들어오면 작은 아이콘이 0.7초 동안 미끄러지듯 옮겨 간다(뚝뚝 튀지 않게) */
  let glideRaf=0;
  function glideMe(to){
    cancelAnimationFrame(glideRaf); const m=currentMarker; if(!m) return;
    const from=m.getLatLng(); if(reducedMotion()||!map||from.distanceTo(to)>2000){ m.setLatLng(to); return; }
    const t0=performance.now(), dur=700;
    const step=now=>{ const f=Math.min(1,(now-t0)/dur), e=1-Math.pow(1-f,3); m.setLatLng([from.lat+(to[0]-from.lat)*e,from.lng+(to[1]-from.lng)*e]); if(f<1) glideRaf=requestAnimationFrame(step); };
    glideRaf=requestAnimationFrame(step);
  }
  function setPosition(point,accuracy,isDemo,center=true){
    if(!point.every(Number.isFinite))return;
    lastPoint=point;lastAccuracy=accuracy;demo=isDemo;
    if(map){if(currentMarker){ if(demo!==currentMarker._demo) currentMarker.setIcon(markerIcon()); glideMe(point); } else currentMarker=Leaf.marker(point,{icon:markerIcon(),zIndexOffset:2000,interactive:false,keyboard:false}).addTo(map); currentMarker._demo=demo;
      if(accuracyCircle){map.removeLayer(accuracyCircle);accuracyCircle=null;}if(!isDemo&&accuracy>0)accuracyCircle=Leaf.circle(point,{radius:accuracy,color:'#336fc4',weight:1,fillOpacity:.08,interactive:false}).addTo(map);
      if(center)map.setView(point,detailZoom(15),{animate:!reducedMotion()});}
    status();
    routeLive(); /* 경로 따라가기 중이면 어디까지 왔는지 갱신 */
    if(NV&&!isDemo) navFix(); /* v10 길 안내 중이면 위치마다 한 걸음 */
  }
  /* v5 위치 정확도 개선
     - 처음 받은 값은 대개 기지국·Wi-Fi로 잡은 거친 위치라, 이후 들어오는 값 중 더 정확한 것으로 계속 바꾼다.
     - 지금보다 훨씬 부정확한 값(1.5배 넘게)은 무시한다. 단 지금 값이 30초 넘게 오래됐으면(이동 중) 받아들인다.
     - 정확도가 크게 좋아지면 지도를 다시 맞춘다. 사용자가 지도를 직접 끌어 옮긴 뒤에는 건드리지 않는다. */
  let userMoved=false;
  function focusFix(){
    if(!map||!lastPoint)return;
    if(accuracyCircle&&lastAccuracy>60)map.fitBounds(accuracyCircle.getBounds(),{maxZoom:detailZoom(17),padding:[36,36],animate:!reducedMotion()});
    else map.setView(lastPoint,detailZoom(17),{animate:!reducedMotion()});
  }
  const DEMO_PT=[35.153193,129.118976];
  function acceptFix(pos,first){
    const c=pos.coords, acc=Number.isFinite(c.accuracy)?c.accuracy:9999;
    if(!first&&lastAccuracy&&acc>lastAccuracy*1.5&&Date.now()-(lastFixTime||0)<30000)return;
    const improved=first||acc<lastAccuracy*0.6;
    lastFixTime=pos.timestamp||Date.now();
    setPosition([c.latitude,c.longitude],acc,false,false);
    setMyLoc([c.latitude,c.longitude],acc); /* v10: 경로 화면 '내 위치에서 출발'과 같이 쓴다 */
    /* v10: 추천 경로를 보고 있으면 내 위치 기준으로 길을 다시 그리고, 내 위치 + 다음 목적지가 한 화면에 들어오게 */
    if(routeOn()&&(first||improved)){ if(NV){ if(!NV.live||(NV.i===0&&NV.phase==='walk'&&!NV.arrived&&improved&&!first)){ if(!NV.arrived&&NV.i===0&&NV.phase==='walk'){ meAnchor=null; rebuildNav(); } } } else { meAnchor=null; filter(); if(!userMoved) fitLeg(); } }
    else if(improved&&!userMoved)focusFix();
  }
  function stopLocation(announce=true){
    generation++;
    if(watchId!==null){navigator.geolocation?.clearWatch(watchId);watchId=null;}
    isLive=false;pending=false;byId('locate-me').disabled=false;byId('stop-location').hidden=true;copy();if(announce)status();
  }
  function locate(){
    if(map&&!map._naruDragHook){map._naruDragHook=true;map.on('dragstart',()=>{userMoved=true;});}
    startAt=null; if(isLive&&lastPoint){userMoved=false;focusFix();return;}
    if(!window.isSecureContext){byId('location-status').textContent=T('현재 위치는 HTTPS 주소나 내려받은 파일에서 쓸 수 있어요. 지금은 광안리 미리보기예요.','Location needs HTTPS or the downloaded file. Showing the Gwangalli preview.');return;}
    if(!navigator.geolocation){byId('location-status').textContent=T('이 브라우저는 위치 확인을 지원하지 않아요. 지금은 광안리 미리보기예요.','This browser does not support geolocation. Showing the preview.');return;}
    stopLocation(false);const request=generation;pending=true;byId('locate-me').disabled=true;byId('stop-location').hidden=false;
    byId('location-status').textContent=T('위치 확인 중… 브라우저의 위치 권한을 허용해 주세요.','Finding your location… Please allow location access in your browser.');
    /* v5: 처음부터 watchPosition 하나로 계속 받는다. 저장된 옛 위치는 쓰지 않고(maximumAge 0) GPS를 요청한다(enableHighAccuracy).
       위치를 한 번이라도 받은 뒤의 시간 초과(code 3)는 '아직 더 나은 값이 없음'일 뿐이라 추적을 멈추지 않는다 */
    userMoved=false;lastAccuracy=0;
    watchId=navigator.geolocation.watchPosition(pos=>{
      if(request!==generation)return;
      const first=pending;
      if(pending){pending=false;isLive=true;byId('locate-me').disabled=false;copy();}
      acceptFix(pos,first);
    },error=>{if(request!==generation)return;if(error?.code!==1&&isLive)return;locationError(error);},{enableHighAccuracy:true,maximumAge:0,timeout:30000});
  }
  function locationError(error){stopLocation(false);
    if(NV) paintNav();   /* v72: 위치를 못 쓰면 가짜 위치(광안리)를 찍지 않고, 안내 화면에서 출발지를 고르게 한다 */
    /* claude.ai 링크처럼 다른 페이지 안에 들어가 있으면 브라우저가 위치 기능을 묻지도 않고 막는다 */
    if(error?.code===1 && window.top!==window.self){byId('location-status').textContent=T('이 링크 안에서는 브라우저가 위치 기능을 막아요. 내려받은 파일로 열면 내 위치를 쓸 수 있어요. 광안리 미리보기는 여기서도 돼요.','Location is blocked inside this link. Open the downloaded file to use it. The Gwangalli preview works here.');return;}
    const messages={1:["위치 권한이 차단됐어요. 주소창의 사이트 설정에서 위치를 허용한 뒤 다시 시도해 주세요.","Location permission was denied. Allow location in your browser's site settings and try again."],2:['현재 위치를 확인할 수 없어요. 기기의 위치 설정과 네트워크를 확인해 주세요.','Location is unavailable. Check your device location settings and connection.'],3:['위치 확인 시간이 초과됐어요. 다시 시도하거나 미리보기를 이용해 주세요.','Location request timed out. Try again or use the preview.']};byId('location-status').textContent=T(...(messages[error.code]||messages[2]))+(lastPoint&&!demo?T(' 마지막 확인 위치를 표시합니다.',' Showing your last known location.'):'');}
  /* v65: 지도 밖(위치 바로잡기)에서 쓰는 손잡이 */
  window.ADG_LOC={navOn:()=>!!NV,stopNav:()=>stopNav(),map:()=>map,pt:()=>lastPoint,acc:()=>lastAccuracy,demo:()=>demo,live:()=>isLive,
    set:(pt,acc)=>{ stopLocation(false); lastFixTime=Date.now(); setPosition(pt,acc,false,false); setMyLoc(pt,acc); if(routeOn()) setStart(pt,['고른 위치','Picked spot']); else if(map) map.setView(pt,detailZoom(17),{animate:!reducedMotion()}); status(); }};
  function switchTab(target,focus=false){
    const showMap=target==='map', showHot=target==='hot';byId('route-view').hidden=target!=='route';byId('map-view').hidden=!showMap;byId('hot-view').hidden=!showHot;
    for(const id of ['route','map','hot']){const b=byId(`${id}-tab`);b.setAttribute('aria-selected',String(id===target));b.tabIndex=id===target?0:-1;}
    if(showMap){initMap();updateItinerary();filter();requestAnimationFrame(()=>map?.invalidateSize());
      /* v10: 지도를 열면 바로 내 위치를 찾는다(정확한 위치 = GPS 요청, 옛 위치 안 씀). 경로 화면에서 이미 찾은 위치가 있으면 그동안 먼저 보여 준다 */
      if(map&&!isLive&&!pending){ if(MYLOC.pt&&Date.now()-MYLOC.t<120000&&!lastPoint) setPosition(MYLOC.pt,MYLOC.acc,false,false); locate(); }
    } else { stopNav(true); stopLocation(); }
    if(showHot) window.HOT_RENDER?.();
    history.replaceState(null,'',showMap?'#map':showHot?'#hot':'#routes');if(focus)byId(`${target}-tab`).focus();
  }
  byId('view-tabs').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b)switchTab(b.dataset.view);});
  byId('view-tabs').addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const TABS=['route','map','hot'],cur=TABS.findIndex(t=>byId(`${t}-tab`).getAttribute('aria-selected')==='true');const next=e.key==='Home'?TABS[0]:e.key==='End'?TABS[TABS.length-1]:TABS[(cur+(e.key==='ArrowRight'?1:TABS.length-1))%TABS.length];switchTab(next,true);});
  byId('place-list').addEventListener('click',e=>{const save=e.target.closest('[data-save]');if(save){const p=catalog[+save.dataset.save];if(saved.has(p.key))saved.delete(p.key);else saved.add(p.key);try{localStorage.setItem('busanSaved',JSON.stringify([...saved]));}catch{}const focused=p.id;filter();document.querySelector(`[data-save="${focused}"]`)?.focus({preventScroll:true});return;}const b=e.target.closest('[data-place]');if(b)selectPlace(+b.dataset.place);});
  byId('place-search').addEventListener('input',filter);
  for(const id of ['map-district','map-category','saved-only'])byId(id).addEventListener('change',()=>{filter();fitPins();});
  byId('route-only').addEventListener('change',()=>{if(byId('route-only').checked){byId('map-category').value='all';byId('map-district').value='all';selected=null;}filter();if(routeOn())fitLeg();else fitPins();});
  byId('route-guide').addEventListener('click',e=>{
    if(navButton(e)) return; /* v10: ▶ 길 안내 시작 · 내 위치에서 안내 받기 */
    const hb=e.target.closest('[data-rg-hidden]');if(hb){focusLocal(hb.dataset.rgHidden);return;} /* v8: 근처 숨은 길 → 지도에서 그 길로 */
    const j=e.target.closest('[data-rg-jump]');if(j){stepRoute(j.dataset.rgJump);return;} /* v8: 일정 줄의 곳으로 건너뛰기 */
    if(e.target.closest('[data-rg-zoom]')){legZoom=!legZoom;renderRoute();fitLeg();return;} /* v8.1: 하루 전체 ↔ 이 구간 */
    const b=e.target.closest('[data-rg]');if(b)stepRoute(b.dataset.rg);});
  byId('map-mode').addEventListener('click',e=>{const b=e.target.closest('[data-mode]');if(b)setMode(b.dataset.mode);});
  byId('local-guide').addEventListener('click',e=>{const sim=e.target.closest('[data-lr-sim]');if(sim){lrPreview(sim.dataset.lrSim);return;}const st=e.target.closest('[data-lr-stop]');if(st){const [cid,si]=st.dataset.lrStop.split(':');if(courseSel!==cid)focusCourse(cid);const s=courseOf(cid).stops[+si];setTimeout(()=>{if(map){map.setView(lrPt(s),Math.max(map.getZoom(),16),{animate:!reducedMotion()});routeLayer.eachLayer(l=>{if(l.options&&l.options.title===T(s.n,s.en))l.openPopup();});}},courseSel===cid?0:450);return;}const tb=e.target.closest('[data-lc-tab]');if(tb){localTab=tb.dataset.lcTab;courseSel=null;localSel=null;renderLocal();renderPins();if(map)map.fitBounds(Leaf.latLngBounds(localTab==='course'?LOCAL_ROUTES.flatMap(c=>c.stops.map(lrPt).filter(Boolean)):HIDDEN.flatMap(h=>h.pts)),{padding:[40,40],animate:!reducedMotion()});return;}const c=e.target.closest('[data-lcc-go]');if(c){focusCourse(c.dataset.lccGo);return;}const b=e.target.closest('[data-lc-go]');if(b)focusLocal(b.dataset.lcGo);});
  byId('reset-map-filters').onclick=()=>{byId('place-search').value='';byId('map-district').value='all';byId('map-category').value='sight';byId('route-only').checked=false;hiddenOn=false;byId('saved-only').checked=false;selected=null;filter();fitPins();};
  byId('fit-places').onclick=()=>{if(routeOn())fitLeg();else if(hiddenOn&&map)map.fitBounds(Leaf.latLngBounds(HIDDEN.flatMap(h=>h.pts)),{padding:[40,40],animate:!reducedMotion()});else fitPins();};
  document.querySelectorAll('[data-character]').forEach(b=>b.onclick=()=>{character=b.dataset.character;try{localStorage.setItem('busanCharacter',character);}catch{}copy();if(currentMarker)currentMarker.setIcon(markerIcon());status();});
  byId('locate-me').onclick=locate;byId('stop-location').onclick=()=>stopLocation();
  byId('demo-location').onclick=()=>{stopLocation(false);setPosition([35.153193,129.118976],0,true);};
  document.addEventListener('routechange',()=>{copy();updateItinerary();if(NV&&routeStops[routeDone]?.p.key!==NV.key)stopNav(true);filter();if(currentMarker)currentMarker.setIcon(markerIcon());status();});
  document.addEventListener('click',e=>{const b=e.target.closest('[data-map-place]');if(!b)return;const p=byKey.get(norm(b.dataset.mapPlace));if(!p)return;byId('dlg').close();byId('place-search').value='';byId('map-district').value='all';byId('map-category').value='all';byId('route-only').checked=false;hiddenOn=false;byId('saved-only').checked=false;switchTab('map');selectPlace(p.id);});
  /* v6: 5단계(추천 일정)의 '지도에서 길 따라가기' → 지도 화면을 열고 경로 따라가기를 켠다 */
  document.addEventListener('openroutemap',()=>{
    byId('place-search').value='';byId('map-district').value='all';byId('map-category').value='all';byId('saved-only').checked=false;
    byId('route-only').checked=true;hiddenOn=false;selected=null;
    switchTab('map');filter();fitLeg();
    requestAnimationFrame(()=>byId('map-view').scrollIntoView({behavior:reducedMotion()?'auto':'smooth',block:'start'}));
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopLocation();});
  window.addEventListener('pagehide',()=>stopLocation(false));
  window.addEventListener('hashchange',()=>switchTab(location.hash==='#map'?'map':location.hash==='#hot'?'hot':'route'));
  /* v32: 3D 지도(3D로 보기 버튼·길 안내 3D·지형 타일 미리 받기)를 뺐다. 2D 지도와 장소 사진은 그대로 */
  document.addEventListener('openroutemap',()=>{ const g=byId('route-guide'); if(g) g.scrollTop=0; });
  /* ===== v18 지하철역 시설 안내도 =====
     - 길 안내 중 역에 들어서면(타는 역·갈아타는 역) / 내릴 역이 가까워지면 그 역의 시설(대피)안내도를 우리 화면 모양으로 띄운다.
       타는 방향(종점 방면)·몇 정거장·나갈 출구 번호를 캐릭터가 같이 알려 준다. 길 안내 아래 줄 '🚇 역 안내도'로 언제든 다시 연다.
     - 길 안내가 아니어도 내 위치가 역 근처(150m)면 위쪽에 '역 안내도' 알림이 뜬다. 추천 경로 카드에도 지하철 구간이면 역 버튼이 붙는다.
     - 그림: 부산교통공사 '부산도시철도 역 시설안내도'(1~4호선 114역). 원본이 너무 커서(최대 13583px·77MB) 긴 변 2600px로 줄여
       이 HTML 옆 'busan-routes_station-maps' 폴더에 넣었다(19.8MB). 파일 이름 = 역 번호(095 다대포해수욕장 … 414 안평).
     - 역 번호 = 노선 첫 번호 + 노선 안 순서(1호선 095~, 2호선 201~, 3호선 301~, 4호선 401~). 동부산대학역은 지금 이름 '윗반송'(412) 그림. */
  const SG_DIR='';
  const SG_IMG={};   /* v30: 역 시설 안내도(그림 114장)는 뺐다 → 안내도 버튼·역 근처 알림·길 안내 중 자동 창이 모두 안 뜬다. 대신 아래 '환승 안내문'(v30) */
  const SG_BASE={'1':95,'2':201,'3':301,'4':401};
  /* 실제 종점(역 안 표지판의 '○○ 방면'과 같게). 앱 노선표는 2호선을 호포까지만 들고 있어 종점은 따로 */
  const SG_TERM={'1':['다대포해수욕장','노포'],'2':['장산','양산'],'3':['수영','대저'],'4':['미남','안평']};
  const SG_EN={'양산':'Yangsan','윗반송':'Witbansong'};
  const G=(ko,en,zh,ja)=>state.lang==='zh'?(zh??en):state.lang==='ja'?(ja??en):state.lang==='en'?en:ko;
  const sgCode=(l,i)=>String(SG_BASE[l.id]+i).padStart(3,'0');
  /* 역 이름 → 안내도가 있는 노선들 [{line,i,code}] */
  function sgOf(name){ const out=[]; SUBWAY_LINES.forEach(l=>{ if(!SG_BASE[l.id]) return; const i=l.st.findIndex(s=>s[0]===name); if(i>=0){ const code=sgCode(l,i); if(SG_IMG[code]) out.push({line:l,i,code}); } }); return out; }
  const sgStn=(n,l)=>{ const en=SG_EN[n], z=noNum(stName(n)); return (stnCJ(n)?z:en?G(n+'역',en+' Stn.',en+' 站',en+' 駅'):G(z,z,STN_EN[n]?STN_EN[n]+' 站':z,STN_EN[n]?STN_EN[n]+' 駅':z))+stnNo(n,l); };
  /* 외국인은 한글 표지판과 맞춰 봐야 하므로 한국어가 아닌 화면에서는 한글 역 이름을 같이, 한국어 화면에서는 영문을 같이 */
  const sgSub=n=>state.lang==='ko'?(SG_EN[n]||STN_EN[n]||''):(/역$/.test(n)?n:n+'역');
  const sgLine=l=>l.id==='D'?G(l.ko,l.en,'东海线','東海線'):l.id==='B'?G(l.ko,l.en,'釜山金海轻轨','釜山金海軽電鉄'):G(l.ko,l.en,`${l.id}号线`,`${l.id}号線`);
  const sgToward=(n,l)=>{ const nm=stnCJ(n)?STN(n,l):SG_EN[n]?G(n,SG_EN[n])+stnNo(n,l):STN(n,l); return G(`${n} 방면`,`toward ${nm}`,`开往 ${nm} 方向`,`${nm} 方面`); };
  /* 지하철 구간 → 타는 방향의 종점 */
  function sgDir(seg){ const l=seg.line, s=seg.stations; if(!l||!s||s.length<2||!SG_TERM[l.id]) return null; const a=l.st.findIndex(x=>x[0]===s[0]), b=l.st.findIndex(x=>x[0]===s[1]); if(a<0||b<0) return null; return SG_TERM[l.id][b>a?1:0]; }

  const SG={el:null,chip:null,cur:null,z:1,x:0,y:0,shown:new Set(),navKey:null,near:null,nearOff:new Set(),pts:new Map()};
  function sgBuild(){
    if(SG.el) return SG.el;
    const el=SG.el=document.createElement('div'); el.className='sg'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','false');
    el.innerHTML=`<div class="sg-card">
      <div class="sg-head"><span class="sg-badge"></span><div class="sg-title"><b></b><small></small></div><button type="button" class="sg-x" data-sg="close">✕</button></div>
      <div class="sg-tabs" role="group"></div>
      <div class="sg-buddy"><span class="sg-face"><img alt=""></span><p class="sg-say"></p></div>
      <div class="sg-chips"></div>
      <div class="sg-view"><img class="sg-img" alt="" draggable="false"><div class="sg-miss" hidden></div>
        <div class="sg-zoom" role="group"><button type="button" data-sg="in">＋</button><button type="button" data-sg="out">－</button><button type="button" data-sg="fit">⤢</button></div></div>
      <details class="sg-how"><summary></summary><ul></ul></details>
      <div class="sg-foot"><a class="sg-tel" href="tel:15445005"></a><span class="sg-src"></span><button type="button" class="map-btn primary sg-ok" data-sg="close"></button></div>
    </div>`;
    document.body.appendChild(el);   /* 화면 전체에 띄워 안내도를 크게 (지도 칸에 가두면 그림이 작다) */
    el.addEventListener('click',e=>{ if(e.target===el){ sgClose(); return; } const b=e.target.closest('[data-sg]'); if(b){ const a=b.dataset.sg; if(a==='close') sgClose(); else if(a==='in') sgZoom(1.4); else if(a==='out') sgZoom(1/1.4); else if(a==='fit') sgFit(); return; }
      const t=e.target.closest('[data-sg-tab]'); if(t){ SG.cur.code=t.dataset.sgTab; sgRender(); } });
    el.addEventListener('keydown',e=>{ if(e.key==='Escape') sgClose(); });
    /* 그림 확대·이동: 마우스 휠, 끌기, 두 손가락 벌리기, 두 번 누르기 */
    const view=el.querySelector('.sg-view');
    view.addEventListener('wheel',e=>{ e.preventDefault(); const r=view.getBoundingClientRect(); sgZoom(e.deltaY<0?1.18:1/1.18,e.clientX-r.left,e.clientY-r.top); },{passive:false});
    view.addEventListener('pointerdown',e=>{ if(e.target.closest('.sg-zoom')) return; view.setPointerCapture(e.pointerId); SG.pts.set(e.pointerId,[e.clientX,e.clientY]); SG.last=null; });
    view.addEventListener('pointermove',e=>{ if(!SG.pts.has(e.pointerId)) return; const p=SG.pts.get(e.pointerId); const nw=[e.clientX,e.clientY];
      if(SG.pts.size===1){ SG.x+=nw[0]-p[0]; SG.y+=nw[1]-p[1]; SG.pts.set(e.pointerId,nw); sgApply(); return; }
      SG.pts.set(e.pointerId,nw); const [a,b]=[...SG.pts.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), r=view.getBoundingClientRect();
      if(SG.last) sgZoom(d/SG.last,(a[0]+b[0])/2-r.left,(a[1]+b[1])/2-r.top); SG.last=d; });
    const up=e=>{ SG.pts.delete(e.pointerId); if(SG.pts.size<2) SG.last=null; };
    view.addEventListener('pointerup',up); view.addEventListener('pointercancel',up);
    view.addEventListener('dblclick',e=>{ const r=view.getBoundingClientRect(); sgZoom(SG.z>SG.fitZ*1.5?SG.fitZ/SG.z:2,e.clientX-r.left,e.clientY-r.top); });
    const img=el.querySelector('.sg-img');
    img.addEventListener('load',()=>{ el.querySelector('.sg-miss').hidden=true; img.hidden=false; sgFit(); });
    img.addEventListener('error',()=>{ img.hidden=true; const m=el.querySelector('.sg-miss'); m.hidden=false;
      m.textContent=G(`안내도 그림을 찾지 못했어요. 이 HTML 파일과 같은 폴더에 '${SG_DIR.slice(0,-1)}' 폴더가 있어야 해요.`,`Couldn't load the station map. Keep the '${SG_DIR.slice(0,-1)}' folder next to this HTML file.`,`无法加载车站图。请把“${SG_DIR.slice(0,-1)}”文件夹放在本HTML文件旁边。`,`駅の案内図を読み込めません。このHTMLと同じ場所に「${SG_DIR.slice(0,-1)}」フォルダを置いてください。`); });
    if(window.ResizeObserver) new ResizeObserver(()=>{ if(!el.hidden) sgFit(); }).observe(view);
    return el;
  }
  function sgApply(){ const img=SG.el.querySelector('.sg-img'); img.style.transform=`translate(${SG.x}px,${SG.y}px) scale(${SG.z})`; }
  function sgFit(){ const view=SG.el.querySelector('.sg-view'), m=SG_IMG[SG.cur?.code]; if(!m) return; const vw=view.clientWidth, vh=view.clientHeight; if(!vw||!vh) return;
    SG.fitZ=SG.z=Math.min(vw/m[1],vh/m[2]); SG.x=(vw-m[1]*SG.z)/2; SG.y=(vh-m[2]*SG.z)/2; sgApply(); }
  function sgZoom(f,cx,cy){ const view=SG.el.querySelector('.sg-view'); if(cx==null){ cx=view.clientWidth/2; cy=view.clientHeight/2; }
    const nz=Math.max(SG.fitZ*.9,Math.min(SG.fitZ*8,SG.z*f)); f=nz/SG.z; SG.x=cx-(cx-SG.x)*f; SG.y=cy-(cy-SG.y)*f; SG.z=nz; sgApply(); }
  /* 열기: o={name, mode:'board'|'xfer'|'exit'|'view', seg, exit, to, stops, prefer(노선 id)} */
  function sgOpen(o){
    const opts=sgOf(o.name); if(!opts.length) return false;
    const pick=(o.prefer&&opts.find(x=>x.line.id===o.prefer))||opts[0];
    SG.cur={...o,opts,code:pick.code};
    const el=sgBuild(); el.hidden=false; document.querySelector('.map-canvas-wrap').classList.add('sg-on');
    sgRender(); setTimeout(()=>el.querySelector('.sg-ok')?.focus({preventScroll:true}),50);
    return true;
  }
  function sgClose(){ if(!SG.el||SG.el.hidden) return; SG.el.hidden=true; document.querySelector('.map-canvas-wrap').classList.remove('sg-on'); }
  function sgRender(){
    const el=SG.el, c=SG.cur; if(!c) return;
    const o=c.opts.find(x=>x.code===c.code)||c.opts[0], l=o.line;
    el.style.setProperty('--lc',l.color);
    el.setAttribute('aria-label',G(`${sgStn(c.name)} 시설 안내도`,`${sgStn(c.name)} station map`,`${sgStn(c.name)} 车站设施图`,`${sgStn(c.name)} 構内案内図`));
    el.querySelector('.sg-badge').textContent=sgLine(l);
    el.querySelector('.sg-title b').textContent=sgStn(c.name);
    el.querySelector('.sg-title small').textContent=[sgSub(c.name),G('역 시설 안내도','Station map','车站设施图','構内案内図')].filter(Boolean).join(' · ');
    el.querySelector('.sg-x').setAttribute('aria-label',G('닫기','Close','关闭','閉じる'));
    el.querySelector('.sg-tabs').hidden=c.opts.length<2;
    el.querySelector('.sg-tabs').setAttribute('aria-label',G('노선 고르기','Choose a line','选择线路','路線を選ぶ'));
    el.querySelector('.sg-tabs').innerHTML=c.opts.map(x=>`<button type="button" data-sg-tab="${x.code}" aria-pressed="${x.code===c.code}" style="--lc:${x.line.color}">${html(sgLine(x.line))}</button>`).join('');
    /* 캐릭터 말 */
    el.querySelector('.sg-face img').src=CHAR[characters[character].face];
    const dir=c.seg?sgDir(c.seg):null, ex=c.exit&&c.exit.ref, tw=dir?sgToward(dir):'';
    const say=c.mode==='board'?(dir?G(`역 안이야! 개찰구를 지나 ${tw} 열차를 타자`,`We're in the station! Go through the gates and take the train ${tw}.`,`到站啦！过闸机后，乘坐${tw}的列车`,`駅に着いたよ！改札を通って${tw}の電車に乗ろう`):G('역 안이야! 개찰구를 지나 타는 곳으로 가자','We’re in the station! Go through the gates to the platform.','到站啦！过闸机去站台吧','駅に着いたよ！改札を通ってホームへ行こう'))
      : c.mode==='xfer'?G(`여기서 갈아타! ${sgLine(l)} ${tw}`,`Change trains here: ${sgLine(l)} ${tw}.`,`在这里换乘${sgLine(l)}，${tw}`,`ここで${sgLine(l)}に乗り換え、${tw}へ`)
      : c.mode==='exit'?(ex?G(`곧 내려! ${ex}번 출구로 나가면 돼`,`Your stop is coming up! Leave by Exit ${ex}.`,`快到站了！从${ex}号出口出站`,`もうすぐ降りるよ！${ex}番出口から出よう`):G('곧 내려! 출구 안내판을 따라 나가자','Your stop is coming up! Follow the exit signs.','快到站了！跟着出口指示牌走','もうすぐ降りるよ！出口の案内に沿って出よう'))
      : G('출구·엘리베이터·화장실 위치를 미리 봐 둬!','Check the exits, elevators and toilets before you go!','先看看出口、电梯和洗手间在哪儿吧！','出口・エレベーター・トイレの場所を先に見ておこう！');
    el.querySelector('.sg-say').textContent=say;
    /* 한눈에 보는 칩: 노선·방면 / 몇 정거장·내릴 역 / 출구 */
    const chips=[];
    if((c.mode==='board'||c.mode==='xfer')&&dir) chips.push(`<span class="sg-chip k-line">🚇 <b>${html(sgLine(l))}</b> ${html(tw)}</span>`);
    if((c.mode==='board'||c.mode==='xfer')&&c.seg&&c.seg.stations&&c.seg.stations.length>1){ const n=c.seg.stations.length-1, last=c.seg.stations[n];
      chips.push(`<span class="sg-chip">🔢 ${html(G(`${n}정거장 → ${sgStn(last)}`,`${n} stop${n>1?'s':''} → ${sgStn(last)}`,`${n}站 → ${sgStn(last)}`,`${n}駅 → ${sgStn(last)}`))}</span>`); }
    if(c.mode==='board'&&ex) chips.push(`<span class="sg-chip">🚪 ${html(G(`들어온 출구 ${ex}번`,`You came in at Exit ${ex}`,`由${ex}号口进站`,`${ex}番出口から入場`))}</span>`);
    if(c.mode==='exit') chips.push(`<span class="sg-chip k-exit">🚪 <b>${html(ex?G(`${ex}번 출구`,`Exit ${ex}`,`${ex}号出口`,`${ex}番出口`):G('출구 안내판 따라가기','Follow exit signs','跟随出口指示','出口の案内へ'))}</b>${c.to?' → '+html(c.to):''}</span>`);
    el.querySelector('.sg-chips').innerHTML=chips.join(''); el.querySelector('.sg-chips').hidden=!chips.length;
    /* 그림 */
    const m=SG_IMG[c.code], img=el.querySelector('.sg-img');
    img.alt=G(`${sgStn(c.name)} 이용(대피) 안내도`,`${sgStn(c.name)} facility and evacuation map`,`${sgStn(c.name)} 设施及避难图`,`${sgStn(c.name)} 構内・避難案内図`);
    const src=SG_DIR+m[0]; if(img.getAttribute('src')!==src){ img.hidden=true; img.setAttribute('src',src); } else sgFit();
    el.querySelector('.sg-zoom').setAttribute('aria-label',G('안내도 확대','Zoom the map','缩放','拡大・縮小'));
    const zl=[G('확대','Zoom in','放大','拡大'),G('축소','Zoom out','缩小','縮小'),G('화면에 맞추기','Fit','适应屏幕','全体を表示')];
    el.querySelectorAll('.sg-zoom button').forEach((b,i)=>{ b.setAttribute('aria-label',zl[i]); b.title=zl[i]; });
    /* 보는 법: 그림 속 범례 글씨가 작아서, 꼭 필요한 것만 화면 말로 */
    el.querySelector('.sg-how summary').textContent=G('안내도 보는 법','How to read this map','怎么看这张图','案内図の見方');
    const how=[[G('검은 네모 속 노란 숫자 = 출구 번호','Yellow number in a black box = exit number','黑底黄字数字 = 出口编号','黒い四角の黄色い数字 = 出口番号')],
      [G('세로로 긴 색 기둥 = 엘리베이터 (휠체어·유모차·큰 짐)','Tall coloured column = elevator (wheelchair, stroller, big luggage)','竖立的彩色柱 = 电梯（轮椅、婴儿车、大件行李）','縦長の色の柱 = エレベーター（車いす・ベビーカー・大きな荷物）')],
      [G('ⓘ 노란 칸 = 고객센터(역무실) · 길을 잃으면 여기로','ⓘ Yellow area = station office — ask here if you’re lost','ⓘ 黄色区域 = 站务室，迷路时可在此求助','ⓘ 黄色の場所 = 駅事務室・迷ったらここへ')],
      [G('빨간 점선 = 비상시 땅 위로 나가는 길','Red dashed line = emergency route to street level','红色虚线 = 紧急情况下通往地面的路线','赤い点線 = 非常時に地上へ出る道')],
      [G('B1 = 개찰구 층 · B2 = 타는 곳','B1 = ticket gate level · B2 = platforms','B1 = 闸机层 · B2 = 站台','B1 = 改札階 · B2 = ホーム')]];
    el.querySelector('.sg-how ul').innerHTML=how.map(h=>`<li>${html(h[0])}</li>`).join('');
    el.querySelector('.sg-tel').innerHTML=`📞 <span>${html(G('도움이 필요하면 휴메트로 콜센터','Need help? Humetro call center','需要帮助？釜山地铁客服','困ったら 釜山交通公社コールセンター'))}</span> <b>1544-5005</b>`;
    el.querySelector('.sg-src').textContent=G('그림: 부산교통공사 역 시설(대피)안내도','Map: Busan Transportation Corporation','图：釜山交通公社','図：釜山交通公社');
    el.querySelector('.sg-ok').textContent=c.mode==='view'?G('닫기','Close','关闭','閉じる'):G('확인, 안내 계속','Got it, keep guiding','知道了，继续导航','OK、案内を続ける');
  }
  /* 길 안내 중: 지금 구간에 맞는 역 고르기 */
  function sgNavPick(){
    if(!NV||!NV.segs) return null;
    const d=NV.along, segs=NV.segs;
    for(let i=0;i<segs.length;i++){ const s=segs[i]; if(d>s.a1+1&&i<segs.length-1) continue;
      const p=s.pt;
      if(s.kind==='subway'){ const prev=segs[i-1], nx=segs[i+1], near=d>=s.a1-250;
        if(near&&!(nx&&nx.kind==='subway')) return {name:p.stations[p.stations.length-1],mode:'exit',seg:p,prefer:p.line.id,exit:nx&&nx.pt.exit,to:nameOf(NV.nc.target.p)};
        return {name:p.stations[0],mode:prev&&prev.kind==='subway'?'xfer':'board',seg:p,prefer:p.line.id,exit:prev&&prev.pt.exit}; }
      if(p.toSt){ const nx=segs[i+1]; return {name:p.toSt,mode:'board',seg:nx&&nx.kind==='subway'?nx.pt:null,prefer:nx&&nx.pt.line?.id,exit:p.exit}; }
      if(p.fromSt){ const pv=segs[i-1]; return {name:p.fromSt,mode:'exit',seg:pv&&pv.pt,prefer:pv&&pv.pt.line?.id,exit:p.exit,to:nameOf(NV.nc.target.p)}; }
      return null;
    }
    return null;
  }
  function sgNavBtn(){
    const h=byId('nav-hud'); if(!h) return; const ctl=h.querySelector('.nv-ctl'); if(!ctl) return;
    let b=ctl.querySelector('[data-sgnav]');
    if(!b){ b=document.createElement('button'); b.type='button'; b.dataset.sgnav='1'; b.addEventListener('click',e=>{ e.stopPropagation(); const p=sgNavPick(); if(p) sgOpen({...p,mode:p.mode}); }); ctl.insertBefore(b,ctl.querySelector('[data-nv="exit"]')||null); }
    const p=NV?sgNavPick():null; b.hidden=!(p&&sgOf(p.name).length);
    b.textContent=G('🚇 역 안내도','🚇 Station map','🚇 车站图','🚇 駅の案内図');
  }
  /* 0.5초마다: 길 안내에서 역에 들어섰는지·내릴 역이 가까운지, 길 안내 밖에서는 역 근처인지 */
  function sgTick(){
    if(byId('map-view')?.hidden) return;
    if(NV&&NV.segs){
      const key=NV.key+':'+Math.round(NV.total); if(SG.navKey!==key){ SG.navKey=key; SG.shown=new Set(); }
      const d=NV.along;
      NV.segs.forEach((s,i)=>{ if(s.kind!=='subway') return; const p=s.pt, prev=NV.segs[i-1], nx=NV.segs[i+1];
        const kB='b'+i; if(!SG.shown.has(kB)&&d>=s.a0-40&&d<s.a1-250){ SG.shown.add(kB); sgOpen({name:p.stations[0],mode:prev&&prev.kind==='subway'?'xfer':'board',seg:p,prefer:p.line.id,exit:prev&&prev.pt.exit}); }
        if(!(nx&&nx.kind==='subway')){ const kA='a'+i; if(!SG.shown.has(kA)&&d>=s.a1-250&&d<s.a1+120){ SG.shown.add(kA); sgOpen({name:p.stations[p.stations.length-1],mode:'exit',seg:p,prefer:p.line.id,exit:nx&&nx.pt.exit,to:nameOf(NV.nc.target.p)}); } }
      });
      sgNavBtn(); sgChip(null); return;
    }
    SG.navKey=null; sgNavBtn();
    /* 길 안내 밖: 실제 내 위치가 안내도 있는 역 150m 안 */
    let best=null;
    if(liveMe()) STATIONS.forEach(s=>{ const dk=kmBetween(lastPoint,[s.la,s.lo]); if(dk<0.15&&(!best||dk<best.d)&&sgOf(s.n).length) best={n:s.n,d:dk}; });
    sgChip(best&&!SG.nearOff.has(best.n)?best.n:null);
  }
  function sgChip(name){
    if(!name){ if(SG.chip) SG.chip.hidden=true; SG.near=null; return; }
    if(!SG.chip){ const c=SG.chip=document.createElement('div'); c.className='sg-near'; c.setAttribute('role','status');
      c.innerHTML=`<button type="button" class="sg-near-go"></button><button type="button" class="sg-near-x">✕</button>`;
      c.querySelector('.sg-near-go').onclick=()=>{ if(SG.near) sgOpen({name:SG.near,mode:'view'}); };
      c.querySelector('.sg-near-x').onclick=()=>{ if(SG.near) SG.nearOff.add(SG.near); sgChip(null); };
      document.querySelector('.map-canvas-wrap').appendChild(c); }
    SG.near=name; SG.chip.hidden=false;
    SG.chip.querySelector('.sg-near-go').innerHTML=`🚇 <b>${html(sgStn(name))}</b> <span>${html(G('근처예요 · 역 안내도 보기','nearby · open station map','就在附近 · 查看车站图','の近く · 駅の案内図'))}</span>`;
    SG.chip.querySelector('.sg-near-x').setAttribute('aria-label',G('닫기','Close','关闭','閉じる'));
  }
  /* 추천 경로 카드: 지하철 구간이면 타는 역·갈아타는 역·내리는 역 안내도 버튼 */
  function sgRouteBtns(){
    const leg=byId('route-guide')?.querySelector('.rg-leg'); if(!leg||leg.querySelector('.sg-row')) return;
    let nc; try{ nc=navCur||buildNav(); }catch(e){ return; } if(!nc||!nc.parts) return;
    const list=[]; nc.parts.forEach((p,i)=>{ if(p.kind!=='subway') return; const pv=nc.parts[i-1], nx=nc.parts[i+1];
      list.push({name:p.stations[0],mode:pv&&pv.kind==='subway'?'xfer':'board',seg:p,prefer:p.line.id,exit:pv&&pv.exit});
      if(!(nx&&nx.kind==='subway')) list.push({name:p.stations[p.stations.length-1],mode:'exit',seg:p,prefer:p.line.id,exit:nx&&nx.exit,to:nc.target?nameOf(nc.target.p):''}); });
    const ok=list.filter(x=>sgOf(x.name).length); if(!ok.length) return;
    const row=document.createElement('div'); row.className='sg-row';
    row.innerHTML=`<span>${html(G('🚇 역 안내도','🚇 Station maps','🚇 车站图','🚇 駅の案内図'))}</span>`+ok.map((x,k)=>`<button type="button" data-sgk="${k}" style="--lc:${x.seg.line.color}">${html(sgStn(x.name))}</button>`).join('');
    row.addEventListener('click',e=>{ const b=e.target.closest('[data-sgk]'); if(!b) return; e.stopPropagation(); const x=ok[+b.dataset.sgk]; sgOpen({...x,mode:'view',seg:x.mode==='exit'?null:x.seg}); });
    leg.appendChild(row);
  }
  new MutationObserver(sgRouteBtns).observe(byId('route-guide'),{childList:true});
  document.addEventListener('routechange',()=>{ if(SG.el&&!SG.el.hidden) sgRender(); if(SG.near) sgChip(SG.near); sgNavBtn(); });
  setInterval(()=>{ try{ sgTick(); }catch(e){} },500);
  setTimeout(sgRouteBtns,0);
  /* ===== v30 환승 안내문 (역 안내도 대신) =====
     - 외국인·타지 여행자가 많이 드나드는 관문 역(부산역·사상·노포·공항)·관광지 역(해운대·남포·자갈치)과
       노선이 둘 이상 만나는 환승역마다 '환승 안내' 카드를 붙인다: 지도 위 🔁 표시, 추천 경로 카드의 버튼, 역 근처 알림.
     - 카드 내용은 모두 이 파일 안 자료로 만든다(새 사실을 지어 넣지 않음):
       지하철 노선·방면 = SUBWAY_LINES·SG_TERM, 근처 버스 정류장·번호 = BUS_STOPS·BUS_AT·BUS_LINES·BUS_ARS(BUS_DATE 기준),
       환승 요금 = v27 교통비 칸의 부산교통공사 '환승 운임'(내린 뒤 30분 안 · 2회까지 · 가장 비싼 운임만), 콜센터 1544-5005.
     - 역 역할 한 줄(KTX·터미널·공항·해수욕장·시장)은 역 이름·버스 정류장 이름으로 확인되는 것만 적었다. 노포 = 부산종합버스터미널은 정류장 자료에 없어 일반 사실로 적음 [확인 필요]. */
  const XG_ROLE={
    '부산역':[['🚄','KTX·기차역','KTX & train station','KTX·火车站','KTX・鉄道駅']],
    '사상':[['🚌','서부시외버스터미널','Seobu Intercity Bus Terminal','西部市外巴士客运站','西部市外バスターミナル'],['✈️','경전철로 김해공항','Light rail to Gimhae Airport','乘轻轨去金海机场','軽電鉄で金海空港へ']],
    '노포':[['🚌','부산종합버스터미널','Busan Central Bus Terminal','釜山综合巴士客运站','釜山総合バスターミナル']],
    '공항':[['✈️','김해국제공항','Gimhae International Airport','金海国际机场','金海国際空港']],
    '해운대':[['🏖️','해운대해수욕장','Haeundae Beach','海云台海水浴场','海雲台海水浴場']],
    '남포':[['🛍️','남포동','Nampo-dong','南浦洞','南浦洞']],
    '자갈치':[['🐟','자갈치시장','Jagalchi Market','札嘎其市场','チャガルチ市場']]
  };
  const XG_NEAR=0.25;   /* 역에서 이 거리(km, 직선) 안의 버스 정류장 */
  const xgHubs=STATIONS.filter(s=>s.on.length>1||XG_ROLE[s.n]);
  const xgHub=n=>xgHubs.find(s=>s.n===n);
  const xgWalk=km=>Math.max(1,Math.round(km*1000*1.3/67));   /* 앱 다른 곳과 같게: 직선 × 1.3, 분속 67m */
  const XG_CACHE={};
  function xgStops(h){
    if(XG_CACHE[h.n]) return XG_CACHE[h.n];
    const seen=new Set(), out=[];
    [BUS_STOPS,BUS_STOPS_X].forEach(T=>Object.entries(T||{}).forEach(([id,s])=>{ if(seen.has(id)) return; seen.add(id);
      const km=kmBetween([h.la,h.lo],[s[1],s[2]]); if(km>XG_NEAR) return;
      const at=BUS_AT[id]; if(!at||!at.length) return;
      const ls=[...new Map(at.map(([l])=>[BUS_LINES[l][0],BUS_LINES[l]])).values()]
        .sort((a,b)=>(a[1]==='심야')-(b[1]==='심야')||a[0].localeCompare(b[0],'ko',{numeric:true}));
      /* 같은 이름 정류장(길 양쪽·방향별)은 한 줄로 합치고 정류장 번호만 나란히 */
      const g=out.find(x=>x.name===s[0]);
      if(g){ g.km=Math.min(g.km,km); if(BUS_ARS[id]&&!g.ars.includes(BUS_ARS[id])) g.ars.push(BUS_ARS[id]); ls.forEach(x=>{ if(!g.ls.some(y=>y[0]===x[0])) g.ls.push(x); }); }
      else out.push({id,name:s[0],km,ars:BUS_ARS[id]?[BUS_ARS[id]]:[],ls}); }));
    out.forEach(x=>x.ls.sort((a,b)=>(a[1]==='심야')-(b[1]==='심야')||a[0].localeCompare(b[0],'ko',{numeric:true})));
    out.sort((a,b)=>a.km-b.km);
    return XG_CACHE[h.n]=out.slice(0,4);
  }
  const xgBusType=t=>t?G(t,BUS_TYPE_EN[t]||t):'';
  const XG={el:null,cur:null,chip:null,near:null,nearOff:new Set(),layer:null,lang:null};
  function xgBuild(){
    if(XG.el) return XG.el;
    const el=XG.el=document.createElement('div'); el.className='xg'; el.hidden=true; el.setAttribute('role','dialog'); el.setAttribute('aria-modal','false');
    el.innerHTML=`<div class="xg-card"><div class="xg-head"><span class="xg-badge">🔁</span><div class="xg-title"><b></b><small></small></div><button type="button" class="sg-x xg-x" data-xg="close">✕</button></div><div class="xg-body"></div></div>`;
    document.body.appendChild(el);
    el.addEventListener('click',e=>{ if(e.target===el||e.target.closest('[data-xg="close"]')) xgClose(); });
    el.addEventListener('keydown',e=>{ if(e.key==='Escape') xgClose(); });
    return el;
  }
  function xgOpen(name){ const h=xgHub(name); if(!h) return false; XG.cur=name; const el=xgBuild(); el.hidden=false; xgRender(); setTimeout(()=>el.querySelector('.xg-x')?.focus({preventScroll:true}),50); return true; }
  function xgClose(){ if(!XG.el||XG.el.hidden) return; XG.el.hidden=true; XG.el.querySelectorAll('video').forEach(v=>v.pause()); }
  function xgRender(){
    const el=XG.el, h=xgHub(XG.cur); if(!el||!h) return;
    const lines=h.on.map(([l])=>l);
    el.style.setProperty('--lc',lines[0].color);
    el.setAttribute('aria-label',G(`${sgStn(h.n)} 환승 안내`,`${sgStn(h.n)} transfer guide`,`${sgStn(h.n)} 换乘指南`,`${sgStn(h.n)} 乗り換え案内`));
    el.querySelector('.xg-title b').textContent=sgStn(h.n);
    el.querySelector('.xg-title small').textContent=[sgSub(h.n),G('환승 안내','Transfer guide','换乘指南','乗り換え案内')].filter(Boolean).join(' · ');
    el.querySelector('.xg-x').setAttribute('aria-label',G('닫기','Close','关闭','閉じる'));
    const role=(XG_ROLE[h.n]||[]).map(r=>`<span class="xg-role">${r[0]} ${html(G(r[1],r[2],r[3],r[4]))}</span>`).join('');
    const say=lines.length>1?G(`${sgStn(h.n)}에서 갈아타는 법, 내가 정리했어!`,`Here's how to change at ${sgStn(h.n)}!`,`我来告诉你在${sgStn(h.n)}怎么换乘！`,`${sgStn(h.n)}での乗り換え、まとめたよ！`)
      :G(`${sgStn(h.n)}에서 지하철 ↔ 버스 갈아타는 법이야!`,`Switching between subway and bus at ${sgStn(h.n)}`,`在${sgStn(h.n)}地铁 ↔ 公交换乘方法`,`${sgStn(h.n)}で地下鉄 ↔ バスの乗り換え`);
    /* 지하철: 노선마다 두 방면 */
    /* 앱 노선표는 부산 안 구간만 들고 있어(동해선 ~오시리아, 경전철 ~대사) 실제 종점(열차 '○○ 방면' 표시)은 따로: 동해선 부전↔태화강, 부산김해경전철 사상↔가야대 */
    const XG_TERM={'D':['부전','태화강'],'B':['사상','가야대']}; Object.assign(SG_EN,{'태화강':'Taehwagang','가야대':'Gaya Univ.'});
    const term=l=>SG_TERM[l.id]||XG_TERM[l.id]||[l.st[0][0],l.st[l.st.length-1][0]];
    const sub=lines.map(l=>`<li style="--lc:${l.color}"><b class="xg-line">${html(sgLine(l))}</b> <span>${term(l).map(t=>html(sgToward(t))).join(' <i>·</i> ')}</span></li>`).join('');
    let xfer='';
    if(lines.length>1){ const humetro=lines.every(l=>/^[1-4]$/.test(l.id));
      xfer=`<p class="xg-note">🔁 ${html(humetro?G(`${lines.map(sgLine).join(' ↔ ')}: 개찰구 밖으로 나가지 않고 표지판을 따라 갈아타요. 요금을 더 내지 않아요.`,`${lines.map(sgLine).join(' ↔ ')}: change inside the gates by following the signs. No extra fare.`,`${lines.map(sgLine).join(' ↔ ')}：不出闸机，跟着指示牌换乘，不另收费。`,`${lines.map(sgLine).join(' ↔ ')}：改札を出ずに案内表示に沿って乗り換え。追加料金なし。`)
        :G(`${lines.map(sgLine).join(' ↔ ')}: 운영하는 곳이 달라요. 표지판을 따라 갈아타는 곳으로 가요.`,`${lines.map(sgLine).join(' ↔ ')}: different operators. Follow the transfer signs.`,`${lines.map(sgLine).join(' ↔ ')}：运营公司不同，请跟着换乘指示走。`,`${lines.map(sgLine).join(' ↔ ')}：運営会社が違います。乗り換え表示に従いてください。`))}</p>`; }
    /* 버스 */
    const stops=xgStops(h);
    const bus=stops.length?`<ul class="xg-stops">${stops.map(s=>{ const ns=s.ls.slice(0,10).map(x=>`<span class="xg-bus${x[1]?' t':''}">${html(x[0])}${x[1]?`<small>${html(xgBusType(x[1]))}</small>`:''}</span>`).join('')+(s.ls.length>10?`<span class="xg-more">${html(G(`외 ${s.ls.length-10}개`,`+${s.ls.length-10}`))}</span>`:'');
        return `<li><div class="xg-stop">🚏 <b>${html(stopNm([s.name]))}</b>${state.lang!=="ko"&&stopNm([s.name])!==s.name?` <span lang="ko">${html(s.name)}</span>`:""}${s.ars.length?` <span class="xg-ars">${html(G('정류장 번호','Stop no.','站牌号','停留所番号'))} ${html(s.ars.join(' · '))}</span>`:''} <span class="xg-walk">🚶 ${html(G(`${xgWalk(s.km)}분`,`${xgWalk(s.km)} min`,`${xgWalk(s.km)}分钟`,`${xgWalk(s.km)}分`))}</span></div><div class="xg-buses">${ns}</div></li>`; }).join('')}</ul>
      <p class="xg-tip">${html(G('같은 이름 정류장이 길 양쪽에 있어요. 버스 앞 번호판과 정류장 노선도에서 가는 방향을 꼭 확인해요.','Stops with the same name are on both sides of the road — check the direction on the bus sign and the stop\'s route map.','同名车站在马路两侧都有，请看车头和站牌上的方向。','同じ名前の停留所が道の両側にあります。バスの表示と停留所の路線図で方向を確認しよう。'))}</p>`
      :`<p class="xg-tip">${html(G(`역 ${XG_NEAR*1000}m 안 버스 정류장 자료가 없어요. 카카오맵에서 확인해요.`,`No bus stop data within ${XG_NEAR*1000} m. Check Kakao Map.`,`车站${XG_NEAR*1000}米内没有公交站资料，请查看Kakao地图。`,`駅から${XG_NEAR*1000}m以内のバス停データがありません。カカオマップで確認してください。`))}</p>`;
    const kq=encodeURIComponent('부산 '+(/역$/.test(h.n)?h.n:h.n+'역'));
    el.querySelector('.xg-body').innerHTML=`
      ${role?`<div class="xg-roles">${role}</div>`:''}
      <div class="sg-buddy"><span class="sg-face"><img alt="" src="${CHAR[characters[character].face]}"></span><p class="sg-say">${html(say)}</p></div>
      <section><h4>🚇 ${html(G('지하철','Subway','地铁','地下鉄'))}</h4><ul class="xg-lines">${sub}</ul>${xfer}</section>
      <section><h4>🚌 ${html(G(`가까운 버스 정류장 (역 ${XG_NEAR*1000}m 안)`,`Nearby bus stops (within ${XG_NEAR*1000} m)`,`附近公交站（${XG_NEAR*1000}米内）`,`近くのバス停（${XG_NEAR*1000}m以内）`))}</h4>${bus}</section>
      ${window.TG_GIF?`<details class="xg-vid"><summary><span class="xg-vid-on">🎬 ${html(G('타고·내리고·갈아타기 영상 보기','Watch: riding, getting off, transferring','观看：上车·下车·换乘','動画：乗る・降りる・乗り換え'))}</span><span class="xg-vid-off">✕ ${html(G('영상 닫기','Close video','关闭视频','動画を閉じる'))}</span></summary><video muted loop playsinline preload="none" disablepictureinpicture></video></details>`:''}
      <div class="sg-foot"><a class="sg-tel" href="tel:15445005">📞 <span>${html(G('도움이 필요하면 휴메트로 콜센터','Need help? Humetro call center','需要帮助？釜山地铁客服','困ったら 釜山交通公社コールセンター'))}</span> <b>1544-5005</b></a>
        <a class="sg-tel xg-kakao" href="https://map.kakao.com/?q=${kq}" target="_blank" rel="noopener">🗺 ${html(G('카카오맵에서 보기','Open in Kakao Map','在Kakao地图查看','カカオマップで見る'))}</a>
        <span class="sg-src">${html(G(`버스 정류장·노선: ${BUS_DATE} 기준 · 요금: 부산교통공사 환승 운임`,`Bus data as of ${BUS_DATE} · Fare: Busan Transportation Corp.`,`公交资料：${BUS_DATE} · 票价：釜山交通公社`,`バス情報：${BUS_DATE}時点 · 運賃：釜山交通公社`))}</span>
        <button type="button" class="map-btn primary sg-ok" data-xg="close">${html(G('확인','Got it','知道了','OK'))}</button></div>`;
    const vd=el.querySelector('.xg-vid');
    /* v53: 영상은 필요할 때만 — '🎬 영상 보기' 버튼을 누르면 펼쳐서 재생, '✕ 영상 닫기'로 접으면 멈춘다 */
    if(vd) vd.addEventListener('toggle',()=>{ const v=vd.querySelector('video'); v.setAttribute('aria-label',tgAlt()); if(vd.open){ if(!v.getAttribute('src')&&window.v25Video) v25Video(v); v.play&&v.play().catch(()=>{}); } else v.pause(); });
  }
  /* 지도 위 🔁 표시 (확대 12 이상에서, 확대 14 이상이면 역 이름도) */
  /* 점이 어느 구 경계(BUSAN_GU) 안에 있는지: 광선 교차법 */
  const XG_GU={};
  function xgInRing(r,la,lo){ let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++){ const a=r[i],b=r[j]; if(((a[1]>lo)!==(b[1]>lo))&&(la<(b[0]-a[0])*(lo-a[1])/(b[1]-a[1])+a[0])) c=!c; } return c; }
  function xgGuOf(h){
    if(h.n in XG_GU) return XG_GU[h.n];
    const g=(typeof BUSAN_GU!=='undefined'?BUSAN_GU:[]).find(g=>guRings(g).filter(r=>xgInRing(r,h.la,h.lo)).length%2===1);
    return XG_GU[h.n]=g?g.n:null;
  }
  function xgPins(){
    if(!map||!Leaf?.layerGroup) return;
    /* v53: 여행하는 구(currentTrip) 안에 있는 환승역만 지도에 표시 — 다른 구 역은 숨김 */
    const sdX=window.busanMapDay?window.busanMapDay():-1;   /* 일차 탭에서 고른 날의 구만 */
    const tripGus=[...new Set((currentTrip||[]).filter((d,i)=>sdX<0||i===sdX).map(d=>d.gu))], guKey=tripGus.join(',');
    if(!XG.layer||XG.lang!==state.lang||XG.guKey!==guKey){ if(XG.layer) XG.layer.remove(); XG.lang=state.lang; XG.guKey=guKey; XG.layer=Leaf.layerGroup();
      xgHubs.filter(h=>!tripGus.length||tripGus.includes(xgGuOf(h))).forEach(h=>{ const gate=!!XG_ROLE[h.n];
        const t=G(`${sgStn(h.n)} 환승 안내`,`${sgStn(h.n)} transfer guide`,`${sgStn(h.n)} 换乘指南`,`${sgStn(h.n)} 乗り換え案内`);
        Leaf.marker([h.la,h.lo],{icon:Leaf.divIcon({className:'xg-pin'+(gate?' gate':''),html:`<span class="xg-pin-b" style="--lc:${h.on[0][0].color}">🔁</span><span class="xg-pin-t">${html(sgStn(h.n))}</span>`,iconSize:[26,26],iconAnchor:[13,13]}),title:t,alt:t,keyboard:true,zIndexOffset:900})
          .on('click',()=>xgOpen(h.n)).addTo(XG.layer); }); }
    const z=map.getZoom(), on=z>=12;
    if(on&&!map.hasLayer(XG.layer)) XG.layer.addTo(map); else if(!on&&map.hasLayer(XG.layer)) XG.layer.remove();
    byId('busan-map')?.classList.toggle('xg-names',z>=14);
  }
  window.busanXgPins=()=>xgPins();
  function xgMapHook(){ if(!map||XG.hooked) return; XG.hooked=true; map.on('zoomend',xgPins); xgPins(); }
  /* 추천 경로 카드: 이 구간이 지나는 환승 안내 역 */
  function xgRouteBtns(){
    const leg=byId('route-guide')?.querySelector('.rg-leg'); if(!leg||leg.querySelector('.xg-row')) return;
    let nc; try{ nc=navCur||buildNav(); }catch(e){ return; } if(!nc||!nc.parts) return;
    const names=[]; const add=n=>{ if(n&&xgHub(n)&&!names.includes(n)) names.push(n); };
    const nearHub=id=>{ const s=(BUS_STOPS[id]||BUS_STOPS_X[id]); if(!s) return; xgHubs.forEach(h=>{ if(kmBetween([h.la,h.lo],[s[1],s[2]])<=XG_NEAR) add(h.n); }); };
    nc.parts.forEach(p=>{ if(p.kind==='subway'){ add(p.stations[0]); add(p.stations[p.stations.length-1]); }
      add(p.toSt); add(p.fromSt); if(p.kind==='bus'&&p.bp){ nearHub(p.bp.on?.id); nearHub(p.bp.off?.id); } });
    if(!names.length) return;
    const row=document.createElement('div'); row.className='sg-row xg-row';
    row.innerHTML=`<span>${html(G('🔁 환승 안내','🔁 Transfer guide','🔁 换乘指南','🔁 乗り換え案内'))}</span>`+names.map((n,k)=>`<button type="button" data-xgk="${k}" style="--lc:${xgHub(n).on[0][0].color}">${html(sgStn(n))}</button>`).join('');
    row.addEventListener('click',e=>{ const b=e.target.closest('[data-xgk]'); if(!b) return; e.stopPropagation(); xgOpen(names[+b.dataset.xgk]); });
    leg.appendChild(row);
  }
  /* 실제 내 위치가 환승 안내 역 근처(150m)면 위쪽 알림 */
  function xgTick(){
    if(byId('map-view')?.hidden) return;
    xgMapHook();
    let best=null;
    if(liveMe()&&!(NV&&NV.segs)) xgHubs.forEach(h=>{ const d=kmBetween(lastPoint,[h.la,h.lo]); if(d<0.15&&(!best||d<best.d)) best={n:h.n,d}; });
    const name=best&&!XG.nearOff.has(best.n)?best.n:null;
    if(!name){ if(XG.chip) XG.chip.hidden=true; XG.near=null; return; }
    if(!XG.chip){ const c=XG.chip=document.createElement('div'); c.className='sg-near xg-near'; c.setAttribute('role','status');
      c.innerHTML=`<button type="button" class="sg-near-go"></button><button type="button" class="sg-near-x">✕</button>`;
      c.querySelector('.sg-near-go').onclick=()=>{ if(XG.near) xgOpen(XG.near); };
      c.querySelector('.sg-near-x').onclick=()=>{ if(XG.near) XG.nearOff.add(XG.near); XG.chip.hidden=true; };
      document.querySelector('.map-canvas-wrap').appendChild(c); }
    XG.near=name; XG.chip.hidden=false;
    XG.chip.querySelector('.sg-near-go').innerHTML=`🔁 <b>${html(sgStn(name))}</b> <span>${html(G('근처예요 · 환승 안내 보기','nearby · transfer guide','就在附近 · 换乘指南','の近く · 乗り換え案内'))}</span>`;
    XG.chip.querySelector('.sg-near-x').setAttribute('aria-label',G('닫기','Close','关闭','閉じる'));
  }
  new MutationObserver(xgRouteBtns).observe(byId('route-guide'),{childList:true});
  document.addEventListener('routechange',()=>{ if(XG.el&&!XG.el.hidden) xgRender(); xgPins(); setTimeout(xgPins,0); });
  new MutationObserver(()=>{ if(XG.el&&!XG.el.hidden) xgRender(); xgPins(); }).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  setInterval(()=>{ try{ xgTick(); }catch(e){} },700);
  setTimeout(xgRouteBtns,0);
  window.busanXfer={open:xgOpen,close:xgClose,hubs:()=>xgHubs.map(h=>h.n),leg:()=>{ let nc; try{ nc=navCur||buildNav(); }catch(e){ return "buildNav 오류 "+e.message; } return nc&&nc.parts?nc.parts.map(p=>p.kind+(p.stations?"["+p.stations[0]+"→"+p.stations[p.stations.length-1]+"]":"")+(p.toSt?"→역 "+p.toSt:"")+(p.fromSt?"역 "+p.fromSt+"→":"")).join(" / "):"부분 없음"; }};   /* 테스트·다른 화면에서 열 때 */
  /* ===== v19 지하철 노선 색 확실히 구분 =====
     - 부산교통공사 공식 노선 색으로 맞춘다: 1호선 주황 #F06A00 · 2호선 연두 #81BF48 · 3호선 황토 #BB8C00 · 4호선 파랑 #217DCB
       (전에는 2호선 초록이 버스 초록과, 3호선 금색이 숨은 길 노란색과 헷갈렸다). 역 안 표지판 색과 같아서 현장에서도 바로 맞춰 볼 수 있다.
     - 지하철 구간은 '지금 구간'이 아니어도 흐리게 하지 않고 같은 굵기로 진하게.
     - 선 위에 노선 번호 동그라미(①②③④처럼)를 1.2km마다(짧으면 가운데 하나) 붙인다.
     - 범례에 '지하철' 한 줄 대신 지도에 그려진 노선마다 색 견본. */
  const SW_OFFICIAL={'1':'#F06A00','2':'#81BF48','3':'#BB8C00','4':'#217DCB'};
  SUBWAY_LINES.forEach(l=>{ if(SW_OFFICIAL[l.id]) l.color=SW_OFFICIAL[l.id]; });
  const swLabel=l=>G(l.ko,l.en,`${l.id}号线`,`${l.id}号線`);
  const swShort=l=>/^\d$/.test(l.id)?l.id:G(l.ko.replace('부산김해경전철','경전철'),l.en,l.en,l.en);
  function swBadges(pt){
    const P=pt.pts; if(!P||P.length<2) return [];
    const cum=[0]; for(let i=1;i<P.length;i++) cum.push(cum[i-1]+kmBetween(P[i-1],P[i])*1000);
    const tot=cum[cum.length-1]; if(tot<150) return [];
    const n=Math.max(1,Math.floor(tot/1200)), out=[];
    for(let k=0;k<n;k++){ const d=tot*(k+.5)/n; let i=1; while(i<cum.length-1&&cum[i]<d) i++;
      const u=Math.min(1,Math.max(0,(d-cum[i-1])/((cum[i]-cum[i-1])||1))), a=P[i-1], b=P[i];
      const ll=[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u];
      out.push(Leaf.marker(ll,{icon:Leaf.divIcon({className:'sw-badge-ic',html:`<span class="sw-badge${/^\d$/.test(pt.line.id)?'':' wide'}" style="--lc:${pt.line.color}" title="${html(swLabel(pt.line))}">${html(swShort(pt.line))}</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1200,swLine:pt.line.id}));
    }
    return out;
  }
  const _partLines=partLines;
  partLines=function(pt,dc,dd,op=1,cur=false){
    if(pt&&pt.kind==='subway'&&pt.line){ const out=_partLines(pt,dc,dd,Math.max(op,.95),cur);   /* v53: 지금 구간만 빛 번짐·굵게 */ return out.concat(swBadges(pt)); }
    return _partLines(pt,dc,dd,op,cur);
  };
  /* 범례: 지도에 그려진 노선만 색 견본으로 */
  function swLegend(){
    const lg=byId('map-legend'); if(!lg||lg.hidden||!routeLayer) return;
    const ids=new Set(); routeLayer.eachLayer(l=>{ if(l.options&&l.options.swLine) ids.add(l.options.swLine); });
    let row=lg.querySelector('.sw-lg');
    if(!ids.size){ row?.remove(); return; }
    const h=SUBWAY_LINES.filter(l=>ids.has(l.id)).map(l=>`<span class="sw-lg-i"><i style="--lc:${l.color}">${html(swShort(l))}</i>${html(swLabel(l))}</span>`).join('');
    if(!row){ row=document.createElement('div'); row.className='lg-row sw-lg'; lg.appendChild(row); }
    if(row.dataset.h!==h){ row.dataset.h=h; row.innerHTML=h; }
  }
  new MutationObserver(()=>setTimeout(swLegend,0)).observe(byId('map-legend'),{childList:true,attributes:true,attributeFilter:['hidden']});
  document.addEventListener('routechange',()=>setTimeout(swLegend,0));
  /* ===== v23 타고·내리고·갈아타기 움직이는 그림 =====
     v20 '간단 안내도'(역마다 다시 그린 SVG)를 빼고, 지하철 · 버스 앞문 · 버스 뒷문에서 타고 내리고 갈아타는 법을 보여 주는
     움직이는 그림(transfer-guide.gif, 960×540)으로 바꿨다. 그림은 이 파일 안 TG_GIF 하나를 두 곳이 같이 쓴다.
       - 역 안내도 창: 첫 탭 '🎬 타고·내리고·갈아타기', 둘째 탭 '🗺 원본 안내도'(부산교통공사 그림, 확대·이동 그대로)
       - 경로 STEP 4: 구 고르기 카드 아래 '타고 · 내리고 · 갈아타기 미리 보기' */
  let sgViewMode='g';
  const tgAlt=()=>G('지하철 · 버스 앞문 · 버스 뒷문에서 표지판, 문, 안전선, 카드 단말기를 보며 타고 내리고 갈아타는 법을 차례로 보여 주는 움직이는 그림','Animated guide to riding, getting off and transferring on the subway and at the bus front and rear doors: signs, doors, safety lines and card readers, step by step','动画指南：在地铁、公交前门和后门如何上车、下车和换乘（标志、车门、安全线、刷卡机）','地下鉄・バス前扉・後扉での乗車・降車・乗り換えを、案内表示・ドア・安全線・カード端末とともに順に見せるアニメ');
  const _sgRender20=sgRender;
  sgRender=function(){
    _sgRender20();
    const el=SG.el, c=SG.cur; if(!el||!c) return;
    const view=el.querySelector('.sg-view');
    let tabs=el.querySelector('.sg-vtabs'), tg=el.querySelector('.sg-tg');
    if(!tabs){ tabs=document.createElement('div'); tabs.className='sg-vtabs'; tabs.setAttribute('role','group'); view.parentNode.insertBefore(tabs,view);
      tabs.addEventListener('click',e=>{ const b=e.target.closest('[data-sgv]'); if(!b) return; e.stopPropagation(); sgViewMode=b.dataset.sgv; sgRender(); }); }
    if(!tg){ tg=document.createElement('div'); tg.className='sg-tg'; tg.innerHTML='<video muted loop playsinline preload="none" disablepictureinpicture></video>'; view.appendChild(tg); }
    const has=!!window.TG_GIF;
    tabs.hidden=!has;
    tabs.setAttribute('aria-label',G('보기 고르기','Choose a view','选择视图','表示を選ぶ'));
    tabs.innerHTML=`<button type="button" data-sgv="g" aria-pressed="${sgViewMode==='g'}">🎬 ${html(G('타고·내리고·갈아타기','Ride · get off · transfer','上车·下车·换乘','乗る・降りる・乗り換え'))}</button><button type="button" data-sgv="o" aria-pressed="${sgViewMode==='o'}">🗺 ${html(G('원본 안내도','Official map','官方原图','公式の図'))}</button>`;
    const showG=has&&sgViewMode==='g';
    view.classList.toggle('tg',showG);
    tg.hidden=!showG;
    const im=tg.querySelector('video'); if(im){ if(showG&&!im.getAttribute('src')) v25Video(im); im.setAttribute('role','img'); im.setAttribute('aria-label',tgAlt()); if(showG) im.play().catch(()=>{}); else im.pause(); }
    const how=el.querySelector('.sg-how'); if(how) how.hidden=showG;
    const src=el.querySelector('.sg-src'); if(src) src.style.display=showG?'none':''; /* 출처(부산교통공사)는 원본 안내도 탭에서만 */
    if(!showG) sgFit();
  };
  /* STEP 4 카드 그림 (언어가 바뀌면 설명 글도 바꾼다) */
  (function(){ const im=byId('tg-img'); if(!im) return; if(window.TG_GIF){ const card=byId('tg-card'); card.addEventListener('toggle',()=>{ const v=byId('tg-img'); if(!v||v.tagName!=='VIDEO') return; if(card.open){ if(!v.getAttribute('src')) v25Video(v); v.play().catch(()=>{}); } else v.pause(); }); } else byId('tg-card')?.setAttribute('hidden','');
    const alt=()=>{ im.setAttribute('role','img'); im.setAttribute('aria-label',tgAlt()); }; alt(); new MutationObserver(alt).observe(document.documentElement,{attributes:true,attributeFilter:['lang']}); })();

  copy();updateItinerary();filter();if(location.hash==='#map')switchTab('map');else if(location.hash==='#hot')switchTab('hot');
})();
