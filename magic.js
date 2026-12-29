'use strict';
/*
 * Native browser adaptations of Magic UI, https://magicui.design/
 * Magic Card, Blur Fade, Number Ticker, Animated Beam, Ripple Button.
 * Glare Hover lives in style.css. Source revision d5042d92418bbddde0cb4e89fa968b1927f10b84
 * https://github.com/magicuidesign/magicui/tree/d5042d92418bbddde0cb4e89fa968b1927f10b84/apps/www/registry/magicui
 * Copyright (c) Magic UI, MIT. See assets/magic-license.txt.
 */
const MagicUI=(()=>{
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const fine=matchMedia('(pointer: fine) and (hover: hover)');
  const ease='cubic-bezier(.22,1,.36,1)';
  const ticks=new WeakMap();
  const canPlay=()=>!reduce.matches&&typeof Element.prototype.animate==='function';
  const all=(selector,root=document)=>Array.from(root.querySelectorAll(selector));

  // Blur Fade. Show content by default even if JS animations are unavailable.
  function blurFade(node,delay=0,offset=9,blur=5,duration=420){
    if(!node||!canPlay())return;
    return node.animate([
      {opacity:0,transform:`translateY(${offset}px)`,filter:`blur(${blur}px)`},
      {opacity:1,transform:'translateY(0)',filter:'blur(0px)'}
    ],{duration,delay,fill:'backwards',easing:ease});
  }
  function inView(nodes){
    if(!canPlay()||!('IntersectionObserver' in window))return;
    const reveal=new IntersectionObserver(entries=>{
      let n=0;
      for(const entry of entries){
        if(!entry.isIntersecting)continue;
        reveal.unobserve(entry.target);
        if(entry.boundingClientRect.top<0)continue;
        blurFade(entry.target,n++*45,10,3,370);
      }
    },{rootMargin:'0px 0px 0px 0px',threshold:0});
    nodes.forEach(node=>reveal.observe(node));
  }

  // Number Ticker. Always expose the exact final price to screen readers and selection.
  // The short visual interpolation is separate, and never starts at a fictitious zero.
  function numberTicker(node,value){
    const from=Number(node.dataset.total);
    if(from===value)return;
    const last=ticks.get(node);
    if(last)last();
    node.dataset.total=value;
    node.textContent=roubles(value);
    if(!Number.isFinite(from)||!canPlay()||node.getClientRects().length===0)return;
    const box=node.getBoundingClientRect();
    if(box.bottom<0||box.top>innerHeight)return;
    const overlay=document.createElement('span');
    overlay.setAttribute('aria-hidden','true');
    overlay.className='count-overlay';
    node.classList.add('rolling');
    node.appendChild(overlay);
    let frame;
    const stop=()=>{
      cancelAnimationFrame(frame);
      node.classList.remove('rolling');
      overlay.remove();
      ticks.delete(node);
    };
    ticks.set(node,stop);
    const start=performance.now();
    const run=now=>{
      const t=Math.max(0,Math.min(1,(now-start)/245));
      if(t>=1||!canPlay()||!node.isConnected){stop();return}
      const count=from+(value-from)*(1-(1+6*t)*Math.exp(-6*t));
      overlay.textContent=roubles(Math.round(count/10)*10);
      frame=requestAnimationFrame(run);
    };
    run(start);
  }

  // Ripple Button. Compute the ripple from the tap itself, with a centered keyboard fallback.
  function rippleButton(event){
    if(!canPlay())return;
    const node=event.target.closest('.action,.sub,.pick,.presets button');
    if(!node||node.disabled||!node.isConnected)return;
    const rect=node.getBoundingClientRect(),size=Math.hypot(rect.width,rect.height)*1.05;
    const centre=event.type==='keydown';
    const x=(centre?rect.width/2:event.clientX-rect.left)-node.clientLeft-size/2;
    const y=(centre?rect.height/2:event.clientY-rect.top)-node.clientTop-size/2;
    const ripple=document.createElement('span');
    ripple.className='tap-ripple';
    ripple.setAttribute('aria-hidden','true');
    Object.assign(ripple.style,{width:size+'px',height:size+'px',left:x+'px',top:y+'px'});
    node.append(ripple);
    const animation=ripple.animate([{opacity:.42,transform:'scale(0)'},{opacity:0,transform:'scale(2)'}],{duration:480,easing:'ease-out'});
    animation.onfinish=animation.oncancel=()=>ripple.remove();
  }
  // Magic Card. The gradient follows a mouse only. No scroll listeners on touchscreens.
  function magicCard(card){
    let frame=0,point=null;
    const clear=()=>{
      cancelAnimationFrame(frame);frame=0;point=null;
      card.style.removeProperty('--mouse-x');
      card.style.removeProperty('--mouse-y');
      card.classList.remove('tracking');
    };
    function move(e){
      if(!fine.matches||reduce.matches||e.pointerType==='touch')return;
      point={x:e.clientX,y:e.clientY};
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        const bounds=card.getBoundingClientRect();
        card.style.setProperty('--mouse-x',point.x-bounds.left+'px');
        card.style.setProperty('--mouse-y',point.y-bounds.top+'px');
        card.classList.add('tracking');frame=0;
      });
    }
    card.addEventListener('pointermove',move,{passive:true});
    card.addEventListener('pointerleave',clear);
    card.addEventListener('pointercancel',clear);
    window.addEventListener('blur',clear);
    reduce.addEventListener?.('change',clear);
  }
  // Animated Beam. The ticket has fixed endpoints, so a scaled path is enough.
  function animatedBeam(node){
    if(!node||!canPlay())return;
    const line=document.createElementNS('http://www.w3.org/2000/svg','svg');
    line.setAttribute('aria-hidden','true');
    line.setAttribute('viewBox','0 0 120 30');
    line.setAttribute('preserveAspectRatio','none');
    line.innerHTML='<path d="M1 22 Q60 -4 119 22" fill="none" stroke="currentColor" stroke-opacity=".36" stroke-width="1.4" stroke-dasharray="3 4"/><path d="M1 22 Q60 -4 119 22" pathLength="100" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="1.6" stroke-dasharray="14 112"/>';
    node.classList.add('beam');
    node.prepend(line);
    line.lastElementChild.animate([{strokeDashoffset:15,opacity:0},{opacity:1,offset:.12},{opacity:1,offset:.76},{strokeDashoffset:-101,opacity:0}],{delay:140,duration:1100,iterations:1,fill:'both',easing:'ease-out'});
  }
  function decorate(root){
    if(!canPlay())return;
    animatedBeam(root.querySelector('.itinerary>span'));
    all('.opts button',root).forEach((btn,i)=>blurFade(btn,25*i,5,2,220));
  }
  function init(){
    all('.magic-card').forEach(magicCard);
    all('.hero-copy>*').forEach((node,i)=>blurFade(node,i*45,8,4,430));
    inView(all('.lot,.feature,.faq'));
    document.addEventListener('pointerdown',e=>{if(e.button===0)rippleButton(e)},{passive:true});
    document.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&!e.repeat)rippleButton(e)});
    reduce.addEventListener?.('change',()=>{
      if(reduce.matches)document.getAnimations?.().forEach(motion=>{
        if(motion.effect?.getTiming().iterations===1)try{motion.finish()}catch{}
      });
    });
  }
  return {init,decorate,numberTicker};
})();
