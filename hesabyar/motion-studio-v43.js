/* Qabile Motion Studio 4.3
 * Accessible, composited visual-only enhancements. This file never opens
 * IndexedDB, modifies balances, submits forms, intercepts business actions,
 * or requests network permissions. Honors data-fx and reduced-motion.
 */
(() => {
  'use strict';
  const body = document.body;
  const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia?.('(hover:hover) and (pointer:fine)');
  const enabled = () => body.dataset.fx === 'full' && !motionQuery?.matches && !!finePointer?.matches && !document.hidden;
  let frame = 0;
  let pointerX = 0, pointerY = 0;
  // The pointer only influences a static radial gradient on the atmosphere;
  // it is not attached to any financial control or data input.
  const move = event => {
    if (!enabled() || !event.isTrusted) return;
    pointerX = event.clientX;
    pointerY = event.clientY;
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!enabled()) return;
      const x = Math.max(0, Math.min(100, (pointerX / Math.max(1, innerWidth)) * 100));
      const y = Math.max(0, Math.min(100, (pointerY / Math.max(1, innerHeight)) * 100));
      body.style.setProperty('--fx43-cursor-x', `${x.toFixed(1)}%`);
      body.style.setProperty('--fx43-cursor-y', `${y.toFixed(1)}%`);
    });
  };
  document.addEventListener('pointermove', move, {passive:true});
  function clearPointerEffects() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    body.style.removeProperty('--fx43-cursor-x');
    body.style.removeProperty('--fx43-cursor-y');
  }
  document.addEventListener('visibilitychange', () => {if (document.hidden) clearPointerEffects();});
  motionQuery?.addEventListener?.('change', clearPointerEffects);
  new MutationObserver(() => { if (!enabled()) clearPointerEffects(); }).observe(body, {attributes:true,attributeFilter:['data-fx']});
})();
