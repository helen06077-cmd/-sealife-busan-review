/* 어데GO 여행 기록장 · Supabase 연결 (sunghan/spec/data-security-spec.md · supabase/schema.sql)
   build.py가 board/assets/db.js로 복사하고 기록장에 붙인다. 손으로 고친 board/ 파일은 다음 빌드에 지워진다.
   - 설정은 ../config.js의 window.ADG_DB={url,key}만 쓴다. 공개 키(publishable · anon)만 받는다.
   - 저장: 새 글을 올릴 때 trip_posts에 1건(title · body 글자만 · trip_code 또는 null)
   - 조회: '전체 글' 목록 위에 최신 10건 */
(function(){
"use strict";
const C=window.ADG_DB||{}, BASE=String(C.url||"").trim().replace(/\/+$/,""), KEY=String(C.key||"").trim();
const MAX=300, TMAX=60, CODE=/^AGO1:[A-Za-z0-9_-]+$/, CMAX=40000;   // CMAX = supabase/schema.sql trip_code 길이 상한
const isJwt=k=>/^eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+$/.test(k);
function role(k){ try{ let p=k.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); while(p.length%4) p+="="; return JSON.parse(atob(p)).role||""; }catch(e){ return ""; } }
const secret=/^sb_secret_/.test(KEY)||(isJwt(KEY)&&role(KEY)==="service_role");
if(secret) console.error("[어데GO DB] config.js에 비밀 키가 들어 있어 연결하지 않아요. 공개 키(publishable · anon)로 바꿔 주세요.");
const ON=!!(BASE&&KEY&&!secret&&/^https:\/\//.test(BASE));
if(!ON&&!secret) console.info("[어데GO DB] config.js 설정이 비어 있어 이 브라우저에만 저장해요.");

let LANG="ko"; try{ const s=JSON.parse(localStorage.getItem("routeState")||"null"); if(s&&s.lang&&s.lang!=="ko") LANG="en"; }catch(e){}
const L=(ko,en)=>LANG==="ko"?ko:en;
function toast(m){ const t=document.getElementById("toast"); if(!t) return; t.textContent=m; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),3500); }
function headers(extra){ const h={apikey:KEY,"Content-Type":"application/json"}; if(isJwt(KEY)) h.Authorization="Bearer "+KEY; return Object.assign(h,extra||{}); }
const API=BASE+"/rest/v1/trip_posts";
/* 네트워크가 멈춰도 10초 뒤 catch로 넘어가 안내 문구를 보인다(오래된 브라우저는 시간 제한 없이 그대로) */
const TIMEOUT=10000, signal=()=>(window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(TIMEOUT):undefined);

/* 저장 1건. 화면에서 300자를 먼저 막고, DB check · RLS가 한 번 더 막는다 */
async function save(p){
  if(!ON) return false;
  const title=String(p.title||"").trim(), body=String(p.body||"").trim();
  const code=String(p.trip_code||""), trip_code=code.length<=CMAX&&CODE.test(code)?code:null;   // 너무 길면 일정 없이 글만 올린다
  if(!title||title.length>TMAX) return false;
  if(!body){ setTimeout(()=>toast(L("본문 글자가 없어 '모두의 기록'에는 올리지 않았어요","No text, so it wasn't shared to Everyone's posts")),1200); return false; }
  if(body.length>MAX) return false;
  try{
    const r=await fetch(API,{method:"POST",headers:headers({Prefer:"return=minimal"}),body:JSON.stringify({title,body,trip_code}),signal:signal()});
    if(!r.ok) throw new Error(r.status+" "+(await r.text()).slice(0,200));
    setTimeout(()=>toast(L("'모두의 기록'에도 올렸어요","Also shared to Everyone's posts")),1200);
    return true;
  }catch(e){
    console.error("[어데GO DB] 저장 실패",e);
    setTimeout(()=>toast(L("'모두의 기록'에는 올리지 못했어요. 이 브라우저에는 남았어요","Couldn't share it. It's still saved in this browser")),1200);
    return false;
  }
}

/* 최신 10건을 '전체 글' 탭 위에 보인다. 글은 textContent로만 넣는다 */
function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
async function list(hash){
  if(!ON||hash!=="") return;
  const app=document.getElementById("app"), nav=app&&app.querySelector("nav.tabs"); if(!nav) return;
  const sec=el("section","dbx"); sec.setAttribute("aria-labelledby","dbx-h"); sec.style.margin="0 0 18px";
  const h=el("h2",null,L("🌏 모두의 기록 · 최신 10개","🌏 Everyone's posts · latest 10")); h.id="dbx-h"; h.style.cssText="font:400 19px var(--display);margin:0 0 8px";
  const note=el("p","note",L("불러오는 중…","Loading…"));
  sec.append(h,note); nav.after(sec);
  try{
    const r=await fetch(API+"?select=id,created_at,title,body,trip_code&order=created_at.desc&limit=10",{headers:headers(),signal:signal()});
    if(!r.ok) throw new Error(r.status+" "+(await r.text()).slice(0,200));
    const rows=await r.json(); if(!sec.isConnected) return;
    if(!rows.length){ note.textContent=L("아직 모두의 기록이 없어요. 첫 글을 올려 보세요!","No shared posts yet."); return; }
    note.remove();
    const ul=el("ul","grid");
    rows.forEach(x=>{ const li=el("li","card t-sea"), cb=el("div","cb");
      cb.append(el("h3",null,x.title), el("p","ex",x.body), el("div","meta",String(x.created_at||"").slice(0,10)+(x.trip_code?L(" · 🗺️ 여행 길 있음"," · 🗺️ Route attached"):"")));
      li.append(cb); ul.append(li); });
    sec.append(ul);
  }catch(e){
    console.error("[어데GO DB] 조회 실패",e);
    if(sec.isConnected) note.textContent=L("모두의 기록을 불러오지 못했어요.","Couldn't load Everyone's posts.");
  }
}

window.ADG_DBX={on:()=>ON,MAX,save,list};
})();
