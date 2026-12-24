/* ===== 6.4 home, as in the native app (HomeCards.kt, HomeEdit.kt):
   · card sizes on a launcher grid of four: small 2×2 (half width, square), medium 2×4 (full width, half as tall), large 4×4 (full width, square).
     "" is the card's own height. cfg.homeSize {key: size}; the first size of a card is its default.
   · edit mode: a long press on a home card; drag to move, − to hide, the size chip to change it, a tap for the card's look, «+ إضافة» for the hidden ones.
   · «اختصاراتي» is one card: its head, then the tiles on a soft ground of their own. ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
if(!M || !M.screens || !M.screens.home) return;

const SIZES = {prayer:['', 'm', 'l'], times:['', 'm'], quranc:['', 's', 'm'], progress:['m'], occasion:['m'], duaday:['l', 'm'], ayah:['m', 'l'],
  dhikr:['m', 'l'], hadith:['m', 'l'], state:['s', 'm'], date:['s', 'm'], prayergrid:['', 'm', 'l'], audio:['s', 'm'], calstrip:['m'], stats:['m'],
  trackweek:['m'], counter:['s', 'm'], myduas:['s', 'm'], loved:['s', 'm']};
const NAMES = {s:'صغير', m:'متوسط', l:'كبير', '':'تلقائي'};
M.homeSizes = k=>SIZES[k] || [''];
M.homeSize = k=>{ const v = (M.cfg.homeSize || {})[k], a = M.homeSizes(k); return v !== undefined && a.includes(v) ? v : a[0]; };
const setSize = (k, v)=>M.save('homeSize', Object.assign({}, M.cfg.homeSize, {[k]:v}));
const nextSize = k=>{ const a = M.homeSizes(k); setSize(k, a[(a.indexOf(M.homeSize(k)) + 1) % a.length]); };
const nameOf = k=>((M.HOME_ORDER || []).find(x=>x[0] === k) || [])[1] || k;

/* ---------- «اختصاراتي»: one card ---------- */
function quickCard(el){
  const head = el.querySelector(':scope > .section-h[data-ck="quick"]'), grid = el.querySelector(':scope > .grid4.quick');
  if(!head || !grid) return;
  const tiles = [...grid.children], all = tiles.find(t=>t.textContent.trim() === 'الكل');
  const count = tiles.length - (all ? 1 : 0);
  // a full last row: «الكل» goes up to the head as a link
  if(all && count % 4 === 0) all.remove();
  grid.querySelectorAll('.tile').forEach(t=>{ t.classList.remove('card'); t.classList.add('q64-t'); });
  const links = h('div.q64-links', count % 4 === 0 && M.openAllSections ? h('button.link', {type:'button', onclick:()=>M.openAllSections()}, 'الكل') : null,
    h('button.link', {type:'button', onclick:()=>M.openShortcutsEditor && M.openShortcutsEditor()}, 'تعديل'));
  const card = h('div.card.q64', {dataset:{ck:'quick', hk:'quick'}}, h('div.q64-h', h('b', 'اختصاراتي'), links), grid);
  head.replaceWith(card);
}

/* ---------- sizes ---------- */
function fit(box){
  // what is inside stands in the middle, and is shrunk (to 70% at the least) when it is too much
  const inn = box.firstElementChild; if(!inn) return;
  inn.style.transform = '';
  const H = box.clientHeight - (parseFloat(getComputedStyle(box).paddingTop) || 0) - (parseFloat(getComputedStyle(box).paddingBottom) || 0);
  const k = inn.scrollHeight > H && H > 0 ? Math.max(.7, H / inn.scrollHeight) : 1;
  inn.style.transform = k < 1 ? 'scale(' + k + ')' : '';
  box.classList.toggle('hs-top', k < 1);
}
/* half the width of the column a card stands in (on a board of two or three columns, not half the whole screen) */
function halfOf(el){
  const cs = getComputedStyle(el), w = el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), c = el.classList.contains('wb') ? +el.style.getPropertyValue('--wb') || 2 : 1;
  return c > 1 ? Math.max(120, Math.min(236, ((w - 18 * (c - 1)) / c - 12) / 2)) : Math.max(120, (w - 12) / 2);
}
function sizes(el){
  const nodes = [...el.children].filter(n=>n.dataset.ck && n.dataset.ck !== 'quick');
  const count = {}; nodes.forEach(n=>count[n.dataset.ck] = (count[n.dataset.ck] || 0) + 1);
  const sized = [];
  nodes.forEach(n=>{
    const k = n.dataset.ck, s = M.homeSize(k);
    if(!s || count[k] > 1 || !n.classList.contains('card')) return;
    n.classList.add('hs', 'hs-' + s);
    const inn = h('div.hs-in'); while(n.firstChild) inn.append(n.firstChild); n.append(inn);
    sized.push(n);
  });
  // small cards go in twos: one with no small neighbour takes the next small card up beside it, so no hole is left
  const smalls = [...el.children].filter(n=>n.classList.contains('hs-s'));
  for(let i = 0; i < smalls.length; i += 2){
    const a = smalls[i], b = smalls[i + 1];
    const pair = h('div.hs-pair'); a.before(pair); pair.append(a); if(b) pair.append(b); else pair.append(h('div'));
  }
  const measure = ()=>{
    el.style.setProperty('--hw', halfOf(el) + 'px');
    sized.forEach(fit);
  };
  measure(); requestAnimationFrame(measure);
  if(!el._hsObs && window.ResizeObserver){ el._hsObs = new ResizeObserver(M.debounce ? M.debounce(()=>{ if(el.querySelector('.hs')) { el.style.setProperty('--hw', halfOf(el) + 'px'); el.querySelectorAll('.hs').forEach(fit); } }, 80) : ()=>{}); el._hsObs.observe(el); }
}

/* ---------- edit mode ---------- */
const E = M.homeEdit = {on:false};
const keysOf = n=>n.classList.contains('hs-pair') ? [...n.children].map(c=>c.dataset.ck).filter(Boolean) : [n.dataset.ck];
const units = el=>[...el.children].filter(n=>n.dataset.ck || n.classList.contains('hs-pair'));
function begin(){
  if(E.on) return;
  E.on = true; M.haptic && M.haptic(20);
  document.documentElement.classList.add('home-editing');
  if(M.curTab !== 'home') M.setTab('home'); else M.refreshScreen('home');
}
function end(){
  if(!E.on) return;
  E.on = false; document.documentElement.classList.remove('home-editing');
  M.refreshScreen && M.refreshScreen('home');
}
M.homeEditBegin = begin; M.homeEditEnd = end;
function addSheet(){
  const list = (M.HOME_ORDER || []).filter(([k])=>!M.homeOn(k));
  let sh;
  const body = h('div.col-flex',
    list.length ? h('div.small.muted', 'اضغط البطاقة لتعود إلى الرئيسية') : h('div.small.muted', 'كل البطاقات ظاهرة في الرئيسية.'),
    ...list.map(([k, t, d])=>h('button.item.card', {type:'button', onclick:()=>{
      M.save('homeBlocks', Object.assign({}, M.cfg.homeBlocks, {[k]:true}));
      const o = M.homeOrder(); o.splice(o.indexOf(k), 1); o.unshift(k); M.save('homeOrder', o);
      sh.close(); M.toast('أُضيفت: ' + t); M.refreshScreen('home');
    }}, h('div.grow', h('div.t', t), d ? h('div.s', d) : null), M.ic('plus'))),
    h('button.btn.tonal.block', {type:'button', onclick:()=>{ sh.close(); setTimeout(()=>M.openSub && M.openSub('cards'), 250); }}, M.ic('settings'), 'إعدادات البطاقات الشاملة'));
  sh = M.sheet({title:'إضافة بطاقة', content:body});
}
function decorate(el){
  const top = el.querySelector(':scope > .page-top');
  const bar = h('div.card.accent.he-bar', h('div.grow', h('b', 'تعديل الرئيسية'), h('div.small', 'اسحب (بضغطة مطوّلة) لتغيير الترتيب · زر الحجم في أعلى البطاقة')),
    h('button.btn.sm.he-add', {type:'button', onclick:addSheet}, M.ic('plus'), 'إضافة'),
    h('button.btn.ghost.sm.he-done', {type:'button', onclick:end}, 'تم'));
  if(top) top.after(bar); else el.prepend(bar);
  units(el).forEach(u=>keysOf(u).forEach(k=>{
    const n = u.dataset.ck === k ? u : u.querySelector(':scope > [data-ck="' + k + '"]'); if(!n) return;
    n.classList.add('he-card');
    const x = h('button.he-x', {type:'button', 'aria-label':'إخفاء ' + nameOf(k), onclick:e=>{ e.stopPropagation();
      M.save('homeBlocks', Object.assign({}, M.cfg.homeBlocks, {[k]:false})); M.toast('أُخفيت: ' + nameOf(k) + ' — تعيدها من «إضافة»'); M.refreshScreen('home'); }}, '−');
    n.append(x);
    if(M.homeSizes(k).length > 1) n.append(h('button.he-size', {type:'button', 'aria-label':'الحجم: ' + NAMES[M.homeSize(k)], onclick:e=>{ e.stopPropagation(); nextSize(k); M.haptic && M.haptic(8); M.refreshScreen('home'); }}, NAMES[M.homeSize(k)]));
  }));
}
/* in edit mode a tap opens the card's look, and nothing inside the card answers */
document.addEventListener('click', e=>{
  if(!E.on) return;
  const home = document.getElementById('screen-home'); if(!home || !home.contains(e.target)) return;
  if(e.target.closest('.he-bar, .he-x, .he-size')) return;
  e.preventDefault(); e.stopPropagation();
  if(dragged){ dragged = false; return; }
  const c = e.target.closest('[data-ck]'); if(c && c.dataset.ck && M.openCardSheet) openSheet(c.dataset.ck);
}, true);
/* drag: hold a card a moment, then move it */
let hold = 0, drag = null, dragged = false;
document.addEventListener('pointerdown', e=>{
  if(!E.on || e.button > 0) return;
  const home = document.getElementById('screen-home'); if(!home || !home.contains(e.target) || e.target.closest('.he-bar, .he-x, .he-size')) return;
  const u = units(home).find(n=>n.contains(e.target)); if(!u) return;
  const start = [e.clientX, e.clientY];
  clearTimeout(hold);
  hold = setTimeout(()=>{
    drag = {u, home, y:e.clientY, id:e.pointerId}; dragged = true;
    u.classList.add('he-drag'); M.haptic && M.haptic(15);
    home.style.touchAction = 'none';
  }, 260);
  const mv = ev=>{ if(!drag && Math.hypot(ev.clientX - start[0], ev.clientY - start[1]) > 8) clearTimeout(hold); };
  document.addEventListener('pointermove', mv, {passive:true});
  const up = ()=>{ clearTimeout(hold); document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); document.removeEventListener('pointercancel', up); };
  document.addEventListener('pointerup', up); document.addEventListener('pointercancel', up);
}, true);
document.addEventListener('touchmove', e=>{ if(drag) e.preventDefault(); }, {passive:false});
document.addEventListener('pointermove', e=>{
  if(!drag) return;
  const {u, home} = drag;
  const shift = ()=>{ u.style.transform = 'translateY(' + (e.clientY - drag.y) + 'px)'; };
  shift();
  const list = units(home), i = list.indexOf(u), mid = u.offsetTop + (e.clientY - drag.y) + u.offsetHeight / 2;
  const prev = list[i - 1], next = list[i + 1];
  const swap = fn=>{ const before = u.offsetTop; fn(); drag.y += u.offsetTop - before; shift(); M.haptic && M.haptic(6); };
  if(prev && mid < prev.offsetTop + prev.offsetHeight / 2) swap(()=>prev.before(u));
  else if(next && mid > next.offsetTop + next.offsetHeight / 2) swap(()=>next.after(u));
  // near the edges the page scrolls on its own
  const sc = home, vh = window.innerHeight;
  if(e.clientY < 90) sc.scrollTop -= 12; else if(e.clientY > vh - 120) sc.scrollTop += 12;
}, true);
const drop = ()=>{
  if(!drag) return;
  const {u, home} = drag; drag = null;
  u.style.transform = ''; u.classList.remove('he-drag'); home.style.touchAction = '';
  // the new order of what shows; the hidden cards keep their places among them
  const shown = units(home).flatMap(keysOf), full = M.homeOrder(), slots = [];
  full.forEach((k, i)=>{ if(shown.includes(k)) slots.push(i); });
  const out = full.slice(); slots.forEach((i, j)=>out[i] = shown[j]);
  M.save('homeOrder', out);
  setTimeout(()=>{ dragged = false; M.refreshScreen('home'); }, 30);
};
document.addEventListener('pointerup', drop, true);
document.addEventListener('pointercancel', drop, true);

/* the long press on a home card begins edit mode; the look of a card opens from a tap in it */
const sheet = M.openCardSheet;
let fromEdit = false;
const openSheet = k=>{ fromEdit = true; try{ sheet(k); } finally { fromEdit = false; } };
if(sheet) M.openCardSheet = function(key){
  if(!fromEdit && !E.on && M.curTab === 'home' && key !== undefined && (key === '' || (M.HOME_ORDER || []).some(x=>x[0] === key))) return begin();
  return sheet.apply(this, arguments);
};
if(M.on){
  M.on('tab', id=>{ if(id !== 'home' && E.on){ E.on = false; document.documentElement.classList.remove('home-editing'); } });
}
window.addEventListener('keydown', e=>{ if(e.key === 'Escape' && E.on) end(); });

/* ---------- after the home page is drawn ---------- */
const orig = M.screens.home.build;
M.screens.home.build = function(el){
  orig.apply(this, arguments);
  try{ quickCard(el); }catch(err){ console.error(err); }
  try{ sizes(el); }catch(err){ console.error(err); }
  if(E.on) try{ decorate(el); }catch(err){ console.error(err); }
};
if(M.curTab === 'home') M.refreshScreen('home');
})();

/* ===== 6.4 «سورك المفضلة»: the surahs under «سور تقرأها كثيرًا» on the Quran tab, chosen by the owner (cfg.favSuras) ===== */
(function(){
  const M = window.M, h = M.h;
  const DEF = [18, 36, 67, 55, 56, 2, 32, 112];
  M.favSuras = ()=>Array.isArray(M.cfg.favSuras) ? M.cfg.favSuras.filter(x=>x >= 1 && x <= 114) : DEF.slice();
  M.favSurasSheet = function(after){
    const head = h('div.small.muted');
    const list = h('div.fs-list');
    const save = l=>{ M.save('favSuras', l); paint(); after && after(); };
    function paint(){
      const cur = M.favSuras();
      head.textContent = 'اضغط السورة لإضافتها أو إزالتها · المختارة: ' + M.n(cur.length);
      list.querySelectorAll('.fs-r').forEach(r=>{ const on = cur.includes(+r.dataset.id); r.classList.toggle('on', on); r.setAttribute('aria-pressed', String(on)); });
    }
    for(let id = 1; id <= 114; id++) list.append(h('button.fs-r', {dataset:{id}, onclick:()=>{ const cur = M.favSuras(); const i = cur.indexOf(id); if(i >= 0) cur.splice(i, 1); else cur.push(id); save(cur); M.haptic && M.haptic(6); }},
      h('span.fs-n', M.n(id)), h('b.grow', M.Q && M.Q.ready ? M.sname(id) : 'سورة ' + M.n(id)), h('span.fs-ck', '✓')));
    paint();
    M.sheet({title:'سورك المفضلة', content:h('div.col-flex', head,
      h('div.row-flex', {style:'gap:8px'}, h('button.btn.sm.tonal', {onclick:()=>save(DEF.slice())}, 'الافتراضية'), h('button.btn.sm.tonal', {onclick:()=>save([])}, 'مسح الكل')), list)});
  };
})();

/* ===== 6.4 the location follows the owner: when the app comes back and the location is automatic, ask again quietly
   (only when the permission is already granted, at most every 20 minutes), and save it when it moved more than 2 km ===== */
(function(){
  const M = window.M;
  let last = 0;
  async function refresh(){
    try{
      const l = M.cfg.loc; if(!l || !l.auto || !navigator.geolocation) return;
      if(Date.now() - last < 20 * 60e3) return; last = Date.now();
      if(navigator.permissions){ const p = await navigator.permissions.query({name:'geolocation'}); if(p.state !== 'granted') return; }
      const n = await M.detectLocation();
      const r = Math.PI / 180, d = 6371 * 2 * Math.asin(Math.sqrt(Math.sin((n.lat - l.lat) * r / 2) ** 2 + Math.cos(l.lat * r) * Math.cos(n.lat * r) * Math.sin((n.lng - l.lng) * r / 2) ** 2));
      if(d > 2 || n.tz !== l.tz){ M.save('loc', n); M.syncNative && M.syncNative(true); if(n.name !== l.name) M.toast && M.toast('تم تحديث موقعك: ' + n.name); }
    }catch(e){}
  }
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) refresh(); });
  setTimeout(refresh, 4000);
})();

/* ===== 6.4 the adhkar page, as in the app: the daily adhkar, the tools, the dua sections, and last the reminders that come by
   themselves (الأذكار المنبثقة), folded until asked for ===== */
(function(){
  const M = window.M, h = M.h;
  let open = false;
  const wrap = ()=>{
    const S = M.screens && M.screens.adhkar; if(!S || S.__v64) return; const base = S.build; S.__v64 = true;
    S.build = function(el){
      const r = base.apply(this, arguments);
      try{
        const pop = el.querySelector(':scope > .pops-adh'); if(!pop) return r;
        const sub = h('div.small.muted');
        const chev = h('span.adx-chev');
        const body = h('div.adx-body', pop);
        const paint = ()=>{ body.hidden = !open; sub.textContent = open ? 'اضغط للإغلاق' : 'اضغط لفتح الإعدادات'; chev.replaceChildren(M.ic(open ? 'close' : 'plus')); };
        const head = h('button.card.pad.adx-fold', {'aria-expanded':String(open), onclick:()=>{ open = !open; head.setAttribute('aria-expanded', String(open)); paint(); }},
          h('span.adx-ic', M.ic('bell')), h('div.grow', h('div.bold', 'الأذكار المنبثقة والتذكير التلقائي'), sub), chev);
        paint();
        el.append(h('div.adx-wrap', head, body));
      }catch(e){ console.error(e); }
      return r;
    };
  };
  wrap(); setTimeout(wrap, 0);
})();
