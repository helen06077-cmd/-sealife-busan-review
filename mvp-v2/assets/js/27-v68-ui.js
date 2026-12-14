/* v68
   ① 친구: 인원 칸(2~12명). 가족은 v56 어른·아이·어르신 칸 그대로.
   ② 인원이 많을 때(실제 인원 = partyTotal):
      · 일정 계산의 인원(state.ppl)은 원래 2~4 범위라 5명 이상도 4로 계산되던 것 → 그대로 두되(숙소·팁 표가 1~4명용),
        5명 이상이면 아래를 더한다
      · 식당 점수: 나눠 먹기 좋은 메뉴(고기·회·중식 등, foodFit share) +0.4, 아니면 −0.3 (3~4명은 원래 +0.5)
      · 숙소 줄: '패밀리룸 2개·레지던스·펜션' 안내
      · 팁: 택시 1대에 4명까지라 5명부터 2대 또는 대형 택시 · 9명 이상은 단체 → 식당은 미리 전화 · 이동마다 여유
      관광지 수용 인원·식당 좌석 수 자료는 없어 그건 바꾸지 않고, 자료 없는 건 '확인해 주세요'로만 안내 */
(function(){
const $=id=>document.getElementById(id);
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const MIN=2, MAX=12;
let grp=2;   /* v90: 친구 인원 칸 없앰 → 늘 2명 기준 */
const save=()=>{ try{ localStorage.setItem("adg-grp68",String(grp)); }catch(e){} };
const FAM_T=new Set(["fa","o","k"]);
/* 실제 인원 */
const _pt=window.partyTotal;
window.partyTotal=function(){ return state.type==="f"?grp:_pt(); };
const big=()=>{ try{ return window.partyTotal()>=5; }catch(e){ return false; } };

/* 친구 인원 칸 */
const box=document.createElement("div"); box.className="grp68"; box.id="grp68"; box.hidden=true;
function note(n){
  if(n<=2) return M("둘이 다니기 좋게 짜요.","Planned for two.","按两人安排。","2人向けに組みます。");
  if(n<=4) return M(`<b>${n}명</b>이면 나눠 먹기 좋은 메뉴(고기·회·중식 등)를 먼저 고르고, 택시 한 대로 다니기 좋다고 알려 줘요.`,`With <b>${n}</b>, we favor sharing dishes (BBQ, raw fish, Chinese) and note that one taxi fits you all.`,`<b>${n}人</b>时优先选适合分享的菜（烤肉、生鱼片、中餐等），一辆出租车就能坐下。`,`<b>${n}人</b>なら取り分けやすい料理（焼肉・刺身・中華など）を優先し、タクシー1台で回れます。`);
  if(n<=8) return M(`<b>${n}명</b>이면 택시가 2대 필요해서 지하철·버스로 함께 다니게 짜고, 나눠 먹는 메뉴를 더 챙겨요. 식당은 미리 전화해 자리를 확인해 주세요.`,`With <b>${n}</b> you'd need two taxis, so we keep you together on the subway and buses and lean harder on sharing dishes. Call restaurants ahead to check seating.`,`<b>${n}人</b>需要两辆出租车，所以安排一起坐地铁、公交，并更多选择分享菜。请提前打电话确认餐厅座位。`,`<b>${n}人</b>だとタクシー2台になるので、地下鉄・バスで一緒に動く計画にし、取り分け料理をさらに優先。お店には事前に電話で席を確認してね。`);
  return M(`<b>${n}명</b>은 단체예요. 식당은 꼭 예약하고, 대형 택시(최대 9인승)나 전세버스도 생각해 보세요.`,`<b>${n}</b> is a group: book restaurants ahead and consider a large taxi (up to 9 seats) or a chartered bus.`,`<b>${n}人</b>是团体：餐厅一定要预约，也可以考虑大型出租车（最多9座）或包车。`,`<b>${n}人</b>は団体です。お店は必ず予約し、大型タクシー（最大9人乗り）や貸切バスも検討を。`);
}
function paintBox(){
  const p=n=>M(`${n}명`,`${n}`,`${n}人`,`${n}人`);
  box.innerHTML=`<div class="grp68-h"><b>👥 ${M("몇 명이서 가요?","How many of you?","一共几个人？","何人で行く？")}</b>
    <span class="grp68-st"><button type="button" data-g68="-1" aria-label="${M("한 명 줄이기","One fewer","减一人","1人減らす")}"${grp<=MIN?" disabled":""}>−</button><output aria-live="polite">${grp}<small>${M("명","","人","人")}</small></output><button type="button" data-g68="1" aria-label="${M("한 명 늘리기","One more","加一人","1人増やす")}"${grp>=MAX?" disabled":""}>+</button></span></div>
    <div class="grp68-quick">${[2,3,4,6,8,10].map(n=>`<button type="button" data-g68s="${n}" aria-pressed="${grp===n}">${p(n)}</button>`).join("")}</div>
    <p class="grp68-note">${note(grp)}</p>`;
}
box.addEventListener("click",e=>{
  const b=e.target.closest("[data-g68],[data-g68s]"); if(!b||b.disabled) return;
  const v=b.dataset.g68s?+b.dataset.g68s:grp+(+b.dataset.g68); if(v<MIN||v>MAX) return;
  grp=v; save(); state.ppl=Math.min(4,grp); state.party39={ad:grp,yo:0,ch:0,se:0,in:0,t:"f"}; render();
});
function place(){
  const show=false;   /* v90: 인원 칸 숨김 */
  box.hidden=true; if(state.type==="f"&&state.ppl!==2) state.ppl=2; if(!show) return;
  const Q=$("quick58"), host=Q&&!Q.hidden?document.querySelector("#plan64 .p64-fam"):null;
  const tf=$("type")&&$("type").closest(".field");
  const want=host||tf;
  if(want===host){ if(box.parentNode!==host) host.appendChild(box); }
  else if(tf&&box.previousElementSibling!==tf&&box.previousElementSibling!==$("fam56")){ ($("fam56")||tf).after(box); }
  if(state.ppl!==Math.min(4,grp)) state.ppl=Math.min(4,grp);
  paintBox();
}
/* 일정 계산 전에 인원을 맞춰 둠 */
const _sync=syncControls;
syncControls=function(){ if(state.type==="f"){ state.ppl=Math.min(4,grp); state.party39={ad:grp,yo:0,ch:0,se:0,in:0,t:"f"}; } return _sync.apply(this,arguments); };
const _render=render;
render=function(){ const r=_render.apply(this,arguments); try{ place(); }catch(e){ console.error(e); } return r; };

/* ---------- 5명 이상일 때 일정 맞춤 ---------- */
const _fs=foodScore;
foodScore=function(r,kind,ctx,pref){
  let s=_fs.apply(this,arguments);
  try{ if(kind==="food"&&big()){ const f=foodFit(r.cat); s+=f.share?0.4:-0.3; } }catch(e){}
  return s;
};
const _bt=window.buildTrip;
window.buildTrip=function(home,ctx){
  const trip=_bt.apply(this,arguments);
  try{ if(big()){ const n=window.partyTotal();
    trip.forEach(d=>(d.items||[]).forEach(it=>{
      if(it.kind==="meal"){ let r=null; try{ r=foodRec(it.q||it.name); }catch(e){}
        if(r&&r.cat&&!foodFit(r.cat).share){ it.warn=(it.warn||[]).concat(M(`👥 ${n}명이 나눠 먹는 메뉴(고기·회·중식 등)는 아니에요 · 이 구 후보 중엔 이곳이 가장 맞아서 골랐어요. 플랜 B를 보거나 미리 전화해 자리를 확인하세요`,`👥 Not a sharing-style menu for ${n} · it was still the best match in this district. Check Plan B or call ahead about seating`,`👥 不是适合${n}人分享的菜 · 但在本区候选中最合适。可看看B计划或提前打电话确认座位`,`👥 ${n}人で取り分ける料理ではありません · この区の候補では一番合うお店です。プランBを見るか、事前に電話で席を確認して`)); } }
      if(it.kind==="stay"&&it.stayGu){ it.sub=M(`${n}명: 패밀리룸 2개 이상·레지던스·펜션(여럿이 한 집)`,`${n} people: two+ family rooms, a serviced residence or a whole guesthouse`,`${n}人：两间以上家庭房、公寓式酒店或整栋民宿`,`${n}人：ファミリールーム2室以上・レジデンス・一棟貸し`); } })); } }catch(e){ console.error(e); }
  return trip;
};
const _tips=tipsFor;
tipsFor=function(ctx){
  const t=_tips.apply(this,arguments);
  try{ if(!big()) return t; const n=window.partyTotal();
    const bi=t.findIndex(x=>x.ic==="bus"); const bus={ic:"bus",h:n>=9?M(`${n}명이면 대형 택시·전세버스도`,`${n} of you? Large taxi or charter bus`,`${n}人？大型出租车或包车`,`${n}人なら大型タクシー・貸切バスも`):M(`${n}명이면 택시가 2대`,`${n} of you? That's two taxis`,`${n}人要两辆出租车`,`${n}人ならタクシー2台`),
      p:M("일반 택시는 4명까지 타요. 그래서 지하철·버스로 함께 다니는 걸 기본으로 짰어요. 택시를 탈 땐 2대로 나누거나 대형 택시(최대 9인승)를 부르세요.","A regular taxi seats 4, so the plan keeps you together on the subway and buses. For taxis, split into two or call a large taxi (up to 9 seats).","普通出租车最多坐4人，所以默认安排一起坐地铁和公交。打车时请分两辆或叫大型出租车（最多9座）。","普通のタクシーは4人まで。なので地下鉄・バスで一緒に動く計画が基本です。タクシーなら2台に分けるか大型タクシー（最大9人乗り）を。")};
    if(bi>=0) t[bi]=bus; else t.push(bus);
    const fi=t.findIndex(x=>x.ic==="food"&&/3~4|3–4|3～4/.test(x.p));
    const food={ic:"food",h:M(`${n}명이면 식당에 미리 전화`,`${n} of you? Call ahead`,`${n}人请提前给餐厅打电话`,`${n}人ならお店に事前に電話`),
      p:M(`여럿이 한 테이블에 앉을 수 있는지는 가게마다 달라요(좌석 자료는 없어요). 점심 11:30, 저녁 17:30 전에 가거나 미리 전화해 확인하세요. 고기·회·중식처럼 나눠 먹기 좋은 메뉴를 더 먼저 골랐어요.`,`Whether ${n} can sit together depends on the place (we have no seating data). Arrive before 11:30 / 17:30 or call ahead. We put sharing dishes like BBQ, raw fish and Chinese first.`,`能否${n}人同桌取决于店家（我们没有座位资料）。请在11:30、17:30前到或提前打电话确认。已优先选择烤肉、生鱼片、中餐等适合分享的菜。`,`${n}人が同じ席に座れるかはお店次第（座席データはありません）。11:30・17:30前に行くか事前に電話を。焼肉・刺身・中華など取り分けやすい料理を優先しました。`)};
    if(fi>=0) t[fi]=food; else t.push(food);
    t.push({ic:"time",h:M("이동마다 5~10분 여유","Allow 5–10 min per move","每段路多留5~10分钟","移動ごとに5～10分の余裕"),p:M("여럿이 모이고 출발하는 데 시간이 더 걸려요. 표의 이동 시간은 인원과 상관없이 같은 추정치예요.","Gathering a group takes time. Travel times shown are the same estimate whatever your group size.","人多集合出发更花时间。表中的移动时间与人数无关，都是同样的估算。","人数が多いと集合・出発に時間がかかります。表の移動時間は人数に関係なく同じ推定値です。")});
  }catch(e){ console.error(e); }
  return t;
};
if(state.type==="f"){ state.party39={ad:grp,yo:0,ch:0,se:0,in:0,t:"f"}; }
try{ render(); }catch(e){}
const Q0=$("quick58"); if(Q0) new MutationObserver(()=>{ try{ place(); }catch(e){} }).observe(Q0,{attributes:true,attributeFilter:["hidden"]});
})();
