/* 6.9.1 pop-ups on a computer are windows: a sheet no longer rises from the bottom edge, it opens in the middle and can be taken by its
   top bar to any place on the screen. The khatma and dhikr cards move freely too, stay where they were left, and leave the page behind them usable.
   Phones and tablets (no mouse) keep the sheets they know. The looks are at the end of css/v69.css (html[data-win]). */
(function(){
'use strict';
const M = window.M, h = M.h, root = document.documentElement;
if(root.classList.contains('pop-page')) return;   // the Android pop-up page has its own window
const MOUSE = matchMedia('(hover:hover) and (pointer:fine)');
const sync = ()=>root.toggleAttribute('data-win', MOUSE.matches && root.hasAttribute('data-wide') && !root.hasAttribute('data-native'));
new MutationObserver(sync).observe(root, {attributes:true, attributeFilter:['data-wide', 'data-native']});
MOUSE.addEventListener && MOUSE.addEventListener('change', sync);
sync();

const BOX = '.sheet,.dialog .box,.pop-card';
const BAR = '.grab,.sheet-h,.dialog h3,.pop-grab,.zen-head,.zen-track,.pop-head';
const HANDS_OFF = 'button,input,textarea,select,a,label,[contenteditable],[role=button],[role=switch]';
const EDGE = 8;   // the window keeps inside the sides and its top bar inside the screen, so its close button is always in reach
const at = new WeakMap();
const pos = el=>at.get(el) || {x:0, y:0};
/* set the window x,y away from its own place, kept where it can be reached again */
function put(el, x, y){
  const p = pos(el), r = el.getBoundingClientRect(); if(!r.width) return;
  const l0 = r.left - p.x, t0 = r.top - p.y;
  x = Math.max(EDGE - l0, Math.min(innerWidth - EDGE - r.width - l0, x));
  y = Math.max(EDGE - t0, Math.min(innerHeight - 56 - t0, y));
  at.set(el, {x, y}); el.style.translate = x || y ? Math.round(x) + 'px ' + Math.round(y) + 'px' : '';
}
document.addEventListener('pointerdown', e=>{
  if(!root.hasAttribute('data-win') || e.button || !e.target.closest) return;
  const el = e.target.closest(BOX); if(!el || e.target.closest(HANDS_OFF)) return;
  if(!e.target.closest(BAR) && e.target !== el && !e.target.matches('.dialog .acts')) return;
  if(e.target === el && e.offsetX > el.clientWidth) return;   // its scroll bar
  e.preventDefault(); e.stopPropagation();   // the up-and-down drag of the phone's card stays out of it
  const a = document.activeElement; if(a && a !== document.body && !el.contains(a)) a.blur();
  const x0 = e.clientX, y0 = e.clientY, p0 = pos(el); let on = false;
  const mv = ev=>{ const dx = ev.clientX - x0, dy = ev.clientY - y0; if(!on && Math.hypot(dx, dy) < 3) return; if(!on){ on = true; root.classList.add('win-drag'); el.classList.add('win-on'); } put(el, p0.x + dx, p0.y + dy); };
  const up = ()=>{
    window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); window.removeEventListener('pointercancel', up, true); window.removeEventListener('blur', up);
    if(!on) return; root.classList.remove('win-drag'); el.classList.remove('win-on');
    if(el.matches('.pop-card')) M.store.set('winPos', pos(el));
    /* the click that ends a drag is not a click on what lies under the mouse */
    const eat = ev=>{ ev.stopPropagation(); ev.preventDefault(); }; window.addEventListener('click', eat, {capture:true, once:true}); setTimeout(()=>window.removeEventListener('click', eat, true), 40);
  };
  window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true); window.addEventListener('pointercancel', up, true); window.addEventListener('blur', up);
}, true);
/* a double click on the bar takes the window back to the middle */
document.addEventListener('dblclick', e=>{ if(!root.hasAttribute('data-win')) return; const el = e.target.closest(BOX); if(el && e.target.closest(BAR) && !e.target.closest(HANDS_OFF)){ put(el, 0, 0); if(el.matches('.pop-card')) M.store.set('winPos', {x:0, y:0}); } }, true);
window.addEventListener('resize', ()=>document.querySelectorAll(BOX).forEach(el=>{ if(at.has(el)) put(el, pos(el).x, pos(el).y); }));

/* a window has a close button */
const sheet0 = M.sheet;
M.sheet = function(opts){
  const api = sheet0.apply(this, arguments);
  api.el.prepend(h('button.win-x', {'aria-label':'إغلاق', title:'إغلاق', onclick:()=>api.close()}, M.ic('close')));
  return api;
};
/* the khatma / dhikr card opens where it was left */
new MutationObserver(l=>l.forEach(m=>m.addedNodes.forEach(n=>{
  if(!n.classList || !n.classList.contains('pop-root') || !root.hasAttribute('data-win')) return;
  const c = n.querySelector('.pop-card'), p = M.store.get('winPos', null);
  n.removeAttribute('aria-modal');
  if(c && p) setTimeout(()=>c.isConnected && put(c, +p.x || 0, +p.y || 0), 0);
}))).observe(document.getElementById('app') || document.body, {childList:true});
})();
