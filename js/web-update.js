/* ===== The website's copy on this device =====
   sw.js keeps every file of the app on the device, so it opens at once and without internet. A newer version is fetched in the
   background (only the files that changed) and waits: it never takes over by itself while the app is in use. It starts with the
   next launch, or now when the reader taps «تحديث» in the small bar this file shows on the main screens. */
(function(){
'use strict';
const M = window.M, h = M && M.h;
if(!M || window.Android || window.isIOSApp || !('serviceWorker' in navigator) || !location.protocol.startsWith('http')) return;
const sw = navigator.serviceWorker, HOUR = 3600e3;
let reg = null, bar = null, wanted = false, looked = 0;

const mine = v=>String(v).startsWith('muslim-' + M.VERSION + '-');
const versionOf = w=>new Promise(ok=>{
  const c = new MessageChannel(), t = setTimeout(()=>ok(''), 2000);
  c.port1.onmessage = e=>{ clearTimeout(t); ok(e.data || ''); };
  w.postMessage({type:'version'}, [c.port2]);
});

function offer(start){
  if(bar) return;
  bar = h('div.web-upd', {role:'status'}, M.ic('refresh'), h('b.grow', 'نسخة جديدة جاهزة'),
    h('button.btn.sm', {onclick:()=>{ wanted = true; start(); }}, 'تحديث'),
    h('button.icon-btn', {'aria-label':'إغلاق', onclick:()=>{ bar.remove(); }}, M.ic('close')));
  M.$('#app').append(bar);
}
async function waiting(w){
  // the page was loaded from the network with the new files already (the first launch after the old kind of copy): nothing to reload
  if(mine(await versionOf(w))) w.postMessage({type:'skip'});
  else offer(()=>w.postMessage({type:'skip'}));
}
function watch(w){ if(w) w.addEventListener('statechange', ()=>{ if(w.state === 'installed' && sw.controller) waiting(w); }); }
function look(){ if(!reg || !navigator.onLine || Date.now() - looked < HOUR) return; looked = Date.now(); reg.update().catch(()=>{}); }

const had = !!sw.controller;
sw.addEventListener('controllerchange', async ()=>{
  if(wanted){ location.reload(); return; }
  if(had && sw.controller && !mine(await versionOf(sw.controller))) offer(()=>location.reload());   // updated from another tab
});
async function start(){
  try{
    reg = await sw.register('sw.js', {updateViaCache:'none'});
    reg.addEventListener('updatefound', ()=>watch(reg.installing));
    watch(reg.installing); if(reg.waiting && sw.controller) waiting(reg.waiting);
    look();
  }catch(e){ /* a private window, or no room on the device: the site works from the network */ }
}
// after the first screen and its pictures, so that it does not compete with them for a slow connection
if(document.readyState === 'complete') start(); else window.addEventListener('load', ()=>setTimeout(start, 1500));
document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) look(); });
window.addEventListener('online', look);
})();
