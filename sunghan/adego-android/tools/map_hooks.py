"""지도 · 실시간 안내에서 바꾸는 곳(add_game.py가 쓴다). (원래 글, 바꿀 글) — 원래 글은 앱에 꼭 한 번 있어야 한다.
1) 줄이면 정보를 지우고, 정류장 · 역은 눌렀을 때만 이름을 띄운다  2) 위치 바로잡기 · 위치 안내문 없음
3) 출발지를 묻지 않는다: GPS → 안 되면 앞 장소 → 부산역에서 저절로 길을 만든다"""

MAP_HOOKS = [
    # ── 1) 정류장 · 역: 점만 찍고, 누르면 이름표
    ("""Leaf.circleMarker(c,{radius:end?5.5:3,color:pt.line.color,weight:end?3:2,fillColor:'#fff',fillOpacity:1,interactive:true}).bindTooltip(html(stName(pt.stations[i],pt.line)),{direction:'top',permanent:end,className:'rg-st-tip'}).addTo(routeLayer);});""",
     """Leaf.circleMarker(c,{radius:end?7:3.5,color:pt.line.color,weight:end?4:2,fillColor:'#fff',fillOpacity:1,interactive:false}).addTo(routeLayer);});
          /* 손가락으로 누르기 쉽게 보이지 않는 넓은 원. 타고 내리는 역이 맨 위 */
          pt.pts.map((c,i)=>i).sort((a,b)=>(a===0||a===pt.pts.length-1)-(b===0||b===pt.pts.length-1)).forEach(i=>{ const end=i===0||i===pt.pts.length-1;
            Leaf.circleMarker(pt.pts[i],{radius:end?20:12,stroke:false,fillColor:'#000',fillOpacity:0,interactive:true,className:'rg-st-hit'}).bindPopup(()=>stPopup(pt,i,nav.parts),{className:'st-pop',autoPanPaddingTopLeft:[16,150],autoPanPaddingBottomRight:[70,20]}).addTo(routeLayer); });"""),
    ("""  function drawRoute(){
""", """  /* 역을 눌렀을 때만 뜨는 정보: 역 이름 · 호선 · 방면 · 타고 내리는 곳 · 출구 · (환승 안내가 있는 역이면) 버튼 */
  function stPopup(pt,i,parts){
    const n=pt.stations[i], last=pt.stations.length-1, l=pt.line, d=sgDir(pt), k=parts.indexOf(pt), pv=parts[k-1], nx=parts[k+1], ex=i===0?pv&&pv.exit:i===last?nx&&nx.exit:null;
    const act=i===0&&pv&&pv.kind==='subway'?G(`여기서 ${sgLine(l)}으로 갈아타요`,`Change to ${sgLine(l)} here`,`在此换乘${sgLine(l)}`,`ここで${sgLine(l)}に乗り換え`):i===0?G('여기서 타요','Board here','在此上车','ここで乗る'):i===last?G('여기서 내려요','Get off here','在此下车','ここで降りる'):G(`내릴 역까지 ${last-i}정거장`,`${last-i} stop${last-i>1?'s':''} before yours`,`距下车站还有${last-i}站`,`降りる駅まであと${last-i}駅`);
    const el=document.createElement('div'); el.className='bp-pop';
    el.innerHTML=`<b>${html(sgStn(n,l))}</b>${state.lang!=='ko'?`<small lang="ko">${html(sgSub(n)||'')}</small>`:''}<p><i class="st-ln" style="--lc:${l.color}">${html(sgLine(l))}</i>${d?' '+html(sgToward(d,l)):''}</p><p>${html(act)}${ex&&ex.ref!=null?' · '+html(exitNo(ex)):''}</p>${xgHub(n)?`<button type="button" class="st-xf">${html(G('환승 안내 보기','Transfer guide','查看换乘指南','乗り換え案内を見る'))}</button>`:''}`;
    el.querySelector('.st-xf')?.addEventListener('click',()=>{ map.closePopup(); xgOpen(n); });
    return el;
  }
  function drawRoute(){
"""),
    ("interactive:false,keyboard:false,zIndexOffset:1360}).addTo(routeLayer);\n      });", "keyboard:false,zIndexOffset:1360}).bindPopup(`<div class=\"bp-pop\"><b>🚏 ${html(stp.name)}</b></div>`,{className:'st-pop'}).addTo(routeLayer);\n      });"),
    ("      if(tip) Leaf.polyline(P.pts,", "      if(false) Leaf.polyline(P.pts,"),   # 길 선을 누르면 뜨던 큰 버스 안내(역 누르기를 가린다)
    ("if(!NV) partTags(nav.parts,dd);", ""),
    ("if(nav.mode&&P.total&&!NV){", "if(false){"),
    # 줄였을 때(14단계 미만): 역 · 정류장 · 노선 번호 · 화살표를 감춘다(z-far, game.css)
    ("const z=map.getZoom(), on=z>=12;", "const z=map.getZoom(), on=z>=14; byId('busan-map')?.classList.toggle('z-far',z<14); byId('busan-map')?.classList.toggle('z-near',z>=16);"),
    ("toggle('xg-names',z>=14)", "toggle('xg-names',false)"),

    # 지도를 열면 내 위치(출발) → 다음 갈 곳이 목록 시트에 안 가려지고 한눈에. 하루 전체는 멀면 너무 작아져서 지금 구간만 맞춘다
    ("if(!legZoom&&target) pts=pts.concat(", "if(!legZoom&&target&&!origin) pts=pts.concat("),
    ("if(pts.length>1) map.fitBounds(Leaf.latLngBounds(pts),{padding:[80,80],maxZoom:zMax,animate:!reducedMotion()});",
     """if(map._animatingZoom) map._onZoomTransitionEnd();   /* 돌던 확대 애니메이션이 늦게 끝나며 이 화면을 덮어쓰지 않게 */
    const mr=byId('busan-map').getBoundingClientRect(), sb=byId('map-sidebar').getBoundingClientRect(), over=sb.width>=mr.width*.9&&sb.top>mr.top+120?Math.max(0,mr.bottom-sb.top):0;
    if(pts.length>1){ map.fitBounds(Leaf.latLngBounds(pts),{paddingTopLeft:[46,over?130:80],paddingBottomRight:[46,over?over+56:80],maxZoom:zMax,animate:false});
    clearTimeout(fitT); fitT=setTimeout(()=>{ const t=byId('map-sidebar').getBoundingClientRect().top; if(!userMoved&&!NV&&Math.abs(t-sb.top)>40) fitLeg(); },600);   /* 목록 시트가 올라온 뒤 한 번 더 */ }"""),
    # 날짜 탭도 목록 시트에 안 가려지게
    ("{paddingTopLeft:[side,70],paddingBottomRight:[60,60],maxZoom:detailZoom(15),animate:!reducedMotion()}",
     "{paddingTopLeft:[side===70?46:side,side===70?140:70],paddingBottomRight:[50,60+(side===70&&sb?Math.max(0,byId('busan-map').getBoundingClientRect().bottom-sb.getBoundingClientRect().top):0)],maxZoom:detailZoom(15),animate:!reducedMotion()}"),
    # 아래쪽은 목록 시트에 가려지므로 남쪽 바다로 더 내려갈 수 있게
    ("maxBounds:BUSAN_AREA.pad(0.03)", "maxBounds:Leaf.latLngBounds([34.62,128.74],[35.42,129.34])"),
    ("  let legZoom=false;\n", "  let legZoom=false, fitT=0;\n"),
    ("    filter();fitPins(); /* v10", "    filter();if(!routeOn())fitPins(); /* v10"),

    # ── 2) 위치 바로잡기 · 정확도 표시 · 위치 안내문
    ('box.className="loc65"; if(wrap) wrap.appendChild(box);', 'box.className="loc65";'),
    ("window.adgTG=c=>{\n  locNote();\n", "window.adgTG=c=>{\n"),

    # ── 3) 출발지를 묻지 않는다
    ("  function routeLeg(){\n", """  /* GPS를 아직 못 쓰거나 부산 밖이면: 앞 장소(전날 마지막 곳 · 숙소) → 없으면 부산역에서 출발하는 길 */
  let locAt=0;
  const locWait=()=>pending&&Date.now()-locAt<10000;
  function autoFrom(prev){
    if(prev) return {c:prev.p.coords,n:[prev.p.name,prev.p.en]};
    const c=stCoordOf('부산역'); return c?{c,n:['부산역','Busan Station']}:null;
  }
  function routeLeg(){
"""),
    ("if(!fromMe&&origin&&target) ({g,mode,min}=legFor(origin,target));",
     """if(!fromMe&&!origin&&target&&!locWait()){ const b=autoFrom(prev); g=b&&legInfoPt(b.c,target.q); if(g){ fromMe=true; origin={me:true,auto:true,q:'@'+b.c[0].toFixed(5)+','+b.c[1].toFixed(5),p:{name:b.n[0],en:b.n[1],coords:b.c,key:'@me'},day:target.day,gu:target.gu}; } }
    if(!fromMe&&origin&&target) ({g,mode,min}=legFor(origin,target));"""),
    ("from=fromMe?(startFor(target)?nameOf(origin.p):", "from=fromMe?(origin.auto||startFor(target)?nameOf(origin.p):"),
    ("if(origin&&!origin.me&&dayOk(origin.day)){", "if(origin&&(!origin.me||origin.auto)&&dayOk(origin.day)){"),
    ("pending=true;byId('locate-me').disabled=true;", "pending=true;locAt=Date.now();byId('locate-me').disabled=true;"),
    ("    if(NV) paintNav();   /* v72", "    if(NV){ if(NV.steps.length) paintNav(); else rebuildNav(); } else if(routeOn()&&map&&!byId('map-view').hidden){ navCur=null; filter(); fitLeg(); }   /* v72"),
    ("    const p=planNav(); if(!p.target) return false;\n    hudEl()", "    if(!isLive&&!pending&&!startAt) locate();\n    meAnchor=null;   /* 안내를 켤 때마다 지금 있는 곳에서 새로 */\n    const p=planNav(); if(!p.target) return false;\n    hudEl()"),
    ("if(!NV||NV.arrived) return; const s=NV.steps[NV.i]; if(!s){ paintNav(); return; }",
     """if(!NV||NV.arrived) return;
    /* 다른 곳 기준으로 안내하다가 내 위치가 잡히면 바로 내 위치에서 다시 */
    if(NV.nc&&NV.nc.origin&&NV.nc.origin.auto&&wantMe(null,NV.target)){ rebuildNav(); return; }
    const s=NV.steps[NV.i]; if(!s){ if(!locWait()&&!NV.tried){ NV.tried=true; rebuildNav(); } else paintNav(); return; }"""),
    ("map.on('dragstart',()=>{ if(NV&&NV.follow){ NV.follow=false; paintNav(); } });", "map.on('dragstart popupopen',()=>{ if(NV&&NV.follow){ NV.follow=false; paintNav(); } });"),

    # ── 4) 길찾기 서버가 잠깐 안 되면(3번 실패) 앱을 다시 켤 때까지 직선으로 남던 것 → 1분 뒤 다시 받는다
    ("}).catch(()=>{ liveFail++; })", "}).catch(()=>{ LIVE_SEEN.delete(j.k); if(++liveFail===3) setTimeout(()=>{ liveFail=0; document.dispatchEvent(new Event('roadlive')); },60000); })"),

    # ── 5) 처음 온 여행자가 보고 바로 걷게
    # 시연 파일(srcdoc = about:)에서도 실제 길을 받는다. 막혀 있어서 내 위치 출발이 건물을 뚫는 직선이었다
    ("if(!/^(file|https?):$/.test(location.protocol)||navigator.onLine", "if(!/^(file|https?|about|blob):$/.test(location.protocol)||navigator.onLine"),
    # 걷는 길은 역 한가운데가 아니라 출구까지 · 출구부터
    ("  const walk=(x,y,X,Y,m,extra)=>{ const r=roadGet(x,y,\"f\"), short=kmBetween(X,Y)<0.08;", """  const walk=(x,y,X,Y,m,extra)=>{
    /* 출구는 직선거리가 아니라 실제 걷는 거리가 가장 짧은 곳으로(가까운 3곳을 견준다). 처음부터 정해 둔 출구가 3곳 밖이면 그것도 견준다 */
    const st=extra&&(extra.toSt||extra.outOf), far=extra&&extra.toSt?X:Y, base=st&&(extra.exit||nearExit(st,far));
    if(base){ const to=!!extra.toSt, cs=[base]; if(me) (EXITS[st]||[]).map(([ref,la,lo])=>({ref,la,lo,d:kmBetween(far,[la,lo])})).sort((p,q)=>p.d-q.d).slice(0,3).forEach(c=>{ if(!cs.some(o=>o.ref===c.ref)) cs.push(c); });
      let b=null; cs.forEach(c=>{ const E=[c.la,c.lo], ek='E:'+st+':'+c.ref, x2=to?x:ek, y2=to?ek:y, X2=to?X:E, Y2=to?E:Y, q=roadGet(x2,y2,"f"), near=kmBetween(X2,Y2)<0.03; if(!q&&!near){ wantRoad(x2,y2,"f",X2,Y2); return; } const d=q?q.d:kmBetween(X2,Y2)*1000; if(!b||d<b.len) b={c,q,X2,Y2,len:d}; });
      /* 앱에 미리 넣어 둔 확인된 길(삼락생태공원 연결 다리 등)을 길찾기 서버가 몰라 크게 돌아가면 넣어 둔 길을 쓴다 */
      const own=b&&b.q&&(window.ROAD||{})[x+"\\t"+y+"|f"]?roadGet(x,y,"f"):null; if(own&&b.len>own.d*1.35&&b.len-own.d>200){ parts.push({kind:"walk",pts:[X,...own.pts,Y],snap:true,steps:own.s,d:m,approx:false,access:true,...extra,exit:b.c}); return; }
      if(b){ parts.push({kind:"walk",pts:b.q?[b.X2,...b.q.pts,b.Y2]:[b.X2,b.Y2],snap:!!b.q,steps:b.q?b.q.s:null,d:me&&x===a?Math.round(b.len):m,approx:false,access:true,...extra,exit:b.c}); return; } }
    const r=roadGet(x,y,"f"), short=kmBetween(X,Y)<0.08;"""),
    ("parts.push({kind:\"walk\",pts:r?[X,...r.pts,Y]:shoreVia(x,y,X,Y),steps:r?r.s:null,", "parts.push({kind:\"walk\",snap:!!r,pts:r?[X,...r.pts,Y]:shoreVia(x,y,X,Y),steps:r?r.s:null,"),
    ("if(r) return {kind:\"walk\",pts:[X,...r.pts,Y],", "if(r) return {kind:\"walk\",snap:true,pts:[X,...r.pts,Y],"),
    ("s.out=pt.fromSt&&pt.outOf&&!pt.toSt?nearExit(", "s.out=pt.fromSt&&pt.outOf&&!pt.toSt?pt.exit||nearExit("),
    ("s.exit=pt.exit&&(!nav.fromMe||", "s.exit=pt.exit&&(pt.snap||!nav.fromMe||"),
    # 화살표 방향: 줄였을 때 화면 좌표가 겹쳐 엉뚱한 쪽을 보던 것
    ("ang=Math.atan2(pb.y-pa.y,pb.x-pa.x)*180/Math.PI;", "ang=Math.atan2(-(b[0]-a[0])*KY,(b[1]-a[1])*KX)*180/Math.PI;"),
    # 꺾는 곳인데 '따라 쭉'이라고 하던 것
    ("if(type==='continue'||type==='new name')return", "if((type==='continue'||type==='new name')&&(!mod||mod==='straight'))return"),
    ("</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1360}).addTo(routeLayer);\n        const stp", "</span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1800}).addTo(routeLayer);\n        const stp"),
    # 걷는 길: 굵은 파란 실선. 길에서 건물 안까지(길 자료가 없는 끝)는 가는 점선으로 나눠 그린다
    ("      const acc=false, c='#ff6b57'; if(!acc) glow(c);", """      const n=pt.pts.length, core=pt.snap&&n>3?pt.pts.slice(1,-1):pt.pts;
      if(core!==pt.pts) [[pt.pts[0],pt.pts[1]],[pt.pts[n-2],pt.pts[n-1]]].forEach(e=>{ if(dM(e[0],e[1])>6) out.push(Leaf.polyline(e,o({color:'#5b7fae',weight:4*w,opacity:op,dashArray:'0.1 8'}))); });
      out.push(Leaf.polyline(core,o({color:'#fff',weight:14*w,opacity:op,className:CASE}))); out.push(Leaf.polyline(core,o({color:cur?'#1f6fe0':'#6f9fe6',weight:9*w,opacity:op}))); return out;
      const acc=false, c='#ff6b57'; if(!acc) glow(c);"""),
    ("      Leaf.polyline(nav.path.pts,opt({color:'#fff',weight:20,opacity:.92})).addTo(routeLayer);", "      "),
    # 진행 방향 화살표: 안내 중에는 지금 걷는 길에만 촘촘히
    ("const P=nav.path,nArr=Math.max(1,Math.min(6,Math.round(P.total/450)));", "const ns=NV&&NV.steps[NV.i], wk=ns&&ns.k==='walk', P=wk?ns.P:nav.path,nArr=wk?Math.max(1,Math.min(24,Math.round(P.total/45))):Math.max(1,Math.min(6,Math.round(P.total/450)));"),
    # 다음에 꺾을 자리를 지도에도 찍고, 지나온 길은 회색으로
    ("  const say72=t=>{", """  let turnM=null;
  function walkMarks(s){
    const w=s&&s.k==='walk'&&!NV.arrived?walkState(s):null, t=w&&w.turn;
    if(turnM){ turnM.remove(); turnM=null; }
    /* 지도는 북쪽이 위라서 '오른쪽' 화살표 대신 꺾은 뒤 실제로 나아가는 쪽을 가리킨다 */
    const ta=t&&(projectOn(s.P,[t.x[4],t.x[5]])||{along:0}).along, p0=t&&pointAt(s.P,ta+2).at, p1=t&&pointAt(s.P,ta+22).at, ang=t?Math.atan2(-(p1[0]-p0[0])*KY,(p1[1]-p0[1])*KX)*180/Math.PI:0;
    if(t) turnM=Leaf.marker([t.x[4],t.x[5]],{icon:Leaf.divIcon({className:'g-turn-ic',html:`<span class="g-turn"><i style="transform:rotate(${ang}deg)">➜</i></span>`,iconSize:[0,0]}),interactive:false,keyboard:false,zIndexOffset:1700}).addTo(routeLayer);
    if(travelLine){ const pr=w&&w.live&&w.off<45?projectOn(s.P,lastPoint):null; travelLine.setLatLngs(pr?s.P.pts.slice(0,pr.idx).concat([pr.at]):[]); }
  }
  const say72=t=>{"""),
    # 역 · 정류장이 아직 멀면 입구 찾는 그림을 접어 지도를 넓게
    ("    window.adgTG&&adgTG(tgCtx(s,hot));", "    const farW=s.k==='walk'&&!s.out&&tr&&walkState(s).left>150; window.adgTG&&adgTG(farW?null:tgCtx(s,hot)); walkMarks(s);"),
    # 걷는 중에는 나보다 앞쪽 길이 더 보이게
    ("c=map.unproject(map.project(lastPoint,z)", "la=(()=>{ if(s.k!=='walk') return lastPoint; const p=projectOn(s.P,lastPoint); if(!p||p.off>60) return lastPoint; const q=pointAt(s.P,p.along+90).at; return [(lastPoint[0]+q[0])/2,(lastPoint[1]+q[1])/2]; })(), c=map.unproject(map.project(la,z)"),
    # 지하철은 실제 선로 모양(web/game/track.js)으로. 그리기만 바꾸고 시간 · 남은 역 계산은 그대로
    ("  function partLines(pt,dc,dd,op=1,cur=false){", """  function trackSegs(pt){
    const T=(window.ADG_TRACK||{})[pt.line.id], at=n=>pt.line.st.findIndex(x=>x[0]===n);
    return pt.stations.slice(1).map((n,i)=>{ const a=at(pt.stations[i]), b=at(n), t=T&&Math.abs(a-b)===1?T[Math.min(a,b)]:null; return t?(b>a?t:t.slice().reverse()):[pt.pts[i],pt.pts[i+1]]; });
  }
  const trackOf=pt=>pt.trk||(pt.trk=[pt.pts[0],...trackSegs(pt).flat(),pt.pts[pt.pts.length-1]]);
  const stDots=pt=>{ const g=trackSegs(pt), n=pt.pts.length-1; return pt.pts.map((c,i)=>i===0||i===n?c:g[i][0]); };   /* 타고 내리는 역은 걷는 길과 이어지게 그대로, 사이 역은 선로 위에 */
  function partLines(pt,dc,dd,op=1,cur=false){"""),
    ("const out=_partLines(pt,dc,dd,Math.max(op,.95),cur);", "pt={...pt,pts:trackOf(pt)}; const out=_partLines(pt,dc,dd,Math.max(op,.95),cur);"),
    ("          pt.pts.forEach((c,i)=>{const end=i===0||i===pt.pts.length-1;", "          stDots(pt).forEach((c,i)=>{const end=i===0||i===pt.pts.length-1;"),
    ("Leaf.circleMarker(pt.pts[i],{radius:end?20:12", "Leaf.circleMarker(stDots(pt)[i],{radius:end?20:12"),
    ("P=wk?ns.P:nav.path,nArr", "P=wk?ns.P:pathOf(nav.parts.map(p=>p.kind==='subway'?{pts:trackOf(p)}:p)),nArr"),
    ("NV.lost=late(!!pr&&pr.off>400,20000);", "const po=sub?projectOn(pathOf([{pts:trackOf(s.pt)}]),lastPoint):pr; NV.lost=late(!!po&&po.off>400,20000);"),
    # ── 7) 최대한 버스 · 지하철(2026-12-15 사용자 요청). 택시는 방법이 없을 때만, 그때도 역까지는 대중교통으로
    ("ACC_FAR=15, WALK_SUM=20, TRIP_MAX=120;", "ACC_FAR=15, WALK_SUM=20, TRIP_MAX=150;"),
    ("walkOk=(t,g)=>Math.max(t.wa,t.wb)<=(g.taxi.min>=20?ACC_FAR:ACC_MAX)&&tripWalk(t)<=(g.taxi.min>=20?25:WALK_SUM);", "walkOk=(t,g)=>Math.max(t.wa,t.wb)<=ACC_FAR&&tripWalk(t)+(t.xm||0)/1000/walkKmh()*60<=30;"),
    ("(x[1].min<=walk.min+14&&tripWalk(x[1])<=walk.min*.75))&&x[1].min<=taxi.min*2.2+30)", "(x[1].min<=walk.min+20&&tripWalk(x[1])<=walk.min*.8)))"),
    ("function legCore(A,B,a,b){", """/* 버스 → 지하철 → 버스처럼 두 번 갈아타기. 앞뒤 버스로 닿는 역들을 구해 그 사이를 지하철로 잇는다 */
function busToSub(X){ const o=new Map(), xf=net().xf; X.forEach((f,k)=>{ if(f.k!=="bus") return; xf[k].forEach(([s,m])=>{ if(s[0]==="#") return; const c=f.c+mMin(m)*1.4, p=o.get(s); if(!p||c<p.c) o.set(s,{c,f,m}); }); }); return o; }
function change2(a,b,A,B){
  const SA=busToSub(reach(a,A,1)), SB=busToSub(reach(b,B,-1)), c=[];
  SA.forEach((x,s)=>SB.forEach((y,t)=>{ if(s===t) return; const r=subMin(s,t); if(r!=null) c.push({v:x.c+y.c+r,x,y,s,t}); }));
  return c.sort((p,q)=>p.v-q.v).slice(0,12).map(({x,y,s,t})=>{ const z=tripOf(x.f.m,[rideSeg(x.f),rideSeg({k:"subway",from:s,to:t}),rideSeg(y.f)],x.m+y.m,y.f.m); if(z) z.xms=[x.m,y.m]; return z; }).filter(Boolean).sort((p,q)=>p.cost-q.cost)[0]||null;
}
/* 정류장 자료가 없는 곳: 버스 → 지하철로 가까운 역까지 간 뒤 짧은 택시(반대 방향도) */
function taxiEndBus(a,b,A,B){
  const hubs=X=>STATIONS.map(x=>[x.n,kmBetween(X,[x.la,x.lo])]).filter(x=>x[1]<=7).sort((x,y)=>x[1]-y[1]).slice(0,5); let best=null;
  const go=(S,hub,end)=>S.forEach((x,s)=>hub.forEach(([t,km])=>{ if(s===t) return; const [p,q]=end==="B"?[s,t]:[t,s], r=subMin(p,q); if(r==null) return; const tx=taxiMin(km), v=x.c+r+tx*1.8; if(!best||v<best.v) best={v,x,p,q,tx,end}; }));
  go(busToSub(reach(a,A,1)),hubs(B),"B"); go(busToSub(reach(b,B,-1)),hubs(A),"A"); if(!best) return null;
  const {x,p,q,tx,end}=best, sub=rideSeg({k:"subway",from:p,to:q}), bus=rideSeg(x.f); if(!bus) return null;
  const w=mMin(x.f.m), tot=w+mMin(x.m)+bus.wait+bus.min+sub.wait+sub.min+tx;
  return {min:Math.round(tot),cost:tot+w*.6+tx*.8+12,segs:end==="B"?[bus,sub]:[sub,bus],cab:end,cabMin:tx,m1:x.f.m,m2:x.f.m,xm:x.m,wa:end==="B"?Math.round(w):0,wb:end==="B"?0:Math.round(w)};
}
function legCore(A,B,a,b){"""),
    ("  g.bus=bus||{min:null,why:L(\"이용하기 어려워서\"", "  if(walk.min>25&&Math.min(best,bus?bus.cost:1e9,mix?mix.cost:1e9)>80){ const t2=change2(a,b,A,B); if(t2&&t2.min<=TRIP_MAX&&walkOk(t2,g)&&(!mix||!walkOk(mix,g)||mix.min>TRIP_MAX||t2.cost<mix.cost)) mix=t2; }\n  g.bus=bus||{min:null,why:L(\"이용하기 어려워서\""),
    ("const x=taxi.min>20?taxiEnd(a,b,A,B):null; if(x&&x.min<=TRIP_MAX&&walkOk(x,g)&&x.cabMin<=taxi.min*.6)", "const x=taxi.min>15?[taxiEnd(a,b,A,B),taxiEndBus(a,b,A,B)].filter(x=>x&&x.min<=TRIP_MAX&&walkOk(x,g)&&x.cabMin<=taxi.min*.7).sort((p,q)=>p.cost-q.cost)[0]:null; if(x)"),
    ("i?T.xm:T.m1,", "i?(T.xms?T.xms[i-1]:T.xm):T.m1,"),
    # ── 6) 사람이 어떤 장소를 골라도 15분 넘게 걸으라고 하지 않는다
    # 기장군(오시리아) 장소끼리 무조건 걷기(최대 78분)였던 것 → 15분까지만 걷기, 넘으면 다른 곳과 같은 계산
    ("if(a&&b&&window.GJ_WALK&&GJ_WALK.has(a)&&GJ_WALK.has(b)){", "if(walk.min<=WALK_OK&&a&&b&&window.GJ_WALK&&GJ_WALK.has(a)&&GJ_WALK.has(b)){"),
    # 너무 먼 곳(60km 밖)이 걷기로 떨어지던 것
    ("if(walk.min<=10||km>60) return g;", "if(walk.min<=10) return g; if(km>60){ g.rec='taxi'; return g; }"),
    # 내 위치에서 걷기: 받아 온 실제 길이 어림보다 길면(산 · 바다를 돌아감) 그 거리로 다시 고른다
    ("return legCore(P,B,null,b); }", "const r=ROAD_LIVE['@'+P[0].toFixed(5)+','+P[1].toFixed(5)+'\\t'+b+'|f']; return legCore(P,B,null,b,r&&r.d); }"),
    ("function legCore(A,B,a,b){", "function legCore(A,B,a,b,real){"),
    ("wm=placeWalkM(a,b,A,B), walk=", "wm=Math.max(placeWalkM(a,b,A,B),real||0), walk="),
    ("if(!map||!routeOn()) return; if(NV) rebuildNav(true);", "if(!map||!routeOn()) return; const o=NV&&NV.nc, lw=o&&o.mode==='walk'&&o.origin&&o.origin.me&&ROAD_LIVE[o.origin.q+'\\t'+o.target.q+'|f']; if(NV) rebuildNav(!(lw&&lw.d/1000/walkKmh()*60>WALK_OK+.5));"),
    # 지금 갈 길부터 받는다(하루 전체를 차례로 받는 동안 지금 길이 곧은 선으로 남던 것)
    ("  LIVE_SEEN.add(k); LIVE_Q.push({k,m,A,B}); pumpLive();", "  LIVE_SEEN.add(k); LIVE_Q[window.ADG_NOW?'unshift':'push']({k,m,A,B}); pumpLive();"),
    ("[k]||LIVE_SEEN.has(k)||liveFail>=3||!A||!B) return;", "[k]||liveFail>=3||!A||!B) return;\n  if(LIVE_SEEN.has(k)){ const i=window.ADG_NOW?LIVE_Q.findIndex(j=>j.k===k):-1; if(i>0) LIVE_Q.unshift(LIVE_Q.splice(i,1)[0]); return; }"),
    ("const parts=legParts(l.origin,l.target,l.mode,l.g);return navCur=", "window.ADG_NOW=true;let parts;try{ parts=legParts(l.origin,l.target,l.mode,l.g); }finally{ window.ADG_NOW=false; } return navCur="),
    # 장소를 바꿔 자정을 넘기면 이유와 함께 알린다(바꾼 알림 · 일정 요약에 한 줄, 새 버튼 없음)
    ("function legoUndoHTML(d,di){", """function lateHTML(d){
  const z=d&&d.stops&&d.stops[d.stops.length-1], m=/^(\\d+):(\\d+)/.exec(z&&z.t||""); if(!m||+m[1]<24) return "";
  const at=`${+m[1]-24}:${m[2]}`, l=d.legs.slice().sort((x,y)=>y.min-x.min)[0], mv=fmtMin(d.legs.reduce((n,x)=>n+x.min,0)), A=l&&d.stops[l.fromIdx].name, B=l&&d.stops[l.toIdx].name;
  return `<p class="a-late" role="status"><b>⚠️ ${M4(`이대로면 다음 날 새벽 ${at}에야 마지막 장소예요`,`At this pace you reach the last stop at ${at} a.m. the next day`,`照这样，次日凌晨${at}才到最后一站`,`このままだと最後の場所は翌日の午前${at}です`)}</b>${l?M4(`이동에만 ${mv}. 가장 먼 길은 ${esc(A)} → ${esc(B)} ${fmtMin(l.min)}이에요. 먼 곳은 빼거나 다른 날로 옮겨요.`,`${mv} of travel. The longest leg is ${esc(A)} → ${esc(B)}, ${fmtMin(l.min)}. Drop the far stop or move it to another day.`,`光移动就要${mv}。最远的是${esc(A)} → ${esc(B)}，${fmtMin(l.min)}。建议去掉较远的地点，或改到另一天。`,`移動だけで${mv}。一番遠いのは${esc(A)} → ${esc(B)}の${fmtMin(l.min)}。遠い場所は外すか別の日に。`):""}</p>`;
}
function legoUndoHTML(d,di){"""),
    ('data-lego="undo" data-day="${di}">↶ ${L("이번 변경 취소","Undo this change")}</button></div>`;', 'data-lego="undo" data-day="${di}">↶ ${L("이번 변경 취소","Undo this change")}</button></div>${lateHTML(((window.ADG_APP&&ADG_APP.resultModel()||{}).days||[])[di])}`;'),
    ('"${d.count}か所`))}</small></header>'[1:], '${d.count}か所`))}</small></header>${lateHTML(d)}'),
    ('stx:["지하철+택시","Subway + taxi"]', 'stx:["대중교통+택시","Transit + taxi"]'),
    # ── 8) 배차 간격을 모르는 노선은 오래(20분) 기다린다고 보고, 시각을 확인하라고 알린다
    ("const hwWait=h=>h?Math.min(20,Math.max(4,h/2)):7;", "const hwWait=h=>h?Math.min(20,Math.max(4,h/2)):20;"),
    ("s+1/(x.hw||14),0)", "s+1/(x.hw||40),0)"),
    ("約${s.line.hw}分間隔 · `):''}", "約${s.line.hw}分間隔 · `):G(`${s.line.no}번은 드물게 올 수 있어요. 카카오맵에서 시각을 확인해요 · `,`Bus ${busNoL(s.line.no)} may be infrequent. Check times in Kakao Map · `,`${busNoL(s.line.no)}路班次可能较少，请在Kakao Map确认时间 · `,`${busNoL(s.line.no)}番は本数が少ないことがあります。カカオマップで時刻を確認 · `)}"),
    # 기장 코스 소개 글: 더는 30분 넘게 걷지 않는다
    ('wl:3, mv:["걷기 위주 · 한 구간 30분 넘음","Mostly walking · one leg over 30 min","以步行为主 · 有一段超过30分钟","徒歩中心・30分を超える区間あり"]', 'wl:2, mv:["걷기 · 택시","Walk · taxi","步行 · 出租车","徒歩・タクシー"]'),
    # 배경 지도 그림(web/game/map.js, 2026-12-16 사용자 요청)
    ("glLabels(); yakdoStyle(gl); });", "glLabels(); yakdoStyle(gl); window.ADG_MAPSKIN&&ADG_MAPSKIN(gl); });"),
    # ── 9) 안내 글을 처음 온 사람이 보고 바로 움직이게 (2026-12-16)
    # 자동차 내비 말투 → 걷는 사람 말
    ("left:T('좌회전','Turn left'),right:T('우회전','Turn right')", "left:T('왼쪽으로 꺾기','Turn left'),right:T('오른쪽으로 꺾기','Turn right')"),
    # 손으로 단계를 넘겼는데 휴대폰 위치가 그 구간에서 500m 넘게 떨어져 있으면(지하 · 집에서 미리 보기) 위치 대신 계획대로 보여 준다.
    # 전에는 '정류장까지 2시간 6분'처럼 나오고, 잠시 뒤 처음부터 다시 찾았다
    ("  function walkState(s){\n", "  const away=s=>{ if(!NV||NV.hand!==NV.i||!s||!s.P||!tracking()) return false; const p=projectOn(s.P,lastPoint); return !!p&&p.off>500; };\n  function walkState(s){\n"),
    ("const pr=tracking()?projectOn(s.P,lastPoint):null; const full=", "const pr=tracking()&&!away(s)?projectOn(s.P,lastPoint):null; const full="),
    ("function navNext(){ const s=NV.steps[NV.i]; if(!s) return; if(", "function navNext(){ const s=NV.steps[NV.i]; if(!s) return; NV.hand=(s.k==='bus'||s.k==='subway')&&NV.phase==='wait'?NV.i:NV.i+1; if("),
    ("if(tracking()&&NV.follow){ const z=force", "if(tracking()&&NV.follow&&!away(s)){ const z=force"),
    ("    if(tracking()){\n      const acc=lastAccuracy||0", "    if(tracking()&&!away(s)){\n      const acc=lastAccuracy||0"),
    # 걷기: 꺾을 곳이 멀어도 미리 말하고, 끝까지 어떻게 가는지 한 줄로
    ("if(w.turn&&w.turn.d<120){", "if(w.turn&&!(s.out&&w.frac<.15)){"),
    ("      if(s.pt.approx) info+=", "      { const y=wayLine(s,w); if(y) info+=`<span class=\"lg-way\">${html(y)}</span>`; }\n      if(s.pt.approx) info+="),
    ("  function paintNav(){\n", """  /* '110 m 가서 왼쪽 → 140 m 가면 10번 출구' : 남은 길을 꺾는 곳 세 번까지 */
  function wayLine(s,w){
    if(s.pt.approx||!s.pt.steps) return '';
    const side=m=>/left/.test(m||'')?G('왼쪽','left','左转','左'):/right/.test(m||'')?G('오른쪽','right','右转','右'):'';
    let k=w.live?projectOn(s.P,lastPoint).along:0, sum=0; const q=w.left/(s.P.total||1), f=!w.live&&q>.7&&q<1.3?q:1; const ts=s.turns.filter(t=>t.at>k+8&&side(t.x[1])), out=[];
    ts.slice(0,3).forEach(t=>{ const m=(t.at-k)*f, d=fmtDist(m), x=side(t.x[1]); k=t.at; sum+=m; out.push(G(`${d} 가서 ${x}`,`${d}, then ${x}`,`走${d}后${x}`,`${d}進んで${x}`)); });
    const end=s.exit?exitNo(s.exit):s.stop?G('정류장','the stop','站点','停留所'):s.st?G('역','the station','车站','駅'):G('도착','your stop','目的地','目的地');
    if(ts.length>3) out.push('…'); else { const d=fmtDist(Math.max(10,w.live||f!==1?w.left-sum:s.P.total-k)); out.push(ts.length?(s.goal?G(`${d} 가면 도착`,`${d} to the place`,`再走${d}到达`,`${d}で到着`):G(`${d} 가면 ${end}`,`${d} to ${end}`,`再走${d}到${end}`,`${d}で${end}`)):s.goal?G(`길 따라 쭉 ${d} 가면 도착`,`Straight on ${d} to the place`,`沿路直走${d}到达`,`道なりに${d}で到着`):G(`길 따라 쭉 ${d} 가면 ${end}`,`Straight on ${d} to ${end}`,`沿路直走${d}到${end}`,`道なりに${d}で${end}`)); }
    return out.join(' → ');
  }
  function paintNav(){
"""),
    # 마을버스 이름도 보는 언어로('수영구2' → 'Suyeong-gu 2')
    ("`Bus ${s.line.no}: every ~${s.line.hw} min · `,`${s.line.no}路约每${s.line.hw}分钟一班 · `,`${s.line.no}番 約", "`Bus ${busNoL(s.line.no)}: every ~${s.line.hw} min · `,`${busNoL(s.line.no)}路约每${s.line.hw}分钟一班 · `,`${busNoL(s.line.no)}番 約"),
    # 영어 이름이 없는 가게가 한글 그대로 나오던 것 → 지도와 같은 로마자 표기(한글 이름은 바로 아래에 따로 나온다)
    ("  const nameOf=p=>T(p.name,p.en);\n", "  const nameOf=p=>T(p.name,state.lang==='en'&&/[가-힣]/.test(p.en||'')?MAPTR.name(p.en,'en','poi').replace('Akuarium','Aquarium'):p.en);\n"),
    # 길을 아직 받는 중인데 '길 자료가 없다'고 하던 것
    ("info+=`<span>${G('길 자료가 없어 곧은 선이에요. 방향만 참고해요',", "info+=`<span>${liveBusy||LIVE_Q.length?G('실제 길을 불러오는 중이에요','Loading the walking route…','正在加载步行路线…','実際の道を読み込み中です'):G('길 자료가 없어 곧은 선이에요. 방향만 참고해요',"),
    # 같은 이름의 건너편 정류장으로 갈아탈 때: 다른 정류장이라고 말하고, 한국어 화면에도 번호를 보여 준다
    ("      acts=btn('next',s.goal?G('도착했어요'", """      if(s.stop){ const pv=NV.steps[NV.i-1], same=pv&&pv.k==='bus'&&pv.bp.off.id!==s.stop.id&&stopKo(pv.bp.off.id)===stopKo(s.stop.id), no=state.lang==='ko'&&BUS_ARS[s.stop.id];
        if(same||no) info+=`<span>${same?G('내린 곳과 이름은 같지만 다른 정류장이에요','Same name, but a different stop from where you got off','站名相同，但不是刚才下车的站点','名前は同じですが、降りた所とは別の停留所です'):''}${same&&no?' · ':''}${no?`정류장 번호 <b>${html(no)}</b>`:''}</span>`; }
      acts=btn('next',s.goal?G('도착했어요'"""),
    # 동해선 · 경전철에도 어느 방면 열차인지(종점은 환승 카드가 쓰던 XG_TERM과 같은 값)
    ("'4':['미남','안평']};", "'4':['미남','안평'],'D':['부전','태화강'],'B':['사상','가야대']};"),
    ("const SG_EN={'양산':'Yangsan',", "const SG_EN={'태화강':'Taehwagang','가야대':'Gaya Univ.','양산':'Yangsan',"),
    # 실제 길을 받은 구간은 그 길이로 말한다('정류장까지 410 m'인데 꺾는 거리 합은 670 m이던 것)
    ("min:pt.kind==='walk'?(pt.d||partLen(pt))/1000", "min:pt.kind==='walk'?(pt.steps?partLen(pt):pt.d||partLen(pt))/1000"),
    ("`${fmtDist(s.pt.d||s.P.total)} · ${rm(s.min)}`", "`${fmtDist(s.pt.steps?s.P.total:s.pt.d||s.P.total)} · ${rm(s.min)}`"),
    ("const full=s.pt.d||s.P.total,", "const full=s.pt.steps?s.P.total:s.pt.d||s.P.total,"),
    # 버스 기다림: 어느 쪽에서 타는지 · 배차 간격이 한국어 화면에만 나오던 것 → 네 언어 모두
    ("if(!sb&&state.lang==='ko'){ const ars=BUS_ARS[s.bp.on.id]||(/^b(\\d+)/.test(s.bp.on.id)?BUS_ARS[s.bp.on.id]:null);", "if(!sb){ const ars=state.lang==='ko'?BUS_ARS[s.bp.on.id]:null;"),
    ("    const nx=NV.steps[NV.i+1], tr=tracking();\n", "    if(away(s)&&(s.k==='walk'||s.k==='bus'&&NV.phase==='wait')) warn+=`<div class=\"lg-warn\">${G('내 위치가 이 구간에서 멀어요. 계획대로 보여 드릴게요','You’re far from this part, so this shows the plan','你离这一段较远，先按计划显示','現在地がこの区間から離れているため、計画どおりに表示します')}${btn('reroute',G('여기서 다시 찾기','Find from here','从这里重新查找','ここから探し直す'))}</div>`;\n    const nx=NV.steps[NV.i+1], tr=tracking();\n"),
]


def cut(s, a, b, new):
    """a부터 b 앞까지를 new로 바꾼다"""
    i = s.index(a)
    if s.count(a) != 1:
        raise SystemExit(f"[멈춤] 한 번 있어야 할 글이 {s.count(a)}번 있음: {a[:60]}")
    return s[:i] + new + s[s.index(b, i):]


def patch(s):
    for old, new in MAP_HOOKS:
        if s.count(old) != 1:
            raise SystemExit(f"[멈춤] 지도: 한 번 있어야 할 글이 {s.count(old)}번 있음: {old[:70]}")
        s = s.replace(old, new)
    # 카드 맨 아래 위치 설명 → 내 위치가 아닐 때만 '○○에서 출발하는 길' 한 줄
    s = cut(s, "const loc=pending?G('내 위치를 찾는 중이에요'", "    put(card,`<div class=\"lg-now k-", """const og=NV.nc.origin, loc=!tr&&og&&og.auto?G(`${nameOf(og.p)}에서 출발하는 길이에요`,`From ${nameOf(og.p)}`,`从${nameOf(og.p)}出发的路线`,`${nameOf(og.p)}からのルートです`):'';
""")
    s = cut(s, "+(loc?`<p class=\"lg-loc\">", "      +(NV.open?`<div class=\"lg-all\">", """+(loc||(!isLive&&!pending)?`<p class="lg-loc">${html(loc)}${!isLive&&!pending?` <button type="button" data-lg="locate">${G('내 위치 켜기','Use my location','开启定位','現在地を使う')}</button>`:''}</p>`:'')
""")
    # '어디서 출발해요?' 카드 → 찾는 중 한 줄
    s = cut(s, "  function startHTML(){\n", "  function arriveHTML(t){", """  function startHTML(){
    return locWait()?`<div class="lg-now"><span class="lg-ic" aria-hidden="true">📍</span><div><b class="lg-big">${G('내 위치에서 길을 찾는 중','Finding the way from you…','正在从你的位置找路…','現在地から道を探しています')}</b></div></div>`
      :`<div class="lg-now"><span class="lg-ic" aria-hidden="true">🗺️</span><div><b class="lg-big">${G('지도 앱에서 확인해 주세요','Check a map app','请用地图App确认','地図アプリで確認')}</b></div></div><div class="lg-acts"><span class="lg-links">${dirLinks(null,NV.target,'bus')}</span></div>`;
  }
""")
    return s
