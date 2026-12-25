/* ===== 5.1 redesign: the app's new page design in the web version.
   Pages keep their own code; this file adds the summary card and the new tools around it, by view id.
   Loaded last, so every module and its helpers (M.hero, M.openView…) already exist. ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
if(!M || !M.openView || !M.hero) return;
const safe = fn=>{ try{ return fn(); }catch(e){ console.error(e); } };
const dayKey = ()=>M.dkey(new Date());
const noon = ()=>{ const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const obj = k=>{ const v = M.store.get(k, {}); return v && typeof v === 'object' ? v : {}; };
const SEC = id=>(M.SECTIONS || []).find(s=>s[0] === id);
const hero = o=>{ const el = M.hero(o); el.classList.add('r5-hero'); return el; };
const foot = (...btns)=>h('div.r5-foot', ...btns.filter(Boolean));
const fbtn = (label, fn, on)=>h('button.r5-btn'+(on ? '.on' : ''), {type:'button', onclick:fn}, label);
/* the days in a row (ending today or yesterday) for which test(date) holds */
function streak(test){
  let n = 0;
  for(let i = 0; i < 400; i++){ if(test(M.addDays(noon(), -i))) n++; else if(i) break; }
  return n;
}
/* run again each time the page comes back to the top (after a page opened over it is closed) */
function whileOpen(view, paint){
  paint();
  const off = M.on('viewclose', ()=>{ if(view.closed || !view.el.isConnected){ off && off(); return; } if(M.views[M.views.length - 1] === view) paint(); });
}

/* ---------- nawafil: what was prayed today ---------- */
const NAFL = [['fajr', 'قبل الفجر ٢', 2, 'fajr_sunnah'], ['dhuhr_a', 'قبل الظهر ٤', 4], ['dhuhr_b', 'بعد الظهر ٢', 2], ['maghrib', 'بعد المغرب ٢', 2],
  ['isha', 'بعد العشاء ٢', 2], ['duha', 'الضحى', 0, 'duha'], ['qiyam', 'قيام الليل', 0, 'qiyam_rak'], ['witr', 'الوتر', 0, 'witr']];
function nawafil(body, view){
  const box = h('div'); body.prepend(box);
  whileOpen(view, function paint(){
    const all = obj('nawafil'), done = all[dayKey()] || {};
    const rak = NAFL.reduce((s, x)=>s + (done[x[0]] ? x[2] : 0), 0);
    const kept = d=>{ const m = all[M.dkey(d)] || {}; return NAFL.every(x=>!x[2] || m[x[0]]); };
    let week = 0; for(let i = 0; i < 7; i++) if(kept(M.addDays(noon(), -i))) week++;
    const chips = h('div.r5-grid2', ...NAFL.map(([k, t, , tr])=>h('button.r5-btn'+(done[k] ? '.on' : ''), {type:'button', 'aria-pressed':String(!!done[k]), onclick:()=>{
      const a = obj('nawafil'), m = a[dayKey()] || {}; if(m[k]) delete m[k]; else m[k] = 1; a[dayKey()] = m; M.store.set('nawafil', a);
      if(tr && M.T) safe(()=>M.T.check(new Date(), tr, !!m[k]));
      M.haptic(m[k] ? 20 : 8); paint();
    }}, (done[k] ? '✓ ' : '')+t)));
    box.replaceChildren(hero({icon:'moon', kicker:'نوافل اليوم', title:M.n(rak)+' من '+M.n(12)+' ركعة راتبة', sub:rak >= 12 ? 'أتممت الرواتب، تقبّل الله' : 'اضغط على ما صليت',
      stats:[[M.n(streak(kept)), 'أيام متتالية'], [M.n(week)+'/'+M.n(7), 'هذا الأسبوع']], foot:chips}));
  });
}

/* ---------- tasbih(s) ---------- */
function tasbihToday(){
  const s = obj('tasbih'), days = s.days || {};
  const total = d=>Object.values(days[M.dkey(d)] || {}).reduce((a, b)=>a + (+b || 0), 0);
  return [total(new Date()), streak(d=>total(d) > 0)];
}
function tasabih(body, view){
  const box = h('div'); body.prepend(box);
  whileOpen(view, ()=>{
    const [n, st] = tasbihToday();
    box.replaceChildren(hero({icon:'s:beads', kicker:'تسبيحك اليوم', title:M.cnt(n, 'مرة'), sub:'﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾ — الرعد: ٢٨',
      stats:[[M.n(n), 'اليوم'], [M.n(st), 'أيام متتالية']], foot:foot(fbtn('افتح المسبحة', ()=>M.openTasbih()))}));
  });
}

/* ---------- tijan ---------- */
function tijan(body, view){
  const box = h('div'); body.prepend(box);
  const T = M.TIJAN || [];
  const full = d=>{ const m = obj('tijan:'+M.dkey(d)); return T.length > 0 && T.every((x, i)=>(m[i] || 0) >= x[3]); };
  const paint = ()=>{
    const m = obj('tijan:'+dayKey()), done = T.filter((x, i)=>(m[i] || 0) >= x[3]).length, said = Object.values(m).reduce((a, b)=>a + (+b || 0), 0);
    let all = 0; for(let i = 0; i < 365; i++) if(full(M.addDays(noon(), -i))) all++;
    box.replaceChildren(hero({icon:'star', kicker:'تيجانك اليوم', title:M.n(done)+' من '+M.n(T.length), sub:done === T.length ? 'أتممت السبعة اليوم، تقبّل الله' : 'اضغط على زر العد تحت كل ذكر',
      stats:[[M.n(all), 'أيام أتممتها'], [M.n(said), 'ذكرًا اليوم']],
      foot:said ? foot(fbtn('ابدأ من جديد', ()=>{ M.store.set('tijan:'+dayKey(), {}); view.close(); M.openTijan(); })) : null}));
  };
  paint();
  body.addEventListener('click', e=>{ if(e.target.closest('.tj-btn')) setTimeout(paint, 0); });
}

/* ---------- ruqyah ---------- */
function ruqya(body){
  body.prepend(hero({icon:'s:ruqya', kicker:'الرقية الشرعية', title:'ارقِ نفسك وأهلك', sub:'آيات وأدعية بأدلتها • الشفاء من الله وحده، ولا تغني عن مراجعة الطبيب'}));
}

/* ---------- the adhkar encyclopedia: totals, search in all of it, continue ---------- */
const strip = s=>M.normAr ? M.normAr(s) : String(s);
function ibook(body, view){
  if(!M.IBOOK){ M.data('ibook').then(()=>{ if(!view.closed) ibook(body, view); }, ()=>{}); return; }   // the page itself shows the waiting and the retry
  const books = M.IBOOK, total = books.reduce((s, c)=>s + c[3].length, 0);
  const top = h('div'), out = h('div.list.card.r5-results');
  out.hidden = true;
  const q = h('input.field', {type:'search', placeholder:'ابحث في الموسوعة كلها…', 'aria-label':'بحث في الموسوعة', oninput:M.debounce(()=>{
    const k = strip(q.value.trim()); out.replaceChildren(); out.hidden = !k;
    if(!k) return;
    let n = 0;
    books.forEach((c, i)=>{ const hits = c[3].filter(it=>strip(it[0]+' '+it[1]).includes(k)).length; if(hits){ n++; out.append(M.item({icon:c[2], title:c[1], sub:M.cnt(hits, 'نتيجة'), onClick:()=>M.openIslambookCat(i), trail:M.ic('fwd')})); } });
    if(!n) out.append(h('div.empty', 'لا نتائج'));
  }, 180)});
  body.prepend(top, q, out);
  whileOpen(view, ()=>{
    const last = M.store.get('ibookLast', null), c = typeof last === 'number' ? books[last] : null;
    top.replaceChildren(hero({icon:'note', kicker:'موسوعة الأذكار', title:M.cnt(total, 'ذكر', false, 'ذكرًا'), sub:'بمصادرها ودرجة كل حديث',
      stats:[[M.n(books.length), 'قسمًا'], [M.n(total), 'ذكرًا ودعاءً']], foot:c ? foot(fbtn('تابع: '+c[1], ()=>M.openIslambookCat(last))) : null}));
  });
}
if(M.openIslambookCat){ const oc = M.openIslambookCat; M.openIslambookCat = function(i){ M.store.set('ibookLast', i); return oc.apply(this, arguments); }; }

/* ---------- Hisn al-Muslim ---------- */
function hisn(body){
  const n = body.querySelectorAll('.ad2-cat').length;
  let items = 0; body.querySelectorAll('.ad2-cn').forEach(e=>{ items += +String(e.textContent).replace(/[٠-٩]/g, d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)) || 0; });
  body.prepend(hero({icon:'s:dua', kicker:'حصن المسلم', title:items ? M.cnt(items, 'ذكر', false, 'ذكرًا') : 'حصنك اليومي', sub:'أذكار اليوم والليلة بمصادرها', stats:n ? [[M.n(n), 'بابًا']] : []}));
}

/* ---------- Mushaf editions ---------- */
function editions(body, view){
  const box = h('div'); body.prepend(box);
  const paint = ()=>{
    const ed = safe(()=>M.qcf && M.qcf.edition && M.qcf.edition());
    const name = M.cfg.readMode === 'scroll' ? 'النص العثماني' : (ed && (ed.name || ed.title)) || 'مصحف المدينة';
    box.replaceChildren(hero({icon:'s:mushaf', kicker:'طبعتك الآن', title:name, sub:'غيّرها متى شئت، وقراءتك وعلاماتك تبقى', foot:foot(fbtn('تابع القراءة', ()=>M.openReader(Object.assign({}, M.QD && M.QD.last))))}));
  };
  paint();
  const off = M.on('mf:edition', ()=>{ if(view.closed){ off && off(); return; } paint(); });
}

/* ---------- radio: the sleep timer next to the player ---------- */
function radioPage(body){
  const now = body.querySelector('.radio-now2');
  if(now && M.openSleepTimer) now.after(h('button.btn.tonal.sm.r5-sleep', {type:'button', onclick:()=>M.openSleepTimer()}, M.ic('moon'), 'مؤقت النوم'));
}

/* ---------- Hajj & Umrah: season countdown, ticking the steps, the pilgrim's bag ---------- */
const BAG = ['جواز السفر وتصريح الحج ونسخ منها', 'ملابس الإحرام (للرجل) أو ملابس ساترة مريحة', 'حزام أو حقيبة صغيرة للمال والأوراق', 'نعال مريحة للمشي',
  'أدويتك ووصفاتها وحقيبة إسعاف صغيرة', 'مظلة وقارورة ماء', 'صابون ومناديل غير معطّرة (للإحرام)', 'شاحن وبطارية متنقلة', 'بطاقة بها اسمك وسكنك ورقم المجموعة', 'سداد الديون وكتابة الوصية ورد المظالم قبل السفر'];
function hajj(body){
  const today = noon();
  let y = M.hijri(today).y, d = M.hijriToGreg(y, 12, 8); d.setHours(12, 0, 0, 0);
  if(d < today){ y++; d = M.hijriToGreg(y, 12, 8); d.setHours(12, 0, 0, 0); }
  const days = Math.round((d - today) / 864e5);
  const bagBox = h('div');
  body.prepend(hero({icon:'kaaba', kicker:'باقي على يوم التروية (٨ ذو الحجة)', title:days ? M.cnt(days, 'يوم', false, 'يومًا') : 'اليوم يوم التروية', sub:M.WEEKDAYS[d.getDay()]+' '+M.n(d.getDate())+' '+M.GMONTHS[d.getMonth()]+' '+M.n(d.getFullYear())+' — تقريبًا بحسب الحساب'}));
  function bag(){
    const done = obj('hajjDone').bag || [];
    bagBox.replaceChildren(h('div.section-h', 'حقيبتي'), h('div.small.muted', 'جهّز ما تحتاجه: '+M.n(done.length)+' من '+M.n(BAG.length)),
      h('div.card.r5-checks', ...BAG.map((t, i)=>check(t, done.includes(i), ()=>{ toggle('bag', i); bag(); }))));
  }
  body.append(bagBox); bag();
  /* the steps are redrawn by the page when its tab changes: tick marks are added to whatever is on screen */
  function toggle(tab, i){ const a = obj('hajjDone'), l = a[tab] || [], at = l.indexOf(i); if(at < 0) l.push(i); else l.splice(at, 1); a[tab] = l; M.store.set('hajjDone', a); M.haptic(at < 0 ? 16 : 6); }
  function decorate(){
    const tab = M.tabMem('hajj', 'umrah');
    if(tab !== 'umrah' && tab !== 'hajj') return;
    const done = obj('hajjDone')[tab] || [];
    body.querySelectorAll('.hj-step').forEach((st, i)=>{
      st.classList.toggle('r5-done', done.includes(i));
      if(st.dataset.r5) return;
      st.dataset.r5 = '1'; st.setAttribute('role', 'button'); st.tabIndex = 0;
      const go = ()=>{ toggle(tab, i); st.classList.toggle('r5-done'); };
      st.addEventListener('click', go); st.addEventListener('keydown', e=>{ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
    });
  }
  new MutationObserver(decorate).observe(body, {childList:true, subtree:true}); decorate();
}
function check(text, on, fn){
  return h('button.r5-check'+(on ? '.on' : ''), {type:'button', 'aria-pressed':String(on), onclick:fn}, h('span.r5-tick', on ? '✓' : ''), h('span.grow', text));
}

/* ---------- Friday: salawat counter, al-Kahf, a supplication, its reminders ---------- */
const QDUAS = [
  ['﴿رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ﴾', 'البقرة ٢٠١'],
  ['﴿رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً إِنَّكَ أَنتَ الْوَهَّابُ﴾', 'آل عمران ٨'],
  ['﴿رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ﴾', 'إبراهيم ٤٠'],
  ['﴿رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا﴾', 'الإسراء ٢٤'],
  ['﴿رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي﴾', 'طه ٢٥–٢٦'],
  ['﴿رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا﴾', 'الفرقان ٧٤']];
function friday(body){
  const isFri = new Date().getDay() === 5, key = 'salawat:'+dayKey();
  const box = h('div.col-flex.r5-fri');
  let q = new Date().getDate() % QDUAS.length;
  function paint(){
    const goal = +M.store.get('salawatGoal', 100) || 100, n = +M.store.get(key, 0) || 0;
    const kahf = !!(M.T && M.T.get(new Date(), 'fri_kahf'));
    const count = h('button.r5-count', {type:'button', 'aria-label':'صلِّ على النبي', onclick:()=>{
      M.store.set(key, n + 1); M.haptic(n + 1 === goal ? 60 : 12);
      if(n + 1 === goal){ M.toast('بلغت هدفك، زادك الله فضلًا'); if(isFri && M.T) safe(()=>M.T.check(new Date(), 'fri_salawat', true)); }
      paint();
    }}, h('b.num', M.n(n)), h('small', 'من '+M.n(goal)));
    count.style.setProperty('--r5-pct', Math.min(100, n / goal * 100)+'%');
    const [text, ref] = QDUAS[q];
    const rem = [['kahf_eve', 'ليلة الجمعة', 'بعد مغرب الخميس'], ['kahf', 'سورة الكهف', 'صباح الجمعة'], ['fri_salawat', 'الصلاة على النبي ﷺ', 'قبل صلاة الجمعة'], ['ijaba', 'ساعة الإجابة', 'قبل المغرب']];
    box.replaceChildren(
      h('div.card.pad', h('div.bold', 'سورة الكهف'), h('div.small.muted', kahf ? 'قرأتها اليوم، نوّر الله لك' : 'من مغرب الخميس إلى مغرب الجمعة'),
        h('div.r5-row', h('button.btn', {type:'button', onclick:()=>M.openReader({sura:18, ayah:1})}, M.ic('quran'), 'اقرأ سورة الكهف'),
          isFri && M.T ? h('button.btn.tonal', {type:'button', 'aria-pressed':String(kahf), onclick:()=>{ M.T.check(new Date(), 'fri_kahf', !kahf); M.haptic(16); paint(); }}, kahf ? '✓ قرأتها' : 'علّم أني قرأتها') : null)),
      h('div.card.pad.center', h('div.bold', 'الصلاة على النبي ﷺ'), h('div.qfont.r5-salat', 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ'), count,
        h('div.r5-row.center', ...[100, 300, 500, 1000].map(g=>h('button.chip'+(g === goal ? '.on' : ''), {type:'button', onclick:()=>{ M.store.set('salawatGoal', g); paint(); }}, M.n(g))))),
      h('div.card.pad', h('div.bold', 'ادعُ في يومك'), h('div.qfont.r5-salat', text), h('div.small.muted', '['+ref+']'),
        h('div.r5-row', h('button.btn.tonal.sm', {type:'button', onclick:()=>{ q = (q + 1) % QDUAS.length; paint(); }}, M.ic('refresh'), 'دعاء آخر'),
          h('button.btn.tonal.sm', {type:'button', onclick:()=>M.share(text+'\n['+ref+']')}, M.ic('share'), 'مشاركة'))),
      M.nfOn ? h('div.list.card', ...rem.filter(r=>!M.NF || M.NF.some(d=>d.id === r[0])).map(([id, t, s])=>h('div.item.static', h('div.grow', h('div.t', t), h('div.s', s)),
        M.switchEl(M.nfOn(id), v=>{ M.nfSet(id, {on:v}); if(v && window.Notification && Notification.permission === 'default') Notification.requestPermission(); })))) : null);
  }
  paint();
  const after = body.querySelector('.fri-hero');
  if(after) after.after(box); else body.prepend(box);
}

/* ---------- zakat: who receives it ---------- */
const MASARIF = '﴿إِنَّمَا الصَّدَقَاتُ لِلْفُقَرَاءِ وَالْمَسَاكِينِ وَالْعَامِلِينَ عَلَيْهَا وَالْمُؤَلَّفَةِ قُلُوبُهُمْ وَفِي الرِّقَابِ وَالْغَارِمِينَ وَفِي سَبِيلِ اللَّهِ وَابْنِ السَّبِيلِ فَرِيضَةً مِنَ اللَّهِ وَاللَّهُ عَلِيمٌ حَكِيمٌ﴾';
const WHO = [['الفقراء', 'من لا يجد ما يسدّ حاجته، أو يجد أقلّها.'], ['المساكين', 'من يجد بعض كفايته ولا تتمّ له.'], ['العاملون عليها', 'من يكلّفهم وليّ الأمر بجمعها وحفظها وتوزيعها.'],
  ['المؤلَّفة قلوبهم', 'من يُرجى بإعطائهم إسلامهم أو تثبيتهم أو كفّ أذاهم.'], ['في الرقاب', 'تحرير الأرقاء، ويلحق به فكّ الأسرى.'], ['الغارمون', 'المدينون العاجزون عن السداد في غير معصية.'],
  ['في سبيل الله', 'الجهاد وما يتّصل به على تفصيل عند أهل العلم.'], ['ابن السبيل', 'المسافر الذي انقطع به الطريق ولو كان غنيًّا في بلده.']];
function zakat(body){
  const box = h('div.card.pad.r5-who', h('div.qfont.r5-salat', MASARIF), h('div.small.muted', 'التوبة: ٦٠'),
    ...WHO.map(([t, s])=>h('div.r5-who-i', h('div.bold', t), h('div.small.muted', s))));
  box.hidden = true;
  const btn = h('button.btn.tonal.block.r5-sleep', {type:'button', 'aria-expanded':'false', onclick:()=>{ box.hidden = !box.hidden; btn.setAttribute('aria-expanded', String(!box.hidden)); }}, M.ic('heart'), 'لمن تُعطى الزكاة؟');
  body.append(btn, box);
}

/* ---------- settings: the controls used most, on top ---------- */
function settings(body){
  const box = h('div.card.pad.r5-quick');
  function paint(){
    const seg = (opts, cur, fn)=>{ const s = M.seg(opts, cur, v=>{ fn(v); }); s.classList.add('r5-seg'); return s; };
    const tog = (key, label, def, ic)=>{ const on = M.cfg[key] === undefined ? def : M.cfg[key] !== false;
      return h('button.r5-tog'+(on ? '.on' : ''), {type:'button', 'aria-pressed':String(on), onclick:()=>{ M.save(key, !on); paint(); }}, M.ic(ic), h('span.grow', label), on ? M.ic('check') : null); };
    box.replaceChildren(h('div.bold.r5-qh', M.ic('t:bolt'), 'تحكّم سريع'),
      seg([['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']], M.cfg.theme || 'auto', v=>M.save('theme', v)),
      seg([['0.9', 'خط صغير'], ['1', 'متوسط'], ['1.15', 'كبير'], ['1.3', 'أكبر']], String(+M.cfg.fontScale || 1), v=>M.save('fontScale', +v)),
      h('div.r5-grid2', tog('nfMaster', 'الإشعارات', true, 'bell'), tog('bgMove', 'حركة الخلفية', true, 'sparkle'), tog('haptics', 'الاهتزاز', true, 't:device-mobile-vibration'), tog('sound', 'الأصوات', true, 'volume')),
      h('div.r5-q3', h('button.btn.tonal.sm', {type:'button', onclick:()=>M.openShortcutsEditor()}, 'اختصاراتي'), h('button.btn.tonal.sm', {type:'button', onclick:()=>M.openSub('floaters')}, 'الأزرار العائمة'),
        h('button.btn.tonal.sm', {type:'button', onclick:()=>M.openSub('backup')}, 'نسخة احتياطية')));
  }
  paint();
  const search = body.querySelector('.st-search');
  if(search) search.after(box); else body.prepend(box);
}

/* ---------- «اختصاراتي»: a live preview, ready sets, search ---------- */
const DEF = ['quran', 'tasbih', 'qibla', 'tracker', 'morning', 'evening', 'duas'];
const PRESETS = [['الأساسية', DEF], ['للقرآن', ['quran', 'khatma', 'qplayer', 'hifz', 'tajweed', 'mushaf_editions', 'radio', 'stats']],
  ['للأذكار', ['morning', 'evening', 'tasbih', 'tijan', 'duas', 'adhkar2_hisn', 'ibook', 'ruqya2']], ['للصلاة', ['qibla', 'mosques', 'tracker', 'nawafil', 'friday', 'calendar', 'notifs', 'qada']]];
function shortcutsPicker(){
  const root = h('div.r5-sc'), preview = h('div'), grid = h('div');
  let term = '';
  const save = a=>{ M.save('shortcuts', a.slice(0, 12)); draw(); };
  const tile = (id, fn, cls, badge)=>{ const s = SEC(id); return h('button.r5-tile'+(cls || ''), {type:'button', onclick:fn, 'aria-label':s[1]}, h('span.r5-ti', {html:M.icon(s[2])}), h('span.r5-tt', s[1]), badge ? h('em', badge) : null); };
  function menu(id){
    const cur = M.shortcuts().slice(), i = cur.indexOf(id);
    const move = d=>{ const j = i + d; if(j < 0 || j >= cur.length) return; [cur[i], cur[j]] = [cur[j], cur[i]]; save(cur); sh.close(); };
    const sh = M.sheet({title:SEC(id)[1], content:h('div.col-flex',
      h('button.btn.tonal.block', {type:'button', onclick:()=>move(-1)}, 'قدّم'), h('button.btn.tonal.block', {type:'button', onclick:()=>move(1)}, 'أخّر'),
      h('button.btn.danger.block', {type:'button', onclick:()=>{ save(cur.filter(x=>x !== id)); sh.close(); }}, 'أزل من الاختصارات'))});
  }
  function draw(){
    const cur = M.shortcuts().filter(id=>SEC(id));
    preview.replaceChildren(h('div.card.pad', h('div.r5-row.between', h('b', 'معاينة الرئيسية'), h('span.badge', M.n(cur.length)+' / '+M.n(12))),
      cur.length ? h('div.r5-tiles', ...cur.map(id=>tile(id, ()=>menu(id)))) : h('div.small.muted', 'لم تختر شيئًا بعد'),
      h('div.tiny.muted', 'اضغط على اختصار لتقديمه أو تأخيره أو إزالته'),
      h('div.r5-row', ...PRESETS.map(([t, ids])=>h('button.chip', {type:'button', onclick:()=>save(ids.filter(id=>SEC(id)))}, t)))));
    grid.replaceChildren();
    const k = strip(term.trim()), used = new Set();
    const groups = (M.SECTION_ORG || []).map(([g, ids])=>[g, ids.filter(id=>SEC(id))]);
    groups.forEach(([, ids])=>ids.forEach(id=>used.add(id)));
    const rest = (M.SECTIONS || []).map(s=>s[0]).filter(id=>!used.has(id) && !(M.SECTION_INNER || {})[id]);
    if(rest.length) groups.push(['أقسام أخرى', rest]);
    groups.forEach(([g, ids])=>{
      const list = ids.filter(id=>!k || strip(SEC(id)[1]).includes(k));
      if(!list.length) return;
      grid.append(h('div.section-h', g), h('div.card.pad', h('div.r5-tiles', ...list.map(id=>{
        const on = cur.includes(id);
        return tile(id, ()=>{ if(on) return save(cur.filter(x=>x !== id)); if(cur.length >= 12) return M.toast('الحد الأقصى ١٢ اختصارًا'); M.haptic(8); save(cur.concat(id)); }, on ? '.on' : '', on ? '✓' : '+');
      }))));
    });
    if(!grid.childElementCount) grid.append(h('div.empty', 'لا نتائج'));
  }
  const q = h('input.field', {type:'search', placeholder:'ابحث عن قسم…', 'aria-label':'بحث عن قسم', oninput:M.debounce(()=>{ term = q.value; draw(); }, 150)});
  root.append(preview, q, grid);
  draw();
  return root;
}
M.shortcutsPicker = shortcutsPicker;
M.openShortcutsEditor = function(){
  return M.openView({id:'shortcuts', title:'اختصاراتي', build:b=>{ b.append(shortcutsPicker()); }});
};

/* ---------- Ramadan on the home screen: only in the month itself ---------- */
const FIVE = [['fajr', 'الفجر'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
let ramTimer = 0;
/* a home card like the others (js/ideas.js places and orders it); the card screens preview it in any month */
function ramadanCard(preview){
  const hj = M.hijri(noon());
  if(hj.m !== 9 && !preview) return null;
  const card = h('div.card.pad.r5-ram', {dataset:{ck:'ramadan'}});
  const key = ()=>'ram'+hj.y+':d'+hj.d;
  const label = h('span'), clock = h('b.num'), soon = h('small');
  function tick(){
    const now = new Date(), t = M.prayerTimes(now), tm = M.prayerTimes(M.addDays(now, 1));
    const [text, target] = now < t.fajr ? ['باقي على السحور (أذان الفجر)', t.fajr] : now < t.maghrib ? ['باقي على الإفطار', t.maghrib] : ['باقي على سحور الغد', tm.fajr];
    label.textContent = text; clock.textContent = M.n(M.fmtDur(target - now));
    const next = FIVE.find(p=>t[p[0]] > now) || FIVE[0], at = t[next[0]] > now ? t[next[0]] : tm.fajr;
    soon.textContent = 'صلاة '+next[1]+' '+M.fmt(at)+' — بعد '+M.n(M.fmtDur(at - now));
  }
  function paint(){
    const now = new Date(), t = M.prayerTimes(now), log = M.PL ? M.PL.day(now) : {}, deeds = obj(key());
    const prayed = k=>['o', 'j', 'q'].includes(log[k]);
    const pray = (k, on)=>{ if(M.PL) M.PL.set(now, k, on ? 'o' : ''); if(on) M.toast('تقبّل الله صلاتك'); M.haptic(on ? 24 : 8); paint(); };
    const deed = (k, tracker)=>{ const m = obj(key()), on = !m[k]; if(on) m[k] = 1; else delete m[k]; M.store.set(key(), m);
      if(M.T) (tracker || []).forEach(x=>safe(()=>M.T.check(new Date(), x, on))); M.haptic(on ? 24 : 8); paint(); };
    const ask = FIVE.filter(p=>t[p[0]] <= now && !log[p[0]]).pop();
    const goal = +M.cfg.wird || 4, read = ((M.QD && M.QD.pagesRead && M.QD.pagesRead[dayKey()]) || []).length, wird = deeds.quran || read >= goal;
    card.replaceChildren(
      h('div.r5-row.between', h('b.title-font', hj.m === 9 ? 'رمضان كريم — اليوم '+M.n(hj.d) : 'رمضان — معاينة البطاقة'), h('button.r5-btn', {type:'button', onclick:()=>M.openRamadan()}, 'القسم')),
      h('div.r5-ram-cd', label, clock, soon),
      h('div.r5-five', ...FIVE.map(([k, n])=>h('button.r5-pray'+(prayed(k) ? '.on' : '')+(t[k] > now ? '.soon' : ''), {type:'button', 'aria-label':'صلاة '+n, 'aria-pressed':String(prayed(k)),
        onclick:()=>{ if(t[k] > now) return M.toast('لم يدخل وقت '+n+' بعد'); pray(k, !prayed(k)); }}, h('span', n), h('i', prayed(k) ? '✓' : ''), h('small.num', M.fmt(t[k]))))),
      ask ? h('div.r5-row.between', h('b', 'هل صلّيت '+ask[1]+'؟'), h('button.r5-btn.on', {type:'button', onclick:()=>pray(ask[0], true)}, '✓ صلّيت'))
        : h('div.small', t.fajr > now ? 'لم يدخل وقت الفجر بعد، لا تنسَ السحور' : 'صلواتك حتى الآن مسجّلة، ثبّتك الله'),
      h('div.r5-row.between', h('b.small', wird ? 'وردك اليوم تم ✓' : 'هل قرأت وردك؟ '+M.n(read)+' من '+M.n(goal)+' صفحات'),
        h('button.r5-btn'+(deeds.quran ? '.on' : ''), {type:'button', onclick:()=>deed('quran', ['qira'])}, deeds.quran ? '✓' : 'قرأته')),
      h('div.r5-grid4', ...[['adhkar', 'الأذكار', ['adhkar_morning', 'adhkar_evening']], ['taraweeh', 'التراويح', ['qiyam_rak']], ['dua', 'دعاء الفطر'], ['sadaqa', 'صدقة']]
        .map(([k, n, tr])=>h('button.r5-btn'+(deeds[k] ? '.on' : ''), {type:'button', 'aria-pressed':String(!!deeds[k]), onclick:()=>deed(k, tr)}, (deeds[k] ? '✓ ' : '')+n))));
    tick();
  }
  paint();
  if(!preview){ clearInterval(ramTimer); ramTimer = setInterval(()=>{ if(!card.isConnected) return; tick(); }, 1000); }
  return card;
}
M.ramadanCard = ramadanCard;
// the home page was drawn before this file loaded
safe(()=>{ if(M.curTab === 'home' && M.homeOn('ramadan') && M.hijri(noon()).m === 9) M.refreshScreen('home'); });

/* ---------- which page gets what ---------- */
const DECOR = {nawafil, tasabih, tijan, ruqya2:ruqya, ibook, ad2:hisn, mushaf_editions:editions, radio:radioPage, hajj, friday, zakat, zakat2:zakat, settings};
const base = M.openView;
M.openView = function(o){
  const add = o && o.id && DECOR[o.id];
  if(!add) return base.apply(this, arguments);
  const build = o.build;
  return base.call(this, Object.assign({}, o, {build:(body, view)=>{ if(build) build(body, view); safe(()=>add(body, view)); }}));
};
})();
