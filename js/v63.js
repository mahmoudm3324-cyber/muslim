/* ===== 6.3: «أذكار الأحبة» (people, relations, authentic duas, share as picture or text), «أذكار بأصوات القرّاء», and the kids' videos ===== */
(function(){
const h = M.h || window.h;
const J = {}; const load = async f=>J[f] || (J[f] = await (await fetch('data/'+f+'.json')).json());
const gOk = g=>/^(صحيح|حسن|قرآن)/.test(g || '');
const log = k=>{ try{ const L = M.store.get('actlog', {}), d = L[M.dkey()] || (L[M.dkey()] = {}); d[k] = (d[k] || 0) + 1; const ks = Object.keys(L).sort(); while(ks.length > 120) delete L[ks.shift()]; M.store.set('actlog', L); }catch(e){} };
M.actLog = log;

/* ---- loved ones ---- */
const REL = [['parents', 'والد/والدة'], ['spouse', 'زوج/زوجة'], ['children', 'ابن/ابنة'], ['friends', 'أخ/صديق'], ['relatives', 'قريب'], ['sick', 'مريض'], ['departed', 'متوفّى'], ['travel', 'مسافر']];
const fill = (t, n, f)=>t.replace(/\{n\}/g, n).replace(/\{له\}/g, f ? 'لَهَا' : 'لَهُ').replace(/\{عنه\}/g, f ? 'عَنْهَا' : 'عَنْهُ').replace(/\{ه\}/g, f ? 'هَا' : 'هُ');
const people = ()=>(M.store.get('loved', []) || []).map(x=>typeof x === 'string' ? {name:x, rel:'friends', f:0} : x).filter(x=>x && x.name);
M.openLoved = function(){
  M.openView({id:'loved', title:'أذكار الأحبة', build:async b=>{
    const D = (await load('loved-duas')).groups;
    const body = h('div'); b.append(body);
    let rel = 'parents', fem = 0;
    const showGroup = (id, p)=>{
      const gr = D.find(x=>x.id === id); body.replaceChildren();
      body.append(h('div.row-flex', {style:'margin-bottom:8px'}, h('button.chip', {onclick:home}, M.ic('back'), 'رجوع'), h('div.bold.title-font.grow', p ? 'دعاء لـ'+p.name : gr.title)), h('div.small.muted', {style:'margin-bottom:10px'}, gr.intro));
      gr.duas.forEach(d=>{
        const t = fill(d[0], p ? p.name : 'من أحب', p ? p.f : fem), src = d[1], gr2 = d[2];
        const share = (p ? 'دعاء لـ'+p.name+'\n\n' : '')+t+'\n\n['+src+(gr2 ? ' — '+gr2 : '')+']';
        body.append(h('div.dua-card', h('div.tx.qfont', {style:'font-size:1.1rem;line-height:2.1'}, t),
          h('div.row-flex', {style:'flex-wrap:wrap;gap:6px;margin:8px 0'}, h('span.badge.gold', src), gr2 ? h('span.badge'+(gOk(gr2) ? '.ok' : ''), gr2) : ''),
          h('div.row-flex', h('button.icon-btn.tonal', {onclick:()=>{ (M.copy || navigator.clipboard.writeText.bind(navigator.clipboard))(share); M.toast('تم النسخ'); }}, M.ic('copy')),
            h('button.icon-btn.tonal', {onclick:()=>M.share(share)}, M.ic('share')), h('div.grow'), h('button.btn.tonal.sm', {onclick:()=>{ log('d'); M.toast('تقبّل الله'); }}, M.ic('heart'), 'آمين'))));
      });
    };
    function home(){
      body.replaceChildren();
      const inp = h('input.field', {placeholder:'الاسم'});
      const relRow = h('div.row-flex', {style:'flex-wrap:wrap;gap:8px;margin:8px 0'}), sexRow = h('div.row-flex', {style:'gap:8px'});
      const paintChips = ()=>{ relRow.replaceChildren(...REL.map(([id, t])=>h('button.chip'+(rel === id ? '.on' : ''), {onclick:()=>{ rel = id; paintChips(); }}, t)));
        sexRow.replaceChildren(h('button.chip'+(!fem ? '.on' : ''), {onclick:()=>{ fem = 0; paintChips(); }}, 'ذكر'), h('button.chip'+(fem ? '.on' : ''), {onclick:()=>{ fem = 1; paintChips(); }}, 'أنثى')); };
      paintChips();
      const list = people();
      body.append(h('div.card.pad.small.muted', 'أضف من تحب واختر صلته بك، فيظهر لك دعاء مأثور بمصدره ودرجته يناسبه، وتشاركه معه بصورة أو نص. وتصفّح أدعية كل فئة أدناه.'));
      if(list.length){ body.append(h('div.bold', {style:'margin:12px 0 6px'}, 'أحبّتي'));
        list.forEach((p, k)=>body.append(h('div.card.pad.row-flex', {onclick:()=>showGroup(p.rel, p)}, h('div.grow', h('div.bold', p.name), h('div.small.muted', (REL.find(x=>x[0] === p.rel) || [0, ''])[1])),
          h('button.icon-btn', {onclick:e=>{ e.stopPropagation(); const a = people(); a.splice(k, 1); M.store.set('loved', a); home(); }}, M.ic('trash'))))); }
      body.append(h('div.bold', {style:'margin:14px 0 6px'}, 'إضافة شخص عزيز'), inp, relRow, sexRow,
        h('button.btn.block', {style:'margin:10px 0', onclick:()=>{ const v = inp.value.trim(); if(!v){ inp.focus(); return M.toast('اكتب الاسم أولًا'); } const a = people(); a.push({name:v, rel, f:fem}); M.store.set('loved', a); M.toast('أُضيف '+v); home(); }}, M.ic('plus'), 'إضافة'),
        h('div.bold', {style:'margin:14px 0 6px'}, 'أدعية حسب الفئة'));
      D.forEach(gr=>body.append(h('div.card.pad.row-flex', {onclick:()=>showGroup(gr.id)}, h('div.grow', h('div.bold', gr.title), h('div.small.muted', M.cnt(gr.duas.length, 'دعاء'))), M.ic('fwd'))));
    }
    home();
  }});
};

/* ---- adhkar in readers' voices ---- */
M.openAdhkarAudio = function(){
  M.openView({id:'adhkar-audio', title:'أذكار بأصوات القرّاء', build:async b=>{
    const items = (await load('adhkar-audio')).items; const a = new Audio(); a.preload = 'none'; let cur = null, kind = '';
    const list = h('div'); const chips = h('div.row-flex', {style:'gap:8px;margin:8px 0'});
    const paint = ()=>{
      chips.replaceChildren(...[['', 'الكل'], ['morning', 'الصباح'], ['evening', 'المساء']].map(([k, t])=>h('button.chip'+(kind === k ? '.on' : ''), {onclick:()=>{ kind = k; paint(); }}, t)));
      list.replaceChildren(...items.filter(x=>!kind || x.kind === kind || x.kind === 'both').map(x=>h('div.card.pad.row-flex',
        h('div.grow', h('div.bold', x.title+' — '+x.by), h('div.small.muted', M.n(Math.round(x.sec / 60))+' د • '+M.n(x.mb)+' م.ب')),
        h('a.icon-btn.tonal', {href:x.url, target:'_blank', rel:'noopener', download:'', title:'تنزيل'}, M.ic('download')),
        h('button.icon-btn', {onclick:()=>{ if(cur === x.id && !a.paused){ a.pause(); cur = null; } else { a.src = x.url; a.play().catch(()=>M.toast('تعذّر التشغيل')); cur = x.id; log('a'); } paint(); }}, M.ic(cur === x.id && !a.paused ? 'pause' : 'play')))));
    };
    a.addEventListener('ended', ()=>{ cur = null; paint(); });
    b.append(h('div.card.pad.small.muted', 'أذكار الصباح والمساء بأصوات عدة قرّاء. استمع أو نزّل التسجيل. الملفات من أرشيف الإنترنت (archive.org) ومحفوظة لأصحابها.'), chips, list); paint();
    const v = b.closest('.view'); if(v) v.addEventListener('remove', ()=>a.pause());
  }});
};
if(M.addSection) M.addSection({id:'adhkaraudio', title:'أذكار بأصوات القرّاء', icon:'s:beads', group:'الصوتيات والبث', fn:()=>M.openAdhkarAudio()});

/* ---- kids' videos ---- */
M.kidsVideos = async function(o){
  const c = o.content; c.append(o.back('فيديوهات تعليمية'), h('div.small.muted', {style:'margin-bottom:8px'}, 'اختر مع والديك. الفيديوهات تُفتح في يوتيوب وهي لأصحاب القنوات.'));
  const secs = (await load('kids-videos')).sections;
  secs.forEach(s=>{ c.append(h('div.bold', {style:'margin:12px 0 6px'}, s.title));
    s.videos.forEach(v=>c.append(h('div.card.pad.row-flex', {onclick:()=>M.openLink(v.url)}, h('div.grow', h('div.bold', v.title), h('div.small.muted', v.channel)), M.ic('play')))); });
};
})();
