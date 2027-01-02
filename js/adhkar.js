/* ===== Adhkar & supplications ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
M.screens = M.screens || {};
const D = M.ADHKAR;

const PROG_KEY = 'adhkarProg';
function prog(){ return M.store.get(PROG_KEY, {}); }
function saveProg(p){
  const keys = Object.keys(p).sort(); while(keys.length > 14){ delete p[keys.shift()]; }
  M.store.set(PROG_KEY, p);
}
const favs = ()=>new Set(M.store.get('adhkarFavs', []));
const saveFavs = s=>M.store.set('adhkarFavs', Array.from(s));

// textual helpers
async function textOf(it, variant){
  const r = await textOf0(it, variant); return M.cfg.noTashkeel ? r.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '') : r;
}
async function textOf0(it, variant){
  if(it.ref){
    await M.loadQuran();
    return it.ref.map(r=>{ const [s, a] = r.split(':').map(Number); return M.ayahText(s, a); }).join(' ')+' ';
  }
  if(typeof it.t === 'object') return it.t[variant || 'm'];
  return it.t;
}
function prayerKeyNow(){ try{ const i = M.nextPrayer(); const prev = i.prev.k; return prev === 'sunrise' ? 'fajr' : prev; }catch(e){ return 'fajr'; } }

const TONE = {morning:'sun', evening:'dusk', after:'teal', sleep:'night', wake:'sky', duas:'green', misc:'green', favs:'rose', mine:'green'};
const CATS = [
 {id:'morning', title:'أذكار الصباح', icon:'sunrise', desc:'من الفجر حتى الضحى', trk:'adhkar_morning'},
 {id:'evening', title:'أذكار المساء', icon:'moon', desc:'من العصر حتى المغرب', trk:'adhkar_evening'},
 {id:'after', title:'أذكار بعد الصلاة', icon:'mosque', desc:'بعد كل فريضة'},
 {id:'sleep', title:'أذكار النوم', icon:'star', desc:'قبل النوم', trk:'misc_sleep'},
 {id:'wake', title:'أذكار الاستيقاظ', icon:'sun', desc:'عند الاستيقاظ من النوم', trk:'fajr_wake'},
 {id:'misc', title:'أذكار متنوعة', icon:'beads', desc:'الخلاء، الوضوء، المنزل، المسجد…'},
 {id:'duas', title:'أدعية من القرآن', icon:'quran', desc:'أدعية الأنبياء والصالحين'},
 {id:'favs', title:'المفضلة', icon:'heart', desc:'أذكارك المحفوظة'},
 {id:'mine', title:'دعواتي', icon:'note', desc:'للوالدين والأحباب والخاصة'}
];

function itemsFor(cat, ctx){
  if(cat === 'morning' || cat === 'evening'){
    const v = cat === 'morning' ? 'm' : 'e';
    const out = D.MORNING_EVENING.filter(i=>!i.only || i.only === v).map(i=>({...i, v, id:cat+'_'+i.id, n:(M.cfg.dua100 && i.id === 'tahlil' && i.n < 100) ? 100 : i.n}));
    if(cat === 'evening' && M.cfg.eveBaqara) out.push({id:'eve_baqara', ref:['2:285','2:286'], n:1, src:'البقرة: ٢٨٥–٢٨٦', g:'صحيح', fadl:'«مَنْ قَرَأَ بِالْآيَتَيْنِ مِنْ آخِرِ سُورَةِ الْبَقَرَةِ فِي لَيْلَةٍ كَفَتَاهُ» — متفق عليه'});
    if(cat === 'evening' && M.cfg.eveIstighfar) out.push({id:'eve_istighfar', t:'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', n:100, src:'رواه البخاري', g:'صحيح', fadl:'كان النبي ﷺ يستغفر الله في اليوم أكثر من سبعين مرة'});
    return out;
  }
  if(cat === 'after'){
    const three = ctx && (ctx.prayer === 'fajr' || ctx.prayer === 'maghrib');
    const out = [];
    D.AFTER_PRAYER.forEach(i=>{
      if(i.id === 'mu3awwi'){
        const n = three ? 3 : 1;
        out.push({...i, n, id:'ap_'+i.id}, {id:'ap_falaq', ref:['113:1','113:2','113:3','113:4','113:5'], n, src:'سورة الفلق', g:'صحيح'}, {id:'ap_nas', ref:['114:1','114:2','114:3','114:4','114:5','114:6'], n, src:'سورة الناس', g:'صحيح'});
      } else out.push({...i, id:'ap_'+i.id});
    });
    return out;
  }
  if(cat === 'sleep') return D.SLEEP; if(cat === 'wake') return D.WAKE; if(cat === 'duas') return D.DUAS.map(d=>({...d, n:1, title:d.title}));
  return [];
}
function allItemsMap(){
  const m = {};
  ['morning','evening','after','sleep','wake','duas'].forEach(c=>itemsFor(c, {prayer:'fajr'}).forEach(i=>m[i.id] = {...i, cat:c}));
  D.MISC.forEach(g=>g.items.forEach((i, k)=>{ m[g.id+'_'+k] = {...i, id:g.id+'_'+k, cat:'misc', title:g.title+' — '+i.lbl}; }));
  return m;
}

/* ---- screen ---- */
const MORE = [["duas", "مكتبة الأدعية", "s:dua", "أكثر من ٦٠ دعاءً"], ["hal", "أدعية لكل حال", "heart", "حسب الموقف"], ["quranduas", "أدعية من القرآن", "s:tafsir", "من الآيات"], ["jami", "أدعية شاملة", "s:names", "جوامع الدعاء"], ["topics", "أدعية بالمواضيع", "s:list", "مرتّبة حسب الحاجة"], ["yusr", "أدعية التيسير", "s:dua", "عند الهم"], ["sick", "أدعية المريض", "s:heart", "للمريض وعائده"], ["loved", "أذكار الأحبة", "heart", "للأهل والأصدقاء"], ["tijan", "تيجان الذكر", "s:star8", "الأذكار السبعة"], ["tasabih", "تسابيح", "s:beads", "تسبيح وتهليل"], ["istighfar", "الاستغفار", "s:dua", "صيغ الاستغفار"], ["hamd", "الحمد والثناء", "s:quatrefoil", "حمد وثناء"], ["names", "أسماء الله الحسنى", "s:allah", "معانيها وأدعيتها"], ["ruqya2", "الرقية الشرعية", "s:ruqya", "آيات وأدعية"], ["adhkar2_hisn", "حصن المسلم", "s:dua", "كامل مع المصدر"], ["ibook", "موسوعة الأذكار", "note", "قراءة وبحث"]];
/* «تثبيت في الأعلى»: the ids kept in cfg.adhkarPins, shown under the tasbih in the order they were pinned.
   A group card's key: «duas» is also a daily list, so the library one is kept apart as «g:duas» */
const groupKey = id=>CATS.some(c=>c.id === id) ? 'g:' + id : id;
const pinIds = ()=>Array.isArray(M.cfg.adhkarPins) ? M.cfg.adhkarPins : [];
const togglePin = k=>{ const a = pinIds().slice(), i = a.indexOf(k); if(i >= 0) a.splice(i, 1); else a.push(k); M.save('adhkarPins', a); M.haptic && M.haptic(8); };
/* «طريقة العدّ» (cfg.cntMode): "down" shows what is left, "up" counts up in order */
M.countsUp = ()=>M.cfg.cntMode === 'up';
/* the counter's own switch (on the adhkar, duas and Hisn pages): from counting down to counting up, and back */
M.flipCount = ()=>{
  const up = !M.countsUp(); M.save('cntMode', up ? 'up' : 'down'); M.haptic(8);
  M.toast(up ? 'العدّ تصاعدي: ١ ثم ٢ … حتى يكتمل العدد' : 'العدّ تنازلي: يظهر الباقي ويتناقص حتى الصفر');
  return up;
};
/* the switch as a button: «dh-dir» is the pill on a category's head card (arrow and words), else a round icon button;
   after() repaints the counters on the page */
M.countDirBtn = (cls, after)=>{
  const b = h('button.'+cls);
  const paint = ()=>{
    const up = M.countsUp();
    b.setAttribute('aria-label', up ? 'العدّ تصاعدي — اضغط ليصير تنازليًا' : 'العدّ تنازلي — اضغط ليصير تصاعديًا');
    b.replaceChildren(M.ic(up ? 'arrowUp' : 'arrowDown'), ...(cls === 'dh-dir' ? [h('span', up ? 'العدّ تصاعدي' : 'العدّ تنازلي')] : []));
  };
  b.onclick = e=>{ e.stopPropagation(); M.flipCount(); paint(); if(after) after(); };
  paint(); return b;
};
M.screens.adhkar = {
  icon:'s:beads', label:'الأذكار',
  build(el){
    el.innerHTML = '';
    const today = prog()[M.dkey()] || {};
    el.append(h('div.page-top', h('div', h('h1', 'الأذكار والأدعية'), h('div.sub', 'حصن المسلم — مع المصدر ودرجة الحديث')),
      h('button.icon-btn.tonal', {'aria-label':'المسبحة', onclick:()=>M.openTasbih()}, M.ic('s:counter'))));
    // the tasbih and the reciters first, as small as the dua cards; then what was pinned, then the daily adhkar
    const pins = pinIds(), all = CATS.map(c=>[c.id, c.title, c.icon, c.desc]).concat(MORE.map(m=>[groupKey(m[0])].concat(m.slice(1)).concat([m[0]])));
    const small = (m, pk, strong)=>{
      const go = ()=>{ if(held) { held = false; return; } const cat = CATS.find(c=>c.id === m[0]); if(cat && pk && pk.indexOf('g:') !== 0) openCategory(cat.id); else if(m[0] === 'tasbih') M.openTasbih(); else M.sectionOpen(m[4] || m[0]); };
      const b = h('button.card.cat.ad-sm' + (strong ? '.ad-str' : ''), {onclick:go}, h('div.cat-ic', {html:M.icon(m[2])}), h('div.grow', h('div.bold', m[1]), h('div.tiny.muted', m[3])), pk && pins.includes(pk) ? h('span.ad-pin', M.ic('pin')) : null);
      if(pk) holdToPin(b, pk, m[1]);
      return b;
    };
    let held = false;
    const holdToPin = (b, pk, title)=>{
      let tm, x0, y0; const stop = ()=>clearTimeout(tm);
      b.dataset.hold = '1';
      b.addEventListener('pointerdown', e=>{ held = false; x0 = e.clientX; y0 = e.clientY; stop(); tm = setTimeout(async()=>{ held = true; M.haptic && M.haptic(20);
        const on = pinIds().includes(pk);
        if(await M.confirm(on ? 'يُزال من «المثبّتة» أعلى الصفحة' : 'يظهر تحت المسبحة أعلى صفحة الأذكار', on ? 'إلغاء التثبيت' : 'تثبيت في الأعلى', title)){ togglePin(pk); M.refreshScreen ? M.refreshScreen('adhkar') : this.build(el); } }, 550); });
      b.addEventListener('pointermove', e=>{ if(Math.hypot(e.clientX - x0, e.clientY - y0) > 10) stop(); });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev=>b.addEventListener(ev, stop));
      b.addEventListener('contextmenu', e=>e.preventDefault());
    };
    const head = (t, sub)=>h('div.row-flex.ad-head', h('div.bold.title-font.grow', t), sub ? h('div.tiny.muted', sub) : null);
    el.append(h('div.grid2.catgrid', small(['tasbih', 'المسبحة', 'beads', 'عدّاد بالاهتزاز والصوت'], null, true), small(['adhkaraudio', 'بأصوات القرّاء', 'play', 'استمع واضغط أي ذكر'], null, true)));
    const pinned = pins.map(k=>all.find(m=>m[0] === k)).filter(Boolean);
    if(pinned.length){ el.append(head('المثبّتة', 'اضغط مطولًا لإلغاء التثبيت')); el.append(h('div.grid2.catgrid', ...pinned.map(m=>small(m, m[0])))); }
    el.append(head('أذكار اليوم', 'حصن المسلم — مع المصدر ودرجة الحديث'));
    const grid = h('div.grid2.catgrid');
    CATS.forEach(c=>{
      let pct = null;
      if(c.id === 'morning' || c.id === 'evening'){ const its = itemsFor(c.id); const done = its.filter(i=>(today[i.id] || 0) >= i.n).length; pct = its.length ? done / its.length : 0; }
      const b = h('button.card.cat', {onclick:()=>{ if(held){ held = false; return; } openCategory(c.id); }},
        h('div.cat-ic', {html:M.icon(c.icon)}), pins.includes(c.id) ? h('span.ad-pin', M.ic('pin')) : null, h('div.bold', c.title), h('div.tiny.muted', c.desc),
        pct != null ? h('div.bar.sm', h('i', {style:'width:'+Math.round(pct*100)+'%'})) : null);
      holdToPin(b, c.id, c.title);
      grid.append(b);
    });
    el.append(grid);
    if(!pinned.length) el.append(h('div.row-flex.ad-hint', M.ic('pin'), h('div.tiny.muted', 'اضغط مطولًا على أي قسم واختر «تثبيت في الأعلى» ليظهر تحت المسبحة')));
    [['الأدعية', ['duas', 'hal', 'quranduas', 'jami', 'topics', 'yusr', 'sick', 'loved']], ['الذكر والتسبيح', ['tijan', 'tasabih', 'istighfar', 'hamd', 'names']], ['مراجع وحماية', ['ruqya2', 'adhkar2_hisn', 'ibook']]].forEach(([t, ids])=>{
      const list = ids.map(id=>MORE.find(m=>m[0] === id)).filter(m=>m && !(M.SECTIONS && !M.SECTIONS.some(x=>x[0] === m[0])) && !pins.includes(groupKey(m[0])));
      if(list.length) el.append(head(t), h('div.grid2.catgrid', ...list.map(m=>{ const pk = groupKey(m[0]); return small([pk].concat(m.slice(1)).concat([m[0]]), pk); })));
    });
  }
};

function openCategory(cat, ctx){
  const meta = CATS.find(c=>c.id === cat);
  ctx = ctx || {};
  const SND = {morning:'r_morning', evening:'r_evening'};
  const actions = SND[cat] && M.playSound ? [h('button.icon-btn', {'aria-label':'استماع', onclick:function(){ M.playSound(SND[cat]); }}, M.ic('volume'))] : [];
  const view = M.openView({id:'adhkar-'+cat, title:meta.title, actions, onClose:()=>{ if(SND[cat] && M.stopSound) M.stopSound(); if(M.cfg.keepAwake && M.keepAwake) M.keepAwake(false); }});
  const body = view.body;
  if(cat === 'misc') return drawMisc(body, view);
  if(cat === 'favs') return drawFavs(body);
  if(cat === 'mine') return drawMine(body);
  if(cat === 'after'){
    ctx.prayer = ctx.prayer || prayerKeyNow();
    const chips = M.chips([['fajr','الفجر'],['dhuhr','الظهر'],['asr','العصر'],['maghrib','المغرب'],['isha','العشاء']], ctx.prayer, v=>{ ctx.prayer = v; draw(); });
    body.append(chips);
  }
  if(M.cfg.keepAwake && M.keepAwake){ M.keepAwake(true); }
  if(M.cfg.showNextBar){ const nb = h('div.chip.on', {style:'width:100%;justify-content:center;margin-bottom:8px'}); const tk = ()=>{ try{ const i = M.nextPrayer(); nb.textContent = (i.next.k === 'sunrise' ? 'الشروق' : 'صلاة '+M.prayerLabel(i.next.k))+' بعد '+M.n(M.fmtDur(i.next.t - new Date())); }catch(e){} }; tk(); const un = M.every(()=>{ if(!nb.isConnected){ un(); return; } tk(); }); body.append(nb); }
  const list = h('div.dh-list'); const head = h('div.card.pad.dh-head'); body.append(head, list);
  /* counting by voice: the page's own dhikr are followed word by word; the one said to its end is marked, whichever it is */
  let reading = null;
  if(M.cfg.voiceCount !== false && M.voiceBar){
    const open = ()=>[...list.querySelectorAll('.dhikr:not(.done)')];
    const vb = M.voiceBar(id=>{
      const c = (id && list.querySelector('.dhikr[data-id="'+CSS.escape(id)+'"]')) || open()[0]; if(!c){ M.toast('أتممت الأذكار'); vb.stop(); return; }
      c.click(); c.classList.add('heard'); setTimeout(()=>c.classList.remove('heard'), 1800);
      if(!c.classList.contains('done')) return;
      const n = open()[0]; if(!n){ vb.stop(); return; }
      // the page follows only the one who is not reading somewhere else
      if(!reading || Date.now() - reading > 4000) setTimeout(()=>n.scrollIntoView({block:'center', behavior:'smooth'}), 250);
    }, {phrase:()=>{ const c = open()[0]; return c ? c.querySelector('.dh-text').textContent : ''; },
      targets:()=>open().slice(0, 12).map(c=>({id:c.dataset.id, text:c.querySelector('.dh-text').textContent}))});
    vb.classList.add('vc-sticky'); body.insertBefore(vb, list);   // it stops the microphone by itself when the page closes
    ['touchmove', 'wheel'].forEach(k=>body.addEventListener(k, ()=>{ reading = Date.now(); }, {passive:true}));
  }
  draw().then(()=>{ const vb = body.querySelector('.vc-bar'); if(vb) vb.refresh(); if(M.cfg.adhResume){ const f = list.querySelector('.dhikr:not(.done)'); if(f) setTimeout(()=>f.scrollIntoView({block:'center'}), 100); } });
  async function draw(){
    list.innerHTML = ''; head.innerHTML = '';
    const items = itemsFor(cat, ctx), P = prog(), tk = M.dkey(); const day = P[tk] = P[tk] || {};
    const key = i=>cat === 'after' ? i.id+'@'+ctx.prayer : i.id;
    const doneN = ()=>items.filter(i=>(day[key(i)] || 0) >= i.n).length;
    const ring = M.ring(items.length ? doneN() / items.length : 0, 62, 6, M.n(doneN())+'/'+M.n(items.length));
    const painters = [];   // each card's counter, repainted when the way of counting is switched
    const hdr = h('div.dh-hrow', h('span.dh-hic', {html:M.icon(meta.icon)}),
      h('div.grow', h('div.dh-ht.title-font', meta.title), h('div.small.dh-hs', 'تم '+M.n(doneN())+' من '+M.n(items.length)),
        M.countDirBtn('dh-dir', ()=>painters.forEach(p=>p()))), ring);
    const tool = (ic, label, fn)=>h('button.dh-tool', {'aria-label':label, onclick:fn}, M.ic(ic), h('span', label));
    const tools = h('div.dh-tools',
      tool('layers', 'واحدًا واحدًا', async()=>{ const list = []; for(const i of items) list.push([await textOf(i, i.v), i.n || 1, [i.src, i.g].filter(Boolean).join(' — ')]); M.dhikrPager(meta.title, list, {start:Math.max(0, items.findIndex(i=>(day[key(i)] || 0) < i.n))}); }),
      tool('t:typography', 'حجم الخط', ()=>{ const v = ((+M.cfg.dhSize || 1) + 0.1); M.save('dhSize', v > 1.45 ? 0.85 : +v.toFixed(2)); list.style.setProperty('--dhfs', M.cfg.dhSize); }),
      tool('refresh', 'إعادة', ()=>{ items.forEach(i=>{ delete day[key(i)]; }); saveProg(P); if(trkId()) M.T && M.T.check(M.dkey(), trkId(), false); draw(); }));
    const bar = {firstChild:{style:{}}};
    head.className = 'dh-hero tone-' + (TONE[cat] || 'green');
    head.append(hdr, tools);
    list.style.setProperty('--dhfs', +M.cfg.dhSize || 1);
    const favSet = favs();
    const tally = ()=>{ const d = doneN(); hdr.querySelector('.dh-hs').textContent = 'تم '+M.n(d)+' من '+M.n(items.length); ring.set(d / items.length); const rt = ring.querySelector('.rt'); if(rt) rt.textContent = M.n(d)+'/'+M.n(items.length); return d; };
    let idx = 0;
    for(const it of items){
      idx++;
      const txt = await textOf(it, it.v);
      const k = key(it); const left = ()=>Math.max(0, it.n - (day[k] || 0));
      const countBtn = h('button.dh-count'+(M.cfg.cntGreen ? '.green' : ''), {'aria-label':'عدّ', style:M.cfg.cntSize && M.cfg.cntSize !== 1 ? 'transform:scale('+M.cfg.cntSize+')' : ''});
      // back to the start for this dhikr alone, beside its counter as on the iPhone
      const again = h('button.icon-btn.dh-again', {'aria-label':'تصفير العدّاد', title:'تصفير العدّاد', onclick:e=>{ e.stopPropagation(); delete day[k]; saveProg(P); M.haptic(8); paint(); tally(); }}, M.ic('refresh'));
      const card = h('article.card.dhikr'+(left() === 0 ? '.done' : ''), {'data-id':it.id},
        h('div.dh-top', h('span.dh-no.num', M.n(idx)), it.title ? h('div.dh-title.title-font', it.title) : h('div.grow'), it.n > 1 ? h('span.dh-rep', '× '+M.n(it.n)) : null),
        h('div.dh-text.qfont', txt),
        h('div.dh-meta', h('span.badge.gold', it.src), it.g ? h('span.badge.ok', it.g) : null),
        it.fadl && !M.cfg.hideFadl ? h('div.dh-fadl', h('b', 'فضله'), h('span', it.fadl)) : null,
        h('div.dh-actions',
          h('button.icon-btn', {'aria-label':'مفضلة', onclick:e=>{ e.stopPropagation(); const f = favs(); f.has(it.id) ? f.delete(it.id) : f.add(it.id); saveFavs(f); e.currentTarget.classList.toggle('on', f.has(it.id)); M.haptic(8); }}, M.ic('heart')),
          h('button.icon-btn', {'aria-label':'نسخ', onclick:e=>{ e.stopPropagation(); M.copy(txt.trim()+'\n['+it.src+']'); }}, M.ic('copy')),
          h('button.icon-btn', {'aria-label':'مشاركة', onclick:e=>{ e.stopPropagation(); M.share(txt.trim()+'\n['+it.src+']'); }}, M.ic('share')),
          h('span.grow'), again, countBtn));
      if(favSet.has(it.id)) card.querySelector('[aria-label="مفضلة"]').classList.add('on');
      const paint = ()=>{ const l = left(), f = it.n ? 1 - l / it.n : 1; countBtn.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" class="dc-t"/><circle cx="24" cy="24" r="21" class="dc-f" style="stroke-dashoffset:'+(132 * (1 - f)).toFixed(1)+'"/></svg>' + (l === 0 ? M.icon('check') : M.countsUp() ? '<b class="num">'+M.n(it.n - l)+'</b><small class="num dc-of">'+M.n(it.n)+'</small>' : '<b class="num">'+M.n(l)+'</b>'); card.classList.toggle('done', l === 0); again.hidden = l >= it.n; countBtn.style.visibility = M.cfg.cntOnlyNeeded && it.n <= 1 && l > 0 ? 'hidden' : ''; };
      paint(); painters.push(paint);
      card.addEventListener('click', ()=>{
        if(left() === 0) return;
        day[k] = (day[k] || 0) + 1; saveProg(P); if(left() === 0){ if(M.cfg.cntVibEnd !== false) M.haptic(30); } else if(M.cfg.cntVib !== false) M.haptic(10); if(M.cfg.cntSound) M.beep(880, .04, .08); paint();
        card.classList.remove('bump'); void card.offsetWidth; card.classList.add('bump');
        const d = tally();
        if(left() === 0){ M.beep(740, .08, .12); }
        if(d === items.length){
          const id = trkId(); if(id && M.T){ M.T.check(M.dkey(), id, true); }
          M.toast('أتممت '+meta.title+' — تقبّل الله منك', 3200); M.haptic(60);
        }
      });
      list.append(card);
    }
  }
  function trkId(){ if(cat === 'after') return ctx.prayer+'_adhkar'; return meta.trk; }
}
M.openAdhkarCategory = openCategory;

function drawMisc(body, view){
  const P = prog(), tk = M.dkey(); const day = P[tk] = P[tk] || {};
  D.MISC.forEach(g=>{
    const done = !!day[g.id];
    const card = h('article.card.pad.misc-g'+(done ? '.done' : ''),
      h('div.row-flex', h('div.grow.bold.title-font', g.title),
        h('button.btn.sm'+(done ? '' : '.tonal'), {onclick:e=>{
          const d = !day[g.id]; day[g.id] = d ? 1 : 0; saveProg(P); card.classList.toggle('done', d); e.currentTarget.className = 'btn sm'+(d ? '' : ' tonal'); e.currentTarget.innerHTML = (d ? M.icon('check') : '')+(d ? 'تم' : 'تعليم كمقروء');
          if(g.trk && M.T) M.T.check(M.dkey(), g.trk, d); M.haptic(14);
        }}, done ? M.ic('check') : null, done ? 'تم' : 'تعليم كمقروء')));
    if(g.link){ card.append(h('button.btn.tonal.block', {style:'margin-top:10px', onclick:()=>openCategory('sleep')}, 'فتح أذكار النوم')); }
    g.items.forEach(it=>{
      card.append(h('div.misc-i', h('div.small.muted', it.lbl), h('div.dh-text.qfont', it.t), h('div.dh-meta', h('span.badge.gold', it.src), it.g ? h('span.badge.ok', it.g) : null), it.fadl ? h('div.dh-fadl.small.muted', it.fadl) : null));
    });
    body.append(card);
  });
}

async function drawFavs(body){
  const f = favs(); await M.loadQuran(); const map = allItemsMap(); const ids = Array.from(f).filter(i=>map[i]);
  if(!ids.length){ body.append(h('div.empty', 'لا توجد أذكار مفضلة بعد.\nاضغط على القلب في أي ذكر لحفظه هنا.')); return; }
  for(const id of ids){
    const it = map[id]; const txt = await textOf(it, it.v);
    body.append(h('article.card.dhikr', it.title ? h('div.dh-title.title-font', it.title) : null, h('div.dh-text.qfont', txt), h('div.dh-meta', h('span.badge.gold', it.src), it.g ? h('span.badge.ok', it.g) : null),
      h('div.dh-actions', h('button.icon-btn.on', {onclick:e=>{ const s = favs(); s.delete(id); saveFavs(s); e.currentTarget.closest('.dhikr').remove(); }}, M.ic('heart')), h('button.icon-btn', {onclick:()=>M.copy(txt.trim())}, M.ic('copy')), h('button.icon-btn', {onclick:()=>M.share(txt.trim())}, M.ic('share')))));
  }
}

function drawMine(body){
  const GROUPS = ['عامة','للوالدين','للأحباب','للمرضى','للميت','للنفس'];
  let sel = 'الكل';
  const list = h('div');
  const chips = M.chips([['الكل','الكل'], ...GROUPS.map(g=>[g, g])], sel, v=>{ sel = v; draw(); });
  body.append(h('button.btn.block', {onclick:add}, M.ic('plus'), 'إضافة دعاء'), h('div', {style:'height:10px'}), chips, list);
  function data(){ return M.store.get('myDuas', []); }
  async function add(){
    const ta = h('textarea.field', {placeholder:'اكتب الدعاء…'});
    const gs = h('select.field', GROUPS.map(g=>h('option', {value:g}, g)));
    const r = await M.dialog({title:'دعاء جديد', body:h('div.col-flex', gs, ta), actions:[{label:'إلغاء', value:false, cls:'ghost'},{label:'حفظ', value:true, cls:''}]});
    if(r && ta.value.trim()){ const d = data(); d.push({id:Date.now(), g:gs.value, t:ta.value.trim()}); M.store.set('myDuas', d); draw(); }
  }
  function draw(){
    list.innerHTML = ''; const d = data().filter(x=>sel === 'الكل' || x.g === sel);
    if(!d.length){ list.append(h('div.empty', 'لا توجد أدعية هنا بعد.')); return; }
    d.slice().reverse().forEach(x=>list.append(h('article.card.dhikr', h('div.dh-meta', h('span.badge', x.g)), h('div.dh-text.qfont', x.t),
      h('div.dh-actions', h('button.icon-btn', {onclick:()=>M.copy(x.t)}, M.ic('copy')), h('button.icon-btn', {onclick:()=>M.share(x.t)}, M.ic('share')), h('span.grow'),
        h('button.icon-btn', {onclick:()=>{ M.store.set('myDuas', data().filter(y=>y.id !== x.id)); draw(); }}, M.ic('trash'))))));
  }
  draw();
}

M.adhkarProgressToday = function(){
  const day = prog()[M.dkey()] || {};
  const m = itemsFor('morning'), e = itemsFor('evening');
  return {morning:m.filter(i=>(day[i.id] || 0) >= i.n).length / m.length, evening:e.filter(i=>(day[i.id] || 0) >= i.n).length / e.length};
};
// short rotating dhikr for the home screen
M.dhikrOfTheDay = function(){
  const pool = [['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ','متفق عليه — «كلمتان خفيفتان على اللسان، ثقيلتان في الميزان»'],
    ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ','متفق عليه — «كنز من كنوز الجنة»'],
    ['أَسْتَغْفِرُ اللَّهَ الْعَظِيمَ الَّذِي لَا إِلَهَ إِلَّا هُوَ الْحَيَّ الْقَيُّومَ وَأَتُوبُ إِلَيْهِ','أبو داود والترمذي'],
    ['اللَّهُمَّ صَلِّ وَسَلِّمْ وَبَارِكْ عَلَى نَبِيِّنَا مُحَمَّدٍ','من صلى عليّ صلاة صلى الله عليه بها عشرًا — مسلم'],
    ['لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ','الأنبياء: ٨٧'],
    ['حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ','آل عمران: ١٧٣'],
    ['يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ','رواه الترمذي']];
  const d = new Date(); const i = (d.getFullYear()*366 + d.getMonth()*31 + d.getDate()) % pool.length; return pool[i];
};
})();
