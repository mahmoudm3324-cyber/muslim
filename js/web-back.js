/* ===== the browser's back (button, gesture, Android's back in the installed web app) closes what is open, as the native app does:
   one history entry for every open thing (a tab other than the home, a page, a sheet, a dialog, the player, the bubble),
   so back closes the top one and leaves the site only from the bare home. ===== */
(function(){
'use strict';
const M = window.M;
if(!M || window.Android || !window.history || !history.pushState || !/^http/.test(location.protocol)) return;
const root = document.documentElement;
let have = (history.state && history.state.mb) || 0, skip = 0, timer = null;

function want(){
  return (M.curTab && M.curTab !== 'home' ? 1 : 0) + (M.views || []).filter(v=>!v.closed).length + M.sheetStack.length
    + document.querySelectorAll('#sheet-root .dialog.in').length + (root.classList.contains('has-np') ? 1 : 0);
}
function grow(){ const w = want(); while(have < w) history.pushState({mb:++have}, ''); }
/* what was closed on the page itself: its entries go too, a moment later (a page often opens another as it closes) */
function shrink(){ if(skip) return; const n = want() - have; if(n < 0){ skip = Date.now(); history.go(n); } else grow(); }
function sync(){ if(skip) return; grow(); clearTimeout(timer); timer = setTimeout(shrink, 700); }

window.addEventListener('popstate', e=>{
  const d = (e.state && e.state.mb) || 0, was = have; have = d;
  if(skip){ skip = 0; sync(); return; }
  if(d < was) for(let i = want() - d; i > 0; i--) if(!window.onNativeBack()) break;
  // a page that went back inside itself is still open: it keeps its entry
  setTimeout(sync, 60);
});
const ob = new MutationObserver(sync);
function start(){
  ['#views', '#sheet-root'].forEach(q=>{ const n = document.querySelector(q); if(n) ob.observe(n, {childList:true}); });
  const s = document.querySelector('#sheet-root'); if(s) ob.observe(s, {subtree:true, attributes:true, attributeFilter:['class']});
  ob.observe(root, {attributes:true, attributeFilter:['class', 'data-tab']});
  M.on('viewclose', sync); M.on('tab', sync); sync();
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
