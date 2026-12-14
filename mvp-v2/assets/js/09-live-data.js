/* v106: 최신 목록 받기 (2026-12-14). 앱을 켤 때 팀 GitHub에서 '요즘 뜨는 곳'과 '맛집 · 영업 상태'를 받아 둔다.
   - 뜨는 곳 jiwon/hot/hot-data.js : 앱에 든 것보다 기준일이 새로울 때만 바꾼다. 받는 즉시 화면에 나온다
   - 맛집 mvp-v2/live/food.json : 영업 상태는 받는 즉시(실시간 안내 중이면 다음에 켤 때), 새로 넣은 맛집은 다음에 켤 때 나온다
   - 인터넷이 없거나 파일이 이상하면 지난번에 받은 것, 그것도 없으면 앱에 든 자료를 그대로 쓴다
   - 받은 글은 실행하지 않고 자료로만 읽는다. 보내는 것은 없다(파일 요청만). 한 시간에 한 번까지만 받는다 */
(()=>{
const BASE="https://raw.githubusercontent.com/helen06077-cmd/-sealife-busan-review/main/", KEY="adgLive1", HOUR=36e5;
const FILES={hot:"jiwon/hot/hot-data.js",food:"mvp-v2/live/food.json"};
const DAY=/^\d{4}-\d{2}-\d{2}$/;
const str=(v,n=120)=>typeof v==="string"?v.replace(/[<>"`\\\u0000-\u001f]/g,"").trim().slice(0,n):"";
const link=v=>typeof v==="string"&&/^https?:\/\/[^\s"'<>]+$/.test(v)?v:"";
const xyOk=v=>Array.isArray(v)&&v.length===2&&v.every(Number.isFinite)&&v[0]>34.85&&v[0]<35.42&&v[1]>128.7&&v[1]<129.35;
const day=v=>DAY.test(v||"")?v:"";

function parseHot(t){
  const a=t.indexOf("areas:"), b=t.indexOf(",items:"), c=t.lastIndexOf(",asOf:");
  if(a<0||b<a||c<b) throw new Error("hot: 모양이 다름");
  const asOf=(/,asOf:"(\d{4}-\d{2}-\d{2})"/.exec(t.slice(c))||[])[1], soon=new Date(Date.now()+864e5).toISOString().slice(0,10);
  if(!asOf||asOf>soon) throw new Error("hot: 기준일이 이상함");
  const areas=JSON.parse(t.slice(a+6,b)).map(x=>({k:str(x.k,20).replace(/\W/g,""),ko:str(x.ko),en:str(x.en),gk:str(x.gk),ge:str(x.ge)})).filter(x=>x.k), ks=new Set(areas.map(x=>x.k));
  const items=JSON.parse(t.slice(b+7,c)).map(x=>({r:+x.r,n:str(x.n),e:str(x.e)||str(x.n),c:str(x.c,20),p:+x.p,f:day(x.f),l:day(x.l),a:str(x.a,20),nk:str(x.nk),ne:str(x.ne),
    u:(Array.isArray(x.u)?x.u:[]).map(link).filter(Boolean),kc:str(x.kc),ad:str(x.ad),ku:link(x.ku),...(xyOk(x.xy)?{xy:x.xy}:{})})).filter(x=>x.n&&x.l&&Number.isFinite(x.r)&&Number.isFinite(x.p)&&ks.has(x.a));
  if(items.length<10) throw new Error("hot: 장소가 너무 적음");
  return {areas,items,asOf};
}
function parseFood(t){
  const j=JSON.parse(t), st=j.status||{}, items={};
  for(const [n,s] of Object.entries(st.items||{})){
    if(!["closed","moved","paused","check"].includes(s&&s.s)) continue;
    items[str(n)]={s:s.s,date:day(s.date),...(s.addr?{addr:str(s.addr)}:{}),...(xyOk([s.la,s.lo])?{la:s.la,lo:s.lo}:{})};
  }
  const food=(Array.isArray(j.food)?j.food:[]).map(x=>({gu:str(x.gu,10),kind:x.kind==="cafe"?"cafe":"food",name:str(x.name),en:str(x.en),zh:str(x.zh),ja:str(x.ja),cat:str(x.cat,30),
    rating:+x.rating,reviews:+x.reviews,rank:+x.rank||99,addr:str(x.addr),url:link(x.url),xy:x.xy})).filter(x=>x.name&&x.cat&&x.rating>0&&x.rating<=5&&x.reviews>=0&&xyOk(x.xy));
  const stats={}; for(const [k,v] of Object.entries(st.stats||{})) if(Number.isFinite(v)) stats[str(k,12)]=v;
  return {date:day(j.date),status:{date:day(st.date),...(Number.isFinite(stats.checked)?{stats}:{}),items},food};
}
const PARSE={hot:parseHot,food:parseFood};
let C={}; try{ C=JSON.parse(localStorage.getItem(KEY)||"{}")||{}; }catch(e){}
const save=()=>{ try{ localStorage.setItem(KEY,JSON.stringify(C)); }catch(e){} };

/* 목록에서 뺀 가게: 영업하는지 확실하지 않은 곳(2026-12-14 팀 결정). 다시 넣으려면 live/맛집.csv에 적는다 */
for(const n of ["오디오디"]){ for(const g of Object.values(FOOD)) for(const k of ["food","cafe"]) if(g[k]) g[k]=g[k].filter(r=>r.name!==n); delete COORDS[n]; }
/* 맛집 더하기 · 고치기 (켤 때 한 번. 지도 검색 목록이 만들어지기 전이어야 한다) */
for(const x of (C.food&&C.food.food)||[]){
  const g=FOOD[x.gu]; if(!g) continue;
  const list=g[x.kind]=g[x.kind]||[], old=list.find(r=>r.name===x.name), v={cat:x.cat,rating:x.rating,reviews:x.reviews,rank:x.rank,addr:x.addr,url:x.url};
  if(old){ Object.assign(old,v); continue; }
  if(COORDS[x.name]) continue;   /* 다른 구 · 명소와 이름이 같으면 건너뛴다(좌표가 이름으로 묶여 있다) */
  list.push({name:x.name,...v,warn:false,loc:"kakao"}); COORDS[x.name]=x.xy.slice();
  if(x.en){ FOOD_EN[x.name]=x.en; if(x.zh&&x.ja) I18N_X[x.en]=[x.zh,x.ja]; }
  PLACE_STOPS[x.name]=Object.entries(BUS_STOPS).filter(([,s])=>/[가-힣]/.test(s[0])&&!/택시/.test(s[0])).map(([id,s])=>[id,kmBetween(x.xy,[s[1],s[2]])]).filter(y=>y[1]<=.45).sort((a,b)=>a[1]-b[1]).slice(0,4).map(y=>y[0]);
}
/* 영업 상태: v41이 읽는 자리에 넣는다. 앱에 든 것이 더 새로우면 그대로 */
const PS=window.PLACE_STATUS=window.PLACE_STATUS||{items:{}};
function setStatus(){
  const s=C.food&&C.food.status; if(!s||(PS.date&&s.date<PS.date)) return false;
  const was=JSON.stringify(PS.items||{}); PS.date=s.date; PS.items=JSON.parse(JSON.stringify(s.items)); delete PS.stats; if(s.stats) PS.stats=s.stats;
  return was!==JSON.stringify(PS.items);
}
setStatus();

/* 뜨는 곳: 앱에 든 자료에만 있는 키워드와 손으로 고친 위치 · 종류는 이어 쓴다 */
const key=n=>n.replace(/\s/g,"");
Object.assign(I18N_X,{"Nampo · Jagalchi":["南浦 · 札嘎其","南浦・チャガルチ"],"Daeyeon · Yongho":["大渊 · 龙湖","大淵・龍湖"],"Songdo · Amnam":["松岛 · 岩南","松島・岩南"],"Yeonsan · Geoje":["莲山 · 巨堤","蓮山・巨堤"],"Sasang":["沙上","沙上"],"Gangseo · Myeongji":["江西 · 鸣旨","江西・鳴旨"]});
function setHot(){
  const D=window.HOT38, h=C.hot; if(!D||!h||h.asOf<=D.asOf) return false;
  const B=new Map(D.items.map(x=>[key(x.n),x]));
  D.items=h.items.map(x=>{ const o=B.get(key(x.n)); if(!o) return x;
    return {...x,...(o.tg?{tg:o.tg,te:o.te}:{}),...(x.c==="그 밖"?{c:o.c}:{}),...(o.xy&&o.ad===x.ad?{xy:o.xy}:{})}; });
  D.areas=h.areas; D.asOf=h.asOf; return true;
}
async function get(k){
  const ac=new AbortController(), tm=setTimeout(()=>ac.abort(),10000);
  try{ const r=await fetch(BASE+FILES[k],{signal:ac.signal,credentials:"omit",referrerPolicy:"no-referrer"}); if(!r.ok) throw new Error(`${k}: ${r.status}`);
    const t=await r.text(); if(t.length>2e6) throw new Error(`${k}: 너무 큼`); C[k]=PARSE[k](t); return true; }
  catch(e){ console.info("최신 목록을 못 받음 ·",String(e&&e.message||e)); return false; }   /* 있던 자료를 그대로 쓴다 */
  finally{ clearTimeout(tm); }
}
async function update(){
  if(navigator.onLine===false||(C.t&&Date.now()-C.t<HOUR&&Date.now()>=C.t)) return;
  const [h,f]=await Promise.all([get("hot"),get("food")]);
  if(h||f){ C.t=Date.now(); save(); }
  if(h&&setHot()&&window.HOT_RENDER) HOT_RENDER();
  if(f&&!(window.ADG_LOC&&ADG_LOC.navOn&&ADG_LOC.navOn())&&setStatus()&&window.adgPlaceRefresh) adgPlaceRefresh();
}
window.ADG_LIVE={setHot,update};
/* 첫 화면이 뜬 뒤에 받는다. 앱을 켜 둔 채 다시 돌아왔을 때도 본다 */
addEventListener("load",()=>setTimeout(update,1500));
document.addEventListener("visibilitychange",()=>{ if(!document.hidden) update(); });
})();
