(function(){
"use strict";
const $=id=>document.getElementById(id);
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const esc5=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- 2) 언어별 타이틀 ---------- */
const TITLE={ko:["어","데","GO","어데GO"],en:["A","de","GO","Ade GO"],zh:["去","哪","GO","去哪GO"],ja:["ど","こ","GO","どこGO"]};
function setTitle(){
  const t=TITLE[state.lang]||TITLE.ko, h1=$("intro-h1"); if(!h1) return;
  h1.setAttribute("aria-label",t[3]);
  h1.querySelectorAll(".adg-word > b .adg-letter").forEach((el,i)=>{ if(el.textContent!==t[i]) el.textContent=t[i]; });
  perchSoon();
}

/* ---------- 1) 캐릭터 앞발을 글자 잉크 윗변에 ---------- */
function polyX(s){ /* "polygon(0 80%, 8% 75%, ...)" → x 범위와 위쪽 y(0~1) */
  const pts=[...String(s).matchAll(/(-?[\d.]+)%?\s+(-?[\d.]+)%/g)].map(m=>[+m[1]/100,+m[2]/100]);
  if(!pts.length) return null;
  return {x0:Math.min(...pts.map(p=>p[0])),x1:Math.max(...pts.map(p=>p[0])),y0:Math.min(...pts.map(p=>p[1]))};
}
function inkTops(letter){
  const cs=getComputedStyle(letter), fs=parseFloat(cs.fontSize), W=Math.ceil(letter.offsetWidth), H=Math.ceil(letter.offsetHeight);
  if(!W||!H) return null;
  const pr=document.createElement("i"); pr.style.cssText="display:inline-block;width:0;height:0;vertical-align:baseline";
  letter.appendChild(pr); const base=pr.offsetTop; pr.remove();
  const pad=Math.ceil(fs*.3), cv=document.createElement("canvas"); cv.width=W+pad*2; cv.height=H+pad*2;
  const cx=cv.getContext("2d",{willReadFrequently:true});
  cx.font=`${cs.fontStyle} ${cs.fontWeight} ${fs}px ${cs.fontFamily}`;
  try{ cx.letterSpacing=cs.letterSpacing==="normal"?"0px":cs.letterSpacing; }catch(e){}
  cx.lineJoin="round"; cx.lineWidth=fs*.075; cx.strokeStyle="#000"; cx.fillStyle="#000";
  const txt=letter.textContent; cx.strokeText(txt,pad,pad+base); cx.fillText(txt,pad,pad+base);
  const d=cx.getImageData(0,0,cv.width,cv.height).data, top=new Array(W).fill(null);
  for(let x=0;x<W;x++){ const X=x+pad; for(let y=0;y<cv.height;y++){ if(d[(y*cv.width+X)*4+3]>110){ top[x]=y-pad; break; } } }
  return {top,W,H,fs};
}
function pawInk(top,a,b){ /* 앞발 가운데 60% 칸에서 가장 높은 잉크와 덮인 비율 */
  const s=Math.round(a+(b-a)*.2), e=Math.round(b-(b-a)*.2); let n=0,hit=0,best=Infinity;
  for(let x=s;x<=e;x++){ n++; const t=top[x]; if(t!=null){ hit++; if(t<best) best=t; } }
  return {t:best,cov:n?hit/n:0};
}
function perchFit(){
  document.querySelectorAll(".adg-word > b").forEach(b=>{
    const letter=b.querySelector(".adg-letter"), body=b.querySelector(".adg-perch-body"), paws=b.querySelector(".adg-perch-paws");
    if(!letter||!body||!paws) return;
    const ink=inkTops(letter); if(!ink) return;
    const cs=getComputedStyle(b), Lp=polyX(cs.getPropertyValue("--left-paw")), Rp=polyX(cs.getPropertyValue("--right-paw"));
    const Wp=body.offsetWidth, Hp=body.offsetHeight; if(!Lp||!Rp||!Wp||!Hp) return;
    const hx=parseFloat(cs.getPropertyValue("--hang-x"))||50, def=ink.W*hx/100;
    let best=null;
    for(let c=Math.round(ink.W*.15);c<=Math.round(ink.W*.85);c++){
      const left=c-Wp/2, l=pawInk(ink.top,left+Lp.x0*Wp,left+Lp.x1*Wp), r=pawInk(ink.top,left+Rp.x0*Wp,left+Rp.x1*Wp);
      const sc=(l.cov<.55?1e4:0)+(r.cov<.55?1e4:0)+(isFinite(l.t)&&isFinite(r.t)?Math.abs(l.t-r.t)*2:1e4)+Math.abs(c-def)*.12;
      if(!best||sc<best.sc) best={sc,c,l:l.t,r:r.t};
    }
    if(!best||!isFinite(best.l)||!isFinite(best.r)) return;
    const pawH=(1-Math.min(Lp.y0,Rp.y0))*Hp, ov=pawH*.2;            /* 앞발 높이의 20%를 글자 윗변 아래로 걸친다 */
    const tl=best.l+ov, tr=best.r+ov, common=(tl+tr)/2, lim=pawH*.3;
    const dl=Math.max(-lim,Math.min(lim,tl-common)), dr=Math.max(-lim,Math.min(lim,tr-common));
    [body,paws].forEach(el=>{ el.style.left=best.c+"px"; el.style.bottom=(ink.H-common)+"px"; });
    paws.style.setProperty("--dl",dl.toFixed(1)+"px"); paws.style.setProperty("--dr",dr.toFixed(1)+"px");
  });
}
let perchT=0;
function perchSoon(){ clearTimeout(perchT); perchT=setTimeout(()=>{ const go=()=>{ try{perchFit();}catch(e){console.error(e);} };
  if(document.fonts&&document.fonts.ready) document.fonts.ready.then(go); else go(); },60); }
addEventListener("resize",perchSoon);
$("go-intro")&&$("go-intro").addEventListener("click",()=>setTimeout(perchSoon,30));

/* ---------- 3) 가족 인원 ---------- */
const FAM_T=new Set(["fa","o","k"]);
let fam=(()=>{ try{ const f=JSON.parse(localStorage.getItem("adg-fam56")||"null"); if(f&&f.ad>=1) return f; }catch(e){} return {ad:2,ch:0,se:0}; })();
fam={ad:2,ch:fam.ch?1:0,se:fam.se?1:0};   /* v90: 인원 수 없이 '아이 동반'만 고른다 (노약자 동반은 동행에서 뺌) */
if(state.type==="o") state.type="fa";   /* v90: 예전에 저장된 '노약자 동반'은 가족으로 */
if(state.type==="k"&&!fam.ch&&!fam.se) fam.ch=1;
const famTotal=()=>fam.ad+fam.ch+fam.se;
const famType=()=>fam.se>0?"o":fam.ch>0?"k":"fa";
function famSave(){ try{ localStorage.setItem("adg-fam56",JSON.stringify(fam)); }catch(e){} }
const FAM_ROWS=[["ad","어른","Adults","19~64세","19–64","成人","大人","19~64岁","19～64歳",1,8],
                ["ch","아이","Kids","12세 이하","12 and under","儿童","子ども","12岁以下","12歳以下",0,6],
                ["se","어르신","Seniors","65세 이상","65+","长者","シニア","65岁以上","65歳以上",0,6]];
function famHTML(){
  const rows=FAM_ROWS.filter(r=>r[0]==="ch"||r[0]==="se").map(([k,ko,en,sko,sen,zh,ja,szh,sja])=>`<button type="button" class="fam56-tg" data-famt="${k}" aria-pressed="${!!fam[k]}"><span class="ck" aria-hidden="true">${fam[k]?"✓":"＋"}</span><span class="nm"><b>${k==="ch"?M("아이와 함께","With kids","带孩子","子ども連れ"):M("어르신과 함께","With seniors","带长者","シニアと一緒")}</b><small>${M(sko,sen,szh,sja)}</small></span></button>`).join("");
  const t=famType();
  const note=t==="o"?M("<b>어르신</b>과 함께라 걷는 속도를 늦추고, 계단·오르막이 많은 곳과 체험 활동은 빼요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>seniors</b>: slower walking, no steep places or active experiences, and a taxi option wherever the walk is over 10 minutes.","有<b>长者</b>同行：放慢步行速度，避开台阶多、坡陡的地方和体验活动，步行超过10分钟的路段可以选择改坐出租车。","<b>シニア</b>と一緒なので、歩く速さをゆっくりにして、階段・坂の多い場所や体験は外し、10分以上歩く区間はタクシーも選べます。")
    :t==="k"?M("<b>아이</b>와 함께라 걷는 속도를 늦추고, 실내·체험 장소를 먼저 넣어요. 10분 넘게 걸어야 하는 구간에는 택시로 가는 단추를 보여 드려요.","With <b>kids</b>: slower walking, indoor and hands-on places first, and a taxi option wherever the walk is over 10 minutes.","有<b>儿童</b>同行：放慢步行速度，优先安排室内和体验场所，步行超过10分钟的路段可以选择改坐出租车。","<b>子ども</b>と一緒なので、歩く速さをゆっくりにして、屋内・体験スポットを先に入れ、10分以上歩く区間はタクシーも選べます。")
    :M("아이나 어르신과 함께 가면 위에서 골라 주세요. 걷는 속도와 장소, 이동 방법을 맞춰 줘요.","Traveling with kids or seniors? Pick above and we'll adjust the pace, places and rides.","如有儿童或长者同行，请在上面选择，我们会调整步行速度、地点和交通方式。","子どもやシニアと一緒なら上で選んでね。歩く速さ・場所・移動手段を合わせます。");
  return `<div class="fam56-h"><b>${M("누구와 함께 가요?","Who's coming along?","和谁一起去？","誰と一緒？")}</b><span>${M("해당하면 눌러 주세요","Tap any that apply","符合的请点选","当てはまれば押してね")}</span></div><div class="fam56-rows fam56-tgs">${rows}</div><p class="fam56-note">${note}</p>`;
}
const typeField=$("type").closest(".field");
const famBox=document.createElement("div"); famBox.className="fam56"; famBox.id="fam56"; famBox.hidden=true;
typeField.after(famBox);
famBox.addEventListener("click",e=>{
  const b=e.target.closest("[data-famt]"); if(!b) return;
  const k=b.dataset.famt, nf={...fam,ad:2,[k]:fam[k]?0:1};
  fam=nf; famSave(); render();
});
/* 고른 가족 구성 → 일정 계산용 동행 유형(가족·아이 동반·노약자 동반)과 인원(2~4) */
const _sync=syncControls;
syncControls=function(){
  if(FAM_T.has(state.type)){
    state.type=famType();
    const n=Math.max(2,Math.min(4,famTotal())); if(state.ppl!==n) state.ppl=n;
  }
  _sync.apply(this,arguments);
  const fa=FAM_T.has(state.type);
  document.querySelectorAll("#type button").forEach(b=>{ if(b.dataset.v==="fa") b.setAttribute("aria-pressed",String(fa)); });
  famBox.hidden=!fa; if(fa) famBox.innerHTML=famHTML();
};
window.partyTotal=()=>FAM_T.has(state.type)?famTotal():(state.type==="s"?1:state.type==="c"?2:state.ppl);
const _wzSum=wzSummary;
wzSummary=function(n){
  if(n===1&&FAM_T.has(state.type)){
    const p=[[fam.ch,"아이 동반","with kids","带孩子","子ども連れ"],[fam.se,"어르신 동반","with seniors","带长者","シニア同伴"]].filter(x=>x[0]).map(x=>M(x[1],x[2],x[3],x[4])).join(" · ");
    return `${TYPE_IC.fa} ${M("가족","Family","家庭","家族")}${p?` · ${p}`:""}`;
  }
  return _wzSum.apply(this,arguments);
};

/* ---------- 4) 테마 → 구 고르기 → 일정 ---------- */
const TH_C={sea:"#3b82c4",night:"#6d5bd0",culture:"#c0583b",green:"#4f9a4a",indoor:"#4a8fa8",kids:"#e0912f"};
let sel56=[], allGu=false, selFor="";
function gusForChoice(){ const ctx=ctxNow(); return state.theme?themeGus(ctx):GUS.slice(); }
renderPickBy=function(){
  const box=$("pick-by"); if(!box) return;
  const ctx=ctxNow(), key=(state.theme||(allGu?"*":""))+"|"+state.dur;
  if(key!==selFor){ sel56=[]; selFor=key; }
  const rows=THEMES.map(([v,ic,ko,en,sko,sen])=>{ const top=themeGus(ctx,v);
    return `<li><button type="button" data-theme="${v}" aria-pressed="${state.theme===v}"${top.length?"":" disabled"} style="--tc:${TH_C[v]||"#888"}"><span class="pk-ic" aria-hidden="true">${ic}</span><span class="pk-tx"><span class="pk-nm">${L(ko,en)}</span><small>${L(sko,sen)}</small></span><span class="pk-gu">${top.length?top.slice(0,2).map(GN).join(" · ")+(top.length>2?` +${top.length-2}`:""):L("이 조건엔 없어요","None for you")}</span></button></li>`; }).join("");
  let h=`<div class="pk-head"><b>${L("테마","Theme")}</b><span>${M("테마를 고르면 구를 고를 수 있어요","Pick a theme, then a district","选主题后再选区","テーマを選ぶと区を選べます")}</span></div><ol class="pk-list" role="group" aria-label="${L("여행 테마","Trip theme")}">${rows}</ol>`;
  const showGu=!!state.theme||allGu;
  if(!state.theme) h+=`<button type="button" class="pk-allgu" data-allgu>${allGu?M("구 목록 접기","Hide districts","收起区列表","区の一覧を閉じる"):M("테마 없이 구부터 고를래요","Skip the theme, pick a district","不选主题，直接选区","テーマなしで区から選ぶ")}</button>`;
  if(showGu){
    const gs=gusForChoice(), d=state.dur||1, multi=d>1;
    const thn=state.theme?themeOf(state.theme):null;
    const sub=multi?M(`여행 ${d}일 동안 갈 구를 순서대로 골라 주세요 (1~${d}곳). 고른 순서가 1일차, 2일차…가 돼요.`,`Pick districts in order for your ${d} days (1–${d}). The order becomes Day 1, Day 2…`,`请按顺序选择${d}天要去的区（1~${d}个），顺序就是第1天、第2天…`,`${d}日間で行く区を順番に選んでね（1～${d}か所）。選んだ順が1日目・2日目…になります。`)
      :M("하나를 고르면 바로 추천 일정이 나와요.","Pick one and your plan appears.","选一个区，马上生成推荐行程。","1つ選ぶとすぐにおすすめ旅程が出ます。");
    const items=gs.map(g=>{ const C=guc(g), on=sel56.indexOf(g), n=state.theme?themeSpots(g,ctx).length:0;
      const tag=(typeof GU_TAG!=="undefined"&&GU_TAG[g])?L(GU_TAG[g][0],GU_TAG[g][1]):"";
      return `<li><button type="button" data-gu56="${g}" aria-pressed="${on>=0}" style="--gc:${C.c};--gd:${C.d}"><svg viewBox="0 0 56 56" aria-hidden="true"><path d="${guShape(g)}"/></svg><span class="gu56-tx"><b>${GN(g)}</b>${thn?`<em>${thn[1]} ${M(`${n}곳`,`${n} spot${n>1?"s":""}`,`${n}处`,`${n}か所`)}</em>`:""}<small>${esc5(tag)}</small></span>${on>=0?`<span class="gu56-no">${M(`${on+1}일차`,`Day ${on+1}`,`第${on+1}天`,`${on+1}日目`)}</span>`:""}</button></li>`; }).join("");
    h+=`<div class="gu56"><div class="gu56-h"><b>${thn?M(`${thn[1]} ${thn[2]} · 어느 구로 갈까요?`,`${thn[1]} ${thn[3]} · which district?`,`${thn[1]} ${L(thn[2],thn[3])} · 去哪个区？`,`${thn[1]} ${L(thn[2],thn[3])} · どの区にする？`):M("어느 구로 갈까요?","Which district?","去哪个区？","どの区にする？")}</b><span>${sub}</span></div><ol class="gu56-list">${items}</ol>`;
    if(multi) h+=`<div class="gu56-foot"><span>${sel56.length?sel56.map((g,i)=>`${M(`${i+1}일차`,`Day ${i+1}`,`第${i+1}天`,`${i+1}日目`)} <b>${GN(g)}</b>`).join(" → ")+(sel56.length<d?M(` · 남은 날은 가까운 구로 채워요`,` · remaining days use nearby districts`,` · 其余天数安排附近的区`,` · 残りの日は近い区で埋めます`):""):M("아직 고른 구가 없어요","No district picked yet","还没有选区","まだ区を選んでいません")}</span><button type="button" class="map-btn primary" data-gu56-go${sel56.length?"":" disabled"}>${M("이 구로 일정 보기 →","See my plan →","查看行程 →","この区で旅程を見る →")}</button></div>`;
    h+=`</div>`;
  }
  box.innerHTML=h;
  const pm=$("plan-mode"); if(pm) pm.classList.toggle("v56-off",showGu);
};
function applyGu56(){
  if(!sel56.length) return false;
  const d=state.dur||1;
  if(d===1){ state.gu=sel56[0]; state.days=padDays([sel56[0],...state.days.filter(g=>g!==sel56[0])]); state.plan="rec"; }
  else{
    let days=sel56.slice(0,d);
    if(days.length<d){ const more=tripGusOf(days[0],{...ctxNow(),plan:"rec",dur:d+days.length+3}).filter(g=>!days.includes(g)); while(days.length<d&&more.length) days.push(more.shift()); while(days.length<d) days.push(days[days.length-1]); }
    state.plan="pick"; state.days=padDays(days); state.gu=days[0]; pickSlot=0;
  }
  return true;
}
$("pick-by").onclick=e=>{
  if(e.target.closest("[data-allgu]")){ allGu=!allGu; renderPickBy(); return; }
  const g=e.target.closest("[data-gu56]");
  if(g){ const v=g.dataset.gu56, d=state.dur||1;
    if(d===1){ sel56=[v]; applyGu56(); render(); goStep(5); return; }
    const i=sel56.indexOf(v); if(i>=0) sel56.splice(i,1); else if(sel56.length<d) sel56.push(v);
    if(sel56.length===d){ applyGu56(); render(); goStep(5); return; }
    renderPickBy(); return; }
  if(e.target.closest("[data-gu56-go]")){ if(applyGu56()){ render(); goStep(5); } return; }
  const b=e.target.closest("[data-theme]"); if(!b||b.disabled) return;
  const v=b.dataset.theme||null; state.theme=state.theme===v?null:v; allGu=false;
  /* 예전처럼 1순위 구를 몰래 정하지 않는다: 구는 아래 칸에서 사용자가 고른다 */
  render();
  const gb=document.querySelector(".gu56"); if(gb) gb.scrollIntoView({block:"nearest",behavior:matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth"});
};
const _next=$("wz-next").onclick;
$("wz-next").onclick=function(){ if(wzStep===4&&sel56.length&&applyGu56()) { render(); goStep(5); return; } return _next.apply(this,arguments); };

/* ---------- 5) 출처: 가운데 + 접기 ---------- */
(function(){
  const ul=$("src"); if(!ul) return; const sec=ul.parentElement, h2=sec.querySelector("h2");
  const det=document.createElement("details"); det.className="src56";
  const sm=document.createElement("summary"); if(h2){ h2.removeAttribute("style"); sm.appendChild(h2); }
  det.append(sm,ul); sec.appendChild(det);
})();

/* ---------- 6) 추천 일정: '내 일정' / '패스 하루 코스' 탭 ---------- */
let tab56="plan", lego56Open=false;
const pane5=document.querySelector('.wz-pane[data-step="5"]');
const tabBar=document.createElement("div"); tabBar.className="tab56"; tabBar.setAttribute("role","tablist");
$("season-cmp").before(tabBar);
function tabHTML(){
  tabBar.innerHTML=`<button type="button" role="tab" data-tab56="plan" aria-selected="${tab56==="plan"}">📅 ${M("내 추천 일정","My plan","我的推荐行程","おすすめ旅程")}</button><button type="button" role="tab" data-tab56="pass" aria-selected="${tab56==="pass"}">🎫 ${M("패스 하루 코스","Pass day course","通票一日游","パス1日コース")}<small>${M("무료입장 몰아 돌기","free-entry spots","免费入场","無料入場スポット")}</small></button>`;
}
tabBar.addEventListener("click",e=>{ const b=e.target.closest("[data-tab56]"); if(!b||b.dataset.tab56===tab56) return; tab56=b.dataset.tab56; render(); });
const _rc=renderCourses;
renderCourses=function(){ return ""; };   /* 일정 아래에 붙이지 않고 탭에서만 */
const _rp=renderPlan;
renderPlan=function(){
  _rp.apply(this,arguments);
  const plan=$("plan"); tabHTML();
  pane5.classList.toggle("pass56-mode",tab56==="pass");
  plan.classList.toggle("pass56-on",tab56==="pass");
  /* '한눈에 보기'를 숨기므로 지도 출처 한 줄은 하루 카드 아래로 옮긴다 */
  const cr=plan.querySelector(".gl-credit"), days=plan.querySelector(".days-one"); if(cr&&days) days.after(cr);
  /* 조립(편집) 목록은 시간표와 같은 장소를 반복하므로 접어 둔다 */
  plan.querySelectorAll(".lv-bar").forEach(bar=>{
    if(bar.parentElement&&bar.parentElement.classList.contains("lego56")) return;
    const d=document.createElement("details"); d.className="lego56"; d.open=lego56Open;
    d.innerHTML=`<summary>🧱 ${M("순서 바꾸기 · 빼기 · 넣기","Reorder · remove · add stops","调整顺序 · 删除 · 添加","順番を変える・外す・入れる")}</summary>`;
    bar.before(d); d.appendChild(bar);
    d.addEventListener("toggle",()=>{ lego56Open=d.open; });
  });
  if(tab56==="pass"){
    const ctx=ctxNow();
    const intro=`<p class="pass56-intro">${M("비짓부산패스가 있으면 무료로 들어가는 시설이 모인 두 권역을 하루에 도는 코스예요. 식당·카페는 지금 고른 동행·달에 맞춰 바뀌어요. 패스 종류·가격·규칙은 사기 전에 공식 안내를 확인하세요.","Two day routes through areas packed with Visit Busan Pass free-entry spots. Restaurants and cafes follow your current settings. Check pass types, prices and rules on the official site before you buy.","这是在一天内走完免费入场设施集中的两个区域的路线。餐厅·咖啡馆会根据你选的同行和月份变化。购买前请先确认通票种类、价格和规则。","ビジットプサンパスで無料入場できる施設が集まった2つのエリアを1日で回るコースです。食事・カフェは今の条件に合わせて変わります。購入前にパスの種類・料金・ルールを公式案内で確認してください。")}</p>`;
    plan.insertAdjacentHTML("beforeend",`<div class="pass56">${intro}${_rc(ctx)}</div>`);
  }
};

/* ---------- 7) 지도: 현지인 추천 빼기 + 추천 경로 안내 ---------- */
function leaveLocal(){ const sb=$("map-sidebar"); if(sb&&sb.dataset.mode==="local"){ const b=document.querySelector('#map-mode [data-mode="explore"]'); if(b) b.click(); } }
const rg=$("route-guide");
function decorateRoute(){
  return;   /* v72: 사용법 상자 뺌 */
  const top=rg.querySelector(".rg-bar")||rg.querySelector(".rg-top"); if(!top) return;
  const stops=[...rg.querySelectorAll(".tl > .tl-stop, .tl-done li")];
  const done=[...rg.querySelectorAll(".tl-done li button")].map(b=>b.textContent.replace(/^✓/,"").replace(/\d{1,2}:\d{2}$/,"").trim());
  const now=rg.querySelector(".tl .now"), later=[...rg.querySelectorAll(".tl .later")];
  const nm=li=>{ const b=li.querySelector(".tl-row b, .rg-name"); return b?b.textContent.trim():""; };
  const num=li=>{ const d=li.querySelector(".tl-dot"); return d?d.textContent.trim():""; };
  let sum="";
  done.forEach((t,i)=>{ sum+=`<li class="done"><i>${i+1}</i>${esc5(t)}</li>`; });
  if(now) sum+=`<li class="cur"><i>${num(now)}</i>${esc5(nm(now))}</li>`;
  later.forEach(li=>{ sum+=`<li><i>${num(li)}</i>${esc5(nm(li))}</li>`; });
  const how=document.createElement("div"); how.className="rg56-how";
  how.innerHTML=`<b>🧭 ${M("이렇게 보면 돼요","How to read this","怎么看","見かた")}</b><ol><li>${M("<b style='display:inline'>번호 순서</b>대로 가요. 지도 위 핀 번호 = 이 목록 번호예요.","Go in <b style='display:inline'>number order</b>. Pin numbers on the map match this list.","按<b style='display:inline'>编号顺序</b>走。地图上的编号 = 列表编号。","<b style='display:inline'>番号の順</b>に回ります。地図のピン番号 = このリストの番号です。")}</li><li>${M("<b style='display:inline'>‘지금 갈 곳’</b> 카드가 다음 목적지, 장소 사이 작은 띠가 이동 수단·시간이에요.","The “Next stop” card is your <b style='display:inline'>next stop</b>; the grey tags between stops show how to get there.","“下一站”卡片是<b style='display:inline'>下一站</b>，中间的灰色标签是交通方式和时间。","「次に行く場所」カードが<b style='display:inline'>次に行く場所</b>、間のグレーの帯が移動手段と時間です。")}</li><li>${M("도착하면 <b style='display:inline'>‘도착했어요’</b>를 눌러 다음 곳으로 넘어가요.","When you arrive, tap <b style='display:inline'>“I’m here”</b> to move on.","到达后点<b style='display:inline'>“已到达”</b>进入下一站。","着いたら<b style='display:inline'>「着きました」</b>を押して次へ。")}</li></ol>`;
  const ol=document.createElement("ol"); ol.className="rg56-sum"; ol.setAttribute("aria-label",M("오늘 순서","Order","顺序","順番")); ol.innerHTML=sum;
  const dc=getComputedStyle(rg).getPropertyValue("--dc"); if(dc) ol.style.setProperty("--dc",dc);
  top.after(how, ol);
}
if(rg) new MutationObserver(()=>{ decorateRoute(); }).observe(rg,{childList:true});
document.addEventListener("click",e=>{ if(e.target.closest("#map-tab,[data-open-route],#wz-next")) setTimeout(leaveLocal,60); },true);

/* ---------- 언어 바꿀 때 ---------- */
const _rs=renderStatic;
renderStatic=function(){ _rs.apply(this,arguments); setTitle(); };

fullRender(); setTitle(); setTimeout(leaveLocal,300);
})();
