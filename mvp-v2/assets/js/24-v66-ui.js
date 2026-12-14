/* v66: 지도 한 화면.
   - 지도가 화면 전체, 둘러보기/추천 경로는 지도 위 패널.
     · 데스크톱: 왼쪽 떠 있는 카드, ‹ 버튼으로 머리(모드 전환 + 다음 갈 곳 한 줄)만 남기고 접기
     · 폰(≤900px): 아래 시트 — 손잡이를 끌거나 눌러 작게(한 줄)/반/크게
   - 머리 한 줄: 추천 경로면 '다음 갈 곳 + ▶ 길 안내 + ✓ 도착', 둘러보기면 '지도에 N곳 + 🔍 찾기'.
   - 목록에서 장소를 누르면(폰) 시트가 내려가 지도가 보인다. 기존 기능·버튼은 그대로 쓰고 자리만 옮김. */
(function(){
const $=id=>document.getElementById(id);
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const sb=$("map-sidebar"), ws=document.querySelector(".map-workspace"), wrap=document.querySelector(".map-canvas-wrap"), mode=$("map-mode");
if(!sb||!ws||!mode) return;
const phone=()=>matchMedia("(max-width:900px)").matches;
const lmap=()=>window.ADG_LOC&&window.ADG_LOC.map();
const fixMap=()=>{ const m=lmap(); if(m) setTimeout(()=>m.invalidateSize(),40); };

/* 머리 · 몸 나누기 */
const head=document.createElement("div"); head.className="sh66-head";
head.innerHTML=`<button type="button" class="sh66-handle" aria-label=""></button><div class="sh66-top"></div><div class="sh66-peek" aria-live="polite"></div>`;
const body=document.createElement("div"); body.className="sh66-body";
[...sb.childNodes].forEach(n=>{ if(n!==mode) body.appendChild(n); });
head.querySelector(".sh66-top").appendChild(mode);
const fold=document.createElement("button"); fold.type="button"; fold.className="sh66-fold"; fold.innerHTML=`<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 10.5 8 6l4.5 4.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`; head.querySelector(".sh66-top").appendChild(fold);
sb.append(head,body);
const peek=head.querySelector(".sh66-peek"), handle=head.querySelector(".sh66-handle");

/* 상태: peek / half / full */
let st=phone()?"half":"full";
function sizes(){ const H=ws.clientHeight; return {peek:head.offsetHeight+14, half:Math.round(H*.5), full:H-70}; }
function apply(s,anim=true){
  st=s; sb.classList.toggle("sh66-peekst",s==="peek");
  fold.querySelector("path").setAttribute("d",s==="peek"?"M3.5 6 8 10.5 12.5 6":"M3.5 10.5 8 6l4.5 4.5"); fold.setAttribute("aria-label",s==="peek"?M("펼치기","Expand","展开","開く"):M("접기","Collapse","收起","たたむ"));
  handle.setAttribute("aria-label",M("목록 크기 바꾸기","Resize list","调整列表大小","リストの大きさ"));
  if(phone()){ const z=sizes(); sb.style.setProperty("--sh",z[s]+"px"); wrap&&wrap.style.setProperty("--shp",Math.min(z[s],z.half)+"px"); }
  else { sb.style.removeProperty("--sh"); }
  fixMap();
}
fold.addEventListener("click",()=>apply(st==="peek"?"full":"peek"));
/* 끌기 */
let drag=null;
function down(e){ if(!phone()) return; drag={y:e.clientY,h:sb.offsetHeight,moved:false}; sb.classList.add("sh66-drag"); try{ handle.setPointerCapture(e.pointerId); }catch(_){} }
function move(e){ if(!drag) return; const dy=e.clientY-drag.y; if(Math.abs(dy)>4) drag.moved=true; const z=sizes(); const h=Math.max(z.peek,Math.min(z.full,drag.h-dy)); sb.style.setProperty("--sh",h+"px"); }
function up(e){ if(!drag) return; sb.classList.remove("sh66-drag"); const z=sizes(), h=sb.offsetHeight, moved=drag.moved; drag=null;
  if(!moved){ apply(st==="peek"?"half":st==="half"?"full":"peek"); return; }
  const best=["peek","half","full"].sort((a,b)=>Math.abs(z[a]-h)-Math.abs(z[b]-h))[0]; apply(best); }
handle.addEventListener("pointerdown",down); handle.addEventListener("pointermove",move); handle.addEventListener("pointerup",up); handle.addEventListener("pointercancel",up);
/* 머리 한 줄(빈 곳)을 끌어도 됨 */
peek.addEventListener("pointerdown",e=>{ if(e.target.closest("button")) return; down(e); try{ peek.setPointerCapture(e.pointerId); }catch(_){} });
peek.addEventListener("pointermove",move); peek.addEventListener("pointerup",e=>{ if(e.target.closest("button")) return; up(e); }); peek.addEventListener("pointercancel",up);

/* 머리 한 줄 내용 */
let lastPk="";
function paintPeek(){
  const m=sb.dataset.mode, g=$("route-guide"); let h="";
  if(m==="route"&&g&&!g.hidden){
    const now=g.querySelector(".tl-stop.now"), done=g.querySelectorAll(".tl-done li").length, stops=g.querySelectorAll(".tl-stop").length+done;
    if(now){ const nm=(now.querySelector(".rg-name")||{}).textContent||"", sub=(now.querySelector(".rg-sub")||{}).textContent||"", num=(now.querySelector(".tl-dot")||{}).textContent||"";
      h=`<span class="pk-n">${E(num.trim()||"▶")}</span><span class="pk-t"><small>${E(M("다음 갈 곳","NEXT STOP","下一站","次の行き先"))} · ${done}/${stops}</small><b>${E(nm)}</b><span>${E(sub)}</span></span>`
       +(now.querySelector(".rg-navgo")?`<button type="button" class="pk-b go" data-pk="nav">${E(M("실시간 안내","Live guide","实时导航","リアルタイム案内"))}</button>`:"")
       ; }
    else if(g.querySelector(".tl-stop.later")){   /* v90: 지도에서 다른 일차를 고른 경우 → 그날 첫 장소 미리 보기 */
      const f=g.querySelector(".tl-stop.later"), dl=(g.querySelector(".tl-day")||{}).textContent||"", nm=(f.querySelector(".tl-row b")||{}).textContent||"", sub=(f.querySelector(".tl-row small")||{}).textContent||"", num=(f.querySelector(".tl-dot")||{}).textContent||"";
      h=`<span class="pk-n ex">${E(num.trim()||"▶")}</span><span class="pk-t"><small>${E(dl)} · ${E(M("미리 보기","PREVIEW","预览","プレビュー"))}</small><b>${E(nm)}</b><span>${E(sub)}</span></span>`; }
    else if(stops) h=`<span class="pk-n">🎉</span><span class="pk-t"><small>${done}/${stops}</small><b>${E(M("오늘 일정 끝!","All done for today!","今天的行程完成！","今日の予定おわり！"))}</b></span>`;
  } else if(m==="explore"){
    const c=($("map-count")||{}).textContent||"";
    h=`<span class="pk-n ex">📍</span><span class="pk-t"><small>${E(M("둘러보기","EXPLORE","随便逛逛","見て回る"))}</small><b>${E(c||M("지도의 핀을 눌러 보세요","Tap a pin on the map","点地图上的图钉","地図のピンをタップ"))}</b><span>${E(M("핀을 누르거나 위로 올려 목록 보기","Tap a pin, or pull up for the list","点图钉，或上拉查看列表","ピンをタップ、上に引くとリスト"))}</span></span><button type="button" class="pk-b" data-pk="find">🔍 ${E(M("찾기","Search","搜索","検索"))}</button>`;
  }
  if(h!==lastPk){ lastPk=h; peek.innerHTML=h; if(st==="peek"||phone()) requestAnimationFrame(()=>apply(st)); }
}
peek.addEventListener("click",e=>{ const b=e.target.closest("[data-pk]"); if(!b) return; const g=$("route-guide");
  if(b.dataset.pk==="nav"){ const x=g&&g.querySelector(".tl-stop.now .rg-navgo"); if(x) x.click(); }
  else if(b.dataset.pk==="done"){ const x=g&&g.querySelector(".tl-stop.now .rg-go"); if(x) x.click(); }
  else if(b.dataset.pk==="find"){ apply(phone()?"full":"full"); setTimeout(()=>{ const s=$("place-search"); if(s){ s.focus(); s.scrollIntoView({block:"nearest"}); } },330); }
});
/* 모드 바꾸면 펼침 */
mode.addEventListener("click",e=>{ if(e.target.closest("button")&&st==="peek") setTimeout(()=>apply(phone()?"half":"full"),0); });
/* 폰: 목록에서 장소를 고르면 시트를 내려 지도를 보여 줌 */
body.addEventListener("click",e=>{ if(!phone()) return; if(e.target.closest("#place-list button, #place-list li, [data-rg-zoom]")&&!e.target.closest("a")) setTimeout(()=>apply("peek"),120); },true);

let raf=0; const sched=()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; try{ paintPeek(); }catch(err){ console.error(err); } }); };
new MutationObserver(sched).observe(body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:["hidden","class"]});
new MutationObserver(sched).observe(sb,{attributes:true,attributeFilter:["data-mode"]});
let wasPhone=phone(); addEventListener("resize",()=>{ const p=phone(); if(p!==wasPhone){ wasPhone=p; apply(p?"half":"full"); } else apply(st); });
/* 지도 탭을 열 때: 폰이면 지도 칸이 화면에 꽉 차게 맞춤 */
const mv=$("map-view");
if(mv) new MutationObserver(()=>{ if(!mv.hidden){ apply(st); sched(); if(phone()) setTimeout(()=>ws.scrollIntoView({block:"start",behavior:"smooth"}),120); } }).observe(mv,{attributes:true,attributeFilter:["hidden"]});
apply(st); sched();
})();
