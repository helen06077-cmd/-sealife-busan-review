/* v64 경로 짜기 화면. 상태: P.who·P.theme·P.gu, 날짜는 예전 달력(state.start/end)을 그대로 쓴다.
   만들기를 누르면 v58 빠른 짜기를 닫는 단추(data-q=detail)를 눌러 v58 상태를 정리한 뒤 일정(5단계)으로 간다. */
(function(){
const $=id=>document.getElementById(id);
const Q=$("quick58"); if(!Q) return;
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const P={who:null,pick:[],slot:0}, RV=$("route-view");   /* v72: pick[일차]=직접 고른 구(없으면 자동), slot=지금 고르는 일차 */
let made=(()=>{ try{ return sessionStorage.getItem("made72")==="1"; }catch(e){ return false; } })();
const dur=()=>state.dur||1;
/* 일차마다 구: 직접 고른 구 + 비어 있는 날은 1일차에서 가까운 구로 */
function daysOf(){ const n=dur(), home=P.pick[0]; if(!home) return []; const own=P.pick.slice(0,n).filter(Boolean), auto=guOrder(home).map(x=>x.g).filter(g=>!own.includes(g)); let k=0; return Array.from({length:n},(_,i)=>P.pick[i]||auto[k++%auto.length]||home); }
const dayTx=i=>M(`${i+1}일차`,`Day ${i+1}`,`第${i+1}天`,`${i+1}日目`);
const TOP8=["수영구","해운대구","중구","영도구","남구","부산진구","서구","동래구"];
const WHO=[["s","🎒","#ffe3d6",["혼자","Solo","独自","ひとり"],["내 속도로 자유롭게","At my own pace","按自己的节奏","自分のペースで"]],
  ["f","🙌","#e2f1ff",["친구","Friends","朋友","友だち"],["맛집 · 체험 위주","Food & fun","美食 · 体验","グルメ・体験"]],
  ["fa","👨‍👩‍👧","#e6f7dc",["가족","Family","家庭","家族"],["아이 동반도 OK","Kids welcome","可带孩子","子ども連れもOK"]],
  ["c","💑","#ffe0ec",["연인","Couple","情侣","カップル"],["노을·야경 데이트","Sunsets & night views","日落与夜景","夕日・夜景デート"]]];
const ctx=()=>({...ctxNow(),type:P.who||state.type,dur:state.dur||1,month:state.month,plan:"rec"});
const gusFor=()=>[...TOP8,...GUS.filter(g=>!TOP8.includes(g))];
/* v93: 구마다 테마 해시태그 2개 (부산을 모르는 사람도 구를 고를 수 있게) — 한/영/중/일 */
const GU_HASH={
 "중구":[["#먹거리천국","#레트로골목"],["#FoodHeaven","#RetroAlleys"],["#美食天堂","#复古小巷"],["#グルメ天国","#レトロ路地"]],
 "서구":[["#바다전망","#짜릿한체험"],["#OceanViews","#Thrills"],["#海景","#刺激体验"],["#海の絶景","#スリル体験"]],
 "동구":[["#이국적골목","#레트로감성"],["#ExoticStreets","#RetroVibes"],["#异国街道","#复古情怀"],["#異国情緒","#レトロ感"]],
 "영도구":[["#오션뷰카페","#절벽산책"],["#SeaViewCafes","#CliffWalks"],["#海景咖啡","#悬崖散步"],["#海カフェ","#断崖散歩"]],
 "부산진구":[["#쇼핑천국","#카페투어"],["#Shopping","#CafeHopping"],["#购物天堂","#咖啡巡礼"],["#ショッピング","#カフェ巡り"]],
 "동래구":[["#온천힐링","#역사산책"],["#HotSpringSpa","#HistoryWalk"],["#温泉疗愈","#历史漫步"],["#温泉癒し","#歴史散歩"]],
 "남구":[["#해안트레킹","#인생샷"],["#CoastalHike","#PhotoSpots"],["#海岸徒步","#打卡拍照"],["#海岸ハイク","#映えスポット"]],
 "북구":[["#강변산책","#시장구경"],["#RiverWalk","#Markets"],["#江边散步","#逛市场"],["#川辺散歩","#市場めぐり"]],
 "해운대구":[["#해변휴양","#이색데이트"],["#BeachVacation","#UniqueDates"],["#海滨度假","#特色约会"],["#ビーチリゾート","#特別デート"]],
 "사하구":[["#노을맛집","#알록달록마을"],["#Sunsets","#ColorfulVillage"],["#晚霞美景","#彩色村落"],["#夕焼け絶景","#カラフル村"]],
 "금정구":[["#산사힐링","#대학가맛집"],["#TempleHealing","#CampusEats"],["#山寺疗愈","#大学街美食"],["#山寺癒し","#学生街グルメ"]],
 "강서구":[["#꽃구경","#자연힐링"],["#Flowers","#NatureHealing"],["#赏花","#自然疗愈"],["#花見","#自然癒し"]],
 "연제구":[["#벚꽃명소","#동네산책"],["#CherryBlossoms","#LocalWalks"],["#樱花胜地","#街区漫步"],["#桜スポット","#街歩き"]],
 "수영구":[["#야경맛집","#바다감성"],["#NightViews","#BeachVibes"],["#夜景圣地","#海边情调"],["#夜景スポット","#海辺ムード"]],
 "사상구":[["#자전거라이딩","#생태공원"],["#Cycling","#EcoPark"],["#骑行","#生态公园"],["#サイクリング","#エコパーク"]],
 "기장군":[["#테마파크","#바다사찰"],["#ThemePark","#SeasideTemple"],["#主题乐园","#海边寺庙"],["#テーマパーク","#海辺の寺"]]};
const guHash=g=>{ const h=GU_HASH[g]; if(!h) return ""; const t=M(...h); return `<span class="gh93">${t.map(x=>`<em>${E(x)}</em>`).join("")}</span>`; };
/* 구마다 '여기서 할 수 있는 것' 테마 아이콘(그 조건에서 실제 들어갈 장소가 있는 테마만) */
const tagCache=new Map();
function guTags(g){ const c=ctx(), key=[g,c.type,c.month,c.pass].join("|");
  if(!tagCache.has(key)) tagCache.set(key,THEMES.map(t=>[t,themeSpots(g,c,t[0]).length]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4).map(x=>x[0][1]).join(""));
  return tagCache.get(key); }

const box=document.createElement("section"); box.id="plan64";
Q.after(box);
box.innerHTML=`<div class="p64-hero"><div class="p64-sun" aria-hidden="true"></div><span class="p64-gull" aria-hidden="true"><svg viewBox="0 0 30 12" width="26" height="11"><path d="M1 9 Q8 1 15 8 Q22 1 29 9" fill="none" stroke="#21445f" stroke-width="2.2" stroke-linecap="round"/></svg></span><span class="p64-gull g2" aria-hidden="true"><svg viewBox="0 0 30 12" width="26" height="11"><path d="M1 9 Q8 1 15 8 Q22 1 29 9" fill="none" stroke="#21445f" stroke-width="2.2" stroke-linecap="round"/></svg></span>
  <h2 class="p64-t"></h2><p class="p64-s"></p>
  <span class="p64-boat" aria-hidden="true">⛵</span>
  <div class="p64-waves" aria-hidden="true"><svg class="w1" viewBox="0 0 1200 44" preserveAspectRatio="none"><path d="M0 22 Q75 4 150 22 T300 22 T450 22 T600 22 T750 22 T900 22 T1050 22 T1200 22 V44 H0Z" fill="#fff"/></svg><svg class="w2" viewBox="0 0 1200 44" preserveAspectRatio="none"><path d="M0 28 Q75 14 150 28 T300 28 T450 28 T600 28 T750 28 T900 28 T1050 28 T1200 28 V44 H0Z" fill="#fdf9ee"/></svg></div></div>
 <div class="p64-grid">
  <div><div class="p64-card" style="--i:1"><h3 class="p64-h hw"></h3><div class="p64-who"></div><div class="p64-fam"></div></div>
   <div class="p64-card" style="--i:2"><h3 class="p64-h hd"></h3><div class="p64-quick"></div><div class="p64-cal"></div></div></div>
  <div><div class="p64-card" style="--i:3"><h3 class="p64-h hg"></h3><div class="p72-days"></div><div class="p64-gu"></div></div></div>
 </div>
 <div class="p64-pass" style="margin-top:16px"><div class="main"><div class="top">✈ BUSAN DAY PASS · <b class="p64-brand">어데GO</b></div><dl></dl></div><div class="stub"><button type="button" class="p64-go"></button><div class="p64-left"></div></div></div>
`;
const q=s=>box.querySelector(s);

/* 예전 달력(2단계의 .field)을 보일 때만 이 화면으로 옮겨 오고, 숨길 때 제자리로 */
let calField=null, home=null;
function bringCal(on){
  if(!calField){ const c=$("cal"); calField=c&&c.closest(".field"); if(calField) home={p:calField.parentNode,n:calField.nextSibling}; }
  if(!calField) return;
  if(on&&calField.parentNode!==q(".p64-cal")){ q(".p64-cal").appendChild(calField); }
  if(!on&&home&&calField.parentNode!==home.p){ home.p.insertBefore(calField,home.n&&home.n.parentNode===home.p?home.n:null); }
  if(typeof calSync==="function") calSync();
}
/* v65: 가족이면 v56 가족 인원 칸(#fam56: 어른·아이·어르신)을 누구랑 카드 밑으로 옮겨 온다 */
let famHome=null;
function bringFam(on){ const f=$("fam56"); if(!f) return;
  if(!famHome) famHome={p:f.parentNode,n:f.nextSibling};
  if(on&&f.parentNode!==q(".p64-fam")) q(".p64-fam").appendChild(f);
  if(!on&&f.parentNode!==famHome.p) famHome.p.insertBefore(f,famHome.n&&famHome.n.parentNode===famHome.p?famHome.n:null); }
const isFam=t=>t==="fa"||t==="o"||t==="k";
const isoD=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
function setRange(off,len){ const s=new Date(); s.setHours(0,0,0,0); s.setDate(s.getDate()+off); const e=new Date(s); e.setDate(e.getDate()+len-1);
  state.start=isoD(s); state.end=isoD(e); state.dur=len; state.month=s.getMonth()+1; state.days=padDays(state.days,len); render(); if(typeof calSync==="function") calSync(); }

let last={};
function paint(){
  if(Q.hidden) return;
  const L4=a=>M(...a);
  q(".p64-t").textContent=M("부산, 어디부터 갈까요?","Where to first in Busan?","釜山，先去哪儿？","釜山、どこから行く？");
  q(".p64-s").textContent=M("누구랑, 언제, 어디로 갈지만 고르세요.","Just pick who, when and where.","只需选择和谁、何时、去哪里。","誰と、いつ、どこへ。それだけ選んでね。");
  const D=daysOf(), n=dur(); if(n>(P.n||1)&&P.pick[0]) P.slot=1; P.n=n; if(P.slot>=n) P.slot=n-1; if(!D.length) P.slot=0;
  const ok=[!!P.who,!!state.start,!!D.length];
  const H=(cls,n,t,sm)=>{ q(cls).innerHTML=`<i class="${ok[n-1]?"ok":""}">${ok[n-1]?"✓":n}</i>${E(t)}${sm?`<small>${E(sm)}</small>`:""}`; };
  H(".hw",1,M("누구랑 가요?","Who's coming?","和谁去？","誰と行く？"));
  H(".hd",2,M("언제 가요?","When?","什么时候？","いつ？"),M("도착하는 날 → 떠나는 날 순서로 눌러요","Tap arrival day, then departure day","先点到达日，再点离开日","到着日→出発日の順にタップ"));
  H(".hg",3,M("어느 구로 갈까요?","Where to?","去哪个区？","どの区へ？"));
  bringFam(P.who==="fa"); const fb=$("fam56"); if(fb&&P.who==="fa") fb.hidden=false;
  q(".p64-who").innerHTML=WHO.map(([v,em,bg,n,s])=>`<button type="button" data-w="${v}" aria-pressed="${P.who===v}" style="--wc:${bg}"><span class="em" aria-hidden="true">${em}</span>${E(L4(n))}<small>${E(L4(s))}</small></button>`).join("");
  q(".p64-quick").innerHTML=[[0,1,M("오늘 당일","Today","今天一日游","今日 日帰り")],[1,1,M("내일 당일","Tomorrow","明天一日游","明日 日帰り")],[(6-new Date().getDay()+7)%7,2,M("이번 주말 1박 2일","This weekend (2 days)","本周末两天一晚","今週末 1泊2日")],[0,3,M("오늘부터 2박 3일","3 days from today","从今天起三天两晚","今日から2泊3日")]].map(([o,l,t])=>`<button type="button" data-r="${o}|${l}">⚡ ${E(t)}</button>`).join("");
  const dy=q(".p72-days"); dy.hidden=n<2;
  dy.innerHTML=n<2?"":Array.from({length:n},(_,i)=>`<button type="button" data-slot72="${i}" aria-pressed="${P.slot===i}"><small>${E(dayTx(i))}${D[i]&&!P.pick[i]?" · "+E(M("자동","auto","自动","自動")):""}</small><b>${E(D[i]?GN(D[i]):M("구를 눌러요","Tap a district","请点选区","区をタップ"))}</b></button>`).join("");
  q(".p64-gu").innerHTML=gusFor().map((g,k)=>{ const C=guc(g), at=D.map((x,i)=>x===g?i:-1).filter(i=>i>=0);
    return `<button type="button" data-g="${g}" aria-pressed="${at.length>0}" style="--gc:${C.c};--gd:${C.d};--gs:${C.s};--k:${k}"><svg viewBox="0 0 56 56" aria-hidden="true"><path d="${guShape(g)}"/></svg><span><span class="nm">${E(GN(g))}</span>${guHash(g)}<span class="tg">${guTags(g)}</span></span>${n>1&&at.length?`<span class="p72-no${P.pick[at[0]]?"":" auto"}">${E(at.map(dayTx).join("·"))}</span>`:""}</button>`; }).join("");
  /* 탑승권 */
  const w=WHO.find(x=>x[0]===P.who);
  const famTxt=()=>{ try{ return String(wzSummary(1)).replace(/<[^>]+>/g,""); }catch(e){ return `${w[1]} ${L4(w[3])}`; } };
  const vals={who:w?((P.who==="fa"&&isFam(state.type))||P.who==="f"?famTxt():`${w[1]} ${L4(w[3])}`):"",date:state.start?`${calRange(true)} · ${durName(state.dur)}`:"",gu:D.map(GN).join(" → ")};
  const lab={who:M("누구랑","WHO","同行","だれと"),date:M("날짜","DATES","日期","日程"),gu:M("구","DISTRICT","区","区")};
  q(".p64-pass dl").innerHTML=Object.keys(vals).map(k=>`<div><dt>${E(lab[k])}</dt><dd class="${vals[k]?"":"no"}${last[k]!==undefined&&last[k]!==vals[k]&&vals[k]?" chg":""}">${E(vals[k]||M("고르는 중…","—","—","—"))}</dd></div>`).join("");
  last=vals;
  const miss=[!P.who&&M("누구랑","who","同行","だれと"),!state.start&&M("날짜","dates","日期","日程"),!D.length&&M("구","district","区","区")].filter(Boolean);
  const go=q(".p64-go"); go.disabled=!!miss.length; go.textContent=made?M("일정 보기 ↓","See my plan ↓","查看行程 ↓","予定を見る ↓"):M("일정 만들기","Make my plan","生成行程","予定を作る");
  q(".p64-left").textContent=miss.length?M(`남은 것: ${miss.join(", ")}`,`Still need: ${miss.join(", ")}`,`还差：${miss.join("、")}`,`あと：${miss.join("、")}`):"";
  q(".p64-brand").textContent=M("어데GO","Ade GO","去哪GO","どこGO");
  RV.classList.toggle("made72",made);
}
/* 고른 것 → 일정. 일정을 한 번 만든 뒤에는 고르는 즉시 아래 일정이 바뀐다 */
const ready=()=>!!(P.who&&state.start&&P.pick[0]);
function applyPick(){
  if(P.who==="fa"){ if(!isFam(state.type)) state.type="fa"; } else state.type=P.who;
  if(P.who==="s") state.ppl=1; else if(P.who==="c") state.ppl=2; else if(P.who!=="fa") state.ppl=Math.max(2,Math.min(4,state.ppl||2));
  const D=daysOf(); state.theme=null; state.move="rec"; state.pass=0; state.plan=D.length>1?"pick":"rec"; state.gu=D[0]; state.days=padDays(D.slice(),D.length);
  render();
}
const smooth=()=>matchMedia("(prefers-reduced-motion: reduce)").matches?"auto":"smooth";
function showPlan(scroll){ made=true; try{ sessionStorage.setItem("made72","1"); }catch(e){} paint(); if(scroll) document.querySelector("#route-view .wz-stage").scrollIntoView({block:"start",behavior:smooth()}); }
/* 단계 화면은 없다: 5 = 아래 일정 보이기(여행 기록 · 뜨는 곳 넣기에서도 부름), 그 밖 = 고르는 화면 맨 위로 */
goStep=function(k,scroll=true){ wzStep=WZ_N; wzSync();
  if(k>=WZ_N){ P.pick=(CUR_TRIP||[]).map(d=>d.gu); P.who=isFam(state.type)?"fa":state.type; showPlan(scroll); } else if(scroll) box.scrollIntoView({block:"start",behavior:smooth()}); };
/* 일정 표의 일차 칸에서 바로 구 바꾸기 */
window.daySelect72=i=>{ const D=(CUR_TRIP||[]).map(d=>d.gu), home=D[0]; return `<select class="p72-sel" data-sel72="${i}" aria-label="${E(M(`${i+1}일차 구 바꾸기`,`Change district for day ${i+1}`,`更换第${i+1}天的区`,`${i+1}日目の区を変える`))}">${(i?[home,...guOrder(home).map(x=>x.g)]:gusFor()).map(g=>{ const l=i?guLink(home,g):null; return `<option value="${g}"${g===D[i]?" selected":""}>${E(GN(g))}${l&&!l.same?` · ${E(M("숙소에서","from stay","距住处","宿から"))} ${E(fmtMin(l.min))}`:""}</option>`; }).join("")}</select>`; };
RV.addEventListener("change",e=>{ const t=e.target.closest("[data-sel72]"); if(!t) return; const i=+t.dataset.sel72, D=(CUR_TRIP||[]).map(d=>d.gu); P.who=P.who||(isFam(state.type)?"fa":state.type);
  /* 자동으로 채운 다른 날은 그대로 두고 이 날만 바꾼다 */
  P.pick=D; P.pick[i]=t.value; dayTab=i; applyPick(); });
box.addEventListener("click",e=>{
  const b=e.target.closest("button"); if(!b||b.disabled) return;
  if(b.dataset.w!=null){ P.who=b.dataset.w; if(!(P.who==="fa"&&isFam(state.type))) state.type=P.who; tagCache.clear(); render(); }
  else if(b.dataset.r){ const [o,l]=b.dataset.r.split("|").map(Number); setRange(o,l); }
  else if(b.dataset.slot72!=null){ P.slot=P.pick[0]?+b.dataset.slot72:0; paint(); return; }
  else if(b.dataset.g){ P.pick[P.slot]=b.dataset.g; if(P.slot<dur()-1) P.slot++; paint(); }
  else if(b.classList.contains("p64-go")){ applyPick(); showPlan(true); return; }
  else if(!e.composedPath().some(x=>x.id==="cal")) return;   /* 달력은 누르면 다시 그려져 closest로는 못 찾는다 */
  if(made&&ready()) applyPick();
});
/* 보일 때·안 보일 때 */
/* 다시 그릴 때(달력·언어 바꿈 등) 같이 갱신 */
const _render=render;
render=function(){ const r=_render.apply(this,arguments); try{ if(!Q.hidden){ tagCache.clear(); paint(); } }catch(err){ console.error(err); } return r; };
Q.hidden=false; wzStep=WZ_N; wzSync(); bringCal(true);
if(made){ P.who=isFam(state.type)?"fa":state.type; P.pick=(CUR_TRIP||[]).map(d=>d.gu); }
paint();
})();
