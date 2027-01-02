/* ===== one place per feature =====
   Pages that did the same job, or that were small parts of one subject, are now tabs of a single screen.
   Their old ids keep working everywhere (shortcuts, pins, deep links, notifications, search) and open the right tab.
     صلوات النوافل   ← السنن الرواتب، الضحى، قيام الليل والوتر، أوقات النهي
     صيام التطوع     ← الاثنين والخميس، الأيام البيض، يوم عرفة، يوم عاشوراء
     رمضان           ← السحور، وقت الإفطار، قضاء رمضان (تبويب «أحكام الصيام»)
     التسبيح والاستغفار ← تسابيح، الاستغفار، الحمد والثناء
     مكتبة الأدعية    ← أدعية من القرآن، شاملة، التيسير، المريض، حسب المواضيع، أذكار الأحبة
     الإذاعة والبث    ← البث المباشر
     الإعدادات        ← الأمان وأدوات إضافية
   The favourites screen gathers the favourites of every part of the app. */
(function(){
'use strict';
const M = window.M, h = M.h;
const SEC = id=>(M.SECTIONS || []).find(s=>s[0] === id);

/* ---- a screen made of several guides, one per tab ---- */
function guides(id, title, tabs, tab, extra){
  let cur = tabs.some(t=>t[0] === tab) ? tab : tabs[0][0];
  return M.openView({id, title, build:b=>{
    const content = h('div');
    const seg = M.seg(tabs, cur, v=>{ cur = v; draw(); b.scrollTop = 0; });
    seg.classList.add('uf-seg');
    b.append(seg, content);
    function draw(){ content.replaceChildren(); if(extra) try{ const x = extra(cur); if(x) content.append(x); }catch(e){} M.guideInto(content, cur); }
    draw();
  }});
}

/* prohibited times of today (the same figures as on the prayer screen) */
function forbiddenToday(){
  const t = M.prayerTimes(new Date()), ms = x=>new Date(+x), row = (a, b, l)=>h('div.extra', h('span.muted.small', l), h('b.num', M.fmt(a)+' – '+M.fmt(b)));
  return h('div.card.pad.extra-times.forbid', {style:'margin-bottom:12px'}, h('div.bold', 'أوقات النهي اليوم في '+M.location().name),
    row(t.fajr, t.sunrise, 'بعد صلاة الفجر حتى الشروق'), row(t.sunrise, ms(+t.sunrise + 15 * 60000), 'بعد الشروق (ترتفع الشمس)'),
    row(ms(+t.dhuhr - 10 * 60000), t.dhuhr, 'عند الاستواء (قبيل الظهر)'), row(t.asr, t.maghrib, 'بعد صلاة العصر حتى الغروب'),
    h('div.tiny.muted', 'تقديرية؛ يُحتاط بنحو ١٥ دقيقة بعد الشروق وقبل الغروب و١٠ قبل الظهر.'));
}
M.openNawafil = tab=>guides('nawafil', 'صلوات النوافل', [['sunan', 'الرواتب'], ['duha', 'الضحى'], ['qiyam', 'قيام الليل'], ['forbidden', 'أوقات النهي']], tab,
  k=>k === 'forbidden' ? forbiddenToday() : null);
/* ===== «صيام التطوع»: today and the next fast, the countdown, a log, the Hijri month, upcoming days, reminders, virtues ===== */
const TATAWWU = [['fast_week', 'الاثنين والخميس'], ['fast_white', 'الأيام البيض'], ['arafa', 'عرفة'], ['ashura', 'عاشوراء']];
/* none in Ramadan or on the days fasting is forbidden (the two Eids, al-Tashriq) */
const noFast = hj=>(hj.m === 10 && hj.d === 1) || (hj.m === 12 && hj.d >= 10 && hj.d <= 13);
function fastKinds(d, hj){
  if(hj.m === 9 || noFast(hj)) return [];
  const o = [];
  if(hj.m === 12 && hj.d === 9) o.push('عرفة');
  if(hj.m === 1 && hj.d === 10) o.push('عاشوراء');
  if(hj.m === 1 && hj.d === 9) o.push('تاسوعاء');
  if(hj.d >= 13 && hj.d <= 15) o.push('الأيام البيض');
  if(d.getDay() === 1) o.push('الاثنين');
  if(d.getDay() === 4) o.push('الخميس');
  return o;
}
const fasts = ()=>M.store.get('fasts', {}) || {};
function setFasted(d, on){
  const m = fasts(), k = M.dkey(d);
  if(on) m[k] = 1; else delete m[k];
  M.store.set('fasts', m);
  if((d.getDay() === 1 || d.getDay() === 4) && M.T) try{ M.T.check(d, 'fast', on); }catch(e){}
}
const noon = d=>{ const x = new Date(d); x.setHours(12, 0, 0, 0); return x; };
const inDays = n=>n === 0 ? 'اليوم' : n === 1 ? 'غدًا' : n === 2 ? 'بعد يومين' : 'بعد '+M.cnt(n, 'يوم');
const gdate = d=>M.n(d.getDate())+' '+M.GMONTHS[d.getMonth()];
const hdate = hj=>M.n(hj.d)+' '+M.HMONTHS[hj.m - 1];
function upcomingFasts(today){
  const out = [], has = k=>out.some(f=>f.kinds.includes(k));
  for(let i = 0; i <= 400; i++){
    const d = M.addDays(today, i), hj = M.hijri(d), kinds = fastKinds(d, hj);
    if(kinds.length && (out.length < 7 || (kinds.includes('عرفة') && !has('عرفة')) || (kinds.includes('عاشوراء') && !has('عاشوراء')))) out.push({d, hj, kinds, n:i});
    if(out.length >= 7 && has('عرفة') && has('عاشوراء')) break;
  }
  return out;
}
M.openTatawwu = tab=>{
  let cur = TATAWWU.some(t=>t[0] === tab) ? tab : TATAWWU[0][0], off = 0, timer = 0;
  return M.openView({id:'tatawwu', title:'صيام التطوع', onClose:()=>clearInterval(timer), build:b=>{
    const top = h('div'), month = h('div'), guide = h('div');
    const today = noon(new Date()), up = upcomingFasts(today), th = M.hijri(today);
    function paintTop(){
      clearInterval(timer);
      const log = fasts(), done = !!log[M.dkey(today)], first = up[0];
      if(!first) return top.replaceChildren();
      let streak = 0, inMonth = 0;
      for(let i = 0; i <= 400; i++){ const d = M.addDays(today, -i); if(!fastKinds(d, M.hijri(d)).length) continue; if(log[M.dkey(d)]) streak++; else if(i) break; }
      for(let i = 0; i < th.d; i++) if(log[M.dkey(M.addDays(today, -i))]) inMonth++;
      const label = h('span'), clock = h('b.num.fst-clock'), count = h('div.fst-count', label, clock);
      const tick = ()=>{
        if(!count.isConnected && timer) return clearInterval(timer);
        const t = M.prayerTimes(new Date()), now = Date.now();
        const to = !(first.n === 0 || done) ? 0 : now < +t.fajr ? +t.fajr : now < +t.maghrib ? +t.maghrib : 0;
        count.hidden = !to;
        if(!to) return;
        const s = Math.floor((to - now) / 1000), two = x=>String(x).padStart(2, '0');
        label.textContent = to === +t.fajr ? 'باقي على الفجر (آخر السحور)' : 'باقي على أذان المغرب (الإفطار)';
        clock.textContent = M.n(Math.floor(s / 3600)+':'+two(Math.floor(s / 60) % 60)+':'+two(s % 60));
      };
      const btn = h('button.fst-btn'+(done ? '.on' : ''), {type:'button', 'aria-pressed':String(done), onclick:()=>{ setFasted(today, !done); if(!done) M.toast('تقبّل الله صيامك'); paintTop(); paintMonth(); }}, done ? '✓ سجّلت أنك صائم اليوم' : 'أنا صائم اليوم');
      top.replaceChildren(M.hero({icon:'calendar', kicker:first.n === 0 ? 'اليوم يوم صيام' : 'الصيام القادم '+inDays(first.n), title:first.kinds.join(' • '),
        sub:M.WEEKDAYS[first.d.getDay()]+' '+gdate(first.d)+' — '+hdate(first.hj),
        stats:[[M.n(inMonth), 'هذا الشهر الهجري'], [M.n(streak), 'أيام متتالية'], [M.n(Object.keys(log).length), 'كل أيامك']],
        foot:h('div.fst-foot', count, noFast(th) ? null : btn)}));
      tick(); timer = setInterval(tick, 1000);
    }
    function paintMonth(){
      const total = th.y * 12 + (th.m - 1) + off, y = Math.floor(total / 12), m = total % 12 + 1;
      const days = []; let d = noon(M.hijriToGreg(y, m, 1));
      while(days.length < 30){ const x = M.hijri(d); if(x.m !== m) break; days.push({d, x}); d = M.addDays(d, 1); }
      const log = fasts(), start = M.cfg.weekStart == null ? 6 : +M.cfg.weekStart, dn = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
      const grid = h('div.fst-grid');
      for(let i = 0; i < 7; i++) grid.append(h('span.fst-dn', dn[(start + i) % 7]));
      for(let i = days.length ? (days[0].d.getDay() - start + 7) % 7 : 0; i > 0; i--) grid.append(h('span'));
      days.forEach(({d, x})=>{
        const on = !!log[M.dkey(d)], rec = fastKinds(d, x).length > 0, isToday = M.dkey(d) === M.dkey(today);
        grid.append(h('button.fst-d'+(on ? '.on' : '')+(rec ? '.rec' : '')+(isToday ? '.today' : ''), {type:'button', 'aria-pressed':String(on), 'aria-label':hdate(x), onclick:()=>{
          if(+d > +today) return M.toast('لم يأتِ هذا اليوم بعد');
          if(!on && noFast(x)) return M.toast('لا يُصام هذا اليوم (العيد وأيام التشريق)');
          setFasted(d, !on); paintTop(); paintMonth();
        }}, M.n(x.d)));
      });
      month.replaceChildren(h('div.card.pad.fst-month',
        h('div.fst-mhead', h('button.cal-nav', {type:'button', 'aria-label':'الشهر السابق', onclick:()=>{ off--; paintMonth(); }}, M.ic('back')),
          h('b.title-font', M.HMONTHS[m - 1]+' '+M.n(y)+' هـ'), h('button.cal-nav', {type:'button', 'aria-label':'الشهر التالي', onclick:()=>{ off++; paintMonth(); }}, M.ic('fwd'))),
        grid, h('div.tiny.muted', 'الدائرة المحاطة: يوم يُستحب صيامه • الممتلئة: صمته. اضغط على أي يوم مضى لتسجيله أو إلغائه.')));
    }
    const list = h('div.list.card', ...up.map(f=>h('div.item.static', h('div.grow', h('div.t', f.kinds.join(' • ')), h('div.s', M.WEEKDAYS[f.d.getDay()]+' '+gdate(f.d)+' — '+hdate(f.hj))), h('b.small', inDays(f.n)))));
    const rem = h('div.list.card', ...[['fast_mon', 'صيام الاثنين'], ['fast_thu', 'صيام الخميس'], ['fast_white', 'الأيام البيض'], ['fast_special', 'عرفة وعاشوراء والمواسم']].map(([id, t])=>
      h('div.item.static', h('div.grow', h('div.t', t)), M.switchEl(M.nfOn(id), v=>{ M.nfSet(id, {on:v}); if(v && window.Notification && Notification.permission === 'default') Notification.requestPermission(); }))));
    const seg = M.seg(TATAWWU, cur, v=>{ cur = v; drawGuide(); }); seg.classList.add('uf-seg');
    function drawGuide(){ guide.replaceChildren(); M.guideInto(guide, cur); }
    b.append(top, month, h('div.section-h', 'الأيام القادمة'), list, h('div.tiny.muted', 'تواريخ المواسم بالحساب، وقد تختلف يومًا بحسب رؤية الهلال في بلدك.'),
      h('div.section-h', 'ذكّرني من الليلة السابقة'), rem, h('div.section-h', 'الفضل والأحكام'), seg, guide);
    paintTop(); paintMonth(); drawGuide();
  }});
};

/* ---- favourites of every part of the app, in one screen ---- */
function favCount(k){ const v = M.store.get(k, []); return Array.isArray(v) ? v.length : v && typeof v === 'object' ? Object.keys(v).length : 0; }
function otherFavs(){
  const rows = [
    ['duaFav', 'الأدعية', 'heart', ()=>M.openDuas({fav:true})],
    ['pagerFav', 'من التسابيح والمجموعات', 's:beads', ()=>pagerFavs()],
    ['namesFav', 'أسماء الله الحسنى', 's:allah', ()=>M.sectionOpen('names')],
    ['prophetFav', 'قصص الأنبياء', 's:lantern', ()=>M.sectionOpen('prophets')],
    ['radioFav', 'الإذاعات', 's:radio', ()=>M.sectionOpen('radio')]
  ].filter(r=>favCount(r[0]) > 0);
  if(!rows.length) return null;
  const l = h('div.list.card');
  rows.forEach(([k, t, ic, fn])=>l.append(M.item({icon:ic, title:t, sub:M.n(favCount(k))+' في المفضلة', onClick:fn, trail:M.ic('fwd')})));
  return h('div', {style:'margin-top:16px'}, h('h3.section-h', 'مفضلاتك في بقية التطبيق'), l);
}
/* the dhikr pager keeps the first words of each saved phrase: find the full phrase again */
function pagerFavs(){
  const keys = M.store.get('pagerFav', []) || [], pool = [];
  const add = (t, s)=>{ if(t) pool.push([String(t), s || '']); };
  try{ (M.TASBIH || []).forEach(x=>add(x[0], x[1])); (M.ISTIGHFAR || []).forEach(x=>add(x[0], x[1])); (M.HAMD || []).forEach(x=>add(x[0], x[1]));
    (M.TOPICS || []).forEach(tp=>(tp[3] || []).forEach(x=>add(x[0], x[2]))); (M.YUSR || []).forEach(y=>(y[3] || []).forEach(x=>add(x[0], x[2])));
    (M.JAMI || []).forEach(([g, it])=>(it || []).forEach(x=>add(x[0], x[1]))); }catch(e){}
  const items = keys.map(k=>pool.find(p=>p[0].slice(0, 40) === k)).filter(Boolean);
  if(!items.length) return M.toast('لا توجد عناصر محفوظة');
  M.dhikrPager('المفضلة من التسابيح', items.map(([t, s])=>[t, 1, s]));
}
function openFavs(){
  M.openAdhkarCategory('favs');
  const v = M.views[M.views.length - 1], o = v ? otherFavs() : null;
  if(o) v.body.append(o);
}

/* ---- which page lives where ---- */
M.SECTION_INNER = {
  sunan:'nawafil', duha:'nawafil', qiyam:'nawafil', forbidden:'nawafil',
  fast_week:'tatawwu', fast_white:'tatawwu', arafa:'tatawwu', ashura:'tatawwu',
  suhoor:'ramadan', iftar:'ramadan', qada_ram:'ramadan',
  istighfar:'tasabih', hamd:'tasabih',
  quranduas:'duas', jami:'duas', yusr:'duas', sick:'duas', topics:'duas', loved:'duas',
  tv:'radio', v2_security:'settings'
};
function route(){
  const set = (id, fn, title)=>{ const s = SEC(id); if(s){ s[4] = fn; if(title) s[1] = title; } };
  ['sunan', 'duha', 'qiyam', 'forbidden'].forEach(id=>set(id, ()=>M.openNawafil(id)));
  ['fast_week', 'fast_white', 'arafa', 'ashura'].forEach(id=>set(id, ()=>M.openTatawwu(id)));
  ['suhoor', 'iftar', 'qada_ram'].forEach(id=>set(id, ()=>M.openRamadan({tab:'ahkam'})));
  set('istighfar', ()=>M.openTasabih('istighfar')); set('hamd', ()=>M.openTasabih('hamd'));
  set('tasabih', ()=>M.openTasabih(), 'التسابيح');
  set('radio', SEC('radio') && SEC('radio')[4], 'الإذاعة والبث المباشر');
  set('favs', openFavs);
  if(!SEC('nawafil')) M.addSection({id:'nawafil', title:'صلوات النوافل', icon:'s:crescentdome', group:'الصلاة والمواسم', fn:()=>M.openNawafil()});
  if(!SEC('tatawwu')) M.addSection({id:'tatawwu', title:'صيام التطوع', icon:'s:calendar', group:'الصلاة والمواسم', fn:()=>M.openTatawwu()});
  if(!SEC('floaters')) M.addSection({id:'floaters', title:'الأزرار العائمة', icon:'grid', group:'الإعدادات', fn:()=>M.openSub('floaters'), noMore:true});
  /* 6.5 one table with the iPhone app (MoreGroups.swift): the same name and the same picture for a section wherever it is listed */
  const LOOK = {tasabih:[0, 's:beads'], yusr:[0, 's:dua'], loved:[0, 'heart'], sick:[0, 's:heart'], suhoor:[0, 's:lantern'], adhkar2_hisn:['حصن المسلم', 's:shield'],
    ibook:['موسوعة الأذكار', 's:tafsir'], navbar_cfg:['الشريط السفلي', 's:grid'], mosques:[0, 'pin'], dst:[0, 's:sun'], hifz:[0, 'repeat'], tasmee:[0, 'mic'], mushaf_editions:[0, 'layers'],
    prophets:[0, 's:lantern'], sunnah:[0, 'scroll'], sleep_timer:[0, 's:clock'], podcasts:[0, 'mic'], qplayer:[0, 'play'], challenges:[0, 's:star8'], plog:[0, 's:tracker'], zakat2:[0, 's:zakat']};
  Object.keys(LOOK).forEach(id=>{ const s = SEC(id), l = LOOK[id]; if(!s) return; if(l[0]) s[1] = l[0]; s[2] = l[1]; });
  M.SECTION_ORG = [
    ['عباداتي', ['tracker', 'khatma', 'tasbih', 'tijan', 'qada', 'favs', 'mine', 'challenges']],
    ['القرآن والتلاوة', ['quran', 'qplayer', 'hifz', 'mushaf_editions', 'tajweed', 'stats', 'tasmee']],
    ['الأذكار والأدعية', ['morning', 'evening', 'after', 'sleep', 'wake', 'ibook', 'adhkar2_hisn', 'random', 'tasabih', 'duas', 'hal', 'ruqya2']],
    ['الصلاة والمواسم', ['prayer', 'qibla', 'mosques', 'friday', 'nawafil', 'ramadan', 'tatawwu', 'hajj', 'calendar']],
    ['تعلّم وكتب', ['sunnah', 'prophets', 'names', 'kids', 'quiz', 'dreams']],
    ['الصوتيات والبث', ['radio', 'sounds', 'podcasts', 'adhkaraudio', 'downloads', 'sleep_timer']],
    ['أدوات', ['zakat', 'cards', 'dst', 'search']],
    ['الإعدادات', ['notifs', 'health', 'look', 'navbar_cfg', 'floaters', 'settings']]
  ];
  const KW = M.SECTION_KW = M.SECTION_KW || {};
  KW.nawafil = 'نوافل سنن رواتب ضحى قيام ليل وتر تهجد أوقات النهي كراهة';
  KW.tatawwu = 'صيام تطوع اثنين خميس أيام بيض عرفة عاشوراء محرم';
  KW.tasabih = 'تسبيح تسابيح استغفار حمد ثناء سبحان الله';
  KW.radio = (KW.radio || '')+' إذاعة راديو بث مباشر تلفزيون قنوات مكة المدينة';
  KW.duas = (KW.duas || '')+' أدعية القرآن شاملة جوامع تيسير مريض شفاء مواضيع أحبة';
  KW.ramadan = (KW.ramadan || '')+' سحور إفطار قضاء رمضان إمساكية';
  KW.favs = (KW.favs || '')+' مفضلة محفوظات';
}
route();
// modules registered later (and v2-dedupe's own fix-ups) run on DOMContentLoaded: route again after them
if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ()=>setTimeout(route, 0)); else setTimeout(route, 0);
setTimeout(route, 350);
})();
