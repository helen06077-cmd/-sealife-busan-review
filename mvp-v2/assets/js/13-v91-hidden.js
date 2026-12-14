/* ===== v91 숨은그림찾기 (여행 기록장 '숨은그림' 탭) =====
   - 그림은 코드로 그린 SVG 한 장(해운대 해변). 외부 파일 · 서버 · 위치 정보를 쓰지 않는다.
   - 숨은 물건 6개 = 뚜벅이 여행 준비물. 찾으면 여행가방 칸이 채워지고 팁 한 줄이 나온다.
   - 최고 기록(초)만 이 브라우저에 남긴다(localStorage busanHiddenBest). 힌트를 쓴 판은 최고 기록에 넣지 않는다.
   - v37-triplog의 paint()가 view==="game"일 때 ADG_HG.html()을 그리고 ADG_HG.mount()를 부른다 */
(function(){
  const BKEY="busanHiddenBest";
  const ITEMS=[
    {id:"map", ic:"🗺️", ko:"지하철 노선도", en:"Subway map", x:243, y:118,
     tko:"노선도 연을 찾았어요! 어데GO는 하루 지하철을 3번까지만 타도록 경로를 짜요.",
     ten:"Found the subway-map kite! Ade-GO plans routes with at most 3 subway rides a day."},
    {id:"water", ic:"💧", ko:"생수", en:"Water", x:612, y:297,
     tko:"생수 찾았다! 이기대 해안 산책로처럼 오래 걷는 길에선 물을 꼭 챙겨요.",
     ten:"Water found! Bring some for long walks like the Igidae coastal trail."},
    {id:"umb", ic:"☂️", ko:"우산", en:"Umbrella", x:716, y:404,
     tko:"우산 찾았다! 비 오는 날 주차장에서 본관까지 비 맞으며 걸었다는 후기가 있었어요.",
     ten:"Umbrella found! Reviews mention walking to the entrance in the rain."},
    {id:"bat", ic:"🔋", ko:"보조배터리", en:"Power bank", x:157, y:404,
     tko:"보조배터리 찾았다! 지도를 켜 두고 하루 종일 걸으면 배터리가 금방 닳아요.",
     ten:"Power bank found! Following the map all day drains your phone fast."},
    {id:"sun", ic:"🧴", ko:"선크림", en:"Sunscreen", x:481, y:427,
     tko:"선크림 찾았다! 해변 산책길은 그늘이 적어요.",
     ten:"Sunscreen found! Beach walks have little shade."},
    {id:"shoe", ic:"👟", ko:"운동화", en:"Sneakers", x:288, y:452,
     tko:"운동화 찾았다! 계단이 많은 길도 있으니 편한 신발이 최고예요.",
     ten:"Sneakers found! Some trails have lots of stairs, so comfy shoes win."}
  ];
  if(typeof I18N_X!=="undefined") Object.assign(I18N_X,{
    "Hidden objects":["找找看","かくれんぼ探し"],
    "Pack your bag":["装行李","旅じたく"],
    "Six travel must-haves are hidden in this Haeundae Beach picture. Tap them to pack your suitcase!":["海云台海滩的画里藏着6件旅行必备品。点一点，把行李箱装满吧！","海雲台ビーチの絵に旅の持ち物が6つ隠れています。タップしてスーツケースに詰めよう！"],
    "Suitcase":["行李箱","スーツケース"],"Time":["时间","タイム"],"Misses":["点错","ミス"],"Hint":["提示","ヒント"],"Best":["最佳","ベスト"],
    "Start over":["重新开始","最初から"],"Packing done!":["行李装好啦！","旅じたく完了！"],
    "New best time!":["新纪录！","ベスト更新！"],"Hints used, so this round isn't counted as a best time.":["用了提示，这一局不计入最佳纪录。","ヒントを使ったので、この回はベスト記録に入りません。"],
    "Not there. Look again!":["不在这里，再找找！","そこじゃないよ。もう一度！"],
    "Look around the glowing circle":["看看发光的圆圈附近","光った丸のあたりを見てね"],
    "Haeundae Beach scene for the hidden-object game":["海云台海滩找东西游戏画面","海雲台ビーチのかくれんぼ探しの絵"],
    "Subway map":["地铁线路图","地下鉄路線図"],"Water":["矿泉水","水"],"Umbrella":["雨伞","傘"],"Power bank":["充电宝","モバイルバッテリー"],"Sunscreen":["防晒霜","日焼け止め"],"Sneakers":["运动鞋","スニーカー"],
    "Found the subway-map kite! Ade-GO plans routes with at most 3 subway rides a day.":["找到线路图风筝了！Ade-GO 规划路线时每天最多坐3次地铁。","路線図の凧を見つけた！Ade-GOは地下鉄が1日3回までのルートを作ります。"],
    "Water found! Bring some for long walks like the Igidae coastal trail.":["找到矿泉水了！像二妓台海岸步道这样长距离步行，一定要带水。","水を見つけた！二妓台の海岸遊歩道のような長い道には水を持って行こう。"],
    "Umbrella found! Reviews mention walking to the entrance in the rain.":["找到雨伞了！有评论说下雨天要淋着雨走到入口。","傘を見つけた！雨の日に入口まで濡れて歩いたという口コミがありました。"],
    "Power bank found! Following the map all day drains your phone fast.":["找到充电宝了！一整天开着地图走路，手机很快没电。","モバイルバッテリーを見つけた！一日中地図を見て歩くと電池がすぐ減ります。"],
    "Sunscreen found! Beach walks have little shade.":["找到防晒霜了！海边步道几乎没有树荫。","日焼け止めを見つけた！海辺の道は日陰が少ないよ。"],
    "Sneakers found! Some trails have lots of stairs, so comfy shoes win.":["找到运动鞋了！有的路台阶很多，穿舒服的鞋最好。","スニーカーを見つけた！階段の多い道もあるので歩きやすい靴が一番。"]
  });
  const LL=(ko,en)=>{ try{ return L(ko,en); }catch(e){ return ko; } };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const st={found:[], misses:0, hints:0, t0:0, t1:0, tip:"", best:false};
  const bestGet=()=>{ try{ const r=localStorage.getItem(BKEY); return r===null||isNaN(+r)?null:+r; }catch(e){ return null; } };
  const bestPut=v=>{ try{ localStorage.setItem(BKEY,String(v)); }catch(e){} };
  const secs=()=>st.t0?Math.floor(((st.t1||Date.now())-st.t0)/1000):0;
  const mmss=n=>`${Math.floor(n/60)}:${String(n%60).padStart(2,"0")}`;
  const done=()=>st.found.length===ITEMS.length;
  function reset(){ st.found=[]; st.misses=0; st.hints=0; st.t0=0; st.t1=0; st.tip=""; st.best=false; }

  /* 물건 그림: 그림과 비슷한 색으로 숨긴다. 각 물건 둘레에 누르기 쉬운 투명 원(r=26)을 둔다 */
  const ART={
    map:`<g transform="translate(243 118) rotate(-12)"><path d="M0-17 L13 0 L0 17 L-13 0Z" fill="#fffdf5" stroke="#c9b48a" stroke-width="1.2"/><path d="M-9-3 L9-3" stroke="#F06A00" stroke-width="2.2"/><path d="M-5 5 L6-8" stroke="#81BF48" stroke-width="2.2"/><path d="M-7 6 L8 4" stroke="#BB8C00" stroke-width="2.2"/><circle cx="0" cy="-3" r="1.8" fill="#fff" stroke="#555" stroke-width=".8"/></g><path d="M243 135 Q255 190 236 250" fill="none" stroke="#b9a37a" stroke-width="1" stroke-dasharray="3 3"/>`,
    water:`<g transform="translate(612 297) rotate(-68)"><rect x="-6" y="-14" width="12" height="25" rx="4" fill="#cfeef5" stroke="#9fd3e0" stroke-width="1"/><rect x="-3.5" y="-19" width="7" height="5" rx="1.5" fill="#f4fbfd" stroke="#9fd3e0" stroke-width=".8"/><rect x="-6" y="-3" width="12" height="6" fill="#acdbe6"/></g>`,
    umb:`<g transform="translate(716 404) rotate(18)"><path d="M0-26 L6 10 L-6 10Z" fill="#f7a08c"/><path d="M0-26 L2 10 L-2 10Z" fill="#fff" opacity=".85"/><path d="M0 10 L0 20 Q0 26 -5 25" fill="none" stroke="#8a6a50" stroke-width="2.4" stroke-linecap="round"/><path d="M0-26 L0-31" stroke="#8a6a50" stroke-width="1.8"/></g>`,
    bat:`<g transform="translate(157 404) rotate(8)"><rect x="-12" y="-7" width="24" height="14" rx="3.5" fill="#9fe3cb" stroke="#7cc9ae" stroke-width="1"/><circle cx="5" cy="0" r="1.3" fill="#fff"/><circle cx="8.5" cy="0" r="1.3" fill="#fff"/><rect x="-14" y="-2" width="2" height="4" fill="#7cc9ae"/></g>`,
    sun:`<g transform="translate(481 427) rotate(-28)"><path d="M-6-14 L6-14 L5 10 L-5 10Z" fill="#f6cf7f" stroke="#dcae5d" stroke-width="1"/><rect x="-4" y="10" width="8" height="5" rx="1" fill="#f19a5b"/><circle cx="0" cy="-4" r="3" fill="#f19a5b" opacity=".8"/></g>`,
    shoe:`<g transform="translate(288 452) rotate(-6)"><path d="M-15 4 Q-15-6 -6-7 L2-6 Q6-1 14 1 Q17 3 16 7 L-15 7Z" fill="#e2d6fa" stroke="#b9a6e6" stroke-width="1"/><path d="M-15 7 L16 7" stroke="#fff" stroke-width="2.4"/><path d="M-4-5 L-1 0 M0-5 L3 0" stroke="#b9a6e6" stroke-width="1"/></g>`
  };
  function scene(){
    const ch=k=>{ try{ return (typeof CHAR!=="undefined"&&CHAR[k])||""; }catch(e){ return ""; } };
    const pic=(k,x,y,w)=>{ const u=ch(k); return u?`<image href="${u}" x="${x}" y="${y}" width="${w}" height="${w}" preserveAspectRatio="xMidYMid meet"/>`:""; };
    const win=(x,y,w,h,c)=>{ let s=""; for(let yy=y+8; yy<230-8; yy+=12) for(let xx=x+5; xx<x+w-6; xx+=10) s+=`<rect x="${xx}" y="${yy}" width="5" height="6" fill="${c}"/>`; return s; };
    const bld=[[222,170,34,"#cfdbe7"],[258,150,26,"#bccddd"],[286,182,40,"#d9e2ec"],[330,140,30,"#c4d3e2"],[364,165,44,"#d3dee9"],[412,120,28,"#bfcfdf"],[444,175,46,"#dbe4ed"],[494,150,36,"#c8d6e4"],[534,185,22,"#d6e0ea"]];
    const parasol=(x,y,a,b)=>`<line x1="${x}" y1="${y}" x2="${x+6}" y2="${y+72}" stroke="#8a6a50" stroke-width="3"/><path d="M${x-44} ${y+6} Q${x} ${y-34} ${x+44} ${y+6}Z" fill="${a}"/><path d="M${x-22} ${y-12} Q${x-8} ${y-22} ${x} ${y-14} L${x} ${y+6} L${x-26} ${y+6}Z" fill="${b}"/><path d="M${x+14} ${y-15} Q${x+28} ${y-12} ${x+36} ${y} L${x+22} ${y+6} L${x+10} ${y+6}Z" fill="${b}"/>`;
    const shell=(x,y,r)=>`<path transform="translate(${x} ${y}) rotate(${r})" d="M-6 3 Q0-9 6 3Z" fill="#ffd8cf" stroke="#e8a99a" stroke-width=".8"/>`;
    const star=(x,y)=>`<path transform="translate(${x} ${y})" d="M0-8 L2.4-2.4 8-2 3.6 1.8 5 8 0 4.6 -5 8 -3.6 1.8 -8-2 -2.4-2.4Z" fill="#f7a08c"/>`;
    const items=ITEMS.map(it=>`<g class="hg91-it${st.found.includes(it.id)?" found":""}" data-hg="${it.id}">${ART[it.id]}<circle class="hg91-hit" cx="${it.x}" cy="${it.y}" r="26" fill="transparent"/><circle class="hg91-ring" cx="${it.x}" cy="${it.y}" r="24"/></g>`).join("");
    return `<svg viewBox="0 0 800 480" role="img" aria-label="${esc(LL("해운대 해변 숨은그림찾기 그림","Haeundae Beach scene for the hidden-object game"))}" data-hgs>
<defs><linearGradient id="hg91sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6f0"/><stop offset="1" stop-color="#fff4c8"/></linearGradient></defs>
<rect width="800" height="240" fill="url(#hg91sky)"/>
<circle cx="690" cy="58" r="28" fill="#ffd76a"/>
<g fill="#fff" opacity=".9"><ellipse cx="120" cy="52" rx="44" ry="14"/><ellipse cx="146" cy="44" rx="26" ry="12"/><ellipse cx="390" cy="40" rx="38" ry="12"/><ellipse cx="566" cy="84" rx="40" ry="12"/></g>
<g transform="translate(330 70) rotate(10)"><path d="M0-20 L16 0 L0 20 L-16 0Z" fill="#ff9a85"/><path d="M0-20 L0 20 M-16 0 L16 0" stroke="#fff" stroke-width="1.5"/><path d="M0 20 q6 10 -2 18 q-6 8 2 16" fill="none" stroke="#ad92ec" stroke-width="2"/></g>
<path d="M330 90 Q350 170 372 248" fill="none" stroke="#b9a37a" stroke-width="1" stroke-dasharray="3 3"/>
<g fill="none" stroke="#5a4232" stroke-width="2" stroke-linecap="round"><path d="M180 108 q7-7 14 0 q7-7 14 0"/><path d="M208 90 q6-6 12 0 q6-6 12 0"/><path d="M470 128 q7-7 14 0 q7-7 14 0"/><path d="M276 150 q5-5 10 0 q5-5 10 0"/></g>
<path d="M0 238 L0 184 Q40 150 90 160 Q140 168 178 238Z" fill="#8cc9a0"/>
${[30,62,96,130].map((x,i)=>`<path d="M${x} ${180-i%2*8} l-10 26 h20Z" fill="#5fa77a"/>`).join("")}
${bld.map(b=>`<rect x="${b[0]}" y="${b[1]}" width="${b[2]}" height="${238-b[1]}" fill="${b[3]}"/>${win(b[0],b[1],b[2],238-b[1],"#eef4f9")}`).join("")}
${[[566,78],[596,62],[626,84]].map(t=>`<rect x="${t[0]}" y="${t[1]}" width="26" height="${238-t[1]}" fill="#aebfd1"/><path d="M${t[0]} ${t[1]} l13-14 13 14Z" fill="#aebfd1"/>${win(t[0],t[1],26,238-t[1],"#dde7f0")}`).join("")}
<rect y="232" width="800" height="70" fill="#acdbe6"/>
<rect y="232" width="800" height="8" fill="#5fb5cf"/>
<g fill="none" stroke="#fff" stroke-width="2" opacity=".8"><path d="M40 258 q10-6 20 0 t20 0"/><path d="M200 270 q10-6 20 0 t20 0"/><path d="M520 262 q10-6 20 0 t20 0"/><path d="M700 274 q10-6 20 0 t20 0"/><path d="M360 282 q10-6 20 0 t20 0"/></g>
<g transform="translate(420 252)"><path d="M-26 0 H26 L18 12 H-18Z" fill="#fff"/><rect x="-8" y="-12" width="16" height="12" fill="#ff9a85"/><path d="M0-12 V-30 L14-14Z" fill="#fff4c8"/></g>
<path d="M0 296 Q100 286 200 294 T400 292 T600 296 T800 290 V480 H0Z" fill="#ffe7ad"/>
<path d="M0 296 Q100 286 200 294 T400 292 T600 296 T800 290" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/>
<g fill="#f3d48f">${[[60,330],[240,360],[380,330],[520,470],[650,450],[760,380],[30,450],[440,360],[330,410],[600,350],[700,470],[180,470]].map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="2"/>`).join("")}</g>
<rect x="90" y="382" width="124" height="48" rx="4" fill="#c4f0e0"/>
<g stroke="#9fe3cb" stroke-width="5"><line x1="104" y1="382" x2="104" y2="430"/><line x1="128" y1="382" x2="128" y2="430"/><line x1="182" y1="382" x2="182" y2="430"/><line x1="200" y1="382" x2="200" y2="430"/></g>
<rect x="620" y="440" width="110" height="34" rx="4" fill="#fff0e3" transform="rotate(-4 675 457)"/>
${parasol(130,322,"#ff9a85","#fff")}
${parasol(352,318,"#5fb5cf","#fff4c8")}
${parasol(700,336,"#f7a08c","#fff")}
<g transform="translate(436 402)"><path d="M-38 30 V0 H-26 V-8 H-18 V0 H-6 V-18 H6 V0 H18 V-8 H26 V0 H38 V30Z" fill="#f2c879"/><rect x="-6" y="12" width="12" height="18" rx="6" fill="#d9a85a"/><path d="M0-18 V-34 L12-29 L0-25" fill="#ff9a85" stroke="#8a6a50" stroke-width="1"/></g>
<g transform="translate(392 446)"><path d="M-12-12 H12 L9 12 H-9Z" fill="#55c9a8"/><path d="M-12-12 Q0-28 12-12" fill="none" stroke="#2f8f76" stroke-width="2"/></g>
<g transform="translate(560 424)"><circle r="16" fill="#fff"/><path d="M-16 0 A16 16 0 0 1 0-16 V0Z" fill="#ff9a85"/><path d="M0 16 A16 16 0 0 1 -16 0 H0Z" fill="#ffd76a"/><path d="M16 0 A16 16 0 0 1 0 16 V0Z" fill="#5fb5cf"/></g>
<g fill="#e2d6fa" stroke="#b9a6e6" stroke-width="1"><ellipse cx="250" cy="446" rx="8" ry="15" transform="rotate(-20 250 446)"/><ellipse cx="266" cy="440" rx="8" ry="15" transform="rotate(-8 266 440)"/></g>
<path d="M246 438 l4 6 4-6 M262 432 l4 6 4-6" fill="none" stroke="#ad92ec" stroke-width="1.4"/>
${shell(72,360,-10)}${shell(470,470,20)}${shell(300,400,5)}${shell(752,452,-15)}${shell(612,384,10)}${star(222,468)}${star(520,384)}${star(46,404)}
<g transform="translate(770 410)"><line x1="0" y1="0" x2="0" y2="50" stroke="#8a6a50" stroke-width="3"/><rect x="-28" y="-18" width="56" height="20" rx="3" fill="#fff" stroke="#8a6a50" stroke-width="1.5"/><text x="0" y="-4" text-anchor="middle" font-size="10" font-weight="700" fill="#5a4232" font-family="sans-serif">해운대</text></g>
${pic("komi-cheer",168,298,66)}${pic("morae-wave",500,300,64)}${pic("pado-hum",612,388,58)}
${items}
<g data-hgfx></g>
</svg>`;
  }
  function bag(){
    return `<ul class="hg91-slots">${ITEMS.map(it=>{ const on=st.found.includes(it.id);
      return `<li class="${on?"on":""}"><span aria-hidden="true">${it.ic}</span>${esc(LL(it.ko,it.en))}<i class="tl51-sr">${on?" ✓":""}</i></li>`; }).join("")}</ul>`;
  }
  function doneHtml(){
    if(!done()) return "";
    const b=bestGet();
    return `<div class="hg91-done" role="status"><h4>🧳 ${esc(LL("짐 싸기 완료!","Packing done!"))}</h4>
      <p>${esc(LL("걸린 시간","Time"))} <b>${mmss(secs())}</b> · ${esc(LL("헛손질","Misses"))} ${st.misses} · ${esc(LL("힌트","Hint"))} ${st.hints}</p>
      <p>${st.best?esc(LL("최고 기록이에요!","New best time!")):st.hints?esc(LL("힌트를 써서 이번 판은 최고 기록에 넣지 않았어요.","Hints used, so this round isn't counted as a best time.")):(b!==null?`${esc(LL("최고 기록","Best"))} ${mmss(b)}`:"")}</p>
      <button type="button" class="tl37-b pri" data-hgact="again">${esc(LL("다시 하기","Start over"))}</button></div>`;
  }
  function html(){
    const b=bestGet();
    return `<div class="hg91" data-hgroot>
      <div class="hg91-bag"><span class="hg91-bagic" aria-hidden="true">🧳</span>${bag()}</div>
      <div class="hg91-bar"><span>⏱ ${esc(LL("시간","Time"))} <b data-hgtime>${mmss(secs())}</b></span><span>${esc(LL("헛손질","Misses"))} <b data-hgmiss>${st.misses}</b></span>${b!==null?`<span>${esc(LL("최고 기록","Best"))} <b>${mmss(b)}</b></span>`:""}
        <button type="button" class="tl37-b" data-hgact="hint"${done()?" disabled":""}>💡 ${esc(LL("힌트","Hint"))}</button><button type="button" class="tl37-b" data-hgact="again">${esc(LL("처음부터","Start over"))}</button></div>
      <div class="hg91-scene">${scene()}</div>
      <p class="hg91-tip" aria-live="polite" data-hgtip>${esc(st.tip)}</p>
      ${doneHtml()}
    </div>`;
  }
  let timer=0, host=null;
  function tick(){ const r=host&&host.querySelector("[data-hgtime]"); if(!r||!host.isConnected){ clearInterval(timer); timer=0; return; } r.textContent=mmss(secs()); }
  function rerender(){ const r=host&&host.querySelector("[data-hgroot]"); if(!r) return; const w=document.createElement("div"); w.innerHTML=html(); r.replaceWith(w.firstElementChild); }
  function svgPt(svg,e){ const p=svg.createSVGPoint(); p.x=e.clientX; p.y=e.clientY; const m=svg.getScreenCTM(); return m?p.matrixTransform(m.inverse()):{x:0,y:0}; }
  function onClick(e){
    const act=e.target.closest("[data-hgact]");
    if(act&&host.contains(act)){
      if(act.dataset.hgact==="again"){ reset(); rerender(); }
      else if(act.dataset.hgact==="hint"&&!done()){ const it=ITEMS.find(x=>!st.found.includes(x.id)); const g=host.querySelector(`[data-hg="${it.id}"]`);
        if(g){ st.hints++; if(!st.t0) st.t0=Date.now(); g.classList.remove("hint"); void g.getBBox(); g.classList.add("hint"); setTimeout(()=>g.classList.remove("hint"),1700);
          const t=host.querySelector("[data-hgtip]"); if(t) t.textContent=`💡 ${LL("반짝이는 동그라미 근처를 찾아보세요","Look around the glowing circle")}`; } }
      return;
    }
    const svg=e.target.closest("svg[data-hgs]"); if(!svg||!host.contains(svg)||done()) return;
    if(!st.t0) st.t0=Date.now();
    const g=e.target.closest("[data-hg]");
    if(g){ const id=g.dataset.hg; if(st.found.includes(id)) return;
      st.found.push(id); const it=ITEMS.find(x=>x.id===id); st.tip=`${it.ic} ${LL(it.tko,it.ten)}`;
      if(done()){ st.t1=Date.now(); const s=secs(), b=bestGet(); if(!st.hints&&(b===null||s<b)){ bestPut(s); st.best=true; } }
      rerender(); return; }
    st.misses++; const p=svgPt(svg,e), fx=svg.querySelector("[data-hgfx]");
    if(fx){ const t=document.createElementNS("http://www.w3.org/2000/svg","text"); t.setAttribute("x",p.x-7); t.setAttribute("y",p.y+8); t.setAttribute("class","hg91-miss"); t.textContent="✕"; fx.appendChild(t); setTimeout(()=>t.remove(),650); }
    const m=host.querySelector("[data-hgmiss]"); if(m) m.textContent=st.misses;
    const tp=host.querySelector("[data-hgtip]"); if(tp) tp.textContent=LL("거기엔 없어요. 다시 찾아보세요!","Not there. Look again!");
  }
  function mount(root){
    if(host!==root){ if(host) host.removeEventListener("click",onClick); host=root; host.addEventListener("click",onClick); }
    if(!timer) timer=setInterval(tick,1000);
  }
  window.ADG_HG={html,mount,reset};
})();
