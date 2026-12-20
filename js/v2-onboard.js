/* v2 onboarding (2.3.1 redesign): «المحراب» look — an arch emblem per step, a quiet star lattice, segmented progress.
   Same steps and keys as before (ms:onboarded gating, 'update' mode, onbResume after a language reload), plus a features summary
   and a voice-adhkar step (الصلاة على النبي ﷺ، ذكر الله، الصباح والمساء) with a listen button. */
(function(){
const M = window.M, h = M.h;
const LEGACY = M.openOnboarding;
const reduced = ()=>{ try{ return matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.dataset.fx === 'low' || document.documentElement.dataset.anim === 'off'; }catch(e){ return false; } };
const wait = ms=>new Promise(r=>setTimeout(r, ms));
const svgNS = 'http://www.w3.org/2000/svg';
const sv = (tag, a, ...kids)=>{ const e = document.createElementNS(svgNS, tag); for(const k in (a || {})) e.setAttribute(k, a[k]); kids.forEach(c=>c && e.append(c)); return e; };
const askPerm = ()=>{ try{ window.Android && window.Android.requestNotifPerm && window.Android.requestNotifPerm(); if(window.Notification && Notification.permission === 'default') Notification.requestPermission(); }catch(e){} };
const PR5 = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
const DK = ['salawat', 'dhikr', 'morning', 'evening'];
/* ask for the permission when anything is on, tell the native side about the live notification and re-schedule everything */
function notifApply(){
  try{
    const any = PR5.some(k=>(M.cfg.notifyIn || {})[k]) || PR5.some(k=>M.nfOn('pre_'+k)) || DK.some(k=>M.nfOn(k)) || M.cfg.liveNotif;
    if(any) askPerm();
    window.Android && window.Android.setLive && window.Android.setLive(!!M.cfg.liveNotif);
    M.syncNative(true);
  }catch(e){ console.error(e); }
}
const voiceName = id=>{ for(const [, items] of (M.VOICES || [])) for(const [i, n] of items) if(i === id) return n; return ''; };

/* the arch (mihrab) emblem: an SVG frame with an icon or an image inside */
let gid = 0;
function arch(inner, big){
  const id = 'obg'+(++gid);
  const s = sv('svg', {viewBox:'0 0 100 120', 'aria-hidden':'true', class:'ob-arch-svg'},
    sv('defs', {}, sv('linearGradient', {id, x1:'0', y1:'0', x2:'0', y2:'1'}, sv('stop', {offset:'0', 'stop-color':'var(--ob-a1)'}), sv('stop', {offset:'1', 'stop-color':'var(--ob-a2)'}))),
    sv('path', {d:'M4 118V52C4 30 22 13 50 3C78 13 96 30 96 52V118Z', fill:'url(#'+id+')'}),
    sv('path', {d:'M4 118V52C4 30 22 13 50 3C78 13 96 30 96 52V118Z', fill:'none', stroke:'var(--ob-gold)', 'stroke-width':'2.2', 'stroke-linejoin':'round'}),
    sv('path', {d:'M13 118V54C13 37 27 23 50 14C73 23 87 37 87 54V118', fill:'none', stroke:'var(--ob-gold)', 'stroke-width':'1', opacity:'.55'}));
  return h('div.ob-arch'+(big ? '.big' : ''), s, h('div.ob-arch-in', inner));
}
const archIc = (ic, big)=>arch(h('span.ob-arch-ic', {html:M.icon(ic)}), big);
/* 5.0: the page emblem — two squares turned on each other (the eight-pointed star of Islamic ornament) */
const starSvg = fill=>{ const sq = (cls, turn, inset)=>'<rect class="' + cls + '" x="' + (14 + inset) + '" y="' + (14 + inset) + '" width="' + (72 - 2 * inset) + '" height="' + (72 - 2 * inset) + '" rx="14" transform="rotate(' + turn + ' 50 50)"/>';
  return '<svg viewBox="0 0 100 100" aria-hidden="true">' + sq('st-line', 0, 0) + sq('st-line', 45, 0) + (fill ? sq('st-fill', 0, 2.4) + sq('st-fill', 45, 2.4) : '') + '</svg>'; };
const starIc = ic=>{ const e = h('div.ob-star', {html:starSvg(true)}); e.append(h('span.ob-star-ic', {html:M.icon(ic)})); return e; };

M.openOnboarding = function(mode){
  try{ return build(mode); }catch(e){ console.error(e); return LEGACY ? LEGACY(mode) : null; }
};

function build(mode){
  const upd = mode === 'update';
  let step = 0, dir = 1, busy = false, off = [], pageOff = [];
  const pages = [];
  const root = h('div.ob.ob3');
  const tint = i=>{ try{ root.style.setProperty('--ic', M.iconAccent(i || M.cfg.appIcon || 10)); }catch(e){} };
  tint();
  const barW = h('div.ob-bar', {role:'progressbar', 'aria-valuemin':0, 'aria-valuemax':100});
  const back = h('button.ob-back', {'aria-label':'رجوع', onclick:()=>go(step - 1)}, M.ic('back'));
  const skipB = h('button.ob-skip', {onclick:()=>go(pages.length - 1)}, 'تخطَّ');
  const stage = h('div.ob-stage'); const foot = h('div.ob-foot');
  const NAMES = ['عنك', 'موقعك', 'التنبيهات', 'المصحف', 'المظهر', 'اختصاراتك'];
  const ttl = h('div.ob-ttl');
  root.append(h('div.ob-bgx', h('i.ob-lattice')), h('div.ob-top', back, ttl, skipB), barW, stage, foot);
  const view = M.openView({title:'', id:'onboarding', noHead:true, nopad:true, build:b=>b.append(root), onClose:()=>{ try{ M.stopSound && M.stopSound(); }catch(e){} pageOff.forEach(f=>f()); off.forEach(f=>f()); }});
  view.onBack = ()=>{ if(step > 0 && !busy){ go(step - 1); } return true; };

  function finish(tour){ if(tour !== false && !upd && !M.store.get('tourDone', 0)) setTimeout(()=>{ if(M.startTour) M.startTour(); else offerTour(); }, 700);
    setTimeout(()=>{ try{ const d = new Date(); for(let i = 0; i < 30; i++) M.prayerTimes(M.addDays(d, i)); M.loadQuran && M.loadQuran(); M.syncNative && M.syncNative(true); }catch(e){} }, 400);   /* what «أوشكنا على الانتهاء» used to do, quietly */
    try{ M.stopSound && M.stopSound(); }catch(e){} M.store.set('onboarded', 1); M.store.set('seenVersion', M.VERSION); M.store.set('nfDefaults2', 1); M.store.set('nfDefaults3', 1); M.store.del && M.store.del('onbResume'); notifApply(); view.close(); M.refreshScreen && M.refreshScreen(); }
  function go(n){
    if(busy || n < 0) return; if(n >= pages.length) return finish(true);
    dir = n >= step ? 1 : -1; step = n; draw(true);
  }
  const card = (...k)=>h('div.ob-card.ob-st', ...k);
  /* after an update: a few switches for what is new, so they can be turned on right here */
  function quickSet(){
    const row = (ic, t, d, sw)=>h('div.ob-row', h('span.ob-fi', {html:M.icon(ic)}), h('div.grow', h('b', t), h('small', d)), sw);
    const rows = [];
    if(M.duaDayCard) rows.push(row('heart', 'دعاء اليوم في الرئيسية', 'دعاء جديد كل يوم بمصدره', M.switchEl(M.homeOn('duaday'), v=>{ const x = Object.assign({}, M.cfg.homeBlocks); x.duaday = v; M.save('homeBlocks', x); })));
    if(M.nfOn && M.nfSet && (M.NF || []).some(d=>d.id === 'duarand')) rows.push(row('bell', 'إشعار بدعاء عشوائي', 'مرة يوميًا، وتغيّر الصوت والتكرار من «الإشعارات»', M.switchEl(M.nfOn('duarand'), v=>{ M.nfSet('duarand', {on:v}); notifApply(); })));
    if(M.popupCfg) rows.push(row('s:khatma', 'ورد الختمة العائم', 'آية من ختمتك تقرؤها وتنتقل للتالية', M.switchEl(!!M.popupCfg.w().on, v=>M.popupCfg.wset({on:v}))));
    rows.push(row('palette', 'المظهر', 'فاتح أو داكن أو حسب النظام', M.seg([['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن']], M.cfg.theme === 'amoled' ? 'dark' : M.cfg.theme || 'auto', v=>M.save('theme', v))));
    return h('div.ob-group.ob-st.ob-quick', h('div.ob-lab', 'إعدادات سريعة'), ...rows);
  }
  /* «ابدأ مباشرة»: the suggested settings (the location when allowed), then the app */
  async function quick(){
    if(!M.cfg.loc){ try{ const l = await Promise.race([M.detectLocation(), new Promise((_, no)=>setTimeout(no, 6000))]); M.save('loc', l); }catch(e){} }
    finish();
  }
  function offerTour(){
    if(!M.sheet || !M.startTour) return;
    const sh = M.sheet({title:'جولة سريعة؟', content:h('div.col-flex.ob-tour',
      h('div.ob-tour-ic', {html:M.icon('t:hand-click')}),
      h('p', 'نعرّفك بأقسام التطبيق في أقل من دقيقة، خطوة بخطوة على الشاشة.'),
      h('button.btn.block', {onclick:()=>{ sh.close(); setTimeout(()=>M.startTour(), 300); }}, 'ابدأ الجولة'),
      h('button.btn.tonal.block', {onclick:()=>{ M.store.set('tourDone', 1); sh.close(); M.toast('تجد الجولة في «المزيد» متى شئت'); }}, 'لاحقًا'))});
  }
  const lab = t=>h('div.ob-lab.ob-st', t);
  /* page header: small arch emblem beside the title */
  const head = (ic, t, d)=>[h('div.ob-hd.ob-st', starIc(ic), h('div.ob-hd-t', h('h1.ob-h.title-font', t), d ? h('p.ob-p', d) : null))];

  /* 1 welcome */
  pages.push(()=>{
    const icon = M.cfg.appIcon || 10;
    /* 3.10.2: a calm, still welcome — the app icon, its name, what it holds, and its promises (no glow, sparks or rings) */
    const hello = 'السلام عليكم ورحمة الله';
    const FEAT = [['s:mushaf', 'المصحف الشريف', 'قراءة وتفسير واستماع لعدة قرّاء'], ['s:mosque', 'المواقيت والقبلة', 'أذان وتنبيه قبل كل صلاة'],
      ['s:beads', 'الأذكار والأدعية', 'الصباح والمساء والنوم بعدّاد'], ['s:khatma', 'الختمة والورد', 'خطة يومية تتابع بها قراءتك']];
    if(!upd){
      let nx = null; try{ nx = M.nextPrayer(); }catch(e){}
      const tiles = [['s:mushaf', 'المصحف'], ['s:mosque', 'المواقيت'], ['s:beads', 'الأذكار'], ['s:khatma', 'الختمة']];
      const w = h('div.ob-page.ob-nw',
        h('div.ob-nw-emb.ob-st', h('i.ob-nw-glow'), h('div.ob-nw-s1', {html:starSvg(false)}), h('div.ob-nw-s2', {html:starSvg(false)}), h('img.ob-nw-icon', {src:'img/icons/'+icon+'.jpg', alt:''})),
        h('div.ob-nw-hi.ob-st', hello), h('h1.ob-nw-t.title-font.ob-st', 'المسلم'), h('p.ob-nw-p.ob-st', 'رفيقك اليومي للقرآن والصلاة والذكر'),
        h('div.ob-nw-tiles.ob-st', ...tiles.map(([ic, t])=>h('div', h('span', {html:M.icon(ic)}), h('b', t)))),
        nx ? h('div.ob-nw-next.ob-st', h('span', {html:M.icon('s:mosque')}), 'الصلاة القادمة: ' + M.prayerLabel(nx.next.k) + ' ' + M.n(M.fmt(nx.next.t)) + (M.cfg.loc ? ' · ' + M.location().name : '')) : null,
        h('div.ob-nw-pr.ob-st', ...['بلا إعلانات', 'بلا حسابات', 'يعمل دون إنترنت'].map(t=>h('span', '✓ ' + t))));
      return {el:w, primary:'لنجهّزه على ذوقك', second:'ابدأ مباشرة بالإعدادات المقترحة', onSecond:quick, noSkip:true, night:true};
    }
    const el = h('div.ob-page.ob-wel.ob-w2'+(upd ? '.upd' : ''),
      h('div.ob-w2-top.ob-st',
        (()=>{ const e = h('div.ob-star.big', {html:starSvg(false)}); e.append(h('img.ob-w2-icon', {src:'img/icons/'+icon+'.jpg', alt:''})); return e; })(),
        h('div.ob-w2-tt', h('small', upd ? 'تحديث جديد' : hello + ' • أهلًا بك'), h('h1.ob-h.title-font', 'المسلم'))),
      h('p.ob-p.ob-st.ob-w2-p', upd ? 'تم تحديث التطبيق إلى الإصدار '+M.n(M.VERSION)+'. هذا أبرز ما أضفناه لك.' : 'رفيقك اليومي للقرآن والصلاة والذكر. نجهّزه على ذوقك في خطوات قصيرة، وكلها تتغيّر لاحقًا من الإعدادات.'),
      upd ? card(h('b.ob-ul-h', 'الجديد في الإصدار ' + M.n(M.VERSION)), h('ul.ob-ul', ...(M.WHATS_LATEST || (M.whatsNew ? M.whatsNew() : M.WHATS_NEW).slice(0, 3)).map(t=>h('li', t)))) : null,
      upd ? quickSet() : null,
      !upd ? h('div.ob-w2-list.ob-st', ...FEAT.map(([ic, t, d])=>h('div.ob-w2-row', h('span.ob-w2-ic', {html:M.icon(ic)}), h('div.grow', h('b', t), h('small', d))))) : null,
      !upd ? h('div.ob-promise.ob-st', ...[['s:shield', 'بلا إعلانات'], ['lock', 'بلا حسابات'], ['download', 'يعمل دون إنترنت']].map(([ic, t])=>h('span', {html:M.icon(ic)}, t))) : null);
    /* a long "what's new" list scrolls: fade the bottom edge while there is more below */
    const more = ()=>el.classList.toggle('more', el.scrollHeight - el.scrollTop - el.clientHeight > 8);
    el.addEventListener('scroll', more, {passive:true}); requestAnimationFrame(()=>requestAnimationFrame(more)); setTimeout(more, 700); setTimeout(more, 1600);
    return {el, primary: upd ? 'متابعة' : 'لنجهّزه على ذوقك', onPrimary: upd ? finish : null, second: upd ? 'إعادة تخصيص التطبيق' : 'ابدأ مباشرة بالإعدادات المقترحة', onSecond: upd ? ()=>go(1) : quick, noSkip: true};
  });

  /* 3 about you: the greeting name, the language and numerals, the text size — one page */
  pages.push(()=>{
    const hello = h('div.ob-hello.title-font', 'السلام عليكم' + (M.cfg.userName ? ' يا ' + M.cfg.userName : ''));
    const name = h('input.field', {type:'text', maxlength:24, placeholder:'اسمك (اختياري)', value:M.cfg.userName || '', oninput:e=>{ const v = e.target.value.trim(); M.save('userName', v); hello.textContent = 'السلام عليكم' + (v ? ' يا ' + v : ''); }});
    const langs = h('div.ob-langs.ob-langs2.ob-st');
    M.LANGS.forEach(([id, n])=>langs.append(h('button.ob-chip'+(M.lang === id ? '.on' : ''), {dataset:{noi18n:1}, onclick:()=>{ if(id === M.lang) return; M.store.set('onbResume', 2); M.setLang(id); }}, n)));
    const dg = M.seg([['hindi', '​١٢٣ عربية'], ['latin', '​123 English']], M.cfg.digits === 'latin' ? 'latin' : 'hindi', v=>{ M.save('digits', v); });
    const sample = h('div.ob-sample.qfont', 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ');
    const sizes = [[0.9, 'صغير'], [1, 'متوسط'], [1.12, 'كبير'], [1.28, 'أكبر']];
    const cur = M.cfg.fontScale || 1, paintS = v=>{ sample.style.fontSize = (1.5 * v) + 'rem'; }; paintS(cur);
    const near = sizes.reduce((x, y)=>Math.abs(y[0] - cur) < Math.abs(x[0] - cur) ? y : x)[0];
    const seg = M.seg(sizes.map(([v, l])=>[String(v), l]), String(near), v=>{ M.save('fontScale', +v); paintS(+v); });
    return {el: h('div.ob-page', ...head('t:user', 'نتعرّف عليك', 'نحيّيك باسمك، ونضبط اللغة وحجم الخط على راحتك.'),
      card(hello, name),
      lab('لغة الواجهة'), langs,
      ...((M.lang || 'ar') === 'ar' ? [lab('شكل الأرقام'), h('div.ob-st', dg)] : []),
      lab('حجم الخط'), card(sample), h('div.ob-st', seg)), primary:'متابعة'};
  });

  /* 4 location and the times: where you are, today's times there, and (folded) how they are worked out */
  pages.push(()=>{
    const nm = h('div.ob-loc.title-font', M.cfg.loc ? M.location().name : 'لم يُحدَّد بعد');
    const prev = h('div.ob-times');
    const paint = ()=>{ try{ const tt = M.prayerTimes(new Date()); let nk = null; try{ nk = M.nextPrayer().next.k; }catch(e){} prev.replaceChildren(...PR5.map(k=>h('div'+(k === nk ? '.on' : ''), h('small', M.prayerLabel(k, new Date())), h('b', M.n(M.fmt(tt[k])))))); }catch(e){} };
    const btn = h('button.btn.tonal.block', {onclick:async function(){
      this.disabled = true; try{ const l = await M.detectLocation(); M.save('loc', l); nm.textContent = l.name; paint(); M.toast('تم تحديد موقعك'); }catch(e){ M.toast('تعذّر تحديد الموقع — اختر مدينتك من القائمة'); } this.disabled = false;
    }}, M.ic('pin'), 'تحديد موقعي');
    const cities = h('div.ob-cities.ob-st');
    M.CITIES.slice(0, 12).forEach(c=>cities.append(h('button.ob-chip', {onclick:function(){ M.save('loc', {name:c[0], lat:c[1], lng:c[2], tz:c[3], auto:false}); nm.textContent = c[0]; paint(); cities.querySelectorAll('.on').forEach(x=>x.classList.remove('on')); this.classList.add('on'); }}, c[0])));
    const sel = h('select.field', {'aria-label':'طريقة الحساب', onchange:e=>{ M.save('method', e.target.value); paint(); }}, M.METHODS.map(([v, n])=>h('option', {value:v, selected:v === M.cfg.method}, n)));
    const more = h('details.ob-more.ob-st', h('summary', h('span.grow', 'طريقة الحساب ووقت العصر ونظام الساعة'), M.ic('chevDown')),
      h('div.ob-more-b', lab('طريقة الحساب'), sel,
        lab('وقت العصر'), M.seg([['shafi', 'الجمهور'], ['hanafi', 'الحنفي']], M.cfg.madhhab === 'hanafi' ? 'hanafi' : 'shafi', v=>{ M.save('madhhab', v); paint(); }),
        lab('نظام الساعة'), M.seg([['12', M.n(12)+' ساعة'], ['24', M.n(24)+' ساعة']], M.cfg.h24 ? '24' : '12', v=>{ M.save('h24', v === '24'); paint(); })));
    paint();
    return {el: h('div.ob-page', ...head('pin', 'موقعك ومواقيتك', 'لحساب مواقيت الصلاة واتجاه القبلة على جهازك. اترك الحساب «تلقائي» إن لم تكن متأكدًا.'),
      card(h('div.ob-mut', 'الموقع الحالي'), nm, prev, btn),
      lab('أو اختر مدينتك'), cities, more,
      h('div.ob-card.ob-priv.ob-st', h('span.ob-fi', {html:M.icon('s:shield')}), h('div', h('b', 'خصوصيتك'), h('small', 'تُحسب المواقيت على جهازك، ويبقى الموقع فيه فقط. بلا حسابات وبلا إعلانات.')))), primary:'متابعة'};
  });

  /* 7 voice adhkar: turn on a recorded reminder and listen to it first (writes nf.salawat / nf.dhikr / nf.morning / nf.evening) */
  const voicePart = ()=>{
    const FREQ = {
      once: id=>({on:true, ui:'a', mode:'times', times:[M.NF.find(d=>d.id === id).clock], clock:M.NF.find(d=>d.id === id).clock}),
      h2: ()=>({on:true, ui:'b', mode:'every', from:'08:00', clock:'08:00', to:'22:00', every:120, snd:'rotate'}),
      h1: ()=>({on:true, ui:'b', mode:'every', from:'08:00', clock:'08:00', to:'22:00', every:60, snd:'rotate'})
    };
    const freqOf = id=>{ const c = M.nfGet(id); if(c.mode === 'every') return (c.every || 60) <= 60 ? 'h1' : 'h2'; return 'once'; };
    const ITEMS = [
      {id:'salawat', ic:'s:muhammad', t:'الصلاة على النبي ﷺ', d:'«اللهم صلِّ وسلِّم على نبينا محمد» بصوت مسجّل', voices:['r_salawat6', 'r_salawat1', 'r_salawat3', 'r_salawat5', 'r_salawat2', 'r_salawat4', 'r_salawat7', 'r_salawat8', 'r_salawat9', 'r_salawat10'], freq:true},
      {id:'dhikr', ic:'s:beads', t:'ذكر الله', d:'تسبيح وتهليل واستغفار يتجدّد كل مرة', voices:['r_ahabb', 'r_dhikr1', 'r_tasbih1', 'r_hasbuna', 'r_tahlil', 'r_tawakkul'], freq:true},
      {id:'morning', ic:'sunrise', t:'أذكار الصباح', d:'بعد الشروق بقليل', voices:['r_morning']},
      {id:'evening', ic:'moon', t:'أذكار المساء', d:'بعد العصر', voices:['r_evening']}
    ];
    let playing = null; const btns = {};
    const paintPlay = ()=>Object.entries(btns).forEach(([id, o])=>{ const on = playing && o.it.voices.includes(playing); o.b.classList.toggle('on', !!on); o.b.replaceChildren(M.ic(on ? 'pause' : 'play')); o.b.setAttribute('aria-label', (on ? 'إيقاف ' : 'استمع إلى ')+o.it.t); if(on) o.v.textContent = voiceName(playing); });
    pageOff.push(M.on('sound', s=>{ playing = s || null; paintPlay(); }));
    pageOff.push(()=>{ if(playing){ try{ M.stopSound(); }catch(e){} } });
    const cards = ITEMS.map(it=>{
      let vi = 0;
      const v = h('span.ob-dk-v');
      const pb = h('button.ob-play', {'aria-label':'استمع إلى '+it.t, onclick:()=>{
        if(playing && it.voices.includes(playing)){ M.stopSound(); return; }
        const id = it.voices[vi % it.voices.length]; vi++; v.textContent = voiceName(id); M.playSound(id);
      }}, M.ic('play'));
      btns[it.id] = {b:pb, v, it};
      const fq = it.freq ? M.seg([['once', 'مرة يوميًا'], ['h2', 'كل ساعتين'], ['h1', 'كل ساعة']], freqOf(it.id), val=>M.nfSet(it.id, FREQ[val](it.id))) : null;
      const fqBox = fq ? h('div.ob-dk-f', fq) : null; if(fqBox) fqBox.hidden = !M.nfOn(it.id);
      const c = h('div.ob-dk.ob-st'+(M.nfOn(it.id) ? '.on' : ''),
        h('div.ob-dk-r', h('span.ob-fi', {html:M.icon(it.ic)}), h('div.grow', h('b', it.t), h('small', it.d), v), pb,
          M.switchEl(M.nfOn(it.id), val=>{ c.classList.toggle('on', val); if(fqBox) fqBox.hidden = !val;
            if(!val) return M.nfSet(it.id, {on:false});
            M.nfSet(it.id, it.freq ? FREQ[freqOf(it.id)](it.id) : {on:true}); })),
        fqBox);
      return c;
    });
    return [...cards, h('p.ob-note.ob-st', 'التكرار من ٨ صباحًا إلى ١٠ مساءً، ويمكنك تغيير الأوقات والأصوات لاحقًا من «الإشعارات».')];
  };

  /* 6 notifications: writes the real keys (notifyIn, adhanTone, nf.pre_*, liveNotif) */
  pages.push(()=>{
    const allOn = ()=>PR5.every(k=>(M.cfg.notifyIn || {})[k]);
    const preOn = ()=>PR5.some(k=>M.nfOn('pre_'+k));
    const preOff = ()=>{ const o = M.nfGet('pre_fajr').off; return o != null ? o : 10; };
    const row = (ic, t, d, sw)=>h('div.ob-row.ob-st', h('span.ob-fi', {html:M.icon(ic)}), h('div.grow', h('b', t), h('small', d)), sw);
    const mins = M.seg([['5', M.n(5)+' د'], ['10', M.n(10)+' د'], ['15', M.n(15)+' د'], ['20', M.n(20)+' د']], String(preOff()), v=>PR5.forEach(k=>M.nfSet('pre_'+k, {off:+v})));
    const minsBox = h('div.ob-mins', h('div.ob-lab', 'قبل الصلاة بـ'), mins); minsBox.hidden = !preOn();
    const mode = ()=>!allOn() ? 'off' : M.cfg.adhanTone === false ? 'note' : 'adhan';
    const modes = h('div.ob3-modes.ob-st');
    const voice = h('button.ob3-voice', {onclick:()=>{
      const l = h('div.list');
      (M.ADHANS || []).forEach(([id, nm])=>l.append(h('button.item.ob3-vo' + ((M.cfg.adhan || 'ad_makkah') === id ? '.on' : ''), {onclick:()=>{ M.save('adhan', id); try{ M.playSound(id); }catch(e){} paintModes(); l.querySelectorAll('.ob3-vo').forEach(x=>x.classList.toggle('on', x === l.querySelector('[data-id="' + id + '"]'))); }, dataset:{id}}, h('span.ob3-rd'), h('div.grow.t', nm), M.ic('play'))));
      const sh = M.sheet({title:'صوت الأذان', content:l, onClose:()=>{ try{ M.stopSound(); }catch(e){} paintModes(); }});
    }});
    const MODES = [['off', 's:bell', 'معطّل', 'لا تنبيه عند دخول الوقت'], ['note', 't:notification', 'إشعار فقط', 'إشعار بنغمة الهاتف'], ['adhan', 's:mosque', 'الأذان', 'إشعار مع صوت الأذان']];
    const paintModes = ()=>{ const m = mode();
      modes.replaceChildren(...MODES.map(([k, ic, t, d])=>h('button.ob3-mode' + (m === k ? '.on' : ''), {onclick:()=>{
        const o = Object.assign({}, M.cfg.notifyIn); PR5.forEach(x=>o[x] = k !== 'off'); M.save('notifyIn', o); M.save('adhanTone', k === 'adhan'); paintModes(); M.haptic && M.haptic(8); }},
        h('span.ob-fi', {html:M.icon(ic)}), h('div.grow', h('b', t), h('small', d)), h('span.ob3-rd'))));
      const nm = ((M.ADHANS || []).find(a=>a[0] === (M.cfg.adhan || 'ad_makkah')) || [, 'الأذان'])[1];
      voice.replaceChildren(M.ic('volume'), h('span.grow', 'صوت الأذان'), h('b', nm), M.ic('fwd')); voice.hidden = m !== 'adhan'; };
    paintModes();
    return {el: h('div.ob-page', ...head('s:bell', 'التنبيهات والأذان', 'كلها متوقفة حتى تفعّل ما تريده الآن أو لاحقًا من «الإشعارات». يطلب النظام إذنك عند تفعيل أول تنبيه.'),
      modes, voice,
      h('div.ob-group.ob-st',
        row('bell', 'ينبّه باقتراب الصلاة', 'تذكير قبل دخول وقت كل صلاة', M.switchEl(preOn(), v=>{ PR5.forEach(k=>M.nfSet('pre_'+k, {on:v})); minsBox.hidden = !v; })),
        minsBox,
        row('t:notification', 'الصلاة القادمة في الإشعارات', 'إشعار دائم بالعدّ التنازلي', M.switchEl(!!M.cfg.liveNotif, v=>M.save('liveNotif', v)))),
      lab('أذكار بصوت مسجّل'), ...voicePart(),
      h('p.ob-note.ob-st', 'تجد بعدها اختيار المؤذن والأصوات وأوقات كل تنبيه في صفحة «الإشعارات».')),
      primary:'متابعة', onPrimary:()=>{ notifApply(); go(step + 1); }, second:null};
  });

  /* the Mushaf: how it is read, the reciter, the tafsir */
  pages.push(()=>{
    const sel = (list, key, label)=>h('select.field.ob-st', {'aria-label':label, onchange:e=>M.save(key, e.target.value)}, list.map(([v, n])=>h('option', {value:v, selected:v === M.cfg[key]}, n)));
    return {el: h('div.ob-page', ...head('s:mushaf', 'المصحف والتلاوة', 'طريقة القراءة والقارئ والتفسير. تتغيّر لاحقًا من داخل المصحف أو من الإعدادات.'),
      lab('طريقة القراءة'), h('div.ob-st', M.seg([['pages', 'صفحات المصحف'], ['scroll', 'التمرير الطولي']], M.cfg.readMode === 'scroll' ? 'scroll' : 'pages', v=>M.save('readMode', v))),
      lab('القارئ'), sel(M.RECITERS || [], 'reciter', 'القارئ'),
      lab('التفسير'), sel(M.TAFSIRS || [], 'tafsir', 'التفسير')), primary:'متابعة'};
  });

  /* 8 theme / skin with live preview */
  pages.push(()=>{
    const pv = h('div.ob-pv.ob-st');
    const paintPv = ()=>{ let nx = null; try{ nx = M.nextPrayer(); }catch(e){}
      pv.replaceChildren(h('div.ob-pv-h', h('span', M.fmtHijri ? M.fmtHijri(M.hijri(new Date())) : ''), h('i')),
        h('div.ob-pv-card', h('small', nx ? 'الصلاة القادمة: '+M.prayerLabel(nx.next.k) : ''), h('b.title-font', nx ? M.n(M.fmt(nx.next.t)) : ''), h('div.ob-pv-bar', h('i'))),
        h('div.ob-pv-row', h('i'), h('i'), h('i'), h('i'))); };
    paintPv(); const un = M.on('settings', paintPv); pageOff.push(un);
    const g = h('div.ob-skins.ob-st'); const sk = (id, l)=>{ const c = h('button.ob-opt'+(M.resolveSkin() === id ? '.on' : ''), {onclick:()=>{ M.save('skin', id); g.querySelectorAll('.ob-opt').forEach(x=>x.classList.toggle('on', x === c)); }}, h('b', l), h('span.ob-ck', {html:M.icon('check')})); return c; };
    g.append(sk('glass', 'Liquid Glass'), sk('material', 'Material You'));
    const sw = h('div.swatches.ob-st'); M.ACCENTS.forEach(([c, n])=>sw.append(h('button.swatch'+(M.cfg.accentSrc === 'user' && M.cfg.accent === c ? '.on' : ''), {'aria-label':n, style:'--c:'+c, onclick:function(){ M.save('accentSrc', 'user'); M.save('accent', c); sw.querySelectorAll('.swatch').forEach(x=>x.classList.remove('on')); this.classList.add('on'); }})));
    const icons = M.can('appIcon') ? h('div.ob-icrow.ob-st', ...Array.from({length:14}, (_, k)=>{ const i = k + 1;
      return h('button.ob-ic' + ((M.cfg.appIcon || 10) === i ? '.on' : ''), {'aria-label':'الأيقونة ' + M.n(i), onclick:function(){
        try{ window.Android && Android.setAppIcon && Android.setAppIcon(i); }catch(e){} try{ M.setIconAccent(i); }catch(e){}
        tint(i); this.parentNode.querySelectorAll('.ob-ic').forEach(x=>x.classList.toggle('on', x === this)); M.haptic && M.haptic(8); }}, h('img', {src:'img/icons/' + i + '.jpg', alt:'', decoding:'async'})); })) : null;
    return {el: h('div.ob-page', ...head('palette', 'اجعله تطبيقك', 'السمة واللون والخلفية، ويظهر التغيير فورًا.'), pv,
      lab('السمة'), h('div.ob-st', M.seg([['auto', 'تلقائي'], ['light', 'فاتح'], ['dark', 'داكن'], ['amoled', 'AMOLED']], M.cfg.theme, v=>M.save('theme', v))),
      lab('الشكل'), g, lab('اللون'), sw, icons ? lab('أيقونة التطبيق') : null, icons,
      lab('الخلفية'), h('div.ob-st', M.seg([['sky', 'سماء متحركة'], ['aurora', 'أورورا'], ['none', 'سادة']], ['sky', 'aurora', 'none'].includes(M.cfg.bg) ? M.cfg.bg : 'sky', v=>M.save('bg', v))),
      h('div.ob-row.ob-st', h('span.ob-fi', {html:M.icon('t:bolt')}), h('div.grow', h('b', 'حركة الخلفية'), h('small', 'السحاب والنجوم يتحركان بهدوء؛ أوقفه لتوفير البطارية')), M.switchEl(M.cfg.bgMove !== false, v=>M.save('bgMove', v)))), primary:'متابعة'};
  });

  /* 7b the home screen: the shortcuts shown there and in the floating circle */
  pages.push(()=>{
    const all = (M.SECTIONS || []).filter(x=>!['settings', 'look', 'navbar_cfg', 'health', 'v2_security', 'notifs', 'tour', 'search'].includes(x[0]));
    const sel = (M.shortcuts ? M.shortcuts() : []).slice();
    const count = h('span.ob-cnt');
    const grid = h('div.ob-pick.ob-st');
    const paint = ()=>{ count.textContent = M.n(sel.length) + ' / ' + M.n(8);
      grid.querySelectorAll('.ob-pk').forEach(b=>{ const on = sel.includes(b.dataset.id); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); };
    all.forEach(x=>grid.append(h('button.ob-pk', {dataset:{id:x[0]}, onclick:()=>{
      const i = sel.indexOf(x[0]);
      if(i >= 0) sel.splice(i, 1); else { if(sel.length >= 12){ M.toast('اختر ١٢ قسمًا على الأكثر'); return; } sel.push(x[0]); }
      M.save('shortcuts', sel.slice()); paint(); M.haptic && M.haptic(6);
    }}, h('span.ob-pk-i', {html:M.icon(x[2])}), h('span.ob-pk-t', x[1]), h('span.ob-ck', {html:M.icon('check')}))));
    paint();
    return {el: h('div.ob-page', ...head('s:grid', 'اختصاراتك', 'اختر الأقسام التي تستخدمها كثيرًا؛ تظهر في الرئيسية وفي الدائرة العائمة.'),
      h('div.ob-lab.ob-st.ob-lab-row', h('span', 'اختياراتك'), count), grid), primary:'متابعة'};
  });

  /* the last page: what was set, and the ways on */
  pages.push(()=>{
    const nOn = PR5.filter(k=>(M.cfg.notifyIn || {})[k]).length;
    const rec = ((M.RECITERS || []).find(r=>r[0] === M.cfg.reciter) || [, 'الافتراضي'])[1];
    const lines = [['pin', 'موقعك: ' + (M.cfg.loc ? M.location().name : 'لم يُحدَّد — تختاره من «الصلاة»')],
      ['s:bell', nOn ? (M.cfg.adhanTone === false ? 'إشعار عند دخول كل صلاة' : 'الأذان عند دخول كل صلاة') : 'التنبيهات متوقفة — تفعّلها من «الإشعارات»'],
      ['s:mushaf', 'القارئ: ' + rec], ['s:grid', 'اختصاراتك: ' + M.n((M.shortcuts ? M.shortcuts() : []).length) + ' في الرئيسية']];
    const el = h('div.ob-page.ob-done',
      h('div.ob-done-ck.ob-st', {html:M.icon('check')}),
      h('h1.ob-h.title-font.ob-st', 'كل شيء جاهز'),
      h('p.ob-p.ob-st', 'تقبّل الله منك. هذه اختياراتك، وتغيّرها متى شئت من الإعدادات.'),
      h('div.ob-sum.ob-st', ...lines.map(([ic, t])=>h('div.ob-sum-r', h('span', {html:M.icon(ic)}), h('span.grow', t)))));
    return {el, primary:'جولة سريعة في التطبيق', onPrimary:()=>finish(true), second:'ادخل إلى التطبيق مباشرة', onSecond:()=>finish(false), noSkip:true, night:true};
  });

  function draw(animate){
    pageOff.forEach(f=>f()); pageOff = [];
    const P = pages[step]();
    const pg = P.el; pg.classList.add('ob-page-in'); pg.dataset.dir = dir;
    if(!animate || reduced()) pg.classList.add('ob-noanim');
    stage.replaceChildren(pg); stage.scrollTop = 0; pg.scrollTop = 0;
    // the welcome and the last page stand alone, on the night ground; the steps between show their name and one bar
    const mid = pages.length - 2, inMid = step > 0 && step < pages.length - 1;
    root.classList.toggle('ob-night', !!P.night); root.classList.toggle('ob-steps', inMid);
    ttl.replaceChildren(...(inMid ? [h('b', NAMES[step - 1] || ''), h('small', M.n(step) + ' من ' + M.n(mid))] : []));
    const pctV = Math.round(Math.max(0, step) / Math.max(1, mid) * 100);
    barW.replaceChildren(h('i', {style:'width:' + Math.min(100, pctV) + '%'}));
    barW.setAttribute('aria-valuenow', pctV); barW.setAttribute('aria-label', 'الخطوة '+M.n(Math.max(1, step))+' من '+M.n(mid));
    back.style.visibility = step > 0 ? 'visible' : 'hidden';
    skipB.style.visibility = (P.noSkip || P.lockUntilDone) ? 'hidden' : 'visible';
    pg.querySelectorAll('.ob-st').forEach((e, i)=>e.style.setProperty('--i', Math.min(i, 9)));
    foot.replaceChildren();
    const pb = h('button.btn.block.ob-go', {onclick:()=>{ if(pb.disabled) return; if(P.onPrimary) P.onPrimary(); else go(step + 1); }}, P.primary || 'التالي');
    foot.append(pb);
    if(P.second) foot.append(h('button.btn.ghost.block.ob-sec', {onclick:P.onSecond}, P.second));
    foot.append(h('div.ob-legal', h('a', {role:'button', tabindex:0, onclick:()=>M.openSub('about')}, 'الشروط'), ' • ', h('a', {role:'button', tabindex:0, onclick:()=>M.openSub('about')}, 'الخصوصية')));
    if(P.lockUntilDone){ pb.disabled = true; busy = true; P.run(()=>{ pb.disabled = false; busy = false; }).catch(e=>{ console.error(e); pb.disabled = false; busy = false; }); pageOff.push(()=>{ busy = false; }); }
  }
  let resume = 0; try{ resume = +M.store.get('onbResume', 0) || 0; }catch(e){}
  if(resume > 0 && resume < pages.length && !upd){ step = resume; M.store.del && M.store.del('onbResume'); }
  draw(false);
  return view;
}
})();
