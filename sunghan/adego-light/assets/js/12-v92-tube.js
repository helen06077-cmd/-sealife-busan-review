/* ===== v92 튜브 던지기 (여행 기록장 '미니게임' 탭) =====
   - 해운대 바다에 둥둥 떠 있는 버터 · 해리 · 나루에게 튜브를 던진다. 한 판에 튜브 5개.
   - 누르고 있으면 힘 막대가 오르내리고, 손을 떼면 던진다. 좌우는 누른 곳(또는 ← →)으로 조준한다. 스페이스바로도 던질 수 있다.
   - 가까운 친구 1점 · 중간 2점 · 먼 친구 3점. 최고 점수만 이 브라우저에 남긴다(localStorage busanTubeBest).
   - ADG_GAMES가 '미니게임' 탭 안에서 숨은그림찾기(ADG_HG)와 이 게임 중 하나를 그린다 */
(function(){
  const BKEY="busanTubeBest", TUBES=5, HZ=150, NEAR=425, FAR=175, OX=400, OY=452;
  const TG=[ /* 캐릭터 · 물 위 y · 가운데 x · 흔들림 폭 · 빠르기 · 점수 */
    {k:"pado-hum",  y:345, x:400, a:150, s:0.55,p:1},
    {k:"morae-wave",y:268, x:400, a:180, s:0.8, p:2},
    {k:"komi-wave", y:205, x:400, a:210, s:1.05,p:3}];
  if(typeof I18N_X!=="undefined") Object.assign(I18N_X,{
    "Mini games":["小游戏","ミニゲーム"],
    "Take a short break by the Busan sea. Pick a game!":["在釜山海边休息一下，选个游戏吧！","釜山の海でひと休み。ゲームを選んでね！"],
    "Tube toss":["扔泳圈","浮き輪なげ"],
    "Toss tubes to Butter, Haeri and Naru floating in the sea! Hold to charge, release to throw. Farther friends score more.":["把泳圈扔给在海上漂着的黄油、海莉和娜鲁！按住蓄力，松开就扔。越远的朋友分越高。","海にぷかぷか浮かぶバター・ヘリ・ナルに浮き輪を投げよう！長押しでパワーをため、離すと投げます。遠い友だちほど高得点。"],
    "Score":["得分","スコア"],"Tubes":["泳圈","浮き輪"],
    "Plop!":["套中！","スポッ！"],"Splash!":["扑通！","ザブン！"],"Plop! The tube landed":["套中了！泳圈进去了","スポッ！浮き輪が入った"],"Splash! Just missed":["扑通！差一点","ザブン！おしい"],"New best score!":["最高分！","ベストスコア更新！"],
    "Tap a spot and hold, then let go to throw":["点住一个地方，松开就扔","タップして長押し、離すと投げます"],
    "All tubes thrown!":["泳圈都扔完了！","浮き輪を投げ終わった！"],
    "Tube master!":["泳圈高手！","浮き輪名人！"],"Nice throwing!":["扔得不错！","ナイス！"],"Try throwing farther next time!":["下次扔远一点！","次はもっと遠くへ！"],
    "Beach tip: swim inside the flagged area, near the lifeguards.":["海滩小贴士：请在旗子标出的区域、救生员附近游泳。","ビーチのコツ：旗の内側、ライフガードの近くで泳ごう。"],
    "Tube toss game: friends floating in the sea at Haeundae":["扔泳圈游戏：海云台海上的朋友们","浮き輪なげ：海雲台の海に浮かぶ友だち"]
  });
  const LL=(ko,en)=>{ try{ return L(ko,en); }catch(e){ return ko; } };
  const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const sc=y=>0.38+0.62*Math.max(0,Math.min(1,(y-HZ)/(NEAR-HZ)));
  const st={left:TUBES, score:0, phase:"aim", aim:OX, pow:0, c0:0, fly:null, msg:"", best:false};
  const bestGet=()=>{ try{ const r=localStorage.getItem(BKEY); return r===null||isNaN(+r)?null:+r; }catch(e){ return null; } };
  const bestPut=v=>{ try{ localStorage.setItem(BKEY,String(v)); }catch(e){} };
  function reset(){ st.left=TUBES; st.score=0; st.phase="aim"; st.aim=OX; st.pow=0; st.fly=null; st.msg=""; st.best=false; }
  const ch=k=>{ try{ return (typeof CHAR!=="undefined"&&CHAR[k])||""; }catch(e){ return ""; } };
  const tube=(cls,extra)=>`<g class="${cls}" ${extra||""}><circle r="20" fill="none" stroke="#ff6a5a" stroke-width="11"/><circle r="20" fill="none" stroke="#fff" stroke-width="11" stroke-dasharray="10.5 10.5"/><circle r="25.5" fill="none" stroke="#c94a37" stroke-width="1" opacity=".5"/></g>`;
  function svg(){
    const tg=TG.map((t,i)=>{ const s=sc(t.y), w=74*s, u=ch(t.k);
      return `<g data-tti="${i}"><ellipse cx="0" cy="${4*s}" rx="${36*s}" ry="${9*s}" fill="#fff" opacity=".55"/>${u?`<image href="${u}" x="${-w/2}" y="${-w*0.82}" width="${w}" height="${w}"/>`:`<circle r="${22*s}" cy="${-18*s}" fill="#ffd76a"/>`}<path d="M${-38*s} ${4*s} q${9.5*s} ${-6*s} ${19*s} 0 t${19*s} 0 t${19*s} 0 t${19*s} 0" fill="none" stroke="#fff" stroke-width="${2.5*s}"/><text y="${-w*0.86}" text-anchor="middle" font-size="${15*s+4}" font-weight="700" fill="#c94a37" font-family="sans-serif">${t.p}</text></g>`; }).join("");
    const thrower=ch("morae-cheer");
    return `<svg viewBox="0 0 800 480" tabindex="0" role="img" aria-label="${esc(LL("튜브 던지기 게임: 해운대 바다에 떠 있는 친구들","Tube toss game: friends floating in the sea at Haeundae"))}" data-tts>
<defs><linearGradient id="tt92s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe6f0"/><stop offset="1" stop-color="#fff4c8"/></linearGradient>
<linearGradient id="tt92w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb5cf"/><stop offset="1" stop-color="#acdbe6"/></linearGradient></defs>
<rect width="800" height="${HZ}" fill="url(#tt92s)"/>
<circle cx="120" cy="60" r="26" fill="#ffd76a"/>
<g fill="#fff" opacity=".9"><ellipse cx="300" cy="48" rx="40" ry="12"/><ellipse cx="620" cy="70" rx="46" ry="13"/></g>
<path d="M520 ${HZ} V96 h22 V${HZ} M552 ${HZ} V80 h22 V${HZ} M584 ${HZ} V100 h22 V${HZ}" fill="#c4d3e2"/>
<path d="M0 ${HZ} L0 118 Q50 98 110 112 Q150 122 170 ${HZ}Z" fill="#8cc9a0"/>
<rect y="${HZ}" width="800" height="${NEAR-HZ+20}" fill="url(#tt92w)"/>
<g fill="none" stroke="#fff" stroke-width="2" opacity=".7"><path d="M60 180 q10-5 20 0 t20 0"/><path d="M520 170 q10-5 20 0 t20 0"/><path d="M250 230 q12-6 24 0 t24 0"/><path d="M640 250 q12-6 24 0 t24 0"/><path d="M90 300 q14-7 28 0 t28 0"/><path d="M560 330 q14-7 28 0 t28 0"/><path d="M300 390 q16-8 32 0 t32 0"/></g>
<g transform="translate(700 190)"><line x1="0" y1="0" x2="0" y2="-26" stroke="#8a6a50" stroke-width="2"/><path d="M0-26 l16 5 -16 5Z" fill="#ff6a5a"/><ellipse rx="8" ry="3" fill="#ffd76a"/></g>
<g data-ttg>${tg}</g>
<g data-ttsplash></g>
<path d="M0 ${NEAR+12} Q200 ${NEAR} 400 ${NEAR+10} T800 ${NEAR+4} V480 H0Z" fill="#ffe7ad"/>
<path d="M0 ${NEAR+12} Q200 ${NEAR} 400 ${NEAR+10} T800 ${NEAR+4}" fill="none" stroke="#fff" stroke-width="6" opacity=".9"/>
${thrower?`<image href="${thrower}" x="300" y="398" width="76" height="76"/>`:""}
<line data-ttaim x1="${OX}" y1="${OY}" x2="${OX}" y2="300" stroke="#c94a37" stroke-width="2.5" stroke-dasharray="6 6" opacity=".55"/>
<circle data-tttarget r="10" fill="none" stroke="#c94a37" stroke-width="2" opacity="0"/>
${tube("tt92-hand",`data-tthand transform="translate(${OX} ${OY})"`)}
${tube("tt92-fly",`data-ttfly transform="translate(-99 -99)" opacity="0"`)}
<g transform="translate(756 300)"><rect x="-10" y="0" width="20" height="150" rx="10" fill="#fff" stroke="#9cc9e0" stroke-width="2"/><rect data-ttpow x="-7" y="147" width="14" height="0" rx="7" fill="#ff6a5a"/><text x="0" y="-8" text-anchor="middle" font-size="12" font-weight="700" fill="#2a7fb0" font-family="sans-serif">POWER</text></g>
<text data-ttpop x="400" y="120" text-anchor="middle" font-size="30" font-weight="700" fill="#c94a37" font-family="sans-serif" opacity="0"></text>
</svg>`;
  }
  function doneHtml(){
    if(st.phase!=="over") return "";
    const b=bestGet(), r=st.score>=10?LL("튜브 장인!","Tube master!"):st.score>=5?LL("잘 던졌어요!","Nice throwing!"):LL("다음엔 더 멀리 던져 봐요!","Try throwing farther next time!");
    return `<div class="tt92-done" role="status"><h4>🛟 ${esc(LL("튜브를 다 던졌어요!","All tubes thrown!"))}</h4>
      <p>${esc(LL("점수","Score"))} <b>${st.score}</b> / ${TUBES*3} · ${esc(r)}</p>
      <p>${st.best?esc(LL("최고 점수예요!","New best score!")):b!==null?`${esc(LL("최고 기록","Best"))} ${b}`:""}</p>
      <p>${esc(LL("해수욕장 팁: 깃발 안쪽, 안전요원 가까이에서 물놀이해요.","Beach tip: swim inside the flagged area, near the lifeguards."))}</p>
      <button type="button" class="tl37-b pri" data-ttact="again">${esc(LL("다시 하기","Start over"))}</button></div>`;
  }
  function html(){
    const b=bestGet();
    return `<div class="tt92" data-ttroot>
      <div class="tt92-bar"><span>${esc(LL("튜브","Tubes"))} <b class="tt92-left" data-ttleft>${"🛟".repeat(st.left)||"–"}</b></span><span>${esc(LL("점수","Score"))} <b data-ttscore>${st.score}</b></span>${b!==null?`<span>${esc(LL("최고 기록","Best"))} <b>${b}</b></span>`:""}
        <button type="button" class="tl37-b" data-ttact="again">${esc(LL("처음부터","Start over"))}</button></div>
      <div class="tt92-scene">${svg()}</div>
      <p class="tt92-tip" aria-live="polite" data-tttip>${esc(st.msg||LL("화면을 누른 채로 힘을 모으고, 손을 떼면 던져요 (← → 조준 · 스페이스바)","Tap a spot and hold, then let go to throw"))}</p>
      ${doneHtml()}
    </div>`;
  }
  let host=null, raf=0;
  const q=s=>host&&host.querySelector(s);
  function rerender(){ const r=q("[data-ttroot]"); if(!r) return; const w=document.createElement("div"); w.innerHTML=html(); r.replaceWith(w.firstElementChild); start(); }
  function tpos(i,t){ const g=TG[i]; return {x:g.x+g.a*Math.sin(t*g.s+i*2.1), y:g.y+Math.sin(t*2.4+i)*3*sc(g.y)}; }
  const landY=p=>NEAR-p*(NEAR-FAR);
  function say(m){ st.msg=m; const t=q("[data-tttip]"); if(t) t.textContent=m; }
  function pop(txt,x,y){ const p=q("[data-ttpop]"); if(!p) return; p.textContent=txt; p.setAttribute("x",x); p.setAttribute("y",Math.max(40,y-40)); p.setAttribute("opacity","1"); p.dataset.t=performance.now(); }
  function splash(x,y){ const g=q("[data-ttsplash]"); if(!g) return; const s=sc(y), e=document.createElementNS("http://www.w3.org/2000/svg","g");
    e.innerHTML=`<ellipse cx="${x}" cy="${y}" rx="${30*s}" ry="${8*s}" fill="none" stroke="#fff" stroke-width="3"/><path d="M${x-12*s} ${y} l-6 ${-14*s} M${x} ${y-2} l0 ${-18*s} M${x+12*s} ${y} l6 ${-14*s}" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`;
    g.appendChild(e); setTimeout(()=>e.remove(),700); }
  function loop(ts){
    const svgEl=q("svg[data-tts]"); if(!svgEl||!svgEl.isConnected){ raf=0; return; }
    const t=ts/1000;
    TG.forEach((g,i)=>{ const p=tpos(i,t), s=sc(g.y), el=q(`[data-tti="${i}"]`); if(el) el.setAttribute("transform",`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`); });
    if(st.phase==="charge"){ const k=((ts-st.c0)/1100)%2; st.pow=k<1?k:2-k; }
    const pw=q("[data-ttpow]"); if(pw){ const h=st.phase==="charge"?st.pow*144:0; pw.setAttribute("height",h.toFixed(1)); pw.setAttribute("y",(147-h).toFixed(1)); }
    const ly=landY(st.phase==="charge"?st.pow:0.5), aim=q("[data-ttaim]"), tgt=q("[data-tttarget]");
    if(aim){ aim.setAttribute("x2",st.aim.toFixed(1)); aim.setAttribute("y2",ly.toFixed(1)); aim.setAttribute("opacity",st.phase==="aim"||st.phase==="charge"?".55":"0"); }
    if(tgt){ tgt.setAttribute("cx",st.aim.toFixed(1)); tgt.setAttribute("cy",ly.toFixed(1)); tgt.setAttribute("r",(14*sc(ly)).toFixed(1)); tgt.setAttribute("opacity",st.phase==="charge"?".8":"0"); }
    const hand=q("[data-tthand]"); if(hand) hand.setAttribute("opacity",st.phase==="aim"||st.phase==="charge"?"1":"0");
    const fly=q("[data-ttfly]");
    if(st.fly&&fly){ const f=st.fly, p=Math.min(1,(ts-f.t0)/600), x=f.x0+(f.x1-f.x0)*p, y=f.y0+(f.y1-f.y0)*p-Math.sin(p*Math.PI)*(70+150*f.pow), s=1+(sc(f.y1)-1)*p;
      fly.setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${s.toFixed(3)}) rotate(${(p*300).toFixed(0)})`); fly.setAttribute("opacity","1");
      if(p>=1) land(t,fly); }
    else if(st.hitI!=null&&fly){ const p=tpos(st.hitI,t); fly.setAttribute("transform",`translate(${p.x.toFixed(1)} ${(p.y-4*sc(TG[st.hitI].y)).toFixed(1)}) scale(${sc(TG[st.hitI].y).toFixed(3)})`); }
    const pp=q("[data-ttpop]"); if(pp&&pp.dataset.t){ const a=(ts-+pp.dataset.t)/900; if(a>=1){ pp.setAttribute("opacity","0"); delete pp.dataset.t; } else pp.setAttribute("opacity",(1-a).toFixed(2)); }
    raf=requestAnimationFrame(loop);
  }
  function land(t,fly){
    const f=st.fly; st.fly=null; let hit=-1;
    TG.forEach((g,i)=>{ const p=tpos(i,t), s=sc(g.y); if(Math.abs(p.x-f.x1)<50*s&&Math.abs(p.y-f.y1)<44*s&&(hit<0||TG[i].p>TG[hit].p)) hit=i; });
    st.left--;
    if(hit>=0){ st.score+=TG[hit].p; st.hitI=hit; const p=tpos(hit,t); pop(`${LL("쏙!","Plop!")} +${TG[hit].p}`,p.x,p.y-60*sc(TG[hit].y)); say(`🛟 ${LL("쏙! 튜브가 들어갔어요","Plop! The tube landed")} +${TG[hit].p}`); }
    else { fly.setAttribute("opacity","0"); splash(f.x1,f.y1); pop(LL("풍덩!","Splash!"),f.x1,f.y1); say(LL("풍덩! 아깝게 빗나갔어요","Splash! Just missed")); }
    const sEl=q("[data-ttscore]"); if(sEl) sEl.textContent=st.score;
    const lEl=q("[data-ttleft]"); if(lEl) lEl.textContent="🛟".repeat(st.left)||"–";
    setTimeout(()=>{ st.hitI=null; const fl=q("[data-ttfly]"); if(fl) fl.setAttribute("opacity","0");
      if(st.left<=0){ st.phase="over"; const b=bestGet(); if(b===null||st.score>b){ bestPut(st.score); st.best=true; } rerender(); }
      else st.phase="aim"; }, hit>=0?900:500);
  }
  function svgX(e){ const s=q("svg[data-tts]"); const p=s.createSVGPoint(); p.x=e.clientX; p.y=e.clientY; const m=s.getScreenCTM(); return m?Math.max(40,Math.min(740,p.matrixTransform(m.inverse()).x)):st.aim; }
  function charge(){ if(st.phase!=="aim") return; st.phase="charge"; st.c0=performance.now(); }
  function release(){ if(st.phase!=="charge") return; st.phase="fly"; st.fly={x0:OX,y0:OY,x1:st.aim,y1:landY(st.pow),pow:st.pow,t0:performance.now()}; }
  function onDown(e){ const s=e.target.closest("svg[data-tts]"); if(!s||!host.contains(s)) return; if(e.button>0) return; e.preventDefault(); try{ s.setPointerCapture(e.pointerId); }catch(_){} s.focus({preventScroll:true}); st.aim=svgX(e); charge(); }
  function onMove(e){ if(!e.target.closest||!e.target.closest("svg[data-tts]")) return; if(st.phase==="aim"||st.phase==="charge") st.aim=svgX(e); }
  function onUp(e){ if(!e.target.closest||!e.target.closest("svg[data-tts]")) return; release(); }
  function onKey(e){ if(!e.target.matches||!e.target.matches("svg[data-tts]")) return;
    if(e.type==="keydown"){ if(e.key==="ArrowLeft"||e.key==="ArrowRight"){ e.preventDefault(); if(st.phase==="aim"||st.phase==="charge") st.aim=Math.max(40,Math.min(740,st.aim+(e.key==="ArrowLeft"?-25:25))); }
      else if((e.key===" "||e.key==="Enter")&&!e.repeat){ e.preventDefault(); charge(); } }
    else if(e.key===" "||e.key==="Enter"){ e.preventDefault(); release(); } }
  function onClick(e){ const a=e.target.closest("[data-ttact]"); if(a&&host.contains(a)&&a.dataset.ttact==="again"){ reset(); rerender(); } }
  function start(){ if(!raf) raf=requestAnimationFrame(loop); }
  function mount(root){
    if(host!==root){ if(host){ ["pointerdown","pointermove","pointerup","pointercancel"].forEach((n,i)=>host.removeEventListener(n,[onDown,onMove,onUp,onUp][i])); host.removeEventListener("keydown",onKey); host.removeEventListener("keyup",onKey); host.removeEventListener("click",onClick); }
      host=root; host.addEventListener("pointerdown",onDown); host.addEventListener("pointermove",onMove); host.addEventListener("pointerup",onUp); host.addEventListener("pointercancel",onUp);
      host.addEventListener("keydown",onKey); host.addEventListener("keyup",onKey); host.addEventListener("click",onClick); }
    if(st.phase==="charge"||st.phase==="fly"){ st.phase=st.left>0?"aim":"over"; st.fly=null; }
    start();
  }
  window.ADG_TT={html,mount,reset};

  /* 미니게임 탭: 게임 고르기 버튼 + 고른 게임 */
  let cur="hg";
  const GAMES=[["hg","🧳",["숨은그림찾기","Hidden objects"]],["tt","🛟",["튜브 던지기","Tube toss"]]];
  const G=()=>cur==="tt"?window.ADG_TT:window.ADG_HG;
  function gHtml(){ return `<div class="gm92" data-gmroot><div class="gm92-pick" role="group" aria-label="${esc(LL("미니게임","Mini games"))}">${GAMES.map(g=>`<button type="button" data-gm="${g[0]}" aria-pressed="${cur===g[0]}">${g[1]} ${esc(LL(g[2][0],g[2][1]))}</button>`).join("")}</div>
    <p class="cy53-lede" style="margin:4px 0">${esc(cur==="tt"?LL("바다에 둥둥 떠 있는 버터 · 해리 · 나루에게 튜브를 던져 주세요! 누르고 있으면 힘이 모이고, 손을 떼면 던져요. 멀리 있는 친구일수록 점수가 높아요.","Toss tubes to Butter, Haeri and Naru floating in the sea! Hold to charge, release to throw. Farther friends score more."):LL("해운대 해변 그림 속에 뚜벅이 여행 준비물 6개가 숨어 있어요. 찾아서 여행가방을 채워 보세요!","Six travel must-haves are hidden in this Haeundae Beach picture. Tap them to pack your suitcase!"))}</p>
    ${G().html()}</div>`; }
  let gHost=null;
  function gMount(root){ if(gHost!==root){ gHost=root; root.addEventListener("click",e=>{ const b=e.target.closest("[data-gm]"); if(!b||!root.contains(b)) return; cur=b.dataset.gm; const r=root.querySelector("[data-gmroot]"); if(!r) return; const w=document.createElement("div"); w.innerHTML=gHtml(); r.replaceWith(w.firstElementChild); G().mount(root); const nb=root.querySelector(`[data-gm="${cur}"]`); if(nb) nb.focus(); }); }
    G().mount(root); }
  window.ADG_GAMES={html:gHtml,mount:gMount};
})();
