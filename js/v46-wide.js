/* 4.6 wide screens and curved edges.
   1. A tablet on its side (or a computer window that is wider than tall) gets a two-column page: the cards of the home and
      prayer screens and the groups of «المزيد» are laid out like a board — each card goes under the shorter column, in order.
      Turning the device animates every card from where it was to where it now sits.
   2. Curved (waterfall) screens: a soft light runs along both bent edges when the app opens and at the adhan — an edge
      light, with its own switch in «الأداء والحركة». */
(function(){
  'use strict';
  const root = document.documentElement;
  const WIDE = matchMedia('(min-width: 980px) and (min-aspect-ratio: 5/4)');
  const ROW = 4;                                   // grid row unit (px): the board is measured in these
  const GAP = 14;                                  // space under a card
  const FULL = '.page-top,.he-bar,.prayer-hero,.home-top,.catgrid,.mr-hero,.mr-jump,.mr-tip,.adx-wrap,.hero2,.ch-hero,.dl-hero,.dl-quick,.dl-coll,.dl-needs,.dr-hero,.qz-hero,.qz-grid,.kh-plans,.rel,.seg,.tabs2,.guide-intro,.pops-hero,.cal-hero,.dd-card,.btn.block,.ch-empty,.ch-empty+.ch-foot,.wb>.row-flex:first-child,.wb-full';  // across both columns
  const BOARDS = '#screen-home,#screen-prayer,#screen-adhkar,#screen-more .mr-box';
  const calm = ()=>M.cfg.anim === false || matchMedia('(prefers-reduced-motion: reduce)').matches;

  const placed = new WeakMap();                    // element -> {c, r, n} last placement
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(es=>es.forEach(e=>{ const b = e.target.closest('.wb') || e.target.closest(BOARDS), up = e.target.parentElement && e.target.parentElement.closest('.wb'); if(b) soon(b); if(up && up !== b) soon(up); })) : null;
  const mo = typeof MutationObserver === 'function' ? new MutationObserver(ms=>ms.forEach(m=>{ const b = m.target.closest && (m.target.closest('.wb') || m.target.closest(BOARDS)); if(b) soon(b); })) : null;
  const watched = new WeakSet(), pending = new Set();
  let raf = 0;
  function soon(b){ pending.add(b); if(!raf) raf = requestAnimationFrame(()=>{ raf = 0; const l = [...pending]; pending.clear(); l.forEach(x=>lay(x)); }); }

  const shown = e=>{ const cs = getComputedStyle(e); return cs.display !== 'none' && cs.position !== 'absolute' && cs.position !== 'fixed'; };
  /* a heading travels with what follows it */
  const isHead = e=>e.matches('.section-h,.ad-head,.ad-hint,.dl-sh,.dr-sh,.pr-h');
  /* a small note belongs to the card above it */
  const isNote = e=>e.matches('.tiny.muted,.ch-foot,.qz-note,.cal-leg') && !e.querySelector('button,input');

  function lay(b){
    if(!root.hasAttribute('data-wide') || !b.isConnected || !b.offsetWidth) return;
    const kids = [...b.children].filter(shown);
    const cols = colsFor(b), colH = new Array(cols).fill(0);
    if(b.style.getPropertyValue('--wb') !== String(cols)) b.style.setProperty('--wb', cols);
    const set = !!b.closest('[id^=view-settings-]');   // a settings page: a heading keeps all its controls beside it
    const even = b.matches('#screen-home,#screen-prayer,.mr-box') && !root.classList.contains('home-editing');   // 6.9.1: columns that end on one line
    if(even) kids.forEach(e=>{ if(e.dataset.wbh){ e.style.minHeight = ''; delete e.dataset.wbh; } });   // the cards' own heights first
    const plan = even ? balance(b, kids, cols) : null;
    let seg = [];                                  // the cards since the last one across the page
    const flush = ()=>{ if(even && seg.length) level(seg, colH); seg = []; };
    let prev = 0;                                  // the column of the card before (0: it was across all of them)
    for(let i = 0; i < kids.length; i++){
      const grp = [kids[i]];
      if(set && isHead(grp[0])) while(i + 1 < kids.length && !isHead(kids[i + 1])) grp.push(kids[++i]);
      else while((isHead(grp[grp.length - 1]) || (set && grp[grp.length - 1].matches('.seg') && isNote(kids[i + 1] || b))) && i + 1 < kids.length) grp.push(kids[++i]);
      const full = kids.length === 1 || (!set && grp.some(e=>e.matches(FULL)));
      const low = colH.reduce((m, x, k)=>x < colH[m] - 2 ? k : m, 0);   // the shortest column, the first of equals
      if(full) flush();
      const c = full ? 0 : isNote(grp[0]) && prev ? prev : plan && plan.has(grp[0]) ? plan.get(grp[0]) + 1 : low + 1;
      if(!full) seg.push({grp, c});
      let r = full ? Math.max(...colH) : colH[c - 1];
      grp.forEach((e, k)=>{
        const hgt = e.offsetHeight, last = k === grp.length - 1;   // the laid-out height: an entrance animation's scale must not count
        const n = Math.max(1, Math.ceil((hgt + (last ? GAP : 8)) / ROW));
        const p = placed.get(e);
        if(!p || p.c !== c || p.r !== r || p.n !== n){
          e.style.gridColumn = full ? '1 / -1' : String(c);
          e.style.gridRow = (r + 1) + ' / span ' + n;
          placed.set(e, {c, r, n});
        }
        r += n;
      });
      if(full) colH.fill(r); else colH[c - 1] = r;
      prev = c;
      grp.forEach(e=>{ if(ro && !watched.has(e)){ watched.add(e); ro.observe(e); } });
    }
    flush();
  }
  /* which column each card goes in so that the columns come out as even as they can; order is kept inside a column. The choice
     holds until the cards themselves change, or a hand has touched the page: a card that opens must not send its neighbours away */
  const plans = new WeakMap(); let touched = 0;
  ['pointerdown', 'keydown'].forEach(t=>window.addEventListener(t, ()=>{ touched = Date.now(); }, {capture:true, passive:true}));
  function balance(b, kids, cols){
    const old = plans.get(b), names = kids.map(e=>[...e.classList].slice(0, 3).join('.')).join(' '), same = old && old.cols === cols && old.names === names;   // by name: the page is often drawn again with the same cards
    if(same && (touched > old.at || Date.now() - old.at > 6000)) return new Map([...old.at0].map(([i, c])=>[kids[i], c]));
    const map = new Map(); let seg = [];
    const done = ()=>{
      const n = seg.length; if(!n) return;
      const col = [], sum = new Array(cols).fill(0);
      seg.forEach((s, i)=>{ const c = sum.indexOf(Math.min(...sum)); col[i] = c; sum[c] += s.h; });
      const cost = ()=>sum.reduce((a, x)=>a + x * x, 0);
      for(let turn = 0, better = true; better && turn < 30; turn++){
        better = false; const now = cost(); let best = now - 1, act = null;
        for(let i = 1; i < n; i++){
          for(let c = 0; c < cols; c++) if(c !== col[i]){ const a = col[i]; sum[a] -= seg[i].h; sum[c] += seg[i].h; const v = cost(); sum[a] += seg[i].h; sum[c] -= seg[i].h; if(v < best){ best = v; act = [[i, c]]; } }
          for(let j = i + 1; j < n; j++) if(col[i] !== col[j]){ const d = seg[i].h - seg[j].h, a = col[i], c = col[j]; sum[a] -= d; sum[c] += d; const v = cost(); sum[a] += d; sum[c] -= d; if(v < best){ best = v; act = [[i, c], [j, a]]; } }
        }
        if(act){ act.forEach(([i, c])=>{ sum[col[i]] -= seg[i].h; col[i] = c; sum[c] += seg[i].h; }); better = true; }
      }
      seg.forEach((s, i)=>map.set(s.e, col[i])); seg = [];
    };
    for(let i = 0; i < kids.length; i++){
      const grp = [kids[i]]; while(isHead(grp[grp.length - 1]) && i + 1 < kids.length) grp.push(kids[++i]);
      if(grp.some(e=>e.matches(FULL))){ done(); continue; }
      const hgt = grp.reduce((a, e)=>a + e.offsetHeight + GAP, 0);
      if(isNote(grp[0]) && seg.length) seg[seg.length - 1].h += hgt; else seg.push({e:grp[0], h:hgt});
    }
    done();
    plans.set(b, {names, cols, at0:[...map].map(([e, c])=>[kids.indexOf(e), c]), at:same ? old.at : Date.now()});
    return map;
  }
  /* the shorter columns grow to the longest one: what is missing is shared among their cards, a little each */
  function level(seg, colH){
    const end = Math.max(...colH);
    colH.forEach((x, k)=>{
      const mine = seg.filter(s=>s.c === k + 1); let miss = end - x; if(!mine.length || miss < 1) return;
      const cards = mine.map(s=>s.grp[s.grp.length - 1]), nat = cards.map(e=>e.offsetHeight), all = nat.reduce((a, v)=>a + v, 0);
      let shift = 0;
      mine.forEach((s, i)=>{
        const add = i === mine.length - 1 ? miss : Math.min(miss, Math.round((end - x) * nat[i] / all)), e = cards[i]; miss -= add;
        s.grp.forEach(g=>{
          const p = placed.get(g), r = p.r + shift, n = p.n + (g === e ? add : 0);
          g.style.gridRow = (r + 1) + ' / span ' + n; placed.set(g, {c:p.c, r, n});
        });
        if(add){ e.style.minHeight = (nat[i] + add * ROW) + 'px'; e.dataset.wbh = '1'; }
        shift += add;
      });
      colH[k] = end;
    });
  }
  /* two columns, three where there is room for them */
  const colsFor = b=>b.clientWidth - (parseFloat(getComputedStyle(b).paddingLeft) || 0) - (parseFloat(getComputedStyle(b).paddingRight) || 0) >= 1360 ? 3 : 2;
  /* a page of its own as a board (js/v65-wide.js) */
  M.wideBoard = b=>{
    b.classList.add('wb');
    if(!watched.has(b)){ watched.add(b); ro && ro.observe(b); mo && mo.observe(b, {childList:true}); }
    lay(b);
  };
  function attach(){
    document.querySelectorAll(BOARDS).forEach(b=>{
      b.classList.add('wb');
      if(!watched.has(b)){ watched.add(b); ro && ro.observe(b); mo && mo.observe(b, {childList:true}); }
      lay(b);
    });
  }
  function detach(){
    document.querySelectorAll('.wb').forEach(b=>{
      b.classList.remove('wb');
      [...b.children].forEach(e=>{ if(e.dataset.wbh){ e.style.minHeight = ''; delete e.dataset.wbh; } e.style.gridColumn = ''; e.style.gridRow = ''; placed.delete(e); });
    });
  }

  /* FLIP: note where each card is, change the layout, then let each card travel from there */
  function flip(change){
    const sc = document.querySelector('.screen.active');
    const els = sc && !calm() ? [...sc.querySelectorAll(':scope > *, .mr-box > *')].filter(e=>e.offsetParent) : [];
    const before = new Map(els.map(e=>[e, e.getBoundingClientRect()]));
    change();
    els.forEach((e, i)=>{
      const a = before.get(e), z = e.getBoundingClientRect();
      if(!z.width || !a.width) return;
      const dx = a.left - z.left, dy = a.top - z.top, sx = a.width / z.width;
      if(Math.abs(dx) < 2 && Math.abs(dy) < 2 && Math.abs(sx - 1) < .02) return;
      if(z.bottom < -200 || z.top > innerHeight + 200) return;   // off screen: no work
      try{
        e.animate([{transformOrigin:'top right', transform:'translate(' + dx + 'px,' + dy + 'px) scaleX(' + sx.toFixed(3) + ')'},
                   {transformOrigin:'top right', transform:'none'}],
                  {duration:520, delay:Math.min(i, 8) * 18, easing:'cubic-bezier(.2,.8,.2,1)', fill:'backwards'});
      }catch(_){}
    });
  }

  function apply(animate){
    const on = WIDE.matches && M.cfg.wideBoard !== false;
    if(on === root.hasAttribute('data-wide')){ if(on) attach(); return; }
    const go = ()=>{ if(on){ root.setAttribute('data-wide', ''); attach(); } else { root.removeAttribute('data-wide'); detach(); } };
    animate ? flip(go) : go();
  }
  M.applyWide = apply;
  (WIDE.addEventListener ? WIDE.addEventListener('change', ()=>apply(true)) : WIDE.addListener(()=>apply(true)));
  M.on && M.on('settings', k=>{ if(k === 'wideBoard') apply(true); if(k === 'edgeGlow' || k === 'edge') setTimeout(()=>edge.test(), 400); });
  /* screens are drawn again when data changes: pick the new cards up */
  const again = typeof MutationObserver === 'function' ? new MutationObserver(()=>{ if(root.hasAttribute('data-wide')) attach(); }) : null;
  function watchScreens(){ if(again) document.querySelectorAll('.screen').forEach(s=>again.observe(s, {childList:true})); }
  M.on && M.on('tab', ()=>{ if(root.hasAttribute('data-wide')) requestAnimationFrame(attach); });

  /* ---- 2. the edge light for curved screens ---- */
  const edge = (()=>{
    let last = 0;
    const curved = ()=>{ const cs = getComputedStyle(root); return (parseFloat(cs.getPropertyValue('--edge-l')) || 0) + (parseFloat(cs.getPropertyValue('--edge-r')) || 0) > 0; };
    const allowed = ()=>M.cfg.edgeGlow === true && curved() && !calm() && document.visibilityState === 'visible';
    function play(strong){
      if(!allowed()) return;
      const now = Date.now(); if(now - last < 4000) return; last = now;
      const el = document.createElement('div');
      el.className = 'edge-light' + (strong ? ' strong' : '');
      el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<i class="el-l"></i><i class="el-r"></i>';
      document.body.appendChild(el);
      setTimeout(()=>el.remove(), strong ? 3400 : 2000);
    }
    return {play, test:()=>{ last = 0; play(true); }};
  })();
  M.edgeLight = edge;
  /* on opening, on coming back after a while, and at the adhan */
  let hiddenAt = 0;
  document.addEventListener('visibilitychange', ()=>{ if(document.hidden) hiddenAt = Date.now(); else if(hiddenAt && Date.now() - hiddenAt > 60000) setTimeout(()=>edge.play(false), 250); });
  /* the adhan: a stronger light when a prayer time comes in while the app is open */
  let seen = '';
  setInterval(()=>{
    try{
      const n = M.nextPrayer(), pv = n.prev, k = pv.k + '@' + +pv.t;
      if(seen && k !== seen && pv.k !== 'sunrise' && Date.now() - pv.t < 90000) edge.play(true);
      seen = k;
    }catch(_){}
  }, 20000);

  function boot(){ watchScreens(); apply(false); setTimeout(()=>edge.play(false), 900); }
  if(window.M && M.cfg) (document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot());
})();
