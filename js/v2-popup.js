/* ===== Pop-up cards: «ورد الآيات» (a verse-by-verse khatma) and «ذكر» =====
   Shown over the app when it is opened, and on Android each time the phone is unlocked (native PopupService →
   PopupActivity → popup.html, which loads this same file). Confirming a reading moves the khatma on to the next verses.
   State (all in M.store, shared by the app and the Android pop-up page):
     pw     settings + position of the verse khatma {on, n, open, unlock, every, rec, s, a, khatmas, since}
     pwlog  verses and letters read per day {'2026-10-22': [verses, letters]}
     pz     settings of the dhikr card {on, open, unlock, every, i}
     pzlog  dhikr counted per day
     pop:last  when each card was last shown
     popui  how the card looks {sz:'sm'|'md'|'lg', big:last size other than small, dy:where it was moved to in the app} */
(function(){
'use strict';
const M = window.M, h = M.h;
const IS_PAGE = document.documentElement.classList.contains('pop-page');   // the Android pop-up page
const A = ()=>window.Android;
const NATIVE = ()=>!!(A() && typeof A().popupConfig === 'function');
const TOTAL = 6236;
const n = x=>M.n(x);
const now = ()=>Date.now();

/* ---------------- settings ---------------- */
const W_DEF = {on:false, n:1, open:!NATIVE(), unlock:true, every:0, rec:'', s:1, a:1, khatmas:0, since:'', ts:0};
const Z_DEF = {on:false, open:!NATIVE(), unlock:true, every:120, i:0, morning:false, evening:false, after:false, between:false, offM:20, offE:30, offA:12};
const wcfg = ()=>Object.assign({}, W_DEF, M.store.get('pw', {}) || {});
const zcfg = ()=>Object.assign({}, Z_DEF, M.store.get('pz', {}) || {});
const wset = p=>{ if('s' in p || 'a' in p || 'khatmas' in p) p.ts = Date.now(); M.store.set('pw', Object.assign(wcfg(), p)); syncNative(); try{ wirdPush(); }catch(e){} };
const zset = p=>{ M.store.set('pz', Object.assign(zcfg(), p)); syncNative(); if(!IS_PAGE && ['morning', 'evening', 'after', 'between', 'offM', 'offE', 'offA'].some(k=>k in p)){ try{ M.syncNative && M.syncNative(); }catch(e){} try{ M.popupPlan && M.popupPlan(); }catch(e){} } };
const U_DEF = {sz:'md', big:'md', dy:0, bubble:false, by:.62, win:{on:false, from:'08:00', to:'22:00'}};
const ucfg = ()=>Object.assign({}, U_DEF, M.store.get('popui', {}) || {});
const uset = p=>{ M.store.set('popui', Object.assign(ucfg(), p)); if('win' in p || 'bubble' in p) syncNative(); };
/* «في ساعات محددة»: the cards appear only between these two times (overnight ranges allowed) */
const hm = t=>{ const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : 0; };
function inWin(){
  const W = ucfg().win; if(!W || !W.on) return true;
  const d = new Date(), x = d.getHours() * 60 + d.getMinutes(), a = hm(W.from || '08:00'), b = hm(W.to || '22:00');
  return a === b ? true : a < b ? x >= a && x < b : x >= a || x < b;
}
M.popupInWin = inWin;
const SZ = ()=>{ const s = ucfg().sz; return s === 'sm' || s === 'lg' ? s : 'md'; };
const lastShown = ()=>M.store.get('pop:last', {}) || {};
const markShown = k=>{ const l = lastShown(); l[k] = now(); M.store.set('pop:last', l); try{ A() && A().popupShown && A().popupShown(k); }catch(e){} };

/* tell the Android service what to do on unlock */
function syncNative(extra){
  if(!NATIVE() || IS_PAGE) return;
  const w = wcfg(), z = zcfg();
  let ov = false; try{ ov = !A().canOverlay || !!A().canOverlay(); }catch(e){}
  // the background listener (and its quiet notification) runs only once the card can actually appear
  try{ A().popupConfig(JSON.stringify({wird:{on:!!(ov && w.on && w.unlock), every:+w.every || 0}, dhikr:{on:!!(ov && z.on && z.unlock), every:+z.every || 0}, sched:!!(ov && (z.morning || z.evening || z.after || z.between)), win:(()=>{ const W = ucfg().win || {}; return {on:!!W.on, from:hm(W.from || '08:00'), to:hm(W.to || '22:00')}; })(), ...(extra || {})})); }catch(e){}
}
M.popupSync = syncNative;

/* ---------------- verse khatma ---------------- */
const letters = t=>String(t || '').replace(/[^ء-يٱ]/g, '').length;   // the letters only: no marks, no spaces
function logRead(verses, lt, day){
  const L = M.store.get('pwlog', {}) || {}, k = day || M.dkey(); const c = L[k] || [0, 0];
  L[k] = [c[0] + verses, c[1] + lt]; M.store.set('pwlog', L);
}
/* confirmed verses: the verse log (verses + letters) and — linked to the khatma — every mushaf page they finish
   counts as a page read that day (the khatma's progress, today's wird and the home card all read those pages) */
function logVerses(list, day){
  let lt = 0; list.forEach(([s2, a2])=>{ lt += letters(M.ayahText(s2, a2)); });
  logRead(list.length, lt, day);
  try{
    const k = day || M.dkey(), pr = M.QD.pagesRead || {}, arr = pr[k] || []; let ch = false;
    list.forEach(([s2, a2])=>{
      const p = M.pageOf(s2, a2), id = M.aid(s2, a2);
      const last = id >= TOTAL - 1 || M.pageOf(...M.fromAid(id + 1)) !== p;
      if(last && !arr.includes(p)){ arr.push(p); ch = true; }
    });
    if(ch){ pr[k] = arr; M.QD.pagesRead = pr; try{ M.emit && M.emit('pagesread'); }catch(e){} }
  }catch(e){}
  try{ wirdPush(); }catch(e){}
  return lt;
}
/* 6.4 pages read away from the khatma's own place, waiting for the answer to «سجّل في الختمة؟» when the Mushaf closes */
const KhOff = {first:null, firstPage:0, lastPage:0, seen:new Set(),
  clear(){ this.first = null; this.firstPage = 0; this.lastPage = 0; this.seen.clear(); },
  accept(p, v){ if(!this.first){ this.first = [v[0], v[1]]; this.firstPage = p; } this.lastPage = p; this.seen.add(p); },
  ask(){
    const f = this.first; if(!f) return;
    const pages = this.seen.size, a = this.firstPage, b = this.lastPage;
    this.clear();
    if(pages < 2 || M.cfg.khAskExit === false || !M.Q || !M.Q.ready) return;
    let endAid = TOTAL - 1;
    if(b < 604){ try{ for(let id = M.aid(f[0], f[1]); id < TOTAL; id++){ if(M.pageOf(...M.fromAid(id)) > b){ endAid = id - 1; break; } } }catch(e){ return; } }
    const startAid = M.aid(f[0], f[1]); if(endAid < startAid) return;
    const h = M.h;
    const sh = M.sheet({title:'سجّل في الختمة؟', content:h('div.col-flex', {style:'gap:10px'},
      h('div.muted', 'قرأت من صفحة ' + M.n(Math.min(a, b)) + ' إلى صفحة ' + M.n(Math.max(a, b)) + ' (' + M.sname(f[0]) + ') خارج مكان ختمتك. هل تُحسب في الختمة وتكمل منها؟'),
      h('button.btn.block', {onclick:()=>{
        const list = []; let id = startAid;
        while(id <= endAid && list.length < 700){ list.push(M.fromAid(id)); id++; }
        logVerses(list);
        const c = wcfg();
        if(id >= TOTAL) wset({s:1, a:1, khatmas:(c.khatmas | 0) + 1});
        else { const n = M.fromAid(id); wset({s:n[0], a:n[1]}); }
        M.toast && M.toast('سُجّلت في الختمة'); sh.close();
      }}, M.ic('check'), 'نعم، سجّلها وأكمل من هنا'),
      h('button.btn.tonal.block', {onclick:()=>sh.close()}, 'لا، اترك الختمة كما هي'))});
  }};
M.khatmaAskExit = ()=>{ try{ KhOff.ask(); }catch(e){ console.error(e); } };
/* the mushaf shows page p (its first verse is `first`): the verse khatma stands on that page too. Turning forward (up to ten pages) counts what was
   left behind as read; any other move puts the khatma at the start of the page, so both always stand together */
M.khatmaFollow = function(p, first){
  try{
    const c = wcfg(); if(!c.on && !c.ts) return;
    let ts = first[0], ta = first[1];
    if(M.pageOf(ts, ta) < p && M.aid(ts, ta) < TOTAL - 1){ const n = M.fromAid(M.aid(ts, ta) + 1); ts = n[0]; ta = n[1]; }
    if(c.s === ts && c.a === ta) return;
    const from = M.pageOf(c.s, c.a);
    if(M.cfg.mushafToKh === false) return;
    // 6.4: reading somewhere else than the khatma stands: the khatma stays where it is, and the Mushaf asks on the way out whether to count it
    if(M.cfg.khAskExit !== false && p !== from && !(p > from && p - from <= 10)){ KhOff.accept(p, first); return; }
    if(p === from) KhOff.clear();
    if(p > from && p - from <= 10){
      const list = []; let id = M.aid(c.s, c.a);
      while(id < TOTAL && list.length < 400 && M.pageOf(...M.fromAid(id)) < p){ list.push(M.fromAid(id)); id++; }
      if(list.length){
        logVerses(list);
        if(id >= TOTAL){ wset({s:1, a:1, khatmas:(c.khatmas | 0) + 1}); M.toast && M.toast('مبارك! أتممت ختمة الآيات — تقبّل الله منك'); return; }
        M.toast && M.toast('سُجّلت في الختمة: ' + M.cnt(list.length, 'آية'));
      }
    }
    wset({s:ts, a:ta});
  }catch(e){}
};
/* the home-screen widget (Android) shares the position: push ours, take back what was read on the widget */
function wirdPush(){
  if(!(A() && A().wirdPut)) return;
  const c = wcfg(), st = stats();
  A().wirdPut(JSON.stringify({s:c.s, a:c.a, n:c.n, khatmas:c.khatmas | 0, ts:c.ts || 0, rec:c.rec || M.cfg.reciter || 'Alafasy_128kbps', hindi:M.cfg.digits !== 'latin',
    stats:{d:M.dkey(), today:st.today, week:st.week, month:st.month, streak:st.streak}}));
}
async function wirdPull(){
  if(!(A() && A().wirdGet)) return false;
  let g = null; try{ g = JSON.parse(A().wirdGet() || '{}'); }catch(e){ return false; }
  if(!g || !g.s) return false;
  try{ await M.loadQuran(); }catch(e){ return false; }
  (g.log || []).forEach(([day, s2, a2, k])=>{ const list = []; let id = M.aid(s2, a2); for(let i = 0; i < k && id < TOTAL; i++, id++) list.push(M.fromAid(id)); if(list.length) logVerses(list, day); });
  const c = wcfg(), moved = (g.ts || 0) > (c.ts || 0);
  if(moved) M.store.set('pw', Object.assign(c, {s:g.s, a:g.a, khatmas:g.khatmas | 0, ts:g.ts}));
  try{ A().wirdTake(); }catch(e){}
  wirdPush();
  return moved || (g.log || []).length > 0;
}
M.wirdPull = wirdPull;
function stats(){
  const L = M.store.get('pwlog', {}) || {}, d = new Date(), today = M.dkey(d);
  const ws = new Date(d); ws.setDate(d.getDate() - ((d.getDay() + 1) % 7)); const wk = M.dkey(ws);   // the week starts on Saturday
  const mk = M.dkey(d).slice(0, 7);
  let t = 0, w = 0, m = 0, all = 0, lt = 0;
  Object.keys(L).forEach(k=>{ const [v, l] = L[k]; all += v; lt += l; if(k === today) t += v; if(k >= wk) w += v; if(k.slice(0, 7) === mk) m += v; });
  let streak = 0; for(let i = 0; i < 400; i++){ const x = new Date(d); x.setDate(d.getDate() - i); const v = (L[M.dkey(x)] || [0])[0]; if(v) streak++; else if(i) break; }
  const days7 = []; for(let i = 6; i >= 0; i--){ const x = new Date(d); x.setDate(d.getDate() - i); days7.push([x, (L[M.dkey(x)] || [0])[0]]); }
  return {today:t, week:w, month:m, all, letters:lt, streak, days7};
}
M.wirdStats = stats;
const posLabel = (s, a)=>'سورة '+M.sname(s)+' • الآية '+n(a)+' من '+n(M.Q.surahs[s - 1].n)+' • الجزء '+n(M.juzOfPage(M.pageOf(s, a)));
function batch(c){   // the verses to show now: from the position, at most n, within one surah
  const s = Math.min(114, Math.max(1, c.s | 0)), cnt = M.Q.surahs[s - 1].n, a = Math.min(cnt, Math.max(1, c.a | 0));
  const out = []; for(let i = a; i < a + Math.max(1, c.n | 0) && i <= cnt; i++) out.push([s, i]);
  return out;
}
function step(s, a, by){   // move by whole verses across surahs
  let id = M.aid(s, a) + by; id = Math.max(0, Math.min(TOTAL - 1, id)); return M.fromAid(id);
}

/* ---------------- dhikr list ---------------- */
const DHIKR = [
  {t:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', n:10, f:'«مَن قال: سبحان الله وبحمده في يومٍ مائة مرة حُطَّت خطاياه وإن كانت مثل زبد البحر» — متفق عليه', snd:'r_subhanbi'},
  {t:'لَا إِلَهَ إِلَّا اللَّهُ', n:10, f:'«أفضل الذكر: لا إله إلا الله» — رواه الترمذي وحسّنه', snd:'r_tahlil3'},
  {t:'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', n:10, f:'«مَن صلّى عليَّ واحدةً صلّى الله عليه بها عشرًا» — رواه مسلم', snd:'r_salawat3'},
  {t:'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ', n:3, f:'«كلمتان خفيفتان على اللسان، ثقيلتان في الميزان، حبيبتان إلى الرحمن» — متفق عليه', snd:'r_tasbih1'},
  {t:'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', n:10, f:'«والله إني لأستغفر الله وأتوب إليه في اليوم أكثر من سبعين مرة» — رواه البخاري'},
  {t:'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', n:10, f:'«كنزٌ من كنوز الجنة» — متفق عليه'},
  {t:'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ', n:3, f:'«أحبّ الكلام إلى الله أربع… لا يضرّك بأيّهن بدأت» — رواه مسلم', snd:'r_ahabb'},
  {t:'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ', n:10, f:'«مَن قالها عشر مرار كان كمن أعتق أربعة أنفس من ولد إسماعيل» — متفق عليه', snd:'r_tahlil'},
  {t:'سُبْحَانَ اللَّهِ', n:33, f:'«سبحان الله والحمد لله تملآن — أو تملأ — ما بين السماوات والأرض» — رواه مسلم', snd:'r_subhan'},
  {t:'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', n:7, f:'قالها إبراهيم عليه السلام حين أُلقي في النار، وقالها محمد ﷺ — رواه البخاري', snd:'r_hasbuna'},
  {t:'لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', n:3, f:'«لم يدعُ بها رجلٌ مسلمٌ في شيءٍ قطّ إلا استجاب الله له» — رواه الترمذي', snd:'r_karb'},
  {t:'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', n:3, f:'كان أكثر دعاء النبي ﷺ — متفق عليه'}
];
function dhikrLog(c){ const L = M.store.get('pzlog', {}) || {}, k = M.dkey(); L[k] = (L[k] || 0) + c; M.store.set('pzlog', L); }
/* the time of day can suggest something better than a short dhikr: the morning / evening adhkar */
function adhkarNow(){
  try{
    const t = M.prayerTimes(new Date()), x = now();
    if(x > t.fajr.getTime() && x < t.sunrise.getTime() + 3 * 3600e3) return {id:'morning', t:'أذكار الصباح', s:'وقتها الآن — من الفجر حتى الضحى'};
    if(x > t.asr.getTime() && x < t.isha.getTime()) return {id:'evening', t:'أذكار المساء', s:'وقتها الآن — من العصر حتى الليل'};
  }catch(e){}
  return null;
}

/* ---------------- the card ---------------- */
let open = null;   // the card on screen
let audio = null;
function stopAudio(){ try{ if(audio){ audio.pause(); audio.src = ''; } }catch(e){} audio = null; }
function close(why){
  if(!open) return;
  const o = open; open = null; stopAudio();
  o.el.classList.add('out');
  setTimeout(()=>{ o.el.remove(); if(IS_PAGE){ try{ A() && A().closePopup && A().closePopup(); }catch(e){} } }, 230);
  try{ document.removeEventListener('keydown', o.key); }catch(e){}
  o.onClose && o.onClose(why);
}
M.popupClose = close;
function goApp(sec){
  if(IS_PAGE){ try{ A().openApp(sec); }catch(e){} close('app'); return; }
  close('app'); setTimeout(()=>{ if(sec === 'popups') M.openPopups('wird'); else if(sec === 'wirdstats') M.openWirdStats(); else if(M.openDeep) M.openDeep(sec); }, 260);
}
/* size and place: three sizes, and the card can be moved up or down by its little bar (and its title).
   Over other apps on Android the window itself is moved by PopupService (it owns the strip at the top of the card). */
const FLOAT = ()=>document.documentElement.classList.contains('pop-float');
function grab(){ return h('div.pop-grab', {title:'اسحب لأعلى أو لأسفل'}, h('i')); }
function dyRange(root, card){
  const cs = getComputedStyle(root), cur = parseFloat(card.style.top) || 0;
  const top0 = card.offsetTop - cur, bot0 = top0 + card.offsetHeight;
  return [(parseFloat(cs.paddingTop) || 8) - top0, root.clientHeight - (parseFloat(cs.paddingBottom) || 8) - bot0];
}
function fitDy(root, card){
  if(FLOAT() || !root || !card || !card.isConnected) return;
  const [mn, mx] = dyRange(root, card), want = ucfg().dy | 0;
  const d = mn > mx ? 0 : Math.round(Math.max(mn, Math.min(mx, want)));
  card.style.top = d ? d+'px' : '';
}
function setSize(sz){
  uset(sz === 'sm' ? {sz} : {sz, big:sz});
  if(open && open.el){ open.el.classList.remove('pz-sm', 'pz-md', 'pz-lg'); open.el.classList.add('pz-'+SZ()); open.redraw && open.redraw(); requestAnimationFrame(()=>open && fitDy(open.el, open.card)); }
}
/* the Quran text to share: ﴿ verses, each ended by its ayah mark ۝ with its number ﴾ [surah: verses] —
   the mark takes Arabic-Indic digits (it draws the medallion around them), whatever the app's digits */
const AR = x=>String(x).replace(/\d/g, d=>'٠١٢٣٤٥٦٧٨٩'[d]);
function shareTextOf(list){
  const [s] = list[0], a0 = list[0][1], a1 = list[list.length - 1][1];
  return '﴿ '+list.map(([s2, a2])=>M.ayahText(s2, a2)+' \u06DD'+AR(a2)).join(' ')+' ﴾\n[سورة '+M.sname(s)+': '+(a0 === a1 ? n(a0) : n(a0)+'–'+n(a1))+']';
}
/* minimise: the card folds into one slim bar (and back) */
function minBtn(fold){ return h('button.icon-btn.pop-x.pop-min', {'aria-label':'تصغير النافذة', title:'تصغير', onclick:fold}, M.ic('minus')); }
function minBar(title, sub, act, unfold){
  return h('div.pop-minbar',
    h('button.icon-btn.pop-x', {'aria-label':'إغلاق', onclick:()=>close('x')}, M.ic('close')),
    h('button.pop-minmid', {'aria-label':'تكبير النافذة', onclick:unfold}, h('div.grow', h('b', title), h('small', sub)), M.ic('enlarge')),
    act);
}
function sizeBtn(){
  const small = SZ() === 'sm';
  return h('button.icon-btn.pop-x.pop-sz', {'aria-label':small ? 'تكبير النافذة' : 'تصغير النافذة', onclick:()=>setSize(small ? (ucfg().big === 'lg' ? 'lg' : 'md') : 'sm')}, M.ic(small ? 'enlarge' : 'shrink'));
}
/* where the circle sits, relative to the card's centre: the card folds into it and opens out of it */
function bubAim(root, card){
  try{
    const r = root.getBoundingClientRect(), c = card.getBoundingClientRect(); if(!c.width) return;
    /* 4.6.1 aim at where the circle really is (the side and height it was left at, its size), not at a default corner */
    const b = root.querySelector('.pop-bubble');
    let bx, by;
    if(b && b.style.left && b.style.top){
      const S = parseFloat(b.style.width) || b.offsetWidth || 48;
      bx = r.left + parseFloat(b.style.left) + S / 2; by = r.top + parseFloat(b.style.top) + S / 2;
    } else {
      const u = ucfg(), rtl = getComputedStyle(root).direction === 'rtl', side = u.bs || (rtl ? 'l' : 'r'), y = Math.max(.08, Math.min(.86, +u.by || .62));
      bx = side === 'r' ? r.right - 12 - 32 : r.left + 12 + 32; by = r.top + r.height * y + 32;
    }
    root.style.setProperty('--bx', Math.round(bx - (c.left + c.width / 2))+'px'); root.style.setProperty('--by', Math.round(by - (c.top + c.height / 2))+'px');
  }catch(e){}
}
function bubble(on){
  if(!open) return;
  on = !!on; const el = open.el, was = !!open.bub;
  open.bub = on;
  if(on){ stopAudio(); placeBub(el); }
  if(FLOAT() || was === on || (M.cfg && M.cfg.anim === false)){ el.classList.toggle('pop-bub', on); }
  else if(on){
    bubAim(el, open.card); el.classList.add('pop-folding');
    clearTimeout(el._bt); el._bt = setTimeout(()=>{ el.classList.remove('pop-folding'); if(open && open.el === el && open.bub) el.classList.add('pop-bub'); }, 270);
  } else {
    clearTimeout(el._bt); el.classList.remove('pop-folding', 'pop-bub'); el.classList.add('pop-unbub');
    bubAim(el, open.card);
    el._bt = setTimeout(()=>el.classList.remove('pop-unbub'), 460);
  }
  if(FLOAT()){ try{ A().popupBubble && A().popupBubble(!!on); }catch(e){} if(!on) setTimeout(()=>M.popupResize && M.popupResize(), 30); }
  if(!on) requestAnimationFrame(()=>open && fitDy(open.el, open.card));
  M.haptic && M.haptic(8);
}
M.popupBubble = bubble;
/* the circle: its size from the settings, on the side it was left (left by default in Arabic), at the height it was left */
const BSZ = {sm:48, md:56, lg:64};
function placeBub(root){
  const b = root.querySelector('.pop-bubble'); if(!b || FLOAT()) return;
  const u = ucfg(), S = BSZ[u.bsz || 'sm'] || 48, W = root.clientWidth || innerWidth, H = root.clientHeight || innerHeight;
  const free = document.documentElement.hasAttribute('data-win') && u.bx != null;   // with a mouse the circle stays where it is put
  const side = u.bs || (getComputedStyle(root).direction === 'rtl' ? 'l' : 'r'), y = Math.max(.06, Math.min(.88, +u.by || .62));
  b.style.width = b.style.height = S + 'px'; b.style.insetInlineEnd = 'auto'; b.style.right = 'auto';
  b.style.left = (free ? Math.max(4, Math.min(W - S - 4, u.bx * W)) : side === 'r' ? W - S - 10 : 10) + 'px'; b.style.top = Math.min(H - S - 8, y * H) + 'px';
}
M.popupBubbleSize = ()=>{ if(open && open.el) placeBub(open.el); };
function bubBtn(){ return h('button.icon-btn.pop-x.pop-tobub', {'aria-label':'تصغير إلى دائرة', title:'دائرة', onclick:()=>bubble(true)}, h('i.pop-tobub-i')); }
function shell(kind){
  const root = h('div.pop-root.popk-'+kind+'.pz-'+SZ()+(ucfg().pal === 'sand' ? '.zen-sand' : ''), {role:'dialog', 'aria-modal':'true'});
  const scrim = h('div.pop-scrim', {onclick:()=>{ if(open && open.el === root && !FLOAT()) bubble(true); else close('scrim'); }});
  const card = h('div.pop-card');
  const bub = h('div.pop-bubble',
    h('button.pop-bub-main', {'aria-label':kind === 'wird' ? 'افتح ورد الختمة' : 'افتح الذكر'}, kind === 'wird' ? h('span.pop-bub-ring', {html:'<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="29"/></svg>'}) : null, h('span.pop-bub-ic', {html:M.icon(kind === 'wird' ? 's:mushaf' : kind === 'dua' ? 'heart' : 's:beads')}), h('i.pop-bub-dot')),
    FLOAT() ? h('button.pop-bub-x', {'aria-label':'إغلاق', onclick:e=>{ e.stopPropagation(); close('x'); }}, M.ic('close')) : null);
  root.append(scrim, card, bub);
  /* the circle: tap = open the card; drag (in the app) = move it up or down */
  const main = bub.querySelector('.pop-bub-main');
  let b0 = null, bm = false;
  const KZ = ()=>M.killZone;
  main.addEventListener('pointerdown', e=>{ if(FLOAT() || e.button > 0) return; b0 = {x:e.clientX, y:e.clientY, l:bub.offsetLeft, t:bub.offsetTop}; bm = false; try{ main.setPointerCapture(e.pointerId); }catch(_){} });
  main.addEventListener('pointermove', e=>{ if(!b0) return; const dx = e.clientX - b0.x, dy = e.clientY - b0.y; if(!bm && Math.hypot(dx, dy) < 8) return;
    if(!bm){ bm = true; bub.classList.add('drag'); KZ() && KZ().show(); }
    const H = root.clientHeight || innerHeight, W = root.clientWidth || innerWidth, S = bub.offsetWidth || 50;
    let x = Math.max(4, Math.min(W - S - 4, b0.l + dx)), y = Math.max(H * .05, Math.min(H - S - 6, b0.t + dy));
    const t = KZ() && KZ().test(x + S / 2, y + S / 2); if(t){ x = t.x - S / 2; y = t.y - S / 2; }
    bub.style.left = x + 'px'; bub.style.top = y + 'px'; });
  const up = ()=>{ if(!b0) return; const was = bm; b0 = null; bub.classList.remove('drag');
    if(!was) return;
    if(KZ() && KZ().hot){ KZ().hide(); bub.classList.add('bye'); M.haptic && M.haptic(20); setTimeout(()=>close('drag'), 200); return; }
    KZ() && KZ().hide();
    const H = root.clientHeight || innerHeight, W = root.clientWidth || innerWidth, S = bub.offsetWidth || 50;
    uset({by:Math.max(.06, Math.min(.88, bub.offsetTop / H)), bs:bub.offsetLeft + S / 2 < W / 2 ? 'l' : 'r', bx:document.documentElement.hasAttribute('data-win') ? bub.offsetLeft / W : null}); bub.classList.add('snap'); placeBub(root); setTimeout(()=>bub.classList.remove('snap'), 400); };
  main.addEventListener('pointerup', up); main.addEventListener('pointercancel', up);
  main.addEventListener('click', ()=>{ if(bm){ bm = false; return; } bubble(false); });
  (document.getElementById('app') || document.body).append(root);
  requestAnimationFrame(()=>{ root.classList.add('in'); fitDy(root, card); });
  try{ new ResizeObserver(()=>fitDy(root, card)).observe(card); }catch(e){}
  /* drag the card up / down (in the app, and in the full-screen pop-up page) */
  root.addEventListener('pointerdown', e=>{
    if(FLOAT() || e.button > 0) return;
    const g = e.target.closest && e.target.closest('.pop-grab, .pop-head .grow');
    if(!g) return;
    const [mn, mx] = dyRange(root, card); if(mn > mx) return;
    e.preventDefault();
    const y0 = e.clientY, d0 = parseFloat(card.style.top) || 0; let d = d0, moved = false;
    card.classList.add('dragging');
    try{ g.setPointerCapture(e.pointerId); }catch(_){}
    const tm = ev=>ev.preventDefault();
    const mv = ev=>{ d = Math.max(mn, Math.min(mx, d0 + ev.clientY - y0)); if(Math.abs(d - d0) > 2) moved = true; card.style.top = d+'px'; };
    const up = ()=>{ g.removeEventListener('pointermove', mv); g.removeEventListener('pointerup', up); g.removeEventListener('pointercancel', up); g.removeEventListener('touchmove', tm);
      card.classList.remove('dragging'); if(moved) uset({dy:Math.round(d)}); };
    g.addEventListener('pointermove', mv); g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    g.addEventListener('touchmove', tm, {passive:false});
  });
  const key = e=>{ if(e.key === 'Escape' && !(document.documentElement.hasAttribute('data-win') && M.sheetStack && M.sheetStack.length)){ e.preventDefault(); close('esc'); } };
  document.addEventListener('keydown', key);
  return {root, card, key};
}

/* ---- verse khatma card ---- */
async function showWird(o){
  o = o || {};
  if(o.auto && M.calmQuiet && M.calmQuiet()) return false;   // 4.9 the calm reading mode: a pop-up that comes by itself waits while the Mushaf is open at night
  try{ await M.loadQuran(); }catch(e){ if(IS_PAGE) close('err'); return false; }
  if(open) close('replace');
  const {root, card, key} = shell('wird');   // root: the card's layer (gets .pop-mini when folded)
  open = {el:root, card, kind:'wird', key, onClose:o.onClose, redraw:()=>draw()};
  if(o.auto && ucfg().bubble) bubble(true);
  markShown('wird');
  let tafsirOn = false, statsOn = false, playing = false, added = 0, shareTxt = '', mini = false, trayOn = false, audT = null;
  root.classList.add('zen');
  /* 3.11 «خشوع وتركيز»: one verse in the middle, a hairline of the khatma's progress on top, «قرأتها» and a quiet tray of tools
     behind «•••». Swipe the verse sideways to move between verses; fold to a strip (—) or a circle (◯). */
  const zbtn = (lb, kid, fn)=>h('button.zen-close', {'aria-label':lb, title:lb, onclick:fn}, kid);
  const svgI = d=>{ const w = document.createElement('span'); w.style.display = 'contents'; w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return w.firstChild; };
  function swipe(zone, target){
    let x0 = null, y0 = 0, dx = 0;
    zone.addEventListener('pointerdown', e=>{ if(e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; target.classList.add('dragging'); });
    zone.addEventListener('pointermove', e=>{ if(x0 == null) return; const ddx = e.clientX - x0, ddy = e.clientY - y0;
      if(Math.abs(ddy) > Math.abs(ddx) && Math.abs(ddx) < 12) return; dx = ddx;
      const c = Math.max(-80, Math.min(80, dx * .45)); target.style.transform = 'translateX(' + c + 'px)'; target.style.opacity = String(Math.max(.45, 1 - Math.abs(c) / 130)); });
    const end = ()=>{ if(x0 == null) return; const d = dx; x0 = null; dx = 0; target.classList.remove('dragging'); target.style.transform = ''; target.style.opacity = '';
      if(Math.abs(d) < 38) return;
      M.store.set('zenHint', 1);
      const c = wcfg(), list = batch(c), [s0, a0] = list[0];
      if(d > 0){ const [ns, na] = step(s0, a0, list.length); wset({s:ns, a:na}); stopAudio(); playing = false; draw('right'); }
      else { if(s0 === 1 && a0 === 1){ M.toast && M.toast('أنت في أول المصحف'); return; } const [ps, pa] = step(s0, a0, -1); wset({s:ps, a:pa}); stopAudio(); playing = false; draw('left'); }
      M.haptic && M.haptic(8); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }
  function draw(dir){
    const c = wcfg(), list = batch(c), [s, a] = list[0], id = M.aid(s, a), pct = id / TOTAL;
    const st = stats();
    const sz = SZ();
    clearInterval(audT); audT = null;
    card.replaceChildren(grab());
    root.classList.toggle('pop-mini', mini);
    root.classList.toggle('zen-strip', mini);
    root.style.setProperty('--zen-pct', (pct * 100).toFixed(2));
    const confirm = ()=>{
      logVerses(list); added += list.length;
      const [ls, la] = list[list.length - 1];
      if(ls === 114 && la === 6){ wset({s:1, a:1, khatmas:(c.khatmas | 0) + 1}); mini = false; celebrate(); return; }
      const [ns, na] = step(ls, la, 1); wset({s:ns, a:na});
      M.haptic && M.haptic(12); stopAudio(); playing = false; tafsirOn = false;
      draw('next'); flash('+'+n(added)+(added === 1 ? ' آية' : ' آيات'));
    };
    const cnt = M.Q.surahs[s - 1].n;
    const lastA = list[list.length - 1][1];
    const okLabel = s === 114 && lastA === 6 ? 'قرأتها — إتمام الختمة' : 'قرأتها';
    card.append(h('div.zen-track', {'aria-hidden':'true'}, h('i', {style:'width:' + (pct * 100).toFixed(2) + '%'})));
    if(mini){   // the strip: «✓ قرأتها», the verse (swipe it), and the way back to the card
      const bt = h('span.zen-bar-text.qfont', list.map(([s2, a2])=>M.ayahText(s2, a2)).join(' ۝ '));
      const row = h('div.zen-bar-row',
        h('button.zen-cta.zen-cta-s', {onclick:confirm}, '✓ قرأتها'), bt,
        zbtn('توسيع', svgI('M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'), ()=>{ mini = false; draw(); }));
      card.append(row); swipe(row, bt);
      return;
    }
    const where = 'سورة ' + M.sname(s) + ' · ' + (list.length > 1 ? 'الآيات ' + n(a) + '–' + n(lastA) : 'الآية ' + n(a)) + ' من ' + n(cnt);
    card.append(h('div.zen-head',
      h('span.zen-pct.num', n(Math.floor(pct * 100)) + '٪'),
      h('div.zen-kicker', {id:'zenMeta'}, where),
      h('div.zen-win-icons',
        zbtn('حجم النافذة: ' + ({sm:'صغير', md:'متوسط', lg:'كبير'})[SZ()], h('span.zen-sz', {dataset:{s:SZ()}}, h('i'), h('i'), h('i')), ()=>{ setSize(({sm:'md', md:'lg', lg:'sm'})[SZ()]); M.haptic && M.haptic(8); M.toast && M.toast('حجم النافذة: ' + ({sm:'صغير', md:'متوسط', lg:'كبير'})[SZ()]); }),
        zbtn('تصغير إلى دائرة', h('i.zen-bub-ico'), ()=>bubble(true)),
        zbtn('تصغير إلى شريط', svgI('M5 12h14'), ()=>{ mini = true; stopAudio(); playing = false; draw(); }),
        zbtn('إغلاق', svgI('M18 6L6 18M6 6l12 12'), ()=>close('x')))));
    if(shareTxt){ card.append(sharePanel(shareTxt, ()=>{ shareTxt = ''; draw(); })); return; }
    /* the verse(s), centred; sideways swipe = next / previous */
    const box = h('div.zen-ayah.qfont' + (dir ? '.slide-' + (dir === 'next' ? 'right' : dir === 'prev' ? 'left' : dir) : ''));
    if(a === 1 && s !== 1 && s !== 9) box.append(h('div.zen-basm', 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ'));
    list.forEach(([s2, a2])=>{ box.append(h('span', M.ayahText(s2, a2)), h('span.zen-vnum', n(a2)), ' '); });
    const wrap = h('div.zen-ayah-wrap', box,
      M.store.get('zenHint', 0) ? null : h('div.zen-swipe-hint', '‹ اسحب يمينًا أو يسارًا للتنقّل ›'));
    if(playing){
      const fill = h('i');
      wrap.append(h('div.zen-audio', {'aria-live':'polite'}, h('div.zen-wave', {'aria-hidden':'true'}, h('i'), h('i'), h('i'), h('i')),
        h('span', 'تلاوة الآية ', h('b', n(a))), h('div.zen-audio-track', fill)));
      audT = setInterval(()=>{ if(!audio || !open || open.kind !== 'wird'){ clearInterval(audT); return; } const d = audio.duration; if(d > 0 && isFinite(d)) fill.style.width = (audio.currentTime / d * 100).toFixed(1) + '%'; }, 200);
    }
    card.append(wrap); swipe(wrap, box);
    if(tafsirOn){
      const body = h('p', 'جارٍ التحميل…');
      card.append(h('div.zen-panel', h('div.zen-panel-head', h('span'), h('span', 'التفسير الميسّر — ' + (list.length > 1 ? 'الآيات ' + n(a) + '–' + n(lastA) : 'الآية ' + n(a))),
        zbtn('إغلاق التفسير', svgI('M18 6L6 18M6 6l12 12'), ()=>{ tafsirOn = false; draw(); })), body));
      Promise.all(list.map(([s2, a2])=>M.getTafsir ? M.getTafsir('ar-tafsir-muyassar', s2, a2).then(r=>String(r && r.text || '').replace(/<[^>]*>/g, ' ').trim()).catch(()=>'') : Promise.resolve('')))
        .then(ts=>{ const t = ts.filter(Boolean).join('\n\n'); body.textContent = t || 'التفسير يحتاج اتصالًا بالإنترنت أول مرة.'; });
    }
    /* the tools, hidden until «•••» */
    const chip = (lb, fn, on)=>h('button.zen-chip' + (on ? '.active' : ''), {onclick:fn}, lb);
    if(trayOn) card.append(h('div.zen-tray',
      chip(playing ? 'إيقاف التلاوة' : 'استمع', ()=>play(list), playing),
      chip('التفسير', ()=>{ tafsirOn = !tafsirOn; draw(); }, tafsirOn),
      chip('المصحف', ()=>goApp('surah_' + s)),
      chip('مشاركة', ()=>{ const t = shareTextOf(list); stopAudio(); playing = false; shareTxt = t; draw(); }),
      chip('الإحصائيات', ()=>{ statsOn = !statsOn; draw(); }, statsOn)));
    card.append(h('div.zen-actions',
      h('button.zen-cta', {onclick:confirm}, svgI('M5 13l4 4L19 7'), h('span', okLabel)),
      h('button.zen-more-btn' + (trayOn ? '.active' : ''), {'aria-label':'المزيد من الأدوات', 'aria-expanded':String(trayOn), onclick:()=>{ trayOn = !trayOn; draw(); }}, '•••')));
    if(statsOn) card.append(h('div.zen-stats-bar',
      h('div.zen-stats-items', h('span', 'اليوم', h('b', n(st.today))), h('span', 'الأسبوع', h('b', n(st.week))), h('span', 'الشهر', h('b', n(st.month)))),
      h('button.zen-stats-reset', {onclick:()=>goApp('wirdstats')}, 'التفاصيل')));
  }
  async function play(list){
    if(playing){ stopAudio(); playing = false; draw(); return; }
    const c = wcfg(), rec = c.rec || M.cfg.reciter || 'Alafasy_128kbps';
    let i = 0; stopAudio(); audio = new Audio(); if(M.segArm) M.segArm(audio); playing = true; draw();
    if(M.recReady) await M.recReady(rec);
    const next = ()=>{ if(!audio || i >= list.length){ playing = false; stopAudio(); if(open && open.kind === 'wird') draw(); return; } const [s2, a2] = list[i++]; audio.src = M.audioURL(s2, a2, rec); audio.play().catch(()=>{ playing = false; stopAudio(); M.toast && M.toast('تعذّر تشغيل التلاوة — تحتاج اتصالًا بالإنترنت'); if(open) draw(); }); };
    audio.onended = next; audio.onerror = ()=>{ playing = false; stopAudio(); M.toast && M.toast('تعذّر تشغيل التلاوة'); if(open) draw(); };
    next();
  }
  function flash(t){ const f = h('div.pop-flash', t); card.append(f); setTimeout(()=>f.remove(), 1300); }
  function celebrate(){
    card.replaceChildren(grab(), h('div.pop-done', h('div.pop-done-ic', M.ic('trophy')), h('b.title-font', 'ختمتَ القرآن الكريم'), h('div.muted', 'تقبّل الله منك. تبدأ الختمة التالية من سورة الفاتحة.'),
      h('div.small.muted.pop-dua', 'اللهم ارحمني بالقرآن، واجعله لي إمامًا ونورًا وهدًى ورحمة.'),
      h('button.btn.block', {onclick:()=>draw()}, 'ابدأ الختمة التالية')));
  }
  draw();
  return true;
}
/* share from the pop-up page: as text, or as a picture card on one of the app's backgrounds (like the app's share sheet) */
function sharePanel(text, back){
  const BGS = (M.BG_LIST || []).slice(0, 42);
  const day = BGS.length ? BGS[Math.floor(Date.now() / 864e5) % BGS.length] : '';
  let src = M.cfg.shareBg == null ? day : M.cfg.shareBg, canvas = null, token = 0, mode = 'pick';
  const box = h('div.pop-shr-prev'), strip = h('div.pop-shr-strip');
  const paint = async ()=>{ const my = ++token; box.classList.add('busy'); let c = null; try{ c = await M.shareCard(text, src); }catch(e){} if(my !== token || !c) return; canvas = c; c.className = 'pop-shr-canvas'; box.replaceChildren(c); box.classList.remove('busy'); };
  const mark = ()=>strip.querySelectorAll('.pop-shr-th').forEach(b=>b.classList.toggle('on', b.dataset.src === src));
  const pick = v=>{ src = v; try{ M.save && M.save('shareBg', v); }catch(e){} mark(); paint(); };
  strip.append(h('button.pop-shr-th.none', {dataset:{src:''}, 'aria-label':'بدون صورة', onclick:()=>pick('')}, 'لون'),
    ...BGS.map((v, i)=>h('button.pop-shr-th', {dataset:{src:v}, 'aria-label':'خلفية '+(i + 1), style:'background-image:url("'+(M.bgThumb ? M.bgThumb(v) : v)+'")', onclick:()=>pick(v)})));
  const sendImg = async ()=>{
    if(!canvas) return;
    const url = canvas.toDataURL('image/jpeg', .9);
    try{ if(A() && A().shareImage){ A().shareImage(url.split(',')[1], text); return; } }catch(e){}
    try{ const bl = await new Promise(r=>canvas.toBlob(r, 'image/jpeg', .9)), f = new File([bl], 'muslim.jpg', {type:'image/jpeg'}); if(navigator.canShare && navigator.canShare({files:[f]})){ await navigator.share({files:[f], text}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
    sendText();
  };
  const sendText = ()=>{ try{ if(A() && A().share){ A().share(text); return; } }catch(e){} if(M.shareText) M.shareText(text); else if(navigator.share) navigator.share({text}).catch(()=>{}); };
  const wrap = h('div.pop-shr');
  function show(){
    wrap.replaceChildren();
    if(mode === 'pick'){
      wrap.append(h('div.pop-shr-h', 'كيف تريد المشاركة؟'),
        h('div.pop-shr-opts',
          h('button.pop-shr-opt', {onclick:()=>{ mode = 'img'; show(); }}, M.ic('image'), h('b', 'نص بصورة'), h('small', 'بطاقة بخلفية من التطبيق')),
          h('button.pop-shr-opt', {onclick:sendText}, M.ic('text'), h('b', 'نص فقط'), h('small', 'الآية ومرجعها'))),
        h('button.btn.tonal.block.pop-shr-back', {onclick:back}, M.ic('back'), 'رجوع إلى الآيات'));
      return;
    }
    wrap.append(box, h('div.pop-shr-lbl', 'اختر الخلفية'), strip,
      h('div.pop-acts', h('button.icon-btn.tonal.pop-nav', {'aria-label':'رجوع', onclick:()=>{ mode = 'pick'; show(); }}, M.ic('back')),
        h('button.btn.grow.pop-ok', {onclick:sendImg}, M.ic('share'), 'مشاركة الصورة')));
    mark(); if(!canvas) paint(); else box.replaceChildren(canvas);
    setTimeout(()=>{ const on = strip.querySelector('.on'); if(on) try{ on.scrollIntoView({inline:'center', block:'nearest'}); }catch(e){} }, 60);
  }
  show();
  return wrap;
}
function statsPanel(st){
  const c = wcfg(), max = Math.max(1, ...st.days7.map(d=>d[1]));
  const tile = (v, l, cls)=>h('div.pop-st'+(cls || ''), h('b.num', n(v)), h('span', l));
  const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  return h('div.pop-stats',
    h('div.pop-st-grid', tile(st.today, 'آية اليوم', '.hot'), tile(st.week, 'هذا الأسبوع'), tile(st.month, 'هذا الشهر'), tile(st.all, 'منذ البداية')),
    h('div.pop-week', ...st.days7.map(([d, v])=>h('div.pop-wd', h('b.num', v ? n(v) : ''), h('i', {style:'height:'+Math.max(4, Math.round(v / max * 48))+'px'}), h('span', DN[d.getDay()])))),
    h('div.pop-st-list',
      h('div', h('span', 'الحروف التي قرأتها'), h('b.num', n(st.letters))),
      h('div', h('span', 'الحسنات بإذن الله (الحرف بعشر)'), h('b.num', n(st.letters * 10))),
      h('div', h('span', 'أيام متتالية'), h('b.num', n(st.streak))),
      h('div', h('span', 'ختمات مكتملة'), h('b.num', n(c.khatmas | 0)))),
    h('div.tiny.muted', {style:'line-height:1.8'}, '«مَن قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها» — رواه الترمذي. العدد تقريبي ويُحسب من الآيات التي أكّدت قراءتها.'));
}

/* ---- dhikr card: one short dhikr, or a whole set (morning / evening / after the prayer) walked through one by one ---- */
const SETS = {
  morning:{t:'أذكار الصباح', ic:'sunrise', trk:'adhkar_morning'},
  evening:{t:'أذكار المساء', ic:'moon', trk:'adhkar_evening'},
  after:{t:'أذكار بعد الصلاة', ic:'mosque'},
  between:{t:'ذكرٌ بين الصلاتين', ic:'s:beads'}
};
const PR_AR = {fajr:'الفجر', dhuhr:'الظهر', asr:'العصر', maghrib:'المغرب', isha:'العشاء'};
function lastPrayer(){
  try{ const t = M.prayerTimes(new Date()), x = now(); let k = 'isha';
    ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(p=>{ if(t[p].getTime() <= x) k = p; }); return k; }catch(e){ return ''; }
}
function setItems(set){
  const D = M.ADHKAR; if(!D) return null;
  const txt = (it, v)=>it.ref ? it.ref.map(r=>{ const [s, a] = r.split(':').map(Number); return M.ayahText(s, a); }).join(' ') : (typeof it.t === 'object' ? it.t[v] : it.t);
  if(set === 'morning' || set === 'evening'){
    const v = set === 'morning' ? 'm' : 'e';
    return D.MORNING_EVENING.filter(i=>(!i.only || i.only === v) && !(v === 'm' && i.e === true) && !(v === 'e' && i.m === true))
      .map(i=>({t:txt(i, v), n:i.n || 1, f:i.fadl || '', src:i.src || '', q:!!i.ref}));
  }
  if(set === 'after') return D.AFTER_PRAYER.map(i=>({t:txt(i, 'm'), n:i.n || 1, f:i.fadl || '', src:i.src || '', q:!!i.ref}));
  return null;
}
async function showDhikr(o){
  o = o || {};
  if(o.auto && M.calmQuiet && M.calmQuiet()) return false;   // 4.9 the calm reading mode: a pop-up that comes by itself waits while the Mushaf is open at night
  const set = SETS[o.set] && o.set !== 'between' ? o.set : '';
  let items = null;
  if(set){ try{ await M.loadQuran(); }catch(e){} items = setItems(set); }
  if(open) close('replace');
  const {root, card, key} = shell('dhikr');
  root.classList.add('zen', 'zen-dh');
  open = {el:root, card, kind:'dhikr', key, onClose:o.onClose, redraw:()=>draw()};
  if(o.auto && ucfg().bubble) bubble(true);
  markShown('dhikr');
  let i = 0, cnt = 0, finished = false, mini = false;
  if(!items){   // a short dhikr, a different one each time
    const c0 = zcfg(); i = (c0.i | 0) % DHIKR.length; zset({i:(i + 1) % DHIKR.length});
    items = DHIKR.map(d=>({t:d.t, n:d.n, f:d.f, snd:d.snd}));
  }
  const multi = !!set, meta = SETS[set || 'between'];
  const pr = set === 'after' ? (o.pr || lastPrayer()) : '';
  const sug = multi ? null : adhkarNow();
  /* 4.7 the same card as the khatma's, size for size: the hairline of progress on top, the small head (count · title · size / circle / strip / close),
     the text centred (swipe it sideways to move on), one big button and the quiet «•••» that shows the other tools. */
  const zbtn = (lb, kid, fn)=>h('button.zen-close', {'aria-label':lb, title:lb, onclick:fn}, kid);
  const svgI = d=>{ const w = document.createElement('span'); w.style.display = 'contents'; w.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return w.firstChild; };
  let trayOn = false;
  const SZN = {sm:'صغير', md:'متوسط', lg:'كبير'};
  function swipe(zone, target){
    let x0 = null, y0 = 0, dx = 0;
    zone.addEventListener('pointerdown', e=>{ if(e.target.closest('button')) return; x0 = e.clientX; y0 = e.clientY; dx = 0; target.classList.add('dragging'); });
    zone.addEventListener('pointermove', e=>{ if(x0 == null) return; const ddx = e.clientX - x0, ddy = e.clientY - y0;
      if(Math.abs(ddy) > Math.abs(ddx) && Math.abs(ddx) < 12) return; dx = ddx;
      const c = Math.max(-80, Math.min(80, dx * .45)); target.style.transform = 'translateX(' + c + 'px)'; target.style.opacity = String(Math.max(.45, 1 - Math.abs(c) / 130)); });
    const end = ()=>{ if(x0 == null) return; const d = dx; x0 = null; dx = 0; target.classList.remove('dragging'); target.style.transform = ''; target.style.opacity = '';
      if(Math.abs(d) < 38) return;
      M.store.set('zenHint', 1); stopAudio();
      if(d > 0){ if(multi){ if(i < items.length - 1){ i++; cnt = 0; draw('right'); } } else { i = (i + 1) % items.length; cnt = 0; draw('right'); } }
      else { if(multi){ if(i > 0){ i--; cnt = 0; draw('left'); } } else { i = (i + items.length - 1) % items.length; cnt = 0; draw('left'); } }
      M.haptic && M.haptic(8); };
    zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  }
  function count(){
    const d = items[i]; if(cnt >= d.n){ if(multi) next(); else close('done'); return; }
    cnt++; dhikrLog(1); M.haptic && M.haptic(cnt === d.n ? 30 : 8);
    if(cnt >= d.n && multi){ draw(); setTimeout(()=>{ if(open && open.kind === 'dhikr') next(); }, 450); return; }
    draw();
  }
  function draw(dir){
    const sz = SZ();
    card.replaceChildren(grab());
    root.classList.toggle('pop-mini', mini && !finished);
    root.classList.toggle('zen-strip', mini && !finished);
    if(finished){
      card.append(h('div.pop-done', h('div.pop-done-ic', M.ic('check')), h('b.title-font', 'أتممتَ '+meta.t), h('div.muted', 'تقبّل الله منك، وجعلها حصنًا لك.'),
        h('button.btn.block', {onclick:()=>close('done')}, 'تقبّل الله')));
      return;
    }
    const d = items[i], done = cnt >= d.n, pct = multi ? (i + (done ? 1 : cnt / d.n)) / items.length : Math.min(1, cnt / d.n);
    root.style.setProperty('--zen-pct', (pct * 100).toFixed(2));
    card.append(h('div.zen-track', {'aria-hidden':'true'}, h('i', {style:'width:' + (pct * 100).toFixed(2) + '%'})));
    const label = done ? (multi ? (i === items.length - 1 ? 'إنهاء' : 'التالي') : 'تقبّل الله') : (d.n > 1 ? 'عدّ · ' + n(cnt) + ' من ' + n(d.n) : 'قلتها');
    if(mini){   // the strip: «✓ عدّ», the text (swipe it), and the way back to the card
      const bt = h('span.zen-bar-text' + (d.q ? '.qfont' : ''), String(d.t));
      const row = h('div.zen-bar-row', h('button.zen-cta.zen-cta-s', {onclick:count}, '✓ ' + (done ? (multi ? 'التالي' : 'تمّ') : (d.n > 1 ? n(cnt) + '/' + n(d.n) : 'قلتها'))), bt,
        zbtn('توسيع', svgI('M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7'), ()=>{ mini = false; draw(); }));
      card.append(row); swipe(row, bt);
      return;
    }
    const title = multi ? meta.t + (pr ? ' · صلاة ' + (PR_AR[pr] || '') : '') : (o.set === 'between' ? meta.t : 'ذكرٌ لك الآن');
    card.append(h('div.zen-head',
      h('span.zen-pct.num', multi ? n(i + 1) + '/' + n(items.length) : (d.n > 1 ? n(cnt) + '/' + n(d.n) : n(Math.floor(pct * 100)) + '٪')),
      h('div.zen-kicker', title),
      h('div.zen-win-icons',
        zbtn('حجم النافذة: ' + SZN[sz], h('span.zen-sz', {dataset:{s:sz}}, h('i'), h('i'), h('i')), ()=>{ setSize(({sm:'md', md:'lg', lg:'sm'})[SZ()]); M.haptic && M.haptic(8); M.toast && M.toast('حجم النافذة: ' + SZN[SZ()]); }),
        zbtn('تصغير إلى دائرة', h('i.zen-bub-ico'), ()=>bubble(true)),
        zbtn('تصغير إلى شريط', svgI('M5 12h14'), ()=>{ mini = true; stopAudio(); draw(); }),
        zbtn('إغلاق', svgI('M18 6L6 18M6 6l12 12'), ()=>close('x')))));
    const box = h('div.zen-ayah' + (d.q ? '.qfont' : '') + (dir ? '.slide-' + (dir === 'next' ? 'right' : dir === 'prev' ? 'left' : dir) : ''), String(d.t));
    const wrap = h('div.zen-ayah-wrap', box, d.f || d.src ? h('div.zen-basm', d.f || d.src) : null,
      M.store.get('zenHint', 0) ? null : h('div.zen-swipe-hint', '‹ اسحب يمينًا أو يسارًا للتنقّل ›'));
    card.append(wrap); swipe(wrap, box);
    /* the tools, hidden until «•••» */
    const chip = (lb, fn, on)=>h('button.zen-chip' + (on ? '.active' : ''), {onclick:fn}, lb);
    if(trayOn){
      const tray = h('div.zen-tray');
      if(d.snd) tray.append(chip(audio ? 'إيقاف' : 'استمع', ()=>{ if(audio){ stopAudio(); draw(); return; } stopAudio(); audio = new Audio('audio/'+d.snd+'.mp3'); audio.onended = ()=>{ audio = null; if(open) draw(); }; audio.play().catch(()=>{ audio = null; }); draw(); }, !!audio));
      if(!multi) tray.append(chip('ذكر آخر', ()=>{ stopAudio(); i = (i + 1) % items.length; cnt = 0; draw('next'); }));
      if(multi){ tray.append(chip('السابق', ()=>{ if(i > 0){ stopAudio(); i--; cnt = 0; draw('prev'); } })); if(!done) tray.append(chip('تخطَّ', ()=>next())); }
      tray.append(chip(multi ? 'في التطبيق' : 'السبحة', ()=>goApp(multi ? (set === 'after' ? 'adhkar' : set) : 'tasbih')));
      if(sug) tray.append(chip(sug.t, ()=>{ close('set'); setTimeout(()=>showDhikr({set:sug.id}), 260); }));
      tray.append(chip('لاحقًا', ()=>close(multi ? 'later' : 'done')));
      card.append(tray);
    }
    card.append(h('div.zen-actions',
      h('button.zen-cta', {onclick:count}, svgI('M5 13l4 4L19 7'), h('span', label)),
      h('button.zen-more-btn' + (trayOn ? '.active' : ''), {'aria-label':'المزيد من الأدوات', 'aria-expanded':String(trayOn), onclick:()=>{ trayOn = !trayOn; draw(); }}, '•••')));
  }
  function next(){
    stopAudio();
    if(i >= items.length - 1){ finished = true; markTracker(meta.trk || (pr ? pr+'_adhkar' : '')); draw(); return; }
    i++; cnt = 0; draw('next');
  }
  draw();
  return true;
}
/* finishing a set counts in the daily tracker (from the pop-up page it is applied when the app next opens) */
function markTracker(id){
  if(!id) return;
  if(M.T && M.T.check){ try{ M.T.check(M.dkey(), id, true); }catch(e){} return; }
  const q = M.store.get('pop:trk', []) || []; q.push([M.dkey(), id]); M.store.set('pop:trk', q.slice(-30));
}
if(!IS_PAGE) setTimeout(()=>{ const q = M.store.get('pop:trk', []) || []; if(q.length && M.T && M.T.check){ q.forEach(([d, id])=>{ try{ M.T.check(d, id, true); }catch(e){} }); M.store.set('pop:trk', []); } }, 3500);

M.popup = {showWird, showDhikr, close, stats, DHIKR};

/* ---------------- scheduled adhkar cards ---------------- */
function popItems(days){
  const z = zcfg(), out = [];
  if(!(z.morning || z.evening || z.after || z.between) || !M.prayerTimes) return out;
  const x0 = now(), min = 60e3;
  for(let dd = 0; dd < (days || 5); dd++){
    const day = new Date(); day.setDate(day.getDate() + dd); day.setHours(12, 0, 0, 0);
    let t; try{ t = M.prayerTimes(day); }catch(e){ return out; }
    const k = M.dkey(day), add = (id, ts, set, title, body, pr)=>{ if(ts > x0) out.push({id:'pop_'+id+'_'+k, ts:Math.round(ts), title, body, tone:false, snd:'', ch:'nf_popadhkar_q', chn:'الأذكار المنبثقة', kind:'pop_'+set, open:set === 'after' ? 'adhkar' : set, pop:set + (pr ? ':'+pr : '')}); };
    if(z.morning) add('morning', t.fajr.getTime() + (z.offM | 0) * min, 'morning', 'أذكار الصباح', 'حان وقت أذكار الصباح — حصّن يومك');
    if(z.evening) add('evening', t.asr.getTime() + (z.offE | 0) * min, 'evening', 'أذكار المساء', 'حان وقت أذكار المساء');
    if(z.after) ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].forEach(p=>add('after_'+p, t[p].getTime() + (z.offA | 0) * min, 'after', 'أذكار بعد صلاة '+PR_AR[p], 'أستغفر الله… اللهم أنت السلام', p));
    if(z.between) [['sunrise', 'dhuhr'], ['dhuhr', 'asr'], ['maghrib', 'isha']].forEach(([a, b], j)=>add('between'+j, (t[a].getTime() + t[b].getTime()) / 2, 'between', 'ذكرٌ بين الصلاتين', 'دقيقة لذكر الله'));
  }
  return out;
}
M.popupItems = popItems;
if(!IS_PAGE && typeof M.buildReminders === 'function' && !M.buildReminders.__pop){
  const prev = M.buildReminders;
  M.buildReminders = function(days){ const a = prev.apply(this, arguments) || []; let b = []; try{ b = popItems(days); }catch(e){} return b.length ? a.concat(b).sort((x, y)=>x.ts - y.ts) : a; };
  M.buildReminders.__pop = true;
}
/* while the app is open, a scheduled card is shown at its time */
if(!IS_PAGE){
  let tm = [];
  const plan = ()=>{ tm.forEach(clearTimeout); tm = []; popItems(2).filter(x=>x.ts - now() < 6 * 3600e3).forEach(x=>tm.push(setTimeout(()=>{ if(!document.hidden && !open){ const [set, pr] = x.pop.split(':'); showDhikr({set, pr}); } }, x.ts - now()))); };
  setTimeout(plan, 3000); setInterval(plan, 30 * 60e3); document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) plan(); });
  M.on && M.on('settings', ()=>setTimeout(plan, 300));
  M.popupPlan = plan;
}

/* ---------------- when to show (inside the app) ---------------- */
function due(kind){
  const c = kind === 'wird' ? wcfg() : zcfg();
  if(!c.on || !c.open || !inWin()) return false;
  const l = lastShown()[kind] || 0;
  return now() - l >= Math.max(2, +c.every || 0) * 60e3;   // never twice within two minutes
}
function blocked(){
  if(!M.store.get('onboarded', 0)) return true;
  if(document.querySelector('.lock-screen, .app-lock, #lock, .applock')) return true;    // the app lock is on screen
  if(document.querySelector('.ob-root, .onboard, .tasmee-on')) return true;
  if(document.querySelector('.sheet.in')) return true;
  return false;
}
function maybeShow(){
  if(IS_PAGE || open || (navigator.webdriver && !window.__popTest)) return;   // not during automated checks of other screens
  if(blocked()){ setTimeout(maybeShow, 4000); return; }
  /* both due (the khatma card is often set to «every time»): take turns — the one shown longer ago goes first */
  const dw = due('wird'), dz = due('dhikr'), l = lastShown();
  if(dw && dz){ if((l.dhikr || 0) <= (l.wird || 0)) showDhikr({auto:true}); else showWird({auto:true}); }
  else if(dw) showWird({auto:true}); else if(dz) showDhikr({auto:true});
}
if(!IS_PAGE){
  /* widget readings come back into the app (log, khatma pages, position) when it opens or comes back to the front */
  setTimeout(()=>{ wirdPull().then(ch=>{ if(ch && M.refreshScreen) try{ M.refreshScreen(); }catch(e){} }).catch(()=>{}); }, 1200);
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(()=>wirdPull().catch(()=>{}), 300); });
  setTimeout(maybeShow, 2200);
  try{ M.on && M.on('settings', ()=>{ try{ wirdPush(); }catch(e){} }); }catch(e){}
  let hidAt = 0;
  document.addEventListener('visibilitychange', ()=>{ if(document.hidden){ hidAt = now(); return; } if(hidAt && now() - hidAt > 60e3) setTimeout(maybeShow, 600); });
  setTimeout(syncNative, 3000);
  document.addEventListener('visibilitychange', ()=>{ if(!document.hidden) setTimeout(syncNative, 500); });   // back from the permission page
  /* Android: the unlock card needs "display over other apps" — ask once, kindly */
  setTimeout(()=>{
    try{
      if(!NATIVE() || !A().canOverlay || A().canOverlay()) return;
      const w = wcfg(); if(!(w.on && w.unlock) || M.store.get('pop:asked', 0) || !M.store.get('onboarded', 0) || !M.sheet) return;
      M.store.set('pop:asked', 1);
      const sh = M.sheet({title:'ورد الختمة عند فتح الهاتف', content:h('div.col-flex',
        h('div.small', {style:'line-height:1.9'}, 'ليظهر لك وردك من القرآن كل مرة تفتح فيها قفل الهاتف، يحتاج أندرويد إذن «الظهور فوق التطبيقات». في الصفحة التالية فعّل الخيار لتطبيق «المسلم» ثم ارجع.'),
        h('button.btn.block', {onclick:()=>{ sh.close(); try{ A().requestOverlay(); }catch(e){} }}, 'السماح'),
        h('button.btn.tonal.block', {onclick:()=>{ sh.close(); }}, 'لاحقًا'),
        h('div.tiny.muted', 'يمكنك تغيير ذلك من شاشة «الختمة» في أي وقت.'))});
    }catch(e){}
  }, 6000);
}

/* ---------------- settings screen ---------------- */
/* the card's size and place (one setting for both cards) */
const fmtT = t=>{ const [a, b] = String(t).split(':'); const d = new Date(); d.setHours(+a || 0, +b || 0, 0, 0); try{ return M.n(M.fmt(d)); }catch(e){ return t; } };
function quietBlock(){
  const box = h('div.col-flex.pops-quiet');
  const paint = ()=>{
    const u = ucfg(), W = u.win || {};
    const t = (k, v)=>h('input.field', {type:'time', value:v, onchange:e=>{ uset({win:Object.assign({from:'08:00', to:'22:00'}, ucfg().win, {[k]:e.target.value || v})}); }});
    box.replaceChildren(...[
      h('div.item.static.pops-qrow', h('span.pops-qi.c1', h('i.pop-tobub-i')), h('div.grow', h('div.t', 'تظهر كدائرة صغيرة'), h('div.s', 'تظهر دائرة هادئة على جانب الشاشة، وتضغطها لتفتح النافذة. يمكنك دائمًا تصغير النافذة إلى دائرة بزر ◯ في أعلاها.')),
        M.switchEl(!!u.bubble, v=>{ uset({bubble:v}); paint(); })),
      h('div.item.static.pops-qrow', h('span.pops-qi.c2', M.ic('clock')), h('div.grow', h('div.t', 'في ساعات محددة فقط'), h('div.s', W.on ? 'تظهر من ' + fmtT(W.from || '08:00') + ' إلى ' + fmtT(W.to || '22:00') : 'تظهر في أي وقت')),
        M.switchEl(!!W.on, v=>{ uset({win:Object.assign({from:'08:00', to:'22:00'}, ucfg().win, {on:v})}); paint(); })),
      W.on ? h('div.pops-win', h('label', h('small', 'من'), t('from', W.from || '08:00')), h('label', h('small', 'إلى'), t('to', W.to || '22:00'))) : null,
      W.on ? h('div.tiny.muted', {style:'line-height:1.8'}, 'أذكار الصباح والمساء وبعد الصلاة المجدولة تظهر في مواعيدها حتى خارج هذه الساعات.') : null].filter(Boolean));
  };
  paint();
  return box;
}
M.popupCfg = {w:wcfg, z:zcfg, wset, zset, u:ucfg, uset};
function sizeBlock(){
  const opts = h('div.pops-sizes', {role:'radiogroup', 'aria-label':'حجم النافذة'});
  const paint = ()=>opts.replaceChildren(...[['sm', 'صغيرة', 'الآية وزر «قرأتها»'], ['md', 'متوسطة', 'مع الأدوات'], ['lg', 'كبيرة', 'كل شيء بخط أكبر']].map(([k, t, d])=>
    h('button.pops-size'+(SZ() === k ? '.on' : ''), {role:'radio', 'aria-checked':String(SZ() === k), onclick:()=>{ setSize(k); paint(); }},
      h('span.pops-mock.mk-'+k, h('i.mk-t'), h('i.mk-f'), k !== 'sm' ? h('i.mk-b') : null, h('i.mk-ok')), h('b', t), h('small', d))));
  paint();
  return h('div.col-flex.pops-szb',
    opts,
    h('div.nf-lbl', 'ألوان النافذة'),
    M.seg([['app', 'ألوان التطبيق'], ['sand', 'بيج وأخضر']], ucfg().pal === 'sand' ? 'sand' : 'app', v=>{ uset({pal:v}); if(open && open.el) open.el.classList.toggle('zen-sand', v === 'sand'); }),
    h('div.pops-move', M.ic('chevUp'), h('div.grow.small.muted', document.documentElement.hasAttribute('data-win') ? 'اسحب النافذة من أعلاها إلى أي مكان، وستظهر بعد ذلك في نفس المكان.' : 'لرفع النافذة أو إنزالها اسحب الشريط الصغير الذي أعلاها، وستظهر بعد ذلك في نفس المكان.'),
      h('button.btn.tonal.sm', {onclick:()=>{ uset({dy:0, bx:null}); M.store.set('winPos', {x:0, y:0}); syncNative({posReset:true}); M.toast && M.toast('رجعت النافذة لمكانها الأصلي'); }}, 'المكان الأصلي')));
}
M.openPopups = function(part){
  if(!M.openView) return;
  const only = part === 'wird' || part === 'dhikr' ? part : '';
  M.openView({id:'popups', title:only === 'wird' ? 'ورد الختمة المنبثق' : only === 'dhikr' ? 'الأذكار المنبثقة' : 'النوافذ المنبثقة', build:b=>{
    const root = h('div.col-flex.pops'); b.append(root);
    async function draw(){
      try{ await M.loadQuran(); }catch(e){}
      const w = wcfg(), z = zcfg(), nat = NATIVE();
      let canOv = true; try{ canOv = nat && A().canOverlay ? !!A().canOverlay() : true; }catch(e){}
      root.replaceChildren();
      root.append(h('div.small.muted', {style:'line-height:1.9;margin:0 4px'}, only === 'dhikr'
        ? (nat ? 'تظهر الأذكار فوق الشاشة في مواعيدها، أو أول ما تفتح الهاتف بعد موعدها، فتمرّ بها ذكرًا ذكرًا بعدّاد.' : 'تظهر الأذكار في مواعيدها والتطبيق مفتوح، وتصلك إشعارًا إن كان مغلقًا.')
        : nat ? 'تظهر النافذة كل مرة تفتح فيها قفل الهاتف، فتقرأ الآيات التالية من ختمتك وتؤكد قراءتها لتنتقل إلى ما بعدها.'
        : 'تظهر النافذة عند فتح التطبيق، فتقرأ الآيات التالية من ختمتك وتؤكد قراءتها لتنتقل إلى ما بعدها.'));
      if(nat && !canOv && ((w.on && w.unlock) || (z.on && z.unlock))) root.append(h('div.card.pad.pops-warn',
        h('div.row-flex', M.ic('info'), h('div.grow', h('b', 'اسمح بالظهور فوق التطبيقات'), h('div.small.muted', 'بدون هذا الإذن لا يستطيع أندرويد إظهار النافذة عند فتح القفل، فيصلك إشعار بدلًا منها.'))),
        h('button.btn.block', {onclick:()=>{ try{ A().requestOverlay(); }catch(e){} setTimeout(draw, 1500); }}, 'منح الإذن')));
      const row = (t, s, el)=>h('div.item.static', h('div.grow', h('div.t', t), s ? h('div.s', s) : null), el);
      /* Android: is the unlock card actually ready? (service running, permission, battery) + a live test over the screen */
      if(nat && A().popupStatus && ((w.on && w.unlock) || (z.on && z.unlock) || z.morning || z.evening || z.after || z.between)){
        let stx = {}; try{ stx = JSON.parse(A().popupStatus() || '{}'); }catch(e){}
        const ok = (b, y, no)=>h('div.pops-chk'+(b ? '.ok' : '.no'), M.ic(b ? 'check' : 'info'), h('span', b ? y : no));
        const EV = {'service started':'الخدمة بدأت', 'unlock: nothing due':'آخر فتح: لم يحن موعد النافذة بعد', 'unlock: no overlay permission':'آخر فتح: لا يوجد إذن الظهور'};
        const ev = stx.event ? (EV[stx.event] || (/^overlay (wird|dhikr)/.test(stx.event) ? 'آخر فتح: ظهرت النافذة ✓' : /failed/.test(stx.event) ? 'تعذّر الإظهار: '+stx.event : stx.event)) : '';
        root.append(h('div.card.pad.col-flex.pops-status',
          h('b', 'حالة النافذة على هذا الهاتف'),
          ok(canOv, 'إذن الظهور فوق التطبيقات ممنوح', 'إذن الظهور فوق التطبيقات غير ممنوح'),
          ok(!!stx.running, 'خدمة فتح القفل تعمل (تجد إشعار «نافذة الورد تعمل»)', 'خدمة فتح القفل لا تعمل'),
          ok(stx.battery !== false, 'التطبيق مستثنى من توفير البطارية', 'توفير البطارية قد يوقف الخدمة'),
          ev ? h('div.tiny.muted', ev+(stx.eventAt ? ' — '+M.fmt(new Date(stx.eventAt)) : '')) : null,
          h('div.row-flex.pops-btns',
            h('button.btn.grow', {onclick:()=>{ try{ A().popupTest(only === 'dhikr' ? 'dhikr' : 'wird'); }catch(e){} }}, M.ic('eye'), 'جرّب فوق الشاشة الآن'),
            !canOv ? h('button.btn.tonal.grow', {onclick:()=>{ try{ A().requestOverlay(); }catch(e){} }}, 'منح الإذن') : stx.battery === false ? h('button.btn.tonal.grow', {onclick:()=>{ try{ A().openBatterySettings('battery'); }catch(e){} }}, 'البطارية') : h('button.btn.tonal', {onclick:()=>draw()}, M.ic('refresh')))));
      }
      const sw = (v, fn)=>M.switchEl(v, x=>{ fn(x); draw(); });
      const EV = [['0', 'كل مرة'], ['30', 'كل ٣٠ د'], ['60', 'كل ساعة'], ['180', 'كل ٣ س']];
      /* verse khatma */
      const pos = M.Q.ready ? posLabel(w.s, w.a) : '';
      const sec = (ic, t, ...kids)=>h('section.card.pad.col-flex.pops-sec', h('div.pops-sh', M.ic(ic), h('b', t)), ...kids);
      const wc = h('div.col-flex.pops-wird');
      /* 1 — on/off, with a live look at the card */
      wc.append(h('section.card.pad.col-flex.pops-hero',
        h('div.row-flex', h('span.pops-ic', M.ic('s:khatma')), h('div.grow', h('b.title-font', 'ورد الختمة المنبثق'), h('div.small.muted', w.on ? (nat ? 'يظهر فوق الشاشة عند فتح الهاتف' : 'يظهر عند فتح التطبيق') : 'متوقف — فعّله ليظهر لك وردك')),
          M.switchEl(w.on, v=>{ wset({on:v}); if(v && nat && !canOv) try{ A().requestOverlay(); }catch(e){} draw(); })),
        w.on && pos ? h('button.pw-folio.pops-peek', {onclick:()=>showWird()}, h('i.pw-c.c1'), h('i.pw-c.c2'), h('i.pw-c.c3'), h('i.pw-c.c4'),
          h('div.kv-v.qfont', M.ayahText(w.s, w.a)), h('div.pw-where', pos)) : null,
        w.on ? h('div.row-flex.pops-btns', h('button.btn.grow', {onclick:()=>showWird()}, M.ic('eye'), 'اعرضها الآن'), h('button.btn.tonal', {onclick:()=>pickPos(draw)}, 'تغيير الموضع')) : null));
      if(w.on){
        /* 2 — when */
        wc.append(sec('clock', 'متى تظهر',
          h('div.list', nat ? row('عند فتح قفل الهاتف', canOv ? 'تعمل' : 'تحتاج إذن الظهور فوق التطبيقات', sw(w.unlock, v=>wset({unlock:v}))) : null,
            row('عند فتح التطبيق', null, sw(w.open, v=>wset({open:v})))),
          M.seg(EV, String(w.every), v=>{ wset({every:+v}); })));
        /* 3 — the reading */
        const recs = (M.RECITERS || []).map(r=>[r[0], r[1]]);
        wc.append(sec('quran', 'الورد',
          h('div.nf-lbl', 'عدد الآيات في كل مرة'), M.seg([['1', n(1)], ['2', n(2)], ['3', n(3)], ['5', n(5)], ['10', n(10)]], String(w.n), v=>{ wset({n:+v}); }),
          recs.length ? h('div.nf-lbl', 'القارئ عند الاستماع') : null,
          recs.length ? h('select.field', {onchange:e=>wset({rec:e.target.value})}, h('option', {value:''}, 'قارئ التطبيق الافتراضي'), ...recs.map(([v, l])=>h('option', {value:v, selected:v === w.rec}, l))) : null));
        /* 4 — the look */
        wc.append(sec('image', 'شكل النافذة', sizeBlock()));
        wc.append(sec('clock', 'هدوء النافذة', quietBlock()));
        wc.append(h('button.btn.tonal.block', {onclick:()=>{ if(M.openKhatma){ M.openKhatma(); } else M.openWirdStats(); }}, M.ic('s:stats'), 'إحصائياتك في صفحة الختمة'));
      }
      if(only !== 'dhikr') root.append(wc);
      /* dhikr: a short dhikr on unlock / open, and whole sets at their times */
      const zc = h('section.card.pad.col-flex.pops-c',
        h('div.row-flex', h('span.pops-ic', M.ic('s:beads')), h('div.grow', h('b.title-font', 'الأذكار المنبثقة'), h('div.small.muted', 'أذكار الصباح والمساء وبعد الصلاة في مواعيدها، وذكر قصير بين الصلوات'))));
      const timed = (k, t, s2, offK, offs, offLbl)=>{
        const on = !!z[k];
        const r = h('div.pops-timed'+(on ? '.on' : ''), row(t, s2, sw(on, v=>{ zset({[k]:v}); if(v && nat && !canOv) try{ A().requestOverlay(); }catch(e){} })));
        if(on && offK) r.append(h('div.pops-off', h('span.small.muted', offLbl), M.seg(offs.map(m=>[String(m), n(m)+' د']), String(z[offK]), v=>zset({[offK]:+v}))));
        return r;
      };
      zc.append(h('div.list.pops-sets',
        timed('morning', 'أذكار الصباح', 'تظهر بعد صلاة الفجر وتمرّ بها ذكرًا ذكرًا', 'offM', [10, 20, 40, 60, 90], 'بعد الفجر بـ'),
        timed('evening', 'أذكار المساء', 'تظهر بعد صلاة العصر', 'offE', [10, 30, 60, 90], 'بعد العصر بـ'),
        timed('after', 'أذكار بعد الصلاة', 'بعد كل فريضة من الصلوات الخمس', 'offA', [5, 10, 15, 25], 'بعد الأذان بـ'),
        timed('between', 'ذكر بين الصلوات', 'في منتصف الوقت بين الصلاتين، ثلاث مرات في اليوم')));
      if(nat) zc.append(h('div.tiny.muted', {style:'line-height:1.8'}, 'إذا كانت الشاشة مقفولة في موعدها تظهر النافذة أول ما تفتح الهاتف خلال ساعة ونصف.'));
      zc.append(h('div.list', row('ذكر قصير عند الفتح', nat ? 'عند فتح قفل الهاتف أو التطبيق' : 'عند فتح التطبيق', M.switchEl(z.on, v=>{ zset({on:v}); if(v && nat && !canOv) try{ A().requestOverlay(); }catch(e){} draw(); }))));
      if(z.on){
        zc.append(h('div.list',
          nat ? row('عند فتح قفل الهاتف', null, sw(z.unlock, v=>zset({unlock:v}))) : null,
          row('عند فتح التطبيق', null, sw(z.open, v=>zset({open:v})))),
          h('div.nf-lbl', 'متى تظهر'), M.seg([['30', 'كل ٣٠ د'], ['60', 'كل ساعة'], ['120', 'كل ساعتين'], ['240', 'كل ٤ س']], String(z.every), v=>zset({every:+v})));
        if(w.on) zc.append(h('div.tiny.muted', 'إذا حان الاثنان معًا يظهر ورد الختمة أولًا، والذكر في المرة التالية.'));
      }
      zc.append(sizeBlock());
      zc.append(quietBlock());
      zc.append(h('div.row-flex.pops-btns', h('button.btn.tonal.grow', {onclick:()=>showDhikr({set:'morning'})}, 'جرّب الصباح'), h('button.btn.tonal.grow', {onclick:()=>showDhikr()}, 'جرّب ذكرًا قصيرًا')));
      if(only !== 'wird') root.append(zc);
      if(nat) root.append(h('div.tiny.muted', {style:'line-height:1.8;margin:0 4px'}, 'يعمل ذلك بخدمة صغيرة يظهر لها إشعار ثابت هادئ (يطلبه أندرويد لأي تطبيق يعمل في الخلفية). يمكنك إخفاء هذا الإشعار من إعدادات إشعارات التطبيق ← «نافذة الورد».'));
      else root.append(h('div.tiny.muted', {style:'line-height:1.8;margin:0 4px'}, 'على آيفون والمتصفح لا يُسمح لأي تطبيق بالظهور عند فتح قفل الهاتف، لذلك تظهر النافذة عند فتح التطبيق.'));
    }
    draw();
    const vis = ()=>{ if(!root.isConnected){ document.removeEventListener('visibilitychange', vis); return; } if(!document.hidden) setTimeout(draw, 400); };
    document.addEventListener('visibilitychange', vis);   // back from the permission / battery pages
  }});
};
function pickPos(after){
  const w = wcfg();
  const sel = h('select.field', ...M.Q.surahs.map((x, i)=>h('option', {value:i + 1, selected:i + 1 === w.s}, n(i + 1)+'. '+x.ar)));
  const ay = h('input.field', {type:'number', min:1, value:w.a, inputMode:'numeric'});
  const sh = M.sheet({title:'موضعك في الختمة', content:h('div.col-flex', h('div.small.muted', 'السورة'), sel, h('div.small.muted', 'الآية'), ay,
    h('button.btn.block', {onclick:()=>{ const s = +sel.value, a = Math.max(1, Math.min(M.Q.surahs[s - 1].n, +ay.value || 1)); wset({s, a}); sh.close(); after && after(); }}, 'حفظ'),
    h('button.btn.tonal.block', {onclick:()=>{ const l = M.QD.last || {}; if(l.sura){ wset({s:l.sura, a:l.ayah || 1}); sh.close(); after && after(); } else M.toast('لم تقرأ في المصحف بعد'); }}, 'من حيث توقفت في المصحف'),
    h('button.btn.tonal.block', {onclick:()=>{ wset({s:1, a:1}); sh.close(); after && after(); }}, 'من أول المصحف'))});
}
M.openWirdStats = function(){
  if(!M.openView) return;
  M.openView({id:'wirdstats', title:'إحصائيات الورد', build:b=>{ M.loadQuran().then(()=>{ const w = wcfg();
    b.append(h('div.card.pad.col-flex', h('div.small.muted', 'موضعك الآن'), h('b', posLabel(w.s, w.a)), h('div.pop-bar', h('i', {style:'width:'+(M.aid(w.s, w.a) / TOTAL * 100).toFixed(2)+'%'}))),
      h('div.card.pad', statsPanel(stats())), h('button.btn.block', {onclick:()=>showWird()}, M.ic('quran'), 'اقرأ وردك الآن')); }); }});
};
/* in the khatma screen: the verse khatma card (position, today, read now, settings, statistics) */
/* the khatma screen's own statistics: pages read in the mushaf (and finished from the verse cards) + the verse log */
function pageStats(){
  const pr = M.QD.pagesRead || {}, d = new Date(), today = M.dkey(d);
  const ws = new Date(d); ws.setDate(d.getDate() - ((d.getDay() + 1) % 7)); const wk = M.dkey(ws), mk = today.slice(0, 7);
  let t = 0, w = 0, m = 0; const all = new Set();
  Object.keys(pr).forEach(k=>{ const n2 = (pr[k] || []).length; (pr[k] || []).forEach(p=>all.add(p)); if(k === today) t += n2; if(k >= wk) w += n2; if(k.slice(0, 7) === mk) m += n2; });
  return {today:t, week:w, month:m, all:all.size};
}
function khatmaStats(){
  const st = stats(), ps = pageStats(), pr = M.QD.pagesRead || {}, d = new Date();
  const DN = ['أحد', 'اثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'];
  const tile = (v, l, cls)=>h('div.ks-t'+(cls || ''), h('b.num', n(v)), h('span', l));
  const bars = vals=>{ const mx = Math.max(1, ...vals.map(x=>x[1])); return h('div.ks-week', ...vals.map(([dt, v], i)=>h('div.ks-d'+(i === vals.length - 1 ? '.today' : ''), h('b.num', v ? n(v) : ''), h('i', {style:'height:'+Math.max(4, Math.round(v / mx * 56))+'px'}), h('span', DN[dt.getDay()])))); };
  const days = []; for(let k = 6; k >= 0; k--){ const x = new Date(d); x.setDate(d.getDate() - k); days.push(x); }
  const body = h('div.ks-body');
  let tab = M.store.get('ks:tab', 'pages') === 'verses' ? 'verses' : 'pages';
  function draw(){
    body.replaceChildren();
    if(tab === 'pages'){
      body.append(h('div.ks-tiles', tile(ps.today, 'صفحة اليوم', '.hot'), tile(ps.week, 'هذا الأسبوع'), tile(ps.month, 'هذا الشهر'), tile(ps.all, 'من ٦٠٤ صفحة')),
        bars(days.map(x=>[x, (pr[M.dkey(x)] || []).length])),
        h('div.ks-note', 'تُحسب الصفحة إذا قرأتها في المصحف أو أكملت آخر آية فيها من ورد الآيات.'));
    } else {
      body.append(h('div.ks-tiles', tile(st.today, 'آية اليوم', '.hot'), tile(st.week, 'هذا الأسبوع'), tile(st.month, 'هذا الشهر'), tile(st.all, 'منذ البداية')),
        bars(st.days7),
        h('div.ks-list',
          h('div', h('span', 'الحروف التي قرأتها'), h('b.num', n(st.letters))),
          h('div', h('span', 'الحسنات بإذن الله (الحرف بعشر)'), h('b.num', n(st.letters * 10))),
          h('div', h('span', 'أيام متتالية'), h('b.num', n(st.streak))),
          h('div', h('span', 'ختمات الآيات المكتملة'), h('b.num', n(wcfg().khatmas | 0)))),
        h('div.ks-note', '«مَن قرأ حرفًا من كتاب الله فله به حسنة، والحسنة بعشر أمثالها» — رواه الترمذي. العدد تقريبي.'));
    }
  }
  const seg = M.seg([['pages', 'الصفحات'], ['verses', 'الآيات']], tab, v=>{ tab = v; M.store.set('ks:tab', v); draw(); });
  draw();
  return h('section.card.pad.col-flex.ks',
    h('div.ks-h', h('b.title-font', 'إحصائياتك'), h('span.small.muted', st.streak > 1 ? n(st.streak)+' أيام متتالية' : '')), seg, body);
}
/* the verse khatma, in the khatma screen: where you are, the next verse on a small folio, and the way in */
M.khatmaExtra = function(redraw){
  const w = wcfg(); let pos = '', verse = '', sura = '';
  try{ if(M.Q.ready){ pos = 'الآية '+n(w.a)+' من '+n(M.Q.surahs[w.s - 1].n)+' • الجزء '+n(M.juzOfPage(M.pageOf(w.s, w.a))); verse = M.ayahText(w.s, w.a); sura = 'سورة '+M.sname(w.s); } }catch(e){}
  const st = stats(), pct = M.Q.ready ? M.aid(w.s, w.a) / TOTAL : 0;
  return h('section.card.pad.col-flex.kv',
    h('div.kv-h', h('div.grow', h('div.kv-k', 'ورد الآيات'+(w.khatmas ? ' • الختمة '+n((w.khatmas | 0) + 1) : '')), h('b.title-font.kv-s', sura || 'ورد الآيات')),
      h('div.kv-today', h('b.num', n(st.today)), h('small', 'آية اليوم'))),
    verse ? h('button.pw-folio.kv-folio', {onclick:()=>showWird()}, h('i.pw-c.c1'), h('i.pw-c.c2'), h('i.pw-c.c3'), h('i.pw-c.c4'), h('div.kv-v.qfont', verse), h('div.pw-where', pos)) : null,
    h('div.kv-bar', h('i', {style:'width:'+(pct * 100).toFixed(2)+'%'}), h('span.num', n(Math.floor(pct * 100))+'٪ من ختمة الآيات')),
    h('div.row-flex.kv-acts',
      h('button.btn.grow', {onclick:()=>showWird()}, M.ic('quran'), 'اقرأ وردك الآن'),
      h('button.icon-btn.tonal', {'aria-label':'تغيير الموضع', title:'تغيير الموضع', onclick:()=>pickPos(redraw)}, M.ic('pin')),
      h('button.icon-btn.tonal', {'aria-label':'إعدادات النافذة', onclick:()=>M.openPopups('wird')}, M.ic('settings'))),
    h('div.kv-pop', M.ic('s:khatma'), h('div.grow', h('b', 'النافذة المنبثقة'), h('small', w.on ? (NATIVE() ? 'تظهر عند فتح قفل الهاتف' : 'تظهر عند فتح التطبيق') : 'متوقفة')),
      M.switchEl(!!w.on, v=>{ wset({on:v}); if(v && NATIVE() && A().canOverlay && !A().canOverlay()) try{ A().requestOverlay(); }catch(e){} redraw && redraw(); })));
};
M.khatmaStats = khatmaStats;
/* in the adhkar screen: the adhkar pop-ups */
if(!IS_PAGE && M.screens && M.screens.adhkar && !M.screens.adhkar.__pop){
  const ob = M.screens.adhkar.build; let adxOpen = false;
  M.screens.adhkar.build = function(el){
    const r = ob.apply(this, arguments);
    try{
      /* one card, closed until it is pressed; then what pops up is switched here, inside the same card */
      const row = (t, s, v, set)=>h('div.item.static', h('div.grow', h('div.t', t), h('div.s', s)), M.switchEl(!!v, set));
      const body = h('div.adx-body'), sub = h('div.small.muted'), chev = h('span.adx-chev');
      const fill = ()=>{ const z = zcfg(), w = wcfg(); body.replaceChildren(h('div.list',
          row('أذكار الصباح', 'بعد الفجر', z.morning, v=>zset({morning:v})), row('أذكار المساء', 'بعد العصر', z.evening, v=>zset({evening:v})),
          row('أذكار بعد الصلاة', 'بعد كل صلاة', z.after, v=>zset({after:v})), row('ذكر بين الصلوات', 'في منتصف ما بينها', z.between, v=>zset({between:v})),
          row('ذكر قصير', NATIVE() ? 'عند فتح قفل الهاتف' : 'عند فتح التطبيق', z.on, v=>zset({on:v})), row('ورد الختمة المنبثق', 'آيات وردك من موضعك', w.on, v=>wset({on:v}))),
        h('div.row-flex.gap-s.adx-btns', h('button.btn.tonal.sm', {onclick:()=>M.openPopups('dhikr')}, M.ic('settings'), 'المواعيد والشكل'), h('button.btn.tonal.sm', {onclick:()=>showWird()}, M.ic('quran'), 'وردي الآن'))); };
      const paint = ()=>{ const z = zcfg(), on = [z.morning && 'الصباح', z.evening && 'المساء', z.after && 'بعد الصلاة', z.between && 'بين الصلوات'].filter(Boolean);
        body.hidden = !adxOpen; if(adxOpen && !body.firstChild) fill(); head.setAttribute('aria-expanded', String(adxOpen)); chev.replaceChildren(M.ic(adxOpen ? 'chevUp' : 'chevDown'));
        sub.textContent = on.length ? 'تظهر في وقتها: '+on.join('، ') : z.on ? 'ذكر قصير عند الفتح' : 'اضغط لاختيار ما يذكّرك'; };
      const head = h('button.adx-fold', {onclick:()=>{ adxOpen = !adxOpen; paint(); }}, h('span.adx-ic', M.ic('bell')), h('div.grow', h('div.bold', 'الأذكار المنبثقة والتذكير التلقائي'), sub), chev);
      paint(); el.append(h('div.card.pad.pops-adh.adx-wrap', head, body));
    }catch(e){}
    return r;
  };
  M.screens.adhkar.__pop = true;
}

/* ---------------- the Android pop-up page ---------------- */
if(IS_PAGE){
  try{ M.applyTheme && M.applyTheme(); }catch(e){}
  /* over other apps the card floats in a window just its own size (Android sizes the window from what we report) */
  let floating = false; try{ floating = !!(A() && A().popupFloating && A().popupFloating()); }catch(e){}
  if(floating){
    const de = document.documentElement; de.classList.add('pop-float'); de.style.setProperty('--sh', (screen.height || 800)+'px');
    let last = 0;
    M.popupResize = ()=>{ last = 0; report(); };
    const report = ()=>{ const c = document.querySelector('.pop-card'); if(!c || (open && open.bub)) return; const hh = Math.ceil(c.getBoundingClientRect().height + 16); if(Math.abs(hh - last) > 2){ last = hh; try{ A().popupSize(hh); }catch(e){} } };
    try{ new MutationObserver(()=>requestAnimationFrame(report)).observe(document.body, {childList:true, subtree:true, characterData:true}); }catch(e){}
    try{ new ResizeObserver(()=>report()).observe(document.body); }catch(e){}
    setInterval(report, 600);
  }
  const kind = (new URLSearchParams(location.search).get('kind') || 'wird');
  const q = new URLSearchParams(location.search), set = (q.get('set') || '').split(':');
  const start = async()=>{ try{ await wirdPull(); }catch(e){} const ok = kind === 'dhikr' ? await showDhikr({set:set[0], pr:set[1], auto:true}) : await showWird({auto:true}); if(!ok){ try{ A().closePopup(); }catch(e){} } };
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
}
})();
