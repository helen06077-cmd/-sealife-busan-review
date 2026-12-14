/* ===== v37 내 여행 기록 =====
   - 이 브라우저에 최근 20개(localStorage busanTripLog). '지금 일정 남기기'를 누르거나, 따라가기에서 '도착했어요'를 처음 누를 때 저절로 남는다.
     v36까지는 마지막 일정 하나만 저장되어 있어서(routeState), 처음 열면 그 일정 하나를 기록으로 옮겨 둔다.
   - 기록 코드 = "AGO1:" + base64url(UTF-8 JSON). 담는 것: 조건(구·날짜 수·동행·달·테마 등), 일차별 장소 이름·시각·종류, 다녀온 곳 수.
     사진·위치 기록·연락처·이름은 담지 않는다. 여행 기록장(커뮤니티 페이지)에 이 코드를 붙여 넣어 올리고, 남의 코드를 여기서 불러온다 */
(function(){
  /* v51 여행 기록장(커뮤니티): v50까지는 claude.ai 페이지(지금은 없음, 404)로 나가는 링크였다. 이제 이 창 안의 '여행 기록장' 탭에서 바로 보고 올린다.
     글은 Firebase Firestore(tripPosts 모음)에 모인다. 아래 두 칸을 채우기 전에는 '미리보기'로 이 브라우저에만 저장된다(localStorage busanTripBoardDemo).
     올리는 것: 별명(선택, 20자) · 한 줄 소감(80자) · 기록 코드(AGO1:…) · 구 목록 · 올린 시각. 사진·위치·연락처는 올리지 않는다. 보안 규칙은 jiwon/board/README.md */
  const BOARD={projectId:"",apiKey:""};
  /* v97 내 PC 서버(server/tripboard_server.py): 이 파일을 그 서버 주소(http://…)로 열면 글이 서버의 /api/posts에 모인다.
     파일(file://)로 열면 지금처럼 미리보기. 인증키는 쓰지 않는다 */
  /* ===== v100 Supabase 연결 (2026-12-10, 어데GO 미니홈피 · adego-community) =====
     - 아래 두 값(Project URL, Publishable key)이 있으면 기록장 글·사진·댓글이 Supabase에 모인다. Publishable key는 앱에 넣는 공개용 키다.
       테이블·보안 규칙은 adego-minihome-setup.sql(trip_posts, trip_comments, 비공개 버킷 trip-photos).
     - 로그인: 이메일 가입 없음. 글·댓글을 쓸 때 기존 세션을 확인하고, 없을 때만 익명 로그인(POST /auth/v1/signup)한다.
       세션은 이 브라우저(localStorage adegoSbSession)에 남아서, 같은 브라우저에서는 내 글·댓글을 알아보고 지울 수 있다.
     - 사진: v98과 같이 JPEG 1장(2MiB 이하, EXIF·GPS 제거). <내 UID>/<글 id>.jpg로 올리고, 볼 때는 10분짜리 서명 주소로 받아 화면에 넣는다.
     - 두 칸을 비우면 예전처럼 미리보기(이 브라우저에만 저장) · 내 PC 서버 · Firestore 순서로 동작한다. */
  const SUPA={url:"https://onjniqejqyhefdrxzpik.supabase.co",key:"sb_publishable_pblIsnIwD0K-LDrauvaE9w_n2y76_nr"};
  const SB=!!(SUPA.url&&SUPA.key);
  const SRV=!SB&&/^https?:$/.test(location.protocol)&&!(BOARD.projectId&&BOARD.apiKey);
  const KEY="busanTripLog", MAX=20, BKEY="busanTripBoardDemo", LIVE=SB||SRV||!!(BOARD.projectId&&BOARD.apiKey);
  const UUID_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
  const SB_PHOTO_RE=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.jpg$/;
  const newId100=()=>{ try{ if(crypto.randomUUID) return crypto.randomUUID(); }catch(e){}
    const b=crypto.getRandomValues(new Uint8Array(16)); b[6]=(b[6]&15)|64; b[8]=(b[8]&63)|128;
    const h=[...b].map(x=>x.toString(16).padStart(2,"0")).join(""); return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`; };
  const SBK="adegoSbSession";
  let sbS=null, sbP=null, sbNew=null;
  const sbRead=()=>{ if(sbS) return sbS; try{ const s=JSON.parse(localStorage.getItem(SBK)||"null"); if(s&&s.access_token&&s.refresh_token&&s.user&&UUID_RE.test(s.user.id)) sbS=s; }catch(e){} return sbS; };
  const sbKeep=j=>{ if(!j||!j.access_token||!j.refresh_token||!j.user||!UUID_RE.test(String(j.user.id))) throw new Error("auth");
    sbS={access_token:j.access_token,refresh_token:j.refresh_token,expires_at:Number(j.expires_at)||Math.floor(Date.now()/1000)+(Number(j.expires_in)||3600),user:{id:String(j.user.id)}};
    try{ localStorage.setItem(SBK,JSON.stringify(sbS)); }catch(e){} return sbS; };
  const sbDrop=()=>{ sbS=null; try{ localStorage.removeItem(SBK); }catch(e){} };
  const sbUid=()=>{ const s=sbRead(); return s?s.user.id:""; };
  async function sbAuthCall(path,body){
    const r=await fetch(SUPA.url+"/auth/v1/"+path,{method:"POST",headers:{apikey:SUPA.key,"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!r.ok){ const er=new Error("auth "+r.status); er.status=r.status; throw er; } return sbKeep(await r.json()); }
  /* 있는 세션을 쓰고, 만료가 1분 안쪽이면 새로 고친다. 새로 고침이 거절되면(4xx) 세션을 버린다 */
  function sbFresh(){ return sbP||(sbP=(async()=>{ const s=sbRead(); if(!s) return null; if(s.expires_at-60>Date.now()/1000) return s;
      try{ return await sbAuthCall("token?grant_type=refresh_token",{refresh_token:s.refresh_token}); }
      catch(e){ if(e.status>=400&&e.status<500){ sbDrop(); return null; } throw e; } })().finally(()=>{ sbP=null; })); }
  async function sbSession(create){ const s=await sbFresh(); if(s||!create) return s;
    return sbNew||(sbNew=sbAuthCall("signup",{data:{}}).finally(()=>{ sbNew=null; })); }
  /* REST·Storage 호출. need=true면 세션이 꼭 있어야 한다(없으면 익명 로그인). 세션이 무효(401)면 한 번만 버리고 다시 한다 */
  async function sbApi(path,o={},again){
    const {method="GET",body,headers={},need=false,raw=false,timeout=15000}=o;
    let s=null; try{ s=await sbSession(need); }catch(e){ if(need) throw e; }
    if(need&&!s) throw new Error("auth");
    const h={apikey:SUPA.key,...headers}; if(s) h.Authorization="Bearer "+s.access_token;
    const ctl=new AbortController(), tm=setTimeout(()=>ctl.abort(),timeout);
    try{ const r=await fetch(SUPA.url+path,{method,headers:h,body,signal:ctl.signal,cache:"no-store"});
      if(r.status===401&&s&&!again){ sbDrop(); return sbApi(path,o,true); }
      if(!r.ok){ const er=new Error("HTTP "+r.status); er.status=r.status; throw er; }
      if(raw) return r; const tx=await r.text(); return tx?JSON.parse(tx):null; }
    finally{ clearTimeout(tm); }
  }
  const sbJson=(path,method,obj,need,prefer)=>sbApi(path,{method,need,body:JSON.stringify(obj),headers:{"Content-Type":"application/json",...(prefer?{Prefer:prefer}:{})}});
  /* DB 한 줄 → 앱 글. 장소(place_id = 앱 장소 이름)는 그 글의 일정에서 찾아 종류·일차를 붙인다 */
  const sbPost=x=>{ const rec=dec(x.code), q=typeof x.place_id==="string"?x.place_id.trim():""; let place=null;
    if(q){ place={q,en:"",k:"spot",d:0}; if(rec) rec.d.some((d,di)=>d.i.some(it=>{ if(it[2]===q){ place={q,en:it[3]||"",k:it[1],d:di}; return true; } return false; })); place=plOk98(place); }
    const pp=typeof x.photo_path==="string"&&SB_PHOTO_RE.test(x.photo_path)?x.photo_path:"";
    const cn=Array.isArray(x.trip_comments)&&x.trip_comments[0]?Number(x.trip_comments[0].count)||0:0;
    return {id:String(x.id||""),author:String(x.author_id||""),nick:String(x.nick||""),title:String(x.title||""),body:String(x.body||""),code:x.code,at:String(x.at||""),...(place?{place}:{}),...(pp&&place?{photo:"sb:"+pp}:{}),cn}; };
  async function sbPhotoUrl(path){
    const j=await sbJson("/storage/v1/object/sign/trip-photos/"+path,"POST",{expiresIn:600},false), su=j&&(j.signedURL||j.signedUrl);
    if(!su) throw new Error("sign");
    const r=await fetch(SUPA.url+"/storage/v1"+su); if(!r.ok) throw new Error("img "+r.status);
    return URL.createObjectURL(await r.blob()); }
  /* 글 지우기: DB에서 먼저 지우고(사진 경로를 받아 둔다), 지워진 게 확인되면 사진 파일을 지운다. 댓글은 DB가 함께 지운다 */
  async function sbDelPost(p){
    const j=await sbApi(`/rest/v1/trip_posts?id=eq.${p.id}`,{method:"DELETE",need:true,headers:{Prefer:"return=representation"}});
    if(!Array.isArray(j)||!j.length) throw new Error("gone");
    const pp=j[0].photo_path; if(pp&&SB_PHOTO_RE.test(pp)) await sbApi("/storage/v1/object/trip-photos/"+pp,{method:"DELETE",need:true}).catch(()=>{}); }
  const FS=()=>`https://firestore.googleapis.com/v1/projects/${encodeURIComponent(BOARD.projectId)}/databases/(default)/documents`;
  let view="mine", posts=null, bErr="", bFilter="", shareI=-1, bLoading=false;
  let postSel=null;   /* v53 글 보기: {src:"b"|"s", p:글} — 목록에서 제목을 누르면 채워진다 */
  /* v51 스크랩: 기록장 글을 이 브라우저에 모아 둔다(localStorage busanTripScrap, 최대 50개). 글 전체를 복사해 두므로 기록장에서 밀려나도 남는다 */
  const SKEY="busanTripScrap", SMAX=50;
  /* 미리보기 예시 글 1개: 앱이 짠 수영구→남구 1박 2일(연인, 5월) 일정. 서버 연결 전, 미리보기 기록장이 처음 열릴 때 한 번 넣는다 */
  const EX_POST={id:"example-1",nick:"어데GO 예시",title:"[예시] 광안리에서 노을 보고 다음 날 오륙도 스카이워크까지 걸었어요",at:"2026-12-02T09:00:00.000Z"};
  /* v53 글 보기: 예시 글의 블로그 후기. 이미 저장된 예시 글에는 본문이 없어서, 보여 줄 때 id로 찾아 붙인다 */
  const EX_BODY={ko:`5월에 짝꿍이랑 1박 2일로 부산에 다녀왔어요. 어데GO에서 '연인 · 1박 2일'로 고르고, 추천해 준 길을 거의 그대로 따라 걸었어요 🙂

## 1일차 · 수영구
11시쯤 F1963에 먼저 들렀어요. 옛 공장 건물을 고쳐 만든 곳이라 천장이 높고, 서점이랑 정원을 천천히 구경하기 좋았어요.
점심은 고옥. 자리에 앉으니 여행 온 기분이 확 나더라고요.
도모헌에서는 정원을 산책하며 사진을 잔뜩 찍었고, 덕미 아틀리에에서 커피 한 잔 하며 다리를 쉬었어요.

저녁은 샤브남바완에서 따뜻하게 먹고, 마지막으로 광안리해수욕장으로! 해 질 무렵 하늘이 분홍색에서 보라색으로 바뀌고, 광안대교 불이 하나씩 켜지는 걸 모래사장에 앉아 한참 봤어요 🌇

## 2일차 · 남구
아침엔 이기대수변공원 해안 산책로를 걸었어요. 바다 바로 옆으로 길이 이어져서 걷는 내내 파도 소리가 들려요. 계단이 꽤 있으니 편한 신발 꼭 신으세요!
점심은 라이옥에서 든든하게 먹고 오륙도스카이워크로 갔어요. 유리 바닥 아래로 바다가 보여서 처음엔 살짝 무서웠는데, 막상 서 보니 정말 시원했어요.
마지막은 연의양과에서 디저트로 마무리 🍰

## 다녀와서
- 광안리 노을은 해 지기 30분 전쯤 도착하는 걸 추천해요.
- 이기대에서 오륙도까지는 걷는 길이 길어서, 오전에 일찍 나서면 여유로워요.

아래 경로 그대로 가져가서 쓰셔도 돼요!`,
  en:`We spent two days in Busan in May. I picked 'couple · 2 days' on Ade-GO and followed the suggested route almost as is 🙂

## Day 1 · Suyeong-gu
We started at F1963, an old factory turned into a culture space — high ceilings, a bookshop and a quiet garden.
Lunch at Go-ok, a garden walk at Domoheon, then coffee at Deokmi Atelier to rest our legs.

Dinner was hot shabu, and then Gwangalli Beach. We sat on the sand while the sky turned pink to purple and the Gwangan Bridge lights came on 🌇

## Day 2 · Nam-gu
Morning walk along the Igidae coastal trail — waves the whole way. There are lots of stairs, so wear comfy shoes!
After lunch we stood on the glass floor of the Oryukdo Skywalk. Scary for a second, then just amazing.
Dessert to finish 🍰

## Tips
- Get to Gwangalli about 30 minutes before sunset.
- Igidae to Oryukdo is a long walk, so start early.

Feel free to borrow the route below!`};
  const EX_REC={"v":1,"at":"2026-12-02","s":{"theme":null,"type":"c","ppl":2,"dur":2,"month":5,"gu":"수영구","pass":0,"move":"rec","plan":"rec","days":["수영구","해운대구"],"swaps":{},"lego":{},"swapSig":"c|2|2|5|0|rec|rec|수영구|수영구,해운대구|true|"},"d":[{"g":"수영구","i":[["11:00","spot","F1963","F1963"],["13:00","meal","고옥","Go-ok"],["14:20","spot","도모헌","Domoheon"],["15:40","cafe","덕미 아틀리에 광안점","Deokmi Atelier (Gwangan)"],["18:00","meal","샤브남바완","Shabu Number One"],["19:30","spot","광안리해수욕장","Gwangalli Beach"]]},{"g":"남구","i":[["10:00","spot","이기대수변공원","Igidae Coastal Park"],["12:30","meal","라이옥 본점","Raiok"],["14:10","spot","오륙도스카이워크","Oryukdo Skywalk"],["16:00","cafe","연의양과 광안점",""]]}],"done":0,"total":10};
  Object.assign(I18N_X,{"My trips":["我的旅行记录","旅の記録"],
   "Trips you planned in this browser are kept here (latest 20). Copy a trip code and post it on the Trip Board so others can see it.":["在这个浏览器里做的行程会保存在这里（最近20个）。复制记录码发布到旅行记录墙，别人也能看到。","このブラウザで作った旅がここに残ります（最新20件）。コードをコピーして旅の記録ボードに投稿すると、みんなが見られます。"],
   "Trip Board":["旅行记录墙","旅の記録ボード"],"See routes other travellers took and borrow one":["看看别人走过的路线，直接拿来用","みんなのルートを見て、そのまま使おう"],"Open board ↗":["打开记录墙 ↗","ボードを開く ↗"],
   "Save current trip":["保存当前行程","今の旅を残す"],"Saved":["已保存","残しました"],"Already saved":["已经保存过了","もう残してあります"],
   "View again":["再看一次","もう一度見る"],"Copy trip code":["复制记录码","コードをコピー"],"Delete":["删除","削除"],"Close":["关闭","閉じる"],
   "Copied. Paste it on the Trip Board":["已复制。请粘贴到旅行记录墙","コピーしました。ボードに貼り付けてください"],"Copy was blocked. Select the code below and copy it":["复制被阻止，请选中下面的记录码复制","コピーできません。下のコードを選んでコピーしてください"],
   "No trips yet. Plan one and tap ‘Save current trip’.":["还没有记录。做好行程后点「保存当前行程」。","まだ記録がありません。旅を作って「今の旅を残す」を押してください。"],
   "Load a trip":["导入记录","記録を読み込む"],"Paste a trip code from the Trip Board":["粘贴记录墙上的记录码","ボードのコードを貼り付け"],"Load":["导入","読み込む"],
   "That isn't a trip code":["这不是记录码","記録コードではありません"],"Loaded. Showing this trip now":["已导入，正在显示这个行程","読み込みました。この旅を表示します"],
   "Showing now":["正在显示","表示中"],"Visited":["已去","訪問"],"From before v37":["v37 之前的行程","v37より前の旅"],
   "The board is private until its owner shares it.":["记录墙在所有者分享之前只有本人能看。","ボードは持ち主が共有するまで本人だけが見られます。"],
   "My trips tab":["我的记录","自分の記録"],"Trip Board tab":["旅行记录墙","記録ボード"],
   "Trips you planned in this browser are kept here (latest 20). Tap ‘Post to board’ to share one with other travellers.":["在这个浏览器里做的行程会保存在这里（最近20个）。点「发布到记录墙」就能分享给其他旅行者。","このブラウザで作った旅がここに残ります（最新20件）。「ボードに投稿」でほかの旅行者と共有できます。"],
   "Routes other travellers posted. Borrow one you like as is.":["其他旅行者发布的釜山路线，喜欢就直接拿来用。","ほかの旅行者が投稿した釜山ルート。気に入ったらそのまま使えます。"],
   "Preview mode: the board server isn't connected yet, so posts only show in this browser.":["预览模式：还没连接服务器，发布的内容只在这个浏览器里显示。","プレビュー中：サーバー未接続のため、投稿はこのブラウザにだけ表示されます。"],
   "Post to board":["发布到记录墙","ボードに投稿"],"Nickname (optional)":["昵称（可不填）","ニックネーム（任意）"],"One line about this trip":["一句话感想","ひとこと感想"],
   "Don't write your real name or contact details. Posts can't be deleted by you.":["请不要写真实姓名或联系方式。发布后无法自行删除。","本名や連絡先は書かないでください。投稿は自分では削除できません。"],
   "Post":["发布","投稿"],"Cancel":["取消","キャンセル"],"Posted to the board":["已发布到记录墙","ボードに投稿しました"],"Couldn't post. Try again later":["发布失败，请稍后再试","投稿できませんでした。あとでもう一度お試しください"],
   "Loading…":["正在加载…","読み込み中…"],"Couldn't load the board. Check your connection":["无法加载记录墙，请检查网络","ボードを読み込めません。接続を確認してください"],"Refresh":["刷新","更新"],
   "All districts":["所有区","すべての区"],"No posts yet. Be the first to share a route.":["还没有帖子，来分享第一条路线吧。","まだ投稿がありません。最初のルートを共有しましょう。"],
   "Use this route":["用这条路线","このルートを使う"],"Anonymous traveller":["匿名旅行者","匿名の旅行者"],"Write a line about the trip":["请写一句感想","ひとこと書いてください"],
   "Paste a trip code someone sent you":["粘贴别人发给你的记录码","もらった記録コードを貼り付け"],"Copied":["已复制","コピーしました"],"District":["区","区"],
   "3 nights":["四天三晚","3泊4日"],"4 nights":["五天四晚","4泊5日"],"Day 2":["第2天","2日目"],
   "From day 2, districts a short subway or bus ride away":["从第2天起，乘地铁或公交去邻近的区","2日目からは地下鉄・バスで近い区へ"],

   "Scraps tab":["收藏","スクラップ"],"Scrap":["收藏","スクラップ"],"Scrapped":["已收藏","スクラップ済み"],"Remove scrap":["取消收藏","スクラップを外す"],"Scrapped routes":["收藏的路线","スクラップしたルート"],
   "Routes you saved from the Trip Board. They stay in this browser even after they drop off the board.":["从记录墙收藏的路线。保存在这个浏览器里，即使从记录墙上消失也会留着。","ボードから集めたルートです。このブラウザに残るので、ボードから消えても残ります。"],
   "No scraps yet. Tap ☆ Scrap on the Trip Board to collect routes.":["还没有收藏。在旅行记录墙点 ☆ 收藏 来收集路线吧。","まだスクラップがありません。記録ボードで ☆ スクラップ を押して集めましょう。"],
   "Saving is blocked in this browser":["这个浏览器禁止保存","このブラウザでは保存できません"]});
  const esc2=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const load=()=>{ try{ const a=JSON.parse(localStorage.getItem(KEY)||"[]"); return Array.isArray(a)?a.filter(x=>x&&x.rec&&Array.isArray(x.rec.d)):[]; }catch(e){ return []; } };
  const save=a=>{ try{ localStorage.setItem(KEY,JSON.stringify(a.slice(0,MAX))); }catch(e){} };
  const enc=o=>{ const u=new TextEncoder().encode(JSON.stringify(o)); let b=""; u.forEach(x=>b+=String.fromCharCode(x)); return "AGO1:"+btoa(b).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); };
  const dec=raw=>{ const m=String(raw).match(/AGO1[:.]([A-Za-z0-9_-]{8,})/); if(!m) return null; try{ let s=m[1].replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="="; const b=atob(s); const r=JSON.parse(new TextDecoder().decode(Uint8Array.from(b,c=>c.charCodeAt(0)))); return r&&r.v===1&&Array.isArray(r.d)?r:null; }catch(e){ return null; } };
  const enOf=q=>{ const m=META[q]; return (m&&Array.isArray(m.en)&&m.en[0])||FOOD_EN[q]||""; };
  const KEEP=["theme","type","ppl","dur","start","end","month","gu","pass","move","plan","days","seasonRule","swaps","lego","swapSig"];
  function recNow(){
    const s={}; KEEP.forEach(k=>{ if(state[k]!==undefined) s[k]=state[k]; });
    const d=(CUR_TRIP||[]).map(day=>({g:day.gu,i:day.items.filter(it=>it.q).slice(0,16).map(it=>[String(it.t||""),String(it.kind||""),String(it.q),enOf(it.q)])}));
    const total=d.reduce((a,x)=>a+x.i.length,0); let done=0;
    try{ const p=JSON.parse(localStorage.getItem("busanRouteProgress")||"null"); if(p&&typeof p.sig==="string"&&p.sig.split("|").length===total&&Number.isInteger(p.done)) done=Math.min(p.done,total); }catch(e){}
    const t=new Date(); const at=`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,"0")}-${String(t.getDate()).padStart(2,"0")}`;
    return {v:1,at,s,d,done,total};
  }
  const sigOf=r=>JSON.stringify(r.d.map(x=>[x.g,x.i.map(i=>i[2])]));
  function remember(old){
    const r=recNow(); if(!r.total) return "none"; const a=load(), sg=sigOf(r), i=a.findIndex(x=>sigOf(x.rec)===sg);
    if(i>=0){ const x=a.splice(i,1)[0]; x.rec.done=Math.max(x.rec.done||0,r.done); x.rec.at=r.at; a.unshift(x); save(a); return "dup"; }
    a.unshift({id:Date.now().toString(36),rec:r,old:!!old}); save(a); return "ok";
  }
  /* 불러오기: 조건 칸마다 값이 맞는지 보고 넣는다 */
  function apply(r){
    const s=r.s||{}, ok={};
    if(GUS.includes(s.gu)) ok.gu=s.gu;
    if(Array.isArray(s.days)&&s.days.every(g=>GUS.includes(g))) ok.days=padDays(s.days,s.dur);
    if(TYPES.some(x=>x[0]===s.type)) ok.type=s.type;
    if(Number.isInteger(s.dur)&&s.dur>=1) ok.dur=s.dur;
    if(Number.isInteger(s.ppl)&&s.ppl>=1&&s.ppl<=10) ok.ppl=s.ppl;
    if(Number.isInteger(s.month)&&s.month>=1&&s.month<=12) ok.month=s.month;
    ok.start=null; ok.end=null; if(/^\d{4}-\d{2}-\d{2}$/.test(s.start||"")&&/^\d{4}-\d{2}-\d{2}$/.test(s.end||"")&&typeof calOk==="function"&&calOk(s.start,s.end)){ ok.start=s.start; ok.end=s.end; }
    if(s.theme===null||(typeof s.theme==="string"&&typeof themeOf==="function"&&themeOf(s.theme))) ok.theme=s.theme;
    if(MOVES.some(x=>x[0]===s.move)) ok.move=s.move;
    if(PLANS.some(x=>x[0]===s.plan)) ok.plan=s.plan;
    if(Number.isInteger(s.pass)&&s.pass>=0&&s.pass<=3) ok.pass=s.pass;
    if(typeof s.seasonRule==="boolean") ok.seasonRule=s.seasonRule;
    ["swaps","lego"].forEach(k=>{ if(s[k]&&typeof s[k]==="object"&&!Array.isArray(s[k])) ok[k]=s[k]; });
    if(typeof s.swapSig==="string") ok.swapSig=s.swapSig;
    if(!ok.gu&&ok.days) ok.gu=ok.days[0]; if(!ok.gu) return false;
    Object.assign(state,ok); dayTab=0; render();
    try{ goStep(WZ_N,false); }catch(e){}
    return true;
  }
  const dlg=$("triplog-dlg"); let msg="";
  /* ---- 여행 기록장: 글 읽기·올리기 ---- */
  const demoGet=()=>{ try{ let a=JSON.parse(localStorage.getItem(BKEY)||"[]"); if(!Array.isArray(a)) a=[];
    if(!a.some(x=>x&&x.id===EX_POST.id)){ a.push({...EX_POST,code:enc(EX_REC)}); localStorage.setItem(BKEY,JSON.stringify(a)); } return a; }catch(e){ return [{...EX_POST,code:enc(EX_REC)}]; } };
  const scrapGet=()=>{ try{ const a=JSON.parse(localStorage.getItem(SKEY)||"[]"); return Array.isArray(a)?a.filter(x=>x&&typeof x.code==="string"&&dec(x.code)):[]; }catch(e){ return []; } };
  const scrapPut=a=>{ try{ localStorage.setItem(SKEY,JSON.stringify(a.slice(0,SMAX))); return true; }catch(e){ return false; } };
  const scrapKey=p=>p.id||p.code;
  /* v53 프로필: 왼쪽 칸(캐릭터·별명·오늘 기분·소개)을 이 브라우저에 저장(localStorage busanTripProfile). 실명·연락처는 받지 않는다 */
  const PKEY="busanTripProfile";
  const AVS=["komi-wave","komi-cheer","komi-front","komi-walk","morae-wave","morae-cheer","morae-map","pado-hum","pado-phone","pado-map"];
  const MOODS=[["love","설렘 ♡","excited ♡"],["fun","신남 ★","thrilled ★"],["happy","행복 ♪","happy ♪"],["calm","여유 ~","chill ~"],["hungry","배고픔 🍜","hungry 🍜"],["tired","피곤 ㅠ","tired ㅠ"],["sea","바다 생각 🌊","sea mood 🌊"]];
  let profEdit=false;
  const profGet=()=>{ let p={}; try{ p=JSON.parse(localStorage.getItem(PKEY)||"{}")||{}; }catch(e){}
    return {av:AVS.includes(p.av)?p.av:"komi-wave", name:typeof p.name==="string"?p.name.slice(0,12):"", mood:MOODS.some(m=>m[0]===p.mood)?p.mood:"love", intro:typeof p.intro==="string"?p.intro.slice(0,80):""}; };
  const profPut=p=>{ try{ localStorage.setItem(PKEY,JSON.stringify(p)); return true; }catch(e){ return false; } };
  const isScrapped=p=>scrapGet().some(x=>scrapKey(x)===scrapKey(p));
  async function fetchPosts(){
    if(!LIVE) return demoGet();
    if(SB){ const j=await sbApi("/rest/v1/trip_posts?select=id,author_id,nick,title,body,code,place_id,photo_path,at,trip_comments(count)&order=at.desc&limit=60");
      return (Array.isArray(j)?j:[]).filter(x=>x&&typeof x.code==="string"&&x.code).map(sbPost); }
    const ctl=new AbortController(), t=setTimeout(()=>ctl.abort(),10000);
    try{
      if(SRV){ const r=await fetch("api/posts",{signal:ctl.signal,cache:"no-store"}); if(!r.ok) throw new Error("HTTP "+r.status);
        const j=await r.json(); return (Array.isArray(j&&j.posts)?j.posts:[]).filter(x=>x&&typeof x.code==="string").map(x=>({id:String(x.id||""),nick:String(x.nick||""),title:String(x.title||""),body:String(x.body||""),code:x.code,at:String(x.at||"")})); }
      const r=await fetch(`${FS()}:runQuery?key=${encodeURIComponent(BOARD.apiKey)}`,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,
        body:JSON.stringify({structuredQuery:{from:[{collectionId:"tripPosts"}],orderBy:[{field:{fieldPath:"at"},direction:"DESCENDING"}],limit:60}})});
      if(!r.ok) throw new Error("HTTP "+r.status);
      const j=await r.json();
      return (Array.isArray(j)?j:[]).filter(x=>x&&x.document).map(x=>{ const f=x.document.fields||{}, s=k=>(f[k]&&typeof f[k].stringValue==="string")?f[k].stringValue:"";
        return {id:String(x.document.name||"").split("/").pop(),nick:s("nick"),title:s("title"),body:s("body"),code:s("code"),at:(f.at&&f.at.timestampValue)||""}; });
    } finally{ clearTimeout(t); }
  }
  async function sendPost(p){
    if(SB){ const s=await sbSession(true), id=newId100(); let path="";
      if(p.photoBlob&&p.place){ path=`${s.user.id}/${id}.jpg`;
        await sbApi("/storage/v1/object/trip-photos/"+path,{method:"POST",need:true,body:p.photoBlob,headers:{"Content-Type":"image/jpeg","x-upsert":"false"},timeout:60000}); }
      const row={id,nick:p.nick,title:p.title,body:p.body||"",code:p.code,...(p.place?{place_id:p.place.q}:{}),...(path?{photo_path:path}:{})};
      try{ await sbJson("/rest/v1/trip_posts","POST",row,true,"return=minimal"); }
      catch(e){ /* 결과가 불분명하면 같은 id로 저장됐는지 확인한다. 없으면 올린 사진을 지운다 */
        let ok=false; try{ const j=await sbApi(`/rest/v1/trip_posts?select=id&id=eq.${id}`); ok=Array.isArray(j)&&j.length>0; }catch(e2){}
        if(!ok){ if(path) sbApi("/storage/v1/object/trip-photos/"+path,{method:"DELETE",need:true}).catch(()=>{}); throw e; } }
      return id; }
    if(!LIVE){ const a=demoGet(), id=p.id||Date.now().toString(36); a.unshift({...p,id}); try{ localStorage.setItem(BKEY,JSON.stringify(a.slice(0,60))); }catch(e){ throw e; } return id; }
    if(SRV){ const r=await fetch("api/posts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({nick:p.nick,title:p.title,body:p.body||"",code:p.code,route:p.route})});
      if(!r.ok) throw new Error("HTTP "+r.status); try{ const j=await r.json(); return String((j&&j.id)||""); }catch(e){ return ""; } }
    const fields={nick:{stringValue:p.nick},title:{stringValue:p.title},body:{stringValue:p.body||""},code:{stringValue:p.code},route:{stringValue:p.route},at:{timestampValue:p.at}};
    const r=await fetch(`${FS()}/tripPosts?key=${encodeURIComponent(BOARD.apiKey)}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({fields})});
    if(!r.ok) throw new Error("HTTP "+r.status);
    try{ const j=await r.json(); return String((j&&j.name)||"").split("/").pop(); }catch(e){ return ""; }   /* v95: 올린 글 id (내가 올린 글 표시용) */
  }
  async function loadBoard(){
    if(bLoading) return; bLoading=true; bErr="";
    try{ posts=(await fetchPosts()).map(p=>({...p,rec:dec(p.code)})).filter(p=>p.rec); }
    catch(e){ posts=[]; bErr=L("기록장을 불러오지 못했어요. 인터넷 연결을 확인해 주세요","Couldn't load the board. Check your connection"); }
    bLoading=false; if(dlg.open&&(view==="board"||shareI<0)&&!profEdit) paint();   /* v53: 어느 탭이든 새 소식(다른 사람 글)이 바로 채워지게. 올리기 양식을 쓰는 중엔 그대로 둔다 */
  }
  const tripMeta=r=>{ const s=r.s||{}, ty=TYPES.find(t=>t[0]===s.type);
    return [L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`), ty?L(ty[1],ty[2]):"", Number.isInteger(s.month)?L(`${s.month}월`,["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][s.month-1]):""].filter(Boolean); };
  function boardHtml(){
    const opts=`<option value="">${esc2(L("모든 구","All districts"))}</option>`+GUS.map(g=>`<option value="${esc2(g)}"${g===bFilter?" selected":""}>${esc2(GN(g))}</option>`).join("");
    const head=`<div class="tl51-bar"><label class="tl51-sr" for="tl51-f">${esc2(L("구 고르기","District"))}</label><select id="tl51-f" class="tl51-sel">${opts}</select><button type="button" class="tl37-b" data-tl="refresh">↻ ${esc2(L("새로 보기","Refresh"))}</button></div>`;
    if(posts===null){ if(!bLoading) loadBoard(); return head+`<p class="tl37-empty">${esc2(L("불러오는 중…","Loading…"))}</p>`; }
    if(bErr) return head+`<p class="tl37-empty">${esc2(bErr)}</p>`;
    const list=posts.map((p,i)=>({p,i})).filter(({p})=>!bFilter||p.rec.d.some(d=>d.g===bFilter));
    if(!list.length) return head+`<p class="tl37-empty">${esc2(L("아직 올라온 길이 없어요. 첫 번째로 나눠 주세요.","No posts yet. Be the first to share a route."))}</p>`;
    const sc=new Set(scrapGet().map(scrapKey));
    return head+`<ol class="tl37-list">${list.map(({p,i})=>postHtml(p,i,"b",sc.has(scrapKey(p)))).join("")}</ol>`;
  }
  /* 글 한 개: src "b"=기록장, "s"=스크랩함 */
  function postHtml(p,i,src,on){ const r=p.rec, route=r.d.map(d=>GN(d.g)).join(" → ");
    const stops=r.d.reduce((n,d)=>n+d.i.length,0);
    const places=r.d.map(d=>d.i.filter(x=>x[1]==="spot").map(x=>state.lang==="ko"?x[2]:(x[3]||x[2])).slice(0,3).join(", ")).filter(Boolean).join(" / ");
    const meta=[...tripMeta(r), L(`${stops}곳`,`${stops} stops`), p.nick||L("이름 없는 여행자","Anonymous traveller"), String(p.at).slice(0,10), SB&&p.cn?`💬 ${p.cn}`:""].filter(Boolean).join(" · ");
    const star=src==="b"?`<button type="button" class="tl51-star${on?" on":""}" aria-pressed="${on}" data-tl="scrap" data-p="${i}">${on?"★":"☆"} ${esc2(on?L("스크랩함","Scrapped"):L("스크랩","Scrap"))}</button>`
      :`<button type="button" class="q" data-tl="sdel" data-p="${i}">${esc2(L("스크랩 빼기","Remove scrap"))}</button>`;
    const ttl=p.title?`“${esc2(p.title)}”`:esc2(L("글 보기","Read post"));
    return `<li class="tl37-it"><button type="button" class="tl51-q tl53-open" data-tl="open" data-src="${src}" data-p="${i}" data-k="${esc2(scrapKey(p))}">${ttl}</button><span class="tl37-rt">${esc2(route)}</span>${places?`<span class="tl51-pl">📍 ${esc2(places)}</span>`:""}${phThumb98(p,i,src)}<span class="tl37-meta">${esc2(meta)}</span><div class="tl37-acts"><button type="button" class="tl51-go" data-tl="${src}view" data-p="${i}">${esc2(L("이 길로 가져오기","Use this route"))}</button>${star}</div><p class="tl37-msg" data-${src}m="${i}"></p></li>`; }
  /* v53 미니룸 배경 그림: 노을 하늘 · 광안대교 · 등대 · 돛단배 · 갈매기 · 파도 · 모래사장(파라솔·불가사리·조개) */
  /* v97 (2026-12-09) 미니룸 랜덤: 0 = 원래 그림(바다 SVG + 캐릭터 3마리), 1~6 = jiwon/miniroom/ 사진(캐릭터가 그려진 완성 장면).
     미니홈피 창을 열 때마다 하나를 뽑는다. 바로 전에 나온 것은 다시 안 나오게 이 브라우저에 기억(localStorage busanRoomLast).
     사진은 1400px WebP로 줄여 <style id="v97-miniroom-css">에 넣었다(파일 하나로 열리고 인스타용 캡처에도 찍히게 background-image로). */
  const ROOM_N=6; let roomPick=0;
  const roomRoll=()=>{ let last=-1; try{ const v=localStorage.getItem("busanRoomLast"); if(v!==null) last=+v; }catch(e){}
    let n=Math.floor(Math.random()*(ROOM_N+1)); if(n===last) n=(n+1+Math.floor(Math.random()*ROOM_N))%(ROOM_N+1);
    roomPick=n; try{ localStorage.setItem("busanRoomLast",String(n)); }catch(e){} };
  const ROOM_SVG=`<svg class="cy53-bg" viewBox="0 0 600 150" preserveAspectRatio="xMidYMax slice" focusable="false">
<defs><linearGradient id="cy53gS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc9b5"/><stop offset=".5" stop-color="#ffe9d6"/><stop offset="1" stop-color="#d6f1fb"/></linearGradient>
<linearGradient id="cy53gW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7dccee"/><stop offset="1" stop-color="#4aa6db"/></linearGradient>
<linearGradient id="cy53gB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcefc8"/><stop offset="1" stop-color="#f2d79a"/></linearGradient></defs>
<rect width="600" height="84" fill="url(#cy53gS)"/>
<circle cx="476" cy="36" r="27" fill="#ffd27a" opacity=".35"/><circle cx="476" cy="36" r="17" fill="#ffae4a"/>
<g class="cy53-cl" fill="#fff" opacity=".92"><ellipse cx="86" cy="24" rx="22" ry="8"/><ellipse cx="100" cy="18" rx="13" ry="9"/><ellipse cx="268" cy="16" rx="18" ry="6"/><ellipse cx="280" cy="11" rx="10" ry="7"/><ellipse cx="380" cy="38" rx="16" ry="5"/></g>
<g fill="none" stroke="#6d5b4b" stroke-width="1.6" stroke-linecap="round"><path d="M148 34q5-5 10 0q5-5 10 0"/><path d="M178 26q4-4 8 0q4-4 8 0"/><path d="M322 30q4-4 8 0q4-4 8 0"/></g>
<g class="cy53-bridge" stroke="#9a8fc6" fill="none"><path d="M40 78Q120 58 190 52Q300 76 410 52Q480 58 560 78" stroke-width="1.6"/><path d="M40 78H560" stroke-width="2.4"/>
<g stroke-width=".8" opacity=".8"><path d="M80 71V78M110 64V78M140 58V78M165 55V78M215 56V78M245 62V78M275 68V78M325 68V78M355 62V78M385 56V78M435 55V78M460 58V78M490 64V78M520 71V78"/></g>
<rect x="187" y="44" width="6" height="34" fill="#9a8fc6" stroke="none"/><rect x="407" y="44" width="6" height="34" fill="#9a8fc6" stroke="none"/></g>
<g fill="#ffe680"><circle cx="110" cy="78" r="1.3"/><circle cx="190" cy="44" r="1.4"/><circle cx="300" cy="78" r="1.3"/><circle cx="410" cy="44" r="1.4"/><circle cx="490" cy="78" r="1.3"/></g>
<g><path d="M14 84q10-9 26 0z" fill="#8a7b6e"/><rect x="21" y="58" width="9" height="22" fill="#fff" stroke="#c94a4a" stroke-width=".8"/><rect x="21" y="62" width="9" height="5" fill="#e65a5a"/><rect x="21" y="72" width="9" height="5" fill="#e65a5a"/><path d="M19 58h13l-2-6h-9z" fill="#c94a4a"/><circle cx="25.5" cy="51" r="2" fill="#ffd34d"/></g>
<rect y="80" width="600" height="24" fill="url(#cy53gW)"/>
<g class="cy53-wv" fill="none" stroke="#fff" stroke-width="1.4" opacity=".75"><path d="M0 89q8-4 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0"/><path d="M8 97q8-4 16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0t16 0"/></g>
<g class="cy53-boat"><path d="M92 84h26l-4 5h-18z" fill="#c9733d"/><path d="M104 83V62l11 21z" fill="#fff"/><path d="M103 83V66l-9 17z" fill="#ffd1d1"/></g>
<path d="M0 104Q150 97 300 104T600 101V150H0Z" fill="url(#cy53gB)"/><path d="M0 104Q150 97 300 104T600 101" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>
<g><path d="M548 132V92" stroke="#8a6a4a" stroke-width="2"/><path d="M518 96Q548 70 578 96Z" fill="#ff8f8f"/><path d="M533 96Q540 78 548 76Q556 78 563 96Z" fill="#fff"/><path d="M526 132h44l-6 6h-44z" fill="#6fc0e8" opacity=".85"/><path d="M532 132h8l-6 6h-8zM548 132h8l-6 6h-8z" fill="#fff" opacity=".9"/></g>
<g fill="#ff9a5c"><path d="M60 128l3 6 6 1-5 4 1 6-5-3-5 3 1-6-5-4 6-1z"/></g><g fill="#ffb27a"><path d="M352 136l2 4 4 .6-3 2.8.7 4-3.7-2-3.7 2 .7-4-3-2.8 4-.6z"/></g>
<g fill="#ffe1e8" stroke="#e9a0b4" stroke-width=".8"><path d="M120 140a7 7 0 0 1 14 0z"/><path d="M127 133v7M123 135l3 5M131 135l-3 5" fill="none"/></g>
<g fill="#fff6e0" stroke="#d9b98a" stroke-width=".8"><ellipse cx="420" cy="142" rx="5" ry="3"/><ellipse cx="236" cy="138" rx="3.5" ry="2.2"/></g>
</svg>`;
  /* v53 글 보기 ---------------------------------------------------------- */
  const bodyOf=p=>(p&&typeof p.body==="string"&&p.body.trim())?p.body:(p&&p.id===EX_POST.id?(state.lang==="ko"?EX_BODY.ko:EX_BODY.en):"");
  /* 본문은 글자 그대로(이스케이프) 넣고, 빈 줄=문단, '## '=소제목, '- '=목록만 알아본다 */
  function bodyHtml(t){
    return String(t).replace(/\r/g,"").split(/\n{2,}/).map(b=>b.trim()).filter(Boolean).map(b=>{
      const ls=b.split("\n");
      if(ls.length===1&&/^##\s+/.test(b)) return `<h5>${esc2(b.replace(/^##\s+/,""))}</h5>`;
      if(/^##\s+/.test(ls[0])){ const h=`<h5>${esc2(ls[0].replace(/^##\s+/,""))}</h5>`; return h+bodyHtml(ls.slice(1).join("\n")); }
      if(ls.every(l=>/^-\s+/.test(l))) return `<ul>${ls.map(l=>`<li>${esc2(l.replace(/^-\s+/,""))}</li>`).join("")}</ul>`;
      return `<p>${ls.map(esc2).join("<br>")}</p>`;
    }).join("");
  }
  const KIND_IC={spot:"📍",meal:"🍽️",cafe:"☕",hot:"🔥",stay:"🛏️",night:"🌙",shop:"🛍️"};
  function routeHtml(r){
    return r.d.map((d,di)=>`<div class="tl53-day"><p class="tl53-dh"><b>${esc2(L(`${di+1}일차`,`Day ${di+1}`))}</b> ${esc2(GN(d.g))}</p><ol class="tl53-line">${
      d.i.map(x=>`<li><span class="tl53-t">${esc2(x[0]||"")}</span><span class="tl53-ic" aria-hidden="true">${KIND_IC[x[1]]||"📍"}</span><span class="tl53-nm">${esc2(state.lang==="ko"?x[2]:(x[3]||x[2]))}</span></li>`).join("")
    }</ol></div>`).join("");
  }
  function postView(){
    const {src,p}=postSel, r=p.rec, on=isScrapped(p), body=bodyOf(p);
    const meta=[p.nick||L("이름 없는 여행자","Anonymous traveller"), String(p.at||"").slice(0,10).replace(/-/g,"."), ...tripMeta(r)].filter(Boolean).join(" · ");
    return `<article class="tl53-post" aria-labelledby="tl53-pt">
      <div class="tl53-ptop"><button type="button" class="tl37-b tl53-back" data-tl="pback">← ${esc2(src==="s"?L("스크랩 목록","Scrap list"):src==="u"?L("미니홈피로","To the minihompy"):L("기록장 목록","Board list"))}</button>
        <button type="button" class="tl51-star tl53-pscrap${on?" on":""}" aria-pressed="${on}" data-tl="pscrap">${on?"★":"☆"} ${esc2(on?L("스크랩함","Scrapped"):L("스크랩","Scrap"))}</button></div>
      <p class="tl37-msg tl53-pmsg" data-pm></p>
      <h4 class="tl53-ptitle" id="tl53-pt">${esc2(p.title||r.d.map(d=>GN(d.g)).join(" → "))}</h4>
      <p class="tl53-pmeta">${esc2(meta)}</p>
      ${phFig98(p)}
      ${body?`<div class="tl53-pbody">${bodyHtml(body)}</div>`:`<p class="tl37-empty">${esc2(L("글쓴이가 후기를 따로 남기지 않았어요. 아래에서 다녀온 길을 볼 수 있어요.","No write-up for this one. The route is below."))}</p>`}
      <section class="tl53-route" aria-label="${esc2(L("이 여행의 길","Route of this trip"))}"><p class="cy53-lab">${esc2(L("이 여행의 길","Route of this trip"))} <small>${esc2(r.d.map(d=>GN(d.g)).join(" → "))}</small></p>${routeHtml(r)}</section>
      <div class="tl37-acts"><button type="button" class="tl51-go" data-tl="pview">${esc2(L("이 길로 가져오기","Use this route"))}</button>${isMine(p)?`<button type="button" class="sh95-pbtn" data-tl="pshare">📤 ${esc2(L("이 글 공유하기","Share this post"))}</button>`:""}${SB&&isMine(p)&&UUID_RE.test(String(p.id))?`<button type="button" class="q cm100-pdel" data-tl="pdel">🗑️ ${esc2(L("이 글 지우기","Delete this post"))}</button>`:""}</div>
      ${cmHtml100(p)}
    </article>`;
  }
  function openPost(src,i){
    let p=null;
    if(src==="b"&&posts&&posts[i]) p=posts[i];
    else if(src==="s"){ const x=scrapGet()[i]; if(x){ const rec=dec(x.code); if(rec) p={...x,rec}; } }
    if(!p) return;
    if(p.id) cmS100.delete(p.id);   /* v100: 글을 열 때마다 댓글을 새로 받는다 */
    postSel={src,p}; paint(); const art=dlg.querySelector(".tl53-post"); if(art) art.scrollIntoView({block:"start"});
    try{ history.pushState({tlPage:1,tlPost:1},"",location.href); }catch(e){}
    const t=$("tl53-pt"); if(t){ t.setAttribute("tabindex","-1"); t.focus({preventScroll:true}); }
  }
  function closePost(){ const k=postSel&&scrapKey(postSel.p), src=postSel&&postSel.src; postSel=null; paint();
    const b=k&&[...dlg.querySelectorAll(`[data-tl="open"][data-src="${src}"]`)].find(x=>x.dataset.k===k); if(b) b.focus(); }
  function toggleScrap(p){ const s=scrapGet(), j=s.findIndex(x=>scrapKey(x)===scrapKey(p));
    if(j>=0) s.splice(j,1); else s.unshift({id:p.id,nick:p.nick,title:p.title,body:typeof p.body==="string"?p.body:"",code:p.code,at:p.at,photo:p.photo,place:p.place,saved:new Date().toISOString().slice(0,10)});
    return scrapPut(s); }
  function scrapHtml(){ const a=scrapGet();
    if(!a.length) return `<p class="tl37-empty">${esc2(L("아직 스크랩한 길이 없어요. 여행 기록장에서 ☆ 스크랩을 눌러 모아 보세요.","No scraps yet. Tap ☆ Scrap on the Trip Board to collect routes."))}</p>`;
    return `<ol class="tl37-list">${a.map((p,i)=>postHtml({...p,rec:dec(p.code)},i,"s",true)).join("")}</ol>`; }
  const shareForm=i=>`<div class="tl51-form"><label>${esc2(L("별명 (안 써도 돼요)","Nickname (optional)"))}<input id="tl51-nick" maxlength="20" autocomplete="off" value="${esc2(profGet().name)}"></label><label>${esc2(L("이 여행 한 줄 소감 (글 제목)","One line about this trip (title)"))}<input id="tl51-title" maxlength="80" autocomplete="off"></label><label>${esc2(L("여행 후기 (블로그처럼 자유롭게 · 안 써도 돼요)","Trip write-up (optional, like a blog)"))}<textarea id="tl51-body" maxlength="3000" rows="6" placeholder="${esc2(L("빈 줄로 문단을 나눠요. ‘## ’로 시작하면 소제목, ‘- ’로 시작하면 목록이 돼요.","Blank line = new paragraph. Start with ‘## ’ for a heading, ‘- ’ for a list."))}"></textarea></label>${phForm98(i)}<p class="tl37-meta">${esc2((SB?L("실명·연락처는 쓰지 마세요. 올린 글은 이 브라우저에서 글 보기 → 🗑️ 이 글 지우기로 지울 수 있어요.","Don't write your real name or contact details. You can delete your post from this browser: open it → 🗑️ Delete this post."):L("실명·연락처는 쓰지 마세요. 올린 글은 직접 지울 수 없어요.","Don't write your real name or contact details. Posts can't be deleted by you.")))}</p><div class="tl37-acts"><button type="button" class="tl51-go" data-tl="post" data-i="${i}">${esc2(L("올리기","Post"))}</button><button type="button" class="q" data-tl="unshare">${esc2(L("취소","Cancel"))}</button></div></div>`;
  function paint(){
    const a=load(), cur=recNow(), cs=sigOf(cur);
    const items=a.map((x,i)=>{ const r=x.rec, now=sigOf(r)===cs;
      const route=r.d.map(d=>GN(d.g)).join(" → "), ty=TYPES.find(t=>t[0]===(r.s||{}).type);
      const meta=[r.at, L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`), ty?L(ty[1],ty[2]):"", r.total?`${L("다녀옴","Visited")} ${r.done||0}/${r.total}`:"", x.old?L("v37 전 일정","From before v37"):"", now?L("지금 보는 중","Showing now"):""].filter(Boolean).join(" · ");
      return `<li class="tl37-it${now?" now":""}"><span class="tl37-rt">${esc2(route)}</span><span class="tl37-meta">${esc2(meta)}</span><div class="tl37-acts"><button type="button" data-tl="view" data-i="${i}">${esc2(L("다시 보기","View again"))}</button><button type="button" data-tl="share" data-i="${i}">🌏 ${esc2(L("기록장에 올리기","Post to board"))}</button><button type="button" class="q" data-tl="del" data-i="${i}">${esc2(L("지우기","Delete"))}</button></div>${shareI===i?shareForm(i):""}<p class="tl37-msg" data-m="${i}"></p></li>`; }).join("");
    /* v53 미니홈피 틀: 왼쪽 프로필 · 스프링 · 오른쪽 본문 · 세로 탭. 기능(data-tl)은 v52 그대로 */
    const sc0=scrapGet(), today=new Date().toISOString().slice(0,10);
    const tdN=a.filter(x=>x.rec&&x.rec.at===today).length, doneN=a.reduce((n,x)=>n+((x.rec&&x.rec.done)||0),0);
    const ch=k=>{ try{ return (typeof CHAR!=="undefined"&&CHAR[k])||""; }catch(e){ return ""; } };
    const img=(k,c,alt)=>{ const u=ch(k); return u?`<img class="${c}" src="${u}" alt="${esc2(alt||"")}">`:""; };
    const tabs=`<nav class="cy53-tabs" role="tablist" aria-label="${esc2(L("기록장 메뉴","Board menu"))}"><button type="button" role="tab" aria-selected="${view==="mine"}" data-tl="tab" data-v="mine">${esc2(L("내 기록","My trips"))}</button><button type="button" role="tab" aria-selected="${view==="board"}" data-tl="tab" data-v="board">${esc2(L("기록장","Board"))}</button><button type="button" role="tab" aria-selected="${view==="scrap"}" data-tl="tab" data-v="scrap">${esc2(L("스크랩","Scraps"))}<span class="tl51-n">${sc0.length}</span></button><button type="button" role="tab" aria-selected="${view==="game"}" data-tl="tab" data-v="game">🎮 ${esc2(L("미니게임","Mini games"))}</button><button type="button" class="cy53-x" data-tl="close">${esc2(L("닫기","Close"))}</button></nav>`;
    const demo=LIVE?"":`<p class="tl51-demo">${esc2(L("지금은 미리보기예요. 기록장 서버를 아직 연결하지 않아서, 올린 글이 이 브라우저에만 보여요.","Preview mode: the board server isn't connected yet, so posts only show in this browser."))}</p>`;
    /* v53: 새 소식 = 다른 여행자가 기록장에 올린 글. 제목을 누르면 그 글이 열린다 */
    const ptl=p=>p.title||p.rec.d.map(d=>GN(d.g)).join(" → ");
    const plink=(p,i)=>`<button type="button" class="cy53-nlink" data-tl="open" data-src="b" data-p="${i}" data-k="${esc2(scrapKey(p))}">${esc2(ptl(p))}</button>`;
    const news=(posts&&posts.length)?posts.slice(0,4).map((p,i)=>`<li>· ${plink(p,i)}</li>`).join("")
      :(posts===null?`<li>· ${esc2(L("불러오는 중…","Loading…"))}</li>`:"")||`<li>· ${esc2(L("아직 새 소식이 없어요","No news yet"))}</li>`;
    const say=(posts&&posts[0]&&posts[0].title)?`${esc2(posts[0].nick||L("여행자","Traveller"))} : ${plink(posts[0],0)}`:esc2(L("부산 길 하나 남기고 가요~ ♪","Leave a Busan route on your way ♪"));
    const surf=`<option value="">${esc2(L("구 파도타기 ~♪","Wave-hop districts ~♪"))}</option>`+GUS.map(g=>`<option value="${esc2(g)}">${esc2(GN(g))}</option>`).join("");
    /* v53 프로필 칸: 보기 / 고치기 */
    const pf=profGet(), moodOf=k=>{ const m=MOODS.find(x=>x[0]===k)||MOODS[0]; return L(m[1],m[2]); };
    const introH=pf.intro?pf.intro.split("\n").slice(0,3).map(esc2).join("<br>"):`${esc2(L("바다 보러 부산 가요~","Off to see the Busan sea~"))}<br>${esc2(L("내가 걸은 길, 여기 다 모아 둘게요 ♪","Every route I walked lives here ♪"))}`;
    const profView=`<div class="cy53-me">${img(pf.av,"cy53-av",L("내 캐릭터","My character"))||"🧳"}</div>
        <p class="cy53-nick">${esc2(pf.name||L("어데GO 여행자","Ade-GO traveller"))}</p>
        <button type="button" class="cy53-edit" data-tl="pfedit">✎ ${esc2(L("프로필 수정","Edit profile"))}</button>
        <p class="cy53-mood">TODAY IS.. <span>${esc2(moodOf(pf.mood))}</span></p>
        <p class="cy53-intro">${introH}</p>
        <p class="cy53-hist">HISTORY</p>
        <p class="cy53-who">${esc2(pf.name||L("어데GO 여행자","Ade-GO traveller"))} <small>(${esc2(today.replace(/-/g,"."))})</small></p>`;
    const profForm=`<form class="cy53-pf" data-pf onsubmit="return false">
        <p class="cy53-lab">${esc2(L("프로필 수정","Edit profile"))}</p>
        <fieldset class="cy53-avs"><legend>${esc2(L("내 캐릭터","My character"))}</legend>${AVS.map(k=>`<label class="cy53-avo"><input type="radio" name="cy53-av" value="${k}"${k===pf.av?" checked":""}>${img(k,"",k.startsWith("komi")?L("버터","Butter"):k.startsWith("morae")?L("해리","Haeri"):L("나루","Naru"))}</label>`).join("")}</fieldset>
        <label>${esc2(L("별명","Nickname"))}<input id="cy53-pn" maxlength="12" autocomplete="off" value="${esc2(pf.name)}" placeholder="${esc2(L("어데GO 여행자","Ade-GO traveller"))}"></label>
        <label>${esc2(L("오늘 기분","Today's mood"))}<select id="cy53-pm">${MOODS.map(m=>`<option value="${m[0]}"${m[0]===pf.mood?" selected":""}>${esc2(L(m[1],m[2]))}</option>`).join("")}</select></label>
        <label>${esc2(L("소개 (3줄까지)","About me (up to 3 lines)"))}<textarea id="cy53-pi" maxlength="80" rows="3" placeholder="${esc2(L("바다 보러 부산 가요~","Off to see the Busan sea~"))}">${esc2(pf.intro)}</textarea></label>
        <p class="cy53-pnote">${esc2(L("이 브라우저에만 저장돼요. 실명·연락처는 쓰지 마세요.","Saved in this browser only. No real names or contacts."))}</p>
        <div class="cy53-pbtn"><button type="button" class="tl37-b pri" data-tl="pfsave">${esc2(L("저장","Save"))}</button><button type="button" class="tl37-b" data-tl="pfcancel">${esc2(L("취소","Cancel"))}</button></div>
        <p class="tl37-msg" data-pfm></p>
      </form>`;
    const frame=(h,lede,body)=>`<div class="cy53">
      <aside class="cy53-page cy53-left${profEdit?" editing":""}">
        <p class="cy53-cnt">TODAY <b>${tdN}</b> <i>|</i> TOTAL <b>${a.length}</b></p>
        ${profEdit?profForm:profView}
        <label class="tl51-sr" for="cy53-surf">${esc2(L("구 파도타기","Wave-hop districts"))}</label><select id="cy53-surf" class="cy53-surf">${surf}</select>
      </aside>
      <div class="cy53-ring" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
      <section class="cy53-page cy53-right">
        <header class="cy53-head"><h3 id="tl37-h">${esc2(L("어데GO 여행 미니홈피","Ade-GO Trip Minihompy"))} <small>· ${esc2(h)}</small></h3><span class="cy53-url">http://adego.busan/~trip</span><button type="button" class="sh95-hbtn" data-tl="hshare">📤 ${esc2(L("공유","Share"))}</button></header>
        <div class="cy53-top2">
          <div class="cy53-news"><p class="cy53-lab">Updated news</p><ul>${news}</ul></div>
          <table class="cy53-menu"><tr><th>${esc2(L("내 기록","My trips"))}</th><td>${a.length}</td><th>${esc2(L("스크랩","Scraps"))}</th><td>${sc0.length}</td></tr><tr><th>${esc2(L("기록장","Board"))}</th><td>${posts?posts.length:"-"}</td><th>${esc2(L("다녀옴","Visited"))}</th><td>${doneN}</td></tr></table>
        </div>
        <div class="cy53-room"><p class="cy53-lab">Mini Room <small>${esc2(L("부산 바다 앞 내 방","my room by the Busan sea"))}</small></p>
          ${roomPick>0?`<div class="cy53-scene cy53-scene2 cy97-photo cy97-rm${roomPick}" aria-hidden="true">`:`<div class="cy53-scene cy53-scene2" aria-hidden="true">${ROOM_SVG}${img("morae-wave","cy53-c1")}${img("komi-cheer","cy53-c2")}${img("pado-hum","cy53-c3")}<span class="cy53-bub">${esc2(L("부산 가자~♡","Let's go Busan~♡"))}</span><span class="cy53-hearts"><i>♡</i><i>♪</i><i>♡</i></span><span class="cy53-sign">${esc2(L("어데GO","Ade-GO"))}<small>BUSAN</small></span>`}</div></div>
        <p class="cy53-lede">${esc2(lede)}</p>
        <div class="cy53-body">${body}</div>
        <footer class="cy53-say"><b>What friends say</b> ${say}</footer>
      </section>
      ${tabs}
    </div>`;
    if(postSel){
      $("tl37-body").innerHTML=frame(postSel.src==="s"?L("스크랩한 글","Scrapped post"):L("여행 기록장","Trip Board"),L("여행자가 블로그처럼 남긴 후기와 다녀온 길이에요.","A traveller's write-up and the route they took."),postView());
      msg=""; return;
    }
    /* v91 숨은그림찾기 · v92 튜브 던지기: '미니게임' 탭 */
    if(view==="game"&&window.ADG_GAMES){
      $("tl37-body").innerHTML=frame(L("미니게임","Mini games"),L("부산 바다에서 잠깐 쉬어 가요. 게임을 골라 보세요!","Take a short break by the Busan sea. Pick a game!"),ADG_GAMES.html());
      ADG_GAMES.mount(dlg); msg=""; return;
    }
    if(view==="board"){
      $("tl37-body").innerHTML=frame(L("여행 기록장","Trip Board"),L("다른 여행자가 올린 부산 길이에요. 마음에 들면 그대로 가져와요.","Routes other travellers posted. Borrow one you like as is."),demo+boardHtml());
      msg=""; return;
    }
    if(view==="scrap"){
      $("tl37-body").innerHTML=frame(L("스크랩한 길","Scrapped routes"),L("기록장에서 모아 둔 길이에요. 이 브라우저에 남아서, 기록장에서 글이 밀려나도 그대로 있어요.","Routes you saved from the Trip Board. They stay in this browser even after they drop off the board."),scrapHtml());
      msg=""; return;
    }
    $("tl37-body").innerHTML=frame(L("내 여행 기록","My trips"),L("이 브라우저에서 짠 여행이 여기 남아요(최근 20개). ‘기록장에 올리기’를 누르면 다른 여행자도 볼 수 있어요.","Trips you planned in this browser are kept here (latest 20). Tap ‘Post to board’ to share one with other travellers."),`
      <div><button type="button" class="tl37-b pri" data-tl="save">＋ ${esc2(L("지금 일정 남기기","Save current trip"))}</button> <span class="tl37-msg" id="tl37-save-m">${esc2(msg)}</span></div>
      ${a.length?`<ol class="tl37-list">${items}</ol>`:`<p class="tl37-empty">${esc2(L("아직 남긴 여행이 없어요. 일정을 짠 뒤 ‘지금 일정 남기기’를 눌러 주세요.","No trips yet. Plan one and tap ‘Save current trip’."))}</p>`}
      <details><summary>${esc2(L("기록 불러오기","Load a trip"))}</summary><div style="display:grid;gap:8px;margin-top:8px"><label for="tl37-code" class="tl37-meta">${esc2(L("다른 사람이 보내 준 기록 코드를 붙여 넣어요","Paste a trip code someone sent you"))}</label><textarea id="tl37-code" spellcheck="false" placeholder="AGO1:…"></textarea><div><button type="button" class="tl37-b pri" data-tl="load">${esc2(L("불러오기","Load"))}</button> <span class="tl37-msg" id="tl37-load-m"></span></div></div></details>`);
    msg="";
  }
  /* ===== v95 공유하기 (2026-12-08) =====
     - 미니홈피 머리줄 '📤 공유' = 미니홈피 링크(주소#minihompy). 내가 올린 글 안 '📤 이 글 공유하기' = 글을 통째로 담은 링크(주소#post=…).
       서버가 없어도 되게 글(별명·제목·후기·기록 코드·올린 날)을 base64url로 링크 뒤(#)에 담는다. 받은 사람이 열면 미니홈피가 열리고 그 글이 보인다.
     - 공유 창: URL 복사 · 휴대폰 공유하기(navigator.share → 카카오톡·인스타그램 등 설치된 앱) · 인스타 스토리용 이미지(1080×1920, URL은 함께 복사).
       카카오톡 전용 버튼은 카카오 JavaScript 키가 있어야 해서 넣지 않았다(사용자 선택: 키 없이).
     - 주소: SHARE_BASE가 비어 있으면 지금 열린 페이지 주소를 쓴다 → 웹사이트를 인터넷에 올리면 그 주소가 저절로 쓰인다.
       내 컴퓨터 파일(file://)로 열었을 때는 다른 사람이 못 연다는 안내를 띄운다.
     - 내가 올린 글: 올릴 때 받은 글 id를 이 브라우저에 기억(localStorage busanMyPosts, 최대 100개). v95 전에 올린 글은 표시가 없어 공유 버튼이 안 나온다. */
  const SHARE_BASE="";   /* 대표 주소를 고정하고 싶으면 여기에 적는다. 예: "https://helen06077-cmd.github.io/-sealife-busan-review/jiwon/busan-routes_초안_v95.html" */
  const MKEY="busanMyPosts";
  const myGet=()=>{ try{ const a=JSON.parse(localStorage.getItem(MKEY)||"[]"); return Array.isArray(a)?a:[]; }catch(e){ return []; } };
  const myAdd=id=>{ if(!id) return; try{ const a=myGet().filter(x=>x!==id); a.unshift(id); localStorage.setItem(MKEY,JSON.stringify(a.slice(0,100))); }catch(e){} };
  const isMine=p=>!!(p&&p.id&&((SB&&p.author&&p.author===sbUid())||myGet().includes(p.id)));
  const isLocal=()=>!SHARE_BASE&&!/^https?:$/.test(location.protocol);
  const baseUrl=()=>(SHARE_BASE||location.href).split("#")[0];
  const b64u=o=>{ const u=new TextEncoder().encode(JSON.stringify(o)); let b=""; u.forEach(x=>b+=String.fromCharCode(x)); return btoa(b).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); };
  const unb64u=s=>{ try{ s=String(s).replace(/-/g,"+").replace(/_/g,"/"); while(s.length%4) s+="="; return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s),c=>c.charCodeAt(0)))); }catch(e){ return null; } };
  const homeUrl=()=>baseUrl()+"#minihompy";
  const postUrl=p=>baseUrl()+"#post="+b64u({i:p.id||"",n:p.nick||"",t:p.title||"",b:typeof p.body==="string"?p.body:"",c:p.code,a:p.at||"",l:plOk98(p.place)});
  let shareCtx=null;   /* {kind:"home"|"post", url, title, text, p} */
  const shPanel=()=>dlg.querySelector(".sh95");
  function shareClose(){ const s=shPanel(); if(s) s.remove(); const f=shareCtx&&shareCtx.from; shareCtx=null; if(f&&f.isConnected) f.focus(); }
  function shareOpen(kind,from){
    shareClose();
    const pf=profGet(), name=pf.name||L("어데GO 여행자","Ade-GO traveller");
    if(kind==="post"){ const p=postSel&&postSel.p; if(!p) return;
      shareCtx={kind,p,url:postUrl(p),title:p.title||p.rec.d.map(d=>GN(d.g)).join(" → "),text:L(`${p.nick||name}의 부산 여행 기록 · 어데GO`,`${p.nick||name}'s Busan trip · Ade-GO`),from}; }
    else shareCtx={kind:"home",url:homeUrl(),title:L(`${name}의 어데GO 여행 미니홈피`,`${name}'s Ade-GO trip minihompy`),text:L("내가 걸은 부산 길, 여기 다 모아 뒀어요 ♪","Every Busan route I walked, all in one place ♪"),from};
    const mobile=()=>matchMedia("(pointer:coarse)").matches;   /* 휴대폰·태블릿(터치)에서만 공유 창을 쓴다. PC는 이미지 저장 */
    const can=!!navigator.share&&mobile();
    const box=document.createElement("div"); box.className="sh95"; box.setAttribute("role","dialog"); box.setAttribute("aria-modal","true"); box.setAttribute("aria-labelledby","sh95-h");
    box.innerHTML=`<div class="sh95-box">
      <button type="button" class="sh95-x" data-tl="shclose" aria-label="${esc2(L("닫기","Close"))}">✕</button>
      <h4 id="sh95-h">📤 ${esc2(L("공유하기","Share"))}</h4>
      <p class="sh95-sub">${esc2(kind==="post"?L("이 글을 친구에게 보내요","Send this post to a friend"):L("내 미니홈피를 친구에게 보내요","Send your minihompy to a friend"))}</p>
      <label class="sh95-lab" for="sh95-url">${esc2(L("링크","Link"))}</label>
      <div class="sh95-row"><input id="sh95-url" readonly value="${esc2(shareCtx.url)}"><button type="button" class="sh95-copy" data-tl="shcopy">🔗 ${esc2(L("URL 복사","Copy URL"))}</button></div>
      <div class="sh95-grid">
        ${can?`<button type="button" class="sh95-opt" data-tl="shnative"><b>📱 ${esc2(L("휴대폰 공유하기","Share from phone"))}</b><small>${esc2(L("카카오톡 · 인스타그램 · 문자 등","KakaoTalk, Instagram, messages…"))}</small></button>`:""}
        ${kind==="post"?`<button type="button" class="sh95-opt" data-tl="shstory"><b>📸 ${esc2(L("인스타 스토리용 이미지","Instagram story image"))}</b><small>${esc2(L("세로 이미지를 만들고, 링크는 복사해 둬요","Makes a story image and copies the link"))}</small></button>`
          :`<div class="sh95-opt sh95-pick" role="group" aria-labelledby="sh95-pick-h"><b id="sh95-pick-h">📸 ${esc2(L("인스타용 이미지","Instagram image"))}</b><small>${esc2(L("미니홈피 화면을 사진으로 저장해요. 모양을 골라 주세요","Saves your minihompy as a picture. Pick a shape"))}</small>
            <div class="sh95-ori"><button type="button" data-tl="shstory" data-o="v"><b>▯ ${esc2(L("세로","Portrait"))}</b><small>${esc2(L("휴대폰 화면 모양 · 스토리용","Phone layout · for Stories"))}</small></button><button type="button" data-tl="shstory" data-o="h"><b>▭ ${esc2(L("가로","Landscape"))}</b><small>${esc2(L("PC 화면 모양 · 피드용","PC layout · for posts"))}</small></button></div></div>`}
      </div>
      <p class="sh95-note">${esc2(can?L("카카오톡은 ‘휴대폰 공유하기’에서 고르거나, URL을 복사해 대화방에 붙여 넣어 주세요.","For KakaoTalk, pick it in ‘Share from phone’ or paste the copied URL into a chat."):L("카카오톡은 URL을 복사해 대화방에 붙여 넣어 주세요. 휴대폰에서 열면 ‘휴대폰 공유하기’ 버튼도 나와요.","For KakaoTalk, paste the copied URL into a chat. On a phone you'll also see ‘Share from phone’."))}</p>
      ${isLocal()?`<p class="sh95-warn">⚠️ ${esc2(L("지금은 내 컴퓨터의 파일로 열려 있어서, 이 링크는 이 컴퓨터에서만 열려요. 웹사이트를 인터넷에 올리면 그 주소로 저절로 바뀌어요.","This page is open as a file on this computer, so the link only works here. Once the site is online, it will use that address automatically."))}</p>`:""}
      <p class="sh95-msg" role="status" aria-live="polite" data-shm></p>
    </div>`;
    dlg.appendChild(box);
    const c=box.querySelector('[data-tl="shcopy"]'); if(c) c.focus();
  }
  const shSay=t=>{ const m=dlg.querySelector("[data-shm]"); if(m) m.textContent=t; };
  async function shCopyUrl(quiet){
    const u=shareCtx&&shareCtx.url; if(!u) return false;
    try{ await navigator.clipboard.writeText(u); if(!quiet) shSay(L("링크를 복사했어요. 카카오톡이나 메시지에 붙여 넣으세요.","Link copied. Paste it into KakaoTalk or a message.")); return true; }
    catch(e){ const i=$("sh95-url"); if(i){ i.focus(); i.select(); try{ if(document.execCommand("copy")){ if(!quiet) shSay(L("링크를 복사했어요.","Link copied.")); return true; } }catch(e2){} }
      if(!quiet) shSay(L("복사가 막혔어요. 위 링크를 길게 눌러 직접 복사해 주세요.","Copy was blocked. Select the link above and copy it.")); return false; }
  }
  /* 인스타 스토리용 세로 이미지 (1080×1920): 노을 하늘·바다 배경 + 미니홈피 카드(캐릭터·별명·글 제목 또는 소개·경로)
     v97 (2026-12-09): 미니홈피 '📤 공유'(홈)는 카드를 새로 그리지 않고, 미니홈피 홈 화면(프로필·미니룸·새 소식·내 기록·탭)을 화면 그대로 캡처해 넣는다.
       캡처는 html2canvas 1.4.1(MIT, 맨 아래 <script type="text/plain" id="h2c-src">)로, 누를 때 처음 한 번만 불러온다.
       다른 탭(기록장·스크랩·게임)을 보고 있어도 잠깐 홈으로 바꿔 찍고 원래 화면으로 되돌린다. 공유 창에서 세로(휴대폰 배치)·가로(PC 배치)를 고른다. 캡처가 실패하면 예전 카드로 만든다.
       글 공유(📤 이 글 공유하기)는 예전 카드 그대로. */
  let h2cP=null;
  const getH2C=()=>h2cP||(h2cP=new Promise(res=>{ if(window.html2canvas) return res(window.html2canvas); const el=document.createElement("script"); el.src="assets/js/html2canvas.js";
    el.onload=()=>res(window.html2canvas||null); el.onerror=()=>{ h2cP=null; res(null); }; document.head.appendChild(el);   /* 페이지의 AMD define을 가려서 window.html2canvas로 올라오게 */
    }));
  async function homeShot(o){
    const h2c=await getH2C(); if(!h2c) return null;
    const keep={view,postSel,profEdit,shareI}, atHome=view==="mine"&&!postSel&&!profEdit&&shareI<0;
    if(!atHome){ view="mine"; postSel=null; profEdit=false; shareI=-1; paint(); }
    try{
      try{ if(document.fonts&&document.fonts.ready) await document.fonts.ready; }catch(e){}
      const el=dlg.querySelector(".cy53"); if(!el) return null;
      /* 공유 창에서 고른 모양대로 캡처용 복사본 창 너비를 잡는다(PC·휴대폰 어디서 눌러도 같은 모양)
         세로(o="v") = 560px → 휴대폰 배치(탭 → 프로필 → 새 소식 → 미니룸 → 내 기록). 430px은 표가 삐져나와서 560px
         가로(o="h") = 1180px → PC 배치(왼쪽 프로필 · 오른쪽 미니룸 · 세로 탭) */
      const wide=o==="h";
      return await h2c(el,{scale:2,backgroundColor:null,useCORS:true,logging:false,windowWidth:wide?1180:560,windowHeight:wide?900:932,
        onclone:doc=>{ doc.querySelectorAll(".sh95").forEach(x=>x.remove());
          /* html2canvas는 닫힌 <details> 속도 그려 버려서, 닫힌 칸은 제목(summary)만 남긴다 */
          doc.querySelectorAll(".cy53 details:not([open])").forEach(d=>[...d.children].forEach(c=>{ if(c.tagName!=="SUMMARY") c.remove(); }));
          doc.querySelectorAll(".cy53 summary").forEach(x=>{ x.style.listStyle="none"; x.style.display="block"; x.textContent="▸ "+x.textContent; });
          /* 미니룸 배경 그림(SVG)은 넓어진 칸 크기를 px로 못박아야 휴대폰에서도 찌그러지지 않는다 */
          doc.querySelectorAll(".cy53 svg.cy53-bg").forEach(v=>{ const r=(v.parentElement||v).getBoundingClientRect(); if(!r.width) return;
            v.setAttribute("width",Math.round(r.width)); v.setAttribute("height",Math.round(r.height)); v.style.width=Math.round(r.width)+"px"; v.style.height=Math.round(r.height)+"px"; }); }});
    }catch(e){ return null; }
    finally{ if(!atHome){ ({view,postSel,profEdit,shareI}=keep); paint(); } }
  }
  function wrapLines(g,t,maxW,maxN){ const out=[]; let line="";
    for(const ch of String(t)){ if(ch==="\n"){ out.push(line); line=""; continue; } const tt=line+ch; if(g.measureText(tt).width>maxW&&line){ out.push(line); line=ch.trim()?ch:""; } else line=tt; }
    if(line) out.push(line); if(out.length>maxN){ out.length=maxN; out[maxN-1]=out[maxN-1].replace(/.?$/,"…"); } return out; }
  const loadImg=u=>new Promise(res=>{ if(!u) return res(null); const im=new Image(); im.onload=()=>res(im); im.onerror=()=>res(null); im.src=u; });
  async function storyBlob(o){
    /* v97 홈: 미니홈피 화면 사진만 그대로 내보낸다(배경·링크 문구·해시태그 없음, 2026-12-09 사용자 요청). o = "v" 세로 / "h" 가로 */
    if(shareCtx.kind==="home"){ const shot=await homeShot(o);
      if(shot&&shot.width&&shot.height) return await new Promise(res=>shot.toBlob(res,"image/png")); }
    const W=1080,H=1920, cv=document.createElement("canvas"); cv.width=W; cv.height=H; const g=cv.getContext("2d");
    const ff=getComputedStyle(document.body).fontFamily||"sans-serif", F=(w,s)=>`${w} ${s}px ${ff}`;
    const rr=(x,y,w,h,r)=>{ g.beginPath(); g.moveTo(x+r,y); g.arcTo(x+w,y,x+w,y+h,r); g.arcTo(x+w,y+h,x,y+h,r); g.arcTo(x,y+h,x,y,r); g.arcTo(x,y,x+w,y,r); g.closePath(); };
    const ctr=(t,y)=>{ g.textAlign="center"; g.fillText(t,W/2,y); g.textAlign="left"; };
    let gr=g.createLinearGradient(0,0,0,H); gr.addColorStop(0,"#ffc9b5"); gr.addColorStop(.3,"#ffe9d6"); gr.addColorStop(.52,"#d6f1fb"); gr.addColorStop(.53,"#7dccee"); gr.addColorStop(1,"#3f95cf");
    g.fillStyle=gr; g.fillRect(0,0,W,H);
    g.fillStyle="rgba(255,210,122,.45)"; g.beginPath(); g.arc(860,250,150,0,7); g.fill(); g.fillStyle="#ffae4a"; g.beginPath(); g.arc(860,250,92,0,7); g.fill();
    g.strokeStyle="rgba(255,255,255,.75)"; g.lineWidth=5; for(let y=1040;y<H;y+=90){ g.beginPath(); for(let x=-40;x<W+40;x+=80){ g.moveTo(x,y); g.quadraticCurveTo(x+20,y-14,x+40,y); g.quadraticCurveTo(x+60,y+14,x+80,y); } g.stroke(); }
    g.fillStyle="#fff"; g.font=F(800,58); g.fillText("어데GO",90,160); g.font=F(700,34); g.fillStyle="#6d5b4b"; g.fillText(L("부산 여행 미니홈피","Busan trip minihompy"),92,212);
    /* 카드 */
    g.save(); g.shadowColor="rgba(0,0,0,.18)"; g.shadowBlur=30; g.shadowOffsetY=12; g.fillStyle="#a6d872"; rr(70,380,940,1240,46); g.fill(); g.restore();
    g.fillStyle="#fffdf6"; rr(96,406,888,1188,34); g.fill();
    const pf=profGet(), name=pf.name||L("어데GO 여행자","Ade-GO traveller");
    const phI=shareCtx.kind==="post"?await loadImg(await phUrl98(shareCtx.p)):null;   /* v98 글 사진 */
    if(phI&&phI.width&&phI.height){ const bx=150,by=440,bw=780,bh=400, s=Math.max(bw/phI.width,bh/phI.height);
      g.save(); rr(bx,by,bw,bh,28); g.clip(); g.drawImage(phI,bx+(bw-phI.width*s)/2,by+(bh-phI.height*s)/2,phI.width*s,phI.height*s); g.restore();
      const pl=plOk98(shareCtx.p.place); if(pl){ g.font=F(700,32); const t="📍 "+plName98(pl), tw=Math.min(700,g.measureText(t).width)+40; g.fillStyle="rgba(255,255,255,.92)"; rr(bx+18,by+bh-70,tw,52,26); g.fill(); g.fillStyle="#3b2f2f"; g.fillText(t,bx+38,by+bh-33,700); } }
    else{ const im=await loadImg((typeof CHAR!=="undefined"&&CHAR[pf.av])||"");
    g.fillStyle="#eef8e2"; g.beginPath(); g.arc(W/2,640,175,0,7); g.fill();
    if(im){ const s=310/Math.max(im.width,im.height); g.drawImage(im,W/2-im.width*s/2,640-im.height*s/2,im.width*s,im.height*s); } }
    g.fillStyle="#2a7fb0"; g.font=F(800,62); ctr(name,900);
    let y=990;
    if(shareCtx.kind==="post"){ const p=shareCtx.p, r=p.rec;
      g.fillStyle="#3b2f2f"; g.font=F(800,52); wrapLines(g,"“"+(p.title||"")+"”",780,3).forEach(l=>{ ctr(l,y); y+=72; });
      y+=18; g.fillStyle="#2f8a6a"; g.font=F(700,40); ctr(r.d.map(d=>GN(d.g)).join(" → ")+" · "+L(`${r.d.length}일`,`${r.d.length} day${r.d.length>1?"s":""}`),y); y+=80;
      g.fillStyle="#5a4232"; g.font=F(600,38);
      r.d.slice(0,3).forEach((d,di)=>{ const sp=d.i.filter(x=>x[1]==="spot").map(x=>state.lang==="ko"?x[2]:(x[3]||x[2])).slice(0,3).join(" · ");
        if(sp){ wrapLines(g,`📍 ${sp}`,800,2).forEach(l=>{ ctr(l,y); y+=56; }); y+=8; } }); }
    else{ g.fillStyle="#c94a8a"; g.font=F(700,44);
      const intro=pf.intro||`${L("바다 보러 부산 가요~","Off to see the Busan sea~")}\n${L("내가 걸은 길, 여기 다 모아 둘게요 ♪","Every route I walked lives here ♪")}`;
      wrapLines(g,intro,800,4).forEach(l=>{ ctr(l,y); y+=66; });
      const a=load(); y+=30; g.fillStyle="#2f8a6a"; g.font=F(700,40); ctr(L(`내 여행 기록 ${a.length}개`,`${a.length} trips`),y); }
    g.fillStyle="#2a7fb0"; g.font=F(800,40); ctr(L("👆 링크 눌러서 같이 봐요","👆 Tap the link to see it"),1540);
    g.fillStyle="#fff"; g.font=F(800,48); ctr("#어데GO  #부산여행",1760);
    return await new Promise(res=>cv.toBlob(res,"image/png"));
  }
  async function shStory(btn){
    const o=btn.dataset.o||"v", bs=[...dlg.querySelectorAll('[data-tl="shstory"]')], fname=shareCtx.kind==="home"?`adego-minihompy-${o==="h"?"landscape":"portrait"}.png`:"adego-story.png";
    bs.forEach(x=>x.disabled=true); shSay(L("이미지를 만드는 중…","Making the image…"));
    try{
      const blob=await storyBlob(o); if(!blob) throw new Error("no blob");
      const copied=await Promise.race([shCopyUrl(true),new Promise(r=>setTimeout(()=>r(false),1500))]);   /* 복사가 늦어도 이미지는 바로 저장 */
      const file=new File([blob],fname,{type:"image/png"});
      const tail=copied?L(" 링크도 복사해 뒀으니, 스토리에서 ‘링크’ 스티커에 붙여 넣으세요."," The link is copied too. Paste it into a Link sticker in your story."):L(" 위 링크를 복사해서 스토리의 ‘링크’ 스티커에 붙여 넣으세요."," Copy the link above into a Link sticker in your story.");
      if(matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[file]})){
        try{ await navigator.share({files:[file],title:shareCtx.title}); shSay(L("공유 창을 열었어요. 인스타그램 → 스토리를 골라 주세요.","Share sheet opened. Pick Instagram → Story.")+tail); }
        catch(e){ if(e&&e.name==="AbortError") shSay(L("공유를 취소했어요.","Share cancelled.")); else throw e; }
      } else {
        const u=URL.createObjectURL(blob), a=document.createElement("a"); a.href=u; a.download=fname; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(u),4000);
        shSay(L("스토리용 이미지를 저장했어요. 인스타 스토리에 올려 주세요.","Saved the story image. Post it to your Instagram story.")+tail);
      }
    }catch(e){ shSay(L("이미지를 만들지 못했어요. 다시 해 주세요.","Couldn't make the image. Try again.")); }
    bs.forEach(x=>x.disabled=false);
  }
  async function shNative(){
    if(!navigator.share) return;
    try{ await navigator.share({title:shareCtx.title,text:shareCtx.text,url:shareCtx.url}); shSay(L("공유했어요.","Shared.")); }
    catch(e){ if(!(e&&e.name==="AbortError")) shSay(L("공유 창을 열지 못했어요. URL 복사를 써 주세요.","Couldn't open the share sheet. Use Copy URL.")); }
  }
  /* ===== v98 기록장 사진 1장 + 장소 (2026-12-10) =====
     - 흐름: '기록장에 올리기' 칸에서 📸 사진 찍기(휴대폰 카메라) 또는 🖼️ 앨범에서 고르기 → 📍 장소 확인(이 여행 일정의 명소·맛집·카페 중 하나를 고름) → 올리기(공유).
     - 설정(PHOTO_CFG): 글당 JPEG 1장, 최대 2MiB(2,097,152바이트). 고른 사진은 캔버스로 다시 그려 JPEG로 바꾸고, 2MiB를 넘으면 화질·크기를 줄인다.
       다시 그리면 사진 속 EXIF(GPS 위치·기기 정보)가 남지 않는다(CLAUDE.md: 위치는 저장하거나 보내지 않는다). 위치는 사람이 일정에서 고른 장소 이름만 남는다.
     - 저장: 미리보기(서버 연결 전)에서는 이 브라우저의 IndexedDB(adegoPhotos)에만 둔다. 글에는 "idb:글id"와 장소만 적는다.
       기록장 서버(server/tripboard_server.py)는 아직 사진을 받지 않아서(요청 64KiB 제한), 서버로 연 화면에서는 사진 칸 대신 안내만 보인다.
     - 보기: 기록장 목록·글 보기에 사진이 보이고, 사진을 누르면 글쓴이가 고른 명소·맛집의 장소 창(설명·사진·카카오맵·네이버 지도)이 열린다.
       공유 링크(#post=…)에는 사진이 못 들어가서 장소만 담는다 → 받은 사람은 📍 장소 버튼으로 같은 창을 연다. 인스타 스토리 이미지에는 사진을 넣는다. */
  const PHOTO_CFG={perPost:1,type:"image/jpeg",maxBytes:2*1024*1024,maxSide:1600};
  const PH_KINDS=new Set(["spot","meal","cafe","hot","night","shop"]);
  Object.assign(I18N_X,{"Photo (1 · optional)":["照片（1张 · 可不放）","写真（1枚 · なくてもOK）"],"📸 Take a photo":["📸 拍照","📸 写真を撮る"],"🖼️ Choose from album":["🖼️ 从相册选择","🖼️ アルバムから選ぶ"],
    "Saved as one JPEG under 2 MiB. Location data (GPS) in the photo is removed.":["保存为一张2MiB以下的JPEG，照片里的位置信息（GPS）会被删除。","2MiB以下のJPEG 1枚にします。写真の位置情報（GPS）は消えます。"],
    "📍 Check the place: where did you take this photo?":["📍 确认地点：这张照片是在哪里拍的？","📍 場所の確認：この写真はどこで撮りましたか？"],"Pick a place":["请选择地点","場所を選んでください"],"Remove photo":["删除照片","写真を外す"],
    "Resizing the photo…":["正在压缩照片…","写真を縮めています…"],"📍 Pick where you took the photo":["📍 请选择拍照地点","📍 写真を撮った場所を選んでください"],
    "Couldn't open this photo. Try a JPEG or PNG photo":["无法打开这张照片，请换一张JPEG或PNG照片","この写真は開けません。JPEG・PNGの写真を選んでください"],
    "Couldn't shrink this photo under 2 MiB. Pick another one":["无法压缩到2MiB以下，请换一张","2MiB以下にできませんでした。別の写真を選んでください"],
    "Couldn't save the photo in this browser":["无法在这个浏览器保存照片","このブラウザに写真を保存できません"],
    "Photos work in preview mode only. The board server doesn't take photos yet.":["只有预览模式可以放照片，服务器还不能接收照片。","写真はプレビューでのみ使えます。サーバーはまだ写真を受け取れません。"],
    "Tap the photo to open this place":["点照片打开这个地点","写真を押すとこの場所が開きます"],"The photo is only saved in the browser it was posted from":["照片只保存在发布它的浏览器里","写真は投稿したブラウザにだけ保存されています"],
    "Selected photo":["已选照片","選んだ写真"]});
  /* 사진 보관함: IndexedDB adegoPhotos / ph (키 = 글 id, 값 = JPEG Blob) */
  const IDB98=(()=>{ let dbp=null;
    const db=()=>dbp||(dbp=new Promise((res,rej)=>{ try{ const r=indexedDB.open("adegoPhotos",1); r.onupgradeneeded=()=>r.result.createObjectStore("ph"); r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }catch(e){ rej(e); } }));
    const run=(mode,f)=>db().then(d=>new Promise((res,rej)=>{ const t=d.transaction("ph",mode), q=f(t.objectStore("ph")); t.oncomplete=()=>res(q&&q.result); t.onerror=t.onabort=()=>rej(t.error); }));
    return {put:(k,v)=>run("readwrite",s=>s.put(v,k)),get:k=>run("readonly",s=>s.get(k)),del:k=>run("readwrite",s=>s.delete(k)),keys:()=>run("readonly",s=>s.getAllKeys())}; })();
  const phKey98=p=>{ const v=String((p&&p.photo)||""); if(v.startsWith("sb:")&&SB_PHOTO_RE.test(v.slice(3))) return v;   /* v100: sb:<UID>/<글 id>.jpg = Supabase 사진 */
    const m=/^idb:([A-Za-z0-9_-]{1,40})$/.exec(v); return m?m[1]:""; };
  /* 남이 만든 링크·저장 글에서 온 장소는 모양을 검사해서 쓴다 */
  const plOk98=x=>(x&&typeof x==="object"&&typeof x.q==="string"&&x.q.trim()&&x.q.length<=60)?{q:x.q.trim(),en:String(x.en||"").slice(0,80),k:PH_KINDS.has(x.k)?x.k:"spot",d:Number.isInteger(x.d)&&x.d>=0&&x.d<10?x.d:0}:null;
  const plName98=pl=>{ const q=pl.q; try{ if(typeof foodRec==="function"&&foodRec(q)) return FN(q); if(META[q]) return SN(q); }catch(e){} return state.lang==="ko"?q:(pl.en||q); };
  const phCache98=new Map();
  const phWait100=new Map();
  async function phUrl98(p){ const k=phKey98(p); if(!k) return ""; if(phCache98.has(k)) return phCache98.get(k);
    if(k.startsWith("sb:")){ if(!phWait100.has(k)) phWait100.set(k,sbPhotoUrl(k.slice(3)).then(u=>{ phCache98.set(k,u); return u; },()=>"").finally(()=>phWait100.delete(k))); return phWait100.get(k); }
    let bl=null; try{ bl=await IDB98.get(k); }catch(e){} const u=bl instanceof Blob?URL.createObjectURL(bl):""; if(u) phCache98.set(k,u); return u; }
  function phHydrate98(){ dlg.querySelectorAll("img[data-ph98]:not([src])").forEach(async im=>{ const k=im.dataset.ph98, u=await phUrl98({photo:k.startsWith("sb:")?k:"idb:"+k});
    if(u) im.src=u; else{ const w=im.closest("[data-ph98w]"); if(w) w.classList.add("ph98-gone"); } }); }
  new MutationObserver(phHydrate98).observe($("tl37-body"),{childList:true});
  /* 사진 → JPEG 1장(2MiB 이하). 휴대폰 사진의 회전(EXIF Orientation)은 반영하고, EXIF 자체는 버린다 */
  async function toJpeg98(f){
    if(!f||f.size>50*1024*1024) throw new Error("decode");
    let src=null, url="";
    try{ src=await createImageBitmap(f,{imageOrientation:"from-image"}); }catch(e){ src=null; }
    if(!src){ url=URL.createObjectURL(f); src=await new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=()=>rej(new Error("decode")); im.src=url; }); }
    try{
      const w0=src.naturalWidth||src.width, h0=src.naturalHeight||src.height; if(!w0||!h0) throw new Error("decode");
      let side=Math.min(PHOTO_CFG.maxSide,Math.max(w0,h0)), q=.86;
      for(let n=0;n<14;n++){
        const s=side/Math.max(w0,h0), w=Math.max(1,Math.round(w0*s)), h=Math.max(1,Math.round(h0*s));
        const cv=document.createElement("canvas"); cv.width=w; cv.height=h; const g=cv.getContext("2d");
        g.fillStyle="#fff"; g.fillRect(0,0,w,h); g.drawImage(src,0,0,w,h);
        const bl=await new Promise(r=>cv.toBlob(r,PHOTO_CFG.type,q));
        if(!bl||bl.type!==PHOTO_CFG.type) throw new Error("decode");
        if(bl.size<=PHOTO_CFG.maxBytes) return bl;
        if(q>.62) q-=.12; else side=Math.round(side*.8);
      }
      throw new Error("big");
    } finally{ if(url) URL.revokeObjectURL(url); if(src&&typeof src.close==="function") src.close(); }
  }
  /* 올리기 칸 안의 사진·장소 상태 (글 하나에 1장) */
  let ph98=null;
  const phReset98=()=>{ if(ph98&&ph98.url) URL.revokeObjectURL(ph98.url); ph98=null; };
  function phForm98(i){
    if(!ph98||ph98.i!==i){ phReset98(); ph98={i,blob:null,url:"",place:""}; }
    if(LIVE&&!SB) return `<p class="tl37-meta ph98-note">📷 ${esc2(L("사진 올리기는 미리보기에서만 돼요. 기록장 서버는 아직 사진을 받지 않아요.","Photos work in preview mode only. The board server doesn't take photos yet."))}</p>`;
    return `<fieldset class="ph98-box"><legend>📷 ${esc2(L("사진 (1장 · 안 넣어도 돼요)","Photo (1 · optional)"))}</legend><div data-ph98slot>${phSlot98()}</div></fieldset>`;
  }
  function phSlot98(){
    const msg=`<p class="tl37-msg" data-ph98m role="status" aria-live="polite"></p>`;
    if(!ph98.blob) return `<div class="ph98-pick"><label class="ph98-pbtn">${esc2(L("📸 사진 찍기","📸 Take a photo"))}<input type="file" accept="image/*" capture="environment" data-ph98in class="tl51-sr"></label><label class="ph98-pbtn">${esc2(L("🖼️ 앨범에서 고르기","🖼️ Choose from album"))}<input type="file" accept="image/*" data-ph98in class="tl51-sr"></label></div><p class="ph98-hint">${esc2(L("JPEG 1장으로 바꿔 2MiB 아래로 줄여요. 사진 속 위치 정보(GPS)는 지워져요.","Saved as one JPEG under 2 MiB. Location data (GPS) in the photo is removed."))}</p>${msg}`;
    const r=load()[ph98.i], rec=r&&r.rec; let opts="";
    if(rec) opts=rec.d.map((d,di)=>{ const o=d.i.map((x,ii)=>PH_KINDS.has(x[1])?`<option value="${di}:${ii}"${ph98.place===`${di}:${ii}`?" selected":""}>${esc2(`${x[0]?x[0]+" ":""}${KIND_IC[x[1]]||"📍"} ${state.lang==="ko"?x[2]:(x[3]||x[2])}`)}</option>`:"").join("");
      return o?`<optgroup label="${esc2(L(`${di+1}일차 · ${GN(d.g)}`,`Day ${di+1} · ${GN(d.g)}`))}">${o}</optgroup>`:""; }).join("");
    const kb=Math.max(1,Math.round(ph98.blob.size/1024));
    return `<div class="ph98-prev"><img src="${esc2(ph98.url)}" alt="${esc2(L("고른 사진","Selected photo"))}"><div class="ph98-side"><small>JPEG · ${kb.toLocaleString()} KB / 2,048 KB</small><button type="button" class="q" data-tl="phdel">${esc2(L("사진 빼기","Remove photo"))}</button></div></div>
      <label class="ph98-plab">${esc2(L("📍 장소 확인: 이 사진, 어디서 찍었나요?","📍 Check the place: where did you take this photo?"))}<select id="ph98-place" class="tl51-sel"><option value="">${esc2(L("장소를 골라 주세요","Pick a place"))}</option>${opts}</select></label>${msg}`;
  }
  const phSlotPaint98=()=>{ const s=dlg.querySelector("[data-ph98slot]"); if(s&&ph98) s.innerHTML=phSlot98(); };
  const phSay98=t=>{ const m=dlg.querySelector("[data-ph98m]"); if(m) m.textContent=t; };
  async function phPick98(inp){
    const f=inp.files&&inp.files[0]; if(!f||!ph98) return; const keep=ph98;
    phSay98(L("사진을 줄이는 중…","Resizing the photo…"));
    try{ const bl=await toJpeg98(f); if(ph98!==keep) return;
      if(ph98.url) URL.revokeObjectURL(ph98.url); ph98.blob=bl; ph98.url=URL.createObjectURL(bl); ph98.place="";
      phSlotPaint98(); const s=$("ph98-place"); if(s) s.focus(); }
    catch(e){ phSay98(e&&e.message==="big"?L("이 사진은 2MiB 아래로 줄이지 못했어요. 다른 사진을 골라 주세요","Couldn't shrink this photo under 2 MiB. Pick another one"):L("이 사진은 열 수 없어요. JPEG·PNG 사진으로 다시 골라 주세요","Couldn't open this photo. Try a JPEG or PNG photo")); }
    finally{ try{ inp.value=""; }catch(e){} }
  }
  /* 올리기 직전 검사: 사진이 있으면 장소를 꼭 골라야 한다 */
  function phCheck98(i,rec){
    if((LIVE&&!SB)||!ph98||ph98.i!==i||!ph98.blob) return {};
    const v=(($("ph98-place")||{}).value)||ph98.place, mm=/^(\d+):(\d+)$/.exec(v||""), x=mm&&rec.d[+mm[1]]&&rec.d[+mm[1]].i[+mm[2]];
    if(!x||!PH_KINDS.has(x[1])) return {err:L("📍 사진을 찍은 곳을 골라 주세요","📍 Pick where you took the photo"),sel:"#ph98-place"};
    return {blob:ph98.blob,place:{q:x[2],en:x[3]||"",k:x[1],d:+mm[1]}};
  }
  /* 미리보기 기록장·스크랩 어디에도 안 쓰는 사진은 지운다 */
  async function phGc98(){ try{ const keep=new Set(); demoGet().concat(scrapGet()).forEach(p=>{ const k=phKey98(p); if(k) keep.add(k); });
    const ks=await IDB98.keys(); for(const k of ks||[]) if(!keep.has(k)){ await IDB98.del(k); const u=phCache98.get(k); if(u){ URL.revokeObjectURL(u); phCache98.delete(k); } } }catch(e){} }
  /* 목록: 작은 사진 + 장소 이름표 */
  const phThumb98=(p,i,src)=>{ const k=phKey98(p), pl=plOk98(p.place); if(!k||!pl) return ""; const nm=plName98(pl);
    return `<button type="button" class="ph98-th" data-ph98w data-tl="phplace" data-src="${src}" data-p="${i}" aria-label="${esc2(L(`사진 · ${nm} 장소 정보 열기`,`Photo · open ${nm}`))}"><img data-ph98="${k}" alt=""><span class="ph98-tag">📍 ${esc2(nm)}</span></button>`; };
  /* 글 보기: 큰 사진(누르면 장소 창) · 사진 없이 장소만 있으면 📍 버튼 */
  function phFig98(p){ const k=phKey98(p), pl=plOk98(p.place); if(!pl) return "";
    const nm=plName98(pl), day=L(`${pl.d+1}일차`,`Day ${pl.d+1}`);
    if(!k) return `<p class="ph98-chipw"><button type="button" class="ph98-chip" data-tl="phplace" data-src="v">📍 ${esc2(nm)} <small>${esc2(day)}</small></button></p>`;
    return `<figure class="ph98-fig" data-ph98w><button type="button" class="ph98-btn" data-tl="phplace" data-src="v" aria-label="${esc2(L(`${nm}에서 찍은 사진 · 장소 정보 열기`,`Photo taken at ${nm} · open place info`))}"><img data-ph98="${k}" alt="${esc2(L(`${nm}에서 찍은 사진`,`Photo taken at ${nm}`))}"><span class="ph98-miss">${esc2(k.startsWith("sb:")?L("사진을 불러오지 못했어요","Couldn't load the photo"):L("사진은 올린 브라우저에만 저장돼 있어요","The photo is only saved in the browser it was posted from"))}</span></button><figcaption>📍 <b>${esc2(nm)}</b> · ${esc2(day)}<small>${esc2(L("사진을 누르면 이 장소 정보가 열려요","Tap the photo to open this place"))}</small></figcaption></figure>`; }
  /* 사진을 누르면: 글쓴이가 고른 명소·맛집을 일정 화면의 장소 창(#dlg)으로 연다 */
  function phPostOf98(b){ const s=b.dataset.src, n=+b.dataset.p;
    if(s==="v") return postSel&&postSel.p; if(s==="b") return posts&&posts[n]; if(s==="s") return scrapGet()[n]; return null; }
  function placeOpen98(raw){
    const pl=plOk98(raw); if(!pl||typeof REG==="undefined"||typeof openPlace!=="function") return;
    const q=pl.q, fr=typeof foodRec==="function"?foodRec(q):null; let it;
    if(fr) it={kind:fr.kind==="cafe"?"cafe":"meal",label:fr.kind==="cafe"?L("카페","Cafe"):L("맛집","Restaurant"),name:FN(q),q,url:fr.url,sub:foodSub(fr),warn:[]};
    else if(META[q]) it={kind:"spot",label:L("명소","Sight"),name:SN(q),q,url:placeURL(q),sub:SD(q),warn:[]};
    else it={kind:pl.k,label:"",name:state.lang==="ko"?q:(pl.en||q),q,url:null,sub:"",warn:[]};
    openPlace(REG.push({it,prev:null,next:null,move:""})-1);
    /* '이 사이트 지도에서 보기'는 기록장 뒤의 지도로 가 버려서 여기서는 뺀다 */
    const mb=document.querySelector("#dlgbody [data-map-place]"); if(mb&&mb.parentElement) mb.parentElement.remove();
    /* '가게 정보가 바뀌었나요?'(v41 문 닫음·옮김 신고)는 지금 내 일정을 고치는 칸이라, 남의 글에서 연 장소 창에서는 뺀다 */
    document.querySelectorAll("#dlgbody .pl41").forEach(x=>x.remove());
  }
  dlg.addEventListener("change",e=>{ const t=e.target; if(!t) return;
    if(t.hasAttribute&&t.hasAttribute("data-ph98in")) phPick98(t);
    else if(t.id==="ph98-place"&&ph98) ph98.place=t.value; });
  /* ===== v100 댓글 (trip_comments) =====
     - 글 보기 맨 아래. 댓글에는 별명 칸이 없어서, 쓴 사람을 '나' · '글쓴이' · '여행자 ABCD'(익명 UID 끝 4자리)로 보여 준다.
     - 쓰기·지우기는 익명 로그인 세션으로. 내 댓글에만 '지우기'가 보이고, 한 번 더 눌러야 지워진다 */
  Object.assign(I18N_X,{"Comments":["评论","コメント"],"Loading comments…":["正在加载评论…","コメントを読み込み中…"],"No comments yet. Be the first.":["还没有评论，来写第一条吧。","まだコメントがありません。最初のコメントをどうぞ。"],
    "Couldn't load comments. Check your connection":["无法加载评论，请检查网络","コメントを読み込めません。接続を確認してください"],"Write a comment":["写评论","コメントを書く"],
    "Say something about this trip (up to 500 characters · no real names or contacts)":["对这次旅行说一句吧（最多500字 · 请勿写真实姓名或联系方式）","この旅にひとことどうぞ（500字まで・本名や連絡先は書かないでください）"],
    "Comment":["评论","コメントする"],"Write a comment first":["请先写评论内容","コメントを入力してください"],"Posting…":["正在发布…","投稿中…"],"Comment posted":["评论已发布","コメントしました"],
    "Couldn't post the comment. Try again later":["评论发布失败，请稍后再试","コメントできませんでした。しばらくしてからもう一度お試しください"],"Me":["我","自分"],"Author":["作者","投稿者"],
    "Delete":["删除","削除"],"Really delete?":["确定删除吗？","本当に削除しますか？"],"Couldn't delete. Try again later":["删除失败，请稍后再试","削除できませんでした。しばらくしてからもう一度お試しください"],
    "Delete this post":["删除这篇帖子","この投稿を削除"],"Really? Tap again to delete it with its photo and comments":["确定吗？再点一次会连同照片和评论一起删除","本当に？もう一度押すと写真・コメントごと削除します"],
    "Couldn't load the photo":["无法加载照片","写真を読み込めません"],
    "Don't write your real name or contact details. You can delete your post from this browser: open it → 🗑️ Delete this post.":["请勿写真实姓名或联系方式。在这个浏览器里打开帖子 → 🗑️ 删除这篇帖子 即可删除。","本名や連絡先は書かないでください。このブラウザで投稿を開いて → 🗑️ この投稿を削除 で消せます。"]});
  const cmS100=new Map();   /* 글 id → {list:null|[], err, busy} */
  const cmWhen100=s=>{ const d=new Date(s); if(isNaN(d)) return ""; const z=n=>String(n).padStart(2,"0"); return `${d.getFullYear()}.${z(d.getMonth()+1)}.${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
  const cmWho100=(c,p)=>{ if(c.author_id&&c.author_id===sbUid()) return L("나","Me"); if(p.author&&c.author_id===p.author) return L("글쓴이","Author");
    const tag=String(c.author_id||"").replace(/-/g,"").slice(-4).toUpperCase(); return L(`여행자 ${tag}`,`Traveller ${tag}`); };
  async function cmLoad100(p){ const id=p.id, st={list:null,err:"",busy:true}; cmS100.set(id,st);
    try{ const j=await sbApi(`/rest/v1/trip_comments?select=id,author_id,body,at&post_id=eq.${id}&order=at.asc&limit=200`);
      st.list=(Array.isArray(j)?j:[]).filter(c=>c&&UUID_RE.test(String(c.id))).map(c=>({id:String(c.id),author_id:String(c.author_id||""),body:String(c.body||""),at:String(c.at||"")})); }
    catch(e){ st.list=[]; st.err=L("댓글을 불러오지 못했어요. 인터넷 연결을 확인해 주세요","Couldn't load comments. Check your connection"); }
    st.busy=false; if(cmS100.get(id)===st&&postSel&&postSel.p.id===id) cmPaint100(); }
  function cmList100(p){ const st=cmS100.get(p.id);
    if(!st||st.list===null){ if(!st) cmLoad100(p); return `<p class="tl37-empty">${esc2(L("댓글을 불러오는 중…","Loading comments…"))}</p>`; }
    if(st.err) return `<p class="tl37-empty">${esc2(st.err)}</p>`;
    if(!st.list.length) return `<p class="tl37-empty">${esc2(L("아직 댓글이 없어요. 첫 댓글을 남겨 보세요.","No comments yet. Be the first."))}</p>`;
    const me=sbUid();
    return `<ol class="cm100-list">${st.list.map(c=>`<li class="cm100-it"><p class="cm100-meta"><b>${esc2(cmWho100(c,p))}</b> · ${esc2(cmWhen100(c.at))}${me&&c.author_id===me?` <button type="button" class="cm100-del" data-tl="cmdel" data-c="${esc2(c.id)}">${esc2(L("지우기","Delete"))}</button>`:""}</p><p class="cm100-body">${esc2(c.body).replace(/\n/g,"<br>")}</p></li>`).join("")}</ol>`; }
  function cmHtml100(p){ if(!SB||!p||!UUID_RE.test(String(p.id||""))) return "";
    const st=cmS100.get(p.id), n=st&&st.list&&!st.err?st.list.length:(p.cn||0);
    return `<section class="cm100" aria-labelledby="cm100-h"><p class="cy53-lab" id="cm100-h">💬 ${esc2(L("댓글","Comments"))} <small data-cmn>${n}</small></p><div data-cmlist>${cmList100(p)}</div>
      <div class="cm100-form tl37-acts"><label class="tl51-sr" for="cm100-in">${esc2(L("댓글 쓰기","Write a comment"))}</label><textarea id="cm100-in" maxlength="500" rows="2" placeholder="${esc2(L("이 여행에 한마디 남겨 주세요 (500자까지 · 실명·연락처는 쓰지 마세요)","Say something about this trip (up to 500 characters · no real names or contacts)"))}"></textarea><button type="button" class="tl51-go" data-tl="cmadd">${esc2(L("댓글 달기","Comment"))}</button></div>
      <p class="tl37-msg" data-cmm role="status" aria-live="polite"></p></section>`; }
  function cmCount100(id,n){ const q=posts&&posts.find(x=>x.id===id); if(q) q.cn=n; if(postSel&&postSel.p.id===id) postSel.p.cn=n; }
  function cmPaint100(){ const p=postSel&&postSel.p, box=dlg.querySelector("[data-cmlist]"); if(!p||!box) return; box.innerHTML=cmList100(p);
    const st=cmS100.get(p.id), n=dlg.querySelector("[data-cmn]"); if(st&&st.list&&!st.err){ cmCount100(p.id,st.list.length); if(n) n.textContent=st.list.length; } }
  dlg.addEventListener("click",async e=>{ const b=e.target.closest&&e.target.closest("[data-tl]"); if(!b||!SB||!postSel) return; const k=b.dataset.tl, p=postSel.p;
    if(k==="cmadd"){ const ta=$("cm100-in"), cm=dlg.querySelector("[data-cmm]"), body=((ta&&ta.value)||"").trim().slice(0,500);
      if(!body){ if(cm) cm.textContent=L("댓글 내용을 적어 주세요","Write a comment first"); if(ta) ta.focus(); return; }
      b.disabled=true; if(cm) cm.textContent=L("올리는 중…","Posting…");
      try{ await sbJson("/rest/v1/trip_comments","POST",{post_id:p.id,body},true,"return=minimal"); if(ta) ta.value="";
        await cmLoad100(p); const cm2=dlg.querySelector("[data-cmm]"); if(cm2) cm2.textContent=L("댓글을 달았어요","Comment posted"); }
      catch(err){ const cm2=dlg.querySelector("[data-cmm]"); if(cm2) cm2.textContent=L("댓글을 올리지 못했어요. 잠시 뒤 다시 해 주세요","Couldn't post the comment. Try again later"); }
      b.disabled=false; }
    else if(k==="cmdel"){ const id=b.dataset.c; if(!UUID_RE.test(id||"")) return;
      if(b.dataset.arm!=="1"){ b.dataset.arm="1"; b.textContent=L("정말 지울까요?","Really delete?"); return; }
      b.disabled=true;
      try{ await sbApi(`/rest/v1/trip_comments?id=eq.${id}`,{method:"DELETE",need:true}); const st=cmS100.get(p.id); if(st&&st.list) st.list=st.list.filter(c=>c.id!==id); cmPaint100(); }
      catch(err){ b.disabled=false; const cm=dlg.querySelector("[data-cmm]"); if(cm) cm.textContent=L("지우지 못했어요. 잠시 뒤 다시 해 주세요","Couldn't delete. Try again later"); } }
    else if(k==="pdel"){ const pm=dlg.querySelector("[data-pm]");
      if(b.dataset.arm!=="1"){ b.dataset.arm="1"; b.textContent="🗑️ "+L("정말 지울까요? 한 번 더 누르면 사진·댓글까지 지워져요","Really? Tap again to delete it with its photo and comments"); return; }
      b.disabled=true;
      try{ await sbDelPost(p); cmS100.delete(p.id); const inPost=history.state&&history.state.tlPost;
        postSel=null; view="board"; posts=null; paint(); if(inPost) try{ history.back(); }catch(e2){} }
      catch(err){ b.disabled=false; if(pm) pm.textContent=L("지우지 못했어요. 잠시 뒤 다시 해 주세요","Couldn't delete. Try again later"); } }
  });
  dlg.addEventListener("cancel",e=>{ if(shPanel()){ e.preventDefault(); shareClose(); } });
  dlg.addEventListener("keydown",e=>{ if(e.key==="Escape"&&shPanel()){ e.preventDefault(); e.stopPropagation(); shareClose(); } });
  /* 받은 링크로 열었을 때: #minihompy → 미니홈피, #post=… → 그 글 */
  function fromHash(){
    const h=location.hash||""; if(!/^#(minihompy|post=)/.test(h)) return;
    const go=()=>{
      const st=$("intro-start"); if(st&&st.offsetParent) st.click();
      setTimeout(()=>{
        try{ history.replaceState(history.state,"",location.href.split("#")[0]); }catch(e){}
        open();
        if(h.startsWith("#post=")){ const o=unb64u(h.slice(6)), rec=o&&dec(o.c);
          if(rec){ postSel={src:"u",p:{id:o.i||"",nick:o.n||"",title:o.t||"",body:typeof o.b==="string"?o.b.slice(0,3000):"",code:o.c,at:o.a||"",place:plOk98(o.l),rec}}; paint(); }
          else{ view="mine"; paint(); } }
      },400);
    };
    if(document.readyState==="complete") setTimeout(go,300); else addEventListener("load",()=>setTimeout(go,300));
  }
  /* v53: 팝업 대신 화면 전체를 쓰는 페이지로 연다. 안의 미니홈피 디자인은 그대로 두고, 위에 '돌아가기' 줄만 붙인다.
     브라우저 뒤로가기로도 닫히게 기록(history)을 한 칸 남긴다 */
  let pageBar=null, closingByPop=false;
  function open(){
    roomRoll();   /* v97 미니룸 랜덤 */
    shareI=-1; postSel=null; profEdit=false; dlg.classList.add("tl-page");
    if(!pageBar){ pageBar=document.createElement("div"); pageBar.className="tl-pbar"; dlg.insertBefore(pageBar,dlg.firstChild); }
    if(posts===null&&!bLoading) loadBoard();
    pageBar.innerHTML=`<button type="button" class="tl-pback" data-tl="close">← ${esc2(L("일정으로 돌아가기","Back to planner"))}</button><span class="tl-ptitle">📒 ${esc2(L("어데GO 여행 기록장","Ade-GO Trip Board"))}</span>`;
    paint();
    if(dlg.showModal&&!dlg.open){ dlg.showModal(); document.documentElement.classList.add("tl-page-on"); dlg.scrollTop=0;
      try{ history.pushState({tlPage:1},"",location.href); }catch(e){} }
  }
  dlg.addEventListener("change",e=>{ if(e.target.id==="cy53-surf"&&e.target.value){ bFilter=e.target.value; view="board"; shareI=-1; posts=null; paint(); const t=dlg.querySelector('[data-tl="tab"][data-v="board"]'); if(t) t.focus(); return; }
    if(e.target.id==="tl51-f"){ bFilter=e.target.value; paint(); const f=$("tl51-f"); if(f) f.focus(); } });
  $("triplog-btn").addEventListener("click",open);
  dlg.addEventListener("close",()=>{ document.documentElement.classList.remove("tl-page-on"); postSel=null;
    if(closingByPop){ closingByPop=false; return; }
    try{ const st=history.state; if(st&&st.tlPage) history.go(st.tlPost?-2:-1); }catch(e){} });
  window.addEventListener("popstate",()=>{ if(!dlg.open) return; const st=history.state;
    if(st&&st.tlPost) return;
    if(postSel){ closePost(); if(st&&st.tlPage) return; }
    if(st&&st.tlPage) return;
    closingByPop=true; dlg.close(); });
  dlg.addEventListener("click",async e=>{
    if(e.target===dlg){ if(!dlg.classList.contains("tl-page")) dlg.close(); return; }
    if(e.target.classList&&e.target.classList.contains("sh95")){ shareClose(); return; }   /* v95 공유 창 바깥 누르면 닫기 */
    const b=e.target.closest("[data-tl]"); if(!b) return; const k=b.dataset.tl, a=load(), i=+b.dataset.i, m=dlg.querySelector(`[data-m="${i}"]`);
    if(k==="phplace"){ const pp=phPostOf98(b); if(pp) placeOpen98(pp.place); return; }   /* v98 사진 누르면 장소 창 */
    if(k==="phdel"){ if(ph98){ if(ph98.url) URL.revokeObjectURL(ph98.url); ph98.blob=null; ph98.url=""; ph98.place=""; phSlotPaint98(); const f=dlg.querySelector("[data-ph98in]"); if(f) f.focus(); } return; }
    if(k==="hshare"){ shareOpen("home",b); return; } if(k==="pshare"){ shareOpen("post",b); return; }
    if(k==="shclose"){ shareClose(); return; } if(k==="shcopy"){ shCopyUrl(false); return; } if(k==="shnative"){ shNative(); return; } if(k==="shstory"){ shStory(b); return; }
    if(k==="close") dlg.close();
    else if(k==="open"){ openPost(b.dataset.src,+b.dataset.p); }
    else if(k==="pfedit"){ profEdit=true; paint(); const f=dlg.querySelector('[name="cy53-av"]:checked'); if(f) f.focus(); }
    else if(k==="pfcancel"){ profEdit=false; paint(); const e2=dlg.querySelector('[data-tl="pfedit"]'); if(e2) e2.focus(); }
    else if(k==="pfsave"){ const av=(dlg.querySelector('[name="cy53-av"]:checked')||{}).value, name=($("cy53-pn").value||"").trim().slice(0,12), mood=$("cy53-pm").value,
        intro=($("cy53-pi").value||"").replace(/\r/g,"").split("\n").slice(0,3).join("\n").trim().slice(0,80);
      if(!profPut({av:AVS.includes(av)?av:"komi-wave",name,mood,intro})){ const pm=dlg.querySelector("[data-pfm]"); if(pm) pm.textContent=L("이 브라우저에서는 저장이 막혀 있어요","Saving is blocked in this browser"); return; }
      profEdit=false; paint(); const e2=dlg.querySelector('[data-tl="pfedit"]'); if(e2) e2.focus(); }
    else if(k==="pback"){ if(history.state&&history.state.tlPost) history.back(); else closePost(); }
    else if(k==="pscrap"&&postSel){ const pm=dlg.querySelector("[data-pm]");
      if(!toggleScrap(postSel.p)){ if(pm) pm.textContent=L("이 브라우저에서는 저장이 막혀 있어요","Saving is blocked in this browser"); return; }
      paint(); const nb=dlg.querySelector('[data-tl="pscrap"]'); if(nb) nb.focus(); const pm2=dlg.querySelector("[data-pm]"); if(pm2) pm2.textContent=isScrapped(postSel.p)?L("스크랩에 담았어요","Added to scraps"):L("스크랩에서 뺐어요","Removed from scraps"); }
    else if(k==="pview"&&postSel){ const r=postSel.p.rec; if(!r||!apply(r)) return; const all=load(); if(!all.some(x=>sigOf(x.rec)===sigOf(r))){ all.unshift({id:Date.now().toString(36),rec:{...r,done:0}}); save(all); } dlg.close(); }
    else if(k==="pcopy"&&postSel){ const pm=dlg.querySelector("[data-pm]"), code=postSel.p.code;
      try{ await navigator.clipboard.writeText(code); pm.textContent=L("복사했어요","Copied"); }
      catch(err){ pm.innerHTML=`<textarea readonly>${esc2(code)}</textarea>`; const ta=pm.querySelector("textarea"); ta.focus(); ta.select(); } }
    else if(k==="tab"){ postSel=null; view=["board","scrap","game"].includes(b.dataset.v)?b.dataset.v:"mine"; shareI=-1; if(view==="board") posts=null; paint(); const t=dlg.querySelector(`[data-tl="tab"][data-v="${view}"]`); if(t) t.focus(); }
    else if(k==="refresh"){ posts=null; paint(); }
    else if(k==="share"&&a[i]){ shareI=shareI===i?-1:i; paint(); const n=$("tl51-title"); if(n) n.focus(); }
    else if(k==="unshare"){ shareI=-1; phReset98(); paint(); }
    else if(k==="post"&&a[i]){ const nick=$("tl51-nick").value.trim().slice(0,20), title=$("tl51-title").value.trim().slice(0,80), body=($("tl51-body")?$("tl51-body").value:"").trim().slice(0,3000);
      if(!title){ m.textContent=L("한 줄 소감을 적어 주세요","Write a line about the trip"); $("tl51-title").focus(); return; }
      const phc=phCheck98(i,a[i].rec);   /* v98 사진이 있으면 장소 확인 */
      if(phc.err){ m.textContent=phc.err; const f=dlg.querySelector(phc.sel); if(f) f.focus(); return; }
      b.disabled=true; let pre="";
      try{ if(phc.blob&&!SB){ pre=Date.now().toString(36); try{ await IDB98.put(pre,phc.blob); }catch(e){ pre=""; const er=new Error("ph"); er.ph=1; throw er; } }
        const pid=await sendPost({...(pre?{id:pre,photo:"idb:"+pre,place:phc.place}:{}),...(SB&&phc.blob?{photoBlob:phc.blob,place:phc.place}:{}),nick,title,body,code:enc(a[i].rec),route:a[i].rec.d.map(d=>d.g).join("|").slice(0,200),at:new Date().toISOString()}); myAdd(pid);
        phReset98(); if(pre) phGc98();
        shareI=-1; view="board"; posts=null; paint(); }
      catch(err){ if(pre) IDB98.del(pre).catch(()=>{}); b.disabled=false; m.textContent=err&&err.ph?L("사진을 이 브라우저에 저장하지 못했어요","Couldn't save the photo in this browser"):L("올리지 못했어요. 잠시 뒤 다시 해 주세요","Couldn't post. Try again later"); } }
    else if(k==="scrap"&&posts&&posts[+b.dataset.p]){ const p=posts[+b.dataset.p], s=scrapGet(), j=s.findIndex(x=>scrapKey(x)===scrapKey(p));
      if(j>=0) s.splice(j,1); else s.unshift({id:p.id,nick:p.nick,title:p.title,body:typeof p.body==="string"?p.body:"",code:p.code,at:p.at,photo:p.photo,place:p.place,saved:new Date().toISOString().slice(0,10)});
      if(!scrapPut(s)){ const bm=dlg.querySelector(`[data-bm="${b.dataset.p}"]`); if(bm) bm.textContent=L("이 브라우저에서는 저장이 막혀 있어요","Saving is blocked in this browser"); return; }
      paint(); const nb=dlg.querySelector(`[data-tl="scrap"][data-p="${b.dataset.p}"]`); if(nb) nb.focus(); }
    else if(k==="sdel"){ const s=scrapGet(); s.splice(+b.dataset.p,1); scrapPut(s); paint(); }
    else if((k==="sview"||k==="scopy")&&scrapGet()[+b.dataset.p]){ const x=scrapGet()[+b.dataset.p], r=dec(x.code), sm=dlg.querySelector(`[data-sm="${b.dataset.p}"]`);
      if(k==="sview"){ if(!r||!apply(r)) return; const all=load(); if(!all.some(y=>sigOf(y.rec)===sigOf(r))){ all.unshift({id:Date.now().toString(36),rec:{...r,done:0}}); save(all); } dlg.close(); }
      else{ try{ await navigator.clipboard.writeText(x.code); sm.textContent=L("복사했어요","Copied"); }
        catch(err){ sm.innerHTML=`<textarea readonly>${esc2(x.code)}</textarea>`; const ta=sm.querySelector("textarea"); ta.focus(); ta.select(); } } }
    else if((k==="bview"||k==="bcopy")&&posts&&posts[+b.dataset.p]){ const p=posts[+b.dataset.p], bm=dlg.querySelector(`[data-bm="${b.dataset.p}"]`);
      if(k==="bview"){ if(!apply(p.rec)) return; const all=load(); if(!all.some(x=>sigOf(x.rec)===sigOf(p.rec))){ all.unshift({id:Date.now().toString(36),rec:{...p.rec,done:0}}); save(all); } dlg.close(); }
      else{ try{ await navigator.clipboard.writeText(p.code); bm.textContent=L("복사했어요","Copied"); }
        catch(err){ bm.innerHTML=`<textarea readonly>${esc2(p.code)}</textarea>`; const ta=bm.querySelector("textarea"); ta.focus(); ta.select(); } } }
    else if(k==="save"){ const r=remember(false); msg=r==="ok"?L("남겼어요","Saved"):r==="dup"?L("이미 남긴 일정이에요","Already saved"):""; paint(); }
    else if(k==="view"&&a[i]){ apply(a[i].rec); dlg.close(); }
    else if(k==="del"&&a[i]){ a.splice(i,1); save(a); paint(); }
    else if(k==="copy"&&a[i]){ const code=enc(a[i].rec);
      try{ await navigator.clipboard.writeText(code); m.textContent=L("복사했어요. 여행 기록장에 붙여 넣으세요","Copied. Paste it on the Trip Board"); }
      catch(err){ m.innerHTML=`${esc2(L("복사가 막혔어요. 아래 코드를 직접 복사해 주세요","Copy was blocked. Select the code below and copy it"))}<textarea readonly>${esc2(code)}</textarea>`; const ta=m.querySelector("textarea"); ta.focus(); ta.select(); } }
    else if(k==="load"){ const r=dec($("tl37-code").value), lm=$("tl37-load-m");
      if(!r||!apply(r)){ lm.textContent=L("기록 코드가 아니에요","That isn't a trip code"); return; }
      const all=load(); if(!all.some(x=>sigOf(x.rec)===sigOf(r))){ all.unshift({id:Date.now().toString(36),rec:{...r}}); save(all); }
      lm.textContent=L("불러왔어요. 이 일정을 보여 줄게요","Loaded. Showing this trip now"); setTimeout(()=>dlg.close(),700); }
  });
  /* 따라가기에서 '도착했어요'를 누르면 그 일정이 기록에 남는다(다녀온 곳 수도 고침) */
  document.addEventListener("click",e=>{ if(e.target.closest('[data-rg="done"]')) setTimeout(()=>remember(false),60); },true);
  /* v36에서 넘어온 마지막 일정 하나를 처음 한 번 기록으로 */
  let seeded=false; try{ seeded=localStorage.getItem(KEY)!==null; }catch(e){ seeded=true; }
  const lbl=()=>{ $("triplog-lbl").textContent=L("내 여행 기록","My trips"); };
  document.addEventListener("routechange",()=>{ lbl(); if(!seeded){ seeded=true; let had=false; try{ had=!!localStorage.getItem("routeState"); }catch(e){} if(had) remember(true); else save([]); } });
  lbl();
  fromHash();   /* v95: 공유받은 링크(#minihompy, #post=…)로 열면 미니홈피·글을 바로 연다 */
})();
