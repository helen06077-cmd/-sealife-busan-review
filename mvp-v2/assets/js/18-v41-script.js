/* ===== v41 장소 상태 반영 (2026-11-30) =====
   가게가 문을 닫았거나 옮겼을 때 일정·경로·시각·교통비를 바로 다시 짠다.
   ① 여행자가 직접: 가게 상세 창 '🚫 문 닫았어요' / '📍 다른 곳으로 옮겼어요(새 주소)' / '✅ 아직 영업해요'
      → 이 브라우저(localStorage 'adgPlaceUser')에 기억. 새 주소는 OpenStreetMap Nominatim(키 없음)으로 좌표를 찾는다.
   ② 자료로: check-places.py가 지방행정 인허가(일반·휴게음식점) 파일과 대조해 넣은 window.PLACE_STATUS(폐업·이전·휴업, 확인일)
   반영 방식: 원래 FOOD·COORDS·PLACE_STOPS·ROAD를 따로 보관해 두고, 바뀔 때마다 원래대로 되돌린 뒤 지금 상태를 다시 얹는다(되돌리기 가능).
   - 문 닫음: FOOD 목록에서 뺀다 → 일정 생성이 다음으로 좋은 가게를 고른다. 내가 '갈아 끼운' 자리에 있었으면 그 바꿈도 지운다.
   - 옮김: 좌표·주소(·구)를 바꾸고, 근처 버스 정류장을 새로 찾고, 옛 위치로 그린 길 선을 지운다(인터넷이 되면 새로 받아 옴).
   - 휴업: 빼지 않고 일정 카드에 경고만. */
(function(){
'use strict';
const KEY='adgPlaceUser', today=()=>new Date().toISOString().slice(0,10);
const DATA=window.PLACE_STATUS||{items:{}};
let USER={}; try{ USER=JSON.parse(localStorage.getItem(KEY)||'{}')||{}; }catch(e){ USER={}; }
const saveUser=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(USER)); }catch(e){} };
/* 원본 보관 */
const ORIG_FOOD={}; Object.entries(FOOD).forEach(([g,v])=>{ ORIG_FOOD[g]={}; ["food","cafe"].forEach(k=>{ if(v[k]) ORIG_FOOD[g][k]=v[k].map(r=>({...r})); }); });
const ORIG_C={}, ORIG_PS={}, ROAD_BAK={};
const GU_RE=/(중구|서구|동구|영도구|부산진구|동래구|남구|북구|해운대구|사하구|금정구|강서구|연제구|수영구|사상구|기장군)/;
function statusOf(n){ const u=USER[n]; if(u) return u.s==="open"?null:{...u,by:"user"}; const d=(DATA.items||{})[n]; return d?{...d,by:"data"}:null; }
window.placeStatus41=statusOf;
function nearStops(p){ return Object.entries(BUS_STOPS).filter(([id,s])=>/[가-힣]/.test(s[0])&&!/택시/.test(s[0])).map(([id,s])=>[id,kmBetween(p,[s[1],s[2]])]).filter(x=>x[1]<=0.45).sort((a,b)=>a[1]-b[1]).slice(0,4).map(x=>x[0]); }
function purgeRoads(n){
  const hit=k=>k.startsWith(n+"\t")||k.includes("\t"+n+"|");
  const R=window.ROAD||{}; Object.keys(R).forEach(k=>{ if(hit(k)){ ROAD_BAK[k]=R[k]; delete R[k]; } });
  try{ Object.keys(ROAD_LIVE).forEach(k=>{ if(hit(k)) delete ROAD_LIVE[k]; }); }catch(e){}
}
function clearCaches(){ [LEG_CACHE,BUS_CACHE].forEach(o=>Object.keys(o).forEach(k=>delete o[k])); try{ FOOD_IDX=null; }catch(e){} }
let applied=[];
function apply(){
  /* 1) 원래대로 */
  Object.entries(ORIG_FOOD).forEach(([g,v])=>{ Object.entries(v).forEach(([k,arr])=>{ FOOD[g][k]=arr.map(r=>({...r})); }); });
  /* 좌표는 배열을 바꿔 끼우지 않고 안의 값만 바꾼다(지도 화면이 처음에 같은 배열을 들고 감) */
  Object.entries(ORIG_C).forEach(([n,c])=>{ if(c&&COORDS[n]){ COORDS[n][0]=c[0]; COORDS[n][1]=c[1]; } else if(c) COORDS[n]=c.slice(); else delete COORDS[n]; });
  Object.entries(ORIG_PS).forEach(([n,v])=>{ if(v) PLACE_STOPS[n]=v; else delete PLACE_STOPS[n]; });
  const R=window.ROAD||{}; Object.entries(ROAD_BAK).forEach(([k,v])=>{ R[k]=v; delete ROAD_BAK[k]; });
  /* 2) 지금 상태 얹기 */
  applied=[];
  const names=new Set([...Object.keys(DATA.items||{}),...Object.keys(USER)]);
  names.forEach(n=>{
    const st=statusOf(n); if(!st) return;
    let g0=null,k0=null; Object.entries(FOOD).forEach(([g,v])=>["food","cafe"].forEach(k=>{ if((v[k]||[]).some(r=>r.name===n)){ g0=g; k0=k; } }));
    if(!g0) return;   /* 이 앱 목록에 없는 가게 */
    if(st.s==="closed"){
      FOOD[g0][k0]=FOOD[g0][k0].filter(r=>r.name!==n);
      if(state.swaps) Object.keys(state.swaps).forEach(k=>{ if(String(state.swaps[k]).split("\t").pop()===n) delete state.swaps[k]; });
      if(state.lego) Object.keys(state.lego).forEach(k=>{ const v=state.lego[k]; if(Array.isArray(v)) state.lego[k]=v.filter(x=>!(x&&x.q===n)); });
      applied.push({n,st,g:g0,k:k0});
    } else if(st.s==="moved"&&Number.isFinite(st.la)&&Number.isFinite(st.lo)){
      if(!(n in ORIG_C)) ORIG_C[n]=COORDS[n]?COORDS[n].slice():null; if(!(n in ORIG_PS)) ORIG_PS[n]=PLACE_STOPS[n]||null;
      if(COORDS[n]){ COORDS[n][0]=st.la; COORDS[n][1]=st.lo; } else COORDS[n]=[st.la,st.lo]; PLACE_STOPS[n]=nearStops(COORDS[n]); purgeRoads(n);
      const rec=FOOD[g0][k0].find(r=>r.name===n); rec.addr=st.addr||rec.addr; rec.loc="moved";
      const g1=(GU_RE.exec(st.addr||"")||[])[1];
      if(g1&&g1!==g0&&FOOD[g1]){ FOOD[g0][k0]=FOOD[g0][k0].filter(r=>r.name!==n); (FOOD[g1][k0]=FOOD[g1][k0]||[]).push(rec); }
      applied.push({n,st,g:g1||g0,k:k0});
    } else if(st.s==="moved"){ applied.push({n,st,g:g0,k:k0,pending:1}); }
    else if(st.s==="paused"||st.s==="check"){ applied.push({n,st,g:g0,k:k0}); }
  });
  clearCaches();
}
/* 휴업·옮김은 일정 카드에 표시 */
const _bt41=window.buildTrip;
window.buildTrip=function(home,ctx){
  const trip=_bt41.apply(this,arguments);
  try{ trip.forEach(d=>(d.items||[]).forEach(it=>{ if(it.kind!=="meal"&&it.kind!=="cafe") return; const st=statusOf(it.q); if(!st) return;
    const w=st.s==="paused"?L(`⏸ 휴업 중일 수 있어요(${st.date||""} ${st.by==="data"?"인허가 자료":"내 표시"}) · 가기 전에 확인해 줘`,`⏸ May be temporarily closed (${st.date||""}, ${st.by==="data"?"licence data":"you"}) · check before going`)
      :st.s==="check"?L(`⚠ 인허가 자료에 ${st.date||""} 폐업으로 나와요(일반음식점) · 가기 전에 영업하는지 확인해 줘`,`⚠ Licence data lists it as closed (${st.date||""}) · check it’s open before going`)
      :st.s==="moved"?L(`📍 옮긴 곳으로 안내해요: ${st.addr||""}`,`📍 Routed to the new location: ${st.addr||""}`):null;
    if(w) it.warn=(it.warn||[]).concat(w); })); }catch(e){ console.error(e); }
  return trip;
};
/* 새 주소 → 좌표 (Nominatim, 부산 안에서) */
async function geocode(addr){
  const tries=[addr, addr.replace(/\s*\d+층.*$/,"").replace(/\(.*\)/,"").trim(), addr.replace(/(\d+)(-\d+)?\s.*$/,"$1$2")];
  for(const q of [...new Set(tries)]){ if(!q) continue;
    const u="https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=kr&viewbox=128.75,35.40,129.32,34.88&bounded=1&q="+encodeURIComponent(/부산/.test(q)?q:"부산 "+q);
    try{ const r=await fetch(u,{headers:{"Accept-Language":"ko"}}); if(!r.ok) continue; const j=await r.json(); if(j&&j[0]) return [+(+j[0].lat).toFixed(6),+(+j[0].lon).toFixed(6)]; }catch(e){ return "offline"; } }
  return null;
}
/* 자료로 옮김이 나왔는데 좌표가 없으면 열 때 한 번 찾는다 */
async function fillPending(){
  let changed=false;
  for(const [n,d] of Object.entries(DATA.items||{})){ if(d.s!=="moved"||Number.isFinite(d.la)||USER[n]) continue;
    const c=await geocode(d.addr||""); if(Array.isArray(c)){ d.la=c[0]; d.lo=c[1]; changed=true; } await new Promise(r=>setTimeout(r,1100)); }
  if(changed){ apply(); render(); }
}
/* 상세 창에 '가게 정보가 바뀌었나요?' */
const _ph41=window.placeHTML;
window.placeHTML=function(r){
  let h=_ph41(r); const it=r&&r.it; if(!it||(it.kind!=="meal"&&it.kind!=="cafe")) return h;
  const n=it.q, st=statusOf(n), u=USER[n], d=(DATA.items||{})[n], rec=(()=>{ try{ return foodRec(n); }catch(e){ return null; } })();
  const info=st?(st.s==="check"?L("⚠ 인허가 자료에 폐업(확인 필요)","⚠ Licence data says closed (unconfirmed)"):st.s==="moved"?L(`📍 옮김 · ${st.addr||""}`,`📍 Moved · ${st.addr||""}`):st.s==="paused"?L("⏸ 휴업","⏸ Temporarily closed"):L("🚫 문 닫음","🚫 Closed"))+` · ${st.date||""} · ${st.by==="data"?L(`인허가 자료(${DATA.date||""} 확인)`,`licence data (checked ${DATA.date||""})`):L("내가 표시","marked by you")}`:"";
  const sec=`<div class="dlgsec pl41" data-pl41="${esc(n)}"><span class="label">${L("가게 정보가 바뀌었나요?","Has this place changed?")}</span>`
    +(info?`<p class="pl41-st">${esc(info)}</p>`:"")
    +`<div class="linkrow pl41-btns">`
    +(u||d?`<button type="button" class="map-btn" data-pl41-act="reset">↩ ${L(u?"내 표시 지우기":"아직 영업해요","Undo my mark")}</button>`:"")
    +(!(st&&st.s==="closed")?`<button type="button" class="map-btn" data-pl41-act="closed">🚫 ${L("문 닫았어요","It’s closed")}</button>`:"")
    +`<button type="button" class="map-btn" data-pl41-act="move">📍 ${L("다른 곳으로 옮겼어요","It moved")}</button>`
    +(rec&&rec.url?`<a href="${esc(rec.url)}" target="_blank" rel="noopener">${L("카카오맵에서 지금 상태 보기 ↗","Check on Kakao Map ↗")}</a>`:"")+`</div>`
    +`<div class="pl41-move" hidden><input type="text" class="pl41-addr" placeholder="${esc(L("새 주소 (예: 부산 해운대구 구남로 24)","New address (e.g. 24 Gunam-ro, Haeundae-gu, Busan)"))}" aria-label="${esc(L("새 주소","New address"))}"><button type="button" class="map-btn primary" data-pl41-act="find">${L("이 주소로 옮기기","Use this address")}</button><p class="pl41-msg" aria-live="polite"></p></div>`
    +`<p class="pl41-note">${L("누르면 이 일정에서 바로 빼거나 새 위치로 길을 다시 짜요. 이 브라우저에만 기억해요.","Your plan, route, times and fares update right away. Saved in this browser only.")}</p></div>`;
  return h.replace(/<\/div>$/,sec+"</div>");
};
function closeDlg(){ const d=document.getElementById("dlg"); if(d&&d.open) d.close(); }
function rerun(){ apply(); render(); }
window.adgPlaceRefresh=()=>{ rerun(); fillPending(); };
document.addEventListener("click",async e=>{
  const b=e.target.closest("[data-pl41-act]"); if(!b) return;
  const box=b.closest("[data-pl41]"), n=box&&box.dataset.pl41; if(!n) return; const act=b.dataset.pl41Act;
  if(act==="closed"){ USER[n]={s:"closed",date:today()}; saveUser(); closeDlg(); rerun(); }
  else if(act==="reset"){ if(USER[n]) delete USER[n]; else USER[n]={s:"open",date:today()}; saveUser(); closeDlg(); rerun(); }
  else if(act==="move"){ const m=box.querySelector(".pl41-move"); m.hidden=!m.hidden; if(!m.hidden) m.querySelector("input").focus(); }
  else if(act==="find"){
    const addr=box.querySelector(".pl41-addr").value.trim(), msg=box.querySelector(".pl41-msg"); if(!addr){ msg.textContent=L("새 주소를 적어 줘","Type the new address"); return; }
    msg.textContent=L("주소를 찾는 중…","Looking up the address…"); b.disabled=true;
    const c=await geocode(addr); b.disabled=false;
    if(c==="offline"){ msg.textContent=L("인터넷이 안 돼서 주소를 못 찾았어요. 연결되면 다시 눌러 줘","No internet, so the address couldn’t be found. Try again when online"); return; }
    if(!c){ msg.textContent=L("부산 안에서 이 주소를 못 찾았어요. 도로명 + 건물 번호로 적어 줘(예: 구남로 24)","Couldn’t find that address in Busan. Try street name + number"); return; }
    USER[n]={s:"moved",addr:/부산/.test(addr)?addr:"부산 "+addr,la:c[0],lo:c[1],date:today()}; saveUser(); closeDlg(); rerun(); }
});
document.addEventListener("keydown",e=>{ if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("pl41-addr")){ e.preventDefault(); e.target.closest("[data-pl41]").querySelector('[data-pl41-act="find"]').click(); } });
/* 일정 위 알림 줄: 반영한 변경 */
function banner(){
  const el=document.getElementById("place41"); if(!el) return;
  if(!applied.length){ el.innerHTML=""; return; }
  const nm=x=>{ try{ return FN(x.n); }catch(e){ return x.n; } };
  const row=x=>{ const s=x.st, src=s.by==="data"?L("인허가 자료","licence data"):L("내 표시","you");
    const what=s.s==="check"?L("인허가 자료에 폐업 → 카페는 휴게음식점으로 바꿨을 수 있어 그대로 두고 경고","licence says closed → kept with a warning (may have re-registered)"):s.s==="closed"?L("문 닫음 → 일정에서 빼고 다른 가게로","closed → replaced in your plan"):s.s==="paused"?L("휴업일 수 있음 → 그대로 두고 경고","may be paused → kept, with a warning"):x.pending?L(`옮김(${s.addr||""}) → 위치를 찾는 중`,`moved (${s.addr||""}) → locating`):L(`옮김 → 새 위치(${s.addr||""})로 길을 다시 짬`,`moved → re-routed to ${s.addr||""}`);
    return `<li><b>${esc(nm(x))}</b> ${esc(what)} <small>${esc(`${s.date||""} · ${src}`)}</small>${s.by==="user"?` <button type="button" class="pl41-undo" data-pl41-undo="${esc(x.n)}">${L("되돌리기","Undo")}</button>`:""}</li>`; };
  el.innerHTML=`<div class="pl41-h"><b>🔄 ${L("가게 정보 바뀐 것 반영","Place updates applied")}</b>${DATA.date?`<span>${esc(L(`인허가 자료 ${DATA.date} 확인 · ${DATA.stats?`${DATA.stats.checked}곳 중 폐업 ${DATA.stats.closed}·이전 ${DATA.stats.moved}·휴업 ${DATA.stats.paused}·확인 필요 ${DATA.stats.check||0}·모름 ${DATA.stats.notfound}`:""}`,`Licence data checked ${DATA.date}`))}</span>`:""}</div><ul>${applied.map(row).join("")}</ul>`;
}
document.addEventListener("click",e=>{ const b=e.target.closest("[data-pl41-undo]"); if(!b) return; delete USER[b.dataset.pl41Undo]; saveUser(); rerun(); });
document.addEventListener("routechange",banner);
Object.assign(I18N_X,{"Has this place changed?":["这家店有变化吗？","お店の情報が変わりましたか？"],"It’s closed":["已关门","閉店しました"],"It moved":["已搬迁","移転しました"],"Undo my mark":["撤销标记","印を取り消す"],
  "Use this address":["用这个地址","この住所にする"],"Place updates applied":["已反映店铺变化","お店の変更を反映"],"Undo":["撤销","元に戻す"],"Check on Kakao Map ↗":["在Kakao地图查看 ↗","カカオマップで確認 ↗"],
  "Your plan, route, times and fares update right away. Saved in this browser only.":["行程、路线、时间和交通费会立即更新。仅保存在此浏览器。","日程・ルート・時刻・交通費がすぐ更新されます。このブラウザにだけ保存します。"]});
/* 시작: 반영할 것이 있으면 다시 그린다 */
if(Object.keys(USER).length||Object.keys(DATA.items||{}).length){ apply(); render(); }
fillPending();
})();
