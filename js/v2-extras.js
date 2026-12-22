/* ===== v2 extras: sleep timer, senior (high-contrast) mode, app lock, flip-to-silence, volume-key tasbih ===== */
(function(){
'use strict';
const M = window.M, h = M.h, A = window.Android;
const native = f=>{ try{ return A && typeof A[f] === 'function'; }catch(e){ return false; } };
const call = (f, ...a)=>{ try{ if(native(f)) return A[f](...a); }catch(e){} };

/* ---------- sleep timer ---------- */
let st = null;   // {end, tick, mode, s0}
function stopSleep(){ if(st){ clearInterval(st.tick); try{ M.player.a.volume = 1; }catch(e){} st = null; M.emit('sleep', null); } }
function fireSleep(){
  try{ M.player.stop(); }catch(e){}
  try{ M.stopSound && M.stopSound(); }catch(e){}
  try{ document.querySelectorAll('audio,video').forEach(a=>{ try{ a.pause(); }catch(e){} }); }catch(e){}
  stopSleep(); M.toast('تم إيقاف التشغيل — تصبح على خير');
}
function startSleep(min, mode){
  stopSleep();
  st = {end: Date.now() + (min || 0) * 60000, mode: mode || 'time', s0: M.player.s};
  st.tick = setInterval(()=>{
    if(!st) return;
    if(st.mode === 'surah'){ if(!M.player.playing || (M.player.s && st.s0 && M.player.s !== st.s0)) fireSleep(); return; }
    const left = st.end - Date.now();
    if(left <= 0){ fireSleep(); return; }
    if(left < 20000) try{ M.player.a.volume = Math.max(0.05, left / 20000); }catch(e){}   // gentle fade over the last 20 s
  }, 1000);
  M.emit('sleep', st);
}
M.sleepTimer = {start:startSleep, stop:stopSleep, fire:fireSleep, get mode(){ return st ? st.mode : ''; }, get active(){ return !!st; }, get end(){ return st ? st.end : 0; }};
M.openSleepTimer = function(){
  const body = h('div.sheet-body.slp');
  let sh, clockT = null;
  const now = new Date(), nowMin = ()=>{ const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
  let minutes = Math.max(1, Math.min(600, M.store.get('sleepMin', 20) | 0)) || 20;
  let at = M.store.get('sleepAt', -1); if(!(at >= 0 && at < 1440)) at = Math.floor((now.getHours() * 60 + now.getMinutes() + 34) / 5) * 5 % 1440;
  const two = x=>M.n(String(x).padStart(2, '0'));
  const clock = m=>M.n(((Math.floor(m / 60) + 11) % 12) + 1) + ':' + two(m % 60) + (m < 720 ? ' ص' : ' م');
  const until = ()=>((at - nowMin() + 1440 - 1) % 1440) + 1;
  const length = m=>m < 60 ? M.cnt(m, 'دقيقة', true) : M.cnt(Math.floor(m / 60), 'ساعة', true) + (m % 60 ? ' و' + M.cnt(m % 60, 'دقيقة', true) : '');
  const typed = v=>parseInt(String(v == null ? '' : v).replace(/[٠-٩]/g, d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)), 10);
  const done = ()=>{ if(sh && sh.close) sh.close(); };
  const begin = (m, said)=>{ startSleep(m); M.toast(said); done(); };
  const status = h('div.slp-now');
  const tickStatus = ()=>{
    status.hidden = !st; if(!st) return;
    if(!status.firstChild) status.append(h('span.slp-ic', M.ic('moon')), h('div.grow', h('b.num'), h('small')), h('button.btn.sm', {onclick:()=>{ stopSleep(); tickStatus(); M.toast('أُلغي مؤقت النوم'); }}, M.ic('close'), 'إلغاء'));
    const t = status.querySelector('b'), u = status.querySelector('small');
    if(st.mode === 'surah'){ t.textContent = 'سيتوقف التشغيل عند نهاية السورة'; t.classList.add('word'); u.textContent = ''; return; }
    const left = Math.max(0, Math.floor((st.end - Date.now()) / 1000)), hh = Math.floor(left / 3600), e = new Date(st.end);
    t.classList.remove('word'); t.textContent = (hh ? M.n(hh) + ':' : '') + two(Math.floor(left % 3600 / 60)) + ':' + two(left % 60);
    u.textContent = 'يتوقف الساعة ' + clock(e.getHours() * 60 + e.getMinutes());
  };
  const custom = h('div.slp-panel'), timeBox = h('div.slp-panel');
  const drawCustom = ()=>custom.replaceChildren(h('b', 'مدة من اختيارك'),
    h('div.slp-step', ...[-15, -1].map(d=>h('button.chip', {onclick:()=>{ minutes = Math.max(1, Math.min(600, minutes + d)); drawCustom(); }}, M.n(d))),
      h('button.slp-val', {'aria-label':'كتابة المدة', onclick:async()=>{ const n = typed(await M.prompt('المدة بالدقائق', String(minutes), 'دقيقة')); if(n > 0){ minutes = Math.min(600, n); drawCustom(); } }}, length(minutes)),
      ...[1, 15].map(d=>h('button.chip', {onclick:()=>{ minutes = Math.max(1, Math.min(600, minutes + d)); drawCustom(); }}, '+' + M.n(d)))),
    h('button.btn.block', {onclick:()=>{ M.store.set('sleepMin', minutes); begin(minutes, 'سيتوقف التشغيل بعد ' + length(minutes)); }}, M.ic('play'), 'ابدأ'));
  const part = (label, shown, step, type)=>h('div.slp-part',
    h('button.icon-btn', {'aria-label':'زيادة ' + label, onclick:()=>{ at = (at + step) % 1440; drawTime(); }}, M.ic('chevUp')),
    h('button.slp-big.num', {'aria-label':'كتابة ' + label, onclick:type}, shown), h('small', label),
    h('button.icon-btn', {'aria-label':'إنقاص ' + label, onclick:()=>{ at = (at - step + 1440) % 1440; drawTime(); }}, M.ic('chevDown')));
  const drawTime = ()=>timeBox.replaceChildren(h('b', 'أوقِف في ميعاد محدد'),
    h('div.slp-time',
      h('div.slp-hm', {dir:'ltr'},
        part('ساعة', M.n(((Math.floor(at / 60) + 11) % 12) + 1), 60, async()=>{ const n = typed(await M.prompt('الساعة (١–١٢)', '', 'ساعة')); if(n >= 1 && n <= 12){ at = (n % 12 + (at >= 720 ? 12 : 0)) * 60 + at % 60; drawTime(); } }),
        part('دقيقة', two(at % 60), 5, async()=>{ const n = typed(await M.prompt('الدقيقة (٠–٥٩)', '', 'دقيقة')); if(n >= 0 && n <= 59){ at = Math.floor(at / 60) * 60 + n; drawTime(); } })),
      h('div.slp-ap', h('button.chip' + (at < 720 ? '.on' : ''), {onclick:()=>{ at %= 720; drawTime(); }}, 'صباحًا'), h('button.chip' + (at >= 720 ? '.on' : ''), {onclick:()=>{ at = at % 720 + 720; drawTime(); }}, 'مساءً'))),
    h('button.btn.block', {onclick:()=>{ M.store.set('sleepAt', at); begin(until(), 'سيتوقف التشغيل الساعة ' + clock(at)); }}, M.ic('moon'), 'أوقِف الساعة ' + clock(at)),
    h('div.tiny.muted.center', 'بعد ' + length(until()) + ' من الآن'));
  body.append(status, h('div.small.muted', {style:'line-height:1.9'}, 'يوقف التلاوة بعد المدة التي تختارها مع خفض تدريجي للصوت في آخر ٢٠ ثانية.'),
    h('div.slp-grid', ...[[10, 'دقائق'], [15, 'دقيقة'], [30, 'دقيقة'], [45, 'دقيقة'], [60, 'ساعة'], [90, 'ساعة ونصف']].map(([m, u])=>{ const label = m < 60 ? M.n(m) + ' ' + u : u;
      return h('button', {'aria-label':label, onclick:()=>begin(m, 'سيتوقف التشغيل بعد ' + label)}, h('b.num', M.n(m)), h('small', m < 60 ? u : 'دقيقة')); })),
    custom, timeBox,
    h('button.btn.tonal.block', {onclick:()=>{ startSleep(0, 'surah'); M.toast('سيتوقف التشغيل عند نهاية السورة'); done(); }}, M.ic('quran'), 'حتى نهاية السورة'));
  drawCustom(); drawTime(); tickStatus();
  clockT = setInterval(()=>{ if(!status.isConnected){ clearInterval(clockT); return; } tickStatus(); }, 1000);
  sh = M.sheet({title:'مؤقت النوم', body, content:body});
};

/* ---------- senior / high-contrast mode ---------- */
const root = document.documentElement;
function applySenior(){
  const on = !!M.cfg.senior;
  root.dataset.senior = on ? '1' : '0';
  const base = M.baseFontScale ? M.baseFontScale() : (+M.cfg.fontScale || 1);
  root.style.setProperty('--fs', on ? Math.min(1.6, Math.max(base, 1) * 1.25) : base);
}
const ap = M.applyTheme;
if(typeof ap === 'function') M.applyTheme = function(){ const r = ap.apply(this, arguments); applySenior(); return r; };
applySenior();

/* ---------- native sync ---------- */
function sync(){
  call('setFlipStop', !!M.cfg.flipStop);
  call('setAppLock', !!M.cfg.appLock);
}
M.on('settings', k=>{ if(['senior'].includes(k)) applySenior(); if(['flipStop', 'appLock'].includes(k)) sync(); });
setTimeout(sync, 800);

/* ---------- volume keys count the tasbih (Android) ---------- */
window.onVolKey = function(d){
  const ts = document.querySelector('.tasbih'); if(!ts) return;
  if(d > 0){ const b = ts.querySelector('.tb-btn'); b && b.click(); }
  else { const b = ts.querySelector('.tb-act button'); b && b.click(); }
};
setInterval(()=>{ if(native('setVolKeys')) call('setVolKeys', !!M.cfg.volTasbih && !!document.querySelector('.tasbih')); }, 1500);

/* ---------- settings screen ---------- */
function passSheet(){
  const has = !!call('hasLockPass');
  const a = h('input.field', {type:'password', placeholder:'كلمة السر الجديدة (٤ أحرف أو أكثر)', autocomplete:'new-password'}), b = h('input.field', {type:'password', placeholder:'أعد كتابتها'});
  const cur = has ? h('input.field', {type:'password', placeholder:'كلمة السر الحالية'}) : null;
  const err = h('div.small', {style:'color:var(--danger,#c0392b);min-height:1.4em'});
  const sh = M.sheet({title:'كلمة سر التطبيق', content:h('div.col-flex', {style:'gap:10px'},
    h('div.small.muted', {style:'line-height:1.8'}, 'تُحفظ على جهازك مشفّرة ولا تُرسل لأي مكان. إن نسيتها فلن يمكن استعادتها، وتبقى لك طريقة فتح التطبيق بإلغاء تثبيته.'),
    cur, a, b, err,
    h('button.btn.block', {onclick:()=>{
      if(cur && !call('checkLockPass', cur.value)) return err.textContent = 'كلمة السر الحالية غير صحيحة';
      if(a.value.length < 4) return err.textContent = 'كلمة السر قصيرة (٤ أحرف على الأقل)';
      if(a.value !== b.value) return err.textContent = 'الكلمتان غير متطابقتين';
      call('setLockPass', a.value); M.save('appLock', true); sync(); sh.close(); M.toast('تم ضبط كلمة السر وتفعيل القفل');
    }}, has ? 'تغيير كلمة السر' : 'حفظ وتفعيل القفل'),
    has ? h('button.btn.ghost.block', {onclick:()=>{ if(!call('checkLockPass', cur.value)) return err.textContent = 'اكتب كلمة السر الحالية لحذفها'; call('setLockPass', ''); sh.close(); M.toast('أُزيلت كلمة السر'); }}, 'إزالة كلمة السر') : null)});
}
M.openSecuritySettings = function(){
  M.openView({title:'الأمان وأدوات إضافية', id:'v2_extras', build:b=>{
    const sw = (k, t, s, on)=>h('div.item.static', h('div.grow', h('div.t', t), h('div.s', s)), M.switchEl(!!M.cfg[k], v=>{ M.save(k, v); if(on) on(v); }));
    const rows = [
      M.item({icon:'moon', title:'مؤقت النوم', sub:'إيقاف التلاوة والراديو بعد مدة', onClick:()=>M.openSleepTimer(), trail:M.ic('fwd')}),
      sw('senior', 'وضع كبار السن', 'خط أكبر بنسبة ٢٥٪ وألوان عالية التباين وأزرار أوسع', ()=>applySenior())
    ];
    if(native('setAppLock')){
      /* turning the lock on asks the system once (fingerprint / face / screen lock), so it is known to work before it locks anything */
      const lockSw = M.switchEl(!!M.cfg.appLock, v=>{
        const back = msg=>{ M.save('appLock', false); sync(); lockSw.classList.remove('on'); lockSw.setAttribute('aria-checked', 'false'); if(msg) M.toast(msg, 4500); };
        if(!v){ M.save('appLock', false); sync(); return; }
        if(!call('lockAvailable')){ if(native('hasLockPass') && call('hasLockPass')){ M.save('appLock', true); sync(); M.toast('تم تفعيل القفل بكلمة السر'); return; } back('لا يوجد قفل شاشة على الهاتف — فعّل البصمة أو رمز القفل من إعدادات الهاتف، أو اضبط كلمة سر للتطبيق'); passSheet(); return; }
        if(!native('testLock')){ M.save('appLock', true); sync(); return; }
        window.onLockTest = (ok, why)=>{ window.onLockTest = null; if(ok){ M.save('appLock', true); sync(); M.toast('تم تفعيل قفل التطبيق ✓'); } else back(why === 'none' ? 'لا يوجد قفل شاشة على الهاتف' : 'لم يُفعَّل القفل — لم تُؤكَّد البصمة'); };
        call('testLock');
      });
      rows.push(h('div.item.static', h('div.grow', h('div.t', 'قفل التطبيق'), h('div.s', window.isIOSApp ? 'بـ Face ID أو Touch ID أو رمز قفل الآيفون عند فتح التطبيق' : call('bioAvail') ? 'بالبصمة أو رمز قفل الهاتف عند فتح التطبيق' : 'برمز قفل الهاتف أو كلمة سر التطبيق عند فتحه')), lockSw));
      // the iPhone app locks with Face ID / Touch ID / the passcode only; the app password, flipping and the volume keys are Android's
      if(native('setLockPass')) rows.push(M.item({icon:'lock', title:'كلمة سر التطبيق', sub:call('hasLockPass') ? 'مفعّلة — تُطلب عند فتح التطبيق مع البصمة' : 'اختيارية — بديل عن رمز قفل الهاتف', onClick:()=>passSheet(), trail:M.ic('fwd')}));
      if(M.can('flipStop')) rows.push(sw('flipStop', 'قلب الهاتف لكتم الأذان', 'ضع الهاتف على وجهه ليتوقف صوت الأذان فورًا'));
      if(M.can('volKeys')) rows.push(sw('volTasbih', 'التسبيح بأزرار الصوت', 'داخل شاشة المسبحة: رفع الصوت يزيد العدّاد وخفضه يتراجع'));
    }
    if(!native('setAppLock') && M.openWebLock) rows.splice(1, 0, M.item({icon:'lock', title:'قفل التطبيق', sub:'بصمة الوجه أو الإصبع (Face ID / Touch ID) أو كلمة سر', onClick:()=>M.openWebLock(), trail:M.ic('fwd')}));
    b.append(h('div.list.card', ...rows), h('div.tiny.muted', {style:'margin:10px 4px;line-height:1.9'}, window.isIOSApp ? 'قلب الهاتف لكتم الأذان والتسبيح بأزرار الصوت في تطبيق أندرويد فقط؛ الآيفون لا يسمح للتطبيقات بهما.' : native('setAppLock') ? 'قفل التطبيق وقلب الهاتف وأزرار الصوت تعمل في تطبيق أندرويد فقط.' : 'بعض الخيارات (القفل وقلب الهاتف وأزرار الصوت) تظهر في تطبيق أندرويد فقط.'));
  }});
};
M.addSection({id:'sleep_timer', title:'مؤقت النوم', icon:'moon', group:'أدوات', fn:()=>M.openSleepTimer()});
M.addSection({id:'v2_security', title:'الأمان وأدوات إضافية', icon:'settings', group:'أدوات', fn:()=>M.openSecuritySettings()});
})();
