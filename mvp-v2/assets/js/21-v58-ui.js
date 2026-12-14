(function(){
"use strict";
const $=id=>document.getElementById(id);
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const esc8=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const pad2=n=>String(n).padStart(2,"0");
const isoOf=d=>`${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
const dateOf=s=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s||""); return m?new Date(+m[1],+m[2]-1,+m[3]):null; };
const WD={ko:"일월화수목금토",zh:"日一二三四五六",ja:"日月火水木金土",en:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]};
const wdName=i=>(WD[state.lang]||WD.en)[i];

/* ================= 1) 빠르게 짜기 ================= */
const rv=$("route-view");
const Q=document.createElement("section"); Q.id="quick58"; Q.hidden=true;
rv.insertBefore(Q, rv.firstChild);
const back=document.createElement("div"); back.className="q58-back";
$("wz-steps").before(back);
let q={who:null,when:null,len:1,theme:null,any:false};
const WHO=[["s","🎒","혼자","Solo","独自","ひとり"],["f","🙌","친구","Friends","朋友","友だち"],["fa","👨‍👩‍👧","가족","Family","家庭","家族"],["c","💑","연인","Couple","情侣","カップル"]];
const WHEN=[["today","오늘","Today","今天","今日"],["tomorrow","내일","Tomorrow","明天","明日"],["weekend","이번 주말","This weekend","这个周末","今週末"]];
const LEN=[[1,"당일","Day trip","一日游","日帰り"],[2,"1박 2일","2 days","两天一晚","1泊2日"],[3,"2박 3일","3 days","三天两晚","2泊3日"]];
function startDate(){
  const d=new Date(); d.setHours(0,0,0,0);
  if(q.when==="tomorrow") d.setDate(d.getDate()+1);
  if(q.when==="weekend"){ const k=(6-d.getDay()+7)%7; d.setDate(d.getDate()+k); }
  return d;
}
function qCtx(){ return {...ctxNow(), type:q.who==="fa"?"fa":(q.who||state.type), dur:q.len, month:q.when?startDate().getMonth()+1:state.month, plan:"rec"}; }
function quickHTML(){
  const ready=q.who&&q.when&&(q.theme||q.any);
  const ctx=qCtx();
  const pressed=(a,b)=>`aria-pressed="${a===b}"`;
  const row=(n,title,body,note="")=>`<div class="q58-row"><b><i>${n}</i>${title}</b><div class="q58-opts${n===4?" gus":""}">${body}</div>${note?`<p class="q58-note">${note}</p>`:""}</div>`;
  let h=`<div class="q58-head"><h2>⚡ ${M("1분 만에 하루 동선 짜기","Your Busan day in 1 minute","1分钟排好一天的路线","1分で1日のルートづくり")}</h2><p>${M("세 가지만 고르면 순서·이동·시간까지 정해진 하루가 나와요.","Answer three questions and get a day with order, transport and times.","只要选三项，就能得到排好顺序、交通和时间的一天。","3つ選ぶだけで、順番・移動・時間まで決まった1日ができます。")}</p></div><div class="q58-card">`;
  h+=row(1,M("누구랑?","Who?","和谁？","誰と？"),WHO.map(([v,ic,...n])=>`<button type="button" data-q="who" data-v="${v}" ${pressed(q.who,v)}><span class="ic" aria-hidden="true">${ic}</span>${M(...n)}</button>`).join(""),
    q.who==="fa"?M("아이·어르신 인원은 결과 화면의 ‘조건 다시 고르기’에서 정할 수 있어요.","You can set kids and seniors later under “Change conditions”.","儿童和长者人数可以稍后在“重新选择条件”中设置。","子ども・シニアの人数はあとで「条件を選び直す」で設定できます。"):"");
  const sd=q.when?startDate():null;
  h+=row(2,M("언제?","When?","什么时候？","いつ？"),WHEN.map(([v,...n])=>`<button type="button" data-q="when" data-v="${v}" ${pressed(q.when,v)}>${M(...n)}</button>`).join("")+`<span style="flex-basis:100%;height:0"></span>`+LEN.map(([v,...n])=>`<button type="button" data-q="len" data-v="${v}" ${pressed(q.len,v)}>${M(...n)}</button>`).join(""),
    sd?`📅 ${sd.getMonth()+1}/${sd.getDate()} (${wdName(sd.getDay())})${q.len>1?` ~ ${(()=>{const e=new Date(sd);e.setDate(e.getDate()+q.len-1);return `${e.getMonth()+1}/${e.getDate()} (${wdName(e.getDay())})`;})()}`:""}`:"");
  h+=row(3,M("뭐 하고 싶어?","What for?","想做什么？","何したい？"),THEMES.map(([v,ic,ko,en])=>{ const n=themeGus(ctx,v).length; return `<button type="button" data-q="theme" data-v="${v}" ${pressed(q.theme,v)}${n?"":" disabled"}><span class="ic" aria-hidden="true">${ic}</span>${L(ko,en)}</button>`; }).join("")+`<button type="button" data-q="any" aria-pressed="${q.any}"><span class="ic" aria-hidden="true">🎲</span>${M("아무거나","Anything","都可以","なんでも")}</button>`);
  if(ready){
    const TOP8=["수영구","해운대구","중구","영도구","남구","부산진구","서구","동래구"]; /* v63: 아무거나도 15개 구 모두(인기 8곳 먼저) — 예전엔 8곳만 보여 금정구·강서구 등을 못 골랐음 */
    const gs=q.theme?themeGus(ctx,q.theme):[...TOP8,...GUS.filter(g=>!TOP8.includes(g))];
    const thn=q.theme?themeOf(q.theme):null;
    h+=row(4,M("어느 구로?","Where?","去哪个区？","どの区？"),gs.map(g=>{ const C=guc(g), n=q.theme?themeSpots(g,ctx,q.theme).length:0;
      return `<button type="button" data-q="gu" data-v="${g}" style="--gc:${C.c};--gd:${C.d}"><svg viewBox="0 0 56 56" aria-hidden="true"><path d="${guShape(g)}"/></svg><span class="t">${GN(g)}${thn?`<small>${thn[1]} ${M(`${n}곳`,`${n} spot${n>1?"s":""}`,`${n}处`,`${n}か所`)}</small>`:""}</span></button>`; }).join(""),
      q.len>1?M("고른 구가 1일차예요. 2일차부터는 가까운 구로 이어 짜고, 결과 화면에서 바꿀 수 있어요.","Your pick is Day 1. Later days use nearby districts; you can change them on the result screen.","你选的区是第1天，之后几天安排附近的区，可在结果页更改。","選んだ区が1日目。2日目からは近い区で組み、結果画面で変えられます。")
             :M("구를 누르면 바로 하루 동선이 나와요.","Tap a district to see your day.","点一个区，马上显示一天的路线。","区を押すとすぐ1日のルートが出ます。"));
  }
  h+=`</div><div class="q58-foot"><button type="button" class="q58-more" data-q="detail">${M("단계별로 자세히 고를래요 →","Choose step by step instead →","分步骤详细选择 →","ステップごとに詳しく選ぶ →")}</button></div>`;
  return h;
}
function showQuick(on,keep){
  Q.hidden=false; return;   /* v72: 고르는 화면(#plan64)이 늘 보인다. 단계별 화면 · 다시 짜기 버튼은 없앰 */
  if(keep!==false) try{ sessionStorage.setItem("q58",on?"1":"0"); }catch(e){}
  if(on) Q.innerHTML=quickHTML();
  back.innerHTML=on?"":`<button type="button" data-q="open">⚡ ${M("1분 만에 다시 짜기","Quick re-plan","快速重新安排","1分でやり直す")}</button>`;
}
function applyQuick(g){
  const sd=startDate(), ed=new Date(sd); ed.setDate(ed.getDate()+q.len-1);
  state.type=q.who; if(q.who==="s") state.ppl=1; else if(q.who==="c") state.ppl=2; else state.ppl=Math.max(2,Math.min(4,state.ppl||2));
  state.start=isoOf(sd); state.end=isoOf(ed); state.dur=q.len; state.month=sd.getMonth()+1;
  state.theme=q.theme||null; state.plan="rec"; state.gu=g; state.days=padDays([g,...state.days.filter(x=>x!==g)],q.len);
  showQuick(false); render(); goStep(5);
  window.scrollTo({top:Math.max(0,rv.getBoundingClientRect().top+scrollY-10),behavior:"auto"});
}
document.addEventListener("click",e=>{
  const b=e.target.closest("[data-q]"); if(!b||!(Q.contains(b)||back.contains(b))) return;
  const k=b.dataset.q, v=b.dataset.v;
  if(k==="open"){ showQuick(true); return; }
  if(k==="detail"){ showQuick(false); goStep(1); return; }
  if(k==="gu"){ applyQuick(v); return; }
  if(k==="who") q.who=v; else if(k==="when") q.when=v; else if(k==="len") q.len=+v;
  else if(k==="theme"){ q.theme=q.theme===v?null:v; q.any=false; }
  else if(k==="any"){ q.any=!q.any; if(q.any) q.theme=null; }
  Q.innerHTML=quickHTML();
  if(k==="theme"||k==="any"){ const r=Q.querySelector(".q58-opts.gus"); if(r) r.scrollIntoView({block:"nearest",behavior:"smooth"}); }
});
/* '시작하기'를 누르면 처음엔 빠른 짜기부터. 이미 일정을 만든 사람(5단계까지 간 사람)은 그대로 */
$("intro-start").addEventListener("click",()=>{ let s=null; try{ s=sessionStorage.getItem("q58"); }catch(e){}
  const made=(()=>{ try{ return +sessionStorage.getItem("routeStep")>=5; }catch(e){ return false; } })();
  showQuick(s==="1"||(s==null&&!made)); },true);

/* ================= 2) 날짜·요일 + 휴관 확인 =================
   확인한 휴관 자료가 있는 곳만 판정한다(지금은 VERIFY39의 도모헌: 월요일·공휴일 휴관).
   자료가 없는 곳은 지어내지 않는다. v59: 조사한 휴관일·공휴일(2026-12~2027-12)로 판정. */
/* v59 (2026-12-04) 휴관일 자료: 웹 조사로 확인한 것만 넣음. 출처·확인일은 src. 확인 못 한 곳은 넣지 않음(경고 없음 = '모름').
   mon:1 월요일 휴관 / mon:"next" 월요일 휴관, 단 월요일이 공휴일이면 열고 다음 평일 휴관
   hol:1 공휴일 휴관(holExc 예외) / jan1 1월 1일 / seol·chu: "day" 당일, "eve" 전날+당일, "all" 연휴 3일 / sub 대체공휴일 / part 일부만 쉼(경고만) */
const SRC59={bs:["부산시 공식 누리집","Busan City official site"],off:["기관 공식 누리집","official website"],mcst:["문화체육관광부 문화포털","Ministry of Culture culture portal"],kt:["여행 정보 사이트(ktriptips) — 공식 확인 권장","travel info site (ktriptips) — check officially"],v39:["앱 검증 자료(VERIFY39)","app verified data"],dn:["동래구청 누리집 — 공식 확인 권장","Dongnae-gu office site — check officially"],mix:["출처마다 달라요 — 가기 전에 확인","sources disagree — check before you go"]};
const CLOSED58={
  "부산근현대역사관":{mon:"next",src:"vb",ck:"12-14"},
  "석당박물관":{mon:1,hol:1,src:"vb",ck:"12-14",note:["개교기념일에도 쉬어요","also closed on the university's foundation day"]},
  "부산시립미술관":{mon:"next",jan1:1,src:"vb",ck:"12-14"},
  "KF아세안문화원":{mon:1,hol:1,src:"vb",ck:"12-14"},
  "동래향교":{mon:1,src:"vb",ck:"12-14"},
  "아미산전망대":{mon:1,jan1:1,src:"vb",ck:"12-14"},
  "국립수산과학관":{mon:1,seol:"all",chu:"all",src:"vb",ck:"12-14",monHol:1},
  "부산도서관":{mon:1,hol:1,src:"vb",ck:"12-14"},
  "도모헌":{mon:1,hol:1,src:"v39"},
  "국립해양박물관":{mon:1,src:"mcst",note:["관장 지정일에도 쉴 수 있음","may also close on days set by the museum"]},
  "부산박물관":{mon:"next",jan1:1,src:"bs"},
  "부산현대미술관":{mon:"next",jan1:1,src:"bs"},
  "복천박물관":{mon:"next",jan1:1,src:"off"},
  "부산해양자연사박물관":{mon:"next",jan1:1,src:"bs"},
  "부산어촌민속관":{mon:"next",jan1:1,src:"kt"},
  "임시수도기념관":{mon:"next",jan1:1,src:"off"},
  "부산영화체험박물관":{mon:"next",jan1:1,seol:"day",chu:"day",src:"mcst"},
  "부산과학체험관":{mon:"next",jan1:1,seol:"all",chu:"all",sub:1,src:"kt"},
  "국립부산과학관":{mon:"next",jan1:1,seol:"day",chu:"day",src:"kt"},
  "부산민주공원":{mon:"next",jan1:1,seol:"day",chu:"day",src:"kt"},
  "우장춘기념관":{mon:"next",jan1:1,seol:"all",chu:"all",src:"kt"},
  "백산기념관":{mon:1,hol:1,holExc:["03-01","08-15"],seol:"all",chu:"all",src:"kt"},
  "조선통신사역사관":{mon:"next",jan1:1,src:"kt"},
  "국립일제강제동원역사관":{mon:"next",jan1:1,seol:"day",chu:"day",src:"off"},
  "유엔평화기념관":{mon:"next",jan1:1,seol:"eve",chu:"eve",src:"off"},
  "화명수목원":{mon:"next",jan1:1,seol:"all",chu:"all",src:"kt"},
  "부산북구문화빙상센터":{mon:1,src:"kt"},
  "동래아이스링크":{seol:"day",chu:"day",src:"kt"},
  "부산민속예술관":{mon:"next",jan1:1,src:"dn"},
  "국립부산국악원":{mon:1,days:[0],hol:1,src:"off",note:["국악체험관 기준 · 공연은 공연 일정에 따름","Gugak Experience Hall; shows follow their own schedule"]},
  "아이사랑뜰":{mon:1,days:[0],hol:1,holExc:["05-05"],src:"off",note:["화~금 1회차는 단체 전용 · 둘째·넷째 목요일 2·3회차 대청소","Tue–Fri 1st session groups only · 2nd/4th Thu sessions 2–3 closed for cleaning"]},
  "렛츠런파크부산경남":{days:[1,2],src:"gs",note:["공원 기준 · 월·화는 공원을 운영하지 않아요","park closed Mon & Tue"]},
  "동구문화플랫폼시민마당":{mon:1,src:"kt",note:["커피박물관과 같은 안내일 수 있어요","may be the coffee museum's schedule"]},
  "사상구다누림센터":{days:[0,6],hol:1,src:"b50",note:["2층 문화공간 기준 · 게시 시점이 불분명해요","2F culture space · posting date unclear"]},
  "부산요트경기장":{part:["재개발 공사 중이라 요트투어 업체 상당수가 영업을 멈췄어요(2027년 12월 완공 예정) · 업체에 먼저 확인","Under redevelopment: many yacht tour operators have stopped (completion planned Dec 2027) · check with the operator first","正在重建，许多游艇观光业者已停业（预计2027年12月完工）· 请先向业者确认","再開発工事中でヨットツアー業者の多くが休業（2027年12月完成予定）・事前に業者へ確認"],partDow:[0,1,2,3,4,5,6],src:"blog"},
  "오륙도스카이워크":{part:["월요일 휴무라는 안내가 있어요(연중무휴라는 곳도 있음) · 강풍·비·눈이면 통제","Some sources say closed Mondays (others say open all year) · closed in strong wind, rain or snow","有资料称周一休息（也有称全年无休）· 大风雨雪时关闭","月曜休みとの情報あり（年中無休との情報も）・強風・雨・雪で閉鎖"],partDow:[1],src:"mix"},
  "태종대":{part:["무료 순환버스는 월 · 화요일 쉼(공원은 열림)","No free loop bus on Mon–Tue (park is open)","周一、周二免费循环巴士停运（公园开放）","月・火は無料循環バス運休（公園は開園）"],partDow:[1,2],src:"kt"}
};
/* 관공서 공휴일 2026-12 ~ 2027-12 (우주항공청 2027 월력요항 기준 공휴일 정리 사이트들에서 확인). S=설 당일 s=설 연휴 C=추석 당일 c=추석 연휴 b=대체공휴일 x=그 밖 */
const HOL59={"2026-12-25":"x","2027-01-01":"x","2027-02-06":"s","2027-02-07":"S","2027-02-08":"s","2027-02-09":"b","2027-03-01":"x","2027-05-01":"x","2027-05-03":"b","2027-05-05":"x","2027-05-13":"x","2027-06-06":"x","2027-07-17":"x","2027-07-19":"b","2027-08-15":"x","2027-08-16":"b","2027-09-14":"c","2027-09-15":"C","2027-09-16":"c","2027-10-03":"x","2027-10-04":"b","2027-10-09":"x","2027-10-11":"b","2027-12-25":"x","2027-12-27":"b"};
const HOL_FROM="2026-12-01",HOL_TO="2027-12-31";
const iso59=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const addD59=(d,n)=>{ const x=new Date(d); x.setDate(x.getDate()+n); return x; };
const holOf=d=>HOL59[iso59(d)]||"";
const holKnown=d=>{ const s=iso59(d); return s>=HOL_FROM&&s<=HOL_TO; };
const WD59={ko:"일월화수목금토",en:["Sun","Mon","Tue","Wed","Thu","Fri","Sat"],zh:"日一二三四五六",ja:"日月火水木金土"};
/* 닫는 이유를 [ko,en,zh,ja]로, 열면 null */
function closedWhy(c,d){
  const h=holOf(d), md=iso59(d).slice(5), dow=d.getDay();
  if(c.jan1&&md==="01-01") return ["1월 1일 휴관","closed Jan 1","1月1日闭馆","1月1日休館"];
  if(c.seol&&(h==="S"||(c.seol==="all"&&h==="s")||(c.seol==="eve"&&holOf(addD59(d,1))==="S"))) return ["설 연휴 휴관","closed for Seollal (Lunar New Year)","春节闭馆","旧正月休館"];
  if(c.chu&&(h==="C"||(c.chu==="all"&&h==="c")||(c.chu==="eve"&&holOf(addD59(d,1))==="C"))) return ["추석 연휴 휴관","closed for Chuseok","中秋节闭馆","秋夕休館"];
  if(c.sub&&h==="b") return ["대체공휴일 휴관","closed on substitute holiday","补休日闭馆","振替休日休館"];
  if(c.hol&&h&&!(c.holExc||[]).includes(md)) return ["공휴일 휴관","closed on public holidays","法定节假日闭馆","祝日休館"];
  if((c.days||[]).includes(dow)) return [WD59.ko[dow]+"요일 휴관","closed on "+WD59.en[dow]+"s","周"+WD59.zh[dow]+"闭馆",WD59.ja[dow]+"曜休館"];
  if(c.mon&&dow===1){ if((c.mon!=="next"&&!c.monHol)||!h) return ["월요일 정기 휴관","closed on Mondays","周一闭馆","月曜定休"]; return null; }
  if(c.mon==="next"&&dow>=2&&dow<=5&&!h){ let b=addD59(d,-1); while(holOf(b)){ if(b.getDay()===1) return ["월요일 공휴일의 다음 날이라 휴관","closed the day after a Monday holiday","周一逢节假日，次日闭馆","月曜祝日の翌日で休館"]; b=addD59(b,-1); } }
  return null;
}
function ruleText(c){
  const p=[];
  if(c.mon) p.push(c.mon==="next"?["매주 월요일(공휴일이면 다음 날)","Mondays (next day if Mon is a holiday)","每周一（逢节假日顺延）","毎週月曜（祝日なら翌日）"]:["매주 월요일","Mondays","每周一","毎週月曜"]);
  if((c.days||[]).length) p.push([c.days.map(i=>WD59.ko[i]+"요일").join("·"),c.days.map(i=>WD59.en[i]+"s").join(", "),c.days.map(i=>"周"+WD59.zh[i]).join("、"),c.days.map(i=>WD59.ja[i]+"曜").join("・")]);
  if(c.hol) p.push(["공휴일","public holidays","法定节假日","祝日"]);
  if(c.jan1) p.push(["1월 1일","Jan 1","1月1日","1月1日"]);
  const sc=(v)=>v==="all"?["설·추석 연휴","Seollal & Chuseok holidays","春节·中秋假期","旧正月・秋夕連休"]:v==="eve"?["설·추석 전날과 당일","eve & day of Seollal/Chuseok","春节·中秋前一天及当天","旧正月・秋夕の前日と当日"]:["설·추석 당일","Seollal & Chuseok day","春节·中秋当天","旧正月・秋夕当日"];
  if(c.seol) p.push(sc(c.seol));
  if(c.sub) p.push(["대체공휴일","substitute holidays","补休日","振替休日"]);
  return [0,1,2,3].map(i=>p.map(x=>x[i]).join(", "));
}
/* v61 (2026-12-04) 운영시간: 웹 조사로 확인한 것만. 시각은 시(소수, 9.5=09:30). def 기본, we 토·일·공휴일, sea[[달들],[열고,닫고]] 계절, last 입장 마감, off 마감 몇 분 전 입장 마감, brk 쉬는 시간.
   도모헌·UN기념공원은 v39 VERIFY39가 이미 보여 줘서 뺌. */
SRC59.vb=["부산시 공식 관광 사이트(비짓부산)","Visit Busan (official)"];
SRC59.gs=["강서구청 관광 누리집","Gangseo-gu tourism site"];SRC59.b50=["50플러스 부산포털","Busan 50plus portal"];SRC59.bpa=["부산항만공사 발표(언론 보도)","Busan Port Authority (press reports)"];SRC59.blog=["여행 블로그(trvlogue) — 업체에 확인","travel blog (trvlogue) — check with operator"];SRC59.vk=["한국관광공사 대한민국 구석구석","Korea Tourism Org. VisitKorea"];
SRC59.ins=["공식 SNS","official social media"];
const HOURS59={
  "감천문화마을":{def:[9,17],sea:[[3,4,5,6,7,8,9,10],[9,18]],src:"vb",ck:"12-14"},
  "자갈치시장":{def:[5,22],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by stall"]},
  "국제시장":{def:[9,20],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "해운대시장":{def:[9,22],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "동래시장":{def:[8,20],src:"vb",ck:"12-14",note:["가게마다 달라요","varies by shop"]},
  "부산근현대역사관":{def:[9,18],src:"vb",ck:"12-14"},
  "석당박물관":{def:[9.5,17],last:16.5,src:"vb",ck:"12-14"},
  "부산시립미술관":{def:[10,18],src:"vb",ck:"12-14"},
  "누리마루 APEC하우스":{def:[9,18],src:"vb",ck:"12-14",note:["매달 첫째 월요일은 쉬어요","closed on the first Monday of each month"]},
  "KF아세안문화원":{def:[10,18],we:[10,19],src:"vb",ck:"12-14"},
  "해운대수목원":{def:[9,17],last:16.5,sea:[[3,4,5,6,7,8,9,10],[9,18],17.5],src:"vb",ck:"12-14",note:["화요일은 쉬어요(공휴일이면 다음 평일)","closed Tuesdays (next weekday if a holiday)"]},
  "동래향교":{def:[9,17],src:"vb",ck:"12-14"},
  "아미산전망대":{def:[9,18],last:17,src:"vb",ck:"12-14"},
  "아홉산숲":{def:[9,18],last:17,src:"vb",ck:"12-14"},
  "국립수산과학관":{def:[9,18],last:17.5,src:"vb",ck:"12-14"},
  "부산도서관":{def:[9,22],we:[9,18],src:"vb",ck:"12-14"},
  "스카이라인 루지 부산":{def:[10,19],we:[10,20],src:"vb",ck:"12-14"},
  "국립해양박물관":{def:[9,18],we:[9,19],off:30,src:"mcst"},
  "부산박물관":{def:[9,18],last:17,src:"bs"},
  "부산현대미술관":{def:[10,18],last:17.5,src:"mcst"},
  "복천박물관":{def:[9,18],last:17,src:"off"},
  "부산해양자연사박물관":{def:[9,18],last:17,src:"bs"},
  "부산어촌민속관":{def:[9,18],last:17,src:"kt"},
  "임시수도기념관":{def:[9,18],src:"kt"},
  "부산영화체험박물관":{def:[10,18],last:17,src:"mcst"},
  "부산과학체험관":{def:[9.5,16.5],brk:[12,14],src:"kt"},
  "국립부산과학관":{def:[9.5,17.5],last:16.5,src:"kt"},
  "부산민주공원":{def:[9,18],src:"kt",note:["기념관 기준(공원은 늘 열림)","memorial hall hours (park always open)"]},
  "우장춘기념관":{def:[9,18],last:17.5,src:"kt"},
  "백산기념관":{def:[10,18],we:[10,17],src:"kt"},
  "조선통신사역사관":{def:[9,18],last:17.5,src:"kt"},
  "국립일제강제동원역사관":{def:[9.5,17.5],src:"off"},
  "유엔평화기념관":{def:[10,18],last:17.5,src:"off"},
  "화명수목원":{def:[9,17],last:16,sea:[[3,4,5,6,7,8,9,10],[9,18],17],src:"kt"},
  "부산북구문화빙상센터":{def:[9,17+50/60],last:17+20/60,src:"kt"},
  "동래아이스링크":{def:[10,17],we:[10,18],src:"kt"},
  "국립부산국악원":{def:[10,18],last:17.5,src:"off",note:["국악체험관 기준","Gugak Experience Hall"]},
  "아이사랑뜰":{def:[9.5,17.5],brk:[11+50/60,12+50/60],src:"off"},
  "부산민속예술관":{def:[9,18],src:"dn"},
  "SEA LIFE 부산아쿠아리움":{def:[10,19],we:[10,20],off:60,src:"off"},
  "아르떼뮤지엄부산":{def:[10,20],last:19,src:"kt"},
  "허심청":{def:[5.5,22],last:21.5,src:"kt",note:["온천 기준 · 24시까지라는 안내도 있어요","bath hours · some sources say until midnight"]},
  "피아크":{def:[10,22],last:21.5,src:"kt",note:["카페 기준(주문 마감 21:30)","café hours (last order 21:30)"]},
  "다이아몬드타워":{def:[10,22],last:21.5,src:"vb"},
  "오륙도스카이워크":{def:[9,18],sea:[[6,7,8,9],[9,19]],src:"kt",note:["강풍·비·눈이면 통제","closed in strong wind, rain or snow"]},
  "태종대":{def:[5,24],sea:[[3,4,5,6,7,8,9,10],[4,24]],src:"kt",note:["공원 기준 · 무료 순환버스는 수~일 09:30~17:30","park hours · free loop bus Wed–Sun 09:30–17:30"]},
  "태종대온천":{def:[5,22],src:"kt",note:["온천 기준(찜질방은 늘 열림)","bath hours (sauna open 24 h)"]},
  "라라쥬동물원":{def:[11,19],we:[11,20],src:"ins"},
  "롯데월드 어드벤처 부산":{def:[10,20],we:[10,21],src:"kt",note:["시즌마다 달라요 · 공식 앱 확인","varies by season · check the official app"]},
  "해동용궁사":{def:[4.5,19+20/60],last:18+50/60,src:"kt"},
  "범어사":{def:[8,17],src:"kt"},
  "황령산전망대":{def:[10,23],src:"kt",note:["전망대 카페 기준 · 봉수대는 늘 열림","observatory café · beacon site always open"]},
  "부산시민공원":{def:[5,24],src:"kt"},
  "렛츠런파크부산경남":{def:[9.5,18],src:"gs",note:["노을·야간 경마 때는 바뀔 수 있어요","may change on evening/night race days"]},
  "스포원파크":{always:1,src:"vk",note:["공원 기준 · 수영장·경륜장은 따로","park; pool and velodrome differ"]},
  "KT&G상상마당부산":{def:[8,22],src:"kt",note:["건물 기준 · 갤러리 11:00~20:00 · 시설마다 달라요","building hours · gallery 11:00–20:00 · varies by venue"]},
  "충렬사":{def:[9,20],sea:[[4,5,6,7,8,9],[9,21]],src:"kt",note:["경내 기준 · 본전·기념관은 09:00~18:00","grounds · main shrine & memorial hall 09:00–18:00"]},
  "동구문화플랫폼시민마당":{def:[10,19],src:"kt"},
  "사상구다누림센터":{def:[9,18],src:"b50",note:["2층 문화공간 기준","2F culture space"]},
  "가톨릭센터":{def:[9,21],src:"kt"},
  "부산북항마리나":{def:[6,21],src:"bpa",note:["아쿠아시설(수영장) 기준","aqua facility (pool) hours"]}
};
const fmt59=h=>`${String(Math.floor(h+1e-6)).padStart(2,"0")}:${String(Math.round((h-Math.floor(h+1e-6))*60)).padStart(2,"0")}`;
function hoursOn(c,d){
  const we=d.getDay()===0||d.getDay()===6||!!holOf(d);
  let h=c.def, last=c.last;
  if(c.sea&&c.sea[0].includes(d.getMonth()+1)){ h=c.sea[1]; last=c.sea[2]??(c.last!=null&&c.sea[2]===undefined&&c.def[1]-c.last>0?h[1]-(c.def[1]-c.last):last); }
  if(we&&c.we) h=c.we;
  if(c.off!=null) last=h[1]-c.off/60;
  return {o:h[0],c:h[1],last:last!=null?last:null,we};
}
function markHours59(d,trip,lis){
  trip.items.forEach(it=>{
    const c=HOURS59[it.q]; if(!c) return;
    const cl=CLOSED58[it.q]; if(cl&&!cl.part&&closedWhy(cl,d)) return;
    const li=lis.find(x=>x.textContent.includes(it.name)); if(!li||li.querySelector(".hrs59")) return;
    const sr=SRC59[c.src]||["",""];
    if(c.always){ const bx=document.createElement("div"); bx.className="hrs59"; bx.innerHTML=`🕘 <b>${esc8(M("늘 열려 있어요","Open all day, every day","全天开放","終日開放"))}</b><div class="s59">${c.note?esc8(M(c.note[0],c.note[1]))+" · ":""}${esc8(M("출처: ","Source: ","来源：","出典："))}${esc8(M(sr[0],sr[1]))} · ${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認").replace("12-04",c.ck||"12-04")}</div>`; (li.querySelector(".closed58")||li.querySelector(".li-head")||li.firstElementChild).after(bx); return; }
    const h=hoursOn(c,d);
    const m=/^(\d+):(\d+)/.exec(it.t||""), s=m?+m[1]+(+m[2])/60:null, e=s!=null?s+(it.dur||1):null;
    const bad=[];
    if(s!=null&&s<h.o-1e-6) bad.push(M(`${fmt59(h.o)}에 열어요`,`opens at ${fmt59(h.o)}`,`${fmt59(h.o)}开门`,`${fmt59(h.o)}開館`));
    if(s!=null&&h.last!=null&&s>h.last+1e-6) bad.push(M(`입장은 ${fmt59(h.last)}까지예요`,`last entry ${fmt59(h.last)}`,`最晚入场${fmt59(h.last)}`,`最終入場${fmt59(h.last)}`));
    else if(e!=null&&e>h.c+0.01) bad.push(M(`${fmt59(h.c)}에 닫아요`,`closes at ${fmt59(h.c)}`,`${fmt59(h.c)}关门`,`${fmt59(h.c)}閉館`));
    if(s!=null&&c.brk&&s<c.brk[1]&&e>c.brk[0]) bad.push(M(`${fmt59(c.brk[0])}~${fmt59(c.brk[1])} 쉬는 시간과 겹쳐요`,`overlaps the ${fmt59(c.brk[0])}–${fmt59(c.brk[1])} break`,`与${fmt59(c.brk[0])}~${fmt59(c.brk[1])}休息时间重叠`,`${fmt59(c.brk[0])}~${fmt59(c.brk[1])}の休憩と重なる`));
    const box=document.createElement("div"); box.className="hrs59"+(bad.length?" bad59":"");
    const day=h.we?M("주말·공휴일","weekend/holiday","周末·节假日","土日祝"):M("평일","weekday","工作日","平日");
    box.innerHTML=`${bad.length?"⏰":"🕘"} <b>${esc8(M(`이날 운영 ${fmt59(h.o)}~${fmt59(h.c)}`,`Open ${fmt59(h.o)}–${fmt59(h.c)} that day`,`当天营业 ${fmt59(h.o)}~${fmt59(h.c)}`,`当日の営業 ${fmt59(h.o)}~${fmt59(h.c)}`))}</b> <span class="d59">(${esc8(day)})</span>`
      +(h.last!=null?` · ${esc8(M(`입장 ${fmt59(h.last)}까지`,`last entry ${fmt59(h.last)}`,`最晚入场 ${fmt59(h.last)}`,`最終入場 ${fmt59(h.last)}`))}`:"")
      +(c.brk&&!bad.length?` · ${esc8(M(`쉬는 시간 ${fmt59(c.brk[0])}~${fmt59(c.brk[1])}`,`break ${fmt59(c.brk[0])}–${fmt59(c.brk[1])}`,`休息 ${fmt59(c.brk[0])}~${fmt59(c.brk[1])}`,`休憩 ${fmt59(c.brk[0])}~${fmt59(c.brk[1])}`))}`:"")
      +(bad.length?`<div class="w59">${esc8(M(`일정 ${it.t} 방문: `,`Your ${it.t} visit: `,`您的 ${it.t} 行程：`,`予定 ${it.t}：`))}${esc8(bad.join(" · "))}</div>`:"")
      +`<div class="s59">${c.note?esc8(M(c.note[0],c.note[1]))+" · ":""}${esc8(M("출처: ","Source: ","来源：","出典："))}${esc8(M(sr[0],sr[1]))} · ${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認").replace("12-04",c.ck||"12-04")}</div>`;
    const after=li.querySelector(".closed58")||li.querySelector(".li-head")||li.firstElementChild; after.after(box);
  });
}
function dayDate(i){ const s=dateOf(state.start); if(!s) return null; const d=new Date(s); d.setDate(d.getDate()+i); return d; }
function markDates(){
  const plan=$("plan"); if(!plan||!state.start) return;
  plan.querySelectorAll(".days-one > .day").forEach(card=>{
    const di=+card.dataset.day, d=dayDate(di); if(!d) return;
    const head=card.querySelector(".dayhead"); if(head&&!head.querySelector(".date58")){ const b=document.createElement("span"); b.className="date58"; b.textContent=`${d.getMonth()+1}/${d.getDate()} (${wdName(d.getDay())})`; const g=head.querySelector(".day-gu"); (g||head.firstChild).after(b); }
    const trip=CUR_TRIP[di]; if(!trip) return;
    const lis=[...card.querySelectorAll("ol.line > li")];
    markHours59(d,trip,lis);
    trip.items.forEach((it,k)=>{
      const c=CLOSED58[it.q]; if(!c) return;
      const why=c.part?([].concat(c.partDow).includes(d.getDay())?c.part:null):closedWhy(c,d); if(!why) return;
      const li=lis.find(x=>x.textContent.includes(it.name)); if(!li||li.querySelector(".closed58")) return;
      const list=(state.lego||{})[trip.legoKey];
      const idx=(Array.isArray(list)?list:trip.items.filter(x=>x.q&&x.kind!=="stay")).findIndex(x=>(x.q||"")===it.q);
      const box=document.createElement("div"); box.className="closed58"+(c.part?" part59":"");
      const ds=`${d.getMonth()+1}/${d.getDate()}`, wd=wdName(d.getDay()), rt=ruleText(c), sr=SRC59[c.src]||["",""];
      const nt=c.note?` · ${esc8(M(c.note[0],c.note[1]))}`:"";
      const unk=(!holKnown(d)&&(c.hol||c.mon==="next"||c.seol||c.chu))?esc8(M(" · 이 날짜는 공휴일 자료가 없어 요일만 봤어요"," · no holiday data for this date, weekday only","· 此日期无节假日数据，仅按星期判断","・この日付は祝日データがなく曜日のみで判定")):"";
      const foot=`<div class="src59">${c.part?"":esc8(M("정기 휴관: ","Regular closing: ","定期闭馆：","定休日："))+esc8(M(...rt))+nt+"<br>"}${esc8(M("출처: ","Source: ","来源：","出典："))}${esc8(M(sr[0],sr[1]))} · ${M("2026-12-04 확인","checked 2026-12-04","2026-12-04 确认","2026-12-04 確認").replace("12-04",c.ck||"12-04")}${unk}</div>`;
      box.innerHTML=c.part?`ℹ️ <b>${esc8(M(...why))}</b>${foot}`:`🚫 <b>${esc8(M(`${ds}(${wd})은 휴관일이에요`,`Closed on ${wd} ${ds}`,`${ds}（${wd}）闭馆`,`${ds}（${wd}）は休館日`))}</b> · ${esc8(M(...why))}${idx>=0?`<button type="button" data-closed58="${di}|${idx}">${M("빼고 다시 짜기","Remove & re-plan","删除并重新安排","外して組み直す")}</button>`:""}${foot}`;
      (li.querySelector(".li-head")||li.firstElementChild).after(box);
    });
  });
}
document.addEventListener("click",e=>{ const b=e.target.closest("[data-closed58]"); if(!b) return; const [di,i]=b.dataset.closed58.split("|"); legoAct({dataset:{lego:"del",day:di,i}}); });

/* ================= 3) 늦었을 때 남은 일정 다시 맞추기 (지도 · 추천 경로) ================= */
const hmN=t=>{ const m=/^(\d+):(\d+)/.exec(t||""); return m?(+m[1])+(+m[2])/60:null; };
const fmtH=h=>`${pad2(Math.floor(h))}:${pad2(Math.round((h%1)*60)%60)}`;
let lateOpen=false, lateTime=null, lateSel=null;
function flatStops(){ const out=[]; CUR_TRIP.forEach((d,di)=>d.items.forEach(it=>{ if(it.q) out.push({di,it}); })); return out; }
function lateCalc(){
  const rg=$("route-guide"), dot=rg&&rg.querySelector(".tl .now .tl-dot"); if(!dot) return null;
  const cur=(+dot.textContent.trim())-1, F=flatStops(), tg=F[cur]; if(!tg) return null;
  const rest=F.map((x,i)=>({...x,i})).filter(x=>x.di===tg.di&&x.i>=cur);
  const now=hmN(lateTime)||0, sched=hmN(tg.it.t); if(sched==null) return null;
  const delay=now-sched, last=rest[rest.length-1], end=(hmN(last.it.t)||sched)+(last.it.dur||1);
  const cands=rest.filter(x=>x.i>cur&&x.it.kind==="spot").sort((a,b)=>(b.it.dur||1)-(a.it.dur||1));
  if(!lateSel){ lateSel=new Set(); let over=delay-0.25; for(const c of cands){ if(over<=0) break; lateSel.add(c.it.q); over-=(c.it.dur||1)+0.3; } }
  const saved=cands.filter(c=>lateSel.has(c.it.q)).reduce((s,c)=>s+(c.it.dur||1)+0.3,0);
  return {cur,tg,rest,delay,end,newEnd:end+Math.max(0,delay)-saved,cands};
}
function lateHTML(){
  const head=`<button type="button" data-late58="toggle" aria-expanded="${lateOpen}">⏰ ${M("늦어졌어요? 남은 일정 다시 맞추기","Running late? Re-fit the rest of today","晚了？重新调整今天剩下的行程","遅れた？今日の残りを組み直す")}</button>`;
  if(!lateOpen) return head;
  const r=lateCalc();
  let body=`<label>${M("지금 시각","Time now","现在时间","今の時刻")} <input type="time" data-late58="time" value="${lateTime}"></label>`;
  if(!r) body+=`<p>${M("오늘 남은 장소가 없어요.","Nothing left today.","今天没有剩下的地点了。","今日の残りはありません。")}</p>`;
  else{
    const dm=Math.round(r.delay*60);
    body+=`<div class="late58-res">`;
    if(dm<=15) body+=`<p class="ok">✓ ${M(`‘${r.tg.it.name}’ 예정 시각(${r.tg.it.t})에 맞춰 가고 있어요. 그대로 가면 돼요.`,`You're on time for “${r.tg.it.name}” (${r.tg.it.t}). Keep going.`,`按计划（${r.tg.it.t}）前往“${r.tg.it.name}”，照常走就行。`,`「${r.tg.it.name}」の予定（${r.tg.it.t}）に間に合っています。そのままでOK。`)}</p>`;
    else{
      body+=`<p class="warn">${M(`예정보다 ${dm}분 늦었어요. 그대로 가면 오늘 일정이 ${fmtH(r.end+r.delay)}쯤 끝나요.`,`${dm} min behind. As planned, today would end around ${fmtH(r.end+r.delay)}.`,`比计划晚了${dm}分钟。照原计划，今天大约${fmtH(r.end+r.delay)}结束。`,`予定より${dm}分遅れ。このままだと今日は${fmtH(r.end+r.delay)}ごろ終わります。`)}</p>`;
      if(r.cands.length){
        body+=`<p>${M("빼면 시간이 맞는 곳(바꿔 고를 수 있어요):","Drop these to catch up (you can change the picks):","删掉这些就能赶上（可以改选）：","これを外すと間に合います（選び直せます）：")}</p><ul>${r.cands.map(c=>`<li><label><input type="checkbox" data-late58="pick" value="${esc8(c.it.q)}"${lateSel.has(c.it.q)?" checked":""}> ${esc8(c.it.name)} <small>(${c.it.t} · ${M(`약 ${Math.round((c.it.dur||1)*60)}분`,`~${Math.round((c.it.dur||1)*60)} min`,`约${Math.round((c.it.dur||1)*60)}分钟`,`約${Math.round((c.it.dur||1)*60)}分`)})</small></label></li>`).join("")}</ul>`;
        body+=`<p>${M(`고른 곳을 빼면 ${fmtH(r.newEnd)}쯤 끝나요 (원래 ${fmtH(r.end)}).`,`Dropping them, you'd finish around ${fmtH(r.newEnd)} (planned ${fmtH(r.end)}).`,`删掉后大约${fmtH(r.newEnd)}结束（原计划${fmtH(r.end)}）。`,`外すと${fmtH(r.newEnd)}ごろ終了（予定${fmtH(r.end)}）。`)}</p>`;
        body+=`<button type="button" class="map-btn primary" data-late58="apply"${lateSel.size?"":" disabled"}>${M("고른 곳 빼고 다시 짜기","Remove and re-plan","删除所选并重新安排","選んだ所を外して組み直す")}</button>`;
      } else body+=`<p>${M("뺄 수 있는 관광지가 없어요. 식사·카페 시간을 줄이거나 마지막 일정을 내일로 옮겨 보세요.","No sights left to drop. Try shorter meals or move the last stop to another day.","没有可以删掉的景点。可以缩短用餐时间，或把最后一站改到别的日子。","外せる観光地がありません。食事の時間を短くするか、最後の予定を別の日に。")}</p>`;
    }
    body+=`</div>`;
  }
  return head+`<div class="late58-box">${body}</div>`;
}
function nowHM(){ const d=new Date(); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function decorateLate(){
  const rg=$("route-guide"); if(!rg||!rg.querySelector(".tl .now")) return;
  let box=rg.querySelector(".late58");
  if(!box){ box=document.createElement("div"); box.className="late58"; const after=rg.querySelector(".rg56-sum")||rg.querySelector(".rg-bar"); if(!after) return; after.after(box); }
  if(!lateTime) lateTime=nowHM();
  box.innerHTML=lateHTML();
}
const rg=$("route-guide");
if(rg){
  new MutationObserver(()=>{ if(!rg.querySelector(".late58")) decorateLate(); }).observe(rg,{childList:true});
  rg.addEventListener("click",e=>{
    const b=e.target.closest("[data-late58]"); if(!b) return;
    const a=b.dataset.late58;
    if(a==="toggle"){ lateOpen=!lateOpen; lateSel=null; lateTime=nowHM(); decorateLate(); }
    else if(a==="apply"){
      const r=lateCalc(); if(!r||!lateSel.size) return;
      const di=r.tg.di, d=CUR_TRIP[di], list=legoList(di); if(!list) return;
      const idx=[...lateSel].map(q=>list.findIndex(p=>p.q===q)).filter(i=>i>=0).sort((x,y)=>y-x);
      const cur=r.cur; lateOpen=false; lateSel=null;
      idx.forEach(i=>legoAct({dataset:{lego:"del",day:String(di),i:String(i)}}));
      /* 장소를 빼면 경로 표시가 처음으로 돌아가므로, 가던 곳으로 다시 옮긴다 */
      setTimeout(()=>{ const j=rg.querySelector(`[data-rg-jump="${cur}"]`); if(j&&cur>0) j.click(); },120);
    }
  });
  rg.addEventListener("change",e=>{
    const t=e.target; if(!t.dataset||!t.dataset.late58) return;
    if(t.dataset.late58==="time"){ lateTime=t.value; lateSel=null; decorateLate(); }
    if(t.dataset.late58==="pick"){ if(t.checked) lateSel.add(t.value); else lateSel.delete(t.value); decorateLate(); }
  });
}

/* ================= 4) 외국어 사용자용 부산 교통 첫걸음 ================= */
const tg=$("tg-card"), tgHome=tg?tg.parentElement:null, tgNext=tg?tg.nextSibling:null;
const tips=document.createElement("details"); tips.className="tips58";
function tipsHTML(){
  const items=[
    M("","Get a transport card: T-money or Cashbee works on Busan subways and buses. Buy and top up at convenience stores (GS25, CU, 7-Eleven); top-ups are usually cash only.","交通卡：T-money 和 Cashbee 可以在釜山地铁和公交上使用。在便利店（GS25、CU、7-Eleven）购买和充值，充值一般只收现金。","交通カード：T-money・Cashbee が釜山の地下鉄・バスで使えます。コンビニ（GS25・CU・セブン-イレブン）で購入・チャージでき、チャージは基本的に現金のみです。"),
    M("","Subway: no card? Buy a single-journey ticket at the station machine. Use the exit number we show to come out on the right side.","地铁：没有交通卡时，可以在车站售票机买单程票。按我们标出的出口号出站，就不会走错方向。","地下鉄：カードがなければ駅の券売機で1回券を買えます。案内している出口番号から出ると迷いません。"),
    M("","Bus: get on at the front door and tap your card. Tap again at the rear door when you get off — you need that tap for the transfer discount.","公交：从前门上车刷卡。下车时在后门再刷一次卡，这样换乘才有优惠。","バス：前のドアから乗ってカードをタッチ。降りるときも後ろのドアでもう一度タッチすると、乗り換え割引が受けられます。"),
    M("","Maps: Google Maps gives limited walking directions in Korea. Use the “Kakao Map route” button on each stop for turn-by-turn directions.","地图：谷歌地图在韩国的步行导航有限。请用每个地点上的“Kakao Map 路线”按钮查看详细路线。","地図：韓国ではGoogleマップの徒歩案内が限られます。各スポットの「カカオマップで経路」ボタンを使ってください。")];
  return `<summary>🚇 ${M("","First time on Busan transit? Read this","第一次在釜山坐公共交通？先看这里","釜山の交通、はじめてならこちら")}</summary><ol>${items.map(x=>`<li>${esc8(x)}</li>`).join("")}</ol><small>${esc8(M("","Fares and rules can change. Check at the station or on the operator's site before you travel.","票价和规则可能会变，出发前请在车站或运营方网站确认。","運賃やルールは変わることがあります。出発前に駅や運営会社のサイトで確認してください。"))}</small>`;
}
function placeTips(){
  const foreign=state.lang!=="ko", tab=document.querySelector(".tab56");
  if(foreign&&tab){
    tips.innerHTML=tipsHTML(); if(!tips.isConnected) tab.after(tips);
    if(tg&&tg.parentElement!==tips) tips.appendChild(tg);
  } else {
    if(tips.isConnected) tips.remove();
    if(tg&&tgHome&&tg.parentElement!==tgHome) tgHome.insertBefore(tg,tgNext);
  }
}

/* ---------- 연결 ---------- */
const _rp8=renderPlan;
renderPlan=function(){ _rp8.apply(this,arguments); try{ markDates(); placeTips(); }catch(e){ console.error(e); } };
const _rs8=renderStatic;
renderStatic=function(){ _rs8.apply(this,arguments); if(!Q.hidden) Q.innerHTML=quickHTML(); else showQuick(false,false); };
render(); showQuick(false,false);
})();
