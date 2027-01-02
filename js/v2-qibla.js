/* v2 module: qibla — compass + heading-up street map in one screen with a segmented switch */
(function(){
const M = window.M, h = M.h;
if(!M || !h) return;
const K = {lat:21.4225, lng:39.8262}, R = Math.PI / 180;
const oldQibla = M.openQibla, oldMap = M.openQiblaMap;

/* ---------- maths ---------- */
const norm = a=>((a % 360) + 360) % 360;
const delta = (a, b)=>((b - a) % 360 + 540) % 360 - 180;           // shortest signed path a -> b
const bearing = (la, ln, lb, lc)=>{ const p1 = la * R, p2 = lb * R, dl = (lc - ln) * R; return norm(Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / R); };
const distKm = (la, ln, lb, lc)=>{ const dl = (lb - la) * R, dn = (lc - ln) * R, x = Math.sin(dl / 2) ** 2 + Math.cos(la * R) * Math.cos(lb * R) * Math.sin(dn / 2) ** 2; return 12742 * Math.asin(Math.min(1, Math.sqrt(x))); };
const fmtInt = n=>M.fmtInt ? M.fmtInt(n) : M.n(Math.round(n));
const deg = n=>M.n(Math.round(n)) + '°';
const CARD = ['الشمال', 'الشمال الشرقي', 'الشرق', 'الجنوب الشرقي', 'الجنوب', 'الجنوب الغربي', 'الغرب', 'الشمال الغربي'];
const cardinal = a=>CARD[Math.round(norm(a) / 45) % 8];
const greatCircle = (la, ln)=>{
  const a = [la * R, ln * R], b = [K.lat * R, K.lng * R];
  const d = Math.acos(Math.max(-1, Math.min(1, Math.sin(a[0]) * Math.sin(b[0]) + Math.cos(a[0]) * Math.cos(b[0]) * Math.cos(b[1] - a[1]))));
  const pts = []; let prev = ln;
  for(let i = 0; i <= 80; i++){
    const f = i / 80; let lat, lng;
    if(d < 1e-6){ lat = K.lat; lng = K.lng; } else {
      const A = Math.sin((1 - f) * d) / Math.sin(d), B = Math.sin(f * d) / Math.sin(d);
      const x = A * Math.cos(a[0]) * Math.cos(a[1]) + B * Math.cos(b[0]) * Math.cos(b[1]), y = A * Math.cos(a[0]) * Math.sin(a[1]) + B * Math.cos(b[0]) * Math.sin(b[1]), z = A * Math.sin(a[0]) + B * Math.sin(b[0]);
      lat = Math.atan2(z, Math.hypot(x, y)) / R; lng = Math.atan2(y, x) / R;
    }
    while(lng - prev > 180) lng -= 360; while(lng - prev < -180) lng += 360; prev = lng; pts.push([lat, lng]);
  }
  return pts;
};
const ICONS = {
  locate:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>',
  headup:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M12 3l6 16-6-4-6 4z"/></svg>',
  northup:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 6v6M9.5 8.5L12 6l2.5 2.5"/></svg>',
  fit:'<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  warn:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/></svg>',
  route:'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4v13M4 7l3-3 3 3M17 20V7M14 17l3 3 3-3"/></svg>'
};
const ico = k=>h('span.qb-i', {html:ICONS[k]});


/* ---------- 3.11 the ring dial (card on the prayer screen + the qibla screen) ----------
   A ring with degrees, the four directions outside it and the Kaaba on it; the ring turns with the phone. A white fan grows from
   the top (where the phone points) to the Kaaba: turn until it closes. The arrow in the middle is the phone. */
let RN = 0;
function ringDial(qd){
  const gid = 'qrFanG' + (++RN);
  /* measured on the reference: band 0.646–1 of the outer radius, labels at 0.73, ticks on the outer edge, letters at 1.13,
     the fan inside the band's hole (0.39–0.646), the Kaaba badge outside at 1.19, dashed cross and the white arrow fixed */
  const C = 500, RO = 330, RI = RO * .646, RL = RO * .735, RF = RO * .39, RB = RO * 1.2, RC = RO * 1.14;
  const P = (a, r)=>[C + r * Math.sin(a * Math.PI / 180), C - r * Math.cos(a * Math.PI / 180)];
  let ticks = '';
  for(let a = 0; a < 360; a += 5){
    const major = a % 30 === 15, mid = a % 15 === 0 && !major;
    if(a % 30 === 0) continue;   // where a label sits the edge stays clear
    const r1 = RO - 8, r0 = major ? RO - 64 : mid ? RO - 30 : RO - 22;
    const [x0, y0] = P(a, r0), [x1, y1] = P(a, r1);
    ticks += '<line x1="' + x0.toFixed(1) + '" y1="' + y0.toFixed(1) + '" x2="' + x1.toFixed(1) + '" y2="' + y1.toFixed(1) + '" class="qr-t' + (major ? ' M' : '') + '"/>';
  }
  let labels = '';
  for(let a = 0; a < 360; a += 30){
    const big = a % 90 === 0;
    labels += '<text x="' + C + '" y="' + (C - RL + (big ? 14 : 11)) + '" class="qr-deg' + (big ? ' B' : '') + '" text-anchor="middle" transform="rotate(' + a + ' ' + C + ' ' + C + ')">' + a + '°</text>';
  }
  // the letters keep the dial's own upright (as on the reference), they are not turned along the ring like the degrees
  const card = [['N', 0], ['E', 90], ['S', 180], ['W', 270]].map(([c, a])=>{ const [x, y] = P(a, RC); return '<text x="' + x.toFixed(1) + '" y="' + (y + 16).toFixed(1) + '" class="qr-cd" text-anchor="middle">' + c + '</text>'; }).join('');
  const kaaba = '<g class="qr-k"><line x1="' + C + '" y1="' + (C - RI) + '" x2="' + C + '" y2="' + (C - RB + 48) + '" class="qr-kl"/>' +
    '<g transform="translate(' + C + ' ' + (C - RB) + ')"><g class="qr-kb"><circle r="48" class="qr-kc"/>' +
    '<path d="M-21 -13 L0 -21 L21 -13 L21 17 L0 25 L-21 17 Z" class="qr-kx"/><path d="M-21 -13 L0 -5 L21 -13 L0 -21 Z" class="qr-ktop"/><path d="M-21 -5 L0 3 L21 -5 L21 -1 L0 7 L-21 -1 Z" class="qr-kg"/><path d="M0 -5 L0 25" class="qr-kedge"/></g></g></g>';
  const el = h('div.qr', {html:
    '<svg viewBox="40 40 920 920" class="qr-svg"><defs><linearGradient id="' + gid + '" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="1" y2="0"><stop offset="0" style="stop-color:var(--qr-fanc,#fff);stop-opacity:.08"/><stop offset="1" style="stop-color:var(--qr-fanc,#fff);stop-opacity:var(--qr-fano,.97)"/></linearGradient></defs>' +
    '<g class="qr-dial"><circle cx="' + C + '" cy="' + C + '" r="' + ((RO + RI) / 2) + '" class="qr-band" stroke-width="' + (RO - RI) + '"/>' + ticks + labels + card + kaaba + '</g>' +
    '<path class="qr-fan" d="" fill="url(#' + gid + ')"/>' +
    '<g class="qr-cross"><line x1="' + (C - RF * 1.02) + '" y1="' + C + '" x2="' + (C + RF * 1.02) + '" y2="' + C + '"/><line x1="' + C + '" y1="' + (C - RF * 1.15) + '" x2="' + C + '" y2="' + (C + RF * 1.15) + '"/></g>' +
    '<path class="qr-arrow" d="M500 405 Q503 405 505 410 L548 518 Q551 528 541 526 L506 507 Q500 504 494 507 L459 526 Q449 528 452 518 L495 410 Q497 405 500 405 Z"/></svg>'});
  const dial = el.querySelector('.qr-dial'), fan = el.querySelector('.qr-fan'), kg = el.querySelector('.qr-k'), kb = el.querySelector('.qr-kb');
  fan.style.fill = 'url(#' + gid + ')';
  let q = qd, lastRot = 0;
  /* the fan: an annular sector from the top (where the phone points) to the Kaaba, fading in towards the Kaaba */
  const sector = d=>{
    if(Math.abs(d) < .8) return '';
    const big = Math.abs(d) > 180 ? 1 : 0, sw = d > 0 ? 1 : 0;
    const [x0, y0] = P(0, RI), [x1, y1] = P(d, RI), [x2, y2] = P(d, RF), [x3, y3] = P(0, RF);
    return 'M' + x0.toFixed(1) + ' ' + y0.toFixed(1) + 'A' + RI + ' ' + RI + ' 0 ' + big + ' ' + sw + ' ' + x1.toFixed(1) + ' ' + y1.toFixed(1) +
      'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + 'A' + RF + ' ' + RF + ' 0 ' + big + ' ' + (1 - sw) + ' ' + x3.toFixed(1) + ' ' + y3.toFixed(1) + 'Z';
  };
  const place = ()=>{ kg.setAttribute('transform', 'rotate(' + q.toFixed(2) + ' ' + C + ' ' + C + ')'); };
  place();
  const api = {el,
    set(heading, cum){
      const rot = -(cum == null ? heading : cum); lastRot = rot;
      dial.setAttribute('transform', 'rotate(' + rot.toFixed(2) + ' ' + C + ' ' + C + ')');
      kb.setAttribute('transform', 'rotate(' + (-(rot + q)).toFixed(2) + ')');   // the Kaaba stays upright
      const d = delta(heading, q);
      fan.setAttribute('d', sector(d));
      const g = el.querySelector('#' + gid); if(g){ const [ax, ay] = P(0, RI), [bx, by] = P(d, RI); g.setAttribute('x1', ax.toFixed(1)); g.setAttribute('y1', ay.toFixed(1)); g.setAttribute('x2', bx.toFixed(1)); g.setAttribute('y2', by.toFixed(1)); }
      el.classList.toggle('ok', Math.abs(d) <= 3); return d; },
    qibla(v){ q = v; place(); },
    still(){ fan.setAttribute('d', ''); dial.setAttribute('transform', ''); }
  };
  return api;
}
M.qiblaRing = ringDial;

/* ---------- 5.0 the other looks of the compass (cfg.qbStyle), the same as the app's: classic, the Kaaba arrow, minimal ---------- */
const STYLES = [['ring', 'الحلقة'], ['classic', 'بوصلة كلاسيكية'], ['arrow', 'سهم الكعبة'], ['minimal', 'بسيطة']];
const at = (a, r)=>[(r * Math.sin(a * R)).toFixed(1), (-r * Math.cos(a * R)).toFixed(1)];
const poly = (cls, pts)=>'<path class="' + cls + '" d="M' + pts.map(p=>p.join(' ')).join('L') + 'Z"/>';
function face(kind, qd){
  let q = qd, last = null;
  let svg = '';
  if(kind === 'classic'){
    for(let i = 0; i < 72; i++){ const a = i * 5, len = i % 18 === 0 ? 14 : i % 2 === 0 ? 8 : 4.5, [x0, y0] = at(a, 90), [x1, y1] = at(a, 90 - len); svg += '<line class="qf-tk' + (i % 18 === 0 ? ' M' : '') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '"/>'; }
    [['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]].forEach(([t, a])=>{ const [x, y] = at(a, 64); svg += '<text class="qf-l' + (a === 0 ? ' N' : '') + '" x="' + x + '" y="' + (+y + 5) + '" text-anchor="middle">' + t + '</text>'; });
    svg = '<defs><radialGradient id="qfCard"><stop offset="0" stop-color="#f7f1e3"/><stop offset="1" stop-color="#e2d3b0"/></radialGradient></defs><circle r="99" fill="url(#qfCard)"/><circle r="97" fill="none" stroke="#8a6a2a" stroke-width="5"/><circle r="93" fill="none" stroke="#b8924a" stroke-width="1.2"/>'
      + '<g class="qf-turn">' + svg + '<g class="qf-k"><rect x="-6" y="-86" width="12" height="12" fill="#1b1b1b"/><rect x="-6" y="-83" width="12" height="1.8" fill="#d9b45a"/></g></g>'
      + '<path class="qf-n" d="M0 -62L7 0L-7 0Z"/><path d="M0 62L7 0L-7 0Z" fill="#f2f2f2" stroke="#6b6b6b" stroke-width=".8"/><circle r="6" fill="#8a6a2a"/><circle r="2.5" fill="#f7f1e3"/>';
  } else if(kind === 'arrow'){
    let t = ''; for(let i = 0; i < 36; i++){ const a = i * 10, [x0, y0] = at(a, 78), [x1, y1] = at(a, i % 9 === 0 ? 68 : 73); t += '<line class="qf-tk' + (i % 9 === 0 ? ' M' : '') + '" x1="' + x0 + '" y1="' + y0 + '" x2="' + x1 + '" y2="' + y1 + '"/>'; }
    svg = '<circle class="qf-disc" r="78"/>' + t + '<g class="qf-turn"><path class="qf-arrow" transform="scale(.53) translate(-500 -478)" d="M500 405Q503 405 505 410L548 518Q551 528 541 526L506 507Q500 504 494 507L459 526Q449 528 452 518L495 410Q497 405 500 405Z"/>'
      + '<g transform="translate(0 -84)"><circle class="qf-kc" r="15"/><g transform="scale(.31)">' + poly('qf-k1', [[-24, -15], [0, -24], [24, -15], [24, 19], [0, 28], [-24, 19]]) + poly('qf-k2', [[-24, -15], [0, -6], [24, -15], [0, -24]]) + poly('qf-k3', [[-24, -6], [0, 3], [24, -6], [24, -1], [0, 8], [-24, -1]]) + '</g></g></g>';
  } else {
    svg = '<circle class="qf-ring" r="90"/><line class="qf-north" x1="0" y1="-104" x2="0" y2="-82"/><g class="qf-turn"><circle cx="0" cy="-90" r="4" fill="#b3261e"/><g class="qf-k"><circle class="qf-dot" cx="0" cy="-90" r="10"/></g></g>';
  }
  const el = h('div.qf.qf-' + kind, {html:'<svg viewBox="-108 -108 216 216" aria-hidden="true">' + svg + '</svg>'});
  const turn = el.querySelector('.qf-turn'), k = el.querySelector('.qf-k');
  const place = ()=>{ if(k) k.setAttribute('transform', 'rotate(' + q.toFixed(2) + ')'); if(kind === 'arrow' && last == null) turn.setAttribute('transform', 'rotate(' + q.toFixed(2) + ')'); };
  place();
  let cumA = null;
  return {el,
    set(heading, cum){
      const d = delta(heading, q); last = heading;
      if(kind === 'arrow'){ cumA = cumA == null ? d : cumA + delta(cumA, d); turn.setAttribute('transform', 'rotate(' + cumA.toFixed(2) + ')'); }
      else turn.setAttribute('transform', 'rotate(' + (-(cum == null ? heading : cum)).toFixed(2) + ')');
      el.classList.toggle('ok', Math.abs(d) <= 3); return d; },
    qibla(v){ q = v; place(); },
    still(){ last = null; place(); }
  };
}
const styleNow = ()=>STYLES.some(x=>x[0] === M.cfg.qbStyle) ? M.cfg.qbStyle : 'ring';
const makeFace = qd=>styleNow() === 'ring' ? ringDial(qd) : face(styleNow(), qd);

/* ---------- compass sensor (shared by both panes) ---------- */
function makeSensor(onData){
  let hasAbs = false, sx = 0, sy = 0, n = 0, jit = 0, last = null, on = false;
  const handler = e=>{
    let hd = null, acc = null;
    if(e.webkitCompassHeading != null && !isNaN(e.webkitCompassHeading)){ hd = e.webkitCompassHeading; if(e.webkitCompassAccuracy != null) acc = e.webkitCompassAccuracy; }
    else if((e.type === 'deviceorientationabsolute' || e.absolute === true) && e.alpha != null){
      hasAbs = true;
      // tilt-compensated heading: blend of the device's top edge (phone flat) and its back (phone upright)
      const a = e.alpha * R, b = (e.beta || 0) * R, g = (e.gamma || 0) * R, sg = b < 0 ? -1 : 1;
      const rA = sg * (-Math.cos(a) * Math.sin(g) - Math.sin(a) * Math.sin(b) * Math.cos(g));
      const rB = sg * (-Math.sin(a) * Math.sin(g) + Math.cos(a) * Math.sin(b) * Math.cos(g));
      hd = norm(Math.atan2(-Math.cos(b) * Math.sin(a) + rA, Math.cos(a) * Math.cos(b) + rB) / R);
    } else if(e.type === 'deviceorientation' && !hasAbs && e.alpha != null && e.absolute !== false && !('webkitCompassHeading' in e)){
      // some WebViews report the absolute frame through the plain event
      if(e.absolute === true){ hd = norm(360 - e.alpha); }
    }
    if(hd == null || isNaN(hd)) return;
    // low-pass on the unit circle (no 359 -> 0 glitch)
    if(!n){ sx = Math.sin(hd * R); sy = Math.cos(hd * R); } else { sx += .3 * (Math.sin(hd * R) - sx); sy += .3 * (Math.cos(hd * R) - sy); }
    n++;
    const f = norm(Math.atan2(sx, sy) / R);
    if(last != null) jit = jit * .9 + Math.abs(delta(last, hd)) * .1;
    last = hd;
    onData({heading:f, jitter:jit, acc, beta:e.beta, gamma:e.gamma});
  };
  const api = {
    got:()=>n > 0,
    async start(){
      try{ if(typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission){ const r = await DeviceOrientationEvent.requestPermission(); if(r !== 'granted') return 'denied'; } }catch(e){}
      if(on) return 'ok'; on = true;
      window.addEventListener('deviceorientationabsolute', handler, true); window.addEventListener('deviceorientation', handler, true);
      return 'ok';
    },
    stop(){ on = false; window.removeEventListener('deviceorientationabsolute', handler, true); window.removeEventListener('deviceorientation', handler, true); }
  };
  return api;
}

/* ---------- Leaflet (same vendored copy as the old screen) ---------- */
let leafletP = null;
function loadLeaflet(){
  if(window.L && window.L.map) return Promise.resolve();
  return leafletP = leafletP || new Promise((res, rej)=>{
    if(!document.querySelector('link[href="css/leaflet.css"]')){ const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/leaflet.css'; document.head.appendChild(l); }
    const sc = document.createElement('script'); sc.src = 'js/vendor/leaflet.min.js'; sc.onload = res; sc.onerror = ()=>{ leafletP = null; rej(new Error('leaflet')); }; document.head.appendChild(sc);
  });
}
const isDark = ()=>{ const t = document.documentElement.dataset.theme || ''; return /dark|amoled/.test(t) || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches); };

/* ---------- screen ---------- */
function openV2(startTab){
  const loc0 = M.location();
  const st = {lat:loc0.lat, lng:loc0.lng, acc:null, live:false, name:loc0.name};
  let qd = bearing(st.lat, st.lng, K.lat, K.lng), dist = distKm(st.lat, st.lng, K.lat, K.lng);
  let tab = startTab === 'map' ? 'map' : 'compass';
  let target = null, cum = 0, disp = null, aligned = false, hasSensor = false, noSensor = false, jitter = 0, accBad = false, tilted = false, gone = false, raf = 0, headUp = true;
  let decl = +M.store.get('qibla2:decl', 0) || 0;
  const subs = [];

  const sensor = makeSensor(d=>{
    target = norm(d.heading + decl); jitter = d.jitter; accBad = d.acc != null && (d.acc < 0 || d.acc > 25);
    tilted = d.beta != null && (Math.abs(d.beta) > 65 || Math.abs(d.gamma || 0) > 50);
    if(!hasSensor){ hasSensor = true; noSensor = false; paintMode(); }
  });

  /* --- elements --- */
  const root = h('div.qb');
  const cPane = h('div.qb-pane.qb-c'), mPane = h('div.qb-pane.qb-m');
  root.append(cPane, mPane);

  /* compass pane */
  /* the ring (ringDial, above) replaced the older dial drawn here */
  const headTxt = h('div.qb-h', '—'), headSub = h('div.qb-hs', 'اتجاه جهازك');
  let RING = makeFace(qd);
  const centre = h('div.qb-center', headTxt, headSub);
  const dialBox = h('div.qb-dbox.qb-ringbox');
  /* the map button stands under the compass, then the choice of its look */
  const mapBtn = h('button.btn.tonal.block.qb-tomap', {onclick:()=>show('map')}, M.ic('pin'), 'الخريطة');
  const looks = h('div.chips.qb-looks');
  const paintFace = ()=>{
    const ring = styleNow() === 'ring';
    dialBox.replaceChildren(RING.el); dialBox.classList.toggle('qb-ringbox', ring); centre.classList.toggle('below', !ring);
    if(ring) dialBox.append(centre); else looks.after(centre);
    looks.replaceChildren(...STYLES.map(([id, t])=>h('button.chip' + (styleNow() === id ? '.on' : ''), {onclick:()=>{ M.save('qbStyle', id); M.haptic(6); RING = makeFace(qd); paintFace(); if(disp != null) RING.set(disp); else RING.still(); }}, t)));
  };
  const status = h('div.qb-status', 'حرّك الجهاز لقراءة الاتجاه…');
  const hint = h('div.qb-hint.hide');
  const bearN = h('div.qb-v'), distN = h('div.qb-v'), locN = h('div.qb-loc');
  const enableBtn = h('button.btn.tonal.sm.hide', {onclick:()=>{ sensor.start().then(r=>{ if(r === 'denied') M.toast('لم يُمنح إذن مستشعر الاتجاه'); }); }}, 'تفعيل البوصلة');
  const declStep = h('div.qb-decl');
  const drawDecl = ()=>{ declStep.replaceChildren(
    h('div.qb-dl', 'تصحيح يدوي للشمال المغناطيسي'),
    h('div.qb-ds', h('button.qb-b.sq', {'aria-label':'إنقاص', onclick:()=>setDecl(decl - 1)}, '−'), h('b.num', (decl > 0 ? '+' : '') + M.n(decl) + '°'), h('button.qb-b.sq', {'aria-label':'زيادة', onclick:()=>setDecl(decl + 1)}, '+'))); };
  const setDecl = v=>{ decl = Math.max(-30, Math.min(30, v)); M.store.set('qibla2:decl', decl); drawDecl(); if(hasSensor) target = norm(target - 0); M.haptic(6); };
  drawDecl();
  cPane.append(dialBox, mapBtn, looks, status, hint, enableBtn,
    h('div.card.pad.qb-info', h('div.qb-grid', h('div.center', h('div.small.muted', 'اتجاه القبلة'), bearN), h('div.center', h('div.small.muted', 'المسافة إلى الكعبة'), distN)), locN),
    h('details.card.pad.qb-note', h('summary', M.ic('info'), h('span', 'لقراءة أدق')), h('div.small.muted', {style:'margin-top:8px;line-height:1.9'}, 'البوصلة تقرأ الشمال المغناطيسي وقد يختلف عن الشمال الحقيقي بدرجات قليلة بحسب مدينتك؛ يمكنك تعديل الفرق يدويًا. ابتعد عن المعادن والمغناطيس وضع الجهاز أفقيًا.'), declStep));

  /* map pane (built lazily) */
  let map = null, mapBuilt = false, rot = null, mapBox = null, ctr = null, userMk = null, lineA = null, lineB = null, kMk = null, tileErr = 0, tileOk = 0, mapErr = null, lastDispMap = null, ro = null;
  const banner = h('div.qb-banner', ico('route'), h('span', 'طابق الخط الذهبي مع الشوارع والمباني حولك'));
  const mInfo = h('div.qb-minfo');
  const mHint = h('div.qb-mhint.hide');
  const mStatus = h('div.qb-ms');
  const btns = h('div.qb-ctl');
  mPane.append(h('button.btn.tonal.block.qb-tocompass', {onclick:()=>show('compass')}, M.ic('s:qibla'), 'البوصلة'), h('div.qb-mapwrap', banner, mHint, btns), mInfo);
  mapBox = mPane.querySelector('.qb-mapwrap');

  /* --- painting --- */
  const paintInfo = ()=>{
    bearN.replaceChildren(h('b', deg(qd)), h('div.small.muted', cardinal(qd))); distN.textContent = fmtInt(dist) + ' كم';
    locN.textContent = (st.live ? 'موقعك الحالي' : st.name || 'الموقع المحفوظ') + (st.acc ? ' • دقة ±' + M.n(Math.round(st.acc)) + ' م' : '');
    mInfo.replaceChildren(h('div.qb-mi', h('div.qb-mb', deg(qd)), h('div.qb-mt', 'اتجاه القبلة')), h('div.qb-md'), h('div.qb-mi', h('div.qb-mb', fmtInt(dist)), h('div.qb-mt', 'كم إلى الكعبة')), h('div.qb-md'), h('div.qb-mi', h('div.qb-mb.qb-hd', hasSensor && disp != null ? deg(disp) : '—'), h('div.qb-mt', 'اتجاهك الآن')), mStatus);
    RING.qibla(qd);
  };
  const paintMode = ()=>{
    enableBtn.classList.toggle('hide', hasSensor || !noSensor || (M.platform === 'web' && !navigator.maxTouchPoints));
    root.classList.toggle('qb-nosensor', noSensor);
    if(noSensor){
      status.replaceChildren(h('div', 'لا توجد بوصلة في هذا الجهاز'), h('div.qb-ss', 'وجّه الجهاز نحو ' + deg(qd) + ' من الشمال (' + cardinal(qd) + ')'));
      status.classList.remove('ok');
      headTxt.textContent = deg(qd); headSub.textContent = 'زاوية القبلة';
      cPane.classList.add('qb-static');
      mStatus.textContent = 'لا توجد بوصلة: الخريطة موجّهة نحو الشمال والخط الذهبي يبيّن اتجاه القبلة.';
      if(map) applyRot(0);
    } else cPane.classList.remove('qb-static');
    paintBtns();
  };
  const hints = ()=>{
    const msgs = [];
    if(hasSensor && tilted) msgs.push('ضع الجهاز أفقيًا لقراءة أدق');
    if(hasSensor && (accBad || jitter > 4)) msgs.push('حرّك الجهاز على شكل ٨ لمعايرة البوصلة');
    const t = msgs.join(' • ');
    hint.replaceChildren(...(t ? [ico('warn'), h('span', t)] : [])); hint.classList.toggle('hide', !t);
    mHint.replaceChildren(...(t ? [ico('warn'), h('span', t)] : [])); mHint.classList.toggle('hide', !t);
  };
  let hintT = 0;
  function frame(){
    if(gone) return; raf = requestAnimationFrame(frame);
    if(target == null) return;
    if(disp == null){ disp = target; cum = target; render(); }
    const d = delta(disp, target);
    if(Math.abs(d) > .02){ disp = norm(disp + d * .2); cum += d * .2; render(); }
    const now = performance.now(); if(now - hintT > 600){ hintT = now; hints(); }
  }
  function render(){
    if(tab === 'compass' || !noSensor){
      RING.set(disp);
      headTxt.textContent = deg(disp); headSub.textContent = cardinal(disp);
    }
    if(cam) paintCam();
    const diff = delta(disp, qd), ok = Math.abs(diff) <= (aligned ? 5 : 3);
    if(ok && !aligned) M.haptic(40);
    aligned = ok; root.classList.toggle('aligned', ok);
    status.classList.toggle('ok', ok);
    status.textContent = ok ? 'أنت تتجه نحو القبلة' : (diff > 0 ? 'استدر يمينًا ' : 'استدر يسارًا ') + M.cnt(Math.round(Math.abs(diff)), 'درجة', true);
    mStatus.textContent = ok ? 'أنت تتجه نحو القبلة' : (diff > 0 ? 'استدر يمينًا ' : 'استدر يسارًا ') + M.n(Math.round(Math.abs(diff))) + '°';
    mStatus.classList.toggle('ok', ok);
    const mh = mInfo.querySelector('.qb-hd'); if(mh) mh.textContent = deg(disp);
    if(map) applyRot(disp);
  }

  /* --- map --- */
  function applyRot(hd){
    if(!rot) return;
    const r = headUp && hasSensor ? hd : 0;
    rot.style.transform = 'rotate(' + (-r).toFixed(2) + 'deg)';
    rot.style.setProperty('--hd', r.toFixed(2));
    if(userMk){ const e = userMk.getElement(); if(e) { const s = e.querySelector('.qb-cone'); if(s) s.style.transform = 'rotate(' + (hasSensor ? hd : 0).toFixed(1) + 'deg)'; e.classList.toggle('nosens', !hasSensor); } }
  }
  function sizeRot(){
    if(!rot || !mapBox) return; const w = mapBox.clientWidth, hh = mapBox.clientHeight; if(!w) return;
    const s = Math.ceil(Math.hypot(w, hh)) + 40;
    rot.style.width = rot.style.height = s + 'px'; rot.style.left = ((w - s) / 2) + 'px'; rot.style.top = ((hh - s) / 2) + 'px';
    if(map && map._loaded){ map.invalidateSize(false); if(headUp && hasSensor) map.setView([st.lat, st.lng], map.getZoom(), {animate:false}); }
  }
  function paintBtns(){
    if(!btns.isConnected && !mapBuilt) return;
    const mk = (ic, label, f, cls)=>h('button.qb-b.sq' + (cls || ''), {'aria-label':label, title:label, onclick:()=>{ M.haptic(6); f(); }}, ico(ic));
    const z = h('div.qb-z', h('button.qb-b.sq', {'aria-label':'تكبير', onclick:()=>map && map.zoomIn()}, '+'), h('button.qb-b.sq', {'aria-label':'تصغير', onclick:()=>map && map.zoomOut()}, '−'));
    btns.replaceChildren(z, h('div.qb-r',
      hasSensor ? mk(headUp ? 'headup' : 'northup', headUp ? 'التوجيه نحو الشمال' : 'التوجيه حسب اتجاهي', ()=>{ headUp = !headUp; if(map){ headUp ? map.dragging.disable() : map.dragging.enable(); } applyRot(disp == null ? 0 : disp); sizeRot(); paintBtns(); }, headUp ? '.on' : '') : null,
      mk('fit', 'المسار كاملًا', fitAll), mk('locate', 'موقعي', locate, '.loc')));
  }
  function fitAll(){ if(!map) return; headUp = false; map.dragging.enable(); applyRot(0); sizeRot(); try{ map.fitBounds(window.L.latLngBounds(greatCircle(st.lat, st.lng)), {padding:[50, 50], maxZoom:8}); }catch(e){} paintBtns(); }
  function locate(){
    if(!navigator.geolocation){ M.toast('تحديد الموقع غير متاح على هذا الجهاز'); return; }
    M.toast('جارٍ تحديد موقعك…');
    navigator.geolocation.getCurrentPosition(p=>{
      if(gone) return;
      st.lat = p.coords.latitude; st.lng = p.coords.longitude; st.acc = p.coords.accuracy; st.live = true;
      qd = bearing(st.lat, st.lng, K.lat, K.lng); dist = distKm(st.lat, st.lng, K.lat, K.lng); paintInfo(); redrawLine();
      if(map){ headUp = hasSensor; headUp ? map.dragging.disable() : map.dragging.enable(); map.setView([st.lat, st.lng], Math.max(map.getZoom(), 16), {animate:true}); paintBtns(); }
    }, ()=>M.toast('تعذّر تحديد موقعك. فعّل الموقع وامنح التطبيق الإذن.'), {enableHighAccuracy:true, timeout:15000, maximumAge:30000});
  }
  function redrawLine(){
    if(!map) return; const pts = greatCircle(st.lat, st.lng);
    lineA.setLatLngs(pts); lineB.setLatLngs(pts); userMk.setLatLng([st.lat, st.lng]); kMk.setLatLng([K.lat, pts[pts.length - 1][1]]);
  }
  function buildMap(){
    if(mapBuilt) return; mapBuilt = true;
    mapBox.classList.add('loading');
    loadLeaflet().then(()=>{
      if(gone) return;
      const L = window.L;
      rot = h('div.qb-rot'); mapBox.prepend(rot);
      const el = h('div.qb-leaf'); rot.append(el);
      mapBox.classList.toggle('dark', isDark());
      map = L.map(el, {zoomControl:false, attributionControl:true, zoomSnap:.5, minZoom:2, maxZoom:19, dragging:!(headUp && hasSensor), rotate:false});
      map.attributionControl.setPrefix(false); sizeRot();
      const tl = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:19, attribution:'© OpenStreetMap', referrerPolicy:'origin', crossOrigin:false});
      tl.on('tileload', ()=>{ tileOk++; mapBox.classList.add('tiles'); mapErr && mapErr.remove(); mapErr = null; });
      tl.on('tileerror', ()=>{ if(++tileErr >= 4 && !tileOk && !mapErr){ mapErr = h('div.qb-err.low', h('b', 'تعذّر تحميل الخريطة — الخط الذهبي ما زال صحيحًا'), h('button.btn.tonal.sm', {onclick:()=>{ tileErr = 0; mapErr && mapErr.remove(); mapErr = null; tl.redraw(); }}, 'إعادة المحاولة')); mapBox.append(mapErr); } });
      tl.addTo(map);
      const pts = greatCircle(st.lat, st.lng);
      lineA = L.polyline(pts, {color:'#ffffff', weight:8, opacity:.9, lineCap:'round'}).addTo(map);
      lineB = L.polyline(pts, {color:'#e0a800', weight:4.5, opacity:1, lineCap:'round'}).addTo(map);
      userMk = L.marker([st.lat, st.lng], {interactive:false, zIndexOffset:900, icon:L.divIcon({className:'qb-um', iconSize:[110, 110], iconAnchor:[55, 55], html:'<svg class="qb-cone" viewBox="-55 -55 110 110"><defs><radialGradient id="qbcg" r="1"><stop offset="0" stop-color="currentColor" stop-opacity=".6"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs><path d="M0 0L-34 -52A62 62 0 0 1 34 -52Z" fill="url(#qbcg)"/></svg><i></i>'})}).addTo(map);
      kMk = L.marker([K.lat, pts[pts.length - 1][1]], {interactive:false, zIndexOffset:800, icon:L.divIcon({className:'qb-km', iconSize:[60, 74], iconAnchor:[30, 54], html:'<div class="qb-kc"><u></u><b>الكعبة</b></div>'})}).addTo(map);
      sizeRot(); map.setView([st.lat, st.lng], 17, {animate:false}); if(headUp && hasSensor) map.dragging.disable();
      applyRot(disp == null ? 0 : disp); paintBtns(); paintMode();
      mapBox.classList.remove('loading');
      ro = new ResizeObserver(()=>{ sizeRot(); }); ro.observe(mapBox);
      setTimeout(sizeRot, 150); setTimeout(sizeRot, 500);
    }).catch(()=>{ mapBuilt = false; mapBox.classList.remove('loading'); mapBox.append(h('div.qb-err', h('b', 'تعذّر تحميل الخريطة'), h('button.btn.tonal.sm', {onclick:()=>{ mapBox.querySelectorAll('.qb-err').forEach(x=>x.remove()); buildMap(); }}, 'إعادة المحاولة'))); });
  }

  function show(v){
    tab = v; cPane.classList.toggle('on', v === 'compass'); mPane.classList.toggle('on', v === 'map');
    if(v === 'map'){ buildMap(); setTimeout(sizeRot, 60); }
    M.haptic(6);
  }

  /* ---------- the camera: the Kaaba slides along the horizon to where it is (field of view 60 degrees) ---------- */
  let cam = null;
  function paintCam(){
    const diff = disp == null ? 0 : delta(disp, qd), ok = disp != null && Math.abs(diff) <= 3, x = Math.max(-1, Math.min(1, diff / 60));
    cam.mark.style.left = (50 + x * 45) + '%'; cam.el.classList.toggle('ok', ok);
    cam.arrow.textContent = Math.abs(diff) > 60 ? (diff > 0 ? '→' : '←') : '';
    cam.say.textContent = disp == null ? 'حرّك الجهاز لقراءة الاتجاه…' : ok ? 'أنت تتجه نحو القبلة ✓' : (diff > 0 ? 'استدر يمينًا ' : 'استدر يسارًا ') + M.cnt(Math.round(Math.abs(diff)), 'درجة', true);
  }
  function closeCam(){ if(!cam) return; if(cam.stream) cam.stream.getTracks().forEach(t=>t.stop()); cam.el.remove(); cam = null; camBtn.replaceChildren(M.ic('camera')); camBtn.setAttribute('aria-label', 'الكاميرا'); }
  async function openCam(){
    let stream = null;
    try{ stream = await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}}, audio:false}); }catch(e){ M.toast('تعذّر فتح الكاميرا. امنح التطبيق إذن الكاميرا.'); return; }
    if(gone || cam){ stream.getTracks().forEach(t=>t.stop()); return; }
    const video = h('video', {autoplay:true, muted:true, playsInline:true}); video.srcObject = stream;
    const arrow = h('b.qb-cam-a'), mark = h('div.qb-cam-m', h('span', h('i')), arrow), say = h('div.qb-cam-s');
    const el = h('div.qb-cam', video, h('div.qb-cam-line'), mark, say, h('button.btn.tonal.qb-cam-x', {onclick:closeCam}, M.ic('close'), 'إغلاق الكاميرا'));
    cam = {el, stream, mark, arrow, say}; root.append(el); camBtn.replaceChildren(M.ic('s:qibla')); camBtn.setAttribute('aria-label', 'البوصلة'); paintCam();
  }
  const camBtn = h('button.icon-btn.qb-cambtn', {'aria-label':'الكاميرا', onclick:()=>{ M.haptic(6); cam ? closeCam() : openCam(); }}, M.ic('camera'));

  const view = M.openView({id:'qibla', title:'اتجاه القبلة', nopad:true, actions:[camBtn], onClose:()=>{ gone = true; closeCam(); cancelAnimationFrame(raf); sensor.stop(); subs.forEach(f=>{ try{ f(); }catch(e){} }); try{ ro && ro.disconnect(); }catch(e){} if(map) setTimeout(()=>{ try{ map.stop(); map.remove(); }catch(e){} }, 400); }});
  view.body.append(root);
  paintFace(); paintInfo(); paintBtns(); show(tab);
  paintMode();
  raf = requestAnimationFrame(frame);
  sensor.start().then(r=>{ if(r === 'denied'){ noSensor = true; paintMode(); M.toast('لم يُمنح إذن مستشعر الاتجاه'); } });
  setTimeout(()=>{ if(!gone && !sensor.got()){ noSensor = true; paintMode(); } }, M.platform === 'web' && !navigator.maxTouchPoints ? 0 : 2500);
  subs.push(M.on('viewclose', ()=>{}) || (()=>{}));
  return view;
}


/* ---------- live mini compass on the prayer/home card ---------- */
M.qiblaMini = function(card){
  const box = card && card.querySelector('.mini-compass'); if(!box) return;
  const qd = norm(+M.qiblaDeg()), decl = +M.store.get('qibla2:decl', 0) || 0;
  const RING = makeFace(qd); box.replaceChildren(RING.el); box.classList.add('qr-mini');
  const lab = card.querySelector('.qr-state');
  const ios = typeof DeviceOrientationEvent !== 'undefined' && !!DeviceOrientationEvent.requestPermission;
  let target = null, disp = null, cum = 0, ok = false, raf = 0, on = false, perm = !ios || M.store.get('qibla2:perm', '') === 'granted';
  if(lab) lab.textContent = perm ? 'حرّك الهاتف لقراءة الاتجاه' : 'اضغط لتفعيل البوصلة';
  RING.set(0);   // no reading yet: north up, the fan shows the way to the Kaaba
  const sensor = makeSensor(d=>{ target = norm(d.heading + decl); if(!raf) raf = requestAnimationFrame(tick); });
  function tick(){
    raf = 0; if(!on || target == null) return;
    if(disp == null){ disp = target; cum = target; }
    const d = delta(disp, target); disp = norm(disp + d * .22); cum += d * .22;
    const left = RING.set(disp, cum);
    const a = Math.abs(left) <= (ok ? 5 : 3);
    if(a !== ok){ ok = a; card.classList.toggle('qm-aligned', ok); if(ok) M.haptic && M.haptic(30); }
    if(lab) lab.textContent = ok ? 'أنت على اتجاه القبلة ✓' : (left > 0 ? 'استدر يمينًا ' : 'استدر يسارًا ') + M.n(Math.round(Math.abs(left))) + '°';
    if(Math.abs(d) > .05) raf = requestAnimationFrame(tick);
  }
  const stop = ()=>{ if(!on) return; on = false; sensor.stop(); cancelAnimationFrame(raf); raf = 0; };
  const start = ()=>{ if(on || !perm) return; on = true; sensor.start(); };
  const check = ()=>{
    if(!card.isConnected){ stop(); clearInterval(iv); document.removeEventListener('visibilitychange', check); return; }
    const vis = !document.hidden && !(M.views && M.views.length) && !document.querySelector('#sheet-root .sheet, #sheet-root .dialog') && card.offsetParent !== null;
    vis ? start() : stop();
  };
  const iv = setInterval(check, 700); document.addEventListener('visibilitychange', check); check();
  card.addEventListener('click', ()=>{ if(ios && !perm){ perm = true; M.store.set('qibla2:perm', 'granted'); if(lab) lab.textContent = 'حرّك الهاتف لقراءة الاتجاه'; sensor.start().then(r=>{ if(r === 'denied'){ perm = false; M.store.set('qibla2:perm', ''); } else { on = false; start(); } }); } }, true);
};

/* ---------- registration (falls back to the old screens if anything throws) ---------- */
const safe = tab=>()=>{ try{ return openV2(tab); }catch(e){ console.error(e); const f = tab === 'map' ? oldMap : oldQibla; if(f) return f(); } };
M.openQibla = safe('compass'); M.openQiblaMap = safe('map'); M.openQiblaV2 = openV2;
try{ M.addSection({id:'qibla', title:'القبلة', icon:'s:qibla', group:'الصلاة والمواسم', fn:safe('compass')}); }catch(e){ console.error(e); }
})();
