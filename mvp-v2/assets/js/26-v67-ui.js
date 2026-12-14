/* v67: 내 추천 일정 화면
   ① 맨 위 '여행 티켓': 며칠·날짜·누구랑 + 일차 카드(누르면 그날로) + 큰 '지도에서 시작' 버튼 + 처음 쓰는 사람용 3칸 안내(닫으면 adg-coach67)
      → 원래 버튼 줄(.wz-actions)은 숨기고 티켓 버튼이 그 버튼을 대신 누름
   ② 요약 알약(.summary)은 티켓과 겹쳐 숨김, '날짜별 구 잇기'·계절 비교는 일정 밑으로 내림(기능은 그대로)
   ③ 일차 탭은 화면에 붙어 다니고, 날짜·곳 수를 보여 줌
   ④ 그날 맨 위 '하루 한눈에': 번호·아이콘·시간·이름 + 사이 이동(버스/지하철/도보 분) — 누르면 그 장소로 내려감
   ⑤ 장소마다 번호(작은 지도 번호와 같음), 사진 있는 명소는 작은 사진 */
(function(){
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const WD=()=>M(["일","월","화","수","목","금","토"],["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],["周日","周一","周二","周三","周四","周五","周六"],["日","月","火","水","木","金","土"]);
const dOf=i=>{ const d=new Date((state.start||new Date().toISOString().slice(0,10))+"T00:00:00"); d.setDate(d.getDate()+i); return d; };
const dTxt=d=>{ const w=WD()[d.getDay()]; return M(`${d.getMonth()+1}/${d.getDate()} (${w})`,`${w} ${d.getMonth()+1}/${d.getDate()}`,`${d.getMonth()+1}/${d.getDate()}（${w}）`,`${d.getMonth()+1}/${d.getDate()}(${w})`); };
const ICON={spot:"📍",meal:"🍽️",cafe:"☕",stay:"🛏️"};
const kindOf=li=>["spot","meal","cafe","stay"].find(k=>li.classList.contains(k))||"spot";
let coachOff=(()=>{ try{ return localStorage.getItem("adg-coach67")==="1"; }catch(e){ return false; } })();

function dayInfo(plan){
  const arts=[...plan.querySelectorAll(".days article.day")], tabs=[...plan.querySelectorAll(".day-tabs [data-day-tab]")];
  return arts.map((a,i)=>{ const t=tabs[i]; const lis=[...a.querySelectorAll("ol.line > li")].filter(l=>!l.classList.contains("stay"));
    const gu=(t&&t.querySelector("b")||a.querySelector(".day-gu")||{}).textContent||"";
    let st=t?t.getAttribute("style")||"":"";
    if(!st){ const cs=getComputedStyle(a), g=(cs.getPropertyValue("--g")||cs.getPropertyValue("--c")).trim(); if(g) st=`--g:${g};--gd:${cs.getPropertyValue("--gd").trim()||g};--gs:${cs.getPropertyValue("--gs").trim()||"#f4f4f4"}`; }
    return {a,t,lis,gu,st,cur:t?t.getAttribute("aria-selected")==="true":i===0}; });
}
function who(){ try{ return String(wzSummary(1)).replace(/<[^>]+>/g,"").trim(); }catch(e){ return ""; } }

function hero(pane,plan,days){
  let tk=pane.querySelector(":scope > .tk67");
  const n=days.length||1, nights=Math.max(0,n-1);
  const stops=days.reduce((s,d)=>s+d.lis.length,0);
  const title=n===1?M("부산 당일 여행","Your Busan day trip","釜山一日游","釜山日帰り旅"):M(`부산 ${nights}박 ${n}일`,`Your ${n}-day Busan trip`,`釜山${nights}晚${n}天`,`釜山${nights}泊${n}日`);
  const range=n===1?dTxt(dOf(0)):`${dTxt(dOf(0))} → ${dTxt(dOf(n-1))}`;
  const dayBtns=days.map((d,i)=>`${i?`<li class="arr" aria-hidden="true">→</li>`:""}<li><button type="button" data-tk67="${i}" style="${E(d.st)}" aria-current="${d.cur}"><i>${E(M(`${i+1}일차`,`DAY ${i+1}`,`第${i+1}天`,`${i+1}日目`))}</i><b>${E(d.gu)}</b><small>${E(dTxt(dOf(i)))} · ${E(M(`${d.lis.length}곳`,`${d.lis.length} stops`,`${d.lis.length}处`,`${d.lis.length}か所`))}</small></button>${n>1&&window.daySelect72?window.daySelect72(i):""}</li>`).join("");
  const html=`<div class="tk67-top"><div><span class="tk67-kick">✨ ${E(M("일정이 완성됐어요","Your plan is ready","行程已生成","プラン完成"))}</span><h3>${E(title)}</h3><div class="tk67-meta">📅 ${E(range)}${who()?` · ${E(who())}`:""}</div></div>
    <div class="tk67-stats"><span>📍 ${E(M(`${stops}곳`,`${stops} stops`,`${stops}处`,`${stops}か所`))}</span><span>🚌 ${E(M("대중교통·도보","Bus · subway · walk","公交·地铁·步行","バス・地下鉄・徒歩"))}</span></div></div>
    <ol class="tk67-days">${dayBtns}</ol>
    <div class="tk67-cta"><button type="button" class="tk67-go" data-tk67a="go">🗺️ ${E(M("지도에서 길 따라가기","Follow it on the map","在地图上跟着走","地図でたどる"))}</button></div>
    ${coachOff?"":`<div class="co67"><div><em>1</em>${E(M("일차를 누르면 그날 일정이 나와요","Tap a day to see its plan","点某一天查看当天行程","日をタップでその日の予定"))}</div><div><em>2</em>${E(M("위에서 아래로, 번호 순서대로 다녀요","Go top to bottom, in number order","从上到下，按编号顺序走","上から下へ、番号順に"))}</div><div><em>3</em>${E(M("장소 이름을 누르면 사진·길찾기","Tap a place name for photos & directions","点地名看照片和路线","名前をタップで写真・道案内"))}</div><button type="button" data-tk67a="coach">${E(M("알겠어요, 닫기","Got it","知道了","わかった"))}</button></div>`}`;
  if(!tk){ tk=document.createElement("section"); tk.className="tk67"; const h=pane.querySelector(":scope > .wz-head"); h?h.after(tk):pane.prepend(tk); }
  if(tk._h!==html){ tk._h=html; tk.innerHTML=html; }
}
function glance(d,idx){
  const body=d.a.querySelector(".day-body"); if(!body) return;
  let g=d.a.querySelector(".gl67");
  const parts=[];
  d.lis.forEach((li,i)=>{
    const t=(li.querySelector(".li-head .t")||{}).textContent||"", nm=(li.querySelector(".li-head .nm")||{}).textContent||"";
    parts.push(`<li><button type="button" class="st" data-gl67="${i}" title="${E(nm)}"><span class="ic">${ICON[kindOf(li)]}<i>${i+1}</i></span><small>${E(t)}</small><span class="nm7">${E(nm)}</span></button></li>`);
    const lg=li.querySelector(":scope > .leg2"); if(lg&&i<d.lis.length-1){ const m=[...lg.classList].find(c=>/^m-/.test(c))||""; const b=(lg.querySelector(".leg-main b")||{}).textContent||""; const min=(b.match(/\d.*$/)||[b])[0];
      const ic=m==="m-bus"?"🚌":m==="m-subway"?"🚇":m==="m-walk"?"🚶":m==="m-mix"?"🚌🚇":m==="m-stx"?"🚇🚕":m==="m-taxi"?"🚕":"➜"; parts.push(`<li class="mv ${m}">${ic}<br>${E(min)}</li>`); }
  });
  const html=`<div class="gl67-h"><b>👀 ${E(M("오늘 하루 한눈에","The day at a glance","今日一览","一日のながれ"))}</b><span>${E(M("누르면 그 장소로 가요","Tap to jump","点击跳到该地点","タップで移動"))}</span></div><ol>${parts.join("")}</ol>`;
  if(!g){ g=document.createElement("div"); g.className="gl67"; body.before(g); }
  g.setAttribute("style",d.st);
  if(g._h!==html){ g._h=html; g.innerHTML=html; }
  /* 번호 · 사진 */
  if(!d.a.style.getPropertyValue("--gd")) d.a.style.cssText+=";"+d.st;
  d.lis.forEach((li,i)=>{ const h=li.querySelector(".li-head"); if(h&&!h.querySelector(".n67")) h.insertAdjacentHTML("afterbegin",`<span class="n67">${i+1}</span>`);
    if(kindOf(li)==="spot"&&!li.querySelector(".th67")){ const b=li.querySelector(".nmlink"), r=b&&REG[+b.dataset.r]; const it=r&&r.it; let P=null; try{ P=it&&photoOf({name:it.q||it.name,kind:"spot"}); }catch(e){}
      if(P&&P.src&&h) h.insertAdjacentHTML("afterend",`<img class="th67" src="${E(P.src)}" alt="" loading="lazy" data-r="${b.dataset.r}">`); } });
}
function dayTabs(days){ days.forEach((d,i)=>{ if(d.t&&!d.t.querySelector(".dt67")) d.t.insertAdjacentHTML("beforeend",`<small class="dt67">${E(dTxt(dOf(i)))} · ${E(M(`${d.lis.length}곳`,`${d.lis.length} stops`,`${d.lis.length}处`,`${d.lis.length}か所`))}</small>`); }); }

let busy=false;
function deco(){
  if(busy) return; busy=true;
  try{
    const plan=document.getElementById("plan"); if(!plan||!plan.offsetParent) return;
    const pane=plan.closest(".wz-pane"); if(!pane) return;
    const days=dayInfo(plan); if(!days.length){ const t=pane.querySelector(":scope > .tk67"); if(t) t.remove(); plan.classList.remove("pl67"); return; }
    plan.classList.add("pl67");
    hero(pane,plan,days); dayTabs(days); days.forEach(glance);
  } catch(err){ console.error(err); } finally { setTimeout(()=>{ busy=false; },0); }
}
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-tk67a]");
  if(a){ const pane=a.closest(".wz-pane"), acts=pane&&pane.querySelector(":scope > .wz-actions"), bs=acts?[...acts.querySelectorAll("button")]:[];
    if(a.dataset.tk67a==="go"&&bs[0]) bs[0].click();
    else if(a.dataset.tk67a==="gu"&&bs[1]) bs[1].click();
    else if(a.dataset.tk67a==="re"&&bs[2]) bs[2].click();
    else if(a.dataset.tk67a==="coach"){ coachOff=true; try{ localStorage.setItem("adg-coach67","1"); }catch(_){} const c=a.closest(".co67"); if(c) c.remove(); const t=document.querySelector(".tk67"); if(t) t._h=""; deco(); }
    return; }
  const d=e.target.closest("[data-tk67]");
  if(d){ const tab=document.querySelector(`#plan .day-tabs [data-day-tab="${d.dataset.tk67}"]`); if(tab) tab.click(); setTimeout(()=>{ const dt=document.querySelector("#plan .day-tabs"); if(dt) dt.scrollIntoView({block:"start",behavior:"smooth"}); deco(); },60); return; }
  const g=e.target.closest("[data-gl67]");
  if(g){ const art=g.closest("article.day"); const lis=[...art.querySelectorAll("ol.line > li")].filter(l=>!l.classList.contains("stay")); const li=lis[+g.dataset.gl67];
    if(li){ li.scrollIntoView({block:"center",behavior:"smooth"}); li.classList.add("fl67"); setTimeout(()=>li.classList.remove("fl67"),1400); } return; }
  const th=e.target.closest(".th67[data-r]"); if(th&&typeof openPlace==="function"){ openPlace(+th.dataset.r); }
});
let raf=0; const sched=()=>{ if(raf) return; raf=requestAnimationFrame(()=>{ raf=0; deco(); }); };
new MutationObserver(muts=>{ if(muts.every(m=>m.target.closest&&m.target.closest(".tk67,.gl67"))) return; sched(); }).observe(document.getElementById("route-view")||document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","aria-selected","class"]});
sched();
})();
