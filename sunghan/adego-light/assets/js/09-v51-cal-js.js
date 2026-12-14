/* v51 여행 날짜: 달을 고르면 그 달 달력이 나오고, 출발일 → 돌아오는 날 순서로 누른다.
   기간(state.dur) = 두 날 사이 일수(최대 5일 = 4박 5일), 여행 달(state.month) = 출발일의 달. 지난 날은 못 고른다 */
let calSync, calRange, calOk;
(function(){
  const box=$("cal"), sum=$("cal-sum"); if(!box) return;
  const pad=n=>String(n).padStart(2,"0"), iso=(y,m,d)=>`${y}-${pad(m)}-${pad(d)}`;
  const parse=s=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||""); return m?{y:+m[1],m:+m[2],d:+m[3]}:null; };
  const dayNo=s=>{ const p=parse(s); return p?Date.UTC(p.y,p.m-1,p.d)/864e5:NaN; };
  const now=new Date(), TODAY=iso(now.getFullYear(),now.getMonth()+1,now.getDate()), T0=dayNo(TODAY), CUR=now.getFullYear()*12+now.getMonth();
  const WD={ko:"일월화수목금토",zh:"日一二三四五六",ja:"日月火水木金土",en:["Su","Mo","Tu","We","Th","Fr","Sa"]};
  const wd=i=>(WD[state.lang]||WD.en)[i];
  const cjk=()=>state.lang==="zh"||state.lang==="ja";
  const title=(y,m)=>state.lang==="ko"?`${y}년 ${m}월`:cjk()?`${y}年${m}月`:`${MON_EN[m-1]} ${y}`;
  const md=(s,short)=>{ const p=parse(s), w=wd(new Date(p.y,p.m-1,p.d).getDay());
    return state.lang==="ko"?(short?`${p.m}/${p.d}`:`${p.m}월 ${p.d}일(${w})`):cjk()?(short?`${p.m}/${p.d}`:`${p.m}月${p.d}日(${w})`):(short?`${p.m}/${p.d}`:`${MON_EN[p.m-1]} ${p.d} (${w})`); };
  calOk=(s,e)=>{ const a=dayNo(s), b=dayNo(e); return a>=T0&&b>=a; };
  if(!(state.start&&state.end&&calOk(state.start,state.end))){ state.start=null; state.end=null; }
  let view=(()=>{ const p=parse(state.start); if(p) return p.y*12+p.m-1; const m=(state.month||now.getMonth()+1)-1; return now.getFullYear()*12+m+(m<now.getMonth()?12:0); })();
  let picking=false; /* 출발일을 누르고 돌아오는 날을 기다리는 중 */
  calRange=short=>!state.start?"":state.end&&state.end!==state.start?`${md(state.start,short)} ~ ${md(state.end,short)}`:md(state.start,short);
  const chev=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  function setDates(s,e){ state.start=s; state.end=e; state.dur=Math.max(1,dayNo(e)-dayNo(s)+1); state.month=parse(s).m; state.days=padDays(state.days,state.dur); render(); }
  calSync=function(){
    const y=Math.floor(view/12), m=view%12+1, first=new Date(y,m-1,1).getDay(), nd=new Date(y,m,0).getDate();
    const s=dayNo(state.start), e=dayNo(state.end||state.start), on=!!state.start;
    let cells="";
    for(let i=0;i<first;i++) cells+=`<span></span>`;
    for(let d=1;d<=nd;d++){ const id=iso(y,m,d), n=dayNo(id), dow=(first+d-1)%7, inr=on&&n>=s&&n<=e;
      const dis=n<T0;
      const cls=["cal-d",dow===0?"sun":dow===6?"sat":"",n===T0?"today":"",inr?"in":"",on&&n===s?"st":"",on&&n===e?"en":""].filter(Boolean).join(" ");
      cells+=`<button type="button" class="${cls}" data-d="${id}"${dis?" disabled":""} aria-pressed="${inr}" aria-label="${esc(md(id))}">${d}</button>`; }
    const opts=Array.from({length:12},(_,i)=>{ const v=CUR+i; return `<option value="${v}"${v===view?" selected":""}>${esc(title(Math.floor(v/12),v%12+1))}</option>`; }).join("");
    box.innerHTML=`<div class="cal-head"><button type="button" class="cal-nav" data-cal="-1"${view<=CUR?" disabled":""} aria-label="${esc(L("이전 달","Previous month"))}">${chev("M15 5l-7 7 7 7")}</button><label class="cal-title"><span class="tl51-sr">${esc(L("여행 달","Month"))}</span><select id="cal-m">${opts}</select></label><button type="button" class="cal-nav" data-cal="1"${view>=CUR+11?" disabled":""} aria-label="${esc(L("다음 달","Next month"))}">${chev("M9 5l7 7-7 7")}</button></div>
      <div class="cal-wd" aria-hidden="true">${[0,1,2,3,4,5,6].map(i=>`<span class="${i===0?"sun":i===6?"sat":""}">${wd(i)}</span>`).join("")}</div>
      <div class="cal-grid" role="group" aria-label="${esc(L("여행 달력","Travel calendar"))}">${cells}</div>`;
    if(!on) sum.innerHTML=esc(L("달력에서 부산에 도착하는 날을 눌러 주세요","Tap the day you arrive in Busan"));
    else if(picking) sum.innerHTML=`<b>${esc(md(state.start))}</b> ${esc(L("출발","→"))}<small>${esc(L("이제 돌아오는 날을 눌러요 (당일치기면 같은 날을 한 번 더)","Now tap the day you leave (tap the same day again for a day trip)"))}</small>`;
    else sum.innerHTML=`<b>${esc(calRange())}</b><small>${esc(durName(state.dur))} · ${SEASON_IC(state.month)} ${esc(MN(state.month))}</small>`;
  };
  box.addEventListener("click",e=>{
    const nav=e.target.closest("[data-cal]");
    if(nav){ view=Math.max(CUR,Math.min(CUR+11,view+ +nav.dataset.cal)); if(!state.start){ state.month=view%12+1; render(); } else calSync(); const f=box.querySelector(`[data-cal="${nav.dataset.cal}"]`); if(f&&!f.disabled) f.focus(); return; }
    const b=e.target.closest("button[data-d]"); if(!b||b.disabled) return; const id=b.dataset.d;
    if(!picking||dayNo(id)<dayNo(state.start)){ picking=true; setDates(id,id); }
    else { picking=false; setDates(state.start,id); }
    const f=box.querySelector(`[data-d="${id}"]`); if(f) f.focus();
  });
  box.addEventListener("change",e=>{ if(e.target.id!=="cal-m") return; view=+e.target.value; if(!state.start){ state.month=view%12+1; render(); } else calSync(); const f=$("cal-m"); if(f) f.focus(); });
  render();
})();
