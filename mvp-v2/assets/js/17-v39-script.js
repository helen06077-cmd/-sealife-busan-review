/* ===== v39 (2026-11-30) =====
   ① 경로·장소 정보 검증: 대표 코스(연인 · 2박 3일 · 수영구→남구→해운대구, 앱 기본값) 장소의 운영시간·입구·역 출구를 공식·공공 자료로 확인해 VERIFY39에 넣고,
      일정 카드에 '확인한 정보' 줄로 보여 준다. 일정 시각이 운영시간 밖이면 경고. 역 출구 자료(OSM)가 틀린 곳은 EXIT39로 바로잡는다.
   ② 인원·연령별 요금 추천: 1단계에 어른·청소년·어린이·65세+·6세 미만 인원, 교통카드(있음·살 예정·안 삼), 나이 등록 여부를 받아
      5단계에서 이 일정 그대로 ⓐ 교통카드 ⓑ 지하철 QR 1회권 + 버스 현금 ⓒ 도시철도 1일권·3일권(앱) 합계를 비교하고 가장 싼 것을 추천.
   ③ 실제 이동 안내: '추천 경로' 지도 옆 '지금 갈 곳' 카드에 이번 구간의 시간 · 일행 요금 · 타는 방향(지하철 ○○ 방면 / 버스 다음 정류장) · 환승 · 결제 방법을 한 상자로.
   요금 출처(2026-11-30 확인):
   - 도시철도 정기권(모바일 앱): 부산교통공사 운임 안내 https://www2.humetro.busan.kr/homepage/default/page/subLocation.do?menu_no=1001010501
     1일권 어른 6,000 · 청소년 4,000 / 3일권 13,000 · 9,000 / 1개월권 45,000 · 33,000(45회). 버스·동해선·김해경전철에는 못 씀. 경로(만 65세 이상) 무임(우대권).
     [확인 필요: 페이지 표를 원문이 아니라 요약으로 읽음. 외국인 65세+ 무임 여부는 페이지에 없음]
   - 앱 해외카드 결제: 세계일보 2025-12-01 https://www.segye.com/newsView/20251201516144 — VISA·Master·JCB로 1회용·1일권·3일권 구매(1개월권은 국내카드만)
   - 버스 해외 결제 앱: 부산시 보도자료 2026-09-15 https://www.busan.go.kr/nbtnewsBU/1754279 — 알리페이·위챗페이 등으로 버스 안 QR 스캔 [확인 필요: 요금·환승 여부는 첨부 PDF]
   - 어르신·장애인 복지교통카드는 부산 주민만: 부산시 https://www.busan.go.kr/depart/ahcard04
   - 1회 요금(교통카드·QR·현금)은 v37 FARE_T 그대로 */
(function(){
'use strict';
const D39="2026-11-30";
/* ---------- ① 확인한 장소 정보 ---------- */
const VERIFY39={
  "도모헌":{ok:1,hours:m=>({def:[10,18],sat:[10,20]}),closed:L("월요일·공휴일 휴관","Closed Mon & public holidays"),
    ko:"화~금·일 10:00~18:00 · 토 10:00~20:00 · 월요일·공휴일 휴관 · 무료",en:"Tue–Fri & Sun 10:00–18:00 · Sat 10:00–20:00 · closed Mon & public holidays · free",
    goKo:"2호선 남천역 셔틀버스(갈 때 1번 출구, 돌아올 때 2번 출구 · 12:40~13:59 쉼 · 2026-12-31까지)",goEn:"Shuttle from Namcheon Stn, Line 2 (go from Exit 1, come back to Exit 2 · no runs 12:40–13:59 · until 2026-12-31)",
    src:"부산시 도모헌 이용안내·셔틀버스",url:"https://www.busan.go.kr/domoheon/howtouse"},
  "UN기념공원":{ok:1,hours:m=>({def:[9,[5,6,7,8,9].includes(m)?18:17]}),
    ko:"5~9월 09:00~18:00 · 10~4월 09:00~17:00 · 연중무휴 · 무료 · 입장 마감은 자료마다 15분·30분 전으로 달라요",en:"May–Sep 09:00–18:00 · Oct–Apr 09:00–17:00 · open daily · free · last entry 15 or 30 min before closing (sources differ)",
    src:"한국관광공사 대한민국 구석구석",url:"https://www.ktriptips.com/kor/tourspot/126195",chk:1},
  "드림씨어터":{ok:1,show:1,
    ko:"공연 표가 있을 때만 들어가요 · 2호선 국제금융센터·부산은행역 3번 출구에서 3분",en:"Entry with a show ticket only · 3 min from Exit 3, BIFC·Busan Bank Stn (Line 2)",
    src:"부산시 행사 안내(드림씨어터 공연)",url:"https://www.busan.go.kr/eng/bsevents/1703446"},
  "영화의전당":{ok:1,
    ko:"상영·공연·전시마다 시간이 달라요 · 2호선 센텀시티역 12번 출구 · 안의 부산영화체험박물관은 월요일 휴관",en:"Hours vary by screening, show or exhibit · Centum City Stn Exit 12 (Line 2) · the Museum of Movies inside closes Mondays",
    src:"부산나비(busannavi) · 대한민국 구석구석",url:"https://www.busannavi.net/eng/?p=4580",chk:1},
  "F1963":{ok:1,
    ko:"안의 시설마다 쉬는 날·시간이 달라요(서점·카페·도서관 따로) · 대부분 무료",en:"Each venue inside has its own hours and closed days · mostly free",
    src:"한국관광공사 대한민국 구석구석 · F1963 홈페이지",url:"http://www.f1963.org/",chk:1},
  "이기대수변공원":{ok:1,
    ko:"해안산책로는 늘 열려 있지만 조명이 없어 낮에 걸어요 · 오륙도~동생말 4.7km, 2시간 30분~3시간 · 경성대·부경대역 5번 출구 앞에서 24·27·131번",en:"The coastal trail is always open but unlit, so walk in daylight · Oryukdo–Dongsaengmal 4.7 km, 2.5–3 h · buses 24, 27, 131 from Exit 5, Kyungsung Univ.·Pukyong Natl. Univ. Stn",
    src:"텔트립(여행 기사) · 남구청 공원녹지과 051-607-4544",url:"https://www.telltrip.com/domestic-travel/busan-igidae-coastal-trail-national-geopark/",chk:1}
};
window.VERIFY39=VERIFY39;
/* OSM 출구 자료가 틀리거나 모자란 곳: [역, 장소, 공식 출구, 출처] */
const EXIT39=[["국제금융센터·부산은행","드림씨어터","3","부산시 행사 안내: 2호선 국제금융센터·부산은행역 3번 출구 도보 3분"]];
window.exit39=function(st,p,best){
  for(const [s,q,ref] of EXIT39){ const c=COORDS[q]; if(s===st&&c&&p&&kmBetween(p,c)<0.08) return {...(best||{la:c[0],lo:c[1],d:0}),ref,fixed:1}; }
  return best;
};
const hm=t=>{ const m=/^(\d+):(\d+)/.exec(t||""); return m?(+m[1])+(+m[2])/60:null; };
const pad=h=>`${String(Math.floor(h)).padStart(2,"0")}:${String(Math.round((h%1)*60)).padStart(2,"0")}`;
function verifyWarn(it,month){
  const v=VERIFY39[it.q]; if(!v) return null;
  const out=[`✅ ${L("확인한 정보","Checked")} (${D39}${v.chk?L(" · 일부 확인 필요"," · partly unconfirmed"):""}): ${L(v.ko,v.en)}`];
  if(v.goKo) out.push(`🚐 ${L(v.goKo,v.goEn)}`);
  const h=v.hours&&v.hours(month), s=hm(it.t);
  if(h&&s!=null){ const e=s+(it.dur||1);
    const bad=[["def",L("평일·일요일","weekdays & Sun")],["sat",L("토요일","Sat")]].filter(([k])=>h[k]).filter(([k])=>s<h[k][0]||e>h[k][1]+0.01);
    if(bad.length) out.push(`⏰ ${L(`일정 ${it.t}~${pad(e)}이 운영시간(${bad.map(([k,n])=>`${n} ${pad(h[k][0])}~${pad(h[k][1])}`).join(" / ")}) 밖이에요`,`${it.t}–${pad(e)} falls outside opening hours (${bad.map(([k,n])=>`${n} ${pad(h[k][0])}–${pad(h[k][1])}`).join(" / ")})`)}`); }
  if(v.show&&s!=null) out.push(`🎭 ${L("공연이 없는 날엔 건물 밖·로비만 볼 수 있어요","No show that day? You can only see the outside and lobby")}`);
  return out;
}
/* 일정을 짤 때마다 확인한 정보를 장소 카드 경고 줄에 붙인다 */
const _bt=window.buildTrip;
window.buildTrip=function(home,ctx){
  const trip=_bt.apply(this,arguments);
  try{ trip.forEach(d=>(d.items||[]).forEach(it=>{ if(it.kind!=="spot") return; const w=verifyWarn(it,ctx.month); if(w){ it.warn=(it.warn||[]).concat(w); } })); }catch(e){ console.error(e); }
  return trip;
};

/* ---------- ② 일행 · 연령별 요금 ---------- */
const GROUPS=[["ad","어른","Adult","19세 이상","19+"],["yo","청소년","Youth","13~18세","13–18"],["ch","어린이","Child","6~12세","6–12"],["se","65세 이상","65+","경로","Senior"],["in","6세 미만","Under 6","무료","Free"]];
const fixedN=t=>t==="s"?1:t==="c"?2:0;   /* v51: 혼자 1명 · 연인 2명은 고정 */
const pplFit=n=>{ const ok=allowedPpl(state.type); return ok.includes(n)?n:n>ok[ok.length-1]?ok[ok.length-1]:ok[0]; }; /* 일정 계산용 인원(2~4) */
function partyDefault(){
  const n=fixedN(state.type)||state.ppl||2, t=state.type;
  if(t==="fa"||t==="k") return {ad:Math.min(2,n),yo:0,ch:Math.max(1,n-2),se:0,in:0};
  if(t==="o") return {ad:Math.max(1,n-1),yo:0,ch:0,se:n>1?1:0,in:0};
  return {ad:n,yo:0,ch:0,se:0,in:0};
}
function party(){
  const p=state.party39;
  const fx=fixedN(state.type);
  /* v51: 1단계의 인원 칸을 없앰 → 늘 동행별 기본 구성 (예전 판이 남긴 교통카드 값은 버림) */
  if(!p||typeof p!=="object"||p.t!==state.type||p.edited||"card" in p||"reg" in p){ state.party39={...partyDefault(),t:state.type}; }
  state.party39.t=state.type;
  const fit=pplFit(pplOf(state.party39)); if(state.ppl!==fit){ state.ppl=fit; queueMicrotask(()=>render()); } /* 일정 계산용 인원을 일행에 맞춤 */
  return state.party39;
}
const pplOf=p=>GROUPS.reduce((s,[k])=>s+(p[k]||0),0);
window.partyTotal=()=>pplOf(party());
/* v51: 교통카드·결제수단·교통비 비교(카드/1회권/1일권/비짓부산패스)는 모두 지움. 구간 교통비는 지도 '추천 경로' 목록(fareShort)에서만 보여 준다 */
function renderAll(){ ["party39","fare39"].forEach(id=>{ const el=document.getElementById(id); if(el){ el.innerHTML=""; el.hidden=true; } }); }
renderAll();

/* ---------- ③ 이번 구간 상자 (추천 경로 지도 '지금 갈 곳' 카드) ---------- */
let BUS_REV=null;
function nextStop(l,p){
  if(!BUS_REV){ BUS_REV=new Map(); Object.entries(BUS_AT).forEach(([id,arr])=>arr.forEach(([li,pos])=>{ const k=li+"|"+pos; if(!BUS_REV.has(k)) BUS_REV.set(k,id); })); }
  const id=BUS_REV.get(l+"|"+(p+1)); const s=id&&(BUS_STOPS[id]||BUS_STOPS_X[id]); return s?stopNm(s)+stopNo(id):null;
}
window.nextStop72=nextStop;
window.leg39=function(nav,sg){
  try{
    if(!nav||!nav.target||!nav.mode||nav.mode==="walk") return "";
    const {origin,target,mode,parts}=nav;
    const rows=[];
    if(mode==="subway"&&parts){
      const segs=parts.filter(x=>x.kind==="subway"), w0=parts.find(x=>x.kind==="walk"&&x.toSt), w1=[...parts].reverse().find(x=>x.kind==="walk"&&x.fromSt);
      segs.forEach((s,i)=>{ const d=sg&&sg.sgDir?sg.sgDir(s):null, ln=sg&&sg.sgLine?sg.sgLine(s.line):s.line.ko, n=s.stations.length-1;
        rows.push([i?"🔁":"🚇",i?L("갈아타기","Transfer"):L("타는 방향","Board"),
          (i?L(`${stName(s.stations[0])}에서 `,`At ${STN(s.stations[0],s.line)}: `):(w0&&w0.exit?L(`${stName(s.stations[0])} ${w0.exit.ref}번 출구로 들어가 `,`Enter ${STN(s.stations[0],s.line)} at Exit ${w0.exit.ref}, `):""))
          +`${ln}${d?" "+sg.sgToward(d,s.line):""} · ${L(`${n}정거장 → ${stName(s.stations[n])}`,`${n} stop${n>1?"s":""} → ${STN(s.stations[n],s.line)}`)}`]); });
      if(segs.length>1) rows.push(["ℹ️","",L("개찰구 밖으로 나가지 않고 갈아타요","Change inside the gates")]);
      if(w1&&w1.exit) rows.push(["🚪",L("나가는 곳","Exit"),L(`${w1.exit.ref}번 출구${w1.exit.fixed?" (공식 안내로 고침)":""}`,`Exit ${w1.exit.ref}${w1.exit.fixed?" (corrected from official info)":""}`)]);
    }
    if(mode==="bus"&&parts){
      let b=parts.find(x=>x.kind==="bus"&&x.bp);
      /* 장소마다 정해 둔 정류장 짝이 없으면(대표 코스 버스 7구간 중 4구간) 출발·도착 500m 안 BIMS 정류장 짝으로 */
      if((!b||!busLines(b.bp.on.id,b.bp.off.id).length)&&origin&&COORDS[origin.q]&&COORDS[target.q]){ const xy=busPlanXY(COORDS[origin.q],COORDS[target.q]); if(xy&&busLines(xy.on.id,xy.off.id).length) b={bp:xy}; }
      if(b){ const ls=busLines(b.bp.on.id,b.bp.off.id), x=ls[0], ars=state.lang==="ko"&&BUS_ARS[b.bp.on.id], nx=x?nextStop(x.l,x.p):null;
        rows.push(["🚏",L("타는 곳","Board"),`${b.bp.on.name}${ars?L(` (정류장 번호 ${ars})`,` (stop no. ${ars})`):""}${nx?L(` · 다음 정류장이 ‘${nx}’인 쪽`,` · the side where the next stop is “${nx}”`):""}`]);
        if(ls.length) rows.push(["🚌",L("버스","Bus"),`${ls.slice(0,4).map(y=>y.no).join(" · ")}${L(`번 · ${x.n}정거장 → ${b.bp.off.name}`,` · ${x.n} stop${x.n>1?"s":""} → ${b.bp.off.name}`)}`]);
        else rows.push(["⚠️",L("버스","Bus"),L("바로 가는 버스를 못 찾았어요 · 지도 앱 길찾기로 확인해 줘","No direct bus found · check a map app")]);
      } else rows.push(["⚠️",L("타는 곳","Board"),L("정류장 자료가 없어요 · 지도 앱 길찾기로 확인해 줘","No stop data · check a map app")]);
    }
    const v=VERIFY39[target.q]; if(v) rows.push(["✅",L("도착지","At the place"),L(v.ko,v.en)]);
    return `<div class="leg39" aria-label="${esc(L("이번 구간 안내","This leg"))}"><b class="leg39-h">${L("이번 구간 한눈에","This leg at a glance")}</b><dl>${rows.map(([i,k,t])=>`<div><dt><span aria-hidden="true">${i}</span> ${esc(k)}</dt><dd>${esc(t)}</dd></div>`).join("")}</dl></div>`;
  }catch(e){ console.error("leg39",e); return ""; }
};
/* 중국어·일본어 사전: 고정 문구만 (나머지는 영어로 보임) */
Object.assign(I18N_X,{
  "Ages · transit card":["年龄与人数 · 交通卡","年齢別人数 · 交通カード"],"Visit Busan Pass 24-hour pass + top-up":["Visit Busan Pass 24小时券 + 充值","ビジットプサンパス24時間券 + チャージ"],"Visit Busan Pass 48-hour pass + top-up":["Visit Busan Pass 48小时券 + 充值","ビジットプサンパス48時間券 + チャージ"],"Visit Busan Pass BIG3 (3 places) + top-up":["Visit Busan Pass BIG3（3处）+ 充值","ビジットプサンパスBIG3（3か所）+ チャージ"],"Visit Busan Pass BIG5 (5 places) + top-up":["Visit Busan Pass BIG5（5处）+ 充值","ビジットプサンパスBIG5（5か所）+ チャージ"],"Group · transit card":["人数 · 交通卡","人数 · 交通カード"],"Total":["共","合計"],
  "Add people by age; the total counts itself (up to 9).":["按年龄填写人数，总人数会自动计算（最多9人）。","年齢ごとに人数を入れると合計が自動で出ます（最大9人）。"],
  "Cheapest way":["最省钱的方式","いちばん安い方法"],"Estimated fares":["预计交通费","交通費の目安"],"Estimated fares: ₩0":["预计交通费 0韩元","交通費の目安 0ウォン"],
  "The current plan is all on foot.":["现在的行程全程步行。","今の旅程はすべて徒歩です。"],"Prepaid transit card":["充值式交通卡","チャージ式交通カード"],"Subway QR single tickets + bus cash":["地铁QR单程票 + 公交现金","地下鉄QR1回券 + バス現金"],"Adult":["成人","大人"],"Youth":["青少年","青少年"],"Child":["儿童","子ども"],"65+":["65岁以上","65歳以上"],"Under 6":["未满6岁","6歳未満"],
  "I have one":["已有","持っている"],"Will buy one":["打算购买","買う予定"],"Not buying":["不购买","買わない"],
  "Youth/child cards are age-registered (otherwise adult fare)":["青少年/儿童卡已登记年龄（否则按成人票价）","青少年・子どもカードは年齢登録済み（未登録は大人運賃）"],
  "This leg at a glance":["本段一览","この区間のまとめ"],"Fare":["票价","運賃"],"Board":["乘车","乗る"],"Transfer":["换乘","乗り換え"],"Exit":["出口","出口"],"Bus":["公交","バス"],"Pay":["付款","支払い"],"At the place":["目的地","目的地"],"Checked":["已核实","確認済み"],
  "Change inside the gates · no extra fare":["在闸机内换乘 · 不另收费","改札内で乗り換え · 追加料金なし"],
  "Tap your card at the gate (and on the way out)":["进出闸机时刷交通卡","改札で交通カードをタッチ（出るときも）"],
  "Tap when boarding at the front, and again at the rear door when getting off (needed for the 30-min transfer discount)":["前门上车刷卡，后门下车也要刷卡（30分钟内换乘优惠需要）","前のドアで乗るときタッチ、降りるとき後ろのドアでもタッチ（30分以内の乗り換え割引に必要）"],
  "Board at the front door; pay cash or scan the on-board QR with Alipay/WeChat Pay":["从前门上车，付现金或用支付宝/微信扫车内二维码","前のドアから乗り、現金かAlipay/WeChat Payで車内QRを読み取ります"],
  "Buy a QR single ticket at the machine, or a 1-day pass in the Busan Metro app (overseas cards OK), and scan the QR at the gate":["在售票机买QR单程票，或在釜山地铁App买1日票（可用境外卡），在闸机扫QR","券売機でQR1回券を買うか、釜山都市鉄道アプリで1日券（海外カード可）を買い、改札でQRをかざします"],
  "No stop data · check a map app":["没有站点资料 · 请用地图App确认","停留所データなし · 地図アプリで確認"],"No direct bus found · check a map app":["没有直达公交 · 请用地图App确认","直通バスなし · 地図アプリで確認"]
});
})();
