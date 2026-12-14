/* v38: 요즘 뜨는 곳 — 인스타 핫플.csv를 위치별로 묶어 보여 준다 */
(function(){
  const D=window.HOT38, $=id=>document.getElementById(id);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
  const LL=(ko,en)=>typeof L==="function"?L(ko,en):ko;
  const CATS=[["all","전체","All"],["카페","카페","Cafés"],["베이커리·디저트","베이커리·디저트","Bakery & desserts"],["음식점","음식점","Restaurants"],["술집","술집","Bars"],["소품샵","소품샵","Gift & lifestyle shops"],["패션","패션","Fashion"],["관광·명소","관광·명소","Sights"],["그 밖","그 밖","Others"]];
  const catEn=c=>(CATS.find(x=>x[0]===c)||[0,c,c])[2];
  const st={cat:"all",sort:"posts",area:null};   /* v53: area = 고른 동네(null이면 첫 동네, "all"이면 전체) */
  const isKo=()=>typeof state==="undefined"||state.lang==="ko";
  /* v42: '이번 주'·'NEW'는 자료 기준일(asOf)에서 거꾸로 센다 → 매주 데이터만 바꾸면 배지도 따라 바뀐다 */
  const dayBefore=n=>{const d=new Date((D.asOf||"2026-11-30")+"T00:00:00Z");d.setUTCDate(d.getUTCDate()-n);return d.toISOString().slice(0,10);};
  let WEEK_FROM=dayBefore(7), NEW_FROM=dayBefore(90);
  const isNew=it=>it.f>=NEW_FROM;
  const isWeek=it=>it.l>=WEEK_FROM;
  const mapUrl=it=>{const q=it.ad?it.ad+" "+it.n:"부산 "+it.n;if(typeof state!=="undefined"&&state.lang!=="ko")return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;return it.ku||`https://map.kakao.com/link/search/${encodeURIComponent("부산 "+it.n)}`;};
  /* v51: 경로에 넣기 버튼 (이미 들어 있으면 '경로에 있어요' → 누르면 경로 화면으로) */
  const canAdd=()=>typeof hotAdd==="function"&&typeof CUR_TRIP!=="undefined";
  function addBtn(it){
    if(!canAdd()||!Array.isArray(it.xy)) return "";
    const nm=isKo()?it.n:(it.e||it.n);
    return hotInTrip(it.n)
      ? `<button type="button" class="hot-add in" data-hot-see="${it.r}" aria-label="${esc(LL(`${nm}: 내 경로에 있어요. 경로에서 보기`,`${nm}: in your route. View it`))}">${LL("✓ 내 경로에 있어요","✓ In your route")}</button>`
      : `<button type="button" class="hot-add" data-hot-add="${it.r}" aria-label="${esc(LL(`${nm} 내 경로에 넣기`,`Add ${nm} to my route`))}">${LL("＋ 내 경로에 넣기","＋ Add to my route")}</button>`;
  }
  function card(it){
    const extra=it.u.slice(1);
    return `<li class="hot-card"><div class="hot-top"><span class="hot-rank${it.r<=10?" top":""}" aria-label="${esc(LL("장소 "+it.r+"번","Place no. "+it.r))}">${it.r}</span><span class="hot-name">${isKo()?`<span lang="ko">${esc(it.n)}</span>`:`${esc(LL(it.n,it.e))}<small lang="ko">${esc(it.n)}</small>`}</span></div>`
      +(Array.isArray(it.tg)&&it.tg.length?`<div class="hot-tags" aria-label="${esc(LL("키워드","Keywords"))}">${(isKo()||!Array.isArray(it.te)?it.tg:it.te).map(t=>`<span>${esc(t)}</span>`).join("")}</div>`:"")
      +`<div class="hot-meta"><span>${esc(LL(it.c,catEn(it.c)))}</span>${it.kc&&it.kc.split(" > ").slice(-1)[0]!==it.c?`<span class="hb-kc" title="${esc("카카오맵: "+it.kc)}">${esc((k=>isKo()?k:LL(k,k))(it.kc.split(" > ").slice(-1)[0]))}</span>`:""}${isWeek(it)?`<span class="hb-week">${LL("🔥 이번 주에도 올라옴","🔥 Posted this week")}</span>`:""}${isNew(it)?`<span class="hb-new">${LL("NEW 최근 3개월 새로 뜸","NEW in the last 3 months")}</span>`:""}</div>`
      +(it.ad?`<div class="hot-addr" lang="ko">📍 ${esc(it.ad)}</div>`:"")+(it.nk?`<div class="hot-note">${it.ad?"":"⚠️ "}${esc(LL(it.nk,it.ne))}</div>`:"")
      +`<div class="hot-stat">${LL(`게시물 <b>${it.p}</b>개 · 최근 ${it.l.slice(5).replace("-","/")}`,`<b>${it.p}</b> posts · latest ${it.l.slice(5).replace("-","/")}`)}</div>`
      +`<div class="hot-acts">${it.u[0]?`<a href="${esc(it.u[0])}" target="_blank" rel="noopener noreferrer">${LL("📷 인스타 게시물","📷 Instagram post")}</a>`:""}<a href="${esc(mapUrl(it))}" target="_blank" rel="noopener noreferrer">${LL(it.ku?"🗺️ 카카오맵":"🗺️ 지도에서 찾기",it.ku?"🗺️ Map":"🗺️ Find on map")}</a>${addBtn(it)}</div>`
      +(extra.length?`<details class="hot-more"><summary>${LL(`게시물 ${extra.length}개 더 보기`,`${extra.length} more posts`)}</summary><ol>${extra.map(u=>`<li><a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(u.replace("https://www.instagram.com",""))}</a></li>`).join("")}</ol></details>`:"")
      +`</li>`;
  }
  /* v42: 장소 수·집계 기간·기준일은 데이터에서 계산 (매주 자동 갱신) */
  function setText(id,ko,en){const el=$(id);if(!el)return;el.dataset.mko=ko;el.dataset.men=en;el.textContent=LL(ko,en);}
  function intro(){
    const n=D.items.length, f=D.items.reduce((m,x)=>x.f&&x.f<m?x.f:m,"9999"), l=D.items.reduce((m,x)=>x.l>m?x.l:m,"");
    const old=(Date.now()-new Date(D.asOf+"T00:00:00Z"))/864e5>14;
    setText("hot-lede",`인스타그램 #부산 #부산여행 #부산맛집 게시물에 자주 나온 ${n}곳을 동네별로 묶었어요.`,`${n} places that keep showing up in #Busan travel and food posts on Instagram, grouped by neighborhood.`);
    setText("hot-src",`자료: 인스타그램 #부산 #부산여행 #부산맛집 게시물 (${f} ~ ${l}, ${D.asOf} 기준 · 매주 월요일 갱신${old?" · 2주 넘게 갱신되지 않았어요":""}). 번호는 게시물 많은 순이에요. 위치·카테고리는 카카오맵 기준이고, 지점이 여러 곳인 가게는 본점에 넣었어요. 방문 전 영업 여부를 꼭 확인해 주세요.`,`Source: Instagram #Busan travel and food posts (${f} – ${l}, as of ${D.asOf} · updated every Monday${old?" · not updated for over 2 weeks":""}). Numbered by post count. Locations and categories follow Kakao Map; chains are listed under their main branch. Check opening hours before you go.`);
  }
  function render(){
    intro();
    const box=$("hot-body"); if(!box) return;
    const list=D.items.filter(it=>st.cat==="all"||it.c===st.cat).slice().sort(st.sort==="recent"?(a,b)=>b.l.localeCompare(a.l)||a.r-b.r:(a,b)=>a.r-b.r||b.l.localeCompare(a.l));
    const groups=D.areas.map(a=>({a,its:list.filter(it=>it.a===a.k)})).filter(g=>g.its.length);
    /* v53: 동네 버튼 = 탭. 누르면 그 동네만 바로 보여 준다(긴 목록을 아래로 내려가지 않게). 고른 동네가 이 카테고리에 없으면 첫 동네 */
    const cur=st.area==="all"?"all":(groups.some(g=>g.a.k===st.area)?st.area:(groups[0]&&groups[0].a.k));
    $("hot-areas").innerHTML=groups.map(g=>`<button type="button" data-hot-go="${g.a.k}" aria-pressed="${cur===g.a.k}">${esc(LL(g.a.ko,g.a.en))}<b>${g.its.length}</b></button>`).join("")
      +(groups.length>1?`<button type="button" data-hot-go="all" class="hot-all" aria-pressed="${cur==="all"}">${esc(LL("전체 동네","All areas"))}<b>${list.length}</b></button>`:"");
    const shown=cur==="all"?groups:groups.filter(g=>g.a.k===cur);
    $("hot-cats").innerHTML=CATS.map(([k,ko,en])=>`<button type="button" data-hot-cat="${esc(k)}" aria-pressed="${st.cat===k}">${esc(LL(ko,en))}</button>`).join("");
    box.innerHTML=shown.length?shown.map(({a,its})=>`<section class="hot-area${a.k==="unknown"?" unknown":""}" id="hot-a-${a.k}" aria-labelledby="hot-h-${a.k}"><header><h3 id="hot-h-${a.k}">${esc(LL(a.ko,a.en))}</h3>${a.gk?`<small>${esc(LL(a.gk,a.ge))}</small>`:""}${a.k==="unknown"?`<small>${LL("카카오맵에서 찾지 못했거나 같은 이름이 여러 곳이라 위치를 정하지 못한 곳이에요.","Not found on Kakao Map, or several shops share the name.")}</small>`:""}<span class="hot-cnt">${LL(its.length+"곳",its.length+(its.length===1?" place":" places"))}</span></header><ol class="hot-grid">${its.map(card).join("")}</ol></section>`).join(""):`<p class="hot-empty">${LL("이 종류의 장소가 없어요.","No places in this category.")}</p>`;
  }
  window.HOT_RENDER=()=>{ WEEK_FROM=dayBefore(7); NEW_FROM=dayBefore(90); render(); };
  /* v53: 탭을 바꾼 뒤 화면을 아래로 내리지 않는다. 목록을 내려 보다가 바꿨으면 탭 줄이 맨 위에 오게 바로(애니메이션 없이) 맞춘다 */
  function keepTop(){ const el=$("hot-cats"); if(!el) return; const top=el.getBoundingClientRect().top; if(top<0) window.scrollTo({top:Math.max(0,scrollY+top-12),behavior:"auto"}); }
  const byR=r=>D.items.find(x=>String(x.r)===String(r));
  /* 넣은 뒤: 경로 화면 → 그 날 탭 → 넣은 줄로 스크롤하고 잠깐 빛나게 */
  function showInRoute(it,msg){
    document.getElementById("route-tab")?.click();
    if(typeof goStep==="function") goStep(5,false);
    const di=CUR_TRIP.findIndex(d=>d.items.some(x=>x.q===it.n));
    if(di>=0&&di!==dayTab){ dayTab=di; window.render?.(); }
    if(msg) say(msg);
    requestAnimationFrame(()=>{
      const art=document.querySelector(`#plan article.day[data-day="${di}"]`);
      const want=isKo()?it.n:(it.e||it.n);
      const li=art&&[...art.querySelectorAll("li")].find(l=>[...l.querySelectorAll(":scope > .li-head .nmlink")].some(b=>b.textContent===want));
      const el=li||art; if(!el) return;
      el.scrollIntoView({behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth",block:"center"});
      if(li){ li.classList.remove("hot-flash"); void li.offsetWidth; li.classList.add("hot-flash"); }
    });
  }
  function say(msg){
    let el=document.getElementById("hot-toast");
    if(!el){ el=document.createElement("div"); el.id="hot-toast"; el.setAttribute("role","status"); document.body.appendChild(el); }
    el.textContent=msg; el.classList.add("on"); clearTimeout(say.t); say.t=setTimeout(()=>el.classList.remove("on"),4200);
  }
  function doAdd(it,di){
    if(!CUR_TRIP[di]||!hotAdd(it,di)) return;
    const nm=isKo()?it.n:(it.e||it.n);
    showInRoute(it,LL(`‘${nm}’을(를) ${di+1}일차에 넣었어요. 노란 상자에서 끌어서 순서를 바꿀 수 있어요.`,`Added ‘${nm}’ to day ${di+1}. Drag it in the yellow box to reorder.`));
  }
  /* 며칠짜리 여행이면 어느 날에 넣을지 고른다 (가장 덜 돌아가는 날에 ⭐ 추천) */
  function pickDay(it){
    const dl=document.getElementById("dlg"), body=document.getElementById("dlgbody"); if(!dl||!body) return;
    const nm=isKo()?it.n:(it.e||it.n), SN_=q=>(CUR_TRIP.flatMap(d=>d.items).find(x=>x.q===q)||{}).name||q;
    const rows=CUR_TRIP.map((d,i)=>{const s=hotSlot(i,it.xy)||[0,0,"",0];return {i,d,extra:s[1],near:s[2],km:s[3]};});
    const best=rows.slice().sort((a,b)=>a.extra-b.extra)[0];
    body.innerHTML=`<div class="dlg drawer"><div><span class="kind">🔥 ${LL("요즘 뜨는 곳","Trending")}</span><h3 id="dlgtitle">${esc(LL(`‘${nm}’ 몇 일차에 넣을까요?`,`Which day for ‘${nm}’?`))}</h3><div class="sub">${LL("그날 장소들 사이에서 가장 덜 돌아가는 자리에 끼워요. 시각·이동은 다시 계산돼요.","It goes where it adds the least detour that day. Times and travel are recalculated.")}</div></div>`
      +`<ul class="pb-list dw-list">${rows.map(r=>`<li><button type="button" class="dw-pick" data-hot-day="${r.i}" data-hot-r="${it.r}"><span class="pb-ic" aria-hidden="true">${r===best?"⭐":"📅"}</span><span class="pb-tx"><span class="pb-top"><span class="pb-nm">${LL(`${r.i+1}일차`,`Day ${r.i+1}`)} · ${esc(typeof GN==="function"?GN(r.d.gu):r.d.gu)}</span><span class="pb-go">${LL("넣기 →","Add →")}</span></span>${r.near?`<small>${esc(LL(`가장 가까운 곳: ${SN_(r.near)} (직선 ${hotKm(r.km)})`,`Closest stop: ${SN_(r.near)} (${hotKm(r.km)})`))}</small>`:""}${r===best&&rows.length>1?`<small class="dw-note">${LL("덜 돌아가요 · 추천","Least detour · suggested")}</small>`:""}</span></button></li>`).join("")}</ul></div>`;
    document.getElementById("dlgclose").textContent=LL("닫기","Close");
    if(dl.showModal&&!dl.open) dl.showModal();
  }
  document.addEventListener("click",e=>{
    const ad=e.target.closest("[data-hot-add]");
    if(ad){ const it=byR(ad.dataset.hotAdd); if(!it||!canAdd()) return; if(!CUR_TRIP.length){ say(LL("먼저 경로로 보기에서 여행을 만들어 주세요.","Make a trip in Route view first.")); return; }
      if(CUR_TRIP.length===1) doAdd(it,0); else pickDay(it); return; }
    const dy=e.target.closest("[data-hot-day]");
    if(dy){ const it=byR(dy.dataset.hotR); document.getElementById("dlg")?.close(); if(it) doAdd(it,+dy.dataset.hotDay); return; }
    const se=e.target.closest("[data-hot-see]");
    if(se){ const it=byR(se.dataset.hotSee); if(it) showInRoute(it); return; }
    const c=e.target.closest("[data-hot-cat]"); if(c){st.cat=c.dataset.hotCat;render();keepTop();document.querySelector(`[data-hot-cat="${CSS.escape(st.cat)}"]`)?.focus({preventScroll:true});return;}
    const g=e.target.closest("[data-hot-go]"); if(g){st.area=g.dataset.hotGo;render();keepTop();document.querySelector(`[data-hot-go="${CSS.escape(st.area)}"]`)?.focus({preventScroll:true});}
  });
  document.addEventListener("change",e=>{if(e.target.id==="hot-sort"){st.sort=e.target.value;render();}});
  /* 언어를 바꾸면 다시 그린다 */
  new MutationObserver(()=>{if(!$("hot-view").hidden)render();}).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  /* v51: 경로가 바뀌면(넣기·빼기) 버튼 상태를 다시 그린다 */
  document.addEventListener("routechange",()=>{if(!$("hot-view").hidden)render();});
  render();
})();
