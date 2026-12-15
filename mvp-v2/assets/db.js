/* 어데GO 여행 기록장 · Supabase 연결 (sunghan/spec/data-security-spec.md · supabase/schema.sql)
   build.py가 board/assets/db.js로 복사하고 기록장에 붙인다. 손으로 고친 board/ 파일은 다음 빌드에 지워진다.
   - 설정은 ../config.js의 window.ADG_DB={url,key}만 쓴다. 공개 키(publishable · anon)만 받는다.
   - 연결은 @supabase/supabase-js(jsDelivr CDN, 2.120.0 고정 · integrity 검사). config.js가 비어 있으면 불러오지 않는다.
   - 저장: 새 글을 올릴 때, 앱 결과 화면의 '이 추천 저장'(tools/team.js)을 누를 때 trip_posts에 1건(title · body 글자만 · trip_code 또는 null)
   - 조회: '전체 글' 목록 위에 최신 20건(N). 저장에 성공하면 열린 목록을 바로 다시 불러온다 */
(function(){
"use strict";
const C=window.ADG_DB||{}, BASE=String(C.url||"").trim().replace(/\/+$/,""), KEY=String(C.key||"").trim();
const N=20, MAX=300, TMAX=60, CODE=/^AGO1:[A-Za-z0-9_-]+$/, CMAX=40000;   // CMAX = supabase/schema.sql trip_code 길이 상한
const isJwt=k=>/^eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+$/.test(k);
function role(k){ try{ let p=k.split(".")[1].replace(/-/g,"+").replace(/_/g,"/"); while(p.length%4) p+="="; return JSON.parse(atob(p)).role||""; }catch(e){ return ""; } }
const secret=/^sb_secret_/.test(KEY)||(isJwt(KEY)&&role(KEY)==="service_role");
if(secret) console.error("[어데GO DB] config.js에 비밀 키가 들어 있어 연결하지 않아요. 공개 키(publishable · anon)로 바꿔 주세요.");
const ON=!!(BASE&&KEY&&!secret&&/^https:\/\//.test(BASE));
if(!ON&&!secret) console.info("[어데GO DB] config.js 설정이 비어 있어 이 브라우저에만 저장해요.");

let LANG="ko"; try{ const s=JSON.parse(localStorage.getItem("routeState")||"null"); if(s&&s.lang&&s.lang!=="ko") LANG="en"; }catch(e){}
const L=(ko,en)=>LANG==="ko"?ko:en;
function toast(m){ const t=document.getElementById("toast"); if(!t) return; t.textContent=m; t.classList.add("on"); clearTimeout(toast.t); toast.t=setTimeout(()=>t.classList.remove("on"),3500); }
/* 네트워크가 멈춰도 10초 뒤 catch로 넘어가 안내 문구를 보인다(오래된 브라우저는 시간 제한 없이 그대로) */
const TIMEOUT=10000, signal=()=>(window.AbortSignal&&AbortSignal.timeout?AbortSignal.timeout(TIMEOUT):undefined);
const limit=q=>{ const s=signal(); return s?q.abortSignal(s):q; };
/* supabase-js는 처음 쓸 때 한 번만 불러온다(10초 안에 못 받으면 실패로 본다) */
const SDK={src:"https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js",
  integrity:"sha384-52qrr4g2otI6DO3GY9aVkrMvpcIQmZsUFXzMF3SqV/x7cWDxfdXmNBaNj1lio1MV"};
let clientP=null;
function client(){
  if(!clientP) clientP=new Promise((ok,no)=>{
    const make=()=>ok(window.supabase.createClient(BASE,KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}));
    if(window.supabase&&window.supabase.createClient) return make();
    const tm=setTimeout(()=>no(new Error("supabase-js 시간 초과")),TIMEOUT);
    const sc=document.createElement("script"); sc.src=SDK.src; sc.integrity=SDK.integrity; sc.crossOrigin="anonymous";
    sc.onload=()=>{ clearTimeout(tm); window.supabase&&window.supabase.createClient?make():no(new Error("supabase-js 없음")); };
    sc.onerror=()=>{ clearTimeout(tm); no(new Error("supabase-js를 불러오지 못함")); };
    document.head.appendChild(sc);
  }).catch(e=>{ clientP=null; throw e; });
  return clientP;
}
const TABLE="trip_posts";

/* 저장 1건. 화면에서 300자를 먼저 막고, DB check · RLS가 한 번 더 막는다 */
async function save(p,opt){
  const quiet=!!(opt&&opt.quiet);   // 앱 결과 화면은 자기 칸에 안내를 띄운다
  if(!ON) return false;
  const title=String(p.title||"").trim(), body=String(p.body||"").trim();
  const code=String(p.trip_code||""), trip_code=code.length<=CMAX&&CODE.test(code)?code:null;   // 너무 길면 일정 없이 글만 올린다
  if(!title||title.length>TMAX) return false;
  if(!body){ if(!quiet) setTimeout(()=>toast(L("본문 글자가 없어 '모두의 기록'에는 올리지 않았어요","No text, so it wasn't shared to Everyone's posts")),1200); return false; }
  if(body.length>MAX) return false;
  try{
    const {error}=await limit((await client()).from(TABLE).insert({title,body,trip_code}));
    if(error) throw error;
    if(!quiet) setTimeout(()=>toast(L("'모두의 기록'에도 올렸어요","Also shared to Everyone's posts")),1200);
    if(document.querySelector("section.dbx")) list("");   // 목록이 열려 있으면 바로 갱신
    return true;
  }catch(e){
    console.error("[어데GO DB] 저장 실패"); console.error(e);
    if(!quiet) setTimeout(()=>toast(L("'모두의 기록'에는 올리지 못했어요. 이 브라우저에는 남았어요","Couldn't share it. It's still saved in this browser")),1200);
    return false;
  }
}

/* 최신 N건을 '전체 글' 탭 위에 보인다. 글은 textContent로만 넣는다 */
function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
async function list(hash){
  if(!ON||hash!=="") return;
  const app=document.getElementById("app"), nav=app&&app.querySelector("nav.tabs"); if(!nav) return;
  document.querySelectorAll("section.dbx").forEach(x=>x.remove());   // 다시 불러올 때 겹치지 않게
  const sec=el("section","dbx"); sec.setAttribute("aria-labelledby","dbx-h"); sec.style.margin="0 0 18px";
  const h=el("h2",null,L(`🌏 모두의 기록 · 최신 ${N}개`,`🌏 Everyone's posts · latest ${N}`)); h.id="dbx-h"; h.style.cssText="font:400 19px var(--display);margin:0 0 8px";
  const note=el("p","note",L("불러오는 중…","Loading…"));
  sec.append(h,note); nav.after(sec);
  try{
    const {data,error}=await limit((await client()).from(TABLE).select("id,created_at,title,body,trip_code").order("created_at",{ascending:false}).limit(N));
    if(error) throw error;
    const rows=data||[]; if(!sec.isConnected) return;
    if(!rows.length){ note.textContent=L("아직 모두의 기록이 없어요. 첫 글을 올려 보세요!","No shared posts yet."); return; }
    note.remove();
    const ul=el("ul","grid");
    rows.forEach(x=>{ const li=el("li","card t-sea"), cb=el("div","cb");
      cb.append(el("h3",null,x.title), el("p","ex",x.body), el("div","meta",String(x.created_at||"").slice(0,10)+(x.trip_code?L(" · 🗺️ 여행 길 있음"," · 🗺️ Route attached"):"")));
      li.append(cb); ul.append(li); });
    sec.append(ul);
  }catch(e){
    console.error("[어데GO DB] 조회 실패"); console.error(e);
    if(sec.isConnected) note.textContent=L("모두의 기록을 불러오지 못했어요.","Couldn't load Everyone's posts.");
  }
}

window.ADG_DBX={on:()=>ON,MAX,save,list};
})();
