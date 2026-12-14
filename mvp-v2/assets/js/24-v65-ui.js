/* v65
   1) 내 위치: 경로 화면의 한 번 묻기(getCurrentPosition, 15초 묵은 값 허용)를 최대 15초 동안 계속 받아 가장 정확한 값으로 바꾼다.
      지도에는 정확도 칩(초록 ≤30m · 노랑 ≤150m · 빨강 그 밖)과 '위치 바로잡기'(지도를 눌러 내 위치를 직접 정함)를 둔다.
      직접 정한 위치는 GPS 갱신을 멈추고 그 점을 쓴다(지도 안 ADG_LOC.set). '내 위치 찾기'를 누르면 다시 GPS.
   2) 추천 경로: 맨 위에 '오늘의 여정'(진행 막대 + 단계 동그라미), 처음 쓰는 사람용 세 칸 안내, 지금 갈 곳 카드·이동 띠를 크게. */
(function(){
const $=id=>document.getElementById(id);
const M=(ko,en,zh,ja)=>state.lang==="zh"?(zh??en):state.lang==="ja"?(ja??en):state.lang==="en"?en:ko;
const E=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* ---------- 1) 위치 ---------- */
askMyLoc=function(fromUser){
  if(myLocAsk||!navigator.geolocation||!window.isSecureContext) return false;
  myLocAsk=true; let best=null, id=null, done=false;
  const fin=()=>{ if(done) return; done=true; myLocAsk=false; if(id!=null) navigator.geolocation.clearWatch(id); };
  id=navigator.geolocation.watchPosition(p=>{ const a=p.coords.accuracy||9999; if(best==null||a<best){ best=a; setMyLoc([p.coords.latitude,p.coords.longitude],a); } if(a<=30) fin(); },
    e=>{ if(best==null&&fromUser){ MYLOC.err=e&&e.code||2; document.dispatchEvent(new Event("myloc")); } fin(); },
    {enableHighAccuracy:true,maximumAge:0,timeout:20000});
  setTimeout(fin,15000); return true;
};
const wrap=document.querySelector(".map-canvas-wrap");
const box=document.createElement("div"); box.className="loc65"; if(wrap) wrap.appendChild(box);
let manual=false, picking=false, bar=null, tipOff=false;
function locInfo(){ const A=window.ADG_LOC; if(!A) return null; const pt=A.pt(); if(!pt||A.demo()) return {none:1}; const a=A.acc()||0, out=pt[0]<34.95||pt[0]>35.4||pt[1]<128.75||pt[1]>129.35; return {a,out,live:A.live()}; }
function paintLoc(){
  if(!wrap) return; const i=locInfo(); if(!i){ box.innerHTML=""; return; }
  let chip, cls, tip="";
  if(i.none){ cls=""; chip=""; }
  else if(manual){ cls="good"; chip=M("직접 정한 위치","Set by you","你设定的位置","手動で設定"); }
  else { const a=Math.round(i.a); cls=a<=30?"good":a<=150?"mid":"bad";
    chip=(a<=30?M("정확해요","Precise","精确","正確"):a<=150?M("조금 대략적","Fairly close","较接近","だいたい"):M("대략적인 위치","Approximate","大概位置","おおよそ"))+` · ±${a>=1000?(a/1000).toFixed(1)+"km":a+"m"}`;
    if((a>150||i.out)&&!tipOff) tip=i.out?M("<b>지금은 부산 밖으로 잡혀요</b>부산에 있다면 ‘위치 바로잡기’로 지도에서 지금 있는 곳을 눌러 주세요.","<b>You appear to be outside Busan</b>If you're in Busan, use “Fix my location” and tap where you are.","<b>定位显示在釜山以外</b>如果你在釜山，请点“修正位置”，在地图上点你所在的地方。","<b>釜山の外と表示されています</b>釜山にいるなら「位置を直す」で今いる場所を地図でタップ。")
      :M("<b>위치가 대략적이에요</b>컴퓨터·실내에선 와이파이로 짐작해 수백 m~수 km 틀릴 수 있어요. 휴대폰은 GPS와 ‘정확한 위치’를 켜 주세요. 아니면 지도에서 직접 바로잡아요.","<b>Your location is approximate</b>Computers and indoor spots guess from Wi‑Fi and can be off by hundreds of meters. On a phone, turn on GPS and “Precise location” — or fix it on the map.","<b>位置不够精确</b>电脑或室内用Wi‑Fi估算，可能偏差几百米到几公里。手机请打开GPS和“精确位置”，或在地图上直接修正。","<b>位置がおおよそです</b>PCや屋内ではWi‑Fiから推定するため数百m～数kmずれることも。スマホはGPSと「正確な位置」をオンに、または地図で直してください。"); }
  const nh=`${tip?`<div class="loc65-tip">${tip}</div>`:""}${chip?`<span class="loc65-chip ${cls}"><i></i>${E(chip)}</span>`:""}<button type="button" class="loc65-fix${tip?" hot":""}">📍 ${E(M("위치 바로잡기","Fix my location","修正位置","位置を直す"))}</button>`;
  if(box._h!==nh){ box._h=nh; box.innerHTML=nh; }
}
function stopPick(){ picking=false; const A=window.ADG_LOC, m=A&&A.map(); if(m){ m.getContainer().classList.remove("pick65"); m.off("click",onPick); } if(bar){ bar.remove(); bar=null; } }
function onPick(e){ const A=window.ADG_LOC; stopPick(); manual=true; tipOff=true; A.set([e.latlng.lat,e.latlng.lng],15); paintLoc(); }
function startPick(){
  const A=window.ADG_LOC, m=A&&A.map(); if(!m) return;
  picking=true; m.getContainer().classList.add("pick65"); m.on("click",onPick);
  bar=document.createElement("div"); bar.className="pick65-bar";
  bar.innerHTML=`<span class="pin">📍</span>${E(M("지금 있는 곳을 지도에서 눌러 주세요","Tap where you are on the map","在地图上点你现在的位置","今いる場所を地図でタップ"))}<button type="button">${E(M("취소","Cancel","取消","キャンセル"))}</button>`;
  bar.querySelector("button").onclick=stopPick; wrap.appendChild(bar);
}
box.addEventListener("click",e=>{ if(e.target.closest(".loc65-fix")){ picking?stopPick():startPick(); } });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&picking) stopPick(); });
/* '내 위치 찾기'를 다시 누르면 GPS로 돌아감 */
const lm=$("locate-me"); if(lm) lm.addEventListener("click",()=>{ manual=false; tipOff=false; setTimeout(paintLoc,50); },true);
document.addEventListener("myloc",()=>setTimeout(paintLoc,30));
setInterval(()=>{ const mv=$("map-view"); if(mv&&!mv.hidden) paintLoc(); },2000);

/* ---------- 2) 추천 경로 ---------- */
const g=$("route-guide");
const kindIc=t=>/점심|저녁|아침|식사|Lunch|Dinner|Breakfast|Meal|餐|食/.test(t)?"🍽️":/카페|Cafe|Café|咖啡|カフェ/.test(t)?"☕":/숙소|Stay|Hotel|住|宿/.test(t)?"🛏️":"📍";
let coachOff=(()=>{ try{ return localStorage.getItem("adg-coach65")==="1"; }catch(e){ return false; } })();
let lastW=null;
function deco(){
  return;   /* v72: 오늘의 여정 카드 뺌(다음 갈 곳 줄·목록과 겹침) */
  const ws=document.querySelector(".map-workspace"); const w=ws?getComputedStyle(ws).gridTemplateColumns:""; if(w!==lastW){ lastW=w; const m=window.ADG_LOC&&window.ADG_LOC.map(); if(m) setTimeout(()=>m.invalidateSize(),60); }
  const tl=g.querySelector("ol.tl"); if(!tl){ const o=g.querySelector(".rg65"); if(o) o.remove(); return; }
  const items=[...tl.children]; let html="", n=0, dn=0, dayN=0;
  items.forEach(li=>{
    if(li.classList.contains("tl-day")){ if(tl.querySelectorAll(".tl-day").length>1){ dayN++; html+=`<li class="d65"><span>${E(M(`${dayN}일차`,`Day ${dayN}`,`第${dayN}天`,`${dayN}日目`))}</span></li>`; } return; }
    if(!li.classList.contains("tl-stop")) return;
    n++; const done=li.classList.contains("done")||li.classList.contains("past"), now=li.classList.contains("now"); if(done) dn++;
    const name=(li.querySelector(".rg-name")||li.querySelector(".tl-row b")||{}).textContent||"", sub=(li.querySelector(".rg-sub")||li.querySelector(".tl-row small")||{}).textContent||"";
    const j=li.querySelector("[data-rg-jump]");
    html+=`<li class="${done?"done":now?"now":""}"><button type="button" data-rg65="${n-1}" ${j?`data-j="${j.dataset.rgJump}"`:""} title="${E(name)}">${done?"✓":kindIc(sub)}</button><small>${E(name)}</small></li>`;
  });
  let top=g.querySelector(".rg65");
  const sig=html+"|"+coachOff+"|"+state.lang;
  if(top&&top.dataset.sig===sig) return;
  if(!top){ top=document.createElement("div"); top.className="rg65"; tl.parentNode.insertBefore(top, g.querySelector(".late58")||tl); }
  top.dataset.sig=sig;
  const pct=n?Math.round(dn/n*100):0;
  top.innerHTML=`<div class="rg65-head"><b>🧭 ${E(M("오늘의 여정","Today's journey","今日行程","今日の旅"))}</b><span><em>${dn}</em> / ${n} ${E(M("곳 다녀옴","visited","处已到","か所 到着"))}</span></div>
    <div class="rg65-prog"><i style="width:0%"></i></div><ol class="rg65-steps">${html}</ol>
    ${coachOff?"":`<div class="rg65-coach"><div><em>🔢</em>${E(M("지도 번호 = 가는 순서","Map numbers = order","地图编号 = 顺序","地図の番号 = 順番"))}</div><div><em>▶️</em>${E(M("주황 버튼으로 길 안내","Orange button = directions","橙色按钮 = 导航","オレンジのボタンで案内"))}</div><div><em>✅</em>${E(M("도착하면 ‘도착했어요’","Tap “I'm here” on arrival","到达后点“已到达”","着いたら「到着」"))}</div><button type="button" data-coach65>${E(M("알겠어요, 닫기","Got it","知道了","わかった"))}</button></div>`}`;
  requestAnimationFrame(()=>{ const i=top.querySelector(".rg65-prog i"); if(i) i.style.width=pct+"%"; });
  const nl=top.querySelector(".rg65-steps li.now"); if(nl) nl.scrollIntoView({block:"nearest",inline:"center"});
  const leg=g.querySelector(".tl-stop.now .rg-leg"); if(leg) leg.dataset.next=M("지금 갈 곳 · NEXT","NEXT STOP","下一站 · NEXT","次の行き先 · NEXT");
}
if(g){
  g.addEventListener("click",e=>{
    if(e.target.closest("[data-coach65]")){ coachOff=true; try{ localStorage.setItem("adg-coach65","1"); }catch(_){} deco(); return; }
    const b=e.target.closest("[data-rg65]"); if(!b) return;
    if(b.dataset.j!=null){ const t=g.querySelector(`.tl [data-rg-jump="${b.dataset.j}"]`); if(t) t.click(); }
    else { const c=g.querySelector(".tl-stop.now"); if(c) c.scrollIntoView({block:"nearest",behavior:"smooth"}); }
  });
  new MutationObserver(()=>{ try{ deco(); }catch(err){ console.error(err); } }).observe(g,{childList:true,subtree:true,attributes:true,attributeFilter:["hidden","class"]});
  deco();
}
})();
