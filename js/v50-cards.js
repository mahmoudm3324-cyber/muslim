/* ===== 5.0 cards: one place for how cards look, which of them show and in what order (the same as the native app, CardStyle.kt)
   cfg.cardAll {op, tint, size, r, st}: every card · cfg.cardStyle[key]: a home card's own on top
   A long press on a card of «الرئيسية» or «المزيد» opens its settings. ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
const DESIGNS = [['', 'الأصلي'], ['flat', 'مصمت'], ['glass', 'زجاجي'], ['outline', 'محدّد'], ['raised', 'بارز'], ['soft', 'ناعم'], ['grad', 'متدرّج'], ['frame', 'مزخرف'], ['stripe', 'شريط جانبي']];
/* how solid a design makes the card when no transparency was chosen */
const ALPHA = {flat:100, raised:100, frame:100, stripe:100, soft:96, glass:38, outline:18};
const GOLD = '#c9a443';

/* the cards of the other pages, as one group per page; a section of «المزيد» (grp:…) takes that page's style under its own */
const PAGES = [['page:adhkar', 'صفحة الأذكار'], ['page:prayer', 'صفحة الصلاة'], ['page:quran', 'صفحة المصحف'], ['page:more', 'صفحة المزيد']];
const all = ()=>M.cfg.cardAll || {};
const own = ()=>M.cfg.cardStyle || {};
const look = key=>Object.assign({op:0, tint:'', size:'', r:0, st:''}, all(), key && key.startsWith('grp:') ? own()['page:more'] || {} : {}, key ? own()[key] || {} : {});
const isHome = key=>!!(M.HOME_ORDER || []).some(x=>x[0] === key);
const pageName = key=>(PAGES.find(x=>x[0] === key) || [])[1] || (key && key.startsWith('grp:') ? 'قسم ' + key.slice(4) : '');
const nameOf = key=>((M.HOME_ORDER || []).find(x=>x[0] === key) || [])[1] || pageName(key);

/* one property for a card, or for all of them (which clears the cards' own value of it) */
function put(key, prop, v){
  const A = Object.assign({}, all()), O = JSON.parse(JSON.stringify(own()));
  if(key){ O[key] = Object.assign({}, O[key], {[prop]:v}); }
  else { A[prop] = v; Object.values(O).forEach(o=>delete o[prop]); }
  M.save({cardAll:A, cardStyle:O}); apply();
}
function reset(key){
  if(key){ const O = Object.assign({}, own()); delete O[key]; M.save({cardStyle:O}); } else M.save({cardAll:{}, cardStyle:{}});
  apply();
}

/* ---------- the style sheet made from the choices ---------- */
function rules(plain, accent, L){
  const out = [], d = [], a = [];
  const alpha = L.op || ALPHA[L.st] || 0, layers = [];
  if(L.r) { d.push('border-radius:' + L.r + 'px!important'); a.push('border-radius:' + L.r + 'px!important'); }
  if(alpha) d.push('background-color:color-mix(in srgb,var(--cs-base) ' + alpha + '%,transparent)!important', 'background-image:none!important');
  if(L.st === 'soft') d.push('background-color:color-mix(in srgb,var(--p) 14%,var(--cs-base))!important');
  const tint = L.tint === 'accent' ? 'var(--p)' : L.tint;
  if(tint) layers.push('linear-gradient(color-mix(in srgb,' + tint + ' 30%,transparent),color-mix(in srgb,' + tint + ' 30%,transparent))');
  if(L.st === 'grad'){ layers.push('linear-gradient(150deg,color-mix(in srgb,var(--p) 32%,transparent),color-mix(in srgb,var(--p) 3%,transparent))'); a.push('background-image:linear-gradient(150deg,rgba(255,255,255,.3),transparent)!important'); }
  if(L.st === 'glass') layers.push('linear-gradient(180deg,rgba(255,255,255,.14),transparent)');
  if(layers.length) d.push('background-image:' + layers.join(',') + '!important');
  const both = css=>{ d.push(css(false)); a.push(css(true)); };
  if(L.st === 'flat') both(()=>'box-shadow:none!important;border-color:transparent!important');
  if(L.st === 'glass') both(()=>'border:1.2px solid rgba(255,255,255,.32)!important;-webkit-backdrop-filter:blur(14px)!important;backdrop-filter:blur(14px)!important');
  if(L.st === 'outline') both(on=>'box-shadow:inset 0 0 0 1.8px ' + (on ? 'rgba(255,255,255,.85)' : 'color-mix(in srgb,var(--p) 80%,transparent)') + '!important');
  if(L.st === 'raised') both(()=>'box-shadow:0 16px 30px -12px rgba(0,0,0,.55),0 2px 6px rgba(0,0,0,.18)!important');
  if(L.st === 'frame') both(on=>'box-shadow:inset 0 0 0 1.6px ' + GOLD + ',inset 0 0 0 5px ' + (on ? 'transparent' : 'color-mix(in srgb,var(--cs-base) 40%,transparent)') + ',inset 0 0 0 6px rgba(201,164,67,.55)!important');
  if(L.st === 'stripe') both(on=>'box-shadow:inset calc(var(--cs-side) * 5px) 0 0 ' + (on ? '#fff' : 'var(--p)') + '!important');
  if(d.length) out.push(plain + '{' + d.join(';') + '}');
  if(a.length) out.push(accent + '{' + a.join(';') + '}');
  if(L.size){ const p = L.size === 's' ? 11 : 22; out.push(plain.split(',').map(s=>s + '.pad').join(',') + ',' + accent.split(',').map(s=>s + '.pad').join(',') + '{padding:' + p + 'px!important}'); }
  return out;
}
function apply(){
  let el = document.getElementById('card-style');
  if(!el){ el = h('style', {id:'card-style'}); document.head.append(el); }
  let out = rules('html .card:not(.accent):not(.cs-mini)', 'html .card.accent:not(.cs-mini)', look(''));
  /* a page first, then the sections inside «المزيد», then the home cards */
  const keys = Object.keys(own()), rank = k=>k.startsWith('page:') ? 0 : k.startsWith('grp:') ? 1 : 2;
  if(own()['page:more']) document.querySelectorAll('#screen-more .mr-g[data-ck^="grp:"]').forEach(n=>{ if(!keys.includes(n.dataset.ck)) keys.push(n.dataset.ck); });
  keys.sort((a, b)=>rank(a) - rank(b)).forEach(k=>{
    const L = look(k);
    if(k.startsWith('grp:') || k === 'page:more'){
      const groups = k === 'page:more' ? ['html body .mr-g.mg', 'html body .mr-pins', 'html body #screen-more .card'] : ['html body .mr-g.mg[data-ck="' + k.replace(/"/g, '') + '"]'];
      out = out.concat(rules(groups.join(','), 'html body #screen-more .card.accent', L)); return;
    }
    const page = k.startsWith('page:'), base = page ? '#screen-' + k.slice(5) : '[data-ck="' + k + '"]';
    const list = (cls)=>[page ? 'html body .cs-stage [data-ck="' + k + '"].card' + cls : 'html body ' + base + '.card' + cls, 'html body ' + base + ' .card' + cls].concat(page ? ['html body .cs-stage [data-ck="' + k + '"] .card' + cls] : []).join(',');
    out = out.concat(rules(list(':not(.accent):not(.cs-mini)'), list('.accent'), L)); });
  /* the little samples of each design */
  DESIGNS.forEach(([id])=>{ out = out.concat(rules('html body .cs-mini[data-cd="' + id + '"]:not(.accent)', 'html body .cs-mini[data-cd="' + id + '"].accent', {st:id, tint:look('').tint})); });
  el.textContent = out.join('\n');
}

/* ---------- the pieces of the screens ---------- */
/* the real cards as they are on the home page: the chosen one, or the next prayer and the day's times */
/* a real card of another page (the page is drawn once if it was never opened) */
function pageSample(key){
  const tab = key.startsWith('grp:') ? 'more' : key.slice(5);
  let sc = document.getElementById('screen-' + tab);
  if(!sc){ sc = h('section.screen', {id:'screen-' + tab}); const host = document.getElementById('screens'); if(host) host.append(sc); }
  if(!sc.childElementCount && M.screens[tab]) try{ M.screens[tab].build(sc); }catch(e){}
  const pick = key.startsWith('grp:') ? '.mr-g[data-ck="' + key.replace(/"/g, '') + '"]' : {prayer:'.prayer-hero', adhkar:'.pops-adh', more:'.mr-g', quran:'.card'}[tab];
  return sc.querySelector(pick) || sc.querySelector('.card');
}
function stage(key){
  const box = h('div.cs-stage', {'aria-hidden':'true'});
  if(pageName(key)){
    const n = pageSample(key);
    if(n){ const c = n.cloneNode(true); c.removeAttribute('id'); if(key.startsWith('page:') && key !== 'page:more') c.dataset.ck = key; box.append(c); return box; }
  }
  const home = document.getElementById('screen-home');
  if(home && !home.querySelector('[data-ck]') && M.screens.home) try{ M.screens.home.build(home); }catch(e){}
  const keys = key ? [key] : ['prayer', 'times'];
  keys.forEach(k=>{ if(home) home.querySelectorAll('[data-ck="' + k + '"]').forEach(n=>{ const c = n.cloneNode(true); c.removeAttribute('id'); box.append(c); }); });
  if(!box.childElementCount && key === 'ramadan' && M.ramadanCard) box.append(M.ramadanCard(true));
  if(!box.childElementCount) box.append(h('div.card.pad', {dataset:{ck:key || ''}}, h('b', nameOf(key) || 'معاينة البطاقة'), h('div.small.muted', 'هكذا يظهر الكلام فوق البطاقة بهذه الإعدادات')));
  return box;
}
function designs(key, redraw){
  const L = look(key);
  return h('div.cs-designs', ...DESIGNS.map(([id, t])=>h('button.cs-d' + (L.st === id ? '.on' : ''), {'aria-pressed':String(L.st === id), onclick:()=>{ put(key, 'st', id); M.haptic && M.haptic(6); redraw(); }},
    h('div.card.pad.cs-mini', {dataset:{cd:id}}, h('i'), h('i')), h('span', t))));
}
function controls(key, redraw){
  const L = look(key);
  const sec = (ic, t, v, ...kids)=>h('section.cs-sec', h('div.cs-h', M.ic(ic), h('b', t), v ? h('span', v) : null), ...kids);
  const val = h('span', L.op ? M.n(L.op) + '٪' : 'تلقائي');
  const rg = h('input', {type:'range', min:20, max:100, step:5, value:L.op || 82, 'aria-label':'الشفافية', oninput:e=>{ put(key, 'op', +e.target.value); val.textContent = M.n(+e.target.value) + '٪'; auto.classList.remove('on'); }});
  const auto = h('button.chip' + (L.op ? '' : '.on'), {onclick:()=>{ put(key, 'op', 0); redraw(); }}, 'تلقائي');
  const dot = (v, label, bg, mark)=>h('button.cs-dot' + (L.tint.toLowerCase() === v.toLowerCase() ? '.on' : ''), {'aria-label':label, title:label, style:'background:' + bg, onclick:()=>{ put(key, 'tint', v); redraw(); }}, L.tint.toLowerCase() === v.toLowerCase() ? '✓' : mark || '');
  return h('div.col-flex.cs-ctl',
    h('section.cs-sec', h('div.cs-h', M.ic('eye'), h('b', 'الشفافية'), val), rg, h('div.cs-ends', h('small', 'شفافة'), h('small', 'معتمة')), auto),
    sec('t:palette', 'اللون', null, h('div.cs-dots', dot('', 'بدون لون', 'var(--s1,var(--s2))', '✕'), dot('accent', 'لون التطبيق', 'var(--p)', '★'), ...(M.ACCENTS || []).map(([c, t])=>dot(c, t, c)))),
    sec('fullscreen', 'الحجم', null, M.seg([['s', 'مدمجة'], ['n', 'عادية'], ['l', 'واسعة']], L.size || 'n', v=>put(key, 'size', v === 'n' ? '' : v))),
    sec('t:color-swatch', 'الزوايا', null, h('div.cs-corners', ...[[0, 'تلقائي'], [8, 'حادة'], [20, 'متوسطة'], [34, 'دائرية']].map(([r, t])=>h('button' + (L.r === r ? '.on' : ''), {onclick:()=>{ put(key, 'r', r); redraw(); }},
      h('i', {style:'border-radius:' + (r ? r / 2 + 2 : 10) + 'px'}), h('span', t))))));
}
function hidden(redraw){
  const list = (M.HOME_ORDER || []).filter(([k])=>!M.homeOn(k));
  if(!list.length) return null;
  const show = keys=>{ const B = Object.assign({}, M.cfg.homeBlocks); keys.forEach(k=>B[k] = true); M.save('homeBlocks', B); M.haptic && M.haptic(8); M.refreshScreen && M.refreshScreen('home'); redraw(); };
  return h('section.cs-sec', h('div.cs-h', M.ic('t:eye-off'), h('b', 'البطاقات المخفية')), h('small.muted', 'اضغط اسم البطاقة لتعود إلى الصفحة الرئيسية'),
    h('div.chips.cs-hid', ...list.map(([k, t])=>h('button.chip', {onclick:()=>{ show([k]); M.toast('ظهرت البطاقة'); }}, '+ ' + t))),
    list.length > 1 ? h('button.btn.tonal.sm', {onclick:()=>show(list.map(x=>x[0]))}, M.ic('eye'), 'أظهر الكل') : null);
}
function move(key, d){
  const a = M.homeOrder(), i = a.indexOf(key); if(i < 0) return;
  // past the cards that are not on screen: the hidden ones, and Ramadan's outside the month
  const gone = k=>!M.homeOn(k) || (k === 'ramadan' && M.hijri(new Date()).m !== 9);
  let j = i + d; while(j >= 0 && j < a.length && gone(a[j])) j += d;
  if(j < 0 || j >= a.length){ M.toast(d < 0 ? 'هي أول بطاقة' : 'هي آخر بطاقة'); return; }
  a.splice(i, 1); a.splice(j, 0, key); M.save('homeOrder', a); M.refreshScreen && M.refreshScreen('home');
}

/* ---------- the sheet of one card (long press) or of all of them ---------- */
M.openCardSheet = function(key){
  if(key && !nameOf(key)) key = '';
  apply();
  const body = h('div.col-flex.cs-sheet'); let sh;
  const draw = ()=>{
    body.replaceChildren(...[stage(key), h('section.cs-sec', h('div.cs-h', M.ic('t:layout-board'), h('b', 'الشكل'), h('span', (DESIGNS.find(x=>x[0] === look(key).st) || DESIGNS[0])[1])), designs(key, draw)), controls(key, draw),
      isHome(key) ? h('div.cs-tools',
        h('button', {onclick:()=>move(key, -1)}, M.ic('chevUp'), 'لأعلى'), h('button', {onclick:()=>move(key, 1)}, M.ic('chevDown'), 'لأسفل'),
        h('button', {onclick:()=>{ const B = Object.assign({}, M.cfg.homeBlocks); B[key] = false; M.save('homeBlocks', B); M.refreshScreen && M.refreshScreen('home'); sh.close(); M.toast('أُخفيت البطاقة — تعيدها من إعدادات البطاقات'); }}, M.ic('t:eye-off'), 'إخفاء')) : null,
      key ? h('button.btn.block', {onclick:()=>{ M.save({cardAll:Object.assign({}, look(key)), cardStyle:{}}); apply(); M.toast('طُبّقت على كل البطاقات'); }}, M.ic('check'), 'طبّق على كل البطاقات') : null,
      key === 'prayer' || key === 'page:prayer' ? h('button.btn.tonal.block', {onclick:()=>{ sh.close(); M.openSub('heroimg'); }}, M.ic('image'), 'صورة بطاقة الصلاة') : null,
      hidden(draw),
      h('button.btn.tonal.block', {onclick:()=>{ sh.close(); target = key; tab = 'shapes'; M.openSub('cards'); }}, M.ic('settings'), 'إعدادات البطاقات الشاملة'),
      h('div.row-flex.gap-s',
        key ? h('button.btn.tonal.sm.grow', {onclick:()=>{ sh.close(); setTimeout(()=>M.openCardSheet(''), 250); }}, M.ic('grid'), 'كل البطاقات') : null,
        h('button.btn.tonal.sm.grow', {onclick:()=>{ reset(key); draw(); }}, M.ic('refresh'), 'الافتراضي'))].filter(Boolean));
  };
  draw();
  sh = M.sheet({title:isHome(key) ? 'بطاقة: ' + nameOf(key) : key ? 'بطاقات: ' + nameOf(key) : 'إعدادات كل البطاقات', content:body});
};

/* ---------- the comprehensive screen (replaces the old list of «إعدادات البطاقات») ---------- */
let target = '', tab = 'shapes';
function orderTab(host, redraw){
  const order = M.homeOrder();
  const list = h('div.list.card');
  order.forEach((k, i)=>{
    const def = M.HOME_ORDER.find(x=>x[0] === k); if(!def) return;
    const mv = d=>{ const a = M.homeOrder(), j = i + d; if(j < 0 || j >= a.length) return; [a[i], a[j]] = [a[j], a[i]]; M.save('homeOrder', a); redraw(); };
    list.append(h('div.item.static', h('div.grow', h('div.t', def[1]), def[2] ? h('div.s', def[2]) : null),
      h('button.icon-btn', {'aria-label':'شكل ' + def[1], onclick:()=>{ target = k; tab = 'shapes'; redraw(); }}, M.ic('palette')),
      M.reorder(i, order.length, mv),
      M.switchEl(M.homeOn(k), v=>{ const x = Object.assign({}, M.cfg.homeBlocks); x[k] = v; M.save('homeBlocks', x); })));
  });
  host.append(list, h('div.section-h', 'بطاقاتي'));
  const cc = M.cfg.customCards || [];
  cc.forEach((c, i)=>host.append(h('div.item.card.static', h('div.grow', h('div.t', c.title), h('div.s', c.text)), h('button.icon-btn.tonal', {'aria-label':'حذف', onclick:()=>{ M.save('customCards', cc.filter((_, j)=>j !== i)); redraw(); }}, M.ic('trash')))));
  host.append(h('button.btn.tonal.block', {onclick:()=>{
    const t = h('input.field', {placeholder:'عنوان البطاقة'}), x = h('textarea.field', {placeholder:'النص (دعاء، ذكر، تذكير…)', rows:4});
    const sh = M.sheet({title:'بطاقة جديدة', content:h('div.col-flex', t, x, h('button.btn.block', {onclick:()=>{ if(!x.value.trim()) return; M.save('customCards', (M.cfg.customCards || []).concat([{title:t.value.trim() || 'بطاقتي', text:x.value.trim()}])); sh.close(); redraw(); }}, 'إضافة'))});
  }}, M.ic('plus'), 'إضافة بطاقة'));
  host.append(h('button.btn.ghost.block', {style:'margin-top:8px', onclick:()=>{ M.save({homeOrder:[], homeBlocks:{prayer:true, times:true, ayah:true, progress:true, quick:true, dhikr:true}}); redraw(); }}, 'استعادة الترتيب الافتراضي'));
}
const S = M.SETSUB = M.SETSUB || {};
S.cards = {title:'إعدادات البطاقات', build(b){
  const root = h('div.col-flex.cs-studio'); b.append(root);
  const draw = ()=>{
    const host = h('div.col-flex');
    if(tab === 'order') orderTab(host, draw);
    else {
      const chips = h('div.chips.cs-targets', h('button.chip' + (target ? '' : '.on'), {onclick:()=>{ target = ''; draw(); }}, 'كل البطاقات'),
        ...PAGES.map(([k, n])=>h('button.chip' + (target === k ? '.on' : ''), {onclick:()=>{ target = k; draw(); }}, n)),
        ...M.homeOrder().filter(k=>M.homeOn(k) && nameOf(k)).map(k=>h('button.chip' + (target === k ? '.on' : ''), {onclick:()=>{ target = k; draw(); }}, nameOf(k))));
      host.append(chips, stage(target), tab === 'shapes' ? designs(target, draw) : controls(target, draw),
        h('button.btn.tonal.block', {onclick:()=>{ reset(target); draw(); }}, M.ic('refresh'), target ? 'رجّع هذه البطاقة إلى الأصل' : 'رجّع كل البطاقات إلى الأصل'));
    }
    root.replaceChildren(M.seg([['shapes', 'الأشكال'], ['custom', 'التخصيص'], ['order', 'الترتيب والإظهار']], tab, v=>{ tab = v; draw(); }), host);
  };
  draw();
}};

/* ---------- the long press, on the outer cards of «الرئيسية» and «المزيد» only ---------- */
let timer = 0, from = null, fired = false;
const cancel = ()=>{ clearTimeout(timer); from = null; };
function cardAt(t){
  const host = t.closest && t.closest('#screen-home, #screen-adhkar, #screen-prayer, #screen-quran, #screen-more'); if(!host) return null;
  /* in «المزيد» a section's card opens from its icon (a long press on a tile pins the section) */
  const icon = t.closest('.mr-gi'); if(icon){ const g = icon.closest('.mr-g'); return g && g.dataset.ck ? g : null; }
  /* a card with a long press of its own (the adhkar tiles pin) keeps it */
  if(t.closest('input, textarea, select, .tile, .sec-tile, .reorder, [data-hold]')) return null;
  let c = t.closest('.card'); if(!c || !host.contains(c)) return null;
  for(let up = c.parentElement.closest('.card'); up && host.contains(up); up = up.parentElement.closest('.card')) c = up;
  return c;
}
document.addEventListener('pointerdown', e=>{
  fired = false; cancel();
  const c = cardAt(e.target); if(!c || e.button > 0) return;
  from = [e.clientX, e.clientY];
  timer = setTimeout(()=>{ fired = true; from = null; M.haptic && M.haptic(20);
    const host = c.closest('.screen'), tab = host ? host.id.replace('screen-', '') : '', k = c.closest('[data-ck]');
    M.openCardSheet(tab === 'home' || tab === 'more' ? (k && k.dataset.ck) || (tab === 'more' ? 'page:more' : '') : 'page:' + tab); }, 600);
}, true);
document.addEventListener('pointermove', e=>{ if(from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 10) cancel(); }, true);
['pointerup', 'pointercancel', 'scroll'].forEach(n=>document.addEventListener(n, cancel, true));
document.addEventListener('click', e=>{ if(fired){ fired = false; e.preventDefault(); e.stopPropagation(); } }, true);
document.addEventListener('contextmenu', e=>{ if(cardAt(e.target)) e.preventDefault(); }, true);

apply();
/* the sections of «المزيد» are drawn when the page first opens: the page's style reaches them then */
if(M.on) M.on('tab', id=>{ if(id === 'more') setTimeout(apply, 60); });
})();
