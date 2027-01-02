/* ===== Moon phases ===== */
(function(){
'use strict';
const M = window.M, h = M.h;
const SYN = 29.530588853;
M.moonAge = function(d){
  const jd = d.getTime() / 864e5 + 2440587.5;
  let a = ((jd - 2451550.1) / SYN) % 1; if(a < 0) a += 1; return a; // 0 new … .5 full
};
const NAMES = [[0.03, 'المحاق'], [0.22, 'هلال متزايد'], [0.28, 'التربيع الأول'], [0.47, 'أحدب متزايد'], [0.53, 'البدر'], [0.72, 'أحدب متناقص'], [0.78, 'التربيع الأخير'], [0.97, 'هلال متناقص'], [1.01, 'المحاق']];
M.moonName = a=>NAMES.find(x=>a < x[0])[1];
M.moonSVG = function(a, size){
  size = size || 160; const r = size / 2 - 4, c = size / 2;
  const illum = (1 - Math.cos(a * 2 * Math.PI)) / 2; // 0..1
  const waxing = a < 0.5;
  // terminator ellipse rx
  const k = Math.cos(a * 2 * Math.PI); // 1 new … -1 full
  const rx = Math.abs(k) * r;
  const lit = '#f6edc8', dark = '#1c2740';
  // path: lit half-circle on the right (waxing, Northern hemisphere view) + ellipse
  const side = waxing ? 1 : -1;
  const sweepOuter = waxing ? 1 : 0;
  const crescent = k > 0; // less than half lit
  const d = `M ${c} ${c - r} A ${r} ${r} 0 0 ${sweepOuter} ${c} ${c + r} A ${rx} ${r} 0 0 ${crescent ? sweepOuter ^ 1 : sweepOuter} ${c} ${c - r} Z`;
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><circle cx="${c}" cy="${c}" r="${r}" fill="${dark}" stroke="#34415f" stroke-width="2"/><path d="${d}" fill="${lit}"/></svg>`;
};
})();
