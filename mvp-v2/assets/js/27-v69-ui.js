/* v69: 단체석·룸 식당 (인원 5명 이상일 때)
   자료: 2026-12-04 웹 검색으로 본 다이닝코드·식신 페이지의 후기·태그(단체석·룸·단체모임). 공식 좌석표가 아니라 '후기 기준'.
   - 기존 일정 식당 중 단체석 후기가 있는 4곳(GRP_KNOWN): 5명 이상이면 점수 +0.8, 장소에 '👥 단체석 있음(후기)' 표시
   - 새로 찾은 곳(GROUP69): 좌표를 얻을 수 없어(사이트가 자동 접근을 막음) 일정에 넣지 않고, 날마다 그 구의 '단체석 식당' 카드로 보여 줌
     → 카카오맵(한국어)/구글 지도(외국어) 검색 링크 + 출처 링크. 꼭 전화로 확인하라고 적는다 */
(function(){
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const DC="https://www.diningcode.com/profile.php?rid=", SK="https://www.siksinhot.com/P/";
const GRP_KNOWN={
  "수정횟집":["후기: 단체석이 있어요","Reviews: has group seating",DC.replace("profile.php?rid=","list.dc?query=")+"%EB%B6%80%EC%82%B0%EB%82%A8%ED%8F%AC%EB%8F%99+%EB%8B%A8%EC%B2%B4%EB%AA%A8%EC%9E%84"],
  "송도해솥":["후기: 프라이빗룸·단체석",'Reviews: private rooms and group seating',DC+"KWiUbg4lNhEy"],
  "감포횟집":["후기: 룸이 잘 갖춰져 회식에 좋음 · 주말엔 룸이 차기도","Reviews: good rooms for groups · can fill up on weekends",DC+"1DwtDHDIdlYH"],
  "일백풍천민물장어 명지직영점":["후기: 2층 단체룸 최대 14명 · 네이버 예약","Reviews: 2F group room up to 14 · Naver booking",DC+"CiLcJZ1xrUBA"]
};
/* [이름, 종류(ko), 종류(en), 후기 요약(ko), (en), 출처] */
const GROUP69={
"중구":[["큰집","한정식","Korean set meals","독립된 단체석과 룸 · 가족 식사·상견례","Separate group area and private rooms",DC+"aC3Fl7DuwYUq"],
       ["옥생관","중식","Chinese","단체석과 룸이 있어 여럿이 가기 좋음","Group tables and rooms",DC+"WWn3yk3BLXKs"],
       ["개미집 본점","낙곱새","Spicy octopus stew","넓은 매장(약 80평) · 단체는 예약 권장","Large hall · book ahead for groups",DC+"twjmiOLUXNQo"]],
"서구":[],
"동구":[["거북이동네 부산초량점","고깃집","Korean BBQ","룸 24명·단체석 76명 이하 안내(후기)","Rooms up to 24, group area up to 76 (per reviews)",DC+"gGZAKTsjEsYh"],
       ["마당집","오리고기","Duck","내부가 넓어 단체 모임에 맞음","Spacious, suits groups",DC+"gcLk0wrVKk0T"],
       ["더스퀘어 뷔페","한식 뷔페","Korean buffet","최대 90석 · 단체·대관 가능(후기)","Up to 90 seats · groups and buyouts (per reviews)",DC+"93zgok7nDdzT"]],
"영도구":[["삼포식당","횟집","Raw fish","룸 3개 · 단체는 룸 예약","3 rooms · groups book a room",DC+"Hm8qqvf1LK9x"],
         ["엉터리식당","문어·회","Octopus & fish","좌석이 넓어 단체 모임에 좋다는 후기(룸은 미확인)","Roomy seating for groups (rooms unconfirmed)",DC+"qXGOvQT9mWA0"]],
"부산진구":[["서면집","오리고기","Duck","2층에 큰 방 여러 개","Several large rooms upstairs",DC+"NHy9rZYxoNPd"],
          ["교동면옥 부산서면점","냉면·육전","Cold noodles","넓은 단체 좌석","Large group seating",DC+"oOYcSHRhJekH"]],
"동래구":[["등불","한우 참숯","Charcoal beef","단체석과 개별룸 2개 · 예약·주차","Group area and two private rooms · booking, parking",DC+"fki9Iw6Tfl2C"],
         ["쿠우쿠우 부산동래점","초밥 뷔페","Sushi buffet","8인 룸부터 대형 단체룸 · 예약제(후기, 다소 오래됨)","Rooms from 8 up to large halls · reservation (older reviews)",DC+"Bqrow0ZopEey"],
         ["동래별장","한식","Korean","단체석·프라이빗 룸 언급(오래된 정보)","Group seating & private rooms mentioned (older info)",SK+"265182"]],
"남구":[["궁중해물탕 조씨집","해물탕·회","Seafood stew & fish","홀·방 구분, 좌식·단체 테이블 · 단체석·예약","Hall and rooms, floor & group tables",SK+"383560"],
       ["가얏골감자탕 용호점","감자탕","Pork bone stew","룸 4개 · 단체석 약 100석(후기)","4 rooms · ~100 group seats (per reviews)",DC+"ggI0VpUrVtTd"],
       ["동산횟집","횟집","Raw fish","6인 테이블 룸 · 단체석","Rooms with 6-seat tables · group seating",DC+"iyQzLb0XBOVM"]],
"북구":[["사랑도횟집","횟집","Raw fish","4~12인 룸 여러 개 · 넓은 홀","Rooms for 4–12 · large hall",DC+"M4FtKGeWPKdD"],
       ["리산옥 화명본점","중식","Chinese","개별룸 · 단체·가족 모임","Private rooms for groups",DC+"e8cYWvnOPbWt"],
       ["외식일번가 덕천점","소고기","Beef BBQ","룸과 넓은 홀 · 전용 주차장","Rooms, big hall, parking",DC+"ZDnQeSqgHGN4"]],
"해운대구":[["해운마루","물회·횟집","Raw fish","개별 룸 여러 개 · 단체석 120석 예약 가능(후기)","Many rooms · groups up to 120 (per reviews)",DC+"O5WBYgiSZ4qd"],
          ["해운대횟집","횟집","Raw fish","매우 넓음 · 대형룸","Very large · big rooms",DC+"QJly8TrbUtJi"],
          ["배비장보쌈 해운대점","보쌈·한정식","Bossam","단체석 · 넓은 주차장","Group seating · big car park",DC+"VMT21WRNKQDS"]],
"사하구":[["다대횟집","횟집","Raw fish","2층 좌식 · 단체석과 룸","2F floor seating · group area and rooms",DC+"t8eOzDJd4qGm"],
         ["길세이로무시 다대포점","편백찜","Steamed hot pot","룸 중심 · 단체 소규모 행사 가능","Mostly rooms · small events",DC+"hYmB0W3V9Umr"],
         ["다대포 돌짜장","중식","Chinese","단체룸 · 해변 보이는 창","Group rooms · beach view",DC+"IbRoxb9rZkSK"]],
"금정구":[["금정한정식","한정식","Korean set meals","룸 · 단체룸 예약","Rooms · group bookings",DC+"oIwc4hrXd8Fw"],
         ["본중식","중식","Chinese","소규모 룸부터 단체룸까지","Small to large rooms",DC+"qWinDhahtguq"],
         ["금정어가","장어구이","Grilled eel","2층 프라이빗 룸 · 회식·가족","Private rooms upstairs",DC+"CaGjP0CM8YQY"]],
"강서구":[["정석집 명지점","소고기·삼겹살","Korean BBQ","2층 단체룸 · 지하주차 무료","Group room upstairs · free parking",DC+"lcs0zni2h5Ru"],
         ["우적 명지점","한우","Beef","프라이빗 4인석·단체석 룸","Private 4-seat booths, group rooms",DC+"m6mk9TWGqwEb"],
         ["명륜진사갈비 부산명지점","돼지갈비","Pork ribs","단체석 · 주차 · 유아의자","Group seating · parking · high chairs",DC+"M1OfrZpQBWuX"]],
"연제구":[["고기와집","소고기","Beef BBQ","룸 4~16명 · 큰 공간 50~60명(후기)","Rooms for 4–16, hall for 50–60 (per reviews)",DC+"mqiraFfnSY5r"],
         ["린선다이닝 연산점","중식","Chinese","룸 4~13명 · 단체석 최대 50명","Rooms 4–13 · up to 50",DC+"uCS5JyrAFNr1"],
         ["맛나감자탕 연산","감자탕","Pork bone stew","단체석·룸·놀이방 · 전용 주차","Group seats, rooms, kids' room, parking",DC+"ME3RxmoQ9GOI"]],
"수영구":[["뉴부산횟집","횟집","Raw fish","태그: 단체모임·룸식·예약 · 2층 룸","Tags: group dining, rooms, booking",DC+"voSR3Yl7f2JI"],
         ["금랑횟집","횟집","Raw fish","단체석·개별룸 · 광안대교 보이는 창","Group seating, private rooms, bridge view",SK+"396456"],
         ["행복한횟집","횟집","Raw fish","룸식당 · 광안대교 앞","Room restaurant facing the bridge",DC+"t6qfs4TNOwxV"]],
"사상구":[["홍유단 사상점","중식","Chinese","2·3층 룸 · 48석·100석 규모","Rooms on 2F–3F · 48 and 100 seats",DC+"BwDrFLhEKFgS"],
         ["사상고엔","일식","Japanese","룸 · 문을 열면 큰 방","Rooms that open into a larger space",DC+"rz6C7TZGQNwR"],
         ["사상이층오리집","오리고기","Duck","개별룸·단체 테이블","Private rooms, group tables",SK+"1563581"]]
};
const big=()=>{ try{ return window.partyTotal()>=5; }catch(e){ return false; } };
const mapLink=n=>state.lang==="ko"?`https://map.kakao.com/?q=${encodeURIComponent("부산 "+n)}`:`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n+" 부산")}`;

/* 기존 식당 점수 */
const _fs=foodScore;
foodScore=function(r,kind,ctx,pref){ let s=_fs.apply(this,arguments); try{ if(kind==="food"&&big()&&GRP_KNOWN[r.name]) s+=0.8; }catch(e){} return s; };
/* 나눠 먹기 경고 문구에 카드 안내를 덧붙임 */
const _bt=window.buildTrip;
window.buildTrip=function(home,ctx){
  const trip=_bt.apply(this,arguments);
  try{ if(big()) trip.forEach(d=>(d.items||[]).forEach(it=>{ if(it.kind!=="meal") return; const k=GRP_KNOWN[it.q||it.name];
    if(!k&&(GROUP69[d.gu]||[]).length) it.warn=(it.warn||[]).map(w=>/^👥/.test(w)?w+M(" · 아래 '단체석 식당' 카드도 보세요"," · See the group-seating card below"," · 也可看下方的团体座位卡片"," · 下の団体席カードも見てね"):w);
    if(k){ it.warn=(it.warn||[]).filter(w=>!/^👥/.test(w)); it.warn.unshift(M(`👥 단체석 있음 · ${k[0]} · 그래도 미리 전화해 주세요`,`👥 Group seating · ${k[1]} · still call ahead`,`👥 有团体座位 · ${k[1]} · 仍请提前打电话`,`👥 団体席あり · ${k[1]} · 念のため事前に電話を`)); }
  })); }catch(e){ console.error(e); }
  return trip;
};

function card(gu,n){
  const list=GROUP69[gu]||[]; if(!list.length) return "";
  return `<div class="gr69-h"><b>👥 ${E(M(`${n}명이 함께 앉기 좋은 ${GN(gu)} 식당`,`Places in ${GN(gu)} that seat ${n} together`,`${GN(gu)}适合${n}人同坐的餐厅`,`${GN(gu)}で${n}人一緒に座れるお店`))}</b><span>${E(M("일정 식당 대신 골라도 돼요","Swap in for a meal if you like","可替换行程中的餐厅","予定のお店の代わりにどうぞ"))}</span></div>
  <ul>${list.map(([nm,ck,ce,nk,ne,src])=>`<li><b>${E(nm)}<small>${E(M(ck,ce))}</small></b><p>${E(M(nk,ne))}</p><div class="ln"><a href="${E(mapLink(nm))}" target="_blank" rel="noopener">📍 ${E(M("카카오맵에서 보기","Google Maps","谷歌地图","Googleマップ"))} ↗</a><a href="${E(src)}" target="_blank" rel="noopener">${E(M("후기 출처","Source","来源","出典"))} ↗</a></div></li>`).join("")}</ul>
  <p class="gr69-foot">${E(M("다이닝코드·식신 후기·태그 기준(2026-12-04 확인)이라 좌석·룸 크기는 바뀌었을 수 있어요. 가기 전에 꼭 전화로 인원과 자리를 확인하세요.","Based on DiningCode / Siksin reviews and tags (checked 2026-12-04); seating may have changed. Always call ahead with your group size.","依据DiningCode、食神的评论和标签（2026-12-04确认），座位可能有变。请务必提前打电话确认人数和座位。","DiningCode・食神の口コミとタグ（2026-12-04確認）に基づくため、席は変わっている場合があります。必ず事前に電話で人数と席を確認してね。"))}</p>`;
}
function deco(){
  const plan=document.getElementById("plan"); if(!plan) return;
  const on=big(), n=on?window.partyTotal():0;
  plan.querySelectorAll(".days article.day").forEach(a=>{
    let c=a.querySelector(":scope > .gr69");
    if(!on){ if(c) c.remove(); return; }
    const mm=a.querySelector("[data-mm]"), gu=mm?(mm.dataset.mm.split("|")[1]||""):"";
    const h=card(gu,n)+"|"+state.lang;
    if(!h.startsWith("|")){ if(!c){ c=document.createElement("section"); c.className="gr69"; const body=a.querySelector(".day-body"); body?body.after(c):a.appendChild(c); }
      if(c._h!==h){ c._h=h; c.innerHTML=card(gu,n); } }
    else if(c) c.remove();
  });
}
let raf=0; const sched=()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; try{ deco(); }catch(e){ console.error(e); } }); };
new MutationObserver(muts=>{ if(muts.every(m=>m.target.closest&&m.target.closest(".gr69"))) return; sched(); }).observe(document.getElementById("route-view")||document.body,{childList:true,subtree:true});
sched();
})();
