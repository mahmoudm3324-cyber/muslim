/* 6.5 the app on a computer screen (and a tablet on its side), on top of the board of v46-wide.js:
   1. a side bar in place of the bottom one: the same items the user chose, then every group of sections, and search / settings at its foot.
      It stays beside the section pages, so moving between them needs no «back».
   2. long pages laid out as boards (PAGES), long lists in columns (css/v65.css).
   3. what a mouse and a keyboard expect: rows that scroll sideways can be dragged, Esc closes what is open, «/» searches. */
(function(){
'use strict';
const M = window.M, h = M.h, root = document.documentElement;
const GI = {'عباداتي':'s:tracker', 'القرآن والتلاوة':'s:khatma', 'الأذكار والأدعية':'s:beads', 'الصلاة والمواسم':'s:qibla', 'تعلّم وكتب':'scroll', 'الصوتيات والبث':'s:radio', 'أدوات':'s:zakat'};
/* pages drawn edge to edge, or that ask for the whole window: the side bar steps aside */
const WHOLE = /^view-(reader|onboarding|weblock|pager)$/;

/* ---- 1. the side bar ---- */
const railOn = ()=>root.hasAttribute('data-wide') && M.cfg.sideBar !== false && !root.hasAttribute('data-native');
M.railWidth = ()=>root.hasAttribute('data-rail') && !root.hasAttribute('data-railoff') ? (parseFloat(getComputedStyle(root).getPropertyValue('--rail-w')) || 0) : 0;
function closePages(){ (M.views || []).slice().reverse().forEach(v=>{ try{ v.close(); }catch(e){} }); }
let openGroup = '';
function dress(nav, bar){
  if(!root.hasAttribute('data-rail')) return;
  const link = (ic, t, fn, cls)=>h('button.rl-b'+(cls || ''), {'aria-label':t, title:t, onclick:()=>{ closePages(); fn(); }}, h('span.rl-i', {html:M.icon(ic)}), h('span.rl-t', t));
  const brand = h('button.rl-brand', {'aria-label':'المسلم', onclick:()=>{ closePages(); M.setTab('home'); }}, h('img.rl-logo', {src:'img/icons/'+(M.cfg.appIcon || 10)+'.jpg', alt:''}), h('span.rl-name', 'المسلم'));
  const groups = h('div.rl-groups');
  const drawGroups = ()=>{
    groups.replaceChildren(...M.orgGroups().filter(([g])=>GI[g]).map(([g, secs])=>{
      const on = openGroup === g;
      return h('div.rl-g'+(on ? '.on' : ''),
        h('button.rl-b', {'aria-expanded':String(on), title:g, onclick:()=>{ openGroup = on ? '' : g; drawGroups(); }}, h('span.rl-i', {html:M.icon(GI[g])}), h('span.rl-t', g), h('span.rl-c', M.ic('chevDown'))),
        on ? h('div.rl-sub', ...secs.map(s=>h('button.rl-s', {onclick:()=>{ closePages(); M.sectionOpen(s[0]); }}, h('span.rl-i', {html:M.icon(s[2])}), h('span.rl-t', s[1])))) : null);
    }));
  };
  drawGroups();
  nav.prepend(brand);
  nav.append(h('div.rl-h', 'الأقسام'), groups, h('div.rl-foot', link('search', 'البحث', ()=>M.sectionOpen('search')), link('grid', 'كل الأقسام', ()=>M.openAllSections()), link('settings', 'الإعدادات', ()=>M.openSettings())));
}
const after0 = M.navbarAfterBuild;
M.navbarAfterBuild = function(nav, bar){
  after0 && after0.apply(this, arguments);
  /* the side bar stays on screen beside an open page: choosing a tab leaves that page first */
  bar.addEventListener('click', e=>{ if(root.hasAttribute('data-rail') && e.target.closest('.tab') && M.views && M.views.length) closePages(); }, true);
  try{ dress(nav, bar); }catch(e){ console.error(e); }
};
function railSync(){
  const on = railOn();
  if(on === root.hasAttribute('data-rail')) return;
  root.toggleAttribute('data-rail', on);
  if(on) root.classList.remove('nb-mini');
  M.navModeSync && M.navModeSync();
  M.buildTabbar && M.$('#tabbar') && M.buildTabbar();
  window.dispatchEvent(new Event('resize'));
}
new MutationObserver(railSync).observe(root, {attributes:true, attributeFilter:['data-wide', 'data-native']});
M.on('settings', k=>{ if(k === 'appIcon' || typeof k === 'object'){ const l = document.querySelector('.rl-logo'); if(l) l.src = 'img/icons/'+(M.cfg.appIcon || 10)+'.jpg'; }
  if(k === 'sideBar' || typeof k === 'object') railSync(); if(k === 'lang' || k === 'navItems') openGroup = ''; });

/* ---- 2. pages as boards ---- */
const PAGES = {tracker:'.trk-content', khatma:':scope > .col-flex', tatawwu:':scope', health:':scope > div:first-child', zakat2:'.zk2-body', calendar:':scope > div:first-child', friday:':scope', notifs:'.nfx-tab',
  hajj:':scope', downloads:'.dlv', dreams:'.dr-box', quiz:'.qz', duas:'.dl-box', popups:'.pops', mushaf_editions:'.mf', tijan:':scope', settings:'.st-host', challenges:':scope', wirdstats:':scope'};
const LONE = /^view-settings-(cards|icon|heroimg|widgets|shortcuts)$/;   // pictures and lists that are dragged into order: one column
function board(v){
  const id = v.id.replace(/^view-/, ''), b = v.querySelector('.view-body'); if(!b) return null;
  const q = PAGES[id] || (/^settings-/.test(id) && !LONE.test(v.id) ? ':scope' : ''); if(!q) return null;
  return q === ':scope' ? b : b.querySelector(q);
}
function pages(){
  const box = M.$('#views'); if(!box) return;
  let whole = false;
  [...box.children].forEach(v=>{
    if(v.classList.contains('leaving')) return;
    if(WHOLE.test(v.id)) whole = true;
    if(root.hasAttribute('data-wide')){ const b = board(v); if(b && !b.classList.contains('wb')) M.wideBoard && M.wideBoard(b); }
  });
  if(whole !== root.hasAttribute('data-railoff')){ root.toggleAttribute('data-railoff', whole); window.dispatchEvent(new Event('resize')); }
}
let raf = 0; const soon = ()=>{ if(!raf) raf = requestAnimationFrame(()=>{ raf = 0; pages(); }); };
function start(){
  const box = M.$('#views');
  if(box) new MutationObserver(ms=>{ if(root.hasAttribute('data-wide') && ms.some(m=>m.target === box || (m.target.parentElement && m.target.parentElement.closest && m.addedNodes.length && !m.target.closest('.wb')))) soon(); }).observe(box, {childList:true, subtree:true});
  M.on('viewclose', soon);
  new MutationObserver(soon).observe(root, {attributes:true, attributeFilter:['data-wide']});
  railSync(); pages();
}
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(start, 0)); else setTimeout(start, 0);

/* ---- 3. mouse and keyboard ---- */
let drag = null;
const sideways = e=>{ for(let x = e; x && x !== document.body; x = x.parentElement){ if(x.matches('input,textarea,canvas,[contenteditable],.qfont,.nb-bub,.leaflet-container,.mq-map,.sb-stage')) return null; if(x.scrollWidth > x.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(x).overflowX)) return x; } return null; };
document.addEventListener('pointerdown', e=>{ drag = null; if(e.pointerType !== 'mouse' || e.button) return; const el = sideways(e.target); if(el && el.clientHeight < 420) drag = {el, x:e.clientX, s:el.scrollLeft, on:false}; }, true);
document.addEventListener('pointermove', e=>{
  if(!drag) return; if(!(e.buttons & 1)){ drag = null; return; }
  const dx = e.clientX - drag.x; if(!drag.on && Math.abs(dx) < 6) return;
  if(!drag.on){ drag.on = true; drag.el.style.scrollSnapType = 'none'; drag.el.style.scrollBehavior = 'auto'; }
  drag.el.scrollLeft = drag.s - dx; e.preventDefault();
}, true);
document.addEventListener('pointerup', ()=>{ if(!drag || !drag.on) return; const el = drag.el; el.style.scrollSnapType = ''; el.style.scrollBehavior = ''; drag = null;
  const eat = e=>{ e.stopPropagation(); e.preventDefault(); }; document.addEventListener('click', eat, {capture:true, once:true}); setTimeout(()=>document.removeEventListener('click', eat, true), 60); }, true);
document.addEventListener('dragstart', e=>{ if(drag && e.target.tagName === 'IMG') e.preventDefault(); }, true);
window.addEventListener('keydown', e=>{
  if(e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable;
  if(e.key === 'Escape'){
    if(typing && e.target.value){ return; }
    if(root.classList.contains('home-editing') || document.querySelector('.tr-root,#view-onboarding,#view-weblock')) return;
    const open = (M.views && M.views.length) || (M.sheetStack && M.sheetStack.length) || document.querySelector('#sheet-root .dialog.in');
    if(open && window.onNativeBack){ e.preventDefault(); window.onNativeBack(); }
  } else if(e.key === '/' && !typing && !root.classList.contains('in-reader') && !document.querySelector('#view-onboarding,#view-weblock')){
    const f = [...document.querySelectorAll('#views .view:last-child input[type=search], #views .view:last-child .st-sbox input')].find(x=>x.offsetParent);
    e.preventDefault(); if(f) f.focus(); else M.sectionOpen('search');
  }
});
})();
