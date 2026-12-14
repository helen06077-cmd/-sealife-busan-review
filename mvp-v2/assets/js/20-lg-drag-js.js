/* v51: 경로 조립 — ⠿ 손잡이를 끌어서 순서 바꾸기 (마우스·터치·펜 = Pointer Events, 키보드 = ↑↓)
   끄는 동안은 화면의 줄만 옮겨 보여 주고, 놓으면 파츠 목록(state.lego)을 그 순서로 바꾼 뒤 시각·이동을 다시 계산한다 */
(function(){
  let D=null;
  const rows=ol=>[...ol.querySelectorAll(":scope > li[data-pi]")];
  const reduce=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* from 자리 파츠를 '원래 번호가 beforePi인 파츠' 앞(없으면 맨 뒤)으로 옮긴다 */
  function move(di,from,beforePi){
    legoMark(di,L("순서를 바꿨어요","Changed the order"));
    const list=legoList(di); if(!list||!list[from]){ state.legoNote=null; return -1; }
    const before=beforePi==null?null:list[beforePi];
    const [pc]=list.splice(from,1);
    let to=before?list.indexOf(before):list.length; if(to<0) to=list.length;
    list.splice(to,0,pc); render(); return to;
  }
  function flash(di,to,focus){
    const h=document.querySelector(`[data-lg-drag][data-day="${di}"][data-i="${to}"]`); if(!h) return;
    const li=h.closest("li"); if(li){ li.classList.remove("lg-dropped"); void li.offsetWidth; li.classList.add("lg-dropped"); }
    if(focus) h.focus({preventScroll:true});
    const r=h.getBoundingClientRect(); if(r.top<60||r.bottom>innerHeight-60) h.scrollIntoView({block:"center",behavior:reduce()?"auto":"smooth"});
  }
  document.addEventListener("pointerdown",e=>{
    const h=e.target.closest("[data-lg-drag]"); if(!h||h.disabled||(e.pointerType==="mouse"&&e.button!==0)) return;
    const li=h.closest("li[data-pi]"), ol=li&&li.parentElement; if(!ol) return;
    e.preventDefault();
    D={h,li,ol,di:+h.dataset.day,from:+h.dataset.i,y0:e.clientY,y:e.clientY,moved:false,raf:0};
    try{ h.setPointerCapture(e.pointerId); }catch(_){}
  });
  function place(){
    if(!D) return;
    const y=D.y, others=rows(D.ol).filter(x=>x!==D.li);
    let before=null; for(const o of others){ const r=o.getBoundingClientRect(); if(y<r.top+r.height/2){ before=o; break; } }
    if(before){ if(D.li.nextElementSibling!==before) D.ol.insertBefore(D.li,before); }
    else { const last=others[others.length-1]; if(last&&last.nextElementSibling!==D.li) last.after(D.li); }
  }
  function tick(){ /* 화면 위·아래 끝으로 끌면 저절로 스크롤 */
    if(!D||!D.moved) return;
    const y=D.y, edge=80;
    if(y<edge) scrollBy(0,-Math.ceil((edge-y)/5)); else if(y>innerHeight-edge) scrollBy(0,Math.ceil((y-(innerHeight-edge))/5));
    place(); D.raf=requestAnimationFrame(tick);
  }
  document.addEventListener("pointermove",e=>{
    if(!D) return; D.y=e.clientY;
    if(!D.moved){ if(Math.abs(D.y-D.y0)<5) return; D.moved=true; D.ol.classList.add("lg-sorting"); D.li.classList.add("lg-dragging"); D.raf=requestAnimationFrame(tick); }
    e.preventDefault();
  },{passive:false});
  function end(cancel){
    if(!D) return; const d=D; D=null; cancelAnimationFrame(d.raf);
    if(!d.moved) return;
    if(!cancel){ D=d; place(); D=null; } /* 마지막 위치까지 반영하고 놓기 */
    d.ol.classList.remove("lg-sorting"); d.li.classList.remove("lg-dragging");
    if(cancel){ render(); return; }
    const rs=rows(d.ol), k=rs.indexOf(d.li), nx=rs[k+1]||null, beforePi=nx?+nx.dataset.pi:null;
    const after=rs.map(x=>+x.dataset.pi).filter(v=>v>d.from), origNext=after.length?Math.min(...after):null;
    if(beforePi===origNext) return; /* 제자리에 놓음 */
    const to=move(d.di,d.from,beforePi); if(to>=0) requestAnimationFrame(()=>flash(d.di,to,false));
  }
  document.addEventListener("pointerup",()=>end(false));
  document.addEventListener("pointercancel",()=>end(true));
  document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&D&&D.moved) end(true); });
  /* 손잡이를 끌고 난 뒤의 클릭은 무시 */
  document.addEventListener("click",e=>{ if(e.target.closest("[data-lg-drag]")) e.stopPropagation(); },true);
  /* 키보드: 손잡이에서 ↑↓ = 한 칸씩 */
  document.addEventListener("keydown",e=>{
    const h=e.target.closest&&e.target.closest("[data-lg-drag]"); if(!h||(e.key!=="ArrowUp"&&e.key!=="ArrowDown")) return;
    e.preventDefault();
    const li=h.closest("li[data-pi]"), rs=li?rows(li.parentElement):[], k=rs.indexOf(li); if(k<0) return;
    const di=+h.dataset.day, from=+h.dataset.i;
    let beforePi;
    if(e.key==="ArrowUp"){ if(k===0) return; beforePi=+rs[k-1].dataset.pi; }
    else { if(k===rs.length-1) return; beforePi=rs[k+2]?+rs[k+2].dataset.pi:null; }
    const to=move(di,from,beforePi); if(to>=0) requestAnimationFrame(()=>flash(di,to,true));
  });
})();
