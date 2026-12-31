/* ===== Electronic tasbih ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
const PRE = [
 {id:'sub', t:'سبحان الله', goal:33},
 {id:'ham', t:'الحمد لله', goal:33},
 {id:'akb', t:'الله أكبر', goal:33, hint:'في رواية لمسلم: «الله أكبر» أربعًا وثلاثين (٣٤) ليكتمل العدد مئة. يمكنك تغيير العدد من زر «الهدف».'},
 {id:'tah', t:'لا إله إلا الله وحده لا شريك له…', goal:1, hint:'تمام المئة: «لا إله إلا الله وحده لا شريك له، له الملك وله الحمد وهو على كل شيء قدير» مرة واحدة بعد ٣٣ + ٣٣ + ٣٣ (رواه مسلم).'},
 {id:'tah100', t:'لا إله إلا الله', goal:100},
 {id:'ist', t:'أستغفر الله', goal:100},
 {id:'sal', t:'اللهم صل وسلم على نبينا محمد', goal:100},
 {id:'haw', t:'لا حول ولا قوة إلا بالله', goal:100},
 {id:'sbh', t:'سبحان الله وبحمده', goal:100},
 {id:'cmb', t:'سبحان الله والحمد لله والله أكبر', goal:33}
];
/* counting with no target: its name is written when it is finished, and kept in the record («tasbih:free») */
const FREE = {id:'free', t:'عدّاد حر', goal:0};
const GOALS = [3, 7, 10, 33, 34, 99, 100, 300, 500, 1000];
/* the shapes of the counter (cfg.sbStyle), as in the app: bead ring, a string of beads, a hand counter, minimal */
const SHAPES = [['ring', 'حلقة الخرز'], ['string', 'سبحة'], ['counter', 'عدّاد يدوي'], ['minimal', 'بسيط']];
const shapeNow = ()=>SHAPES.some(x=>x[0] === M.cfg.sbStyle) ? M.cfg.sbStyle : 'ring';
/* a bead on the hanging string at t (0…1 along the arc) */
const onString = t=>{ const a = Math.PI * (1 - t); return [150 + Math.cos(a) * 122, 156 + Math.sin(a) * 122 * .72]; };
const S = ()=>M.store.get('tasbih', {cur:'sub', counts:{}, goals:{}, custom:[], days:{}, loops:{}});
const W = s=>M.store.set('tasbih', s);
const all = s=>[FREE].concat(PRE, s.custom || []);

M.openTasbih = function(){
  let s = S(); let auto = null;
  s.goals = s.goals || {}; s.custom = s.custom || []; s.days = s.days || {}; s.loops = s.loops || {}; s.counts = s.counts || {};
  const root = h('div.sb');
  const cur = ()=>all(s).find(x=>x.id === s.cur) || PRE[0];
  const goalOf = it=>s.goals && s.goals[it.id] !== undefined ? s.goals[it.id] : it.goal === 0 ? 0 : it.goal || 33;
  const vibOn = ()=>M.cfg.cntVib !== false, sndOn = ()=>M.cfg.tbSound !== undefined ? !!M.cfg.tbSound : (M.cfg.cntSound || M.cfg.cntSound === undefined);
  /* the counting tone: switched right here, for this app only (the phone's volume is not touched) */
  const sndBtn = h('button.icon-btn.sb-snd', {onclick:()=>{ M.save('tbSound', !sndOn()); drawSnd(); M.toast(sndOn() ? 'النغمة مفعّلة' : 'النغمة مكتومة'); if(sndOn()) M.beep(980, .05, .08); }});
  const drawSnd = ()=>{ const on = sndOn(); sndBtn.replaceChildren(M.ic(on ? 'volume' : 'mute')); sndBtn.setAttribute('aria-label', on ? 'كتم نغمة العدّ' : 'تشغيل نغمة العدّ'); sndBtn.setAttribute('aria-pressed', on ? 'true' : 'false'); sndBtn.classList.toggle('off', !on); };
  drawSnd();
  const view = M.openView({title:'المسبحة', id:'tasbih', actions:[
    sndBtn,
    h('button.icon-btn', {'aria-label':'سجل التسبيح', onclick:()=>stats()}, M.ic('history')),
    h('button.icon-btn', {'aria-label':'إعدادات المسبحة', onclick:()=>prefs()}, M.ic('settings'))], onClose:()=>{ stopAuto(); try{ vbar && vbar.stop(); }catch(e){} }});
  view.body.classList.add('sb-body');
  view.body.append(root);
  /* counting by voice: one bar kept across redraws; it listens for the selected dhikr only */
  const vbar = M.voiceBar ? M.voiceBar(()=>tap(1), {phrase:()=>cur().t}) : null;

  function stopAuto(){ if(auto){ clearInterval(auto); auto = null; } }
  function tap(n){
    const it = cur(); const c = ((s.counts[it.id] || 0) + (n || 1));
    if(c < 0) return;
    s.counts[it.id] = c;
    const g = goalOf(it);
    const dk = M.dkey(); s.days[dk] = s.days[dk] || {}; s.days[dk][it.id] = Math.max(0, (s.days[dk][it.id] || 0) + (n || 1));
    let done = false;
    if(n > 0 && g > 0 && c % g === 0){ s.loops[it.id] = (s.loops[it.id] || 0) + 1; done = true; M.haptic(60); if(sndOn()) M.beep(660, .25, .2); M.toast('أتممت '+M.n(g)+' — '+it.t); }
    else if(n > 0){ if(vibOn()) M.haptic(30); if(sndOn()) M.beep(980, .05, .08); }
    W(s); update(n > 0, done);
  }

  /* ---------- layout ---------- */
  let els = {};
  function draw(){
    const it = cur(), g = goalOf(it);
    root.replaceChildren();
    // the adhkar to choose from
    const pick = h('div.sb-pick');
    // cards of one size, their words whole (a long dhikr is set a little smaller)
    all(s).forEach(x=>pick.append(h('button.sb-ch'+(x.id === s.cur ? '.on' : ''), {onclick:()=>{ stopAuto(); s.cur = x.id; W(s); draw(); if(vbar && vbar.refresh) vbar.refresh(); }},
      h('span.sb-ch-b', h('span.sb-ch-t' + (x.t.length > 26 ? '.xl' : x.t.length > 16 ? '.l' : ''), x.t)), h('span.sb-ch-g.num', goalOf(x) ? M.n(M.cnt(goalOf(x), 'مرة')) : 'بلا هدف'))));
    pick.append(h('button.sb-ch.sb-add', {onclick:addCustom}, h('span.sb-ch-b', h('span.sb-ch-t', 'ذكر جديد')), M.ic('plus')));
    root.append(pick);
    setTimeout(()=>{ const on = pick.querySelector('.on'); if(on) try{ on.scrollIntoView({inline:'center', block:'nearest'}); }catch(e){} }, 30);
    // the counter: a ring of beads, the whole circle is the button
    const R = 300, r = 128, cx = R / 2, beads = g === 0 ? 100 : g <= 100 ? g : 0, NS = 'http://www.w3.org/2000/svg';
    let svg = '<svg viewBox="0 0 '+R+' '+R+'" aria-hidden="true"><circle class="sb-track" cx="'+cx+'" cy="'+cx+'" r="'+r+'"/><circle class="sb-arc" cx="'+cx+'" cy="'+cx+'" r="'+r+'" stroke-dasharray="'+(2 * Math.PI * r).toFixed(1)+'" stroke-dashoffset="'+(2 * Math.PI * r).toFixed(1)+'"/>';
    if(beads){ const br = beads > 50 ? 2.6 : beads > 34 ? 3.6 : 5.2; for(let i = 0; i < beads; i++){ const a = -Math.PI / 2 + i / beads * Math.PI * 2; svg += '<circle class="sb-bead" data-i="'+i+'" cx="'+(cx + Math.cos(a) * r).toFixed(1)+'" cy="'+(cx + Math.sin(a) * r).toFixed(1)+'" r="'+br+'"/>'; } }
    svg += '</svg>';
    const style = shapeNow(), open = '<svg viewBox="0 0 '+R+' '+R+'" aria-hidden="true">';
    let arcR = r;
    if(style === 'string'){
      const [ex, ey] = onString(1);
      svg = open + '<path class="sb-cord" d="M28 156A122 87.8 0 0 0 272 156"/>';
      const nb = Math.min(g < 11 ? 33 : Math.min(g, 100), 33);
      for(let i = 0; i < nb; i++) svg += '<g class="sb-sbead" data-i="'+i+'"><circle r="6.8"/><circle class="sb-shine" cx="-2" cy="-2" r="2.4"/></g>';
      svg += '<line class="sb-tassel" x1="'+ex+'" y1="'+ey+'" x2="'+ex+'" y2="'+(ey + 30)+'"/><circle class="sb-knot" cx="'+ex+'" cy="'+(ey + 34)+'" r="7"/></svg>';
    } else if(style === 'counter'){
      arcR = 44;
      svg = open + '<rect class="sb-body1" x="55" y="45" width="190" height="230" rx="86"/><rect class="sb-gloss" x="63" y="53" width="174" height="103" rx="73"/><rect class="sb-win" x="88" y="89" width="124" height="62" rx="10"/><circle class="sb-thumb" cx="150" cy="213" r="34"/><circle class="sb-arc sb-carc" cx="150" cy="213" r="44" stroke-dasharray="'+(2 * Math.PI * 44).toFixed(1)+'" stroke-dashoffset="'+(2 * Math.PI * 44).toFixed(1)+'" transform="rotate(-90 150 213)"/></svg>';
    } else if(style === 'minimal'){
      svg = open + '<circle class="sb-thin" cx="150" cy="150" r="'+r+'"/><circle class="sb-arc sb-marc" cx="150" cy="150" r="'+r+'" stroke-dasharray="'+(2 * Math.PI * r).toFixed(1)+'" stroke-dashoffset="'+(2 * Math.PI * r).toFixed(1)+'" transform="rotate(-90 150 150)"/></svg>';
    }
    const n = h('div.sb-n.num'), of = h('div.sb-of'), loop = h('div.sb-loop');
    const btn = h('button.sb-btn.sb-'+style, {'aria-label':'سبّح — '+it.t, onclick:()=>tap(1), html:svg}, h('div.sb-in', n, of, loop));
    root.append(h('div.sb-stage', btn));
    root.append(h('div.sb-text.qfont', it.t));
    if(it.hint) root.append(h('div.sb-hint', it.hint));
    // the free count is closed by writing what was said
    if(it.id === FREE.id) root.append(h('button.btn.block.sb-finish', {onclick:finishFree}, M.ic('check'), 'إنهاء وكتابة اسم الذكر'));
    else if(vbar) root.append(vbar);
    const tool = (ic, l, fn, cls)=>h('button.sb-tool'+(cls || ''), {onclick:fn}, h('span.sb-tool-i', M.ic(ic)), h('span', l));
    root.append(h('div.sb-tools',
      tool('undo', 'تراجع', ()=>tap(-1)),
      tool(auto ? 'pause' : 'play', auto ? 'إيقاف' : 'تلقائي', toggleAuto, auto ? '.on' : ''),
      tool('s:counter', 'العدد والهدف', numberSheet),
      tool('refresh', 'تصفير', async()=>{ if(await M.confirm('تصفير عدّاد «'+it.t+'»؟', 'تصفير')){ s.counts[it.id] = 0; W(s); update(); } })));
    root.append(h('div.chips.sb-shapes', ...SHAPES.map(([id, t])=>h('button.chip' + (style === id ? '.on' : ''), {onclick:()=>{ M.save('sbStyle', id); M.haptic(6); draw(); }}, t))));
    const stToday = h('b.num'), stAll = h('b.num'), stLoops = h('b.num');
    root.append(h('div.sb-stats', h('div', stToday, h('span', 'اليوم')), h('div', stAll, h('span', 'هذا الذكر')), h('div', stLoops, h('span', 'دورات مكتملة'))));
    els = {btn, n, of, loop, stToday, stAll, stLoops, arc:btn.querySelector('.sb-arc'), beads:[...btn.querySelectorAll('.sb-bead')], string:[...btn.querySelectorAll('.sb-sbead')], C:2 * Math.PI * arcR};
    update();
  }
  function update(bump, done){
    if(!els.btn) return;
    const it = cur(), g = goalOf(it), c = s.counts[it.id] || 0, inLoop = g ? c % g : c, full = g > 0 && c > 0 && inLoop === 0, k = full ? g : inLoop;
    const part = g ? k / g : (c && c % 100 === 0 ? 1 : (c % 100) / 100);
    els.n.textContent = c === 0 ? 'ابدأ' : M.n(k); els.n.classList.toggle('sb-start', c === 0);
    els.of.textContent = c === 0 ? 'اضغط الدائرة أو انطق الذكر' : g ? 'من '+M.n(g) : 'عدّ حر';
    const loops = s.loops[it.id] || 0; els.loop.textContent = loops ? 'الدورة '+M.n(loops + (full ? 0 : 1)) : ''; els.loop.hidden = !loops;
    if(els.arc) els.arc.setAttribute('stroke-dashoffset', (els.C * (1 - part)).toFixed(1));
    if(els.string.length){
      const nb = els.string.length, vis = g < 11 ? 33 : Math.min(g, 100), vk = g < 11 ? (c === 0 ? 0 : (c - 1) % 33 + 1) : g > 100 ? Math.floor(k * 100 / g) : k;
      const moved = vis <= 33 ? vk : Math.floor(vk * 33 / vis);
      // the counted beads gather at one end, the rest wait at the other
      els.string.forEach((b, i)=>{ const t = i < moved ? .99 - .022 * (moved - 1 - i) : .01 + (i - moved) * Math.min(.022, .8 / Math.max(1, nb - moved)), [x, y] = onString(t);
        b.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)'; b.classList.toggle('on', i < moved); });
    }
    const lit = Math.round(part * els.beads.length);
    els.beads.forEach((b, i)=>b.classList.toggle('on', i < lit));
    const dayTotal = Object.values(s.days[M.dkey()] || {}).reduce((a, b)=>a + b, 0);
    els.stToday.textContent = M.n(dayTotal); els.stAll.textContent = M.n(c); els.stLoops.textContent = M.n(loops);
    if(bump){ els.btn.classList.remove('bump', 'done'); void els.btn.offsetWidth; els.btn.classList.add(done ? 'done' : 'bump'); }
  }
  function prefs(){
    M.sheet({title:'إعدادات المسبحة', content:h('div.list.card',
      h('div.item.static', h('div.grow', h('div.t', 'الاهتزاز مع كل عدّة')), M.switchEl(vibOn(), v=>M.save('cntVib', v))),
      h('div.item.static', h('div.grow', h('div.t', 'نغمة مع كل عدّة')), M.switchEl(sndOn(), v=>{ M.save('tbSound', v); drawSnd(); })),
      h('div.item.static', h('div.grow', h('div.t', 'إبقاء الشاشة مضاءة'), h('div.s', 'أثناء المسبحة والأذكار')), M.switchEl(!!M.cfg.keepAwake, v=>{ M.save('keepAwake', v); if(M.keepAwake) M.keepAwake(v); })))});
  }
  const toNum = v=>parseInt(String(v == null ? '' : v).replace(/[٠-٩]/g, d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)), 10);
  /* the target and the count of this dhikr, changed in a touch */
  function numberSheet(){
    const it = cur(); let gl = goalOf(it), cnt = s.counts[it.id] || 0;
    const box = h('div.col-flex.sb-num'); let sh;
    const stepper = (label, get, set, shown)=>h('div.sb-step', h('small', label), h('div',
      ...[-10, -1].map(d=>h('button.chip', {onclick:()=>{ set(Math.max(0, Math.min(100000, get() + d))); draw2(); }}, M.n(d))),
      h('button.sb-val.num', {'aria-label':'كتابة ' + label, onclick:async()=>{ const n = toNum(await M.prompt(label, String(get()), 'عدد')); if(n >= 0){ set(Math.min(100000, n)); draw2(); } }}, shown),
      ...[1, 10].map(d=>h('button.chip', {onclick:()=>{ set(Math.max(0, Math.min(100000, get() + d))); draw2(); }}, '+' + M.n(d)))));
    function draw2(){
      box.replaceChildren(h('div.chips.sb-goals', ...GOALS.map(n=>h('button.chip' + (gl === n ? '.on' : ''), {onclick:()=>{ gl = n; draw2(); }}, M.n(n))),
        h('button.chip' + (gl === 0 ? '.on' : ''), {onclick:()=>{ gl = 0; draw2(); }}, 'بلا هدف')),
        stepper('الهدف', ()=>gl, v=>gl = v, gl ? M.n(gl) : '∞'), stepper('العدد الحالي', ()=>cnt, v=>cnt = v, M.n(cnt)),
        h('div.tiny.muted.center', 'اضغط الرقم لتكتبه بنفسك'),
        h('button.btn.block', {onclick:()=>{ s.goals[it.id] = gl; s.counts[it.id] = cnt; W(s); sh.close(); draw(); }}, M.ic('check'), 'حفظ'));
    }
    draw2(); sh = M.sheet({title:it.t, content:box});
  }
  async function finishFree(){
    const c = s.counts[FREE.id] || 0; if(!c){ M.toast('ابدأ العدّ أولًا'); return; }
    const t = await M.prompt('ما الذكر الذي عددته؟ (' + M.n(c) + ')', '', 'اسم الذكر'); if(t === null || t === undefined || t === false) return;
    const log = M.store.get('tasbih:free', []) || []; log.unshift({t:String(t).trim().slice(0, 120) || 'عدّ حر', n:c, d:M.dkey()});
    M.store.set('tasbih:free', log.slice(0, 100)); stopAuto(); s.counts[FREE.id] = 0; W(s); draw(); M.toast('حُفظ في سجل التسبيح');
  }
  async function addCustom(){
    const t = await M.prompt('ذكر مخصص', '', 'اكتب الذكر'); if(!t || !t.trim()) return;
    const id = 'c'+Date.now(); s.custom.push({id, t:t.trim(), goal:33, custom:true}); s.cur = id; W(s); draw();
  }
  function toggleAuto(){
    if(auto){ stopAuto(); draw(); return; }
    auto = setInterval(()=>tap(1), 1400); draw();
  }
  function stats(){
    const c = h('div'); let sh;
    const paint = ()=>{
      c.replaceChildren();
      const free = M.store.get('tasbih:free', []) || [];
      const days = Object.keys(s.days).sort((a, b)=>{ const k = d=>d.split('-').map(x=>x.padStart(2, '0')).join('-'); return k(b).localeCompare(k(a)); }).slice(0, 14);
      if(!days.length && !free.length) c.append(h('div.empty', 'لم يُسجَّل شيء بعد'));
      if(free.length){ c.append(h('div.section-h', 'العدّ الحر المحفوظ'));
        free.slice(0, 30).forEach((x, i)=>c.append(h('div.card.pad.sb-free', h('div.grow', h('div.bold', x.t), h('div.tiny.muted', M.n(x.d))), h('b.num', M.n(x.n)),
          h('button.icon-btn', {'aria-label':'حذف', onclick:()=>{ M.store.set('tasbih:free', free.filter((_, j)=>j !== i)); paint(); }}, M.ic('trash'))))); }
      if(days.length) c.append(h('div.section-h', 'الأيام'));
      days.forEach(d=>{
        const tot = Object.values(s.days[d]).reduce((a, b)=>a + b, 0);
        const parts = Object.keys(s.days[d]).map(id=>{ const it = all(s).find(x=>x.id === id); return it && s.days[d][id] ? it.t+' '+M.n(s.days[d][id]) : ''; }).filter(Boolean).join(' • ');
        if(parts) c.append(h('div.card.pad', {style:'margin-bottom:8px'}, h('div.row-flex', h('div.grow.bold', M.n(d)), h('span.badge', M.n(tot))), h('div.tiny.muted', parts)));
      });
    };
    paint(); sh = M.sheet({title:'سجل التسبيح', content:c});
  }
  draw();
};
})();
