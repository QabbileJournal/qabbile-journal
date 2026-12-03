/* Qabile Finance OS 4.4 — decorative motion only.
 * Does not touch financial state, save events, forms, keyboard or network.
 * Re-evaluates the active page after the app replaces its markup.
 */
(() => {
  'use strict';
  const body=document.body;
  const app=document.getElementById('app');
  if(!app)return;
  const reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const fine=window.matchMedia?.('(hover:hover) and (pointer:fine)');
  let raf=0,lastPage='',lastRoot=null;
  const motion=()=>body.dataset.fx==='full'&&!reduce?.matches&&!document.hidden;
  function decorate(){
    raf=0;
    const root=app.querySelector('.v4-content');
    if(!root || (lastRoot===root && lastPage===root.dataset.currentPage))return;
    lastRoot=root;lastPage=root.dataset.currentPage||'';
    if(body.dataset.fx==='off'||reduce?.matches)return;
    const items=[...root.querySelectorAll('.v4-master-card,.v4-dash-portfolio,.v4-dash-month,.v4-asset-mini,.v4-kpi,.v4-surface,.v4-dash-actions button')];
    for (let i=0;i<Math.min(items.length,24);i++){
      items[i].classList.add('q44-reveal');
      items[i].style.setProperty('--q44-delay',`${Math.min(i*45,390)}ms`);
    }
  }
  const observer=new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(decorate)});
  observer.observe(app,{childList:true,subtree:false});
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>requestAnimationFrame(decorate),{once:true});
  else requestAnimationFrame(decorate);
  let pointerFrame=0,target=null,x=0,y=0;
  document.addEventListener('pointermove',ev=>{
    if(!motion()||!fine?.matches||!ev.isTrusted)return;
    const card=ev.target.closest?.('.v4-master-card,.v4-dash-portfolio');
    if(!card)return;
    const rect=card.getBoundingClientRect();
    if(rect.width<=0||rect.height<=0)return;
    target=card;
    x=Math.max(0,Math.min(100,(ev.clientX-rect.left)/rect.width*100));
    y=Math.max(0,Math.min(100,(ev.clientY-rect.top)/rect.height*100));
    if(!pointerFrame)pointerFrame=requestAnimationFrame(()=>{
      pointerFrame=0;
      if(target?.isConnected&&motion()){
        target.style.setProperty('--q44-spot-x',x.toFixed(1)+'%');
        target.style.setProperty('--q44-spot-y',y.toFixed(1)+'%');
      }
    });
  },{passive:true});
  function stop(){if(pointerFrame)cancelAnimationFrame(pointerFrame);pointerFrame=0;
    if(target){target.style.removeProperty('--q44-spot-x');target.style.removeProperty('--q44-spot-y');target=null;}}
  document.addEventListener('pointerout',e=>{if(e.target.closest?.('.v4-master-card,.v4-dash-portfolio')&&!e.relatedTarget?.closest?.('.v4-master-card,.v4-dash-portfolio'))stop()},{passive:true});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  reduce?.addEventListener?.('change',stop);
})();
