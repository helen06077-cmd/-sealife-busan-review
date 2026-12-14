/* v42: 배경음악 — '시작하기'를 누르면 켜진다(브라우저는 누르기 전 소리 자동 재생을 막는다). CD를 누르면 끄고 켬. 끈 상태는 이 브라우저에 기억 */
(function(){
  const SRC="bgm/bgm.mp3", VOL=.35, KEY="adg-bgm";
  const LL=(ko,en)=>typeof L==="function"?L(ko,en):ko;
  const get=()=>{try{return localStorage.getItem(KEY);}catch(e){return null;}};
  const set=v=>{try{localStorage.setItem(KEY,v);}catch(e){}};
  const btn=document.createElement("button");
  btn.type="button";btn.id="bgm";btn.className="bgm";btn.hidden=true;btn.setAttribute("aria-pressed","false");
  btn.innerHTML='<span class="bgm-disc" aria-hidden="true"></span><span class="bgm-arm" aria-hidden="true"></span><span class="bgm-note" aria-hidden="true">♪</span><span class="bgm-note" aria-hidden="true">♫</span>';
  document.body.appendChild(btn);
  const a=new Audio();a.loop=true;a.preload="metadata";a.volume=0;
  a.addEventListener("loadedmetadata",()=>{btn.hidden=false;});
  a.addEventListener("error",()=>{btn.hidden=true;});
  a.src=SRC;
  let fade=0,resume=false;
  function label(){const on=btn.classList.contains("on");btn.setAttribute("aria-pressed",String(on));const t=on?LL("배경음악 끄기","Turn music off"):LL("배경음악 켜기","Turn music on");btn.setAttribute("aria-label",t);btn.title=t;}
  function ramp(to,done){cancelAnimationFrame(fade);const from=a.volume,t0=performance.now(),dur=900;const step=t=>{const k=Math.min(1,(t-t0)/dur);a.volume=from+(to-from)*k;if(k<1)fade=requestAnimationFrame(step);else if(done)done();};fade=requestAnimationFrame(step);}
  function play(){if(btn.hidden)return;a.play().then(()=>{btn.classList.add("on");label();ramp(VOL);}).catch(()=>{btn.classList.remove("on");label();});}
  function stop(){btn.classList.remove("on");label();ramp(0,()=>a.pause());}
  btn.addEventListener("click",()=>{if(btn.classList.contains("on")){stop();set("off");}else{set("on");play();}});
  document.getElementById("intro-start")?.addEventListener("click",()=>{if(get()!=="off"&&!btn.classList.contains("on"))play();});
  document.addEventListener("visibilitychange",()=>{if(document.hidden){resume=btn.classList.contains("on");if(resume)a.pause();}else if(resume){resume=false;a.play().catch(()=>{});}});
  new MutationObserver(label).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
  label();
})();
