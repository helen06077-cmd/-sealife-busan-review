/* 어데GO 앱 층(v97~): 초안 화면을 그대로 쓰고, 앱에 필요한 것만 더한다.
   - 하단 탭: 경로 · 지도 · 뜨는 곳 · 여행 기록 · 도움   (원래 위쪽 '경로로 보기/지도로 보기/요즘 뜨는 곳' 줄은 하단 탭이 대신한다)
   - 여행 기록은 앱 안의 한 화면으로 열고, 그 위에도 하단 탭이 보인다
   - 공유: 휴대폰 공유 창(카카오톡 · 인스타그램 …)과 사진 저장을 안드로이드 쪽(AdeApp)으로 잇는다
   - 끊김 줄이기: 안 보이는 장식 움직임(구름 · 해 · 물결 · 갈매기)은 멈춰 둔다. 보이는 모양은 바꾸지 않는다
   window.AdeApp = 안드로이드 손잡이. 브라우저에서 열면 없다. */
(function(){
"use strict";
const $=id=>document.getElementById(id), B=document.body, N=window.AdeApp||null, H=document.documentElement;
const M=(ko,en,zh,ja)=>state.lang==="zh"?zh:state.lang==="ja"?ja:state.lang==="en"?en:ko;
const ls=(k,v)=>{ try{ if(v===undefined) return localStorage.getItem(k); localStorage.setItem(k,v); }catch(e){} return null; };
const VIEWS=["route","map","hot"], nav=$("a-tabs"), dlg=$("triplog-dlg"), intro=$("intro");

/* ---------- 하단 탭 ---------- */
const TABS=[["route","🗺️",()=>M("경로","Route","路线","ルート")],["map","📍",()=>M("지도","Map","地图","地図")],
  ["hot","🔥",()=>M("뜨는 곳","Trending","热门","人気")],["log","📒",()=>M("여행 기록","Trip log","旅行记录","旅の記録")]];   /* v104: '도움' 화면은 팀 평가로 뺐다 */
let cur="route", want=false; const pos={};
function paintTabs(){
  const on=dlg.open?"log":cur;
  nav.innerHTML=TABS.map(([k,ic,t])=>`<button type="button" data-t="${k}"${on===k?' aria-current="page"':""}><i aria-hidden="true">${ic}</i><span>${t()}</span></button>`).join("");
}
function show(t){   /* 화면 하나를 보이게(원래 탭을 누르는 대신 그 결과만 맞춘다) */
  if(cur===t) return;
  pos[cur]=scrollY; cur=t; B.dataset.tab=t; paintTabs();
  B.classList.toggle("a-wz-on",t==="route"&&wzSt>0);
  scrollTo(0,t==="map"?0:pos[t]||0); calm();
}
function go(t){
  if(t==="log"){ openLog(); return; }
  if(dlg.open){ closeLog(()=>go(t)); return; }
  if(VIEWS.includes(t)){ want=true; $(t+"-tab").click(); want=false; }
  show(t);
  if(t==="map"){ const m=window.ADG_LOC&&ADG_LOC.map(); if(m) setTimeout(()=>m.invalidateSize(),60); }
}
nav.addEventListener("click",e=>{ const b=e.target.closest("[data-t]"); if(!b) return;
  const t=b.dataset.t;
  if(t===(dlg.open?"log":cur)){ (dlg.open?dlg:window).scrollTo({top:0,behavior:"smooth"}); return; }
  go(t); });
/* 다른 기능이 화면을 바꾸면(일정 → '지도에서 길 따라가기' 등) 하단 탭도 따라간다 */
const ob=new MutationObserver(()=>{ if(want) return; const v=VIEWS.find(x=>!$(x+"-view").hidden); if(v&&v!==cur) show(v); });
VIEWS.forEach(v=>ob.observe($(v+"-view"),{attributes:true,attributeFilter:["hidden"]}));

/* ---------- 여행 기록: 앱 안의 한 화면 + 하단 탭 ---------- */
function openLog(){ if(!dlg.open) $("triplog-btn").click(); }
function closeLog(then){
  const x=dlg.querySelector('.tl-pbar [data-tl="close"]');
  if(x) x.click(); else dlg.close();
  /* 원래 코드는 기록(history)을 되돌린 뒤 닫는다 → 닫힘을 기다렸다가 다음 일 */
  let n=0; const w=()=>{ if(!dlg.open||++n>40){ if(dlg.open) dlg.close(); then&&then(); } else setTimeout(w,25); }; w();
}
new MutationObserver(()=>{
  if(dlg.open){ dlg.appendChild(nav); H.classList.add("a-log"); roomRoll(); setTimeout(paintRoom,50); }
  else{ B.appendChild(nav); H.classList.remove("a-log"); }
  paintTabs(); calm();
}).observe(dlg,{attributes:true,attributeFilter:["open"]});

let rt=0; new MutationObserver(()=>{ if(!dlg.open) return; clearTimeout(rt); rt=setTimeout(()=>{ const sc=dlg.querySelector(".cy53-scene"); if(sc&&sc.classList.contains("a-photo")!==(roomPick>0)) paintRoom(); },80); }).observe(dlg,{childList:true,subtree:true});

/* ---------- 공유: 휴대폰 공유 창 · 사진 저장 ---------- */
if(N&&N.share){
  const inApp=u=>!u||/appassets\.androidplatform\.net/.test(u);
  /* 받은 사람은 앱 안 주소를 열 수 없다 → 링크 대신 기록 코드(AGO1:…)를 붙여 보낸다. 친구가 '기록장'에 붙여 넣으면 같은 일정이 보인다 */
  const codeOf=u=>{ const m=/#post=([\w-]+)/.exec(u||""); if(!m) return ""; try{ let s=m[1].replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="=";
    const o=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))); return o&&o.c||""; }catch(e){ return ""; } };
  const b64=blob=>new Promise((ok,no)=>{ const r=new FileReader(); r.onload=()=>ok(String(r.result).split(",")[1]); r.onerror=no; r.readAsDataURL(blob); });
  navigator.share=async d=>{
    d=d||{};
    if(d.files&&d.files.length){ N.shareImage(await b64(d.files[0]),d.title||"어데GO"); return; }
    const code=codeOf(d.url);
    const text=[d.title,d.text,inApp(d.url)?"":d.url,code?M("기록 코드","Trip code","记录代码","記録コード")+": "+code:"","#어데GO #부산여행"].filter(Boolean).join("\n");
    N.share(d.title||"어데GO",text);
  };
  navigator.canShare=()=>true;
}
/* 공유 창에서 앱 안 주소(남이 못 여는 링크)는 보여 주지 않는다 */
H.classList.add("a-noUrl");

/* ---------- 끊김 줄이기: 안 보이는 장식 움직임 멈추기 ---------- */
const DECO=".v25-sun,.v25-cloud,.v25-waves,.p64-sun,.p64-gull,.p64-hero svg";
function calm(){   /* 지도 · 여행 기록 · 도움 화면은 배경을 덮으므로 뒤의 움직임을 멈춘다 */
  H.classList.toggle("a-still",dlg.open||cur==="map");
}
const io=new IntersectionObserver(es=>es.forEach(e=>e.target.classList.toggle("a-off",!e.isIntersecting)));
const watch=()=>document.querySelectorAll(DECO).forEach(el=>{ if(!el.dataset.aw){ el.dataset.aw=1; io.observe(el); } });
let wt=0; new MutationObserver(()=>{ clearTimeout(wt); wt=setTimeout(()=>{ [watch,paintCards,paintSum,paintRoute].forEach(f=>{ try{ f(); }catch(e){ console.error("paint",e); } }); if(wzSt===4) wzPaint(); },120); }).observe($("route-view"),{childList:true,subtree:true});
document.addEventListener("visibilitychange",()=>H.classList.toggle("a-bg",document.hidden));

function setLang(l){ const b=document.querySelector(`#lang-top [data-v="${l}"]`); if(b) b.click(); }
["lang","lang-top"].forEach(id=>$(id)&&$(id).addEventListener("click",()=>setTimeout(()=>{ paintTabs(); paintCards(); paintSum(); paintRoute(); paintRoom(); })));

/* ---------- 처음 화면 배경: 부산 풍경 (v104 팀 의견: 파란 지붕 집 · 이름 없는 빌딩이라 부산 같지 않았음) ----------
   왼쪽 감천문화마을 계단식 집 · 그 위 부산타워, 가운데 광안대교, 오른쪽 해운대 엘시티 · 마린시티. 글자 · 간판은 넣지 않는다.
   폰에서는 1600 폭 그림의 가운데(x 약 570~1030)만 보이므로 랜드마크를 그 안에 모은다 */
function paintIntroBg(){
  const sv=document.querySelector("#intro .adg-scene>svg"), br=sv&&sv.querySelector(".adg-bridge"); if(!br||sv.querySelector(".a-bg")) return;
  const C=["#f6b9a6","#fbe3a1","#a9dcd4","#bcdff0","#fffaf0","#f4cf9b","#c9e3b4"];
  /* 감천: 아래에서 위로 다섯 줄. 납작한 지붕 · 작은 창 · 파란 물탱크 */
  const rows=[[604,470,700,38,30],[577,478,690,36,28],[551,490,676,34,27],[526,508,662,32,26],[502,530,648,30,24]]; let town="", k=0;
  rows.slice().reverse().forEach(([y,x0,x1,w,h],r)=>{ for(let x=x0+(r%2?10:0);x+w<=x1;x+=w+1,k++){ const up=(k*7)%3*3, H=h+up, c=C[(k*3+r*2)%C.length];
    town+=`<rect x="${x}" y="${y-H}" width="${w}" height="${H+6}" rx="2.5" fill="${c}"/><path class="w" d="M${x+7} ${y-H+10}h6v7h-6z M${x+w-14} ${y-H+10}h6v7h-6z"/>`;
    if(k%4===1) town+=`<rect class="tank" x="${x+w/2-5}" y="${y-H-8}" width="10" height="8" rx="3"/>`; } });
  /* 광안대교: 주탑 둘(x 688 · 900), 큰 줄은 포물선, 세로 줄은 큰 줄 높이에 맞춘다 */
  const T1=688, T2=900, top=414, dk=562, sag=528, cab=x=>x<T1?top+(dk-6-top)*Math.pow((T1-x)/250,1.35):x>T2?top+(dk-6-top)*Math.pow((x-T2)/250,1.35):sag-(sag-top)*Math.pow((x-794)/106,2);
  let line="", hang=""; for(let x=440;x<=1160;x+=10) line+=(line?"L":"M")+x+" "+cab(x).toFixed(1); for(let x=456;x<1150;x+=18) if(Math.abs(x-T1)>8&&Math.abs(x-T2)>8) hang+=`M${x} ${cab(x).toFixed(1)}V${dk}`;
  let truss=""; for(let x=-20;x<1620;x+=22) truss+=`M${x} ${dk+18}L${x+11} ${dk+5}L${x+22} ${dk+18}`;
  const tower=x=>`<path class="o" d="M${x-11} 622V${top-10} M${x+11} 622V${top-10} M${x-11} ${top+6}H${x+11} M${x-11} ${top+52}H${x+11} M${x-11} ${top+100}H${x+11}"/><path class="i" d="M${x-11} 622V${top-10} M${x+11} 622V${top-10} M${x-11} ${top+6}H${x+11} M${x-11} ${top+52}H${x+11} M${x-11} ${top+100}H${x+11}"/>`;
  const win=(x0,x1,y0,y1)=>{ let d=""; for(let y=y0;y<y1;y+=13) d+=`M${x0} ${y}H${x1}`; return `<path class="g" d="${d}"/>`; };
  br.insertAdjacentHTML("beforebegin",`<g class="a-bg" aria-hidden="true">
   <path class="a-mt2" d="M-20 610 L-20 520 Q160 440 330 500 Q470 430 610 470 Q740 500 860 476 Q980 430 1110 490 Q1290 430 1440 500 L1620 470 V610Z"/>
   <path class="a-mt" d="M-20 612 V560 Q200 500 420 520 Q470 470 560 452 Q640 440 690 500 Q740 560 850 572 L1620 560 V612Z"/>
   <g class="a-ptower"><path d="M606 470 L610 398 H622 L626 470Z"/><path d="M598 398 Q616 408 634 398 L631 382 H601Z"/><path d="M603 382 Q616 366 629 382Z" class="r"/><path d="M616 372V350"/></g>
   <g class="a-town">${town}</g>
   <g class="a-city" transform="translate(-10)">
    <path d="M936 606 V470 L962 458 V606Z"/>${win(942,956,482,600)}
    <path d="M966 606 V400 Q974 372 996 366 V606Z"/>${win(973,990,412,600)}
    <path d="M1000 606 V424 Q1008 400 1028 394 V606Z"/>${win(1007,1022,436,600)}
    <path d="M1032 606 V452 Q1040 432 1058 428 V606Z"/>${win(1038,1052,464,600)}
    <path d="M1064 606 V500 L1092 490 V606Z M1096 606 V530 H1124 V606Z M1130 606 V510 L1156 500 V606Z"/>
   </g>
   <g class="a-gwangan"><path class="hang" d="${hang}"/><path class="o c" d="${line}"/><path class="i c" d="${line}"/>${tower(T1)}${tower(T2)}
    <rect class="dk" x="-30" y="${dk}" width="1660" height="22" rx="3"/><path class="tr" d="${truss}"/>
    <path class="pier" d="M520 584V622 M600 584V622 M1000 584V622 M1080 584V622"/></g>
   <rect x="-20" y="604" width="1640" height="40" fill="#6cc0d8"/><path class="shine" d="M586 622h34M660 616h26M900 618h40M968 628h44M760 612h30"/>
  </g>`);
}

/* ---------- 미니홈피 미니룸: 초안 v98과 같이, 미니홈피를 열 때마다 그림 하나를 뽑는다 ----------
   0 = 원래 그림(바다 + 캐릭터 3마리), 1~6 = 미니룸 사진(web/img b0~b5, v98의 jiwon/miniroom 사진). 바로 전에 나온 것은 다시 안 나오게(busanRoomLast) */
const BAN=["m/fa72c74e02ece8.webp","m/fd9fd95762143a.webp","m/b9c7b48f57298a.webp","m/d8d7a4b2fcb8b4.webp","m/2acaaeeaab6763.webp","m/ae192eed5973ad.webp"];
let roomPick=-1;
function roomRoll(){ let last=-1; const v=ls("busanRoomLast"); if(v!==null) last=+v;
  let n=Math.floor(Math.random()*(BAN.length+1)); if(n===last) n=(n+1+Math.floor(Math.random()*BAN.length))%(BAN.length+1);
  roomPick=n; ls("busanRoomLast",String(n)); }
function paintRoom(){
  const sc=dlg.open&&dlg.querySelector(".cy53-scene"); if(!sc) return;
  if(roomPick<0) roomRoll();
  const on=roomPick>0;
  sc.classList.toggle("a-photo",on);
  sc.style.backgroundImage=on?`url("${BAN[roomPick-1]}")`:"";
}

/* ---------- 3번 칸: 대표 코스 카드(구를 몰라도 고르기) — 장소 → 추천 이유 → 이동 정보 → 상세보기 ---------- */
const L4=a=>M(a[0],a[1],a[2],a[3]);
const WALK=[0,["걷기 가벼움","Light walking","步行轻松","徒歩は軽め"],["걷기 보통","Some walking","步行适中","徒歩はふつう"],["걷기 많음","Lots of walking","步行较多","徒歩が多め"]];
const CC=[
 {g:"수영구",p:"F1963",t:["광안리 바다 · 야경 코스","Gwangalli beach & night view","广安里海滩 · 夜景","広安里の海と夜景"],
  h:["F1963","F1963","F1963","F1963"],
  w:["1963년 와이어 공장을 고친 문화공간이에요. 서점 · 카페 · 전시를 한곳에서, 비 와도 좋아요.","A 1963 wire factory turned culture space: bookstore, café and exhibits in one place. Good on rainy days.","由1963年的钢丝工厂改造的文化空间，书店、咖啡馆、展览都在一处，下雨天也适合。","1963年のワイヤー工場を改装した文化空間。書店・カフェ・展示が一か所に。雨の日にも。"],
  wl:1, mv:["버스 · 지하철","Bus · subway","公交 · 地铁","バス・地下鉄"], also:["광안리해수욕장","도모헌","영화의전당"]},
 {g:"해운대구",p:"부산요트경기장",t:["해운대 해변 산책 코스","Haeundae beach walk","海云台海边散步","海雲台ビーチ散歩"],
  h:["부산요트경기장","Busan Yachting Center","釜山游艇赛场","釜山ヨット競技場"],
  w:["1988 올림픽 요트 경기가 열린 항구예요. 요트를 타면 바다에서 광안대교를 볼 수 있어요.","The harbor that hosted the 1988 Olympic sailing races. Take a yacht to see Gwangan Bridge from the sea.","1988年奥运会帆船比赛的举办地。乘游艇可以在海上欣赏广安大桥。","1988年五輪のヨット競技が行われた港。ヨットに乗れば海から広安大橋が見えます。"],
  wl:2, mv:["걷기 · 버스","Walk · bus","步行 · 公交","徒歩・バス"], also:["해운대해수욕장","SEA LIFE 부산아쿠아리움","영화의전당"]},
 {g:"영도구",p:"피아크",t:["영도 바다 절벽 코스","Yeongdo sea cliffs","影岛海崖","影島の海と断崖"],
  h:["피아크","P.ARK","P.ARK","P.ARK"],
  w:["항구 바로 앞 큰 카페 · 베이커리예요. 배가 오가는 바다를 보며 쉬어 가요.","A big waterfront café and bakery. Rest while ships come and go.","港口边的大型咖啡馆兼面包店，看着来往的船只歇一歇。","港のすぐ前の大きなカフェ・ベーカリー。行き交う船を眺めてひと休み。"],
  wl:1, mv:["버스 · 택시","Bus · taxi","公交 · 出租车","バス・タクシー"], also:["태종대","아르떼뮤지엄부산"]},
 {g:"서구",p:"암남공원",t:["송도 바다 · 케이블카 코스","Songdo beach & cable car","松岛海滩 · 缆车","松島ビーチとケーブルカー"],
  h:["암남공원","Amnam Park","岩南公园","岩南公園"],
  w:["송도 옆 바닷가 절벽 공원이에요. 송도용궁구름다리로 바다 위를 걸어요.","A cliffside park next to Songdo. Walk over the sea on the Yonggung suspension bridge.","松岛旁的海边悬崖公园，走上龙宫云桥在海上漫步。","松島の隣の海辺の断崖公園。龍宮雲の橋で海の上を歩けます。"],
  wl:1, mv:["버스 · 걷기","Bus · walk","公交 · 步行","バス・徒歩"], also:["송도해수욕장","부산타워(다이아몬드타워) 전망대"]},
 {g:"기장군",p:"국립부산과학관",t:["바닷가 절 해동용궁사 코스","Seaside temple Haedong Yonggungsa","海边寺庙 海东龙宫寺","海辺の寺 海東龍宮寺"],
  h:["국립부산과학관","National Science Museum","国立釜山科学馆","国立釜山科学館"],
  w:["우주 · 교통 · 에너지를 직접 해 보는 큰 과학관이에요. 가족 여행 · 비 오는 날에 좋아요.","A big hands-on science museum: space, transport and energy. Great for families and rainy days.","可以亲身体验宇宙、交通、能源的大型科学馆，适合家庭和雨天。","宇宙・交通・エネルギーを体験できる大きな科学館。家族旅行や雨の日に。"],
  wl:3, mv:["걷기 위주 · 한 구간 30분 넘음","Mostly walking · one leg over 30 min","以步行为主 · 有一段超过30分钟","徒歩中心・30分を超える区間あり"], also:["해동용궁사"]}];
const photo=n=>{ try{ const d=document.createElement("div"); d.innerHTML=window.photoHTML?photoHTML({name:n}):""; const i=d.querySelector("img"), c=d.querySelector("figcaption"); return i?{src:i.getAttribute("src"),cap:c?c.innerHTML:""}:null; }catch(e){ return null; } };
const P64=$("plan64"); let guOpen=false;
const guBtn=g=>P64&&P64.querySelector(`.p64-gu [data-g="${g}"]`);
function paintCards(){
  const gu=P64&&P64.querySelector(".p64-gu"); if(!gu) return;
  const card=gu.closest(".p64-card");
  let box=card.querySelector("#a-cc");
  if(!box){ box=document.createElement("div"); box.id="a-cc"; gu.before(box);
    const tg=document.createElement("button"); tg.type="button"; tg.className="a-gutog"; gu.before(tg);
    box.addEventListener("click",e=>{ const c=e.target.closest("[data-cg]"); if(!c) return; const b=guBtn(c.dataset.cg); if(b) b.click(); wzReslot(); setTimeout(paintCards,30); });
    tg.addEventListener("click",()=>{ guOpen=!guOpen; paintCards(); }); }
  const on=g=>{ const b=guBtn(g); return !!b&&b.getAttribute("aria-pressed")==="true"; };
  const key=state.lang+CC.map(c=>on(c.g)?1:0).join("");
  if(box.dataset.k!==key){ box.dataset.k=key;
    box.innerHTML=`<p class="a-cc-h">${M("구를 몰라도 괜찮아요. 마음에 드는 코스를 고르세요","No need to know the districts. Pick a course you like","不知道区也没关系，选一条喜欢的路线吧","区を知らなくても大丈夫。気になるコースを選んでください")}</p><div class="a-cc-row">${CC.map(c=>{ const b=guBtn(c.g), nm=b&&b.querySelector(".nm")?b.querySelector(".nm").textContent:c.g, ph=photo(c.p), sel=on(c.g);
      return `<article class="a-cc${sel?" on":""}" data-cg="${c.g}" role="button" tabindex="0" aria-pressed="${sel}">
       ${ph?`<img src="${ph.src}" alt="" loading="lazy">`:""}
       <div class="a-cc-b">
        <p class="a-cc-k">${L4(c.t)}</p>
        <h4 class="a-cc-p"><span>★ ${L4(c.h)}</span><em>${nm}</em></h4>
        <p class="a-cc-w">${L4(c.w)}</p>
        <p class="a-cc-m">🚶 ${L4(WALK[c.wl])} · ${L4(c.mv)}</p>
        <details class="a-cc-d"><summary>${M("상세보기","Details","详情","詳しく")}</summary>
         <p>${M("자주 함께 들르는 곳","Often paired with","常一起去的地方","よく一緒に回る場所")}: ${c.also.join(" · ")}</p>
         <p class="a-cc-s">${M("같이 가는 사람 · 날짜에 따라 장소가 조금 달라져요.","Stops change a little with who you travel with and the date.","地点会因同行者和日期略有不同。","同行者や日付で場所が少し変わります。")}</p>
         ${ph&&ph.cap?`<p class="a-cc-c">${ph.cap}</p>`:""}</details>
        <button type="button" class="a-cc-ok" data-cg="${c.g}" aria-pressed="${sel}">${sel?"✓ "+M("골랐어요","Selected","已选择","選択中"):M("이 코스로","Choose this","选这条","このコースで")}</button>
       </div></article>`; }).join("")}</div>`; }
  let other=[...gu.querySelectorAll("[data-g]")].some(b=>b.getAttribute("aria-pressed")==="true"&&!CC.some(c=>c.g===b.dataset.g));
  try{ const sb=wzSt===3&&wzSlots().length>1?wzSlots()[wzDay]:null;   /* 날마다 고르는 단계: 그날 고른 구가 코스에 없을 때만 구 목록을 편다 */
    if(sb) other=!!wzArtsGu(sb)&&![...box.querySelectorAll(".a-cc-p em")].some(e=>e.textContent.trim()===tx(sb,"b")); }catch(e){}
  const open=guOpen||other;
  card.classList.toggle("a-guclosed",!open);
  const tt=(open?"▴ ":"▾ ")+M("구로 직접 고르기 (16곳)","Pick a district yourself (16)","自己选区（16个）","区を自分で選ぶ（16）"), tg=card.querySelector(".a-gutog");
  if(tg.textContent!==tt) tg.textContent=tt;
}

/* ---------- 경로 화면 줄이기: 한 화면에는 지금 판단할 정보와 다음 행동만 ----------
   장소 카드 = 장소(시간 · 이름) → 추천 이유(한 줄) → 이동 정보(수단 · 시간) → 상세보기(확인 정보 · 플랜 B · 버스 번호 · 다른 방법)
   일정 전체에 한 번 나오는 것(비교 · 미니 지도 · 하루 합계 · 계절 비교)은 숨기고, 고치기 기능은 '일정 바꾸기' 안으로 */
function paintRoute(){
  const rv=$("route-view"); if(!rv) return;
  rv.querySelectorAll("ol.line>li:not([data-a])").forEach(li=>{
    li.dataset.a=1;
    const keep=new Set([...li.children].filter(c=>c.matches(".dot,.li-head,.sub,.leg2,figure,.ph,img")));
    const d=document.createElement("details"); d.className="a-more";
    d.innerHTML=`<summary>${M("상세보기","Details","详情","詳しく")}</summary><div class="a-more-b"></div>`;
    const body=d.firstElementChild.nextElementSibling;
    [...li.children].forEach(c=>{ if(!keep.has(c)) body.appendChild(c); });
    const lg=li.querySelector(".leg2");
    if(lg) lg.querySelectorAll(":scope>.leg-detail,:scope>.leg-more").forEach(x=>body.appendChild(x));
    if(body.children.length) li.appendChild(d);
  });
  /* v101 카드형: 장소마다 카드 하나, 이동(수단 · 시간)은 카드 사이 얇은 줄로 뺀다. 직선 거리는 숨김(CSS) */
  /*   li 수 · li 안 .leg2를 세는 다른 기능(번호 · 몇 곳 · 한눈에)이 있어 li는 그대로 두고, 이동(.leg2)만 빼고 나머지를 카드 div로 감싼다 */
  rv.querySelectorAll("ol.line>li[data-a]:not([data-c])").forEach(li=>{
    li.dataset.c=1; const c=document.createElement("div"); c.className="a-pc";
    [...li.children].forEach(x=>{ if(!x.matches(".leg2,.dot")) c.appendChild(x); }); li.prepend(c);
  });
  paintArr();
  rv.querySelectorAll(".day-main:not([data-a])").forEach(m=>{
    const ed=[...m.querySelectorAll(":scope>.lego56,:scope>.rain-bar")]; if(!ed.length) return;
    m.dataset.a=1;
    const d=document.createElement("details"); d.className="a-edit";
    d.innerHTML=`<summary>✏️ ${M("일정 바꾸기 (순서 · 빼기 · 비 올 때)","Change the plan (order · remove · rain)","修改行程（顺序 · 删除 · 下雨）","予定を変える（順番・削除・雨の日）")}</summary>`;
    ed.forEach(x=>d.appendChild(x)); m.prepend(d);
  });
}

/* ---------- v101 도착지(강사님 피드백: 김해공항 · 부산역에 막 내린 여행자) ----------
   '언제 가요?' 칸 아래에서 어디로 도착하는지 고르면, 1일차 맨 위에 '도착' 카드 + 첫 장소까지 가는 법(일정표와 같은 이동 계산 legInfo),
   마지막 날 '귀가'는 그곳으로 돌아가는 길로 바꾼다. 이동 계산이 장소 이름(COORDS)으로 돌아서, 두 곳을 장소로 등록해 둔다. */
const ARR={air:{k:"✈김해공항",c:[35.17191,128.94855],ic:"✈️",n:()=>M("김해공항","Gimhae Airport","金海机场","金海空港")},
  ktx:{k:"🚄부산역",c:[35.11573,129.0399],ic:"🚄",n:()=>M("부산역","Busan Station","釜山站","釜山駅")}};
try{ Object.values(ARR).forEach(a=>{ if(typeof COORDS!=="undefined") COORDS[a.k]=a.c; }); }catch(e){}
const arrNow=()=>{ const v=ls("adgArr"); return ARR[v]?v:""; };   /* v104: '이미 부산에 있어요'는 안 고른 것과 결과가 같아서 뺐다 */
function paintArrPick(){
  const hd=document.querySelector(".hd"), card=hd&&(hd.closest("section,article,.p64-card")||hd.parentElement); if(!card) return;
  let box=$("a-arr"); if(!box){ box=document.createElement("div"); box.id="a-arr"; const qk=card.querySelector(".p64-quick"); qk?qk.after(box):card.appendChild(box);
    box.addEventListener("click",e=>{ const b=e.target.closest("[data-arr]"); if(!b) return; ls("adgArr",arrNow()===b.dataset.arr?"":b.dataset.arr); paintArrPick(); try{ renderPlan(); }catch(x){} }); }
  const v=arrNow(), opt=[["air","✈️",M("김해공항","Gimhae Airport","金海机场","金海空港")],["ktx","🚄",M("부산역 (KTX)","Busan Station (KTX)","釜山站 (KTX)","釜山駅 (KTX)")]];
  const h=`<p class="a-arr-q">${M("어디로 도착해요?","Where do you arrive?","在哪里抵达？","どこに着く？")} <small>${ARR[v]?M("한 번 더 누르면 취소돼요","Tap again to cancel","再点一次取消","もう一度押すと取り消し"):M("선택 · 첫 장소 가는 길 안내","Optional · way to first stop","可选 · 到第一站的路线","任意 · 最初の場所へ案内")}</small></p><div class="a-arr-o">${opt.map(([k,ic,t])=>`<button type="button" data-arr="${k}" aria-pressed="${v===k}"><span aria-hidden="true">${ic}</span>${t}</button>`).join("")}</div>`;
  if(box._h!==h){ box._h=h; box.innerHTML=h; }
}
function legMin(a,b){ try{ const g=legInfo(a,b); if(!g) return null; const r=legPick(g,state.move); return r&&r[1]; }catch(e){ return null; } }
function paintArr(){
  paintArrPick();
  const a=ARR[arrNow()], rv=$("route-view"); if(!rv||typeof CUR_TRIP==="undefined"||!CUR_TRIP.length) return;
  const sig=[arrNow(),state.lang,state.move,CUR_TRIP.map(d=>d.items.map(x=>x.q||x.t).join()).join("/")].join("|");
  if(rv.dataset.arrSig===sig&&(!a||rv.querySelector(".a-arr-start"))) return;   /* 그대로면 다시 그리지 않는다(화면을 바꾸면 이 함수가 또 불린다) */
  rv.dataset.arrSig=sig;
  rv.querySelectorAll(".a-arr-li").forEach(x=>x.remove());
  if(!a) return;
  const days=[...rv.querySelectorAll("article.day")]; if(!days.length) return;
  /* 1일차 맨 위(일정 목록 바로 위): 도착 → 첫 장소 */
  const d0=CUR_TRIP[0], f=d0&&d0.items.find(x=>x.q), ol0=days[0].querySelector("ol.line");
  if(f&&ol0){ const min=legMin(a.k,f.q), t=/^(\d+):(\d+)/.exec(f.t||""); let go="";
    if(min!=null&&t){ const m=+t[1]*60+ +t[2]-Math.round(min)-10; go=`${Math.floor(m/60)}:${String(((m%60)+60)%60).padStart(2,"0")}`; }
    let lg=""; try{ lg=legHTML(a.k,f.q,state.move); }catch(e){}
    const box=document.createElement("div"); box.className="a-arr-li a-arr-start";
    box.innerHTML=`<div class="a-pc"><div class="li-head"><span class="a-arr-ic" aria-hidden="true">${a.ic}</span><span class="nm">${M(`${a.n()} 도착`,`Arrive: ${a.n()}`,`抵达${a.n()}`,`${a.n()}に到着`)}</span></div>${go?`<div class="sub">${M(`첫 장소 ${f.t}에 맞추려면 ${go}쯤 출발해요`,`Leave around ${go} to reach the first stop by ${f.t}`,`想${f.t}到第一站，约${go}出发`,`最初の場所に${f.t}に着くには${go}ごろ出発`)}</div>`:""}</div>${lg}`;
    const det=box.querySelector(".leg-detail"); if(det){ const h=document.createElement("div"); h.className="a-arr-how"; h.appendChild(det); box.querySelector(".a-pc").appendChild(h); }
    box.querySelector(".leg-more")?.remove();
    ol0.before(box); }
  /* 마지막 날 끝: '귀가' → 도착했던 곳으로 (마지막 장소 카드 밑에 가는 길) */
  const dn=CUR_TRIP[CUR_TRIP.length-1], art=days[days.length-1], ol=art&&art.querySelector("ol.line");
  const lastQ=dn&&[...dn.items].reverse().find(x=>x.q&&x.kind!=="stay"), back=ol&&[...ol.querySelectorAll(":scope>li.stay")].pop();
  if(lastQ&&back&&!dn.items[dn.items.length-1].stayGu){
    const nm=back.querySelector(".nm"), sb=back.querySelector(".sub");
    if(nm) nm.textContent=M(`${a.n()}으로`,`Back to ${a.n()}`,`前往${a.n()}`,`${a.n()}へ`);
    if(sb) sb.textContent=M("기차 · 비행기 시각에 맞춰 출발해요","Leave in time for your train or flight","按火车或航班时间出发","列車・飛行機の時刻に合わせて出発");
    const prev=back.previousElementSibling;
    let lg=""; try{ lg=legHTML(lastQ.q,a.k,state.move); }catch(e){}
    if(lg&&prev&&!prev.querySelector(":scope>.leg2")){ const w=document.createElement("div"); w.innerHTML=lg; const l2=w.firstElementChild; l2.classList.add("a-arr-li"); l2.querySelector(".leg-more")?.remove(); l2.querySelector(".leg-detail")?.remove(); prev.appendChild(l2); } }
  else if(lastQ&&ol&&!back&&!dn.items[dn.items.length-1].stayGu){   /* '귀가' 칸이 없는 일정(저녁으로 끝남): 목록 밑에 돌아가는 길 카드 */
    let lg=""; try{ lg=legHTML(lastQ.q,a.k,state.move); }catch(e){}
    const box=document.createElement("div"); box.className="a-arr-li a-arr-start a-arr-end";
    box.innerHTML=`${lg}<div class="a-pc"><div class="li-head"><span class="a-arr-ic" aria-hidden="true">${a.ic}</span><span class="nm">${M(`${a.n()}으로`,`Back to ${a.n()}`,`前往${a.n()}`,`${a.n()}へ`)}</span></div><div class="sub">${M("기차 · 비행기 시각에 맞춰 출발해요","Leave in time for your train or flight","按火车或航班时间出发","列車・飛行機の時刻に合わせて出発")}</div></div>`;
    const det=box.querySelector(".leg-detail"); if(det){ const h=document.createElement("div"); h.className="a-arr-how"; h.appendChild(det); box.querySelector(".a-pc").appendChild(h); }
    box.querySelector(".leg-more")?.remove(); ol.after(box); }
}

/* ---------- v103 결과 자료: 화면 글자를 읽지 않고 일정 자료(CUR_TRIP) · 이동 계산(legInfo · legPick)에서 바로 모은다 ----------
   설계: sunghan/spec/spec-v2.md · result-screen.md. 4단계 결과(wzRes)와 긴 일정의 요약(paintSum)이 이 자료 하나만 쓴다. 일정이 없거나 못 모으면 null */
const fmt=n=>{ const h=Math.floor(n/60), m=n%60; return h?M(`${h}시간${m?` ${m}분`:""}`,`${h} h${m?` ${m} min`:""}`,`${h}小时${m?`${m}分钟`:""}`,`${h}時間${m?`${m}分`:""}`):M(`${m}분`,`${m} min`,`${m}分钟`,`${m}分`); };
const dayLb=i=>M(`${i+1}일차`,`Day ${i+1}`,`第${i+1}天`,`${i+1}日目`);
const dayBase=i=>M(`${i+1}일차 기준`,`Day ${i+1}`,`第${i+1}天`,`${i+1}日目`);
function resLeg(a,b,mv){ const g=legInfo(a,b); if(!g) return null; const r=legPick(g,mv); return r&&r[1]!=null?{mode:r[0],min:r[1]}:null; }
function resDate(i){ if(!state.start) return i?"":M(`${state.month}월`,`Month ${state.month}`,`${state.month}月`,`${state.month}月`); const d=new Date((state.start||new Date().toISOString().slice(0,10))+"T00:00:00"); if(isNaN(d)) throw new Error("날짜를 읽지 못함"); d.setDate(d.getDate()+i); const w=d.getDay(), md=`${d.getMonth()+1}/${d.getDate()}`;
  return M(`${md} (${"일월화수목금토"[w]})`,`${["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][w]} ${md}`,`${md}（周${"日一二三四五六"[w]}）`,`${md}(${"日月火水木金土"[w]})`); }
/* 2027년 1월 입장객 안내: 사용자가 고른 3곳만. 판정 근거는 sunghan/analytics/model_eval.md 6번(2026년 1월 값과 2025년 한 달 평균을 견줌).
   한 달 값이라 그날 붐비는지는 모른다. 그래서 2027년 1월에 가는 날에만 보이고, 날짜를 모르면 보이지 않는다 */
const VISIT_YM="2027-01", VISIT_JAN={"아홉산숲":"less","용두산공원":"less","다이아몬드타워":"less","부산타워 전망대":"less","누리마루 APEC하우스":"same"};   /* 자료 이름은 '용두산공원(부산타워)' */
function visitNote(q,i){
  const k=Object.hasOwn(VISIT_JAN,q)?VISIT_JAN[q]:"", d=new Date((state.start||"")+"T00:00:00"); if(!k||isNaN(d)) return "";
  d.setDate(d.getDate()+i); if(`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}`!==VISIT_YM) return "";
  return k==="less"?M("1월 입장객은 평소 달보다 적은 편이에요 (2026년 1월 값으로 예상)","January is expected to have fewer visitors than an average month (estimate from January 2026)","1月的入场人数比平时的月份偏少（按2026年1月数据预计）","1月の入場者数は普段の月より少なめです（2026年1月の値から予想）")
    :M("1월 입장객은 평소 달과 비슷해요 (2026년 1월 값으로 예상)","January is expected to have about as many visitors as an average month (estimate from January 2026)","1月的入场人数与平时的月份差不多（按2026年1月数据预计）","1月の入場者数は普段の月と同じくらいです（2026年1月の値から予想）");
}
function resultModel(){
  if(/[?&]empty=1(&|$)/.test(location.search)) return null;
  try{
    const trip=typeof CUR_TRIP==="undefined"?null:CUR_TRIP; if(!Array.isArray(trip)||!trip.length||!trip.some(d=>d.items&&d.items.length)) return null;
    const n=trip.length, arr=ARR[arrNow()]||null;
    const days=trip.map((d,i)=>{
      const stops=d.items.map((it,idx)=>({idx,t:it.t,kind:it.kind,label:it.label,icon:KIND_IC[it.kind]||"📍",name:it.name,q:it.q||null,visit:it.kind==="spot"?visitNote(it.q,i):""})), legs=[];
      d.items.forEach((it,k)=>{ if(!it.q) return; const j=d.items.findIndex((x,y)=>y>k&&x.q); if(j<0) return; const l=resLeg(it.q,d.items[j].q,d.mv); if(l) legs.push({fromIdx:k,toIdx:j,...l}); });
      const walk=legs.filter(l=>l.mode==="walk").map(l=>l.min), walkMin=walk.reduce((a,b)=>a+b,0), walkMax=Math.max(0,...walk);
      return {no:i+1,gu:GN(d.gu),dateText:resDate(i),count:stops.filter(x=>x.kind!=="stay").length,stops,legs,arrive:null,back:null,
        sum:{start:stops.length?stops[0].t:"",end:stops.length?stops[stops.length-1].t:"",move:legs.reduce((a,l)=>a+l.min,0),walks:walk.length,walkMin,walkMax,walkLevel:walkMax>15||walkMin>60?3:walkMin>30?2:1}};
    });
    if(arr){
      const f=trip[0].items.find(x=>x.q); if(f) days[0].arrive={icon:arr.ic,name:M(`${arr.n()} 도착`,`Arrive: ${arr.n()}`,`抵达${arr.n()}`,`${arr.n()}に到着`),leg:resLeg(arr.k,f.q,state.move)};
      const z=trip[n-1].items, last=z[z.length-1], lq=[...z].reverse().find(x=>x.q&&x.kind!=="stay");
      /* '귀가' 줄이 있으면 그 줄을 도착지 이름으로 바꾸고(replace), 없으면 맨 끝에 붙인다. 숙소로 끝나는 날은 그대로 */
      if(lq&&last&&!last.stayGu) days[n-1].back={icon:arr.ic,name:M(`${arr.n()}으로`,`Back to ${arr.n()}`,`前往${arr.n()}`,`${arr.n()}へ`),leg:resLeg(lq.q,arr.k,state.move),replace:last.kind==="stay"};
    }
    let who=""; try{ who=String(wzSummary(1)).replace(/<[^>]+>/g,"").replace(/&amp;/g,"&").trim(); }catch(e){}
    return {title:n===1?M("부산 당일 여행","Your Busan day trip","釜山一日游","釜山日帰り旅"):M(`부산 ${n-1}박 ${n}일`,`Your ${n}-day Busan trip`,`釜山${n-1}晚${n}天`,`釜山${n-1}泊${n}日`),
      dateText:n===1||!state.start?resDate(0):`${resDate(0)} → ${resDate(n-1)}`,who,days};
  }catch(e){ console.error("resultModel",e); return null; }
}
const walkLb=lv=>[0,M("가벼움","Light","轻松","軽め"),M("보통","Moderate","一般","ふつう"),M("많음","A lot","较多","多め")][lv];

/* ---------- 긴 일정 맨 위: 전체 시간 · 걷기 부담 · 핵심 장소 · 출발 버튼 ---------- */
function paintSum(){
  const tk=document.querySelector("#route-view .tk67"); if(!tk) return;
  const R=resultModel(); if(!R) return;
  const di=Math.min(Math.max(0,typeof dayTab==="number"?dayTab:0),R.days.length-1), d=R.days[di], u=d.sum, key=JSON.stringify([state.lang,R.days.length,di,d.count,u]);
  let s=tk.querySelector(".a-sum");
  if(!s){ s=document.createElement("div"); s.className="a-sum"; tk.querySelector(".tk67-top").after(s); }
  const cta=tk.querySelector(".tk67-cta"); if(cta&&s.nextElementSibling!==cta) s.after(cta);
  if(s.dataset.k===key) return; s.dataset.k=key;
  s.innerHTML=(R.days.length>1?`<p class="a-sum-d">${dayBase(di)}</p>`:"")+
   `<div><span>⏱ ${M("전체","Total","全程","全体")}</span><b>${u.start} → ${u.end}</b><small>${M(`${d.count}곳 · 이동 ${fmt(u.move)}`,`${d.count} stops · ${fmt(u.move)} travel`,`${d.count}处 · 移动${fmt(u.move)}`,`${d.count}か所 · 移動${fmt(u.move)}`)}</small></div>`+
   `<div><span>🚶 ${M("걷기","Walking","步行","徒歩")}</span><b class="a-lv${u.walkLevel}">${walkLb(u.walkLevel)}</b><small>${u.walks?M(`모두 ${fmt(u.walkMin)} · 가장 긴 구간 ${fmt(u.walkMax)}`,`${fmt(u.walkMin)} in all · longest ${fmt(u.walkMax)}`,`共${fmt(u.walkMin)} · 最长${fmt(u.walkMax)}`,`合計${fmt(u.walkMin)} · 最長${fmt(u.walkMax)}`):M("걷는 구간 없음","No walking legs","无步行路段","徒歩区間なし")}</small></div>`;
}
/* ---------- v100 환승 안내 그림: 실시간 안내 카드 바로 위에, 지금 단계에 맞는 장면을 저절로 보여 준다 ----------
   그림은 팀이 만든 transfer-guide.html(지하철→버스 5장면, 버스→지하철 5장면)을 그대로 쓰고, 실제 경로 값(출구 · 버스 번호 · 정류장 · 노선 · 방향)을 넣는다.
   단계가 GPS로 넘어가면 장면도 따라 바뀐다. 누르면 원래 화면(크게 보기)이 열리고, '접기'를 누르면 작은 버튼만 남는다. */
const TG_TXT={
  "mtb0":c=>[M(`${c.exit}번 출구를 찾아요`,`Find Exit ${c.exit}`,`找${c.exit}号出口`,`${c.exit}番出口を探す`),M("노란 출구 표지판의 번호를 따라가요","Follow the number on the yellow exit signs","跟着黄色出口指示牌上的号码走","黄色い出口案内板の番号をたどって")],
  "mtb1":c=>[M("개찰구에서 카드를 찍고 나가요","Tap your card at the gate to leave","在闸机刷卡出站","改札でカードをタッチして出る"),M("탈 때 쓴 그 카드로 찍어요","Use the same card you tapped in with","用进站时的那张卡","入るときと同じカードで")],
  "mtb2":c=>[M(`${c.bus?c.bus.at:"버스"} 정류장으로 가요`,`Go to the ${c.bus?numLast(c.bus.at," stop"):"bus stop"}`,`前往${c.bus?numLast(c.bus.at,"站点"):"公交站点"}`,`${c.bus?numLast(c.bus.at,"停留所"):"バス停留所"}へ`),M("밖으로 나와 버스 정류장 표지를 따라가요","Go outside and follow the bus-stop sign","出站后跟着公交站牌走","外に出てバス停の案内に従って")],
  "mtb3":c=>[M(`${c.bus.no}번 버스인지 확인해요`,`Check it’s bus ${c.bus.noL.en}`,`确认是${c.bus.noL.zh}路公交`,`${c.bus.noL.ja}番バスか確認`)+(state.lang!=="ko"&&c.bus.num!==c.bus.no?` (${c.bus.no})`:""),M("버스 앞 번호판과 방향을 같이 봐요","Check the number and direction on the front","看车头的号码和方向","前の番号と行き先を確認")],
  "mtb4":c=>[M("앞문으로 타며 카드를 찍어요","Board at the front door and tap your card","从前门上车并刷卡","前のドアから乗ってカードをタッチ"),M("운전석 옆 단말기에 대요","The reader is next to the driver","读卡器在司机旁边","読み取り機は運転席の横")],
  "btm0":c=>[M("내리기 전에 하차벨을 눌러요","Press the STOP bell before your stop","到站前按下车铃","降りる前に降車ボタンを押す"),M(`${c.bus?c.bus.to:""}에서 내려요`,`Get off at ${c.bus?c.bus.to:""}`,`在${c.bus?c.bus.to:""}下车`,`${c.bus?c.bus.to:""}で降りる`)],
  "btm1":c=>[M("뒷문에서 카드를 찍고 내려요","Tap your card at the rear door as you get off","从后门下车时刷卡","後ろのドアでタッチして降りる"),M("버스가 완전히 선 뒤 · 찍어야 환승 할인","Wait until the bus stops · tap off for the transfer discount","车停稳后再下 · 刷卡才有换乘优惠","止まってから · タッチで乗り換え割引")],
  "btm2":c=>[M("지하철 입구를 찾아요","Find the metro entrance","找地铁入口","地下鉄の入口を探す"),M(c.sub?`${c.sub.name} 표지를 따라가요`:"지하철 표지를 따라가요",c.sub?`Follow the ${c.sub.name} sign`:"Follow the metro sign",c.sub?`跟着${c.sub.name}的标志走`:"跟着地铁标志走",c.sub?`${c.sub.name}の案内に従って`:"地下鉄の案内に従って")],
  "btm3":c=>c.after==="bus"?[M("같은 카드로 개찰구를 지나요","Use the SAME card at the gate","用同一张卡进站","同じカードで改札を通る"),M("버스에서 찍은 카드 그대로","The card you used on the bus","就是坐公交时用的那张卡","バスで使ったカードのまま")]:[M("개찰구에서 카드를 찍고 들어가요","Tap your card at the gate to enter","在闸机刷卡进站","改札でカードをタッチして入る"),M("내릴 때도 같은 카드로 찍어요","Use the same card when you get off","出站时也用同一张卡","降りるときも同じカードで")],
  "btm4":c=>[c.sub?M(`${c.sub.name} ${c.sub.dir} 방면`,`${c.sub.name} toward ${c.sub.dir}`,`${c.sub.name} 开往${c.sub.dir}方向`,`${c.sub.name} ${c.sub.dir}方面`):M("타는 곳을 확인해요","Check your platform","确认站台","ホームを確認"),
            c.xfer?M("개찰구 밖으로 나가지 않고 노선 색 표지를 따라가요","Stay inside the gates and follow the line color signs","不用出站，跟着线路颜色标志走","改札を出ずに路線カラーの案内へ"):M("노선 번호와 가는 방향을 확인해요","Match the line and the train’s direction","确认线路和开往方向","路線と行き先を確認")]
};
function tgScenes(c){
  if(!c) return [];
  if(c.k==="walk"){ const l=[]; if(c.fromSt){ if(c.exit) l.push("mtb0"); l.push("mtb1"); } if(c.toStop&&c.bus) l.push("mtb2"); else if(c.toSt) l.push("btm2"); return l; }
  if(c.k==="bus"&&c.bus) return c.ph==="wait"?["mtb3","mtb4"]:c.hot?["btm0","btm1"]:[];
  if(c.k==="subway"&&c.sub) return c.ph==="wait"?(c.xfer?["btm4"]:["btm3","btm4"]):[];
  return [];
}
function tgCfg(c){
  const b=c.bus, s=c.sub, o={example:false,lang:state.lang,exitNumber:c.exit||"",busNumber:b?b.num:"",metroLine:s?(/^\d$/.test(s.id)?s.id:s.id==="D"?"D":"B"):"",metroColor:s?s.color:"#de9855"};
  /* 이름은 네 언어로 다 넘긴다(그림 안에서 언어를 바꿔도 이름이 따라 바뀌게). 작은 표지판이라 번호는 빼고 이름만(번호는 그림 아래 글에 있다). 중 · 일 글자는 transfer-lang.json, 역 이름은 station-names.json */
  for(const [l,k] of [["ko","Ko"],["en","En"],["zh","Zh"],["ja","Ja"]]){ const to=b?b.toL[l]:"";
    o["destination"+k]=l==="en"&&to.length>13?to.slice(0,12)+"…":to; o["stopName"+k]=b?b.atL[l]:""; o["busGu"+k]=b?b.guL[l]:""; o["metroLabel"+k]=s?s.nameL[l]:""; o["metroDirection"+k]=s?s.dirL[l]:""; }
  return o;
}
const TG={c:null,list:[],i:0,sig:"",t:0,fr:null,big:null};
function tgApi(f){ try{ return f&&f.contentWindow&&f.contentWindow.AdeGOTransfer; }catch(e){ return null; } }
function tgShow(f,id,c){ const a=tgApi(f); if(!a) return; const o=tgCfg(c); a.setLanguage(o.lang); a.setDirection(id.slice(0,3)); a.configure(o); a.goTo(+id[3]); }
/* 그림 화면 불러오기: 앱은 옆에 있는 파일을, 시연용 HTML(파일 하나)은 build_demo가 안에 넣어 둔 글(ADG_TG_HTML)을 쓴다. 옆에 파일이 없으면 '삭제되었을 수 있음' 오류가 떴다 */
function tgLoad(f,small){ const h=window.ADG_TG_HTML; if(h) f.srcdoc=small?h.replace("<head>",'<head><script>document.documentElement.classList.add("embed")<\/script>'):h; else f.src="transfer-guide.html"+(small?"?embed=1":""); }
/* 위치 안내문 한 줄: 실시간 안내를 처음 켤 때. '알겠어요'를 누르면 다시 안 나온다 */
function locNote(){ const top=document.querySelector(".lg72 .lg-top"); if(!top) return; let n=document.querySelector(".lg-note"); if(ls("adgLocNote")==="1"){ if(n) n.remove(); return; }
  if(!n){ n=document.createElement("div"); n.className="lg-note"; n.setAttribute("role","note"); top.after(n); n.addEventListener("click",e=>{ if(e.target.closest("button")){ e.stopPropagation(); ls("adgLocNote","1"); n.remove(); } }); }
  const h=`<span>📍 ${M("길을 찾을 때 현재 위치를 길찾기 서버(routing.openstreetmap.de)로 보내요.","To find your way, your location is sent to a routing server (routing.openstreetmap.de).","查找路线时，会把你的当前位置发送到路线服务器（routing.openstreetmap.de）。","道を探すとき、現在地を経路サーバー（routing.openstreetmap.de）に送ります。")}</span><button type="button">${M("알겠어요","Got it","知道了","OK")}</button>`;
  if(n._h!==h){ n._h=h; n.innerHTML=h; } }
function tgPaint(){
  const el=document.querySelector(".lg-tg"); if(!el) return;
  const id=TG.list[TG.i%TG.list.length], c=TG.c, min=ls("adgTGmin")==="1";
  el.classList.toggle("min",min);
  if(min){ el.innerHTML=`<button type="button" class="tg-open" data-tg="max">🎬 ${M("타고 · 내리고 · 갈아타는 법 보기","How to ride · get off · transfer","乘车 · 下车 · 换乘方法","乗る・降りる・乗り換え方")}</button>`; TG.fr=null; return; }
  const [t,d]=TG_TXT[id](c), xf=!!c.after&&!c.xfer&&(c.k==="walk"?!!c.next:c.ph==="wait");
  if(!TG.fr||!el.contains(TG.fr)){
    el.innerHTML=`<button type="button" class="tg-pic" data-tg="big" aria-label="${M("크게 보기","View larger","放大查看","大きく見る")}"><iframe tabindex="-1" aria-hidden="true" title=""></iframe></button><div class="tg-tx"><b></b><small></small><span class="tg-chip"></span><span class="tg-dots"></span></div><button type="button" class="tg-x" data-tg="min" aria-label="${M("접기","Hide","收起","閉じる")}">▾</button>`;
    TG.fr=el.querySelector("iframe"); TG.fr.addEventListener("load",()=>{ const k=TG.list[TG.i%TG.list.length]; if(k) tgShow(TG.fr,k,TG.c); }); tgLoad(TG.fr,1);
  }
  el.querySelector(".tg-tx b").textContent=t; el.querySelector(".tg-tx small").textContent=d;
  const chip=el.querySelector(".tg-chip"); chip.hidden=!xf; chip.textContent=M("🔁 환승 · 30분 안에 같은 카드로 타면 할인","🔁 Transfer · same card within 30 min = discount","🔁 换乘 · 30分钟内用同一张卡有优惠","🔁 乗り換え · 30分以内に同じカードで割引");
  el.querySelector(".tg-dots").innerHTML=TG.list.length>1?TG.list.map((x,i)=>`<i${i===TG.i%TG.list.length?' class="on"':""}></i>`).join(""):"";
  el.setAttribute("aria-label",t);
  tgShow(TG.fr,id,c);
}
function tgLoop(){ clearInterval(TG.t); TG.t=setInterval(()=>{ const el=document.querySelector(".lg-tg"); if(!el||el.hidden||!el.offsetParent||document.hidden){ return; } if(ls("adgTGmin")==="1") return; TG.i++; tgPaint(); },4200); }
window.adgTG=c=>{
  locNote();
  const el=document.querySelector(".lg-tg"); if(!el) return;
  const list=tgScenes(c), sig=list.length?[state.lang,list.join(),JSON.stringify(tgCfg(c)),c.after,c.next].join("|"):"";
  if(sig===TG.sig) return;
  const fresh=!TG.sig||list.join()!==TG.list.join(); TG.sig=sig; TG.c=c; TG.list=list;
  if(!list.length){ el.hidden=true; clearInterval(TG.t); return; }
  if(fresh) TG.i=0;
  el.hidden=false; tgPaint(); tgLoop();
};
/* 크게 보기: 팀이 만든 원래 화면(5단계 · 다음/이전 · 자동 재생)을 지금 장면부터 연다 */
function tgBig(){
  const id=TG.list[TG.i%TG.list.length]; if(!id) return;
  let o=$("a-tgbig");
  if(!o){ o=document.createElement("div"); o.id="a-tgbig"; o.setAttribute("role","dialog"); o.setAttribute("aria-modal","true"); B.appendChild(o);
    o.addEventListener("click",e=>{ if(e.target.closest("[data-tg=close]")) tgClose(); }); }
  o.innerHTML=`<button type="button" class="tg-close" data-tg="close">✕ ${M("닫기","Close","关闭","閉じる")}</button><iframe title="${M("환승 안내","Transfer guide","换乘指南","乗り換え案内")}"></iframe>`;
  const f=o.querySelector("iframe"), c=TG.c; f.addEventListener("load",()=>tgShow(f,id,c)); tgLoad(f,0);
  o.hidden=false; TG.big=o;
}
function tgClose(){ if(TG.big){ TG.big.hidden=true; TG.big.innerHTML=""; TG.big=null; return true; } return false; }
document.addEventListener("click",e=>{ const b=e.target.closest(".lg-tg [data-tg]"); if(!b) return; e.stopPropagation();
  const a=b.dataset.tg; if(a==="big") tgBig(); else if(a==="min"){ ls("adgTGmin","1"); TG.fr=null; tgPaint(); } else if(a==="max"){ ls("adgTGmin","0"); tgPaint(); } },true);

/* ---------- 처음 화면에서 뒤로 가기: '나가시겠어요?' 네 / 아니오 (예전엔 '시작하기'가 눌렸다) ---------- */
function askExit(){
  let d=$("a-exit");
  if(d&&!d.hidden){ d.hidden=true; return; }   /* 창이 떠 있을 때 한 번 더 누르면 = 아니오 */
  if(!d){ d=document.createElement("div"); d.id="a-exit"; d.setAttribute("role","alertdialog"); d.setAttribute("aria-modal","true"); B.appendChild(d);
    d.addEventListener("click",e=>{ const b=e.target.closest("[data-ex]"); if(b&&b.dataset.ex==="yes"){ N&&N.exit?N.exit():d.hidden=true; } else if(b||e.target===d) d.hidden=true; }); }
  d.innerHTML=`<div class="a-ex-box"><p class="a-ex-q">${M("나가시겠어요?","Leave the app?","要退出吗？","アプリを終了しますか？")}</p>
   <div class="a-ex-btns"><button type="button" data-ex="no">${M("아니오","No","否","いいえ")}</button><button type="button" data-ex="yes" class="yes">${M("네","Yes","是","はい")}</button></div></div>`;
  d.hidden=false; d.querySelector("[data-ex=no]").focus();
}

/* ---------- v102 경로 만들기를 단계 화면으로: 1 누구랑 → 2 언제 · 도착 → 3 어디로 → 4 결과 ----------
   사용자 요청(2026-12-10): 스크롤 없이 한 화면에서 끝나게, 빈 곳 없이. 그래서 단계마다 그 칸 하나를
   '맨 위 진행 표시 ~ 아래 [이전][다음] 막대' 사이에 꽉 차게 고정해 놓고(페이지는 움직이지 않음) 안의 칸이 높이를 나눠 갖는다.
   고르는 칸은 초안 것을 그대로 쓴다(누르면 초안이 계산). 4단계는 결과를 한 화면 요약(#a-res)으로 보여 주고, '자세히'를 누를 때만 긴 일정. */
const RV=$("route-view");
const E=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);   /* 화면 글을 HTML에 넣을 때 */
let wzSt=0, wzDet=false, wzDay=0, wzCi=0;
const wzCards=()=>{ const c=k=>{ const h=P64&&P64.querySelector(k); return h&&h.closest(".p64-card"); }; return [c(".hw"),c(".hd"),c(".hg")]; };
const wzOk=n=>{ if(!P64) return false;
  if(n===1) return !!P64.querySelector('.p64-who [aria-pressed="true"]');
  if(n===2) return !!P64.querySelector(".hd i.ok");
  if(n===3) return !!P64.querySelector(".hg i.ok"); return true; };
const wzHas=()=>!!ls("made72");   /* 일정을 만든 적이 있으면(앱을 껐다 켜도 남게 build_web이 localStorage로 바꿔 둠) */
const tx=(el,q)=>{ const x=q?el&&el.querySelector(q):el; return x?x.textContent.replace(/\s+/g," ").trim():""; };
/* 4단계 결과: resultModel() 값으로 날마다 따로 된 상자를 그린다(화면은 위아래로 밀림). 아래 두 줄은 누를 때 원본 화면을 찾는 데만 쓴다 */
const wzArts=()=>[...RV.querySelectorAll("article.day")];
const wzDayBtns=()=>[...RV.querySelectorAll(".tk67-days button[data-tk67]")];
/* 장소 줄 찾기: 관광지가 없는 날은 원본이 안내 줄을 맨 앞에 하나 더 넣으므로, 제목(.li-head)이 있는 줄만 센다 */
const wzLi=(d,k)=>{ const a=wzArts()[d]; return a?[...a.querySelectorAll("ol.line>li")].filter(x=>x.querySelector(".li-head"))[k]:null; };
function wzRes(R){
  if(!R) return `<div class="a-res-none"><p>${M("일정을 불러오지 못했어요. 다시 골라 주세요.","We couldn’t load your plan. Please choose again.","无法加载行程，请重新选择。","プランを読み込めませんでした。もう一度選んでください。")}</p><button type="button" class="a-res-more" data-re="1">✏️ ${M("다시 고르기","Change","重新选择","選び直す")}</button></div>`;
  const ic=m=>({bus:"🚌",subway:"🚇",walk:"🚶",mix:"🚌",stx:"🚇",taxi:"🚕"})[m]||"➜", L2=p=>L(...ICON_NAME[p]);
  const mv=l=>l?`<li class="mv m-${l.mode}"><span>${ic(l.mode)} ${E(`${L2(l.mode)} ${fmtMin(l.min)}`)}</span></li>`:"";
  const row=(c,at,t,n,nm,sm,go,vs)=>`<li class="${c}"><button type="button"${at}><span class="t">${E(t)}</span><span class="n"><i>${E(n)}</i></span><span class="nm"><b>${E(nm)}</b>${sm?`<small>${E(sm)}</small>`:""}${vs?`<em class="a-res-visit">${E(vs)}</em>`:""}</span>${go?`<span class="go" aria-hidden="true">›</span>`:""}</button></li>`;
  const dayBox=(d,i)=>{ let h="", n=0; const bk=d.back;
    if(d.arrive) h+=row("arr","","",d.arrive.icon,d.arrive.name)+mv(d.arrive.leg);
    d.stops.forEach((x,k)=>{ const at=` data-rr="${i}:${k}"`;
      if(bk&&bk.replace&&k===d.stops.length-1){ h+=mv(bk.leg)+row("stay",at,x.t,x.icon,bk.name); return; }
      h+=x.kind==="stay"?row("stay",at,x.t,x.icon,x.name):row(x.kind==="spot"?"spot":"",at,x.t,++n,x.name,`${x.icon} ${x.label}`,1,x.visit);
      h+=mv(d.legs.find(l=>l.fromIdx===k)); });
    if(bk&&!bk.replace) h+=mv(bk.leg)+row("arr","","",bk.icon,bk.name);
    return `<section class="a-res-day"><header><b>${E(M(`${d.no}일차`,`DAY ${d.no}`,`第${d.no}天`,`${d.no}日目`))}</b><span>${E(d.gu)}</span><small>${E(d.dateText)} · ${E(M(`${d.count}곳`,`${d.count} stops`,`${d.count}处`,`${d.count}か所`))}</small></header>
      <ol class="a-res-tl">${h}</ol>
      <button type="button" class="a-res-more" data-rm="${i}">📋 ${M("이날 자세히 보기 (사진 · 가는 법 · 비 올 때)","This day in detail (photos · directions · rain)","查看当天详情（照片 · 路线 · 下雨时）","この日の詳細（写真・行き方・雨の日）")}</button></section>`; };
  const u=R.days[0].sum, st=[[`⏱ ${M("전체","Total","全程","全体")}`,`${u.start} → ${u.end}`],[`🚶 ${M("걷기","Walking","步行","徒歩")}`,walkLb(u.walkLevel)]];
  return `<div class="a-res-top"><small>✨ ${M("일정이 완성됐어요","Your plan is ready","行程已生成","プラン完成")}</small><h3>${E(R.title)}</h3><p>📅 ${E(R.dateText)}${R.who?` · ${E(R.who)}`:""}</p>
    ${R.days.length>1?`<small class="a-res-base">${dayBase(0)}</small>`:""}<div class="a-res-st">${st.map(([k,v])=>`<span><small>${E(k)}</small><b>${E(v)}</b></span>`).join("")}</div></div>${R.days.map(dayBox).join("")}<p class="a-res-note">${M("이동 시간은 추정이에요","Travel times are estimates","移动时间为估算","移動時間は目安です")}</p><button type="button" class="a-res-more" data-team="log">📒 ${M("여행 기록장에 남기기","Save to Trip Board","保存到旅行记录","旅の記録に残す")}</button><div class="a-ai" data-team="ai-box"><label class="a-ai-l" for="a-ai-text">✨ ${M("이 일정, 왜 나에게 맞을까요?","Why does this plan suit me?","这个行程为什么适合我？","この旅程が合う理由")}</label><textarea id="a-ai-text" maxlength="300" rows="2" placeholder="${M("예: 부모님이랑 많이 걷지 않고 싶어요","e.g. Traveling with parents, not too much walking","例：和父母一起，不想走太多路","例：両親と一緒で、あまり歩きたくない")}"></textarea><small class="a-ai-n">${M("외부 AI로 보내니 이름 · 전화번호는 쓰지 마세요","This goes to an external AI. Please do not write names or phone numbers.","内容会发送给外部 AI，请不要写姓名或电话号码。","外部AIに送ります。名前や電話番号は書かないでください。")}</small><button type="button" class="a-res-more" data-team="ai">${M("추천 이유 보기","See why","查看推荐理由","おすすめの理由を見る")}</button><div class="a-ai-out" aria-live="polite"></div></div>`;
}
/* 3단계를 날마다 나눈다(1박 2일이면 1일차 어디로 → 2일차 어디로). 초안은 구를 고르면 다음 날 칸으로 넘어가므로, 고른 뒤 지금 날 칸으로 되돌린다 */
const wzSlots=()=>P64?[...P64.querySelectorAll(".p72-days [data-slot72]")]:[];
function wzReslot(){ if(wzSt!==3) return; setTimeout(()=>{ const b=wzSlots()[wzDay]; if(b&&b.getAttribute("aria-pressed")!=="true") b.click(); },0); }
const wzDayGu=()=>{ const b=wzSlots()[wzDay]; return b?tx(b,"b"):""; };
const wzDayOk=()=>{ const b=wzSlots()[wzDay]; return b?!!wzArtsGu(b):wzOk(3); };
const wzArtsGu=b=>{ const t=tx(b,"small"), g=tx(b,"b"); return /자동|auto|自动|自動/.test(t)||!g||/구를 눌러요|Tap a district|请点选区|区をタップ/.test(g)?"":g; };
/* 코스 · 구 고르기를 한 장씩 넘기는 화면으로: 화살표 · 점 · 손가락으로 밀기 */
function wzCarousel(){
  const cc=$("a-cc"), row=cc&&cc.querySelector(".a-cc-row"); if(!row) return;
  const multi=wzSlots().length>1, dg=wzDayGu();
  const cards=[...row.querySelectorAll(".a-cc")];
  cards.forEach(c=>{ const on=multi?tx(c,".a-cc-p em")===dg&&!!wzArtsGu(wzSlots()[wzDay]||document.body):c.classList.contains("on"); if(c.classList.contains("a-pick")!==on) c.classList.toggle("a-pick",on); });
  if(!row._w){ row._w=1; row.addEventListener("scroll",()=>{ const w=row.clientWidth||1; const i=Math.round(row.scrollLeft/w); if(i!==wzCi){ wzCi=i; wzDots(); } },{passive:true});
    requestAnimationFrame(()=>{ row.scrollLeft=wzCi*row.clientWidth; }); }
  let nav=cc.querySelector(".a-ccnav"); if(!nav){ nav=document.createElement("div"); nav.className="a-ccnav"; cc.appendChild(nav);
    nav.addEventListener("click",e=>{ const b=e.target.closest("[data-cn]"); if(!b) return; const r=$("a-cc").querySelector(".a-cc-row"), n=r.querySelectorAll(".a-cc").length; wzCi=Math.max(0,Math.min(n-1,wzCi+(+b.dataset.cn))); r.scrollTo({left:wzCi*r.clientWidth,behavior:"smooth"}); wzDots(); }); }
  wzDots();
}
function wzDots(){ const cc=$("a-cc"), nav=cc&&cc.querySelector(".a-ccnav"), n=cc?cc.querySelectorAll(".a-cc").length:0; if(!nav) return;
  const h=`<button type="button" data-cn="-1" aria-label="${M("이전 코스","Previous","上一条","前へ")}"${wzCi<=0?" disabled":""}>‹</button><span>${Array.from({length:n},(_,i)=>`<i class="${i===wzCi?"on":""}"></i>`).join("")}<em>${wzCi+1} / ${n}</em></span><button type="button" data-cn="1" aria-label="${M("다음 코스","Next","下一条","次へ")}"${wzCi>=n-1?" disabled":""}>›</button>`;
  if(nav._h!==h){ nav._h=h; nav.innerHTML=h; } }
function wzGuPager(){
  const gu=P64&&P64.querySelector(".p64-gu"); if(!gu) return; const card=gu.closest(".p64-card");
  let nav=card.querySelector(".a-gunav"); if(!nav){ nav=document.createElement("div"); nav.className="a-gunav"; gu.after(nav);
    nav.addEventListener("click",e=>{ const b=e.target.closest("[data-gn]"); if(!b) return; const g=P64.querySelector(".p64-gu"); g.scrollBy({left:(+b.dataset.gn)*g.clientWidth,behavior:"smooth"}); });
    gu.addEventListener("scroll",()=>wzGuDots(),{passive:true}); }
  wzGuDots();
}
function wzGuDots(){ const g=P64.querySelector(".p64-gu"), nav=P64.querySelector(".a-gunav"); if(!g||!nav) return; const w=g.clientWidth||1, n=Math.max(1,Math.ceil((g.scrollWidth-4)/w)), i=Math.round(g.scrollLeft/w);
  const h=`<button type="button" data-gn="-1"${i<=0?" disabled":""}>‹</button><em>${i+1} / ${n}</em><button type="button" data-gn="1"${i>=n-1?" disabled":""}>›</button>`; if(nav._h!==h){ nav._h=h; nav.innerHTML=h; } }
if(P64) P64.addEventListener("click",e=>{ if(e.target.closest(".p64-gu [data-g]")) wzReslot(); },true);
function wzLayout(){
  if(!P64) return; const y=scrollY; const t=Math.max(0,Math.round(P64.getBoundingClientRect().top+y));
  H.style.setProperty("--wzT",t+"px");
  const b=$("a-wz-bar"); if(b&&b.offsetHeight) H.style.setProperty("--wzB",b.offsetHeight+"px");
}
function wzPaint(){
  if(!RV||!P64||!wzSt) return;
  wzCards().forEach((c,i)=>{ if(c&&!c.classList.contains("a-s"+(i+1))) c.classList.add("a-s"+(i+1)); });   /* 이미 있으면 건드리지 않는다(바꾸면 지켜보는 쪽이 또 불러 끝없이 돈다) */
  const sv=String(wzSt)+(wzSt===4&&wzDet?"d":"");
  if(RV.dataset.st!==sv) RV.dataset.st=sv;
  if(B.dataset.wz!==sv) B.dataset.wz=sv;
  let h=$("a-wz-h"); if(!h){ h=document.createElement("div"); h.id="a-wz-h"; B.appendChild(h); }
  const T=[M("누구랑","Who","和谁","だれと"),M("언제","When","何时","いつ"),M("어디로","Where","去哪","どこへ")];
  const nd=wzSlots().length; if(nd>1) T[2]+=` · ${M(`${wzDay+1}일차`,`Day ${wzDay+1}`,`第${wzDay+1}天`,`${wzDay+1}日目`)}`;
  const hh=wzSt<4?`<ol class="a-wz-p">${T.map((t,i)=>`<li class="${i+1<wzSt?"done":i+1===wzSt?"on":""}"><i>${i+1<wzSt?"✓":i+1}</i><span>${t}</span></li>`).join("")}</ol>`:"";
  if(wzSt===3){ const c3=wzCards()[2]; if(c3){ let bn=c3.querySelector(".a-wzday"); if(!bn){ bn=document.createElement("p"); bn.className="a-wzday"; const h3=c3.querySelector(".hg"); h3?h3.after(bn):c3.prepend(bn); }
      const bh=nd>1?`<b>${M(`${wzDay+1}일차`,`Day ${wzDay+1}`,`第${wzDay+1}天`,`${wzDay+1}日目`)}</b> ${wzArtsGu(wzSlots()[wzDay])?`<span>✓ ${E(wzDayGu())}</span>`:M("이날 갈 곳을 골라요","Pick where to go this day","选择这天要去的地方","この日の行き先を選んでね")}`:"";
      if(bn._h!==bh){ bn._h=bh; bn.innerHTML=bh; bn.hidden=!bh; } }
    wzCarousel(); wzGuPager(); }
  if(h._h!==hh){ h._h=hh; h.innerHTML=hh; }
  let r=$("a-res"); if(!r){ r=document.createElement("section"); r.id="a-res"; RV.prepend(r);
    r.addEventListener("click",e=>{ const d=e.target.closest("[data-rd]"), x=e.target.closest("[data-rr]"), m=e.target.closest("[data-rm]");
      const det=i=>{ const b=wzDayBtns()[i]; if(b) b.click(); wzDet=true; wzPaint(); setTimeout(()=>{ const a=wzArts()[i]; (a&&!a.hidden?a:RV).scrollIntoView({block:"start"}); },150); };
      if(e.target.closest("[data-re]")) wzAct("prev");
      else if(x){ const [di,k]=x.dataset.rr.split(":").map(Number), li=wzLi(di,k), b=li&&li.querySelector(".nmlink"); if(b) b.click(); else if(!x.closest(".stay")) det(di); }
      else if(m) det(+m.dataset.rm); }); }
  const R4=wzSt===4?resultModel():null; if(wzSt===4&&!R4) wzDet=false;   /* 자세히 보기 중이라도 일정을 못 읽으면 안내를 보여 준다 */
  if(wzSt===4&&!wzDet){ let rh; try{ rh=wzRes(R4); }catch(e){ console.error("wzRes",e); rh=wzRes(null); } if(r._h!==rh){ r._h=rh; r.innerHTML=rh; } }
  let b=$("a-wz-bar"); if(!b){ b=document.createElement("div"); b.id="a-wz-bar"; B.appendChild(b);
    b.addEventListener("click",e=>{ const x=e.target.closest("[data-wz]"); if(!x||x.disabled) return; wzAct(x.dataset.wz); }); }
  const ok=wzSt===4?!!R4:wzSt===3&&wzSlots().length>1?wzDayOk():wzOk(wzSt);
  const nx=wzSt===3&&wzDay<wzSlots().length-1?`${M(`${wzDay+2}일차 고르기`,`Pick day ${wzDay+2}`,`选第${wzDay+2}天`,`${wzDay+2}日目へ`)} →`:wzSt===3?`✨ ${M("일정 만들기","Make my plan","生成行程","プランを作る")}`:wzSt===4?`🗺️ ${M("지도에서 따라가기","Follow on the map","在地图上跟着走","地図でたどる")}`:`${M("다음","Next","下一步","次へ")} →`;
  const pv=wzSt===4?(wzDet?`← ${M("요약","Summary","摘要","まとめ")}`:`✏️ ${M("다시 고르기","Change","重新选择","選び直す")}`):`← ${M("이전","Back","上一步","戻る")}`;
  const need=ok||wzSt===4?"":[M("누구랑 가는지 골라 주세요","Choose who’s coming","请选择同行的人","だれと行くか選んでね"),M("날짜를 골라 주세요","Choose your dates","请选择日期","日にちを選んでね"),(wzSlots().length>1?M(`${wzDay+1}일차 코스를 골라 주세요`,`Choose a course for day ${wzDay+1}`,`请选择第${wzDay+1}天的路线`,`${wzDay+1}日目のコースを選んでね`):M("코스나 구를 하나 골라 주세요","Choose a course or district","请选择一条路线或一个区","コースか区を選んでね"))][wzSt-1];
  const bh=`<button type="button" class="a-wz-prev" data-wz="prev"${wzSt===1?" disabled":""}>${pv}</button><button type="button" class="a-wz-next" data-wz="next"${ok?"":" disabled"}>${need?E(need):nx}</button>`;
  if(b._h!==bh){ b._h=bh; b.innerHTML=bh; }
  wzLayout();
}
function wzSetDay(d){ wzDay=Math.max(0,d); wzCi=0; const b=wzSlots()[wzDay]; if(b&&b.getAttribute("aria-pressed")!=="true") b.click();
  const g=wzDayGu(), cards=$("a-cc")?[...$("a-cc").querySelectorAll(".a-cc")]:[]; const k=cards.findIndex(c=>tx(c,".a-cc-p em")===g); if(k>=0) wzCi=k;
  const r=$("a-cc")&&$("a-cc").querySelector(".a-cc-row"); if(r) requestAnimationFrame(()=>{ r.scrollLeft=wzCi*r.clientWidth; wzDots(); }); }
function wzGo(n,day){ const was=wzSt; wzSt=Math.max(1,Math.min(4,n)); wzDet=false; if(wzSt===3) wzSetDay(day!=null?day:was===4?wzSlots().length-1:0); try{ sessionStorage.setItem("adgWz",wzSt); }catch(e){} scrollTo(0,0); wzPaint(); }
function wzAct(a){
  if(a==="prev"){ if(wzSt===4&&wzDet){ wzDet=false; wzPaint(); scrollTo(0,0); return; }
    if(wzSt===3&&wzDay>0){ wzSetDay(wzDay-1); wzPaint(); return; } wzGo(wzSt===4?3:wzSt-1); return; }
  if(wzSt<3){ if(wzOk(wzSt)) wzGo(wzSt+1); return; }
  if(wzSt===3&&wzDay<wzSlots().length-1){ if(wzDayOk()){ wzSetDay(wzDay+1); wzPaint(); } return; }
  if(wzSt===3){ const g=P64.querySelector(".p64-go"); if(g) g.click(); setTimeout(()=>wzGo(4),60); setTimeout(wzPaint,500); return; }
  const f=document.querySelector("#route-view .tk67-go"); if(f) f.click();
}
function wzBack(){ if(B.classList.contains("nav-car")) return false; if(wzSt>1){ wzAct("prev"); return true; } return false; }
function wzStart(){ let s=0; try{ s=+sessionStorage.getItem("adgWz")||0; }catch(e){} wzSt=s&&(s<4||wzHas())?s:wzHas()?4:1; scrollTo(0,0); wzPaint(); }
addEventListener("resize",()=>{ if(wzSt) wzLayout(); });
/* 고를 때마다(초안이 화면을 다시 그릴 때) 다음 버튼이 켜지고 꺼지게 */
if(P64) new MutationObserver(()=>{ if(wzSt) wzPaint(); }).observe(P64,{subtree:true,attributes:true,attributeFilter:["aria-pressed","class"],childList:true});

/* ---------- 휴대폰 뒤로 가기: 열린 것부터 닫고 → 경로 → (false면) 앱이 내려간다 ---------- */
window.ADG_STEP=wzGo;
window.appBack=()=>{
  if(tgClose()) return true;
  const sh=dlg.open&&dlg.querySelector('.sh95 [data-tl="shclose"]'); if(sh){ sh.click(); return true; }
  if(dlg.open){ closeLog(); return true; }
  const d=[...document.querySelectorAll("dialog[open]")].pop(); if(d){ d.close(); return true; }
  if(!intro.hidden){ askExit(); return true; }
  if(window.ADG_LOC&&ADG_LOC.navOn()){ ADG_LOC.stopNav(); return true; }
  if(cur==="route"&&wzBack()) return true;
  if(cur!=="route"){ go("route"); return true; }
  return false;
};
/* 글자를 칠 때는 하단 탭을 숨긴다(자판 위로 탭이 떠서 가리지 않게) */
const inp=e=>B.classList.toggle("a-kb",e.type==="focusin"&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&!/checkbox|radio/.test(e.target.type));
addEventListener("focusin",inp); addEventListener("focusout",inp);

/* ---------- 시작: 처음엔 초안의 시작 화면(언어 고르기), 다음부터는 바로 본 화면 ---------- */
$("intro-start").addEventListener("click",()=>ls("a-first","1"));
if(!ls("a-first")){ const l=(navigator.language||"en").slice(0,2); setLang(["ko","zh","ja"].includes(l)?l:"en"); }
else { H.classList.add("a-quick"); $("intro-start").click(); setTimeout(()=>H.classList.remove("a-quick"),600); }
B.dataset.tab="route"; paintTabs(); watch(); calm(); paintIntroBg(); paintCards(); setTimeout(wzStart,0);
N&&N.bars&&N.bars(true);
setTimeout(()=>N&&N.ready(),0);   /* 첫 그림 전이라 requestAnimationFrame은 안 불린다 */
})();
